/**
 * 방치 산출 공식 — S · R · M · T
 *
 *   초당 산출 = killGold(S) × R × M      누적 상한 = T 시간
 *
 *   S  현재 사냥터 스테이지   ← titans      · 상한 지역은 dodge가 연다
 *   R  방치 효율 (기본 0.10)  ← beat        · 스킬 슬롯 해금 → 최대 0.25
 *   M  산출 배율 (기본 1.00)  ← forge + 환생 + 성벽 → 최대 3.00
 *   T  누적 시간 캡 (기본 8h) ← dodge + 출석 → 최대 14h
 *
 * 4개 콘텐츠가 서로 다른 변수 하나씩을 담당한다. 자세한 근거는 IDLE_REDESIGN.md.
 */
import { idleStageCap } from "./stageChallenge";
import { chapterStageLabel } from "../game/stageLabel";
import { activeMountIdle } from "../titans/mounts";
import type { SkillId } from "../beat/rpg";
import { BEAT_ON } from "../beat/beatOn";
import {
  HUNTING_AREAS,
  killGoldOldUnit,
  type TitanSkillId,
  type TitanSkillSlot,
  huntingArea,
} from "../titans/model";
import { fieldedParty, partySynergies } from "../titans/allies";
import { activePetEffect } from "../titans/pets";
import { CHARACTER_PASSIVE, PATRON } from "../economy/productCatalog";
import { starMilestoneMultiplier } from "./collection";
import type { CharacterProgress } from "./model";
import { treeIdleMult } from "./crystalTree";
import { relicEffects } from "../titans/relics";
import { COIN_UNIT } from "../economy/units";
import { ladderOpen, ladderLockLine } from "./ladder";
import { NAMES } from "../ui/names";

/** 일반 성문 방어 스테이지 수 — T 보너스의 상한 근거. */
/** 방치 시간 보너스를 주는 원정 스테이지 수 — 50 스테이지가 된 뒤에도(2026-10-02) 예전처럼 앞 4 스테이지까지만 (방치 경제를 그대로 둔다) */
const DODGE_STAGE_COUNT = 4;

export const IDLE = {
  /** 현행 `awaySeconds / 10`과 동일한 출발점. 밸런스를 깨지 않는다. */
  baseRate: 0.1,
  rateCap: 0.25,
  /** 슬롯 레벨 1당 효율 가산. 전 슬롯 3레벨(합 15) → +0.18 → 상한 절삭. */
  ratePerSlotLevel: 0.012,
  multCap: 3,
  /** bestForgeLevel 최대 15 → +0.90 */
  multPerForgeLevel: 0.06,
  /** 환생 리워크(LIVEOPS §1.4)로 0.01→0.02. 2026-10-26 부터는 결정 트리 방치 효율 줄(단계당 결정 2 = +0.04)이 같은 값을 준다 — 표시용으로만 남김 */
  multPerCrystal: 0.02,
  /** 끝없는 성벽 10층당 +0.005(100층 +0.05), 최대 +0.50 — 예전 100층당 +0.05 는 99층까지 0 이었다(2026-12-22 봇 피드백) */
  multPerTowerTen: 0.005,
  multTowerCap: 0.5,
  /** 무한 재련 1등급당 +0.02 — 상한(multCap)이 유일한 천장이다. */
  multPerReforgeRank: 0.02,
  hoursBase: 8,
  hoursPerDodgeStage: 1,
  attendanceHoursCap: 2,
  hoursCap: 14,
  /** 시간당 강화석 상한 */
  materialsPerHourCap: 20,
  expPerStageSecond: 0.0015,   // 예전 0.015 — 경험치 단위 1/10 (economy/units)
} as const;

/** 비트 스킬 → 타이탄 스킬 슬롯. 5:5로 정확히 대응한다. */
export const SLOT_BY_BEAT_SKILL: Record<SkillId, TitanSkillSlot> = {
  kick: "starter",
  hat: "linkA",
  snare: "linkB",
  fire: "finisher",
  throat: "passive",
};

export const BEAT_SKILL_BY_SLOT: Record<TitanSkillSlot, SkillId> = {
  starter: "kick",
  linkA: "hat",
  linkB: "snare",
  finisher: "fire",
  passive: "throat",
};

