// 타격 이펙트 5판 = 빛 문법 (2026-12-10, 사용자: 참고 HTML 게임에서 "아이콘 이팩트 등등 차용할만한거 차용")
//   참고 게임은 이펙트를 더하기 섞기 + 블룸으로 그린다: 흰 심 + 색 번짐 + 납작한 충격 고리 + 지그재그 번개 + 띠 위 흰 심선.
//   여기 이펙트는 DOM 위 보통 알파 그림이라 같은 문법을 알파 4단으로 옮긴다: 흰 심 · 진한 색 띠 · 옅은 번짐 1~2단 · 바깥 1점 어두운 테.
//   그림과 코드는 직접 그렸다(참고 게임 코드 · 비트맵은 옮기지 않음). 색은 오락실 네온 팔레트.
//   다루는 id: impact-* · hit-* · burst-* · slash-* (같은 6칸 띠 · 같은 점 수 · 같은 파일 이름). proj · tier · debris 는 4판(fx-pixel.mjs) 그대로.
//   다시 굽기:  node scripts/retro/fx-glow.mjs --write    (public/skinpacks/retro/fx/<id>.webp 만 덮는다 — manifest 는 그대로)
//   미리 보기:  node scripts/retro/fx-glow.mjs --preview <out.png> [배경.webp]
import sharp from "sharp";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { FX_DOTS } from "./fx-pixel.mjs";

const K = 4, A = [0, 96, 176, 255];   // 점 4 CSS px · 알파 4단
const hex = (s) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
const INK = hex("#1c1238");   // 오락실 남색 — 밝은 풀밭 위에서도 빛이 읽히게 바깥 1점 테

// 속성별 [심(거의 흰), 밝은 색, 진한 색]
const PAL = {
  blade: ["#f4fbff", "#9fe2ff", "#3f6fb8"], fire: ["#fff2b8", "#ff8a2a", "#c0301c"], water: ["#e6fbff", "#45bfff", "#1f4fa8"],
  earth: ["#fff0c4", "#e0a246", "#7a4318"], wind: ["#e8fff2", "#44e6a6", "#1d7462"], light: ["#fffbe0", "#ffd23c", "#b0700e"],
  ice: ["#f2fdff", "#8ee6ff", "#2f74b4"], poison: ["#f2ffc8", "#a6ee3c", "#5a3a8a"], shadow: ["#f6e0ff", "#b45cff", "#3c1a72"],
  bolt: ["#fffbd0", "#ffe63c", "#41a0ff"], warcry: ["#fff0d8", "#ff9a3c", "#b0381c"], crit: ["#ffffff", "#ff5fa2", "#ffd23c"],
  crimson: ["#fff0f0", "#ff4f6a", "#9a1a3a"], default: ["#f4fbff", "#a8dcff", "#4a6ab0"], glacier: ["#f0fdff", "#7ee0ff", "#2a6aa8"],
  season: ["#fff6e0", "#ff8ac8", "#6ac83c"], solar: ["#fffbe0", "#ffcc33", "#ff6a2a"],
};

