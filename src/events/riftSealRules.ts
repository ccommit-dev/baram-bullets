/**
 * 균열 막기 (2026-12-07, 사용자: "균열은 뭘 하려는 건지 의도가 없음").
 *
 * 예전 균열은 단추 하나로 방치 2시간치를 받고, 원정대가 저절로 싸우는 연출만 봤다 — 할 일이 없었다.
 * 이제 균열이 열리면 20초 동안 몬스터가 쏟아지고, 손으로 두드려 막는다. 많이 막을수록 보상이 커진다.
 *  - 아무것도 안 해도(또는 '자동') 예전과 같은 보상(×1.0) — 손해는 없다. 잘하면 최대 ×1.3.
 *  - 보상 축(요일 · 이벤트 · 균열 계단 배율)은 그대로 곱한다.
 * 순수 함수만 둔다 — 화면은 events/RiftSeal.tsx · 스타일 riftSeal.css.
 */

export const RIFT_SEAL_MS = 20_000;
/** 대장이 나오는 시각 — 끝나기 6초 전 */
export const RIFT_BOSS_AT_MS = 14_000;
export const RIFT_MONSTER_HP = 2;
export const RIFT_BOSS_HP = 10;
/** 대장 한 마리 = 일반 몬스터 몇 마리 몫 */
export const RIFT_BOSS_SCORE = 5;
/** 몬스터가 균열에서 나와 대열 앞까지 걷는 시간 — 그 안에 못 막으면 새어 나간다(점수 없음) */
export const RIFT_WALK_MS = 4_200;
/** 연타 이어짐 — 이 안에 다음 타격이면 연타가 오른다 */
export const RIFT_COMBO_GAP_MS = 900;

export type RiftGrade = "S" | "A" | "B" | "C" | "D";

/** 등급마다 필요한 최소 점수 — 낮은 등급부터. 균열 탭의 등급표도 이 값을 읽는다 */
export const RIFT_GRADE_MIN: readonly { grade: RiftGrade; min: number }[] = [
  // D = 하나도 못 막음(2026-12-22 통합 피드백: 0 처치가 C 기본 보상 전액이라 등급 차이가 없었다)
  { grade: "D", min: 0 }, { grade: "C", min: 1 }, { grade: "B", min: 7 }, { grade: "A", min: 14 }, { grade: "S", min: 20 },
];

/** 점수(막은 몬스터 수, 대장 = 5) → 등급. 20초 동안 쉬지 않고 막으면 S 에 닿는다 */
export function riftGrade(score: number): RiftGrade {
  let g: RiftGrade = "D";
  for (const r of RIFT_GRADE_MIN) if (score >= r.min) g = r.grade;
  return g;
}

/** 등급 배율 — 예전 1.0~1.3 은 거의 같아 차등이 안 느껴졌다. B(7~13)가 예전 기본(1.0)이고 위아래로 벌린다 */
export const RIFT_GRADE_MULT: Record<RiftGrade, number> = { S: 1.5, A: 1.2, B: 1, C: 0.7, D: 0.3 };

export function riftGradeMult(grade: RiftGrade): number {
  return RIFT_GRADE_MULT[grade];
}

/** 몬스터 등장 간격 — 처음엔 느리게(1.1초), 끝으로 갈수록 빨리(0.55초). 대장이 나온 뒤엔 조금 늦춘다 */
export function riftSpawnGapMs(elapsedMs: number): number {
  const t = Math.max(0, Math.min(1, elapsedMs / RIFT_SEAL_MS));
  const gap = 1100 - 550 * t;
  return elapsedMs >= RIFT_BOSS_AT_MS ? gap * 1.4 : gap;
}

/** 크리티컬 확률 — 기본 15%, 연타 10 마다 +5%(최대 40%) */
export function riftCritChance(combo: number): number {
  return Math.min(0.4, 0.15 + Math.floor(Math.max(0, combo) / 10) * 0.05);
}

/** 한 번 두드린 피해 — 크리티컬은 2 */
export function riftTapDamage(crit: boolean): number {
  return crit ? 2 : 1;
}
