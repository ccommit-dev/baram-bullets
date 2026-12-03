// 무기 네 종류 × 여섯 등급 — 강화할수록 모양 · 재질 · 보석 · 장식이 달라져 다음 모습이 궁금하게.
// 손에 드는 그림(64², 세로로 곧게 — 손잡이 자리는 원래 그림과 같다)과 칸 아이콘(48², 45° · 등급 빛). 처음부터 그린 우리 디자인
import { Dots, INK, hex, ramp } from "./dots.mjs";
const W = hex("#ffffff");
const M = [
  { blade: ramp("#5e4630", "#8e6a44", "#b98f5e", "#dfbd88"), trim: ramp("#4a2e1c", "#70482a", "#97663c", "#bd8b58"), gem: ramp("#4d7a35", "#74a84a", "#a5d46c", "#dcf5a6"), glow: null },                                   // 나무
  { blade: ramp("#566076", "#8592a8", "#b9c5d4", "#eef4fa"), trim: ramp("#70401f", "#a96730", "#d99748", "#f7cd7d"), gem: ramp("#1f6ea6", "#3aa4dc", "#7fd6fa", "#d8f6ff"), glow: hex("#8fd8ff") },                       // 강철 · 구리
  { blade: ramp("#1d6a86", "#2fa2bc", "#6edbe2", "#d6fff6"), trim: ramp("#5c6f8a", "#94a9c0", "#cfdeea", "#ffffff"), gem: ramp("#1d4fae", "#3f83ea", "#86bcff", "#e0f0ff"), glow: hex("#6ef0f0") },                       // 물결 수정 · 은
  { blade: ramp("#5b2a9c", "#8d4fd6", "#c08cff", "#f3dcff"), trim: ramp("#9a5c14", "#dd9a26", "#ffd24f", "#fff4b0"), gem: ramp("#a11f6b", "#e0499a", "#ff92cc", "#ffe2f2"), glow: hex("#cf9bff") },                       // 달빛 자수정 · 금
  { blade: ramp("#9c2415", "#e0531f", "#ff9a35", "#ffeaa0"), trim: ramp("#8a4a0e", "#d98f1c", "#ffd24f", "#fff8c4"), gem: ramp("#b01a2c", "#f0454a", "#ff9488", "#ffe6dc"), glow: hex("#ff9d3c") },                       // 잿불 · 금
  { blade: ramp("#c78a1c", "#ffd75a", "#fff6b8", "#ffffff"), trim: ramp("#3a62c4", "#62a0ff", "#a9d8ff", "#ffffff"), gem: ramp("#8f3ad6", "#ff6fb4", "#7ff0ff", "#ffffff"), glow: hex("#fff2a0") },                       // 새벽빛
];
const gem = (d, x, y, r, c) => { d.ell(x, y, r, r, c); d.px(x - 1, y - 1, W); };
/** 좌우 대칭 다각형 — 왼쪽은 밝게, 오른쪽은 어둡게 나뉜 날 */
const split = (d, pts, c) => { d.poly(pts.map(([x, y]) => [32 - x, y]), c, { tone: 3 }); d.poly(pts.map(([x, y]) => [32 + x, y]), c, { tone: 1 }); };

