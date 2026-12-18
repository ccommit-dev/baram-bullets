// 나노바나나 2 통째 시트 → 게임 시트. 한 장에 4×4 로 그린 주인공 시트(초록 바탕)를 검 시트(src/ui/malgai-combat-v2.png)와 같은 칸 · 키 · 발 자리로 옮긴다.
//   node scripts/retro/nb-hunter-sheet.mjs <원본 png> <출력 png> [가로칸=4] [세로칸=4] [--copy 3.3=3.0 ...]
//   --key flood — 바탕을 가장자리에서 채워 찾는다(바탕과 비슷한 색의 몸 · 탈것). 기본 dist = 바탕과의 거리(빛 번짐이 반투명으로 남는다)
//   --copy 줄.칸=줄.칸 — 잘못 그린 칸(지팡이 시트 마지막 칸에 활을 든 것)을 같은 줄의 다른 칸으로 채운다
// 칸째 따로 그리면 칸마다 몸이 튀어 어색했다(2026-10 · 12 두 번). 통째로 그리면 한 장 안에서 몸 · 색 · 크기가 맞는다.
//   1) 바탕(칸 구석 색의 중앙값)을 알파로 푼다 — 가장자리는 거리로 반투명, 초록 번짐은 걷어 낸다
//   2) 이어진 덩어리마다 가장 많이 걸친 칸에 준다 — 옆 칸으로 넘어온 창끝 · 빛줄기가 그 칸에 섞이지 않게
//   3) 원본 칸 → 출력 칸 배율(1248/1024)로 키운다. 칸 오른쪽 · 위로 넘친 몫은 줄 전체를 같은 만큼 옮겨 칸 안에 둔다(줄 안에서 몸이 튀지 않게)
//   4) 그래도 칸 끝에 걸린 칸(망토 + 빛 덩어리가 줄 이동 뒤 왼쪽 끝에, 위로 든 창끝이 위 끝에)은 그 칸만 안으로 옮기고 <출력>.shift.json 에
//      {"줄.칸": [ex, ey, s?]} 로 적는다 — 칸 그림 점 (x, y) 가 (s·x + ex, s·y + ey) 로 갔다는 뜻(s 없으면 1). 사냥터 캔버스가 이걸 거꾸로 그려
//      몸 자리 · 크기는 줄 이동 그대로다. 칸보다 넓은 칸(지팡이 시전의 얼음 폭발 + 망토, 활 시위 궤적)은 그 칸만 s 배로 줄여 넣는다
//      (2026-12-18, 사냥터가 칸째 그려 망토 · 창끝 · 효과 끝이 잘리던 것. 캔버스가 312 칸을 96 으로 줄여 그리니 6% 줄였다 키워도 티가 안 난다)
import fs from "node:fs";
import sharp from "sharp";

