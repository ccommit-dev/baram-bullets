/**
 * 첫 화면 · 시작 이야기 그림을 사냥터와 같은 도트 결로 (2026-12-28 리소스 피드백 3번 "제목 카드와 인트로 컷은 반실사풍, 인게임은 도트풍이라 다른 게임 같다")
 *   node scripts/retro/pixel-cover-art.mjs
 * 원본(art-gen/cover-src/<경로> — 처음 한 번 public 에서 옮겨 둔다)을 1/DOWN 로 줄인 뒤(lanczos) 채널마다 LEVELS 단으로 눌러(평면 색) 최근접으로 원래 크기까지 키워 같은 자리에 쓴다.
 * 크기가 그대로라 CSS · 화면 자리는 바뀌지 않는다.
 * 팔레트 양자화(sharp png palette 32 · 40 · 64색)는 넓은 갈색 면이 색을 다 가져가 주인공의 붉은 두건 · 목도리 · 보라 마갑이 사라졌다 — 채널 단 누르기로 바꿨다.
 * DOWN 5 = 제목 배경 712px 가 142칸 — 412px 폰 화면에서 한 칸 약 2.9px 로 사냥터 몸 칸(약 3.7px)과 비슷하다.
 */
import sharp from "sharp";
import { existsSync, mkdirSync, copyFileSync } from "node:fs";
import { dirname, join } from "node:path";

const SRC = "art-gen/cover-src", DOWN = 5, LEVELS = 10;
const FILES = ["ui/title/bg.webp", "ui/title/plate.webp", "ui/prologue/p2.webp", "ui/prologue/p4.webp"];   // plate = 빈 제목판(투명 바탕 · 알파는 반에서 끊는다)

for (const f of FILES) {
  const pub = join("public", f), src = join(SRC, f);
  mkdirSync(dirname(src), { recursive: true });
  if (!existsSync(src)) copyFileSync(pub, src);
  const { width: w, height: h } = await sharp(src).metadata();
  const sw = Math.round(w / DOWN), sh = Math.round(h / DOWN);
  const { data, info } = await sharp(src).resize(sw, sh, { kernel: "lanczos3" }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const step = 255 / (LEVELS - 1);
  for (let i = 0; i < data.length; i += 1) data[i] = i % 4 === 3 ? (data[i] >= 128 ? 255 : 0) : Math.round(Math.round(data[i] / step) * step);
  const colors = new Set(); for (let i = 0; i < data.length; i += 4) if (data[i + 3]) colors.add((data[i] << 16) | (data[i + 1] << 8) | data[i + 2]);
  await sharp(data, { raw: info }).resize(w, h, { kernel: "nearest" }).webp({ lossless: true }).toFile(pub);
  console.log(`${f}: ${w}×${h} → ${sw}×${sh} 칸 · 채널 ${LEVELS}단 · 쓴 색 ${colors.size}`);
}
