// 주인공 무기 갈아 끼우기 — 2026-12-09 사용자: "캐릭터에 무기를 갈아꼈는데 변경안되는 현상 애니메이션 포함 수정 진행"
//   받은 도트 주인공 여섯은 무기를 그림 안에 들고 있다(기사 · 종자 · 닌자 · 무사 = 검, 방패수 = 창, 궁수 = 활).
//   제 무기 시트는 그대로 두고(바이트 같음), 나머지 세 무기는
//     1) 대기 · 걷기 칸에서 제 무기를 지우고(무기에만 있는 색에서 번져 나가며 · 그 둘레 외곽선까지, 몸에 붙은 자리는 외곽선으로 메움)
//     2) 앞손(손 색 덩어리 중 가장 앞)에 새 무기를 몸 뒤로 쥐여 준다 — 손은 몸 층이라 무기 위에 남는다.
//     3) 공격 8칸은 대기 0칸 몸에서 앞손을 떼어 무기와 함께 움직인다 — 검 휘두르기 · 창 찌르기 · 활 당겨 쏘기 · 지팡이 들어 내뻗기.
//        맞는 칸은 제 무기 공격처럼 4칸째(0부터 3 · 4).
//   무기 그림은 받은 원본에서 오린다(검 = 기사 칼, 창 = 방패수 창, 활 = 궁수 활) — 지팡이만 같은 점 크기로 직접 그렸다(1px 검은 외곽선 · 3 × 3 보석).
//   색 입히기(recolor · gold)는 몸 층만 — 낀 무기 색은 캐릭터 색을 따라가지 않는다.

export const KINDS = ["sword", "spear", "bow", "staff"];
/** 받은 그림이 원래 든 무기 — 이 무기 시트는 예전 그대로 쓴다 */
export const NATIVE = { knight: "sword", esquire: "sword", ninja: "sword", samurai: "sword", valkyrie: "spear", ranger: "bow" };

const rgb = (s) => s.split(",").map(Number);
/** 무기 지우기 — seed: 무기에만 있는 색(여기서 번지기 시작) · flood: 무기를 따라 같이 번지는 색 · out: 지운 자리를 메울 몸 외곽선 색
 *  grip: 앞손 색(가장 앞 덩어리 가운데 = 무기 쥘 자리) · gripMinRow: 그 줄(발 줄 기준 위로) 아래에서만 찾는다(얼굴 살색과 섞이지 않게) */
export const ERASE = {
//  touch: 손 덩어리가 지운 무기에 닿아야 손으로 친다(기사 흰 장갑 = 방패 흰 빛, 종자 손 = 얼굴 살색과 같은 색이라)
  knight: { seed: ["255,255,235", "169,186,242"], flood: ["255,206,21"], out: "0,0,0", grip: ["255,255,255"], gripRows: 9, touch: true },
  esquire: { seed: ["255,255,235"], flood: ["255,206,21"], out: "25,14,14", grip: ["240,184,104"], gripRows: 8, touch: true },
  ninja: { seed: ["212,212,212"], flood: [], out: "0,0,0", grip: ["204,190,180"], gripRows: 10 },
  samurai: { seed: ["166,0,0"], flood: ["72,62,62", "47,40,40", "22,18,18", "229,229,229", "203,203,194"], out: "25,14,14", grip: ["124,84,12"], gripRows: 9 },
  // 방패수 창은 자루 회색이 투구 뿔과 같고 창끝 흰색이 눈과 같아 색으로 못 가른다 — 원본 시트에 따로 그린 창(match 칸)을 칸마다 맞춰 지운다
  valkyrie: { seed: [], flood: [], match: [[0, 4], [3, 3], [3, 5], [5, 4], [5, 5]], out: "25,14,14", grip: ["255,255,235"], gripRows: 10, touch: true },
  ranger: { seed: ["153,115,33"], flood: [], out: "25,14,14", grip: ["204,190,180"], gripRows: 10 },
};

const key = (d, i) => `${d[i]},${d[i + 1]},${d[i + 2]}`;
const BLACK = new Set(["0,0,0", "25,14,14"]);

