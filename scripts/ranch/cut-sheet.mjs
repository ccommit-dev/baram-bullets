// 목장 3D 섬 스프라이트 자르기 (2026-12-31, 사용자 "이 컨셉을 살려서 … 나노바나나3로 어색한 애니메이션 없게 모두 생성")
//   원본 = scripts/ranch/vendor/<시트>.png — 나노바나나 3가 자홍(#FF00FF) 바탕에 3×3 으로 그린 한 장.
//   걷기 띠(여러 칸 애니메이션)는 만들지 않는다. 동물마다 자세 한 장만 두고 움직임은 캔버스가 코드로 준다(통통 걷기 · 숨쉬기 · 기울기).
//   자홍 빼기(pixcel-studio chroma) → 칸마다 알파 상자로 잘라 여백 4% → 긴 변 MAX 로 줄여 webp(알파) → public/ui/ranch/<이름>.webp
//   도트로 바꾸지 않는다(dotImage 안 씀) — 3D 그림 결을 그대로 둔다.
//   실행: node scripts/ranch/cut-sheet.mjs <시트.png> <이름1,이름2,…(빈 칸은 -)> [열 3] [줄 3] [긴 변 360]
import fs from "node:fs";
import sharp from "sharp";
import { removeChromaBackground, CHROMA_KEYS } from "file:///D:/aiContext/pixcel-studio/src/core/chroma.js";

const [src, namesArg, colsArg = "3", rowsArg = "3", maxArg = "360"] = process.argv.slice(2);
if (!src || !namesArg) { console.error("usage: cut-sheet.mjs <sheet.png> <n1,n2,...> [cols] [rows] [max]"); process.exit(2); }
const names = namesArg.split(","), cols = +colsArg, rows = +rowsArg, MAX = +maxArg, OUT = "public/ui/ranch/";
fs.mkdirSync(OUT, { recursive: true });
const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const pix = { width: info.width, height: info.height, data: new Uint8ClampedArray(data.buffer, data.byteOffset, data.length) };
const cut = removeChromaBackground(pix, CHROMA_KEYS.magenta.rgb);
const W = cut.width, H = cut.height, A = cut.data;
// 자홍 번짐 — 테두리에 남은 분홍기(빨강 · 파랑이 초록보다 높게 튄 반투명 점)를 지운다
for (let p = 0; p < W * H; p++) { const i = p * 4; if (A[i + 3] < 200 && A[i] - A[i + 1] > 60 && A[i + 2] - A[i + 1] > 60) A[i + 3] = 0; }
const report = [];
for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
  const name = names[r * cols + c];
  if (!name || name === "-") continue;
  const x0 = Math.round((c * W) / cols), x1 = Math.round(((c + 1) * W) / cols), y0 = Math.round((r * H) / rows), y1 = Math.round(((r + 1) * H) / rows);
  // 칸 안의 덩어리 중 가장 큰 것의 2% 보다 작은 점(자홍 잔여 · 옆 칸 부스러기)은 지운다
  const cw0 = x1 - x0, lab = new Int32Array(cw0 * (y1 - y0)).fill(-1), sizes = [];
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const q = (y - y0) * cw0 + (x - x0); if (lab[q] >= 0 || A[(y * W + x) * 4 + 3] <= 40) continue;
    const id = sizes.length, st = [q]; lab[q] = id; let n = 0;
    while (st.length) { const v = st.pop(); n++; const vx = v % cw0, vy = (v / cw0) | 0;
      for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) { const nx = vx + dx, ny = vy + dy; if (nx < 0 || ny < 0 || nx >= cw0 || ny >= y1 - y0) continue; const nq = ny * cw0 + nx; if (lab[nq] >= 0 || A[((ny + y0) * W + nx + x0) * 4 + 3] <= 40) continue; lab[nq] = id; st.push(nq); } }
    sizes.push(n);
  }
  const big = Math.max(0, ...sizes) * 0.02;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const l = lab[(y - y0) * cw0 + (x - x0)]; if (l >= 0 && sizes[l] < big) A[(y * W + x) * 4 + 3] = 0; }
  let bx0 = x1, by0 = y1, bx1 = x0, by1 = y0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (A[(y * W + x) * 4 + 3] > 40) { if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y; }
  if (bx1 < bx0) { report.push({ name, error: "빈 칸" }); continue; }
  const touches = bx0 <= x0 + 1 || bx1 >= x1 - 2 || by0 <= y0 + 1 || by1 >= y1 - 2;
  const pad = Math.round(Math.max(bx1 - bx0, by1 - by0) * 0.04);
  const L = Math.max(x0, bx0 - pad), T = Math.max(y0, by0 - pad), R = Math.min(x1, bx1 + pad + 1), B = Math.min(y1, by1 + pad + 1);
  const cw = R - L, ch = B - T, buf = Buffer.alloc(cw * ch * 4);
  for (let y = 0; y < ch; y++) A.subarray(((T + y) * W + L) * 4, ((T + y) * W + R) * 4).forEach((v, i) => { buf[y * cw * 4 + i] = v; });
  const scale = Math.min(1, MAX / Math.max(cw, ch));
  await sharp(buf, { raw: { width: cw, height: ch, channels: 4 } }).resize(Math.round(cw * scale), Math.round(ch * scale)).webp({ quality: 88, alphaQuality: 90 }).toFile(`${OUT}${name}.webp`);
  report.push({ name, w: Math.round(cw * scale), h: Math.round(ch * scale), touches });
}
console.log(JSON.stringify(report));
