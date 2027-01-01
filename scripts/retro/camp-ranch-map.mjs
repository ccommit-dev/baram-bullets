// 목장 그림 위에 얹는 층 — 정복 지도 팻말 (2027-01-01, 사용자: "정복지도 목장 안에 다른 아이콘")
//   원본 = vendor/nanobanana/camp/ranch-map.png — 나노바나나(Google Gemini)에 지금 목장 그림(ranch.jpg)을 붙여
//   "출정 깃발 오른쪽 빈 풀밭에 정복 지도 소품 하나만 그려 넣어" 로 받은 판(756 × 1344, 나머지는 그대로 돌아왔다)
//   목장 바탕(ranch.jpg)과 달라진 점만 오려, 바탕과 같은 크기의 투명 층으로 굽는다 → GerCamp 가 spot-map 자리에 그대로 겹친다
//   바탕과 같은 도트 크기(camp-ranch-props.mjs 와 같은 격자, 252 × 448점)로 줄여 견주고 ×3 최근접으로 되돌린다
//   실행: node scripts/retro/camp-ranch-map.mjs
import sharp from "sharp";
const SRC = "scripts/retro/vendor/nanobanana/camp/", OUT = "public/ui/camp/";
const W = 252, H = 448, K = 3;
// 모닥불 오른쪽 빈 풀밭 — 깃발(94~125, 265~335 점대)과 특별 상인 칸(150~252, 276~380)은 빼고 그 사이만 본다
const BOX = [120, 280, 220, 370];
const HARD = 30, SOFT = 13;

const dots = async (file) => sharp(file).removeAlpha().resize(W, H, { fit: "fill", kernel: "lanczos3" }).raw().toBuffer();
const base = await dots(SRC + "ranch.jpg"), next = await dots(SRC + "ranch-map.png");
const diff = new Uint8Array(W * H);
for (let i = 0; i < W * H; i += 1) diff[i] = Math.max(Math.abs(next[i * 3] - base[i * 3]), Math.abs(next[i * 3 + 1] - base[i * 3 + 1]), Math.abs(next[i * 3 + 2] - base[i * 3 + 2]));

const [x0, y0, x1, y1] = BOX;
const inBox = (x, y) => x >= x0 && x < x1 && y >= y0 && y < y1;
const hard = new Uint8Array(W * H);
for (let y = y0; y < y1; y += 1) for (let x = x0; x < x1; x += 1) if (diff[y * W + x] >= HARD) hard[y * W + x] = 1;
const seen = new Uint8Array(W * H);
for (let y = y0; y < y1; y += 1) for (let x = x0; x < x1; x += 1) {
  const s = y * W + x; if (!hard[s] || seen[s]) continue;
  const comp = [s]; seen[s] = 1;
  for (let k = 0; k < comp.length; k += 1) { const cx = comp[k] % W, cy = (comp[k] - cx) / W; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const nx = cx + dx, ny = cy + dy, n = ny * W + nx; if (inBox(nx, ny) && hard[n] && !seen[n]) { seen[n] = 1; comp.push(n); } } }
  if (comp.length < 12) for (const c of comp) hard[c] = 0;
}
const outside = new Uint8Array(W * H), q = [];
for (let y = y0; y < y1; y += 1) for (let x = x0; x < x1; x += 1) if ((x === x0 || x === x1 - 1 || y === y0 || y === y1 - 1) && !hard[y * W + x]) { outside[y * W + x] = 1; q.push(y * W + x); }
for (let k = 0; k < q.length; k += 1) { const cx = q[k] % W, cy = (q[k] - cx) / W; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + dx, ny = cy + dy, n = ny * W + nx; if (inBox(nx, ny) && !hard[n] && !outside[n]) { outside[n] = 1; q.push(n); } } }
const rgba = Buffer.alloc(W * H * 4);
let bx0 = W, by0 = H, bx1 = 0, by1 = 0;
for (let y = y0; y < y1; y += 1) for (let x = x0; x < x1; x += 1) {
  const i = y * W + x;
  let a = hard[i] || !outside[i] ? 255 : 0;
  if (!a && diff[i] >= SOFT) {
    let near = false;
    for (let dy = -2; dy <= 2 && !near; dy += 1) for (let dx = -2; dx <= 2; dx += 1) if (inBox(x + dx, y + dy) && hard[(y + dy) * W + x + dx]) { near = true; break; }
    if (near) a = 150;
  }
  if (!a) continue;
  rgba[i * 4] = next[i * 3]; rgba[i * 4 + 1] = next[i * 3 + 1]; rgba[i * 4 + 2] = next[i * 3 + 2]; rgba[i * 4 + 3] = a;
  if (a === 255) { bx0 = Math.min(bx0, x); by0 = Math.min(by0, y); bx1 = Math.max(bx1, x + 1); by1 = Math.max(by1, y + 1); }
}
await sharp(rgba, { raw: { width: W, height: H, channels: 4 } }).resize(W * K, H * K, { kernel: "nearest" }).webp({ lossless: true }).toFile(OUT + "ranch-map.webp");
const pct = (v, n) => Math.round((v / n) * 1000) / 10;
console.log("ranch-map", `물건 상자 x ${pct(bx0, W)}~${pct(bx1, W)}% · y ${pct(by0, H)}~${pct(by1, H)}%`);
