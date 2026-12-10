import { skinTable } from "../skin/skinPack";
import { MOUNT_SEAT } from "./mountRide";

/**
 * 탈것 (2026-11-03, 사용자: "탈것도 아이템으로 만들어줘 상점에서도 팔고 강화도 가능하게") — 펫과 같은 길.
 * 상점 꾸미기 → 탈것에서 붉은 보석으로 사고, 1마리 장착, 강화석으로 강화. 효과는 사냥 골드뿐이라 전투 밸런스(성문 방어 · 대장 시간)를 건드리지 않는다.
 * 그림: scripts/retro/mount-pixel.mjs — 기사 도트와 같은 점 크기로 직접 찍은 15종(2026-12-09, 사용자 탈것 시안 6판 "개구리 빼고 다넣어줘"). 왼쪽을 보게 굽고 CSS 로 뒤집는다.
 *   예전 넷(boar · deer · wolf · drake)은 저장 호환으로 id 를 남기고 그림 · 이름만 바꿨다(당나귀 → 멧돼지, 늑대 → 호랑이). 새 11종은 넷의 등급 값(보석 · 효과 · 강화비)을 그대로 나눠 쓴다 — 하나만 타니 효과 상한은 그대로.
 */
export type MountId = "boar" | "horse" | "capy" | "ram" | "deer" | "bear" | "panda" | "yak" | "camel" | "ostrich" | "wolf" | "lion" | "raptor" | "drake" | "unicorn";
export const MOUNT_MAX_LEVEL = 10;
/** base · perLevel = 사냥 골드, idleBase · idlePerLevel = 방치 보상 배율(전설 이상), upCost = Lv 당 강화석 (2026-11-09, 사용자 목록 B3 · B4 —
 *  "값은 6.7배인데 효과는 2.5배 · 사냥 골드뿐" · "등급과 상관없이 강화비가 같다") */
export type MountDef = { id: MountId; name: string; art: string; gemPrice: number; base: number; perLevel: number; idleBase: number; idlePerLevel: number; upCost: number };
export const MOUNT_DEFS: Record<MountId, MountDef> = skinTable<Record<MountId, MountDef>>({
  boar: { id: "boar", name: "도토리 멧돼지", art: "mount-boar", gemPrice: 30, base: 0.02, perLevel: 0.004, idleBase: 0, idlePerLevel: 0, upCost: 30 },
  horse: { id: "horse", name: "밤색 말", art: "mount-horse", gemPrice: 30, base: 0.02, perLevel: 0.004, idleBase: 0, idlePerLevel: 0, upCost: 30 },
  capy: { id: "capy", name: "느긋한 카피바라", art: "mount-capy", gemPrice: 30, base: 0.02, perLevel: 0.004, idleBase: 0, idlePerLevel: 0, upCost: 30 },
  ram: { id: "ram", name: "뿔 산양", art: "mount-ram", gemPrice: 30, base: 0.02, perLevel: 0.004, idleBase: 0, idlePerLevel: 0, upCost: 30 },
  deer: { id: "deer", name: "숲 사슴", art: "mount-deer", gemPrice: 60, base: 0.035, perLevel: 0.005, idleBase: 0.03, idlePerLevel: 0.003, upCost: 40 },
  bear: { id: "bear", name: "갈색 곰", art: "mount-bear", gemPrice: 60, base: 0.035, perLevel: 0.005, idleBase: 0.03, idlePerLevel: 0.003, upCost: 40 },
  panda: { id: "panda", name: "대나무 판다", art: "mount-panda", gemPrice: 60, base: 0.035, perLevel: 0.005, idleBase: 0.03, idlePerLevel: 0.003, upCost: 40 },
  yak: { id: "yak", name: "털북숭이 야크", art: "mount-yak", gemPrice: 60, base: 0.035, perLevel: 0.005, idleBase: 0.03, idlePerLevel: 0.003, upCost: 40 },
  camel: { id: "camel", name: "사막 낙타", art: "mount-camel", gemPrice: 60, base: 0.035, perLevel: 0.005, idleBase: 0.03, idlePerLevel: 0.003, upCost: 40 },
  ostrich: { id: "ostrich", name: "타조새", art: "mount-ostrich", gemPrice: 60, base: 0.035, perLevel: 0.005, idleBase: 0.03, idlePerLevel: 0.003, upCost: 40 },
  wolf: { id: "wolf", name: "줄무늬 호랑이", art: "mount-wolf", gemPrice: 100, base: 0.05, perLevel: 0.006, idleBase: 0.05, idlePerLevel: 0.004, upCost: 50 },
  lion: { id: "lion", name: "황금 사자", art: "mount-lion", gemPrice: 100, base: 0.05, perLevel: 0.006, idleBase: 0.05, idlePerLevel: 0.004, upCost: 50 },
  raptor: { id: "raptor", name: "초록 랩터", art: "mount-raptor", gemPrice: 100, base: 0.05, perLevel: 0.006, idleBase: 0.05, idlePerLevel: 0.004, upCost: 50 },
  drake: { id: "drake", name: "천상의 백마", art: "mount-drake", gemPrice: 200, base: 0.07, perLevel: 0.008, idleBase: 0.08, idlePerLevel: 0.006, upCost: 70 },
  unicorn: { id: "unicorn", name: "유니콘", art: "mount-unicorn", gemPrice: 200, base: 0.07, perLevel: 0.008, idleBase: 0.08, idlePerLevel: 0.006, upCost: 70 },
});
/** 상점 순서 — 값이 싼 것부터 */
export const MOUNT_IDS: MountId[] = ["boar", "horse", "capy", "ram", "deer", "bear", "panda", "yak", "camel", "ostrich", "wolf", "lion", "raptor", "drake", "unicorn"];
/** 앉는 자리 차이 (2026-11-09, 사용자 목록 R3 "다리 긴 사슴 · 짧은 멧돼지에 같은 높이로 앉는다") — 탈것 시트의 안장 자리(MOUNT_SEAT, 조립이 적는다)가
 *  예전 공통 자리([0.455, 0.635])에서 벗어난 만큼 주인공을 옮긴다. 값은 주인공 상자 비율 % — 탈것 상자(200% 정사각)에서 가로 ×200 · 세로 ×100 */
