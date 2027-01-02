/**
 * 목동 런 · 목장 · 길들이기 규칙 (2026-12-30, 사용자: "평소 마을 인벤토리는 초원기사 답게 목동 · 목동 테이밍 콘텐츠가 준메인 콘텐츠가 되게")
 *
 * 목동 런 = 세로로 흐르는 초원 길에서 양 떼를 좌우로 몰아 부족 깃발 관문(+N · ×N · −N · ÷N)을 고르고, 돌풍 · 늑대 · 진흙을 피해 게르까지 데려가는 한 판(약 45초).
 *   양 떼는 마리마다 움직이지 않고 한 덩어리(가운데 x · 마릿수)로 움직인다. 관문은 양 떼 가운데가 지나간 쪽 하나만 걸린다.
 *   데려온 양 = 양털(목장 재화) · 골드, 끝까지 지킨 황금 양 = 보석(하루 상한).
 * 목장 = 데려온 양이 쌓이는 우리(목장 넓히기로 커진다). 목장 양이 많을수록 손으로 깨는 새 층(도전)에서 받는 피해가 조금 준다(목장 가호).
 * 길들이기 = 런 끝에 따라온 아기 동물과의 차례 싸움(공격 · 먹이 던지기 · 포획 · 도망). 따라오는 아이는 도감 펫(마멋 · 마눌 고양이 · 하닥 늑대 · 야크 · 쌍봉낙타 · 검독수리)이고,
 *   붙잡으면 그 펫이 부화한다(이미 있으면 Lv+1, 다 키웠으면 양털). 상점 펫(보석)은 나오지 않는다.
 * 목동 편성(2026-12-30, 사용자: "목동 런과 실제 내 펫과 연관이 없어 보인다" + 시안 07) = 탈것 · 목양견 · 보조. 펫마다 목동 역할(몰이 · 늑대 쫓기 · 짐 나르기 · 줍기)이 있고
 *   레벨이 오를수록 세다. 탈것은 이동 속도 · 바람 저항. 예전 길들인 늑대 · 독수리(tamed)는 그대로 남아 목양견 칸에 끼울 수 있다(몰이 · 늑대 쫓기 Lv1).
 * 연계는 "하면 이득"까지만 — 목동 런을 안 해도 사냥 · 도전은 그대로 열려 있다.
 * DOM 없이 돌아서 노드에서 그대로 검사한다(scripts/verify-herd.mjs).
 */
import { josa } from "../ui/josa";
import type { PetId } from "../titans/pets";

export type AnimalKind = "wolf" | "eagle";
export type TamedAnimal = { id: string; kind: AnimalKind; name: string; at: number };
export type HerdSave = {
  /** 양털 — 목장 재화(목장 넓히기 · 길들이기 먹이) */
  wool: number;
  /** 목장 양 — 런에서 데려온 양이 우리 크기까지 쌓인다 */
  ranchSheep: number;
  /** 목장 넓히기 단계(1부터) */
  ranchLevel: number;
  bestFlock: number;
  /** 하루 보상 횟수 — 날짜(YYYY-MM-DD) · 그날 보상 받은 런 수 · 그날 받은 황금 양 보석 */
  runDay: string;
  runsToday: number;
  goldenGemsToday: number;
  totalRuns: number;
  tamed: TamedAnimal[];
  /** 예전 런에 데려가던 목양견 · 사냥 매(tamed id, "" = 없음) — 편성 칸이 비었을 때 목양견 자리 기본값으로만 읽는다 */
  dog: string;
  hawk: string;
  /** 목동 편성 — 펫 id 또는 예전 tamed id. "" = 알아서(장착 펫 → 가장 높은 레벨), "none" = 비움 */
  partyDog: string;
  partyAux: string;
  /** 지금까지 길들이기에 성공한 횟수(붙잡을 때마다 +1, 다 키운 펫이라 양털로 받아도 센다) — 지역 퀘스트가 읽는다. 펫이 된 아이는 tamed 에 쌓이지 않으니 tamed.length 대신 이것 */
  tameCount: number;
  /** 충성도 0~100 (2026-12-30 라이브 점검 17번) — 펫 id 또는 예전 tamed id 마다. 길들일 때의 싸움 충성도에서 시작해 편성으로 데려간 런마다 오른다. 없으면 LOYALTY_DEFAULT. 아직 능력치에는 안 묶였다 */
  loyalty: Record<string, number>;
  /** 개집 길들이기를 쓴 날(YYYY-MM-DD, 2026-12-31) — 하루 한 번 */
  kennelTameDay: string;
};

export const HERD_DEFAULT: HerdSave = { wool: 0, ranchSheep: 0, ranchLevel: 1, bestFlock: 0, runDay: "", runsToday: 0, goldenGemsToday: 0, totalRuns: 0, tamed: [], dog: "", hawk: "", partyDog: "", partyAux: "", tameCount: 0, loyalty: {}, kennelTameDay: "" };

/** 하루에 보상을 주는 런 수 — 그 뒤로도 달릴 수는 있지만 보상은 없다(이중 노가다 막기) */
export const HERD_RUNS_PER_DAY = 5;
/** 황금 양 한 마리 = 보석 · 하루 상한 */
export const GOLDEN_GEMS = 2, GOLDEN_GEMS_DAY_CAP = 6;
/** 데려온 양 한 마리 = 사냥 일반 몬스터 처치 골드 × 이 값 */
export const GOLD_PER_SHEEP_KILLS = 0.3;
/** 길들인 동물 상한 */
export const TAMED_CAP = 6;
/** 길들이기 먹이 한 번 = 양털 */
export const FEED_WOOL = 10;
/** 충성도(2026-12-30 라이브 점검 17번) — 값이 없는 펫 · 동물의 충성도 · 편성으로 데려간 보상 런마다 오르는 몫 */
export const LOYALTY_DEFAULT = 50, LOYALTY_PER_RUN = 5;

