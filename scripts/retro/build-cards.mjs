// 2026-12-14 부터 모험 카드는 cards-steppe.mjs(나노바나나 2 초원 그림)가 굽는다 — 이 스크립트를 다시 돌리면 초원 카드를 오락기 네온 화면으로 덮는다
// 모험 카드 6장을 오락기 화면으로 다시 굽는다 (2026-12-10 동전 마을 오락실 컨셉) — 3판 그림(cards-chibi · cardDot) 위에
// 콘텐츠마다 다른 네온 테 · 위 전구 줄 · 주사선 · 화면 모서리 그늘. 아래 45% 는 글자 띠가 덮으니 테는 위 · 옆만 굵게.
// 2026-12-10 사용자 "조금 더 고픽셀로": 한 점 4px(80 × 40) → 2px(160 × 80). 그림 좌표는 굵은 점(R, 80 × 40) 그대로 두고 잔 점(F)으로 윤곽 · 빛을 더한다.
import sharp from "sharp";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { CARD_IDS } from "./cards-chibi.mjs";
import { cardSvg } from "./cards-chibi.mjs";
import { dotSheet } from "./dotify.mjs";
const NEON = { dodge: "#ff5fa2", beat: "#41e0ff", tower: "#b28cff", rift: "#3fe0b0", forge: "#ffb13b", expedition: "#7dff8a" };
const P = 2, W = 160, H = 80;   // 잔 점 격자. 굵은 점 하나 = 잔 점 2 × 2
export function cabinetOverlay(id) {
  const c = NEON[id], r = [];
  const F = (x, y, w, h, f, o = 1) => r.push(`<rect x="${x * P}" y="${y * P}" width="${w * P}" height="${h * P}" fill="${f}" fill-opacity="${o}"/>`);
  for (let y = 1; y < H; y += 2) F(0, y, W, 1, "#0d0b1f", 0.12);          // 주사선(잔 점 한 줄 걸러)
  for (const [x, y, w, h] of [[4, 4, 4, 1], [4, 5, 2, 2], [W - 8, 4, 4, 1], [W - 6, 5, 2, 2]]) F(x, y, w, h, "#0d0b1f", 0.35);   // 화면 모서리 그늘
  F(0, 0, W, 4, "#0d0b1f"); F(0, 0, 4, H, "#0d0b1f"); F(W - 4, 0, 4, H, "#0d0b1f");   // 바깥 테
  F(1, 1, W - 2, 2, c); F(1, 1, 2, H - 1, c); F(W - 3, 1, 2, H - 1, c);              // 네온 테
  F(1, 1, W - 2, 1, "#ffffff", 0.35);                                                  // 테 윗면 빛
  for (let x = 8; x < W - 8; x += 12) { F(x, 1, 3, 2, "#fff6c8"); F(x, 1, 1, 1, "#ffffff"); F(x + 1, 3, 1, 1, c, 0.6); }   // 위 전구 줄(빛 번짐 한 점)
  F(0, 0, 2, 2, "#00000000"); F(W - 2, 0, 2, 2, "#00000000");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W * P}" height="${H * P}" shape-rendering="crispEdges">${r.join("")}</svg>`;
}
/** 성문 방어 = 슈팅 기계 · 비트 원정 = 리듬 기계 화면을 새로 그린다. R = 굵은 점(80 × 40 좌표), F = 잔 점(160 × 80 좌표). 나머지 넷은 3판 그림을 160 × 80 점으로 */
const SCREEN = {
  dodge: (R, F) => {
    R(0, 0, 80, 40, "#141033");
    for (const [x, y] of [[9, 5], [27, 3], [44, 8], [61, 4], [71, 12], [15, 15], [52, 17], [33, 13]]) R(x, y, 1, 1, "#8d86d8");
    for (const [x, y] of [[37, 21], [99, 11], [131, 33], [9, 25], [77, 3], [147, 7], [117, 21], [59, 29]]) F(x, y, 1, 1, "#5d57a8");   // 먼 별
    for (const [x, y] of [[54, 6], [122, 8]]) { F(x, y - 1, 1, 3, "#ffffff", .8); F(x - 1, y, 3, 1, "#ffffff", .8); }   // 반짝이는 별
    // 버그 젤리 셋(둥근 몸 · 두 눈 · 발 셋) — 떨어지며 온다
    const bug = (x, y, c, d) => {
      const X = x * 2, Y = y * 2;   // 잔 점 외곽선을 먼저 깔고 몸을 얹는다
      F(X + 1, Y - 1, 14, 1, "#0d0b1f"); F(X - 1, Y + 1, 1, 8, "#0d0b1f"); F(X + 16, Y + 1, 1, 8, "#0d0b1f"); F(X, Y, 1, 1, "#0d0b1f"); F(X + 15, Y, 1, 1, "#0d0b1f");
      R(x + 1, y, 6, 1, c); R(x, y + 1, 8, 4, c); F(X, Y + 1, 16, 1, c);
      F(X + 2, Y + 7, 12, 3, d, .55);                                       // 배 그늘
      R(x + 2, y + 2, 1, 1, "#ffffff"); R(x + 5, y + 2, 1, 1, "#ffffff"); R(x + 2, y + 3, 1, 1, "#0d0b1f"); R(x + 5, y + 3, 1, 1, "#0d0b1f");
      F(X + 4, Y + 6, 1, 1, "#0d0b1f"); F(X + 10, Y + 6, 1, 1, "#0d0b1f"); F(X + 5, Y + 6, 1, 1, "#ffffff"); F(X + 11, Y + 6, 1, 1, "#ffffff");   // 눈 반짝
      F(X + 6, Y + 9, 4, 1, "#0d0b1f");                                     // 입
      R(x, y + 5, 2, 1, d); R(x + 3, y + 5, 2, 1, d); R(x + 6, y + 5, 2, 1, d);
      F(X + 2, Y + 1, 5, 1, "#ffffff", .75); F(X + 2, Y + 2, 2, 1, "#ffffff", .5);   // 젤리 윗면 빛
    };
    bug(14, 4, "#7dff8a", "#2f9a4a"); bug(36, 2, "#ff5fa2", "#a02a68"); bug(58, 5, "#41e0ff", "#13708f");
    // 위로 쏘는 빛 화살
    for (const [x, y] of [[40, 10], [40, 14], [18, 13], [62, 15]]) { F(x * 2 - 1, y * 2 + 1, 4, 5, "#ffe66b", .35); R(x, y, 1, 3, "#ffe66b"); F(x * 2, y * 2, 2, 2, "#ffffff"); }   // 빛 화살 + 번짐
    R(37, 6, 6, 1, "#ffffff", .8); R(39, 5, 2, 3, "#ffffff", .8);   // 맞은 자리 번쩍
    // 성문(아래) — 돌 성벽 · 가운데 문 · 깃발
    R(0, 24, 80, 16, "#6f6a8f"); for (let x = 0; x < 80; x += 6) { R(x, 21, 4, 3, "#6f6a8f"); F(x * 2, 42, 8, 1, "#9b96bd"); F(x * 2 + 7, 42, 1, 6, "#57527a"); } R(0, 24, 80, 1, "#9b96bd");
    for (let y = 27; y < 40; y += 4) { F(0, y * 2 - 1, 160, 1, "#57527a", .7); for (let x = (y % 8 ? 0 : 3); x < 80; x += 7) R(x, y, 1, 3, "#57527a"); }   // 돌 줄눈(잔 점 가로줄)
    R(33, 26, 14, 14, "#2a1f3d"); R(34, 27, 12, 13, "#4a3324"); R(39, 27, 1, 13, "#2a1f3d"); R(33, 26, 14, 1, "#ffd23f");
    for (let y = 58; y < 80; y += 5) F(68, y, 24, 1, "#2a1f3d", .6);              // 문 널빤지
    F(74, 66, 2, 2, "#ffd23f"); F(84, 66, 2, 2, "#ffd23f");                       // 문고리
    R(40, 14, 1, 7, "#d8d2f0"); R(41, 14, 4, 3, "#ff5fa2"); F(82, 28, 8, 1, "#ffb3d4"); F(88, 33, 2, 1, "#a02a68");   // 깃발 빛 · 주름
  },
  beat: (R, F) => {
    R(0, 0, 80, 40, "#16113a");
    const lanes = ["#ff5fa2", "#41e0ff", "#ffd23f", "#7dff8a"], x0 = 18, lw = 11;
    lanes.forEach((c, i) => { const x = x0 + i * (lw + 1); R(x, 0, lw, 40, c, .12); F(x * 2, 0, 1, 80, c, .5); F(x * 2 + 1, 0, 1, 80, c, .2); });
    // 떨어지는 노트
    for (const [i, y] of [[0, 4], [1, 10], [2, 2], [3, 13], [1, 0], [0, 15], [2, 9], [3, 5]]) { const x = x0 + i * (lw + 1) + 1, X = x * 2, Y = y * 2, w = (lw - 2) * 2;
      F(X - 1, Y - 1, w + 2, 6, "#0d0b1f"); R(x, y, lw - 2, 2, lanes[i]); F(X, Y, w, 1, "#ffffff", .8); F(X, Y + 3, w, 1, "#0d0b1f", .35); F(X + 1, Y + 1, 2, 1, "#ffffff", .6);   // 노트: 잔 점 외곽 · 윗빛 · 아랫그늘
      F(X + 2, Y - 5, w - 4, 4, lanes[i], .18); }   // 떨어지는 꼬리
    // 판정 줄 · 번쩍
    R(x0 - 2, 19, 4 * (lw + 1) + 3, 1, "#ffffff"); R(x0 - 2, 18, 4 * (lw + 1) + 3, 1, "#ffffff", .35); R(x0 - 2, 20, 4 * (lw + 1) + 3, 1, "#ffffff", .35);
    R(x0 + 2 * (lw + 1) - 1, 16, lw + 2, 7, "#ffd23f", .35);
    for (const [dx, dy] of [[-3, -2], [lw + 2, -3], [-2, 4], [lw + 3, 5], [lw / 2, -5]]) F((x0 + 2 * (lw + 1)) * 2 + dx * 2, 38 + dy * 2, 2, 2, "#fff6b0");   // 맞힌 자리 불꽃 알갱이
    // 양옆 스피커 · 음표
    for (const x of [3, 66]) { R(x, 6, 11, 16, "#0d0b1f"); R(x + 1, 7, 9, 14, "#2a2260"); F(x * 2 + 2, 14, 18, 1, "#4a3fa0"); R(x + 3, 9, 5, 5, "#0d0b1f"); R(x + 4, 10, 3, 3, "#7d6bd6"); F(x * 2 + 9, 21, 2, 2, "#c3c8ff"); R(x + 4, 16, 3, 3, "#0d0b1f"); F(x * 2 + 9, 33, 2, 2, "#3a2f86"); }   // 스피커 윗빛 · 콘 반짝
    for (const [x, y, c] of [[6, 2, "#41e0ff"], [70, 1, "#ff5fa2"]]) { R(x, y, 1, 4, c); R(x - 2, y + 3, 2, 2, c); R(x + 1, y, 2, 1, c); }
  },
};
function screenPng(id) {
  const r = [], F = (x, y, w, h, f, o = 1) => r.push(`<rect x="${x * P}" y="${y * P}" width="${w * P}" height="${h * P}" fill="${f}" fill-opacity="${o}"/>`);
  const R = (x, y, w, h, f, o = 1) => F(x * 2, y * 2, w * 2, h * 2, f, o);
  SCREEN[id](R, F);
  return sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W * P}" height="${H * P}" shape-rendering="crispEdges">${r.join("")}</svg>`)).png().toBuffer();
}
export async function cabinetCard(id) {
  const base = SCREEN[id] ? await screenPng(id) : await (await dotSheet([{ svg: cardSvg(id), col: 0, row: 0 }], W, H, 1, 1, { K: P, colours: 48, outline: false })).png().toBuffer();
  const m = await sharp(base).metadata();
  const b = m.width === W * P ? base : await sharp(base).resize(W * P, H * P, { kernel: "nearest" }).png().toBuffer();
  return sharp(b).composite([{ input: Buffer.from(cabinetOverlay(id)) }]);
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href && process.argv.includes("--write")) {   // 다른 굽기 스크립트가 import 할 때는 돌지 않게
  for (const id of CARD_IDS) await (await cabinetCard(id)).webp({ lossless: true }).toFile(`public/skinpacks/retro/cards/${id}.webp`);
  console.log("cards", CARD_IDS.join(" "));
}
