/**
 * Phase 3 & 4: Pixel Hunter Idle 스타일 성장 + 재화/던전/무료 프리셋 순환 경제
 * - 골드 기본 스탯 6종 연타 강화 (×1 / ×10 / ×100 / MAX)
 * - 3갈래 특성(Trait) 트리 + 무료 프리셋 3종(파밍/보스극딜/생존카이팅)
 * - 승급 / 천사 각성 6단계 (0~5) — 골드 + 각성 깃털 소모, 외형 날개·후광 진화
 * - 4대 던전 열쇠(매일 3장 자동 충전) + 최고 기록 무료 소탕
 */

import type { WeaponKind } from "../titans/weapons";
import { KHAN_ON } from "./contentCut";
import { persistMirror } from "../save/mirror";

export type KhanStatId = "atk" | "critChance" | "critDmg" | "atkSpeed" | "bossDmg" | "goldGain";
export type KhanTraitId =
  | "khanFury"
  | "khanExecution"
  | "steppeSwift"
  | "steppeLoot"
  | "tengriCooldown"
  | "tengriRadiance";

export type KhanBuyMode = 1 | 10 | 100 | "max";
export type DungeonId = "caravan" | "defense" | "trial" | "tower";

export type KhanPreset = {
  id: string;
  name: string;
  desc: string;
  weaponKind: WeaponKind;
  traits: Record<KhanTraitId, number>;
};

export type KhanGrowthSave = {
  stats: Record<KhanStatId, number>;
  traits: Record<KhanTraitId, number>;
  awakening: number; // 0~5
  /** 각성 깃털 (천사 날개/각성 재화 — 칸의 시련 + 메인 5단위 보스 최초 클리어 수급) */
  feathers: number;
  /** 메인 5단위 보스 최초 클리어 깃털 수령 기록 */
  milestoneBossClaimed: number[];
  /** 4대 던전 열쇠 (매일 0시 3장 자동 충전) */
  dungeonKeys: Record<DungeonId, number>;
  dungeonKeyDay: string;
  /** 4대 던전 최고 클리어 단계 (소탕 보상 기준) */
  dungeonBest: Record<DungeonId, number>;
  /** 무료 빌드 프리셋 3종 */
  presets: KhanPreset[];
  activePreset: number;
};

export type KhanStatDef = {
  id: KhanStatId;
  name: string;
  icon: string;
  baseCost: number;
  growth: number;
  maxLevel: number;
  perLevel: number;
  formatValue: (level: number) => string;
};

export const KHAN_STATS: KhanStatDef[] = [
  { id: "atk", name: "초원의 공격력", icon: "⚔", baseCost: 12, growth: 1.13, maxLevel: 2000, perLevel: 0.08, formatValue: (lv) => `+${Math.round(lv * 8)}%` },
  { id: "critChance", name: "매의 눈 (치명확률)", icon: "◎", baseCost: 22, growth: 1.18, maxLevel: 100, perLevel: 0.005, formatValue: (lv) => `+${(lv * 0.5).toFixed(1)}%` },
  { id: "critDmg", name: "칸의 일격 (치명피해)", icon: "✦", baseCost: 20, growth: 1.15, maxLevel: 500, perLevel: 0.06, formatValue: (lv) => `+${Math.round(lv * 6)}%` },
  { id: "atkSpeed", name: "질풍 연타 (공격속도)", icon: "»", baseCost: 28, growth: 1.19, maxLevel: 120, perLevel: 0.02, formatValue: (lv) => `+${Math.round(lv * 2)}%` },
  { id: "bossDmg", name: "대장 토벌 (보스피해)", icon: "♛", baseCost: 30, growth: 1.16, maxLevel: 500, perLevel: 0.05, formatValue: (lv) => `+${Math.round(lv * 5)}%` },
  { id: "goldGain", name: "초원 약탈 (골드획득)", icon: "◈", baseCost: 24, growth: 1.16, maxLevel: 500, perLevel: 0.05, formatValue: (lv) => `+${Math.round(lv * 5)}%` },
];

export type KhanTraitDef = {
  id: KhanTraitId;
  branch: "khan" | "steppe" | "tengri";
  branchLabel: string;
  name: string;
  desc: string;
  maxLevel: number;
  perLevel: number;
};