const int = (v: unknown, d: number, max = 1e12) => (typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : d);
export function normalizeHerd(raw: unknown): HerdSave {
  const r = (raw && typeof raw === "object" ? raw : {}) as Partial<HerdSave>;
  const tamed = Array.isArray(r.tamed)
    ? r.tamed.filter((a): a is TamedAnimal => !!a && typeof a === "object" && typeof a.id === "string" && (a.kind === "wolf" || a.kind === "eagle") && typeof a.name === "string").slice(0, TAMED_CAP)
    : [];
  const has = (id: unknown, kind: AnimalKind) => (typeof id === "string" && tamed.some((a) => a.id === id && a.kind === kind) ? id : "");
  return {
    wool: int(r.wool, 0),
    ranchSheep: Math.min(int(r.ranchSheep, 0), ranchCapacity(int(r.ranchLevel, 1, 50) || 1)),
    ranchLevel: Math.max(1, int(r.ranchLevel, 1, 50)),
    bestFlock: int(r.bestFlock, 0),
    runDay: typeof r.runDay === "string" ? r.runDay : "",
    runsToday: int(r.runsToday, 0, 99),
    goldenGemsToday: int(r.goldenGemsToday, 0, 999),
    totalRuns: int(r.totalRuns, 0),
    tamed,
    dog: has(r.dog, "wolf"),
    hawk: has(r.hawk, "eagle"),
    partyDog: typeof r.partyDog === "string" ? r.partyDog.slice(0, 40) : "",
    partyAux: typeof r.partyAux === "string" ? r.partyAux.slice(0, 40) : "",
    tameCount: int(r.tameCount, 0),
    kennelTameDay: typeof r.kennelTameDay === "string" ? r.kennelTameDay.slice(0, 10) : "",
    loyalty: r.loyalty && typeof r.loyalty === "object" ? Object.fromEntries(Object.entries(r.loyalty).filter(([k, v]) => k.length <= 40 && typeof v === "number" && Number.isFinite(v)).slice(0, 64).map(([k, v]) => [k, int(v, LOYALTY_DEFAULT, 100)])) : {},
  };
}
/** 펫 · 예전 동물의 충성도 */
export function loyaltyOf(save: HerdSave, id: string): number { return save.loyalty[id] ?? LOYALTY_DEFAULT; }
/** 편성으로 데려간 보상 런 한 번 — 데려간 아이마다 충성도 +LOYALTY_PER_RUN(최대 100) */
export function gainLoyalty(save: HerdSave, ids: readonly string[]): HerdSave {
  if (ids.length === 0) return save;
  const loyalty = { ...save.loyalty };
  for (const id of ids) loyalty[id] = Math.min(100, loyaltyOf(save, id) + LOYALTY_PER_RUN);
  return { ...save, loyalty };
}

/* ── 목장 ── */
/** 우리 크기 */
export function ranchCapacity(level: number): number { return 100 * Math.max(1, Math.floor(level)); }
/** 다음 단계로 넓히는 양털 */
export function ranchUpgradeCost(level: number): number { return 200 * Math.max(1, Math.floor(level)); }
export const RANCH_MAX_LEVEL = 10;
/** 런을 시작할 때 데려가는 양 */
export function startFlock(level: number): number { return 5 + 2 * (Math.max(1, Math.floor(level)) - 1); }
/** 목장 가호 — 도전 중 원정대가 받는 피해를 줄이는 몫(양 50마리마다 1%, 최대 10%) */
export function ranchBlessing(ranchSheep: number): number { return Math.min(0.1, Math.max(0, Math.floor(ranchSheep / 50)) * 0.01); }

/* ── 코스 ── */
/** wool · golden = 손해 관문에 붙은 보상(2026-12-31 평가: 관문 다섯 중 셋이 정답이 뻔했다) — 양털은 길들이기 먹이, 황금 양은 보석(하루 상한 그대로) */
export type GateOp = { kind: "add" | "mul" | "sub" | "div"; n: number; wool?: number; golden?: number };
export type CourseEvent =
  | { t: "gate"; y: number; left: GateOp; right: GateOp }
  | { t: "wind"; y: number; y1: number; dir: -1 | 1 }
  /** 빙판(알타이 · 텡그리) — 미는 힘은 없고 양 떼가 손가락을 느슨하게만 따라온다(돌풍의 WIND_GRIP 과 같은 방식) */
  | { t: "ice"; y: number; y1: number }
  | { t: "wolf"; y: number; from: -1 | 1 }
  | { t: "stray"; y: number; x: number; n: number }
  | { t: "golden"; y: number; x: number }
  | { t: "mud"; y: number; x: number };
/** 길 좌표 — 가로 0~TRACK_W(울타리 안쪽 끝 0 · TRACK_W), 세로는 출발 0 에서 위로 늘어난다. 그리는 쪽이 화면 폭에 맞게 늘린다 */
export const TRACK_W = 360;
export const RUN_SPEED = 210;          // 길 좌표/초
export const COURSE_LEN = 9600;        // 약 46초
const A = (n: number): GateOp => ({ kind: "add", n }), M = (n: number): GateOp => ({ kind: "mul", n });
/** 손해 + 보상 — 양 a 마리를 내주고 양털 w(먹이), 또는 양 떼 절반을 내주고 황금 양 한 마리 */
const SW = (n: number, wool: number): GateOp => ({ kind: "sub", n, wool }), DG = (): GateOp => ({ kind: "div", n: 2, golden: 1 });
/** 1코스 — 초원 목초지. 숫자는 "좋은 쪽을 고르면 100마리 남짓, 함정을 밟으면 절반"이 되게 짰다.
 * 2026-12-31 관문은 두 종류다: +N 대 ×2(N 은 그 자리 예상 마릿수 근처 — 앞에서 잃었으면 +N, 지켰으면 ×2가 낫다) · 양쪽 다 손해인 대신 보상이 붙은 관문(−a 양털 대 ÷2 황금 양) */
