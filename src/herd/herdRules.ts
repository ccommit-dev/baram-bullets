/**
 * 목동 런 · 목장 · 길들이기 규칙 (2026-12-30, 사용자: "평소 마을 인벤토리는 초원기사 답게 목동 · 목동 테이밍 콘텐츠가 준메인 콘텐츠가 되게")
 *
 * 목동 런 = 세로로 흐르는 초원 길에서 양 떼를 좌우로 몰아 부족 깃발 관문(+N · ×N · −N · ÷N)을 고르고, 돌풍 · 늑대 · 진흙을 피해 게르까지 데려가는 한 판(약 45초).
 *   양 떼는 마리마다 움직이지 않고 한 덩어리(가운데 x · 마릿수)로 움직인다. 관문은 양 떼 가운데가 지나간 쪽 하나만 걸린다.
 *   데려온 양 = 양털(목장 재화) · 골드, 끝까지 지킨 황금 양 = 보석(하루 상한).
 * 목장 = 데려온 양이 쌓이는 우리(목장 넓히기로 커진다). 목장 양이 많을수록 손으로 깨는 새 층(도전)에서 받는 피해가 조금 준다(목장 가호).
 * 길들이기 = 런 끝에 따라온 늑대 · 독수리와의 차례 싸움(공격 · 먹이 · 붙잡기 · 물러나기). 길들인 늑대는 목양견, 독수리는 사냥 매가 되어 다음 런을 돕는다.
 * 연계는 "하면 이득"까지만 — 목동 런을 안 해도 사냥 · 도전은 그대로 열려 있다.
 * DOM 없이 돌아서 노드에서 그대로 검사한다(scripts/verify-herd.mjs).
 */
import { josa } from "../ui/josa";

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
  /** 런에 데려가는 목양견 · 사냥 매(tamed id, "" = 없음) */
  dog: string;
  hawk: string;
};

export const HERD_DEFAULT: HerdSave = { wool: 0, ranchSheep: 0, ranchLevel: 1, bestFlock: 0, runDay: "", runsToday: 0, goldenGemsToday: 0, totalRuns: 0, tamed: [], dog: "", hawk: "" };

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
  };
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
export type GateOp = { kind: "add" | "mul" | "sub" | "div"; n: number };
export type CourseEvent =
  | { t: "gate"; y: number; left: GateOp; right: GateOp }
  | { t: "wind"; y: number; y1: number; dir: -1 | 1 }
  | { t: "wolf"; y: number; from: -1 | 1 }
  | { t: "stray"; y: number; x: number; n: number }
  | { t: "golden"; y: number; x: number }
  | { t: "mud"; y: number; x: number };
/** 길 좌표 — 가로 0~TRACK_W(울타리 안쪽 끝 0 · TRACK_W), 세로는 출발 0 에서 위로 늘어난다. 그리는 쪽이 화면 폭에 맞게 늘린다 */
export const TRACK_W = 360;
export const RUN_SPEED = 210;          // 길 좌표/초
export const COURSE_LEN = 9600;        // 약 46초
const A = (n: number): GateOp => ({ kind: "add", n }), M = (n: number): GateOp => ({ kind: "mul", n }), S = (n: number): GateOp => ({ kind: "sub", n }), D = (n: number): GateOp => ({ kind: "div", n });
/** 1코스 — 초원 목초지. 숫자는 "좋은 쪽을 고르면 100마리 남짓, 함정을 밟으면 절반"이 되게 짰다 */
export const COURSE_1: CourseEvent[] = [
  { t: "stray", y: 600, x: 180, n: 3 },
  { t: "gate", y: 1250, left: A(5), right: M(2) },
  { t: "wind", y: 1850, y1: 2550, dir: 1 },
  { t: "gate", y: 2800, left: M(2), right: S(4) },
  { t: "wolf", y: 3400, from: -1 },
  { t: "golden", y: 3800, x: 290 },
  { t: "gate", y: 4300, left: S(6), right: A(10) },
  { t: "mud", y: 4900, x: 110 },
  { t: "mud", y: 5050, x: 250 },
  { t: "gate", y: 5600, left: M(2), right: A(12) },
  { t: "wind", y: 6100, y1: 6800, dir: -1 },
  { t: "wolf", y: 7000, from: 1 },
  { t: "wolf", y: 7350, from: -1 },
  { t: "gate", y: 7800, left: A(15), right: M(2) },
  { t: "stray", y: 8250, x: 90, n: 5 },
  { t: "golden", y: 8400, x: 260 },
  { t: "gate", y: 8950, left: D(2), right: A(20) },
];
export const COURSES = [{ id: "meadow", name: "초원 목초지", len: COURSE_LEN, events: COURSE_1 }] as const;

