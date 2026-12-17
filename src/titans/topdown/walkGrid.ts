// 사냥터 걷기 칸 (2026-12-14, 사용자: "물이나 돌무더기 같은 장애물은 못가게 몬스터도 못가는게 맞는거같은데? 충돌처리 수정")
//   맵을 8px 칸으로 나눠 물(지도 그림의 강 · 허공 — waterMasks.json) · 장애물 발(bgObstacles) 칸을 막는다.
//   강이 맵을 끊으면(설원은 가로로 두 줄, 초원은 거울 이음으로 고리) 끊긴 땅마다 강이 가장 좁은 자리에 나무다리를 놓아 잇는다 — 다리 칸만 물 위를 걷는다.
//   주인공 · 몬스터는 주인공에서 퍼진 거리 지도(flow)를 따라 돌아간다. 곧게 보이면(시야 칸이 트이면) 예전처럼 곧장 걷는다.
//   waterMasks.json 은 scripts/retro/topdown-water.mjs 가 굽는다 — bg 그림을 다시 구우면 그 스크립트도 다시 돌린다.
import { blockedAt, type Block, type Tiling } from "./bgObstacles.ts";

type Rect = { x0: number; y0: number; x1: number; y1: number };
export const CS = 8;
export const OPEN = 0, WATER = 1, SOLID = 2, BRIDGE = 3;
/** 다리 — 맵 좌표 두 끝(양쪽 뭍) */
export type Bridge = { x0: number; y0: number; x1: number; y1: number };
export type Walk = {
  x0: number; y0: number; nx: number; ny: number;
  cell: Uint8Array;
  bridges: Bridge[];
  /** 주인공 칸에서 잰 길 거리(px) — 못 가거나 너무 멀면 Infinity */
  dist: Float64Array;
  /** dist 를 잰 주인공 칸 · 시각 */
  from: number; at: number;
  /** 노리는 몬스터가 CAP 보다 멀리 돌아가야 한다 — 다음 계산은 맵 끝까지 */
  far: boolean;
};

/** waterMasks.json 한 지역 — 노드 검사가 sim.ts 를 직접 읽으니 JSON 은 TopdownField 가 읽어 넘긴다 */
export type WaterMask = { w: number; h: number; k: number; iw: number; ih: number; rows: string[] };
type Mask = WaterMask;
const decoded: Record<string, Uint8Array> = {};
function decode(m: Mask): Uint8Array {
  const c = new Uint8Array(m.w * m.h);
  m.rows.forEach((row, y) => {
    if (!row) return;
    let x = 0, v = 0;
    for (const s of row.split(",")) { const n = parseInt(s, 36); if (v) c.fill(1, y * m.w + x, y * m.w + x + n); x += n; v = 1 - v; }
  });
  return c;
}

const passable = (v: number) => v === OPEN || v === BRIDGE;
export const cellAt = (W: Walk, x: number, y: number) => {
  const cx = Math.floor((x - W.x0) / CS), cy = Math.floor((y - W.y0) / CS);
  return cx < 0 || cy < 0 || cx >= W.nx || cy >= W.ny ? -1 : cy * W.nx + cx;
};
const center = (W: Walk, i: number) => ({ x: W.x0 + ((i % W.nx) + 0.5) * CS, y: W.y0 + (Math.floor(i / W.nx) + 0.5) * CS });
/** 맵 점이 걸을 수 있는 칸인가(맵 밖은 아니다) */
export function walkable(W: Walk, x: number, y: number): boolean { const i = cellAt(W, x, y); return i >= 0 && passable(W.cell[i]); }
/** 가장 가까운 걸을 칸(반지름 r 칸 안) — 없으면 -1 */
function nearestOpen(W: Walk, i: number, r = 3): number {
  if (i < 0) return -1;
  if (passable(W.cell[i])) return i;
  const cx = i % W.nx, cy = Math.floor(i / W.nx);
  let best = -1, bd = Infinity;
  for (let dy = -r; dy <= r; dy += 1) for (let dx = -r; dx <= r; dx += 1) {
    const x = cx + dx, y = cy + dy; if (x < 0 || y < 0 || x >= W.nx || y >= W.ny) continue;
    const j = y * W.nx + x, d = dx * dx + dy * dy;
    if (passable(W.cell[j]) && d < bd) { bd = d; best = j; }
  }
  return best;
}

