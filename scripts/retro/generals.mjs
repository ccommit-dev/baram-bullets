// 장수 코스프레 캐릭터 (2026-12-21, 사용자: "꾸미기 캐릭터는 조금 더 특징있는 코스프레 느낌으로 · 몽골 유명 장수들로 · 이순신이나 도쿠가와 이에야스 같은 장수도 추가"
//   · "캐릭터 탈것에 따라 말가이 포즈 아닌 캐릭터 리소스 수정").
// 원본: scripts/retro/vendor/nanobanana/generals/<캐릭터>/ — 나노바나나 3 한 대화에서 그린 세 장(말가이 시트를 결 참조로 붙임).
//   sheet-A.png  자홍 바탕 4칸: 앞 · 뒤 · 오른쪽 옆 · 3/4(무기를 든 칸 = 캐릭터 창 카드)
//   sheet-E.png  (있으면) 같은 4칸을 빈손으로 — 앞 · 뒤 · 옆은 이것을 쓴다(손 무기는 코드가 쥐인다)
//   ride.png     자홍 바탕 4칸 옆모습 탄 사람: 대기 · 달리기 · 공격 들기 · 공격 치기. 말과 안장은 순초록 한 덩어리로 그려 달라고 해서 빼고,
//                말 등(안장 뒤 끝) 높이를 그 칸의 안장 자리로 잰다 — 사람만 남아 어느 탈것에도 앉힌다
//   combat-<무기>.png  말가이 같은 무기 4×4 시트를 참조로 그린 사냥터 시트(nb-hunter-sheet.mjs --key flood 로 src/ui/heroes/ 에 굽는다)
// node scripts/retro/generals.mjs prep <캐릭터...>   → khan/<캐릭터>/{down,up,right,side3}.png · src/ui/chars-card/card-<캐릭터>.webp
// node scripts/retro/generals.mjs ride <캐릭터...>   → src/ui/riders/<캐릭터>.png(사냥터 캔버스) · 팩 hero/ride-*-<캐릭터>.webp(옆 보기 DOM)
//   ride 는 hero-steppe.mjs 뒤에 돌린다(hero-steppe 가 ride-* 를 엉덩이 자르기로 다시 덮는다)
import fs from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import sharp from "sharp";
import { outline, CW, CX, HH } from "./hero-steppe.mjs";
sharp.cache(false);

const SRC = "scripts/retro/vendor/nanobanana/generals", KHAN = "scripts/retro/vendor/nanobanana/khan";
const OL = [0x33, 0x19, 0x0c];
/** 사냥터 탄 사람 칸 — 배율은 전투 시트와 같은 312 단위, 칸은 360(치켜든 칼 끝이 312 칸 위 · 오른쪽으로 잘렸다), 안장 자리 = (RIDER_SEAT) */
export const RIDER_CELL = 360, RIDER_SEAT = [174, 253];
/** 서 있는 몸에서 엉덩이 높이(발에서 몸 키의 27% 위 — TopdownField RIDE_HIP 과 같다) */
const HIP = 0.27;
/** 말 실루엣 상자 안 안장 자리(가로 · 세로 비율) */
const SEAT_RATIO = [0.41, 0.36];
/** 팩 옆 보기 탄 시트 안장 줄 — hero-steppe SEAT */
const SEAT = 134;

const load = async (f) => { const { data, info } = await sharp(f).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { w: info.width, h: info.height, d: Uint8Array.from(data) }; };
const dist = (S, i, c) => Math.hypot(S[i] - c[0], S[i + 1] - c[1], S[i + 2] - c[2]);
const median = (pts) => [0, 1, 2].map((j) => pts.map((p) => p[j]).sort((a, b) => a - b)[pts.length >> 1]);