const DRAW = {
  // 검 — 손잡이 48~60, 코등이 45, 날 4~44
  sword(d, g, m) {
    const w = [4.2, 4.6, 5.4, 6, 6.8, 7.4][g], top = [12, 8, 6, 4, 3, 2][g];
    if (g >= 4) for (const s of [-1, 1]) for (let k = 0; k < 3; k += 1) d.poly([[32 + s * w, 40 - k * 10], [32 + s * (w + 6 + (g === 5 ? 1.5 : 0)), 30 - k * 10], [32 + s * w, 33 - k * 10]], m.blade, { tone: 2 });
    split(d, [[0, top], [w * 0.75, top + 8], [w, 44], [0, 44]], m.blade); d.line(32, top + 5, 32, 43, m.blade[g >= 3 ? 3 : 2], 1);
    if (g === 2 || g === 3) for (let y = top + 12; y < 42; y += 5) { d.px(31, y, m.gem[3]); d.px(33, y + 2, m.gem[2]); }
    if (g >= 4) for (let y = top + 10; y < 42; y += 1) d.px(32 + Math.sin(y / 2.4) * 1.6, y, m.gem[3]);
    const cw = [8, 10, 11, 13, 14, 15][g]; d.poly([[32 - cw, 43], [32 + cw, 43], [32 + cw - 2, 48], [32 - cw + 2, 48]], m.trim);
    if (g >= 2) for (const s of [-1, 1]) d.poly([[32 + s * (cw - 4), 45], [32 + s * (cw + 3), 35 - g], [32 + s * (cw + 1), 47]], m.trim);
    d.rect(30, 48, 5, 10, m.trim[0]); for (let y = 49; y < 58; y += 3) d.rect(30, y, 5, 1, m.trim[2]); d.ell(32, 59, 3.4, 3.2, m.trim); if (g >= 1) gem(d, 32, 45, g >= 3 ? 3.4 : 2.4, m.gem);
  },
  // 창 — 자루가 길고 날이 갈수록 넓다
  spear(d, g, m) {
    d.rect(30, 20, 4, 42, m.trim[1]); d.rect(30, 20, 1, 42, m.trim[3]); d.rect(33, 20, 1, 42, m.trim[0]); for (const y of [34, 48]) d.rect(29, y, 6, 2, m.gem[1]);
    const w = [4, 5, 6, 7, 8, 8.6][g];
    if (g >= 2) for (const s of [-1, 1]) { d.poly([[32 + s * 2, 23], [32 + s * (w + 5), 17 - g], [32 + s * (w + 3), 24], [32 + s * 2, 27]], m.blade); if (g >= 4) d.poly([[32 + s * 3, 18], [32 + s * (w + 6), 8], [32 + s * (w + 1), 18]], m.blade); }
    split(d, [[0, 2], [w, 13], [w * 0.5, 22], [0, 23]], m.blade); d.line(32, 6, 32, 20, m.blade[2]);
    if (g >= 1) { d.poly([[34, 24], [42, 27], [39, 31], [43, 36], [34, 31]], m.gem); if (g >= 3) d.poly([[30, 24], [22, 27], [25, 31], [21, 36], [30, 31]], m.gem); } d.rect(28, 22, 8, 4, m.trim[2]); d.rect(28, 22, 8, 1, m.trim[3]); if (g >= 2) gem(d, 32, 15, 2.2 + g * 0.2, m.gem); d.poly([[29, 60], [35, 60], [32, 64]], m.blade);
  },
  // 활 — 시위는 왼쪽(원래 그림과 같다)
  bow(d, g, m) {
    const pts = []; for (let k = 0; k <= 40; k += 1) { const t = k / 40; pts.push([27 + Math.sin(t * Math.PI) * 13 - (g >= 2 ? Math.max(0, 0.12 - Math.min(t, 1 - t)) * 34 : 0), 4 + t * 56]); }
    d.line(pts[0][0], 4, pts[40][0], 60, g >= 3 ? m.glow : W);
    for (const [x, y] of pts) d.rect(Math.round(x - 2), Math.round(y), 6 + (g >= 3 ? 1 : 0), 2, m.blade[0]); for (const [x, y] of pts) { d.rect(Math.round(x - 1), Math.round(y), 4 + (g >= 3 ? 1 : 0), 1, m.blade[2]); d.px(x - 1, y, m.blade[3]); d.px(x + 2, y, m.blade[1]); }
    if (g >= 2) for (const [y, s] of [[17, -1], [47, 1]]) for (let k = 0; k < Math.min(3, g - 1); k += 1) d.poly([[38, y - s * k * 5], [49 - k * 2, y + s * (9 - k * 4)], [38, y + s * (5 - k * 5)]], k % 2 ? m.trim : m.gem);
    d.rect(36, 27, 8, 11, m.trim[1]); d.rect(36, 27, 2, 11, m.trim[3]); d.rect(36, 27, 8, 1, m.trim[3]); if (g >= 1) gem(d, 40, 32, 2.6 + g * 0.2, m.gem); for (const y of [5, 59]) d.ell(pts[0][0], y, 3, 3, m.trim);
  },
  // 지팡이 — 머리 장식이 자란다: 새싹 → 고리 → 물결 → 초승달 → 불꽃 → 새벽 별
  staff(d, g, m) {
    if (g === 0) d.rect(30, 17, 5, 6, m.trim[1]);
    d.rect(30, 22, 5, 41, m.trim[1]); d.rect(30, 22, 1, 41, m.trim[3]); d.rect(34, 22, 1, 41, m.trim[0]); for (let y = 30; y < 60; y += 9) d.rect(29, y, 7, 2, m.blade[2]);
    if (g === 0) { d.poly([[33, 14], [44, 5], [42, 16]], m.gem); d.poly([[31, 15], [20, 8], [23, 18]], m.gem); }
    if (g >= 1) for (const s of [-1, 1]) d.poly([[32 + s * 2, 26], [32 + s * 12, 18], [32 + s * 12, 6 - (g >= 3 ? 3 : 0)], [32 + s * 8, 14], [32 + s * 3, 22]], m.blade);
    if (g >= 3) for (const s of [-1, 1]) d.poly([[32 + s * 11, 20], [32 + s * 20, 14], [32 + s * 18, 24], [32 + s * 10, 26]], m.trim);
    if (g >= 4) for (let k = 0; k < 8; k += 1) { const a = (k * Math.PI) / 4; d.poly([[32 + Math.cos(a - 0.3) * 8, 14 + Math.sin(a - 0.3) * 8], [32 + Math.cos(a) * 14, 14 + Math.sin(a) * 13], [32 + Math.cos(a + 0.3) * 8, 14 + Math.sin(a + 0.3) * 8]], g === 5 ? m.blade : m.gem); }
    gem(d, 32, 14, [5, 6, 6.6, 7, 7.6, 8.4][g], m.gem); d.rect(28, 12, 2, 3, W); d.rect(27, 23, 11, 3, m.trim[2]); d.rect(27, 23, 11, 1, m.trim[3]);
  },
};
const spark = (d, x, y, n, c) => { for (let k = -n; k <= n; k += 1) { d.px(x + k, y, k ? c : W); d.px(x, y + k, k ? c : W); } };
export function held(kind, g) { const d = new Dots(64, 64); DRAW[kind](d, g, M[g]); d.outline(); return d; }
/** 칸 아이콘 — 45° 로 눕히고, 2등급부터 등급 빛 테두리, 5 · 6등급은 빛살 · 반짝임 */
export function badge(kind, g) {
  const h = held(kind, g), n = 48, d = new Dots(n, n), m = M[g], c = Math.SQRT1_2;
  // 눕힌 모습의 실제 크기를 재서 칸을 꽉 채운다(빛 테두리 · 외곽선 자리 2점만 남김)
  let a0 = 99, a1 = -99, b0 = 99, b1 = -99;
  for (let y = 0; y < 64; y += 1) for (let x = 0; x < 64; x += 1) if (h.d[(y * 64 + x) * 4 + 3]) { const u = (x - 32) * c - (y - 32) * c, v = (x - 32) * c + (y - 32) * c; a0 = Math.min(a0, u); a1 = Math.max(a1, u); b0 = Math.min(b0, v); b1 = Math.max(b1, v); }
  const z = Math.max(a1 - a0, b1 - b0) / (n - 5), mu = (a0 + a1) / 2, mv = (b0 + b1) / 2;
  for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) { const u = (x - 23.5) * z + mu, v = (y - 23.5) * z + mv, sx = Math.round(32 + u * c + v * c), sy = Math.round(32 - u * c + v * c), k = (sy * 64 + sx) * 4; if (sx >= 0 && sy >= 0 && sx < 64 && sy < 64 && h.d[k + 3]) d.px(x, y, [h.d[k], h.d[k + 1], h.d[k + 2]]); }
  if (m.glow) d.outline(m.glow);
  if (g >= 4) { const b = new Dots(n, n); for (let k = 0; k < 12; k += 1) { const a = (k * Math.PI) / 6 + 0.2; b.poly([[24, 24], [24 + Math.cos(a) * 23, 24 + Math.sin(a) * 23], [24 + Math.cos(a + 0.2) * 23, 24 + Math.sin(a + 0.2) * 23]], [m.glow, m.glow], { edge: false }); } for (let i = 3; i < b.d.length; i += 4) if (b.d[i]) b.d[i] = 110; b.blit(d, 0, 0); d.d = b.d; }
  if (g >= 2) { spark(d, 8, 9, 2, m.glow); if (g >= 3) spark(d, 39, 38, 2, m.glow); if (g >= 5) { spark(d, 6, 34, 3, m.gem[2]); spark(d, 32, 5, 2, m.gem[1]); } }
  return d;
}
export const KINDS = ["sword", "spear", "bow", "staff"];
export { INK };
/** 같은 등급 안에서도 단계마다 빛이 자란다 — 0 그대로 · 1 빛 테두리 · 2 반짝임까지 */
export function sparkle(d, g, n) { const c = M[g].glow ?? hex("#ffe9a8"); if (n >= 1) d.outline(c); if (n >= 2) { spark(d, 14, 14, 3, c); spark(d, 50, 24, 2, c); spark(d, 18, 34, 2, M[g].gem[2]); } return d; }
