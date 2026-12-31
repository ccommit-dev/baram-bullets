/**
 * 주인공 무기 4종 (2026-10-27, 사용자: "비버의 무기가 북이라 너무 어색해, 사냥터에서도 검, 창, 활, 지팡이 4개 특징별 기술 및 능력치 배정해서
 * 리소스 별 애니메이션 포함 모두 다시 생성 · 원정무기 탭을 대장간에서 없애고 장착한 무기를 대장간에서 업그레이드 · 모든 무기를 댐 방어전에서도 ·
 * 변하는 무기마다 스킬도 무기에 따라 설정할 수 있게").
 *
 * - 검 = 예전 북 자리(대장간 강화 단계 0~15 · ForgeSave.level). 창 · 활 · 지팡이 = 대장간 무기 강화(0~20 · CharacterProgress.expeditionWeaponForge).
 *   사냥터에서는 0~15 눈금으로 맞춰 쓴다(20 → 15).
 * - 능력치: 무기마다 하나 둘 — 검 탭 · 치명 / 창 대장 / 활 자동 공격 속도 / 지팡이 스킬 쿨타임 · 피해.
 * - 기술: 무기마다 N 번째 탭에 이름 있는 한 방(번개와 따로 센다).
 * - 스킬 세트: 무기를 바꾸면 그 무기에 장착해 둔 스킬 세트로 바뀐다(TitansSave.skillInventory.loadouts).
 */
import { skinHasFile } from "../skin/skinPack";
import { tierAt } from "../forge/model";

export type WeaponKind = "sword" | "spear" | "bow" | "staff";
export const WEAPON_KINDS: readonly WeaponKind[] = ["sword", "spear", "bow", "staff"];

export const WEAPON_LABEL: Record<WeaponKind, string> = { sword: "검", spear: "창", bow: "활", staff: "지팡이" };
/** 캐릭터 고정 무기 (2026-12-18 사용자: "궁수인데 아직도 칼을쓰네 무기별 동작 다시하게") — 직업은 팩 이름(scripts/retro/texts.mjs)이 말한다.
 *  2026-12-21 사용자: "캐릭터마다 무기는 1개만 지정되면서 쓰게" — 기본 주인공(말가이 대장군)도 활 하나(몽골 기마 궁수). 예전엔 네 무기를 골랐다. 장착 무기는 저장 정규화(progression/model)가 이 값으로 맞춘다 — 사냥터 그림 · 공격 · 성문 방어가 모두 따라온다 */
export const CHARACTER_WEAPON: Readonly<Record<string, WeaponKind>> = {
  // 2026-12-31 사용자: "말가이 초반에 칼을 들게 수정해줘"
  default: "sword",
  obsidian: "sword", crimson: "sword", shadow: "sword", rose: "sword",
  ember: "spear", frost: "spear", dawn: "spear",
  fox: "bow", jade: "bow",
  storm: "staff", azure: "staff",
  yisunsin: "sword", tokugawa: "spear",
  eaglehunter: "bow", khanguard: "spear", khatun: "sword", windmage: "staff", hordegen: "spear", moonarcher: "bow", skygeneral: "sword", skyshaman: "staff",
  herder: "bow", spearling: "spear", wolfscout: "sword", herbshaman: "staff", blackbanner: "sword", stargazer: "staff",
  caravan: "spear", gwonyul: "bow", qijiguang: "sword", goldarrow: "bow", zhugeliang: "staff", yukimura: "spear",
};
export const characterWeapon = (id: string | undefined): WeaponKind | undefined => (id ? CHARACTER_WEAPON[id] : undefined);

export type WeaponEffects = {
  tapMul: number; critAdd: number; bossMul: number; autoSpeedMul: number; skillCdMul: number; skillDmgMul: number;
  /** 받는 피해 감소(대장 · 도전 층 · 균열에서 원정대 체력이 깎일 때) — 근접만. 2026-12-31 사용자: "근접과 원거리 장단점을 확실하게" */
  guard: number;
  /** 근접 피해 배율(주인공 평타 · 무기 기술 · 스킬 모두) — 붙어야 치는 대신 한 방이 세다. 2026-12-31 사용자: "근거리 … 대신 원거리보단 데미지 쎄지게".
   *  활은 탭 ×1.15 · 공속 ×1.25(≈ ×1.44)라 검(탭 ×1.2 · 치명 +5%p ≈ ×1.31) · 창(×1.12)이 오히려 약했다 — 검 ×1.25 → ≈ ×1.64, 창 ×1.3 → ≈ ×1.46(대장 ×1.82) */
  closeMul: number;
};
const BASE: WeaponEffects = { tapMul: 1, critAdd: 0, bossMul: 1, autoSpeedMul: 1, skillCdMul: 1, skillDmgMul: 1, guard: 0, closeMul: 1 };

