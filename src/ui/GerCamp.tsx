/**
 * 목장 메인 로비 + 양 우리 전용 돌보기 화면 (2026-12-31 개편)
 * - 메인 목장: 게르 · 대장간 · 양 우리 · 개집 · 특별 상인 · 상인(전체 상점 직행) · 전령 · 출정 깃발 + 일반/어려움 출동 바
 * - 양 우리 클릭 → 전용 신규 화면(`step === "penCare"`): 목동·양·펫·탈것이 초원 울타리 안을 살아 움직이며
 *   먹이주기 · 털갈이 · 오물 치우기 · 쓰다듬기 + 하단 '양 떼 출정하기' 버튼 제공
 */
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { assetUrl } from "../asset";
import type { HubCard } from "../titans/hubCards";
import type { TitanSkillId } from "../titans/model";
import { msUntilDailyReset } from "../events/eventSave";
import { formatDuration } from "../progression/idle";
import { ContentIcon } from "./ContentIcon";
import { SkillIcon } from "./SkillIcon";
import { NAMES } from "./names";
import { ANIMAL, HERD_ROLE, HERD_RUNS_PER_DAY, RANCH_MAX_LEVEL, ranchBlessing, ranchCapacity, ranchUpgradeCost, resolveParty, runsLeft, upgradeRanch, type HerdSave, type PartyMember } from "../herd/herdRules";
import { cleanPoopAction, feedRanchAction, loadRanchCare, petAnimalAction, saveRanchCare, shearRanchAction, specialMerchantStatus, tickRanchCare, type RanchCareState } from "../herd/ranchCare";
import { PET_DEFS, type PetId } from "../titans/pets";
import { MOUNT_DEFS, isMountId } from "../titans/mounts";
import horseSheetUrl from "./malgai-horse-v2.png";
import "./gerCamp.css";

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
  specialMerchant: { name: "특별 상인", box: [65, 39, 32, 15] },
  merchant: { name: "상인", box: [66, 56, 32, 16] },
  herald: { name: "전령", box: [5, 58, 28, 15] },
  banner: { name: "출정 깃발", box: [35, 58, 28, 17] },
};

/** 정복 지도(10지역, 60일 원정) — 아래(1지역)에서 위로 지그재그 배치 */
const MAP_NODES: [number, number][] = [
  [50, 91], [32, 82], [66, 73], [34, 64], [64, 55],
  [36, 46], [64, 37], [36, 28], [62, 19], [50, 10],
];