export const KHAN_TRAITS: KhanTraitDef[] = [
  { id: "khanFury", branch: "khan", branchLabel: "칸의 패기", name: "정복자의 기세", desc: "레벨당 최종 공격력 +6%", maxLevel: 20, perLevel: 0.06 },
  { id: "khanExecution", branch: "khan", branchLabel: "칸의 패기", name: "군주 처형", desc: "레벨당 보스 피해 +8%", maxLevel: 20, perLevel: 0.08 },
  { id: "steppeSwift", branch: "steppe", branchLabel: "초원의 질풍", name: "기마 돌격", desc: "레벨당 치명타 피해 +10%", maxLevel: 20, perLevel: 0.1 },
  { id: "steppeLoot", branch: "steppe", branchLabel: "초원의 질풍", name: "황금 실크로드", desc: "레벨당 사냥 골드 +7%", maxLevel: 20, perLevel: 0.07 },
  { id: "tengriCooldown", branch: "tengri", branchLabel: "텡그리의 가호", name: "푸른 하늘의 축복", desc: "레벨당 치명타 확률 +0.6%", maxLevel: 20, perLevel: 0.006 },
  { id: "tengriRadiance", branch: "tengri", branchLabel: "텡그리의 가호", name: "천사 날개의 성광", desc: "레벨당 전체 피해 +5% · 골드 +4%", maxLevel: 20, perLevel: 0.05 },
];

export type AwakeningTierDef = {
  tier: number;
  name: string;
  wingLabel: string;
  reqStage: number;
  goldCost: number;
  featherCost: number;
  atkBonus: number;
  goldBonus: number;
};

export const AWAKENING_TIERS: AwakeningTierDef[] = [
  { tier: 0, name: "초원 사냥꾼", wingLabel: "빛의 첫 깃털", reqStage: 1, goldCost: 0, featherCost: 0, atkBonus: 0, goldBonus: 0 },
  { tier: 1, name: "백부장", wingLabel: "청옥 날개 + 후광", reqStage: 5, goldCost: 450, featherCost: 2, atkBonus: 0.35, goldBonus: 0.2 },
  { tier: 2, name: "천부장", wingLabel: "쌍익 성광 날개", reqStage: 10, goldCost: 3500, featherCost: 8, atkBonus: 0.85, goldBonus: 0.45 },
  { tier: 3, name: "만부장", wingLabel: "황금 수호천사 날개", reqStage: 16, goldCost: 26000, featherCost: 18, atkBonus: 1.6, goldBonus: 0.8 },
  { tier: 4, name: "대칸 (징기즈칸)", wingLabel: "제국의 황금 4익", reqStage: 24, goldCost: 180000, featherCost: 35, atkBonus: 2.8, goldBonus: 1.3 },
  { tier: 5, name: "천상의 칸 (세라핌)", wingLabel: "텡그리 6익 세라핌", reqStage: 35, goldCost: 1200000, featherCost: 60, atkBonus: 4.5, goldBonus: 2.0 },
];

export type DungeonDef = {
  id: DungeonId;
  name: string;
  subtitle: string;
  rewardLabel: string;
  unlockStage: number;
  accent: string;
  actionMode: "instant" | "dodge" | "tower";
};

export const DAILY_DUNGEON_KEYS = 3;

export const DUNGEON_DEFS: DungeonDef[] = [
  {
    id: "caravan",
    name: "초원 보물 마차",
    subtitle: "도망치는 황금 마차 약탈 · 대량 골드 파밍",
    rewardLabel: "골드 대량",
    unlockStage: 1,
    accent: "#ffd466",
    actionMode: "instant",
  },
  {
    id: "defense",
    name: "초원 수비전",
    subtitle: "밀려오는 화살과 적 무리 방어 · 장비/탈것 강화 재료",
    rewardLabel: "강화석 · 은화",
    unlockStage: 3,
    accent: "#60a5fa",
    actionMode: "dodge",
  },
  {
    id: "trial",
    name: "칸의 시련",
    subtitle: "1:1 보스 패턴 돌파 · 천사 날개 각성 깃털 수급",
    rewardLabel: "각성 깃털 · 보석",
    unlockStage: 5,
    accent: "#4ce3d4",
    actionMode: "instant",
  },
  {
    id: "tower",
    name: "끝없는 천탑",
    subtitle: "층별 무한 등반 시험 · 유물 조각 & 텡그리 보석",
    rewardLabel: "보석 · 강화석",
    unlockStage: 8,
    accent: "#c084fc",
    actionMode: "tower",
  },
];

export function todayStamp(): string {
  return new Date().toLocaleDateString("sv-SE");
}

