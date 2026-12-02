/**
 * 사냥터 바닥 조립 (2026-11-19, 리소스 피드백 ② "사냥터 바닥이 단색이다")
 *   ART_STYLE=toon blender -b -P art-gen/blender/hunt_ground.py -- all   → art-gen/out/b3d-ground/<지역>.png
 *   node scripts/assemble-hunt-ground.mjs
 * → public/titans/backgrounds/ground-<지역>.webp (셀) · public/titans/backgrounds-px/ground-<지역>.webp (도트: ¼ 로 줄여 색 24 — style-backgrounds 와 같은 규칙)
 * 위 가장자리 평균색을 찍는다 — CSS(.titans-ground::before) 의 이음선 녹임 색(--ground-edge)으로 쓴다.
 * 2판(2026-12-02 "배경 조금 더 퀄 좋게", GROUND_POST=0 이면 끔): 셀 렌더는 빛이 고르게 평평해 땅이 색종이처럼 보였다 —
 *   먼 위쪽은 옅은 공기(밝게 · 채도 낮게), 가까운 아래는 조금 어둡게, 양옆 살짝 어둡게, 고운 종이결(±2%)로 넓은 평면 색을 깬다.
 */
import sharp from "sharp";
import { mkdirSync } from "node:fs";
const SRC = process.env.GROUND_SRC ?? "art-gen/out/b3d-ground", PUB = "public/titans/backgrounds", PX = "public/titans/backgrounds-px";
const AREAS = ["meadow", "forest", "ruins", "volcano", "abyss"], PX_DOWN = 4, PX_COLORS = 24;
mkdirSync(PX, { recursive: true });
async function depthLight(src) {
  const { data, info } = await sharp(src).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;
  let seed = 12345;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const out = Buffer.alloc(data.length);
  for (let y = 0; y < H; y++) {
    const v = y / (H - 1);
    const haze = Math.max(0, 1 - v / 0.2) ** 1.6 * 0.16;            // 위 20% — 공기
    const near = 1 - Math.max(0, (v - 0.62) / 0.38) ** 1.4 * 0.13;   // 아래 38% — 가까이 어둡게
    for (let x = 0; x < W; x++) {
      const u = x / (W - 1);
      const side = 1 - Math.max(0, Math.abs(u - 0.5) * 2 - 0.55) ** 1.5 * 0.22;
      const grain = 1 + (rnd() - 0.5) * 0.04;
      const o = (y * W + x) * 3;
      const l = (data[o] + data[o + 1] + data[o + 2]) / 3;
      for (let c = 0; c < 3; c++) {
        let val = data[o + c];
        val = val + ((l * 0.35 + 255 * 0.65) - val) * haze;   // 밝고 옅게
        out[o + c] = Math.max(0, Math.min(255, Math.round(val * near * side * grain)));
      }
    }
  }
  return sharp(out, { raw: { width: W, height: H, channels: 3 } }).png().toBuffer();
}
const hex = (r, g, b) => "#" + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
for (const a of AREAS) {
  const src = `${SRC}/${a}.png`;
  const meta = await sharp(src).metadata();
  const rgb = process.env.GROUND_POST === "0" ? await sharp(src).removeAlpha().png().toBuffer() : await depthLight(src);
  await sharp(rgb).webp({ quality: 84, effort: 6 }).toFile(`${PUB}/ground-${a}.webp`);
  // 도트 — ¼ 로 줄여 팔레트 색(디더 없음)
  const sw = Math.round(meta.width / PX_DOWN), sh = Math.round(meta.height / PX_DOWN);
  const small = await sharp(rgb).resize(sw, sh, { kernel: "cubic" }).png({ palette: true, colors: PX_COLORS, dither: 0, effort: 10 }).toBuffer();
  await sharp(small).webp({ lossless: true, effort: 5 }).toFile(`${PX}/ground-${a}.webp`);
  // 위 가장자리 평균색(위 3%) — stats() 는 파이프라인을 무시하고 원본을 재니 잘라 낸 버퍼로 잰다
  const topBuf = await sharp(rgb).extract({ left: 0, top: 0, width: meta.width, height: Math.round(meta.height * 0.03) }).png().toBuffer();
  const [r, g, b] = (await sharp(topBuf).stats()).channels.map((c) => c.mean);
  console.log(a, `${meta.width}×${meta.height}`, "→ 도트", `${sw}×${sh}`, "가장자리", hex(r, g, b));
}