export function buildWalk(area: string, m: WaterMask | undefined, R: Rect, T: Tiling, blocks: Block[]): Walk {
  const nx = Math.ceil((R.x1 - R.x0) / CS), ny = Math.ceil((R.y1 - R.y0) / CS);
  const W: Walk = { x0: R.x0, y0: R.y0, nx, ny, cell: new Uint8Array(nx * ny), bridges: [], dist: new Float64Array(nx * ny).fill(Infinity), from: -1, at: -9, far: false };
  const mc = m ? (decoded[area] ??= decode(m)) : null;
  // 그리기(TopdownField)와 같은 깔기 — 칸 너비는 ceil(tw)+1 로 늘려 그린다, 홀수 칸은 좌우 · 상하 뒤집힘
  const kx = (Math.ceil(T.tw) + 1) / T.iw, ky = (Math.ceil(T.th) + 1) / T.ih;
  for (let cy = 0; cy < ny; cy += 1) for (let cx = 0; cx < nx; cx += 1) {
    const x = R.x0 + (cx + 0.5) * CS, y = R.y0 + (cy + 0.5) * CS, i = cy * nx + cx;
    if (m && mc) {
      const ti = Math.min(1, Math.max(0, Math.floor((x - T.x0) / T.tw))), tj = Math.max(0, Math.floor((y - T.top) / T.th));
      let lx = x - T.x0 - ti * T.tw, ly = y - T.top - tj * T.th;
      if (ti % 2) lx = T.tw - lx;
      if (tj % 2) ly = T.th - ly;
      const mu = Math.min(m.w - 1, Math.max(0, Math.floor((lx / kx) * (m.w / T.iw)))), mv = Math.min(m.h - 1, Math.max(0, Math.floor((ly / ky) * (m.h / T.ih))));
      if (mc[mv * m.w + mu]) { W.cell[i] = WATER; continue; }
    }
    if (blockedAt(blocks, x, y, 8)) W.cell[i] = SOLID;
  }
  connect(W, R);
  return W;
}

