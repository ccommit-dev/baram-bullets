// 위에서 보는 사냥터 — 그림 전용 시뮬레이션 (2026-12-11, 사용자: "사냥터 기준으로 반영 시작" — A안 탑뷰 난전)
//   전투 계산(체력 · 피해 · 웨이브 · 보상)은 TitansGame 그대로다. 여기는 그 상태를 받아 "어디서 누가 움직이는지"만 정한다.
//   · 몬스터 무리: 한 만남(앞 몬스터 + 무리)을 여러 마리로 그려 사방 가장자리에서 들어오게 하고, 남은 체력 비율만큼만 살려 둔다
//   · 주인공: 자동이면 무리 쪽으로 다가가고, 스틱을 쥐면 스틱대로(360°). 동료는 주인공 둘레를 돌며 따라온다
//   · 집중: 스틱으로 움직인 시간만큼 차오르는 0~1 — 피해 배율은 TitansGame 이 FOCUS_MAX 로 곱한다(탭은 채우지 않는다)
// DOM 없이 돌아서 노드에서 그대로 검사할 수 있다.

export type Dir = "down" | "up" | "left" | "right";
export const DIR_INDEX: Record<Dir, number> = { down: 0, up: 1, left: 2, right: 3 };
export const dirOf = (dx: number, dy: number): Dir => (Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up");

/** 스틱 반지름(CSS px) — 손가락이 이보다 멀어지면 받침이 따라온다 */
export const STICK_R = 46;
/** 손을 떼고 이만큼 지나면 자동으로 돌아간다(ms) */
export const AUTO_RETURN_MS = 5000;
/** 수동 집중 최대 피해 배율(+30%, 가안) — 스틱으로 움직인 시간만 채운다. 전투력(powerParts) · 방치 · 오프라인 보상에는 넣지 않는다 */
export const FOCUS_MAX = 0.3;
/** 집중이 다 차는 데 걸리는 움직인 시간(초) */
export const FOCUS_FILL_SEC = 4;

export type Rect = { x0: number; x1: number; y0: number; y1: number };
export type Role = "melee" | "ranged" | "tank" | "healer";
export type El = string;

export type Mon = {
  id: number; key: string; x: number; y: number; sp: number; ph: number; dir: Dir; boss: boolean;
  /** 쓰러지기 시작한 시각(초) — 0.45초 동안 사라진다 */
  dead: number | null; hitT: number; enc: number;
};
export type Actor = { x: number; y: number; dir: Dir; moving: boolean; ph: number; atkT: number; atkDir: Dir; hurtT: number };
export type Ally = Actor & { id: string; key: string; role: Role; el: El; a: number };
export type Proj = { x: number; y: number; tx: number; ty: number; sp: number; el: El; target: number | null };
export type Fx = { f: string; x: number; y: number; w: number; t0: number; dur: number };
export type Num = { x: number; y: number; text: string; kind: "n" | "c" | "s" | "big" | "hurt"; t0: number; mon: number | null; total: number; label?: string };
export type Ring = { x: number; y: number; t0: number; rgb: string; big: boolean };
export type Mark = { x: number; y: number; side: number; t0: number };
export type Spark = { x: number; y: number; vx: number; vy: number; t0: number; rgb: string };

export type Stick = { p0: { x: number; y: number }; base: { x: number; y: number }; knob: { x: number; y: number }; t0: number; active: boolean; upT: number };

export type Sim = {
  t: number; nid: number; enc: number; rect: Rect;
  hero: Actor; allies: Ally[]; mons: Mon[];
  projs: Proj[]; fx: Fx[]; nums: Num[]; rings: Ring[]; marks: Mark[]; sparks: Spark[];
  stick: Stick | null; manual: boolean; focus: number;
  /** 실제 시계(초) — 자동 복귀 5초는 사람이 느끼는 시간이라 프레임이 늦어도 늦어지지 않게 이걸로 잰다(그리는 쪽이 프레임마다 넣는다) */
  wall: number; lastTouch: number;
  /** 자동 이동이 멈춰 있을 자리(무리가 없을 때 가운데로 돌아간다) */
  home: { x: number; y: number };
  lowFx: boolean;
  rnd: () => number;
};

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const actor = (x: number, y: number): Actor => ({ x, y, dir: "down", moving: false, ph: 0, atkT: -9, atkDir: "down", hurtT: -9 });

export function makeSim(rect: Rect, seed = 1): Sim {
  let s = seed >>> 0 || 1;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const home = { x: (rect.x0 + rect.x1) / 2, y: rect.y0 + (rect.y1 - rect.y0) * 0.6 };
  return { t: 0, nid: 1, enc: 0, rect, hero: actor(home.x, home.y), allies: [], mons: [], projs: [], fx: [], nums: [], rings: [], marks: [], sparks: [], stick: null, manual: false, focus: 0, wall: 0, lastTouch: -99, home, lowFx: false, rnd };
}

/** 화면 크기가 바뀌면 놀이 칸을 옮기고 안에 있던 것들을 같은 비율 자리로 */
export function setRect(S: Sim, r: Rect) {
  const o = S.rect, sx = (r.x1 - r.x0) / Math.max(1, o.x1 - o.x0), sy = (r.y1 - r.y0) / Math.max(1, o.y1 - o.y0);
  const map = (p: { x: number; y: number }) => { p.x = r.x0 + (p.x - o.x0) * sx; p.y = r.y0 + (p.y - o.y0) * sy; };
  map(S.hero); for (const a of S.allies) map(a); for (const m of S.mons) map(m);
  S.rect = r; S.home = { x: (r.x0 + r.x1) / 2, y: r.y0 + (r.y1 - r.y0) * 0.6 };
}

/** 출전 동료 — 바뀐 것만 넣고 빼서 자리가 튀지 않게 */
export function setAllies(S: Sim, list: { id: string; key: string; role: Role; el: El }[]) {
  const keep = new Map(S.allies.map((a) => [a.id, a]));
  S.allies = list.map((d, i) => {
    const old = keep.get(d.id);
    if (old) return Object.assign(old, { key: d.key, role: d.role, el: d.el });
    const a = (i / Math.max(1, list.length)) * Math.PI * 2;
    return { ...actor(S.hero.x + Math.cos(a) * 50, S.hero.y + Math.sin(a) * 40), id: d.id, key: d.key, role: d.role, el: d.el, a };
  });
}

const alive = (S: Sim) => S.mons.filter((m) => m.dead === null);

/** 새 만남 — 무리를 사방 가장자리에서 들여보낸다. keys 는 그릴 그림 이름(앞 몬스터 먼저), n 마리를 돌려 가며 */
export function spawnEncounter(S: Sim, keys: string[], n: number, boss: boolean) {
  S.enc += 1;
  for (const m of S.mons) if (m.dead === null) m.dead = S.t;
  const r = S.rect, w = r.x1 - r.x0, h = r.y1 - r.y0;
  if (boss) {
    // 대장은 위쪽 가장자리에서 걸어 내려온다
    const x = clamp(S.hero.x, r.x0 + w * 0.25, r.x1 - w * 0.25);
    S.mons.push({ id: S.nid++, key: keys[0], x, y: r.y0 + 6, sp: 34, ph: 0, dir: "down", boss: true, dead: null, hitT: -9, enc: S.enc });
    S.marks.push({ x, y: r.y0 - 8, side: 0, t0: S.t });
    return;
  }
  const side0 = Math.floor(S.rnd() * 4);
  for (let i = 0; i < n; i += 1) {
    const side = (side0 + i) % 4, u = 0.12 + S.rnd() * 0.76;
    // 가장자리 바로 안쪽 — 처음 프레임부터 보이게(만남이 1~3초라 밖에서 걸어 들어오면 다 오기 전에 끝난다)
    const x = side === 1 ? r.x1 - 4 : side === 3 ? r.x0 + 4 : r.x0 + w * u;
    const y = side === 0 ? r.y0 + 4 : side === 2 ? r.y1 - 2 : r.y0 + h * u;
    S.mons.push({ id: S.nid++, key: keys[i % keys.length], x, y, sp: 58 + S.rnd() * 26, ph: S.rnd() * 4, dir: dirOf(S.hero.x - x, S.hero.y - y), boss: false, dead: null, hitT: -9, enc: S.enc });
    if (i < 8) S.marks.push({ x: side === 1 ? r.x1 + 10 : side === 3 ? r.x0 - 10 : x, y: side === 0 ? r.y0 - 10 : side === 2 ? r.y1 + 10 : y, side, t0: S.t + i * 0.03 });
  }
}

/** 남은 체력 비율 — 살아 있는 마리 수를 ceil(n × 비율)로 맞춘다. 주인공에 가까운 것(맞고 있는 것)부터 쓰러진다 */
export function setHpFrac(S: Sim, frac: number) {
  const mine = S.mons.filter((m) => m.enc === S.enc);
  const total = mine.length, live = mine.filter((m) => m.dead === null);
  if (!total) return;
  const want = frac <= 0 ? 0 : Math.max(1, Math.ceil(total * Math.min(1, frac)));
  if (live.length <= want) return;
  live.sort((a, b) => Math.hypot(a.x - S.hero.x, a.y - S.hero.y) - Math.hypot(b.x - S.hero.x, b.y - S.hero.y));
  for (const m of live.slice(0, live.length - want)) kill(S, m);
}
export function killAll(S: Sim) { for (const m of alive(S)) kill(S, m); }

function kill(S: Sim, m: Mon) {
  m.dead = S.t;
  S.fx.push({ f: "burst-light", x: m.x, y: m.y - (m.boss ? 40 : 22), w: m.boss ? 140 : 70, t0: S.t, dur: 0.38 });
  if (!S.lowFx) for (let i = 0; i < (m.boss ? 10 : 4); i += 1) S.sparks.push({ x: m.x + (S.rnd() - 0.5) * 20, y: m.y - 16, vx: (S.rnd() - 0.5) * 70, vy: -60 - S.rnd() * 60, t0: S.t, rgb: "255,220,90" });
}

/** 맞을 몬스터 — 주인공에 가장 가까운 산 것(대장이면 대장) */
export function target(S: Sim): Mon | null {
  let best: Mon | null = null, bd = Infinity;
  for (const m of S.mons) {
    if (m.dead !== null) continue;
    const d = Math.hypot(m.x - S.hero.x, m.y - S.hero.y) - (m.boss ? 1e6 : 0);
    if (d < bd) { bd = d; best = m; }
  }
  return best;
}
function nearestTo(S: Sim, p: { x: number; y: number }, range: number): Mon | null {
  let best: Mon | null = null, bd = range;
  for (const m of S.mons) { if (m.dead !== null) continue; const d = Math.hypot(m.x - p.x, m.y - p.y) - (m.boss ? 30 : 0); if (d < bd) { bd = d; best = m; } }
  return best;
}
/** 가장 빽빽한 무리 가운데 — 자동 이동 · 스킬 명중 자리 */
export function cluster(S: Sim): { x: number; y: number; n: number } | null {
  const live = alive(S);
  let best: Mon[] | null = null;
  for (const m of live) { const nb = live.filter((o) => Math.hypot(o.x - m.x, o.y - m.y) < 70); if (!best || nb.length > best.length) best = nb; }
  if (!best) return null;
  return { x: best.reduce((s, o) => s + o.x, 0) / best.length, y: best.reduce((s, o) => s + o.y, 0) / best.length, n: best.length };
}

/** 주인공 한 방(탭 · 자동 공격 · 무기 기술) — 몬스터 쪽을 보고 베는 칸 */
export function heroAttack(S: Sim) {
  const H = S.hero, m = target(S);
  H.atkT = S.t;
  if (m) { H.atkDir = dirOf(m.x - H.x, m.y - H.y); if (!S.lowFx || S.fx.length < 6) S.fx.push({ f: "slash-default", x: (H.x + m.x) / 2, y: (H.y + m.y) / 2 - 24, w: 70, t0: S.t, dur: 0.24 }); }
  else H.atkDir = H.dir;
}

/** 동료 한 방 — 원거리 · 힐러는 탄, 근접 · 탱커는 붙어서 친다 */
export function allyAttack(S: Sim, id: string) {
  const A = S.allies.find((a) => a.id === id);
  if (!A) return;
  const m = nearestTo(S, A, 9999);
  A.atkT = S.t;
  if (!m) return;
  A.atkDir = dirOf(m.x - A.x, m.y - A.y);
  if (A.role === "ranged" || A.role === "healer") { if (S.projs.length < (S.lowFx ? 6 : 16)) S.projs.push({ x: A.x, y: A.y - 26, tx: m.x, ty: m.y - 22, sp: 420, el: A.el, target: m.id }); }
  else { A.x += (m.x - A.x) * 0.35; A.y += (m.y - A.y) * 0.35; }
}

export type HitIn = { text: string; amount: number; crit: boolean; big: boolean; skill: boolean; el: El; label?: string; ally: boolean };
/** 맞은 숫자 · 번쩍임 — 평타는 같은 몬스터에서 0.6초 안이면 숫자 하나에 더한다(게임의 합산 숫자와 같은 규칙) */
export function hit(S: Sim, h: HitIn, fmt: (v: number) => string) {
  const m = target(S);
  const x = m ? m.x : S.home.x, y = m ? m.y - (m.boss ? 86 : 54) : S.home.y - 60;
  if (m) m.hitT = S.t;
  if (h.skill || h.big) {
    const c = h.skill ? cluster(S) ?? (m ? { x: m.x, y: m.y, n: 1 } : null) : null;
    const px = c ? c.x : x, py = c ? c.y - 12 : y + 30;
    S.fx.push({ f: h.skill ? `burst-${h.el}` : "impact-crit", x: px, y: py, w: h.skill ? 120 : 84, t0: S.t, dur: 0.42 });
    if (h.skill) S.rings.push({ x: px, y: py + 14, t0: S.t, rgb: EL_RGB[h.el] ?? "255,230,160", big: true });
    S.nums.push({ x: c ? c.x : x, y: (c ? c.y - 70 : y) - 10, text: h.text, kind: h.skill ? "big" : "c", t0: S.t, mon: m?.id ?? null, total: h.amount, label: h.label });
  } else {
    if (!S.lowFx || S.fx.length < 8) S.fx.push({ f: `hit-${h.el === "blade" ? "blade" : h.el}`, x: x + (S.rnd() - 0.5) * 16, y: y + 28 + (S.rnd() - 0.5) * 12, w: 46, t0: S.t, dur: 0.22 });
    const cur = S.nums.find((n) => n.mon === (m?.id ?? null) && (n.kind === "n" || n.kind === "s") && S.t - n.t0 < 0.6);
    if (cur) { cur.total += h.amount; cur.text = fmt(cur.total); cur.t0 = S.t - 0.08; }
    else S.nums.push({ x, y, text: h.text, kind: h.ally ? "s" : "n", t0: S.t, mon: m?.id ?? null, total: h.amount, label: h.label });
  }
  const cap = S.lowFx ? 10 : 24;
  if (S.nums.length > cap) S.nums.splice(0, S.nums.length - cap);
}

/** 맞은 동료 위 피해 숫자 */
export function allyHurt(S: Sim, id: string, text: string) {
  const A = S.allies.find((a) => a.id === id) ?? null;
  const p = A ?? S.hero;
  p.hurtT = S.t;
  S.nums.push({ x: p.x, y: p.y - 58, text, kind: "hurt", t0: S.t, mon: null, total: 0 });
}

export const EL_RGB: Record<string, string> = { fire: "255,150,70", water: "120,200,255", earth: "240,190,90", wind: "120,240,200", light: "255,240,150", blade: "255,240,200", shadow: "190,140,255", ice: "170,230,255", poison: "170,240,110" };

/** 손가락 — 닿은 자리에 받침, 반지름 밖으로 끌면 받침이 따라온다 */
export function stickDown(S: Sim, x: number, y: number) {
  S.stick = { p0: { x, y }, base: { x, y }, knob: { x, y }, t0: S.t, active: true, upT: 0 };
  S.manual = true; S.lastTouch = S.wall;
}
export function stickMove(S: Sim, x: number, y: number) {
  const st = S.stick; if (!st || !st.active) return;
  const dx = x - st.base.x, dy = y - st.base.y, d = Math.hypot(dx, dy);
  if (d > STICK_R) { st.base.x = x - (dx / d) * STICK_R; st.base.y = y - (dy / d) * STICK_R; }
  st.knob = { x, y }; S.lastTouch = S.wall;
}
export function stickUp(S: Sim) { if (S.stick && S.stick.active) { S.stick.active = false; S.stick.upT = S.t; } S.lastTouch = S.wall; }
/** 스틱 기울기(-1~1) — 손을 뗐으면 0 */
export function stickVec(S: Sim): { x: number; y: number } {
  const st = S.stick; if (!st || !st.active) return { x: 0, y: 0 };
  return { x: (st.knob.x - st.base.x) / STICK_R, y: (st.knob.y - st.base.y) / STICK_R };
}
/** 자동으로 돌아가기까지 남은 초(수동일 때만, 손 떼고부터) */
export function autoLeft(S: Sim): number { return S.manual && !(S.stick?.active) ? Math.max(0, AUTO_RETURN_MS / 1000 - (S.wall - S.lastTouch)) : 0; }

const HERO_AUTO_SP = 70, HERO_MAN_SP = 100;

export function step(S: Sim, dt: number) {
  const t = (S.t += dt), H = S.hero, r = S.rect;
  if (S.manual && !(S.stick?.active) && S.wall - S.lastTouch > AUTO_RETURN_MS / 1000) S.manual = false;
  // 주인공 이동
  let vx = 0, vy = 0;
  const sv = stickVec(S), tilt = Math.min(1, Math.hypot(sv.x, sv.y));
  if (S.manual) { if (tilt > 0.12) { const k = HERO_MAN_SP * tilt / Math.max(1e-6, Math.hypot(sv.x, sv.y)); vx = sv.x * k; vy = sv.y * k; } }
  else {
    const c = cluster(S), goal = c ?? S.home, dx = goal.x - H.x, dy = goal.y - H.y, d = Math.hypot(dx, dy);
    if (d > (c ? 70 : 8)) { vx = (dx / d) * HERO_AUTO_SP; vy = (dy / d) * HERO_AUTO_SP; }
  }
  H.x = clamp(H.x + vx * dt, r.x0, r.x1); H.y = clamp(H.y + vy * dt, r.y0 + 20, r.y1);
  H.moving = Math.hypot(vx, vy) > 8;
  if (H.moving) { H.dir = dirOf(vx, vy); H.ph += dt * 9; }
  else if (t - H.atkT > 0.22) { const m = target(S); if (m) H.dir = dirOf(m.x - H.x, m.y - H.y); }
  // 집중 — 스틱으로 움직인 시간만 채운다
  if (S.manual && tilt > 0.3) S.focus = Math.min(1, S.focus + dt / FOCUS_FILL_SEC);
  else S.focus = Math.max(0, S.focus - dt / (S.manual ? 10 : 3));
  // 동료: 주인공 둘레를 돌며 따라온다. 근접 · 탱커는 가까운 몬스터 쪽 원을 돈다
  for (const [i, A] of S.allies.entries()) {
    A.a += dt * 0.5;
    const melee = A.role === "melee" || A.role === "tank", rx = melee ? 46 : 64, ry = melee ? 36 : 50;
    const ang = A.a + (i * Math.PI * 2) / Math.max(1, S.allies.length);
    const tx = H.x + Math.cos(ang) * rx, ty = H.y + Math.sin(ang) * ry;
    const px = A.x, py = A.y, k = Math.min(1, dt * 3.2);
    A.x += (tx - A.x) * k; A.y += (ty - A.y) * k;
    const avx = (A.x - px) / dt, avy = (A.y - py) / dt;
    A.moving = Math.hypot(avx, avy) > 16;
    if (A.moving) { A.dir = dirOf(avx, avy); A.ph += dt * 8; }
    else if (t - A.atkT > 0.22) { const m = nearestTo(S, A, 260); if (m) A.dir = dirOf(m.x - A.x, m.y - A.y); }
  }
  // 탄
  for (const p of S.projs.slice()) {
    const m = p.target != null ? S.mons.find((o) => o.id === p.target && o.dead === null) : null;
    if (m) { p.tx = m.x; p.ty = m.y - 22; }
    const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy), mv = p.sp * dt;
    if (d <= mv) { S.projs.splice(S.projs.indexOf(p), 1); if (!S.lowFx || S.fx.length < 8) S.fx.push({ f: `impact-${p.el}`, x: p.tx, y: p.ty, w: 48, t0: t, dur: 0.24 }); }
    else { p.x += (dx / d) * mv; p.y += (dy / d) * mv; }
  }
  // 몬스터: 사방에서 주인공에게 몰려든다
  const live = alive(S);
  for (const m of live) {
    const dx = H.x - m.x, dy = H.y - m.y, d = Math.hypot(dx, dy) || 1, stop = m.boss ? 74 : 46;
    let mx = 0, my = 0;
    if (d > stop) { mx = (dx / d) * m.sp; my = (dy / d) * m.sp; }
    for (const o of live) { if (o === m) continue; const ex = m.x - o.x, ey = m.y - o.y, e = Math.hypot(ex, ey), rr = m.boss || o.boss ? 60 : 30; if (e < rr && e > 0) { mx += (ex / e) * (rr - e) * 3; my += (ey / e) * (rr - e) * 3; } }
    for (const o of [H, ...S.allies]) { const rr = o === H ? 40 : 30, ex = m.x - o.x, ey = m.y - o.y, e = Math.hypot(ex, ey); if (e < rr && e > 0) { mx += (ex / e) * (rr - e) * 4; my += (ey / e) * (rr - e) * 4; } }
    m.x = clamp(m.x + mx * dt, r.x0 - 6, r.x1 + 6); m.y = clamp(m.y + my * dt, r.y0, r.y1 + 4);
    m.dir = dirOf(dx, dy); m.ph += dt * 6;
  }
  // 수명
  S.mons = S.mons.filter((m) => m.dead === null || t - m.dead < 0.45);
  S.fx = S.fx.filter((f) => t - f.t0 < f.dur);
  S.nums = S.nums.filter((n) => t - n.t0 < (n.kind === "big" ? 1.3 : n.kind === "c" ? 0.95 : 0.75));
  S.rings = S.rings.filter((g) => t - g.t0 < 0.5);
  S.marks = S.marks.filter((k) => t - k.t0 < 0.7);
  S.sparks = S.sparks.filter((s) => t - s.t0 < 0.5);
  if (S.stick && !S.stick.active && t - S.stick.upT > 0.25) S.stick = null;
}
