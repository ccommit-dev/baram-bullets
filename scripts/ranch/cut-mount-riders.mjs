// 목동 런 — 탈것(목동 없이)과 캐릭터(안장에 앉은 뒷모습)를 따로 잘라 겹쳐 그릴 수 있게 한다 (2026-12-31, 사용자 "탈것을 탄 채로도 지금 캐릭터가 보이게")
//   전에는 run-rider-<탈것>.webp 한 장에 회색 옷 목동이 같이 그려져 있어 어떤 캐릭터를 골라도 같은 사람이 탔다.
//   원본(scripts/ranch/vendor/):
//     riders1~3.png  — 목동이 탄 탈것(예전 그림). 목동 자리(SEAT — 눈금을 덧그려 읽은 값)의 기준이고 탈것 발 위치를 맞추는 데 쓴다
//     saddled1~3.png — 같은 시트에서 목동만 지운 그림(나노바나나 3 편집) → public/ui/ranch/run-mount-<탈것>.webp
//     herders0~3.png — 캐릭터 34명이 말 없이 안장에 앉은 뒷모습(오르가를 든다) → public/ui/herd/rider/<캐릭터>.webp
//   탈것마다 [cx, foot, size, h, 가로÷세로] 를 src/herd/mountSeats.json 에 적는다(HerdRun 이 읽는다).
//     cx · foot = 탈것 그림 안에서 목동 장화 가운데 · 장화 바닥(0~1) / size = 캐릭터 칸 높이 ÷ 탈것 그림 높이 / h = 탈것 그림 높이 ÷ 예전 그림 높이(화면 크기를 그대로 두려고)
//   캐릭터 칸은 모두 같은 크기(RW×RH)에 장화 가운데 바닥을 (AX, AY) 에 둔다 — 그래서 캐릭터마다 따로 잡는 값이 없다.
//   실행: node scripts/ranch/cut-mount-riders.mjs [점검 그림을 둘 폴더]
import fs from "node:fs";
import sharp from "sharp";
import { removeChromaBackground, CHROMA_KEYS } from "file:///D:/aiContext/pixcel-studio/src/core/chroma.js";

const V = "scripts/ranch/vendor/", DEBUG = process.argv[2];
const MOUNT_SHEETS = [
  ["riders1", "saddled1", 3, 3, ["boar", "donkey", "horse", "capy", "bactrian", "ram", "deer", "bear", "panda"]],
  ["riders2", "saddled2", 4, 3, ["-", "-", "ostrich", "argali", "-", "-", "raptor", "drake", "-", "-", "-", "-"]],
  ["riders3", "saddled3", 3, 2, ["yak", "camel", "wolf", "lion", "goldhorse", "unicorn"]],
];
// 예전 그림 칸 안의 목동: [가운데 x, 모자 꼭대기 y, 장화 바닥 y] (칸의 %). 두 그림의 차이로 재려 했으나 다시 그린 그림의 색이 달라 모자만 잡혔다
const SEAT = {
  boar: [49.5, 16, 63], donkey: [50, 13, 62], horse: [50, 13, 60], capy: [49.5, 13, 62], bactrian: [50, 9, 56], ram: [50, 8, 57], deer: [50, 13, 61], bear: [50, 10, 57], panda: [50, 12, 61],
  ostrich: [49, 16, 63], argali: [50, 17, 63], raptor: [50, 16, 63], drake: [49, 14, 63],
  yak: [49, 10, 60], camel: [49.5, 6, 56], wolf: [50, 10, 60], lion: [49, 11, 60], goldhorse: [50, 11, 60], unicorn: [50, 11, 60],
};
const HERDERS = [
  ["default", "azure", "blackbanner", "caravan", "crimson", "dawn", "eaglehunter", "ember", "fox"],
  ["frost", "goldarrow", "gwonyul", "herbshaman", "herder", "hordegen", "jade", "khanguard", "khatun"],
  ["moonarcher", "obsidian", "qijiguang", "rose", "shadow", "skygeneral", "skyshaman", "spearling", "stargazer"],
  ["storm", "tokugawa", "windmage", "wolfscout", "yisunsin", "yukimura", "zhugeliang"],
];
const RW = 256, RH = 304, AX = 128, AY = 258;   // 캐릭터 칸 · 장화 바닥 가운데
const BODY = 222;          // 캐릭터 칸 안의 키(머리 꼭대기 → 장화) — 시트마다 가운데 값을 여기에 맞춘다
const RIDER_GROW = 1.12;   // 예전 목동보다 조금 크게 — 화면에서 탈것째 82px 남짓이라 캐릭터가 읽히려면