/** 칸 그림(1px raw)에서 제 무기를 지운다 → { img, removed:Set(index) } */
/** 같은 그림 찾기 본 — 받은 시트에 따로 그린 무기들(weaponArt 가 채운다) */
const TEMPL = {};
/** 본 하나를 칸에 대 보며 색이 똑같은 칸 수가 가장 많은 자리 → 그 칸들 */
function bestMatch(img, t) {
  const { w, h, data: d } = img, pts = [...t.px].map(([k, c]) => [...k.split(",").map(Number), c]);
  let best = 0, at = null;
  for (let oy = -t.h + 4; oy < h - 3; oy += 1) for (let ox = -t.w + 4; ox < w - 3; ox += 1) {
    let sc = 0;
    for (const [x, y, c] of pts) { const X = ox + x, Y = oy + y; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const i = (Y * w + X) * 4; if (d[i + 3] && d[i] === c[0] && d[i + 1] === c[1] && d[i + 2] === c[2]) sc += 1; }
    if (sc > best) { best = sc; at = [ox, oy]; }
  }
  if (!at || best < Math.max(12, pts.length * 0.35)) return null;
  const set = new Set();
  for (const [x, y, c] of pts) { const X = at[0] + x, Y = at[1] + y; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const i = (Y * w + X) * 4; if (d[i + 3] && d[i] === c[0] && d[i + 1] === c[1] && d[i + 2] === c[2]) set.add(Y * w + X); }
  return { set, score: best / pts.length };
}
export function eraseWeapon(heroId, img) {
  const cfg = ERASE[heroId], { w, h } = img, d = img.data;
  if (cfg.match) {
    let best = null;
    for (const t of TEMPL[heroId] ?? []) { const m = bestMatch(img, t); if (m && (!best || m.set.size > best.set.size)) best = m; }
    return eraseSet(img, best ? best.set : new Set(), cfg.out);
  }
  const seed = new Set(cfg.seed), flood = new Set([...cfg.seed, ...cfg.flood]);
  const core = new Set(), stack = [];
  for (let p = 0; p < w * h; p += 1) if (d[p * 4 + 3] && seed.has(key(d, p * 4))) { core.add(p); stack.push(p); }
  while (stack.length) {
    const p = stack.pop(), x = p % w, y = (p / w) | 0;
    for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) {   // 대각선 자루(계단 모양)까지 — 8방향
      const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
      const q = Y * w + X; if (core.has(q) || !d[q * 4 + 3] || !flood.has(key(d, q * 4))) continue;
      core.add(q); stack.push(q);
    }
  }
  return eraseSet(img, core, cfg.out);
}
/** 칸 묶음(core)과 그 둘레 검은 외곽선(8방향)을 지우고 몸에 닿은 자리를 메운다 → { img, removed } */
export function eraseSet(img, core, out) {
  const { w, h } = img, d = Buffer.from(img.data), ring = new Set();
  for (const p of core) { const x = p % w, y = (p / w) | 0; for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const q = Y * w + X; if (!core.has(q) && d[q * 4 + 3] && BLACK.has(key(d, q * 4))) ring.add(q); } }
  const removed = new Set([...core, ...ring]);
  for (const p of removed) d[p * 4 + 3] = 0;
  repair(d, w, h, removed, rgb(out));
  return { img: { data: d, w, h }, removed };
}
/** 앞손을 몸에서 떼어 낸다 → { body, hand: [[x,y,r,g,b]] } */
export function liftHand(heroId, img, grip) {
  const d = img.data, w = img.w, hand = grip.comp.map((p) => [p % w, (p / w) | 0, d[p * 4], d[p * 4 + 1], d[p * 4 + 2]]);
  return { body: eraseSet(img, new Set(grip.comp), ERASE[heroId].out).img, hand };
}
/** 지운 칸 메우기 — 몸 칸(외곽선 아닌)에 둘러싸이면(3방향 이상) 이웃 색으로, 닿기만 하면 외곽선으로 */
function repair(d, w, h, holes, out) {
  const solid = (X, Y) => X >= 0 && Y >= 0 && X < w && Y < h && d[(Y * w + X) * 4 + 3] && !BLACK.has(key(d, (Y * w + X) * 4));
  for (let pass = 0; pass < 2; pass += 1) {
    const set = [];
    for (const p of holes) {
      if (d[p * 4 + 3]) continue;
      const x = p % w, y = (p / w) | 0, nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => solid(x + dx, y + dy));
      if (nb.length >= 3) { const cnt = new Map(); for (const [dx, dy] of nb) { const k = key(d, ((y + dy) * w + x + dx) * 4); cnt.set(k, (cnt.get(k) || 0) + 1); } set.push([p, rgb([...cnt.entries()].sort((a, b) => b[1] - a[1])[0][0])]); }
      else if (nb.length && pass === 1) set.push([p, out]);
    }
    for (const [p, c] of set) { d[p * 4] = c[0]; d[p * 4 + 1] = c[1]; d[p * 4 + 2] = c[2]; d[p * 4 + 3] = 255; }
  }
}

