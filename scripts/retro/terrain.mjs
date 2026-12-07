// 사냥터 다섯 곳의 바닥 — 풀 · 흙길 · 물가 · 돌바닥을 한 장(160 × 184)에 이어 그린다. 타일을 되풀이하지 않고 잡음으로 자리를 흩어 얼룩 무늬가 생기지 않는다.
// 싸우는 줄(세로 60 ~ 120)은 늘 길이고, 나무 · 바위 · 울타리는 위아래 가장자리에만 둔다 — 캐릭터가 묻히지 않게.
import { Dots, hex, noise2, ramp, rng } from "./dots.mjs";

export const GW = 160, GH = 184;
const T = {
  meadow: { seed: 11, grass: ramp("#4f7f3c", "#66994a", "#7fb157", "#9cc86b"), dirt: ramp("#8f6b43", "#b18a59", "#c9a570", "#dcbd8a"), stone: ramp("#6f7573", "#8f9691", "#aab0a6", "#c6cabd"), water: ramp("#2f6f86", "#3f8ba0", "#62aeb9", "#a9dcd9"), wood: ramp("#4a2f20", "#74492c", "#9a683d", "#be8a54"), leaf: ramp("#2c5335", "#3f7143", "#5b924f", "#83b363"), flower: ["#f6e9a6", "#f2a9a0", "#ffffff"], tree: "round", fence: true, stream: 1 },
  forest: { seed: 23, grass: ramp("#38593a", "#4a7046", "#5f8552", "#7b9c62"), dirt: ramp("#5f4c38", "#7b654a", "#95805f", "#ad9a77"), stone: ramp("#55615c", "#707d74", "#8c988b", "#a9b2a2"), water: ramp("#2b5a62", "#3b747a", "#5b9594", "#9ac5bb"), wood: ramp("#38261f", "#59402f", "#7a5a40", "#9a7855"), leaf: ramp("#1d3b34", "#2b5544", "#3f7153", "#5f8f66"), flower: ["#e8d9b4", "#d98d6a", "#cfe3d0"], tree: "pine", fence: false, stream: -1 },
  ruins: { seed: 37, grass: ramp("#7c7a45", "#989455", "#b0aa66", "#c8c27f"), dirt: ramp("#8f6a4c", "#b08862", "#c9a47b", "#dec099"), stone: ramp("#7b6a5f", "#9b8878", "#b9a692", "#d4c4ae"), water: ramp("#3d6e6b", "#528a82", "#78aa9b", "#b4d4c2"), wood: ramp("#4b3327", "#6f4e39", "#93694b", "#b68a65"), leaf: ramp("#5b5a2e", "#7a763c", "#99924e", "#b9b06a"), flower: ["#f3dfb0", "#d97f5c", "#fff4da"], tree: "maple", fence: true, stream: 1, paved: 0.62 },
  volcano: { seed: 51, grass: ramp("#4a3f3c", "#5f504a", "#756258", "#8d7768"), dirt: ramp("#5b423a", "#785748", "#946e58", "#ae886c"), stone: ramp("#3c363c", "#544b50", "#6e6264", "#8a7b78"), water: ramp("#8e2f22", "#d2552a", "#f39a3c", "#ffe08a"), wood: ramp("#2b2023", "#463331", "#654a40", "#866453"), leaf: ramp("#4c2c2a", "#7a3f33", "#a85a3d", "#cf8350"), flower: ["#ffb65c", "#ff8a4c", "#ffe2a0"], tree: "bare", fence: true, stream: -1 },
  abyss: { seed: 67, grass: ramp("#3a3a63", "#4b4c7a", "#606392", "#7c80ad"), dirt: ramp("#584d76", "#73678f", "#8e83a8", "#aaa0c0"), stone: ramp("#3f4264", "#565a80", "#72779c", "#969bbb"), water: ramp("#1f2f5f", "#2e4a82", "#4c74a8", "#a9d3e6"), wood: ramp("#2c2440", "#463a5c", "#64557a", "#857698"), leaf: ramp("#2a3358", "#3a4a76", "#536a96", "#7a94b8"), flower: ["#cfe6ff", "#f7e8a0", "#b9a6ef"], tree: "willow", fence: true, stream: 1 },
};
export const TERRAIN = T;