/** 끊긴 땅을 다리로 잇는다 — 가운데(주인공이 서는 곳) 땅에서 물만 밟아 가장 빨리 닿는 다른 땅까지 곧은 다리 하나씩 */
function connect(W: Walk, R: Rect) {
  const { nx, ny, cell } = W, N = nx * ny;
  const comp = new Int32Array(N);
  const label = () => {
    comp.fill(-1); const sizes: number[] = [];
    for (let s = 0; s < N; s += 1) {
      if (!passable(cell[s]) || comp[s] >= 0) continue;
      const id = sizes.length, st = [s]; let n = 0; comp[s] = id;
      while (st.length) {
        const i = st.pop()!, x = i % nx; n += 1;
        for (const j of [x > 0 ? i - 1 : -1, x < nx - 1 ? i + 1 : -1, i - nx, i + nx]) if (j >= 0 && j < N && passable(cell[j]) && comp[j] < 0) { comp[j] = id; st.push(j); }
      }
      sizes.push(n);
    }
    return sizes;
  };
  let sizes = label();
  // 작은 섬(40칸 미만 — 강 속 모래톱 · 장애물 틈)은 물로 메운다: 거기 서면 갇힌다
  for (let i = 0; i < N; i += 1) if (comp[i] >= 0 && sizes[comp[i]] < 40) cell[i] = WATER;
  sizes = label();
  const mid = nearestOpen(W, cellAt(W, (R.x0 + R.x1) / 2, (R.y0 + R.y1) / 2), 40);
  if (mid < 0) return;
  const joined = new Uint8Array(sizes.length); joined[comp[mid]] = 1;
  for (let guard = 0; guard < 40 && joined.some((v) => !v); guard += 1) {
    // 이어진 땅 전체에서 물 칸만 밟는 너비 우선 — 처음 닿는 안 이어진 땅이 다리 끝
    const prev = new Int32Array(N).fill(-2), q: number[] = [];
    for (let i = 0; i < N; i += 1) if (comp[i] >= 0 && joined[comp[i]]) { prev[i] = -1; q.push(i); }
    let hit = -1;
    for (let h = 0; h < q.length && hit < 0; h += 1) {
      const i = q[h], x = i % nx;
      for (const j of [x > 0 ? i - 1 : -1, x < nx - 1 ? i + 1 : -1, i - nx, i + nx]) {
        if (j < 0 || j >= N || prev[j] !== -2) continue;
        if (cell[j] === WATER) { prev[j] = i; q.push(j); }
        else if (comp[j] >= 0 && !joined[comp[j]]) { prev[j] = i; hit = j; break; }
      }
    }
    if (hit < 0) break;
    let a = hit; while (prev[a] >= 0) a = prev[a];
    const p0 = center(W, a), p1 = center(W, hit);
    // 곧은 다리 — 양끝 뭍을 한 칸씩 더 물고, 너비 3칸(24px)
    const len = Math.hypot(p1.x - p0.x, p1.y - p0.y) || 1, ux = (p1.x - p0.x) / len, uy = (p1.y - p0.y) / len;
    for (let s = -CS; s <= len + CS; s += CS / 2) for (let w = -1.5; w <= 1.5; w += 0.5) {
      const j = cellAt(W, p0.x + ux * s - uy * w * CS, p0.y + uy * s + ux * w * CS);
      if (j >= 0 && cell[j] === WATER) cell[j] = BRIDGE;
    }
    W.bridges.push({ x0: p0.x - ux * CS * 0.5, y0: p0.y - uy * CS * 0.5, x1: p1.x + ux * CS * 0.5, y1: p1.y + uy * CS * 0.5 });
    joined[comp[hit]] = 1;
  }
  // 다리로도 못 잇는 땅(맵 가장자리 허공 너머 등)은 물로 — 몬스터가 거기서 나오지 않게
  for (let i = 0; i < N; i += 1) if (comp[i] >= 0 && !joined[comp[i]]) cell[i] = WATER;
}

/** 칸 사이가 트였나(두 점을 잇는 칸이 모두 걸을 칸) — 곧장 걸어도 되는지. waterOnly 면 물만 본다(물 건너 치기 막기) */
export function clear(W: Walk, ax: number, ay: number, bx: number, by: number, waterOnly = false): boolean {
  const d = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(d / (CS * 0.5)));
  for (let k = 1; k <= n; k += 1) { const i = cellAt(W, ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n); if (i >= 0 && (waterOnly ? W.cell[i] === WATER : !passable(W.cell[i]))) return false; }
  return true;
}

