/**
 * 목장 메인 로비 + 양 우리 전용 돌보기 화면 (2026-12-31 개편)
 * - 메인 목장: 게르 · 대장간 · 양 우리 · 개집 · 특별 상인 · 상인(전체 상점 직행) · 전령 · 출정 깃발 · 차원 균열 문
 *   (일반/어려움 · 스테이지 출동 · 도전 줄은 2026-12-31 에 걷었다 — 사용자: "삭제하고 그냥 자동 사냥으로 진행하게". 사냥터는 출정 깃발로 간다)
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
import { choreAction, cleanPoopAction, CHORE_COOLDOWN_MS, cutGrassAction, feedRanchAction, loadRanchCare, petAnimalAction, ranchChores, saveRanchCare, shearRanchAction, tickRanchCare, type RanchCareState, type RanchChoreId } from "../herd/ranchCare";
import { PET_DEFS, petName, petStageOf, type PetId } from "../titans/pets";
import { MOUNT_DEFS, isMountId, type MountId } from "../titans/mounts";
import type { PenMode, PenStation } from "../herd/RanchPen";
import { RanchLife } from "../herd/RanchLife";
import { msUntilNextPeriod } from "../titans/campMerchant";
import "./gerCamp.css";

/** 양 우리 3D 섬 — 처음 화면 용량을 지키려 양 우리에 들어갈 때 불러온다 */
const RanchPen = lazy(() => import("../herd/RanchPen"));

