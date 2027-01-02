/**
 * 펫 · 탈것 뽑기 (2027-01-01, 사용자: "상점 뽑기에 펫, 탈것도 캐릭터처럼 변경") — 캐릭터 뽑기(characterUnlock)와 같은 틀.
 * 예전엔 원하는 한 마리를 골라 보석으로 바로 샀지만, 이제 뽑기 버튼을 누르면 등급 무게로 무작위 1마리 — 이미 가진 게 나오면 보석 일부를 돌려받는다(캐릭터와 같은 1/3 비율).
 * 등급 무게는 캐릭터 뽑기 풀의 등급별 평균 무게와 같은 비율(R 20 · SR 10 · SSR 5 · SSSR 3 · UR 2 · UUR 1, 한 단계씩 절반)을 쓴다.
 */
import type { GachaTier } from "./characterUnlock";
import type { CharacterProgress } from "../progression/model";
import { PET_IDS, PET_TIER, type PetId } from "./pets";
import { MOUNT_IDS, MOUNT_TIER, mountLevelFromStones, type MountId } from "./mounts";

const TIER_WEIGHT: Record<GachaTier, number> = { R: 20, SR: 10, SSR: 5, SSSR: 3, UR: 2, UUR: 1 };

function exactPoolRates<T extends string>(ids: readonly T[], tierOf: (id: T) => GachaTier): Record<T, number> {
  const total = ids.reduce((s, id) => s + TIER_WEIGHT[tierOf(id)], 0);
  const raw = ids.map((id) => {
    const exact = (TIER_WEIGHT[tierOf(id)] / total) * 1000;
    const floor = Math.floor(exact);
    return { id, floor, rem: exact - floor };
  });
  const diff = 1000 - raw.reduce((s, r) => s + r.floor, 0);
  const byRem = [...raw].sort((a, b) => b.rem - a.rem);
  for (let i = 0; i < diff; i += 1) byRem[i % byRem.length].floor += 1;
  return Object.fromEntries(raw.map((r) => [r.id, r.floor / 10])) as Record<T, number>;
}
let petRateCache: Record<PetId, number> | null = null;
let mountRateCache: Record<MountId, number> | null = null;

export const PET_GACHA_COST = 30;
export const PET_GACHA_REFUND = 10;
export function rollPetGacha(rand: number = Math.random()): PetId {
  const total = PET_IDS.reduce((s, id) => s + TIER_WEIGHT[PET_TIER[id]], 0);
  let r = rand * total;
  for (const id of PET_IDS) { r -= TIER_WEIGHT[PET_TIER[id]]; if (r < 0) return id; }
  return PET_IDS[PET_IDS.length - 1];
}
export function petGachaRate(id: PetId): number {
  petRateCache ??= exactPoolRates(PET_IDS, (i) => PET_TIER[i]);
  return petRateCache[id];
}
/** 뽑기 한 번을 저장에 적용 — 보석이 모자라면 null. 이미 가진 펫이 나오면 보석만 돌려받는다(레벨은 간식으로 따로 키운다) */
export function applyPetGacha(current: CharacterProgress, pick: PetId): { next: CharacterProgress; dup: boolean } | null {
  if (current.redGems < PET_GACHA_COST) return null;
  const dup = (current.pets[pick] ?? 0) > 0;
  const redGems = current.redGems - PET_GACHA_COST + (dup ? PET_GACHA_REFUND : 0);
  if (dup) return { next: { ...current, redGems }, dup };
  return { next: { ...current, redGems, pets: { ...current.pets, [pick]: 1 }, activePet: current.activePet || pick }, dup };
}

export const PET_GACHA_COST_10 = PET_GACHA_COST * 9;
export function applyPetGachaTen(current: CharacterProgress, picks: PetId[]): { next: CharacterProgress; results: { id: PetId; dup: boolean }[] } | null {
  if (current.redGems < PET_GACHA_COST_10) return null;
  let redGems = current.redGems - PET_GACHA_COST_10;
  let pets = { ...current.pets };
  let activePet = current.activePet;
  const results: { id: PetId; dup: boolean }[] = [];
  for (const pick of picks) {
    const dup = (pets[pick] ?? 0) > 0;
    if (dup) redGems += PET_GACHA_REFUND;
    else { pets = { ...pets, [pick]: 1 }; activePet = activePet || pick; }
    results.push({ id: pick, dup });
  }
  return { next: { ...current, redGems, pets, activePet }, results };
}

export const MOUNT_GACHA_COST = 30;
export const MOUNT_GACHA_REFUND = 10;
export function rollMountGacha(rand: number = Math.random()): MountId {
  const total = MOUNT_IDS.reduce((s, id) => s + TIER_WEIGHT[MOUNT_TIER[id]], 0);
  let r = rand * total;
  for (const id of MOUNT_IDS) { r -= TIER_WEIGHT[MOUNT_TIER[id]]; if (r < 0) return id; }
  return MOUNT_IDS[MOUNT_IDS.length - 1];
}
export function mountGachaRate(id: MountId): number {
  mountRateCache ??= exactPoolRates(MOUNT_IDS, (i) => MOUNT_TIER[i]);
  return mountRateCache[id];
}
/** 뽑기 한 번을 저장에 적용 — 이미 가진 탈것이 나오면 보석만 돌려받는다. 새 탈것은 가장 키운 탈것만큼 레벨부터(탈것 강화석은 한 값, buyMount와 같은 규칙) */
export function applyMountGacha(current: CharacterProgress, pick: MountId): { next: CharacterProgress; dup: boolean } | null {
  if (current.redGems < MOUNT_GACHA_COST) return null;
  const dup = (current.mounts[pick] ?? 0) > 0;
  const redGems = current.redGems - MOUNT_GACHA_COST + (dup ? MOUNT_GACHA_REFUND : 0);
  if (dup) return { next: { ...current, redGems }, dup };
  const carried = mountLevelFromStones(pick, current.mountStones);
  return { next: { ...current, redGems, mounts: { ...current.mounts, [pick]: carried }, activeMount: current.activeMount || pick }, dup: false };
}

export const MOUNT_GACHA_COST_10 = MOUNT_GACHA_COST * 9;
export function applyMountGachaTen(current: CharacterProgress, picks: MountId[]): { next: CharacterProgress; results: { id: MountId; dup: boolean }[] } | null {
  if (current.redGems < MOUNT_GACHA_COST_10) return null;
  let redGems = current.redGems - MOUNT_GACHA_COST_10;
  let mounts = { ...current.mounts };
  let activeMount = current.activeMount;
  const results: { id: MountId; dup: boolean }[] = [];
  for (const pick of picks) {
    const dup = (mounts[pick] ?? 0) > 0;
    if (dup) redGems += MOUNT_GACHA_REFUND;
    else { mounts = { ...mounts, [pick]: mountLevelFromStones(pick, current.mountStones) }; activeMount = activeMount || pick; }
    results.push({ id: pick, dup });
  }
  return { next: { ...current, redGems, mounts, activeMount }, results };
}