/** 앞손 — 손 색 덩어리 중 가장 앞(오른쪽). { x, y, px:[[x,y,r,g,b]] } 또는 null */
export function findGrip(heroId, img, footRow, removed) {
  const cfg = ERASE[heroId], { w, h, data: d } = img, cols = new Set(cfg.grip), seen = new Set();
  const touches = (comp) => !cfg.touch || comp.some((q) => { const x = q % w, y = (q / w) | 0; for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) if (removed?.has((y + dy) * w + x + dx)) return true; return false; });
  let best = null;
  for (let p = 0; p < w * h; p += 1) {
    const y0 = (p / w) | 0; if (y0 < footRow - cfg.gripRows || seen.has(p) || !d[p * 4 + 3] || !cols.has(key(d, p * 4))) continue;
    const comp = [], st = [p]; seen.add(p);
    while (st.length) { const q = st.pop(), x = q % w, y = (q / w) | 0; comp.push(q); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const r = Y * w + X; if (!seen.has(r) && d[r * 4 + 3] && cols.has(key(d, r * 4)) && Y >= footRow - cfg.gripRows) { seen.add(r); st.push(r); } } }
    const mx = Math.max(...comp.map((q) => q % w));
    if (touches(comp) && (!best || mx > best.mx)) best = { mx, comp };
  }
  if (!best) return null;
  const xs = best.comp.map((q) => q % w), ys = best.comp.map((q) => (q / w) | 0);
  return { x: Math.round((Math.min(...xs) + Math.max(...xs)) / 2), y: Math.round((Math.min(...ys) + Math.max(...ys)) / 2), comp: best.comp };
}

/* ───────────── 무기 그림 ───────────── */
// 그림 한 장 = { w, h, px: Map("x,y" → [r,g,b]), gx, gy(쥘 자리) }
const flipX = (s) => ({ ...s, px: new Map([...s.px].map(([k, c]) => { const [x, y] = k.split(",").map(Number); return [`${s.w - 1 - x},${y}`, c]; })), gx: s.w - 1 - s.gx });
const flipY = (s) => ({ ...s, px: new Map([...s.px].map(([k, c]) => { const [x, y] = k.split(",").map(Number); return [`${x},${s.h - 1 - y}`, c]; })), gy: s.h - 1 - s.gy });
/** 시계 방향 90° — 위를 향한 그림이 앞(오른쪽)을 향한다 */
const rot90 = (s) => ({ ...s, w: s.h, h: s.w, px: new Map([...s.px].map(([k, c]) => { const [x, y] = k.split(",").map(Number); return [`${s.h - 1 - y},${x}`, c]; })), gx: s.h - 1 - s.gy, gy: s.gx });
function norm(s) { let minx = 1e9, miny = 1e9, maxx = -1e9, maxy = -1e9; for (const k of s.px.keys()) { const [x, y] = k.split(",").map(Number); minx = Math.min(minx, x); miny = Math.min(miny, y); maxx = Math.max(maxx, x); maxy = Math.max(maxy, y); } const px = new Map([...s.px].map(([k, c]) => { const [x, y] = k.split(",").map(Number); return [`${x - minx},${y - miny}`, c]; })); return { w: maxx - minx + 1, h: maxy - miny + 1, px, gx: s.gx - minx, gy: s.gy - miny }; }
function outline(px, col = [0, 0, 0]) { const add = []; for (const k of px.keys()) { const [x, y] = k.split(",").map(Number); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = `${x + dx},${y + dy}`; if (!px.has(q)) add.push(q); } } for (const q of add) px.set(q, col); }

