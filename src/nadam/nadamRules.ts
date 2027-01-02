// 나담 활쏘기 규칙(2026-12-28, 사용자 설계: "움직이는 과녁에 10발, 가운데 맞추면 콤보, 마지막 발은 두 배. 목표 점수를 넘기면 지역을 병합하고 다음 지역이 열린다").
//   지역 대장을 넘은 뒤 열리는 관문 콘텐츠 — 예전 초원 수비전 장 대장 자리. DOM · 캔버스 없이 돌아 노드에서 그대로 검사한다.
// 2026-12-30 3D 활터(사용자: "3D로 바꾸고 … 바람이나 장애물 조금 넣어서 스테이지별 보상과 같이해서"):
//   과녁까지 거리 · 바람 · 손떨림 · 장애물이 단계(= 관문 지역 1~4)마다 오르고, 단계마다 첫 우승 · ★2 · ★3 보상을 한 번씩 받는다.
//   좌표는 과녁 앞면 기준 — 가로 x · 세로 y 단위가 과녁 점수 반지름(1 = 2점 고리 바깥)이고 3D 장면도 1 = 1m 로 같은 값을 쓴다.

/** 한 판 화살 수 */
export const NADAM_SHOTS = 10;
/** 화살이 과녁 줄에 닿는 시간(초) — 2D 판(WebGL 없는 기기)이 쓴다 */
export const ARROW_FLIGHT = 0.42;
/** 화살 빠르기(m/s) — 3D 판의 날아가는 시간 = 거리 ÷ 이것 */
export const ARROW_SPEED = 42;
/** 과녁 판 반지름 ÷ 점수 반지름 — 그림(public/nadam/target.webp)의 나무 테가 점수 밖이다(scripts/retro/nb-nadam.mjs) */
export const TARGET_FACE_R = 117.5 / 110;

/** 이 지역에서 이겨야 하는 점수 — 다음 땅일수록 높다.
 *  2026-12-31 "너무 쉽다"(1단계 네 발에 36점 · 콤보 3): 50 + 8 → 80 + 10.
 *  2027-01-01 라이브 점검(8분에 5스테이지서 막힘, 나담 단일 관문이 최대 이탈 지점): 80 + 10 → 60 + 10 으로 다시 낮춘다.
 *  2027-01-02 라이브 피드백("아침 3대 차단 요소" 중 하나 — 나담이 여전히 아침 막힘 1번): 60 + 10 → 40 + 10 으로 한 번 더 낮춘다.
 *  옛 60 · 80점은 그대로 ★2 · ★3 문턱(nadamStarNeeds = [g, g+20, g+40])으로 남아 — 콤보를 섞어 쏘면 별 보상이 따라오지만, 통과 자체는 더 쉬워진다 */
