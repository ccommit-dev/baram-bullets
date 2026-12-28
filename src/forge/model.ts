import { formatGold as formatUnits } from "../titans/model";
export type SwordTier = {
  level: number;
  name: string;
  cost: number;
  sell: number;
  chance: number;
  shards: number;
  hue: number;
};

export type ForgeSave = {
  /**
   * 레거시 대장간 지갑. v5부터 대장간은 공유 골드(`CharacterProgress.sharedCoins`)를 쓴다.
   * 이 값은 1회 이관 후 0이 되며 `goldMigrated`로 재이관을 막는다.
   */
  gold: number;
  goldMigrated: boolean;
  level: number;
  tickets: number;
  shards: number;
  bestLevel: number;
  totalAttempts: number;
  pendingFailure: boolean;
  /** 무한 재련 시도 횟수 (등급은 공유 진행도에 저장) */
  reforgeAttempts: number;
  armorLevel: number;
  bestArmorLevel: number;
  armorAttempts: number;
  /** +9 이상에서 연달아 실패한 수 — 다음 성공 확률에 FORGE_PITY_STEP 씩 붙고, +9 이상 성공 때 0 (2026-12-11 레벨 디자인 점검 2번) */
  highFails?: number;
};

export const FORGE_TIERS: SwordTier[] = [
  // 2026-10-07 비버 키우기: 주인공 무기가 북이라 단계 이름도 북으로 (id·수치 불변)
  // 2026-10-27 무기 4종: 북 → 검 (사용자: "비버의 무기가 북이라 너무 어색해") — 이름만, 수치 · 단계는 그대로
  // 2026-11-10 단위 낮추기 2차 (economy/units): 값 · 판매가 모두 예전의 1/100 — 같은 배라 "키워서 팔기" 손익 · 단계 사이 비는 그대로 (예전 300 … 1,000만 / 500 … 1억)
  // 2026-11-18 은화 3차 ÷10 (economy/units SILVER_STEP): 값 · 판매가 ÷10. 1 아래가 되는 0~3단계 값은 1 · 1 · 1 · 2, 판매가는 반올림 대신 올림(1 · 2 · 4) — 키워서 팔기가 손해 보지 않게
  // 2026-12-28 대장간 · 무기 일원화(사용자: "보호구랑 대장간 무기를 일원화해줘 게임 콘텐츠도") — 이름을 장비 칸의 초원 무기 등급 그림(icon-sword-g0~g5)과 맞춘다. 등급 구간 WEAPON_GRADE_LEVELS 0 · 3 · 6 · 9 · 12 · 14
  { level: 0, name: "녹슨 쇠 환도", cost: 1, sell: 0, chance: 1, shards: 1, hue: 205 },
  { level: 1, name: "손질한 쇠 환도", cost: 1, sell: 1, chance: 0.95, shards: 1, hue: 195 },
  { level: 2, name: "단련한 쇠 환도", cost: 1, sell: 2, chance: 0.88, shards: 2, hue: 180 },
  { level: 3, name: "구리 장식 환도", cost: 2, sell: 4, chance: 0.78, shards: 3, hue: 165 },
  { level: 4, name: "붉은 술 환도", cost: 5, sell: 8, chance: 0.67, shards: 5, hue: 200 },
  { level: 5, name: "청동 자루 환도", cost: 11, sell: 19, chance: 0.56, shards: 8, hue: 18 },
  { level: 6, name: "강철 곡도", cost: 24, sell: 45, chance: 0.46, shards: 12, hue: 52 },
  { level: 7, name: "검은 자루 곡도", cost: 52, sell: 105, chance: 0.37, shards: 18, hue: 190 },
  { level: 8, name: "담금질 곡도", cost: 115, sell: 250, chance: 0.29, shards: 26, hue: 268 },
  { level: 9, name: "금장 곡도", cost: 250, sell: 590, chance: 0.22, shards: 38, hue: 310 },
  { level: 10, name: "금박 기병도", cost: 540, sell: 1_350, chance: 0.16, shards: 55, hue: 2 },
  { level: 11, name: "황금 기병도", cost: 1_150, sell: 3_100, chance: 0.11, shards: 80, hue: 215 },
  { level: 12, name: "터키석 금장도", cost: 2_400, sell: 7_200, chance: 0.075, shards: 120, hue: 285 },
  { level: 13, name: "칸의 금장도", cost: 5_000, sell: 16_500, chance: 0.05, shards: 180, hue: 42 },
  { level: 14, name: "은빛 대칸의 검", cost: 10_000, sell: 38_000, chance: 0.03, shards: 280, hue: 330 },
  { level: 15, name: "푸른 하늘의 검", cost: 0, sell: 100_000, chance: 0, shards: 500, hue: 155 },
];