/** 슬롯 레벨 해금 임계값 — 비트 숙련 5 / 15 / 30 */
export const SLOT_THRESHOLDS = [5, 15, 30] as const;

export function slotLevelFromMastery(mastery: number): number {
  const m = Math.max(0, Math.floor(mastery));
  if (m >= SLOT_THRESHOLDS[2]) return 3;
  if (m >= SLOT_THRESHOLDS[1]) return 2;
  if (m >= SLOT_THRESHOLDS[0]) return 1;
  return 0;
}

/** 다음 슬롯 레벨까지 남은 숙련. 최대 레벨이면 null. */
export function masteryToNextSlotLevel(mastery: number): number | null {
  const level = slotLevelFromMastery(mastery);
  if (level >= 3) return null;
  return SLOT_THRESHOLDS[level] - Math.max(0, Math.floor(mastery));
}

/**
 * 비트 수련을 뺀 뒤(2026-12-18, beat/rpg BEAT_ON) 스킬 칸은 사냥터 최고 층(titanBestStage, 환생해도 줄지 않는다)으로 연다 — 칸마다 [Lv1, Lv2, Lv3] 층.
 * 첫 칸은 스킬이 열리는 층(ladder "skills" 3층 — 2026-12-28 4 → 3)에 같이 열린다. 다섯 칸 Lv3(합 15)이면 방치 효율이 상한이다.
 * Lv2 는 20~24층(7~10일차 하루 하나꼴), Lv3 는 26~34층 — 예전 Lv2 24~36 · Lv3 40~60 은 첫 달(30일차 25층)에 닿지 않았다(2026-12-22 봇 피드백).
 * 다 끼우면 30층(합 13)에서 효율 상한, 34층에서 합 15.
 */
export const SLOT_STAGE_LEVELS: Record<TitanSkillSlot, readonly [number, number, number]> = {
  starter: [3, 20, 26],
  linkA: [6, 21, 28],
  linkB: [9, 22, 30],
  finisher: [12, 23, 32],
  passive: [15, 24, 34],
};

export function slotLevelFromStage(slot: TitanSkillSlot, huntBest: number): number {
  return SLOT_STAGE_LEVELS[slot].filter((s) => huntBest >= s).length;
}

/** 다음 칸 레벨이 열리는 사냥터 층 — 지금 칸 레벨(비트로 올린 것 포함, slotLevels) 기준. 다 열렸으면 null */
export function stageToNextSlotLevel(slot: TitanSkillSlot, slotLevel: number): number | null {
  return SLOT_STAGE_LEVELS[slot][slotLevel] ?? null;
}

/** 최고 층 다음으로 스킬 칸 레벨이 열리는 가장 가까운 층 — 해금 계단(ladder)이 다 열린 뒤(15층 천탑 다음)의 다음 목표.
 *  계단만 보면 16~34층 동안 "다음에 열릴 것"이 비었다(2026-12-30 준카소 피드백 6/7-1). 다 열렸으면 null */
export function nextSlotLevelStage(huntBest: number): { stage: number; slot: TitanSkillSlot; level: number } | null {
  let best: { stage: number; slot: TitanSkillSlot; level: number } | null = null;
  for (const slot of Object.keys(SLOT_STAGE_LEVELS) as TitanSkillSlot[]) {
    SLOT_STAGE_LEVELS[slot].forEach((stage, i) => { if (stage > huntBest && (!best || stage < best.stage)) best = { stage, slot, level: i + 1 }; });
  }
  return best;
}

/**
 * 비트를 끄면 SP 가 들어올 곳이 없다(출석은 2026-10-08 에 SP 를 뺐다). 사냥터 최고 층을 새로 넘길 때마다 준다 — 층마다 한 번.
 * 배울 스킬 19개가 SP 144(평균 7.6)라 2 면 새 층 3~4개마다 하나를 배운다. 속도 고정(30일차 25층)으로 30일에 약 50
 */
export const SP_PER_NEW_STAGE = 2;

