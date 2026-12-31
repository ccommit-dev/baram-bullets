// 게르 캠프 로비 그림 (2026-12-18, 사용자 설계 메모 "게르 캠프 로비") — 나노바나나 3 (Google Gemini Enterprise)로 그린 원본 둘을 도트로 굽는다.
//   원본 = vendor/nanobanana/camp/lobby.jpg(캠프 한 장: 위 게르 · 왼쪽 대장간 · 오른쪽 상인 수레 · 왼쪽 아래 게시판과 전령 · 가운데 아래 깃대와 모닥불)
//          vendor/nanobanana/camp/map.jpg(정복 지도: 아래에서 위로 초원 · 사막 · 설산 · 성 · 하늘, 지역마다 길 위 빈터)
//   둘 다 756 × 1344(9:16)라 긴 변 448점(원본 3px = 1점)으로 줄이고 ×3 최근접으로 되돌린다. 자리(퍼센트)는 src/ui/GerCamp.tsx 가 같은 그림 좌표로 갖고 있다.
//          vendor/nanobanana/camp/ranch.jpg(2026-12-30 목장 로비: 대장간 자리에 양 우리 · 목동 · 개집, 나머지 자리는 캠프와 같다)
//          2026-12-31 ranch.jpg 를 동물을 뺀 판으로 바꿨다(나노바나나 3 에 옛 판을 붙여 "동물만 지우기") — 양 · 펫 · 탈것은 herd/RanchLife 가 가진 것만 그 위에 돌아다니게 그린다
//   실행: node scripts/retro/camp-lobby.mjs
import { existsSync } from "node:fs";
import { dotImage } from "./dotify.mjs";
const SRC = "scripts/retro/vendor/nanobanana/camp/", OUT = "public/ui/camp/";
for (const id of ["lobby", "map", "ranch"]) {
  if (!existsSync(SRC + id + ".jpg")) { console.log("없음", id); continue; }
  const dot = await dotImage(SRC + id + ".jpg", 448, { K: 3, colours: 96 });
  await dot.webp({ lossless: true }).toFile(OUT + id + ".webp");
  console.log(id);
}