const keyed = async (file) => {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const cut = removeChromaBackground({ width: info.width, height: info.height, data: new Uint8ClampedArray(data.buffer, data.byteOffset, data.length) }, CHROMA_KEYS.magenta.rgb);
  const A = cut.data;
  for (let p = 0; p < cut.width * cut.height; p++) { const i = p * 4; if (A[i + 3] < 200 && A[i] - A[i + 1] > 60 && A[i + 2] - A[i + 1] > 60) A[i + 3] = 0; }
  return { W: cut.width, H: cut.height, A };
};
/** 덩어리 — 가장 큰 것의 keep 배보다 작은 것은 지운 마스크(0/1) */
const blobs = (w, h, on, keep) => {
  const lab = new Int32Array(w * h).fill(-1), sizes = [];
  for (let q = 0; q < w * h; q++) {
    if (lab[q] >= 0 || !on(q)) continue;
    const id = sizes.length, st = [q]; lab[q] = id; let n = 0;
    while (st.length) { const v = st.pop(); n++; const vx = v % w, vy = (v / w) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = vx + dx, ny = vy + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue; const nq = ny * w + nx; if (lab[nq] >= 0 || !on(nq)) continue; lab[nq] = id; st.push(nq); } }
    sizes.push(n);
  }
  const big = Math.max(0, ...sizes) * keep, m = new Uint8Array(w * h);
  for (let q = 0; q < w * h; q++) if (lab[q] >= 0 && sizes[lab[q]] >= big) m[q] = 1;
  return m;
};
const box = (m, w, h) => { let x0 = w, y0 = h, x1 = -1, y1 = -1; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m[y * w + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return { x0, y0, x1, y1, w: x1 - x0 + 1, h: y1 - y0 + 1 }; };
/** 네모 침식 · 팽창 (반지름 r) */
const morph = (m, w, h, r, grow) => {
  const pass = (src, horiz) => { const out = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = grow ? 0 : 1;
      for (let d = -r; d <= r; d++) { const nx = horiz ? x + d : x, ny = horiz ? y : y + d; const s = nx < 0 || ny < 0 || nx >= w || ny >= h ? 0 : src[ny * w + nx]; if (grow ? s : !s) { v = grow ? 1 : 0; break; } }
      out[y * w + x] = v; }
    return out; };
  return pass(pass(m, true), false);
};
/** 시트의 한 칸 — 알파 마스크(작은 점 뺌)와 색 */
const cell = (sh, c, r, cols, rows) => {
  const x0 = Math.round((c * sh.W) / cols), x1 = Math.round(((c + 1) * sh.W) / cols), y0 = Math.round((r * sh.H) / rows), y1 = Math.round(((r + 1) * sh.H) / rows), w = x1 - x0, h = y1 - y0;
  const px = (q) => ((y0 + ((q / w) | 0)) * sh.W + x0 + (q % w)) * 4;
  const m = blobs(w, h, (q) => sh.A[px(q) + 3] > 40, 0.02);
  return { w, h, m, px, A: sh.A };
};
const crop = (ce, L, T, w, h) => { const buf = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const sx = L + x, sy = T + y; if (sx < 0 || sy < 0 || sx >= ce.w || sy >= ce.h || !ce.m[sy * ce.w + sx]) continue; const i = ce.px(sy * ce.w + sx), o = (y * w + x) * 4; buf[o] = ce.A[i]; buf[o + 1] = ce.A[i + 1]; buf[o + 2] = ce.A[i + 2]; buf[o + 3] = ce.A[i + 3]; }
  return buf; };
