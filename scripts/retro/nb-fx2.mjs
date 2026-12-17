// 나노바나나 3 효과 시트 → 4칸 띠(2026-12-17 손맛 리뷰: 이동 · 질주 · 예고 · 모으기 · 받아치기 · 쓰러짐이 몸으로 안 보였다)
//   원본 = vendor/nanobanana/hunter/fx2/sheet-*.webp(줄마다 한 효과 · 4칸). 결과 = 같은 폴더 <이름>.png → nb-hunter.mjs 가 팩으로 옮긴다.
//   glow = 검은 바탕(밝기가 곧 알파, 더해 그리는 빛) · key = 자홍 바탕(먼 색은 불투명, 가까운 색은 초록 채널로 알파를 재고 바탕 색을 빼 낸다)
//   격자 경계는 예상 자리(k/n) ±12% 안에서 알파 합이 가장 작은 줄 · 열 — 빛 번짐이 칸 사이를 이어 빈 줄로는 나뉘지 않는다
import fs from "node:fs";
import sharp from "sharp";

const SRC = "scripts/retro/vendor/nanobanana/hunter/fx2";
const SHEETS = [
  { file: "sheet-glow.webp", mode: "glow", rows: ["speed-lines", "rush-aura", "warn-mark", "charge-aura", "parry-flash"] },
  { file: "sheet-dust.webp", mode: "key", rows: ["step-dust", "smoke-poof"] },
];
const FACTOR = 3, T = 0.16, KEY = [255, 0, 255];

const valleys = (n, k, sum) => {
  const cuts = [0];
  for (let i = 1; i < k; i++) {
    const c = Math.round((n * i) / k), r = Math.round(n * 0.12);
    let best = c, bv = Infinity;
    for (let j = c - r; j <= c + r; j++) { const v = sum(j); if (v < bv) { bv = v; best = j; } }
    cuts.push(best);
  }
  cuts.push(n - 1);
  return cuts.slice(0, -1).map((c, i) => [c, cuts[i + 1]]);
};

for (const sh of SHEETS) {
  const { data: px, info } = await sharp(`${SRC}/${sh.file}`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height;
  const A = new Float32Array(W * H), P = new Float32Array(W * H * 3);   // 알파 · 알파를 곱한 색
  for (let i = 0; i < W * H; i++) {
    const r = px[i * 4], g = px[i * 4 + 1], b = px[i * 4 + 2];
    let a;
    if (sh.mode === "glow") { a = Math.max(r, g, b) / 255; if (a < 0.07) a = 0; P[i * 3] = r / 255; P[i * 3 + 1] = g / 255; P[i * 3 + 2] = b / 255; }
    else {
      const d = Math.hypot(r - KEY[0], g - KEY[1], b - KEY[2]);
      a = d >= 150 ? 1 : Math.min(1, g / 170); if (a < 0.12) a = 0;
      const un = (c, k) => Math.max(0, Math.min(255, (c - (1 - a) * k) / Math.max(a, 1e-3)));
      P[i * 3] = (un(r, KEY[0]) / 255) * a; P[i * 3 + 1] = (un(g, KEY[1]) / 255) * a; P[i * 3 + 2] = (un(b, KEY[2]) / 255) * a;
    }
    if (a === 0) P[i * 3] = P[i * 3 + 1] = P[i * 3 + 2] = 0;
    A[i] = a;
  }
  const bands = valleys(H, sh.rows.length, (y) => { let v = 0; for (let x = 0; x < W; x++) v += A[y * W + x]; return v; });
  for (const [ri, [y0, y1]] of bands.entries()) {
    const name = sh.rows[ri];
    const cols = valleys(W, 4, (x) => { let v = 0; for (let y = y0; y <= y1; y++) v += A[y * W + x]; return v; });
    // 칸마다 그림이 있는 상자 → 가장 큰 상자에 맞춰 가운데 정렬
    const boxes = cols.map(([c0, c1]) => {
      let t = y1, bt = y0, l = c1, r = c0;
      for (let y = y0; y <= y1; y++) for (let x = c0; x <= c1; x++) if (A[y * W + x] > T) { if (y < t) t = y; if (y > bt) bt = y; if (x < l) l = x; if (x > r) r = x; }
      return { x0: l, x1: r, t, b: bt, c0, c1, y0, y1 };
    });
    const pad = 6, cw = Math.max(...boxes.map((b) => b.x1 - b.x0 + 1)) + pad * 2, ch = Math.max(...boxes.map((b) => b.b - b.t + 1)) + pad * 2;
    const fw = Math.ceil(cw / FACTOR), fh = Math.ceil(ch / FACTOR), out = Buffer.alloc(fw * 4 * fh * 4);
    for (const [fi, bx] of boxes.entries()) {
      const ox = Math.round((bx.x0 + bx.x1) / 2 - cw / 2), oy = Math.round((bx.t + bx.b) / 2 - ch / 2);
      for (let Y = 0; Y < fh; Y++) for (let X = 0; X < fw; X++) {
        let sa = 0, sr = 0, sg = 0, sb = 0, n = 0;
        for (let dy = 0; dy < FACTOR; dy++) for (let dx = 0; dx < FACTOR; dx++) {
          const x = ox + X * FACTOR + dx, y = oy + Y * FACTOR + dy; n++;
          if (x < bx.c0 || x > bx.c1 || y < bx.y0 || y > bx.y1 || x < 0 || x >= W) continue;   // 이웃 칸 빛이 새지 않게 제 칸 안만
          const i = y * W + x; sa += A[i]; sr += P[i * 3]; sg += P[i * 3 + 1]; sb += P[i * 3 + 2];
        }
        const a = sa / n; if (a < 0.05) continue;
        const o = (Y * fw * 4 + fi * fw + X) * 4;
        out[o] = Math.min(255, Math.round((sr / n / a) * 255)); out[o + 1] = Math.min(255, Math.round((sg / n / a) * 255)); out[o + 2] = Math.min(255, Math.round((sb / n / a) * 255)); out[o + 3] = Math.round(Math.min(1, a) * 255);
      }
    }
    await sharp(out, { raw: { width: fw * 4, height: fh, channels: 4 } }).png({ compressionLevel: 9 }).toFile(`${SRC}/${name}.png`);
    console.log(`${name}: ${fw}x${fh} × 4`);
  }
}