/** 칸에서 지운 무기 = 그 칸의 무기 그림. 쥘 자리 = 그 칸의 앞손 */
function weaponFromFrame(heroId, fr, at) {
  const { removed } = eraseWeapon(heroId, fr.img), g = at ? { x: at[0], y: at[1] } : findGrip(heroId, fr.img, fr.fy, removed), d = fr.img.data, w = fr.img.w, px = new Map();
  if (!g) throw new Error(`${heroId}: 무기 칸에서 쥘 자리를 못 찾음`);
  for (const p of removed) { const i = p * 4; px.set(`${p % w},${(p / w) | 0}`, [d[i], d[i + 1], d[i + 2]]); }
  return norm({ px, gx: g.x, gy: g.y });
}
/** 시트 칸 하나의 알파 덩어리들(8방향) — 왼쪽부터 */
function blobs(img) {
  const { w, h, data: d } = img, seen = new Set(), out = [];
  for (let p = 0; p < w * h; p += 1) {
    if (seen.has(p) || !d[p * 4 + 3]) continue;
    const px = new Map(), st = [p]; seen.add(p);
    while (st.length) { const q = st.pop(), x = q % w, y = (q / w) | 0; px.set(`${x},${y}`, [d[q * 4], d[q * 4 + 1], d[q * 4 + 2]]); for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const r = Y * w + X; if (!seen.has(r) && d[r * 4 + 3]) { seen.add(r); st.push(r); } } }
    out.push({ ...norm({ px, gx: 0, gy: 0 }), minx: Math.min(...[...px.keys()].map((k) => +k.split(",")[0])) });
  }
  return out.sort((a, b) => a.minx - b.minx);
}
/** 수평 창끝이 왼쪽인가 — 밝은(창끝) 칸 무게 중심이 가운데보다 왼쪽 */
function tipLeft(s) { const xs = [...s.px].filter(([, c]) => c[0] > 200 && c[1] > 200).map(([k]) => +k.split(",")[0]); return xs.length && xs.reduce((a, b) => a + b, 0) / xs.length < s.w / 2; }
/** 활 쥘 자리 — 가운데 줄 앞(오른쪽) 끝 활대 한 칸 안 = 줌통 */
function bowGrip(s) { const y = Math.floor(s.h / 2); let x = -1; for (let i = 0; i < s.w; i += 1) if (s.px.has(`${i},${y}`)) x = i; return { ...s, gx: Math.max(0, x - 1), gy: y }; }

/** 지팡이 — 받은 묶음에 없어 같은 점 크기로 그렸다. 위 = 보석, 아래 = 자루. 1px 검은 외곽선 */
const STAFF_COL = { H: [235, 225, 255], G: [150, 110, 240], D: [92, 60, 180], W: [153, 115, 33], S: [255, 206, 21] };
function staffUp() {
  const px = new Map(), put = (x, y, c) => px.set(`${x},${y}`, STAFF_COL[c]);
  [[1, 0, "H"], [2, 0, "G"], [0, 1, "H"], [1, 1, "G"], [2, 1, "G"], [0, 2, "G"], [1, 2, "G"], [2, 2, "D"], [1, 3, "D"]].forEach(([x, y, c]) => put(x, y, c));
  for (let y = 4; y < 17; y += 1) put(1, y, y === 7 || y === 12 ? "S" : "W");
  outline(px);
  return norm({ px, gx: 1, gy: 12 });
}
function staffDiag() {
  const px = new Map(), put = (x, y, c) => px.set(`${x},${y}`, STAFF_COL[c]);
  for (let i = 0; i < 12; i += 1) put(i, 15 - i, i === 3 || i === 8 ? "S" : "W");
  [[0, 0, "H"], [1, 0, "G"], [2, 0, "G"], [0, 1, "G"], [1, 1, "G"], [2, 1, "D"], [1, 2, "D"]].forEach(([x, y, c]) => put(11 + x, 1 + y, c));
  outline(px);
  return norm({ px, gx: 3, gy: 12 });
}
/** 마력 빛 — 보석 둘레 한 겹(작게) · 두 겹(크게). 보석 가운데(cx, cy) 기준 */
export function glow(cx, cy, big) {
  const px = new Map(), r = big ? 3 : 2;
  for (let y = -r; y <= r; y += 1) for (let x = -r; x <= r; x += 1) { const d = Math.abs(x) + Math.abs(y); if (d === r || (big && d === r - 1 && (x === 0 || y === 0))) px.set(`${cx + x},${cy + y}`, d === r ? [190, 160, 255] : [245, 235, 255]); }
  return px;
}

