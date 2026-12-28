// 나담 활쏘기 규칙(2026-12-28, 사용자 설계: "움직이는 과녁에 10발, 가운데 맞추면 콤보, 마지막 발은 두 배. 목표 점수를 넘기면 지역을 병합하고 다음 지역이 열린다").
//   지역 대장을 넘은 뒤 열리는 관문 콘텐츠 — 예전 초원 수비전 장 대장 자리. DOM · 캔버스 없이 돌아 노드에서 그대로 검사한다.

/** 한 판 화살 수 */
export const NADAM_SHOTS = 10;
/** 화살이 과녁 줄에 닿는 시간(초) — 이만큼 앞을 내다보고 쏜다 */
export const ARROW_FLIGHT = 0.42;

/** 이 지역(지금 개척도 1~4)에서 이겨야 하는 점수 — 다음 땅일수록 높다 */
export function nadamGoal(area: number): number {
  return 50 + 8 * (Math.max(1, Math.floor(area)) - 1);
}

/** 과녁 가운데에서 떨어진 정도(0 = 정중앙, 1 = 테두리) → 고리 점수 */
export function ringScore(off: number): number {
  const a = Math.abs(off);
  return a <= 0.2 ? 10 : a <= 0.4 ? 8 : a <= 0.6 ? 6 : a <= 0.8 ? 4 : a <= 1 ? 2 : 0;
}

/** 고리 8점 이상이면 콤보가 이어진다 */
export const COMBO_RING = 8;

/** 한 발 점수 — combo = 이 발까지 이어진 콤보 수. 두 번째부터 콤보마다 +2, 마지막 발은 두 배 */
export function shotPoints(ring: number, combo: number, last: boolean): number {
  const bonus = ring >= COMBO_RING && combo >= 2 ? (combo - 1) * 2 : 0;
  return (ring + bonus) * (last ? 2 : 1);
}

/** 과녁 가로 자리(가운데 = 0, 끝 = ±1). 지역이 높을수록 빠르고, 두 박자를 섞어 같은 자리에서 늘 같이 오지 않게 */
export function targetOffset(t: number, area: number): number {
  const w = 1.5 + 0.3 * (Math.max(1, area) - 1);
  return 0.8 * Math.sin(w * t) + 0.2 * Math.sin(2.3 * w * t + 1);
}

/** 이겼을 때 받는 것 — 진행 필드(보석 · 강화석)로 준다(사냥터 저장에 쓰지 않는다: TitansGame 이 덮는다) */
export function nadamReward(area: number): { gems: number; materials: number } {
  const a = Math.max(1, Math.floor(area));
  return { gems: 10 + 5 * a, materials: 10 + 5 * a };
}

export type NadamShot = { ring: number; points: number; combo: number; off: number };
/** 쏜 순서대로 점수를 매긴다(검사 · 화면이 같은 식을 쓴다) */
export function scoreShots(offs: readonly number[]): { shots: NadamShot[]; total: number } {
  let combo = 0, total = 0;
  const shots = offs.map((off, i) => {
    const ring = ringScore(off);
    combo = ring >= COMBO_RING ? combo + 1 : 0;
    const points = shotPoints(ring, combo, i === NADAM_SHOTS - 1);
    total += points;
    return { ring, points, combo, off };
  });
  return { shots, total };
}
