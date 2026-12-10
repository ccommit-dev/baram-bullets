// 낱장 그림(public/ 원화) → 도트 한 장. make-retro-pack 과 부분 굽기(build-flat-ui.mjs)가 같이 쓴다.
// hard: 알파를 끊고(110) 어두운 장비는 평균 밝기를 맞춘다 · 무기/장비(titans/gear/)는 1점 외곽선.
import sharp from "sharp";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { Dots } from "./dots.mjs";

/** 2026-12-10 사용자 "아이콘 조금 더 고픽셀로": 상점 · 보상 · 출석 · 방치 아이콘(ui/ 낱장)은 긴 변 36 → 64 점, 색 24 → 40 */
export const UI_ICON_DOTS = 64, UI_ICON_COLOURS = 40;
export const isUiIcon = (p) => /^ui\//.test(p) && !/^ui\/(bg|stage|content-cards)\//.test(p) && !/content-sprite/.test(p);

export async function flatImage(PUB, OUT, path, to, w, h, colours, hard) {
  const dst = join(OUT, to); mkdirSync(dirname(dst), { recursive: true });
  const line = hard && path.startsWith("titans/gear/");   // 무기 · 장비는 윤곽이 또렷하게 1점 외곽선(자리와 크기는 그대로)
  const d = Buffer.from(await sharp(join(PUB, path)).ensureAlpha().resize(w, h, { fit: "fill", kernel: hard ? "lanczos3" : "cubic" }).raw().toBuffer());
  if (hard) {
    let sum = 0, n = 0; for (let i = 0; i < d.length; i += 4) { d[i + 3] = d[i + 3] >= 110 ? 255 : 0; if (d[i + 3]) { sum += Math.max(d[i], d[i + 1], d[i + 2]); n += 1; } }
    const g = Math.max(1, Math.min(2.2, 128 / Math.max(1, sum / Math.max(1, n))));   // 사진 같은 어두운 장비는 작은 칸에서 검은 덩이가 된다 — 평균 밝기를 맞춘다
    if (g > 1.05 && path.includes("/gear/")) for (let i = 0; i < d.length; i += 4) if (d[i + 3]) for (let k = 0; k < 3; k += 1) d[i + k] = Math.min(255, Math.round(d[i + k] * g + 8));
  }
  if (line) { const o = new Dots(w, h); o.d = d; o.outline(); }
  const img = sharp(await sharp(d, { raw: { width: w, height: h, channels: 4 } }).png({ palette: true, colours, dither: 0, effort: 10 }).toBuffer());
  await (path.endsWith(".png") ? img.png({ palette: true, colours, dither: 0, effort: 10 }) : img.webp({ lossless: true })).toFile(dst);
}
