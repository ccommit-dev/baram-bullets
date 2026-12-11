// 유물 아이콘 = 도트 (2026-12-09 사용자: "유물도 픽셀내용으로 수정")
//   받은 도트: 7Soul1 "496 pixel art icons for medieval/fantasy RPG" (CC0) — vendor/7soul1/spritesheet_7.png
//   묶음에 맞는 그림이 없거나 우리 그림이 더 맞는 유물(왕관 · 피리 · 등불 · 반지 · 종 · 행운 동전 …)과 결정 트리 · 재화 칸은 우리 그림(icons-chibi)을 같은 40칸 도트로 줄인다.
//   결과는 160 × 160 (40칸 × 4, 최근접) — 원래 아이콘과 같은 크기 · 같은 manifest 키.
//   2026-12-10 한 결로(사용자 "모두진행"): 모든 유물 그림은 긴 변 32점(40칸의 80%) 한 해상도 → 같은 4배. 받은 도트(27~34점)는 최근접으로 32점에 맞춘다
//   (lanczos 는 방패 같은 면에 분홍 · 파랑 점이 끼어 버림), 우리 그림은 처음부터 32점에 맞춰 그린다. 둘 다 icon-style.mjs(공용 팔레트 · 외곽선 1점 · 오른쪽 아래 그림자)를 거친다.
//   받은 그림이 재화 아이콘(icons-vendor ICON_VENDOR)과 같은 칸이면 안 된다 — 같은 그림이 유물이자 재화로 보인다.
//   2026-12-11 사용자 "나노바나나2 · sprite-gen 으로 만든 유물 적용": vendor/nanobanana/relics/<id>.png(28종)가 있으면 그것이 먼저.
//   Gemini 이미지 생성으로 그려 sprite-gen 방식(마젠타 바탕 → 덩어리 → 칸 대표색 → Resurrect 64 → icon-style)으로 이미 40칸에 맞춘 그림이라 4배만 한다.
import sharp from "sharp";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { png as svgPng, relicSvg } from "./icons-chibi.mjs";
import { alphaBox, styleRaw } from "./icon-style.mjs";

const SHEET = fileURLToPath(new URL("./vendor/7soul1/spritesheet_7.png", import.meta.url));
const N = 40, K = 4, ART = 32;   // 칸 40 · 그림 긴 변 32(80%) · 4배
/** 유물 id → 시트 안 상자 [x, y, w, h] (덩어리 상자로 잰 값, 2026-12-09) */
export const RELIC_VENDOR = {
  "ember-spark": [34, 873, 32, 32], "cinder-chunk": [160, 1033, 29, 29], "flame-dagger": [71, 469, 27, 33],
  "flame-feather": [2, 1256, 31, 33], "lava-heart": [2, 1361, 31, 33], "phoenix-plume": [70, 1447, 29, 33], "sun-core": [110, 146, 34, 34],
  "frost-pebble": [74, 182, 34, 34], icicle: [197, 1234, 26, 28], "snow-crystal": [221, 456, 32, 28], "glacier-shield": [74, 254, 34, 34],
  "gold-map": [2, 362, 33, 34],   // 2026-12-10 황금 지도는 나침반 아이콘과 겹쳐 다른 칸으로, 구리 동전 · 은 단추는 재화(금화 · 은화 · 장비)와 겹쳐 우리 그림
  "golden-acorn": [131, 1117, 30, 31], "treasure-chest": [224, 928, 30, 23], "king-scepter": [2, 541, 32, 34],
  "wind-leaf": [2, 1291, 31, 33], "feather-fan": [215, 287, 29, 32], "cloud-wing": [35, 1241, 30, 33], "tempest-eye": [69, 1311, 30, 33],
  "river-stone": [227, 1069, 27, 26], "oak-shield": [134, 1545, 30, 30], "mountain-heart": [141, 785, 30, 22], "ancient-root": [71, 675, 31, 32], "world-seed": [146, 809, 25, 31],
  "star-sand": [134, 1609, 30, 30], "firefly-jar": [165, 1142, 27, 29], "moon-shell": [225, 654, 29, 30], "star-arrow": [2, 110, 34, 34], "comet-shard": [38, 218, 34, 34],
  "galaxy-pearl": [134, 1673, 30, 30], "aurora-orb": [146, 110, 34, 34],
  "clam-shell": [134, 1801, 31, 26], "water-drop": [34, 907, 32, 32], "kingfisher-feather": [102, 1863, 31, 32], "tide-compass": [36, 469, 33, 33],
  "mermaid-harp": [192, 520, 31, 31], "sea-tear": [130, 1051, 28, 31],
};
const up = (raw) => sharp(raw, { raw: { width: N, height: N, channels: 4 } }).resize(N * K, N * K, { kernel: "nearest" }).png();