const argv = process.argv.slice(2), COPY = new Map();
let KEY = "dist"; { const i = argv.indexOf("--key"); if (i >= 0) { KEY = argv[i + 1]; argv.splice(i, 2); } }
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
// --key flood 는 칸마다 따로 — 한 장 안에서 바탕색이 칸 줄마다 달라진다(창 시트: 위 두 줄 연보라 · 아래 두 줄 자홍, 2026-12-14)
const BGC = Array.from({ length: nx * ny }, (_, c) => { if (KEY !== "flood") return BG; const cs = corner.slice(c * 256, c * 256 + 256), m = (j) => cs.map((p) => p[j]).sort((a, b) => a - b)[128]; return [m(0), m(1), m(2)]; });
const cellAt = (p) => { const x = p % W, y = (p - x) / W; return Math.min(ny - 1, Math.floor(y / ch)) * nx + Math.min(nx - 1, Math.floor(x / cw)); };
const bgOf = (p) => BGC[cellAt(p)];
// 바탕 = 가장자리에서 이어진 바탕색 영역(채우기). 몸 안의 바탕과 비슷한 색(초록 거북 등껍질 · 갈색 털)은 외곽선이 막아 남는다.
//   예전엔 바탕과의 거리만 봐서 초록 · 갈색 탈것이 반투명이 됐다(2026-12-14 탈것 시트)
const dist = (p) => { const B = bgOf(p); return Math.abs(rgb[p * 3] - B[0]) + Math.abs(rgb[p * 3 + 1] - B[1]) + Math.abs(rgb[p * 3 + 2] - B[2]); };
const TF = KEY === "flood" ? 70 : 46, T1 = KEY === "flood" ? 130 : 110;   // TF 아래면 바탕으로 번진다 · 바탕에 닿은 가장자리는 T1 까지 반투명
const bgm = new Uint8Array(W * H), q = [];
for (let x = 0; x < W; x++) for (const y of [0, H - 1]) q.push(y * W + x);
for (let y = 0; y < H; y++) for (const x of [0, W - 1]) q.push(y * W + x);
// 칸 경계선도 씨앗으로(칸 사이 바탕이 몸으로 막혀 섬이 되는 일)
for (let r = 1; r < ny; r++) for (let x = 0; x < W; x++) q.push(Math.floor(r * ch) * W + x);
for (let c = 1; c < nx; c++) for (let y = 0; y < H; y++) q.push(y * W + Math.floor(c * cw));
if (KEY === "dist") q.length = 0;
while (q.length) {
  const p = q.pop(); if (bgm[p] || dist(p) > TF) continue; bgm[p] = 1;
  const x = p % W, y = (p - x) / W;
  if (x > 0) q.push(p - 1); if (x < W - 1) q.push(p + 1); if (y > 0) q.push(p - W); if (y < H - 1) q.push(p + W);
}
// 바탕의 짙은 채널(자홍 = R · B, 초록 = G)에서 옅은 채널을 뺀 값 — 바탕 = KBG, 바탕이 안 섞인 몸 ≈ 0 이하
const KEYC = BGC.map((B) => { const HI = [0, 1, 2].filter((j) => B[j] >= Math.max(...B) - (Math.max(...B) - Math.min(...B)) * 0.35), LO = [0, 1, 2].filter((j) => !HI.includes(j)); const k = (r, g, b) => { const v = [r, g, b]; return Math.min(...HI.map((j) => v[j])) - Math.max(...LO.map((j) => v[j])); }; return { HI, k, KBG: Math.max(1, k(B[0], B[1], B[2])) }; });
const keyAt = (p, r, g, b) => KEYC[cellAt(p)].k(r, g, b), kbgAt = (p) => KEYC[cellAt(p)].KBG;
const cl = (v) => Math.max(0, Math.min(255, Math.round(v)));
// 테두리 번짐 띠 — 바탕에 닿은 점에서 시작해, 바탕색 기운이 남은 점(외곽선과 섞인 짙은 자홍 · 보라로 물든 파란 외곽선)을 4점 깊이까지 따라간다
// 다리 사이처럼 몸에 갇힌 바탕 — 바탕색에 아주 가까우면(거리 40 이하) · 바탕색 기운이 60% 넘으면(그늘진 자홍) 채우기가 못 닿아도 바탕
if (KEY === "flood") for (let p = 0; p < W * H; p++) if (!bgm[p] && (dist(p) <= 40 || keyAt(p, rgb[p * 3], rgb[p * 3 + 1], rgb[p * 3 + 2]) > kbgAt(p) * 0.6)) bgm[p] = 1;
const near = new Uint8Array(W * H);
if (KEY === "flood") {
  const mix = (p) => keyAt(p, rgb[p * 3], rgb[p * 3 + 1], rgb[p * 3 + 2]) / kbgAt(p);
  let cur = [];
  for (let p = 0; p < W * H; p++) {
    if (bgm[p]) continue;
    const x = p % W, y = (p - x) / W;
    if ((x > 0 && bgm[p - 1]) || (x < W - 1 && bgm[p + 1]) || (y > 0 && bgm[p - W]) || (y < H - 1 && bgm[p + W])) { near[p] = 1; cur.push(p); }
  }
  for (let d = 1; d < 4 && cur.length; d++) {
    const nx2 = [];
    for (const p of cur) {
      if (mix(p) <= 0.03) continue;
      const x = p % W, y = (p - x) / W;
      for (const q of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, y > 0 ? p - W : -1, y < H - 1 ? p + W : -1]) if (q >= 0 && !bgm[q] && !near[q] && mix(q) > 0.03) { near[q] = 1; nx2.push(q); }
    }
    cur = nx2;
  }
  // 바탕에 안 닿은 빛무리(지팡이 끝 빛이 자홍과 섞인 보라 테) — 바탕 기운이 30% 넘으면, 밝은 점(빛)은 15% 넘으면 띠와 같이 바탕을 빼 낸다
  //   푸른 빛과 섞이면 바탕 기운이 실제보다 작게 재진다(빛 자체가 바탕 반대 색이라)
  for (let p = 0; p < W * H; p++) if (!bgm[p] && !near[p] && mix(p) > (rgb[p * 3] + rgb[p * 3 + 1] + rgb[p * 3 + 2] > 360 ? 0.15 : 0.3)) near[p] = 1;
}
const rgba = Buffer.alloc(W * H * 4);
for (let p = 0; p < W * H; p++) {
  const r = rgb[p * 3], g = rgb[p * 3 + 1], b = rgb[p * 3 + 2];
  let a = 255;
  if (KEY === "dist") { const d = dist(p); a = d <= TF ? 0 : d >= T1 ? 255 : Math.round(((d - TF) / (T1 - TF)) * 255); }
  else if (bgm[p]) a = 0;
  else if (near[p]) {
    // 바탕 둘레 2점 — 바탕색이 섞인 몫(바탕의 짙은 채널 - 옅은 채널)으로 알파를 잡고 바탕색을 빼 낸다(자홍 테두리 번짐)
    const kk = Math.max(0, Math.min(1, keyAt(p, r, g, b) / kbgAt(p))), BG = bgOf(p);
    a = Math.round((1 - kk) * 255);
    if (a > 0) {
      const t = a / 255, v = [cl((r - (1 - t) * BG[0]) / t), cl((g - (1 - t) * BG[1]) / t), cl((b - (1 - t) * BG[2]) / t)];
      // 남은 바탕 기운 걷기 — 짙은 채널(자홍 = R · B)을 옅은 채널 높이까지 눌러 둔다
      const sp = keyAt(p, v[0], v[1], v[2]); if (sp > 0) for (const j of KEYC[cellAt(p)].HI) v[j] -= sp;
      rgba[p * 4] = v[0]; rgba[p * 4 + 1] = v[1]; rgba[p * 4 + 2] = v[2]; rgba[p * 4 + 3] = a; continue;
    }
  }
  // 초록 번짐 걷기 — 반투명 가장자리의 초록을 빨강 · 파랑 쪽으로 눌러 둔다(거리 모드)
  const gg = KEY === "dist" && a < 255 && g > Math.max(r, b) ? Math.max(r, b) + (g - Math.max(r, b)) * 0.25 : g;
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
const comp = [], MOVED = {};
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
  // 4) 칸 안 맞춤 — 키운 그림에서 알파 > 16 점(lanczos 번짐 · 팔레트 디더까지)의 테두리 상자가 칸 끝 2점 안에 들도록(꺼낼 자리 반올림 0.5점 몫)
  const { data: bd } = await sharp(big).raw().toBuffer({ resolveWithObject: true });
  let ox0 = 1e9, ox1 = -1e9, oy0 = 1e9, oy1 = -1e9;
  for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) if (bd[(y * sw + x) * 4 + 3] > 16) { if (x < ox0) ox0 = x; if (x > ox1) ox1 = x; if (y < oy0) oy0 = y; if (y > oy1) oy1 = y; }
  let ex;
  if (ox1 < ox0) ex = await sharp(big).extract({ left, top, width: OCW, height: OCH }).png().toBuffer();
  else {
    ox0 -= left; ox1 -= left; oy0 -= top; oy1 -= top;
    // 넓으면 줄인다(가로 · 세로 같은 배율, 칸 안 여유 2점씩). 줄인 그림은 원본에서 k·sc 로 다시 키운다
    const sc = Math.min(1, (OCW - 6) / (ox1 - ox0 + 1), (OCH - 5) / (oy1 - oy0 + 1));
    const S2 = sc < 1 ? Math.round(sw * sc) : sw, s = S2 / sw;
    if (sw !== sh) throw new Error("정사각 칸만");
    // 줄일 땐 칸 아래 가운데를 축으로(base), 그래도 칸 끝에 닿으면 그만큼 안으로
    const fit = (lo, hi, n, base) => { const a = s * lo + base, z = s * hi + base; return base + (a < 2 ? 2 - a : z > n - 3 ? n - 3 - z : 0); };
    const wantX = fit(ox0, ox1, OCW, (OCW / 2) * (1 - s)), wantY = fit(oy0, oy1, OCH, OCH * (1 - s));
    const src2 = s < 1 ? await sharp(buf, { raw: { width: bw, height: bh, channels: 4 } }).resize(S2, S2, { kernel: "lanczos3" }).png().toBuffer() : big;
    // 키운 그림 좌표 X = 칸 좌표 x + left(줄일 땐 s 배) — 꺼낼 자리를 정수로 맞추고 실제 옮긴 양을 적는다
    const lx = Math.round(s * left - wantX), ty = Math.round(s * top - wantY), ex0 = s * left - lx, ey0 = s * top - ty;
    ex = await sharp(src2).extract({ left: lx, top: ty, width: OCW, height: OCH }).png().toBuffer();
    if (Math.abs(ex0) > 0.01 || Math.abs(ey0) > 0.01 || s < 1) {
      const rec = [+ex0.toFixed(2), +ey0.toFixed(2)]; if (s < 1) rec.push(+s.toFixed(4));
      MOVED[`${r}.${c}`] = rec; console.log(`  ${r}.${c} 칸 안으로 ${rec.join(",")}${s < 1 ? ` · 칸보다 ${ox1 - ox0 + 6 - OCW}점 넓어 ${(s * 100).toFixed(1)}%로` : ""}`);
    }
  }
  comp.push({ input: ex, left: c * OCW, top: r * OCH, key: `${r}.${c}` });
}
for (const [to, from] of COPY) { const src = comp.find((q) => q.key === from), dst = comp.find((q) => q.key === to); dst.input = src.input; if (MOVED[from]) MOVED[to] = MOVED[from]; else delete MOVED[to]; }
for (const q of comp) delete q.key;
{ const sj = OUT.replace(/\.png$/, ".shift.json"); if (Object.keys(MOVED).length) fs.writeFileSync(sj, JSON.stringify(MOVED) + "\n"); else fs.rmSync(sj, { force: true }); }
await sharp({ create: { width: OCW * nx, height: OCH * ny, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(comp)
  .png({ palette: true, colours: 256, dither: 0.5, compressionLevel: 9 }).toFile(OUT);
console.log(OUT, fs.statSync(OUT).size, "bg", BG.join(","), "k", k.toFixed(4), "over", JSON.stringify(over.map((v) => [v.left, v.right, v.top].map((n) => Math.round(n)))));