/** hint — 잠긴 지역을 탭했을 때 보여줄 그 땅의 차별성 1줄(적 · 대장, 2027-01-01 라이브 점검: "잠긴 지역 조건 미표시") */
export type CampArea = { id: string; name: string; state: "done" | "here" | "open" | "next" | "locked"; note: string; hint: string };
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
  merchant: { name: "상점", box: [65, 39, 32, 15] },
  specialMerchant: { name: "대상단 특가", box: [64, 65, 35, 17.5] },   // 그림 층 ranch-special(낙타 · 보라 천막) 자리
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
  /** 게르 식사 버프(2027-01-02, progression/mealBuff) — 무료 1일 1회 + 광고 연장, 전투력 +20% 한시 */
  meal: { active: boolean; remainingMs: number; freeClaimed: boolean; adAvailability: "free" | "ad" | "none" };
  onMealFree: () => void;
  onMealAd: () => void;
  heraldNode: ReactNode;
  /** 특별 상인 — 상점 특가 칸으로 바로 간다(2026-12-31). 이름판에는 다음 진열까지 남은 시간 */
  onSpecialMerchant: () => void;
  dots: Partial<Record<SpotId, boolean>>;
  herd: HerdSave;
  pets: Partial<Record<PetId, number>>;
  /** 펫 진화 단계(titans/pets PET_EVOLVE) — 목장 첫 화면이 단계 그림을 그린다 */
  petStages?: Partial<Record<PetId, number>>;
  activePet: string;
  activeMount?: string;
  /** 가진 탈것(레벨) — 목장 첫 화면에 가진 펫 · 탈것 · 양이 돌아다닌다(herd/RanchLife, 2026-12-31) */
  mounts?: Partial<Record<MountId, number>>;
  /** 목장 그림 속 실시간 사냥 창(herd/CampHuntLive, 2026-12-31) — TitansGame 이 사냥 상태를 채워 넘긴다 */
  huntLive?: ReactNode;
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
  /** 지도 "다음 땅" 칸 — 지역마다 다른 게이트로 연다(2027-01-02, 나담 활쏘기 · 초원 수비전 · 목동 런 번갈아) */
  onNextArea: () => void;
  /** 지금 게이트 콘텐츠 이름(progression/idle gateContentLabel) — 출정깃발 팝업 단추 글자 */
  gateLabel: string;
  onSkills: () => void;
  onGo: (card: Pick) => void;
  onLocked: (hint: string) => void;
  lastClearedStage: number;
}) {
  const { areas, cards } = props;
  const herdLeft = runsLeft(props.herd, props.day);
  const [now, setNow] = useState(() => Date.now());
  const [care, setCare] = useState<RanchCareState>(() => tickRanchCare(loadRanchCare(props.userHash), Date.now()));
  const [floatMsg, setFloatMsg] = useState<{ id: number; text: string; x: number; y: number } | null>(null);
  const [penMode, setPenMode] = useState<PenMode>("home");
  const [mowCue, setMowCue] = useState(0);
  const [choresOpen, setChoresOpen] = useState(false);

  const [step, setStep] = useState<Step>(props.initialStep ?? "camp");
  const [spot, setSpot] = useState<SpotId | null>(props.initialSpot ?? null);
  const [pick, setPick] = useState<Pick>(() => (props.initialPick ? cards.find((c) => c.id === props.initialPick) ?? null : null));
  useEffect(() => { if (step !== "penCare") setPenMode("home"); }, [step]);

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

  const spLeft = formatDuration(msUntilNextPeriod(now) / 1000 + 59);   // 15초마다 다시 그려 분 단위로(올림)
  const shearReady = now >= care.shearReadyAt;
  // 목장 빨간 점 우선순위 단일화(2026-12-31): 여러 곳에 동시에 떠 우선순위가 흐려지지 않도록 가장 급한 1곳만 표시
  const rawDots: Partial<Record<SpotId | "rift", boolean>> = {
    ger: !!props.rest.claim,
    pen: herdLeft > 0 || shearReady || care.poops.length > 0,
    herald: !!props.dots.herald,
    banner: !!props.dots.banner,
    rift: !!cards.find((c) => c.id === "rift")?.dot,
  };
  const topDotKey = (["ger", "pen", "herald", "banner", "rift"] as const).find((k) => rawDots[k]) ?? null;
  const dots: Partial<Record<SpotId, boolean>> = topDotKey && topDotKey !== "rift" ? { [topDotKey]: true } : {};
  const riftTopDot = topDotKey === "rift";
  const card = (id: HubCard["id"]) => cards.find((c) => c.id === id);
  const dungeons = cards.filter((c) => c.id !== "forge" && c.id !== "expedition");
  const expedition = card("expedition"), rift = card("rift");
  const locked = (c: HubCard) => { props.onLocked(c.lockHint ?? "아직 잠겨 있습니다"); };
  const openRift = () => { if (!rift) return; if (rift.locked) locked(rift); else props.onGo(rift); };
  const riftLine = !rift ? "" : rift.locked
    ? (rift.unlock && /^사냥터 STAGE \d+$/.test(rift.unlock.label) ? `${rift.unlock.label.replace("사냥터 ", "")}에 열립니다` : "아직 잠겨 있습니다")
    : rift.remaining.endsWith("완료") ? `${formatDuration(msUntilDailyReset() / 1000)} 뒤 초기화` : rift.remaining;
  // 그림 속 균열 자리의 이름표 둘째 줄 — 자리가 좁아(그림 폭의 29%) 창 안 단추(riftLine)보다 짧게 적는다. 길면 360 폭에서 게르 이름표를 덮었다
  const riftPlate = !rift ? "" : rift.locked
    ? (rift.unlock && /^사냥터 STAGE \d+$/.test(rift.unlock.label) ? `${rift.unlock.label.replace("사냥터 ", "")} 해금` : "잠김")
    : rift.remaining.endsWith("완료") ? `${formatDuration(msUntilDailyReset() / 1000)} 뒤` : rift.remaining;
  const choose = (c: Pick) => { if (c?.locked) { locked(c); return; } setPick(c); setStep("ready"); };
  const back = () => setStep(step === "ready" ? "dungeon" : step === "dungeon" ? "map" : "camp");
  const tapArea = (a: CampArea) => {
    if (a.state === "here") { setStep("dungeon"); return; }
    if (a.state === "next") { props.onNextArea(); return; }
    props.onLocked(a.state === "done" ? `${a.name}: 이미 정복한 땅입니다` : a.state === "open" ? `${a.name}: 사냥터에서 대장을 넘으면 닿아요 · ${a.hint}` : `${a.name}: 앞 지역을 먼저 정복하세요 · ${a.hint}`);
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
  /** combo 1 · 2 · 3단(RanchPen 문지르기 연속 적중) — 2027-01-02 라이브 피드백 "콤보 보너스가 완료 뒤에도 유지돼야" */
  const handleShear = (combo = 1) => {
    const res = shearRanchAction(care, Math.max(1, props.herd.ranchSheep), Date.now());
    if (!res.ok) {
      const m = Math.max(1, Math.ceil(res.waitSec / 60));
      popFloat(`✂️ 털 자라는 중 (${m}분)`, 48, 46);
      return;
    }
    const comboMul = combo >= 3 ? 1.3 : combo >= 2 ? 1.15 : 1;
    const wool = Math.round(res.wool * comboMul);
    const gold = Math.max(25, props.lastClearedStage * 18);
    commitCare(res.next, { gold, wool, text: `✂️ 털갈이! 양털 +${wool}${combo > 1 ? ` (콤보 ×${combo})` : ""} · +${gold}G` }, 48, 42);
  };
  /** 다 깎기 전 50 · 80% 중간 보상 — 2027-01-02 라이브 피드백 "80% 전까진 보상이 안 보인다". shearReadyAt(재자람 쿨타임)은 그대로 두고 양털만 준다 */
  const handleShearMilestone = (pct: 50 | 80) => {
    const wool = pct === 80 ? 10 : 6;
    props.onHerdSave((h) => ({ ...h, wool: h.wool + wool }));
    popFloat(`✂️ ${pct}%! 양털 +${wool}`, 48, 42);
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

  const activePetName = props.activePet in PET_DEFS ? petName(props.activePet as PetId, petStageOf(props.petStages, props.activePet)) : "목양견";
  const activeMountName = props.activeMount && isMountId(props.activeMount) ? MOUNT_DEFS[props.activeMount].name : "초원마";
  const sheepCount = props.herd.ranchSheep;
  const tamedCount = props.herd.tamed.length + Object.values(props.pets).filter((lv) => (lv ?? 0) > 0).length;
  // 풀은 시시각각 자라니 섬 글자와 같게 지금 시각으로 센다
  const chores = ranchChores(care, { sheep: sheepCount, tamed: tamedCount }, Date.now());
  const handleGrassCut = (cutAt: number[]) => setCare((prev) => { const next = cutGrassAction(prev, cutAt); saveRanchCare(props.userHash, next); return next; });

  /** 목장 일을 마치면 일하기 10분 보너스가 차 있을 때 같이 받는다(E. 일하기 = 목장 일감) */
  const choreBonus = (x: number, y: number) => {
    const gold = props.onChoreBonus?.() ?? 0;
    if (gold > 0) window.setTimeout(() => popFloat(`일하기 보너스 +${gold.toLocaleString()}G`, x, y), 1400);
  };
  /** 목장 일감 — 섬 위 일감 자리와 일감 목록이 같이 부른다. 조건(양 수 · 털 · 길들인 동물)이 안 맞으면 까닭만 띄운다 */
  const doChore = (id: RanchChoreId) => {
    const c = chores.find((x) => x.id === id);
    if (!c) return;
    if (c.state !== "ready") { popFloat(`${c.icon} ${c.note}`, 50, 40); return; }
    setChoresOpen(false);
    if (id === "shear") { setPenMode("shear"); return; }
    if (id === "mow") { setPenMode("home"); setMowCue((n) => n + 1); return; }
    if (id === "clean") { handleClean(); return; }
    const stage = props.lastClearedStage;
    const reward = id === "milk"
      ? { gold: Math.max(20, stage * 14), wool: 0, text: `🥛 양젖 ${Math.min(9, Math.ceil(sheepCount / 3))}통! +${Math.max(20, stage * 14)}G` }
      : id === "wood"
        ? { gold: Math.max(20, stage * 14), wool: 0, text: `🪵 장작 한 짐! +${Math.max(20, stage * 14)}G` }
        : { gold: Math.max(15, stage * 10), wool: 4, text: `🐺 길들인 동물 돌보기! 양털 +4 · +${Math.max(15, stage * 10)}G` };
    commitCare(choreAction(care, id, CHORE_COOLDOWN_MS[id] ?? 0, id === "tamed" ? 8 : 4), reward, 50, 40);
    choreBonus(50, 30);
  };
  /** 섬 위 일감 자리 */
  const openStation = (id: PenStation) => doChore(id);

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
              grassCutAt={care.grassCutAt}
              onGrassCut={handleGrassCut}
              mowCue={mowCue}
              petId={props.activePet}
              petStage={petStageOf(props.petStages, props.activePet)}
              petName={activePetName}
              mountId={props.activeMount ?? "horse"}
              mountName={activeMountName}
              onCleanPoop={(id) => handleClean(id)}
              onShearDone={(combo) => { handleShear(combo); choreBonus(48, 30); setPenMode("home"); }}
              onShearMilestone={handleShearMilestone}
              onMowDone={() => { handleFeed(); choreBonus(50, 30); }}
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

        {/* 손일 넷 — 털 깎기 · 풀 베기 · 교감 · 일감 (나노바나나 초원 아이콘) */}
        <div className="pen-care-actions">
          <button type="button" className={`ranch-care-btn ${chores[0].state === "ready" ? "is-ready" : ""}`} onClick={() => openStation("shear")}>
            <img className="ranch-care-ico" src={assetUrl("ui/steppe-icons/shear.png")} alt="" aria-hidden="true" />
            <b>{chores[0].state === "wait" ? chores[0].note : "털 깎기"}</b>
          </button>
          <button type="button" className={`ranch-care-btn ${care.hunger < 70 && chores[1].state === "ready" ? "is-ready" : ""}`} onClick={() => openStation("mow")}>
            <img className="ranch-care-ico" src={assetUrl("ui/steppe-icons/mow.png")} alt="" aria-hidden="true" />
            <b>풀 베기</b>
          </button>
          <button type="button" className="ranch-care-btn" onClick={() => setPenMode(penMode === "bond" ? "home" : "bond")}>
            <img className="ranch-care-ico" src={assetUrl("ui/steppe-icons/bond.png")} alt="" aria-hidden="true" />
            <b>교감</b>
          </button>
          <button type="button" className={`ranch-care-btn ${choresOpen ? "is-open" : ""}`} aria-expanded={choresOpen} onClick={() => setChoresOpen((o) => !o)}>
            <img className="ranch-care-ico" src={assetUrl("ui/steppe-icons/chores.png")} alt="" aria-hidden="true" />
            <b>일감 {chores.filter((c) => c.state === "ready").length}</b>
          </button>
        </div>
        {choresOpen && (
          <ul className="ranch-chores" aria-label="목장 일감">
            {chores.map((c) => (
              <li key={c.id}>
                <button type="button" className={`ranch-chore is-${c.state}`} onClick={() => doChore(c.id)}>
                  <span aria-hidden="true">{c.state === "locked" ? "🔒" : c.icon}</span><b>{c.name}</b><small>{c.note}</small>
                </button>
              </li>
            ))}
          </ul>
        )}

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
            </dl>
            <button type="button" className="camp-depart" onClick={() => { setStep("camp"); props.onGo(pick); }}>출정 ›</button>
          </div>
        )}
      </section>
    );
  }

  const panel = (() => {
    const head = (title: string, sub?: string) => (
      <div className="camp-panel-head">
        <div className="camp-panel-title">
          <b>{title}</b>
          {sub && <span className="camp-panel-sub">{sub}</span>}
        </div>
        <button type="button" className="camp-panel-x" onClick={() => setSpot(null)} aria-label="패널 닫기">×</button>
      </div>
    );
    if (spot === "ger") return (
      <>
        {head("게르 · 휴식", `최대 ${props.rest.capHours}시간 · STAGE ${props.lastClearedStage} 기준`)}
        <p className="camp-summary">부재 중 자동 사냥 몫은 {NAMES.idleClaim}으로, {NAMES.rift}에서는 방치 2시간치를 즉시 받습니다.</p>
        <div className="camp-panel-actions">
          {props.rest.claim && <button type="button" className="camp-rest-claim" onClick={props.onRestClaim}>{NAMES.idleClaim} · {props.rest.claim}</button>}
          {rift && <button type="button" className={rift.locked ? "is-locked" : "is-primary"} onClick={openRift}>{rift.locked ? `${NAMES.rift} · ${riftLine}` : `${NAMES.rift} ›`}</button>}
        </div>
        {/* 게르 식사(2027-01-02) — 화롯불 앞 식사로 전투력 한시 버프. 무료 1일 1회 + 광고 연장(idleBoostUntil과 같은 배선) */}
        <p className="camp-summary">🍲 식사하면 전투력 +20%{props.meal.active ? ` · 남은 ${formatDuration(props.meal.remainingMs / 1000)}` : ""}</p>
        <div className="camp-panel-actions">
          <button type="button" className={props.meal.freeClaimed ? "is-locked" : "is-primary"} disabled={props.meal.freeClaimed} onClick={props.onMealFree}>
            {props.meal.freeClaimed ? "식사 완료 · 내일 또" : "식사하기 · 무료"}
          </button>
          {props.meal.adAvailability !== "none" && (
            <button type="button" onClick={props.onMealAd}>광고 보고 +30분</button>
          )}
        </div>
      </>
    );
    if (spot === "kennel") {
      const h = props.herd, cap = ranchCapacity(h.ranchLevel), cost = ranchUpgradeCost(h.ranchLevel), maxed = h.ranchLevel >= RANCH_MAX_LEVEL;
      const party = resolveParty(h, props.pets, props.activePet);
      const next = h.ranchLevel + 1, blessCap = (l: number) => Math.round(ranchBlessing(ranchCapacity(l)) * 100);
      const who = (m: PartyMember | null, slot: string) => (
        <li key={slot}>
          <small>{slot}</small>
          <b>{m ? `${m.legacy?.name ?? (m.id in PET_DEFS ? PET_DEFS[m.id as PetId].name : ANIMAL.wolf.name)} Lv.${m.level}` : "비어 있음"}</b>
          {m && <em>{HERD_ROLE[m.role].name}</em>}
        </li>
      );
      return (
        <>
          {head("개집 · 목양견 & 목장", `양 ${h.ranchSheep}/${cap} · 가호 -${Math.round(ranchBlessing(h.ranchSheep) * 100)}%`)}
          <ul className="camp-party">{who(party.dog, "목양견")}{who(party.aux, "보조")}</ul>
          {!maxed && (
            <ul className="camp-ranch-next is-inline" aria-label="목장을 넓히면 오르는 것">
              <li>양 최대 <b>{cap}→{ranchCapacity(next)}</b></li>
              <li>출발 양 <b>{startFlock(h.ranchLevel)}→{startFlock(next)}</b></li>
              {blessCap(next) > blessCap(h.ranchLevel) && <li>가호 <b>-{blessCap(h.ranchLevel)}→-{blessCap(next)}%</b></li>}
            </ul>
          )}
          <div className="camp-panel-actions is-two">
            <button type="button" className="camp-herd-go" onClick={() => props.onHerdRun("kennel")}>목양견 편성 ›</button>
            <button type="button" className="camp-ranch-up" disabled={maxed || h.wool < cost} onClick={() => props.onHerdSave((cur) => upgradeRanch(cur) ?? cur)}>{maxed ? "최대 확장" : `넓히기 Lv.${next} (${h.wool.toLocaleString()}/${cost.toLocaleString()})`}</button>
          </div>
        </>
      );
    }
    if (spot === "herald") return (
      <>
        {head("부족 전령", "칸의 의뢰 · 패스 · 목장 일감")}
        <div className="camp-herald-wrap">{props.heraldNode}</div>
        <div className={`camp-panel-actions${expedition ? " is-two" : ""}`}>
          <button type="button" className="camp-work-open" onClick={() => { setSpot(null); setStep("penCare"); setChoresOpen(true); }}>목장 일감 ›</button>
          {expedition && <button type="button" className={expedition.locked ? "tab-locked" : "is-sub"} onClick={() => (expedition.locked ? locked(expedition) : props.onGo(expedition))}>{expedition.label} · {expedition.remaining} ›</button>}
        </div>
      </>
    );
    if (spot === "banner") return (
      <>
        {head("출정 깃발", "원하는 전장으로 바로 출정")}
        <div className="camp-banner-quick">
          <button type="button" className="camp-quick-btn is-main" onClick={() => { setSpot(null); props.onGo(null); }}>
            <b><img className="camp-quick-ico" src={assetUrl("ui/steppe-icons/attack.png")} alt="" aria-hidden="true" /> 사냥터 바로가기</b><small>{props.hereName}</small>
          </button>
          {/* 차원 균열은 그림 속 독립 아이콘으로 이미 열려 있어 여기선 뺀다(2027-01-01, 사용자: "팝업에 차균 제거") */}
          {dungeons.filter((c) => !c.locked && c.id !== "rift").slice(0, 3).map((c) => (
            <button key={c.id} type="button" className="camp-quick-btn" onClick={() => { setSpot(null); props.onGo(c); }}>
              <b>{c.label}</b><small>{c.remaining}</small>
            </button>
          ))}
        </div>
        {/* 스킬은 뺐다(2027-01-01, 사용자: "팝업에 … 스킬 제거") — 남은 둘만 나란히 */}
        <div className="camp-banner-row">
          <button type="button" className="camp-quick-btn" onClick={() => { setSpot(null); props.onNextArea(); }}>관문 · {props.gateLabel}</button>
          <button type="button" className="camp-quick-btn" onClick={() => { setSpot(null); setStep("map"); }}>정복 지도</button>
        </div>
      </>
    );
    return null;
  })();

  return (
    <section className="hub-page ger-camp" aria-label="목장">
      <div className={`camp-scene${spot ? " has-panel" : ""}`} style={{ "--camp-art": `url(${assetUrl("ui/camp/ranch.webp")})` } as CSSProperties} onClick={() => setSpot(null)}>
        <div className="camp-art">
          {/* 그림 층(scripts/retro/camp-ranch-props.mjs) — 바탕과 같은 크기라 그대로 겹친다. 동물(RanchLife)보다 먼저 그려 동물이 앞에 선다 */}
          {rift && <img className={`camp-layer ${rift.locked ? "is-dim" : ""}`} src={assetUrl("ui/camp/ranch-rift.webp")} alt="" aria-hidden="true" />}
          <img className="camp-layer" src={assetUrl("ui/camp/ranch-special.webp")} alt="" aria-hidden="true" />
          {/* 정복 지도 팻말(2027-01-01, scripts/retro/camp-ranch-map.mjs) — 나노바나나로 받아 오려낸 층 */}
          <img className="camp-layer" src={assetUrl("ui/camp/ranch-map.webp")} alt="" aria-hidden="true" />
          <RanchLife pets={props.pets} petStages={props.petStages} activePet={props.activePet} mounts={props.mounts ?? {}} activeMount={props.activeMount ?? ""} ranchSheep={props.herd.ranchSheep} />
          {(Object.keys(SPOTS) as SpotId[]).map((id) => {
            const [x, y, w, h] = SPOTS[id].box;
            const handleSpotClick = (e: React.MouseEvent) => {
              e.stopPropagation();
              // 양 우리 클릭 → 전용 목장 돌보기 & 양 떼 출정 화면으로 바로 이동!
              if (id === "pen") { setSpot(null); setStep("penCare"); return; }
              // 상인 클릭 → 미리보기 없이 전체 상점으로 바로 이동!
              if (id === "merchant") { setSpot(null); props.onShop(); return; }
              // 특별 상인도 같은 길 — 상점 특가 칸(2026-12-31 사용자: "특별상인도 일반상점처럼 전체이동으로")
              if (id === "specialMerchant") { setSpot(null); props.onSpecialMerchant(); return; }
              // 대장간 클릭 → 바로 대장간 이동!
              if (id === "smithy") { setSpot(null); props.onForge(); return; }
              setSpot((s) => (s === id ? null : id));
            };
            return (
              <button
                key={id}
                type="button"
                className={`camp-spot spot-${id} ${spot === id ? "on" : ""}`}
                data-spot={id}
                aria-expanded={spot === id}
                style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%` }}
                onClick={handleSpotClick}
              >
                {id === "smithy" && (
                  <img className="camp-prop-img prop-smithy" src={assetUrl("ui/camp/ranch-smithy.png")} alt="" aria-hidden="true" />
                )}
                <span className="camp-plate">
                  {SPOTS[id].name}
                  {id === "pen" && <small className="camp-plate-n">양 {props.herd.ranchSheep}</small>}
                  {id === "specialMerchant" && <small className="camp-plate-sp on">{spLeft}</small>}
                  {dots[id] && <i className="hub-dot" aria-label="지금 할 수 있음" />}
                </span>
              </button>
            );
          })}
          {/* 차원 균열 — 그림 속 균열 문(층 ranch-rift)이 누르는 자리다. 예전엔 하늘 오른쪽 위 알약 단추였다(2026-12-31 사용자: "차원균열도 … 다른 이미지로") */}
          {rift && (
            <button type="button" className={`camp-spot spot-rift camp-rift ${rift.locked ? "is-locked" : ""}`} data-camp="rift" style={{ left: "1%", top: "12.5%", width: "29%", height: "19.5%" }} onClick={(e) => { e.stopPropagation(); setSpot(null); openRift(); }}>
              <span className="camp-plate"><b>{NAMES.rift}{riftTopDot && <i className="hub-dot" aria-label="지금 할 수 있음" />}</b><small>{riftPlate}</small></span>
            </button>
          )}
          {/* 정복 지도 — 목장 안 독립 아이콘(2027-01-01, 사용자: "정복지도 목장 안에 다른 아이콘"). 그림 속 지도 팻말(camp-layer ranch-map.webp, x69-86%·y71-80%)이
              대상단 특가 박스(x64-99%·y65-82.5%)에 통째로 묻혀 있어, 자리만 그대로면 특가 단추 클릭 영역을 그만큼 가로챈다.
              2027-01-02 사용자: "실제 지도 위로 두되 대상단 특가랑 안 겹치게 위로" — 그림은 그대로 두고(카라반·지도가 함께 있는 구도가 자연스럽다),
              단추만 대장간(y21-38%)과 대상단 특가(y65-82.5%) 사이 빈 틈(상점 박스 y39-54% 바로 아래)으로 올렸다.
              2027-01-02 사용자(추가): "겹치진 않는데 지도 이미지랑 너무 떨어져 있음" — 틈의 위쪽 절반에 두던 것을 특가 박스 시작선(65%)에 바짝 붙여
              틈의 아래쪽 끝까지 내렸다 — 겹치지 않는 한도 내에서 그림과 가장 가까운 자리.
              2027-01-02 사용자(또): "조금더 내려주고 겹치지 않게" — 상점 박스(54% 끝)와 너무 붙어 보였다. 높이를 8%→6%로 줄이고
              아래쪽(특가 시작선 65%)은 그대로 둔 채 위쪽만 내려 상점과 틈을 더 벌렸다(59~65%) */}
          <button type="button" className="camp-spot spot-map" data-camp="map" style={{ left: "69%", top: "59%", width: "18%", height: "6%" }} onClick={(e) => { e.stopPropagation(); setSpot(null); setStep("map"); }}>
            <span className="camp-plate">정복 지도</span>
          </button>
        </div>
        {/* 실시간 사냥 창은 그림 밖(장면 맨 위) — 화면이 길면 그림이 아래에 붙고 위 하늘 자리를 이 창이 채운다(herd/campHuntLive.css) */}
        {props.huntLive}
        {panel && <div className={`camp-panel at-${spot}`} role="dialog" aria-label={SPOTS[spot!].name} onClick={(e) => e.stopPropagation()}>{panel}</div>}
      </div>
    </section>
  );
}
