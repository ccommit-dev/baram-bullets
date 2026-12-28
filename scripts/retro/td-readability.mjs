/**
 * 위에서 보기 사냥터 그림 읽힘 다듬기 (2026-12-28 리소스 피드백 "초록 몬스터가 초록 풀밭에 묻힘" · 12-23 "흰 천막이 흰 폭발 · 흰 글자와 밝기가 비슷")
 *   node scripts/retro/td-readability.mjs
 * 원본(art-gen/td-src/<경로> — 처음 한 번 public 에서 옮겨 둔다)을 읽어 같은 자리에 다시 쓴다. 크기 · 칸은 그대로라 index.json 은 안 바뀐다.
 *   슬라임: 연두(풀과 같은 색)를 청록 쪽으로 돌리고 채도 · 밝기를 올린다. 초록 계열 점만 — 타격 불꽃 · 눈은 그대로
 *   두건 몬스터: 어두운 외곽선 대신 등불(노랑 · 주황 점)을 밝히고 둘레에 따뜻한 빛 3점을 두른다(칸 밖으로는 안 번진다)
 *   지역 지도: 게르 · 천막 상자(bgObstacles.ts 의 "g") 안의 흰 점만 밝기 약 20% 낮춰 베이지로 — 풀 · 흙 · 나무는 그대로
 */
import sharp from "sharp";
import { existsSync, mkdirSync, copyFileSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";

const SRC = "art-gen/td-src", PUB = "public/skinpacks/retro";

function hsl(r, g, b) {
  const mx = Math.max(r, g, b) / 255, mn = Math.min(r, g, b) / 255, l = (mx + mn) / 2, d = mx - mn;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  let h = mx === r / 255 ? ((g - b) / 255 / d) % 6 : mx === g / 255 ? (b - r) / 255 / d + 2 : (r - g) / 255 / d + 4;
  h *= 60; if (h < 0) h += 360;
  return [h, s, l];
}
function rgb(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return [r, g, b].map((v) => Math.round(Math.min(1, Math.max(0, v + m)) * 255));
}
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

async function load(rel) {
  const pub = join(PUB, rel), src = join(SRC, rel);
  mkdirSync(dirname(src), { recursive: true });
  if (!existsSync(src)) copyFileSync(pub, src);
  const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { pub, data, info };
}
// 원본처럼 팔레트 PNG 로 — 색이 256 이하면 손실 없이 줄어든다(풀 컬러로 쓰면 지도 그림이 40% 커졌다)
const save = ({ pub, data, info }) => { const n = new Set(); for (let i = 0; i < data.length; i += 4) n.add(data.readUInt32LE(i)); return sharp(data, { raw: info }).png(n.size <= 256 ? { palette: true, colors: 256, dither: 0, quality: 100, compressionLevel: 9, effort: 10 } : { compressionLevel: 9 }).toFile(pub); };

// ── 슬라임: 연두 → 밝은 청록 ──
for (const rel of ["topdown/m-slime.png", "topdown/m-slime-atk.png"]) {
  const im = await load(rel), d = im.data;
  let n = 0;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 8) continue;
    const [h, s, l] = hsl(d[i], d[i + 1], d[i + 2]);
    if (h < 55 || h > 170 || s < 0.18) continue;
    const [r, g, b] = rgb(clamp(h + 62, 0, 359), clamp(s * 1.25 + 0.08, 0, 1), clamp(l * 1.1 + 0.04, 0, 0.9));
    d[i] = r; d[i + 1] = g; d[i + 2] = b; n += 1;
  }
  await save(im);
  console.log(`${rel}: 초록 점 ${n} 개 → 청록`);
}

