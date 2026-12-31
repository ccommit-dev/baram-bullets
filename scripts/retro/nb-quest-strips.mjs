// 나노바나나 3 퀘스트 미리보기 시트(4×4 장면, 초록 바탕) → 줄마다 4칸 띠(public/ui/quest-preview/<종류>.webp 960x190). 칸은 고른 격자로 자르고 줄마다 바닥을 맞춘다. 2026-12-31
//   node scripts/retro/nb-quest-strips.mjs <시트.png> <출력 폴더> <줄 이름 넷> [칸 너비=240] [칸 높이=190]
import sharp from "sharp";
import fs from "node:fs";
const [raw, outDir, namesArg, cwArg, chArg] = process.argv.slice(2);
const names = namesArg.split(","), ROWS = names.length, COLS = 4, CW = Number(cwArg ?? 240), CH = Number(chArg ?? 190);
const { data, info } = await sharp(raw).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width, H = info.height;
let br = 0, bg = 0, bb = 0, n = 0;
for (const [cx, cy] of [[4, 4], [W - 5, 4], [4, H - 5], [W - 5, H - 5]]) for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const o = ((cy + dy) * W + cx + dx) * 4; br += data[o]; bg += data[o + 1]; bb += data[o + 2]; n++; }
br /= n; bg /= n; bb /= n;
const isBg = (o) => { const r = data[o], g = data[o + 1], b = data[o + 2]; return Math.hypot(r - br, g - bg, b - bb) < 110 || (g > 150 && g - Math.max(r, b) > 70); };
const mask = new Uint8Array(W * H), st = [];
for (let x = 0; x < W; x++) st.push(x, 0, x, H - 1);
for (let y = 0; y < H; y++) st.push(0, y, W - 1, y);
while (st.length) { const y = st.pop(), x = st.pop(); if (x < 0 || y < 0 || x >= W || y >= H) continue; const i = y * W + x; if (mask[i] || !isBg(i * 4)) continue; mask[i] = 1; st.push(x + 1, y, x - 1, y, x, y + 1, x, y - 1); }
for (let i = 0; i < W * H; i++) if (!mask[i]) { const o = i * 4, r = data[o], g = data[o + 1], b = data[o + 2]; if (g > 170 && g - Math.max(r, b) > 90) mask[i] = 1; }
for (let i = 0; i < W * H; i++) {
  const o = i * 4;
  if (mask[i]) { data[o + 3] = 0; continue; }
  const r = data[o], g = data[o + 1], b = data[o + 2], m = Math.max(r, b);
  if (g > m + 12) { const x = i % W, y = (i / W) | 0; let near = false; for (let dy = -2; dy <= 2 && !near; dy++) for (let dx = -2; dx <= 2; dx++) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < W && yy < H && mask[yy * W + xx]) { near = true; break; } } if (near) { data[o + 3] = Math.max(0, Math.min(255, 255 - (g - m) * 2.2)); data[o + 1] = m; } }
}
const solid = (x, y) => data[(y * W + x) * 4 + 3] > 40;
fs.mkdirSync(outDir, { recursive: true });
const cellW = W / COLS, cellH = H / ROWS, out = [];
for (let r = 0; r < ROWS; r++) {
  const ya = Math.round(r * cellH), yb = Math.round((r + 1) * cellH) - 1;
  let top = yb, bot = ya;
  for (let y = ya; y <= yb; y++) { let c = 0; for (let x = 0; x < W; x += 2) if (solid(x, y)) c++; if (c > 2) { if (y < top) top = y; if (y > bot) bot = y; } }
  const h = bot - top + 1, s = Math.min(CW / cellW, (CH - 8) / h);
  const comps = [];
  for (let c = 0; c < COLS; c++) {
    const x0 = Math.round(c * cellW), w = Math.round(cellW), tw = Math.round(w * s), th = Math.round(h * s);
    const buf = await sharp(data, { raw: { width: W, height: H, channels: 4 } }).extract({ left: x0, top, width: Math.min(w, W - x0), height: h }).resize(tw, th, { kernel: "lanczos3" }).png().toBuffer();
    comps.push({ input: buf, left: c * CW + Math.round((CW - tw) / 2), top: CH - 4 - th });
  }
  await sharp({ create: { width: CW * COLS, height: CH, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(comps).webp({ quality: 90, alphaQuality: 95, effort: 6 }).toFile(`${outDir}/${names[r]}.webp`);
  out.push(`${names[r]} ${top}-${bot} s=${s.toFixed(2)}`);
}
console.log(out.join("\n"));
