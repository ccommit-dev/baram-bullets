// 캐릭터 창 카드 — 말가이 대장군 결로 다시 그린 열한 명 (2026-12-18, 사용자: "캐릭터 창에 말가이 형태로 모든 리소스 수정")
//   원본: scripts/retro/vendor/nanobanana/khan/cards-malgai.png — 나노바나나 3 한 장(4×3, 자홍 바탕). 1칸 = 말가이(기준), 2~12칸 = CHARACTER_SKINS 순서.
//   말가이 대기 시트(팩 hero/idle.webp)와 같은 꼴로 굽는다: 칸 76×150 · 6칸 · 발 149 · 몸 가운데 x 40 · 키 = 1칸 말가이 키를 말가이 시트 키(80)에 맞춘 공통 배율.
//   줄이기는 k-centroid(nb-monster-walk 와 같은 셈), 1px 진갈색 외곽선, 대기 6칸 = 허리 위를 2~4칸에서 1줄 내린 숨쉬기.
//   사이드 뷰 시트(hero-steppe.mjs 가 굽는 idle-*)는 건드리지 않는다 — 캐릭터 창만 src/ui/chars-card/card-<캐릭터>.webp 를 쓴다(titans/anim cardSheetFor).
//   캐릭터 무기는 고정이다(titans/weapons CHARACTER_WEAPON). 첫 판에서 다른 무기를 든 캐릭터는 같은 채팅에서 "모두 <무기>를 든 같은 그림"으로 받은 판(cards-malgai-<무기>.png)의 칸을 쓴다.
//   판마다 1칸 말가이 키로 배율을 따로 잰다(판끼리 그린 크기가 조금씩 다르다).
//   node scripts/retro/nb-char-cards.mjs
import fs from "node:fs";
import sharp from "sharp";
sharp.cache(false);

const DIR = "scripts/retro/vendor/nanobanana/khan", OUT = "src/ui/chars-card";
/** 첫 판 그림의 무기가 고정 무기와 다른 캐릭터 → 그 무기 판 */
const FROM = { dawn: "spear" };
const SHEETS = [["", "cards-malgai.png"], ...[...new Set(Object.values(FROM))].map((w) => [w, `cards-malgai-${w}.png`])];
const IDS = ["default", "obsidian", "dawn", "ember", "frost", "fox", "crimson", "storm", "shadow", "azure", "rose", "jade"];
const NX = 4, NY = 3, FW = 76, FH = 150, FOOT = 149, CX = 40, BODY_H = 80, MAX_W = 74, OL = [0x33, 0x19, 0x0c];

