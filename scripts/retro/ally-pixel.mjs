// 동료 = 비버키우기 원본 동료 그림을 도트로 줄인다 (2026-12-07, 사용자: "리소스 2D 자체를 그리지 말고 … 비버키우기 2D 픽셀화 느낌",
//   무료 묶음을 먼저 보고 "어색한 방향이나 그림체는 비버를 픽셀화" — 받은 무료 묶음(CC0 · CC BY)은 무기 · 공격 동작이 없는 반려동물 · 네 발 동물뿐이라 동료 74명 모두 이 길).
//   원본 public/titans/anim/allies/<id>.webp (8 × 4 칸, 칸 360 × 274) → 칸마다 1/3 (120 × 91) 로 줄이고(면적 평균) → 알파 문턱 → 시트 한 장에 32색 팔레트(칸끼리 색이 안 튀게)
//   → 칸마다 바깥 1점 외곽선. 줄 = 대기 6 · 걷기 6 · 공격 8 · 피격 4 그대로라 게임 쪽은 바꿀 것이 없다.
import sharp from "sharp";
import { Dots, INK } from "./dots.mjs";

const COLS = 8, ROWS = 4, SW = 360, SH = 274;
export const CW = 120, CH = 91;

export async function allyPixelSheet(src, { colours = 32, alpha = 110 } = {}) {
  const W = CW * COLS, H = CH * ROWS, sheet = Buffer.alloc(W * H * 4);
  for (let r = 0; r < ROWS; r += 1) for (let c = 0; c < COLS; c += 1) {
    const cell = await sharp(src).extract({ left: c * SW, top: r * SH, width: SW, height: SH }).resize(CW, CH, { kernel: "mitchell" }).ensureAlpha().raw().toBuffer();
    for (let y = 0; y < CH; y += 1) cell.copy(sheet, ((r * CH + y) * W + c * CW) * 4, y * CW * 4, (y + 1) * CW * 4);
  }
  for (let i = 3; i < sheet.length; i += 4) sheet[i] = sheet[i] > alpha ? 255 : 0;
  // 투명한 점의 색은 팔레트를 더럽히지 않게 지운다
  for (let i = 0; i < sheet.length; i += 4) if (!sheet[i + 3]) { sheet[i] = 0; sheet[i + 1] = 0; sheet[i + 2] = 0; }
  const q = await sharp(sheet, { raw: { width: W, height: H, channels: 4 } }).png({ palette: true, colors: colours, dither: 0 }).toBuffer();
  const { data } = await sharp(q).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const out = new Dots(W, H); data.copy(out.d);
  out.outline(INK, CW, CH);
  return out;
}
