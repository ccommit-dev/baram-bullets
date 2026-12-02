/**
 * 비트 수련 표지 조립 (2026-11-19, 리소스 피드백 ⑤) — art-gen/blender/beat_covers.py 결과를 public/beat/covers/<id>.png(256²)에.
 *   ART_STYLE=toon blender -b -P art-gen/blender/beat_covers.py -- <id>   (픽셀 곡 pixel-rush · playful-pixels 는 ART_STYLE=pixel)
 *   node scripts/assemble-beat-covers.mjs
 * 같은 파일명 · 크기라 코드(BeatGame beat/covers/<id>.png)는 그대로. 도트 곡은 최근접으로 키운다.
 * 2판(2026-12-02 "배경과 이펙트 조금 더 퀄 좋게"): 렌더가 glow/<id>.png(발광만 남긴 두 번째 렌더)를 같이 내면
 * 빛 번짐 = 두 크기로 흐린 발광을 스크린으로 더하고, 모서리를 살짝 어둡게(비네트) 해 가운데 캐릭터로 눈이 가게 한다.
 */
import sharp from "sharp";
import { existsSync, readdirSync } from "node:fs";
const SRC = "art-gen/out/beat-covers", DST = "public/beat/covers";   // 도트 렌더(112²)만 최근접으로 키운다 — 크기로 가른다(곡 이름 고정표는 셀로 다시 구운 도트 곡을 계단지게 줄였다)
const BLOOM = [[5, 0.6], [18, 0.55]], VIGNETTE = 0.26;

async function finish(id) {
  const base = sharp(`${SRC}/${id}.png`).removeAlpha();
  const { data, info } = await base.raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;
  const out = new Float32Array(W * H * 3);
  for (let i = 0; i < out.length; i++) out[i] = data[i] / 255;
  const gp = `${SRC}/glow/${id}.png`;
  if (existsSync(gp)) {
    const add = new Float32Array(W * H * 3);
    for (const [sigma, k] of BLOOM) {
      const g = await sharp(gp).removeAlpha().resize(W, H).blur(sigma).raw().toBuffer();
      for (let i = 0; i < add.length; i++) add[i] += (g[i] / 255) * k;
    }
    for (let i = 0; i < out.length; i++) out[i] = 1 - (1 - out[i]) * (1 - Math.min(1, add[i]));   // 스크린
  }
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const dx = (x / (W - 1) - 0.5) * 2, dy = (y / (H - 1) - 0.5) * 2;
      const v = 1 - VIGNETTE * Math.max(0, Math.hypot(dx * 0.9, dy) - 0.45) ** 1.6;
      const o = (y * W + x) * 3;
      for (let c = 0; c < 3; c++) out[o + c] *= v;
    }
  }
  const buf = Buffer.alloc(W * H * 3);
  for (let i = 0; i < out.length; i++) buf[i] = Math.max(0, Math.min(255, Math.round(out[i] * 255)));
  return sharp(buf, { raw: { width: W, height: H, channels: 3 } });
}

for (const f of readdirSync(SRC).filter((x) => x.endsWith(".png")).sort()) {
  const id = f.replace(/\.png$/, "");
  const { width } = await sharp(`${SRC}/${f}`).metadata();
  const img = await finish(id);
  await img.resize(256, 256, { kernel: width <= 128 ? "nearest" : "lanczos3" }).png({ compressionLevel: 9 }).toFile(`${DST}/${id}.png`);
  console.log("cover", id, existsSync(`${SRC}/glow/${id}.png`) ? "+bloom" : "");
}