export const COURSE_1: CourseEvent[] = [
  { t: "stray", y: 600, x: 180, n: 3 },
  { t: "gate", y: 1250, left: A(8), right: M(2) },
  { t: "wind", y: 1850, y1: 2550, dir: 1 },
  { t: "gate", y: 2800, left: M(2), right: A(16) },
  { t: "wolf", y: 3400, from: -1 },
  { t: "golden", y: 3800, x: 290 },
  { t: "gate", y: 4300, left: A(32), right: M(2) },
  { t: "mud", y: 4900, x: 110 },
  { t: "mud", y: 5050, x: 250 },
  { t: "gate", y: 5600, left: DG(), right: SW(7, 20) },
  { t: "wind", y: 6100, y1: 6800, dir: -1 },
  { t: "wolf", y: 7000, from: 1 },
  { t: "wolf", y: 7350, from: -1 },
  { t: "gate", y: 7800, left: A(54), right: M(2) },
  { t: "stray", y: 8250, x: 90, n: 5 },
  { t: "golden", y: 8400, x: 260 },
  { t: "gate", y: 8950, left: DG(), right: SW(14, 30) },
];
/** 2코스 — 고비 모래길. 모래폭풍(돌풍)이 길고 잦고, 폭풍 한가운데 관문이 있다. 진흙은 하나뿐 */
export const COURSE_2: CourseEvent[] = [
  { t: "stray", y: 600, x: 260, n: 3 },
  { t: "gate", y: 1200, left: A(8), right: M(2) },
  { t: "wind", y: 1700, y1: 2750, dir: 1 },
  { t: "gate", y: 2300, left: M(2), right: A(16) },
  { t: "golden", y: 3100, x: 80 },
  { t: "gate", y: 3600, left: A(32), right: M(2) },
  { t: "wind", y: 4100, y1: 5200, dir: -1 },
  { t: "gate", y: 4700, left: M(2), right: A(64) },
  { t: "wolf", y: 5600, from: 1 },
  { t: "mud", y: 6000, x: 180 },
  { t: "gate", y: 6500, left: SW(14, 30), right: DG() },
  { t: "wind", y: 7000, y1: 7950, dir: 1 },
  { t: "stray", y: 7500, x: 70, n: 4 },
  { t: "gate", y: 8200, left: M(2), right: A(101) },
  { t: "golden", y: 8600, x: 290 },
  { t: "gate", y: 9000, left: SW(24, 30), right: DG() },
];
/** 3코스 — 알타이 눈길. 빙판 위에선 양 떼가 굼떠서 관문 쪽을 미리 바꾸고 진흙을 일찍 피해야 한다. 짧은 눈보라 하나 */
export const COURSE_3: CourseEvent[] = [
  { t: "stray", y: 600, x: 100, n: 3 },
  { t: "gate", y: 1200, left: A(8), right: M(2) },
  { t: "ice", y: 1500, y1: 2600 },
  { t: "mud", y: 1900, x: 270 },
  { t: "gate", y: 2400, left: DG(), right: SW(3, 10) },
  { t: "wolf", y: 3000, from: 1 },
  { t: "golden", y: 3400, x: 70 },
  { t: "gate", y: 3900, left: A(13), right: M(2) },
  { t: "ice", y: 4300, y1: 5300 },
  { t: "mud", y: 4600, x: 100 },
  { t: "mud", y: 4900, x: 260 },
  { t: "gate", y: 5200, left: M(2), right: A(23) },
  { t: "wind", y: 5800, y1: 6400, dir: -1 },
  { t: "gate", y: 6700, left: A(46), right: M(2) },
  { t: "ice", y: 7000, y1: 8100 },
  { t: "wolf", y: 7300, from: -1 },
  { t: "gate", y: 7700, left: DG(), right: SW(11, 25) },
  { t: "stray", y: 8200, x: 280, n: 5 },
  { t: "golden", y: 8500, x: 90 },
  { t: "gate", y: 9000, left: A(80), right: M(2) },
];
/** 4코스 — 카라코룸 성벽길. 늑대가 잦고 관문이 촘촘하다. 둘 다 나쁜 관문(−N · ÷N)에선 덜 나쁜 쪽을 골라야 한다 */
export const COURSE_4: CourseEvent[] = [
  { t: "stray", y: 600, x: 180, n: 4 },
  { t: "gate", y: 1100, left: A(9), right: M(2) },
  { t: "wolf", y: 1700, from: -1 },
  { t: "gate", y: 2100, left: M(2), right: A(18) },
  { t: "wolf", y: 2600, from: 1 },
  { t: "gate", y: 3000, left: SW(4, 10), right: DG() },
  { t: "wolf", y: 3500, from: -1 },
  { t: "wolf", y: 3800, from: 1 },
  { t: "golden", y: 4100, x: 180 },
  { t: "gate", y: 4500, left: M(2), right: A(21) },
  { t: "mud", y: 4950, x: 120 },
  { t: "gate", y: 5400, left: SW(5, 15), right: DG() },
  { t: "wolf", y: 5900, from: 1 },
  { t: "gate", y: 6300, left: M(2), right: A(33) },
  { t: "wolf", y: 6800, from: -1 },
  { t: "wolf", y: 7100, from: 1 },
  { t: "gate", y: 7500, left: SW(7, 20), right: DG() },
  { t: "stray", y: 7900, x: 300, n: 5 },
  { t: "gate", y: 8400, left: M(2), right: A(60) },
  { t: "golden", y: 8700, x: 60 },
  { t: "gate", y: 9100, left: SW(15, 30), right: DG() },
];
/** 5코스 — 텡그리 구름길. 돌풍 · 빙판 · 늑대 · 진흙이 모두 겹치는 가장 어려운 길 */
export const COURSE_5: CourseEvent[] = [
  { t: "stray", y: 500, x: 180, n: 3 },
  { t: "gate", y: 1000, left: A(8), right: M(2) },
  { t: "wind", y: 1400, y1: 2300, dir: 1 },
  { t: "gate", y: 1900, left: DG(), right: SW(3, 10) },
  { t: "ice", y: 2600, y1: 3500 },
  { t: "wolf", y: 3000, from: -1 },
  { t: "gate", y: 3300, left: A(13), right: M(2) },
  { t: "mud", y: 3700, x: 260 },
  { t: "golden", y: 3900, x: 80 },
  { t: "gate", y: 4300, left: DG(), right: SW(3, 10) },
  { t: "wind", y: 4700, y1: 5600, dir: -1 },
  { t: "wolf", y: 5000, from: 1 },
  { t: "gate", y: 5300, left: A(23), right: M(2) },
  { t: "ice", y: 5900, y1: 6900 },
  { t: "mud", y: 6200, x: 120 },
  { t: "mud", y: 6400, x: 260 },
  { t: "gate", y: 6700, left: DG(), right: SW(4, 10) },
  { t: "wolf", y: 7100, from: -1 },
  { t: "wolf", y: 7300, from: 1 },
  { t: "wind", y: 7600, y1: 8300, dir: 1 },
  { t: "gate", y: 7900, left: A(29), right: M(2) },
  { t: "golden", y: 8400, x: 300 },
  { t: "wolf", y: 8600, from: 1 },
  { t: "gate", y: 9000, left: M(2), right: A(53) },
];
/**
 * 코스 — 지역(사냥터 1~5)마다 하나. 그 지역을 열면(진행도 pioneeredArea) 고를 수 있다.
 * 길이 · 보상 · 하루 상한은 모두 같다 — 어려운 코스는 데려오는 양이 조금 적을 수 있다.
 */
