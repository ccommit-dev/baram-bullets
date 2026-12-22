// 나노바나나 3 무기 등급 시트(6열 × 4줄: 검 · 창 · 활 · 지팡이, 왼쪽 → 오른쪽 R … UUR, 자홍 바탕) → 장비 칸 아이콘 icon-<kind>-g<0..5>.png
// 2026-12-22 초원풍으로 다시 그림(사용자: "R~UUR 그림을 초원풍으로 다시 그리기") — 곡도 · 술 단 기병창 · 각궁 · 말머리 무당 지팡이, 재료만 무쇠 → 청동 → 은 → 금 → 금 · 터키석 → 백금 · 하늘색 칠보.
// 칸 경계는 예상 자리 ±12% 안에서 그림이 가장 적은 줄로 잡는다(nb-gear-plus.mjs 와 같은 방식).
// 칸 아이콘은 예전부터 45° 비스듬한 그림(weaponBadgePath)이라 똑바로 선 원본을 시계 방향 45° 돌려 넣는다.
// node scripts/retro/nb-weapon-badges.mjs
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const SRC = path.join(ROOT, "scripts/retro/vendor/nanobanana/weapons-steppe.png");
const OUT = path.join(ROOT, "public/skinpacks/retro/gear");
const ROWS = ["sword", "spear", "bow", "staff"];
const SIZE = 64, PAD = 0.05;

const { data, info } = await sharp(SRC).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
// 자홍 바탕 빼기 — 바탕 점은 투명, 가장자리에 섞인 자홍은 빨강 · 파랑에서 덜어 낸다(nb-gear-plus.mjs 와 같은 판정)
const isKey = (r, g, b) => (r > 170 && b > 170 && g < 110 && Math.abs(r - b) < 80) || (r > 150 && b > 120 && g < r - 70 && g < b - 50);
for (let i = 0; i < data.length; i += 4) {
  const r = data[i], g = data[i + 1], b = data[i + 2];
  if (isKey(r, g, b)) { data[i + 3] = 0; continue; }
  const spill = Math.max(0, Math.min(r, b) - g);
  data[i] = r - spill; data[i + 2] = b - spill;
}
const cuts = (n, horizontal) => {
  const len = horizontal ? info.width : info.height, other = horizontal ? info.height : info.width, prof = new Float64Array(len);
  for (let a = 0; a < len; a++) for (let b = 0; b < other; b++) if (data[((horizontal ? b : a) * info.width + (horizontal ? a : b)) * 4 + 3]) prof[a]++;
  const at = [0];
  for (let i = 1; i < n; i++) {
    const c = (len * i) / n, w = (len / n) * 0.12; let best = Math.round(c);
    for (let a = Math.round(c - w); a <= Math.round(c + w); a++) if (prof[a] < prof[best]) best = a;
    at.push(best);
  }
  return [...at, len];
};
const XS = cuts(6, true), YS = cuts(ROWS.length, false);
const keyed = await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
const clear = { r: 0, g: 0, b: 0, alpha: 0 };
const inner = Math.round(SIZE * (1 - PAD * 2));

for (const [row, kind] of ROWS.entries()) {
  for (let g = 0; g < 6; g++) {
    const left = XS[g], top = YS[row];
    const cell = await sharp(keyed).extract({ left, top, width: XS[g + 1] - left, height: YS[row + 1] - top }).png().toBuffer();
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