function emptyTraits(): Record<KhanTraitId, number> {
  return { khanFury: 0, khanExecution: 0, steppeSwift: 0, steppeLoot: 0, tengriCooldown: 0, tengriRadiance: 0 };
}

export function defaultPresets(): KhanPreset[] {
  return [
    { id: "farm", name: "① 파밍 광역덱", desc: "각궁 + 골드/성광 중심", weaponKind: "bow", traits: emptyTraits() },
    { id: "boss", name: "② 보스 극딜덱", desc: "기창 + 칸의 패기/치명 중심", weaponKind: "spear", traits: emptyTraits() },
    { id: "kite", name: "③ 수동 카이팅덱", desc: "성홀 + 텡그리/회피 중심", weaponKind: "staff", traits: emptyTraits() },
  ];
}

export function emptyKhanGrowth(): KhanGrowthSave {
  return {
    stats: { atk: 0, critChance: 0, critDmg: 0, atkSpeed: 0, bossDmg: 0, goldGain: 0 },
    traits: emptyTraits(),
    awakening: 0,
    feathers: 2, // 초반 체험용 깃털 2개 기본 지급 (Stage 5 첫 각성 즉시 체감 가능)
    milestoneBossClaimed: [],
    dungeonKeys: { caravan: DAILY_DUNGEON_KEYS, defense: DAILY_DUNGEON_KEYS, trial: DAILY_DUNGEON_KEYS, tower: DAILY_DUNGEON_KEYS },
    dungeonKeyDay: todayStamp(),
    dungeonBest: { caravan: 1, defense: 1, trial: 1, tower: 1 },
    presets: defaultPresets(),
    activePreset: 0,
  };
}

function storageKey(userHash: string): string {
  return `dodgebullets:khan-growth:${userHash || "local"}`;
}

export function refreshDailyKeys(data: KhanGrowthSave): KhanGrowthSave {
  const today = todayStamp();
  if (data.dungeonKeyDay === today) return data;
  return {
    ...data,
    dungeonKeyDay: today,
    dungeonKeys: {
      caravan: Math.max(data.dungeonKeys.caravan, DAILY_DUNGEON_KEYS),
      defense: Math.max(data.dungeonKeys.defense, DAILY_DUNGEON_KEYS),
      trial: Math.max(data.dungeonKeys.trial, DAILY_DUNGEON_KEYS),
      tower: Math.max(data.dungeonKeys.tower, DAILY_DUNGEON_KEYS),
    },
  };
}

export function loadKhanGrowth(userHash: string): KhanGrowthSave {
  const base = emptyKhanGrowth();
  try {
    const raw = localStorage.getItem(storageKey(userHash));
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<KhanGrowthSave>;
    const merged: KhanGrowthSave = {
      stats: { ...base.stats, ...(parsed.stats ?? {}) },
      traits: { ...base.traits, ...(parsed.traits ?? {}) },
      awakening: Math.max(0, Math.min(AWAKENING_TIERS.length - 1, Math.floor(parsed.awakening ?? 0))),
      feathers: Math.max(0, Math.floor(parsed.feathers ?? base.feathers)),
      milestoneBossClaimed: Array.isArray(parsed.milestoneBossClaimed) ? parsed.milestoneBossClaimed : [],
      dungeonKeys: { ...base.dungeonKeys, ...(parsed.dungeonKeys ?? {}) },
      dungeonKeyDay: typeof parsed.dungeonKeyDay === "string" ? parsed.dungeonKeyDay : base.dungeonKeyDay,
      dungeonBest: { ...base.dungeonBest, ...(parsed.dungeonBest ?? {}) },
      presets: Array.isArray(parsed.presets) && parsed.presets.length === 3 ? parsed.presets : base.presets,
      activePreset: Math.max(0, Math.min(2, Math.floor(parsed.activePreset ?? 0))),
    };
    return refreshDailyKeys(merged);
  } catch {
    return base;
  }
}

export function saveKhanGrowth(userHash: string, data: KhanGrowthSave): void {
  const json = JSON.stringify(data);
  try {
    localStorage.setItem(storageKey(userHash), json);
  } catch {
    // 저장 공간 부족 시 무시
  }
  // 진짜 사본은 storageSet 쪽(토스 Storage · 네이티브 Preferences)에도 — 부팅 때 save/runner 가 localStorage 로 다시 옮긴다(save/keys syncMirror)
  persistMirror(storageKey(userHash), json);
}

