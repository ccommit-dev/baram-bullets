import { skinTable } from "../skin/skinPack";
import { MOUNT_SEAT } from "./mountRide";

/**
 * 탈것 (2026-11-03, 사용자: "탈것도 아이템으로 만들어줘 상점에서도 팔고 강화도 가능하게") — 펫과 같은 길.
 * 상점 꾸미기 → 탈것에서 붉은 보석으로 사고, 1마리 장착, 강화석으로 강화. 효과는 사냥 골드뿐이라 전투 밸런스(성문 방어 · 대장 시간)를 건드리지 않는다.
 * 그림: scripts/retro/mount-pixel.mjs — 기사 도트와 같은 점 크기로 직접 찍은 15종(2026-12-09, 사용자 탈것 시안 6판 "개구리 빼고 다넣어줘"). 왼쪽을 보게 굽고 CSS 로 뒤집는다.
 *   예전 넷(boar · deer · wolf · drake)은 저장 호환으로 id 를 남기고 그림 · 이름만 바꿨다(당나귀 → 멧돼지, 늑대 → 호랑이). 새 11종은 넷의 등급 값(보석 · 효과 · 강화비)을 그대로 나눠 쓴다 — 하나만 타니 효과 상한은 그대로.
 */
export type MountId = "boar" | "donkey" | "horse" | "capy" | "bactrian" | "ram" | "deer" | "bear" | "panda" | "yak" | "camel" | "ostrich" | "argali" | "wolf" | "lion" | "raptor" | "drake" | "goldhorse" | "unicorn";
export const MOUNT_MAX_LEVEL = 10;
/** base · perLevel = 사냥 골드, idleBase · idlePerLevel = 방치 보상 배율(전설 이상), upCost = Lv 당 강화석 (2026-11-09, 사용자 목록 B3 · B4 —
 *  "값은 6.7배인데 효과는 2.5배 · 사냥 골드뿐" · "등급과 상관없이 강화비가 같다")
 *  move = 사냥터 이동 속도(0.1 = +10%) — 등급마다 하나(영웅 10 · 전설 20 · 신화 30 · 초월 40%), 레벨과 무관 (2026-12-21, 사용자: "탈것중별로 이동속도 빠르게 등급별 추가"). 사냥터 걸음뿐이라 성문 방어 · 대장 시간 숫자는 그대로 */