export function slotLevels(progress: CharacterProgress): Record<TitanSkillSlot, number> {
  const beat = {
    starter: slotLevelFromMastery(progress.beatSkills.kick),
    linkA: slotLevelFromMastery(progress.beatSkills.hat),
    linkB: slotLevelFromMastery(progress.beatSkills.snare),
    finisher: slotLevelFromMastery(progress.beatSkills.fire),
    passive: slotLevelFromMastery(progress.beatSkills.throat),
  };
  if (BEAT_ON) return beat;
  // 비트로 이미 올린 칸은 그대로 — 둘 중 높은 쪽
  const best = progress.titanBestStage ?? 0;
  return Object.fromEntries((Object.keys(beat) as TitanSkillSlot[]).map((slot) => [slot, Math.max(beat[slot], slotLevelFromStage(slot, best))])) as Record<TitanSkillSlot, number>;
}

/**
 * 활성 슬롯 레벨 합 — 비트로 해금하고 타이탄에서 장착한 슬롯만 계산된다.
 * 둘 중 하나만 해도 효율이 오르지 않는 것이 연계의 핵심이다.
 */
export function activeSlotLevelSum(
  progress: CharacterProgress,
  equipped: Partial<Record<TitanSkillSlot, TitanSkillId>>,
): number {
  const levels = slotLevels(progress);
  return (Object.keys(levels) as TitanSkillSlot[]).reduce(
    (sum, slot) => sum + (equipped[slot] ? levels[slot] : 0),
    0,
  );
}

/** R 의 상한 안 몫(Math.min 안쪽, 자르기 전) — 상한 판정(idleBottleneck)은 이 값만 본다. 합친 값엔 상한 밖 보너스가 섞인다(2026-12-22 봇 피드백) */
export function idleRateInCap(
  progress: CharacterProgress,
  equipped: Partial<Record<TitanSkillSlot, TitanSkillId>>,
): number {
  return IDLE.baseRate + activeSlotLevelSum(progress, equipped) * IDLE.ratePerSlotLevel;
}

/** R — 방치 효율. beat가 올린다. */
export function idleRate(
  progress: CharacterProgress,
  equipped: Partial<Record<TitanSkillSlot, TitanSkillId>>,
): number {
  const arcane = progress.evolutionPath === "arcane" ? 0.03 : 0;
  const raw = idleRateInCap(progress, equipped);
  // 균형 편성 시너지(§2)는 캡 밖 가산 — 상한을 다 채운 뒤에도 편성이 의미를 갖게
  // 흑요석 검사(유료 캐릭터) 패시브 +1%p — 카탈로그가 약속한 효과의 실제 구현
  const obsidian = progress.ownedCharacters.includes("obsidian") ? CHARACTER_PASSIVE.obsidianIdleRate : 0;
  // 진화 계통(공명술사 · 검성 · 수호자)은 결정을 써서 고른 효과라 상한 밖에서 더한다 — 상한 안이면 칸 레벨 합 13 · 배율 3 · 시간 14 에 닿은 뒤 0 이 됐다(2026-12-21 점검 6/7-2, 탈것과 같은 이유)
  return Math.min(IDLE.rateCap, raw) + arcane + partySynergies(fieldedParty(progress.partyIds, stageCeilingFor(progress.pioneeredArea), progress.claimedRewards)).effects.idleRateBonus + obsidian;
}

/** 끝없는 성벽 최고 층이 주는 M 가산 — 10층마다. 천탑 화면(App)은 idle 청크를 끌어오지 않으려 같은 식을 따로 쓴다 */
export function towerIdleMult(towerBestFloor: number): number {
  // 정수 단위(1/1000)로 곱해 0.005 × n 의 소수 오차를 피한다
  return Math.min(IDLE.multTowerCap, (Math.floor(Math.max(0, towerBestFloor) / 10) * IDLE.multPerTowerTen * 1000) / 1000);
}

