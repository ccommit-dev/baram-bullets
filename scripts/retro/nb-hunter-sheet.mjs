// 나노바나나 2 통째 시트 → 게임 시트. 한 장에 4×4 로 그린 주인공 시트(초록 바탕)를 검 시트(src/ui/malgai-combat-v2.png)와 같은 칸 · 키 · 발 자리로 옮긴다.
//   node scripts/retro/nb-hunter-sheet.mjs <원본 png> <출력 png> [가로칸=4] [세로칸=4] [--copy 3.3=3.0 ...]
//   --copy 줄.칸=줄.칸 — 잘못 그린 칸(지팡이 시트 마지막 칸에 활을 든 것)을 같은 줄의 다른 칸으로 채운다
// 칸째 따로 그리면 칸마다 몸이 튀어 어색했다(2026-10 · 12 두 번). 통째로 그리면 한 장 안에서 몸 · 색 · 크기가 맞는다.
//   1) 바탕(칸 구석 색의 중앙값)을 알파로 푼다 — 가장자리는 거리로 반투명, 초록 번짐은 걷어 낸다
//   2) 이어진 덩어리마다 가장 많이 걸친 칸에 준다 — 옆 칸으로 넘어온 창끝 · 빛줄기가 그 칸에 섞이지 않게
//   3) 원본 칸 → 출력 칸 배율(1248/1024)로 키운다. 칸 오른쪽 · 위로 넘친 몫은 줄 전체를 같은 만큼 옮겨 칸 안에 둔다(줄 안에서 몸이 튀지 않게)
import fs from "node:fs";
import sharp from "sharp";

const argv = process.argv.slice(2), COPY = new Map();
for (let i = argv.indexOf("--copy"); i >= 0; i = argv.indexOf("--copy")) { const [to, from] = argv[i + 1].split("="); COPY.set(to, from); argv.splice(i, 2); }
const [SRC, OUT, NX = "4", NY = "4"] = argv;
if (!SRC || !OUT) { console.error("usage: nb-hunter-sheet.mjs <src> <out> [nx] [ny]"); process.exit(1); }
const nx = +NX, ny = +NY, OCW = 312, OCH = 312;   // 검 시트 칸
const { data: rgb, info } = await sharp(SRC).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width, H = info.height, cw = W / nx, ch = H / ny, k = OCW / cw;

// 1) 바탕 — 칸 네 구석 8×8 의 중앙값
const corner = [];
for (let r = 0; r < ny; r++) for (let c = 0; c < nx; c++) for (const [ox, oy] of [[2, 2], [cw - 10, 2], [2, ch - 10], [cw - 10, ch - 10]])
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const i = ((Math.floor(r * ch + oy) + y) * W + Math.floor(c * cw + ox) + x) * 3; corner.push([rgb[i], rgb[i + 1], rgb[i + 2]]); }
const med = (j) => corner.map((p) => p[j]).sort((a, b) => a - b)[corner.length >> 1];
const BG = [med(0), med(1), med(2)];
const T0 = 46, T1 = 110;   // 바탕과의 거리(R+G+B 차) — T0 아래는 투명, T1 위는 불투명
const rgba = Buffer.alloc(W * H * 4);
for (let p = 0; p < W * H; p++) {
  const r = rgb[p * 3], g = rgb[p * 3 + 1], b = rgb[p * 3 + 2];
  const d = Math.abs(r - BG[0]) + Math.abs(g - BG[1]) + Math.abs(b - BG[2]);
  const a = d <= T0 ? 0 : d >= T1 ? 255 : Math.round(((d - T0) / (T1 - T0)) * 255);
  // 초록 번짐 걷기 — 반투명 가장자리의 초록을 빨강 · 파랑 쪽으로 눌러 둔다
  const gg = a < 255 && g > Math.max(r, b) ? Math.max(r, b) + (g - Math.max(r, b)) * 0.25 : g;
  rgba[p * 4] = r; rgba[p * 4 + 1] = Math.round(gg); rgba[p * 4 + 2] = b; rgba[p * 4 + 3] = a;
}