export type MountDef = { id: MountId; name: string; art: string; gemPrice: number; base: number; perLevel: number; idleBase: number; idlePerLevel: number; upCost: number; move: number };
// 2026-12-28 사용자 "날개같은 너무 비현실적인건 수정해주고" — 하늘 천마(날개 · 후광) → 대칸의 흑마, 흑 그리폰 → 타이가 순록, 초록 랩터 → 마랄 사슴, 등불 거북 → 초원 야크. id · 값은 그대로(저장 호환), 그림은 나노바나나 3 애니메이션(scripts/retro/nb-mount-anim.mjs)
export const MOUNT_DEFS: Record<MountId, MountDef> = skinTable<Record<MountId, MountDef>>({
  boar: { id: "boar", name: "전투 멧돼지", art: "mount-boar", gemPrice: 30, base: 0.02, perLevel: 0.004, idleBase: 0, idlePerLevel: 0, upCost: 30, move: 0.1 },
  // 2026-12-28 사용자 "등급별 리소스 추가" — 등급표 시안의 R 회색 당나귀 · UR 황금 갑옷 말(나노바나나 3 애니메이션, scripts/retro/nb-mount-anim.mjs). 값은 같은 등급 탈것과 같다
  donkey: { id: "donkey", name: "초원 당나귀", art: "mount-donkey", gemPrice: 30, base: 0.02, perLevel: 0.004, idleBase: 0, idlePerLevel: 0, upCost: 30, move: 0.1 },
  horse: { id: "horse", name: "몽골 야생마", art: "mount-horse", gemPrice: 30, base: 0.02, perLevel: 0.004, idleBase: 0, idlePerLevel: 0, upCost: 30, move: 0.1 },
  // 2027-01-01: SR 등급인데 R(멧돼지 등)과 값이 같았다 — bactrian · ram 과 같은 SR 값으로
  capy: { id: "capy", name: "초원 야크", art: "mount-capy", gemPrice: 45, base: 0.028, perLevel: 0.0045, idleBase: 0, idlePerLevel: 0, upCost: 30, move: 0.15 },
  // 2026-12-28 사용자 "카테고리별 종류 조금더 추가해줘" — SR 쌍봉낙타 · SSR 큰뿔 아르갈리(나노바나나 3 애니메이션).
  // 2027-01-01: R(멧돼지 등)과 값이 완전히 같아 등급이 장식뿐이었다 — 가격 · 효과 · 이동속도를 R과 SSR 사이로 새로 잡는다(upCost · idleBase 는 라이브 레벨이 흔들리지 않게 그대로)
  bactrian: { id: "bactrian", name: "쌍봉낙타", art: "mount-bactrian", gemPrice: 45, base: 0.028, perLevel: 0.0045, idleBase: 0, idlePerLevel: 0, upCost: 30, move: 0.15 },
  ram: { id: "ram", name: "초원 들소", art: "mount-ram", gemPrice: 45, base: 0.028, perLevel: 0.0045, idleBase: 0, idlePerLevel: 0, upCost: 30, move: 0.15 },
  deer: { id: "deer", name: "푸른 늑대", art: "mount-deer", gemPrice: 60, base: 0.035, perLevel: 0.005, idleBase: 0.03, idlePerLevel: 0.003, upCost: 40, move: 0.2 },
  bear: { id: "bear", name: "갑옷 곰", art: "mount-bear", gemPrice: 60, base: 0.035, perLevel: 0.005, idleBase: 0.03, idlePerLevel: 0.003, upCost: 40, move: 0.2 },
  panda: { id: "panda", name: "눈표범", art: "mount-panda", gemPrice: 60, base: 0.035, perLevel: 0.005, idleBase: 0.03, idlePerLevel: 0.003, upCost: 40, move: 0.2 },
  yak: { id: "yak", name: "털코뿔소", art: "mount-yak", gemPrice: 60, base: 0.035, perLevel: 0.005, idleBase: 0.03, idlePerLevel: 0.003, upCost: 40, move: 0.2 },
  camel: { id: "camel", name: "털매머드", art: "mount-camel", gemPrice: 60, base: 0.035, perLevel: 0.005, idleBase: 0.03, idlePerLevel: 0.003, upCost: 40, move: 0.2 },
  ostrich: { id: "ostrich", name: "타이가 순록", art: "mount-ostrich", gemPrice: 60, base: 0.035, perLevel: 0.005, idleBase: 0.03, idlePerLevel: 0.003, upCost: 40, move: 0.2 },
  argali: { id: "argali", name: "큰뿔 아르갈리", art: "mount-argali", gemPrice: 60, base: 0.035, perLevel: 0.005, idleBase: 0.03, idlePerLevel: 0.003, upCost: 40, move: 0.2 },
  wolf: { id: "wolf", name: "백호", art: "mount-wolf", gemPrice: 100, base: 0.05, perLevel: 0.006, idleBase: 0.05, idlePerLevel: 0.004, upCost: 50, move: 0.3 },
  lion: { id: "lion", name: "설원 사자", art: "mount-lion", gemPrice: 100, base: 0.05, perLevel: 0.006, idleBase: 0.05, idlePerLevel: 0.004, upCost: 50, move: 0.3 },
  raptor: { id: "raptor", name: "마랄 사슴", art: "mount-raptor", gemPrice: 100, base: 0.05, perLevel: 0.006, idleBase: 0.05, idlePerLevel: 0.004, upCost: 50, move: 0.3 },
  drake: { id: "drake", name: "백마", art: "mount-drake", gemPrice: 200, base: 0.07, perLevel: 0.008, idleBase: 0.08, idlePerLevel: 0.006, upCost: 70, move: 0.4 },
  goldhorse: { id: "goldhorse", name: "황금 갑옷 말", art: "mount-goldhorse", gemPrice: 200, base: 0.07, perLevel: 0.008, idleBase: 0.08, idlePerLevel: 0.006, upCost: 70, move: 0.4 },
  // 2027-01-01: UUR(최고 등급)인데 UR(drake · goldhorse)과 값이 같았다 — UR 위로 한 단만 더(idlePerLevel · upCost 는 라이브 레벨이 흔들리지 않게 그대로)
  unicorn: { id: "unicorn", name: "대칸의 흑마", art: "mount-unicorn", gemPrice: 300, base: 0.08, perLevel: 0.009, idleBase: 0.09, idlePerLevel: 0.006, upCost: 70, move: 0.5 },
});
/** 상점 순서 — 값이 싼 것부터 */
export const MOUNT_IDS: MountId[] = ["boar", "donkey", "horse", "capy", "bactrian", "ram", "deer", "bear", "panda", "yak", "camel", "ostrich", "argali", "wolf", "lion", "raptor", "drake", "goldhorse", "unicorn"];
/** 탈것 등급 체계(R ~ UUR) — 장비 · 캐릭터 · 펫과 통일 (2026-12-23) */
export type MountTierLabel = "R" | "SR" | "SSR" | "SSSR" | "UR" | "UUR";
export const MOUNT_TIER: Record<MountId, MountTierLabel> = {
  boar: "R", donkey: "R", horse: "R",
  capy: "SR", bactrian: "SR", ram: "SR",
  deer: "SSR", bear: "SSR", panda: "SSR", yak: "SSR", camel: "SSR", ostrich: "SSR", argali: "SSR",
  wolf: "SSSR", lion: "SSSR", raptor: "SSSR",
  drake: "UR", goldhorse: "UR",
  unicorn: "UUR",
};
/** 앉는 자리 차이 (2026-11-09, 사용자 목록 R3 "다리 긴 사슴 · 짧은 멧돼지에 같은 높이로 앉는다") — 탈것 시트의 안장 자리(MOUNT_SEAT, 조립이 적는다)가
 *  예전 공통 자리([0.455, 0.635])에서 벗어난 만큼 주인공을 옮긴다. 값은 주인공 상자 비율 % — 탈것 상자(200% 정사각)에서 가로 ×200 · 세로 ×100 */
