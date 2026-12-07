// 성문 방어 배경 다섯 — 마을마다 다른 문(세로 180 × 263 · 가로 180 × 123). 문지기 주민이 곁에 선다
import { Dots, hex, noise2, ramp, rng } from "./dots.mjs";
import { npc } from "./npcs.mjs";
import { SKY, cairn } from "./scenery.mjs";
import { TERRAIN, bush, rock, tree } from "./terrain.mjs";
const THATCH = ramp("#6a4426", "#a06c34", "#cf9844", "#f0c468", "#ffe69c"), FIRE = ramp("#8a2a1c", "#d8512a", "#ff9a3c", "#ffe07a");

function lantern(d, x, y) { d.rect(x, y - 4, 1, 4, hex("#3a2620")); d.rect(x - 3, y, 7, 1, hex("#3a2620")); d.rect(x - 2, y + 1, 5, 6, FIRE[2]); d.rect(x - 1, y + 2, 3, 4, FIRE[3]); d.rect(x - 3, y + 7, 7, 1, hex("#3a2620")); }
function post(d, x, y, w, h, c) { for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) d.px(x + i, y - j, c[i === 0 || i === w - 1 ? 0 : i < w * 0.35 ? 3 : i > w * 0.7 ? 1 : 2]); for (let j = 6; j < h; j += 13) d.rect(x + 2 + ((j * 3) % Math.max(1, w - 5)), y - j, 2, 3, c[0]); }
function stones(d, x, y, w, h, c, n) { for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) { const r = Math.floor(j / 7), o = (r % 2) * 5, e = (i + o) % 11 === 0 || j % 7 === 0; d.px(x + i, y - j, c[e ? 0 : j % 7 === 6 || (i + o) % 11 === 1 ? 3 : n(Math.floor((i + o) / 11) * 3.1 + x, r * 2.7) > 0.5 ? 2 : 1]); } }
function roof(d, x, y, w, h, c) { for (let j = 0; j < h; j += 1) { const t = j / h, hw = Math.round(w * (1 - t * 0.55) + Math.max(0, 3 - j)); for (let i = -hw; i <= hw; i += 1) { const k = j === 0 || Math.abs(i) === hw || j === h - 1 ? 0 : (i + j * 2) % 6 === 0 ? 1 : i < -hw * 0.3 ? 4 : i > hw * 0.5 ? 2 : 3; d.px(x + i, y - j, c[Math.min(k, c.length - 1)]); } } }