export type CourseDef = { id: string; name: string; area: number; desc: string; len: number; events: readonly CourseEvent[] };
export const COURSES: readonly CourseDef[] = [
  { id: "meadow", name: "초원 목초지", area: 1, desc: "관문과 늑대, 진흙이 고루 나옵니다", len: COURSE_LEN, events: COURSE_1 },
  { id: "gobi", name: "고비 모래길", area: 2, desc: "모래폭풍이 길고 잦습니다", len: COURSE_LEN, events: COURSE_2 },
  { id: "altai", name: "알타이 눈길", area: 3, desc: "빙판에선 양 떼가 굼뜹니다", len: COURSE_LEN, events: COURSE_3 },
  { id: "karakorum", name: "카라코룸 성벽길", area: 4, desc: "늑대가 잦고 관문이 촘촘합니다", len: COURSE_LEN, events: COURSE_4 },
  { id: "tengri", name: "텡그리 구름길", area: 5, desc: "모든 위험이 겹치는 가장 어려운 길입니다", len: COURSE_LEN, events: COURSE_5 },
];
/** 연 지역(1~5)까지의 코스 — 적어도 1코스는 늘 열려 있다 */
export function coursesFor(areaIndex: number): CourseDef[] {
  const a = Math.max(1, Math.floor(Number.isFinite(areaIndex) ? areaIndex : 1));
  return COURSES.filter((c) => c.area <= a);
}
/**
 * 2027-01-02 "나담 화살은 어려운데 올라갈때마다 목동런은 아직 너무쉬움" — 코스는 다섯뿐이라 5지역을 연 뒤로는 길이 그대로인데,
 *   편성 펫은 레벨이 오를수록 떼 유지력 · 늑대 쫓기가 세져 판이 거저가 된다. 나담처럼(nadamGoal) 지역이 오를수록 계속 어려워지게 —
 *   지금 연 지역이 고른 코스의 원래 지역보다 높을수록 늑대 · 돌풍 · 진흙 · 울타리에 잃는 양이 늘어난다(지역 1단계마다 +12%).
 */
export function herdDifficulty(areaIndex: number, courseArea: number): number {
  const over = Math.max(0, Math.floor(Number.isFinite(areaIndex) ? areaIndex : 1) - Math.max(1, Math.floor(courseArea)));
  return 1 + 0.12 * over;
}

export function applyGate(n: number, op: GateOp): number {
  const v = op.kind === "add" ? n + op.n : op.kind === "mul" ? n * op.n : op.kind === "sub" ? n - op.n : Math.floor(n / op.n);
  return Math.max(0, Math.min(999, Math.floor(v)));
}
export function gateLabel(op: GateOp): string { return op.kind === "add" ? `+${op.n}` : op.kind === "mul" ? `×${op.n}` : op.kind === "sub" ? `−${op.n}` : `÷${op.n}`; }
/** 관문 아래 줄 — 붙은 보상("양털 +15" · "황금 양 +1"), 없으면 "" */
export function gateBonusLabel(op: GateOp): string { return op.wool ? `양털 +${op.wool}` : op.golden ? `황금 양 +${op.golden}` : ""; }
/** 지나온 관문의 보상 양털 합 — 판 끝 보상(runReward bonusWool)에 더한다 */
export function gateBonusWool(R: Pick<RunState, "gates">, events: readonly CourseEvent[]): number {
  return R.gates.reduce((sum, g) => { const e = events.find((x) => x.t === "gate" && x.y === g.y); return e && e.t === "gate" ? sum + ((g.side < 0 ? e.left : e.right).wool ?? 0) : sum; }, 0);
}
export const gateGood = (op: GateOp) => op.kind === "add" || op.kind === "mul";

/** 양 떼 반지름(길 좌표) — 마릿수가 늘면 넓어진다 */
export function flockRadius(n: number): number { return Math.min(120, 16 + Math.sqrt(Math.max(0, n)) * 7); }

/* ── 한 판 시뮬레이션 ── */
/** 한 판 능력치 — 편성(herdMods)이 정한다. 0 = 도움 없음
 *  keep 떼 유지력(늑대 · 돌풍 · 진흙에 잃는 몫을 줄임) · scare 늑대를 쫓을 확률 · start 출발 양 더하기 · pick 줍는 범위 배율 더하기 · stray 떨어진 양 한 무리마다 더 ·
 *  wind 바람 저항(밀림 · 흩어짐을 줄임) · speed 이동 속도(손가락을 따라오는 빠르기) · golden 황금 양을 지킨다 */
export type RunMods = { keep: number; scare: number; start: number; pick: number; stray: number; wind: number; speed: number; golden: boolean };
export const NO_MODS: RunMods = { keep: 0, scare: 0, start: 0, pick: 0, stray: 0, wind: 0, speed: 0, golden: false };
export const WIND_PUSH = 260;          // 돌풍이 미는 빠르기(길 좌표/초)
export const WIND_GRIP = 0.35;         // 돌풍 속에선 양 떼가 손가락을 이만큼만 따라온다(흩어진다)
export const ICE_GRIP = 0.2;           // 빙판 위에선 이만큼만(미끄러져 굼뜨다) — 바람 저항은 빙판엔 듣지 않는다
export const WIND_LOSS = 2, WIND_LOSS_PER = 0.06;   // 울타리에 몰린 동안 초당 잃는 양 = 2 + 마릿수 × 0.06
/** 2027-01-02 "양들이 양쪽 울타리 넘어가면 한마리씩 죽는거 추가" — 돌풍이 없을 때도 울타리에 붙어 있으면 초당 잃는다(돌풍보다는 약하게) */
export const FENCE_LOSS = 1, FENCE_LOSS_PER = 0.03;
export const WOLF_TAKE = 6;            // 늑대에 물려 잃는 양(몰이 펫의 떼 유지력만큼 줄어든다)
export const WOLF_LEAD = 420;          // 양 떼가 이만큼 앞에 오면 늑대가 뛰어나온다 — 양 떼가 그 줄에 닿을 때 길 한가운데를 지나게 빠르기를 맞춘다
export const WOLF_SP = (TRACK_W / 2 + 30) / (WOLF_LEAD / RUN_SPEED);
export const MUD_R = 46, MUD_TAKE = 3;
export const PICK_R = 40;
export const FOLLOW = 7;               // 양 떼가 손가락 x 를 따라가는 빠르기(1/초)