const SEAT_BASE = [0.455, 0.635] as const;
export function mountSeatShift(art: string): [number, number] {
  const s = MOUNT_SEAT[art];
  return s ? [(s[0] - SEAT_BASE[0]) * 200, (s[1] - SEAT_BASE[1]) * 100] : [0, 0];
}
/** 종 특징 (2026-11-09, 사용자: "탈것이 볼품없다 — 특징과 과금 느낌") — 상점 카드 칩. 그림(art-gen/blender/lib/mount.py)의 꾸밈과 같은 말 */
export const MOUNT_TRAITS: Record<MountId, readonly string[]> = skinTable<Record<MountId, readonly string[]>>({
  boar: ["엄니 돌진", "쇠 투구"],
  donkey: ["긴 귀", "붉은 펠트 안장"],
  horse: ["땋은 갈기", "펠트 안장"],
  capy: ["긴 털", "목 방울"],
  bactrian: ["두 혹", "줄무늬 펠트"],
  ram: ["굵은 뿔", "덥수룩한 어깨"],
  deer: ["푸른 털", "늑대 발톱"],
  bear: ["쇠 갑옷", "든든한 등"],
  panda: ["눈꽃 무늬", "긴 꼬리"],
  yak: ["털 갑옷", "큰 코뿔"],
  camel: ["긴 엄니", "털 망토"],
  ostrich: ["넓은 뿔", "눈길 걸음"],
  argali: ["말린 큰 뿔", "바위 걸음"],
  wolf: ["흰 줄무늬", "범 발톱"],
  lion: ["눈꽃 갈기", "왕의 포효"],
  raptor: ["큰 뿔", "붉은 여름 털"],
  drake: ["흰 갈기", "금빛 마구"],
  goldhorse: ["금빛 마갑", "붉은 보석"],
  unicorn: ["검은 윤기 털", "은 · 터키석 굴레"],
});
export const isMountId = (v: unknown): v is MountId => typeof v === "string" && (MOUNT_IDS as string[]).includes(v);

/** 사냥 골드 증가(0.02 = +2%) — 레벨 0 = 미보유 */
export function mountGoldBonus(id: MountId, level: number): number {
  if (level <= 0) return 0;
  const def = MOUNT_DEFS[id];
  return def.base + def.perLevel * (Math.min(MOUNT_MAX_LEVEL, level) - 1);
}
/**
 * 탈것의 지금 레벨 — 미보유 = 0. 저장의 mounts[id] 는 정규화가 탈것 강화석(mountStones)에서 다시 센 값이라 그대로 읽는다(mountLevelFromStones).
 * 예전에는 저장 레벨과 옮겨 올 레벨(mountCarryOver) 중 큰 쪽을 다시 셌다(2026-12-21 점검 3/7-2)
 */