/** 무기 그림 묶음 — up(세움) · back(뒤 위로 젖힘) · diag(앞 위 45°) · fwd(앞 수평) · down(앞 아래 45°) · 활은 up(세움) · aim(화살 먹임) */
export function weaponArt(frame) {
  // 같은 그림 찾기 본 — match 칸의 알파 덩어리 중 길쭉한 것(망토 조각은 뺀다)
  for (const [id, cfg] of Object.entries(ERASE)) if (cfg.match) TEMPL[id] = cfg.match.flatMap((f) => blobs(frame(id, f).img)).filter((b) => Math.max(b.w, b.h) >= 12 && Math.min(b.w, b.h) <= 7);
  // 기사 공격 칸은 장갑이 칼날과 같은 크림색이라 오리면 장갑이 딸려 온다 — 45° 칸(24)은 쥘 자리를 장갑 자리로 정하고(손 층이 덮는다), 수평은 세운 칼을 90° 돌린다
  const sword = { up: weaponFromFrame("knight", frame("knight", 0)), diag: weaponFromFrame("knight", frame("knight", 24), [12, 11]) };
  sword.fwd = rot90(sword.up);
  sword.back = flipX(sword.diag); sword.down = flipY(sword.diag);
  // 창 — 따로 그린 창 중 가장 곧게 선 것 · 가장 긴 수평. 쥘 자리 = 자루 아래에서 1/3(세움) · 뒤에서 2/5(수평 — 공격 칸 오른쪽 끝에 창끝이 덜 잘리게)
  const sp = TEMPL.valkyrie, upS = sp.filter((b) => b.w <= 5).sort((a, b) => b.h - a.h)[0], fwS = sp.filter((b) => b.h <= 5).sort((a, b) => b.w - a.w)[0];
  const spear = { up: { ...upS, gx: Math.floor(upS.w / 2), gy: Math.round(upS.h * 0.66) }, fwd: { ...fwS, gx: Math.round(fwS.w * 0.4), gy: Math.floor(fwS.h / 2) } };
  if (tipLeft(spear.fwd)) spear.fwd = { ...flipX(spear.fwd), gx: Math.round(spear.fwd.w * 0.4) };
  const bows = blobs(frame("ranger", [6, 2]).img);
  // 화살 먹인 활은 화살촉이 활대 앞으로 나와 있어 가운데 줄 앞끝이 화살촉 — 줌통은 그보다 3칸 뒤
  const aim = bowGrip(bows[0]);
  // 들 때는 시위 쪽을 손에 — 활이 손 앞으로 나와 몸 뒤에 깔아도 보인다. 당길 때는 줌통을 쥐고 몸 앞으로
  const up = bowGrip(bows[bows.length - 1]), upX = Math.min(...[...up.px.keys()].filter((k) => +k.split(",")[1] === up.gy).map((k) => +k.split(",")[0]));
  const bow = { up: { ...up, gx: upX }, aim: { ...aim, gx: aim.gx - 3, front: true } };
  const gemOf = (a) => { const g = [...a.px].filter(([, c]) => c === STAFF_COL.G || c === STAFF_COL.H || c === STAFF_COL.D).map(([k]) => k.split(",").map(Number)); return { ...a, gem: [Math.round(g.reduce((t, [x]) => t + x, 0) / g.length), Math.round(g.reduce((t, [, y]) => t + y, 0) / g.length)] }; };
  const staff = { up: gemOf(staffUp()), diag: gemOf(staffDiag()) };
  return { sword, spear, bow, staff };
}