export function applyGate(n: number, op: GateOp): number {
  const v = op.kind === "add" ? n + op.n : op.kind === "mul" ? n * op.n : op.kind === "sub" ? n - op.n : Math.floor(n / op.n);
  return Math.max(0, Math.min(999, Math.floor(v)));
}
export function gateLabel(op: GateOp): string { return op.kind === "add" ? `+${op.n}` : op.kind === "mul" ? `×${op.n}` : op.kind === "sub" ? `−${op.n}` : `÷${op.n}`; }
export const gateGood = (op: GateOp) => op.kind === "add" || op.kind === "mul";

/** 양 떼 반지름(길 좌표) — 마릿수가 늘면 넓어진다 */
export function flockRadius(n: number): number { return Math.min(120, 16 + Math.sqrt(Math.max(0, n)) * 7); }

/* ── 한 판 시뮬레이션 ── */
export type RunMods = { dog: boolean; hawk: boolean };
export const WIND_PUSH = 260;          // 돌풍이 미는 빠르기(길 좌표/초)
export const WIND_GRIP = 0.35;         // 돌풍 속에선 양 떼가 손가락을 이만큼만 따라온다(흩어진다)
export const WIND_LOSS = 2, WIND_LOSS_PER = 0.06;   // 울타리에 몰린 동안 초당 잃는 양 = 2 + 마릿수 × 0.06
export const WOLF_TAKE = 6;            // 늑대에 물려 잃는 양(목양견이면 절반)
export const WOLF_LEAD = 420;          // 양 떼가 이만큼 앞에 오면 늑대가 뛰어나온다 — 양 떼가 그 줄에 닿을 때 길 한가운데를 지나게 빠르기를 맞춘다
export const WOLF_SP = (TRACK_W / 2 + 30) / (WOLF_LEAD / RUN_SPEED);
export const MUD_R = 46, MUD_TAKE = 3;
export const PICK_R = 40;
export const HAWK_SCARE = 0.4;         // 사냥 매가 늑대를 쫓을 확률
export const FOLLOW = 7;               // 양 떼가 손가락 x 를 따라가는 빠르기(1/초)