type Roamer = { id: string; x: number; y: number; faceLeft: boolean };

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
  day: string;
  onHerdRun: (mode: "pen" | "kennel") => void;
  onHerdSave: (fn: (h: HerdSave) => HerdSave) => void;
  onRanchReward?: (reward: { gold: number; wool: number; text: string }) => void;
  onForge: () => void;
  onWork: () => void;
  onShop: () => void;
  initialSpot?: SpotId;
  initialStep?: Step;
  onSkills: () => void;
  onGo: (card: Pick) => void;
  onLocked: (hint: string) => void;
  difficulty: "normal" | "hard";
  onDifficulty: (next: "normal" | "hard") => void;
  lastClearedStage: number;
  depart: { stage: number; challenge: number | null; ongoing: boolean };
  onDepart: (withChallenge: boolean) => void;
}) {
  const { areas, cards } = props;
  const herdLeft = runsLeft(props.herd, props.day);
  const [now, setNow] = useState(() => Date.now());
  const [care, setCare] = useState<RanchCareState>(() => tickRanchCare(loadRanchCare(props.userHash), Date.now()));
  const [floatMsg, setFloatMsg] = useState<{ id: number; text: string; x: number; y: number } | null>(null);
  const [petBounce, setPetBounce] = useState<string | null>(null);
  const [feedDrop, setFeedDrop] = useState<number>(0);

  // 양 우리 전용 화면 안 목동 · 양 · 펫 · 탈것 자유 배회 좌표
  const [roamers, setRoamers] = useState<Record<string, Roamer>>({
    shepherd: { id: "shepherd", x: 52, y: 58, faceLeft: false },
    mount: { id: "mount", x: 74, y: 46, faceLeft: true },
    pet: { id: "pet", x: 28, y: 66, faceLeft: false },
    "sheep-0": { id: "sheep-0", x: 24, y: 38, faceLeft: false },
    "sheep-1": { id: "sheep-1", x: 46, y: 34, faceLeft: true },
    "sheep-2": { id: "sheep-2", x: 68, y: 64, faceLeft: true },
    "sheep-3": { id: "sheep-3", x: 36, y: 54, faceLeft: false },
    "sheep-4": { id: "sheep-4", x: 80, y: 62, faceLeft: true },
  });

  const [step, setStep] = useState<Step>(props.initialStep ?? "camp");
  const [spot, setSpot] = useState<SpotId | null>(props.initialSpot ?? null);
  const [pick, setPick] = useState<Pick>(null);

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

  // 양 우리 화면이 열려 있을 때 목동과 동물들이 자연스럽게 울타리 안을 돌아다닌다
  useEffect(() => {
    if (step !== "penCare") return;
    const id = window.setInterval(() => {
      setRoamers((prev) => {
        const next: Record<string, Roamer> = { ...prev };
        for (const k of Object.keys(next)) {
          if (Math.random() > 0.62) continue;
          const cur = next[k];
          const nx = Math.max(14, Math.min(86, cur.x + (Math.random() - 0.5) * 34));
          const ny = Math.max(24, Math.min(78, cur.y + (Math.random() - 0.5) * 24));
          next[k] = { ...cur, x: nx, y: ny, faceLeft: nx < cur.x };
        }
        return next;
      });
    }, 1900);
    return () => window.clearInterval(id);
  }, [step]);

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
  const expedition = card("expedition"), dodge = card("dodge"), rift = card("rift");
  const locked = (c: HubCard) => { props.onLocked(c.lockHint ?? "아직 잠겨 있습니다"); };
  const openRift = () => { if (!rift) return; if (rift.locked) locked(rift); else props.onGo(rift); };
  const riftLine = !rift ? "" : rift.locked
    ? (rift.unlock && /^사냥터 STAGE \d+$/.test(rift.unlock.label) ? `${rift.unlock.label.replace("사냥터 ", "")}에 열립니다` : "아직 잠겨 있습니다")
    : rift.remaining.endsWith("완료") ? `${formatDuration(msUntilDailyReset() / 1000)} 뒤 초기화` : rift.remaining;
  const choose = (c: Pick) => { if (c?.locked) { locked(c); return; } setPick(c); setStep("ready"); };
  const back = () => setStep(step === "ready" ? "dungeon" : step === "dungeon" ? "map" : "camp");
  const tapArea = (a: CampArea) => {
    if (a.state === "here") { setStep("dungeon"); return; }
    if (a.state === "next" && dodge) { choose(dodge); return; }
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
    setFeedDrop(Date.now());
    // 먹이를 주면 동물들이 가운데 먹이통으로 모여든다!
    setRoamers((prev) => {
      const next: Record<string, Roamer> = { ...prev };
      Object.keys(next).forEach((k, idx) => {
        const angle = (idx / Math.max(1, Object.keys(next).length)) * Math.PI * 2;
        const tx = 50 + Math.cos(angle) * 20;
        const ty = 52 + Math.sin(angle) * 14;
        next[k] = { ...next[k], x: tx, y: ty, faceLeft: tx > 50 };
      });
      return next;
    });
    commitCare(res.next, { gold, wool: res.wool, text: `🌾 먹이 주기! +${gold}G${res.wool > 0 ? ` · 양털 +${res.wool}` : ""}` }, 50, 44);
  };
  const handleShear = () => {
    const res = shearRanchAction(care, Date.now(), Math.max(1, props.herd.ranchSheep));
    if (!res.ok) {
      const m = Math.max(1, Math.ceil(res.waitSec / 60));
      popFloat(`✂️ 털 자라는 중 (${m}분)`, 44, 46);
      return;
    }
    const gold = Math.max(25, props.lastClearedStage * 18);
    commitCare(res.next, { gold, wool: res.wool, text: `✂️ 털갈이! 양털 +${res.wool} · +${gold}G` }, 46, 42);
  };
  const handleClean = (poopId?: number) => {
    const res = cleanPoopAction(care, poopId);
    if (res.cleaned <= 0) {
      popFloat("✨ 우리가 아주 깨끗해요!", 52, 52);
      return;
    }
    const gold = res.cleaned * Math.max(20, props.lastClearedStage * 14);
    commitCare(res.next, { gold, wool: 0, text: `🧹 오물 정리! +${gold}G` }, 54, 52);
  };
  const handlePetTouch = (tag: string, x: number, y: number, label: string) => {
    setPetBounce(tag);
    window.setTimeout(() => setPetBounce((cur) => (cur === tag ? null : cur)), 420);
    const next = petAnimalAction(care, Date.now());
    const gold = Math.max(10, props.lastClearedStage * 8);
    commitCare(next, { gold, wool: 0, text: `♥ ${label} 기분 UP! +${gold}G` }, x, y);
  };

  const activePetName = props.activePet in PET_DEFS ? PET_DEFS[props.activePet as PetId].name : "목양견";
  const activeMountName = props.activeMount && isMountId(props.activeMount) ? MOUNT_DEFS[props.activeMount].name : "초원마";
  const sheepCount = Math.min(5, Math.max(2, props.herd.ranchSheep));

  /* ── 양 우리 전용 신규 화면 (목동 · 양 · 펫 · 탈것 돌보기 + 양 떼 출정) ── */
  if (step === "penCare") {
    const sh = roamers.shepherd;
    const mt = roamers.mount;
    const pt = roamers.pet;
    return (
      <section className="hub-page ger-camp camp-step step-penCare" aria-label="양 우리 돌보기">
        <header className="camp-step-head">
          <button type="button" className="camp-back" onClick={() => setStep("camp")} aria-label="뒤로">‹</button>
          <h3>양 우리 · 목장 돌보기</h3>
          <button type="button" className="camp-home" onClick={() => setStep("camp")}>목장</button>
        </header>

        <div className="pen-care-status">
          <span>🌾 포만감 <b>{Math.round(care.hunger)}%</b></span>
          <span>♥ 기분 <b>{Math.round(care.mood)}%</b></span>
          <span>🐑 양 <b>{props.herd.ranchSheep}</b></span>
          <span>🧶 양털 <b>{props.herd.wool.toLocaleString()}</b></span>
        </div>

        <div className="pen-care-stage" role="region" aria-label="양 우리 초원">
          <div className="pen-fence-top" aria-hidden="true" />
          {feedDrop > 0 && Date.now() - feedDrop < 1600 && (
            <span key={feedDrop} className="pen-feed-pile" aria-hidden="true">🌾🌾</span>
          )}
          {/* 자유롭게 배회하는 목동(유저) */}
          <button
            type="button"
            className={`pen-roamer is-shepherd ${sh.faceLeft ? "is-left" : ""} ${petBounce === "shepherd" ? "is-happy" : ""}`}
            style={{ left: `${sh.x}%`, top: `${sh.y}%` }}
            onClick={() => handlePetTouch("shepherd", sh.x, sh.y, "목동 말가이")}
          >
            <i className="pen-rider-art" style={{ backgroundImage: `url(${horseSheetUrl})` }} aria-hidden="true" />
            <small className="critter-tag">목동</small>
          </button>

          {/* 양 떼 */}
          {Array.from({ length: sheepCount }).map((_, idx) => {
            const key = `sheep-${idx}`;
            const r = roamers[key] ?? { id: key, x: 25 + idx * 14, y: 40 + (idx % 2) * 16, faceLeft: idx % 2 === 1 };
            return (
              <button
                key={key}
                type="button"
                className={`pen-roamer is-sheep ${r.faceLeft ? "is-left" : ""} ${petBounce === key ? "is-happy" : ""}`}
                style={{ left: `${r.x}%`, top: `${r.y}%` }}
                aria-label="초원 양 쓰다듬기"
                onClick={() => handlePetTouch(key, r.x, r.y, "초원 양")}
              >
                <span className="critter-emoji" aria-hidden="true">🐑</span>
                {shearReady && idx === 0 && <em className="critter-badge">털갈이!</em>}
              </button>
            );
          })}

          {/* 장착 펫 */}
          <button
            type="button"
            className={`pen-roamer is-pet ${pt.faceLeft ? "is-left" : ""} ${petBounce === "pet" ? "is-happy" : ""}`}
            style={{ left: `${pt.x}%`, top: `${pt.y}%` }}
            onClick={() => handlePetTouch("pet", pt.x, pt.y, activePetName)}
          >
            <span className="critter-emoji" aria-hidden="true">🐕</span>
            <small className="critter-tag">{activePetName}</small>
          </button>

          {/* 장착 탈것 */}
          <button
            type="button"
            className={`pen-roamer is-mount ${mt.faceLeft ? "is-left" : ""} ${petBounce === "mount" ? "is-happy" : ""}`}
            style={{ left: `${mt.x}%`, top: `${mt.y}%` }}
            onClick={() => handlePetTouch("mount", mt.x, mt.y, activeMountName)}
          >
            <img className="critter-horse-img" src={assetUrl("ui/buttons/nav-pet-horse.png")} alt="" aria-hidden="true" />
            <small className="critter-tag">{activeMountName}</small>
          </button>

          {/* 오물 */}
          {care.poops.map((p) => (
            <button
              key={p.id}
              type="button"
              className="ranch-poop"
              style={{ left: `${p.x}%`, top: `${p.y}%` }}
              aria-label="오물 치우기"
              onClick={() => handleClean(p.id)}
            >
              💩
            </button>
          ))}

          {floatMsg && (
            <span key={floatMsg.id} className="ranch-float-msg" style={{ left: `${floatMsg.x}%`, top: `${floatMsg.y}%` }}>
              {floatMsg.text}
            </span>
          )}
          <div className="pen-fence-bottom" aria-hidden="true" />
        </div>

        {/* 4종 돌보기 버튼 */}
        <div className="pen-care-actions">
          <button type="button" className="ranch-care-btn" onClick={handleFeed}>
            <span>🌾</span><b>먹이주기</b>
          </button>
          <button type="button" className={`ranch-care-btn ${shearReady ? "is-ready" : ""}`} onClick={handleShear}>
            <span>✂️</span><b>털갈이</b>
          </button>
          <button type="button" className={`ranch-care-btn ${care.poops.length > 0 ? "is-ready" : ""}`} onClick={() => handleClean()}>
            <span>🧹</span><b>오물{care.poops.length > 0 ? `(${care.poops.length})` : ""}</b>
          </button>
          <button type="button" className="ranch-care-btn" onClick={() => handlePetTouch("mount", mt.x, mt.y, activeMountName)}>
            <span>💛</span><b>쓰다듬기</b>
          </button>
        </div>

        {/* 양 떼 출정하기 버튼 */}
        <button type="button" className="pen-care-depart" onClick={() => props.onHerdRun("pen")}>
          <b>🐑 양 떼 출정하기 ›</b>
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
      const who = (m: PartyMember | null, slot: string) => (
        <li key={slot}><small>{slot}</small><b>{m ? `${m.legacy?.name ?? (m.id in PET_DEFS ? PET_DEFS[m.id as PetId].name : ANIMAL.wolf.name)} Lv.${m.level}` : "비어 있음"}</b>{m && <em>{HERD_ROLE[m.role].name}</em>}</li>
      );
      return (
        <>
          <b>개집 · 목양견 편성 & 목장</b>
          <p>목장 양 {h.ranchSheep}/{cap}마리 · 가호 피해 -{Math.round(ranchBlessing(h.ranchSheep) * 100)}%</p>
          <ul className="camp-party">{who(party.dog, "목양견")}{who(party.aux, "보조")}</ul>
          <button type="button" className="camp-herd-go" onClick={() => props.onHerdRun("kennel")}>목양견 편성하기 ›</button>
          <button type="button" className="camp-ranch-up" disabled={maxed || h.wool < cost} onClick={() => props.onHerdSave((cur) => upgradeRanch(cur) ?? cur)}>{maxed ? "목장을 다 넓혔습니다" : `목장 넓히기 · 양털 ${cost.toLocaleString()}`}</button>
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
        <small className="camp-idle-note">자동사냥·방치 보상 효율은 마지막 클리어 STAGE {props.lastClearedStage} 기준으로 적용됩니다</small>
      </div>
    </section>
  );
}