/** M 의 상한 안 몫(Math.min 안쪽, 자르기 전) — 상한 판정(idleBottleneck)은 이 값만 본다(2026-12-22 봇 피드백) */
export function idleMultiplierInCap(progress: CharacterProgress): number {
  const forge = progress.bestForgeLevel * IDLE.multPerForgeLevel;
  // 결정 배율은 결정 트리 방치 효율 줄로 옮겼다 (crystalTree.ts, 2026-10-26) · 서리 유물 눈꽃 결정도 여기
  const crystals = treeIdleMult(progress.crystalTree) + relicEffects(progress.relics).idleMul;
  const tower = towerIdleMult(progress.towerBestFloor);
  const reforge = progress.reforgeRank * IDLE.multPerReforgeRank;
  // 성급 도감 마일스톤(§7)·타이탄의 그림자 펫(§1)은 캡 안에서 가산 — M 상한은 유지한다
  const collection = starMilestoneMultiplier(progress);
  const pet = activePetEffect(progress.pets, progress.activePet, "multiplier", progress.petStages);
  return 1 + forge + crystals + tower + reforge + collection + pet;
}

/** M — 산출 배율. forge · 환생 · 끝없는 성벽이 올린다. */
export function idleMultiplier(progress: CharacterProgress): number {
  const evolution = progress.evolutionPath === "swordmaster" ? 0.15 : 0;
  // 전설 이상 탈것(2026-11-09) — 보석으로 사는 효과라 상한 밖에서 더한다(새벽의 무희 · 후원 계약처럼). 상한 안이면 후반(배율 3.0)엔 비룡 +13.4% 가 0 이었다
  const mount = activeMountIdle(progress.mounts ?? {}, progress.activeMount ?? "");
  return Math.min(IDLE.multCap, idleMultiplierInCap(progress)) + mount + evolution;
}

/**
 * T — 누적 시간 캡(시간). dodge 원정 + 출석이 늘린다.
 *
 * `dodgeBestStage`는 성벽 등반으로도 올라가므로 일반 원정 4스테이지분으로 잘라 낸다.
 * 성벽의 기여는 T가 아니라 M(`towerBestFloor`)이다 — 한 콘텐츠가 두 변수를 먹으면 공식이 무너진다.
 */
export function idleCapHours(progress: CharacterProgress): number {
  const dodge = Math.min(DODGE_STAGE_COUNT, progress.dodgeBestStage) * IDLE.hoursPerDodgeStage;
  const attendance = Math.min(IDLE.attendanceHoursCap, Math.floor(progress.attendanceStreak / 3));
  const evolution = progress.evolutionPath === "guardian" ? 2 : 0;
  // 새끼 용 펫(§1)은 캡 밖 가산 — T가 14시간에 닿은 후에도 펫 육성이 유효하게
  const pet = activePetEffect(progress.pets, progress.activePet, "capHours", progress.petStages);
  // 새벽의 무희(+30분)·원정 후원 계약(+2h)은 캡 밖 가산 — 유료 효과가 T 상한에 먹히지 않게
  const dawn = progress.ownedCharacters.includes("dawn") ? CHARACTER_PASSIVE.dawnCapHours : 0;
  const patron = progress.patronUntil > Date.now() ? PATRON.capHours : 0;
  return Math.min(IDLE.hoursCap, IDLE.hoursBase + dodge + attendance) + evolution + pet + dawn + patron;
}

/** 개척된 지역 인덱스(1~5)에서 진입 가능한 최대 스테이지. */
export function stageCeilingFor(pioneeredArea: number): number {
  const index = Math.max(1, Math.min(HUNTING_AREAS.length, Math.floor(pioneeredArea))) - 1;
  return HUNTING_AREAS[index].stageTo;
}

/** 장 하나의 성문 방어 스테이지 수 — game/stages STAGES_PER_CHAPTER 와 같다(가벼운 모듈이라 값만 둔다) */
const GATE_STAGES_PER_CHAPTER = 10;

/** 다음 지역을 열기 위해 클리어해야 하는 성문 방어 스테이지 번호(1-based).
 * 지역은 장 대장이 연다(game/stages areaOpenedByClear) — 지역 2 = 1장 대장(1-10), 지역 5 = 4장 대장(4-10).
 * 2026-12-08: 예전엔 개척도를 그대로 돌려줘 "1-1 클리어"라고 잘못 안내했다 */
