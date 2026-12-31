// 나노바나나 3 격자 시트(초록 바탕) → 줄마다 4칸 띠(발 아래 가운데 맞춤) — 목동 런의 걷는 목동(public/ui/herd/hero), 나담 사수(public/nadam/archer). 2026-12-31
//   node scripts/retro/nb-sheet-strips.mjs <시트.png> <출력 폴더> <줄 이름1,줄 이름2,...> [칸 수=4] [칸 크기=200] [몸 높이 비율=0.6]
//   캐릭터 시트 한 장 = 두 명 × (몰이 막대 달리기 줄 · 활쏘기 줄)
import sharp from "sharp";
import fs from "node:fs";
const [raw, outDir, namesArg, colsArg, cellArg, bodyArg] = process.argv.slice(2);
const names = namesArg.split(","), ROWS = names.length, COLS = Number(colsArg ?? 4), CELL = Number(cellArg ?? 200), BODY = Number(bodyArg ?? 0.6);
const { data, info } = await sharp(raw).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width, H = info.height;
const px = (x, y) => (y * W + x) * 4;
// 바탕색 = 네 귀퉁이 평균
let br = 0, bg = 0, bb = 0, n = 0;
for (const [cx, cy] of [[4, 4], [W - 5, 4], [4, H - 5], [W - 5, H - 5]]) for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const o = px(cx + dx, cy + dy); br += data[o]; bg += data[o + 1]; bb += data[o + 2]; n++; }
br /= n; bg /= n; bb /= n;
const isBg = (o) => { const r = data[o], g = data[o + 1], b = data[o + 2]; const d = Math.hypot(r - br, g - bg, b - bb); return d < 110 || (g > 150 && g - Math.max(r, b) > 70); };
const mask = new Uint8Array(W * H);   // 1 = 바탕
const st = [];
for (let x = 0; x < W; x++) { st.push(x, 0, x, H - 1); }
for (let y = 0; y < H; y++) { st.push(0, y, W - 1, y); }
while (st.length) {
  const y = st.pop(), x = st.pop();
  if (x < 0 || y < 0 || x >= W || y >= H) continue;
  const i = y * W + x;
  if (mask[i] || !isBg(i * 4)) continue;
  mask[i] = 1;
  st.push(x + 1, y, x - 1, y, x, y + 1, x, y - 1);
}
// 몸 안에 갇힌 초록(팔 사이 틈)도 바탕으로
for (let i = 0; i < W * H; i++) if (!mask[i]) { const o = i * 4, r = data[o], g = data[o + 1], b = data[o + 2]; if (g > 170 && g - Math.max(r, b) > 90) mask[i] = 1; }
for (let i = 0; i < W * H; i++) {
  const o = i * 4;
  if (mask[i]) { data[o + 3] = 0; continue; }
  const r = data[o], g = data[o + 1], b = data[o + 2], m = Math.max(r, b);
  if (g > m + 12) {   // 가장자리 초록 번짐 걷기
    const x = i % W, y = (i / W) | 0;
    let near = false;
    for (let dy = -2; dy <= 2 && !near; dy++) for (let dx = -2; dx <= 2; dx++) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < W && yy < H && mask[yy * W + xx]) { near = true; break; } }
    if (near) { data[o + 3] = Math.max(0, Math.min(255, 255 - (g - m) * 2.2)); data[o + 1] = m; }
  }
}
const solid = (x, y) => data[px(x, y) + 3] > 40;
// 띠 찾기 — 빈 줄로 나뉜 덩어리. 개수가 안 맞으면 고르게 나눈다
function bands(len, count, full, want) {
  const runs = []; let s = -1;
  for (let i = 0; i < len; i++) { const on = count(i) > 0; if (on && s < 0) s = i; if ((!on || i === len - 1) && s >= 0) { runs.push([s, on ? i : i - 1]); s = -1; } }
  let rs = runs.filter(([a, b]) => b - a > 2);
  // 가까운 조각(떨어진 화살 · 막대 끝)은 이웃에 붙인다
  while (rs.length > want) {
    let bi = -1, bgap = 1e9;
    for (let i = 0; i < rs.length - 1; i++) { const gap = rs[i + 1][0] - rs[i][1]; if (gap < bgap) { bgap = gap; bi = i; } }
    rs.splice(bi, 2, [rs[bi][0], rs[bi + 1][1]]);
  }
  if (rs.length !== want) return Array.from({ length: want }, (_, i) => [Math.round((i * full) / want), Math.round(((i + 1) * full) / want) - 1]);
  return rs;
}
const rowBands = bands(H, (y) => { let c = 0; for (let x = 0; x < W; x += 2) if (solid(x, y)) c++; return c > 1 ? c : 0; }, H, ROWS);
fs.mkdirSync(outDir, { recursive: true });
const report = [];
for (let r = 0; r < ROWS; r++) {
  const [y0, y1] = rowBands[r];
  const colBands = bands(W, (x) => { let c = 0; for (let y = y0; y <= y1; y++) if (solid(x, y)) c++; return c > 1 ? c : 0; }, W, COLS);
  const frames = colBands.map(([x0, x1]) => {
    let top = y1, bot = y0, l = x1, rr = x0;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (solid(x, y)) { if (y < top) top = y; if (y > bot) bot = y; if (x < l) l = x; if (x > rr) rr = x; }
    const h = bot - top + 1, xs = [];
    for (let y = top + Math.round(h * 0.45); y <= top + Math.round(h * 0.9); y++) for (let x = l; x <= rr; x++) if (solid(x, y)) xs.push(x);
    xs.sort((a, b) => a - b);
    return { l, r: rr, top, bot, h, ax: xs[xs.length >> 1] ?? (l + rr) / 2 };
  });
  const bodyH = Math.min(...frames.map((f) => f.h));
  let s = (CELL * BODY) / bodyH;
  for (const f of frames) s = Math.min(s, (CELL - 6) / f.h, (CELL / 2 - 3) / Math.max(1, f.ax - f.l), (CELL / 2 - 3) / Math.max(1, f.r - f.ax));
  const comps = [];
  for (const [i, f] of frames.entries()) {
    const w = f.r - f.l + 1, tw = Math.max(1, Math.round(w * s)), th = Math.max(1, Math.round(f.h * s));
    const buf = await sharp(data, { raw: { width: W, height: H, channels: 4 } }).extract({ left: f.l, top: f.top, width: w, height: f.h }).resize(tw, th, { kernel: "lanczos3" }).png().toBuffer();
    comps.push({ input: buf, left: Math.max(0, Math.min(CELL * COLS - tw, i * CELL + Math.round(CELL / 2 - (f.ax - f.l) * s))), top: Math.max(0, CELL - 4 - th) });
  }
  await sharp({ create: { width: CELL * COLS, height: CELL, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(comps).webp({ quality: 90, alphaQuality: 95, effort: 6 }).toFile(`${outDir}/${names[r]}.webp`);
  report.push(`${names[r]} s=${s.toFixed(2)} h=${frames.map((f) => f.h).join("/")}`);
}
console.log(`bg ${br | 0},${bg | 0},${bb | 0}  rows ${rowBands.map((b) => b.join("-")).join(" ")}\n` + report.join("\n"));
