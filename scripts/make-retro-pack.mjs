#!/usr/bin/env node
// "레트로 도트" 스킨 팩 만들기 — 이 저장소의 기본 그림(비버 · 동료 · 몬스터 · 대장 · 이펙트 · 바닥)을 후처리만 해서
// 옛 2D 도트 게임 장르의 느낌을 낸다. 캐릭터 모습은 그대로, 바꾸는 것은 그리는 방식뿐:
//   · 해상도: 지금 도트 그림체(anim-px)의 절반 안팎 — 시트는 낮은 해상도 그대로 저장하고 게임이 최근접으로 키운다(manifest pixelated)
//   · 색: 시트마다 24색 제한 팔레트, 디더링 없음
//   · 1px 짙은 외곽선(칸 밖으로 넘지 않게 칸마다)
//   · 그림자 계단: 밝기를 밝은 면 · 기본 · 그림자 1단 · 그림자 2단으로 끊는다
//   · 바닥: 원래 바닥 그림에서 가장 흔한 땅 한 칸을 작은 타일로 줄여 반복(타일마다 밝기를 살짝 엇갈려 이음매가 보이게)
// 칸 배치(줄 · 칸 수 · 비율)는 게임 시트와 같다 — 게임은 시트 크기를 비율로만 읽어 낮은 해상도도 그대로 그린다.
// Blender · GPU 없이 sharp 만 쓴다.
//
//   node scripts/make-retro-pack.mjs
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const PUB = join(ROOT, "public");
const ID = "retro";
const OUT = join(PUB, "skinpacks", ID);
const OUTLINE = [24, 16, 31];   // 외곽선 — 짙은 보라 검정
const V_LEVELS = [0.24, 0.46, 0.7, 0.94];   // 그림자 2단 · 기본 · 밝은 면

// ── 픽셀 연산 ──
function rgb2hsv(r, g, b) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0;
  if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60 < 0 ? h * 60 + 360 : h * 60, mx ? d / mx : 0, mx / 255];
}
function hsv2rgb(h, s, v) {
  const c = v * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = v - c;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
}
const nearest = (v, levels) => levels.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a));

/** 밝기 계단 + 채도 살짝 — 불투명 픽셀만 */
function stepShade(buf, { alphaHard = true } = {}) {
  for (let i = 0; i < buf.length; i += 4) {
    const a = buf[i + 3];
    if (alphaHard) buf[i + 3] = a >= 128 ? 255 : 0;
    if (buf[i + 3] === 0) { buf[i] = buf[i + 1] = buf[i + 2] = 0; continue; }
    const [h, s, v] = rgb2hsv(buf[i], buf[i + 1], buf[i + 2]);
    const [r, g, b] = hsv2rgb(h, Math.min(1, s * 1.12), nearest(v, V_LEVELS));
    buf[i] = r; buf[i + 1] = g; buf[i + 2] = b;
  }
}
/** 이펙트 — 빛이라 외곽선 · 계단 대신 알파만 4단으로 끊는다 */
function stepAlpha(buf) {
  for (let i = 0; i < buf.length; i += 4) { const a = buf[i + 3]; buf[i + 3] = a < 40 ? 0 : a < 110 ? 96 : a < 190 ? 176 : 255; if (!buf[i + 3]) buf[i] = buf[i + 1] = buf[i + 2] = 0; }
}
/** 제한 팔레트(디더링 없음) — libimagequant 로 줄였다가 다시 raw 로 */
async function quantize(buf, w, h, colours) {
  const png = await sharp(buf, { raw: { width: w, height: h, channels: 4 } }).png({ palette: true, colours, dither: 0, effort: 10 }).toBuffer();
  const { data } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return Buffer.from(data);
}
/** 1px 외곽선 — 빈 칸 중 4방향 이웃이 불투명인 곳. 칸(cw × ch) 경계는 넘지 않는다 */
function outline(buf, w, h, cw, ch) {
  const src = Buffer.from(buf);
  const op = (x, y) => src[(y * w + x) * 4 + 3] >= 128;
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    if (op(x, y)) continue;
    const cx = Math.floor(x / cw), cy = Math.floor(y / ch);
    const same = (nx, ny) => nx >= 0 && ny >= 0 && nx < w && ny < h && Math.floor(nx / cw) === cx && Math.floor(ny / ch) === cy;
    if ((same(x - 1, y) && op(x - 1, y)) || (same(x + 1, y) && op(x + 1, y)) || (same(x, y - 1) && op(x, y - 1)) || (same(x, y + 1) && op(x, y + 1))) {
      const i = (y * w + x) * 4;
      buf[i] = OUTLINE[0]; buf[i + 1] = OUTLINE[1]; buf[i + 2] = OUTLINE[2]; buf[i + 3] = 255;
    }
  }
}