/**
 * 신규 유저의 대장간 개업 자금. 공유 골드가 0이면 첫 강화(3G)조차 못 하므로
 * 최초 1회만 지급한다. 구 기본값 1,000,000은 공유 지갑에 그대로 넣으면 초반 인플레가 난다.
 */
export const FORGE_STARTER_COINS = 50;   // 예전 단위 50,000 (2차 ÷100 → 500, 3차 ÷10 → 50)

export function defaultForgeSave(): ForgeSave {
  return {
    gold: 0,
    goldMigrated: false,
    level: 0,
    tickets: 2,
    shards: 0,
    bestLevel: 0,
    totalAttempts: 0,
    pendingFailure: false,
    reforgeAttempts: 0,
    armorLevel: 0,
    bestArmorLevel: 0,
    armorAttempts: 0,
  };
}

export function normalizeForgeSave(value: Partial<ForgeSave> | null): ForgeSave {
  const base = defaultForgeSave();
  if (!value) return base;
  const integer = (candidate: unknown, fallback: number, max = Number.MAX_SAFE_INTEGER) =>
    typeof candidate === "number" && Number.isFinite(candidate)
      ? Math.max(0, Math.min(max, Math.floor(candidate)))
      : fallback;
  return {
    gold: integer(value.gold, base.gold),
    goldMigrated: value.goldMigrated === true,
    reforgeAttempts: integer(value.reforgeAttempts, 0),
    armorLevel: integer(value.armorLevel, 0, 15),
    bestArmorLevel: integer(value.bestArmorLevel, 0, 15),
    armorAttempts: integer(value.armorAttempts, 0),
    level: integer(value.level, base.level, FORGE_TIERS.length - 1),
    tickets: integer(value.tickets, base.tickets, 999),
    shards: integer(value.shards, base.shards),
    bestLevel: integer(value.bestLevel, base.bestLevel, FORGE_TIERS.length - 1),
    totalAttempts: integer(value.totalAttempts, base.totalAttempts),
    pendingFailure: value.pendingFailure === true,
    highFails: integer(value.highFails, 0, 999),
  };
}

export function tierAt(level: number): SwordTier {
  return FORGE_TIERS[Math.max(0, Math.min(FORGE_TIERS.length - 1, Math.floor(level)))];
}

/**
 * 검 강화는 한 가지 모드뿐이다 (2026-10-02, 사용자: "이지모드 하드모드 개념 삭제 및 단일모드"). 예전 하드모드(성공률 ×0.72 ·
 * 판매가 ×1.75 · 조각 ×2)는 저장에 남아 있어도 무시한다 — 표의 값(예전 이지모드)이 유일한 기준
 */
export function effectiveChance(tier: SwordTier): number {
  return Math.max(0.01, Math.min(1, tier.chance));
}

/**
 * 대장간 실패 보정 (2026-12-11, docs/LEVEL_DESIGN_TEST_2026-12-03 "고친다면" 2번) — +9 이상(별빛 마법검부터)은 확률이 22% 아래라
 * 한 달에도 +12 · +14 새 모습을 못 봤다. 거기서 실패할 때마다 다음 성공 확률에 한 칸씩 더한다(상한 FORGE_PITY_CAP). +9 이상에서 성공하면 0.
 * 파괴 · 방지권 규칙은 그대로다. 사냥터 속도는 scripts/verify-pace-lock.mjs 로 잰다(balance-sim 이 같은 함수를 쓴다).
 */
export const FORGE_PITY_FROM = 9;
export const FORGE_PITY_STEP = 0.03;
export const FORGE_PITY_CAP = 0.3;
export function forgePityBonus(level: number, highFails: number): number {
  return level >= FORGE_PITY_FROM ? Math.min(FORGE_PITY_CAP, Math.max(0, highFails) * FORGE_PITY_STEP) : 0;
}
/** 한 번 굴린 뒤 실패 수 — +9 이상에서만 세고, 그 자리 성공이면 0 */
export function nextHighFails(level: number, highFails: number, success: boolean): number {
  if (level < FORGE_PITY_FROM) return Math.max(0, highFails);
  return success ? 0 : Math.max(0, highFails) + 1;
}

