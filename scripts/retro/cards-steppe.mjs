// 모험 카드 6장 = 초원 그림 (2026-12-14, 사용자: "모험쪽 icon 리소스 수정") — 오락기 네온 화면(build-cards.mjs)을 걷고,
// 나노바나나 2 (Google Gemini)로 그린 초원 장면 여섯(vendor/nanobanana/cards-steppe.webp, 2열 × 3줄 · 흰 틈)을 2:1 로 잘라 160 × 80 점 · 2배로 굽는다.
// 카드 아래 45% 는 이름 띠가 덮으니 자르는 창의 위쪽(TOP)을 그림마다 고른다. 실행: node scripts/retro/cards-steppe.mjs
import sharp from "sharp";
import { dotImage } from "./dotify.mjs";
const SRC = "scripts/retro/vendor/nanobanana/cards-steppe.webp", OUT = "public/skinpacks/retro/cards/";
const COLS = [0, 516], ROWS = [0, 346, 688];   // 판 하나 = 508 × 336
// 판 순서(왼 → 오, 위 → 아래)와 판 안에서 자를 2:1 창 [x, y, 폭] — 주인공 물건(북 · 모루 · 말 탄 무리)이 창 위 절반에 오게
const CARDS = [["dodge", 60, 130, 400], ["beat", 6, 104, 400], ["tower", 0, 20, 508], ["rift", 0, 40, 508], ["forge", 31, 136, 400], ["expedition", 34, 116, 440]];
for (const [i, [id, x, y, w]] of CARDS.entries()) {
  const cut = await sharp(SRC).extract({ left: COLS[i % 2] + x, top: ROWS[Math.floor(i / 2)] + y, width: w, height: w / 2 }).png().toBuffer();
  const dot = await dotImage(cut, 160, { K: 2, colours: 48 });
  await dot.webp({ lossless: true }).toFile(OUT + id + ".webp");
  console.log(id);
}