/** 시트 하나: cols × rows 칸, 칸 한 변을 block 원본 픽셀마다 한 점으로 */
async function sheet(from, to, { cols = 1, rows = 1, block, kind = "sprite", colours = 24 }) {
  const src = join(PUB, from);
  const { width: W, height: H } = await sharp(src).metadata();
  const cw = Math.max(1, Math.round(W / cols / block)), ch = Math.max(1, Math.round(H / rows / block));
  const w = cw * cols, h = ch * rows;
  let buf = Buffer.from(await sharp(src).ensureAlpha().resize(w, h, { fit: "fill", kernel: "cubic" }).raw().toBuffer());
  if (kind === "fx") stepAlpha(buf);
  else stepShade(buf, { alphaHard: kind !== "plain" });
  buf = await quantize(buf, w, h, colours);
  if (kind === "sprite") outline(buf, w, h, cw, ch);
  const dst = join(OUT, to);
  mkdirSync(dirname(dst), { recursive: true });
  await sharp(buf, { raw: { width: w, height: h, channels: 4 } }).webp({ lossless: true, effort: 6 }).toFile(dst);
  return to;
}

/** 바닥 — 원래 바닥에서 그림 전체 평균색에 가장 가까운 정사각형(곧 가장 흔한 땅)을 tile × tile 로 줄여 반복. 타일마다 밝기를 엇갈려 반복 칸이 보이게 */
async function groundTile(from, to, { block = 16, tile = 16 }) {
  const src = join(PUB, from);
  const { width: W, height: H } = await sharp(src).metadata();
  const side = Math.round(Math.min(W, H) * 0.3);
  // 후보 5 × 5 자리 중 평균색이 그림 평균에 가장 가까운 곳 — 가운데 길 · 돌 같은 드문 부분을 피한다
  const mean = async (sh) => { const st = await sh.stats(); return st.channels.slice(0, 3).map((c) => c.mean); };
  const all = await mean(sharp(src).removeAlpha());
  let best = { d: Infinity, left: 0, top: 0 };
  for (let gy = 0; gy < 5; gy += 1) for (let gx = 0; gx < 5; gx += 1) {
    const left = Math.round(((W - side) * gx) / 4), top = Math.round(((H - side) * gy) / 4);
    const m = await mean(sharp(src).removeAlpha().extract({ left, top, width: side, height: side }));
    const d = m.reduce((n, v, i) => n + (v - all[i]) ** 2, 0);
    if (d < best.d) best = { d, left, top };
  }
  let t = Buffer.from(await sharp(src).ensureAlpha().extract({ left: best.left, top: best.top, width: side, height: side }).resize(tile, tile, { kernel: "cubic" }).raw().toBuffer());
  stepShade(t, { alphaHard: false });
  for (let i = 3; i < t.length; i += 4) t[i] = 255;
  t = await quantize(t, tile, tile, 10);
  const w = Math.round(W / block), h = Math.round(H / block);
  const out = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    const s = ((y % tile) * tile + (x % tile)) * 4, d = (y * w + x) * 4;
    const k = (Math.floor(x / tile) + Math.floor(y / tile)) % 2 ? 0.9 : 1;   // 타일 엇갈림
    out[d] = Math.round(t[s] * k); out[d + 1] = Math.round(t[s + 1] * k); out[d + 2] = Math.round(t[s + 2] * k); out[d + 3] = 255;
  }
  const dst = join(OUT, to);
  mkdirSync(dirname(dst), { recursive: true });
  await sharp(out, { raw: { width: w, height: h, channels: 4 } }).webp({ lossless: true, effort: 6 }).toFile(dst);
  return to;
}

// ── 목록 ──
const layout = readFileSync(join(ROOT, "src/titans/animLayout.ts"), "utf8");
const setOf = (name) => JSON.parse(layout.match(new RegExp(`${name}: readonly string\\[\\] = (\\[[^\\]]*\\])`))[1]);
const ids = (dir) => readdirSync(join(PUB, dir)).filter((f) => f.endsWith(".webp")).map((f) => f.replace(/\.webp$/, "")).sort();
const SKINS = new Set(["dawn", "ember", "fox", "frost", "obsidian"]);
const HERO_FRAMES = { idle: 6, walk: 6, attack: 8, guard: 4 };

