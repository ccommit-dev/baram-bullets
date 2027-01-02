/**
 * 도감 = 영구 능력치 (CRUMBLE_GAP §7)
 *
 * 크럼블의 "도감 등록만으로 영구 능력치" 원칙 — 수집이 곧 성장이라
 * 중복·벤치 자원도 무가치하지 않다. 전부 기존 필드에서의 파생 계산이며
 * 새 저장 데이터가 없다.
 */
import { ALLY_IDS, ALLY_RARITY } from "../titans/allies";
import { HATCH_PET_IDS, petStageOf } from "../titans/pets";
import type { CharacterProgress } from "./model";

/** 동료 도감 — 최초 획득 시 영구 전투력 (N 10 / R 20 / SR 50 / SSR 120 / UR 200 / LR 320) */
export function allyCollectionPower(progress: CharacterProgress): number {
  return ALLY_IDS.reduce((sum, id) => {
    if ((progress.allyStars[id] ?? 0) <= 0) return sum;
    return sum + { N: 10, R: 20, SR: 50, SSR: 120, UR: 200, LR: 320 }[ALLY_RARITY[id]];
  }, 0);
}

/** 펫 도감 — 부화 1마리당 영구 전투력 +30(장착 여부 무관) + 레벨·진화 비례(2027-01-02, 사용자 "펫 진화 시스템 마저 진행 — 기여도 반영":
 *  "몬스터 펫만, 레벨+진화 비례"). Lv1 · 아기는 그대로 +30(레벨 1 → (lv-1)=0, 단계 0 → 0), Lv20 · 어른이면 +30+38+50=118.
 *  몬스터 펫 6종만 — 상점 펫 9종(2026-11-24 · 2026-12-28 · 2026-12-31)은 같은 효과의 모습 고르기라 레벨을 올려도 세지 않는다
 *  (밸런스 불변 — 몬스터 펫을 부화하고 쌍둥이 상점 펫도 사서 키우면 같은 보너스가 두 배로 잡히는 것을 막는다) */
export function petCollectionPower(progress: CharacterProgress): number {
  return HATCH_PET_IDS.reduce((sum, id) => {
    const lv = progress.pets[id] ?? 0;
    if (lv <= 0) return sum;
    return sum + 30 + (lv - 1) * 2 + petStageOf(progress.petStages, id) * 25;
  }, 0);
}

export function totalStars(progress: CharacterProgress): number {
  return ALLY_IDS.reduce((sum, id) => sum + (progress.allyStars[id] ?? 0), 0);
}

/** 성급 도감 — 전체 성급 합 마일스톤(10/25/50)마다 방치 배율 M +0.02 영구 */
export function starMilestoneMultiplier(progress: CharacterProgress): number {
  const stars = totalStars(progress);
  return [10, 25, 50].filter((at) => stars >= at).length * 0.02;
}

export function starMilestoneNext(progress: CharacterProgress): number | null {
  const stars = totalStars(progress);
  return [10, 25, 50].find((at) => stars < at) ?? null;
}
