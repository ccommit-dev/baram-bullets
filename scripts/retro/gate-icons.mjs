// 지역 게이트 단추 아이콘 — 초원 수비전 · 목동 런 (2027-01-02, 사용자: "나담만 해서 단조롭다" — 두 콘텐츠도 지역 게이트로 번갈아 쓴다)
//   새로 그리지 않고 이미 있는 퀘스트 미리보기 띠(public/ui/quest-preview/dodge.webp · herd.webp, 나노바나나 3, 이미 투명 바탕 4칸)에서
//   한 칸만 골라 오려 쓴다 — 나담 활쏘기 단추(nadam-bow-icon.png, 96×96 투명)와 같은 자리에 넣을 아이콘이라 크기도 맞춘다.
//   바탕은 이미 투명해 빼는 작업 없이 알파로 그림 상자만 찾아 정사각으로 잘라 96 으로 줄인다.
//
//   node scripts/retro/gate-icons.mjs
import sharp from "sharp";
sharp.cache(false);

const SIZE = 96;
/** [시트, 고를 칸(0-based), 내보낼 이름] — dodge 1칸(활 당김 + 날아오는 돌 + 울타리) · herd 1칸(양치기가 양 셋을 몰고 뜀) */
const PICKS = [
  ["public/ui/quest-preview/dodge.webp", 0, "src/ui/dodge-gate-icon.png"],
  ["public/ui/quest-preview/herd.webp", 0, "src/ui/herd-gate-icon.png"],
];

for (const [sheet, frameIdx, out] of PICKS) {
  const { data, info } = await sharp(sheet).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, frames = 4, fw = W / frames;
  const fx0 = Math.round(frameIdx * fw), fx1 = Math.round((frameIdx + 1) * fw);
  const fW = fx1 - fx0;
  let bx0 = fW, by0 = H, bx1 = -1, by1 = -1;
  for (let y = 0; y < H; y += 1) for (let x = 0; x < fW; x += 1) { const p = (y * W + (fx0 + x)) * 4; if (data[p + 3] > 40) { bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); by0 = Math.min(by0, y); by1 = Math.max(by1, y); } }
  const PAD = 6;
  bx0 = Math.max(0, bx0 - PAD); by0 = Math.max(0, by0 - PAD); bx1 = Math.min(fW - 1, bx1 + PAD); by1 = Math.min(H - 1, by1 + PAD);
  const w = bx1 - bx0 + 1, h = by1 - by0 + 1, side = Math.max(w, h);
  const cell = Buffer.alloc(side * side * 4);
  const ox = Math.round((side - w) / 2), oy = Math.round((side - h) / 2);
  for (let y = 0; y < h; y += 1) rgbaCopyRow(data, cell, W, fx0 + bx0, by0 + y, side, ox, oy + y, w);
  const png = await sharp(cell, { raw: { width: side, height: side, channels: 4 } }).resize(SIZE, SIZE, { kernel: "lanczos3" }).png({ compressionLevel: 9 }).toBuffer();
  await sharp(png).toFile(out);
  console.log(out, `${w}×${h} → ${SIZE}`, png.length, "B");
}

function rgbaCopyRow(src, dst, srcW, sx, sy, dstW, dx, dy, len) {
  src.copy(dst, (dy * dstW + dx) * 4, (sy * srcW + sx) * 4, (sy * srcW + sx + len) * 4);
}
