// 사냥터 위쪽 배경 — 산골 마을 다섯 곳(176 × 120). 비버들이 통나무와 억새로 지은 둥근 '둥지집'이 이 마을의 얼굴이다.
import { Dots, hex, noise2, ramp, rng } from "./dots.mjs";
import { npc } from "./npcs.mjs";
import { TERRAIN, bush, fence, rock, tree } from "./terrain.mjs";

export const SW = 176, SH = 120;
export const SKY = {
  meadow: { sky: ["#f7e3c0", "#f3d3b0", "#dcd6c0", "#b4d0cf", "#8fc0cb"].reverse(), ridge: ["#8fb3b0", "#6f9c90", "#517f69"], orb: ["#fff3cf", 132, 24, 9] },
  forest: { sky: ["#8fb0a6", "#a2bfb0", "#b7cdba", "#cbd8c4", "#d9e0cd"], ridge: ["#8da99a", "#6b8c7c", "#4a6f5f"], orb: null },
  ruins: { sky: ["#d98f62", "#e6a873", "#efc08a", "#f5d5a5", "#f9e4c1"], ridge: ["#c79a7e", "#a67a63", "#85604f"], orb: ["#fff0c0", 40, 30, 11] },
  volcano: { sky: ["#3c2730", "#5b3437", "#85473c", "#b5633f", "#de8a49"], ridge: ["#7a4640", "#573338", "#3b262e"], orb: null },
  abyss: { sky: ["#141a3c", "#1e2752", "#2c396b", "#3f5083", "#59709c"], ridge: ["#3a4a7a", "#2c3864", "#20294e"], orb: ["#f6f2cf", 44, 26, 12] },
};

/** 둥지집 — 통나무 벽 위 둥근 억새 지붕, 가운데 문, 옆에 등 */
export function lodge(d, x, y, s, p, glow, seed) {
  const r = rng(seed), w = Math.round(17 * s), h = Math.round(11 * s);
  const thatch = ramp("#4e3a2a", "#80603a", "#a98549", "#cdab66", "#e6cd8c").map((c) => c.map((v, i) => Math.round(v * 0.7 + p.wood[2][i] * 0.3)));
  for (let j = 0; j < h; j += 1) for (let i = -w + 3; i <= w - 3; i += 1) d.px(x + i, y - j, p.wood[j % 4 === 0 ? 0 : j % 4 === 3 ? 3 : i < 0 ? 2 : 1]);
  for (const i of [-w + 3, w - 5]) d.rect(x + i, y - h, 3, h + 1, p.wood[1]);
  // 문 · 창
  d.rect(x - 3, y - h + 2, 7, h - 1, p.wood[0]); d.rect(x - 2, y - h + 3, 5, h - 2, glow ? hex("#ffcf73") : hex("#3a2a2a"));
  if (s > 0.8) for (const i of [-w + 8, w - 11]) { d.rect(x + i, y - h + 3, 5, 4, p.wood[0]); d.rect(x + i + 1, y - h + 4, 3, 2, hex(glow ? "#ffdf93" : "#c7dcd0")); }
  // 지붕
  const top = Math.round(15 * s);
  for (let j = 0; j < top; j += 1) { const hw = Math.round((w + 3) * Math.sqrt(1 - (j / top) ** 2 * 0.96)); for (let i = -hw; i <= hw; i += 1) { const k = j === 0 || Math.abs(i) >= hw ? 0 : i < -hw * 0.3 ? 4 : i > hw * 0.45 ? 1 : 3; d.px(x + i, y - h - j, thatch[(j % 5 === 0 || r() < 0.1) && k > 0 ? Math.max(1, k - 1) : k]); } }
  for (let i = -3; i <= 3; i += 1) d.px(x + i, y - h - top, thatch[0]);
  d.rect(x - 1, y - h - top - 3, 2, 3, p.wood[1]);
  if (glow) { d.px(x - w - 1, y - h + 1, p.wood[0]); d.rect(x - w - 2, y - h + 2, 3, 4, hex("#ffb84d")); d.px(x - w - 1, y - h + 3, hex("#fff2b8")); }
}
/** 물레방아 */
function wheel(d, x, y, r, w) { for (let a = 0; a < 6.283; a += 0.04) { d.px(x + Math.cos(a) * r, y + Math.sin(a) * r, w[0]); d.px(x + Math.cos(a) * (r - 1), y + Math.sin(a) * (r - 1), w[2]); d.px(x + Math.cos(a) * (r - 2), y + Math.sin(a) * (r - 2), w[1]); } for (let k = 0; k < 8; k += 1) { const a = (k * Math.PI) / 4 + 0.2; d.line(x, y, x + Math.cos(a) * (r + 2), y + Math.sin(a) * (r + 2), w[k % 2 ? 1 : 2]); } d.rect(x - 1, y - 1, 3, 3, w[0]); }
/** 쌓은 돌 더미 */
export function cairn(d, x, y, n, s, st) { for (let k = 0; k < n; k += 1) { const r = (9 - k * (7 / n)) * s; d.ell(x + (k % 2 ? 1 : -1), y - k * 5.4 * s, r, 3.4 * s, st); } }
/** 숯가마 */
export function kiln(d, x, y, s, p, r) { d.ell(x, y - 8 * s, 17 * s, 14 * s, p.stone); d.rect(x - 18 * s, y, 37 * s, 8 * s, p.grass[1]); for (let k = 0; k < 10; k += 1) d.line(x - 12 * s + k * 3 * s, y - 14 * s + (k % 3) * 4, x - 9 * s + k * 3 * s, y - 14 * s + (k % 3) * 4, p.stone[0]); d.ell(x, y - 2 * s, 5.5 * s, 6 * s, ramp("#1f1416", "#c8452a", "#f58a34", "#ffd46b")); d.rect(x - 6 * s, y, 13 * s, 5 * s, p.grass[1]); for (let k = 0; k < 16; k += 1) d.ell(x + 8 * s + Math.sin(k / 2.4) * 3 + k * 0.7, y - 23 * s - k * 3, 2 + k * 0.28, 1.6 + k * 0.22, ramp("#6d4a48", "#7d5751", "#8f665b"), { edge: false }); void r; }