// 2026-10-27 난이도 감사: 같은 단계에서 검이 사실상 최강 · 활은 모든 상황 꼴찌(×0.70~0.76) · 창은 대장 특화인데 대장에서도 검 이하(×0.94~0.99)였다.
// 창 대장 1.2 → 1.35 · 활 탭 0.9 → 1.0(자동 공격 속도는 동료에게도 — TitansGame). 검 · 지팡이는 그대로(옛 계정이 모두 검이라 검을 깎으면 벽이 당겨진다)
// 같은 날 아쉬운 점: 계산 모델에 자동 공격(대장간 단계 · 탭 배율)과 활 속도 → 동료를 넣고 다시 재니 활이 아직 ×0.79~0.86 —
// 검의 탭 ×1.2 · 치명이 탭 · 스킬 · 자동 공격 모두에 붙어서다. 활 탭 1.0 → 1.15 로 ×0.91~0.98 · 지팡이 ×0.87~1.06.
// 창은 일반 몬스터 ×0.75~0.83 이라 탭 1.0 → 1.12 · 대장 1.35 → 1.25 — 일반 ×0.84~0.90 · 대장 ×1.09~1.13 (대장 특화는 남긴다)
export const WEAPON_EFFECTS: Record<WeaponKind, WeaponEffects> = {
// 2026-12-31: 피해 배율은 그대로 두고 근접 · 원거리를 몸으로 가른다. 근접은 붙어서 치는 대신 단단하고(받는 피해 −), 원거리는 떨어져서 먼저 쏘는 대신 맞으면 그대로 아프다
  sword: { ...BASE, tapMul: 1.2, critAdd: 0.05, guard: 0.2, closeMul: 1.25 },
  spear: { ...BASE, tapMul: 1.12, bossMul: 1.25, guard: 0.25, closeMul: 1.3 },
  bow: { ...BASE, tapMul: 1.15, autoSpeedMul: 1.25 },
  staff: { ...BASE, tapMul: 0.9, skillCdMul: 0.85, skillDmgMul: 1.2 },
};

/** 무기 기술 — 주인공 자동 공격 every 번째마다 탭 기본 피해 × mul (창은 대장에게 bossMul). 2026-12-11 탭 공격을 빼기 전엔 탭이 셌다 */
export type WeaponTech = { name: string; every: number; mul: number; bossMul?: number; fx: "slash" | "arrow" | "bolt"; desc: string };
export const WEAPON_TECH: Record<WeaponKind, WeaponTech> = {
  sword: { name: "연속 베기", every: 6, mul: 2.5, fx: "slash", desc: "공격 6번마다 두 번 베기 ×2.5" },
  spear: { name: "관통 찌르기", every: 8, mul: 2, bossMul: 4, fx: "slash", desc: "공격 8번마다 꿰뚫기 ×2 · 대장 ×4" },
  bow: { name: "연사", every: 4, mul: 2.2, fx: "arrow", desc: "공격 4번마다 화살 연사 ×2.2" },   // 5탭 ×1.8 → 4탭 ×2.2 (2026-10-27 감사)
  staff: { name: "마력 폭발", every: 8, mul: 3, fx: "bolt", desc: "공격 8번마다 마력 폭발 ×3" },
};

export const isMeleeWeapon = (kind: WeaponKind): boolean => kind === "sword" || kind === "spear";
/** 근접 · 원거리 한 줄 — 장비 창 · 무기 고를 때 맨 앞 칩 */
export const weaponRangeText = (kind: WeaponKind): string => (isMeleeWeapon(kind) ? "근접 공격" : "원거리 공격");
/** 한 줄 능력치 문구 */
export function weaponStatText(kind: WeaponKind): string {
  const e = WEAPON_EFFECTS[kind];
  const parts: string[] = [weaponRangeText(kind)];
  if (e.closeMul !== 1) parts.push(`근접 피해 +${Math.round((e.closeMul - 1) * 100)}%`);
  if (e.guard) parts.push(`받는 피해 −${Math.round(e.guard * 100)}%`);
  if (e.tapMul !== 1) parts.push(`탭 ${e.tapMul > 1 ? "+" : ""}${Math.round((e.tapMul - 1) * 100)}%`);
  if (e.critAdd) parts.push(`치명 +${Math.round(e.critAdd * 100)}%p`);
  if (e.bossMul !== 1) parts.push(`대장 +${Math.round((e.bossMul - 1) * 100)}%`);
  if (e.autoSpeedMul !== 1) parts.push(`자동 공격 +${Math.round((e.autoSpeedMul - 1) * 100)}%`);
  if (e.skillCdMul !== 1) parts.push(`스킬 쿨 −${Math.round((1 - e.skillCdMul) * 100)}%`);
  if (e.skillDmgMul !== 1) parts.push(`스킬 피해 +${Math.round((e.skillDmgMul - 1) * 100)}%`);
  return parts.join(" · ");
}

export function normalizeWeaponKind(v: unknown): WeaponKind {
  // 옛 저장의 북(drum)은 검 자리 — 강화 단계(ForgeSave.level)를 그대로 잇는다
  return v === "spear" || v === "bow" || v === "staff" ? v : "sword";
}