export function mountLevel(mounts: Partial<Record<MountId, number>>, id: MountId): number {
  return Math.max(0, Math.min(MOUNT_MAX_LEVEL, mounts[id] ?? 0));
}
/** 장착한 탈것의 사냥 골드 증가 */
export function activeMountGold(mounts: Partial<Record<MountId, number>>, active: string): number {
  return isMountId(active) ? mountGoldBonus(active, mountLevel(mounts, active)) : 0;
}
/**
 * 다음 레벨 강화석 — 최대 · 미보유면 null. 등급마다 Lv 당 값(upCost, 30 · 40 · 50 · 70).
 * stones(탈것에 쓴 강화석)를 주면 그 레벨까지 모자란 몫만 — mountSpent(id, L+1) − stones (멧돼지 Lv10 1,350개 → 유니콘 Lv6 → 7 은 120개)
 */
export function mountUpgradeCost(level: number, id: MountId = "boar", stones?: number): number | null {
  if (level <= 0 || level >= MOUNT_MAX_LEVEL) return null;
  if (stones === undefined) return level * MOUNT_DEFS[id].upCost;
  const lv = mountLevelFromStones(id, stones);
  return lv >= MOUNT_MAX_LEVEL ? null : mountSpent(id, lv + 1) - stones;
}
/** Lv1 → level 까지 쓴 강화석 */
export function mountSpent(id: MountId, level: number): number {
  const lv = Math.min(MOUNT_MAX_LEVEL, Math.max(0, Math.floor(level)));
  return lv <= 1 ? 0 : (MOUNT_DEFS[id].upCost * lv * (lv - 1)) / 2;
}
/**
 * 탈것 강화석 한 값 (2026-12-22 봇 피드백 3/7-3) — 레벨이 마리마다 따로라 등급을 올려 갈아타면 한 레벨에 못 미친 몫이 버려지고(멧돼지 Lv10 1,350개 → 유니콘 Lv6 1,050개)
 * 다음 강화비는 level × upCost 로 처음부터 다시 냈다(유니콘 Lv10 까지 3,450개 · 처음부터 키우면 3,150개). 이제 탈것에 쓴 강화석을 하나(CharacterProgress.mountStones)로 두고
 * 레벨은 mountSpent(id, L) ≤ stones 인 가장 큰 L — 어느 탈것을 강화해도 같은 값이 올라 다른 탈것 레벨도 함께 맞춰진다. 미보유 여부는 mounts 가 맡는다
 */
export function mountLevelFromStones(id: MountId, stones: number): number {
  let level = 1;
  while (level < MOUNT_MAX_LEVEL && mountSpent(id, level + 1) <= stones) level += 1;
  return level;
}
/** 탈것 강화석의 끝 — 가장 비싼 탈것을 Lv10 까지(그 위는 쓸 곳이 없다) */
export const MOUNT_STONES_MAX = Math.max(...MOUNT_IDS.map((id) => mountSpent(id, MOUNT_MAX_LEVEL)));
/** 옛 저장(마리마다 레벨) → 탈것 강화석: 가진 탈것에 쓴 강화석 중 가장 큰 값 */
export function mountStonesFromLevels(mounts: Partial<Record<MountId, number>>): number {
  let best = 0;
  for (const m of MOUNT_IDS) best = Math.max(best, mountSpent(m, mounts[m] ?? 0));
  return best;
}
/** 방치 보상 배율 증가(0.03 = +3%) — 전설 이상만, 레벨 0 = 미보유 */
export function mountIdleBonus(id: MountId, level: number): number {
  const def = MOUNT_DEFS[id];
  if (level <= 0 || def.idleBase <= 0) return 0;
  return def.idleBase + def.idlePerLevel * (Math.min(MOUNT_MAX_LEVEL, level) - 1);
}
/** 장착한 탈것의 방치 보상 증가 — progression/idle.ts 가 펫처럼 상한 안에서 더한다 */
export function activeMountIdle(mounts: Partial<Record<MountId, number>>, active: string): number {
  return isMountId(active) ? mountIdleBonus(active, mountLevel(mounts, active)) : 0;
}
