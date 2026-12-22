// 나노바나나 3 무기 등급 시트(6열 × 4줄: 검 · 창 · 활 · 지팡이, 왼쪽 → 오른쪽 R … UUR, 초록 바탕) → 장비 칸 아이콘 icon-<kind>-g<0..5>.png
// 칸 아이콘은 예전부터 45° 비스듬한 그림(weaponBadgePath)이라 똑바로 선 원본을 시계 방향 45° 돌려 넣는다.
// node scripts/retro/nb-weapon-badges.mjs
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const SRC = path.join(ROOT, "scripts/retro/vendor/nanobanana/weapons-tier.webp");
const OUT = path.join(ROOT, "public/skinpacks/retro/gear");
const ROWS = ["sword", "spear", "bow", "staff"];
const X0 = 100, CW = 190, CH = 189, SIZE = 64, PAD = 0.05; // 왼쪽 100px 안은 생성기 표시라 뺀다

const { data, info } = await sharp(SRC).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
for (let i = 0; i < data.length; i += 4) {
  const r = data[i], g = data[i + 1], b = data[i + 2], d = g - Math.max(r, b);
  if (d > 70) data[i + 3] = 0;
  else if (d > 30) { data[i + 3] = Math.round((255 * (70 - d)) / 40); data[i + 1] = Math.max(r, b); }
}
const keyed = await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
const clear = { r: 0, g: 0, b: 0, alpha: 0 };
const inner = Math.round(SIZE * (1 - PAD * 2));

for (const [row, kind] of ROWS.entries()) {
  for (let g = 0; g < 6; g++) {
    const left = X0 + g * CW, top = row * CH;
    const cell = await sharp(keyed).extract({ left, top, width: Math.min(CW, info.width - left), height: Math.min(CH, info.height - top) }).png().toBuffer();
    const upright = await sharp(cell).trim({ threshold: 1 }).png().toBuffer();
    const tilted = await sharp(await sharp(upright).rotate(45, { background: clear }).png().toBuffer()).trim({ threshold: 1 }).png().toBuffer();
    const fit = await sharp(tilted).resize(inner, inner, { fit: "inside", kernel: sharp.kernel.lanczos3 }).png().toBuffer();
    const m = await sharp(fit).metadata();
    await sharp({ create: { width: SIZE, height: SIZE, channels: 4, background: clear } })
      .composite([{ input: fit, left: Math.floor((SIZE - m.width) / 2), top: Math.floor((SIZE - m.height) / 2) }])
      .png({ compressionLevel: 9 })
      .toFile(path.join(OUT, `icon-${kind}-g${g}.png`));
  }
}
console.log("nb-weapon-badges: 24 icons →", path.relative(ROOT, OUT));