/** 바탕(칸 구석 색의 중앙값)을 가장자리 · 칸 경계에서 채워 지운다 + 바탕과 아주 가까운 색은 어디서든 지운다 */
function keyBackground(P, nx) {
  const { w: W, h: H, d: S } = P, cw = W / nx, at = (x, y) => (y * W + x) * 4, corner = [];
  for (let c = 0; c < nx; c++) for (const [ox, oy] of [[3, 3], [cw - 4, 3], [3, H - 4], [cw - 4, H - 4]]) { const i = at(Math.floor(c * cw + ox), Math.floor(oy)); corner.push([S[i], S[i + 1], S[i + 2]]); }
  const BG = median(corner), seen = new Uint8Array(W * H), q = [];
  for (let x = 0; x < W; x++) q.push([x, 0], [x, H - 1]);
  for (let y = 0; y < H; y++) q.push([0, y], [W - 1, y]);
  for (let c = 1; c < nx; c++) for (let y = 0; y < H; y++) q.push([Math.round(c * cw), y]);
  while (q.length) {
    const [x, y] = q.pop();
    if (x < 0 || y < 0 || x >= W || y >= H || seen[y * W + x]) continue;
    const i = at(x, y); if (dist(S, i, BG) > 110) continue;
    seen[y * W + x] = 1; S[i + 3] = 0; q.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  for (let i = 0; i < S.length; i += 4) if (S[i + 3] && dist(S, i, BG) <= 80) S[i + 3] = 0;
  // 테두리 번짐 — 투명에 닿은 자홍 기운 점을 두 겹 걷는다
  const tint = (i) => Math.min(S[i], S[i + 2]) - S[i + 1];
  for (let pass = 0; pass < 2; pass++) {
    const kill = [];
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = at(x, y); if (S[i + 3] && tint(i) > 55 && (!S[at(x + 1, y) + 3] || !S[at(x - 1, y) + 3] || !S[at(x, y + 1) + 3] || !S[at(x, y - 1) + 3])) kill.push(i); }
    for (const i of kill) S[i + 3] = 0;
  }
  return BG;
}

/** 칸 c 의 가장 큰 덩어리와 그 곁(무기 · 깃털) — {d,w,h,x0,y0}(원본 좌표) */
function cellBox(P, c, nx) {
  const { w: W, h: H, d: S } = P, cw = W / nx, x0 = Math.floor(c * cw), x1 = Math.floor((c + 1) * cw), at = (x, y) => (y * W + x) * 4;
  const lab = new Int32Array((x1 - x0) * H).fill(-1), boxes = [];
  for (let y = 0; y < H; y++) for (let x = x0; x < x1; x++) {
    const k = y * (x1 - x0) + (x - x0); if (lab[k] >= 0 || S[at(x, y) + 3] < 40) continue;
    const b = { id: boxes.length, x0: x, y0: y, x1: x, y1: y, n: 0 }, st = [[x, y]]; lab[k] = boxes.length;
    while (st.length) {
      const [px, py] = st.pop(); b.n++; b.x0 = Math.min(b.x0, px); b.x1 = Math.max(b.x1, px); b.y0 = Math.min(b.y0, py); b.y1 = Math.max(b.y1, py);
      for (const [qx, qy] of [[px + 1, py], [px - 1, py], [px, py + 1], [px, py - 1]]) {
        if (qx < x0 || qy < 0 || qx >= x1 || qy >= H) continue;
        const kk = qy * (x1 - x0) + (qx - x0); if (lab[kk] >= 0 || S[at(qx, qy) + 3] < 40) continue;
        lab[kk] = boxes.length; st.push([qx, qy]);
      }
    }
    boxes.push(b);
  }
  boxes.sort((a, b) => b.n - a.n);
  const big = boxes[0], keep = new Set(boxes.filter((b) => b === big || (b.n > 40 && b.x1 >= big.x0 - 14 && b.x0 <= big.x1 + 14 && b.y1 >= big.y0 - 14 && b.y0 <= big.y1 + 14)));
  const box = [...keep].reduce((a, b) => ({ x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) }), { ...big });
  const w = box.x1 - box.x0 + 1, h = box.y1 - box.y0 + 1, d = new Uint8Array(w * h * 4);
  const idx = new Map(boxes.map((b) => [b.id, keep.has(b)]));   // lab 은 찾은 순서 번호 — 크기로 정렬한 자리로 찾으면 위쪽 작은 덩어리(든 지팡이)가 먼저 찾힌 칸이 통째로 빈다
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = (box.y0 + y) * (x1 - x0) + (box.x0 + x - x0);
    if (lab[k] < 0 || !idx.get(lab[k])) continue;
    d.set(S.subarray(at(box.x0 + x, box.y0 + y), at(box.x0 + x, box.y0 + y) + 4), (y * w + x) * 4);
  }
  return { d, w, h, x0: box.x0, y0: box.y0 };
}

/** k-centroid 줄이기 — 칸 안 불투명 점을 밝기로 두 무리로 나눠 큰 무리의 평균 색(nb-char-cards 와 같은 셈) */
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
  for (let i = 0; i < d.length; i += 4) if (Math.min(d[i], d[i + 2]) - d[i + 1] > 70) d[i + 3] = 0;   // 줄이며 바탕이 섞인 점
  return { d, w, h };
}
const solid = (P, x, y) => x >= 0 && y >= 0 && x < P.w && y < P.h && P.d[(y * P.w + x) * 4 + 3] > 0;
const png = (P) => sharp(Buffer.from(P.d), { raw: { width: P.w, height: P.h, channels: 4 } });