/** 발 쪽(아래 18%)의 가로 가운데 */
const footCx = (m, w, b) => { let lo = w, hi = -1; for (let y = Math.round(b.y1 - b.h * 0.18); y <= b.y1; y++) for (let x = 0; x < w; x++) if (m[y * w + x]) { if (x < lo) lo = x; if (x > hi) hi = x; } return (lo + hi) / 2; };

// ── 탈것 ──
fs.mkdirSync("public/ui/ranch", { recursive: true });
const seats = {}, mountPng = {};
for (const [riders, mounts, cols, rows, names] of MOUNT_SHEETS) {
  const O = await keyed(`${V}${riders}.png`), M = await keyed(`${V}${mounts}.png`);
  if (O.W !== M.W || O.H !== M.H) throw new Error(`${riders} · ${mounts} 크기가 다르다`);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const name = names[r * cols + c]; if (!name || name === "-") continue;
    const o = cell(O, c, r, cols, rows), m = cell(M, c, r, cols, rows), w = o.w, h = o.h, bo = box(o.m, w, h), bm = box(m.m, w, h);
    // 다시 그린 그림은 몇 픽셀 밀린다 — 발(아래 줄 · 발 가운데)을 맞춘다
    const dx = Math.round(footCx(o.m, w, bo) - footCx(m.m, w, bm)), dy = bo.y1 - bm.y1;
    const pad = Math.round(Math.max(bm.w, bm.h) * 0.04), L = bm.x0 - pad, T = bm.y0 - pad, cw = bm.w + pad * 2, ch = bm.h + pad * 2;
    const padO = Math.round(Math.max(bo.w, bo.h) * 0.04), chO = Math.min(h, bo.y1 + padO + 1) - Math.max(0, bo.y0 - padO);
    const scale = Math.min(1, 360 / Math.max(cw, ch)), raw = { raw: { width: cw, height: ch, channels: 4 } };
    await sharp(crop(m, L, T, cw, ch), raw).resize(Math.round(cw * scale), Math.round(ch * scale)).webp({ quality: 88, alphaQuality: 90 }).toFile(`public/ui/ranch/run-mount-${name}.webp`);
    const [sx, st, sb] = SEAT[name];
    // 아래 여백(pad)은 발밑이라 h 에서 뺀다 — 예전 그림도 같은 4% 여백이 있었다
    seats[name] = [(sx / 100 * w - dx - L) / cw, (sb / 100 * h - dy - T) / ch, (((sb - st) / 100 * h) / ch) * (RH / BODY) * RIDER_GROW, ch / chO, cw / ch].map((v) => +v.toFixed(3));
    if (DEBUG) mountPng[name] = await sharp(crop(m, L, T, cw, ch), raw).png().toBuffer();
  }
}