export function effectiveSell(tier: SwordTier): number {
  return Math.floor(tier.sell);
}

export function protectionCost(level: number): number {
  if (level < 5) return 1;
  if (level < 9) return 2;
  if (level < 12) return 3;
  return 5;
}

/** Shard cost to craft a sword at the given enhancement level. */
export function shardSwordCost(level: number): number {
  const tier = tierAt(level);
  return Math.max(40, tier.shards * 12);
}

/**
 * 무한 재련 — +15(초월자의 검) 도달 후 열리는 반복 루프.
 * 등급이 오를수록 비용은 지수로, 성공률은 완만하게 떨어져 파밍이 끝나지 않는다.
 */
export function reforgeCost(rank: number): number {
  return Math.floor(2_000 * Math.pow(1.26, Math.max(0, rank)));   // 예전 단위 200만 (은화 ÷1000)
}

export function reforgeChance(rank: number): number {
  return Math.max(0.08, 0.6 * Math.pow(0.965, Math.max(0, rank)));
}

/** 재련 실패 시 돌려받는 조각 — 완전 손실은 체감이 너무 나쁘다. */
export function reforgeConsolationShards(rank: number): number {
  return 20 + Math.floor(rank * 1.5);
}

/** 숫자 단위는 게임 전체가 한 가지(2026-12-28 UI 리팩토링 7) — 대장간 화면만 만 · 억이라 같은 은화가 사냥터에선 12.3K, 대장간에선 1만으로 보였다. titans/model 의 K · M · B · T · aa 를 그대로 쓴다(표시만) */
export function formatGold(value: number): string {
  return formatUnits(value);
}

/**
 * 보호구 · 장비 파츠 · 원정 무기 강화 위험 (2026-10-26 사용자: "보호구, 장비, 원정무기 모두 무기처럼 파괴 확률 넣어줘").
 * 성공 = +0 에서 100% → 끝 단계 근처 바닥(10단계 30% · 20단계 35%). 실패하면 그중 일부가 파괴(+0 으로) — 단계의 30% 지점부터 생겨 끝에서 상한.
 * 상한은 사다리가 길수록 낮다(10단계 25% · 15단계 16% · 20단계 12%) — 같은 25% 면 +20 원정 무기는 끝까지 예전의 ×5(하위 10% ×10)였다.
 * 기준은 게임 안 두 위험 강화(scripts/verify-relic-forge-econ.mjs): 끝까지 기대 골드가 대장간 북 +5 까지(×1.8) 이상 — "무기처럼" 아프고 —
 * 이미 있는 보호구 하락 규칙(×8.7)보다는 순하다(장비 · 원정 무기는 사냥 · 성문 진행에 바로 걸린다). 지금 장비 +10 · 원정 무기 +20 모두 약 ×2.9.
 * 2026-10-27 사용자 확정: ×2.9 유지(×4 · ×2 안과 견준 뒤 "지금처럼").
 * 파괴는 대장간 방지권(ForgeSave.tickets)이 있으면 한 장 써서 막는다(단계 유지). 파괴되면 올린 단계만큼 강화석을 돌려준다.
 */
export function enhanceRisk(level: number, max: number): { success: number; destroy: number } {
  const m = Math.max(1, max);
  const f = Math.max(0, Math.min(1, level / m));
  const floor = 0.3 + Math.max(0, m - 10) * 0.005;
  const cap = 0.25 * Math.pow(Math.min(1, 10 / m), 1.05);
  const success = Math.max(floor, 1 - (1 - floor) * Math.pow(f, 1.1));
  const destroy = f < 0.3 ? 0 : Math.min(cap, (f - 0.3) * (cap / 0.7));
  return { success, destroy };
}

/** 한 번 굴린 결과 — rng 하나로 성공 · 실패 · 파괴를 가른다(시험에서 고정) */
export function rollEnhance(risk: { success: number; destroy: number }, rng: () => number = Math.random): "success" | "fail" | "destroy" {
  const r = rng();
  if (r < risk.success) return "success";
  return (r - risk.success) / Math.max(1e-9, 1 - risk.success) < risk.destroy ? "destroy" : "fail";
}
