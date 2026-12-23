/**
 * 캠프 비단길 상인 — 시간별 특가 상품 랜덤 판매 (2026-12-23).
 * 매 정시(YYYY-MM-DD-HH)마다 결정론적 시드로 4종 특가 상품이 무작위 진열된다.
 * 구매 기록은 시간 키 단위로 localStorage 에 저장해 정시가 지나면 자동으로 새 상품이 들어온다.
 */

export type MerchantCurrency = "gold" | "silver" | "gems";
export type MerchantReward =
  | { kind: "materials"; amount: number }
  | { kind: "gems"; amount: number }
  | { kind: "silver"; amount: number }
  | { kind: "gold"; amount: number }
  | { kind: "shoulderShards"; amount: number }
  | { kind: "skillCores"; amount: number }
  | { kind: "boostHours"; amount: number };

export type MerchantOffer = {
  id: string;
  name: string;
  desc: string;
  discountPct: number;
  currency: MerchantCurrency;
  origPrice: number;
  price: number;
  reward: MerchantReward;
  tag?: string;
};

const POOL: readonly Omit<MerchantOffer, "price">[] = [
  { id: "stones-s", name: "강화석 꾸러미", desc: "강화석 ×12", discountPct: 30, currency: "silver", origPrice: 120, reward: { kind: "materials", amount: 12 }, tag: "인기" },
  { id: "stones-l", name: "대장간 강화석 상자", desc: "강화석 ×30", discountPct: 40, currency: "gems", origPrice: 25, reward: { kind: "materials", amount: 30 }, tag: "특가" },
  { id: "gems-pouch", name: "붉은 보석 주머니", desc: "보석 ×6", discountPct: 35, currency: "silver", origPrice: 280, reward: { kind: "gems", amount: 6 }, tag: "한정" },
  { id: "silver-sack", name: "비단길 은화 자루", desc: "은화 ×180", discountPct: 25, currency: "gold", origPrice: 600, reward: { kind: "silver", amount: 180 } },
  { id: "core-deal", name: "고대 스킬 코어", desc: "스킬 코어 ×2", discountPct: 35, currency: "gems", origPrice: 30, reward: { kind: "skillCores", amount: 2 }, tag: "희귀" },
  { id: "shoulder-pack", name: "견갑 파편 묶음", desc: "견갑 조각 ×25", discountPct: 30, currency: "silver", origPrice: 160, reward: { kind: "shoulderShards", amount: 25 } },
  { id: "boost-2h", name: "초원 질주 모래시계", desc: "방치 2배 가속 2시간", discountPct: 40, currency: "gems", origPrice: 20, reward: { kind: "boostHours", amount: 2 }, tag: "특가" },
  { id: "gold-chest", name: "상단 금화 상자", desc: "사냥 골드 보급", discountPct: 25, currency: "silver", origPrice: 90, reward: { kind: "gold", amount: 1200 } },
];

export function merchantHourKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const h = String(now.getHours()).padStart(2, "0");
  return `${y}-${m}-${d}-${h}`;
}

export function msUntilNextHour(now = Date.now()): number {
  const hourMs = 3_600_000;
  return hourMs - (now % hourMs);
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** 현재 시간 키로 4개의 랜덤 특가 상품을 결정론적으로 뽑는다 */
export function hourlyMerchantOffers(hourKey = merchantHourKey(), stageScale = 1): MerchantOffer[] {
  const arr = [...POOL];
  let seed = hashSeed(`camp-merchant:${hourKey}`);
  const nextRand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(nextRand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  const mul = Math.max(1, Math.round(stageScale));
  return arr.slice(0, 4).map((raw) => {
    const price = Math.max(1, Math.round(raw.origPrice * (1 - raw.discountPct / 100)));
    if (raw.reward.kind === "gold") {
      const scaled = raw.reward.amount * mul;
      return { ...raw, price, desc: `골드 ×${scaled.toLocaleString()}`, reward: { kind: "gold", amount: scaled } };
    }
    return { ...raw, price };
  });
}

const STORAGE_PREFIX = "dodgebullets:camp-merchant:v1:";

export function loadMerchantBought(userHash: string, hourKey = merchantHourKey()): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + userHash);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as { hour?: string; bought?: string[] };
    return parsed.hour === hourKey && Array.isArray(parsed.bought) ? parsed.bought : [];
  } catch {
    return [];
  }
}

export function saveMerchantBought(userHash: string, hourKey: string, bought: string[]): void {
  try {
    localStorage.setItem(STORAGE_PREFIX + userHash, JSON.stringify({ hour: hourKey, bought }));
  } catch {
    // ignore storage errors
  }
}
