// 모험 탭 일일 퀘스트 · 시즌 패스 그림 (2026-12-18, 사용자: "부족한 부분 나노바나나3로 icon이나 페이지 어색한거 수정") — 두 버튼만 빈 칸에 작은 아이콘이라
// 모험 카드 여섯 장(cards-steppe.mjs)과 따로 놀았다. 나노바나나 3 (Google Gemini Enterprise)로 그린 초원 장면 둘(vendor/nanobanana/cards-routine.webp,
// 위 = 게르 마을 퀘스트 게시판, 아래 = 깃발 줄 · 우승컵 · 씨름판)을 같은 방식으로 2:1 로 잘라 160 × 80 점 · 2배로 굽는다.
// 버튼 아래 45% 는 이름 띠가 덮으니 게시판 윗부분 · 우승컵이 창 위 절반에 오게 자른다. 실행: node scripts/retro/cards-routine.mjs
import sharp from "sharp";
import { dotImage } from "./dotify.mjs";
const SRC = "scripts/retro/vendor/nanobanana/cards-routine.webp", OUT = "public/skinpacks/retro/cards/";
// [이름, x, y, 폭] — 시트 1024 × 1024 좌표
const CARDS = [["quest", 130, 110, 640], ["season", 180, 630, 600]];
for (const [id, x, y, w] of CARDS) {
  const cut = await sharp(SRC).extract({ left: x, top: y, width: w, height: w / 2 }).png().toBuffer();
  const dot = await dotImage(cut, 160, { K: 2, colours: 48 });
  await dot.webp({ lossless: true }).toFile(OUT + id + ".webp");
  console.log(id);
}