/** 사냥터 눈금(0~15) — 검은 대장간 단계 그대로, 나머지는 0~20 → 0~15 */
export function weaponHuntLevel(kind: WeaponKind, swordLevel: number, forge: Partial<Record<"spear" | "bow" | "staff", number>>): number {
  if (kind === "sword") return Math.max(0, Math.min(15, Math.floor(swordLevel)));
  return Math.round(((forge[kind] ?? 0) * 15) / 20);
}

/** 사냥터 피해에 더하는 대장간 눈금 — tapDamage(숙련 + 이 값).
 * 검은 단계 × 1.5(예전 그대로). 창 · 활 · 지팡이(0~20)는 예전 눈금 floor(round(n·¾)·1.5) 를 바닥으로 두고 한 단계마다 적어도 +1 —
 * 반올림 눈금만 쓰면 20단계 중 5단계(3 · 7 · 11 · 15 · 19)가 사냥터 피해를 하나도 안 올렸다(2026-11-17, 사용자: "아이템이 업그레이드 될 때마다 성능이 게임에 반영"). 예전보다 낮아지는 단계는 없다 */
export function weaponForgeBonus(kind: WeaponKind, swordLevel: number, forge: Partial<Record<"spear" | "bow" | "staff", number>>): number {
  if (kind === "sword") return Math.floor(weaponHuntLevel("sword", swordLevel, forge) * 1.5);
  const n = Math.max(0, Math.min(20, Math.floor(forge[kind] ?? 0)));
  let v = 0;
  for (let i = 1; i <= n; i += 1) v = Math.max(Math.floor(Math.round((i * 15) / 20) * 1.5), v + 1);
  return v;
}

/** 아이콘 단계(1~3) */
export function weaponTier(level15: number): 1 | 2 | 3 {
  return level15 >= 10 ? 3 : level15 >= 5 ? 2 : 1;
}
/** 새 모습이 되는 강화 단계(0~15 눈금) — 등급 N · R · SR · SSR · UR · LR 과 같다(equipment/equipTier weaponEquipTier) */
export const WEAPON_GRADE_LEVELS = [0, 3, 6, 9, 12, 14] as const;
export function weaponGrade(level15: number): number { let g = 0; WEAPON_GRADE_LEVELS.forEach((t, i) => { if (level15 >= t) g = i; }); return g; }
/** 무기 이름(대장간 · 내 정보 · 공유 카드) — 검은 대장간 16단계 이름, 창 · 활 · 지팡이는 등급 그림(icon-<kind>-g0~g5)과 같은 여섯 이름 (2026-12-28 대장간 · 무기 일원화) */
const WEAPON_GRADE_NAMES: Record<Exclude<WeaponKind, "sword">, readonly string[]> = {
  spear: ["쇠 창", "붉은 술 창", "강철 기창", "금장 기창", "터키석 기창", "은빛 대칸의 창"],
  bow: ["나무 활", "붉은 칠 활", "뿔 각궁", "금장 각궁", "터키석 각궁", "은빛 대칸의 활"],
  staff: ["나무 말머리 지팡이", "붉은 술 지팡이", "은 말머리 지팡이", "금장 말머리 지팡이", "터키석 지팡이", "은빛 대칸의 지팡이"],
};
export function weaponLevelName(kind: WeaponKind, level15: number): string {
  return kind === "sword" ? tierAt(level15).name : WEAPON_GRADE_NAMES[kind][weaponGrade(level15)];
}
/** 팩이 주는 등급별 칸 아이콘 — 없으면 null */
export function weaponGradeBadge(kind: WeaponKind, grade: number): string | null { const p = `titans/gear/icon/${kind}-g${grade}.png`; return skinHasFile(p) ? p : null; }
/** 장비 그림 — 검은 weapon-N(기존 검 아이콘), 나머지는 <kind>-N. **손에 드는 그림**(EquippedCharacter · 손잡이 점 WEAPON_GRIP)이라 세로로 곧다 */
export function weaponIconPath(kind: WeaponKind, level15: number): string {
  const g = `titans/gear/${kind === "sword" ? "weapon" : kind}-g${weaponGrade(level15)}.png`;
  return skinHasFile(g) ? g : weaponBaseIconPath(kind, level15);
}
/** 원래 세 단계 그림 — 무기 외형(skins/<id>/)은 이 이름으로만 있다 */
export function weaponBaseIconPath(kind: WeaponKind, level15: number): string {
  return `titans/gear/${kind === "sword" ? "weapon" : kind}-${weaponTier(level15)}.png`;
}
/**
 * 무기 아이콘(칸 · 가방 · 대장간 · 세트 줄) — 2026-11-19 리소스 피드백 ④: 손에 드는 그림을 칸에 그대로 넣으면 가는 세로 막대라 칸의 15%만 채웠다.
 * 굵게(1.6배) · 45° 대각선 · 2단계 리본 · 3단계 금 날개(art-gen/blender/gear_icons.py icon-* → scripts/assemble-gear.mjs). 손에 드는 그림은 weaponIconPath 그대로
 */
export function weaponBadgePath(kind: WeaponKind, level15: number): string {
  return weaponGradeBadge(kind, weaponGrade(level15)) ?? `titans/gear/icon/${kind}-${weaponTier(level15)}.png`;
}