/** 메인 5단위 보스 최초 격파 시 지급되는 보너스 각성 깃털 */
export function milestoneBossFeathers(stage: number): number {
  if (stage < 5 || stage % 5 !== 0) return 0;
  return 2 + Math.floor(stage / 5);
}

/** 4대 던전 클리어/소탕 보상 계산 (현재 최고 스테이지 & 던전 단계 연동) */
export function dungeonRewardFor(id: DungeonId, tier: number, bestStage: number): { gold: number; silver: number; stones: number; feathers: number; gems: number } {
  const s = Math.max(1, bestStage);
  const t = Math.max(1, tier);
  if (id === "caravan") {
    const gold = Math.floor((180 + s * 65) * Math.pow(1.18, Math.min(25, t - 1)));
    return { gold, silver: Math.floor(15 + t * 5), stones: 0, feathers: 0, gems: 0 };
  }
  if (id === "defense") {
    return { gold: 0, silver: Math.floor(30 + t * 14 + s * 3), stones: Math.floor(12 + t * 5 + Math.floor(s / 2)), feathers: 0, gems: 0 };
  }
  if (id === "trial") {
    return { gold: 0, silver: 0, stones: 0, feathers: 2 + Math.floor(t * 1.2), gems: 12 + t * 4 };
  }
  // tower
  return { gold: 0, silver: 0, stones: 6 + t * 3, feathers: 1 + Math.floor(t / 3), gems: 20 + t * 6 };
}

export function statCostAt(def: KhanStatDef, level: number): number {
  return Math.max(1, Math.floor(def.baseCost * Math.pow(def.growth, level)));
}

export function planStatPurchase(
  def: KhanStatDef,
  level: number,
  gold: number,
  mode: KhanBuyMode,
): { count: number; totalCost: number } {
  const cap = Math.max(0, def.maxLevel - level);
  if (cap <= 0) return { count: 0, totalCost: 0 };

  if (mode === "max") {
    let count = 0;
    let totalCost = 0;
    while (count < cap && count < 200) {
      const next = statCostAt(def, level + count);
      if (totalCost + next > gold) break;
      totalCost += next;
      count += 1;
    }
    if (count === 0) return { count: 0, totalCost: statCostAt(def, level) };
    return { count, totalCost };
  }

  const wanted = Math.min(cap, mode);
  let totalCost = 0;
  for (let i = 0; i < wanted; i += 1) {
    totalCost += statCostAt(def, level + i);
  }
  return { count: wanted, totalCost };
}

export function totalTraitPoints(bestStage: number, awakening: number): number {
  return Math.max(1, Math.floor(bestStage / 2) + awakening * 3);
}

export function spentTraitPoints(traits: Record<KhanTraitId, number>): number {
  return Object.values(traits).reduce((acc, v) => acc + v, 0);
}

export function awakeningDef(tier: number): AwakeningTierDef {
  return AWAKENING_TIERS[Math.max(0, Math.min(AWAKENING_TIERS.length - 1, tier))];
}

export type KhanEffects = {
  atkMul: number;
  critChanceAdd: number;
  critDmgMul: number;
  bossMul: number;
  goldMul: number;
};

export function computeKhanEffects(save: KhanGrowthSave): KhanEffects {
  // 칸 성장 콘텐츠 제외(2026-12-17, progression/contentCut) — 올려 둔 능력치 · 특성 · 각성은 저장에 남고 배율만 1
  if (!KHAN_ON) return { atkMul: 1, critChanceAdd: 0, critDmgMul: 1, bossMul: 1, goldMul: 1 };
  const aw = awakeningDef(save.awakening);
  const statAtk = 1 + save.stats.atk * 0.08 + save.stats.atkSpeed * 0.02;
  const traitAtk = 1 + save.traits.khanFury * 0.06 + save.traits.tengriRadiance * 0.05;
  const atkMul = statAtk * traitAtk * (1 + aw.atkBonus);

  const critChanceAdd = Math.min(0.55, save.stats.critChance * 0.005 + save.traits.tengriCooldown * 0.006);
  const critDmgMul = 1 + save.stats.critDmg * 0.06 + save.traits.steppeSwift * 0.1;
  const bossMul = 1 + save.stats.bossDmg * 0.05 + save.traits.khanExecution * 0.08;
  const goldMul = (1 + save.stats.goldGain * 0.05 + save.traits.steppeLoot * 0.07 + save.traits.tengriRadiance * 0.04) * (1 + aw.goldBonus);

  return { atkMul, critChanceAdd, critDmgMul, bossMul, goldMul };
}
