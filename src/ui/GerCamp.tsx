/**
 * 목장 메인 로비 + 양 우리 전용 돌보기 화면 (2026-12-31 개편)
 * - 메인 목장: 게르 · 대장간 · 양 우리 · 개집 · 특별 상인 · 상인(전체 상점 직행) · 전령 · 출정 깃발 + 일반/어려움 출동 바
 * - 양 우리 클릭 → 전용 신규 화면(`step === "penCare"`): 목동·양·펫·탈것이 초원 울타리 안을 살아 움직이며
 *   먹이주기 · 털갈이 · 오물 치우기 · 쓰다듬기 + 하단 '양 떼 출정하기' 버튼 제공
 */
import { lazy, Suspense, useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { assetUrl } from "../asset";
import type { HubCard } from "../titans/hubCards";
import type { TitanSkillId } from "../titans/model";
import { msUntilDailyReset } from "../events/eventSave";
import { formatDuration } from "../progression/idle";
import { ContentIcon } from "./ContentIcon";
import { SkillIcon } from "./SkillIcon";
import { NAMES } from "./names";
import { ANIMAL, HERD_ROLE, HERD_RUNS_PER_DAY, RANCH_MAX_LEVEL, ranchBlessing, ranchCapacity, ranchUpgradeCost, resolveParty, runsLeft, startFlock, upgradeRanch, type HerdSave, type PartyMember } from "../herd/herdRules";
import { cleanPoopAction, feedRanchAction, loadRanchCare, petAnimalAction, saveRanchCare, shearRanchAction, specialMerchantStatus, tickRanchCare, type RanchCareState } from "../herd/ranchCare";
import { PET_DEFS, type PetId } from "../titans/pets";
import { MOUNT_DEFS, isMountId, type MountId } from "../titans/mounts";
import type { PenMode, PenStation } from "../herd/RanchPen";
import { RanchLife } from "../herd/RanchLife";
import { StageWindow } from "./StageWindow";
import "./gerCamp.css";

/** 양 우리 3D 섬 — 처음 화면 용량을 지키려 양 우리에 들어갈 때 불러온다 */
const RanchPen = lazy(() => import("../herd/RanchPen"));

export type CampArea = { id: string; name: string; state: "done" | "here" | "open" | "next" | "locked"; note: string };
export type CampSkill = { slot: string; label: string; id: TitanSkillId | null };
type SpotId = "ger" | "pen" | "kennel" | "smithy" | "merchant" | "specialMerchant" | "herald" | "banner";
export type CampSpotId = SpotId;
type Step = "camp" | "penCare" | "map" | "dungeon" | "ready";
export type CampStep = Step;
type Pick = HubCard | null;

/** 목장 그림(756 × 1344) 위 자리 — [x, y, 폭, 높이] 퍼센트 */
const SPOTS: Record<SpotId, { name: string; box: [number, number, number, number] }> = {
  ger: { name: "게르", box: [32, 13, 36, 16] },
  smithy: { name: "대장간", box: [70, 21, 27, 17] },
  pen: { name: "양 우리", box: [2, 31, 40, 14] },
  kennel: { name: "개집", box: [2, 46, 25, 10] },
  merchant: { name: "상인", box: [65, 39, 32, 15] },
  specialMerchant: { name: "특별 상인", box: [66, 56, 32, 16] },
  herald: { name: "전령", box: [5, 58, 28, 15] },
  banner: { name: "출정 깃발", box: [35, 58, 28, 17] },
};

/** 정복 지도(10지역, 60일 원정) — 아래(1지역)에서 위로 지그재그 배치 */
const MAP_NODES: [number, number][] = [
  [50, 91], [32, 82], [66, 73], [34, 64], [64, 55],
  [36, 46], [64, 37], [36, 28], [62, 19], [50, 10],
];

const cardIcon = (card: HubCard) =>
  card.id === "dodge" || card.id === "beat" || card.id === "forge"
    ? <ContentIcon name={card.id} />
    : <img className="nav-icon-svg" src={assetUrl(card.id === "tower" ? "ui/idle/tower.png" : card.id === "rift" ? "ui/idle/rift.png" : "ui/idle/expedition.png")} alt="" aria-hidden="true" />;

export function GerCamp(props: {
  userHash: string;
  areas: CampArea[];
  hereName: string;
  cards: HubCard[];
  power: string;
  skills: CampSkill[];
  rest: { done: boolean; capHours: number; claim: string | null };
  onRestClaim: () => void;
  heraldNode: ReactNode;
  merchantNode?: ReactNode;
  dots: Partial<Record<SpotId, boolean>>;
  herd: HerdSave;
  pets: Partial<Record<PetId, number>>;
  activePet: string;
  activeMount?: string;
  /** 가진 탈것(레벨) — 목장 첫 화면에 가진 펫 · 탈것 · 양이 돌아다닌다(herd/RanchLife, 2026-12-31) */
  mounts?: Partial<Record<MountId, number>>;
  day: string;
  onHerdRun: (mode: "pen" | "kennel") => void;
  onHerdSave: (fn: (h: HerdSave) => HerdSave) => void;
  onRanchReward?: (reward: { gold: number; wool: number; text: string }) => void;
  onForge: () => void;
  onWork: () => void;
  /** 목장 일을 끝냈을 때 일하기 10분 보너스가 차 있으면 받아 준다 — 받은 골드(없으면 0) */
  onChoreBonus?: () => number;
  onShop: () => void;
  initialSpot?: SpotId;
  initialStep?: Step;
  /** initialStep "ready" 와 같이 — 퀘스트 "바로 진행"이 고른 던전(2026-12-31 수비전 퀘스트가 지도만 열고 수비전을 못 찾게 했다) */
  initialPick?: HubCard["id"];
  /** 지도 "다음 땅" 칸 — 나담 활쏘기로 연다(예전엔 수비전을 켜서 칸 글자와 어긋났다) */
  onNextArea: () => void;
  onSkills: () => void;
  onGo: (card: Pick) => void;
  onLocked: (hint: string) => void;
  difficulty: "normal" | "hard";
  onDifficulty: (next: "normal" | "hard") => void;
  lastClearedStage: number;
  depart: { stage: number; challenge: number | null; ongoing: boolean };
  /** 스테이지 창(ui/StageWindow, 2026-12-31) — 가장 높이 깬 층(0 = 없음) · 다음 층이 다음 지역이라 막혔나 */
  stages: { cleared: number; gated: boolean };
  onDepart: (withChallenge: boolean) => void;
}) {
  const { areas, cards } = props;
  const herdLeft = runsLeft(props.herd, props.day);
  const [now, setNow] = useState(() => Date.now());
  const [care, setCare] = useState<RanchCareState>(() => tickRanchCare(loadRanchCare(props.userHash), Date.now()));
  const [floatMsg, setFloatMsg] = useState<{ id: number; text: string; x: number; y: number } | null>(null);
  const [penMode, setPenMode] = useState<PenMode>("home");

  const [step, setStep] = useState<Step>(props.initialStep ?? "camp");
  const [spot, setSpot] = useState<SpotId | null>(props.initialSpot ?? null);
  const [pick, setPick] = useState<Pick>(() => (props.initialPick ? cards.find((c) => c.id === props.initialPick) ?? null : null));
  useEffect(() => { if (step !== "penCare") setPenMode("home"); }, [step]);
  const [stageWin, setStageWin] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => {
      const t = Date.now();
      setNow(t);
      setCare((prev) => {
        const next = tickRanchCare(prev, t);
        if (next !== prev) saveRanchCare(props.userHash, next);
        return next;
      });
    }, 15_000);
    return () => window.clearInterval(id);
  }, [props.userHash]);

  const spMerchant = specialMerchantStatus(now);
  const shearReady = now >= care.shearReadyAt;
  const dots: Partial<Record<SpotId, boolean>> = {
    ...props.dots,
    pen: herdLeft > 0 || shearReady || care.poops.length > 0,
    ger: !!props.rest.claim,
    specialMerchant: spMerchant.present,
  };
  const card = (id: HubCard["id"]) => cards.find((c) => c.id === id);
  const dungeons = cards.filter((c) => c.id !== "forge" && c.id !== "expedition");
  const expedition = card("expedition"), rift = card("rift");
  const locked = (c: HubCard) => { props.onLocked(c.lockHint ?? "아직 잠겨 있습니다"); };
  const openRift = () => { if (!rift) return; if (rift.locked) locked(rift); else props.onGo(rift); };
  const riftLine = !rift ? "" : rift.locked
    ? (rift.unlock && /^사냥터 STAGE \d+$/.test(rift.unlock.label) ? `${rift.unlock.label.replace("사냥터 ", "")}에 열립니다` : "아직 잠겨 있습니다")
    : rift.remaining.endsWith("완료") ? `${formatDuration(msUntilDailyReset() / 1000)} 뒤 초기화` : rift.remaining;
  const choose = (c: Pick) => { if (c?.locked) { locked(c); return; } setPick(c); setStep("ready"); };
  const back = () => setStep(step === "ready" ? "dungeon" : step === "dungeon" ? "map" : "camp");
  const tapArea = (a: CampArea) => {
    if (a.state === "here") { setStep("dungeon"); return; }
    if (a.state === "next") { props.onNextArea(); return; }
    props.onLocked(a.state === "done" ? `${a.name}: 이미 정복한 땅입니다` : a.state === "open" ? `${a.name}: 사냥터에서 대장을 넘으면 닿아요` : `${a.name}: 앞 지역을 먼저 정복하세요`);
  };

  const popFloat = (text: string, x = 50, y = 46) => {
    const id = Date.now() + Math.random();
    setFloatMsg({ id, text, x, y });
    window.setTimeout(() => setFloatMsg((cur) => (cur?.id === id ? null : cur)), 1350);
  };

  const commitCare = (next: RanchCareState, reward: { gold: number; wool: number; text: string }, x = 50, y = 46) => {
    setCare(next);
    saveRanchCare(props.userHash, next);
    if (reward.wool > 0) props.onHerdSave((h) => ({ ...h, wool: h.wool + reward.wool }));
    props.onRanchReward?.(reward);
    popFloat(reward.text, x, y);
  };

  const handleFeed = () => {
    const res = feedRanchAction(care, Date.now());
    const gold = Math.max(15, props.lastClearedStage * 12);
    commitCare(res.next, { gold, wool: res.wool, text: `🌾 건초 급여! +${gold}G${res.wool > 0 ? ` · 양털 +${res.wool}` : ""}` }, 50, 44);
  };
  const handleShear = () => {
    const res = shearRanchAction(care, Math.max(1, props.herd.ranchSheep), Date.now());
    if (!res.ok) {
      const m = Math.max(1, Math.ceil(res.waitSec / 60));
      popFloat(`✂️ 털 자라는 중 (${m}분)`, 48, 46);
      return;
    }
    const gold = Math.max(25, props.lastClearedStage * 18);
    commitCare(res.next, { gold, wool: res.wool, text: `✂️ 털갈이! 양털 +${res.wool} · +${gold}G` }, 48, 42);
  };
  const handleClean = (poopId?: number) => {
    const res = cleanPoopAction(care, poopId);
    if (res.cleaned <= 0) {
      popFloat("✨ 초원이 아주 깨끗해요!", 50, 50);
      return;
    }
    const gold = res.cleaned * Math.max(20, props.lastClearedStage * 14);
    commitCare(res.next, { gold, wool: 0, text: `🧹 오물 정리! +${gold}G` }, 52, 50);
  };
  const handlePetTouch = (x: number, y: number, label: string) => {
    const next = petAnimalAction(care, Date.now());
    const gold = Math.max(10, props.lastClearedStage * 8);
    commitCare(next, { gold, wool: 0, text: `♥ ${label} 기분 UP! +${gold}G` }, x, y);
  };

  const activePetName = props.activePet in PET_DEFS ? PET_DEFS[props.activePet as PetId].name : "목양견";
  const activeMountName = props.activeMount && isMountId(props.activeMount) ? MOUNT_DEFS[props.activeMount].name : "초원마";
  const sheepCount = Math.min(7, Math.max(3, props.herd.ranchSheep));

  /** 목장 일을 마치면 일하기 10분 보너스가 차 있을 때 같이 받는다(E. 일하기 = 목장 일감) */
  const choreBonus = (x: number, y: number) => {
    const gold = props.onChoreBonus?.() ?? 0;
    if (gold > 0) window.setTimeout(() => popFloat(`일하기 보너스 +${gold.toLocaleString()}G`, x, y), 1400);
  };
  /** 섬 위 일감 자리 — 털 깎기 · 풀 베기는 손일 판으로, 양젖 · 장작은 일하기 창으로 */
  const openStation = (id: PenStation) => {
    if (id === "shear") {
      if (Date.now() < care.shearReadyAt) { popFloat(`털 자라는 중 · ${Math.max(1, Math.ceil((care.shearReadyAt - Date.now()) / 60000))}분 뒤에 깎아요`, 50, 40); return; }
      setPenMode("shear"); return;
    }
    if (id === "mow") { setPenMode("mow"); return; }
    props.onWork();
  };

  /* ── 양 우리 전용 신규 화면 (생동감 있는 초원 들판 캔버스 + 목동 채찍/막대기 몰이 + 풀 뜯는 양 떼) ── */
  if (step === "penCare") {
    return (
      <section className="hub-page ger-camp camp-step step-penCare" aria-label="양 우리 돌보기">
        <header className="camp-step-head">
          <button type="button" className="camp-back" onClick={() => setStep("camp")} aria-label="뒤로">‹</button>
          <h3>양 우리 · 초원 방목</h3>
          <button type="button" className="camp-home" onClick={() => setStep("camp")}>목장</button>
        </header>

        <div className="pen-care-status">
          <span>🌾 포만감 <b>{Math.round(care.hunger)}%</b></span>
          <span>♥ 기분 <b>{Math.round(care.mood)}%</b></span>
          <span>🐑 양 <b>{props.herd.ranchSheep}</b></span>
          <span>🧶 양털 <b>{props.herd.wool.toLocaleString()}</b></span>
        </div>

        <div className="pen-care-stage is-canvas-pasture is-island" role="region" aria-label="양 우리 · 하늘에 뜬 목장 섬">
          <Suspense fallback={<span className="pen-pasture-tip">목장 섬을 불러오는 중…</span>}>
            <RanchPen
              mode={penMode}
              onMode={setPenMode}
              sheepCount={sheepCount}
              poops={care.poops}
              petId={props.activePet}
              petName={activePetName}
              mountId={props.activeMount ?? "horse"}
              mountName={activeMountName}
              onCleanPoop={(id) => handleClean(id)}
              onShearDone={() => { handleShear(); choreBonus(48, 30); setPenMode("home"); }}
              onMowDone={() => { handleFeed(); choreBonus(50, 30); setPenMode("home"); }}
              onBond={(label, x, y) => handlePetTouch(x, y, label)}
              onStation={openStation}
            />
          </Suspense>
          {floatMsg && (
            <span key={floatMsg.id} className="ranch-float-msg" style={{ left: `${floatMsg.x}%`, top: `${floatMsg.y}%` }}>
              {floatMsg.text}
            </span>
          )}
        </div>

        {/* 손일 넷 — 털 깎기(문질러 깎기) · 풀 베기(곳간 채우기) · 교감(가까이) · 일감(일하기) */}
        <div className="pen-care-actions">
          <button type="button" className={`ranch-care-btn ${shearReady ? "is-ready" : ""}`} onClick={() => openStation("shear")}>
            <span>✂️</span><b>{shearReady ? "털 깎기" : `털 자라는 중 ${Math.max(1, Math.ceil((care.shearReadyAt - Date.now()) / 60000))}분`}</b>
          </button>
          <button type="button" className={`ranch-care-btn ${care.hunger < 70 ? "is-ready" : ""}`} onClick={() => openStation("mow")}>
            <span>🌾</span><b>풀 베기</b>
          </button>
          <button type="button" className="ranch-care-btn" onClick={() => setPenMode(penMode === "bond" ? "home" : "bond")}>
            <span>💛</span><b>교감</b>
          </button>
          <button type="button" className="ranch-care-btn" onClick={() => props.onWork()}>
            <span>🪵</span><b>일감</b>
          </button>
        </div>

        {/* 양 떼 출정하기 버튼 */}
        <button type="button" className="pen-care-depart" onClick={() => props.onHerdRun("pen")}>
          <b>양 떼 출정하기 ›</b>
          <small>오늘 보상 {herdLeft}/{HERD_RUNS_PER_DAY} · 양털과 황금 양 획득</small>
        </button>
      </section>
    );
  }

  if (step !== "camp") {
    const title = step === "map" ? "정복 지도 · 10지역" : step === "dungeon" ? "던전 고르기" : "출정 준비 확인";
    return (
      <section className={`hub-page ger-camp camp-step step-${step}`} aria-label={title}>
        <header className="camp-step-head">
          <button type="button" className="camp-back" onClick={back} aria-label="뒤로">‹</button>
          <h3>{title}</h3>
          <button type="button" className="camp-home" onClick={() => setStep("camp")}>목장</button>
        </header>
        {step === "map" && (
          <div className="camp-map is-10-areas" style={{ "--map-art": `url(${assetUrl("ui/camp/map.webp")})` } as CSSProperties}>
            {areas.map((a, i) => (
              <button key={a.id} type="button" className={`camp-node is-${a.state}`} data-area={a.id} style={{ left: `${MAP_NODES[i]?.[0] ?? 50}%`, top: `${MAP_NODES[i]?.[1] ?? 50}%` }} onClick={() => tapArea(a)}>
                <i aria-hidden="true">{a.state === "done" ? "✓" : a.state === "here" ? "⚑" : a.state === "locked" ? "✕" : i + 1}</i>
                <b>{a.name}</b><small>{a.note}</small>
              </button>
            ))}
          </div>
        )}
        {step === "dungeon" && (
          <div className="hub-cards nav-popup-grid camp-dungeons">
            <button type="button" data-card="hunt" className="hub-card camp-hunt" onClick={() => choose(null)}>
              <ContentIcon name="hunt" />
              <span className="hub-card-body"><b>사냥터</b><small className="hub-remaining">{props.hereName}</small></span>
            </button>
            {dungeons.map((c) => (
              <button key={c.id} type="button" data-card={c.id} data-gives={c.gives} title={c.gives ? `${c.desc} · 얻는 것: ${c.gives}` : c.desc} className={`hub-card ${c.locked ? "tab-locked" : ""} ${c.dot ? "has-dot" : ""}`} style={{ "--card-art": `url(${assetUrl(`ui/content-cards/${c.id}.webp`)})` } as CSSProperties} onClick={() => choose(c)}>
                {cardIcon(c)}
                <span className="hub-card-body">
                  <b>{c.label}{c.dot && <i className="hub-dot" aria-label="지금 할 수 있음" />}</b>
                  <small className={`hub-remaining ${c.locked && c.unlock ? "hub-unlock-line" : ""}`}>{c.locked && c.unlock ? c.unlock.label : c.remaining}</small>
                </span>
                {c.locked && <img className="tab-lock" src={assetUrl("ui/idle/lock.png")} alt="" />}
              </button>
            ))}
          </div>
        )}
        {step === "ready" && (
          <div className="camp-ready">
            <div className="camp-ready-target">
              {pick ? cardIcon(pick) : <ContentIcon name="hunt" />}
              <span><b>{pick ? pick.label : `사냥터 · ${props.hereName}`}</b><small>{pick ? pick.desc : "지금 지역에서 계속 사냥 · 대장을 넘어 다음 층으로"}</small>{pick?.gives && <small>얻는 것: {pick.gives}</small>}</span>
            </div>
            <dl className="camp-ready-rows">
              <div><dt>전투력</dt><dd><b>{props.power}</b></dd></div>
              <div>
                <dt>스킬</dt>
                <dd className="camp-ready-skills">
                  {props.skills.map((s) => <span key={s.slot} title={s.label} className={s.id ? "" : "empty"}>{s.id ? <SkillIcon id={s.id} size={26} /> : <i aria-hidden="true" />}</span>)}
                  <button type="button" onClick={props.onSkills}>바꾸기</button>
                </dd>
              </div>
              <div><dt>난이도</dt><dd><b>{props.difficulty === "hard" ? "어려움 (난이도 2.4× · 보상 2.4×)" : "일반"}</b></dd></div>
            </dl>
            <button type="button" className="camp-depart" onClick={() => { setStep("camp"); props.onGo(pick); }}>출정 ›</button>
          </div>
        )}
      </section>
    );
  }

  const panel = (() => {
    if (spot === "ger") return (
      <>
        <b>게르 · 휴식</b>
        <p>떠나 있는 동안에도 사냥이 이어집니다(최대 {props.rest.capHours}시간 · 마지막 클리어 STAGE {props.lastClearedStage} 기준). 쌓인 몫은 {NAMES.idleClaim}으로 받습니다.</p>
        {props.rest.claim && <button type="button" className="camp-rest-claim" onClick={props.onRestClaim}>{NAMES.idleClaim} 받기 · 은화 {props.rest.claim}</button>}
        <p>{NAMES.rift}에서는 방치 2시간치를 바로 받습니다.</p>
        {rift && <button type="button" className={rift.locked ? "is-locked" : undefined} onClick={openRift}>{rift.locked ? `${NAMES.rift} · ${riftLine}` : `${NAMES.rift} ›`}</button>}
      </>
    );
    if (spot === "kennel") {
      const h = props.herd, cap = ranchCapacity(h.ranchLevel), cost = ranchUpgradeCost(h.ranchLevel), maxed = h.ranchLevel >= RANCH_MAX_LEVEL;
      const party = resolveParty(h, props.pets, props.activePet);
      // 목장 넓히기 미리보기(시안 13, 2026-12-31) — 넓히면 무엇이 오르는지 단추 위에. 가호 상한 = 양 최대에서 받는 가호(목장 양 50마리마다 1%, 10% 까지)
      const next = h.ranchLevel + 1, blessCap = (l: number) => Math.round(ranchBlessing(ranchCapacity(l)) * 100);
      const who = (m: PartyMember | null, slot: string) => (
        <li key={slot}><small>{slot}</small><b>{m ? `${m.legacy?.name ?? (m.id in PET_DEFS ? PET_DEFS[m.id as PetId].name : ANIMAL.wolf.name)} Lv.${m.level}` : "비어 있음"}</b>{m && <em>{HERD_ROLE[m.role].name}</em>}</li>
      );
      return (
        <>
          <b>개집 · 목양견 편성 & 목장</b>
          <p>목장 양 {h.ranchSheep}/{cap}마리 · 가호 피해 -{Math.round(ranchBlessing(h.ranchSheep) * 100)}%</p>
          <ul className="camp-party">{who(party.dog, "목양견")}{who(party.aux, "보조")}</ul>
          <button type="button" className="camp-herd-go" onClick={() => props.onHerdRun("kennel")}>목양견 편성하기 ›</button>
          {!maxed && (
            <ul className="camp-ranch-next" aria-label="목장을 넓히면 오르는 것">
              <li>양 최대 <b>{cap} → {ranchCapacity(next)}</b></li>
              <li>출발 양 <b>{startFlock(h.ranchLevel)} → {startFlock(next)}</b></li>
              {blessCap(next) > blessCap(h.ranchLevel) && <li>가호 상한 <b>-{blessCap(h.ranchLevel)}% → -{blessCap(next)}%</b></li>}
            </ul>
          )}
          <button type="button" className="camp-ranch-up" disabled={maxed || h.wool < cost} onClick={() => props.onHerdSave((cur) => upgradeRanch(cur) ?? cur)}>{maxed ? "목장을 다 넓혔습니다" : `목장 넓히기 Lv.${next} · 양털 ${h.wool.toLocaleString()}/${cost.toLocaleString()}`}</button>
        </>
      );
    }
    if (spot === "specialMerchant") return (
      <>
        <b>비단길 특별 상인 {spMerchant.present ? <em className="sp-status-on">방문 중</em> : <em className="sp-status-off">부재중</em>}</b>
        {spMerchant.present ? (
          props.merchantNode ?? <p>희귀 보물을 싣고 잠시 들렀소! 특가 상품을 확인하시오.</p>
        ) : (
          <p>지금은 초원을 이동 중이오. 약 <b>{spMerchant.leftMin}분 뒤</b> 무작위 시간대에 다시 찾아올 예정이오.</p>
        )}
      </>
    );
    if (spot === "herald") return (
      <>
        <b>부족 전령</b>
        <p>칸께서 맡기신 일이 있습니다!</p>
        {props.heraldNode}
        <button type="button" className="camp-work-open" onClick={props.onWork}>일하기 ›</button>
        {expedition && <button type="button" className={expedition.locked ? "tab-locked" : ""} onClick={() => (expedition.locked ? locked(expedition) : props.onGo(expedition))}>{expedition.label} · {expedition.remaining} ›</button>}
      </>
    );
    if (spot === "banner") return (
      <>
        <b>출정 깃발</b>
        <p>스킬을 정비하고 정복 지도에서 원하는 지역과 던전을 고르세요.</p>
        <div className="camp-banner-row">
          <button type="button" onClick={props.onSkills}>스킬</button>
          <button type="button" onClick={() => props.onHerdRun("kennel")}>목양견</button>
          <button type="button" onClick={() => { setSpot(null); props.onForge(); }}>대장간</button>
        </div>
        <button type="button" className="camp-depart" onClick={() => { setSpot(null); setStep("map"); }}>출정 › 정복 지도</button>
      </>
    );
    return null;
  })();

  return (
    <section className="hub-page ger-camp" aria-label="목장">
      <div className={`camp-scene${spot ? " has-panel" : ""}`} style={{ "--camp-art": `url(${assetUrl("ui/camp/ranch.webp")})` } as CSSProperties} onClick={() => setSpot(null)}>
        <div className="camp-art">
          <RanchLife pets={props.pets} activePet={props.activePet} mounts={props.mounts ?? {}} activeMount={props.activeMount ?? ""} ranchSheep={props.herd.ranchSheep} />
          {(Object.keys(SPOTS) as SpotId[]).map((id) => {
            const [x, y, w, h] = SPOTS[id].box;
            const handleSpotClick = (e: React.MouseEvent) => {
              e.stopPropagation();
              // 양 우리 클릭 → 전용 목장 돌보기 & 양 떼 출정 화면으로 바로 이동!
              if (id === "pen") { setSpot(null); setStep("penCare"); return; }
              // 상인 클릭 → 미리보기 없이 전체 상점으로 바로 이동!
              if (id === "merchant") { setSpot(null); props.onShop(); return; }
              // 대장간 클릭 → 바로 대장간 이동!
              if (id === "smithy") { setSpot(null); props.onForge(); return; }
              setSpot((s) => (s === id ? null : id));
            };
            return (
              <button
                key={id}
                type="button"
                className={`camp-spot spot-${id} ${spot === id ? "on" : ""} ${id === "specialMerchant" && !spMerchant.present ? "is-away" : ""}`}
                data-spot={id}
                aria-expanded={spot === id}
                style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%` }}
                onClick={handleSpotClick}
              >
                {id === "smithy" && (
                  <img className="camp-prop-img prop-smithy" src={assetUrl("ui/camp/ranch-smithy.png")} alt="" aria-hidden="true" />
                )}
                {id === "specialMerchant" && (
                  <img className={`camp-prop-img prop-special ${spMerchant.present ? "" : "is-away"}`} src={assetUrl("ui/camp/special-merchant.png")} alt="" aria-hidden="true" />
                )}
                <span className="camp-plate">
                  {SPOTS[id].name}
                  {id === "pen" && <small className="camp-plate-n">양 {props.herd.ranchSheep}</small>}
                  {id === "specialMerchant" && <small className={`camp-plate-sp ${spMerchant.present ? "on" : "off"}`}>{spMerchant.present ? "방문!" : "부재"}</small>}
                  {dots[id] && <i className="hub-dot" aria-label="지금 할 수 있음" />}
                </span>
              </button>
            );
          })}
          {rift && (
            <button type="button" className={`camp-rift ${rift.locked ? "is-locked" : ""}`} data-camp="rift" onClick={(e) => { e.stopPropagation(); setSpot(null); openRift(); }}>
              <img src={assetUrl("ui/idle/rift.png")} alt="" aria-hidden="true" />
              <span><b>{NAMES.rift}</b><small>{riftLine}</small></span>
            </button>
          )}
        </div>
        {panel && <div className={`camp-panel at-${spot}`} role="dialog" aria-label={SPOTS[spot!].name} onClick={(e) => e.stopPropagation()}>{panel}</div>}
      </div>

      {/* 스테이지 등급(일반/어려움) + 출동 바 */}
      <div className="camp-depart-wrap">
        <div className="camp-diff-row" role="radiogroup" aria-label="스테이지 난이도">
          <button
            type="button"
            role="radio"
            aria-checked={props.difficulty === "normal"}
            className={`camp-diff-btn ${props.difficulty === "normal" ? "on" : ""}`}
            onClick={() => props.onDifficulty("normal")}
          >
            일반
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={props.difficulty === "hard"}
            className={`camp-diff-btn is-hard ${props.difficulty === "hard" ? "on" : ""}`}
            onClick={() => props.onDifficulty("hard")}
          >
            어려움 <em>난이도 2.4× · 보상 2.4×</em>
          </button>
        </div>
        <div className="camp-depart-bar">
          <button type="button" className="camp-stage-open" onClick={() => setStageWin(true)}><b>📜 스테이지</b><small>{props.stages.cleared > 0 ? `STAGE ${props.stages.cleared} 돌파` : "층 고르기"}</small></button>
          {props.depart.ongoing ? (
            <button type="button" className={`camp-go-challenge ${props.difficulty === "hard" ? "is-hard" : ""}`} onClick={() => props.onDepart(false)}>
              <b>⚔ 스테이지 출동</b><small>{props.difficulty === "hard" ? "어려움 " : ""}도전 STAGE {props.depart.challenge}</small>
            </button>
          ) : (
            <>
              <button type="button" className={`camp-go-hunt ${props.difficulty === "hard" ? "is-hard" : ""}`} onClick={() => props.onDepart(false)}>
                <b>⚔ 스테이지 출동</b><small>{props.difficulty === "hard" ? "어려움 · " : ""}STAGE {props.depart.stage} 전투 시작</small>
              </button>
              {props.depart.challenge !== null && (
                <button type="button" className={`camp-go-challenge ${props.difficulty === "hard" ? "is-hard" : ""}`} onClick={() => props.onDepart(true)}>
                  <b>도전</b><small>STAGE {props.depart.challenge}</small>
                </button>
              )}
            </>
          )}
        </div>
        {stageWin && <StageWindow cleared={props.stages.cleared} gated={props.stages.gated} ongoing={props.depart.ongoing} hard={props.difficulty === "hard"} onChallenge={() => props.onDepart(true)} onHunt={() => props.onDepart(false)} onClose={() => setStageWin(false)} />}
        <small className="camp-idle-note">자동사냥·방치 보상 효율은 마지막 클리어 STAGE {props.lastClearedStage} 기준으로 적용됩니다</small>
      </div>
    </section>
  );
}
