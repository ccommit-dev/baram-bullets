/**
 * 나노바나나 3 아이콘 판 → 도트 아이콘 (2026-12-18 사용자: "아이콘이 너무 ai slop 스러움 · 특성 · 각성 아이콘 추가 · 비트 곡 아이콘 초원 몽골 풍").
 * 원본은 vendor/nanobanana/ui1218/<판>.png (자홍 #FF00FF 바탕 · N열 × M줄 격자). 칸마다 바탕을 빼고 잘라 k-centroid 로 BASE 점까지 줄이고
 * 1점 진갈색 외곽선을 두른 뒤 정수 배로 키워 저장한다 — 화면에서 픽셀이 또렷하게 보이게(생성 그림은 진짜 도트 격자가 아니다).
 *   node scripts/retro/nb-ui-icons.mjs            판 전부
 *   node scripts/retro/nb-ui-icons.mjs ui16       한 판만
 */
import sharp from "sharp";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

sharp.cache(false);
const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..");
const SRC = join(HERE, "vendor", "nanobanana", "ui1218");
const INK = [42, 26, 14];

/** 판마다: 격자 · 점 크기 · 칸 순서대로 저장 경로(저장소 기준, 여럿이면 배열 — 기본 스킨 팩 retro 가 덮어쓰는 자리까지) */
const SHEETS = {
  ui16: { cols: 4, rows: 4, base: 32, scale: 3, cells: [
    "src/ui/rail-icons/khan.png", "src/ui/rail-icons/adventure.png", "src/ui/rail-icons/anvil.png", "src/ui/rail-icons/skill.png",
    "src/ui/rail-icons/ally.png", "src/ui/rail-icons/quest.png", "src/ui/rail-icons/relic.png", "src/ui/rail-icons/shop.png",
    "src/ui/rail-icons/mail.png", "src/ui/rail-icons/settings.png", "public/skinpacks/retro/icons/ui-pointer-arcade.png", "public/ui/shop/adventurer-mid.png",
    "public/ui/shop/adventurer-advanced.png", "src/ui/rail-icons/ally-next.png", "src/ui/rail-icons/train.png", "src/ui/rail-icons/feather.png",
  ] },
  traits: { cols: 4, rows: 3, base: 32, scale: 3, cells: [
    "public/ui/khan/trait-khanFury.png", "public/ui/khan/trait-khanExecution.png", "public/ui/khan/trait-steppeSwift.png", "public/ui/khan/trait-steppeLoot.png",
    "public/ui/khan/trait-tengriCooldown.png", "public/ui/khan/trait-tengriRadiance.png", "public/ui/khan/awake-0.png", "public/ui/khan/awake-1.png",
    "public/ui/khan/awake-2.png", "public/ui/khan/awake-3.png", "public/ui/khan/awake-4.png", "public/ui/khan/awake-5.png",
  ] },
  // 공격 단추(2026-12-21, 평타 AUTO 를 끄면 나오는 단추) — 무기마다 한 장: 검 · 창 · 활 · 지팡이. 2x2 판
  attack: { cols: 2, rows: 2, base: 32, scale: 3, cells: [
    "public/ui/buttons/attack-sword.png", "public/ui/buttons/attack-spear.png", "public/ui/buttons/attack-bow.png", "public/ui/buttons/attack-staff.png",
  ] },
  // 전장 단추(2026-12-22 준카소 UI/ICON 피드백 "각성 ✦ 만 기호 모양이라 도트 아이콘과 결이 다르다") — 칸 각성 · 백호 각성 · 구르기 · 접힌 다음 목표. 2x2 판
  combat: { cols: 2, rows: 2, base: 32, scale: 3, cells: [
    "public/ui/buttons/awaken-khan.png", "public/ui/buttons/awaken-baekho.png", "public/ui/buttons/roll.png", "public/ui/buttons/goal.png",
  ] },
  // 비트 표지 — 4x4 판의 앞 세 줄(아래 줄은 빈 자홍). 꽉 찬 장면이라 바탕을 빼지 않는다. 64점 → 256px
  beat: { cols: 4, rows: 4, base: 64, scale: 4, keep: true, cells: [
    ["public/beat/covers/glockenspiel-garden.png", "public/skinpacks/retro/art/covers-glockenspiel-garden.png"], ["public/beat/covers/toy-box-tune.png", "public/skinpacks/retro/art/covers-toy-box-tune.png"],
    ["public/beat/covers/market-day-revel.png", "public/skinpacks/retro/art/covers-market-day-revel.png"], ["public/beat/covers/alchemists-chamber.png", "public/skinpacks/retro/art/covers-alchemists-chamber.png"],
    ["public/beat/covers/overture-final-battle.png", "public/skinpacks/retro/art/covers-overture-final-battle.png"], ["public/beat/covers/siege-engines.png", "public/skinpacks/retro/art/covers-siege-engines.png"],
    ["public/beat/covers/cybernetic-overload.png", "public/skinpacks/retro/art/covers-cybernetic-overload.png"], ["public/beat/covers/arcade-overdrive.png", "public/skinpacks/retro/art/covers-arcade-overdrive.png"],
    ["public/beat/covers/pixel-rush.png", "public/skinpacks/retro/art/covers-pixel-rush.png"], ["public/beat/covers/playful-pixels.png", "public/skinpacks/retro/art/covers-playful-pixels.png"],
    ["public/beat/covers/happy-strum-day.png", "public/skinpacks/retro/art/covers-happy-strum-day.png"], ["public/beat/covers/starlight-strut.png", "public/skinpacks/retro/art/covers-starlight-strut.png"],
  ] },
};