/** 칸 하나 — n×n 점, 칠한 순서대로 덮는다 */
class Cell {
  constructor(n) { this.n = n; this.c = new Array(n * n).fill(null); }
  put(x, y, col, lv) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= this.n || y >= this.n || lv <= 0) return; const i = y * this.n + x, o = this.c[i]; if (o && o.lv > lv && o.pri) return; this.c[i] = { col, lv }; }
  /** 밝은 칸 위에 옅은 칸이 덮이지 않게: 알파가 더 높으면 둔다 */
  add(x, y, col, lv) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= this.n || y >= this.n || lv <= 0) return; const i = y * this.n + x, o = this.c[i]; if (o && o.lv > lv) return; this.c[i] = { col, lv }; }
  each(f) { for (let y = 0; y < this.n; y += 1) for (let x = 0; x < this.n; x += 1) f(x + 0.5, y + 0.5, x, y); }
  disc(cx, cy, r, col, lv, sq = 1) { this.each((px, py, x, y) => { if (Math.hypot(px - cx, (py - cy) / sq) <= r) this.add(x, y, col, lv); }); }
  ring(cx, cy, r, w, col, lv, sq = 1) { this.each((px, py, x, y) => { if (Math.abs(Math.hypot(px - cx, (py - cy) / sq) - r) <= w / 2) this.add(x, y, col, lv); }); }
  line(x0, y0, x1, y1, col, lv) { const s = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1) * 2; for (let i = 0; i <= s; i += 1) this.add(x0 + (x1 - x0) * i / s - 0.5, y0 + (y1 - y0) * i / s - 0.5, col, lv); }
  /** 가운데가 굵은 띠(참고 게임 band 처럼): 두께 w0 → w1 */
  band(x0, y0, x1, y1, w0, w1, col, lv) { const L = Math.hypot(x1 - x0, y1 - y0) || 1; this.each((px, py, x, y) => { const t = Math.max(0, Math.min(1, ((px - x0) * (x1 - x0) + (py - y0) * (y1 - y0)) / (L * L))); const d = Math.hypot(px - (x0 + (x1 - x0) * t), py - (y0 + (y1 - y0) * t)); if (d <= (w0 + (w1 - w0) * t) / 2) this.add(x, y, col, lv); }); }
  /** 4갈래 별(흰 심의 반짝임) */
  star(cx, cy, len, core, tip, lv) { for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let i = 0; i <= len; i += 1) this.put(cx - 0.5 + dx * i, cy - 0.5 + dy * i, i > len * 0.6 ? tip : core, i > len * 0.6 ? Math.max(1, lv - 1) : lv); }
  /** 바깥 1점 어두운 테 — 가장 진한 칸(lv 3) 둘레에만 */
  rim(lv = 2) { const n = this.n, src = this.c.slice(); for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) { if (src[y * n + x]) continue; let near = false; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const o = src[(y + dy) * n + x + dx]; if (x + dx >= 0 && x + dx < n && y + dy >= 0 && y + dy < n && o && o.lv >= 3) near = true; } if (near) this.c[y * n + x] = { col: INK, lv }; } }
}

const rnd = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

