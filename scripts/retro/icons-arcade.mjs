// 오락실 아이콘 (2026-12-10 동전 마을 오락실 컨셉) — 사냥터 = 조이스틱 · 성문 방어 = 오락기 · 비트 = 리듬 노트 · 동료 = 2P 게임패드 · 상점 = 동전 더미.
// 7Soul1 아이콘(16점 · 굵은 검은 외곽선)과 같은 결로 직접 그린다: 18 × 18 점 × 8 = 144px 칸. 대장간 · 마이페이지 · 출석 · 이벤트 · 설정은 받은 그림 그대로.
import sharp from "sharp";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { readFileSync, writeFileSync } from "node:fs";
import { contentSpriteVendor } from "./icons-vendor.mjs";
const G = 18, Z = 8, OL = "#1d1426";
const ICON = {
  hunt: (R) => {   // 조이스틱: 빨간 공 · 막대 · 받침
    R(5, 13, 9, 4, OL); R(6, 14, 7, 2, "#3a2f86"); R(6, 14, 7, 1, "#7d6bd6");
    R(12, 12, 3, 2, OL); R(13, 12, 1, 1, "#ffd23f");
    R(8, 7, 3, 7, OL); R(9, 7, 1, 7, "#c3c8ff");
    R(6, 2, 7, 6, OL); R(5, 3, 9, 4, OL); R(7, 3, 5, 4, "#ff3b5c"); R(6, 4, 7, 2, "#ff3b5c"); R(7, 3, 2, 1, "#ffb3c1"); R(7, 4, 1, 1, "#ffffff"); R(10, 6, 3, 1, "#b0173a");
  },
  dodge: (R) => {  // 오락기 한 대: 분홍 몸통 · 하늘 간판 · 화면 속 버그
    R(4, 1, 10, 16, OL); R(5, 2, 8, 14, "#ff5fa2"); R(5, 2, 1, 14, "#d23f82"); R(12, 2, 1, 14, "#d23f82");
    R(5, 3, 8, 2, "#41e0ff"); R(6, 3, 6, 1, "#b8f6ff");
    R(5, 6, 8, 5, OL); R(6, 7, 6, 3, "#241f55"); R(8, 8, 2, 1, "#7dff8a"); R(7, 9, 4, 1, "#7dff8a");
    R(5, 12, 8, 2, "#7a2b57"); R(6, 12, 1, 1, "#ff3b3b"); R(9, 12, 1, 1, "#ffd23f"); R(11, 12, 1, 1, "#41e0ff"); R(8, 14, 2, 1, OL);
  },
  beat: (R) => {   // 묶인 두 음표(하늘 · 분홍) — 리듬 기계
    R(5, 2, 11, 4, OL); R(5, 2, 3, 12, OL); R(13, 2, 3, 11, OL);                 // 꼬리 줄 · 기둥 외곽
    R(6, 3, 9, 2, "#41e0ff"); R(6, 3, 1, 10, "#41e0ff"); R(14, 3, 1, 9, "#41e0ff"); R(6, 3, 9, 1, "#b8f6ff");
    R(1, 11, 7, 5, OL); R(2, 12, 5, 3, "#ff5fa2"); R(2, 12, 2, 1, "#ffb3d4");     // 왼쪽 머리
    R(9, 10, 7, 5, OL); R(10, 11, 5, 3, "#ff5fa2"); R(10, 11, 2, 1, "#ffb3d4");   // 오른쪽 머리
  },
  ally: (R) => {   // 2P 게임패드
    R(2, 6, 14, 7, OL); R(1, 8, 16, 6, OL); R(3, 7, 12, 5, "#41e0ff"); R(2, 9, 14, 4, "#41e0ff"); R(3, 7, 12, 1, "#b8f6ff");
    R(4, 9, 3, 1, OL); R(5, 8, 1, 3, OL);
    R(11, 8, 2, 2, "#ff5fa2"); R(13, 10, 2, 2, "#ffd23f"); R(11, 8, 1, 1, "#ffb3d4");
    R(2, 13, 4, 1, "#1a72a0"); R(12, 13, 4, 1, "#1a72a0"); R(7, 11, 4, 1, "#1a72a0");
  },
  shop: (R) => {   // 동전 더미: 쌓인 동전 셋 + 세운 동전
    const coin = (x, y) => { R(x, y, 7, 3, OL); R(x + 1, y + 1, 5, 1, "#ffc22e"); R(x + 1, y + 2, 5, 1, "#c27a12"); };
    coin(2, 14); coin(2, 12); coin(2, 10); coin(3, 8); R(4, 9, 3, 1, "#fff6b0");
    R(10, 5, 7, 10, OL); R(9, 7, 9, 6, OL); R(11, 6, 5, 8, "#ffc22e"); R(10, 8, 7, 4, "#ffc22e"); R(13, 8, 1, 4, "#fff6b0"); R(11, 6, 2, 1, "#fff8d6"); R(15, 11, 1, 2, "#c27a12");
  },
  pointer: (R) => {   // 누르는 오락기 단추(안내 '자동 사냥' 자리 — 예전엔 비버 발바닥)
    R(2, 12, 14, 5, OL); R(3, 13, 12, 3, "#3a2f86"); R(3, 13, 12, 1, "#7d6bd6");
    R(4, 7, 10, 6, OL); R(3, 9, 12, 4, OL); R(5, 8, 8, 4, "#ff3b5c"); R(4, 10, 10, 2, "#ff3b5c"); R(5, 8, 3, 1, "#ffb3c1"); R(5, 9, 1, 1, "#ffffff"); R(10, 11, 3, 1, "#b0173a");
    R(2, 3, 1, 3, "#ffd23f"); R(8, 1, 2, 3, "#ffd23f"); R(15, 3, 1, 3, "#ffd23f");   // 눌린 빛
  },
  // 성문 방어 경로 지도의 갈림길 칸(2026-12-10): 참고 게임 지도 칸처럼 글자 옆에 종류 그림 하나. 그림은 직접 그림
  'route-treasure': (R) => {   // 보물 상자: 주황 나무 · 금 띠 · 자물쇠 · 하늘 반짝
    R(2, 4, 14, 12, OL); R(3, 5, 12, 4, "#d9782e"); R(3, 5, 12, 1, "#ffb070"); R(3, 10, 12, 5, "#b4561f");
    R(5, 5, 2, 10, "#ffd23f"); R(11, 5, 2, 10, "#ffd23f"); R(5, 5, 1, 4, "#fff0a0");
    R(7, 8, 4, 5, OL); R(8, 9, 2, 2, "#ffd23f"); R(8, 9, 1, 1, "#ffffff");
    R(15, 0, 1, 3, "#41e0ff"); R(14, 1, 3, 1, "#41e0ff"); R(15, 1, 1, 1, "#ffffff");
  },
  'route-elite': (R) => {      // 정예: 뿔 투구 · 빨간 눈
    R(2, 1, 2, 2, OL); R(3, 3, 2, 3, OL); R(14, 1, 2, 2, OL); R(13, 3, 2, 3, OL);
    R(3, 2, 1, 1, "#fff0c4"); R(4, 4, 1, 2, "#fff0c4"); R(14, 2, 1, 1, "#fff0c4"); R(13, 4, 1, 2, "#fff0c4");
    R(4, 5, 10, 11, OL); R(3, 7, 12, 6, OL); R(5, 6, 8, 9, "#8a4ad8"); R(4, 8, 10, 4, "#8a4ad8"); R(5, 6, 8, 1, "#c9a0ff"); R(4, 8, 1, 3, "#c9a0ff");
    R(6, 9, 2, 2, OL); R(10, 9, 2, 2, OL); R(6, 9, 1, 1, "#ff3b5c"); R(10, 9, 1, 1, "#ff3b5c");
    R(8, 8, 2, 6, "#5a2a9a"); R(7, 13, 4, 2, OL); R(8, 13, 2, 1, "#ffd23f");
  },
  'route-secret': (R) => {     // 비밀: 남색 문 · 하늘 테 · 금 열쇠 구멍
    R(4, 2, 10, 15, OL); R(3, 4, 12, 11, OL); R(5, 3, 8, 13, "#241f55"); R(4, 5, 10, 9, "#241f55");
    R(5, 3, 8, 1, "#41e0ff"); R(4, 5, 1, 9, "#41e0ff"); R(13, 5, 1, 9, "#2a8ab0"); R(5, 15, 8, 1, "#2a8ab0");
    R(8, 6, 2, 1, "#ffd23f"); R(7, 7, 4, 2, "#ffd23f"); R(8, 9, 2, 4, "#ffd23f"); R(8, 7, 1, 1, "#ffffff");
    R(1, 1, 1, 1, "#ff5fa2"); R(16, 15, 1, 1, "#ff5fa2"); R(16, 2, 1, 1, "#41e0ff");
  },
};
export function arcadeIconPng(k) {
  const r = [], R = (x, y, w, h, f) => r.push(`<rect x="${x * Z}" y="${y * Z}" width="${w * Z}" height="${h * Z}" fill="${f}"/>`);
  ICON[k](R);
  return sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${G * Z}" height="${G * Z}" shape-rendering="crispEdges">${r.join("")}</svg>`)).png().toBuffer();
}
/** 8칸 스프라이트(hunt dodge beat forge / profile calendar compass gear) — 앞 셋만 오락실 그림, 나머지는 받은 그림 칸을 잘라 그대로 */
export async function contentSpriteArcade() {
  const C = G * Z, base = await (await contentSpriteVendor()).png().toBuffer();
  const comps = [];
  for (let i = 0; i < 8; i += 1) {
    const k = ["hunt", "dodge", "beat"][i];
    const input = k ? await arcadeIconPng(k) : await sharp(base).extract({ left: (i % 4) * C, top: Math.floor(i / 4) * C, width: C, height: C }).png().toBuffer();
    comps.push({ input, left: (i % 4) * C, top: Math.floor(i / 4) * C });
  }
  return sharp({ create: { width: C * 4, height: C * 2, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(comps).png();
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href && process.argv.includes("--write")) {   // 다른 굽기 스크립트가 import 할 때는 돌지 않게
  const D = "public/skinpacks/retro/icons/";
  await (await contentSpriteArcade()).toFile(D + "content-icons-content-sprite-v1.png");
  await sharp(await arcadeIconPng("ally")).toFile(D + "content-icons-nav-ally.png");
  await sharp(await arcadeIconPng("shop")).toFile(D + "content-icons-nav-shop.png");
  await sharp(await arcadeIconPng("pointer")).toFile(D + "ui-pointer-arcade.png");
  for (const k of ["route-treasure", "route-elite", "route-secret"]) await sharp(await arcadeIconPng(k)).toFile(D + k + ".png");   // dotUi.css 가 경로 지도 칸에 직접 건다
  // manifest 에 안내 단추 그림 자리를 잇는다(저장소 manifest 는 CRLF · 한 칸 들여쓰기)
  const MAN = "public/skinpacks/retro/manifest.json", m = JSON.parse(readFileSync(MAN, "utf8"));
  m.files["ui/content-icons/ui-pointer.png"] = "icons/ui-pointer-arcade.png";
  writeFileSync(MAN, (JSON.stringify(m, null, 1) + "\n").replace(/\n/g, "\r\n"));
  console.log("icons: sprite(hunt dodge beat) nav-ally nav-shop ui-pointer");
}