export type Wolf = { id: number; y: number; from: -1 | 1; x: number; t0: number; done: boolean; scared: boolean; hit: boolean };
export type RunState = {
  t: number; y: number; x: number; targetX: number; n: number; golden: number; lostToWolves: number; windLoss: number; fenceLoss: number;
  ev: number; wolves: Wolf[]; picked: Set<number>; gates: { y: number; side: -1 | 1; before: number; after: number }[];
  windAcc: number; fenceAcc: number; done: boolean; mods: RunMods; rnd: () => number; log: string[];
  /** 늑대 포획(시안 10) — lassoOk = 이 판에 길들이기 가능 늑대를 띄울까(보상 런만) · mark = 표시한 늑대 id(-1 아직, -2 놓침) · lassoed = 붙잡았다 */
  lassoOk: boolean; mark: number; lassoed: boolean;
};
export function newRun(start: number, mods: RunMods = NO_MODS, rnd: () => number = Math.random): RunState {
  return { t: 0, y: 0, x: TRACK_W / 2, targetX: TRACK_W / 2, n: start + mods.start, golden: 0, lostToWolves: 0, windLoss: 0, fenceLoss: 0, ev: 0, wolves: [], picked: new Set(), gates: [], windAcc: 0, fenceAcc: 0, done: false, mods, rnd, log: [], lassoOk: false, mark: -1, lassoed: false };
}
/** 한 틱 — dt 초. 손가락 x(길 좌표)는 targetX 로 넣는다. diff = herdDifficulty(지역이 오를수록 위험이 커진다) — 1이면 그대로 */
export function stepRun(R: RunState, dt: number, events: readonly CourseEvent[] = COURSE_1, len = COURSE_LEN, diff = 1): void {
  if (R.done) return;
  R.t += dt;
  const y0 = R.y;
  R.y = Math.min(len, R.y + RUN_SPEED * dt);
  const rad = flockRadius(R.n);
  // 손가락 쪽으로(돌풍 · 빙판 위에선 덜 따라온다 — 겹치면 더 느슨한 쪽)
  const inWind = events.some((e) => e.t === "wind" && R.y >= e.y && R.y <= e.y1);
  const onIce = events.some((e) => e.t === "ice" && R.y >= e.y && R.y <= e.y1);
  const grip = Math.min(inWind ? WIND_GRIP + (1 - WIND_GRIP) * R.mods.wind * 0.5 : 1, onIce ? ICE_GRIP : 1);
  R.x += (R.targetX - R.x) * Math.min(1, FOLLOW * (1 + R.mods.speed) * grip * dt);
  // 돌풍
  for (const e of events) {
    if (e.t !== "wind" || R.y < e.y || R.y > e.y1) continue;
    R.x += e.dir * WIND_PUSH * (1 - R.mods.wind) * dt;
    const pinned = e.dir > 0 ? R.x + rad >= TRACK_W : R.x - rad <= 0;
    if (pinned && R.n > 0) {
      R.windAcc += (WIND_LOSS + R.n * WIND_LOSS_PER) * (1 - R.mods.keep) * diff * dt;
      const lose = Math.floor(R.windAcc);
      if (lose > 0) { R.windAcc -= lose; const k = Math.min(R.n, lose); R.n -= k; R.windLoss += k; }
    }
  }
  const lo = rad * 0.6, hi = TRACK_W - rad * 0.6;
  // 울타리 — 돌풍이 없을 때도 양쪽 끝에 붙어 있으면 조금씩 잃는다(2027-01-02)
  if (!inWind && R.n > 0 && (R.x < lo || R.x > hi)) {
    R.fenceAcc += (FENCE_LOSS + R.n * FENCE_LOSS_PER) * (1 - R.mods.keep) * diff * dt;
    const lose = Math.floor(R.fenceAcc);
    if (lose > 0) { R.fenceAcc -= lose; const k = Math.min(R.n, lose); R.n -= k; R.fenceLoss += k; }
  }
  R.x = Math.max(lo, Math.min(hi, R.x));
  // 지나간 사건
  events.forEach((e, i) => {
    if (e.t === "gate" && y0 < e.y && R.y >= e.y) {
      const side: -1 | 1 = R.x < TRACK_W / 2 ? -1 : 1, before = R.n;
      const op = side < 0 ? e.left : e.right;
      R.n = applyGate(R.n, op);
      if (op.golden) R.golden += op.golden;   // 보상 관문의 황금 양 — 판 끝 보석(GOLDEN_GEMS · 하루 상한)으로 바뀐다
      R.gates.push({ y: e.y, side, before, after: R.n });
    }
    const pr = PICK_R * (1 + R.mods.pick);
    if ((e.t === "stray" || e.t === "golden") && !R.picked.has(i) && Math.abs(R.y - e.y) < pr && Math.abs(R.x - e.x) < rad + pr * 0.5) {
      R.picked.add(i);
      if (e.t === "stray") R.n = Math.min(999, R.n + e.n + R.mods.stray); else R.golden += 1;
    }
    if (e.t === "mud" && !R.picked.has(i) && Math.abs(R.y - e.y) < MUD_R && Math.abs(R.x - e.x) < rad * 0.7 + MUD_R) {
      R.picked.add(i);
      R.n = Math.max(0, R.n - Math.round(MUD_TAKE * (1 - R.mods.keep) * diff));
    }
    if (e.t === "wolf" && !R.wolves.some((w) => w.id === i) && R.y >= e.y - WOLF_LEAD) {
      const w: Wolf = { id: i, y: e.y, from: e.from, x: e.from < 0 ? -30 : TRACK_W + 30, t0: R.t, done: false, scared: R.mods.scare > 0 && R.rnd() < R.mods.scare, hit: false };
      R.wolves.push(w);
      if (R.lassoOk && R.mark === -1 && !w.scared) R.mark = i;   // 처음 달려드는 늑대 한 마리가 길들이기 가능
    }
  });
  // 늑대 — 길을 가로질러 달린다. 양 떼가 그 줄을 지날 때 몸이 겹치면 문다
  for (const w of R.wolves) {
    if (w.done) continue;
    w.x += -w.from * WOLF_SP * dt * (w.scared ? -1.4 : 1);
    if (w.x < -60 || w.x > TRACK_W + 60) { w.done = true; continue; }
    if (!w.hit && !w.scared && Math.abs(R.y - w.y) < 26 && Math.abs(R.x - w.x) < rad + 18) {
      w.hit = true;
      const take = Math.min(R.n, Math.ceil(WOLF_TAKE * (1 - R.mods.keep) * diff));
      R.n -= take; R.lostToWolves += take;
      if (R.golden > 0 && !R.mods.golden) R.golden -= 1;   // 몰이 펫이 없으면 황금 양부터 물어 간다
    }
  }
  // 표시한 늑대가 물고 지나갔거나 양 떼 뒤로 빠지면 이 판의 포획 기회는 끝(한 판에 한 번)
  if (R.mark >= 0 && !R.lassoed) {
    const m = R.wolves.find((w) => w.id === R.mark);
    if (m && (m.hit || m.done || R.y - m.y > LASSO_BEHIND)) R.mark = -2;
  }
  if (R.y >= len || R.n <= 0) R.done = true;
}

/* ── 늑대 포획(시안 10, 2026-12-31) ──
 * 보상 런마다 처음 달려드는 늑대 한 마리에 "길들이기 가능" 표시가 뜬다. 양 떼 앞 LASSO_DY 안으로 들어왔을 때 포획 단추를 누르면
 * 그 늑대는 양을 물지 않고 밧줄에 걸려, 귀환 뒤 길들이기가 기운이 깎인 채(LASSO_WORN) 시작된다. 멀 때 누르면 아무 일도 없다(다시 누를 수 있다).
 */