function impact(cell, p, f, kind) {
  const n = cell.n, c = n / 2, [W, B, D] = p.map(hex), R = rnd(kind.length * 97 + 13);
  if (kind === "bolt") {   // 지그재그 번개가 위에서 내려꽂히고 고리가 퍼진다
    if (f <= 2) { let x = c + 3, y = 0; for (let i = 1; i <= 5; i += 1) { const nx = i === 5 ? c : c + (i % 2 ? 3 : -2) + (R() - 0.5) * 2, ny = (c * i) / 5; cell.band(x, y, nx, ny, 2, 2, B, f === 2 ? 1 : 2); cell.line(x, y, nx, ny, f === 2 ? B : W, 3); x = nx; y = ny; } }
    if (f <= 1) { cell.disc(c, c, 4 - f, B, 2); cell.disc(c, c, 2, W, 3); }
    if (f >= 1 && f <= 4) cell.ring(c, c, 2 + f * 1.9, f < 3 ? 1.4 : 1, f < 3 ? B : D, A.length - f > 1 ? 3 - (f >= 3 ? 1 : 0) : 1, 0.72);
    if (f >= 2) for (let i = 0; i < 5; i += 1) { const an = i * 1.3 + f, r = 3 + f * 1.4; cell.put(c + Math.cos(an) * r, c + Math.sin(an) * r * 0.8, i % 2 ? W : B, f >= 5 ? 1 : 2); }
    if (f <= 2) cell.rim(2);
    return;
  }
  if (kind === "warcry") {   // 두 겹 충격 고리(납작)
    if (f === 0) { cell.disc(c, c, 5.5, B, 2); cell.disc(c, c, 3.5, B, 3); cell.disc(c, c, 2, W, 3); }
    const r1 = 3 + f * 1.5, r2 = r1 - 3.2;
    if (f >= 1 && f <= 4) cell.ring(c, c, r1, f < 3 ? 1.8 : 1.2, f < 3 ? B : D, f < 3 ? 3 : 2, 0.78);
    if (f >= 2 && f <= 5) cell.ring(c, c, r2, 1.1, W, f < 4 ? 3 : 1, 0.78);
    if (f <= 2) cell.rim(2);
    return;
  }
  const crit = kind === "crit", arms = crit ? 9 : 7;
  if (f === 0) { cell.disc(c, c, crit ? 7 : 6, B, 1); cell.disc(c, c, crit ? 5 : 4, B, 3); cell.disc(c, c, 2.6, W, 3); cell.star(c, c, arms, W, B, 3); }
  if (f === 1) { cell.disc(c, c, 6.5, B, 1); cell.disc(c, c, 2.2, W, 3); cell.star(c, c, arms + 1, W, B, 3); cell.ring(c, c, 5.2, 1.3, B, 3, 0.8); if (crit) for (const [dx, dy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) for (let i = 2; i <= 4; i += 1) cell.put(c - 0.5 + dx * i, c - 0.5 + dy * i, W, 2); }
  if (f === 2) { cell.ring(c, c, 7, 1.4, B, 3, 0.8); cell.ring(c, c, 5.6, 1, W, 2, 0.8); }
  if (f === 3) cell.ring(c, c, 8.2, 1.2, B, 2, 0.8);
  if (f === 4) cell.ring(c, c, 9.2, 1, D, 1, 0.8);
  if (f >= 2) for (let i = 0; i < 6; i += 1) { const an = i * (Math.PI / 3) + 0.4, r = 4 + f * 1.5; cell.put(c + Math.cos(an) * r, c + Math.sin(an) * r, i % 2 ? W : B, f >= 4 ? 1 : 2); }
  if (kind === "ice" && f >= 1 && f <= 3) for (const an of [0.3, 2.1, 4.0]) cell.line(c, c, c + Math.cos(an) * (6 + f), c + Math.sin(an) * (6 + f), W, f === 3 ? 1 : 2);
  if (f <= 2) cell.rim(2);
}

function hit(cell, p, f) {   // 작은 불꽃: 흰 심이 반짝이고 알갱이가 오른쪽 위로 튄다
  const n = cell.n, c = n / 2, [W, B, D] = p.map(hex);
  if (f <= 1) { cell.disc(c - 2, c, 4.5 - f, B, f ? 2 : 3); cell.disc(c - 2, c, 2, W, 3); cell.star(c - 2, c, 5 + f, W, B, 3); }
  for (let i = 0; i < 7; i += 1) {
    const an = -0.9 + (i / 6) * 1.5, sp = 2.2 + (i % 3) * 0.8, r = 2 + f * sp, x = c - 2 + Math.cos(an) * r, y = c + Math.sin(an) * r + f * f * 0.25;
    if (f === 0 && i % 2) continue;
    const lv = f >= 4 ? 1 : f >= 3 ? 2 : 3; cell.put(x, y, i % 3 ? B : W, lv); if (f <= 2) cell.put(x - Math.cos(an), y - Math.sin(an), D, lv - 1);
  }
  if (f <= 2) cell.rim(2);
}

function burst(cell, p, f) {   // 고리가 이끈다(가운데는 CSS 마스크가 지운다): 납작 충격 고리 + 안쪽 흰 고리 + 빛살
  const n = cell.n, c = n / 2, [W, B, D] = p.map(hex), R = 4 + f * 2.1;
  if (f <= 4) { cell.ring(c, c, R, f < 2 ? 2.4 : 1.6, f < 3 ? B : D, f < 4 ? 3 : 2, 0.66); cell.ring(c, c, R - 1.8, 1, W, f < 3 ? 3 : 1, 0.66); }
  if (f <= 2) for (let i = 0; i < 10; i += 1) { const an = i * (Math.PI / 5) + 0.3, r0 = R + 1, r1 = R + 3 + (i % 2) * 2 - f; cell.line(c + Math.cos(an) * r0, c + Math.sin(an) * r0 * 0.8, c + Math.cos(an) * r1, c + Math.sin(an) * r1 * 0.8, i % 2 ? W : B, f === 2 ? 2 : 3); }
  if (f >= 3) for (let i = 0; i < 8; i += 1) { const an = i * (Math.PI / 4) + f, r = R + 1.5; cell.put(c + Math.cos(an) * r, c + Math.sin(an) * r * 0.7 - (f - 3) * 1.5, i % 2 ? W : B, f >= 5 ? 1 : 2); }
  if (f <= 3) cell.rim(2);
}

function slash(cell, p, f) {   // 띠 위 흰 심선 + 끝 번짐. 첫 칸에 이미 호의 70%, 둘째 칸에 다 그린다
  const n = cell.n, [W, B, D] = p.map(hex), pts = [];
  for (let i = 0; i <= 12; i += 1) { const t = i / 12, an = Math.PI * (1.0 + t * 0.5); pts.push([n * 0.84 + Math.cos(an) * n * 0.62, n * 0.86 + Math.sin(an) * n * 0.6]); }
  const upto = f === 0 ? 9 : 12, from = f >= 3 ? (f - 2) * 3 : 0, w = [3.4, 3.8, 3, 2.2, 1.6, 0][f], lv = f >= 4 ? 1 : f >= 3 ? 2 : 3;
  for (let i = from; i < upto; i += 1) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], s = Math.sin(Math.PI * (i + 0.5) / 12); if (w) cell.band(x0, y0, x1, y1, Math.max(1, w * s), Math.max(1, w * s), f >= 3 ? D : B, lv); if (f <= 3 && s > 0.35) cell.line(x0, y0, x1, y1, W, f >= 3 ? 2 : 3); }
  if (f <= 1) { const [x, y] = pts[upto]; cell.disc(x, y, 2.4, B, 2); cell.disc(x, y, 1.2, W, 3); }
  if (f >= 3) for (let i = 0; i < 4; i += 1) { const [x, y] = pts[2 + i * 3]; cell.put(x + (f - 2) * 1.2, y - (f - 2) * 1.4, i % 2 ? W : B, f >= 5 ? 1 : 2); }
  if (f <= 2) cell.rim(2);
}

