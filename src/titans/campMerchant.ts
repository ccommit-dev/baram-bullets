/**
 * 캠프 비단길 특별 상인 — 시간마다 바뀌는 파격 특가 (2026-12-23 첫 판, 2026-12-31 2판).
 *
 * 2판 (2026-12-31 사용자: "특별상인도 일반상점처럼 전체이동으로 · 물품도 좀더 매력적이고 파격적이게 싸게 여러개 · 특정 시간마다 새로고침가능하게"):
 * - 목장의 특별 상인을 누르면 상점 "특가" 칸으로 바로 간다(예전엔 목장 위 작은 판에 4종, 한 시간 중 60%만 있었다). 상인은 늘 있다.
 * - 진열은 MERCHANT_PERIOD_HOURS(3시간)마다 새로 — 0 · 3 · 6 … 21시. 한 진열에 MERCHANT_SLOTS(8)종, 할인 65 ~ 80%, 묶음 상품이 많다.
 * - 새로고침: 진열마다 MERCHANT_FREE_REFRESH 번은 공짜, 그 뒤는 보석(MERCHANT_REFRESH_GEMS) — 다 쓰면 다음 진열까지 기다린다.
 *   진열은 (진열 시각 · 새로고침 횟수 · 사용자)로 정해져 다시 켜도 바뀌지 않는다.
 * - 재화끼리 바꾸는 상품은 한 방향만(은화 → 보석 · 은화/보석 → 골드). 골드로는 물건만 사서 새로고침으로 재화를 불리는 고리가 없다.
 * - 골드 값은 지금 스테이지 일반 처치 골드(goldUnit) 몇 마리분으로 — 후반에도 같은 무게.
 */

export type MerchantCurrency = "gold" | "silver" | "gems";
export type MerchantRewardKind = "materials" | "gems" | "gold" | "shoulderShards" | "skillCores" | "boostHours";
export type MerchantReward = { kind: MerchantRewardKind; amount: number };

export type MerchantOffer = {
  id: string;
  name: string;
  /** 상품 그림(public/ 아래 경로) */
  icon: string;
  discountPct: number;
  currency: MerchantCurrency;
  origPrice: number;
  price: number;
  rewards: MerchantReward[];
  tag?: string;
};

export const MERCHANT_PERIOD_HOURS = 3;
export const MERCHANT_SLOTS = 8;
export const MERCHANT_FREE_REFRESH = 1;
/** 공짜 새로고침 뒤 차례로 드는 보석 — 길이만큼 더 새로고침할 수 있다 */
export const MERCHANT_REFRESH_GEMS: readonly number[] = [20, 40];

/** gold 가 붙은 값은 goldUnit(처치 골드) 배수 */
type Raw = { id: string; name: string; icon: string; tag?: string; discountPct: number; currency: MerchantCurrency; orig: number; rewards: readonly (readonly [MerchantRewardKind, number])[] };

const POOL: readonly Raw[] = [
  { id: "stones-cart", name: "강화석 수레", icon: "ui/shop/material-pack.png", discountPct: 75, currency: "gems", orig: 36, rewards: [["materials", 60]], tag: "인기" },
  { id: "forge-bundle", name: "대장간 꾸러미", icon: "ui/idle/anvil.png", discountPct: 80, currency: "gems", orig: 80, rewards: [["materials", 120], ["shoulderShards", 30]], tag: "파격" },
  { id: "core-box", name: "스킬 코어 함", icon: "ui/attendance/skill-orb.png", discountPct: 70, currency: "gems", orig: 45, rewards: [["skillCores", 3]] },
  { id: "core-sack", name: "고대 코어 보따리", icon: "ui/attendance/skill-orb.png", discountPct: 78, currency: "gems", orig: 100, rewards: [["skillCores", 6], ["materials", 40]], tag: "한정" },
  { id: "boost-4h", name: "질주 모래시계 4시간", icon: "ui/shop/idle-boost.png", discountPct: 75, currency: "gems", orig: 48, rewards: [["boostHours", 4]] },
  { id: "supply-crate", name: "초원 보급 상자", icon: "ui/shop/gold-pack.png", discountPct: 80, currency: "gems", orig: 30, rewards: [["gold", 1500], ["materials", 25]], tag: "파격" },
  { id: "khan-chest", name: "칸의 보물 상자", icon: "ui/shop/adventurer-advanced.png", discountPct: 80, currency: "gems", orig: 150, rewards: [["gems", 20], ["materials", 80], ["skillCores", 3]], tag: "한정" },
  { id: "boost-2h", name: "질주 모래시계 2시간", icon: "ui/shop/idle-boost.png", discountPct: 75, currency: "silver", orig: 240, rewards: [["boostHours", 2]] },
  { id: "shards-pack", name: "견갑 조각 묶음", icon: "ui/attendance/shoulder-shards.png", discountPct: 70, currency: "silver", orig: 400, rewards: [["shoulderShards", 40]] },
  { id: "stones-pack", name: "강화석 꾸러미", icon: "ui/shop/material-pack.png", discountPct: 75, currency: "silver", orig: 300, rewards: [["materials", 30]] },
  { id: "gold-cart", name: "상단 금화 수레", icon: "ui/shop/gate-fund.png", discountPct: 75, currency: "silver", orig: 240, rewards: [["gold", 600]], tag: "인기" },
  { id: "gems-handful", name: "붉은 보석 한 줌", icon: "ui/shop/gems-80.png", discountPct: 65, currency: "silver", orig: 300, rewards: [["gems", 5]] },
  { id: "rookie-pack", name: "견습 기사 꾸러미", icon: "ui/shop/adventurer-mid.png", discountPct: 80, currency: "gold", orig: 1000, rewards: [["materials", 20], ["skillCores", 1], ["boostHours", 1]], tag: "파격" },
  { id: "expedition-set", name: "원정 보급 세트", icon: "ui/shop/chest-closed.png", discountPct: 75, currency: "gold", orig: 600, rewards: [["shoulderShards", 20], ["materials", 20]] },
  { id: "stones-heap", name: "강화석 더미", icon: "ui/shop/material-pack.png", discountPct: 75, currency: "gold", orig: 500, rewards: [["materials", 40]] },
  { id: "core-handful", name: "코어 한 줌", icon: "ui/attendance/skill-orb.png", discountPct: 75, currency: "gold", orig: 900, rewards: [["skillCores", 2]] },
];