export type Wolf = { id: number; y: number; from: -1 | 1; x: number; t0: number; done: boolean; scared: boolean; hit: boolean };
export type RunState = {
  t: number; y: number; x: number; targetX: number; n: number; golden: number; lostToWolves: number; windLoss: number;
  ev: number; wolves: Wolf[]; picked: Set<number>; gates: { y: number; side: -1 | 1; before: number; after: number }[];
  windAcc: number; done: boolean; mods: RunMods; rnd: () => number; log: string[];
};
export function newRun(start: number, mods: RunMods, rnd: () => number = Math.random): RunState {
  return { t: 0, y: 0, x: TRACK_W / 2, targetX: TRACK_W / 2, n: start, golden: 0, lostToWolves: 0, windLoss: 0, ev: 0, wolves: [], picked: new Set(), gates: [], windAcc: 0, done: false, mods, rnd, log: [] };
}
/** 한 틱 — dt 초. 손가락 x(길 좌표)는 targetX 로 넣는다 */
export function stepRun(R: RunState, dt: number, events: readonly CourseEvent[] = COURSE_1, len = COURSE_LEN): void {
  if (R.done) return;
  R.t += dt;
  const y0 = R.y;
  R.y = Math.min(len, R.y + RUN_SPEED * dt);
  const rad = flockRadius(R.n);
  // 손가락 쪽으로(돌풍 속에선 덜 따라온다)
  const inWind = events.some((e) => e.t === "wind" && R.y >= e.y && R.y <= e.y1);
  R.x += (R.targetX - R.x) * Math.min(1, FOLLOW * (inWind ? WIND_GRIP : 1) * dt);
  // 돌풍
  for (const e of events) {
    if (e.t !== "wind" || R.y < e.y || R.y > e.y1) continue;
    R.x += e.dir * WIND_PUSH * dt;
    const pinned = e.dir > 0 ? R.x + rad >= TRACK_W : R.x - rad <= 0;
    if (pinned && R.n > 0) {
      R.windAcc += (WIND_LOSS + R.n * WIND_LOSS_PER) * (R.mods.dog ? 0.6 : 1) * dt;
      const lose = Math.floor(R.windAcc);
      if (lose > 0) { R.windAcc -= lose; const k = Math.min(R.n, lose); R.n -= k; R.windLoss += k; }
    }
  }
  R.x = Math.max(rad * 0.6, Math.min(TRACK_W - rad * 0.6, R.x));
  // 지나간 사건
  events.forEach((e, i) => {
    if (e.t === "gate" && y0 < e.y && R.y >= e.y) {
      const side: -1 | 1 = R.x < TRACK_W / 2 ? -1 : 1, before = R.n;
      R.n = applyGate(R.n, side < 0 ? e.left : e.right);
      R.gates.push({ y: e.y, side, before, after: R.n });
    }
    if ((e.t === "stray" || e.t === "golden") && !R.picked.has(i) && Math.abs(R.y - e.y) < PICK_R && Math.abs(R.x - e.x) < rad + PICK_R * 0.5) {
      R.picked.add(i);
      if (e.t === "stray") R.n = Math.min(999, R.n + e.n); else R.golden += 1;
    }
    if (e.t === "mud" && !R.picked.has(i) && Math.abs(R.y - e.y) < MUD_R && Math.abs(R.x - e.x) < rad * 0.7 + MUD_R) {
      R.picked.add(i);
      R.n = Math.max(0, R.n - MUD_TAKE);
    }
    if (e.t === "wolf" && !R.wolves.some((w) => w.id === i) && R.y >= e.y - WOLF_LEAD) {
      R.wolves.push({ id: i, y: e.y, from: e.from, x: e.from < 0 ? -30 : TRACK_W + 30, t0: R.t, done: false, scared: R.mods.hawk && R.rnd() < HAWK_SCARE, hit: false });
    }
  });
  // 늑대 — 길을 가로질러 달린다. 양 떼가 그 줄을 지날 때 몸이 겹치면 문다
  for (const w of R.wolves) {
    if (w.done) continue;
    w.x += -w.from * WOLF_SP * dt * (w.scared ? -1.4 : 1);
    if (w.x < -60 || w.x > TRACK_W + 60) { w.done = true; continue; }
    if (!w.hit && !w.scared && Math.abs(R.y - w.y) < 26 && Math.abs(R.x - w.x) < rad + 18) {
      w.hit = true;
      const take = Math.min(R.n, R.mods.dog ? Math.ceil(WOLF_TAKE / 2) : WOLF_TAKE);
      R.n -= take; R.lostToWolves += take;
      if (R.golden > 0 && !R.mods.dog) R.golden -= 1;   // 목양견이 없으면 황금 양부터 물어 간다
    }
  }
  if (R.y >= len || R.n <= 0) R.done = true;
}

/* ── 보상 ── */
export type RunReward = { sheep: number; wool: number; gold: number; gems: number; ranchAdd: number; rewarded: boolean; golden: number };
/**
 * 끝난 판의 보상. killGold = 지금 사냥 층의 일반 몬스터 처치 골드. 하루 보상 횟수를 넘으면 0(rewarded=false)
 */