export const fxGlowHas = (id) => /^(impact|hit|burst|slash)-/.test(id);
const palOf = (id) => PAL[id.split("-").slice(1).join("-")] ?? PAL.blade;

/** 띠 하나(6칸 · 칸 n 점 × 4) — sharp */
export async function fxGlowStrip(id) {
  const k = id.split("-")[0], kind = id.split("-").slice(1).join("-"), n = FX_DOTS[k] ?? 24, p = palOf(id), W = n * 6, buf = Buffer.alloc(W * n * 4);
  for (let f = 0; f < 6; f += 1) {
    const cell = new Cell(n);
    if (k === "impact") impact(cell, p, f, kind); else if (k === "hit") hit(cell, p, f); else if (k === "burst") burst(cell, p, f); else slash(cell, p, f);
    for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) { const v = cell.c[y * n + x]; if (!v) continue; const i = (y * W + f * n + x) * 4; buf[i] = v.col[0]; buf[i + 1] = v.col[1]; buf[i + 2] = v.col[2]; buf[i + 3] = A[v.lv]; }
  }
  return sharp(await sharp(buf, { raw: { width: W, height: n, channels: 4 } }).resize(W * K, n * K, { kernel: "nearest" }).png().toBuffer());
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const OUT = join(dirname(fileURLToPath(import.meta.url)), "../../public/skinpacks/retro");
  const ids = Object.keys(JSON.parse(readFileSync(join(OUT, "manifest.json"), "utf8")).effects).filter(fxGlowHas);
  if (process.argv.includes("--write")) { for (const id of ids) await (await fxGlowStrip(id)).webp({ lossless: true }).toFile(join(OUT, "fx/" + id + ".webp")); console.log("fx-glow: " + ids.length + " strips"); }
  const at = process.argv.indexOf("--preview");
  if (at > 0) {
    const bgFile = process.argv[at + 2], rows = [];
    for (const id of ids) {
      const png = await (await fxGlowStrip(id)).png().toBuffer(), m = await sharp(png).metadata();
      const bg = bgFile ? await sharp(bgFile).resize(m.width, m.height, { fit: "cover" }).png().toBuffer() : null;
      rows.push(await sharp(bg ?? { create: { width: m.width, height: m.height, channels: 4, background: "#16132b" } }).composite([{ input: png }]).png().toBuffer());
    }
    const metas = await Promise.all(rows.map((b) => sharp(b).metadata())), Wd = Math.max(...metas.map((m) => m.width)), H = metas.reduce((s, m) => s + m.height + 2, 0);
    let y = 0; const comp = rows.map((b, i) => { const o = { input: b, left: 0, top: y }; y += metas[i].height + 2; return o; });
    await sharp({ create: { width: Wd, height: H, channels: 4, background: "#ffffff" } }).composite(comp).png().toFile(process.argv[at + 1]);
    console.log("preview " + process.argv[at + 1]);
  }
}