const SEAT_BASE = [0.455, 0.635] as const;
export function mountSeatShift(art: string): [number, number] {
  const s = MOUNT_SEAT[art];
  return s ? [(s[0] - SEAT_BASE[0]) * 200, (s[1] - SEAT_BASE[1]) * 100] : [0, 0];
}
/** 종 특징 (2026-11-09, 사용자: "탈것이 볼품없다 — 특징과 과금 느낌") — 상점 카드 칩. 그림(art-gen/blender/lib/mount.py)의 꾸밈과 같은 말 */
export const MOUNT_TRAITS: Record<MountId, readonly string[]> = skinTable<Record<MountId, readonly string[]>>({
  boar: ["엄니 돌진", "도토리 안장"],
  horse: ["갈기 바람", "붉은 안장"],
  capy: ["느긋한 걸음", "물놀이"],
  ram: ["말린 뿔", "털 방석"],
  deer: ["가지뿔", "흰 점박이"],
  bear: ["곰 발바닥", "든든한 등"],
  panda: ["대나무 간식", "검은 눈가"],
  yak: ["털북숭이", "흰 뿔"],
  camel: ["사막 혹", "긴 목"],
  ostrich: ["두 발 질주", "흰 꽁지"],
  wolf: ["줄무늬", "범 발톱"],
  lion: ["황금 갈기", "왕의 포효"],
  raptor: ["등 가시", "꼬리 균형"],
  drake: ["흰 날개", "금빛 갈기"],
  unicorn: ["금빛 뿔", "분홍 갈기"],
});
export const isMountId = (v: unknown): v is MountId => typeof v === "string" && (MOUNT_IDS as string[]).includes(v);

/** 사냥 골드 증가(0.02 = +2%) — 레벨 0 = 미보유 */
export function mountGoldBonus(id: MountId, level: number): number {
  if (level <= 0) return 0;
  const def = MOUNT_DEFS[id];
  return def.base + def.perLevel * (Math.min(MOUNT_MAX_LEVEL, level) - 1);
}
/** 장착한 탈것의 사냥 골드 증가 */
export function activeMountGold(mounts: Partial<Record<MountId, number>>, active: string): number {
  return isMountId(active) ? mountGoldBonus(active, mounts[active] ?? 0) : 0;
}
/** 다음 레벨 강화석 — 최대면 null. 등급마다 Lv 당 값(upCost, 30 · 40 · 50 · 70) */
export function mountUpgradeCost(level: number, id: MountId = "boar"): number | null {
  return level <= 0 || level >= MOUNT_MAX_LEVEL ? null : level * MOUNT_DEFS[id].upCost;
}
/** 방치 보상 배율 증가(0.03 = +3%) — 전설 이상만, 레벨 0 = 미보유 */
export function mountIdleBonus(id: MountId, level: number): number {
  const def = MOUNT_DEFS[id];
  if (level <= 0 || def.idleBase <= 0) return 0;
  return def.idleBase + def.idlePerLevel * (Math.min(MOUNT_MAX_LEVEL, level) - 1);
}
/** 장착한 탈것의 방치 보상 증가 — progression/idle.ts 가 펫처럼 상한 안에서 더한다 */
export function activeMountIdle(mounts: Partial<Record<MountId, number>>, active: string): number {
  return isMountId(active) ? mountIdleBonus(active, mounts[active] ?? 0) : 0;
}
