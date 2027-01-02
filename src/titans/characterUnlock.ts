/**
 * 캐릭터 얻는 길 — 콘텐츠 해금 조건 · 캐릭터 뽑기 (2026-12-09, 사용자: "추가된 캐릭터를 상점에서 사거나 뽑기로 얻거나 콘텐츠에서 해금되게").
 * 길 종류는 titans/anim.ts CHARACTER_ACQUIRE. 모두 보석 · 진행으로 준다 — 실결제 상품이 아니라 환불 회수(payments revokePurchase) 대상이 아니다.
 * 뽑기는 동료 소환과 따로다(동료 확률 · 밸런스는 그대로).
 */
import { type CharacterSkinId } from "./anim";
import type { CharacterProgress } from "../progression/model";

/** 콘텐츠 해금 — 지금 값 · 목표 값 · 짧은 말 */
type Unlock = { label: string; need: number; have: (p: CharacterProgress) => number };
export const CHARACTER_UNLOCK: Partial<Record<CharacterSkinId, Unlock>> = {
  jade: { label: "사냥터 최고 30층", need: 30, have: (p) => p.titanBestStage },
  storm: { label: "환생 1회", need: 1, have: (p) => p.rebirthCount },
};

export function unlockStatus(skin: CharacterSkinId, p: CharacterProgress): { label: string; have: number; need: number; met: boolean } | null {
  const u = CHARACTER_UNLOCK[skin];
  if (!u) return null;
  const have = Math.max(0, Math.floor(u.have(p) || 0));
  return { label: u.label, have: Math.min(have, u.need), need: u.need, met: have >= u.need };
}

/** 정말 가진 캐릭터(테스트 모드 입어 보기는 뺀다) */
export const ownsCharacter = (skin: CharacterSkinId, p: CharacterProgress): boolean => skin === "default" || p.ownedCharacters.includes(skin);

/** 캐릭터 뽑기 — 한 번 보석 30, 이미 가진 캐릭터가 나오면 보석 10 돌려받음 */
export const CHARACTER_GACHA_COST = 30;
export const CHARACTER_GACHA_REFUND = 10;
/** 뽑기 판 (2026-12-11, 사용자 피드백 5 "캐릭터 뽑기 3개만 나옴 · 특징별 등급 · 특색") — 3종 → 7종 · 등급(R~UR). 확률은 무게 ÷ 무게 합(gachaRate) — 2026-12-28 새 8종을 더해 합이 118, 같은 날 R · SR · UR 여섯을 더해 182, 12-30 SR · UR 여섯을 더해 213 이다.
 *  보석 캐릭터(여우 · 진홍) · 해금 캐릭터(폭풍 · 비취)도 낮은 확률로 나온다 — 원래 길(보석 · 해금)은 그대로. 실결제 넷은 넣지 않는다 */
