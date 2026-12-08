// 유물 아이콘 67장 — 40 × 40 도트, 처음부터 그린 우리 그림. 굵은 외곽선 한 점 · 네 단 명암(빛은 왼쪽 위) · 흰 반짝임.
// 모양 몇 가지(동전 · 보석 · 깃털 · 불꽃 · 왕관 · 방패 · 구슬 · 병 · 나침반 · 종 …)를 계열 색으로 칠하고 유물마다 작은 무늬를 더한다.
// 게임 경로 titans/relics/<id>.png(원본 256²) 를 그대로 덮는다 — 화면 크기는 CSS 가 정하므로 칸 비율(정사각)만 지킨다.
import { Dots, INK, hex, ramp } from "./dots.mjs";

const N = 40, C = 20, W = hex("#ffffff");
const K = {   // 색 계단 — 어두운 → 밝은(다섯 단, 0 은 테두리)
  red: ramp("#6e1020", "#b8242c", "#ec4a3a", "#ff8a5c", "#ffd0a0"), fire: ramp("#8a2c0c", "#d8601a", "#ff9a2c", "#ffd050", "#fff6b8"),
  ice: ramp("#24507e", "#3f8cc4", "#78c8f0", "#bdeaff", "#ffffff"), snow: ramp("#6c84a4", "#a8bcd4", "#d8e6f2", "#f4f9fd", "#ffffff"),
  gold: ramp("#84420e", "#d0861c", "#ffc23a", "#ffe47a", "#fffad0"), copper: ramp("#5a2610", "#98481e", "#cc7436", "#eca666", "#ffd8a8"),
  steel: ramp("#46506a", "#7a88a4", "#b4c0d4", "#e2eaf4", "#ffffff"), wood: ramp("#45281a", "#74462a", "#a46e40", "#d09c60", "#f2cc94"),
  leaf: ramp("#1f5830", "#368c42", "#62c052", "#a8e878", "#e0ffc0"), teal: ramp("#0f564e", "#1c9282", "#36c8aa", "#86ecd2", "#dcfff4"),
  violet: ramp("#3a2470", "#6646ae", "#9a78e0", "#cbb2fa", "#f2e8ff"), pink: ramp("#7a2050", "#c4467e", "#f07aa8", "#ffb4cc", "#ffe8f0"),
  blue: ramp("#163e86", "#2a6ccc", "#4ea2f2", "#94d0ff", "#e4f4ff"), aqua: ramp("#0c5070", "#168cac", "#2cc4dc", "#84ecf4", "#e0fdff"),
  stone: ramp("#383440", "#625c6a", "#8e8894", "#bdb6be", "#e8e2e6"), coal: ramp("#16121a", "#2c2630", "#46404a", "#625a64", "#8a8088"),
  cream: ramp("#9c7a50", "#d8b886", "#f4e2b8", "#fff6dc", "#ffffff"), clay: ramp("#6a2c18", "#a8502c", "#d67c48", "#f0a874", "#ffd4a8"),
  moss: ramp("#2a4420", "#46702c", "#6e9c3c", "#a0c860", "#d4ec98"), ruby: ramp("#620c2c", "#b01c44", "#e8406a", "#ff8ca0", "#ffd8e0"),
  emerald: ramp("#0c4a2c", "#1a8048", "#30b864", "#7ce89c", "#d8ffe4"), coral: ramp("#7a1c2c", "#d0444c", "#ff7a6e", "#ffb0a0", "#ffe4dc"),
  night: ramp("#140c34", "#2c1c64", "#48309a", "#7454cc", "#b098f4"),
};
const k = (r, i) => r[Math.max(0, Math.min(r.length - 1, i))];
const sub = (r, a, b) => r.slice(a, b);   // 계단 일부 — 안쪽 면을 더 밝게 칠할 때

