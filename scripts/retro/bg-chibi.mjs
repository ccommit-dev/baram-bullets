// 배경 3판 — 굵은 외곽선 2D (2026-12-08, 사용자: 동료 74명 그림(굵은 외곽선 · 납작한 색 · 그늘 한 단) "기준으로 모두 다 수정 반영").
//   구도는 산골 도트판(scenery.mjs 176×120 · terrain.mjs 160×184)과 같은 좌표를 K 배로 그린다 — 마을 주민 자리(VillageNpcs, 높이 120 기준 점 좌표)가 그대로 맞는다.
//   SVG 한 장 → sharp. 가까운 것(집 · 나무 · 울타리 · 바위)은 진한 외곽선, 먼 것(산 · 구름)은 옅은 외곽선으로 깊이를 준다.
import sharp from "sharp";
import { TERRAIN } from "./terrain.mjs";
import { SKY } from "./scenery.mjs";

export const K = 4, OL = "#2a1b22";
const SW = 3.6;
const hx = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const css = (c) => (typeof c === "string" ? c : `rgb(${c.map((v) => Math.max(0, Math.min(255, Math.round(v)))).join(",")})`);
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const dark = (c, k = 0.72) => c.map((v) => v * k);
let uid = 0;

/** 여러 도형을 한 덩어리로 — 바깥 외곽선만(획 먼저 → 채움 위), 아래 오른쪽 한 단 그늘(clip) */
function blob(shapes, fill, { shade = dark(fill, 0.8), line = OL, w = SW, light = null } = {}) {
  const id = `c${uid += 1}`;
  const geo = (s, extra) => (s.d ? `<path d="${s.d}" ${extra}/>` : s.r != null ? `<circle cx="${s.x}" cy="${s.y}" r="${s.r}" ${extra}/>` : s.rx != null ? `<ellipse cx="${s.x}" cy="${s.y}" rx="${s.rx}" ry="${s.ry}" ${extra}/>` : `<path d="${s.d}" ${extra}/>`);
  const off = (s, dx, dy) => (s.d ? { d: s.d, t: `translate(${dx} ${dy})` } : { ...s, x: s.x + dx, y: s.y + dy });
  const g2 = (s, extra) => (s.t ? `<g transform="${s.t}">${geo(s, extra)}</g>` : geo(s, extra));
  const size = Math.max(...shapes.map((s) => s.sz ?? s.r ?? s.rx ?? 12));
  const sh = Math.max(2, size * 0.28);
  return `<clipPath id="${id}">${shapes.map((s) => geo(s, "")).join("")}</clipPath>`
    + (line ? shapes.map((s) => geo(s, `fill="none" stroke="${css(line)}" stroke-width="${w * 2}" stroke-linejoin="round"`)).join("") : "")
    + `<g clip-path="url(#${id})">${shapes.map((s) => geo(s, `fill="${css(shade)}"`)).join("")}${shapes.map((s) => g2(off(s, -sh, -sh), `fill="${css(fill)}"`)).join("")}`
    + (light ? shapes.slice(0, 1).map((s) => g2(off(s, -sh * 1.8, -sh * 1.8), `fill="${css(light)}" opacity=".55" transform-origin="${s.x ?? 0} ${s.y ?? 0}"`)).join("") : "")
    + `</g>`;
}
/** 외곽선 있는 납작한 도형 하나 */
const shape = (d, fill, w = SW, line = OL) => `<path d="${d}" fill="${css(fill)}" stroke="${css(line)}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;

/** 나무 — 둥근 · 소나무 · 단풍 · 앙상 · 버들 */
function tree(x, y, kind, s, p) {
  const leaf = p.leaf.map((c) => c), wood = p.wood;
  const trunk = shape(`M${x - 5 * s},${y} L${x - 4 * s},${y - 26 * s} L${x + 4 * s},${y - 26 * s} L${x + 5 * s},${y} Z`, wood[2]);
  if (kind === "pine") {
    const tiers = [0, 1, 2].map((k) => { const w = (26 - k * 6) * s, top = y - (28 + k * 18) * s, bot = y - (6 + k * 18) * s; return { d: `M${x - w},${bot} Q${x},${bot + 6 * s} ${x + w},${bot} L${x + 3 * s},${top} Q${x},${top - 5 * s} ${x - 3 * s},${top} Z` }; });
    return trunk + blob(tiers, leaf[2], { shade: leaf[1] });
  }
  if (kind === "bare") return trunk + `<path d="M${x},${y - 22 * s} L${x - 16 * s},${y - 44 * s} M${x},${y - 26 * s} L${x + 14 * s},${y - 48 * s} M${x - 8 * s},${y - 34 * s} L${x - 20 * s},${y - 36 * s} M${x + 8 * s},${y - 38 * s} L${x + 22 * s},${y - 40 * s}" stroke="${OL}" stroke-width="${7 * s + 3}" stroke-linecap="round" fill="none"/><path d="M${x},${y - 22 * s} L${x - 16 * s},${y - 44 * s} M${x},${y - 26 * s} L${x + 14 * s},${y - 48 * s} M${x - 8 * s},${y - 34 * s} L${x - 20 * s},${y - 36 * s} M${x + 8 * s},${y - 38 * s} L${x + 22 * s},${y - 40 * s}" stroke="${css(wood[1])}" stroke-width="${7 * s - 3}" stroke-linecap="round" fill="none"/>`;
  const col = kind === "maple" ? hx("#e0843a") : leaf[2], sh = kind === "maple" ? hx("#b85a2a") : leaf[1];
  const r = 15 * s;
  const crown = kind === "willow"
    ? [{ x, y: y - 40 * s, rx: r * 1.4, ry: r }, { x: x - r * 0.9, y: y - 26 * s, rx: r * 0.6, ry: r * 1.1 }, { x: x + r * 0.9, y: y - 26 * s, rx: r * 0.6, ry: r * 1.1 }]
    : [{ x, y: y - 44 * s, r }, { x: x - r * 0.85, y: y - 34 * s, r: r * 0.85 }, { x: x + r * 0.9, y: y - 33 * s, r: r * 0.8 }, { x: x + r * 0.1, y: y - 28 * s, r: r * 0.8 }];
  return trunk + blob(crown, col, { shade: sh });
}
const bush = (x, y, s, p) => blob([{ x: x - 16 * s, y, r: 14 * s }, { x: x + 16 * s, y, r: 14 * s }, { x, y: y - 8 * s, r: 18 * s }], p.leaf[2], { shade: p.leaf[1] });
const rock = (x, y, r, st) => blob([{ x, y, rx: r, ry: r * 0.72 }], st[2], { shade: st[1] }) + `<path d="M${x - r * 0.45},${y - r * 0.28} Q${x - r * 0.1},${y - r * 0.55} ${x + r * 0.3},${y - r * 0.4}" stroke="${css(st[3])}" stroke-width="${Math.max(2, r * 0.14)}" fill="none" stroke-linecap="round"/>`;
function fence(x0, x1, y, wood) {
  let out = `<path d="M${x0},${y - 22} L${x1},${y - 22} M${x0},${y - 10} L${x1},${y - 10}" stroke="${OL}" stroke-width="12" stroke-linecap="round"/><path d="M${x0},${y - 22} L${x1},${y - 22} M${x0},${y - 10} L${x1},${y - 10}" stroke="${css(wood[2])}" stroke-width="5" stroke-linecap="round"/>`;
  for (let x = x0; x <= x1; x += 24) out += shape(`M${x - 5},${y + 4} L${x - 5},${y - 30} L${x},${y - 36} L${x + 5},${y - 30} L${x + 5},${y + 4} Z`, wood[3]);
  return out;
}
/** 둥지집 — 통나무 벽 + 둥근 억새 지붕 + 문 · 창 · 등 */
function lodge(x, y, s, p, glow) {
  const w = 68 * s, h = 44 * s, top = 60 * s, wood = p.wood;
  const thatch = hx("#d9a85a"), thatchSh = hx("#a97a3a");
  let out = shape(`M${x - w + 12},${y} L${x - w + 12},${y - h} L${x + w - 12},${y - h} L${x + w - 12},${y} Z`, wood[2]);
  for (let k = 1; k < 4; k += 1) out += `<path d="M${x - w + 14},${y - (h * k) / 4} L${x + w - 14},${y - (h * k) / 4}" stroke="${css(wood[0])}" stroke-width="2.5"/>`;
  out += shape(`M${x - 13 * s},${y} L${x - 13 * s},${y - h * 0.7} Q${x},${y - h * 0.95} ${x + 13 * s},${y - h * 0.7} L${x + 13 * s},${y} Z`, glow ? hx("#ffcf73") : wood[0]);
  if (s > 0.8) for (const i of [-w + 34, w - 52]) out += shape(`M${x + i},${y - h + 12} h18 v14 h-18 Z`, glow ? hx("#ffdf93") : hx("#c7dcd0"), 3);
  out += blob([{ d: `M${x - w - 10},${y - h + 6} Q${x - w - 4},${y - h - top} ${x},${y - h - top - 4} Q${x + w + 4},${y - h - top} ${x + w + 10},${y - h + 6} Q${x},${y - h - 8} ${x - w - 10},${y - h + 6} Z`, sz: w * 0.35 }], thatch, { shade: thatchSh });
  for (let k = 1; k < 4; k += 1) out += `<path d="M${x - w + k * 8},${y - h - k * top * 0.18} Q${x},${y - h - k * top * 0.28 - 6} ${x + w - k * 8},${y - h - k * top * 0.18}" stroke="${css(thatchSh)}" stroke-width="3" fill="none"/>`;
  out += shape(`M${x - 4},${y - h - top - 2} v-12 h8 v12 Z`, wood[1], 3);
  if (glow) out += shape(`M${x - w + 2},${y - h + 6} h10 v16 h-10 Z`, hx("#ffb84d"), 3);
  return out;
}
function wheel(x, y, r, wood) {
  let out = `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${OL}" stroke-width="${SW * 2 + 6}"/><circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${css(wood[2])}" stroke-width="6"/>`;
  for (let k = 0; k < 8; k += 1) { const a = (k * Math.PI) / 4 + 0.2; out += `<path d="M${x},${y} L${x + Math.cos(a) * r},${y + Math.sin(a) * r}" stroke="${OL}" stroke-width="7" stroke-linecap="round"/><path d="M${x},${y} L${x + Math.cos(a) * r},${y + Math.sin(a) * r}" stroke="${css(wood[k % 2 ? 1 : 3])}" stroke-width="3" stroke-linecap="round"/>`; }
  return out + `<circle cx="${x}" cy="${y}" r="7" fill="${css(wood[1])}" stroke="${OL}" stroke-width="3"/>`;
}
const cloud = (x, y, w, line) => blob([{ x, y, rx: w, ry: w * 0.42 }, { x: x - w * 0.35, y: y - w * 0.28, r: w * 0.36 }, { x: x + w * 0.25, y: y - w * 0.35, r: w * 0.44 }], hx("#fffaf0"), { shade: hx("#e6e2d6"), line, w: 2.4 });
/** x 를 따라 뽑은 점들을 매끄러운 곡선 경로로 */
function smooth(pts) { let d = `M${pts[0][0]},${pts[0][1]}`; for (let i = 1; i < pts.length; i += 1) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; d += ` Q${x0},${y0} ${(x0 + x1) / 2},${(y0 + y1) / 2}`; } const [lx, ly] = pts[pts.length - 1]; return `${d} L${lx},${ly}`; }

/** 사냥터 위쪽 — 하늘 · 먼 산 · 마을(176×120 × K) */
export function sceneryChibiSvg(id) {
  const p = TERRAIN[id], q = SKY[id], W = 176 * K, H = 120 * K, horizon = 84 * K;
  const bands = q.sky.map(hx);
  let out = `<rect width="${W}" height="${H}" fill="${css(bands[0])}"/>`;
  // 하늘 — 납작한 띠 셋(그라데이션 대신)
  [0.28, 0.5, 0.7].forEach((t, i) => { out += `<rect y="${H * t * 0.84}" width="${W}" height="${H}" fill="${css(bands[Math.min(bands.length - 1, i + 2)])}"/>`; });
  if (q.orb) { const [c, ox, oy, rr] = q.orb; out += `<circle cx="${ox * K}" cy="${oy * K}" r="${rr * K}" fill="${c}" stroke="${css(mix(hx(c), bands[2], 0.5))}" stroke-width="4"/>`; }
  if (id === "abyss") for (let k = 0; k < 40; k += 1) { const sx = (k * 97) % W, sy = (k * 53) % (H * 0.45); out += `<circle cx="${sx}" cy="${sy}" r="${k % 5 ? 2 : 3.5}" fill="${k % 4 ? "#8fa5cf" : "#f3f2dc"}"/>`; }
  if (id !== "abyss" && id !== "volcano") { const lc = mix(bands[1], hx("#5a7d8c"), 0.5); for (const [cx, cy, w] of [[30, 16, 16], [96, 11, 20], [152, 40, 13]]) out += cloud(cx * K, cy * K, w * K * 0.95, lc); }
  // 산 세 겹 — 뒤일수록 옅게(외곽선도 옅게)
  q.ridge.map(hx).forEach((col, k) => {
    const pts = []; for (let x = -8; x <= 184; x += 6) pts.push([x * K, (38 + k * 14 + Math.sin(x / (17 + k * 5) + p.seed + k * 2) * (12 - k * 3) + Math.sin(x / 7 + k * 3 + p.seed) * 2) * K]);
    const line = mix(col, hx(OL), 0.25 + k * 0.2);
    out += `<path d="${smooth(pts)} L${W + 40},${H + 40} L${-40},${H + 40} Z" fill="${css(col)}" stroke="${css(line)}" stroke-width="${2 + k}"/>`;
    if (k === 2 && id !== "volcano") for (let x = 4; x < 176; x += 9) out += tree(x * K, (38 + 28 + Math.sin(x / 27 + p.seed + 4) * 6 + 8) * K, "pine", 0.75, { ...p, leaf: p.leaf.map((v) => mix(v, col, 0.4)) });
  });
  // 마을 땅
  const gpts = []; for (let x = -8; x <= 184; x += 8) gpts.push([x * K, horizon + Math.sin(x / 21 + p.seed) * 2 * K]);
  out += `<path d="${smooth(gpts)} L${W + 40},${H + 40} L-40,${H + 40} Z" fill="${css(p.grass[2])}" stroke="${OL}" stroke-width="${SW}"/>`;
  const road = (x, w) => { const L = [], R = []; for (let y = horizon / K + 1; y <= 121; y += 2) { const t = (y - horizon / K) / (120 - horizon / K), c = x + (88 - x) * t + Math.sin(t * 5) * 4, hw = w * (0.35 + t); L.push([(c - hw) * K, y * K]); R.unshift([(c + hw) * K, y * K]); } return `<path d="${smooth(L)} L${R[0][0]},${R[0][1]} ${smooth(R).slice(1)} Z" fill="${css(p.dirt[2])}" stroke="${css(dark(p.dirt[0], 0.8))}" stroke-width="3"/>`; };
  const glow = id === "abyss" || id === "volcano" || id === "forest";
  if (id === "meadow") {
    out += road(84, 9) + lodge(48 * K, 95 * K, 0.75, p, false) + `<rect x="${92 * K}" y="${104 * K}" width="${20 * K}" height="${4 * K}" rx="6" fill="${css(p.water[2])}" stroke="${OL}" stroke-width="3"/>` + wheel(100 * K, 93 * K, 10 * K, p.wood)
      + lodge(126 * K, 96 * K, 1.15, p, false) + lodge(22 * K, 103 * K, 1, p, false) + fence(34 * K, 66 * K, 112 * K, p.wood) + fence(112 * K, 170 * K, 115 * K, p.wood)
      + tree(164 * K, 104 * K, "round", 1.25 * K / 2, p) + tree(4 * K, 98 * K, "round", K / 2, p) + bush(76 * K, 112 * K, 0.9, p);
  } else if (id === "forest") {
    for (let k = 0; k < 9; k += 1) out += tree((6 + k * 20 + ((k * 37) % 6)) * K, (88 + (k % 3) * 2) * K, "pine", (1.35 + ((k * 13) % 4) / 10) * K / 2, p);
    out += road(92, 8) + lodge(110 * K, 98 * K, 1.05, p, true) + lodge(40 * K, 96 * K, 0.8, p, true) + rock(70 * K, 104 * K, 6 * K, p.stone) + tree(160 * K, 112 * K, "pine", 1.9 * K / 2, p) + tree(10 * K, 112 * K, "pine", 1.7 * K / 2, p) + bush(136 * K, 110 * K, 1, p);
  } else if (id === "ruins") {
    out += road(88, 13);
    for (const [x, y, n, s] of [[36, 98, 6, 1.25], [66, 94, 4, 0.8], [122, 95, 5, 0.95], [150, 102, 7, 1.35]]) for (let k = 0; k < n; k += 1) out += rock((x + (k % 2 ? 1 : -1)) * K, (y - k * 5.4 * s) * K, (9 - k * (7 / n)) * s * K, p.stone);
    out += lodge(94 * K, 99 * K, 0.7, p, false) + tree(12 * K, 104 * K, "maple", 1.2 * K / 2, p) + tree(170 * K, 94 * K, "maple", 0.9 * K / 2, p) + rock(56 * K, 110 * K, 6 * K, p.stone) + rock(128 * K, 112 * K, 5 * K, p.stone);
  } else if (id === "volcano") {
    out += road(88, 10) + lodge(92 * K, 98 * K, 0.85, p, true) + tree(168 * K, 108 * K, "bare", 1.5 * K / 2, p) + tree(8 * K, 104 * K, "bare", 1.3 * K / 2, p);
    for (const [x, y, s] of [[40, 98, 1.15], [136, 94, 0.9]]) out += blob([{ x: x * K, y: (y - 8 * s) * K, rx: 17 * s * K, ry: 14 * s * K }], p.stone[2], { shade: p.stone[1] }) + shape(`M${(x - 5.5 * s) * K},${y * K} Q${x * K},${(y - 12 * s) * K} ${(x + 5.5 * s) * K},${y * K} Z`, hx("#f58a34"), 3);
    for (let k = 0; k < 24; k += 1) out += `<circle cx="${(k * 131) % W}" cy="${80 + (k * 71) % (horizon - 120)}" r="3" fill="${k % 2 ? "#ffb65c" : "#ff7d45"}"/>`;
  } else {
    out += `<rect x="-10" y="${76 * K}" width="${W + 20}" height="${22 * K}" fill="${css(p.water[2])}" stroke="${OL}" stroke-width="${SW}"/>`;
    out += `<path d="M${92 * K},${91 * K} L${146 * K},${91 * K}" stroke="${OL}" stroke-width="${3 * K + 6}"/><path d="M${92 * K},${91 * K} L${146 * K},${91 * K}" stroke="${css(p.wood[2])}" stroke-width="${3 * K}"/>`;
    out += lodge(118 * K, 90 * K, 0.95, p, true) + road(60, 7) + lodge(26 * K, 109 * K, 1, p, true) + tree(164 * K, 110 * K, "willow", 1.5 * K / 2, p);
    for (const [x, y] of [[74, 84], [82, 94], [60, 88], [152, 86]]) out += shape(`M${x * K},${y * K} h14 v11 h-14 Z`, hx("#ffbf57"), 3);
  }
  void glow;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${out}</svg>`;
}

/** 사냥터 바닥 — 풀 · 흙길(캐릭터가 서는 띠) · 시냇물(160×184 × K) */
export function groundChibiSvg(id) {
  const p = TERRAIN[id], W = 160 * K, H = 184 * K;
  const path = (x) => { const c = 88 + Math.sin(x / 23 + p.seed) * 4; return [c - 27 + Math.sin(x / 9 + 1) * 2, c + 25 + Math.sin(x / 8 + 3) * 2.5]; };
  const stream = (x) => 148 + Math.sin(x / 19) * 5 + p.stream * (x - 80) * 0.16;
  let out = `<rect width="${W}" height="${H}" fill="${css(p.grass[2])}"/>`;
  // 풀 얼룩 — 큰 납작한 덩이 몇 개(그늘 한 단)
  for (const [x, y, r] of [[20, 70, 18], [140, 64, 16], [60, 130, 20], [128, 176, 18], [10, 168, 14], [100, 10, 22]]) out += `<ellipse cx="${x * K}" cy="${y * K}" rx="${r * K}" ry="${r * K * 0.45}" fill="${css(p.grass[1])}" opacity=".55"/>`;
  // 흙길
  const top = [], bot = []; for (let x = -8; x <= 168; x += 6) { const [a, b] = path(x); top.push([x * K, a * K]); bot.unshift([x * K, b * K]); }
  if (p.paved) {
    out += `<path d="${smooth(top)} L${bot[0][0]},${bot[0][1]} ${smooth(bot).slice(1)} Z" fill="${css(p.stone[2])}" stroke="${OL}" stroke-width="${SW}"/>`;
    for (let y = 70; y < 112; y += 9) for (let x = (y % 2 ? 0 : 6); x < 160; x += 12) out += `<rect x="${x * K + 3}" y="${y * K + 3}" width="${11 * K - 6}" height="${8 * K - 6}" rx="8" fill="${css(p.stone[(x + y) % 3 ? 2 : 3])}" stroke="${css(p.stone[0])}" stroke-width="2.5"/>`;
  } else {
    out += `<path d="${smooth(top)} L${bot[0][0]},${bot[0][1]} ${smooth(bot).slice(1)} Z" fill="${css(p.dirt[2])}" stroke="${css(dark(p.dirt[0], 0.75))}" stroke-width="${SW}"/>`;
    // 길 그늘 한 단(위 가장자리) · 바퀴 자국 대신 작은 자갈
    const t2 = top.map(([x, y]) => [x, y + 10]);
    out += `<path d="${smooth(top)} L${t2[t2.length - 1][0]},${t2[t2.length - 1][1]} ${smooth([...t2].reverse()).slice(1)} Z" fill="${css(p.dirt[1])}"/>`;
    for (let k = 0; k < 26; k += 1) { const x = (k * 61) % 160, [a, b] = path(x), y = a + 14 + ((k * 37) % Math.max(1, Math.round(b - a - 22))); out += `<ellipse cx="${x * K}" cy="${y * K}" rx="${3 + (k % 3) * 2}" ry="${2 + (k % 2) * 1.5}" fill="${css(p.dirt[k % 2 ? 3 : 1])}"/>`; }
  }
  // 시냇물
  const s1 = [], s2 = []; for (let x = -8; x <= 168; x += 6) { const s = stream(x), w = 9 + Math.sin(x / 14) * 2; s1.push([x * K, (s - w) * K]); s2.unshift([x * K, (s + w) * K]); }
  out += `<path d="${smooth(s1)} L${s2[0][0]},${s2[0][1]} ${smooth(s2).slice(1)} Z" fill="${css(p.water[2])}" stroke="${OL}" stroke-width="${SW}"/>`;
  for (let k = 0; k < 9; k += 1) { const x = 10 + k * 18, y = stream(x); out += `<path d="M${x * K - 14},${y * K} q14,-6 28,0" stroke="${css(p.water[3])}" stroke-width="4" fill="none" stroke-linecap="round"/>`; }
  for (const sx of [44, 54, 64]) out += rock(sx * K, (stream(sx) + 1) * K, 3.6 * K, p.stone);
  // 풀포기 · 꽃
  for (let k = 0; k < 40; k += 1) {
    const x = (k * 47 + 13) % 160, y = (k * 83 + 7) % 184, [a, b] = path(x), s = stream(x);
    if ((y > a - 4 && y < b + 4) || Math.abs(y - s) < 14) continue;
    if (k % 4 === 0) { const f = p.flower[k % 3]; out += `<circle cx="${x * K}" cy="${y * K}" r="7" fill="${f}" stroke="${OL}" stroke-width="2.5"/><circle cx="${x * K}" cy="${y * K}" r="2.5" fill="${css(p.dirt[3])}"/>`; }
    else out += `<path d="M${x * K - 8},${y * K} q4,-12 6,-14 M${x * K},${y * K} q0,-14 1,-18 M${x * K + 8},${y * K} q-4,-12 -6,-14" stroke="${css(p.grass[0])}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
  }
  // 위 가장자리: 울타리 · 나무 · 덤불, 아래: 바위 · 덤불 (도트판과 같은 자리)
  if (p.fence) out += fence(4 * K, 62 * K, 20 * K, p.wood) + fence(108 * K, 158 * K, 17 * K, p.wood);
  const edge = p.tree === "pine" ? [[12, 34], [36, 24], [66, 30], [118, 25], [146, 36]] : [[14, 42], [146, 40]];
  for (const [x, y] of edge) out += tree(x * K, y * K, p.tree, (p.tree === "pine" ? 0.95 : 1.15) * K / 2, p);
  out += rock(78 * K, 28 * K, 6 * K, p.stone) + rock(87 * K, 31 * K, 3.6 * K, p.stone) + bush(100 * K, 36 * K, 0.9 * K / 2, p) + bush(34 * K, 46 * K, 0.8 * K / 2, p);
  out += rock(20 * K, 128 * K, 5 * K, p.stone) + bush(138 * K, 128 * K, K / 2, p) + rock(100 * K, 172 * K, 6 * K, p.stone) + bush(30 * K, 174 * K, K / 2, p);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${out}</svg>`;
}

/** SVG → webp 버퍼(시안 · 팩 빌드 공용) */
export async function renderSvg(svg, file) {
  const buf = await sharp(Buffer.from(svg)).webp({ quality: 88 }).toBuffer();
  if (file) await sharp(buf).toFile(file);
  return buf;
}

/** 성문 방어 배경 — 하늘 · 산 · 흙길 · 성벽 · 문 · 지붕 · 현판 · 등불 · 지역 소품(gates.mjs 와 같은 구도, 180 × 263 · 넓은 판 180 × 123, × K) */
/** gateOnly — 하늘 · 산 · 나무 · 땅 없이 성벽 · 문 · 소품만(투명 바탕) — 받은 맵 위에 얹을 때(bg-vendor gateVendor) */
export function gateChibiSvg(id, wide, { gateOnly = false } = {}) {
  const p = TERRAIN[id], q = SKY[id], w = 180, h = wide ? 123 : 263, gy = h - (wide ? 16 : 52), s = wide ? 0.62 : 1, W = w * K, H = h * K;
  const bands = q.sky.map(hx), X = (v) => v * K, U = (v) => v * s * K;
  let out = `<rect width="${W}" height="${H}" fill="${css(bands[0])}"/>`;
  [0.3, 0.55, 0.78].forEach((t, i) => { out += `<rect y="${gy * K * t}" width="${W}" height="${H}" fill="${css(bands[Math.min(bands.length - 1, i + 2)])}"/>`; });
  if (id === "abyss") for (let k = 0; k < 60; k += 1) out += `<circle cx="${(k * 97) % W}" cy="${(k * 53) % (gy * K * 0.6)}" r="${k % 5 ? 2 : 3.5}" fill="#dfe8ff"/>`;
  if (q.orb) out += `<circle cx="${X(wide ? 150 : 138)}" cy="${X(wide ? 20 : 44)}" r="${X(wide ? 10 : 17)}" fill="${q.orb[0]}" stroke="${css(mix(hx(q.orb[0]), bands[2], 0.5))}" stroke-width="4"/>`;
  else if (id === "volcano") for (let k = 0; k < 40; k += 1) out += `<circle cx="${(k * 131) % W}" cy="${(k * 71) % (gy * K)}" r="3" fill="${k % 2 ? "#ffb65c" : "#ff7d45"}"/>`;
  if (id !== "abyss" && id !== "volcano") { const lc = mix(bands[1], hx("#5a7d8c"), 0.5); for (const [cx, cy, cw] of wide ? [[40, 18, 14], [110, 12, 16]] : [[34, 30, 18], [100, 18, 22], [156, 70, 14]]) out += cloud(X(cx), X(cy), X(cw) * 0.95, lc); }
  q.ridge.map(hx).forEach((col, k) => {
    const pts = []; for (let x = -8; x <= 188; x += 6) pts.push([X(x), X(gy - (wide ? 52 : 120) + k * (wide ? 13 : 30) + Math.sin(x / (18 + k * 6) + p.seed + k) * (wide ? 6 : 12))]);
    out += `<path d="${smooth(pts)} L${W + 40},${H + 40} L-40,${H + 40} Z" fill="${css(col)}" stroke="${css(mix(col, hx(OL), 0.25 + k * 0.2))}" stroke-width="${2 + k}"/>`;
  });
  if (id !== "volcano" && id !== "ruins") for (let x = 2; x < w; x += wide ? 13 : 17) out += tree(X(x), X(gy - (wide ? 4 : 8)), p.tree === "pine" ? "pine" : "round", ((wide ? 0.8 : 1.5) + ((x * 7) % 3) / 10) * K / 2, p);
  // 땅 · 흙길(문으로 들어가는 길)
  out += `<rect x="-10" y="${X(gy)}" width="${W + 20}" height="${H}" fill="${css(p.grass[2])}" stroke="${OL}" stroke-width="${SW}"/>`;
  out += `<path d="M${X(90 - 24)},${X(gy)} L${X(90 + 24)},${X(gy)} L${X(90 + 24 + (h - gy) * 0.5)},${H + 10} L${X(90 - 24 - (h - gy) * 0.5)},${H + 10} Z" fill="${css(p.dirt[2])}" stroke="${css(dark(p.dirt[0], 0.75))}" stroke-width="${SW}"/>`;
  if (gateOnly) out = "";
  // 성벽 — 돌(폐허 · 화산 · 심연) 또는 통나무 울타리
  const stone = id === "ruins" || id === "volcano" || id === "abyss", wallH = U(50), door = U(34), tw = U(17), towerH = U(96), cx = X(90);
  if (stone) {
    out += shape(`M-10,${X(gy)} L-10,${X(gy) - wallH} L${W + 10},${X(gy) - wallH} L${W + 10},${X(gy)} Z`, p.stone[2]);
    for (let y = X(gy) - wallH + 14; y < X(gy); y += 18) out += `<path d="M0,${y} L${W},${y}" stroke="${css(p.stone[0])}" stroke-width="3"/>`;
    for (let x = 0; x < W; x += 56) out += shape(`M${x},${X(gy) - wallH} v-18 h32 v18 Z`, p.stone[3], 3);
  } else for (let x = -8; x < W; x += 32) { const hh = wallH + ((x * 7) % 5) * 3; out += shape(`M${x},${X(gy)} L${x},${X(gy) - hh} L${x + 15},${X(gy) - hh - 22} L${x + 30},${X(gy) - hh} L${x + 30},${X(gy)} Z`, p.wood[(x / 32) % 2 ? 2 : 3]); }
  // 문기둥 둘
  for (const side of [-1, 1]) { const x0 = side < 0 ? cx - door - tw : cx + door; out += shape(`M${x0},${X(gy)} L${x0},${X(gy) - towerH} L${x0 + tw},${X(gy) - towerH} L${x0 + tw},${X(gy)} Z`, stone ? p.stone[2] : p.wood[2]) + shape(`M${x0 - 8},${X(gy)} L${x0 - 8},${X(gy) - U(16)} L${x0 + tw + 8},${X(gy) - U(16)} L${x0 + tw + 8},${X(gy)} Z`, p.stone[1]); }
  // 문짝(널빤지) · 쇠띠 · 문고리
  out += shape(`M${cx - door},${X(gy)} L${cx - door},${X(gy) - U(78)} L${cx + door},${X(gy) - U(78)} L${cx + door},${X(gy)} Z`, p.wood[2]);
  for (let x = cx - door + 40; x < cx + door; x += 40) out += `<path d="M${x},${X(gy) - U(78) + 4} L${x},${X(gy) - 4}" stroke="${css(p.wood[0])}" stroke-width="3"/>`;
  out += `<path d="M${cx},${X(gy) - U(78)} L${cx},${X(gy)}" stroke="${OL}" stroke-width="6"/>`;
  for (const j of [U(14), U(60)]) out += shape(`M${cx - door},${X(gy) - j} h${door * 2} v14 h${-door * 2} Z`, p.stone[1], 3);
  for (const side of [-1, 1]) out += `<circle cx="${cx + side * U(7)}" cy="${X(gy) - U(38)}" r="${Math.max(8, U(4))}" fill="none" stroke="${OL}" stroke-width="9"/><circle cx="${cx + side * U(7)}" cy="${X(gy) - U(38)}" r="${Math.max(8, U(4))}" fill="none" stroke="#e8a83c" stroke-width="4"/>`;
  // 들보 · 억새 지붕 · 비버 앞니 현판 · 등불
  const beamX = cx - door - tw - 12, beamW = (door + tw) * 2 + 24;
  out += shape(`M${beamX},${X(gy) - towerH + 8} h${beamW} v${U(16)} h${-beamW} Z`, p.wood[1]);
  const rw = door + tw + U(16), rh = U(34), ry = X(gy) - towerH + 8;
  out += blob([{ d: `M${cx - rw},${ry} Q${cx - rw * 0.6},${ry - rh * 1.15} ${cx},${ry - rh * 1.25} Q${cx + rw * 0.6},${ry - rh * 1.15} ${cx + rw},${ry} Z`, sz: rw * 0.2 }], mix(hx("#d9a85a"), p.leaf[2], 0.24), { shade: mix(hx("#a97a3a"), p.leaf[1], 0.24) });
  out += shape(`M${cx - 46},${ry + 6} h92 v${Math.max(40, U(16) - 6)} h-92 Z`, hx("#ffe6a8"), 4) + shape(`M${cx - 13},${ry + 12} h11 v${Math.max(26, U(10))} h-11 Z`, hx("#fffdf4"), 3) + shape(`M${cx + 2},${ry + 12} h11 v${Math.max(26, U(10))} h-11 Z`, hx("#fffdf4"), 3);
  for (const lx of [cx - door - tw - 24, cx + door + tw + 20]) out += `<path d="M${lx},${ry + U(26) - 18} v18" stroke="${OL}" stroke-width="4"/>` + shape(`M${lx - 10},${ry + U(26)} h20 v26 h-20 Z`, hx("#ff9a3c"), 4) + `<rect x="${lx - 5}" y="${ry + U(26) + 6}" width="10" height="14" fill="#ffe07a"/>`;
  // 지역 소품
  if (id === "ruins") for (const [x, n, sc] of [[16, 6, wide ? 0.7 : 1.3], [166, 5, wide ? 0.6 : 1.1]]) for (let k = 0; k < n; k += 1) out += rock(X(x + (k % 2 ? 1 : -1)), X(gy + 4 - k * 5.4 * sc), X((9 - k * (7 / n)) * sc), p.stone);
  if (id === "volcano") for (const x of [22, 158]) out += rock(X(x), X(gy), X(9), p.stone) + shape(`M${X(x - 6)},${X(gy - 2)} L${X(x - 3)},${X(gy - 14)} L${X(x)},${X(gy - 8)} L${X(x + 3)},${X(gy - 18)} L${X(x + 6)},${X(gy - 2)} Z`, hx("#ff9a3c"));
  if (id === "abyss") for (const x of [14, 166]) out += tree(X(x), X(gy + 5), "willow", (wide ? 1 : 1.7) * K / 2, p);
  out += rock(X(12), X(gy + 9), X(6), p.stone) + bush(X(168), X(gy + 10), K / 2, p);
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${out}</svg>`, npcAt: [[cx - door - tw - X(1), X(gy + 8), false], [cx + door + tw + X(3), X(gy + 8), true]], W, H };
}

/** 성문 배경 한 장(webp 버퍼) — 문 양옆 주민은 npc-chibi 첫 칸(서기)을 얹는다 */
export async function gateChibi(id, wide, npcSheetOf) {
  const { svg, npcAt, W, H } = gateChibiSvg(id, wide);
  const who = { meadow: ["frog", "otter"], forest: ["frog", "hog"], ruins: ["frog", "crane"], volcano: ["frog", "badger"], abyss: ["frog", "mole"] }[id];
  const comps = [];
  if (npcSheetOf) for (const [k, [x, y, flip]] of npcAt.entries()) {
    const cell = await (await npcSheetOf(who[k])).png().toBuffer().then((b) => sharp(b).extract({ left: 0, top: 0, width: 160, height: 160 }).toBuffer());
    const sc = wide ? 0.62 : 1, size = Math.round(160 * sc);
    let img = sharp(cell).resize(size, size); if (flip) img = img.flop();
    comps.push({ input: await img.png().toBuffer(), left: Math.round(x - size / 2), top: Math.round(y - size * 0.9) });
  }
  return sharp(Buffer.from(svg)).png().toBuffer().then((b) => sharp(b).composite(comps).webp({ quality: 88 }).toBuffer());
}