fs.mkdirSync(OUT, { recursive: true });
for (const [WEAPON, FILE] of SHEETS) {
const { data, info } = await sharp(`${DIR}/${FILE}`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width, H = info.height, S = Uint8Array.from(data);
// 1) 바탕 — 칸 구석 색의 중앙값. 칸 가장자리에서 바탕과 가까운 색을 채워 지운다(몸 안 자홍 · 보라는 남는다)
const cw = W / NX, ch = H / NY, at = (x, y) => (y * W + x) * 4;
const corner = [];
for (let r = 0; r < NY; r++) for (let c = 0; c < NX; c++) for (const [ox, oy] of [[3, 3], [cw - 4, 3], [3, ch - 4], [cw - 4, ch - 4]]) { const i = at(Math.floor(c * cw + ox), Math.floor(r * ch + oy)); corner.push([S[i], S[i + 1], S[i + 2]]); }
const BG = [0, 1, 2].map((j) => corner.map((p) => p[j]).sort((a, b) => a - b)[corner.length >> 1]);
const dist = (i) => Math.hypot(S[i] - BG[0], S[i + 1] - BG[1], S[i + 2] - BG[2]);
const tint = (i) => Math.min(S[i], S[i + 2]) - S[i + 1];   // 자홍 기운(R · B 가 G 보다 얼마나 큰가)
const seen = new Uint8Array(W * H), q = [];
for (let x = 0; x < W; x++) q.push([x, 0], [x, H - 1]);
for (let y = 0; y < H; y++) q.push([0, y], [W - 1, y]);
for (let r = 1; r < NY; r++) for (let x = 0; x < W; x++) q.push([x, Math.round(r * ch)]);
for (let c = 1; c < NX; c++) for (let y = 0; y < H; y++) q.push([Math.round(c * cw), y]);
while (q.length) {
  const [x, y] = q.pop();
  if (x < 0 || y < 0 || x >= W || y >= H || seen[y * W + x]) continue;
  const i = at(x, y);
  if (dist(i) > 110) continue;
  seen[y * W + x] = 1; S[i + 3] = 0;
  q.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
}
// 막힌 틈(무기와 손 사이 · 활 시위 안) — 가장자리에서 닿지 않는 바탕도 지운다. 캐릭터에 바탕 같은 짙은 자홍은 없다
for (let i = 0; i < S.length; i += 4) if (S[i + 3] && dist(i) <= 90) S[i + 3] = 0;
// 테두리 번짐 — 투명에 닿은 자홍 기운 점을 두 겹 걷는다
for (let pass = 0; pass < 2; pass++) {
  const kill = [];
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const i = at(x, y); if (!S[i + 3]) continue;
    if (tint(i) > 55 && (!S[at(x + 1, y) + 3] || !S[at(x - 1, y) + 3] || !S[at(x, y + 1) + 3] || !S[at(x, y - 1) + 3])) kill.push(i);
  }
  for (const i of kill) S[i + 3] = 0;
}

// 2) 칸마다 몸 상자 — 가장 큰 덩어리와 그 곁(무기 · 깃털)만. 칸 끝에 묻은 부스러기는 버린다
function cellBox(c, r) {
  const x0 = Math.floor(c * cw), y0 = Math.floor(r * ch), x1 = Math.floor((c + 1) * cw), y1 = Math.floor((r + 1) * ch);
  const lab = new Int32Array((x1 - x0) * (y1 - y0)).fill(-1), boxes = [];
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const k = (y - y0) * (x1 - x0) + (x - x0); if (lab[k] >= 0 || S[at(x, y) + 3] < 40) continue;
    const b = { x0: x, y0: y, x1: x, y1: y, n: 0 }, st = [[x, y]]; lab[k] = boxes.length;
    while (st.length) {
      const [px, py] = st.pop(); b.n++; b.x0 = Math.min(b.x0, px); b.x1 = Math.max(b.x1, px); b.y0 = Math.min(b.y0, py); b.y1 = Math.max(b.y1, py);
      for (const [nx, ny] of [[px + 1, py], [px - 1, py], [px, py + 1], [px, py - 1]]) {
        if (nx < x0 || ny < y0 || nx >= x1 || ny >= y1) continue;
        const kk = (ny - y0) * (x1 - x0) + (nx - x0); if (lab[kk] >= 0 || S[at(nx, ny) + 3] < 40) continue;
        lab[kk] = boxes.length; st.push([nx, ny]);
      }
    }
    boxes.push(b);
  }
  boxes.sort((a, b) => b.n - a.n);
  const big = boxes[0], keep = boxes.filter((b) => b === big || (b.n > 40 && b.x1 >= big.x0 - 12 && b.x0 <= big.x1 + 12 && b.y1 >= big.y0 - 12 && b.y0 <= big.y1 + 12));
  const box = keep.reduce((a, b) => ({ x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) }), { ...big });
  const w = box.x1 - box.x0 + 1, h = box.y1 - box.y0 + 1, d = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = (box.y0 + y - y0) * (x1 - x0) + (box.x0 + x - x0);
    if (lab[k] < 0 || !keep.includes(boxes[lab[k]])) continue;
    d.set(S.subarray(at(box.x0 + x, box.y0 + y), at(box.x0 + x, box.y0 + y) + 4), (y * w + x) * 4);
  }
  return { d, w, h };
}