export function scenery(id) {
  const p = TERRAIN[id], q = SKY[id], d = new Dots(SW, SH), n = noise2(p.seed + 5), r = rng(p.seed * 13);
  const bands = q.sky.map(hex), horizon = 84;
  for (let y = 0; y < SH; y += 1) for (let x = 0; x < SW; x += 1) { const f = (y / horizon) * (bands.length - 1), k = Math.min(bands.length - 1, Math.floor(f)); d.px(x, y, bands[Math.min(bands.length - 1, f - k > 0.72 && (x + y * 2) % 4 === 0 ? k + 1 : k)]); }
  if (id === "abyss") for (let k = 0; k < 46; k += 1) d.px(r() * SW, r() * 54, hex(k % 4 ? "#8fa5cf" : "#f3f2dc"));
  if (q.orb) { const [c, x, y, rr] = q.orb; d.ell(x, y, rr, rr, [hex(c), hex(c)], { edge: false }); if (id === "abyss") { d.ell(x + 3, y - 2, 2, 2, [hex("#d9d7b4"), hex("#d9d7b4")], { edge: false }); d.ell(x - 4, y + 3, 3, 2, [hex("#d9d7b4"), hex("#d9d7b4")], { edge: false }); } }
  // 구름 — 납작한 덩이
  if (id !== "abyss" && id !== "volcano") for (const [cx, cy, w] of [[30, 16, 16], [96, 11, 20], [152, 40, 13]]) for (let i = -w; i <= w; i += 1) { const t = Math.sqrt(1 - (i / w) ** 2) * (3 + n(i / 5 + cx, 2) * 4); for (let j = 0; j < t; j += 1) d.px(cx + i, cy - j, hex(j > t - 2 ? "#fffaf0" : "#f2ebdd")); d.px(cx + i, cy + 1, bands[Math.min(4, 2)].map((v) => Math.round(v * 0.93))); }
  // 산 세 겹
  q.ridge.forEach((c, k) => { const col = hex(c), hi = col.map((v) => Math.min(255, v + 14)), lo = col.map((v) => Math.max(0, v - 12)); for (let x = 0; x < SW; x += 1) { const top = 38 + k * 14 + Math.sin(x / (17 + k * 5) + p.seed + k * 2) * (12 - k * 3) + Math.sin(x / 7 + k * 3 + p.seed) * 3 + (n(x / 5, k * 9) - 0.5) * 5; for (let y = Math.round(top); y < SH; y += 1) { const s = n(x / 7 + y / 9, (y - top) / 11 + k * 5); d.px(x, y, y - top < 2 ? hi : s > 0.64 ? lo : col); } if (k === 2 && x % 5 === 0 && id !== "volcano") tree(d, x, top + 5, { ...p, leaf: p.leaf.map((v) => v.map((u, i) => Math.round(u * 0.55 + col[i] * 0.45))) }, "pine", 0.42, x); } });
  // 마을 땅
  for (let x = 0; x < SW; x += 1) { const top = horizon + Math.sin(x / 21 + p.seed) * 2; for (let y = Math.round(top); y < SH; y += 1) d.px(x, y, y - top < 1 ? p.grass[3] : p.grass[n(x / 12, y / 6) > 0.58 ? 2 : 1]); }
  const road = (x, w) => { for (let y = horizon + 1; y < SH; y += 1) { const t = (y - horizon) / (SH - horizon), c = x + (88 - x) * t + Math.sin(t * 5) * 4, hw = w * (0.35 + t); for (let i = -hw; i <= hw; i += 1) d.px(c + i, y, p.dirt[Math.abs(i) > hw - 1 ? 0 : n((c + i) / 5, y / 4) > 0.5 ? 2 : 3]); } };
  const glow = id === "abyss" || id === "volcano" || id === "forest";
  if (id === "meadow") {
    road(84, 9); lodge(d, 48, 95, 0.75, p, false, 3); lodge(d, 126, 96, 1.15, p, false, 5); d.rect(92, 104, 20, 4, p.water[1]); wheel(d, 100, 93, 10, p.wood); lodge(d, 22, 103, 1, p, false, 8);
    fence(d, 34, 66, 112, p.wood); fence(d, 112, 170, 115, p.wood); tree(d, 164, 104, p, "round", 1.25, 4); tree(d, 4, 98, p, "round", 1, 2); bush(d, 76, 112, 0.9, p.leaf);
  } else if (id === "forest") {
    for (let k = 0; k < 9; k += 1) tree(d, 6 + k * 20 + r() * 6, 88 + (k % 3) * 2, p, "pine", 1.35 + r() * 0.4, k);
    for (let y = 70; y < 88; y += 1) for (let x = 0; x < SW; x += 1) if (n(x / 22, y / 5) > 0.56) d.px(x, y, hex(n(x / 9, y / 3) > 0.5 ? "#c4d5c2" : "#b3c8b6"));
    road(92, 8); lodge(d, 110, 98, 1.05, p, true, 5); lodge(d, 40, 96, 0.8, p, true, 9); rock(d, 70, 104, 6, p.stone, p.grass); tree(d, 160, 112, p, "pine", 1.9, 3); tree(d, 10, 112, p, "pine", 1.7, 6); bush(d, 136, 110, 1, p.leaf);
  } else if (id === "ruins") {
    road(88, 13); for (const [x, y, k, s] of [[36, 98, 6, 1.25], [66, 94, 4, 0.8], [122, 95, 5, 0.95], [150, 102, 7, 1.35]]) cairn(d, x, y, k, s, p.stone);
    for (let x = 84; x < 112; x += 6) d.rect(x, 90 - ((x * 7) % 5), 5, 6 + ((x * 7) % 5), p.stone[1 + (x % 2)]); lodge(d, 94, 99, 0.7, p, false, 6); tree(d, 12, 104, p, "maple", 1.2, 4); tree(d, 170, 94, p, "maple", 0.9, 9); rock(d, 56, 110, 6, p.stone); rock(d, 128, 112, 5, p.stone, p.grass);
  } else if (id === "volcano") {
    road(88, 10); kiln(d, 40, 98, 1.15, p, r); kiln(d, 136, 94, 0.9, p, r); lodge(d, 92, 98, 0.85, p, true, 3); for (let k = 0; k < 5; k += 1) for (let j = 0; j < 4 - (k % 3); j += 1) d.ell(66 + k * 4, 110 - j * 4, 2, 2, p.wood); tree(d, 168, 108, p, "bare", 1.5, 4); tree(d, 8, 104, p, "bare", 1.3, 6); for (let k = 0; k < 30; k += 1) d.px(r() * SW, 20 + r() * 66, hex(k % 2 ? "#ffb65c" : "#ff7d45"));
  } else {
    for (let y = 76; y < 98; y += 1) for (let x = 0; x < SW; x += 1) d.px(x, y, p.water[(Math.abs(x - 44) < 11 - (y - 76) * 0.2 && n(x / 3, y / 1.2) > 0.38) ? 3 : n(x / 13, y / 2) > 0.62 ? 2 : 1]);
    for (let x = 0; x < SW; x += 1) { d.px(x, 98, p.grass[3]); d.px(x, 97, p.dirt[0]); }
    for (let x = 92; x < 146; x += 1) { d.px(x, 90, p.wood[3]); d.px(x, 91, p.wood[1]); d.px(x, 92, p.wood[0]); if (x % 10 === 2) d.rect(x, 90, 2, 10, p.wood[0]); } lodge(d, 118, 90, 0.95, p, true, 4); road(60, 7); lodge(d, 26, 109, 1, p, true, 8); tree(d, 164, 110, p, "willow", 1.5, 2); for (const [x, y] of [[74, 84], [82, 94], [60, 88], [152, 86]]) { d.rect(x, y, 4, 3, hex("#ffbf57")); d.px(x + 1, y + 1, hex("#fff3b5")); d.rect(x, y + 4, 4, 1, p.water[3]); }
  }
  // 마을 주민 둘 — 새 색으로 올린 배경 위에
  d.vivid();
  for (const [who, x, y, flip] of { meadow: [["otter", 74, 106], ["hog", 148, 110, true]], forest: [["hog", 62, 108], ["frog", 134, 112, true]], ruins: [["crane", 74, 110], ["otter", 116, 112, true]], volcano: [["badger", 58, 112], ["mole", 116, 110, true]], abyss: [["mole", 76, 112], ["crane", 140, 112, true]] }[id]) npc(d, who, x, y, flip);
  return d;
}