export function requiredDodgeStage(pioneeredArea: number): number | null {
  const next = Math.floor(pioneeredArea) + 1;
  return next > HUNTING_AREAS.length ? null : (next - 1) * GATE_STAGES_PER_CHAPTER;
}

export function nextAreaName(pioneeredArea: number): string | null {
  const index = Math.floor(pioneeredArea);
  return index >= HUNTING_AREAS.length ? null : HUNTING_AREAS[index].name;
}

export type GateContent = "nadam" | "dodge" | "herd";
/**
 * 지역 게이트 배정 (2027-01-02, 사용자: "나담만 해서 단조롭다" → 그다음 "수비전 해금방식도 같이 고치면서 1~10 사이
 * 번갈아가며 할 수 있게 나담3 목동런2 수비전1.5 정도로 비율 수정") — 10지역 전체에 나담 : 목동 런 : 수비전 = 5 : 3 : 2
 * 비율(3:2:1.5 를 정수로 편 것)로 번갈아 배정한다. 같은 콘텐츠가 이웃 지역에 겹치지 않게 고르게 편다.
 * 2 · 3지역(기존 배정)은 그대로 두고 5 · 7 · 9지역에 더했다 — 1 · 4 · 6 · 8 · 10지역은 나담(기본값, 항목 없음).
 * 수비전은 App.tsx 의 장 대장 격파 판정이 "그 관문이 수비전이면 아무 장이나 깨는 순간" 열리는 방식으로 바뀌어(예전엔
 * 장 번호 → 지역 고정이라 game/stages.ts CHAPTER_COUNT=5 에 막혀 5지역 너머로 못 늘렸다) 1~10지역 어디에도 쓸 수 있다.
 * 목동 런은 원래도 장 제한이 없다(herd/herdRules.ts COURSES 는 5지역 너머로는 가장 어려운 코스로 그대로 유지된다).
 * herdGoal = 그 판에 모아야 하는 양 수(평생 최고치가 아니라 이번 판 — herdCommit 에서 건다). 3지역은 옆 퀘스트 목표(30)와
 * 같은 수를 쓰고, 5 · 9지역은 3지역 → 6지역 옆 퀘스트(30 → 45, stageNpcs.ts npc-6-herd)의 증가폭을 그대로 늘려 잡았다.
 */
const GATE_CONTENT: Partial<Record<number, { kind: GateContent; herdGoal?: number }>> = {
  2: { kind: "dodge" },
  3: { kind: "herd", herdGoal: 30 },
  5: { kind: "herd", herdGoal: 40 },
  7: { kind: "dodge" },
  9: { kind: "herd", herdGoal: 60 },
};
export function gateContentFor(pioneeredArea: number): GateContent {
  return GATE_CONTENT[Math.floor(pioneeredArea)]?.kind ?? "nadam";
}
export function gateHerdGoal(pioneeredArea: number): number {
  return GATE_CONTENT[Math.floor(pioneeredArea)]?.herdGoal ?? 0;
}
export function gateContentLabel(content: GateContent): string {
  return content === "dodge" ? "초원 수비전" : content === "herd" ? "목동 런" : "나담 활쏘기";
}

export type IdleYield = {
  gold: number;
  exp: number;
  materials: number;
  /** 방치 중 무작위 보유 동료에게 떨어지는 승급 조각 (4h당 1개) */
  allyShardDrops: number;
  /** P1 따라잡기 — 방치가 끝난 뒤의 스테이지 (시간당 +1, 최고기록+1·개척 상한 한도) */
  endStage: number;
  /** 실제로 정산된 초 (캡 적용 후) */
  seconds: number;
  /** 캡에 걸려 버려진 초 */
  wastedSeconds: number;
  cappedOut: boolean;
  /** 방치 2배 부스트(환생 복귀·가속권) 적용 여부 */
  boosted: boolean;
  rate: number;
  multiplier: number;
  capHours: number;
};

/** 방치 따라잡기가 최고기록을 넘어설 수 있는 스테이지 수 (지역 상한 이내) */
export const IDLE_CATCHUP_BEYOND_BEST = 1; // +3은 후퇴 수단이 없는 이 게임에서 복귀 직후 잡기 힘든 스테이지에 놓는다 — 세션마다 +1이면 며칠에 걸쳐 지역 상한까지 오른다

