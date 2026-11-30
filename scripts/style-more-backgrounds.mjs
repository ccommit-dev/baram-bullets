/**
 * 나머지 배경도 사냥터 배경과 같은 그림결로 (2026-11-30, 사용자 추천 1번 "배경 계열 결 맞추기" → "순서대로 수정 시작")
 *   node scripts/style-more-backgrounds.mjs
 * 성문 방어 장 배경(public/dodge/bg · 10장) · 허브/대장간 바탕(public/ui/bg · 2장) · 모험 카드(public/ui/content-cards · 6장)는
 * 10월 원본 그대로라, scripts/style-backgrounds.mjs 를 거친 사냥터 배경과 질감 · 색 단이 달랐다.
 * 같은 처리: 잔결 지우기(중앙값) → 색 단 줄이기(평면 색, 디더 없음) → 색 경계에 잉크선(#3b2415).
 * 원본은 처음 한 번 art-gen/backgrounds-src/<묶음>/ 로 옮겨 두고 다시 돌려도 원본에서 시작한다. 작은 그림(카드)은 중앙값 · 색 수를 줄인다.
 */
import sharp from "sharp";
import { existsSync, mkdirSync, readdirSync, copyFileSync } from "node:fs";

const INK = [59, 36, 21];
const GROUPS = [
  { pub: "public/dodge/bg", src: "art-gen/backgrounds-src/dodge", median: 5, colors: 28 },
  { pub: "public/ui/bg", src: "art-gen/backgrounds-src/ui-bg", median: 5, colors: 28 },
  { pub: "public/ui/content-cards", src: "art-gen/backgrounds-src/content-cards", median: 3, colors: 24 },
];

async function quantize(buf, colors) {
  const png = await sharp(buf).png({ palette: true, colors, dither: 0, effort: 10 }).toBuffer();
  return sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
}

/** 색 경계에 잉크선 — 사냥터 배경(style-backgrounds.mjs)과 같은 문턱 · 세기 */
function inkEdges({ data, info }) {
  const { width: w, height: h } = info, out = Buffer.from(data);
  const lum = new Float32Array(w * h);
  for (let i = 0; i < w * h; i += 1) lum[i] = 0.2126 * data[i * 4] + 0.7152 * data[i * 4 + 1] + 0.0722 * data[i * 4 + 2];
  for (let y = 1; y < h - 1; y += 1) for (let x = 1; x < w - 1; x += 1) {
    const i = y * w + x;
    const g = Math.hypot(lum[i + 1] - lum[i - 1], lum[i + w] - lum[i - w]);
    if (g > 48) {
      const a = Math.min(0.7, (g - 48) / 90);
      for (let c = 0; c < 3; c += 1) out[i * 4 + c] = Math.round(out[i * 4 + c] * (1 - a) + INK[c] * a);
    }
  }
  return out;
}

let n = 0;
for (const g of GROUPS) {
  mkdirSync(g.src, { recursive: true });
  for (const f of readdirSync(g.pub).filter((x) => x.endsWith(".webp"))) {
    const src = `${g.src}/${f}`;
    if (!existsSync(src)) copyFileSync(`${g.pub}/${f}`, src);
    const smooth = await sharp(src).median(g.median).png().toBuffer();
    const q = await quantize(smooth, g.colors);
    const inked = inkEdges(q);
    await sharp(inked, { raw: { width: q.info.width, height: q.info.height, channels: 4 } }).webp({ quality: 86, effort: 5 }).toFile(`${g.pub}/${f}`);
    console.log("bg", `${g.pub}/${f}`, `${q.info.width}×${q.info.height}`);
    n += 1;
  }
}
console.log("done", n);
