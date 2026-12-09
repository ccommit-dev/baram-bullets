// 받은 도트 동료 (2026-12-09, 사용자: 캐릭터 12판 "2번 6번 동료로 채택" → "이어서 진행" — 주인공과 같은 그림이면 동료 쪽만 색을 바꾼다)
//   원본 = scripts/retro/vendor/heroes/ (주인공 hero-ext.mjs 와 같은 Classic Hero 격자 41 × 30, 1px 격자선)
//   팩 동료 시트 = 8 × 4 칸, 칸 80 × 61 (ally-chibi 와 같은 틀 · 줄 = 대기 6 · 걷기 6 · 공격 8 · 피격 4) — 게임 쪽은 바꿀 것이 없다.
//   그림은 ×2 최근접, 몸 가운데 x 40(공격 32 — 창끝이 칸 안에) · 발 줄 58 (다른 동료 대기 칸 상자 x 22 ~ 56 · y ~ 57 에 맞춤)
//   스킨 팩을 꺼도 빈칸이 없게 원래 자리(public/titans/anim/allies/<id>.webp, 칸 360 × 274)에 같은 그림을 키워 둔다 — origSheet
import sharp from "sharp";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const V = join(dirname(fileURLToPath(import.meta.url)), "vendor", "heroes");
const CW = 80, CH = 61, COLS = 8, ROWS = 4, K = 2, FOOT = 58;

/** 동료 id → 원본 · 칸 · 색 바꾸기. 칸은 [열, 줄](격자), 피격은 [열, 줄, 뒤로 밀림 px] */
export const VENDOR_ALLIES = {
  // 뿔투구 방패수 — 주인공 캐릭터 frost 와 같은 원본이라 망토(남보라 → 진홍) · 머리(금발 → 적갈)를 바꾼다 — 투구까지 청동으로 돌리면 얼굴 가리개가 갈색 덩어리가 된다
  hilda: {
    file: "valkyrie.png", body: 16,
    idle: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 2], [0, 1]],
    walk: [[1, 0], [1, 1], [1, 2], [1, 3], [1, 4], [1, 5]],
    attack: [[0, 0], [2, 0], [3, 0], [3, 1], [3, 1], [3, 0], [2, 5], [0, 0]],
    hit: [[0, 0, -2], [0, 0, -3], [0, 1, -2], [0, 1, -1]],
    recolor: "hilda",
  },
};

const raw = async (img) => { const { data, info } = await sharp(img).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { data, w: info.width, h: info.height }; };
function crop(r, x, y, w, h) { const o = Buffer.alloc(w * h * 4); for (let j = 0; j < h; j += 1) r.data.copy(o, j * w * 4, ((y + j) * r.w + x) * 4, ((y + j) * r.w + x + w) * 4); return { data: o, w, h }; }
const cellAt = (src, c, r) => crop(src, 1 + c * 41, 1 + r * 30, 40, 29);
const feetRow = (r) => { for (let y = r.h - 1; y >= 0; y -= 1) for (let x = 0; x < r.w; x += 1) if (r.data[(y * r.w + x) * 4 + 3] > 0) return y + 1; return r.h; };

function hsv([r, g, b]) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0;
  if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, mx ? d / mx : 0, mx / 255];
}
function rgb(h, s, v) {
  const c = v * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = v - c;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return [r, g, b].map((t) => Math.round((t + m) * 255));
}
/** 색 바꾸기 — 색상 구간마다. 살색 · 쇳빛 투구 · 외곽선(어두움) · 하얀 창날은 그대로 */
const RECOLOR = {
  hilda(c) {
    const [h, s, v] = hsv(c);
    if (v < 0.16) return c;   // 외곽선
    if (h >= 215 && h <= 290 && s > 0.25) return rgb(352, Math.min(1, s + 0.1), Math.min(1, v * 1.05));   // 망토 남보라 → 진홍
    if (h >= 40 && h <= 62 && s > 0.45) return rgb(h - 30, s, v * 0.92);   // 금발 → 적갈
    return c;
  },
};

/** 팩 동료 시트(sharp, 640 × 244) */
export async function vendorAllySheet(id) {
  const A = VENDOR_ALLIES[id], src = await raw(join(V, A.file));
  const feet = Math.max(...A.idle.map(([c, r]) => feetRow(cellAt(src, c, r))));
  const comps = [];
  for (const [row, key] of ["idle", "walk", "attack", "hit"].entries()) {
    const cx = key === "attack" ? 32 : 40;
    for (const [i, [c, r, dx = 0]] of A[key].entries()) {
      const cell = cellAt(src, c, r);
      const big = await sharp(cell.data, { raw: { width: 40, height: 29, channels: 4 } }).resize(80, 58, { kernel: "nearest" }).raw().toBuffer();
      // 칸 안에 놓기 — 몸 가운데 · 발 줄 맞추고 칸 밖은 자른다
      const left = cx + dx - A.body * K, top = FOOT - feet * K;
      const sx = Math.max(0, -left), sy = Math.max(0, -top), ex = Math.min(80, CW - left), ey = Math.min(58, CH - top);
      const part = crop({ data: big, w: 80, h: 58 }, sx, sy, ex - sx, ey - sy);
      comps.push({ input: await sharp(part.data, { raw: { width: part.w, height: part.h, channels: 4 } }).png().toBuffer(), left: i * CW + left + sx, top: row * CH + top + sy });
    }
  }
  const sheet = await sharp({ create: { width: CW * COLS, height: CH * ROWS, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(comps).raw().toBuffer();
  const fn = RECOLOR[A.recolor];
  if (fn) for (let i = 0; i < sheet.length; i += 4) if (sheet[i + 3]) { const o = fn([sheet[i], sheet[i + 1], sheet[i + 2]]); sheet[i] = o[0]; sheet[i + 1] = o[1]; sheet[i + 2] = o[2]; }
  return sharp(sheet, { raw: { width: CW * COLS, height: CH * ROWS, channels: 4 } }).png();
}

/** 원래 자리 시트(2880 × 1096, 칸 360 × 274) — 팩 칸을 칸마다 최근접으로 키운다(스킨 팩을 꺼도 빈칸이 없게) */
export async function origSheet(id) {
  const small = await (await vendorAllySheet(id)).toBuffer(), comps = [];
  for (let r = 0; r < ROWS; r += 1) for (let c = 0; c < COLS; c += 1) {
    const cell = await sharp(small).extract({ left: c * CW, top: r * CH, width: CW, height: CH }).resize(360, 274, { kernel: "nearest" }).png().toBuffer();
    comps.push({ input: cell, left: c * 360, top: r * 274 });
  }
  return sharp({ create: { width: 2880, height: 1096, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(comps).webp({ lossless: true, effort: 5 });
}