export function computeIdleYield(
  progress: CharacterProgress,
  stage: number,
  equipped: Partial<Record<TitanSkillSlot, TitanSkillId>>,
  awaySeconds: number,
  now: number = Date.now(),
  /** 돌아와 "도전"으로 새 층을 손수 깨는 플레이어로 볼까 — balance-sim 균형형만 켠다(방치가 넘던 벽을 돌아온 뒤 도전이 넘는다고 본다). 게임은 늘 끈다 */
  opts: { handClears?: boolean } = {},
): IdleYield {
  const rate = idleRate(progress, equipped);
  const multiplier = idleMultiplier(progress);
  const capHours = idleCapHours(progress);
  const capSeconds = capHours * 3600;
  const raw = Math.max(0, Math.floor(awaySeconds));
  const seconds = Math.min(capSeconds, raw);
  const safeStage = Math.max(1, Math.floor(stage));
  // 부스트는 "정산 시점"이 창 안이면 전체에 적용 — 시간별 분할은 체감 대비 복잡도만 높다
  const boosted = progress.idleBoostUntil > now;
  const boost = boosted ? 2 : 1;

  // P1 따라잡기: 시간당 +1 스테이지. 상한은 "신기록 +1, 개척 지역 상한 이내".
  // 예전 "신기록 −5"는 앱만 켜는 유저(최고기록 1)를 30일 내내 Stage 1에 묶어 두었다(밸런스 시뮬 방치형 판정) —
  // 방치로도 지역 상한까지는 올라가고, 다음 지역은 개척(액티브)이 열어야 한다.
  // 산출은 시간별로 그 시점의 스테이지 killGold를 적분한다.
  // DPS 벽을 본 지역에서는 방치가 신기록을 만들지 못한다 — 마지막 지역은 상한이 없어(9999) 세션마다 +3이 무한히 이어지는 것을 막는다
  const walled = progress.wallAreas.includes(huntingArea(safeStage).id);
  // 손으로 깨는 새 층(2026-12-30, progression/stageChallenge) — 방치는 깬 층(도달 − 1)까지만 올린다. 새 층은 도전으로만 넘는다
  const catchupCeiling = Math.min(
    stageCeilingFor(progress.pioneeredArea),
    opts.handClears ? Number.MAX_SAFE_INTEGER : Math.max(safeStage, idleStageCap(progress.titanBestStage)),
    // 기준은 현재 스테이지(방치가 올린 스테이지가 다음 세션의 출발점) — 신기록 기준이면 방치만으로는 best+1에서 멈춘다
    Math.max(1, walled ? progress.titanBestStage : Math.max(progress.titanBestStage, safeStage) + IDLE_CATCHUP_BEYOND_BEST),
  );
  let gold = 0;
  let current = safeStage;
  let remaining = seconds;
  while (remaining > 0) {
    const slice = Math.min(3600, remaining);
    gold += killGoldOldUnit(current, false, false) * rate * multiplier * slice;   // 대장간 지갑(sharedCoins)으로 간다 — 옛 곡선으로 세고 아래에서 한 번 줄인다
    remaining -= slice;
    if (current < catchupCeiling) current += 1;
  }
  gold = Math.floor((gold * boost) / COIN_UNIT);
  const endStage = current;

  const avgStage = (safeStage + endStage) / 2;
  const exp = Math.floor(avgStage * IDLE.expPerStageSecond * multiplier * seconds * boost);
  const perHour = Math.min(IDLE.materialsPerHourCap, 2 + Math.floor(avgStage / 4));
  const ogrePet = 1 + activePetEffect(progress.pets, progress.activePet, "materials", progress.petStages);
  const materials = Math.floor((perHour * multiplier * seconds * ogrePet) / 3600) * boost;
  // 조각 드랍: 기본 4h당 1개 — 꼬마 고블린 펫은 주기를 줄이고, SSR 2+ 시너지는 개수를 2배로
  const goblinPet = 1 + activePetEffect(progress.pets, progress.activePet, "shard", progress.petStages);
  const shardMult = partySynergies(fieldedParty(progress.partyIds, stageCeilingFor(progress.pioneeredArea), progress.claimedRewards)).effects.shardMult;
  const allyShardDrops = Math.floor(seconds / ((4 * 3600) / goblinPet)) * shardMult;

  return {
    gold,
    exp,
    materials,
    allyShardDrops,
    endStage,
    seconds,
    wastedSeconds: raw - seconds,
    cappedOut: raw > capSeconds,
    boosted,
    rate,
    multiplier,
    capHours,
  };
}