async function prep(id) {
  const dir = join(SRC, id), A = await load(join(dir, "sheet-A.png")), Ef = join(dir, "sheet-E.png");
  keyBackground(A, 4);
  const E = fs.existsSync(Ef) ? await load(Ef) : A;
  if (E !== A) keyBackground(E, 4);
  const cells = [0, 1, 2].map((c) => cellBox(E, c, 4));
  fs.mkdirSync(join(KHAN, id), { recursive: true });
  // 위 보기(chars-khan) 몸 64 · 옆 보기(hero-steppe) 몸 82 — 지금 열하나와 같은 키
  for (const [k, name] of [[0, "down"], [1, "up"], [2, "right"]]) await png(kcentroid(cells[k], 64 / cells[k].h)).png().toFile(join(KHAN, id, `${name}.png`));
  await png(kcentroid(cells[2], 82 / cells[2].h)).png().toFile(join(KHAN, id, "side3.png"));
  // 캐릭터 창 카드 — 3/4 무기 든 칸, 키 80 · 넓이 74 안, 76×150 칸 6개(2~4칸 허리 위 1줄 내림 = 숨)
  const C = cellBox(A, 3, 4), FW = 76, FH = 150, FOOT = 149, CXC = 40;
  const one = kcentroid(C, Math.min(80 / C.h, 74 / C.w));
  const frame = { w: FW, h: FH, d: new Uint8Array(FW * FH * 4) }, ox = Math.round(CXC - one.w / 2), oy = FOOT - one.h;
  for (let y = 0; y < one.h; y++) for (let x = 0; x < one.w; x++) { const i = (y * one.w + x) * 4; if (one.d[i + 3] && ox + x >= 0 && ox + x < FW && oy + y >= 0) frame.d.set(one.d.subarray(i, i + 4), ((oy + y) * FW + ox + x) * 4); }
  const ol = Uint8Array.from(frame.d);
  for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) if (!solid(frame, x, y) && (solid(frame, x - 1, y) || solid(frame, x + 1, y) || solid(frame, x, y - 1) || solid(frame, x, y + 1))) ol.set([...OL, 255], (y * FW + x) * 4);
  const sheet = new Uint8Array(FW * 6 * FH * 4), top = oy - 1, waist = oy + Math.round(one.h * 0.55);
  for (let f = 0; f < 6; f++) {
    const dip = f >= 2 && f <= 4 ? 1 : 0;
    for (let y = 0; y < FH; y++) { const sy = dip && y >= top && y <= waist ? y - 1 : y; for (let x = 0; x < FW; x++) { const si = (sy * FW + x) * 4; if (sy >= 0) sheet.set(ol.subarray(si, si + 4), (y * FW * 6 + f * FW + x) * 4); } }
  }
  await sharp(Buffer.from(sheet), { raw: { width: FW * 6, height: FH, channels: 4 } }).webp({ lossless: true }).toFile(`src/ui/chars-card/card-${id}.webp`);
  console.log(id, "prep", cells.map((c) => `${c.w}x${c.h}`).join(" "), "card", `${one.w}x${one.h}`);
}