// 3) k-centroid — 칸 안 불투명 점을 밝기로 두 무리로 나눠 큰 무리의 평균 색(외곽선 · 면 색이 섞인 중간색이 덜 생긴다)
function kcentroid(P, scale) {
  const w = Math.max(1, Math.round(P.w * scale)), h = Math.max(1, Math.round(P.h * scale)), d = new Uint8Array(w * h * 4);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x0 = Math.floor(i / scale), x1 = Math.max(x0 + 1, Math.floor((i + 1) / scale)), y0 = Math.floor(j / scale), y1 = Math.max(y0 + 1, Math.floor((j + 1) / scale));
    const pts = []; let n = 0;
    for (let y = y0; y < Math.min(y1, P.h); y++) for (let x = x0; x < Math.min(x1, P.w); x++) { n++; const k = (y * P.w + x) * 4; if (P.d[k + 3] >= 128) pts.push([P.d[k], P.d[k + 1], P.d[k + 2]]); }
    if (!pts.length || pts.length * 2 < n) continue;
    const lum = (p) => p[0] * 0.3 + p[1] * 0.59 + p[2] * 0.11;
    let c = [pts.reduce((a, p) => (lum(p) < lum(a) ? p : a)), pts.reduce((a, p) => (lum(p) > lum(a) ? p : a))], g = [];
    for (let it = 0; it < 4; it++) {
      g = [[], []];
      for (const p of pts) { const e = c.map((qq) => (p[0] - qq[0]) ** 2 + (p[1] - qq[1]) ** 2 + (p[2] - qq[2]) ** 2); g[e[0] <= e[1] ? 0 : 1].push(p); }
      c = g.map((m, t) => (m.length ? [0, 1, 2].map((chn) => m.reduce((a, p) => a + p[chn], 0) / m.length) : c[t]));
    }
    const best = g[0].length >= g[1].length ? 0 : 1, o = (j * w + i) * 4;
    d[o] = Math.round(c[best][0]); d[o + 1] = Math.round(c[best][1]); d[o + 2] = Math.round(c[best][2]); d[o + 3] = 255;
  }
  return { d, w, h };
}
const solid = (P, x, y) => x >= 0 && y >= 0 && x < P.w && y < P.h && P.d[(y * P.w + x) * 4 + 3] > 0;

const cells = IDS.map((_, k) => cellBox(k % NX, Math.floor(k / NX)));
const scale = BODY_H / cells[0].h;
for (const [k, id] of IDS.entries()) {
  if (id === "default") { console.log(FILE, `말가이 키 ${cells[0].h} → 배율 ${scale.toFixed(4)}`); continue; }
  if ((FROM[id] ?? "") !== WEAPON) continue;
  const s = Math.min(scale, MAX_W / cells[k].w), one = kcentroid(cells[k], s);
  for (let i = 0; i < one.d.length; i += 4) if (Math.min(one.d[i], one.d[i + 2]) - one.d[i + 1] > 70) one.d[i + 3] = 0;   // 줄이며 바탕이 섞인 점
  // 한 칸(76×150)에 발 149 · 가운데 40 으로 놓고 1px 외곽선
  const frame = { w: FW, h: FH, d: new Uint8Array(FW * FH * 4) }, ox = Math.round(CX - one.w / 2), oy = FOOT - one.h;
  for (let y = 0; y < one.h; y++) for (let x = 0; x < one.w; x++) { const i = (y * one.w + x) * 4; if (one.d[i + 3] && ox + x >= 0 && ox + x < FW && oy + y >= 0) frame.d.set(one.d.subarray(i, i + 4), ((oy + y) * FW + ox + x) * 4); }
  const ol = Uint8Array.from(frame.d);
  for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) if (!solid(frame, x, y) && (solid(frame, x - 1, y) || solid(frame, x + 1, y) || solid(frame, x, y - 1) || solid(frame, x, y + 1))) ol.set([...OL, 255], (y * FW + x) * 4);
  // 대기 6칸 — 2~4칸은 허리(몸 위 55%) 위를 1줄 내린다(숨)
  const sheet = new Uint8Array(FW * 6 * FH * 4), top = oy - 1, waist = oy + Math.round(one.h * 0.55);
  for (let f = 0; f < 6; f++) {
    const dip = f >= 2 && f <= 4 ? 1 : 0;
    for (let y = 0; y < FH; y++) {
      const sy = dip && y >= top && y <= waist ? y - 1 : y;
      for (let x = 0; x < FW; x++) { const si = (sy * FW + x) * 4; if (sy >= 0) sheet.set(ol.subarray(si, si + 4), (y * FW * 6 + f * FW + x) * 4); }
    }
  }
  await sharp(Buffer.from(sheet), { raw: { width: FW * 6, height: FH, channels: 4 } }).webp({ lossless: true }).toFile(`${OUT}/card-${id}.webp`);
  console.log(`  ${id}`, `${cells[k].w}×${cells[k].h} → ${one.w}×${one.h}`);
}
}