/** 나무 · 바위 · 덤불 · 울타리 — 배경 그림(scenery)도 같은 것을 쓴다 */
export function tree(d, x, y, p, kind, s, seed) {
  const r = rng(seed);
  const trunk = (h, w) => { for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) d.px(x - Math.floor(w / 2) + i, y - j, p.wood[i === 0 ? 2 : i === w - 1 ? 0 : 1]); };
  if (kind === "pine") {
    trunk(Math.round(6 * s), 3);
    for (let k = 0; k < 4; k += 1) { const w = (11 - k * 2.3) * s, by = y - (5 + k * 5.2) * s; for (let j = 0; j < 7 * s; j += 1) { const hw = (w * (1 - j / (7.6 * s))); for (let i = -Math.round(hw); i <= Math.round(hw); i += 1) { const e = Math.abs(i) >= Math.round(hw) || j === 0; d.px(x + i, by - j, p.leaf[e ? 0 : i < -hw * 0.25 ? 3 - (j < 2 ? 1 : 0) : i > hw * 0.35 ? 1 : 2]); } } }
  } else if (kind === "bare") {
    trunk(Math.round(17 * s), 3);
    for (const [dx, dy, y0] of [[-8, -8, 9], [7, -9, 12], [-5, -7, 15], [5, -5, 7]]) d.line(x, y - y0 * s, x + dx * s, y - y0 * s + dy * s, p.wood[1], 1);
    for (let k = 0; k < 9; k += 1) d.px(x + (r() - 0.5) * 18 * s, y - (12 + r() * 12) * s, p.leaf[2 + (k % 2)]);
  } else {
    trunk(Math.round(8 * s), 4);
    const blobs = kind === "willow" ? [[-7, 15, 6, 6], [7, 15, 6, 6], [0, 19, 8, 7]] : [[-6, 13, 6.5, 5.5], [6, 13, 6.5, 5.5], [0, 18, 8, 7]];
    for (const [bx, by, rx, ry] of blobs) d.ell(x + bx * s, y - by * s, rx * s, ry * s, p.leaf);
    for (let k = 0; k < 14 * s; k += 1) { const a = r() * 6.28, q = r() * 7 * s; const px = Math.round(x + Math.cos(a) * q), py = Math.round(y - 16 * s + Math.sin(a) * q * 0.7); d.px(px, py, p.leaf[3]); d.px(px + 1, py + 1, p.leaf[1]); }
    if (kind === "willow") for (let k = -10; k <= 10; k += 3) { const len = 5 + r() * 6; for (let j = 0; j < len * s; j += 1) d.px(x + k * s, y - 12 * s + j, p.leaf[j % 3 === 0 ? 3 : 1]); }
  }
}
export function rock(d, x, y, r, ramp4, moss) { d.ell(x, y, r, r * 0.72, ramp4); d.line(x - r * 0.2, y - r * 0.1, x + r * 0.3, y + r * 0.35, ramp4[0]); if (moss) for (let i = -r * 0.6; i < r * 0.5; i += 1) { d.px(x + i, y - r * 0.62 + Math.abs(i) * 0.25, moss[3]); d.px(x + i, y - r * 0.62 + 1 + Math.abs(i) * 0.25, moss[2]); } }
export function bush(d, x, y, s, leaf) { d.ell(x - 4 * s, y, 4.5 * s, 3.6 * s, leaf); d.ell(x + 4 * s, y, 4.5 * s, 3.6 * s, leaf); d.ell(x, y - 2 * s, 5 * s, 4.4 * s, leaf); }
export function fence(d, x0, x1, y, wood) {
  for (let x = x0; x <= x1; x += 1) { d.px(x, y - 6, wood[3]); d.px(x, y - 5, wood[1]); d.px(x, y - 4, wood[0]); d.px(x, y - 2, wood[2]); d.px(x, y - 1, wood[0]); }
  for (let x = x0; x <= x1; x += 9) { d.rect(x, y - 9, 3, 11, wood[1]); d.rect(x, y - 9, 1, 11, wood[3]); d.rect(x + 2, y - 9, 1, 11, wood[0]); d.rect(x, y - 10, 2, 1, wood[3]); }
}