/**
 * 방치 희귀 드랍 (2026-10-29, 사용자: "자동사냥시 … 낮은확률로 아이템이나 조각 유물도 얻게") — 쌓인 1시간마다 한 번씩 굴린다.
 * 12.5시간(최대)이면 유물 조각 약 1.2개 · 스킬 카드 약 0.6장. 무엇이 나왔는지는 정산 화면을 열 때 골드 뽑기 풀에서 정해 보여 준다(TitansGame)
 */
export const IDLE_RARE_DROP_PER_HOUR = { relicShard: 0.1, skillCard: 0.05 } as const;

export function rollIdleRareDrops(seconds: number, rng: () => number = Math.random): { relicShards: number; skillCards: number } {
  const hours = Math.floor(Math.max(0, seconds) / 3600);
  let relicShards = 0;
  let skillCards = 0;
  for (let h = 0; h < hours; h += 1) {
    if (rng() < IDLE_RARE_DROP_PER_HOUR.relicShard) relicShards += 1;
    if (rng() < IDLE_RARE_DROP_PER_HOUR.skillCard) skillCards += 1;
  }
  return { relicShards, skillCards };
}

export function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  if (h <= 0) return `${m}분`;
  if (m <= 0) return `${h}시간`;
  return `${h}시간 ${m}분`;
}

export type IdleBottleneck = {
  variable: "S" | "R" | "M" | "T";
  title: string;
  hint: string;
  content: "titans" | "beat" | "forge" | "dodge";
};

/**
 * 복귀 모달에서 "지금 가장 아쉬운 변수" 하나를 짚어 준다.
 * 4개 콘텐츠 중 방치하고 있는 쪽으로 유저를 밀어내는 장치.
 */
