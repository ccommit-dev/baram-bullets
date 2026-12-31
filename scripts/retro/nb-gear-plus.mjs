/**
 * 장비 세트 파츠 여섯 등급 아이콘 R ~ UUR (2026-12-22 사용자: "R~UUR 그림을 초원풍으로 다시 그리기 · 나노바나나3").
 * 원본 = vendor/nanobanana/parts-steppe/sheet-<세트>.png — 초원 전사 시트(heroes-steppe-1)를 참조로 올려 받은 5열(투구 · 갑옷 · 견갑 · 장갑 · 신발) × 6줄(R · SR · SSR · SSSR · UR · UUR) 자홍 판.
 *   모양은 줄마다 같고 재료만 바뀐다(가죽 → 청동 → 은 → 금 → 금 · 터키석 → 백금 · 하늘색 칠보). 프롬프트는 docs 없이 이 저장소 밖 검토 문서에 있다.
 * 칸 경계는 고르게 나누지 않고 예상 자리 ±12% 안에서 그림이 가장 적은 줄로 잡는다(번짐 · 술이 칸을 넘는 그림 대비).
 * 칸마다 바탕을 빼고 k-centroid 로 32점까지 줄여 1점 외곽선을 두르고 2점 여백 → 36 × 36. nb-ui-icons.mjs 와 같은 방식.
 * 저장 자리는 gearItemIconPath 단계(1 · 2 · 3 · 4 · 6 · 7)대로 — 1 ~ 3 은 팩(manifest 가 가리키는 flat/…), 4 · 6 · 7 은 팩에 자리가 없어 public/titans/gear 에 둔다.
 *   node scripts/retro/nb-gear-plus.mjs [세트]
 */
import sharp from "sharp";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

sharp.cache(false);
const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..");
const SRC = join(HERE, "vendor", "nanobanana", "parts-steppe");
const PACK = join(ROOT, "public/skinpacks/retro"), MANIFEST = JSON.parse(readFileSync(join(PACK, "manifest.json"), "utf8")).files;
const STEPS = [1, 2, 3, 4, 6, 7], ROWS = STEPS.length;   // equipment/gearSets ICON_STEP 과 같은 순서(R · SR · SSR · SSSR · UR · UUR)
const INK = [42, 26, 14];
const KINDS = ["sword", "spear", "bow", "staff"], COLS = ["helmet", "armor", "shoulder", "gloves", "boots"], BASE = 32, PAD = 2;

/** 자홍 바탕 — 빛살 둘레의 분홍 번짐(바탕과 섞인 점)도 바탕으로 본다. 붉은 깃발 · 보석은 파랑이 낮아 걸리지 않는다 */
const isKey = (r, g, b) => (r > 170 && b > 170 && g < 110 && Math.abs(r - b) < 80) || (r > 150 && b > 120 && g < r - 70 && g < b - 50);

async function load(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { w: info.width, h: info.height, d: data };
}
/** 칸 하나를 떼어 바탕(자홍)을 빼고 내용 상자로 자른다. 칸 가장자리 4% 는 옆 칸 번짐이라 버린다 */
function cutCell(img, cx, cy, cw, ch, keep, noSpill) {
  const m = Math.round(Math.min(cw, ch) * 0.04);
  const x0 = Math.round(cx + m), y0 = Math.round(cy + m), x1 = Math.round(cx + cw - m), y1 = Math.round(cy + ch - m);
  let bx0 = x1, by0 = y1, bx1 = x0, by1 = y0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const k = (y * img.w + x) * 4;
    if (keep || !isKey(img.d[k], img.d[k + 1], img.d[k + 2])) { bx0 = Math.min(bx0, x); by0 = Math.min(by0, y); bx1 = Math.max(bx1, x); by1 = Math.max(by1, y); }
  }
  const w = bx1 - bx0 + 1, h = by1 - by0 + 1, d = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = ((by0 + y) * img.w + bx0 + x) * 4, o = (y * w + x) * 4;
    const r = img.d[k], g = img.d[k + 1], b = img.d[k + 2];
    if (!keep && isKey(r, g, b)) continue;
    // 자홍 번짐 빼기 — 가장자리 어두운 점에 섞인 자홍(빨강 · 파랑이 초록보다 같이 높음)만큼 빨강 · 파랑을 내린다. 금 · 은 · 살색 · 붉은 술은 거의 안 바뀐다
    const spill = keep || noSpill ? 0 : Math.max(0, Math.min(r, b) - g);   // noSpill = 보라 그림(그림자 견갑) — 번짐 빼기가 보라를 잿빛으로 만든다
    d[o] = r - spill; d[o + 1] = g; d[o + 2] = b - spill; d[o + 3] = 255;
  }
  return { w, h, d };
}
/** 칸마다 불투명 점을 밝기로 두 무리로 나눠 큰 무리의 평균 — 외곽선 · 면 색이 섞인 중간색이 덜 생긴다(ally-vendor.mjs 와 같은 방식) */
function kcentroid(src, W, H) {
  const sx = src.w / W, sy = src.h / H, d = new Uint8Array(W * H * 4);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x0 = Math.floor(i * sx), x1 = Math.max(x0 + 1, Math.floor((i + 1) * sx)), y0 = Math.floor(j * sy), y1 = Math.max(y0 + 1, Math.floor((j + 1) * sy));
    const pts = []; let n = 0;
    for (let y = y0; y < Math.min(y1, src.h); y++) for (let x = x0; x < Math.min(x1, src.w); x++) { n++; const k = (y * src.w + x) * 4; if (src.d[k + 3] >= 128) pts.push([src.d[k], src.d[k + 1], src.d[k + 2]]); }
    if (!pts.length || pts.length * 2 < n) continue;
    const lum = (p) => p[0] * 0.3 + p[1] * 0.59 + p[2] * 0.11;
    let c = [pts.reduce((a, p) => (lum(p) < lum(a) ? p : a)), pts.reduce((a, p) => (lum(p) > lum(a) ? p : a))], g = [];
    for (let it = 0; it < 4; it++) {
      g = [[], []];
      for (const p of pts) { const e = c.map((q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2); g[e[0] <= e[1] ? 0 : 1].push(p); }
      c = g.map((m, t) => (m.length ? [0, 1, 2].map((ch) => m.reduce((a, p) => a + p[ch], 0) / m.length) : c[t]));
    }
    const best = g[0].length >= g[1].length ? 0 : 1;
    d.set([...c[best].map(Math.round), 255], (j * W + i) * 4);
  }
  return { w: W, h: H, d };
}
/** 바깥 1점 외곽선 — 줄인 뒤 가장자리 색이 바탕에 묻히지 않게 */
function outline(p) {
  const d = new Uint8Array(p.d);
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
    const k = (y * p.w + x) * 4; if (p.d[k + 3]) continue;
    const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const X = x + dx, Y = y + dy; return X >= 0 && Y >= 0 && X < p.w && Y < p.h && p.d[(Y * p.w + X) * 4 + 3]; });
    if (near) d.set([...INK, 255], k);
  }
  return { ...p, d };
}