// ── 모양 도구 ──
const oval = (cx, cy, rx, ry, a = 0, n = 32) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2, x = Math.cos(t) * rx, y = Math.sin(t) * ry; return [cx + x * Math.cos(a) - y * Math.sin(a), cy + x * Math.sin(a) + y * Math.cos(a)]; });
const star = (cx, cy, R, r, n = 5, rot = -Math.PI / 2) => Array.from({ length: n * 2 }, (_, i) => { const q = i % 2 ? r : R, t = rot + (i * Math.PI) / n; return [cx + Math.cos(t) * q, cy + Math.sin(t) * q]; });
/** 물방울 · 불꽃 — 아래가 둥글고 위가 뾰족. lean 이면 끝이 옆으로 휜다 */
const drop = (cx, by, h, w, lean = 0, n = 36) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2, s = (1 + Math.cos(t)) / 2; return [cx + (w / 0.74) * Math.sin(t) * Math.pow(Math.abs(Math.sin(t / 2)), 1.25) + lean * s * s, by - h / 2 - (h / 2) * Math.cos(t)]; });
const heart = (cx, cy, s, n = 40) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return [cx + (s / 17) * 16 * Math.sin(t) ** 3, cy - (s / 17) * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]; });
/** 속을 비운다(반지 · 고리) */
const hole = (d, cx, cy, rx, ry) => { for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1) d.d[(y * N + x) * 4 + 3] = 0; };
/** 안쪽 반짝임(외곽선 전에) */
const shine = (d, x, y, big = false) => { d.px(x, y, W); d.px(x + 1, y, W); d.px(x, y + 1, W); if (big) { d.px(x, y - 1, W); d.px(x - 1, y, W); } };
/** 바깥 반짝 별(외곽선 뒤에 찍는다) */
const twinkle = (fx, x, y, n = 2, c = W) => { fx.push([x, y, c]); for (let i = 1; i <= n; i += 1) fx.push([x + i, y, c], [x - i, y, c], [x, y + i, c], [x, y - i, c]); };
function feather(d, bx, by, tx, ty, w, r, rach, notch = 2) {
  const L = Math.hypot(tx - bx, ty - by), ux = (tx - bx) / L, uy = (ty - by) / L, pts = [];
  for (let i = 0; i <= 20; i += 1) { const t = 0.18 + (i / 20) * 0.82, hw = w * Math.pow(Math.sin(Math.PI * Math.min(0.97, t * 0.96)), 0.65); pts.push([bx + ux * L * t - uy * hw, by + uy * L * t + ux * hw]); }
  for (let i = 20; i >= 0; i -= 1) { const t = 0.18 + (i / 20) * 0.82, hw = w * Math.pow(Math.sin(Math.PI * Math.min(0.97, t * 0.96)), 0.65) * 0.9; pts.push([bx + ux * L * t + uy * hw, by + uy * L * t - ux * hw]); }
  d.poly(pts, r);
  d.line(bx, by, bx + ux * L * 0.9, by + uy * L * 0.9, rach);
  for (let j = 0; j < notch; j += 1) { const t = 0.45 + j * 0.2, px = bx + ux * L * t, py = by + uy * L * t; d.line(px, py, px - uy * w * 0.9 + ux * 2, py + ux * w * 0.9 + uy * 2, r[0]); }
}
function coin(d, r, rim = 15.5) { d.ell(C, C + 1, rim, rim, r); d.ell(C, C + 1, rim - 3.5, rim - 3.5, sub(r, 1, 5)); }
function gem(d, cx, cy, s, r) {   // 깎은 보석 — 윗면 · 옆면 · 아래 뾰족
  d.poly([[cx - s * 0.55, cy - s * 0.7], [cx + s * 0.55, cy - s * 0.7], [cx + s, cy - s * 0.15], [cx, cy + s], [cx - s, cy - s * 0.15]], r);
  d.poly([[cx - s * 0.4, cy - s * 0.62], [cx + s * 0.4, cy - s * 0.62], [cx + s * 0.6, cy - s * 0.15], [cx - s * 0.6, cy - s * 0.15]], sub(r, 2, 5), { tone: 1 });
  d.line(cx - s * 0.9, cy - s * 0.15, cx + s * 0.9, cy - s * 0.15, r[1]); d.line(cx - s * 0.35, cy - s * 0.1, cx, cy + s * 0.9, r[3]); d.line(cx + s * 0.35, cy - s * 0.1, cx, cy + s * 0.9, r[1]);
}
function orbOnStand(d, r, stand = K.gold, cy = 17, rad = 12) {
  d.poly([[C - 9, 37], [C + 9, 37], [C + 6, 31], [C - 6, 31]], stand); d.rect(C - 10, 36, 21, 2, stand[1]);
  d.poly([[C - 9, cy + 7], [C - 5, 32], [C + 5, 32], [C + 9, cy + 7]], stand);
  d.ell(C, cy, rad, rad, r);
}
function crownBase(d, r, y = 27, h = 7) { d.rect(5, y, 31, h, r[2]); d.rect(5, y, 31, 1, r[4]); d.rect(5, y + h - 1, 31, 1, r[1]); }
function compass(d, rim, face, needle) {
  d.ell(C, 4, 3, 3, rim); hole(d, C, 4, 1.3, 1.3);
  d.ell(C, 21, 16, 16, rim); d.ell(C, 21, 12.5, 12.5, face, { flat: true });
  for (let a = 0; a < 8; a += 1) { const t = (a * Math.PI) / 4; d.px(C + Math.cos(t) * 11, 21 + Math.sin(t) * 11, face[0]); }
  return needle;
}
function bottle(d, glass, cork = K.wood, neck = 4) {
  d.rect(C - 3, 4, 7, 4, cork[2]); d.rect(C - 3, 4, 7, 1, cork[3]);
  d.rect(C - neck + 1, 8, neck * 2 - 1, 5, glass[3]);
  d.ell(C, 24, 13, 13, glass, { flat: true });
}

