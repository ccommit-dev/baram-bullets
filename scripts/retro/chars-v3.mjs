// 픽셀 기사 키우기 캐릭터 3판 시트 (2026-12-11, 사용자: "이 리소스로 애니메이션 다 포함해서") — node scripts/retro/chars-v3.mjs
// 몸 32px · 칸 48px(날개 · 큰 무기 · 깃털이 몸 밖으로 나갈 자리). 받은 팩 · AI 그림이 아니라 코드로 직접 찍는 도트다.
// 시트 한 장 = 캐릭터 하나: 줄 = 방향(아래 · 왼 · 오른 · 위), 칸 = 대기 2 · 걷기 4 · 공격 3(들기 · 내려치기+궤적 · 거두기) · 피격 1.
// 결과: public/skinpacks/retro/chars3/<id>.png · index.json. 참고 게임은 원칙만(큰 눈 · 실루엣 상징 · 테두리 빛 · 오라) — 그림을 따라 그리지 않는다.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const OUT = join(ROOT, "public", "skinpacks", "retro", "chars3");
mkdirSync(OUT, { recursive: true });
const N = 48, OX = 8, OY = 14;   // 몸은 지역 좌표 0~31 · 발 아래 줄 = 칸 바닥 − 2(탑뷰 drawCell 기준)
const OL = [0x33, 0x19, 0x0c];   // 외곽선 한 색(탑뷰 gearDress 가 이 색을 건너뛴다)

const toHex = (a) => "#" + a.map((v) => v.toString(16).padStart(2, "0")).join("");
const hx = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const SHADE = hx("#2a1f52"), DEEP = hx("#140d22"), WARM = hx("#fff1cf"), WHITE = hx("#ffffff");
const ramp = (base) => { const c = hx(base); return { d: mix(c, DEEP, 0.55), s: mix(c, SHADE, 0.38), b: c, h: mix(c, WARM, 0.34), w: mix(c, WHITE, 0.65) }; };

// 지금 그리는 자세 — 방향 · 다리 · 공격 단계
const V = { dir: "down", leg: 0, act: null, hd: [0, 0] };
const SIDE = () => V.dir === "side", UP = () => V.dir === "up";

const canvas = () => Array.from({ length: N }, () => Array(N).fill(null));
const inEll = (x, y, cx, cy, rx, ry) => ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1;
function inPoly(x, y, pts) { const px = x + 0.5, py = y + 0.5; let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) c = !c; } return c; }
function paint(g, test, key, col, mat = "cloth") { for (let Y = 0; Y < N; Y += 1) for (let X = 0; X < N; X += 1) if (test(X - OX, Y - OY)) g[Y][X] = { key, col, mat }; }
const ell = (g, cx, cy, rx, ry, key, col, mat, clip) => paint(g, (x, y) => inEll(x, y, cx, cy, rx, ry) && (!clip || clip(x, y)), key, col, mat);
const rect = (g, x0, y0, x1, y1, key, col, mat) => paint(g, (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1, key, col, mat);
const poly = (g, pts, key, col, mat, clip) => paint(g, (x, y) => inPoly(x, y, pts) && (!clip || clip(x, y)), key, col, mat);
const dot = (g, x, y, key, col, mat = "flat") => { const X = x + OX, Y = y + OY; if (X >= 0 && Y >= 0 && X < N && Y < N) g[Y][X] = { key, col, mat }; };
const line = (g, x0, y0, x1, y1, key, col, mat = "cloth") => { const n = Math.max(1, Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 0; i <= n; i += 1) dot(g, Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), key, col, mat); };
const thick = (g, x0, y0, x1, y1, key, col, mat) => { line(g, x0, y0, x1, y1, key, col, mat); line(g, x0 + 1, y0, x1 + 1, y1, key, col, mat); };
const mx = (pts) => pts.map(([x, y]) => [32 - x, y]);   // 옆모습에서 뒤로(왼쪽) 보내기