export function gate(id, wide) {
  const w = 180, h = wide ? 123 : 263, p = TERRAIN[id], q = SKY[id], d = new Dots(w, h), n = noise2(p.seed + 31), r = rng(p.seed * 7), gy = h - (wide ? 16 : 52), bands = q.sky.map(hex), s = wide ? 0.62 : 1;
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) { const f = (y / gy) * (bands.length - 1), k = Math.min(bands.length - 1, Math.floor(f)); d.px(x, y, bands[Math.min(bands.length - 1, f - k > 0.8 && (x + y * 2) % 4 === 0 ? k + 1 : k)]); }
  if (id === "abyss") for (let k = 0; k < 70; k += 1) d.px(r() * w, r() * gy * 0.6, hex("#dfe8ff"));
  if (q.orb) d.ell(wide ? 150 : 138, wide ? 20 : 44, wide ? 10 : 17, wide ? 10 : 17, [hex(q.orb[0]), hex(q.orb[0])], { edge: false });
  else if (id === "volcano") for (let k = 0; k < 50; k += 1) d.px(r() * w, r() * gy, FIRE[2 + (k % 2)]);
  q.ridge.forEach((c, k) => { const col = hex(c); for (let x = 0; x < w; x += 1) { const top = gy - (wide ? 52 : 120) + k * (wide ? 13 : 30) + Math.sin(x / (18 + k * 6) + p.seed + k) * (wide ? 6 : 12) + (n(x / 5, k * 7) - 0.5) * 6; for (let y = Math.round(top); y < gy; y += 1) d.px(x, y, y - top < 2 ? col.map((v) => Math.min(255, v + 18)) : col); } });
  for (let x = 2; x < w; x += wide ? 13 : 17) if (id !== "volcano" && id !== "ruins") tree(d, x, gy - (wide ? 4 : 8), p, p.tree === "pine" ? "pine" : "round", (wide ? 0.8 : 1.5) + r() * 0.3, x);
  for (let y = gy; y < h; y += 1) for (let x = 0; x < w; x += 1) { const hw = 24 + (y - gy) * 0.5; d.px(x, y, Math.abs(x - 90) < hw ? p.dirt[Math.abs(x - 90) > hw - 2 ? 0 : n(x / 8, y / 4) > 0.5 ? 3 : 2] : p.grass[y === gy ? 3 : n(x / 11, y / 6) > 0.55 ? 2 : 1]); }
  // 성벽과 문 — 원점은 가운데 바닥
  const U = (v) => Math.round(v * s), stone = id === "ruins" || id === "volcano" || id === "abyss", H = U(96);
  if (stone) { stones(d, 0, gy, w, U(50), p.stone, n); for (let x = 0; x < w; x += 14) d.rect(x, gy - U(50) - 5, 8, 5, p.stone[2]); } else for (let x = 0; x < w; x += 8) { const hh = U(52) + ((x * 7) % 5); post(d, x, gy, 8, hh, p.wood); d.poly([[x, gy - hh + 1], [x + 4, gy - hh - 6], [x + 8, gy - hh + 1]], p.wood); }
  const door = U(34), tw = U(17);
  for (const side of [-1, 1]) { const x = side < 0 ? 90 - door - tw : 90 + door; if (stone) stones(d, x, gy, tw, H, p.stone, n); else post(d, x, gy, tw, H, p.wood); stones(d, x - 2, gy, tw + 4, U(16), p.stone, n); }
  for (let j = 0; j < U(78); j += 1) for (let i = -door; i < door; i += 1) { const m = (i + door) % 10; d.px(90 + i, gy - j, i === 0 || i === -1 ? hex("#2a1a18") : m === 0 ? p.wood[0] : m === 1 ? p.wood[3] : p.wood[n(i / 2, j / 9) > 0.6 ? 1 : 2]); }
  for (const j of [U(14), U(60)]) { d.rect(90 - door, gy - j, door * 2, 4, p.stone[1]); d.rect(90 - door, gy - j, door * 2, 1, p.stone[3]); for (let i = -door + 4; i < door; i += 9) d.px(90 + i, gy - j + 2, p.stone[3]); }
  const RING = ramp("#5a3410", "#a8661c", "#e8a83c", "#ffe08a");   // 문고리 — 판 · 고리 · 빛 한 점
  for (const side of [-1, 1]) { const cx = 90 + side * U(7), cy = gy - U(38); d.ell(cx, cy - U(3.5), Math.max(2, U(2.5)), Math.max(2, U(2.5)), RING); for (let q = 0; q < 6.28; q += 0.06) { const rr = U(4), x = cx + Math.cos(q) * rr, y = cy + U(1) + Math.sin(q) * rr; d.px(x, y + 1, RING[0]); d.px(x, y, q > 3.3 && q < 5.6 ? RING[3] : RING[1]); } d.px(cx - 1, cy - U(5), RING[3]); }
  d.rect(90 - door - tw - 3, gy - H + 2, (door + tw) * 2 + 6, U(16), p.wood[1]); d.rect(90 - door - tw - 3, gy - H + 2, (door + tw) * 2 + 6, 2, p.wood[3]);
  roof(d, 90, gy - H + 2, door + tw + U(16), U(34), THATCH.map((c) => c.map((v, i) => Math.round(v * 0.76 + p.leaf[2][i] * 0.24))));
  // 현판 — 비버 앞니 문장
  d.rect(90 - 11, gy - H + 4, 22, U(16) - 2, hex("#2a1a18")); d.rect(90 - 10, gy - H + 5, 20, U(16) - 4, hex("#ffe6a8")); d.rect(87, gy - H + 6, 3, Math.max(3, U(9)), hex("#fffdf4")); d.rect(91, gy - H + 6, 3, Math.max(3, U(9)), hex("#fffdf4")); d.rect(90, gy - H + 6, 1, Math.max(3, U(9)), hex("#8a5a38"));
  lantern(d, 90 - door - tw - 6, gy - H + U(26)); lantern(d, 90 + door + tw + 5, gy - H + U(26));
  if (id === "ruins") { cairn(d, 16, gy + 4, 6, wide ? 0.7 : 1.3, p.stone); cairn(d, 166, gy + 4, 5, wide ? 0.6 : 1.1, p.stone); }
  if (id === "volcano") for (const x of [22, 158]) { d.ell(x, gy, 9, 5, p.stone); d.poly([[x - 6, gy - 2], [x - 3, gy - 14], [x, gy - 8], [x + 3, gy - 18], [x + 6, gy - 2]], FIRE); }
  if (id === "abyss") for (const x of [14, 166]) tree(d, x, gy + 5, p, "willow", wide ? 1 : 1.7, x);
  rock(d, 12, gy + 9, 6, p.stone, p.grass); bush(d, 168, gy + 10, 1, p.leaf);
  d.vivid();
  const who = { meadow: ["frog", "otter"], forest: ["frog", "hog"], ruins: ["frog", "crane"], volcano: ["frog", "badger"], abyss: ["frog", "mole"] }[id];
  npc(d, who[0], 90 - door - tw - 1, gy + 8); npc(d, who[1], 90 + door + tw + 3, gy + 8, true);
  return d;
}