/** 탄 사람 칸 넷 — 자홍 바탕 · 순초록 말을 빼고 칸마다 사람 덩어리와 안장 자리(말 등 높이)를 잰다 */
async function riderCells(id) {
  const P = await load(join(SRC, id, "ride.png")), { w: W, h: H, d: S } = P, nx = 4, cw = W / nx, at = (x, y) => (y * W + x) * 4;
  const corner = [];
  for (let c = 0; c < nx; c++) for (const [ox, oy] of [[3, 3], [cw - 4, 3]]) { const i = at(Math.floor(c * cw + ox), oy); corner.push([S[i], S[i + 1], S[i + 2]]); }
  // 말 색 = 칸 안 '순초록에 가까운' 점의 중앙값 — 아래 띠에서 재면 말 다리가 띠 위에서 끝나는 그림(수부타이)에서 비었다
  const BG = median(corner), legs = [];
  for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) { const i = at(x, y); if (S[i + 1] - Math.max(S[i], S[i + 2]) > 90) legs.push([S[i], S[i + 1], S[i + 2]]); }
  const HORSE = median(legs);
  const isBg = new Uint8Array(W * H), isHorse = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = at(x, y); if (dist(S, i, BG) < 120) isBg[y * W + x] = 1; else if (dist(S, i, HORSE) < 120) isHorse[y * W + x] = 1; }
  const near = (m, x, y, r) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < W && yy < H && m[yy * W + xx]) return true; } return false; };
  const R = { w: W, h: H, d: new Uint8Array(S.length) };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = y * W + x, i = k * 4; if (isBg[k] || isHorse[k]) continue;
    // 말 가장자리(초록 + 자홍이 섞인 점) · 초록 번짐
    if (near(isHorse, x, y, 2) && near(isBg, x, y, 2)) continue;
    if (S[i + 1] - Math.max(S[i], S[i + 2]) > 50 && near(isHorse, x, y, 2)) continue;
    // 바탕 곁의 자홍 번짐(활 · 시위처럼 가는 것)은 지우지 않고 색만 되돌린다 — R · B 가 G 보다 높은 만큼 깎는다
    let [r, g, bb] = [S[i], S[i + 1], S[i + 2]];
    const t = Math.min(r, bb) - g;
    if (t > 18 && near(isBg, x, y, 2)) { r -= t * 0.85; bb -= t * 0.85; }
    R.d.set([Math.max(0, r), g, Math.max(0, bb), 255], i);
  }
  const out = [];
  for (let c = 0; c < nx; c++) {
    const b = cellBox(R, c, nx), x0 = Math.floor(c * cw);
    // 안장 자리 — 말 덩어리(사람에 가린 곳 빼고) 상자의 비율 자리. 네 칸 모두 같은 달리는 말 실루엣이라 비율이 같다.
    //   사람 쪽에서 재면(아랫몸 뒤 말 등) 활 · 망토가 말 등을 가려 꼬리까지 갔다
    let hx0 = W, hx1 = -1, hy0 = H, hy1 = -1;
    for (let y = 0; y < H; y++) for (let x = x0; x < Math.floor((c + 1) * cw); x++) if (isHorse[y * W + x]) { hx0 = Math.min(hx0, x); hx1 = Math.max(hx1, x); hy0 = Math.min(hy0, y); hy1 = Math.max(hy1, y); }
    const seat = [Math.round(hx0 + (hx1 - hx0) * SEAT_RATIO[0]), Math.round(hy0 + (hy1 - hy0) * SEAT_RATIO[1])];
    if (process.env.DBG) console.log("cell", c, "rider", b.x0, b.y0, b.w, b.h, "horse", hx0, hy0, hx1, hy1, "seat", seat);
    out.push({ ...b, seat });
  }
  return out;
}

/** 서 있는 몸 키(사냥터 시트 0줄 0칸, 312 단위) */
async function idleHeight(id, weapon) {
  const P = await load(`src/ui/heroes/${id}-${weapon}.png`), cw = P.w / 4;
  let y0 = cw, y1 = -1;
  for (let y = 0; y < cw; y++) for (let x = 0; x < cw; x++) if (P.d[(y * P.w + x) * 4 + 3] > 128) { y0 = Math.min(y0, y); y1 = y; }
  return y1 - y0 + 1;
}

