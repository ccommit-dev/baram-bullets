/**
 * 장비 세트 파츠 신화 위 네 등급 아이콘 (2026-12-18 사용자: "캐릭터 아이템 등급을 4단계 더 · SR SSR SSSR SSSSR 느낌으로 · 리소스는 나노바나나 3").
 * 원본 = vendor/nanobanana/parts-plus/sheet-<세트>.png — 지금 파츠 다섯(parts/<세트>-<부위>.png)을 참조로 올려 받은 5열(투구 · 갑옷 · 견갑 · 장갑 · 신발) × 4줄(SR · SSR · SSSR · SSSSR) 자홍 판.
 * 칸마다 바탕을 빼고 k-centroid 로 32점까지 줄여 1점 외곽선을 두르고 2점 여백 → 36 × 36(지금 세트 파츠 아이콘과 같은 틀). nb-ui-icons.mjs 와 같은 방식.
 * 저장은 public/titans/gear/set-<세트>-<부위>-<4..7>.png — 팩 manifest 에 자리가 없어 팩을 켜도 이 그림을 쓴다(equipment/gearSets gearItemIconPath).
 *   node scripts/retro/nb-gear-plus.mjs
 */
import sharp from "sharp";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

sharp.cache(false);
const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..");
const SRC = join(HERE, "vendor", "nanobanana", "parts-plus");
const INK = [42, 26, 14];
const KINDS = ["sword", "spear", "bow", "staff"], COLS = ["helmet", "armor", "shoulder", "gloves", "boots"], BASE = 32, PAD = 2;

/** 자홍 바탕 — 빛살 둘레의 분홍 번짐(바탕과 섞인 점)도 바탕으로 본다. 붉은 깃발 · 보석은 파랑이 낮아 걸리지 않는다 */
const isKey = (r, g, b) => (r > 170 && b > 170 && g < 110 && Math.abs(r - b) < 80) || (r > 150 && b > 120 && g < r - 70 && g < b - 50);

async function load(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { w: info.width, h: info.height, d: data };
}
/** 칸 하나를 떼어 바탕(자홍)을 빼고 내용 상자로 자른다. 칸 가장자리 4% 는 옆 칸 번짐이라 버린다 */
function cutCell(img, cx, cy, cw, ch, keep) {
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
    d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = 255;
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

let n = 0;
for (const kind of KINDS.filter((k) => !process.argv[2] || k === process.argv[2])) {
  const img = await load(join(SRC, `sheet-${kind}.png`)), cw = img.w / COLS.length, ch = img.h / 4;
  for (let row = 0; row < 4; row++) for (const [col, slot] of COLS.entries()) {
    const c = cutCell(img, col * cw, row * ch, cw, ch, false), k = (BASE - 2) / Math.max(c.w, c.h);
    const p = kcentroid(c, Math.max(1, Math.round(c.w * k)), Math.max(1, Math.round(c.h * k)));
    const B = BASE + PAD * 2, box = { w: B, h: B, d: new Uint8Array(B * B * 4) }, ox = Math.floor((B - p.w) / 2), oy = Math.floor((B - p.h) / 2);
    for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) box.d.set(p.d.subarray((y * p.w + x) * 4, (y * p.w + x) * 4 + 4), ((oy + y) * B + ox + x) * 4);
    const out = join(ROOT, "public/titans/gear", `set-${kind}-${slot}-${row + 4}.png`);
    await sharp(Buffer.from(outline(box).d), { raw: { width: B, height: B, channels: 4 } }).png({ compressionLevel: 9 }).toFile(out);
    n++;
  }
}
console.log(`nb-gear-plus: ${n} files`);
