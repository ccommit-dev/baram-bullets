/**
 * 게르 식사 버프 (2027-01-02) — 무료 1일 1회 + 광고 연장, 전투력(탭·동료·대장 피해) +20% 한시 배율.
 * idleBoostUntil(방치 가속권)과 같은 모양의 단일 만료 타임스탬프 — 새 개념 없이 검증된 배선만 재사용한다.
 */
import type { CharacterProgress } from "./model";

export const MEAL_BUFF_MUL = 1.2;
export const MEAL_FREE_HOURS = 1;
export const MEAL_AD_HOURS = 0.5;

export function mealBuffActive(progress: Pick<CharacterProgress, "mealBuffUntil">, now: number = Date.now()): boolean {
  return progress.mealBuffUntil > now;
}