/** 주인공 칸에서 길 거리를 다시 잰다(칸이 바뀌었으면 0.25초, 아니면 1초마다). 보통 1000px 까지만 퍼지고, 노리는 몬스터가 그보다 멀리 돌아가야 하면(far) 끝까지 잰다 */
const CAP = 1000;
// 곧은 걸음 5 · 대각 7 — 걸음 값이 작은 정수라 힙 대신 통 8개를 돌려 쓴다
const UNIT = CS / 5, BK: Int32Array[] = Array.from({ length: 8 }, () => new Int32Array(2048)), BN = new Int32Array(8);
let du = new Int32Array(0);
export function flowFrom(W: Walk, x: number, y: number, t: number, force = false) {
  const s = nearestOpen(W, cellAt(W, x, y));
  if (s < 0) return;
  if (!force && t - W.at < (s === W.from ? 1 : 0.25)) return;
  W.from = s; W.at = t;
  const { nx, ny, cell, dist } = W, cap = W.far ? 1e9 : CAP / UNIT;
  if (du.length !== cell.length) du = new Int32Array(cell.length);
  du.fill(1e9); dist.fill(Infinity); BN.fill(0);
  const put = (i: number, d: number) => {
    const b = d & 7;
    if (BN[b] >= BK[b].length) { const n = new Int32Array(BK[b].length * 2); n.set(BK[b]); BK[b] = n; }
    BK[b][BN[b]++] = i;
  };
  du[s] = 0; put(s, 0);
  for (let d = 0, empty = 0; empty < 8 && d <= cap; d += 1) {
    const b = d & 7;
    if (!BN[b]) { empty += 1; continue; }
    empty = 0;
    while (BN[b]) {
      const i = BK[b][--BN[b]];
      if (du[i] !== d || dist[i] !== Infinity) continue;
      dist[i] = d * UNIT;
      const x0 = i % nx, y0 = (i - x0) / nx;
      const l = x0 > 0 && passable(cell[i - 1]), r = x0 < nx - 1 && passable(cell[i + 1]), u = y0 > 0 && passable(cell[i - nx]), w = y0 < ny - 1 && passable(cell[i + nx]);
      if (l && d + 5 < du[i - 1]) { du[i - 1] = d + 5; put(i - 1, d + 5); }
      if (r && d + 5 < du[i + 1]) { du[i + 1] = d + 5; put(i + 1, d + 5); }
      if (u && d + 5 < du[i - nx]) { du[i - nx] = d + 5; put(i - nx, d + 5); }
      if (w && d + 5 < du[i + nx]) { du[i + nx] = d + 5; put(i + nx, d + 5); }
      // 대각은 양옆이 다 트였을 때만(모서리 깎기 금지)
      for (let k = 0; k < 4; k += 1) {
        if (!(k & 1 ? r : l) || !(k & 2 ? w : u)) continue;
        const j = i + (k & 1 ? 1 : -1) + (k & 2 ? nx : -nx);
        if (passable(cell[j]) && d + 7 < du[j]) { du[j] = d + 7; put(j, d + 7); }
      }
    }
  }
}

/** 점에서 주인공까지 길 거리(px) — 못 가면 Infinity */
export function pathDist(W: Walk, x: number, y: number): number { const i = nearestOpen(W, cellAt(W, x, y), 2); return i < 0 ? Infinity : W.dist[i]; }

/** 거리 지도를 거꾸로 내려가는 한 칸(주인공 쪽) */
function downhill(W: Walk, i: number): number {
  const { nx, ny, dist, cell } = W, x0 = i % nx, y0 = Math.floor(i / nx);
  let best = -1, bd = dist[i];
  for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) {
    const x1 = x0 + dx, y1 = y0 + dy; if ((!dx && !dy) || x1 < 0 || y1 < 0 || x1 >= nx || y1 >= ny) continue;
    // 대각은 flowFrom 처럼 양옆이 다 트였을 때만 — 깎으면 바위 모서리에 밀려 제자리에 선다(2026-12-17)
    if (dx && dy && !(passable(cell[i + dx]) && passable(cell[i + dy * nx]))) continue;
    const j = y1 * nx + x1; if (dist[j] < bd) { bd = dist[j]; best = j; }
  }
  return best;
}

/** 점(몬스터)이 주인공 쪽으로 갈 다음 자리 — 거리 지도를 몇 칸 내려간 곳 중 곧게 트인 데까지(모서리 너머를 겨누면 강둑에 밀려 제자리에서 떤다). 길이 없으면 null(곧장) */
export function towardHero(W: Walk, x: number, y: number, look = 4): { x: number; y: number } | null {
  let i = nearestOpen(W, cellAt(W, x, y), 2);
  if (i < 0 || !isFinite(W.dist[i])) return null;
  for (let k = 0; k < look; k += 1) { const j = downhill(W, i); if (j < 0) break; const c = center(W, j); if (k && !clear(W, x, y, c.x, c.y)) break; i = j; }
  return center(W, i);
}

