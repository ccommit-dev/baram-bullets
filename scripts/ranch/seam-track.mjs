// 목동 런 길 배경 이어 붙이기 (2026-12-31) — 나노바나나 3 가 그린 9:16 길 한 장의 아래 B 줄을 위 B 줄에 섞어 세로로 끝없이 이어지게 하고 webp 로.
//   실행: node scripts/ranch/seam-track.mjs scripts/ranch/vendor/track-<코스>.jpg public/ui/ranch/run-track-<코스>.webp [B 140]
import sharp from "sharp";
const [src, out, bArg = "140"] = process.argv.slice(2);
if (!src || !out) { console.error("usage: seam-track.mjs <src> <out.webp> [B]"); process.exit(2); }
const B = +bArg;
const { data, info } = await sharp(src).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width, H = info.height, C = 3, outH = H - B, buf = Buffer.alloc(W * outH * C);
for (let y = 0; y < outH; y++) for (let x = 0; x < W; x++) for (let c = 0; c < C; c++) {
  const i = (y * W + x) * C + c;
  if (y < B) { const k = y / B; buf[i] = Math.round(data[((H - B + y) * W + x) * C + c] * (1 - k) + data[i] * k); } else buf[i] = data[i];
}
const r = await sharp(buf, { raw: { width: W, height: outH, channels: 3 } }).webp({ quality: 80 }).toFile(out);
console.log(out, r.width, r.height, r.size);