/** 자홍 바탕 — 빛살 둘레의 분홍 번짐(바탕과 섞인 점)도 바탕으로 본다. 붉은 깃발 · 보석은 파랑이 낮아 걸리지 않는다 */
const isKey = (r, g, b) => (r > 170 && b > 170 && g < 110 && Math.abs(r - b) < 80) || (r > 150 && b > 120 && g < r - 70 && g < b - 50);

async function load(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { w: info.width, h: info.height, d: data };
}
/** 칸 하나를 떼어 바탕(자홍)을 빼고 내용 상자로 자른다. 칸 가장자리 4% 는 옆 칸 번짐이라 버린다 */
function cutCell(img, cx, cy, cw, ch, keep) {
  const m = Math.round(Math.min(cw, ch) * 0.04);
  const x0 = Math.round(cx + m), y0 = Math.round(cy + m), x1 = Math.round(cx + cw - m), y1 = Math.round(cy + ch - m);
  let bx0 = x1, by0 = y1, bx1 = x0, by1 = y0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const k = (y * img.w + x) * 4;
    if (keep || !isKey(img.d[k], img.d[k + 1], img.d[k + 2])) { bx0 = Math.min(bx0, x); by0 = Math.min(by0, y); bx1 = Math.max(bx1, x); by1 = Math.max(by1, y); }
  }
  const w = bx1 - bx0 + 1, h = by1 - by0 + 1, d = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = ((by0 + y) * img.w + bx0 + x) * 4, o = (y * w + x) * 4;
    const r = img.d[k], g = img.d[k + 1], b = img.d[k + 2];
    if (!keep && isKey(r, g, b)) continue;
    d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = 255;
  }
  return { w, h, d };
}
/** 칸마다 불투명 점을 밝기로 두 무리로 나눠 큰 무리의 평균 — 외곽선 · 면 색이 섞인 중간색이 덜 생긴다(ally-vendor.mjs 와 같은 방식) */
function kcentroid(src, W, H) {
  const sx = src.w / W, sy = src.h / H, d = new Uint8Array(W * H * 4);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x0 = Math.floor(i * sx), x1 = Math.max(x0 + 1, Math.floor((i + 1) * sx)), y0 = Math.floor(j * sy), y1 = Math.max(y0 + 1, Math.floor((j + 1) * sy));
    const pts = []; let n = 0;
    for (let y = y0; y < Math.min(y1, src.h); y++) for (let x = x0; x < Math.min(x1, src.w); x++) { n++; const k = (y * src.w + x) * 4; if (src.d[k + 3] >= 128) pts.push([src.d[k], src.d[k + 1], src.d[k + 2]]); }
    if (!pts.length || pts.length * 2 < n) continue;
    const lum = (p) => p[0] * 0.3 + p[1] * 0.59 + p[2] * 0.11;
    let c = [pts.reduce((a, p) => (lum(p) < lum(a) ? p : a)), pts.reduce((a, p) => (lum(p) > lum(a) ? p : a))], g = [];
    for (let it = 0; it < 4; it++) {
      g = [[], []];
      for (const p of pts) { const e = c.map((q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2); g[e[0] <= e[1] ? 0 : 1].push(p); }
      c = g.map((m, t) => (m.length ? [0, 1, 2].map((ch) => m.reduce((a, p) => a + p[ch], 0) / m.length) : c[t]));
    }
    const best = g[0].length >= g[1].length ? 0 : 1;
    d.set([...c[best].map(Math.round), 255], (j * W + i) * 4);
  }
  return { w: W, h: H, d };
}
/** 바깥 1점 외곽선 — 줄인 뒤 가장자리 색이 바탕에 묻히지 않게 */
function outline(p) {
  const d = new Uint8Array(p.d);
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
    const k = (y * p.w + x) * 4; if (p.d[k + 3]) continue;
    const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const X = x + dx, Y = y + dy; return X >= 0 && Y >= 0 && X < p.w && Y < p.h && p.d[(Y * p.w + X) * 4 + 3]; });
    if (near) d.set([...INK, 255], k);
  }
  return { ...p, d };
}

async function bake(name) {
  const S = SHEETS[name], img = await load(join(SRC, `${name}.png`));
  const cw = img.w / S.cols, ch = img.h / S.rows;
  for (const [n, out] of S.cells.entries()) {
    if (!out) continue;
    const c = cutCell(img, (n % S.cols) * cw, Math.floor(n / S.cols) * ch, cw, ch, S.keep);
    const inner = S.keep ? S.base : S.base - 2, k = inner / Math.max(c.w, c.h);
    const W = S.keep ? S.base : Math.max(1, Math.round(c.w * k)), H = S.keep ? S.base : Math.max(1, Math.round(c.h * k));
    let p = kcentroid(c, W, H);
    // 정사각 칸 가운데에 놓는다
    const B = S.base, box = { w: B, h: B, d: new Uint8Array(B * B * 4) }, ox = Math.floor((B - p.w) / 2), oy = Math.floor((B - p.h) / 2);
    for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) box.d.set(p.d.subarray((y * p.w + x) * 4, (y * p.w + x) * 4 + 4), ((oy + y) * B + ox + x) * 4);
    p = S.keep ? box : outline(box);
    for (const o of [out].flat()) {
      const file = join(ROOT, o);
      mkdirSync(dirname(file), { recursive: true });
      await sharp(Buffer.from(p.d), { raw: { width: B, height: B, channels: 4 } }).resize(B * S.scale, B * S.scale, { kernel: "nearest" }).png({ compressionLevel: 9, palette: false }).toFile(file);
      console.log(name, n, o);
    }
  }
}
const pick = process.argv[2];
for (const name of Object.keys(SHEETS)) if (!pick || pick === name) { try { await bake(name); } catch (e) { if (e.code === "ENOENT" || /missing|Input file/.test(String(e.message))) console.log("skip", name); else throw e; } }