async function ride(id, weapon) {
  const cells = await riderCells(id), c0 = cells[0];
  const upper = c0.seat[1] - c0.y0;   // 머리 끝 ~ 안장
  // 사냥터 — 서 있는 몸의 머리 끝 ~ 엉덩이(1 − HIP)와 같은 키로
  // 기본 주인공(말가이)은 사냥터 시트가 heroes/ 에 없다 — 같은 활 궁수(fox)의 서 있는 키를 쓴다 (2026-12-22)
  const s = ((1 - HIP) * (await idleHeight(id === "default" ? "fox" : id, weapon))) / upper;
  const comps = [];
  for (const [k, c] of cells.entries()) {
    const img = await png(c).resize({ width: Math.max(1, Math.round(c.w * s)), height: Math.max(1, Math.round(c.h * s)), kernel: "lanczos3" }).png().toBuffer();
    const left = Math.round(RIDER_SEAT[0] - (c.seat[0] - c.x0) * s), top = Math.round(RIDER_SEAT[1] - (c.seat[1] - c.y0) * s);
    const m = await sharp(img).metadata();
    if (left < 0 || top < 0 || left + m.width > RIDER_CELL || top + m.height > RIDER_CELL) console.warn(id, "탄 칸을 넘음", k, left, top, m.width, m.height);
    const cut = { left: Math.max(0, -left), top: Math.max(0, -top) };
    const w = Math.min(m.width - cut.left, RIDER_CELL - Math.max(0, left)), h = Math.min(m.height - cut.top, RIDER_CELL - Math.max(0, top));
    comps.push({ input: await sharp(img).extract({ left: cut.left, top: cut.top, width: w, height: h }).png().toBuffer(), left: k * RIDER_CELL + Math.max(0, left), top: Math.max(0, top) });
  }
  fs.mkdirSync("src/ui/riders", { recursive: true });
  await sharp({ create: { width: RIDER_CELL * 4, height: RIDER_CELL, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(comps).png().toFile(`src/ui/riders/${id}.png`);
  // 옆 보기 팩(hero-steppe 칸: 키 150 · 안장 줄 134) — 옆모습 몸 키(side3)에 맞춰 k-centroid 로 줄이고 1px 외곽선
  //   기본 주인공은 옆모습 그림(side3) 대신 팩 서 있는 활 시트(idle-bow 첫 칸)의 키로 맞춘다
  const side = id === "default" ? await load("public/skinpacks/retro/hero/idle-bow.webp") : await load(join(KHAN, id, "side3.png"));
  const sideW = id === "default" ? CW.idle : side.w;
  let sy0 = side.h, sy1 = -1; for (let y = 0; y < side.h; y++) for (let x = 0; x < sideW; x++) if (side.d[(y * side.w + x) * 4 + 3] > 40) { sy0 = Math.min(sy0, y); sy1 = y; }
  const sd = ((1 - HIP) * (sy1 - sy0 + 1)) / upper;
  const pad = (P) => { const q = { w: P.w + 2, h: P.h + 2, d: new Uint8Array((P.w + 2) * (P.h + 2) * 4) }; for (let y = 0; y < P.h; y++) q.d.set(P.d.subarray(y * P.w * 4, (y + 1) * P.w * 4), ((y + 1) * q.w + 1) * 4); return q; };
  const small = cells.map((c) => { const o = outline(pad(kcentroid(c, sd))); return { o, sx: (c.seat[0] - c.x0) * sd + 1, sy: (c.seat[1] - c.y0) * sd + 1 }; });
  const PLAN = { idle: [0, 0, 0, 0, 0, 0], walk: [0, 0, 1, 1, 0, 1], attack: [0, 2, 2, 2, 3, 3, 3, 0], guard: [0, 0, 0, 0] };
  const OUT = "public/skinpacks/retro/hero", names = fs.readdirSync(OUT).filter((f) => (id === "default" ? /^ride-(idle|walk|attack|guard)(-(sword|spear|bow|staff))?\.webp$/.test(f) : f.startsWith("ride-") && f.endsWith(`-${id}.webp`)));
  for (const f of names) {
    const mode = f.replace(/\.webp$/, "").split("-")[1], plan = PLAN[mode]; if (!plan) continue;
    const cwm = CW[mode], cx = CX[mode], comp = [];
    for (const [i, k] of plan.entries()) {
      const { o, sx, sy } = small[k], oy = Math.round(SEAT - sy);
      // 칸 밖으로 넘치는 칸만 안쪽으로 디딘다(기본 주인공 달리기 칸의 활 끝이 오른쪽 끝에 닿았다, 2026-12-22)
      let x0 = o.w, x1 = -1; for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) if (o.d[(y * o.w + x) * 4 + 3] > 40) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
      let ox = Math.round(cx - sx);
      if (ox + x1 > cwm - 2) ox = cwm - 2 - x1;
      if (ox + x0 < 1) ox = 1 - x0;
      const cell = { w: cwm, h: HH, d: new Uint8Array(cwm * HH * 4) };
      for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) { const q = (y * o.w + x) * 4, X = x + ox, Y = y + oy; if (o.d[q + 3] && X >= 0 && Y >= 0 && X < cwm && Y < HH) cell.d.set(o.d.subarray(q, q + 4), (Y * cwm + X) * 4); }
      comp.push({ input: await png(cell).png().toBuffer(), left: i * cwm, top: 0 });
    }
    await sharp({ create: { width: cwm * plan.length, height: HH, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(comp).webp({ lossless: true, effort: 4 }).toFile(join(OUT, f));
  }
  console.log(id, "ride 사냥터 배율", s.toFixed(3), "옆 보기", sd.toFixed(3), "파일", names.length, "안장", cells.map((c) => c.seat.join(",")).join(" "));
}

// 펫 시트(pets-steppe.mjs)도 같은 바탕 빼기 · 칸 상자 · 줄이기를 쓴다 — 불러올 때는 아래 명령을 돌리지 않는다
export { load, png, keyBackground, cellBox, kcentroid };
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [cmd, ...ids] = process.argv.slice(2);
  const WEAPON = JSON.parse(fs.readFileSync(join(SRC, "weapons.json"), "utf8"));
  for (const id of ids) {
    if (cmd === "prep") await prep(id);
    else if (cmd === "ride") await ride(id, WEAPON[id]);
    else { console.error("usage: generals.mjs prep|ride <id...>"); process.exit(1); }
  }
}
