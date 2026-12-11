// 아이콘 5판 — 나노바나나(Google Gemini 이미지 모델)로 그린 시트를 도트로 줄인다(2026-12-11 사용자: "나노바나나 · sprite gen 으로 만든 리소스 적용").
//   원본 시트는 scripts/retro/vendor/nanobanana/ — 바탕 마젠타 · 칸 수 고정으로 그려 받은 그림(시안 판에서 화면 캡처로 옮김).
//   줄이는 순서는 sprite-gen(aldegad, Apache-2.0) 문서의 순서만 빌렸다: 바탕 키 색 빼기 → 덩어리로 칸 자르기 → 점 격자(칸마다 우세 색) → 우리 팔레트 · 외곽선(icon-style styleRaw).
//   시트가 없으면 null — 부르는 쪽(icons-vendor)이 받은 도트로 채운다.
import sharp from "sharp";
import { existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { styleRaw } from "./icon-style.mjs";

export const NB_DIR = join(dirname(fileURLToPath(import.meta.url)), "vendor", "nanobanana");

/** 시트 → 읽는 순서(위 → 아래, 왼 → 오)의 덩어리 n 개를 점 격자로. target = 긴 변 점 수, cell = 칸 점 수 */
async function cutSheet(file, n, target, cell) {
  const { data, info } = await sharp(join(NB_DIR, file)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, px = Buffer.from(data);
  const border = [];
  for (let x = 0; x < W; x += 4) border.push(x * 4, ((H - 1) * W + x) * 4);
  for (let y = 0; y < H; y += 4) border.push(y * W * 4, (y * W + W - 1) * 4);
  const med = (k) => border.map((i) => px[i + k]).sort((a, b) => a - b)[border.length >> 1];
  const bg = [med(0), med(1), med(2)];
  for (let i = 0; i < px.length; i += 4) if (Math.hypot(px[i] - bg[0], px[i + 1] - bg[1], px[i + 2] - bg[2]) < 110) px[i + 3] = 0;
  const G = 8, gw = Math.ceil(W / G), gh = Math.ceil(H / G), m = new Uint8Array(gw * gh);
  for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) if (px[(y * W + x) * 4 + 3]) m[((y / G) | 0) * gw + ((x / G) | 0)] = 1;
  const lab = new Int32Array(gw * gh).fill(-1), comps = [];
  for (let s = 0; s < m.length; s += 1) {
    if (!m[s] || lab[s] >= 0) continue;
    const st = [s], c = { n: 0, x0: 1e9, y0: 1e9, x1: -1, y1: -1 }; lab[s] = comps.length;
    while (st.length) {
      const j = st.pop(), jx = j % gw, jy = (j / gw) | 0; c.n += 1; c.x0 = Math.min(c.x0, jx); c.y0 = Math.min(c.y0, jy); c.x1 = Math.max(c.x1, jx); c.y1 = Math.max(c.y1, jy);
      for (let dy = -2; dy <= 2; dy += 1) for (let dx = -2; dx <= 2; dx += 1) { const x = jx + dx, y = jy + dy, k = y * gw + x; if (x >= 0 && y >= 0 && x < gw && y < gh && m[k] && lab[k] < 0) { lab[k] = comps.length; st.push(k); } }
    }
    comps.push(c);
  }
  const pick = comps.sort((a, b) => b.n - a.n).slice(0, n).sort((a, b) => (Math.abs(a.y0 - b.y0) > 6 ? a.y0 - b.y0 : a.x0 - b.x0));
  if (pick.length < n) throw new Error(`icons-nb: ${file} 덩어리 ${pick.length} < ${n}`);
  const res = [];
  for (const c of pick) {
    const x0 = c.x0 * G, y0 = c.y0 * G, x1 = Math.min(W, (c.x1 + 1) * G), y1 = Math.min(H, (c.y1 + 1) * G);
    let bx0 = x1, by0 = y1, bx1 = x0, by1 = y0;
    for (let y = y0; y < y1; y += 1) for (let x = x0; x < x1; x += 1) if (px[(y * W + x) * 4 + 3]) { bx0 = Math.min(bx0, x); by0 = Math.min(by0, y); bx1 = Math.max(bx1, x); by1 = Math.max(by1, y); }
    const bw = bx1 - bx0 + 1, bh = by1 - by0 + 1, s = Math.max(bw, bh) / target;
    const tw = Math.max(1, Math.round(bw / s)), th = Math.max(1, Math.round(bh / s));
    const out = Buffer.alloc(cell * cell * 4), ox = Math.floor((cell - tw) / 2), oy = Math.floor((cell - th) / 2);
    for (let ty = 0; ty < th; ty += 1) for (let tx = 0; tx < tw; tx += 1) {
      const sx0 = bx0 + Math.floor(tx * s), sx1 = bx0 + Math.max(Math.floor(tx * s) + 1, Math.floor((tx + 1) * s));
      const sy0 = by0 + Math.floor(ty * s), sy1 = by0 + Math.max(Math.floor(ty * s) + 1, Math.floor((ty + 1) * s));
      let tot = 0, op = 0; const bk = new Map();
      for (let y = sy0; y < Math.min(sy1, H); y += 1) for (let x = sx0; x < Math.min(sx1, W); x += 1) {
        tot += 1; const i = (y * W + x) * 4; if (!px[i + 3]) continue; op += 1;
        const key = (px[i] >> 5) * 64 + (px[i + 1] >> 5) * 8 + (px[i + 2] >> 5), b = bk.get(key) ?? [0, 0, 0, 0];
        b[0] += px[i]; b[1] += px[i + 1]; b[2] += px[i + 2]; b[3] += 1; bk.set(key, b);
      }
      if (op * 2 < tot) continue;
      const best = [...bk.values()].sort((a, b) => b[3] - a[3])[0], o = ((oy + ty) * cell + ox + tx) * 4;
      out[o] = best[0] / best[3]; out[o + 1] = best[1] / best[3]; out[o + 2] = best[2] / best[3]; out[o + 3] = 255;
    }
    styleRaw(out, cell, cell, { minSpeck: 3 });
    res.push(out);
  }
  return res;
}

const SHEETS = {
  // 스킬 타일 20 — 42점 × 4 = 168(받은 도트 24 × 7 과 같은 크기)
  skill: [
    ["skills.webp", ["strike", "pierce", "emberCut", "frostEdge", "crit", "waterStep", "stoneGuard", "galeChain", "clone", "thunderLink", "bloodMoon", "dragonBreath", "warcry", "meteor", "tidalBurst", "voidFinish"]],
    ["skills2.webp", ["steel", "focus", "guardianSoul", "elementalMastery"]],
  ],
  // 재화 — 32점(36칸) × 4 = 144(7Soul1 칸과 같은 크기). 메뉴 셋(상자 · 칼방패 · 톱니)은 오락실 아이콘과 겹쳐 시트에만 있다
  icon: [["currency.webp", ["gold", "silver", "gem", "stone", "seal", null, null, null]]],
};
const SIZE = { skill: [42, 42, 4], icon: [32, 36, 4] };
const cache = {};
async function load(kind) {
  if (cache[kind]) return cache[kind];
  const [target, cell, z] = SIZE[kind], map = {};
  for (const [file, names] of SHEETS[kind]) {
    if (!existsSync(join(NB_DIR, file))) continue;
    const parts = await cutSheet(file, names.length, target, cell);
    parts.forEach((raw, i) => { if (names[i]) map[names[i]] = { raw, cell, z }; });
  }
  return (cache[kind] = map);
}
const toPng = ({ raw, cell, z }) => sharp(raw, { raw: { width: cell, height: cell, channels: 4 } }).resize(cell * z, cell * z, { kernel: "nearest" }).png();

/** 사냥터 스킬 키 → 168 sharp png(없으면 null) */
export async function nbSkill(k) { const e = (await load("skill"))[k]; return e ? toPng(e) : null; }
/** 아이콘 id(icons.mjs ICON_DRAW 키) → 144 sharp png(없으면 null) */
export async function nbIcon(id) { const e = (await load("icon"))[id]; return e ? toPng(e) : null; }
/** skillVendorPngs() 와 같은 경로 표(사냥터 스킬만) — 받은 도트 위에 덮는다 */
export async function skillNbPngs() {
  const out = {};
  for (const k of Object.keys(await load("skill"))) for (const dir of ["titans", "titans-tile"]) out["ui/skills/" + dir + "/" + k + ".png"] = await nbSkill(k);
  return out;
}