const pad = (n: number) => String(n).padStart(2, "0");

/** 지금 진열 키(현지 시각) — YYYY-MM-DD-HH, HH 는 3시간 단위 시작 */
export function merchantPeriodKey(now = Date.now()): string {
  const d = new Date(now);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}-${pad(Math.floor(d.getHours() / MERCHANT_PERIOD_HOURS) * MERCHANT_PERIOD_HOURS)}`;
}

/** 다음 진열까지 남은 ms */
export function msUntilNextPeriod(now = Date.now()): number {
  const d = new Date(now);
  const next = new Date(d.getFullYear(), d.getMonth(), d.getDate(), (Math.floor(d.getHours() / MERCHANT_PERIOD_HOURS) + 1) * MERCHANT_PERIOD_HOURS, 0, 0, 0);
  return Math.max(0, next.getTime() - now);
}

/** 남은 시간 글 — "2:05:09" / "5:09" */
export function merchantClock(ms: number): string {
  const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
  return h > 0 ? `${h}:${pad(m)}:${pad(ss)}` : `${m}:${pad(ss)}`;
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** 이 진열 · 새로고침 횟수의 상품 MERCHANT_SLOTS 종 — 같은 입력이면 늘 같은 진열 */
export function merchantOffers(periodKey: string, reroll: number, userHash: string, goldUnit: number): MerchantOffer[] {
  const arr = [...POOL];
  let seed = hashSeed(`camp-merchant:${periodKey}:${reroll}:${userHash}`);
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  const unit = Math.max(1, Math.round(goldUnit));
  return arr.slice(0, MERCHANT_SLOTS).map((r) => {
    const origPrice = r.currency === "gold" ? r.orig * unit : r.orig;
    return {
      id: r.id, name: r.name, icon: r.icon, tag: r.tag, discountPct: r.discountPct, currency: r.currency, origPrice,
      price: Math.max(1, Math.round(origPrice * (1 - r.discountPct / 100))),
      rewards: r.rewards.map(([kind, amount]) => ({ kind, amount: kind === "gold" ? amount * unit : amount })),
    };
  });
}

/** reroll 번 새로고침한 뒤 한 번 더 하는 값 — 0 = 공짜, null = 이 진열에선 더 못 한다 */
export function merchantRefreshCost(reroll: number): number | null {
  if (reroll < MERCHANT_FREE_REFRESH) return 0;
  return MERCHANT_REFRESH_GEMS[reroll - MERCHANT_FREE_REFRESH] ?? null;
}

export type MerchantState = { period: string; reroll: number; bought: string[] };

const STORAGE_PREFIX = "dodgebullets:camp-merchant:v2:";

export function loadMerchantState(userHash: string, periodKey: string): MerchantState {
  try {
    const p = JSON.parse(localStorage.getItem(STORAGE_PREFIX + userHash) ?? "null") as Partial<MerchantState> | null;
    if (p && p.period === periodKey && Array.isArray(p.bought)) return { period: periodKey, reroll: Math.max(0, Number(p.reroll) || 0), bought: p.bought.filter((x) => typeof x === "string") };
  } catch {
    // 깨진 값은 새 진열로
  }
  return { period: periodKey, reroll: 0, bought: [] };
}

export function saveMerchantState(userHash: string, state: MerchantState): void {
  try {
    localStorage.setItem(STORAGE_PREFIX + userHash, JSON.stringify(state));
  } catch {
    // 저장이 안 되면 이번 화면에서만 기억한다
  }
}