/** 투명 40칸에 그림(raw w × h)을 가운데 놓고 문법 맞추기 */
async function styled(buf, w, h, opt) {
  const raw = await sharp({ create: { width: N, height: N, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: buf, raw: { width: w, height: h, channels: 4 }, left: Math.floor((N - w) / 2), top: Math.floor((N - h) / 2) }]).raw().toBuffer();
  return styleRaw(raw, N, N, opt);
}
/** 문법을 거친 그림의 긴 변(그림자 빼고 — 그림자는 알파 110, 그림 · 외곽선은 255) */
const artSide = (px) => { const b = alphaBox(px, N, N, 255); return b ? Math.max(b[2] - b[0], b[3] - b[1]) + 1 : 0; };
/** 다듬은 원본(src, sw × sh) → 긴 변 L 점으로 뽑아 문법을 거친다. 알파 110 · 점 지우기로 흐린 가장자리 · 가는 끝이 빠져
 *  1~3점 작아지면(뿔피리 · 결정 나무 · 세계수 씨앗 …) L 을 1점씩 키운다 — 받은 그림 · 우리 그림 모두 그림자 뺀 긴 변이 32점 */
async function fit(src, sw, sh, kernel, minSpeck = 0) {
  for (let L = ART; ; L += 1) {
    const f = L / Math.max(sw, sh), w = Math.max(1, Math.round(sw * f)), h = Math.max(1, Math.round(sh * f));
    const small = await sharp(src, { raw: { width: sw, height: sh, channels: 4 } }).resize(w, h, { kernel }).raw().toBuffer();
    // 반짝이 점을 지운 뒤에 잰다(점이 상자를 넓혀 32점인 척하지 않게) — 점 문턱도 넓이만큼(L²) 같이 키운다
    const px = await styled(small, w, h, { minSpeck: Math.round(minSpeck * (L / ART) ** 2) });
    if (artSide(px) >= ART || L >= N - 2) return up(px);
  }
}
/** 받은 시트에서 한 칸 → 알파 상자로 다듬어 최근접으로(lanczos 는 방패 같은 면에 분홍 · 파랑 점이 낀다) */
async function vendorIcon([x, y, w, h]) {
  const raw = await sharp(SHEET).extract({ left: x, top: y, width: w, height: h }).ensureAlpha().raw().toBuffer();
  const b = alphaBox(raw, w, h, 110) ?? [0, 0, w - 1, h - 1];
  const tw = b[2] - b[0] + 1, th = b[3] - b[1] + 1;
  const cut = await sharp(raw, { raw: { width: w, height: h, channels: 4 } }).extract({ left: b[0], top: b[1], width: tw, height: th }).raw().toBuffer();
  return fit(cut, tw, th, "nearest");
}
/** 우리 그림 → 큰 SVG 렌더에서 바로 긴 변 32점으로(40 으로 줄인 뒤 다시 줄이지 않는다) */
async function pixelize(id) {
  const big = await svgPng(relicSvg(id)).toBuffer();
  const t = await sharp(big).trim({ threshold: 1 }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return fit(t.data, t.info.width, t.info.height, "lanczos3", 16);   // 둘레 반짝이 점은 지운다(빛은 화면 연출이 맡는다)
}
/** 유물 한 장(sharp) — 받은 그림이 있으면 그것, 없으면 우리 그림 도트화 */
const nbPath = (id) => fileURLToPath(new URL(`./vendor/nanobanana/relics/${id}.png`, import.meta.url));
/** 나노바나나 유물 — 40 × 40 투명 칸 그대로 4배 */
const nbIcon = async (id) => up(await sharp(nbPath(id)).ensureAlpha().raw().toBuffer());
export const relicPixel = (id) => (existsSync(nbPath(id)) ? nbIcon(id) : RELIC_VENDOR[id] ? vendorIcon(RELIC_VENDOR[id]) : pixelize(id));