// ── 뒤에 그리는 것: 날개 · 꼬리 · 긴 머리 · 망토 ──
function back(g, c) {
  const p = c.pal, side = SIDE();
  if (c.wings === "angel") for (const s of side ? [-1] : [-1, 1]) { const cx = s < 0 ? (side ? 9 : 5) : 27; for (let k = 0; k < 4; k += 1) ell(g, cx + s * (2 + k * 2.2), 15 + k * 2.2, 4.2 - k * 0.4, 2.2, "wing" + k, p.wing ?? "#f4f6ff", "fur"); }
  if (c.wings === "bat") for (const s of side ? [-1] : [-1, 1]) poly(g, s < 0 ? [[side ? 12 : 8, 14], [-6, 8], [-5, 14], [-7, 17], [-3, 18], [-4, 22], [side ? 12 : 8, 22]] : [[23, 14], [37, 8], [36, 14], [38, 17], [34, 18], [35, 22], [23, 22]], "wing", p.wing ?? "#3a1e4a", "cloth");
  const tw = [[20, 24], [30, 20], [35, 14], [34, 22], [28, 28], [21, 28]], tf = [[20, 25], [31, 22], [36, 15], [36, 24], [29, 30], [21, 29]];
  if (c.tail === "wolf") poly(g, side ? mx(tw) : tw, "tail", p.tail, "fur");
  if (c.tail === "fox") poly(g, side ? mx(tf) : tf, "tail", p.tail, "fur");
  if (c.hairBack === "long") poly(g, UP() ? [[8, 8], [24, 8], [25, 22], [16, 24], [7, 22]] : side ? [[8, 8], [20, 8], [19, 26], [12, 28], [6, 26]] : [[8, 8], [24, 8], [26, 26], [21, 28], [16, 26], [11, 28], [6, 26]], "hairB", p.hair, "hair");
  if (c.hairBack === "twin") { poly(g, [[7, 7], [3, 12], [1, 24], [4, 30], [6, 22], [9, 12]], "tailL", p.hair, "hair"); if (!side) poly(g, [[25, 7], [29, 12], [31, 24], [28, 30], [26, 22], [23, 12]], "tailR", p.hair, "hair"); }
  const pony = [[22, 5], [30, 4], [37, 9], [33, 10], [36, 15], [30, 13], [24, 10]];
  if (c.hairBack === "pony") poly(g, side ? mx(pony) : pony, "pony", p.hair, "hair");
  if (c.cape) poly(g, side ? [[11, 16], [19, 16], [17, 31], [13, 29], [9, 32], [5, 29], [2, 31]] : [[8, 16], [23, 16], [28, 31], [24, 29], [20, 32], [15, 29], [11, 32], [7, 29], [3, 31]], "cape", p.cape, "cloth");
}
// ── 몸 ──
function body(g, c) {
  const p = c.pal, side = SIDE(), lg = V.leg;
  // 걷기 — 앞뒤 모습은 한쪽 발이 1px 들리고, 옆모습은 다리가 앞뒤로 벌어진다
  const liftL = !side && lg > 0 ? 2 : 0, liftR = !side && lg < 0 ? 2 : 0, sp = side ? lg * 2 : 0;
  if (c.robe) {
    poly(g, side ? [[11, 17], [20, 17], [23, 30], [9, 30]] : [[9, 17], [22, 17], [25, 30], [6, 30]], "torso", p.armor, "cloth");
    if (side) { rect(g, 11 - sp, 30, 14 - sp, 31, "bootL", p.boots, "leather"); rect(g, 16 + sp, 30, 19 + sp, 31, "bootR", p.boots, "leather"); }
    else { rect(g, 9, 30 - liftL, 13, 31 - liftL, "bootL", p.boots, "leather"); rect(g, 18, 30 - liftR, 22, 31 - liftR, "bootR", p.boots, "leather"); }
    if (p.trim) { if (!UP()) rect(g, side ? 18 : 15, 19, side ? 19 : 16, 29, "trim", p.trim, "metal"); rect(g, side ? 9 : 6, 29, side ? 23 : 25, 29, "hem", p.trim, "metal"); }
  } else {
    if (side) { rect(g, 12 - sp, 25, 14 - sp, 29, "legL", p.legs, "cloth"); rect(g, 10 - sp, 28, 14 - sp, 31, "bootL", p.boots, "leather"); rect(g, 16 + sp, 25, 18 + sp, 29, "legR", p.legs, "cloth"); rect(g, 16 + sp, 28, 20 + sp, 31, "bootR", p.boots, "leather"); }
    else {
      rect(g, 11, 25 - liftL, 14, 29 - liftL, "legL", p.legs, "cloth"); rect(g, 17, 25 - liftR, 20, 29 - liftR, "legR", p.legs, "cloth");
      rect(g, 10, 28 - liftL, 14, 31 - liftL, "bootL", p.boots, "leather"); rect(g, 17, 28 - liftR, 21, 31 - liftR, "bootR", p.boots, "leather");
      if (p.bootTrim) { rect(g, 10, 28 - liftL, 14, 28 - liftL, "btL", p.bootTrim, "metal"); rect(g, 17, 28 - liftR, 21, 28 - liftR, "btR", p.bootTrim, "metal"); }
    }
    poly(g, side ? [[11, 17], [20, 17], [20, 26], [11, 26]] : [[9, 17], [22, 17], [21, 26], [10, 26]], "torso", p.armor, c.armorMat ?? "cloth");
  }
  if (c.lamellar) for (let y = 18; y <= 25; y += 1) for (let x = 9; x <= 22; x += 1) { const q = g[y + OY][x + OX]; if (q?.key === "torso" && (y % 2 === 0 ? x % 3 === 0 : (x + 1) % 3 === 0)) g[y + OY][x + OX] = { ...q, key: "lam", col: p.lam, mat: "lam" }; }
  if (p.chest && !UP()) poly(g, side ? [[17, 18], [20, 18], [19, 22]] : [[13, 18], [18, 18], [16, 22]], "chest", p.chest, "gem");
  rect(g, side ? 11 : 10, 23, side ? 20 : 21, 24, "belt", p.belt, "leather"); if (!UP()) rect(g, side ? 18 : 15, 23, side ? 19 : 16, 24, "buckle", p.buckle ?? "#f5c542", "metal");
  const [hdx, hdy] = V.hd;
  if (side) { rect(g, 15, 18, 17, 24, "armR", p.sleeve ?? p.armor, c.armorMat ?? "cloth"); if (hdx > 0) rect(g, 17, 23, 16 + hdx, 24, "armR", p.sleeve ?? p.armor, c.armorMat ?? "cloth"); if (c.pauldron) ell(g, 16, 18, 3.2, 2.5, "pauldR", p.pauldron, "metal"); ell(g, 16.5 + hdx, 25.5 + hdy, 1.8, 1.6, "handR", p.skin, "skin"); }
  else {
    rect(g, 6, 18, 8, 24, "armL", p.sleeve ?? p.armor, c.armorMat ?? "cloth"); rect(g, 23, 18, 25, 24 + Math.max(0, hdy), "armR", p.sleeve ?? p.armor, c.armorMat ?? "cloth");
    if (c.pauldron) { ell(g, 7.5, 18, 3.4, 2.6, "pauldL", p.pauldron, "metal"); ell(g, 24.5, 18, 3.4, 2.6, "pauldR", p.pauldron, "metal"); if (p.spike) { line(g, 5, 16, 3, 13, "spike", p.spike, "metal"); line(g, 26, 16, 28, 13, "spike", p.spike, "metal"); } }
    ell(g, 7.5, 25.5, 1.8, 1.6, "handL", p.skin, "skin"); ell(g, 24.5 + hdx, 25.5 + hdy, 1.8, 1.6, "handR", p.skin, "skin");
  }
  if (c.scarf) { rect(g, side ? 11 : 10, 16, side ? 20 : 21, 17, "scarf", p.scarf, "cloth"); const sw = V.leg ? 1 : 0; poly(g, [[9, 16], [11, 18], [3, 22 + sw], [-3, 20 + sw], [-6, 23 + sw], [-1, 17]], "scarfT", p.scarf, "cloth"); }
}
// ── 머리 · 얼굴 ──
const CHEEK = (p) => toHex(mix(hx(p.skin), hx("#e8705a"), 0.35));
function face(g, c) {
  const p = c.pal, side = SIDE(), up = UP();
  ell(g, 16, 10.5, 8.2, 7.6, "hair", p.hair, "hair");
  if (c.hairTop === "spiky") for (const [x0, h] of [[9, 5], [12, 7], [16, 8], [20, 7], [23, 5]]) poly(g, [[x0 - 2, 5], [x0 + 2, 5], [x0 + (x0 < 16 ? -2 : x0 > 16 ? 2 : 0), 5 - h]], "hair", p.hair, "hair");
  if (c.hairTop === "ahoge") { line(g, 16, 3, 18, -1, "hair", p.hair, "hair"); line(g, 18, -1, 20, 0, "hair", p.hair, "hair"); }
  if (up) { if (c.elfEars) { poly(g, [[8, 11], [3, 8], [8, 14]], "ear", p.skin, "skin"); poly(g, [[24, 11], [29, 8], [24, 14]], "ear", p.skin, "skin"); } return; }
  const fx = side ? 18.6 : 16, frx = side ? 5.4 : 6.3;
  ell(g, fx, 12.6, frx, 4.7, "face", p.skin, "skin", (x, y) => y >= 9 && (!side || x >= 13));
  for (let x = side ? 14 : 8; x <= 23; x += 1) { const tip = 9 + ((x * 5) % 3 === 0 ? 1 : 0) + (c.bangs === "long" && x % 4 === 1 ? 1 : 0); for (let y = 4; y <= tip; y += 1) if (inEll(x, y, 16, 10.5, 8.2, 7.6)) dot(g, x, y, "hair", p.hair, "hair"); }
  if (side) { ell(g, 13.5, 12, 1.3, 1.6, "ear", p.skin, "skin"); if (c.elfEars) poly(g, [[13, 11], [8, 8], [13, 14]], "ear", p.skin, "skin"); }
  else if (c.elfEars) { poly(g, [[8, 11], [3, 8], [8, 14]], "ear", p.skin, "skin"); poly(g, [[24, 11], [29, 8], [24, 14]], "ear", p.skin, "skin"); }
  const E = p.eye ?? "#3fa7ff", er = ramp(E), hi = `#${er.h.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
  for (const ex of side ? [19] : [11, 18]) {
    const w = side ? 1 : 2;
    rect(g, ex, 10, ex + w, 10, "lash", "#1b1325", "flat"); rect(g, ex, 11, ex + w, 11, "iris", hi, "flat"); rect(g, ex, 12, ex + w, 12, "iris2", E, "flat");
    dot(g, ex + (side ? 1 : ex < 16 ? 2 : 0), 11, "eyeh", "#ffffff");
    if (c.glowEyes) { dot(g, ex - 1, 11, "eglow", E, "glow"); dot(g, ex + w + 1, 11, "eglow", E, "glow"); }
  }
  if (side) { dot(g, 20, 13, "cheek", CHEEK(p)); dot(g, 22, 14, "mouth", "#a5463a"); }
  else { dot(g, 10, 13, "cheek", CHEEK(p)); dot(g, 21, 13, "cheek", CHEEK(p)); dot(g, 15, 14, "mouth", "#a5463a"); dot(g, 16, 14, "mouth", "#a5463a"); }
}
function head(g, c) {
  const p = c.pal, M = p.metal ?? "#a9b4c4", side = SIDE(), up = UP();
  switch (c.head) {
    case "helm": ell(g, 16, 10.5, 8.6, 8.2, "helm", M, "metal"); if (!up) { rect(g, side ? 15 : 9, 11, 22, 12, "visor", "#0d0816", "flat"); for (const x of side ? [19, 20] : [12, 13, 18, 19]) dot(g, x, 11, "vglow", p.visorGlow ?? "#7ee0ff", "glow"); } rect(g, 15, 3, 16, 16, "ridge", p.ridge ?? M, "metal"); if (c.halo) ell(g, 16, -1, 6, 1.4, "halo", "#fff3a0", "glow", (x, y) => !inEll(x, y, 16, -1, 4.6, 0.6)); if (p.plume) poly(g, side ? mx([[14, 3], [18, 3], [24, -6], [26, -3], [20, 4]]) : [[14, 3], [18, 3], [24, -6], [26, -3], [20, 4]], "plume", p.plume, "cloth"); break;
    case "conical": poly(g, [[16, -2], [24, 8], [8, 8]], "helm", M, "metal"); rect(g, 7, 7, 25, 9, "band", p.fur, "fur"); if (!up) dot(g, side ? 19 : 16, 5, "gem", p.gem ?? "#e2384f", "gem"); if (p.plume) poly(g, [[15, -2], [17, -2], [9, -6], [2, -4], [-4, 2], [3, -2], [10, -3]], "plume", p.plume, "cloth"); break;
    case "furhat": ell(g, 16, 6.5, 10, 5.4, "hat", p.fur, "fur", (x, y) => y <= 9); rect(g, 6, 8, 26, 9, "band", p.furBand ?? p.fur, "metal"); if (p.feather) { thick(g, 23, 6, 27, -3, "feather", p.feather, "cloth"); dot(g, 28, -4, "feather", p.feather); } break;
    case "kabuto": ell(g, 16, 8, 8.4, 6.2, "helm", M, "metal", (x, y) => y <= 8); rect(g, 3, 8, 28, 9, "brim", p.brim ?? M, "metal"); thick(g, 13, 3, 7, -6, "crest", "#f5c542", "metal"); thick(g, 18, 3, 24, -6, "crest", "#f5c542", "metal"); if (!up) ell(g, side ? 19 : 16, 4.5, 1.6, 1.6, "gem", p.gem ?? "#e2384f", "gem"); break;
    case "wolf": { const d = side ? 4 : 0; ell(g, 16, 8.5, 9.6, 7, "mask", p.mask, "fur", (x, y) => y <= 10); poly(g, [[7, 6], [6, -5], [12, 2]], "ear", p.mask, "fur"); poly(g, [[25, 6], [26, -5], [20, 2]], "ear", p.mask, "fur"); if (!up) { poly(g, [[8, 4], [7, -2], [10, 2]], "earin", "#f0a0a8", "skin"); poly(g, [[24, 4], [25, -2], [22, 2]], "earin", "#f0a0a8", "skin"); poly(g, [[12 + d, 8], [20 + d, 8], [18 + d, 11], [14 + d, 11]], "snout", p.mask2 ?? "#e8e1d2", "fur"); rect(g, 15 + d, 8, 16 + d, 8, "nose", "#1b1325", "flat"); for (const x of side ? [20, 21] : [10, 11, 20, 21]) dot(g, x, 6, "mEye", p.eye ?? "#ffd84a", "glow"); } break; }
    case "crown": poly(g, [[8, 6], [8, -2], [11, 2], [13, -4], [16, 1], [19, -4], [21, 2], [24, -2], [24, 6]], "crown", "#f5c542", "metal"); ell(g, 16, 3, 1.7, 1.7, "gem", "#e2384f", "gem"); dot(g, 11, 4, "gem2", "#3fa7ff", "gem"); dot(g, 21, 4, "gem2", "#3fa7ff", "gem"); break;
    case "horned": ell(g, 16, 9, 8.6, 6.6, "helm", M, "metal", (x, y) => y <= 9); rect(g, 8, 8, 24, 9, "band", p.band ?? M, "metal"); poly(g, [[8, 7], [1, 3], [-3, -7], [3, -1], [9, 3]], "horn", "#f3e6c4", "bone"); poly(g, [[24, 7], [31, 3], [35, -7], [29, -1], [23, 3]], "horn", "#f3e6c4", "bone"); break;
    case "wizard": poly(g, [[13, -9], [24, 8], [8, 8]], "hat", p.hat, "cloth"); poly(g, [[13, -9], [8, -10], [7, -7]], "hat", p.hat, "cloth"); rect(g, 4, 7, 28, 9, "brim", p.hat, "cloth"); rect(g, 9, 5, 23, 6, "hband", p.hband ?? "#f5c542", "metal"); for (const [x, y] of [[15, 0], [18, 3], [12, 3]]) dot(g, x, y, "star", p.star ?? "#fff3a0", "glow"); break;
    case "turban": ell(g, 16, 6, 9.4, 5.4, "turban", p.turban, "cloth", (x, y) => y <= 9); for (let y = 2; y <= 9; y += 2) line(g, 7, y + 1, 25, y - 1, "wrap", p.turbanS ?? p.turban, "cloth"); if (!up) ell(g, side ? 20 : 16, 5.5, 1.8, 1.8, "gem", p.gem ?? "#2aa198", "gem"); if (p.plume) poly(g, [[16, 3], [14, -6], [19, -3]], "plume", p.plume, "cloth"); break;
    case "headdress": rect(g, 7, 6, 25, 8, "band", p.band, "metal"); for (const x of [8, 11, 14, 18, 21, 24]) { dot(g, x, 9, "bead", "#f5c542", "metal"); dot(g, x, 10, "bead", "#e2384f", "gem"); } poly(g, [[12, 6], [16, -5], [20, 6]], "crest", "#f5c542", "metal"); ell(g, 16, 2.5, 1.6, 1.8, "gem", p.gem ?? "#7ee0ff", "gem"); break;
    case "goggles": rect(g, 7, 6, 25, 7, "strap", "#5a3a22", "leather"); if (!up) for (const x of side ? [19] : [11, 19]) { ell(g, x + 1, 6.5, 2.6, 2.2, "goggle", "#c79a3a", "metal"); ell(g, x + 1, 6.5, 1.5, 1.2, "lens", "#7ee0ff", "gem"); } break;
    case "catHood": ell(g, 16, 10.5, 9.2, 8.6, "hood", p.hood, "cloth", (x, y) => up || !inEll(x, y, side ? 18.6 : 16, 13, side ? 5.4 : 6.2, 5) || y < 9); poly(g, [[7, 6], [7, -4], [13, 3]], "ear", p.hood, "cloth"); poly(g, [[25, 6], [25, -4], [19, 3]], "ear", p.hood, "cloth"); if (!up) { poly(g, [[8, 3], [8, -1], [11, 3]], "earin", "#f0a0a8", "skin"); poly(g, [[24, 3], [24, -1], [21, 3]], "earin", "#f0a0a8", "skin"); } break;
    case "halo": ell(g, 16, -1, 6.4, 1.6, "halo", "#fff3a0", "glow", (x, y) => !inEll(x, y, 16, -1, 4.6, 0.6)); break;
    default: break;
  }
  if (c.beard && !up) { const d = side ? 2.5 : 0; poly(g, [[9 + d, 13], [23 + d, 13], [22 + d, 20], [19 + d, 25], [16 + d, 27], [13 + d, 25], [10 + d, 20]], "beard", p.beard, "hair", (x, y) => y > 13 && (!side || x >= 13)); }
}
function off(g, c) {
  const p = c.pal;
  switch (c.off) {
    case "shield": poly(g, [[0, 16], [11, 16], [11, 25], [5.5, 32], [0, 25]], "shield", p.shield, "metal"); poly(g, [[2, 18], [9, 18], [9, 24], [5.5, 29], [2, 24]], "emblem", p.emblem ?? "#f5c542", "metal"); ell(g, 5.5, 22, 1.6, 1.6, "egem", p.egem ?? "#7ee0ff", "gem"); break;
    case "tower": rect(g, -2, 13, 10, 31, "shield", p.shield, "metal"); rect(g, 0, 15, 8, 29, "emblem", p.emblem ?? "#f5c542", "metal"); rect(g, 2, 17, 6, 27, "shield2", p.shield, "metal"); rect(g, 3, 21, 5, 22, "cross", "#fff3a0", "glow"); break;
    case "eagle": ell(g, 4, 13, 3.6, 3.2, "eagle", p.eagle ?? "#7a5536", "fur"); poly(g, [[3, 12], [-8, 3], [-6, 9], [-9, 12], [-4, 14]], "ewing", p.eagle ?? "#7a5536", "fur"); poly(g, [[6, 11], [10, 2], [12, 7], [9, 11]], "ewing2", p.eagle ?? "#7a5536", "fur"); ell(g, 3, 9.6, 2.2, 2, "ehead", "#f3efe3", "fur"); dot(g, 1, 10, "beak", "#f5c542"); dot(g, 3, 9, "eeye", "#1b1325"); break;
    case "pack": rect(g, -3, 12, 8, 27, "pack", p.pack ?? "#a07a4a", "leather"); rect(g, -2, 10, 7, 12, "roll", "#c0392b", "cloth"); rect(g, -3, 18, 8, 18, "strap", "#5a3a22", "leather"); dot(g, 2, 21, "coin", "#f5c542", "metal"); dot(g, 4, 23, "coin", "#f5c542", "metal"); break;
    case "book": rect(g, -1, 12, 6, 18, "book", p.book ?? "#6d3fb5", "leather"); rect(g, 0, 13, 5, 17, "page", "#f3efe3", "cloth"); line(g, 2, 13, 2, 17, "spine", "#c8c0aa"); for (const [x, y] of [[-3, 9], [7, 8], [1, 7]]) dot(g, x, y, "rune", p.rune ?? "#ff9cf0", "glow"); break;
    default: break;
  }
}
// ── 명암 · 외곽선 · 테두리 빛 · 오라 ──
function shade(g, c) {
  const out = Array.from({ length: N }, () => Array(N).fill(null));
  const same = (x, y, k) => x >= 0 && y >= 0 && x < N && y < N && g[y][x]?.key === k;
  for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) {
    const q = g[y][x]; if (!q) continue;
    const r = ramp(q.col);
    if (q.mat === "flat") { out[y][x] = [...r.b, 255]; continue; }
    if (q.mat === "glow") { out[y][x] = [...r.w, 255]; continue; }
    let L = 0;
    if (!same(x, y - 1, q.key)) L += 1; if (!same(x - 1, y, q.key)) L += 0.5;
    if (!same(x, y + 1, q.key)) L -= 1; if (!same(x + 1, y, q.key)) L -= 0.5;
    let col = L >= 1 ? r.h : L <= -1 ? r.s : r.b;
    if (L <= -1.4) col = mix(r.s, r.d, 0.4);
    if (q.mat === "metal" || q.mat === "gem") { if (L >= 1.3) col = r.w; else if (L >= 0.5) col = r.h; }
    if (q.mat === "gem" && L > -1 && L < 1) col = mix(r.b, r.w, 0.2);
    if ((q.mat === "fur" || q.mat === "hair") && (x * 7 + y * 3) % 5 === 0) col = L >= 0 ? r.h : r.s;
    if (q.mat === "hair" && (x + y * 2) % 7 === 0 && L >= 0) col = r.w;
    if (q.mat === "lam") col = r.s;
    out[y][x] = [...col, 255];
  }
  const rim = c.rim ? hx(c.rim) : null;
  if (rim) for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) { const q = g[y][x]; if (!q || q.mat === "flat" || q.mat === "glow") continue; if (!g[y][x + 1] || !g[y - 1]?.[x]) out[y][x] = [...mix(out[y][x].slice(0, 3), rim, 0.5), 255]; }
  const res = out.map((row) => row.slice());
  for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) {
    if (out[y][x]) continue;
    const nb = [[0, -1], [0, 1], [-1, 0], [1, 0]].map(([dx, dy]) => g[y + dy]?.[x + dx]).filter(Boolean);
    if (!nb.length) continue;
    const glow = nb.find((q) => q.mat === "glow");
    if (glow) { res[y][x] = [...ramp(glow.col).h, 150]; continue; }
    res[y][x] = [...OL, 255];
  }
  for (let y = 1; y < N; y += 1) for (let x = 0; x < N; x += 1) { const q = g[y][x], up = g[y - 1][x]; if (q && up && up.key !== q.key && q.mat !== "flat" && q.mat !== "glow" && up.mat !== "flat" && up.mat !== "glow" && !["lam", "iris", "iris2", "eyeh", "lash"].includes(q.key)) res[y][x] = [...mix(res[y][x].slice(0, 3), DEEP, 0.26), 255]; }
  return res;
}
// ── 한 칸 ──
// dir: down · side · up / kind: idle · walk · attack · hurt. 무기 · 칼날 궤적 · 오라는 그리지 않는다 — 탑뷰가 장비 무기와 skillFx 로 그린다(2026-12-11 ICON 세션 요청)
const HAND_POSE = { down: { wind: [0, -3], strike: [0, 2] }, up: { wind: [0, -3], strike: [0, -2] }, side: { wind: [-2, -3], strike: [4, 0] } };
function frame(c, dir, kind, i) {
  V.dir = dir; V.leg = kind === "walk" ? [1, 0, -1, 0][i] : 0;
  V.act = kind === "attack" ? ["wind", "strike", "recover"][i] : null;
  V.hd = (V.act && HAND_POSE[dir][V.act]) || [0, 0];
  const g = canvas();
  const side = dir === "side", up = dir === "up";
  if (up) { body(g, c); face(g, c); head(g, c); back(g, c); }
  else { back(g, c); if (side) off(g, c); body(g, c); face(g, c); head(g, c); if (!side) off(g, c); }
  let pxs = shade(g, c);
  let hx0 = Math.floor((side ? 16.5 : 24.5) + V.hd[0]) + OX, hy0 = Math.floor(25.5 + V.hd[1]) + OY;
  // 숨쉬기 · 걷기 들썩 — 허리 위가 1px 내려앉는다
  const bob = (kind === "idle" && i === 1) || (kind === "walk" && (i === 1 || i === 3)) || V.act === "strike";
  if (bob) { pxs = [Array(N).fill(null), ...pxs.slice(0, OY + 23), ...pxs.slice(OY + 24)]; if (hy0 < OY + 23) hy0 += 1; }
  if (up) { pxs = pxs.map((r) => r.slice().reverse()); hx0 = N - 1 - hx0; }   // 뒷모습 — 손이 반대쪽
  if (kind === "hurt") { pxs = pxs.map((r) => [null, ...r.slice(0, N - 1)].map((q) => (q ? [...mix(q.slice(0, 3), WHITE, 0.6), q[3]] : q))); hx0 += 1; }
  return { px: pxs, hand: [hx0, hy0] };
}
const skin = "#f6c9a4", tan = "#d0936a";
const P = (o) => ({ skin, ...o });
const HEROES = [
  { id: "h1", name: "초원 칸 기사", role: "대검 · 균형", head: "conical", lamellar: true, cape: true, pauldron: true, scarf: true, weapon: "greatsword", rim: "#ffcf6a", aura: "#ffcf4a", pal: P({ hair: "#2b1d14", eye: "#e2384f", metal: "#b9c6d8", plume: "#e8402f", fur: "#8b5a35", gem: "#3fa7ff", armor: "#3f69b0", lam: "#2a4a84", pauldron: "#d8e0ec", belt: "#6b3b22", legs: "#2b2f45", boots: "#4a2c1d", bootTrim: "#f5c542", cape: "#d6352a", scarf: "#e8402f", rune: "#ffe27a" }) },
  { id: "h2", name: "은빛 성기사", role: "검 · 방패", head: "helm", halo: true, armorMat: "metal", cape: true, pauldron: true, wings: "angel", weapon: "sword", off: "shield", rim: "#fff3a0", aura: "#fff0a0", pal: P({ hair: "#2b1d14", metal: "#e6ecf5", ridge: "#f5c542", visorGlow: "#7ee0ff", plume: "#4f8cff", armor: "#d4dceb", pauldron: "#f5c542", belt: "#6b4a2b", legs: "#8590a6", boots: "#4b5263", bootTrim: "#f5c542", cape: "#2f6fd6", shield: "#e6ecf5", emblem: "#2f6fd6", rune: "#bfefff" }) },
  { id: "h3", name: "바람 궁기병", role: "활 · 원거리", head: "furhat", hairBack: "pony", bangs: "long", lamellar: true, scarf: true, weapon: "bow", rim: "#b8ff9a", pal: P({ hair: "#36c48a", eye: "#36c48a", fur: "#a8703f", furBand: "#f5c542", feather: "#f3efe3", armor: "#2f8a5a", lam: "#1f6644", belt: "#f5c542", legs: "#4a3a2a", boots: "#3d2a1c", scarf: "#f5e6b8", wood: "#6b3f1f", rune: "#9cff7a" }) },
  { id: "h4", name: "늑대 투구 전사", role: "언월도 · 돌격", head: "wolf", tail: "wolf", pauldron: true, weapon: "glaive", rim: "#9fd0ff", pal: P({ hair: "#2b1d14", eye: "#ffd84a", mask: "#6f7c96", mask2: "#dfe4ee", tail: "#6f7c96", armor: "#5a3a2a", pauldron: "#6f7c96", spike: "#e8e1d2", belt: "#2b1d14", legs: "#3a2e28", boots: "#22191a", pennant: "#d6352a", rune: "#ffd84a" }) },
  { id: "h5", name: "황금 칸", role: "대검 · 왕", head: "crown", hairBack: "long", cape: true, lamellar: true, pauldron: true, weapon: "greatsword", rim: "#ffe27a", aura: "#ffd84a", pal: P({ hair: "#1b1325", eye: "#ffb020", armor: "#f0c33a", lam: "#c08f1e", pauldron: "#fff0a8", chest: "#e2384f", belt: "#7a2a2a", legs: "#4a2f7a", boots: "#2f1d52", bootTrim: "#f5c542", cape: "#7a3fd0", blade: "#fff6cf", rune: "#ffb020", gem: "#3fa7ff" }) },
  { id: "h6", name: "붉은 장군", role: "도끼 · 힘", head: "horned", hairBack: "long", cape: true, pauldron: true, weapon: "axe", rim: "#ff8a4a", aura: "#ff5a2a", pal: P({ hair: "#e8402f", eye: "#ff8a2a", metal: "#3a2a30", band: "#f5c542", armor: "#a8322a", pauldron: "#2b2228", spike: "#f3e6c4", belt: "#1b1325", legs: "#2b2228", boots: "#1b1325", cape: "#1b1325", rune: "#ff7a3a" }) },
  { id: "h7", name: "초원 무녀", role: "지팡이 · 회복", head: "headdress", hairBack: "twin", robe: true, elfEars: true, weapon: "staff", rim: "#9ff7ff", aura: "#7ee0ff", pal: P({ hair: "#f3f6ff", eye: "#2aa198", band: "#2aa198", armor: "#e9fbf8", trim: "#2aa198", belt: "#2aa198", boots: "#6b4a2b", orb: "#7ee0ff", ring: "#f5c542" }) },
  { id: "h8", name: "흑철 기사", role: "창 · 방어", head: "helm", armorMat: "metal", pauldron: true, wings: "bat", weapon: "glaive", off: "shield", rim: "#c070ff", aura: "#9a4aff", pal: P({ hair: "#1b1325", metal: "#3a3f52", ridge: "#e2384f", visorGlow: "#ff3a5a", armor: "#3a3f52", pauldron: "#4a5068", spike: "#c0c6d0", chest: "#ff3a5a", belt: "#2b1d14", legs: "#22252f", boots: "#15171e", shield: "#2b2f3a", emblem: "#ff3a5a", egem: "#ff3a5a", wing: "#3a1e4a", rune: "#ff3a5a", pennant: "#5a1e6a" }) },
  { id: "h9", name: "매 사냥꾼", role: "쌍단검 · 치명", head: "furhat", hairTop: "ahoge", off: "eagle", scarf: true, weapon: "daggers", rim: "#ffe6a8", pal: P({ hair: "#7a4a2a", eye: "#7a5bd8", fur: "#f6f1e6", furBand: "#3fa7ff", armor: "#2f6f9f", belt: "#f5c542", legs: "#3a3028", boots: "#2e2118", scarf: "#3fa7ff", eagle: "#8a5a35" }) },
  { id: "h10", name: "번개 창기병", role: "창 · 속도", head: "kabuto", hairTop: "spiky", lamellar: true, pauldron: true, scarf: true, weapon: "lance", rim: "#9fe8ff", aura: "#5ac8ff", pal: P({ hair: "#4aa8ff", eye: "#5ac8ff", metal: "#2a5aae", brim: "#173a7a", gem: "#ffd84a", armor: "#3a6fc4", lam: "#26508f", pauldron: "#c9d8f0", belt: "#f5c542", legs: "#232842", boots: "#161a2a", scarf: "#ffd84a", pennant: "#3a6fc4", shaft: "#c9d8f0", rune: "#9fe8ff" }) },
];
const ALLIES = [
  { id: "a1", name: "견습 궁수", tier: "N", head: "turban", weapon: "bow", pal: P({ hair: "#6b3f1f", eye: "#4f8a4a", turban: "#4f8a4a", turbanS: "#3f7a3a", armor: "#9a7a4a", belt: "#3d2a1c", legs: "#5a4632", boots: "#3d2a1c" }) },
  { id: "a2", name: "탑방패병", tier: "R", head: "kabuto", weapon: "dagger", off: "tower", pal: P({ hair: "#2b1d14", eye: "#3fa7ff", metal: "#a9b6c8", armor: "#7f8a9c", belt: "#6b4a2b", legs: "#4b5263", boots: "#33384a", shield: "#b8443a", emblem: "#f5c542" }) },
  { id: "a3", name: "치유 승려", tier: "R", head: "halo", robe: true, weapon: "staff", pal: P({ hair: "#efcfa8", eye: "#5aa05a", armor: "#f6f1e3", trim: "#e0b43a", belt: "#e0b43a", boots: "#8a6a3f", orb: "#8cf07a", ring: "#8cf07a" }) },
  { id: "a4", name: "불꽃 대장장이", tier: "SR", head: "goggles", hairTop: "spiky", weapon: "hammer", rim: "#ffb347", pal: P({ skin: tan, hair: "#e8702f", eye: "#ff8a2a", armor: "#7a4a2a", apron: "#4a2a1a", belt: "#2b1d14", legs: "#3a2e28", boots: "#22191a", metalHead: "#6f7888" }) },
  { id: "a5", name: "고양이 정찰병", tier: "SR", head: "catHood", tail: "fox", scarf: true, weapon: "dagger", rim: "#c8ff9a", pal: P({ hair: "#2b1d14", eye: "#9cff7a", hood: "#3a5a3a", tail: "#3a5a3a", armor: "#2f4a2f", belt: "#7a5536", legs: "#2b2f25", boots: "#1e2118", scarf: "#e8402f" }) },
  { id: "a6", name: "별빛 마법사", tier: "SSR", head: "wizard", hairBack: "long", robe: true, off: "book", weapon: "staff", rim: "#ff9cf0", aura: "#c070ff", pal: P({ hair: "#ff9cf0", eye: "#c070ff", hat: "#5a2fa8", hband: "#f5c542", star: "#fff3a0", armor: "#6d3fc4", trim: "#f5c542", belt: "#f5c542", boots: "#2f1d52", orb: "#ff6bd0", ring: "#fff3a0", book: "#2f1d52", rune: "#ff9cf0" }) },
  { id: "a7", name: "초원 창병", tier: "N", head: "conical", lamellar: true, weapon: "spear", pal: P({ hair: "#2b1d14", eye: "#7a5536", metal: "#8a8f99", fur: "#6a4024", armor: "#9a6b3f", lam: "#73502e", belt: "#3d2a1c", legs: "#5a4632", boots: "#3d2a1c" }) },
  { id: "a8", name: "떠돌이 상인", tier: "R", head: "turban", robe: true, off: "pack", pal: P({ hair: "#2b1d14", eye: "#2aa198", turban: "#f0c04a", turbanS: "#d8a83a", gem: "#2aa198", plume: "#e2384f", armor: "#e07a3a", trim: "#f0c04a", belt: "#6b3b22", boots: "#6b4a2b" }) },
  { id: "a9", name: "매 조련사 소녀", tier: "SSR", head: "furhat", hairBack: "twin", robe: true, off: "eagle", weapon: "bow", rim: "#ffcf6a", aura: "#ff7a5a", pal: P({ hair: "#2b1d14", eye: "#e2384f", fur: "#f6f1e6", furBand: "#e2384f", feather: "#ffd84a", armor: "#c8302a", trim: "#f5c542", belt: "#f5c542", boots: "#4a2c1d", eagle: "#6b4a2b", rune: "#ffd84a" }) },
  { id: "a10", name: "하늘 현자", tier: "UR", head: "wizard", robe: true, beard: true, glowEyes: true, wings: "angel", weapon: "staff", rim: "#9fe8ff", aura: "#7ee0ff", pal: P({ hair: "#e8ecf5", eye: "#7ee0ff", hat: "#2f4a8a", hband: "#7ee0ff", star: "#ffffff", beard: "#f4f6ff", armor: "#3a5aa8", trim: "#f5c542", belt: "#f5c542", boots: "#1f2f5a", orb: "#bff4ff", ring: "#f5c542", wing: "#dff6ff" }) },
];

// 주인공 시안 → 게임 캐릭터(anim.ts CHARACTER_SKINS) 짝. 없는 캐릭터(obsidian · ember)는 지금 시트를 그대로 쓴다
const HERO_SKIN = { h1: "default", h2: "azure", h3: "jade", h4: "frost", h5: "dawn", h6: "crimson", h7: "rose", h8: "shadow", h9: "fox", h10: "storm" };
const ALLY_KEY = { a1: "archer", a2: "tower", a3: "monk", a4: "smith", a5: "scout", a6: "mage", a7: "spear", a8: "merchant", a9: "falconer", a10: "sage" };
// 시트 = 탑뷰 "char" 배치(열 = 아래 · 위 · 왼 · 오른, 줄 0~3 걷기 · 줄 4 공격)에 줄을 더 붙인다 — 지금 그리는 코드가 그대로 읽는다
const DIRS = ["down", "up", "left", "right"];
// 줄: 걷기 4(0~3) → 공격 3(4~6: 들기 · 내려치기 · 거두기) → 대기 2(7~8) → 맞음 1(9)
const ROWS3 = [["walk", 0], ["walk", 1], ["walk", 2], ["walk", 3], ["attack", 0], ["attack", 1], ["attack", 2], ["idle", 0], ["idle", 1], ["hurt", 0]];
async function charSheet(c, name) {
  const W = N * DIRS.length, H = N * ROWS3.length, buf = Buffer.alloc(W * H * 4);
  const hand = Object.fromEntries(DIRS.map((d) => [d, []]));
  ROWS3.forEach(([kind, i], r) => DIRS.forEach((d, k) => {
    let { px, hand: h } = frame(c, d === "left" || d === "right" ? "side" : d, kind, i);
    if (d === "left") { px = px.map((rr) => rr.slice().reverse()); h = [N - 1 - h[0], h[1]]; }
    hand[d].push(h);
    px.forEach((ln, y) => ln.forEach((q, x) => { if (!q) return; const o = ((r * N + y) * W + k * N + x) * 4; buf[o] = q[0]; buf[o + 1] = q[1]; buf[o + 2] = q[2]; buf[o + 3] = q[3] ?? 255; }));
  }));
  await sharp(buf, { raw: { width: W, height: H, channels: 4 } }).png({ compressionLevel: 9 }).toFile(join(OUT, name + ".png"));
  return { file: `chars3/${name}.png`, cw: N, ch: N, mode: "char", d: 2, rows: { walk: [0, 4], attack: [4, 3], idle: [7, 2], hurt: [9, 1] }, weapon: c.weapon ?? null, hand, zones: ZONES, aura: c.aura ?? null, rim: c.rim ?? null };
}
// 몸 상자 칸(줄 범위, 칸 위에서 잰 px) — 큰 머리 꼬마라 머리가 위 1/3 보다 길다. 장비를 입힐 때 비율 대신 이 값을 쓴다
const ZONES = { head: [OY + 2, OY + 17], armor: [OY + 17, OY + 27], boots: [OY + 27, OY + 31] };
const index = { format: 2, note: "픽셀 기사 키우기 캐릭터 3판(scripts/retro/chars-v3.mjs). 칸 48px · 몸 32px · 발 = 칸 바닥 − 2 · 무기 없음(hand = 방향마다 10줄 손 점, 칸 안 px) · d = 권장 정수 배율 · 외곽선 #33190c", heroes: {}, allies: {}, names: {} };
for (const c of HEROES) { const key = HERO_SKIN[c.id]; index.heroes[key] = await charSheet(c, "h-" + key); index.names[key] = { name: c.name, role: c.role }; }
for (const c of ALLIES) { const key = ALLY_KEY[c.id]; index.allies[key] = await charSheet(c, "a-" + key); index.names[key] = { name: c.name, tier: c.tier }; }
writeFileSync(join(OUT, "index.json"), JSON.stringify(index, null, 1).replace(/\n/g, "\r\n") + "\r\n");
console.log(`주인공 ${HEROES.length} · 동료 ${ALLIES.length} → ${OUT}`);