export function nadamGoal(area: number): number {
  return 40 + 10 * (Math.max(1, Math.floor(area)) - 1);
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

/** 첫 우승 보상 — 진행 필드(보석 · 강화석)로 준다(사냥터 저장에 쓰지 않는다: TitansGame 이 덮는다) */
export function nadamReward(area: number): { gems: number; materials: number } {
  const a = Math.max(1, Math.floor(area));
  return { gems: 10 + 5 * a, materials: 10 + 5 * a };
}

export type NadamShot = { ring: number; points: number; combo: number; off: number };
/** 쏜 순서대로 점수를 매긴다(검사 · 화면이 같은 식을 쓴다). off = 과녁 가운데에서 떨어진 거리(빗나가면 1 넘게) */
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

// ── 3D 활터 단계 ─────────────────────────────────────────────

export type NadamObstacleKind = "rider" | "shield";
/** 화살 길 위 장애물 — at = 사수에서 과녁까지 중 어디(0 ~ 1), x(t) = cx + amp · sin(speed · t + phase), 반폭 w 안을 지나는 화살은 막힌다 */
export type NadamObstacle = { kind: NadamObstacleKind; at: number; cx: number; amp: number; speed: number; phase: number; w: number };
export type NadamStage = {
  area: number;
  name: string;
  /** 과녁까지 거리(m) */
  dist: number;
  /** 바람 세기 최대 — 과녁에서 옆으로 밀리는 양(점수 반지름 단위) */
  windMax: number;
  /** 손떨림 폭(조준점이 흔들리는 양) */
  sway: number;
  /** 과녁이 옆으로 오가는 폭(0 = 서 있다) */
  move: number;
  obstacles: NadamObstacle[];
};

/** 관문 지역(개척도) 1 ~ 9 = 활터 단계 1 ~ 9(2026-12-31 지역이 10개로 늘었다). 1단계는 바람 · 장애물이 없고 과녁이 천천히 오간다
 *  (2026-12-31 "너무 쉽다": 서 있는 과녁에 조준이 남아 열 번 누르기만 하면 됐다 — 과녁을 움직이고 손떨림을 키우고, 쏠 때마다 조준이 흐트러진다 · shotStartAim).
 *  5단계부터는 장애물을 셋으로 두고 거리 · 바람 · 과녁 움직임 · 손떨림으로 어려워진다 — 장애물을 더 넣으면 길이 열린 때가 절반 아래로 준다 */
export const NADAM_STAGES: readonly NadamStage[] = [
  { area: 1, name: "초원 예선", dist: 18, windMax: 0, sway: 0.11, move: 0.3, obstacles: [] },
  { area: 2, name: "고비 본선", dist: 22, windMax: 0.35, sway: 0.13, move: 0.35, obstacles: [
    { kind: "rider", at: 0.45, cx: 0, amp: 4.2, speed: 0.9, phase: 0, w: 1 },
  ] },
  { area: 3, name: "알타이 16강", dist: 26, windMax: 0.55, sway: 0.15, move: 0.42, obstacles: [
    { kind: "shield", at: 0.7, cx: 0, amp: 1.8, speed: 1.3, phase: 1.2, w: 0.6 },
    { kind: "rider", at: 0.4, cx: 0, amp: 4.5, speed: 1.1, phase: 2.4, w: 1 },
  ] },
  { area: 4, name: "카라코룸 8강", dist: 30, windMax: 0.75, sway: 0.17, move: 0.5, obstacles: [
    { kind: "shield", at: 0.72, cx: 0, amp: 2, speed: 1.5, phase: 0.4, w: 0.6 },
    { kind: "rider", at: 0.38, cx: 0, amp: 4.8, speed: 1.25, phase: 3.1, w: 1 },
    { kind: "shield", at: 0.52, cx: 0, amp: 2.4, speed: 0.95, phase: 2.2, w: 0.6 },
  ] },
  { area: 5, name: "하늘 진영 준결승", dist: 32, windMax: 0.85, sway: 0.18, move: 0.55, obstacles: [
    { kind: "rider", at: 0.36, cx: 0, amp: 5, speed: 1.3, phase: 0.9, w: 1 },
    { kind: "shield", at: 0.55, cx: 0, amp: 2.2, speed: 1.1, phase: 2.6, w: 0.6 },
    { kind: "shield", at: 0.74, cx: 0, amp: 2, speed: 1.6, phase: 0.2, w: 0.6 },
  ] },
  { area: 6, name: "황혼 대초원 결승", dist: 34, windMax: 0.95, sway: 0.19, move: 0.6, obstacles: [
    { kind: "rider", at: 0.34, cx: 0, amp: 5.2, speed: 1.35, phase: 1.7, w: 1 },
    { kind: "shield", at: 0.56, cx: 0, amp: 2.4, speed: 1.2, phase: 0.6, w: 0.6 },
    { kind: "shield", at: 0.76, cx: 0, amp: 2.1, speed: 1.7, phase: 2.9, w: 0.6 },
  ] },
  { area: 7, name: "붉은 협곡 왕중왕전", dist: 36, windMax: 1.05, sway: 0.2, move: 0.65, obstacles: [
    { kind: "rider", at: 0.33, cx: 0, amp: 5.4, speed: 1.4, phase: 2.5, w: 1 },
    { kind: "rider", at: 0.58, cx: 0, amp: 5, speed: 1.15, phase: 0.3, w: 1 },
    { kind: "shield", at: 0.78, cx: 0, amp: 2.2, speed: 1.75, phase: 1.4, w: 0.6 },
  ] },
  { area: 8, name: "빙하령 칸의 시험", dist: 38, windMax: 1.15, sway: 0.21, move: 0.7, obstacles: [
    { kind: "rider", at: 0.32, cx: 0, amp: 5.6, speed: 1.45, phase: 0.5, w: 1 },
    { kind: "shield", at: 0.55, cx: 0, amp: 2.6, speed: 1.3, phase: 2.1, w: 0.6 },
    { kind: "rider", at: 0.77, cx: 0, amp: 5.2, speed: 1.2, phase: 3.6, w: 1 },
  ] },
  { area: 9, name: "검은 칸의 대나담", dist: 40, windMax: 1.25, sway: 0.22, move: 0.75, obstacles: [
    { kind: "rider", at: 0.3, cx: 0, amp: 5.8, speed: 1.5, phase: 1.1, w: 1 },
    { kind: "shield", at: 0.54, cx: 0, amp: 2.6, speed: 1.4, phase: 3.3, w: 0.6 },
    { kind: "rider", at: 0.78, cx: 0, amp: 5.4, speed: 1.25, phase: 0.7, w: 1 },
  ] },
];
export function nadamStage(area: number): NadamStage {
  return NADAM_STAGES[Math.max(0, Math.min(NADAM_STAGES.length - 1, Math.floor(area) - 1))];
}

/** 화살이 과녁까지 가는 시간(초) */
export function flightTime(stage: NadamStage): number {
  return stage.dist / ARROW_SPEED;
}

/** shot 번째 화살의 바람(+ = 오른쪽으로 민다) — 판마다 같다(씨앗 고정). 쏘기 전에 깃발 · 숫자로 보여 준다 */
export function shotWind(stage: NadamStage, shot: number): number {
  if (stage.windMax <= 0) return 0;
  const h = Math.sin((stage.area * 97 + shot * 31 + 7) * 12.9898) * 43758.5453;
  const u = (h - Math.floor(h)) * 2 - 1;   // -1 ~ 1
  const m = Math.sign(u) * (0.35 + 0.65 * Math.abs(u));   // 너무 약한 바람은 없게
  return Math.round(m * stage.windMax * 100) / 100;
}
/** 화면에 적는 바람 세기(m/s) */
export function windSpeed(wind: number): number {
  return Math.round(Math.abs(wind) * 80) / 10;
}

/** 시위를 오래 당기면 팔이 떨린다 — 당긴 시간(초) → 손떨림 배수. 2.5초까지는 그대로, 그 뒤 1초에 +0.6, 2.5배에서 멈춘다 */
export function holdFatigue(held: number): number {
  return 1 + Math.min(1.5, Math.max(0, held - 2.5) * 0.6);
}
/** 레벨이 오르면 손떨림이 준다(2027-01-01, 라이브 점검: "조준 흔들림을 성장과 연동") — 레벨 0 이면 그대로(1), 레벨 100에서 절반(0.5)까지 */
export function swayGrowthMul(level: number): number {
  return Math.max(0.5, 1 - Math.max(0, level) * 0.005);
}
/** 손떨림 — 조준점이 이만큼 흔들린다(화면 조준점 = 손가락 조준 + 이것). held = 시위를 당기고 있은 시간 · growthMul = swayGrowthMul(레벨) */
export function aimSway(stage: NadamStage, t: number, held = 0, growthMul = 1): { x: number; y: number } {
  const k = stage.sway * 0.65 * holdFatigue(held) * growthMul;
  return { x: k * Math.sin(1.7 * t) * Math.cos(0.6 * t), y: k * 0.8 * Math.sin(2.3 * t + 0.7) };
}
/** shot 번째 화살을 메겼을 때 조준이 가 있는 자리 — 쏠 때마다 활이 흐트러져 다시 겨눠야 한다(판마다 같다 · 씨앗 고정).
 *  가운데에서 늘 0.9 넘게 떨어져 있어, 겨누지 않고 누르기만 하면 2점도 못 낸다. 단계가 오를수록 더 멀리 튄다 */
export function shotStartAim(stage: NadamStage, shot: number): { x: number; y: number } {
  const h = Math.sin((stage.area * 53 + shot * 17 + 3) * 78.233) * 43758.5453;
  const u = h - Math.floor(h);
  const ang = u * Math.PI * 2, r = 1.15 + 0.07 * stage.area + 0.35 * ((u * 7) % 1);
  return { x: Math.round(r * Math.cos(ang) * 100) / 100, y: Math.round(r * 0.7 * Math.sin(ang) * 100) / 100 };
}

/** 과녁 가운데 가로 자리(m) — 시각 t */
export function targetX(stage: NadamStage, t: number): number {
  return stage.move * targetOffset(t, stage.area);
}

/** 장애물 가로 자리(m) — 시각 t */
export function obstacleX(o: NadamObstacle, t: number): number {
  return o.cx + o.amp * Math.sin(o.speed * t + o.phase);
}

/** 화살 가로 자리 — 날아간 비율 f(0 ~ 1)에서. 바람은 날수록 쌓인다(f²) */
export function arrowX(aimX: number, wind: number, f: number): number {
  return aimX * f + wind * f * f;
}

export type NadamHit = { blocked: NadamObstacleKind | null; /** 막힌 자리(0 ~ 1, 안 막혔으면 1) */ at: number; dx: number; dy: number; off: number; ring: number };
/** 한 발 — 조준점(aimX, aimY: 이미 손떨림이 섞인 화면 조준점)으로 시각 t0 에 쏘았을 때. 장애물에 막히면 0점, 아니면 과녁 가운데와의 거리로 고리 */
export function resolveShot(stage: NadamStage, aimX: number, aimY: number, wind: number, t0: number): NadamHit {
  const T = flightTime(stage);
  for (const o of [...stage.obstacles].sort((a, b) => a.at - b.at)) {   // 사수에게 가까운 것부터 — 먼저 닿는 장애물이 막는다
    const t = t0 + T * o.at;
    if (Math.abs(arrowX(aimX, wind, o.at) - obstacleX(o, t)) < o.w) return { blocked: o.kind, at: o.at, dx: 0, dy: 0, off: 9, ring: 0 };
  }
  const dx = arrowX(aimX, wind, 1) - targetX(stage, t0 + T), dy = aimY;
  const off = Math.hypot(dx, dy);
  return { blocked: null, at: 1, dx, dy, off, ring: ringScore(off) };
}

// ── 단계 보상 ─────────────────────────────────────────────

/** 별 문턱 — ★1 = 통과 점수, ★2 는 +20(옛 통과선과 같다) · ★3 은 +40. 9지역도 180점이라 열 발 정중앙(218) 안에 든다
 *  (2027-01-01: 통과선을 낮추며 *1.3/*1.6 배율 대신 고정 +20/+40 으로 — 콤보 없이 통과, 콤보를 섞으면 옛 통과선만큼의 별 보상) */
export function nadamStarNeeds(area: number): [number, number, number] {
  const g = nadamGoal(area);
  return [g, g + 20, g + 40];
}
export function nadamStars(area: number, score: number): 0 | 1 | 2 | 3 {
  const [n1, n2, n3] = nadamStarNeeds(area);
  return score >= n3 ? 3 : score >= n2 ? 2 : score >= n1 ? 1 : 0;
}
export type NadamReward = { gems: number; materials: number };
/** 단계 보상표 — 별마다 한 번씩. ★1 = 첫 우승(다음 지역 개척과 같이) */
export function nadamStageRewards(area: number): [NadamReward, NadamReward, NadamReward] {
  const a = Math.max(1, Math.floor(area));
  return [nadamReward(a), { gems: 5 + 5 * a, materials: 0 }, { gems: 10 + 5 * a, materials: 10 + 5 * a }];
}
/** 받은 표시(claimedRewards) — nadam-<단계>-<별> */
export const nadamClaimId = (area: number, star: 1 | 2 | 3): string => `nadam-${Math.floor(area)}-${star}`;
/** 이번 판에서 새로 받는 것 — 이미 받은 별은 다시 주지 않는다. cleared = 이 단계를 이 갱신 전에 이미 넘었다(개척도 > 단계: ★1 표시 없이도 받은 셈) */
export function nadamPayout(area: number, score: number, claimed: readonly string[], cleared: boolean): NadamReward & { ids: string[]; stars: number } {
  const stars = nadamStars(area, score), table = nadamStageRewards(area), ids: string[] = [];
  let gems = 0, materials = 0;
  for (let s = 1 as 1 | 2 | 3; s <= stars; s = (s + 1) as 1 | 2 | 3) {
    const id = nadamClaimId(area, s);
    if (claimed.includes(id) || (s === 1 && cleared)) continue;
    ids.push(id); gems += table[s - 1].gems; materials += table[s - 1].materials;
  }
  return { gems, materials, ids, stars };
}
