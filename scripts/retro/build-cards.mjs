// 모험 카드 6장을 오락기 화면으로 다시 굽는다 (2026-12-10 동전 마을 오락실 컨셉) — 3판 그림(cards-chibi · cardDot) 위에
// 콘텐츠마다 다른 네온 테 · 위 전구 줄 · 주사선 · 화면 모서리 그늘. 한 점 = 4px(80 × 40 점), 아래 45% 는 글자 띠가 덮으니 테는 위 · 옆만 굵게.
import sharp from "sharp";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { CARD_IDS } from "./cards-chibi.mjs";
import { cardDot } from "./chibi-dots.mjs";
const NEON = { dodge: "#ff5fa2", beat: "#41e0ff", tower: "#b28cff", rift: "#3fe0b0", forge: "#ffb13b", expedition: "#7dff8a" };
const P = 4, W = 80, H = 40;
export function cabinetOverlay(id) {
  const c = NEON[id], r = [];
  const R = (x, y, w, h, f, o = 1) => r.push(`<rect x="${x * P}" y="${y * P}" width="${w * P}" height="${h * P}" fill="${f}" fill-opacity="${o}"/>`);
  for (let y = 1; y < H; y += 2) R(0, y, W, 1, "#0d0b1f", 0.13);          // 주사선
  for (const [x, y] of [[2, 2], [3, 2], [2, 3], [W - 4, 2], [W - 3, 2], [W - 3, 3]]) R(x, y, 1, 1, "#0d0b1f", 0.35);   // 화면 모서리 그늘
  R(0, 0, W, 2, "#0d0b1f"); R(0, 0, 2, H, "#0d0b1f"); R(W - 2, 0, 2, H, "#0d0b1f");   // 바깥 테
  R(1, 1, W - 2, 1, c); R(1, 1, 1, H - 1, c); R(W - 2, 1, 1, H - 1, c);              // 네온 테
  for (let x = 4; x < W - 4; x += 6) R(x, 1, 2, 1, "#ffffff");                        // 위 전구 줄
  R(0, 0, 1, 1, "#00000000"); R(W - 1, 0, 1, 1, "#00000000");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W * P}" height="${H * P}" shape-rendering="crispEdges">${r.join("")}</svg>`;
}
/** 성문 방어 = 슈팅 기계 · 비트 원정 = 리듬 기계 화면을 새로 그린다(80 × 40 점). 나머지 넷은 3판 그림 그대로 */
const SCREEN = {
  dodge: (R) => {
    R(0, 0, W, H, "#141033");
    for (const [x, y] of [[9, 5], [27, 3], [44, 8], [61, 4], [71, 12], [15, 15], [52, 17], [33, 13]]) R(x, y, 1, 1, "#8d86d8");
    // 버그 젤리 셋(둥근 몸 · 두 눈 · 발 셋) — 떨어지며 온다
    const bug = (x, y, c, d) => { R(x + 1, y, 6, 1, c); R(x, y + 1, 8, 4, c); R(x + 2, y + 2, 1, 1, "#ffffff"); R(x + 5, y + 2, 1, 1, "#ffffff"); R(x + 2, y + 3, 1, 1, "#0d0b1f"); R(x + 5, y + 3, 1, 1, "#0d0b1f"); R(x, y + 5, 2, 1, d); R(x + 3, y + 5, 2, 1, d); R(x + 6, y + 5, 2, 1, d); R(x + 1, y, 2, 1, "#ffffff", .5); };
    bug(14, 4, "#7dff8a", "#2f9a4a"); bug(36, 2, "#ff5fa2", "#a02a68"); bug(58, 5, "#41e0ff", "#13708f");
    // 위로 쏘는 빛 화살
    for (const [x, y] of [[40, 10], [40, 14], [18, 13], [62, 15]]) { R(x, y, 1, 3, "#ffe66b"); R(x, y, 1, 1, "#ffffff"); }
    R(37, 6, 6, 1, "#ffffff", .8); R(39, 5, 2, 3, "#ffffff", .8);   // 맞은 자리 번쩍
    // 성문(아래) — 돌 성벽 · 가운데 문 · 깃발
    R(0, 24, W, 16, "#6f6a8f"); for (let x = 0; x < W; x += 6) R(x, 21, 4, 3, "#6f6a8f"); R(0, 24, W, 1, "#9b96bd");
    for (let y = 27; y < H; y += 4) for (let x = (y % 8 ? 0 : 3); x < W; x += 7) R(x, y, 1, 3, "#57527a");
    R(33, 26, 14, 14, "#2a1f3d"); R(34, 27, 12, 13, "#4a3324"); R(39, 27, 1, 13, "#2a1f3d"); R(33, 26, 14, 1, "#ffd23f");
    R(40, 14, 1, 7, "#d8d2f0"); R(41, 14, 4, 3, "#ff5fa2");
  },
  beat: (R) => {
    R(0, 0, W, H, "#16113a");
    const lanes = ["#ff5fa2", "#41e0ff", "#ffd23f", "#7dff8a"], x0 = 18, lw = 11;
    lanes.forEach((c, i) => { const x = x0 + i * (lw + 1); R(x, 0, lw, H, c, .12); R(x, 0, 1, H, c, .35); });
    // 떨어지는 노트
    for (const [i, y] of [[0, 4], [1, 10], [2, 2], [3, 13], [1, 0], [0, 15], [2, 9], [3, 5]]) { const x = x0 + i * (lw + 1) + 1; R(x, y, lw - 2, 2, lanes[i]); R(x, y, lw - 2, 1, "#ffffff", .6); }
    // 판정 줄 · 번쩍
    R(x0 - 2, 19, 4 * (lw + 1) + 3, 1, "#ffffff"); R(x0 - 2, 18, 4 * (lw + 1) + 3, 1, "#ffffff", .35); R(x0 - 2, 20, 4 * (lw + 1) + 3, 1, "#ffffff", .35);
    R(x0 + 2 * (lw + 1) - 1, 16, lw + 2, 7, "#ffd23f", .35);
    // 양옆 스피커 · 음표
    for (const x of [3, 66]) { R(x, 6, 11, 16, "#0d0b1f"); R(x + 1, 7, 9, 14, "#2a2260"); R(x + 3, 9, 5, 5, "#0d0b1f"); R(x + 4, 10, 3, 3, "#7d6bd6"); R(x + 4, 16, 3, 3, "#0d0b1f"); }
    for (const [x, y, c] of [[6, 2, "#41e0ff"], [70, 1, "#ff5fa2"]]) { R(x, y, 1, 4, c); R(x - 2, y + 3, 2, 2, c); R(x + 1, y, 2, 1, c); }
  },
};
function screenPng(id) {
  const r = [], R = (x, y, w, h, f, o = 1) => r.push(`<rect x="${x * P}" y="${y * P}" width="${w * P}" height="${h * P}" fill="${f}" fill-opacity="${o}"/>`);
  SCREEN[id](R);
  return sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W * P}" height="${H * P}" shape-rendering="crispEdges">${r.join("")}</svg>`)).png().toBuffer();
}
export async function cabinetCard(id) {
  const base = SCREEN[id] ? await screenPng(id) : await (await cardDot(id)).png().toBuffer();
  const m = await sharp(base).metadata();
  const b = m.width === W * P ? base : await sharp(base).resize(W * P, H * P, { kernel: "nearest" }).png().toBuffer();
  return sharp(b).composite([{ input: Buffer.from(cabinetOverlay(id)) }]);
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href && process.argv.includes("--write")) {   // 다른 굽기 스크립트가 import 할 때는 돌지 않게
  for (const id of CARD_IDS) await (await cabinetCard(id)).webp({ lossless: true }).toFile(`public/skinpacks/retro/cards/${id}.webp`);
  console.log("cards", CARD_IDS.join(" "));
}
