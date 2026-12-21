/**
 * 캐릭터 초상 — 캐릭터 창 카드(src/ui/chars-card/card-<id>.webp, 대기 6칸 중 첫 칸)에서 머리~어깨 정사각을 잘라
 * src/ui/chars-card/portrait-<id>.webp 로 굽는다(2026-12-21, 사용자: "캐릭터 변경시에도 왼쪽 상단 마이페이지 현재 캐릭터기준으로 아이콘 수정").
 * 말가이(default)는 카드가 없어 예전 초상(heroPortrait)을 쓴다. 카드를 다시 구우면 이것도 다시 돌린다.
 *   node scripts/retro/char-portraits.mjs
 */
import sharp from "sharp";
import { readdirSync } from "node:fs";

const DIR = "src/ui/chars-card", CELL = 76, OUT = 96;
for (const f of readdirSync(DIR).filter((n) => /^card-[a-z]+\.webp$/.test(n))) {
  const id = f.slice(5, -5);
  const cell = await sharp(`${DIR}/${f}`).extract({ left: 0, top: 0, width: CELL, height: 150 }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { data, info } = cell, W = info.width, H = info.height, a = (x, y) => data[(y * W + x) * 4 + 3];
  let top = H, bottom = 0;
  for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) if (a(x, y) > 40) { top = Math.min(top, y); bottom = Math.max(bottom, y); }
  // 발은 모두 바닥(149)에 서고 몸 크기가 같아 얼굴이 늘 같은 높이(가운데 y 95 쯤)에 있다. 모자 높이(top)를 따라 자르면 높은 모자일수록 턱이 잘렸다.
  //   가로 가운데는 얼굴 줄들의 불투명 칸 평균(무기 · 깃털이 옆으로 삐져도 덜 끌려가게 얼굴 줄만)
  const s = 48, FACE_Y0 = 71;
  let sx = 0, n = 0;
  for (let y = FACE_Y0 + 14; y < FACE_Y0 + 38; y += 1) for (let x = 0; x < W; x += 1) if (a(x, y) > 40) { sx += x; n += 1; }
  const cx = n ? sx / n : W / 2;
  const left = Math.max(0, Math.min(W - s, Math.round(cx - s / 2))), y0 = FACE_Y0;
  const crop = await sharp(`${DIR}/${f}`).extract({ left: 0, top: 0, width: CELL, height: 150 }).png().toBuffer();
  await sharp(crop).extract({ left, top: y0, width: s, height: Math.min(s, H - y0) }).resize({ width: OUT, height: OUT, kernel: "nearest", fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).webp({ lossless: true }).toFile(`${DIR}/portrait-${id}.webp`);
  console.log(id, { top, bottom, s, left });
}