/** 칸 경계 — 예상 자리 ±12% 안에서 바탕 아닌 점이 가장 적은 줄 */
function cuts(img, n, horizontal) {
  const len = horizontal ? img.w : img.h, other = horizontal ? img.h : img.w, prof = new Float64Array(len);
  for (let a = 0; a < len; a++) for (let b = 0; b < other; b++) {
    const x = horizontal ? a : b, y = horizontal ? b : a, k = (y * img.w + x) * 4;
    if (!isKey(img.d[k], img.d[k + 1], img.d[k + 2])) prof[a]++;
  }
  const at = [0];
  for (let i = 1; i < n; i++) {
    const c = (len * i) / n, w = (len / n) * 0.12; let best = Math.round(c);
    for (let a = Math.round(c - w); a <= Math.round(c + w); a++) if (prof[a] < prof[best]) best = a;
    at.push(best);
  }
  return [...at, len];
}

/** 굽기 한 벌 — 시트를 nx × ny 로 잘라 keyOf(줄, 칸) 자리에 36 × 36 으로 */
async function bake(file, nx, ny, keyOf, noSpill = () => false) {
  const img = await load(file), xs = cuts(img, nx, true), ys = cuts(img, ny, false);
  let n = 0;
  for (let row = 0; row < ny; row++) for (let col = 0; col < nx; col++) {
    const c = cutCell(img, xs[col], ys[row], xs[col + 1] - xs[col], ys[row + 1] - ys[row], false, noSpill(row, col)), k = (BASE - 2) / Math.max(c.w, c.h);
    const p = kcentroid(c, Math.max(1, Math.round(c.w * k)), Math.max(1, Math.round(c.h * k)));
    const B = BASE + PAD * 2, box = { w: B, h: B, d: new Uint8Array(B * B * 4) }, ox = Math.floor((B - p.w) / 2), oy = Math.floor((B - p.h) / 2);
    for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) box.d.set(p.d.subarray((y * p.w + x) * 4, (y * p.w + x) * 4 + 4), ((oy + y) * B + ox + x) * 4);
    const key = keyOf(row, col), out = MANIFEST[key] ? join(PACK, MANIFEST[key]) : join(ROOT, "public", key);
    await sharp(Buffer.from(outline(box).d), { raw: { width: B, height: B, channels: 4 } }).png({ compressionLevel: 9 }).toFile(out);
    n++;
  }
  return n;
}

let n = 0;
// 세트가 없는 칸의 기본 파츠 16장(2026-12-31 사용자: "장비 무기 … 통일성 있게 다시") — 투구 · 갑옷 · 장갑 · 신발 × 3단 + 견갑 넷. 옛 그림은 흰 강철 투구 · 금 갑옷의 서양 기사풍이라 초원 세트 옆에서 혼자 달랐다.
//   원본 = parts-steppe/sheet-base.png(나노바나나 3, 검 세트 시트를 참조로 4 × 4: 가죽 · 펠트 → 청동 찰갑 → 금 찰갑, 넷째 줄은 견갑 scout · dragon · ogre · shadow).   node scripts/retro/nb-gear-plus.mjs base
const BASE_COLS = ["helmet", "armor", "gloves", "boots"], SHOULDERS = ["scout", "dragon", "ogre", "shadow"];
if (process.argv[2] === "base") n += await bake(join(SRC, "sheet-base.png"), 4, 4, (row, col) => (row < 3 ? `titans/gear/${BASE_COLS[col]}-${row + 1}.png` : `titans/gear/shoulder-${SHOULDERS[col]}.png`), (row, col) => row === 3 && col === 3);
else for (const kind of KINDS.filter((k) => !process.argv[2] || k === process.argv[2])) n += await bake(join(SRC, `sheet-${kind}.png`), COLS.length, ROWS, (row, col) => `titans/gear/set-${kind}-${COLS[col]}${STEPS[row] > 1 ? `-${STEPS[row]}` : ""}.png`);
console.log(`nb-gear-plus: ${n} files`);
