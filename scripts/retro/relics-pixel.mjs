// 유물 아이콘 = 도트 (2026-12-09 사용자: "유물도 픽셀내용으로 수정")
//   받은 도트: 7Soul1 "496 pixel art icons for medieval/fantasy RPG" (CC0) — vendor/7soul1/spritesheet_7.png
//   묶음에 맞는 그림이 없거나 우리 그림이 더 맞는 유물(왕관 · 피리 · 등불 · 반지 · 종 · 행운 동전 …)과 결정 트리 · 재화 칸은 우리 그림(icons-chibi)을 같은 40칸 도트로 줄인다.
//   결과는 160 × 160 (40칸 × 4, 최근접) — 원래 아이콘과 같은 크기 · 같은 manifest 키.
import sharp from "sharp";
import { fileURLToPath } from "node:url";
import { png as svgPng, relicSvg } from "./icons-chibi.mjs";

const SHEET = fileURLToPath(new URL("./vendor/7soul1/spritesheet_7.png", import.meta.url));
const N = 40, K = 4;
/** 유물 id → 시트 안 상자 [x, y, w, h] (덩어리 상자로 잰 값, 2026-12-09) */
export const RELIC_VENDOR = {
  "ember-spark": [34, 873, 32, 32], "cinder-chunk": [160, 1033, 29, 29], "flame-dagger": [71, 469, 27, 33],
  "flame-feather": [2, 1256, 31, 33], "lava-heart": [2, 1361, 31, 33], "phoenix-plume": [70, 1447, 29, 33], "sun-core": [110, 146, 34, 34],
  "frost-pebble": [74, 182, 34, 34], icicle: [197, 1234, 26, 28], "snow-crystal": [221, 456, 32, 28], "glacier-shield": [74, 254, 34, 34],
  "copper-coin": [160, 971, 29, 29], "silver-button": [102, 1121, 27, 31], "gold-map": [192, 553, 31, 31],
  "golden-acorn": [131, 1117, 30, 31], "treasure-chest": [224, 928, 30, 23], "king-scepter": [2, 541, 32, 34],
  "wind-leaf": [2, 1291, 31, 33], "feather-fan": [215, 287, 29, 32], "cloud-wing": [35, 1241, 30, 33], "tempest-eye": [69, 1311, 30, 33],
  "river-stone": [227, 1069, 27, 26], "oak-shield": [134, 1545, 30, 30], "mountain-heart": [141, 785, 30, 22], "ancient-root": [71, 675, 31, 32], "world-seed": [146, 809, 25, 31],
  "star-sand": [134, 1609, 30, 30], "firefly-jar": [165, 1142, 27, 29], "moon-shell": [225, 654, 29, 30], "star-arrow": [2, 110, 34, 34], "comet-shard": [38, 218, 34, 34],
  "galaxy-pearl": [134, 1673, 30, 30], "aurora-orb": [146, 110, 34, 34],
  "clam-shell": [134, 1801, 31, 26], "water-drop": [34, 907, 32, 32], "kingfisher-feather": [102, 1863, 31, 32], "tide-compass": [36, 469, 33, 33],
  "mermaid-harp": [192, 520, 31, 31], "sea-tear": [130, 1051, 28, 31],
};
const up = (raw) => sharp(raw, { raw: { width: N, height: N, channels: 4 } }).resize(N * K, N * K, { kernel: "nearest" }).png();

/** 받은 시트에서 한 칸 → 40칸 가운데(바닥 쪽 정렬 없이 가운데) */
async function vendorIcon([x, y, w, h]) {
  const cut = await sharp(SHEET).extract({ left: x, top: y, width: w, height: h }).png().toBuffer();
  const raw = await sharp({ create: { width: N, height: N, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: cut, left: Math.floor((N - w) / 2), top: Math.floor((N - h) / 2) }]).raw().toBuffer();
  return up(raw);
}
/** 우리 그림을 40칸 도트로 — 줄인 뒤 알파를 끊고 24색으로 */
async function pixelize(id) {
  const big = await svgPng(relicSvg(id)).toBuffer();
  const small = await sharp(big).resize(N, N, { fit: "contain", kernel: "lanczos3", background: { r: 0, g: 0, b: 0, alpha: 0 } }).ensureAlpha().raw().toBuffer();
  for (let i = 0; i < small.length; i += 4) small[i + 3] = small[i + 3] >= 110 ? 255 : 0;
  const q = await sharp(small, { raw: { width: N, height: N, channels: 4 } }).png({ palette: true, colours: 24, dither: 0, effort: 10 }).toBuffer();
  return up(await sharp(q).ensureAlpha().raw().toBuffer());
}
/** 유물 한 장(sharp) — 받은 그림이 있으면 그것, 없으면 우리 그림 도트화 */
export const relicPixel = (id) => (RELIC_VENDOR[id] ? vendorIcon(RELIC_VENDOR[id]) : pixelize(id));