export function idleBottleneck(
  progress: CharacterProgress,
  result: IdleYield,
  stage: number,
  pioneeredArea: number,
  /** 장착한 스킬 — 비트를 끈 동안 R 은 "열린 칸이 비어 있을 때"만 짚는다 */
  equipped: Partial<Record<TitanSkillSlot, TitanSkillId>> = {},
): IdleBottleneck {
  if (result.cappedOut) {
    // T를 더 늘릴 수 없으면 dodge로 보내 봐야 소용이 없다.
    // 그때는 자주 들어오는 것 말고 방법이 없으므로 균열(즉시 정산)로 안내한다.
    // 늘릴 길을 차례로 — 수비전 진행 · 출석(3일마다 +1시간). 예전엔 수비전만 봐서 출석이 모자라 12시간에 잘려도 "이미 최대 14시간"이라 했다(2026-12-18 점검 6/7)
    const attendHours = Math.min(IDLE.attendanceHoursCap, Math.floor(progress.attendanceStreak / 3));
    const inCap = IDLE.hoursBase + Math.min(DODGE_STAGE_COUNT, progress.dodgeBestStage) * IDLE.hoursPerDodgeStage + attendHours;
    const room = inCap < IDLE.hoursCap;
    const viaDodge = room && progress.dodgeBestStage < DODGE_STAGE_COUNT && ladderOpen("dodge", progress.titanBestStage);
    const viaAttend = room && attendHours < IDLE.attendanceHoursCap;
    return {
      variable: "T",
      title: `방치 시간이 ${result.capHours}시간에서 잘렸습니다`,
      hint: viaDodge
        ? `${NAMES.dodge} ${chapterStageLabel(Math.min(DODGE_STAGE_COUNT, progress.dodgeBestStage + 1))} 클리어 → +1시간`
        : viaAttend
          ? `출석 ${3 - (progress.attendanceStreak % 3)}일 더 하면 +1시간`
          : `이미 최대 ${result.capHours}시간입니다${ladderOpen("rift", progress.titanBestStage) ? ` · ${NAMES.rift}로 즉시 정산하세요` : ""}`,
      content: viaDodge ? "dodge" : "titans",
    };
  }
  if (stage >= stageCeilingFor(pioneeredArea)) {
    const area = nextAreaName(pioneeredArea);
    const gateKind = gateContentFor(pioneeredArea);
    const gateLabel = gateContentLabel(gateKind);
    return {
      variable: "S",
      title: `${area ?? "다음 지역"} 앞에서 막혀 있습니다`,
      // 지역마다 다른 게이트(나담 활쏘기 · 초원 수비전 · 목동 런)로 다음 지역 개방
      hint: gateKind === "herd"
        ? `지역 대장을 넘고 ${gateLabel}에서 양을 모으면 길이 열립니다`
        : `지역 대장을 넘고 ${gateLabel}에서 이기면 길이 열립니다`,
      content: "titans",
    };
  }
  // 비트를 끈 동안 칸은 사냥터 층으로만 열린다 — "층을 올리세요"만 띄우면 대장간(M) 안내가 50층까지 가려졌다. 열린 칸이 비어 있을 때만 짚는다
  const levels = slotLevels(progress);
  const emptyOpen = (Object.keys(levels) as TitanSkillSlot[]).filter((slot) => levels[slot] > 0 && !equipped[slot]).length;
  // 상한 판정은 상한 안 몫으로 — 합친 값(result)엔 비전 · 검성 · 탈것처럼 상한 밖 보너스가 섞여 상한 전인데 "최대"로 읽혔다(2026-12-22 봇 피드백).
  // 제목의 "최대"는 상한 + 밖 보너스
  const rateInCap = idleRateInCap(progress, equipped);
  const rateMax = IDLE.rateCap + result.rate - Math.min(IDLE.rateCap, rateInCap);
  const multInCap = idleMultiplierInCap(progress);
  const multMax = IDLE.multCap + result.multiplier - Math.min(IDLE.multCap, multInCap);
  if (rateInCap < IDLE.rateCap && (BEAT_ON || emptyOpen > 0)) {
    return {
      variable: "R",
      title: `방치 효율 ${(result.rate * 100).toFixed(0)}% · 최대 ${(rateMax * 100).toFixed(0)}%`,
      hint: BEAT_ON ? "비트 수련에서 숙련을 올려 스킬 슬롯을 해금하세요" : `열린 스킬 칸 ${emptyOpen}개가 비어 있어요 · 스킬을 배워 끼우세요`,
      content: BEAT_ON ? "beat" : "titans",
    };
  }
  // M도 상한에 닿으면 더 올릴 수 없다 — 그때 대장간으로 보내면 헛걸음이다.
  if (multInCap >= IDLE.multCap) {
    return {
      variable: "S",
      title: `모든 배율이 최대입니다 (×${Number(multMax.toFixed(2))})`,
      hint: "사냥터 스테이지를 올리는 것만이 남은 성장선입니다",
      content: "titans",
    };
  }
  // 대장간이 아직 안 열렸으면 강화 안내가 헛걸음이다 — 1~7층 계정에도 "대장간 강화 +0 → +15" 가 떴다(2027-01-01 점검 6/7-2)
  if (!ladderOpen("forge", progress.titanBestStage)) {
    return {
      variable: "S",
      title: `산출 배율 ×${result.multiplier.toFixed(2)} · 최대 ×${Number(multMax.toFixed(2))}`,
      hint: ladderLockLine("forge"),
      content: "titans",
    };
  }
  return {
    variable: "M",
    title: `산출 배율 ×${result.multiplier.toFixed(2)} · 최대 ×${Number(multMax.toFixed(2))}`,
    hint:
      progress.bestForgeLevel < 15
        ? `대장간 강화 +${progress.bestForgeLevel} → +15 (강화 1단계당 +0.06)`
        : "무한 재련으로 배율을 더 올릴 수 있습니다",
    content: "forge",
  };
}