export const LASSO_DY = 240, LASSO_DX = 140, LASSO_BEHIND = 30, LASSO_WORN = 30;
/** 아직 붙잡을 수 있는 표시 늑대 */
export function markedWolf(R: RunState): Wolf | null {
  if (R.mark < 0 || R.lassoed) return null;
  const w = R.wolves.find((x) => x.id === R.mark);
  return w && !w.done && !w.hit ? w : null;
}
/** 표시 늑대가 밧줄 닿는 거리 안인가 */
export function lassoReach(R: RunState): boolean {
  const w = markedWolf(R);
  if (!w) return false;
  const dy = w.y - R.y;
  return dy > -LASSO_BEHIND && dy < LASSO_DY && Math.abs(w.x - R.x) < LASSO_DX + flockRadius(R.n);
}
/** 포획 단추 — caught = 붙잡음 · far = 아직 멀다 · none = 붙잡을 늑대가 없다 */
export function lassoWolf(R: RunState): "caught" | "far" | "none" {
  const w = markedWolf(R);
  if (!w) return "none";
  if (!lassoReach(R)) return "far";
  w.done = true; R.lassoed = true; R.log.push("늑대를 포획했습니다");
  return "caught";
}

/* ── 보상 ── */
export type RunReward = { sheep: number; wool: number; gold: number; gems: number; ranchAdd: number; rewarded: boolean; golden: number };
/**
 * 끝난 판의 보상. killGold = 지금 사냥 층의 일반 몬스터 처치 골드. 하루 보상 횟수를 넘으면 0(rewarded=false)
 */
export function runReward(save: HerdSave, sheep: number, golden: number, killGold: number, day: string, bonusWool = 0): RunReward {
  const s = save.runDay === day ? save : { ...save, runsToday: 0, goldenGemsToday: 0 };
  const rewarded = s.runsToday < HERD_RUNS_PER_DAY;
  if (!rewarded) return { sheep, wool: 0, gold: 0, gems: 0, ranchAdd: 0, rewarded, golden };
  const gems = Math.max(0, Math.min(golden * GOLDEN_GEMS, GOLDEN_GEMS_DAY_CAP - s.goldenGemsToday));
  // 목장 양 증가량 정상화(2026-12-31): 한 판에 40~50마리씩 폭증해 화면 마릿수(최대 12마리)와 괴리가 커지던 문제를 방지 — 판당 +1~8마리
  const rawAdd = sheep <= 0 ? 0 : Math.min(8, Math.max(1, Math.round(sheep / 12)));
  const ranchAdd = Math.max(0, Math.min(rawAdd, ranchCapacity(save.ranchLevel) - save.ranchSheep));
  return { sheep, wool: sheep + Math.max(0, Math.floor(bonusWool)), gold: Math.floor(Math.max(1, killGold) * sheep * GOLD_PER_SHEEP_KILLS), gems, ranchAdd, rewarded, golden };
}
/** 보상을 목장 저장에 적는다(골드 · 보석은 부르는 쪽이 각자 지갑에) */
export function applyRunReward(save: HerdSave, r: RunReward, day: string): HerdSave {
  const s = save.runDay === day ? save : { ...save, runDay: day, runsToday: 0, goldenGemsToday: 0 };
  return {
    ...s,
    wool: s.wool + r.wool,
    ranchSheep: Math.min(ranchCapacity(s.ranchLevel), s.ranchSheep + r.ranchAdd),
    bestFlock: Math.max(s.bestFlock, r.sheep),
    runsToday: s.runsToday + (r.rewarded ? 1 : 0),
    goldenGemsToday: s.goldenGemsToday + r.gems,
    totalRuns: s.totalRuns + 1,
  };
}
/** 귀환 별 — 데려온 양 1마리 이상 1개 · 50 2개 · 90 3개(좋은 관문을 고르면 100마리 남짓) */
export function runStars(sheep: number): number { return sheep <= 0 ? 0 : sheep >= 90 ? 3 : sheep >= 50 ? 2 : 1; }
export function runsLeft(save: HerdSave, day: string): number { return save.runDay === day ? Math.max(0, HERD_RUNS_PER_DAY - save.runsToday) : HERD_RUNS_PER_DAY; }
export function upgradeRanch(save: HerdSave): HerdSave | null {
  if (save.ranchLevel >= RANCH_MAX_LEVEL) return null;
  const cost = ranchUpgradeCost(save.ranchLevel);
  if (save.wool < cost) return null;
  return { ...save, wool: save.wool - cost, ranchLevel: save.ranchLevel + 1 };
}

