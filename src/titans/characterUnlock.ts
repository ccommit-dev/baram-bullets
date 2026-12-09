/**
 * 캐릭터 얻는 길 — 콘텐츠 해금 조건 · 캐릭터 뽑기 (2026-12-09, 사용자: "추가된 캐릭터를 상점에서 사거나 뽑기로 얻거나 콘텐츠에서 해금되게").
 * 길 종류는 titans/anim.ts CHARACTER_ACQUIRE. 모두 보석 · 진행으로 준다 — 실결제 상품이 아니라 환불 회수(payments revokePurchase) 대상이 아니다.
 * 뽑기는 동료 소환과 따로다(동료 확률 · 밸런스는 그대로).
 */
import { CHARACTER_ACQUIRE, CHARACTER_SKINS, type CharacterSkinId } from "./anim";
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
export const GACHA_POOL: { id: CharacterSkinId; weight: number }[] = CHARACTER_SKINS.flatMap((id) => {
  const a = CHARACTER_ACQUIRE[id];
  return a.kind === "gacha" ? [{ id, weight: a.weight }] : [];
});
const GACHA_TOTAL = GACHA_POOL.reduce((s, g) => s + g.weight, 0);
/** 확률 표 — 화면에 그대로 보여 준다 */
export const gachaRate = (id: CharacterSkinId): number => Math.round((GACHA_POOL.find((g) => g.id === id)?.weight ?? 0) / GACHA_TOTAL * 100);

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
