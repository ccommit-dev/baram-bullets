// 말가이 시트 칸 맞추기 (2026-12-14) — 생성 시트는 칸마다 그림 위치가 달라 대기 → 공격에서 발이 6px(96px 기준) 뛰고 몸이 좌우로 흔들렸다.
//   칸을 정수 크기로 다시 나누고, 칸마다 그림을 잘라 발(맨 아래 불투명 줄)은 한 바닥선에, 가로는 무게 중심을 칸 가운데에 맞춘다. 크기는 그대로.
//   node scripts/retro/normalize-malgai.mjs — src/ui/malgai-combat-v2.png(4x4) · malgai-horse-v2.png(4x2)를 제자리에서 고친다(다시 돌려도 같은 결과)
import sharp from "sharp";
const JOBS = [
  { file: "src/ui/malgai-combat-v2.png", cols: 4, rows: 4, cell: 312, foot: 0.905 },
  { file: "src/ui/malgai-horse-v2.png", cols: 4, rows: 2, cell: 440, foot: 0.86 },
];
for (const J of JOBS) {
  const { data, info } = await sharp(J.file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, sw = W / J.cols, sh = H / J.rows, comps = [];
  for (let r = 0; r < J.rows; r++) for (let c = 0; c < J.cols; c++) {
    const x0 = Math.floor(c * sw), y0 = Math.floor(r * sh), x1 = Math.floor((c + 1) * sw), y1 = Math.floor((r + 1) * sh);
    let mnx = 1e9, mny = 1e9, mxx = -1, mxy = -1, sx = 0, n = 0;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (data[(y * W + x) * 4 + 3] > 128) { mnx = Math.min(mnx, x); mxx = Math.max(mxx, x); mny = Math.min(mny, y); mxy = Math.max(mxy, y); sx += x; n++; }
    // 반투명 가장자리까지 함께 자르게 2px 여유
    const L = Math.max(x0, mnx - 2), T = Math.max(y0, mny - 2), R = Math.min(x1 - 1, mxx + 2), B = Math.min(y1 - 1, mxy + 2);
    const piece = await sharp(data, { raw: { width: W, height: H, channels: 4 } }).extract({ left: L, top: T, width: R - L + 1, height: B - T + 1 }).png().toBuffer();
    const cx = sx / n - L, left = Math.round(c * J.cell + J.cell / 2 - cx), top = Math.round(r * J.cell + J.cell * J.foot - (mxy - T));
    comps.push({ input: piece, left: Math.max(c * J.cell, left), top: Math.max(r * J.cell, top) });
  }
  const out = await sharp({ create: { width: J.cols * J.cell, height: J.rows * J.cell, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(comps).png({ compressionLevel: 9 }).toBuffer();
  await sharp(out).toFile(J.file);
  console.log(J.file, `${J.cols * J.cell}x${J.rows * J.cell}`);
}