export function runReward(save: HerdSave, sheep: number, golden: number, killGold: number, day: string): RunReward {
  const s = save.runDay === day ? save : { ...save, runsToday: 0, goldenGemsToday: 0 };
  const rewarded = s.runsToday < HERD_RUNS_PER_DAY;
  if (!rewarded) return { sheep, wool: 0, gold: 0, gems: 0, ranchAdd: 0, rewarded, golden };
  const gems = Math.max(0, Math.min(golden * GOLDEN_GEMS, GOLDEN_GEMS_DAY_CAP - s.goldenGemsToday));
  const ranchAdd = Math.max(0, Math.min(Math.floor(sheep / 2), ranchCapacity(save.ranchLevel) - save.ranchSheep));
  return { sheep, wool: sheep, gold: Math.floor(Math.max(1, killGold) * sheep * GOLD_PER_SHEEP_KILLS), gems, ranchAdd, rewarded, golden };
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
export function runsLeft(save: HerdSave, day: string): number { return save.runDay === day ? Math.max(0, HERD_RUNS_PER_DAY - save.runsToday) : HERD_RUNS_PER_DAY; }
export function upgradeRanch(save: HerdSave): HerdSave | null {
  if (save.ranchLevel >= RANCH_MAX_LEVEL) return null;
  const cost = ranchUpgradeCost(save.ranchLevel);
  if (save.wool < cost) return null;
  return { ...save, wool: save.wool - cost, ranchLevel: save.ranchLevel + 1 };
}

/* ── 길들이기 ── */
export const ANIMAL: Record<AnimalKind, { name: string; role: string; desc: string }> = {
  wolf: { name: "초원 늑대", role: "목양견", desc: "늑대에게 잃는 양이 절반, 돌풍에 흩어지는 양이 40% 줄어듭니다" },
  eagle: { name: "검독수리", role: "사냥 매", desc: "늑대를 40% 확률로 쫓아냅니다" },
};
/** 런 끝에 따라오는 동물 — 늑대에게 물렸거나 35% 확률로 늑대, 늑대를 길들였으면 25% 확률로 독수리. 우리가 꽉 찼으면 없음 */
export function rollEncounter(save: HerdSave, bitten: boolean, rnd: () => number = Math.random): AnimalKind | null {
  if (save.tamed.length >= TAMED_CAP) return null;
  const hasWolf = save.tamed.some((a) => a.kind === "wolf");
  if (hasWolf && rnd() < 0.25) return "eagle";
  if (bitten || rnd() < 0.35) return "wolf";
  return null;
}
export type TameState = { kind: AnimalKind; hp: number; loyalty: number; me: number; turn: number; over: "caught" | "fled" | "lost" | "left" | null; log: string[] };
export function newTame(kind: AnimalKind): TameState { return { kind, hp: 100, loyalty: 0, me: 100, turn: 0, over: null, log: [] }; }
/** 붙잡을 확률 — 많이 지쳤고(hp 낮음) 마음을 많이 열었을수록(loyalty) */
export function catchChance(s: TameState): number { return Math.max(0.05, Math.min(0.95, 0.1 + (1 - s.hp / 100) * 0.5 + (s.loyalty / 100) * 0.5)); }
export type TameAct = "attack" | "feed" | "catch" | "leave";
/** 한 차례 — 내 행동 뒤에 동물이 움직인다. 먹이는 부르는 쪽이 양털을 깎는다 */
export function tameTurn(s0: TameState, act: TameAct, rnd: () => number = Math.random): TameState {
  if (s0.over) return s0;
  const s: TameState = { ...s0, turn: s0.turn + 1, log: [...s0.log] };
  const nm = ANIMAL[s.kind].name;
  if (act === "leave") { s.over = "left"; s.log.push("조용히 물러났습니다"); return s; }
  if (act === "attack") { const d = 20 + Math.floor(rnd() * 13); s.hp = Math.max(1, s.hp - d); s.loyalty = Math.max(0, s.loyalty - 5); s.log.push(`${josa(nm, "이/가")} 지쳤습니다(-${d})`); }
  if (act === "feed") { const g = 22 + Math.floor(rnd() * 9); s.loyalty = Math.min(100, s.loyalty + g); s.log.push(`먹이를 받아먹었습니다(마음 +${g})`); }
  if (act === "catch") {
    if (rnd() < catchChance(s)) { s.over = "caught"; s.log.push(`${josa(nm, "을/를")} 길들였습니다!`); return s; }
    s.log.push("고삐를 피했습니다");
  }
  // 동물 차례 — 지치고 마음을 안 열었으면 달아나기도, 아니면 덤빈다(마음을 많이 열었으면 덜 세게)
  if (s.hp < 30 && s.loyalty < 30 && rnd() < 0.25) { s.over = "fled"; s.log.push(`${josa(nm, "이/가")} 달아났습니다`); return s; }
  const bite = Math.round((10 + Math.floor(rnd() * 9)) * (1 - s.loyalty / 200));
  s.me = Math.max(0, s.me - bite);
  s.log.push(`${josa(nm, "이/가")} 덤볐습니다(-${bite})`);
  if (s.me <= 0) { s.over = "lost"; s.log.push(`${josa(nm, "이/가")} 달아났습니다`); }
  return s;
}
export function addTamed(save: HerdSave, kind: AnimalKind, now: number): HerdSave {
  if (save.tamed.length >= TAMED_CAP) return save;
  const n = save.tamed.filter((a) => a.kind === kind).length + 1;
  const a: TamedAnimal = { id: `${kind}-${now.toString(36)}`, kind, name: `${ANIMAL[kind].name} ${n}`, at: now };
  return { ...save, tamed: [...save.tamed, a], dog: kind === "wolf" && !save.dog ? a.id : save.dog, hawk: kind === "eagle" && !save.hawk ? a.id : save.hawk };
}