// ── 캐릭터 ──
fs.mkdirSync("public/ui/herd/rider", { recursive: true });
const bodies = [];
for (let s = 0; s < HERDERS.length; s++) {
  const S = await keyed(`${V}herders${s}.png`), found = [];
  for (let i = 0; i < HERDERS[s].length; i++) {
    const ce = cell(S, i % 3, (i / 3) | 0, 3, 3), w = ce.w, h = ce.h;
    // 몸 = 가는 것(오르가 · 올가미 · 깃털)을 침식으로 걷은 가장 큰 덩어리
    const er = morph(ce.m, w, h, 6, false), body = morph(blobs(w, h, (q) => er[q] === 1, 1), w, h, 6, true), bb = box(body, w, h);
    found.push({ name: HERDERS[s][i], ce, bb, cx: Math.round(footCx(body, w, bb)) });
  }
  // 시트마다 그려진 크기가 다르다(뒤의 두 장이 1.2배) — 키의 가운데 값을 BODY 에 맞춘다
  const med = [...found].sort((a, b) => a.bb.h - b.bb.h)[found.length >> 1].bb.h, k = med / BODY, sw = Math.round(RW * k), sh = Math.round(RH * k);
  for (const f of found) {
    bodies.push(`${f.name}:${Math.round(f.bb.h / k)}`);
    await sharp(crop(f.ce, f.cx - Math.round(AX * k), f.bb.y1 - Math.round(AY * k), sw, sh), { raw: { width: sw, height: sh, channels: 4 } }).resize(RW, RH, { fit: "fill" }).webp({ quality: 88, alphaQuality: 90 }).toFile(`public/ui/herd/rider/${f.name}.webp`);
  }
}
const lines = Object.entries(seats).map(([n, v]) => `  ${JSON.stringify(n)}: ${JSON.stringify(v)}`).join(",\n");
fs.writeFileSync("src/herd/mountSeats.json", `{\n "anchor": [${AX / RW}, ${+(AY / RH).toFixed(4)}],\n "aspect": ${+(RW / RH).toFixed(4)},\n "seats": {\n${lines}\n }\n}\n`.replace(/\n/g, "\r\n"));
console.log(JSON.stringify({ bodies: bodies.join(" "), seats }));

if (DEBUG) {
  // 게임과 같은 식으로 겹쳐 본다 — 탈것마다 캐릭터 둘
  fs.mkdirSync(DEBUG, { recursive: true });
  const names = Object.keys(seats), picks = process.argv.slice(3).length ? process.argv.slice(3) : ["rose", "qijiguang"], T = 230, tiles = [];
  for (let p = 0; p < picks.length; p++) for (let i = 0; i < names.length; i++) {
    const n = names[i], [cx, foot, size] = seats[n], mm = await sharp(mountPng[n]).metadata();
    const hM = 150 * (mm.height / Math.max(mm.width, mm.height)), wM = hM * (mm.width / mm.height), hR = size * hM, wR = hR * (RW / RH);
    const mx = Math.round((T - wM) / 2), my = Math.round(T - 12 - hM), rx = Math.round(mx + cx * wM - (AX / RW) * wR), ry = Math.round(my + foot * hM - (AY / RH) * hR);
    const mb = await sharp(mountPng[n]).resize(Math.round(wM), Math.round(hM)).png().toBuffer();
    let rb = await sharp(`public/ui/herd/rider/${picks[p]}.webp`).resize(Math.round(wR), Math.round(hR)).png().toBuffer();
    const cutTop = Math.max(0, -ry), cutLeft = Math.max(0, -rx), rm = await sharp(rb).metadata(), keepW = Math.min(rm.width - cutLeft, T - Math.max(0, rx)), keepH = Math.min(rm.height - cutTop, T - Math.max(0, ry));
    rb = await sharp(rb).extract({ left: cutLeft, top: cutTop, width: keepW, height: keepH }).png().toBuffer();
    const label = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${T}" height="${T}"><text x="6" y="18" font-family="Arial" font-size="15" fill="#fff" stroke="#000" stroke-width="0.5">${n}</text></svg>`);
    const tile = await sharp({ create: { width: T, height: T, channels: 4, background: "#6f9a4a" } }).composite([{ input: mb, left: mx, top: my }, { input: rb, left: Math.max(0, rx), top: Math.max(0, ry) }, { input: label }]).png().toBuffer();
    tiles.push({ input: tile, left: (i % 7) * (T + 2), top: (p * Math.ceil(names.length / 7) + ((i / 7) | 0)) * (T + 2) });
  }
  await sharp({ create: { width: 7 * (T + 2), height: picks.length * Math.ceil(names.length / 7) * (T + 2), channels: 3, background: "#111" } }).composite(tiles).jpeg({ quality: 88 }).toFile(`${DEBUG}/mounted.jpg`);
}