export type GachaTier = "R" | "SR" | "SSR" | "SSSR" | "UR" | "UUR";
export const CHARACTER_TIER: Record<CharacterSkinId, GachaTier> = {
  default: "R",
  shadow: "R",
  azure: "R",
  rose: "SR",
  crimson: "SR",
  fox: "SSR",
  obsidian: "SSR",
  dawn: "SSR",
  storm: "SSSR",
  ember: "SSSR",
  frost: "SSSR",
  jade: "UR",
  yisunsin: "UUR",
  tokugawa: "UUR",
  eaglehunter: "SSSR",
  khanguard: "SSSR",
  khatun: "SSSR",
  windmage: "SSSR",
  hordegen: "UR",
  moonarcher: "UR",
  skygeneral: "UUR",
  skyshaman: "UR",
  herder: "R",
  spearling: "R",
  wolfscout: "SR",
  herbshaman: "SR",
  blackbanner: "UR",
  stargazer: "UR",
  caravan: "SR",
  gwonyul: "SR",
  qijiguang: "SR",
  goldarrow: "UR",
  zhugeliang: "UUR",
  yukimura: "UR",
};
export const GACHA_POOL: { id: CharacterSkinId; weight: number; tier: GachaTier }[] = [
  { id: "shadow", weight: 28, tier: "R" },
  { id: "azure", weight: 24, tier: "R" },
  { id: "rose", weight: 17, tier: "SR" },
  { id: "crimson", weight: 12, tier: "SR" },
  { id: "fox", weight: 8, tier: "SSR" },
  { id: "storm", weight: 5, tier: "SSSR" },
  { id: "jade", weight: 4, tier: "UR" },
  { id: "yisunsin", weight: 1, tier: "UUR" },
  { id: "tokugawa", weight: 1, tier: "UUR" },
  // 2026-12-28 등급표 시안 여덟 — 같은 등급의 기존 무게를 넘지 않게(SSSR 3 · UR 2 · UUR 1)
  { id: "eaglehunter", weight: 3, tier: "SSSR" },
  { id: "khanguard", weight: 3, tier: "SSSR" },
  { id: "khatun", weight: 3, tier: "SSSR" },
  { id: "windmage", weight: 3, tier: "SSSR" },
  { id: "hordegen", weight: 2, tier: "UR" },
  { id: "moonarcher", weight: 2, tier: "UR" },
  { id: "skygeneral", weight: 1, tier: "UUR" },
  { id: "skyshaman", weight: 2, tier: "UR" },
  // 2026-12-28 R · SR · UR 둘씩 — 같은 등급 기존 무게보다 조금 낮게(R 20 · 18, SR 12 · 10, UR 2 · 2)
  { id: "herder", weight: 20, tier: "R" },
  { id: "spearling", weight: 18, tier: "R" },
  { id: "wolfscout", weight: 12, tier: "SR" },
  { id: "herbshaman", weight: 10, tier: "SR" },
  { id: "blackbanner", weight: 2, tier: "UR" },
  { id: "stargazer", weight: 2, tier: "UR" },
  // 2026-12-30 SR · UR 셋씩 — SR 은 앞 SR(12 · 10)보다 낮게 9 · 8 · 8, UR 은 2
  { id: "caravan", weight: 9, tier: "SR" },
  { id: "gwonyul", weight: 8, tier: "SR" },
  { id: "qijiguang", weight: 8, tier: "SR" },
  { id: "goldarrow", weight: 2, tier: "UR" },
  { id: "zhugeliang", weight: 1, tier: "UUR" },
  { id: "yukimura", weight: 2, tier: "UR" },
];
/** 화면 정렬용 등급 순서(2026-12-30 사용자: "캐릭터 란에 등급별 정렬 다시해줘") — 낮은 등급부터. 같은 등급은 원래 순서를 지킨다(Array.sort 는 안정 정렬). 뽑기 판(GACHA_POOL) 자체의 순서는 건드리지 않는다 */
export const TIER_ORDER: readonly GachaTier[] = ["R", "SR", "SSR", "SSSR", "UR", "UUR"];
export const byTier = <T>(items: readonly T[], tierOf: (item: T) => GachaTier): T[] => [...items].sort((a, b) => TIER_ORDER.indexOf(tierOf(a)) - TIER_ORDER.indexOf(tierOf(b)));
export const gachaTier = (id: CharacterSkinId): GachaTier | null => GACHA_POOL.find((g) => g.id === id)?.tier ?? CHARACTER_TIER[id] ?? null;
const GACHA_TOTAL = GACHA_POOL.reduce((s, g) => s + g.weight, 0);
/** 확률 표 — 화면에 그대로 보여 준다 */
//  2026-12-30 무게 합이 213 이 되며 UUR(무게 1)이 정수 반올림으로 0% 로 보였다 — 소수 한 자리(0.5%)로 보인다
export const gachaRate = (id: CharacterSkinId): number => Math.round((GACHA_POOL.find((g) => g.id === id)?.weight ?? 0) / GACHA_TOTAL * 1000) / 10;

export function rollCharacterGacha(rand: number = Math.random()): CharacterSkinId {
  let r = rand * GACHA_TOTAL;
  for (const g of GACHA_POOL) { r -= g.weight; if (r < 0) return g.id; }
  return GACHA_POOL[GACHA_POOL.length - 1].id;
}

/** 뽑기 한 번을 저장에 적용 — updateCharacterProgress 안에서 부른다(보석이 모자라면 그대로) */
export function applyGacha(current: CharacterProgress, pick: CharacterSkinId): { next: CharacterProgress; dup: boolean } | null {
  if (current.redGems < CHARACTER_GACHA_COST) return null;
  const dup = current.ownedCharacters.includes(pick);
  const redGems = current.redGems - CHARACTER_GACHA_COST + (dup ? CHARACTER_GACHA_REFUND : 0);
  return { next: { ...current, redGems, ownedCharacters: dup ? current.ownedCharacters : [...current.ownedCharacters, pick] }, dup };
}

export const CHARACTER_GACHA_COST_10 = CHARACTER_GACHA_COST * 9;
export function applyGachaTen(current: CharacterProgress, picks: CharacterSkinId[]): { next: CharacterProgress; results: { id: CharacterSkinId; dup: boolean }[] } | null {
  if (current.redGems < CHARACTER_GACHA_COST_10) return null;
  let redGems = current.redGems - CHARACTER_GACHA_COST_10;
  let owned = current.ownedCharacters;
  const results: { id: CharacterSkinId; dup: boolean }[] = [];
  for (const pick of picks) {
    const dup = owned.includes(pick);
    if (dup) redGems += CHARACTER_GACHA_REFUND;
    else owned = [...owned, pick];
    results.push({ id: pick, dup });
  }
  return { next: { ...current, redGems, ownedCharacters: owned }, results };
}