export function ground(id) {
  const p = T[id], d = new Dots(GW, GH), n = noise2(p.seed), r = rng(p.seed * 97);
  const path = (x) => { const c = 88 + Math.sin(x / 23 + p.seed) * 4 + (n(x / 18, 3) - 0.5) * 8; return [c - 27 - (n(x / 9, 9) - 0.5) * 6, c + 25 + (n(x / 8, 17) - 0.5) * 7]; };
  // 시냇물: 길 아래를 비스듬히. 돌바닥은 폐허만(길 전체) — 다른 곳은 흙길 한가운데 네모난 돌판이 몬스터 발밑에 떠 보여서 뺐다(2026-12-07)
  const stream = (x) => 148 + Math.sin(x / 19) * 5 + p.stream * (x - 80) * 0.16;
  const paveX = p.paved ? [-1, 161] : null;
  const mat = (x, y) => {
    const s = stream(x), w = 8 + n(x / 14, 41) * 4;
    if (Math.abs(y - s) < w) return "water";
    const [a, b] = path(x);
    if (y > a && y < b) { if (!paveX) return "dirt"; const inset = 5 + (n(x / 6, y / 6) * 5); return x > paveX[0] + inset && x < paveX[1] - inset && y > a + inset && y < b - inset ? "stone" : "dirt"; }
    return "grass";
  };
  const M = []; for (let y = 0; y < GH; y += 1) { const row = []; for (let x = 0; x < GW; x += 1) row.push(mat(x, y)); M.push(row); }
  const at = (x, y) => M[Math.max(0, Math.min(GH - 1, y))][Math.max(0, Math.min(GW - 1, x))];
  for (let y = 0; y < GH; y += 1) for (let x = 0; x < GW; x += 1) {
    const m = M[y][x], q = n(x / 26 + 5, y / 17);
    let c;
    if (m === "grass") c = p.grass[q > 0.6 ? 2 : 1];
    else if (m === "dirt") c = p.dirt[q > 0.42 ? 2 : 1];
    else if (m === "water") c = p.water[Math.abs(y - stream(x)) < 4 ? 1 : 2];
    else {   // 돌바닥 — 크고 작은 판돌(가까운 씨앗 둘의 거리 차가 작으면 틈)
      let d1 = 99, d2 = 99, who = 0;
      for (let gy = -1; gy <= 1; gy += 1) for (let gx = -1; gx <= 1; gx += 1) {
        const cx = Math.floor(x / 11) + gx, cy = Math.floor(y / 8) + gy, sx = (cx + 0.15 + n(cx * 7.1 + 3, cy * 5.3) * 0.7) * 11, sy = (cy + 0.15 + n(cx * 4.3, cy * 6.7 + 9) * 0.7) * 8;
        const q2 = Math.hypot(x - sx, (y - sy) * 1.35);
        if (q2 < d1) { d2 = d1; d1 = q2; who = cx * 31 + cy * 17; } else if (q2 < d2) d2 = q2;
      }
      const gap = d2 - d1;
      c = gap < 1.3 ? (n(x / 5, y / 5) > 0.6 ? p.grass[1] : p.dirt[0]) : p.stone[gap < 2.6 ? 1 : Math.abs(who) % 3 === 0 ? 3 : 2];
    }
    // 이음 가장자리: 풀은 길 · 물 위로 한 점 턱이 진다
    if (m !== "grass" && at(x, y - 1) === "grass") c = m === "water" ? p.dirt[0] : p.dirt[0];
    else if (m !== "grass" && at(x, y - 2) === "grass") c = m === "water" ? p.dirt[1] : p.dirt[1];
    else if (m === "grass" && at(x, y + 1) !== "grass") c = p.grass[3];
    else if (m === "grass" && (at(x - 1, y) !== "grass" || at(x + 1, y) !== "grass")) c = p.grass[0];
    else if (m === "dirt" && at(x, y + 1) === "grass") c = p.dirt[1];
    else if (m === "water" && at(x, y + 1) === "grass") c = p.water[3];
    else if (m === "stone" && at(x, y + 1) === "dirt") c = p.stone[0];
    d.px(x, y, c);
  }
  // 잔 무늬 — 격자마다 자리를 흔들어 고르게 흩는다
  for (let gy = 0; gy < GH; gy += 7) for (let gx = 0; gx < GW; gx += 8) {
    const x = gx + Math.floor(r() * 7), y = gy + Math.floor(r() * 6), m = at(x, y), k = r();
    if (m !== at(x + 3, y) || m !== at(x, y + 3) || m !== at(x, y - 3)) continue;
    if (m === "grass") { if (k < 0.5) { d.px(x, y, p.grass[3]); d.px(x + 1, y + 1, p.grass[0]); d.px(x - 1, y + 1, p.grass[0]); d.px(x, y + 1, p.grass[2]); } else if (k < 0.62) { const f = hex(p.flower[Math.floor(r() * 3)]); d.px(x, y - 1, f); d.px(x - 1, y, f); d.px(x + 1, y, f); d.px(x, y + 1, f); d.px(x, y, p.dirt[2]); d.px(x, y + 2, p.grass[0]); } else if (k < 0.75) { d.px(x, y, p.grass[2]); d.px(x + 1, y, p.grass[2]); } }
    else if (m === "dirt") { if (k < 0.3) { d.px(x, y, p.dirt[3]); d.px(x + 1, y, p.dirt[3]); d.px(x, y + 1, p.dirt[0]); d.px(x + 1, y + 1, p.dirt[0]); } else if (k < 0.5) { d.px(x, y, p.dirt[1]); d.px(x + 1, y, p.dirt[1]); } }
    else if (m === "water") { if (k < 0.6) for (let i = 0; i < 4; i += 1) d.px(x + i, y, p.water[3]); }
  }
  // 징검돌
  for (const sx of [44, 54, 64]) rock(d, sx, stream(sx) + 1, 3.6, p.stone);
  // 위 가장자리: 울타리 · 나무 · 덤불. 아래 가장자리: 바위 · 덤불
  if (p.fence) { fence(d, 4, 62, 20, p.wood); fence(d, 108, 158, 17, p.wood); }
  const edge = p.tree === "pine" ? [[12, 34], [36, 24], [66, 30], [118, 25], [146, 36]] : [[14, 42], [146, 40]];
  edge.forEach(([x, y], i) => tree(d, x, y, p, p.tree, p.tree === "pine" ? 0.95 : 1.15, p.seed + i));
  rock(d, 78, 28, 6, p.stone, p.grass); rock(d, 87, 31, 3.6, p.stone);
  bush(d, 100, 36, 0.9, p.leaf); bush(d, 34, 46, 0.8, p.leaf);
  rock(d, 20, 128, 5, p.stone, p.grass); bush(d, 138, 128, 1, p.leaf); rock(d, 100, 172, 6, p.stone, p.grass); bush(d, 30, 174, 1, p.leaf);
  return d.vivid();
}