// ── 유물 ──  [그림, 바깥 반짝임 자리들]
const DRAW = {
  // 불
  "ember-spark": (d) => { d.poly([[4, 34], [5, 24], [12, 18], [22, 20], [26, 28], [22, 36], [8, 37]], K.stone); d.line(9, 25, 15, 23, K.stone[4]); d.line(12, 31, 18, 33, K.stone[1]); d.poly(drop(27, 24, 20, 7, 2), K.fire); d.poly(drop(27, 22, 11, 3.6, 1), sub(K.fire, 2, 5), { edge: false }); return [[33, 7], [20, 9]]; },
  "ember-ring": (d) => { d.ell(C, 26, 12, 11, K.gold); hole(d, C, 26.5, 7, 6.5); d.ell(C, 15.5, 6, 5, K.gold); gem(d, C, 15, 4.6, K.red); d.poly(drop(C, 11, 10, 3.6, 1), K.fire); shine(d, 12, 21); return [[31, 9]]; },
  "flame-feather": (d) => { feather(d, 8, 36, 31, 5, 7, K.red, K.gold[1], 3); d.poly(drop(30, 12, 11, 4, 3), sub(K.fire, 1, 5)); return [[11, 9], [34, 22]]; },
  "lava-heart": (d) => { d.poly(drop(C, 10, 9, 3.4, 2), K.fire); d.poly(heart(C, 23, 15), K.red); d.line(13, 19, 18, 25, K.fire[3]); d.line(18, 25, 16, 30, K.fire[3]); d.line(25, 20, 22, 26, K.fire[2]); d.line(22, 26, 26, 30, K.fire[2]); d.ell(15, 18, 2.4, 1.8, sub(K.red, 3, 5), { edge: false }); return [[33, 9]]; },
  "phoenix-plume": (d) => { const R = [K.fire, K.red, K.gold, K.red, K.fire]; [-0.9, -0.45, 0, 0.45, 0.9].forEach((a, i) => feather(d, C, 34, C + Math.sin(a) * 18, 32 - Math.cos(a) * 28, 4.6, R[i], K.gold[3], 1)); for (const a of [-0.45, 0, 0.45]) d.ell(C + Math.sin(a) * 14, 32 - Math.cos(a) * 20, 1.8, 1.8, K.ruby); d.ell(C, 34, 4.4, 3.2, K.gold); return [[5, 9], [34, 6]]; },
  "sun-core": (d) => { d.poly(star(C, C, 19, 11, 8), K.fire); d.poly(star(C, C, 17, 11, 8, -Math.PI / 2 + Math.PI / 8), K.gold); d.ell(C, C, 11, 11, K.gold); d.ell(C, C, 7, 7, sub(K.fire, 2, 5), { edge: false }); d.ell(18, 18, 3, 3, [W, W, W, W]); return [[35, 34]]; },
  "cinder-chunk": (d) => { d.poly([[5, 26], [9, 15], [19, 9], [30, 12], [35, 22], [31, 33], [16, 36], [7, 33]], K.coal); for (const [a, b, c2, e] of [[11, 19, 17, 24], [17, 24, 15, 31], [17, 24, 26, 26], [26, 26, 30, 20], [22, 13, 24, 19]]) { d.line(a, b, c2, e, K.fire[2]); } d.px(17, 24, K.fire[4]); d.px(26, 26, K.fire[4]); d.line(10, 17, 15, 12, K.coal[4]); d.poly(drop(29, 10, 8, 2.6, 1), K.fire); return [[12, 6]]; },
  "flame-dagger": (d) => { d.poly([[C - 3, 6], [C, 1], [C + 3, 6], [C + 3, 23], [C - 3, 23]], K.fire); d.line(C, 4, C, 22, K.fire[4]); d.poly(drop(C + 4, 13, 9, 2.4, 2), sub(K.red, 2, 5), { edge: false }); d.rect(C - 9, 23, 19, 4, K.gold[2]); d.rect(C - 9, 23, 19, 1, K.gold[4]); d.ell(C - 9, 25, 2, 2, K.ruby); d.ell(C + 9, 25, 2, 2, K.ruby); d.rect(C - 2, 27, 5, 8, K.wood[2]); for (const y of [29, 32]) d.rect(C - 2, y, 5, 1, K.wood[0]); d.ell(C, 36, 3, 2.4, K.gold); return [[29, 7]]; },
  // 서리
  "frost-pebble": (d) => { d.ell(C, 23, 16, 12, K.ice); d.ell(15, 19, 6, 3.4, sub(K.ice, 2, 5), { edge: false }); for (const [x, y] of [[22, 25], [28, 21]]) { d.line(x - 2, y, x + 2, y, W); d.line(x, y - 2, x, y + 2, W); } d.line(8, 30, 14, 33, K.ice[1]); return [[32, 9]]; },
  "frost-horn": (d) => { const P = (t) => [(1 - t) ** 2 * 6 + 2 * (1 - t) * t * 6 + t * t * 29, (1 - t) ** 2 * 33 + 2 * (1 - t) * t * 10 + t * t * 12], wd = (t) => 0.8 + t * 6.6, L = [], R = []; for (let i = 0; i <= 24; i += 1) { const t = i / 24, [x, y] = P(t), [x2, y2] = P(Math.min(1, t + 0.01)), [x1, y1] = P(Math.max(0, t - 0.01)), a = Math.atan2(y2 - y1, x2 - x1), w = wd(t); L.push([x - Math.sin(a) * w, y + Math.cos(a) * w]); R.unshift([x + Math.sin(a) * w, y - Math.cos(a) * w]); } d.poly([...L, ...R], K.snow); for (const t of [0.35, 0.58, 0.8]) { const [x, y] = P(t), w = wd(t); d.line(x - 1, y - w + 1, x + 1, y + w - 1, K.ice[2], 2); } d.ell(30, 12, 3.4, 7.6, K.gold); d.ell(30.6, 12, 1.8, 5.6, [K.ice[0], K.ice[0]], { edge: false }); return [[10, 8], [34, 30]]; },
  "snow-crystal": (d) => { for (let a = 0; a < 6; a += 1) { const t = (a * Math.PI) / 3 - Math.PI / 2, ex = C + Math.cos(t) * 17, ey = C + Math.sin(t) * 17; d.line(C, C, ex, ey, K.ice[2], 3); d.line(C, C, ex, ey, K.ice[4]); for (const s of [-1, 1]) { const mx = C + Math.cos(t) * 10, my = C + Math.sin(t) * 10; d.line(mx, my, mx + Math.cos(t + s * 0.8) * 5, my + Math.sin(t + s * 0.8) * 5, K.ice[3], 2); } } gem(d, C, C, 4.2, K.blue); return [[34, 34]]; },
  "ice-lantern": (d) => { d.ell(C, 4, 4, 3.2, K.steel); hole(d, C, 4.3, 2, 1.6); d.poly([[C - 9, 12], [C - 5, 7], [C + 5, 7], [C + 9, 12]], K.steel); d.rect(C - 8, 12, 17, 19, K.ice[3]); d.poly(drop(C, 27, 12, 4.4), K.ice, { edge: false }); d.poly(drop(C, 26, 7, 2.2), [W, W, W], { edge: false }); for (const x of [C - 8, C, C + 8]) d.rect(x, 12, 1, 19, K.steel[1]); d.rect(C - 10, 31, 21, 4, K.steel[2]); d.rect(C - 10, 31, 21, 1, K.steel[4]); d.rect(C - 7, 35, 15, 2, K.steel[1]); return [[33, 14], [6, 22]]; },
  "glacier-shield": (d) => { d.poly([[4, 6], [10, 9], [C, 5], [30, 9], [36, 6], [34, 22], [C, 37], [6, 22]], K.steel); d.poly([[8, 10], [C, 8], [32, 10], [30, 22], [C, 33], [10, 22]], K.ice); d.line(C, 9, C, 31, K.ice[4]); gem(d, C, 18, 5.2, K.blue); for (const x of [9, 31]) d.poly([[x - 2, 23], [x + 2, 23], [x, 30]], K.snow); return [[34, 31]]; },
  "winter-crown": (d) => { for (const [x, h] of [[8, 13], [14, 19], [C, 24], [26, 19], [32, 13]]) d.poly([[x - 3.6, 27], [x, 27 - h], [x + 3.6, 27]], K.ice); crownBase(d, K.steel); for (const x of [10, C, 30]) gem(d, x, 30, 2.6, K.blue); return [[C, 3], [34, 8]]; },
  icicle: (d) => { d.poly([[3, 4], [37, 4], [36, 10], [4, 10]], K.snow); for (const [x, h] of [[9, 22], [C, 30], [30, 18], [15, 14], [25, 12]]) d.poly([[x - 3.4, 9], [x + 3.4, 9], [x, 9 + h]], K.ice); d.line(19, 11, 20, 30, K.ice[4]); d.line(8, 11, 9, 22, K.ice[4]); return [[35, 30]]; },
  "frost-cloak": (d) => { d.poly([[13, 8], [27, 8], [35, 35], [27, 37], [C, 35], [13, 37], [5, 35]], K.ice); d.line(C, 12, C, 35, K.ice[1]); d.line(12, 16, 9, 34, K.ice[3]); d.ell(C, 9, 11, 4.4, K.snow); for (const x of [12, 16, 24, 28]) d.px(x, 11, K.snow[1]); gem(d, C, 11, 3.2, K.blue); return [[34, 9]]; },
  // 황금
  "copper-coin": (d) => { coin(d, K.copper); d.rect(C - 3, 18, 7, 7, [0, 0, 0]); hole(d, C + 0.5, 21.5, 3.5, 3.5); for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) if (x >= C - 3 && x <= C + 3 && y >= 18 && y <= 24) d.d[(y * N + x) * 4 + 3] = 0; for (const [x, y] of [[C, 12], [C, 30], [11, 21], [29, 21]]) d.rect(x - 1, y - 1, 3, 3, K.copper[1]); shine(d, 10, 12); return []; },
  "lucky-coin": (d) => { coin(d, K.gold); for (const [x, y] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) d.ell(C + x, 21 + y, 3.4, 3.4, K.leaf); d.line(C + 2, 24, C + 5, 30, K.leaf[1], 2); d.px(C, 21, K.leaf[4]); shine(d, 10, 12, true); return [[34, 6]]; },
  "golden-acorn": (d) => { d.ell(C, 26, 11, 11, K.gold); d.ell(C, 15, 13, 6, K.wood); for (let x = 9; x < 32; x += 3) d.px(x, 14, K.wood[0]); for (let x = 10; x < 31; x += 3) d.px(x, 17, K.wood[1]); d.line(C, 9, C + 3, 3, K.wood[1], 2); d.poly(oval(28, 6, 6, 3, -0.4), K.leaf); shine(d, 14, 24, true); return [[6, 30], [34, 22]]; },
  "beaver-crown": (d) => { for (const [x, h] of [[7, 12], [C, 18], [33, 12]]) { d.poly([[x - 6, 27], [x, 27 - h], [x + 6, 27]], K.gold); d.ell(x, 25 - h, 2.6, 2.6, K.gold); } for (const x of [13.5, 26.5]) d.poly([[x - 4, 27], [x, 18], [x + 4, 27]], K.gold); crownBase(d, K.gold, 26, 9); gem(d, C, 30, 3.6, K.ruby); gem(d, 10, 30, 2.6, K.blue); gem(d, 30, 30, 2.6, K.blue); d.ell(C, 14, 2.4, 2.4, K.emerald); return [[34, 5]]; },
  "treasure-chest": (d) => { d.ell(C, 13, 12, 5, K.gold); for (const [x, y] of [[12, 11], [17, 9], [23, 10], [28, 12], [C, 12]]) d.ell(x, y, 3, 2.4, K.gold); gem(d, 26, 9, 3, K.ruby); d.rect(5, 16, 31, 20, K.wood[2]); d.rect(5, 16, 31, 2, K.wood[4]); d.rect(5, 24, 31, 1, K.wood[0]); for (const x of [5, 32]) d.rect(x, 16, 4, 20, K.gold[2]); d.rect(17, 21, 7, 8, K.gold[2]); d.rect(19, 24, 3, 3, K.coal[0]); d.rect(5, 34, 31, 2, K.wood[0]); return [[6, 7], [35, 6]]; },
  "king-scepter": (d) => { d.line(8, 36, 25, 13, K.gold[1], 4); d.line(8, 35, 24, 13, K.gold[3]); for (const t of [0.3, 0.6]) d.ell(8 + 17 * t, 36 - 23 * t, 2.6, 2.6, K.gold); d.ell(28, 10, 7.5, 7.5, K.ruby); d.ell(26, 8, 2.4, 2, sub(K.ruby, 3, 5), { edge: false }); for (const x of [-5, 0, 5]) d.poly([[28 + x - 2, 4], [28 + x, -1 + Math.abs(x) * 0.4], [28 + x + 2, 4]], K.gold); d.rect(22, 3, 13, 2, K.gold[2]); return [[8, 10]]; },
  "silver-button": (d) => { d.ell(C, C, 16, 16, K.steel); d.ell(C, C, 12, 12, sub(K.steel, 1, 5)); for (const [x, y] of [[-3.5, -3.5], [3.5, -3.5], [-3.5, 3.5], [3.5, 3.5]]) { d.ell(C + x, C + y, 2.2, 2.2, [K.steel[0], K.steel[0]]); } d.line(C - 3, C - 3, C + 3, C + 3, K.wood[2]); d.line(C + 3, C - 3, C - 3, C + 3, K.wood[2]); shine(d, 10, 10, true); return []; },
  "gold-map": (d) => { d.poly([[4, 9], [33, 7], [36, 31], [7, 33]], K.cream); for (const [x, y] of [[4, 9], [33, 7], [36, 31], [7, 33]]) d.ell(x, y, 3, 3, K.gold); d.line(6, 21, 34, 19, K.cream[1]); d.line(19, 8, 21, 32, K.cream[1]); for (let t = 0; t < 1; t += 0.12) d.px(10 + t * 16, 28 - t * 12 + Math.sin(t * 8) * 2, K.red[1]); d.line(24, 12, 29, 17, K.red[1], 2); d.line(29, 12, 24, 17, K.red[1], 2); d.poly(oval(12, 14, 4, 3), K.leaf, { edge: false }); return [[36, 4]]; },
  // 바람
  "wind-leaf": (d) => { d.poly(oval(22, 17, 15, 7, -0.75), K.leaf); d.line(9, 31, 31, 6, K.leaf[1]); for (const t of [0.35, 0.55, 0.75]) { const x = 9 + 22 * t, y = 31 - 25 * t; d.line(x, y, x + 4, y + 3, K.leaf[1]); d.line(x, y, x - 3, y - 4, K.leaf[1]); } d.line(9, 31, 5, 36, K.wood[2], 2); return [[6, 18], [34, 30]]; },
  "reed-flute": (d) => { for (let i = 0; i < 6; i += 1) { const x = 5 + i * 5, h = 30 - i * 3.6; d.rect(x, 6, 5, h, K.gold[2]); d.rect(x, 6, 1, h, K.gold[4]); d.rect(x + 4, 6, 1, h, K.gold[1]); d.rect(x + 1, 6, 3, 2, K.wood[0]); } d.rect(4, 15, 31, 4, K.red[2]); d.rect(4, 15, 31, 1, K.red[4]); return [[35, 30]]; },
  "feather-fan": (d) => { [-1.1, -0.55, 0, 0.55, 1.1].forEach((a, i) => feather(d, C, 32, C + Math.sin(a) * 18, 31 - Math.cos(a) * 26, 4.6, i % 2 ? K.teal : K.snow, K.teal[1], 1)); d.ell(C, 31, 4, 4, K.gold); d.rect(C - 1, 33, 3, 6, K.wood[2]); d.ell(C, 31, 1.6, 1.6, K.emerald, { edge: false }); return [[35, 34]]; },
  "storm-bell": (d) => { d.ell(C, 5, 3, 3, K.steel); hole(d, C, 5, 1.3, 1.3); d.poly([[C - 6, 8], [C + 6, 8], [C + 9, 18], [C + 15, 30], [C - 15, 30], [C - 9, 18]], K.teal); d.rect(5, 29, 31, 3, K.steel[2]); d.rect(5, 29, 31, 1, K.steel[4]); d.ell(C, 34, 3.2, 3, K.steel); d.poly([[C + 2, 12], [C - 4, 21], [C, 21], [C - 3, 28], [C + 5, 18], [C + 1, 18], [C + 4, 12]], K.gold); return [[4, 12], [35, 14]]; },
  "cloud-wing": (d) => { for (const s of [-1, 1]) { const X = (x) => C + s * x; d.poly([[X(3), 18], [X(17), 5], [X(19), 13], [X(15), 22], [X(5), 25]], K.snow); for (const t of [8, 12]) d.line(X(t), 12 + t * 0.4, X(t + 3), 20, K.snow[1]); } for (const [x, y, r] of [[C - 8, 29, 6], [C, 26, 7.5], [C + 8, 29, 6], [C, 31, 7]]) d.ell(x, y, r, r * 0.75, K.snow); gem(d, C, 24, 3.4, K.teal); return [[C, 4]]; },
  "tempest-eye": (d) => { for (let t = 0; t < 1; t += 0.006) { const a = t * Math.PI * 4.4, r = 3 + t * 15; d.ell(C + Math.cos(a) * r, C + Math.sin(a) * r * 0.9, 1.8 + t * 1.4, 1.8 + t * 1.4, t > 0.5 ? K.teal : K.aqua, { edge: false }); } d.ell(C, C, 8, 5.4, K.snow); d.ell(C, C, 4, 4, K.teal); d.ell(C, C, 1.8, 1.8, [INK, INK]); d.px(C - 2, C - 2, W); return [[6, 6]]; },
  pinwheel: (d) => { d.line(C, C, 26, 38, K.wood[2], 3); const B = [K.red, K.gold, K.teal, K.blue]; for (let i = 0; i < 4; i += 1) { const a = (i * Math.PI) / 2 - Math.PI / 4, c2 = Math.cos(a), s2 = Math.sin(a); d.poly([[C, C], [C + c2 * 16, 18 + s2 * 16], [C + Math.cos(a + 0.9) * 9, 18 + Math.sin(a + 0.9) * 9]].map(([x, y]) => [x, y - 2 * 0]), B[i]); } d.ell(C, 18, 2.4, 2.4, K.gold); return [[5, 34]]; },
  dandelion: (d) => { d.line(C, 22, 22, 38, K.leaf[1], 2); d.poly(oval(15, 33, 5, 2, -0.6), K.leaf); for (let a = 0; a < 16; a += 1) { const t = (a / 16) * Math.PI * 2; d.line(C, 15, C + Math.cos(t) * 11, 15 + Math.sin(t) * 11, K.snow[2]); d.ell(C + Math.cos(t) * 12, 15 + Math.sin(t) * 12, 1.6, 1.6, K.snow, { edge: false }); } d.ell(C, 15, 3, 3, K.cream); return [[34, 30], [36, 22]]; },
  // 대지
  "river-stone": (d) => { d.ell(C, 32, 18, 5, K.aqua, { flat: true }); hole(d, C, 32, 12, 2.6); d.ell(C, 24, 15, 9, K.stone); d.ell(14, 21, 5, 2.4, sub(K.stone, 3, 5), { edge: false }); d.line(11, 27, 28, 28, K.stone[1]); return [[33, 10]]; },
  "oak-shield": (d) => { d.ell(C, C, 17, 17, K.steel); d.ell(C, C, 14, 14, K.wood); for (const x of [C - 7, C, C + 7]) d.line(x, 8, x, 32, K.wood[0]); d.ell(C, C, 6, 6, K.steel); d.poly(oval(C, C, 4.6, 2.6, -0.8), K.leaf); for (const [x, y] of [[C, 4.5], [C, 35.5], [4.5, C], [35.5, C]]) d.ell(x, y, 1.6, 1.6, K.steel[4] ? K.steel : K.steel, { edge: false }); return []; },
  "mossy-totem": (d) => { d.rect(10, 8, 21, 29, K.stone[2]); d.rect(10, 8, 21, 1, K.stone[4]); d.rect(10, 8, 1, 29, K.stone[3]); d.rect(30, 8, 1, 29, K.stone[1]); d.rect(13, 13, 5, 4, K.coal[1]); d.rect(23, 13, 5, 4, K.coal[1]); d.px(15, 14, K.emerald[3]); d.px(25, 14, K.emerald[3]); d.rect(15, 21, 11, 2, K.coal[1]); d.rect(10, 26, 21, 2, K.stone[0]); for (const [x, y, r] of [[11, 33, 4], [16, 36, 3.6], [29, 31, 3.6], [12, 9, 3], [27, 8, 3.4]]) d.ell(x, y, r, r * 0.8, K.moss); d.poly(oval(16, 4, 4, 2, 0.5), K.leaf); d.poly(oval(24, 4, 4, 2, -0.5), K.leaf); d.line(C, 8, C, 4, K.leaf[1]); return [[36, 18]]; },
  "mountain-heart": (d) => { d.poly([[2, 35], [13, 10], [19, 18], [25, 7], [38, 35]], K.stone); d.poly([[13, 10], [16, 16], [11, 15]], K.snow, { edge: false }); d.poly([[25, 7], [29, 14], [22, 13]], K.snow, { edge: false }); d.poly(heart(C, 26, 7), K.emerald); d.px(17, 24, W); d.px(18, 23, W); return [[35, 6]]; },
  "ancient-root": (d) => { d.poly([[13, 6], [27, 6], [26, 22], [36, 34], [28, 33], [C, 27], [12, 33], [4, 34], [14, 22]], K.wood); for (const [a, b, c2, e] of [[17, 8, 16, 22], [23, 9, 24, 20], [C, 27, 21, 37], [14, 24, 8, 30]]) d.line(a, b, c2, e, K.wood[0]); d.line(C, 27, 21, 37, K.wood[2], 2); d.ell(C, 14, 4, 4, K.emerald); d.px(19, 13, W); for (const [x, y] of [[10, 9], [30, 9]]) d.ell(x, y, 3, 2.4, K.moss); return [[34, 18], [6, 20]]; },
  "world-seed": (d) => { d.ell(C, 24, 15.5, 14, K.teal, { flat: true }); hole(d, C, 24, 13, 11.6); d.poly(drop(C, 35, 22, 8.5), K.gold); d.line(17, 18, 17, 32, K.gold[4]); d.line(C, 13, C, 6, K.leaf[1], 2); d.poly(oval(14, 6, 6, 2.8, 0.3), K.leaf); d.poly(oval(26, 5, 6, 2.8, -0.3), K.leaf); d.ell(C, 26, 3, 3, K.emerald); return [[5, 8], [35, 36]]; },
  "clay-doll": (d) => { d.ell(C, 28, 11, 9, K.clay); d.ell(C, 13, 9, 8.4, K.clay); d.ell(C - 12, 25, 3, 4, K.clay); d.ell(C + 12, 25, 3, 4, K.clay); for (const x of [C - 4, C + 3]) d.rect(x, 12, 2, 2, K.coal[0]); d.rect(C - 1, 17, 3, 1, K.coal[0]); d.px(C - 6, 15, K.coral[3]); d.px(C + 6, 15, K.coral[3]); d.line(C - 7, 27, C + 7, 27, K.clay[1]); for (const x of [C - 4, C, C + 4]) d.px(x, 30, K.clay[4]); shine(d, 15, 8); return [[34, 7]]; },
  "bronze-shovel": (d) => { d.line(30, 4, 13, 25, K.wood[2], 3); d.line(30, 4, 13, 25, K.wood[3]); d.rect(27, 2, 9, 3, K.wood[1]); d.poly([[12, 20], [19, 27], [12, 37], [3, 36], [3, 28]], K.copper); d.line(5, 34, 12, 26, K.copper[4]); d.rect(13, 22, 4, 4, K.copper[1]); return [[34, 30]]; },
  // 별빛
  "star-sand": (d) => { bottle(d, K.violet); d.ell(C, 27, 11, 8.6, K.gold, { edge: false }); for (const [x, y] of [[15, 25], [24, 28], [C, 31], [26, 22]]) { d.px(x, y, W); d.px(x + 1, y, K.gold[4]); } shine(d, 12, 18, true); return [[34, 7], [5, 12]]; },
  "moon-shell": (d) => { d.poly([...oval(C, 22, 16, 17).filter(([, y]) => y <= 23), [C + 15, 25], [C + 5, 35], [C - 5, 35], [C - 15, 25]], K.violet); for (const a of [-1.05, -0.52, 0, 0.52, 1.05]) d.line(C, 34, C + Math.sin(a) * 15, 22 - Math.cos(a) * 15, K.violet[1], 2); d.rect(C - 5, 33, 11, 4, K.violet[2]); d.ell(C, 19, 6.6, 6.6, K.gold); for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) if (((x - C - 3) / 5.4) ** 2 + ((y - 16.5) / 5.4) ** 2 < 1 && ((x - C) / 6.6) ** 2 + ((y - 19) / 6.6) ** 2 < 1.15) d.px(x, y, ((x - C - 3) / 5.4) ** 2 + ((y - 16.5) / 5.4) ** 2 > 0.7 ? K.gold[0] : K.violet[3]); shine(d, 10, 14); return [[33, 6], [5, 30]]; },
  "comet-shard": (d) => { for (let t = 0; t < 1; t += 0.05) d.ell(6 + t * 18, 34 - t * 18, 1 + t * 3.4, 1 + t * 3.4, t < 0.5 ? K.pink : K.violet, { edge: false }); d.poly([[24, 3], [35, 12], [30, 24], [21, 22], [17, 12]], K.violet); d.poly([[24, 5], [31, 12], [24, 14], [19, 12]], sub(K.violet, 2, 5), { tone: 1 }); d.line(24, 14, 26, 22, K.violet[1]); return [[8, 8], [36, 30]]; },
  "star-compass": (d) => { compass(d, K.violet, K.night); d.poly(star(C, 21, 11, 3.2, 4), K.gold); d.poly(star(C, 21, 7, 2.4, 4, -Math.PI / 4), K.snow); d.ell(C, 21, 2, 2, K.ruby); return [[35, 6]]; },
  "galaxy-pearl": (d) => { orbOnStand(d, K.night); for (let t = 0; t < 1; t += 0.02) { const a = t * 9, r = t * 9; d.px(C + Math.cos(a) * r, 17 + Math.sin(a) * r * 0.6, t < 0.5 ? K.pink[3] : K.violet[4]); } for (const [x, y] of [[13, 13], [26, 21], [24, 10]]) d.px(x, y, W); shine(d, 13, 9, true); return [[35, 5], [4, 22]]; },
  "aurora-orb": (d) => { orbOnStand(d, K.aqua); for (let x = 9; x <= 31; x += 1) { const y = 15 + Math.sin(x * 0.5) * 2.6; d.px(x, y, K.emerald[3]); d.px(x, y + 1, K.emerald[2]); d.px(x, y + 4, K.pink[3]); d.px(x, y + 5, K.pink[2]); } d.ell(C, 17, 12, 12, [0, 0], { edge: false }); return [[35, 6], [5, 7]]; },
  "firefly-jar": (d) => { bottle(d, K.aqua); for (const [x, y] of [[15, 22], [24, 26], [C, 31], [26, 19], [13, 29]]) { d.ell(x, y, 2.2, 2.2, sub(K.leaf, 2, 5), { edge: false }); d.px(x, y, K.gold[4]); } shine(d, 11, 19, true); return [[34, 12], [6, 32]]; },
  "star-arrow": (d) => { d.line(4, 36, 26, 14, K.wood[2], 2); for (const o of [0, 3]) { d.line(4 + o, 36 - o, 2 + o, 29 - o, K.violet[2], 2); d.line(4 + o, 36 - o, 11 + o, 38 - o, K.violet[2], 2); } d.poly(star(28, 12, 10, 4.2), K.gold); d.ell(26.6, 10.6, 1.4, 1.4, [W, W], { edge: false }); return [[10, 8], [36, 28]]; },
  // 물결
  "clam-shell": (d) => { d.poly([...oval(C, 24, 17, 15).filter(([, y]) => y <= 26), [C + 5, 34], [C - 5, 34]], K.coral); for (const a of [-1.1, -0.55, 0, 0.55, 1.1]) d.line(C, 33, C + Math.sin(a) * 15, 25 - Math.cos(a) * 13, K.coral[1], 2); d.rect(C - 5, 32, 11, 4, K.coral[2]); d.ell(C, 28, 4.2, 4.2, K.snow); shine(d, 18, 26); return [[34, 7]]; },
  "water-drop": (d) => { d.ell(C, 34, 15, 3.6, K.aqua, { flat: true }); hole(d, C, 34, 10, 2); d.poly(drop(C, 33, 30, 12), K.blue); d.ell(15, 22, 3, 5, sub(K.blue, 3, 5), { edge: false }); d.px(14, 15, W); return [[34, 8]]; },
  "kingfisher-feather": (d) => { feather(d, 10, 37, 30, 3, 7, K.blue, K.aqua[4], 3); d.poly(oval(12, 33, 4.4, 2.4, -1), K.fire, { edge: false }); return [[33, 26]]; },
  "reed-rod": (d) => { d.line(5, 36, 31, 4, K.wood[2], 2); d.line(31, 4, 33, 24, K.snow[1]); d.ell(33, 27, 3.4, 3.4, K.red); d.rect(30, 27, 7, 1, W); d.ell(11, 29, 3.4, 3.4, K.steel); d.line(11, 29, 14, 31, K.steel[0]); d.rect(4, 34, 4, 4, K.coal[2]); return [[18, 32]]; },
  "coral-crown": (d) => { for (const [x, h, s] of [[8, 14, -1], [C, 22, 0], [32, 14, 1]]) { d.line(x, 27, x, 27 - h, K.coral[2], 3); d.line(x, 27 - h * 0.6, x - 4, 27 - h * 0.85, K.coral[2], 2); d.line(x, 27 - h * 0.45, x + 4, 27 - h * 0.7, K.coral[2], 2); d.ell(x + s, 27 - h, 2, 2, K.coral); } crownBase(d, K.gold); d.ell(C, 30.5, 3.4, 3.4, K.snow); d.ell(10, 30.5, 2, 2, K.aqua); d.ell(30, 30.5, 2, 2, K.aqua); return [[35, 7]]; },
  "tide-compass": (d) => { compass(d, K.steel, K.aqua); for (const y of [17, 23]) for (let x = 11; x <= 29; x += 1) d.px(x, y + Math.round(Math.sin(x * 0.7) * 1.4), K.blue[2]); d.poly([[C, 10], [C + 3, 21], [C - 3, 21]], K.red); d.poly([[C - 3, 21], [C + 3, 21], [C, 32]], K.snow); d.ell(C, 21, 1.6, 1.6, K.gold); return [[34, 34]]; },
  "mermaid-harp": (d) => { d.poly([[8, 36], [8, 8], [12, 4], [14, 9], [12, 36]], K.gold); d.poly([[8, 4], [16, 7], [28, 12], [33, 19], [31, 21], [24, 16], [12, 12]], K.gold); d.line(12, 34, 32, 22, K.gold[2], 3); for (let i = 0; i < 6; i += 1) { const x = 14 + i * 3, y0 = 12 + i * 1.5; d.line(x, y0, x, 33 - i * 1.7, K.snow[3]); } d.ell(10, 36, 4.4, 2.6, K.gold); d.poly(oval(12, 7, 3.4, 2.4), K.pink); d.ell(33, 20, 2.2, 2.2, K.aqua); return [[35, 6]]; },
  "sea-tear": (d) => { d.ell(C, 5, 3.4, 3, K.steel); hole(d, C, 5, 1.6, 1.4); d.poly([[C - 5, 10], [C + 5, 10], [C + 3, 14], [C - 3, 14]], K.steel); d.poly(drop(C, 37, 26, 11), K.aqua); d.ell(15, 26, 2.6, 4.2, sub(K.aqua, 3, 5), { edge: false }); d.px(14, 19, W); return [[33, 14], [6, 34]]; },
  // 재화 · 환생 나무
  "cur-gem": (d) => { gem(d, C, 19, 16, K.ruby); shine(d, 12, 10, true); return [[35, 30]]; },
  "cur-gold": (d) => { d.poly(Array.from({ length: 8 }, (_, i) => [C + Math.cos(i * Math.PI / 4 + Math.PI / 8) * 17, C + Math.sin(i * Math.PI / 4 + Math.PI / 8) * 17]), K.gold); d.ell(C, C, 11, 11, sub(K.gold, 1, 5)); d.ell(C, 22, 4.4, 5, K.wood); d.ell(C, 17, 5.4, 2.6, K.wood); d.line(C, 15, C + 1, 12, K.wood[0]); shine(d, 10, 11, true); return []; },
  "cur-stone": (d) => { d.poly([[8, 36], [8, 14], [C, 4], [32, 14], [32, 36]], K.ice); d.poly([[C, 4], [32, 14], [32, 36], [C, 36]], sub(K.ice, 0, 3)); d.line(C, 5, C, 36, K.ice[4]); d.line(9, 14, C, 22, K.ice[4]); d.line(C, 22, 31, 14, K.ice[1]); d.rect(5, 35, 31, 3, K.stone[2]); return [[35, 6]]; },
  shard: (d) => { d.poly([[3, 34], [13, 6], [19, 34]], K.violet); d.poly([[14, 35], [24, 9], [32, 35]], K.gold); d.poly([[25, 35], [33, 18], [38, 35]], K.coral); d.line(12, 9, 9, 32, K.violet[4]); d.line(23, 12, 20, 33, K.gold[4]); return [[34, 7]]; },
  "tree-atk": (d) => { for (const s of [1, -1]) { const X = (x) => C + (x - C) * s; d.line(X(7), 6, X(28), 27, K.steel[1], 4); d.line(X(7), 6, X(28), 27, K.steel[3]); d.line(X(23), 31, X(32), 22, K.gold[2], 3); d.line(X(29), 29, X(35), 35, K.wood[2], 3); d.ell(X(35), 35, 2, 2, K.gold); } return [[C, 6]]; },
  "tree-boss": (d) => { for (const s of [-1, 1]) d.poly([[C + s * 9, 14], [C + s * 18, 2], [C + s * 14, 15]], K.cream); d.ell(C, 19, 13, 12, K.cream); d.rect(C - 7, 28, 15, 7, K.cream[2]); for (const x of [-5, -1, 3]) d.rect(C + x, 31, 2, 4, K.stone[0]); for (const s of [-5, 5]) d.ell(C + s, 19, 3.4, 3.6, [K.coal[0], K.coal[0]]); for (const s of [-5, 5]) d.px(C + s, 19, K.fire[3]); d.poly([[C, 23], [C + 2, 26], [C - 2, 26]], [K.coal[0], K.coal[0]], { edge: false }); return []; },
  "tree-crystal": (d) => { d.ell(C, 34, 16, 4, K.stone); for (const [x, h, w, r] of [[C, 28, 5, K.violet], [11, 18, 4, K.pink], [29, 20, 4, K.violet], [24, 13, 3, K.pink]]) { d.poly([[x - w, 34], [x - w, 34 - h * 0.75], [x, 34 - h], [x + w, 34 - h * 0.75], [x + w, 34]], r); d.line(x, 34 - h + 1, x, 33, r[4]); } return [[6, 8], [34, 6]]; },
  "tree-gold": (d) => { for (const [y, w] of [[32, 15], [27, 15], [22, 14], [17, 13]]) { d.ell(C - 2, y, w, 4, K.gold); d.rect(C - 2 - w + 2, y, 2 * w - 3, 2, K.gold[1]); } d.ell(28, 11, 6, 6, K.gold); gem(d, 28, 11, 3.4, K.aqua); return [[8, 8]]; },
  "tree-idle": (d) => { d.rect(8, 3, 25, 4, K.wood[2]); d.rect(8, 33, 25, 4, K.wood[2]); for (const x of [9, 30]) d.rect(x, 7, 2, 26, K.wood[1]); d.poly([[13, 7], [28, 7], [21, 19], [28, 33], [13, 33], [C, 19]], K.ice); d.poly([[15, 11], [26, 11], [21, 17], [C, 17]], K.gold, { edge: false }); d.poly([[C, 26], [21, 26], [27, 32], [14, 32]], K.gold, { edge: false }); d.px(C, 21, K.gold[3]); d.px(C, 23, K.gold[3]); return [[36, 14]]; },
  "tree-relic": (d) => { d.line(24, 24, 35, 36, K.wood[1], 5); d.line(24, 24, 35, 36, K.wood[3]); d.ell(16, 16, 13, 13, K.gold); d.ell(16, 16, 9.6, 9.6, sub(K.ice, 2, 5), { flat: true }); d.poly(oval(12, 12, 3, 1.6, -0.8), [W, W, W], { edge: false }); return [[36, 6]]; },
  "tree-start": (d) => { for (let i = 0; i < 4; i += 1) { d.rect(4 + i * 7, 36 - (i + 1) * 6, 32 - i * 7, 6, K.cream[2]); d.rect(4 + i * 7, 41 - (i + 1) * 6, 32 - i * 7, 1, K.cream[0]); d.rect(4 + i * 7, 36 - (i + 1) * 6, 1, 6, K.cream[3]); } for (let i = 0; i < 4; i += 1) d.rect(4 + i * 7, 36 - (i + 1) * 6, 32 - i * 7, 1, K.cream[4]); d.line(31, 12, 31, 1, K.wood[1], 2); d.poly([[32, 1], [39, 3.5], [32, 7]], K.red); return [[8, 10]]; },
};
export const RELICS = Object.keys(DRAW);
/** 유물 한 장 — Dots 40 × 40 (외곽선 · 반짝임까지) */
export function relicIcon(id) {
  const d = new Dots(N, N), out = (DRAW[id] ?? DRAW.shard)(d) ?? [];
  d.outline(); const fx = []; for (const [x, y] of out) twinkle(fx, x, y, 1); for (const [x, y, c] of fx) if (!d.op(x, y)) d.px(x, y, c);
  return d;
}
/** 굵은 외곽선 2D 판(icons-chibi.mjs)이 같은 그림을 쓴다 */
export { DRAW as RELIC_DRAW };