/* ───────────── 공격 8칸 — 무기마다 [그림 이름, 손 dx, 손 dy, 빛] ───────────── */
// 맞는 칸 = 3 · 4(제 무기 공격과 같은 때). 손은 대기 0칸 앞손 자리 기준(원본 px)
export const SWING = {
  sword: [["up", 0, 0], ["back", -1, -2], ["back", -2, -3], ["diag", 2, -2], ["fwd", 3, 0], ["fwd", 3, 0], ["diag", 1, -1], ["up", 0, 0]],
  spear: [["up", 0, 0], ["fwd", -2, -1], ["fwd", -3, -1], ["fwd", 2, -1], ["fwd", 4, -1], ["fwd", 4, -1], ["fwd", 1, -1], ["up", 0, 0]],
  bow: [["up", 0, 0], ["up", 2, -2], ["aim", 2, -2], ["aim", 2, -2], ["up", 3, -2], ["up", 3, -2], ["up", 1, -1], ["up", 0, 0]],
  staff: [["up", 0, 0], ["up", 0, -2], ["up", 0, -3, 1], ["diag", 2, -3, 1], ["diag", 3, -2, 2], ["diag", 3, -2, 1], ["up", 1, -1], ["up", 0, 0]],
};
/** 몸 앞에 드는 무기 — 활은 몸 앞(손 아래), 나머지는 몸 뒤 */
export const FRONT = {};   // 그림마다 front: true 면 몸 앞(활 당김)
/** 들고 서 있을 때 그림 */
export const CARRY = { sword: "up", spear: "up", bow: "up", staff: "up" };

/** 칸 그림 합치기 → { back, body, front, hand } 네 층(같은 크기, 아래부터 차례로 깐다). 색 입히기는 body · hand 만.
 *  grip = 몸 칸 좌표의 쥘 자리, hand = 손 칸들 [[x,y,r,g,b]](이미 옮긴 자리). 무기는 FRONT 면 front, 아니면 back */
export const PAD = { l: 8, r: 18, t: 14 };
export function compose(body, art, grip, hand, glowLevel, front) {
  const W = body.w + PAD.l + PAD.r, H = body.h + PAD.t, L = { back: Buffer.alloc(W * H * 4), body: Buffer.alloc(W * H * 4), front: Buffer.alloc(W * H * 4), hand: Buffer.alloc(W * H * 4) };
  const put = (buf, x, y, c) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 4; buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2]; buf[i + 3] = 255; };
  const wb = front || art.front ? L.front : L.back, ox = grip.x + PAD.l - art.gx, oy = grip.y + PAD.t - art.gy;
  for (const [k, c] of art.px) { const [x, y] = k.split(",").map(Number); put(wb, ox + x, oy + y, c); }
  if (glowLevel && art.gem) for (const [k, c] of glow(ox + art.gem[0], oy + art.gem[1], glowLevel > 1)) { const [x, y] = k.split(",").map(Number); const i = (y * W + x) * 4; if (x >= 0 && y >= 0 && x < W && y < H && !wb[i + 3]) put(wb, x, y, c); }
  for (let y = 0; y < body.h; y += 1) for (let x = 0; x < body.w; x += 1) { const i = (y * body.w + x) * 4; if (body.data[i + 3]) put(L.body, x + PAD.l, y + PAD.t, [body.data[i], body.data[i + 1], body.data[i + 2]]); }
  if (hand) {
    const hp = new Map(hand.map(([x, y, r, g, b]) => [`${x},${y}`, [r, g, b]]));
    for (const k of hp.keys()) { const [x, y] = k.split(",").map(Number); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!hp.has(`${x + dx},${y + dy}`)) put(L.hand, x + dx + PAD.l, y + dy + PAD.t, [0, 0, 0]); }
    for (const [k, c] of hp) { const [x, y] = k.split(",").map(Number); put(L.hand, x + PAD.l, y + PAD.t, c); }
  }
  return Object.fromEntries(Object.entries(L).map(([k, d]) => [k, { data: d, w: W, h: H }]));
}

/** 몸 뒤에 깐 무기 중 몸에 가려지는 비율 — grip 은 몸 칸 좌표 */
export function hiddenFrac(body, art, grip) {
  const ox = grip.x - art.gx, oy = grip.y - art.gy; let n = 0, hid = 0;
  for (const k of art.px.keys()) {
    const [x, y] = k.split(",").map(Number), X = ox + x, Y = oy + y; n += 1;
    if (X >= 0 && Y >= 0 && X < body.w && Y < body.h && body.data[(Y * body.w + X) * 4 + 3]) hid += 1;
  }
  return n ? hid / n : 0;
}