// ── 두건 몬스터: 등불 밝히기 + 빛 두르기 ──
const IDX = JSON.parse(readFileSync(join(PUB, "topdown/index.json"), "utf8")).monsters.goblin;
for (const [rel, cw, ch] of [[IDX.file, IDX.cw, IDX.ch], [IDX.atk, IDX.acw, IDX.ach]]) {
  const im = await load(rel), d = im.data, W = im.info.width, H = im.info.height;
  const lamp = new Uint8Array(W * H);
  for (let p = 0; p < W * H; p += 1) {
    const i = p * 4; if (d[i + 3] < 128) continue;
    const r = d[i], g = d[i + 1], b = d[i + 2], mx = Math.max(r, g, b), sat = mx - Math.min(r, g, b);
    const [h] = hsl(r, g, b);
    if (h >= 20 && h <= 65 && sat > 60 && mx > 150) lamp[p] = 1;
  }
  let lit = 0, glow = 0;
  for (let p = 0; p < W * H; p += 1) {
    if (!lamp[p]) continue;
    const i = p * 4, [h, s, l] = hsl(d[i], d[i + 1], d[i + 2]);
    const [r, g, b] = rgb(h, Math.max(s, 0.9), clamp(l * 1.08 + 0.06, 0, 0.74));   // 흰빛으로 바래지 않게 채도는 올린 채 밝힌다
    d[i] = r; d[i + 1] = g; d[i + 2] = b; lit += 1;
  }
  // 빛 — 등불 점에서 3점 안의 빈 · 어두운 점을 따뜻한 빛으로(가까울수록 진하게). 칸 경계는 넘지 않는다
  const R = 3, add = new Float32Array(W * H);
  for (let p = 0; p < W * H; p += 1) {
    if (!lamp[p]) continue;
    const x = p % W, y = (p / W) | 0, cx0 = Math.floor(x / cw) * cw, cy0 = Math.floor(y / ch) * ch;
    for (let dy = -R; dy <= R; dy += 1) for (let dx = -R; dx <= R; dx += 1) {
      const q = Math.hypot(dx, dy); if (!q || q > R + 0.5) continue;
      const nx = x + dx, ny = y + dy;
      if (nx < cx0 || nx >= cx0 + cw || ny < cy0 || ny >= cy0 + ch || lamp[ny * W + nx]) continue;
      add[ny * W + nx] = Math.max(add[ny * W + nx], q <= 1.5 ? 0.85 : q <= 2.5 ? 0.6 : 0.35);
    }
  }
  for (let p = 0; p < W * H; p += 1) {
    const a = add[p]; if (!a) continue;
    const i = p * 4, oa = d[i + 3] / 255, L = [255, 196, 72];
    if (oa < 0.5) { d[i] = L[0]; d[i + 1] = L[1]; d[i + 2] = L[2]; d[i + 3] = Math.round(Math.max(oa, a * 0.85) * 255); }
    else for (let c = 0; c < 3; c += 1) d[i + c] = Math.round(d[i + c] * (1 - a * 0.6) + L[c] * a * 0.6);
    glow += 1;
  }
  await save(im);
  console.log(`${rel}: 등불 점 ${lit} 개 밝힘 · 빛 ${glow} 점`);
}

// ── 지역 지도: 게르 · 천막의 흰 점만 어둡게 ──
const OBS = readFileSync("src/titans/topdown/bgObstacles.ts", "utf8");
for (const area of ["meadow", "forest", "ruins", "volcano", "abyss"]) {
  const block = OBS.match(new RegExp(`\\n  ${area}: \\[([\\s\\S]*?)\\n  \\],`))?.[1] ?? "";
  const gers = [...block.matchAll(/\[(\d+), (\d+), (\d+), (\d+), "g"\]/g)].map((m) => m.slice(1, 5).map(Number));
  const im = await load(`topdown/bg/${area}.png`), d = im.data, W = im.info.width;
  let n = 0;
  for (const [x0, y0, x1, y1] of gers) for (let y = y0; y < y1; y += 1) for (let x = x0; x < x1; x += 1) {
    const i = (y * W + x) * 4, r = d[i], g = d[i + 1], b = d[i + 2], mx = Math.max(r, g, b);
    if (mx < 175 || mx - Math.min(r, g, b) > 48) continue;
    d[i] = Math.round(r * 0.86); d[i + 1] = Math.round(g * 0.8); d[i + 2] = Math.round(b * 0.7); n += 1;   // 회색이 아니라 펠트 베이지로
  }
  if (n) await save(im);   // 흰 천막이 없는 지역(화산 — 붉은 천막)은 다시 쓰지 않는다
  console.log(`bg/${area}: 게르 ${gers.length} 채 · 흰 점 ${n} 개 베이지로`);
}
