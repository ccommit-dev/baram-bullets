// 목장 그림 위에 얹는 층 둘 — 차원 균열 문 · 비단길 특별 상인 (2026-12-31, 사용자: "차원균열도 이미지를 추가 수정해서 다른 이미지로" · "특별 상인도 이미지 추가 나노바나나3로 기존꺼에 추가")
//   원본 = vendor/nanobanana/camp/ranch-props.jpg — 나노바나나 3 (Google Gemini)에 지금 목장 그림(ranch.jpg + 대장간)을 붙여 "이 둘만 더 그려 넣어" 로 받은 판(756 × 1344, 나머지는 그대로 돌아왔다)
//   목장 바탕(ranch.jpg)과 달라진 점만 오려, 바탕과 같은 크기의 투명 층으로 굽는다 → GerCamp 가 바탕 위에 그대로 겹친다(자리 계산이 없다).
//   바탕에 그려 넣지 않고 층으로 두는 까닭: 균열은 잠겨 있을 때, 특별 상인은 자리를 비웠을 때 그 그림만 흐리게 한다.
//   바탕과 같은 도트 크기(원본 3px = 1점, 252 × 448점)로 줄여 견주고 ×3 최근접으로 되돌린다(camp-lobby.mjs 와 같은 격자)
//   실행: node scripts/retro/camp-ranch-props.mjs
import sharp from "sharp";
const SRC = "scripts/retro/vendor/nanobanana/camp/", OUT = "public/ui/camp/";
const W = 252, H = 448, K = 3;
/** 층 — 찾을 범위(점, [x0, y0, x1, y1]). 범위 밖의 차이(대장간 · 생성 잡음)는 보지 않는다 */
const PROPS = [
  { id: "ranch-rift", box: [0, 34, 84, 148] },
  { id: "ranch-special", box: [150, 276, 252, 380] },
];
const HARD = 30, SOFT = 13;   // 차이(채널 최대값) — HARD 이상은 물건, SOFT~HARD 는 물건 곁의 빛 · 그림자(반투명)

const dots = async (file) => sharp(file).removeAlpha().resize(W, H, { fit: "fill", kernel: "lanczos3" }).raw().toBuffer();
const base = await dots(SRC + "ranch.jpg"), next = await dots(SRC + "ranch-props.jpg");
const diff = new Uint8Array(W * H);
for (let i = 0; i < W * H; i += 1) diff[i] = Math.max(Math.abs(next[i * 3] - base[i * 3]), Math.abs(next[i * 3 + 1] - base[i * 3 + 1]), Math.abs(next[i * 3 + 2] - base[i * 3 + 2]));

for (const { id, box: [x0, y0, x1, y1] } of PROPS) {
  const inBox = (x, y) => x >= x0 && x < x1 && y >= y0 && y < y1;
  const hard = new Uint8Array(W * H);
  for (let y = y0; y < y1; y += 1) for (let x = x0; x < x1; x += 1) if (diff[y * W + x] >= HARD) hard[y * W + x] = 1;
  // 작은 얼룩(생성 잡음)은 버린다 — 이어진 덩어리 12점 미만
  const seen = new Uint8Array(W * H);
  for (let y = y0; y < y1; y += 1) for (let x = x0; x < x1; x += 1) {
    const s = y * W + x; if (!hard[s] || seen[s]) continue;
    const comp = [s]; seen[s] = 1;
    for (let k = 0; k < comp.length; k += 1) { const cx = comp[k] % W, cy = (comp[k] - cx) / W; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const nx = cx + dx, ny = cy + dy, n = ny * W + nx; if (inBox(nx, ny) && hard[n] && !seen[n]) { seen[n] = 1; comp.push(n); } } }
    if (comp.length < 12) for (const c of comp) hard[c] = 0;
  }
  // 물건 안쪽 구멍 메우기 — 범위 가장자리에서 물건 아닌 점을 따라 닿지 못하는 점은 안쪽이다(바탕과 색이 우연히 같은 점)
  const outside = new Uint8Array(W * H), q = [];
  for (let y = y0; y < y1; y += 1) for (let x = x0; x < x1; x += 1) if ((x === x0 || x === x1 - 1 || y === y0 || y === y1 - 1) && !hard[y * W + x]) { outside[y * W + x] = 1; q.push(y * W + x); }
  for (let k = 0; k < q.length; k += 1) { const cx = q[k] % W, cy = (q[k] - cx) / W; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + dx, ny = cy + dy, n = ny * W + nx; if (inBox(nx, ny) && !hard[n] && !outside[n]) { outside[n] = 1; q.push(n); } } }
  const rgba = Buffer.alloc(W * H * 4);
  let bx0 = W, by0 = H, bx1 = 0, by1 = 0;
  for (let y = y0; y < y1; y += 1) for (let x = x0; x < x1; x += 1) {
    const i = y * W + x;
    let a = hard[i] || !outside[i] ? 255 : 0;
    if (!a && diff[i] >= SOFT) {   // 물건에서 2점 안의 옅은 차이 = 빛 · 그림자
      let near = false;
      for (let dy = -2; dy <= 2 && !near; dy += 1) for (let dx = -2; dx <= 2; dx += 1) if (inBox(x + dx, y + dy) && hard[(y + dy) * W + x + dx]) { near = true; break; }
      if (near) a = 150;
    }
    if (!a) continue;
    rgba[i * 4] = next[i * 3]; rgba[i * 4 + 1] = next[i * 3 + 1]; rgba[i * 4 + 2] = next[i * 3 + 2]; rgba[i * 4 + 3] = a;
    if (a === 255) { bx0 = Math.min(bx0, x); by0 = Math.min(by0, y); bx1 = Math.max(bx1, x + 1); by1 = Math.max(by1, y + 1); }
  }
  // 팔레트로 줄이지 않는다 — 투명 점이 대부분인 층을 64색으로 줄이면 균열의 보라 · 비단의 빨강 파랑이 흙색으로 뭉개졌다. 한 점에 한 색이라 도트 결은 그대로다
  await sharp(rgba, { raw: { width: W, height: H, channels: 4 } }).resize(W * K, H * K, { kernel: "nearest" }).webp({ lossless: true }).toFile(OUT + id + ".webp");
  const pct = (v, n) => Math.round((v / n) * 1000) / 10;
  console.log(id, `물건 상자 x ${pct(bx0, W)}~${pct(bx1, W)}% · y ${pct(by0, H)}~${pct(by1, H)}%`);
}