rmSync(OUT, { recursive: true, force: true });
const manifest = { format: 1, id: ID, name: "레트로 도트", author: "이 저장소의 기본 그림을 후처리(scripts/make-retro-pack.mjs)", pixelated: true, layouts: {}, hero: {}, allies: {}, monsters: {}, bosses: {}, effects: {}, tiles: {}, files: {} };

// 주인공 — 스킨 변형(-frost 등)은 빼고 기본 동작 · 무기 · 탈것 위만. 스킨은 팩의 기본 동작으로 대신한다(docs/SKIN_PACK.md 주인공 키)
for (const stem of ids("titans/anim/hero").map((s) => s.replace(/^hero-/, ""))) {
  const parts = stem.split("-");
  if (parts.some((p) => SKINS.has(p))) continue;
  if (stem === "portrait") { manifest.hero.portrait = await sheet("titans/anim/hero/hero-portrait.webp", "hero/portrait.webp", { block: 6 }); continue; }
  const mode = parts[0] === "ride" ? parts[1] : parts[0];
  manifest.hero[stem] = await sheet(`titans/anim/hero/hero-${stem}.webp`, `hero/${stem}.webp`, { cols: HERO_FRAMES[mode] ?? 6, block: 16 });
}
// 입는 장비 겹 그림 — 주인공과 같은 굵기로(셀 그림이 도트 몸 위에 얹히지 않게)
for (const g of ids("titans/anim/hero-gear")) manifest.files[`titans/anim/hero-gear/${g}.webp`] = await sheet(`titans/anim/hero-gear/${g}.webp`, `hero-gear/${g}.webp`, { block: 16 });
for (const a of setOf("ALLY_ANIM_SET")) if (existsSync(join(PUB, `titans/anim/allies/${a}.webp`))) manifest.allies[a] = await sheet(`titans/anim/allies/${a}.webp`, `allies/${a}.webp`, { cols: 8, rows: 4, block: 10 });
for (const m of ids("titans/anim/monsters")) manifest.monsters[m] = await sheet(`titans/anim/monsters/${m}.webp`, `monsters/${m}.webp`, m.startsWith("mount-") ? { cols: 6, rows: 4, block: 12 } : { cols: 4, rows: 4, block: 12 });
for (const b of ids("titans/anim/monsters-hd")) manifest.bosses[b] = await sheet(`titans/anim/monsters-hd/${b}.webp`, `bosses/${b}.webp`, { cols: 4, rows: 4, block: 18 });
for (const f of ids("titans/fx")) manifest.effects[f] = await sheet(`titans/fx/${f}.webp`, `fx/${f}.webp`, { cols: 6, block: 8, kind: "fx", colours: 20 });
for (const t of ids("titans/backgrounds")) {
  manifest.tiles[t] = t.startsWith("ground-")
    ? await groundTile(`titans/backgrounds/${t}.webp`, `tiles/${t}.webp`, { block: 16, tile: 16 })
    : await sheet(`titans/backgrounds/${t}.webp`, `tiles/${t}.webp`, { block: t.endsWith("-sm") ? 4 : 8, kind: "plain", colours: 32 });
}

// 성문 방어 · 비트 배경 — 분류 밖 그림이라 files 로(같은 그림을 점으로)
for (const f of readdirSync(join(PUB, "dodge/bg")).filter((x) => x.endsWith(".webp")).sort()) manifest.files[`dodge/bg/${f}`] = await sheet(`dodge/bg/${f}`, `bg/dodge-${f}`, { block: 4, kind: "plain", colours: 32 });
manifest.files["beat/bg/stage.webp"] = await sheet("beat/bg/stage.webp", "bg/beat-stage.webp", { block: 4, kind: "plain", colours: 32 });

writeFileSync(join(OUT, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
// 목록 맨 앞에 넣는다(이미 있으면 그대로) — 기본 팩이라 설정에서 끔 → 레트로 → … 순서(src/skin/skinPack DEFAULT_SKIN_PACK)
const indexPath = join(PUB, "skinpacks", "index.json");
const index = JSON.parse(readFileSync(indexPath, "utf8"));
if (!index.packs.some((p) => p.id === ID)) index.packs.unshift({ id: ID, name: manifest.name });
writeFileSync(indexPath, JSON.stringify(index, null, 2) + "\n");
const size = (d) => readdirSync(d, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? size(join(d, e.name)) : statSync(join(d, e.name)).size), 0);
const count = Object.values(manifest).filter((v) => v && typeof v === "object").reduce((n, v) => n + Object.keys(v).length, 0);
console.log(`make-retro-pack: ${count}장 · ${Math.round(size(OUT) / 1024)}KB → ${OUT}`);
