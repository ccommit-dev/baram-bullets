/**
 * VIP 누적 결제 등급 & 레벨별 보상 (2026-12-31)
 * - 결제 금액(₩) 누적에 따라 VIP 레벨 상승 (Lv.0 ~ Lv.10)
 * - 레벨이 오를 때마다 보석 · 강화석 · 은화 · 영구 골드 배율 보너스 지급
 * - 키 접두사 `dodgebullets:vip:v1:` 는 save/keys.ts DEVICE_KEY_PREFIXES 에 등록됨
 */

export type VipTierDef = {
  level: number;
  needKrw: number;
  title: string;
  goldBonusPct: number;
  reward: { gems: number; materials: number; silver: number };
};

export const VIP_TIERS: readonly VipTierDef[] = [
  { level: 1, needKrw: 1_000, title: "초원 후원자", goldBonusPct: 5, reward: { gems: 15, materials: 15, silver: 120 } },
  { level: 2, needKrw: 5_000, title: "은빛 기수", goldBonusPct: 10, reward: { gems: 30, materials: 30, silver: 260 } },
  { level: 3, needKrw: 12_000, title: "황금 목동", goldBonusPct: 15, reward: { gems: 55, materials: 50, silver: 450 } },
  { level: 4, needKrw: 25_000, title: "부족 수호자", goldBonusPct: 22, reward: { gems: 90, materials: 80, silver: 750 } },
  { level: 5, needKrw: 50_000, title: "백마 장군", goldBonusPct: 30, reward: { gems: 140, materials: 120, silver: 1_200 } },
  { level: 6, needKrw: 85_000, title: "초원 대장군", goldBonusPct: 40, reward: { gems: 210, materials: 180, silver: 1_800 } },
  { level: 7, needKrw: 130_000, title: "황금 천막주", goldBonusPct: 52, reward: { gems: 300, materials: 260, silver: 2_600 } },
  { level: 8, needKrw: 190_000, title: "칸의 혈맹", goldBonusPct: 65, reward: { gems: 420, materials: 360, silver: 3_600 } },
  { level: 9, needKrw: 260_000, title: "태양의 대칸", goldBonusPct: 80, reward: { gems: 580, materials: 480, silver: 5_000 } },
  { level: 10, needKrw: 350_000, title: "영원한 천명", goldBonusPct: 100, reward: { gems: 800, materials: 650, silver: 7_500 } },
];

export type VipSave = {
  spendKrw: number;
  claimedLevels: number[];
};

const VIP_PREFIX = "dodgebullets:vip:v1:";

export function loadVip(userHash: string): VipSave {
  try {
    const raw = localStorage.getItem(VIP_PREFIX + userHash);
    if (!raw) return { spendKrw: 0, claimedLevels: [] };
    const p = JSON.parse(raw) as Partial<VipSave>;
    return {
      spendKrw: typeof p.spendKrw === "number" && Number.isFinite(p.spendKrw) ? Math.max(0, Math.floor(p.spendKrw)) : 0,
      claimedLevels: Array.isArray(p.claimedLevels) ? p.claimedLevels.filter((x): x is number => typeof x === "number") : [],
    };
  } catch {
    return { spendKrw: 0, claimedLevels: [] };
  }
}

export function saveVip(userHash: string, state: VipSave): void {
  try {
    localStorage.setItem(VIP_PREFIX + userHash, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function addVipSpend(userHash: string, krw: number): VipSave {
  const cur = loadVip(userHash);
  const add = Math.max(0, Math.floor(krw));
  const next: VipSave = { ...cur, spendKrw: cur.spendKrw + add };
  saveVip(userHash, next);
  return next;
}

export function vipLevelOf(spendKrw: number): number {
  let lv = 0;
  for (const t of VIP_TIERS) {
    if (spendKrw >= t.needKrw) lv = t.level;
  }
  return lv;
}

export function vipStatus(state: VipSave) {
  const level = vipLevelOf(state.spendKrw);
  const current = VIP_TIERS.find((t) => t.level === level) ?? null;
  const next = VIP_TIERS.find((t) => t.level === level + 1) ?? null;
  const prevNeed = current?.needKrw ?? 0;
  const nextNeed = next?.needKrw ?? prevNeed;
  const pct = next ? Math.min(100, Math.max(0, Math.round(((state.spendKrw - prevNeed) / Math.max(1, nextNeed - prevNeed)) * 100))) : 100;
  const claimable = VIP_TIERS.filter((t) => t.level <= level && !state.claimedLevels.includes(t.level));
  return {
    level,
    title: current?.title ?? "초원 여행자",
    goldBonusPct: current?.goldBonusPct ?? 0,
    spendKrw: state.spendKrw,
    nextNeed: next ? next.needKrw : null,
    remainKrw: next ? Math.max(0, next.needKrw - state.spendKrw) : 0,
    pct,
    claimable,
  };
}

export function markVipClaimed(userHash: string, level: number): VipSave {
  const cur = loadVip(userHash);
  if (cur.claimedLevels.includes(level)) return cur;
  const next: VipSave = { ...cur, claimedLevels: [...cur.claimedLevels, level] };
  saveVip(userHash, next);
  return next;
}

export function parsePriceKrw(priceText: string): number {
  const digits = priceText.replace(/[^0-9]/g, "");
  const n = Number.parseInt(digits, 10);
  return Number.isFinite(n) && n > 0 ? n : 1_100;
}
