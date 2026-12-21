/**
 * 캐릭터마다 레벨 (2026-12-21, 사용자: "내 캐릭터별 레벨, 전투력도 가시성좋게 ui 추가" → 고른 안 "캐릭터마다 레벨 새로").
 * 계정 레벨(progression/model level)과 따로, 장착한 캐릭터가 사냥터에서 몬스터를 잡은 만큼 경험치를 받는다(일반 1 · 대장 5).
 * 레벨마다 그 캐릭터로 싸울 때 주인공 공격 +2%(Lv 1 = 0%, 최고 Lv 30 = +58%). 패시브처럼 "가진 것 모두"가 아니라 장착한 캐릭터 것만 붙는다 —
 * 그래서 캐릭터마다 전투력이 달라진다(ui/powerFormat powerParts 의 탭 항에 곱한다).
 * 속도: 한 층 10마리 + 대장이면 분당 12 남짓 — Lv 5 약 12분 · Lv 10 약 1시간 반 · Lv 20 약 14시간 · Lv 30 약 48시간(사냥한 시간만).
 */
import type { CharacterProgress } from "../progression/model";

export const CHAR_LEVEL_MAX = 30;
/** 레벨 하나에 붙는 주인공 공격 몫 */
export const CHAR_ATK_PER_LEVEL = 0.02;
/** 몬스터 한 마리 · 대장 한 마리 경험치 */
export const CHAR_EXP_KILL = 1;
export const CHAR_EXP_BOSS = 5;
/** 균열 한 판 — 장착 캐릭터 경험치(대장 둘 몫 × 등급 배율). 균열 EXP 는 계정 경험치로만 가 캐릭터 레벨이 안 올랐다(2026-12-21 라이브 점검 5번) */
export const CHAR_EXP_RIFT = 10;
export function riftCharExp(mult: number): number { return Math.max(1, Math.round(CHAR_EXP_RIFT * (mult || 1))); }

/** lv 에서 lv+1 로 가는 데 드는 경험치 */
export function charExpNeed(lv: number): number {
  return 8 + 4 * lv * lv;
}

export type CharLevelInfo = { level: number; into: number; need: number; max: boolean };

/** 쌓인 경험치 → 레벨 · 이번 레벨 안에서 모은 양 · 다음까지 필요한 양 */
export function charLevelInfo(exp: number): CharLevelInfo {
  let level = 1, left = Math.max(0, Math.floor(exp || 0));
  while (level < CHAR_LEVEL_MAX && left >= charExpNeed(level)) { left -= charExpNeed(level); level += 1; }
  const max = level >= CHAR_LEVEL_MAX;
  return { level, into: max ? 0 : left, need: max ? 0 : charExpNeed(level), max };
}

export function charLevelOf(progress: Pick<CharacterProgress, "characterExp" | "activeCharacter">, id: string = progress.activeCharacter || "default"): CharLevelInfo {
  return charLevelInfo(progress.characterExp?.[id] ?? 0);
}

/** 레벨 → 주인공 공격 배율 */
export function charAtkMulAt(level: number): number {
  return 1 + (Math.max(1, Math.min(CHAR_LEVEL_MAX, level)) - 1) * CHAR_ATK_PER_LEVEL;
}

/** 장착한 캐릭터(또는 id)의 주인공 공격 배율 — 사냥터 피해식과 통합 전투력이 같이 쓴다 */
export function charAtkMul(progress: Pick<CharacterProgress, "characterExp" | "activeCharacter">, id: string = progress.activeCharacter || "default"): number {
  return charAtkMulAt(charLevelOf(progress, id).level);
}

/** 저장 정리 — 캐릭터 id(소문자 · 숫자 · -) → 0 이상 정수. 이상한 값은 버린다 */
export function normalizeCharacterExp(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== "object") return {};
  const out: Record<string, number> = {};
  for (const [id, v] of Object.entries(raw as Record<string, unknown>).slice(0, 40)) {
    if (!/^[a-z0-9-]{1,40}$/i.test(id) || typeof v !== "number" || !Number.isFinite(v) || v <= 0) continue;
    out[id] = Math.min(1e9, Math.floor(v));
  }
  return out;
}
