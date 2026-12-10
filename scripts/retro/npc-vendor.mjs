// 마을 주민 4판 — 동료와 같은 Classic Hero 계열 받은 도트 (2026-12-10, 사용자: "npc도 동료같은 리소스 찾아다가 수정해줘")
//   원본 = scripts/retro/vendor/npcs/ (OpenGameArt CC0 일곱 장 — 출처는 vendor/README.md)
//   시트 = npc-chibi 와 같은 틀(4칸 × 칸 160, 서기 · 숨 · 깜박 · 서기) — 게임 쪽 villageNpcs.css · 성문 배경(bg-vendor 첫 칸)은 그대로 읽는다.
//   그림은 ×6 최근접, 발 줄 148 · 몸 가운데 x 84 (3판 주민 키 100 ~ 125 · 발 148 에 맞춤). 칸은 원본의 서 있는 네 칸.
//   id 는 3판 주민 이름 그대로(팩 manifest 호환) — 생김새 · 이름만 바뀐다(src/skin/VillageNpcs.tsx NPC 표).
//   merchant 는 원정 비밀 대장을 깬 결과 화면에만 낮은 확률로 나오는 비밀 상인(src/game/SecretMerchantCard.tsx) — 마을엔 서지 않는다.
import sharp from "sharp";
import { join, dirname } from "node:path";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const V = join(dirname(fileURLToPath(import.meta.url)), "vendor", "npcs");
const CELL = 160, K = 6, FOOT = 148, CX = 84;
const TAUPE = [157, 142, 135];
/** 작은 격자(16 × 16, 첫 칸 x 16 · y 16) 첫 줄 네 칸 */
const small = (top = 16, h = 16) => [0, 1, 2, 3].map((c) => [16 + 16 * c, top, 16, h]);

/** id → 원본 · 서 있는 네 칸 [x, y, w, h] · 배경색(투명으로). 동료 몸(vendor/allies)과 같은 그림은 쓰지 않는다 — 2026-12-10 모험가 소녀 · 해골 검사가 동료로 가서 이야기꾼 · 비밀 상인을 바꿈 */
export const VENDOR_NPCS = {
  badger: { file: "aki.png", key: TAUPE, frames: small() },   // 대장장이 — Aki (Umz)
  otter: { file: "chef.png", frames: small(4, 21) },   // 요리사(상점) — Chef A1 (Umz), 모자가 칸 위로 올라가 위를 더 자른다
  hog: { file: "greencap.png", key: TAUPE, frames: small() },   // 약초꾼 — Green Cap Character (isaiah658)
  crane: { file: "mrs-man.png", key: TAUPE, frames: small() },   // 이야기꾼 소녀 — Mrs. Man (knekko)
  mole: { file: "tuxedo.png", frames: [0, 1, 2, 3].map((r) => [1, 1 + 30 * r, 40, 29]) },   // 유물 감정사 — Gentleman Spy (DezrasDragons), 41 × 30 격자 첫 열
  frog: { file: "soldier.png", frames: small() },   // 성문지기 — Soldier Helmet (Umz)
  merchant: { file: "gremlin.png", frames: [4, 25, 46, 66].map((x) => [x, 1, 18, 22]) },   // 비밀 상인 — Gremlin (Umz), 주황 눈의 검은 그림자. 칸 간격이 약 21점이라 칸마다 따로
};

const raw = async (file) => { const { data, info } = await sharp(join(V, file)).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { data, w: info.width, h: info.height }; };
function crop(r, [x, y, w, h], key) {
  const o = Buffer.alloc(w * h * 4);
  for (let j = 0; j < h; j += 1) r.data.copy(o, j * w * 4, ((y + j) * r.w + x) * 4, ((y + j) * r.w + x + w) * 4);
  if (key) for (let i = 0; i < o.length; i += 4) if (o[i] === key[0] && o[i + 1] === key[1] && o[i + 2] === key[2]) o[i + 3] = 0;
  return { data: o, w, h };
}
function bbox(c) {
  let x0 = c.w, x1 = -1, y0 = c.h, y1 = -1;
  for (let y = 0; y < c.h; y += 1) for (let x = 0; x < c.w; x += 1) if (c.data[(y * c.w + x) * 4 + 3] > 0) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  return { x0, x1, y0, y1 };
}

/** 주민 시트(sharp) — 받은 그림이 없으면 null(부르는 쪽이 3판 손그림으로) */
export async function npcVendorSheet(id) {
  const A = VENDOR_NPCS[id];
  if (!A || !existsSync(join(V, A.file))) return null;
  const src = await raw(A.file), cells = A.frames.map((f) => crop(src, f, A.key));
  // 첫 칸 상자로 네 칸을 같이 맞춘다(숨 쉴 때 팔이 움직여도 몸이 흔들리지 않게)
  const b = bbox(cells[0]);
  const layers = [];
  for (const [i, c] of cells.entries()) {
    const left = Math.round(i * CELL + CX - ((b.x0 + b.x1 + 1) / 2) * K), top = FOOT - (b.y1 + 1) * K;
    const img = await sharp(c.data, { raw: { width: c.w, height: c.h, channels: 4 } }).resize(c.w * K, c.h * K, { kernel: "nearest" }).png().toBuffer();
    // 칸 밖으로 넘치는 부분은 잘라 옆 칸에 비치지 않게
    const L = Math.max(left, i * CELL), T = Math.max(0, top), R = Math.min(left + c.w * K, (i + 1) * CELL), B = Math.min(top + c.h * K, CELL);
    if (R <= L || B <= T) continue;
    layers.push({ input: await sharp(img).extract({ left: L - left, top: T - top, width: R - L, height: B - T }).png().toBuffer(), left: L, top: T });
  }
  return sharp({ create: { width: CELL * 4, height: CELL, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(layers);
}
