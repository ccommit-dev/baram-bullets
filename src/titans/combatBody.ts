// 캐릭터 체력 · 방어(2026-12-31, 사용자: "근거리 … 대신 원거리보단 데미지 쎄지게 체력 방여력도 캐릭터별 상세 조정 레벨업 무기착용별 디자인도 수치별 벨런싱 수정").
//   사냥터 원정대 체력은 0 ~ 1 한 줄(파티 체력 비율)이라 체력 · 방어 숫자가 따로 없었다. 무기 갈래의 "받는 피해 −N%"(weapons WEAPON_EFFECTS.guard) 하나뿐.
//   여기서 캐릭터마다 체력 배율 · 방어를 두고, 레벨과 무기 등급이 그것을 키운다. 받는 피해 = (1 − 방어) ÷ 체력 배율.
//   근접(검 · 창)은 붙어서 맞으며 싸우니 두껍고 레벨마다 더 두꺼워진다. 원거리(활 · 지팡이)는 얇다 — 대신 떨어져서 먼저 쏜다.
//   수치는 손에 든 사냥 화면(대장 · 도전 층 · 균열에서 깎이는 체력)에만 쓴다. 전투력 · 방치 · balance-sim 에는 넣지 않는다.
import { WEAPON_EFFECTS, characterWeapon, type WeaponKind } from "./weapons";

/** 무기 갈래마다 성장 — 레벨 1 마다 체력 +hpPerLevel, 무기 등급(0 ~ 5) 1 마다 방어 +defPerGrade */
export const CLASS_GROWTH: Record<WeaponKind, { hpPerLevel: number; defPerGrade: number }> = {
  sword: { hpPerLevel: 0.012, defPerGrade: 0.012 },
  spear: { hpPerLevel: 0.014, defPerGrade: 0.01 },
  bow: { hpPerLevel: 0.006, defPerGrade: 0.004 },
  staff: { hpPerLevel: 0.005, defPerGrade: 0.004 },
};

export type HeroBody = { /** 체력 배율(1 = 기준) */ hp: number; /** 캐릭터 몫 방어(받는 피해 감소, 무기 몫과 더한다) */ def: number };
/** 캐릭터 34명 — 같은 무기 안에서도 사람마다 다르다(방패수 · 근위병 · 장군은 두껍고, 무사 · 무희 · 척후는 얇다). 등급이 높을수록 조금 더 */
export const CHARACTER_BODY: Readonly<Record<string, HeroBody>> = {
  // 검 — 맞붙는 기본형
  default: { hp: 1.1, def: 0.03 }, shadow: { hp: 1.05, def: 0.02 }, wolfscout: { hp: 1.12, def: 0.03 }, crimson: { hp: 1.2, def: 0.06 }, qijiguang: { hp: 1.18, def: 0.07 },
  rose: { hp: 1.25, def: 0.12 }, obsidian: { hp: 1.22, def: 0.06 }, khatun: { hp: 1.26, def: 0.07 }, blackbanner: { hp: 1.32, def: 0.09 }, yisunsin: { hp: 1.36, def: 0.11 }, skygeneral: { hp: 1.38, def: 0.1 },
  // 창 — 가장 두껍다(앞줄)
  spearling: { hp: 1.18, def: 0.02 }, dawn: { hp: 1.22, def: 0.02 }, ember: { hp: 1.26, def: 0.02 }, caravan: { hp: 1.28, def: 0.06 }, frost: { hp: 1.28, def: 0.04 },
  yukimura: { hp: 1.34, def: 0.05 }, khanguard: { hp: 1.38, def: 0.08 }, hordegen: { hp: 1.4, def: 0.08 }, tokugawa: { hp: 1.45, def: 0.12 },
  // 활 — 얇다
  herder: { hp: 0.92, def: 0 }, fox: { hp: 0.96, def: 0.02 }, eaglehunter: { hp: 0.98, def: 0.03 }, moonarcher: { hp: 0.98, def: 0.02 }, gwonyul: { hp: 1, def: 0.05 }, jade: { hp: 1, def: 0.03 }, goldarrow: { hp: 1.02, def: 0.04 },
  // 지팡이 — 가장 얇다
  herbshaman: { hp: 0.9, def: 0 }, windmage: { hp: 0.9, def: 0.01 }, storm: { hp: 0.92, def: 0.02 }, stargazer: { hp: 0.93, def: 0.03 }, zhugeliang: { hp: 0.94, def: 0.04 }, azure: { hp: 0.95, def: 0.05 }, skyshaman: { hp: 0.96, def: 0.04 },
};
const CLASS_DEFAULT: Record<WeaponKind, HeroBody> = { sword: { hp: 1.15, def: 0.04 }, spear: { hp: 1.25, def: 0.04 }, bow: { hp: 0.95, def: 0.02 }, staff: { hp: 0.9, def: 0.02 } };
/** 방어 상한 · 받는 피해 바닥 — 두꺼운 장군을 30레벨 · 무기 5등급까지 키워도 대장 압박이 사라지지 않게 */
export const DEF_CAP = 0.5, TAKEN_FLOOR = 0.45;

export type HeroBodyNow = { /** 체력 배율(캐릭터 × 레벨) */ hp: number; /** 방어(무기 + 캐릭터 + 무기 등급) */ def: number; /** 받는 피해 배율 */ taken: number };
/** 지금 몸 — 캐릭터 · 레벨(1 ~ 30) · 든 무기 갈래 · 무기 등급(0 ~ 5, weapons weaponGrade) */
export function heroBody(character: string | undefined, level: number, kind: WeaponKind = characterWeapon(character) ?? "sword", grade = 0): HeroBodyNow {
  const b = CHARACTER_BODY[character || "default"] ?? CLASS_DEFAULT[kind], g = CLASS_GROWTH[kind];
  const hp = b.hp * (1 + (Math.max(1, Math.min(30, Math.floor(level))) - 1) * g.hpPerLevel);
  const def = Math.min(DEF_CAP, WEAPON_EFFECTS[kind].guard + b.def + Math.max(0, Math.min(5, Math.floor(grade))) * g.defPerGrade);
  return { hp, def, taken: Math.max(TAKEN_FLOOR, (1 - def) / hp) };
}
/** 화면에 적는 체력 — 기준 1000 에 체력 배율 */
export const bodyHpLabel = (b: HeroBodyNow): number => Math.round(b.hp * 1000);
/** 한 줄 — "체력 1,320 · 방어 27%" */
export const bodyText = (b: HeroBodyNow): string => `체력 ${bodyHpLabel(b).toLocaleString("ko-KR")} · 방어 ${Math.round(b.def * 100)}%`;