/* ── 목동 편성 · 펫 역할 ── */
export type HerdRole = "drive" | "guard" | "pack" | "forage";
export const HERD_ROLE: Record<HerdRole, { name: string; desc: string }> = {
  drive: { name: "몰이", desc: "잃는 양이 줄고 황금 양을 지킵니다" },
  guard: { name: "늑대 쫓기", desc: "달려드는 늑대를 쫓아냅니다" },
  pack: { name: "짐 나르기", desc: "양을 더 데리고 출발하고 덜 밀립니다" },
  forage: { name: "줍기", desc: "떨어진 양을 더 넓게, 더 많이 줍습니다" },
};
/** 펫마다 목동 역할 — 생김새대로(하닥 늑대 · 코사크 여우 · 눈표범 몰이, 검독수리 · 금빛 독수리 새끼 · 고비곰 늑대 쫓기, 야크 · 쌍봉낙타 · 망아지 짐, 마멋 · 마눌 고양이 · 날쥐 줍기) */
export const PET_HERD_ROLE: Record<PetId, HerdRole> = {
  wolf: "drive", fox: "drive", cat: "drive",
  boss: "guard", eaglechick: "guard", skywolf: "guard",
  ogre: "pack", dragon: "pack", penguin: "pack",
  slime: "forage", goblin: "forage", frog: "forage",
  // 2026-12-31 목장 펫 — 방카르(몽골 목양견)는 게르 · 양 떼 지킴이(지킴), 아기 양은 친구 양을 데리고 나서고(짐), 아기 염소는 바위틈까지 뒤져 줍는다
  bankhar: "guard", lamb: "pack", goatkid: "forage",
};
const LEGACY_ROLE: Record<AnimalKind, HerdRole> = { wolf: "drive", eagle: "guard" };
/** 목양견 칸에 들어갈 수 있는 역할 — 양 떼를 지키는 아이들. 보조 칸은 아무 펫 */
export const DOG_ROLES: readonly HerdRole[] = ["drive", "guard"];
export type PartyMember = { id: string; role: HerdRole; level: number; legacy?: TamedAnimal };
type Pets = Partial<Record<PetId, number>>;
const owned = (pets: Pets, id: string): id is PetId => id in PET_HERD_ROLE && (pets[id as PetId] ?? 0) > 0;
function member(save: HerdSave, pets: Pets, id: string): PartyMember | null {
  if (owned(pets, id)) return { id, role: PET_HERD_ROLE[id], level: pets[id] ?? 1 };
  const a = save.tamed.find((x) => x.id === id);
  return a ? { id, role: LEGACY_ROLE[a.kind], level: 1, legacy: a } : null;
}
/** 지금 편성 — 칸이 "" 이면 알아서: 목양견 = 장착 펫(지키는 역할이면) → 가장 높은 레벨의 지키는 펫 → 예전 목양견 · 사냥 매, 보조 = 장착 펫(목양견이 아니면) */
export function resolveParty(save: HerdSave, pets: Pets, activePet: string): { dog: PartyMember | null; aux: PartyMember | null } {
  const fitsDog = (m: PartyMember | null) => (m && DOG_ROLES.includes(m.role) ? m : null);
  let dog: PartyMember | null = null;
  if (save.partyDog && save.partyDog !== "none") dog = fitsDog(member(save, pets, save.partyDog));
  else if (save.partyDog !== "none") {
    dog = fitsDog(member(save, pets, activePet));
    if (!dog) {
      const best = (Object.keys(PET_HERD_ROLE) as PetId[]).filter((id) => owned(pets, id) && DOG_ROLES.includes(PET_HERD_ROLE[id])).sort((p, q) => (pets[q] ?? 0) - (pets[p] ?? 0))[0];
      dog = best ? member(save, pets, best) : member(save, pets, save.dog) ?? member(save, pets, save.hawk);
    }
  }
  let aux: PartyMember | null = null;
  if (save.partyAux && save.partyAux !== "none") aux = member(save, pets, save.partyAux);
  else if (save.partyAux !== "none") aux = member(save, pets, activePet);
  if (aux && dog && aux.id === dog.id) aux = null;
  return { dog, aux };
}
/** 편성 → 한 판 능력치. mountMove = 장착 탈것의 이동 속도(titans/mounts MOUNT_DEFS.move, 0.1 ~ 0.4) */
export function herdMods(party: { dog: PartyMember | null; aux: PartyMember | null }, mountMove = 0): RunMods {
  const m: RunMods = { ...NO_MODS, speed: Math.max(0, mountMove), wind: Math.max(0, mountMove) / 2 };
  const or = (a: number, b: number) => 1 - (1 - a) * (1 - b);
  for (const p of [party.dog, party.aux]) {
    if (!p) continue;
    const L = Math.max(1, Math.min(10, p.level));
    if (p.role === "drive") { m.keep = or(m.keep, 0.4 + 0.03 * (L - 1)); m.golden = true; }
    if (p.role === "guard") m.scare = or(m.scare, 0.4 + 0.035 * (L - 1));
    if (p.role === "pack") { m.start += 1 + Math.floor(L / 4); m.wind = or(m.wind, 0.2 + 0.02 * (L - 1)); }   // 출발 양은 관문 곱하기로 불어나 Lv1 +1 · Lv4 +2 · Lv8 +3 만
    if (p.role === "forage") { m.pick += 0.5 + 0.05 * (L - 1); m.stray += 1 + Math.floor(L / 4); }
  }
  m.wind = Math.min(0.7, m.wind);
  return m;
}
/** 편성 창 능력치 줄(시안 07 — 떼 유지력 · 이동 속도 · 바람 저항 + 역할 덤) */
export function herdStatLines(m: RunMods): { k: string; label: string; value: string }[] {
  const pct = (v: number) => `+${Math.round(v * 100)}%`;
  const out = [
    { k: "keep", label: "떼 유지력", value: pct(m.keep) },
    { k: "speed", label: "이동 속도", value: pct(m.speed) },
    { k: "wind", label: "바람 저항", value: pct(m.wind) },
  ];
  if (m.scare > 0) out.push({ k: "scare", label: "늑대 쫓기", value: `${Math.round(m.scare * 100)}%` });
  if (m.start > 0) out.push({ k: "start", label: "출발 양", value: `+${m.start}` });
  if (m.pick > 0) out.push({ k: "pick", label: "줍기 범위", value: pct(m.pick) });
  return out;
}

/* ── 길들이기 ── */
/** 예전 길들인 동물 이름(편성 카드) */
export const ANIMAL: Record<AnimalKind, { name: string }> = { wolf: { name: "초원 늑대" }, eagle: { name: "검독수리" } };
/** 런 끝에 따라오는 아기 동물 — 도감 펫(부화 길이 이미 무료인 아이들)만, 등급이 높을수록 드물고 붙잡기 어렵다. 상점 펫은 나오지 않는다(보석 상품 그대로) */
export const ENCOUNTER_PETS: readonly { id: PetId; w: number; catchMul: number }[] = [
  { id: "slime", w: 32, catchMul: 1 }, { id: "goblin", w: 26, catchMul: 0.9 }, { id: "wolf", w: 20, catchMul: 0.8 },
  { id: "ogre", w: 13, catchMul: 0.7 }, { id: "dragon", w: 7, catchMul: 0.55 }, { id: "boss", w: 2, catchMul: 0.4 },
];
/**
 * 늑대에게 물렸으면 그 늑대의 새끼(하닥 늑대)가 따라오고, 아니면 40% 확률로 위 표에서 하나.
 * first = 아직 한 번도 길들이지 않았다(tameCount 0) — 그때는 표에서 하나가 꼭 따라온다(2026-12-30 라이브 점검 17번: 40% 를 못 넘긴 테스터가 차례 싸움 화면을 끝내 못 봤다)
 */