// 2) 이어진 덩어리(8방향, 알파 > 40). 칸마다 가장 큰 덩어리 = 몸. 나머지(창끝 · 날아가는 화살 · 빛줄기)는 가장 가까운 몸에 주고,
//    반 넘게 제 칸 밖에 있으면 버린다 — 날아가는 화살은 사냥터가 탄으로 따로 그리고, 옆 칸에 남으면 그 칸 몸 앞에 떠 보인다
const lab = new Int32Array(W * H).fill(-1), comps = [];
const cellOf = (x, y) => Math.min(ny - 1, Math.floor(y / ch)) * nx + Math.min(nx - 1, Math.floor(x / cw));
for (let p0 = 0; p0 < W * H; p0++) {
  if (lab[p0] >= 0 || rgba[p0 * 4 + 3] <= 40) continue;
  const id = comps.length, stack = [p0], cnt = new Map(); lab[p0] = id;
  const cp = { size: 0, x0: 1e9, y0: 1e9, x1: -1, y1: -1, cell: -1, cnt };
  while (stack.length) {
    const p = stack.pop(), x = p % W, y = (p - x) / W; cp.size++;
    if (x < cp.x0) cp.x0 = x; if (x > cp.x1) cp.x1 = x; if (y < cp.y0) cp.y0 = y; if (y > cp.y1) cp.y1 = y;
    const cc = cellOf(x, y); cnt.set(cc, (cnt.get(cc) ?? 0) + 1);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
      const q = Y * W + X; if (lab[q] < 0 && rgba[q * 4 + 3] > 40) { lab[q] = id; stack.push(q); }
    }
  }
  cp.cell = [...cnt.entries()].sort((a, b) => b[1] - a[1])[0][0];
  comps.push(cp);
}
const body = new Array(nx * ny).fill(-1);
comps.forEach((cp, i) => { if (body[cp.cell] < 0 || comps[body[cp.cell]].size < cp.size) body[cp.cell] = i; });
const gap = (a, b) => Math.max(0, a.x0 - b.x1, b.x0 - a.x1) + Math.max(0, a.y0 - b.y1, b.y0 - a.y1);
const owner = comps.map((cp, i) => {
  if (cp.size < 10) return -1;                       // 부스러기
  if (body[cp.cell] === i) return cp.cell;
  let best = -1, bd = 1e9;
  body.forEach((bi, cell) => { if (bi < 0) return; const d = gap(cp, comps[bi]); if (d < bd) { bd = d; best = cell; } });
  if (best < 0 || bd > 24) return -1;                // 어느 몸에도 붙지 않은 것(떠 있는 빛 · 낙서)
  return (cp.cnt.get(best) ?? 0) * 2 < cp.size ? -1 : best;
});
// 덩어리에 안 든 옅은 가장자리(알파 ≤ 40)는 이웃 덩어리를 따른다
const own = (p) => { if (lab[p] >= 0) return owner[lab[p]]; const x = p % W, y = (p - x) / W; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const q = Y * W + X; if (lab[q] >= 0) return owner[lab[q]]; } return -1; };

// 칸마다 넘침(원본 좌표) — 줄 이동량
const over = Array.from({ length: ny }, () => ({ right: 0, left: 0, top: 0 }));
const cellPx = Array.from({ length: nx * ny }, () => []);
for (let p = 0; p < W * H; p++) {
  if (rgba[p * 4 + 3] === 0) continue;
  const o = own(p); if (o < 0) continue;
  cellPx[o].push(p);
  const x = p % W, y = (p - x) / W, r = Math.floor(o / nx), c = o % nx;
  over[r].right = Math.max(over[r].right, x - (c + 1) * cw + 1);
  over[r].left = Math.max(over[r].left, c * cw - x);
  over[r].top = Math.max(over[r].top, r * ch - y);
}

// 3) 칸째 키워 붙이기
const comp = [];
for (let o = 0; o < nx * ny; o++) {
  const r = Math.floor(o / nx), c = o % nx, M = 64;
  const bx = Math.floor(c * cw) - M, by = Math.floor(r * ch) - M, bw = Math.ceil(cw) + 2 * M, bh = Math.ceil(ch) + 2 * M;
  const buf = Buffer.alloc(bw * bh * 4);
  for (const p of cellPx[o]) { const x = p % W - bx, y = (p - (p % W)) / W - by; if (x < 0 || y < 0 || x >= bw || y >= bh) continue; rgba.copy(buf, (y * bw + x) * 4, p * 4, p * 4 + 4); }
  const sw = Math.round(bw * k), sh = Math.round(bh * k);
  const big = await sharp(buf, { raw: { width: bw, height: bh, channels: 4 } }).resize(sw, sh, { kernel: "lanczos3" }).png().toBuffer();
  // 줄 이동 — 오른쪽으로 넘치면 왼쪽으로(왼쪽 여유 안에서), 위로 넘치면 잘린다(발 자리는 그대로)
  const shift = Math.round(Math.min(over[r].right, Math.max(0, 40 - over[r].left)) * k) + (over[r].right > 0 ? 2 : 0);
  const left = Math.round(M * k) + shift, top = Math.round(M * k);
  const ex = await sharp(big).extract({ left, top, width: OCW, height: OCH }).png().toBuffer();
  comp.push({ input: ex, left: c * OCW, top: r * OCH, key: `${r}.${c}` });
}
for (const [to, from] of COPY) { const src = comp.find((q) => q.key === from), dst = comp.find((q) => q.key === to); dst.input = src.input; }
for (const q of comp) delete q.key;
await sharp({ create: { width: OCW * nx, height: OCH * ny, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(comp)
  .png({ palette: true, colours: 256, dither: 0.5, compressionLevel: 9 }).toFile(OUT);
console.log(OUT, fs.statSync(OUT).size, "bg", BG.join(","), "k", k.toFixed(4), "over", JSON.stringify(over.map((v) => [v.left, v.right, v.top].map((n) => Math.round(n)))));
