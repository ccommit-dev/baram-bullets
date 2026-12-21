/**
 * 스킬 × 캐릭터 조합 (2026-12-18, 사용자: "스킬도 단조로워 지금 스킬에 캐릭터별 조합을 섞을때마다 완전 다른판이 되게").
 * 같은 스킬이라도 누가 쓰느냐에 따라 두 가지가 바뀐다.
 *  - 무기 결(캐릭터 고정 무기, weapons.CHARACTER_WEAPON) — 타격 스킬이 터지는 모양: 검은 한 번 더 베고, 창은 꿰뚫어 대장에게 세고,
 *    활은 세 갈래로 나뉘고, 지팡이는 주술 화상을 남긴다. 합한 세기는 1.2~1.35배 안팎이라 무기끼리 우열보다 손맛이 다르다.
 *  - 공명 — 캐릭터마다 속성 하나(AFFINITY). 그 속성 스킬은 피해 ×RESONANCE · 버프 지속 ×RESONANCE_DUR.
 *    그래서 캐릭터를 바꾸면 좋은 스킬 조합도 바뀐다(불 캐릭터는 불꽃 스킬, 바람 캐릭터는 바람 스킬).
 * 스킬 칸 · 아이콘 id 는 그대로다(검사가 .skill-icon-<id> 로 찾는다). TitansGame castSkill 이 이 표를 읽는다.
 */
import type { TitanSkillDef } from "./model";
import { skinTable } from "../skin/skinPack";
import type { WeaponKind } from "./weapons";

type El = TitanSkillDef["element"];

/** 캐릭터 → 공명 속성. 없는 캐릭터(기본 말가이 대장군 등)는 blade */
export const AFFINITY: Readonly<Record<string, El>> = {
  obsidian: "earth", crimson: "fire", shadow: "blade", rose: "light",
  ember: "fire", frost: "wind", dawn: "light",
  fox: "wind", jade: "earth",
  storm: "wind", azure: "light",
  yisunsin: "wind", tokugawa: "earth",
};
export const affinityOf = (character: string | undefined): El => (character ? AFFINITY[character] : undefined) ?? "blade";
export const RESONANCE = 1.35, RESONANCE_DUR = 1.3;
export const EL_NAME: Record<El, string> = skinTable<Record<El, string>>({ blade: "칼날", wind: "바람", fire: "불꽃", earth: "대지", light: "빛" });

/** 무기 결 — 타격 스킬 한 번을 몇 번 · 어떤 배율로 나눠 치나 */
export type WeaponTwist = {
  name: string;
  /** 첫 타 배율 · 덧타 배율들(첫 타 뒤 gapMs 간격) */
  first: number; extra: number[]; gapMs: number;
  /** 대장 · 특수 대결에만 곱하는 배율(창) */
  bossMul?: number;
  /** 주술 화상 — 초당 탭 기본 피해 × 값, 초 */
  burn?: { perSec: number; sec: number };
};
export const WEAPON_TWIST: Record<WeaponKind, WeaponTwist> = skinTable<Record<WeaponKind, WeaponTwist>>({
  sword: { name: "연계 베기", first: 1, extra: [0.3], gapMs: 220 },
  spear: { name: "꿰뚫기", first: 1.1, extra: [], gapMs: 0, bossMul: 1.2 },
  bow: { name: "세 갈래 화살", first: 0.45, extra: [0.45, 0.45], gapMs: 120 },
  staff: { name: "주술 화상", first: 1, extra: [], gapMs: 0, burn: { perSec: 3, sec: 3 } },
});

/** 이 캐릭터가 이 스킬을 쓰면 붙는 조합 이름 — 시전 글자 · 스킬 칸 배지에 쓴다 */
export function comboLabel(character: string | undefined, weapon: WeaponKind, el: El, hit: boolean): string {
  const res = affinityOf(character) === el;
  const parts = [res ? `${EL_NAME[el]} 공명` : null, hit ? WEAPON_TWIST[weapon].name : null].filter(Boolean);
  return parts.join(" + ");
}
