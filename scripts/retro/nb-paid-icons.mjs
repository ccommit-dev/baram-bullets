#!/usr/bin/env node
// 유료 단추 아이콘 셋 — 시간 한정 패키지 · VIP · 광고 제거 (2026-12-31 사용자: "이거 아이콘은 초원기사 풍에 맞게 마저 생성 수정 나노바나나3").
//   원본 = 나노바나나 3 으로 그린 자홍 바탕 한 줄 시트(vendor/nanobanana/shop/paid-icons.png, 1344×756 · 칸 셋). 참조는 버튼 아이콘(모래시계 · 곡도 화살표 · 보물 상자 · 자물쇠)의 칠한 결.
//   바탕 빼기는 부드러운 아이콘과 같은 keyCell(마젠타 섞인 가장자리를 색 되돌려 알파로) · lanczos 로 128 정사각에 맞춘다.
//   전장 왼쪽 유료 단추(.hud-paid-btn) · 상점 패키지 머리 · 상품 아이콘(ui/ProductIcon)이 같은 파일을 쓴다.
//
//   node scripts/retro/nb-paid-icons.mjs   → public/ui/shop/{limited-pack-icon,vip-crown,adfree-badge}.png
import sharp from "sharp";
import { readFileSync, writeFileSync } from "node:fs";
import { keyCell } from "./nb-soft-icons.mjs";
sharp.cache(false);

const SRC = "scripts/retro/vendor/nanobanana/shop/paid-icons.png";
/** 시트 안 가로 띠(왼쪽 · 오른쪽 끝) — 칸 셋이 넉넉히 떨어져 있어 띠로 자른다 */
const COLS = [["limited-pack-icon", 60, 470], ["vip-crown", 480, 880], ["adfree-badge", 890, 1300]];
const SIZE = 128, PAD = 0.04;

const { data, info } = await sharp(readFileSync(SRC)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width, H = info.height;
const rgba = keyCell(data, W, H);
for (const [name, x0, x1] of COLS) {
  let bx0 = W, by0 = H, bx1 = -1, by1 = -1;
  for (let y = 0; y < H; y += 1) for (let x = x0; x < x1; x += 1) if (rgba[(y * W + x) * 4 + 3] > 40) { bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); by0 = Math.min(by0, y); by1 = Math.max(by1, y); }
  const w = bx1 - bx0 + 1, h = by1 - by0 + 1, side = Math.round(Math.max(w, h) * (1 + PAD * 2));
  const cell = Buffer.alloc(side * side * 4);
  const ox = Math.round((side - w) / 2), oy = Math.round((side - h) / 2);
  for (let y = 0; y < h; y += 1) rgba.copy(cell, ((y + oy) * side + ox) * 4, ((by0 + y) * W + bx0) * 4, ((by0 + y) * W + bx0 + w) * 4);
  const png = await sharp(cell, { raw: { width: side, height: side, channels: 4 } }).resize(SIZE, SIZE, { kernel: "lanczos3" }).png({ compressionLevel: 9 }).toBuffer();
  writeFileSync(`public/ui/shop/${name}.png`, png);
  console.log(name, `${w}×${h} → ${SIZE}`, png.length, "B");
}