export function rollEncounter(bitten: boolean, rnd: () => number = Math.random, first = false): PetId | null {
  if (bitten) return "wolf";
  if (!first && rnd() >= 0.4) return null;
  const sum = ENCOUNTER_PETS.reduce((s, e) => s + e.w, 0);
  let r = rnd() * sum;
  for (const e of ENCOUNTER_PETS) { r -= e.w; if (r < 0) return e.id; }
  return ENCOUNTER_PETS[0].id;
}
/** 포획 기회(2026-12-30 라이브 점검 17번) — 체력이 이만큼 이하면 표시가 뜨고 포획 확률이 한 단(등급 배율 앞에서 +0.1) 오른다. 지쳐 달아나는 판정도 같은 줄 */
export const CAPTURE_MARK_HP = 30, CAPTURE_MARK_BONUS = 0.1;
/** 포획 실패 보정 — 고삐를 피해도 충성도가 이만큼 오른다 */
export const CATCH_MISS_LOYALTY = 8;
export type TameState = { pet: PetId; name: string; catchMul: number; helper: { name: string; level: number } | null; hp: number; loyalty: number; me: number; turn: number; over: "caught" | "fled" | "lost" | "left" | null; log: string[] };
/** helper = 편성 목양견(있으면 지치게 하기를 거든다) */
/** worn = 달리기 중 밧줄로 붙잡아 깎인 기운(늑대 포획 LASSO_WORN) */
export function newTame(pet: PetId, name: string, helper: TameState["helper"] = null, worn = 0): TameState {
  return { pet, name, catchMul: ENCOUNTER_PETS.find((e) => e.id === pet)?.catchMul ?? 0.8, helper, hp: 100 - Math.max(0, Math.min(60, worn)), loyalty: 0, me: 100, turn: 0, over: null, log: [] };
}
/** 포획 기회 표시 — 체력 30% 이하 */
export const captureMarked = (s: TameState) => s.hp <= CAPTURE_MARK_HP;
/** 포획 확률 — 많이 지쳤고(hp 낮음) 충성도가 높을수록, 포획 기회면 한 단 더, 등급이 높을수록 낮다 */
export function catchChance(s: TameState): number { return Math.max(0.05, Math.min(0.95, (0.1 + (1 - s.hp / 100) * 0.5 + (s.loyalty / 100) * 0.5 + (captureMarked(s) ? CAPTURE_MARK_BONUS : 0)) * s.catchMul)); }
export type TameAct = "attack" | "guard" | "feed" | "catch" | "leave";
/** 한 차례 — 내 행동 뒤에 동물이 움직인다. 먹이는 부르는 쪽이 양털을 깎는다. guard = 스톤에이지식 수비(반격 피해 70% 경감 + 기운 회복 + 경계 완화) */
export function tameTurn(s0: TameState, act: TameAct, rnd: () => number = Math.random): TameState {
  if (s0.over) return s0;
  const s: TameState = { ...s0, turn: s0.turn + 1, log: [...s0.log] };
  const nm = s.name;
  if (act === "leave") { s.over = "left"; s.log.push("싸움에서 도망쳤습니다"); return s; }
  if (act === "attack") {
    const help = s.helper ? 2 * Math.max(1, Math.min(10, s.helper.level)) : 0, d = 20 + Math.floor(rnd() * 13) + help;
    s.hp = Math.max(1, s.hp - d); s.loyalty = Math.max(0, s.loyalty - 5);
    s.log.push(s.helper ? `${josa(s.helper.name, "과/와")} 함께 몰아 ${josa(nm, "이/가")} 지쳤습니다(-${d})` : `${josa(nm, "이/가")} 지쳤습니다(-${d})`);
  }
  if (act === "guard") {
    s.me = Math.min(100, s.me + 10);
    s.loyalty = Math.min(100, s.loyalty + 6);
    s.log.push("수비 자세를 취했습니다(피해 -70% · 기운 +10)");
  }
  if (act === "feed") { const g = 22 + Math.floor(rnd() * 9); s.loyalty = Math.min(100, s.loyalty + g); s.log.push(`먹이를 받아먹었습니다(충성도 +${g})`); }
  if (act === "catch") {
    if (rnd() < catchChance(s)) { s.over = "caught"; s.log.push(`${josa(nm, "을/를")} 길들였습니다!`); return s; }
    // 실패해도 경계가 풀린다(2026-12-31 평가: 8% 같은 낮은 확률에서 시도가 허무했다) — 충성도가 올라 다음 포획 확률이 오른다
    s.loyalty = Math.min(100, s.loyalty + CATCH_MISS_LOYALTY);
    s.log.push(`고삐를 피했지만 경계가 풀렸습니다(충성도 +${CATCH_MISS_LOYALTY})`);
  }
  // 동물 차례 — 포획 기회가 뜰 만큼 지쳤는데 충성도가 낮으면 달아나기도, 아니면 덤빈다(충성도가 높으면 덜 세게)
  if (captureMarked(s) && s.loyalty < 30 && rnd() < 0.25) { s.over = "fled"; s.log.push(`${josa(nm, "이/가")} 달아났습니다`); return s; }
  const rawBite = Math.round((10 + Math.floor(rnd() * 9)) * (1 - s.loyalty / 200));
  const bite = act === "guard" ? Math.max(2, Math.round(rawBite * 0.3)) : rawBite;
  s.me = Math.max(0, s.me - bite);
  s.log.push(`${josa(nm, "이/가")} 덤볐습니다(-${bite})`);
  if (s.me <= 0) { s.over = "lost"; s.log.push(`${josa(nm, "이/가")} 달아났습니다`); }
  return s;
}
/**
 * 개집 길들이기(2026-12-31 평가: 길들이기를 목동 런 도착 뒤에만 만나 개집은 빈 상태였다) — 하루 한 번 양털을 내고 아기 동물을 불러낸다.
 * 따라오는 표(ENCOUNTER_PETS)와 같은 도감 펫이 꼭 하나 나온다. 펫 레벨이 사냥 힘을 올리므로 하루 한 번으로 묶었다(목동 런 보상 5번과 따로)
 */
export const KENNEL_TAME_WOOL = 30;
export function kennelTameLeft(save: HerdSave, day: string): boolean { return save.kennelTameDay !== day; }
export function spendKennelTame(save: HerdSave, day: string): HerdSave | null {
  if (!kennelTameLeft(save, day) || save.wool < KENNEL_TAME_WOOL) return null;
  return { ...save, wool: save.wool - KENNEL_TAME_WOOL, kennelTameDay: day };
}
/** 다 키운 펫을 또 붙잡으면 대신 주는 양털 */
export const TAME_MAX_WOOL = 50;
/** 붙잡은 펫을 펫 목록에 — 없으면 Lv1 로 부화, 있으면 Lv+1, 다 키웠으면 그대로(양털은 부르는 쪽이). max = titans/pets PET_MAX_LEVEL */
export function tamePet<T extends Partial<Record<PetId, number>>>(pets: T, id: PetId, max: number): { pets: T; result: "new" | "level" | "max" } {
  const cur = pets[id] ?? 0;
  if (cur <= 0) return { pets: { ...pets, [id]: 1 }, result: "new" };
  if (cur >= max) return { pets, result: "max" };
  return { pets: { ...pets, [id]: cur + 1 }, result: "level" };
}
/** 길들이기 성공 한 번을 센다(tameCount +1) — 붙잡은 순간 HerdRun 이 commit 으로 적는다(다 키운 펫이라 양털로 받아도 센다) */
export function countTame(save: HerdSave): HerdSave { return { ...save, tameCount: (save.tameCount || 0) + 1 }; }
/** 붙잡은 펫의 충성도 — 처음 얻은 펫은 싸움이 끝날 때의 충성도, 이미 있던 펫은 원래 값과 그 값 중 큰 쪽 */
export function catchLoyalty(save: HerdSave, pet: PetId, battle: number, isNew: boolean): HerdSave {
  const v = Math.max(0, Math.min(100, Math.round(battle)));
  return { ...save, loyalty: { ...save.loyalty, [pet]: isNew ? v : Math.max(loyaltyOf(save, pet), v) } };
}