/** 주인공(hx, hy)이 점(goal)까지 갈 다음 자리 — 거리 지도를 goal 에서 주인공까지 내려간 길 중 주인공에서 곧게 보이는 가장 먼 칸. 길이 없으면 null */
export function towardGoal(W: Walk, hx: number, hy: number, gx: number, gy: number): { x: number; y: number } | null {
  let i = nearestOpen(W, cellAt(W, gx, gy), 3);
  if (i < 0 || !isFinite(W.dist[i])) return null;
  const chain = [i];
  for (let k = 0; k < 600 && W.dist[i] > 0; k += 1) { const j = downhill(W, i); if (j < 0) break; i = j; chain.push(j); }
  // chain: goal → 주인공. 주인공 쪽 끝에서부터 곧게 보이는 데까지
  let wp = chain[Math.max(0, chain.length - 2)];
  for (let k = chain.length - 2; k >= 0 && chain.length - 2 - k < 80; k -= 1) { const c = center(W, chain[k]); if (clear(W, hx, hy, c.x, c.y)) wp = chain[k]; else break; }
  return center(W, wp);
}

/** 물 칸 안으로 들어간 몸(반지름 rad)을 밖으로 민다 — 밀었으면 바깥 법선 */
export function pushOutWater(W: Walk, p: { x: number; y: number }, rad: number): { nx: number; ny: number } | null {
  let hit: { nx: number; ny: number } | null = null;
  for (let pass = 0; pass < 2; pass += 1) {
    const cx0 = Math.floor((p.x - rad - W.x0) / CS), cx1 = Math.floor((p.x + rad - W.x0) / CS), cy0 = Math.floor((p.y - rad * 0.5 - W.y0) / CS), cy1 = Math.floor((p.y + rad * 0.5 - W.y0) / CS);
    let ox = 0, oy = 0, n = 0;
    for (let cy = cy0; cy <= cy1; cy += 1) for (let cx = cx0; cx <= cx1; cx += 1) {
      if (cx < 0 || cy < 0 || cx >= W.nx || cy >= W.ny || W.cell[cy * W.nx + cx] !== WATER) continue;
      // 칸 네모에서 가장 가까운 점 — 발은 납작한 타원(세로 반)이라 세로를 두 배로 본다
      const bx0 = W.x0 + cx * CS, by0 = W.y0 + cy * CS;
      const qx = Math.max(bx0, Math.min(p.x, bx0 + CS)), qy = Math.max(by0, Math.min(p.y, by0 + CS));
      let dx = p.x - qx, dy = (p.y - qy) * 2, d = Math.hypot(dx, dy);
      if (d >= rad) continue;
      if (d < 1e-3) { dx = p.x - (bx0 + CS / 2); dy = (p.y - (by0 + CS / 2)) * 2; d = Math.hypot(dx, dy) || 1; ox += (dx / d) * rad; oy += (dy / d) * rad * 0.5; }
      else { ox += (dx / d) * (rad - d); oy += ((dy / d) * (rad - d)) * 0.5; }
      n += 1;
    }
    if (!n) break;
    const l = Math.hypot(ox, oy) || 1;
    p.x += ox / Math.max(1, n * 0.5); p.y += oy / Math.max(1, n * 0.5);
    hit = { nx: ox / l, ny: oy / l };
  }
  return hit;
}

/** 주인공에서 길로 닿을 수 있는 가장 가까운 걸을 자리(맵 점) — 없으면 null */
export function reachableNear(W: Walk, x: number, y: number, r = 6): { x: number; y: number } | null {
  const i = cellAt(W, x, y);
  if (i < 0) return null;
  const cx = i % W.nx, cy = Math.floor(i / W.nx);
  let best = -1, bd = Infinity;
  for (let dy = -r; dy <= r; dy += 1) for (let dx = -r; dx <= r; dx += 1) {
    const x1 = cx + dx, y1 = cy + dy; if (x1 < 0 || y1 < 0 || x1 >= W.nx || y1 >= W.ny) continue;
    const j = y1 * W.nx + x1, d = dx * dx + dy * dy;
    if (passable(W.cell[j]) && isFinite(W.dist[j]) && d < bd) { bd = d; best = j; }
  }
  return best < 0 ? null : center(W, best);
}

/** 가장 가까운 걸을 칸 가운데(반지름 r 칸) — 없으면 null. 주인공을 처음 세울 때 */
export function openNear(W: Walk, x: number, y: number, r = 40): { x: number; y: number } | null { const i = nearestOpen(W, cellAt(W, x, y), r); return i < 0 ? null : center(W, i); }
