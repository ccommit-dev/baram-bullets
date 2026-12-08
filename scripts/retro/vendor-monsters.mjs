// 몬스터 · 대장 4판 — 받은 도트 몬스터(2026-12-08, 사용자: "쓸만한 몬스터 4개 골랐어 리소스 수정").
//   묶음 셋(공개 저장소에 넣어도 되는 것만): Ninja Adventure(pixel-boy · CC0) · DungeonTileset II(0x72 · CC0) · Monsters Pack(CookieEfedu · OpenGameArt · CC BY 4.0).
//   원본 PNG 는 scripts/retro/vendor/<묶음>/ 에 라이선스와 같이 둔다. 고른 넷 중 Bear Warrior(joycatdev)는 유료 · 재배포 허락이 없어 뺐다.
//   시트 계약은 creatureChibi 그대로: 4 × 4 칸(대기 4 · 예비 2 · 공격 4 · 피격 2), 크기 · 발 자리는 원래 그림 상자(box)에 맞춘다.
//   적은 왼쪽을 본다. flip(게임이 뒤집는 넷)은 칸을 통째로 뒤집어 오른쪽을 보게. 확대는 정수배 · 최근접(도트 그대로).
import sharp from "sharp";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Dots } from "./dots.mjs";

const V = join(dirname(fileURLToPath(import.meta.url)), "vendor");
const N = "ninja/", X = "0x72/", O = "oga/";

/** 게임 그림 id → 받은 그림. t: n4 = Ninja 몬스터 64² 시트(열 = 아래 · 위 · 왼 · 오른, 줄 = 걷기 4) · nb = Ninja 대장 가로 띠 · x = 0x72 낱장 · o = OGA 줄 시트
 *  2026-12-08 2판(사용자: "몬스터 1 · 2 · 14 · 20 · 19 · 16 · 22 · 30 · 32 · 42 · 43 · 45 로 바꿔주고 보스몬스터도 비슷하게") — 고른 열둘(둥글고 귀여운 것)만 쓰고,
 *  같은 그림이 겹치면 hue(색상 돌리기 °) · sat 로 가른다. name = 팩 이름표(그림과 맞게). 대장은 같은 작가의 둥근 대장 + 고른 몬스터를 크게 */
const SLIME = { t: "o", f: O + "slime_sheet_v3.png" }, MUSH = { t: "n4", f: N + "Monster/Mushroom/mushroom.png" }, MUSH2 = { t: "n4", f: N + "Monster/Mushroom2/mushroom2.png" };
const OGRE = { t: "x", f: X + "ogre" }, DRAGON = { t: "n4", f: N + "Monster/Dragon/SpriteSheet.png" }, DROP = { t: "n4", f: N + "Monster/Slime/Slime.png" };
const EMBER = { t: "n4", f: N + "Monster/Spirit2/SpriteSheet.png" }, GHOST = { t: "n4", f: N + "Monster/Spirit/SpriteSheet.png" }, BLOB = { t: "n4", f: N + "Monster/Cyclope2/SpriteSheet.png" };
const GIANT = { t: "x", f: X + "big_zombie" }, BIGSPIRIT = { t: "nb", f: N + "Boss/GiantSpirit/" }, BIGFLAM = { t: "nb", f: N + "Boss/GiantFlam/" };
export const VENDOR = {
  // ── 몬스터 ── 사냥터 초원 · 숲 · 폐허 · 용암 · 심연 순
  slime: { ...SLIME, name: "슬라임" },
  "sf-mushy": { ...MUSH, name: "버섯 방울이" },
  "sf-cyclops": { ...BLOB, name: "말랑이" },
  goblin: { ...SLIME, hue: 60, name: "풀잎 슬라임" },
  "goblin-shaman": { ...MUSH2, name: "파랑 버섯" },
  "sf-eyeplant": { ...BLOB, hue: 150, name: "보라 말랑이" },
  "sf-plant": { ...MUSH, hue: 210, name: "새싹 버섯" },
  "frost-wolf": { ...GHOST, name: "서리 유령" },
  "shadow-wolf-clean": { ...GHOST, val: 0.55, name: "그림자 유령" },
  "sf-bat": { ...DROP, hue: 240, name: "보라 물방울" },
  "skeleton-goblin": { ...SLIME, sat: 0.15, val: 1.1, name: "뼈 슬라임" },
  "sf-tentacle": { ...DROP, name: "물방울" },
  "stone-troll": { ...OGRE, sat: 0.25, name: "돌 오우거" },
  ogre: { ...OGRE, name: "오우거" },
  "magma-imp": { ...EMBER, name: "불씨 도깨비" },
  "lava-drake": { ...EMBER, hue: 60, name: "보라 불씨" },
  hellhound: { ...DRAGON, hue: 60, name: "불꽃 비룡" },
  "sf-dragon-red": { ...EMBER, hue: 30, name: "붉은 불씨" },
  "storm-drake": { ...DROP, hue: 330, name: "폭풍 물방울" },
  dragon: { ...DRAGON, name: "아기 비룡" },
  "void-imp": { ...GHOST, hue: 60, val: 0.85, name: "공허 유령" },
  "sf-ghost": { ...GHOST, name: "꼬마 유령" },
  "armored-ogre": { ...OGRE, hue: 210, name: "선인장 오우거" },
  "golden-lion-clean": { ...SLIME, hue: 120, sat: 1.3, name: "황금 슬라임" },
  "sf-dragon-blue": { ...DRAGON, hue: 240, name: "물 비룡" },
  "sf-iceelemental": { ...DROP, sat: 0.5, val: 1.2, name: "얼음 물방울" },
  "sf-icegolem": { ...GIANT, hue: 180, name: "얼음 거인" },
  "sf-insect": { ...BLOB, hue: 30, name: "노랑 말랑이" },
  "sf-lavagolem": { ...GIANT, hue: 30, sat: 1.4, name: "용암 거인" },
  "sf-magicgolem": { ...BLOB, hue: 210, name: "마법 말랑이" },
  "sf-magmahound": { ...DRAGON, hue: 90, name: "용암 비룡" },
  "sf-mushking": { ...MUSH2, name: "버섯 왕" },
  "sf-sandgolem": { ...GIANT, hue: 300, sat: 0.9, val: 1.15, name: "모래 거인" },
  "sf-treefellow": { ...MUSH2, hue: 60, name: "숲 버섯" },
  "sf-werewolf": { ...OGRE, hue: 270, name: "달빛 오우거" },
  // ── 대장 ── 같은 작가의 둥근 대장 + 고른 몬스터를 크게
  "moss-golem-clean": { t: "nb", f: N + "Boss/GiantSlime2/", fw: 62, name: "이끼 큰슬라임" },
  "thorn-boar-king": { t: "nb", f: N + "Boss/GiantFrog/", name: "가시 개구리 왕" },
  "goblin-warlord": { t: "nb", f: N + "Boss/DemonCyclop2/", name: "외눈 도깨비 대장" },
  "moon-wolf-king-clean": { ...DRAGON, hue: 180, sat: 0.8, val: 1.15, name: "월광 비룡왕" },
  "ancient-treant": { ...MUSH, name: "버섯 대왕" },
  "spider-queen": { ...BLOB, hue: 90, name: "여왕 말랑이" },
  "wolf-king-clean": { ...GIANT, name: "고대 돌 거인" },
  "ruin-sentinel": { ...BIGSPIRIT, name: "폐허의 큰 정령" },
  minotaur: { t: "nb", f: N + "Boss/GiantFrog2/", name: "광폭 개구리" },
  "flame-wyvern-clean": { ...BIGFLAM, name: "화염 큰불꽃" },
  "magma-golem": { t: "nb", f: N + "Boss/DemonCyclop/", name: "용암 외눈 도깨비" },
  "fire-demon": { ...OGRE, hue: 330, sat: 1.5, name: "화염 오우거 왕" },
  "abyss-titan": { t: "nb", f: N + "Boss/GiantSlime/", fw: 62, name: "심연 큰슬라임" },
  "void-lich": { ...BIGSPIRIT, hue: 240, name: "공허의 큰 정령" },
  "bone-dragon": { ...BIGFLAM, hue: 150, name: "심해 큰불꽃" },
};

/** 저장소에 옮길 원본 파일 목록(vendor 기준 경로) */
export function vendorFiles(fs) {
  const out = new Set();
  for (const v of Object.values(VENDOR)) {
    if (v.t === "n4" || v.t === "o") out.add(v.f);
    else if (v.t === "x") for (const k of ["_idle_anim_f", "_run_anim_f", "_anim_f"]) for (let i = 0; i < 4; i += 1) out.add(v.f + k + i + ".png");
    else if (v.t === "nb") for (const k of ["Idle.png", "Idle40x40.png", "Walk.png", "Attack.png", "Hit.png", v.atk ?? "Attack.png"]) out.add(v.f + k);
  }
  return [...out].filter((p) => fs.existsSync(join(V, p)));
}

const raw = async (file, ext) => { const { data, info } = await sharp(file).ensureAlpha().extract(ext ?? { left: 0, top: 0, width: (await sharp(file).metadata()).width, height: (await sharp(file).metadata()).height }).raw().toBuffer({ resolveWithObject: true }); return { w: info.width, h: info.height, d: data }; };
const flop = (f) => { const d = Buffer.alloc(f.d.length); for (let y = 0; y < f.h; y += 1) for (let x = 0; x < f.w; x += 1) f.d.copy(d, (y * f.w + (f.w - 1 - x)) * 4, (y * f.w + x) * 4, (y * f.w + x) * 4 + 4); return { ...f, d }; };
const bbox = (f) => { let x0 = f.w, y0 = f.h, x1 = -1, y1 = -1; for (let y = 0; y < f.h; y += 1) for (let x = 0; x < f.w; x += 1) if (f.d[(y * f.w + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return x1 < 0 ? null : { x0, y0, x1, y1 }; };
const exists = async (p) => { try { await sharp(p).metadata(); return true; } catch { return false; } };

/** 가로 띠를 정사각에 가까운 칸으로 자른다(칸 수 = 너비 / 높이 반올림) */
async function strip(file, fw0) {
  if (!(await exists(file))) return null;
  const m = await sharp(file).metadata(), n = fw0 ? Math.max(1, Math.round(m.width / fw0)) : Math.max(1, Math.round(m.width / m.height)), fw = Math.floor(m.width / n), out = [];
  for (let i = 0; i < n; i += 1) out.push(await raw(file, { left: i * fw, top: 0, width: fw, height: m.height }));
  return out;
}

/** 투명 줄 · 칸 틈으로 나눈 격자(OGA 시트: 줄 = 대기 · 공격 · 점프 · 피격 · 죽음 · 달리기) */
async function gridRows(file) {
  const f = await raw(file), solidRow = (y) => { for (let x = 0; x < f.w; x += 1) if (f.d[(y * f.w + x) * 4 + 3] > 0) return true; return false; };
  const rows = []; let y = 0;
  while (y < f.h) { while (y < f.h && !solidRow(y)) y += 1; const y0 = y; while (y < f.h && solidRow(y)) y += 1; if (y > y0) rows.push([y0, y]); }
  const out = [];
  for (const [y0, y1] of rows) {
    const solidCol = (x) => { for (let yy = y0; yy < y1; yy += 1) if (f.d[(yy * f.w + x) * 4 + 3] > 0) return true; return false; };
    const frames = []; let x = 0;
    while (x < f.w) { while (x < f.w && !solidCol(x)) x += 1; const x0 = x; while (x < f.w && solidCol(x)) x += 1; if (x > x0) frames.push([x0, x]); }
    // 칸을 16 폭 상자로 맞춰 자른다(발 자리가 줄마다 같게) — 가운데 기준
    out.push(await Promise.all(frames.map(([a, b]) => { const c = Math.round((a + b) / 2), L = Math.max(0, Math.min(f.w - 18, c - 9)); return raw(file, { left: L, top: Math.max(0, y1 - 18), width: 18, height: Math.min(18, y1) }); })));
  }
  return out;
}

/** 색 돌리기(°) · 채도 · 밝기 — 같은 그림을 다른 몬스터로 가를 때 */
function recolor(f, hue = 0, sat = 1, val = 1) {
  if (!hue && sat === 1 && val === 1) return f;
  const d = Buffer.from(f.d), c = Math.cos((hue * Math.PI) / 180), s = Math.sin((hue * Math.PI) / 180);
  // YIQ 색상 회전(밝기 축은 그대로)
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const r = d[i], g = d[i + 1], b = d[i + 2];
    const y = 0.299 * r + 0.587 * g + 0.114 * b; let ii = 0.596 * r - 0.274 * g - 0.322 * b, q = 0.211 * r - 0.523 * g + 0.312 * b;
    const i2 = (ii * c - q * s) * sat, q2 = (ii * s + q * c) * sat, Y = y * val;
    d[i] = Math.max(0, Math.min(255, Math.round(Y + 0.956 * i2 + 0.621 * q2)));
    d[i + 1] = Math.max(0, Math.min(255, Math.round(Y - 0.272 * i2 - 0.647 * q2)));
    d[i + 2] = Math.max(0, Math.min(255, Math.round(Y - 1.106 * i2 + 1.703 * q2)));
  }
  return { ...f, d };
}
const recolorAll = (A, v) => Object.fromEntries(Object.entries(A).map(([k, list]) => [k, list ? list.map((f) => recolor(f, v.hue ?? 0, v.sat ?? 1, v.val ?? 1)) : list]));

/** 한 id 의 동작 묶음 — 모두 왼쪽을 보게, 색은 hue · sat · val 대로 { idle, move, atk, hit } */
async function frames(id) { return recolorAll(await rawFrames(id), VENDOR[id]); }
async function rawFrames(id) {
  const v = VENDOR[id], P = (p) => join(V, p);
  if (v.t === "n4") {
    const col = 2, fr = []; for (let r = 0; r < 4; r += 1) fr.push(await raw(P(v.f), { left: col * 16, top: r * 16, width: 16, height: 16 }));
    return { idle: [fr[0], fr[1], fr[2], fr[3]], move: fr, atk: null, hit: null };
  }
  if (v.t === "x") {
    const get = async (k) => { const out = []; for (let i = 0; i < 4; i += 1) { const p = P(v.f + k + i + ".png"); if (await exists(p)) out.push(flop(await raw(p))); } return out.length ? out : null; };
    const idle = (await get("_idle_anim_f")) ?? (await get("_anim_f")), move = (await get("_run_anim_f")) ?? idle;
    return { idle, move, atk: null, hit: null };
  }
  if (v.t === "o") {
    const rows = (await gridRows(P(v.f))).map((r) => r.map(flop));
    return { idle: rows[0], move: rows[5] ?? rows[0], atk: rows[1], hit: null };   // 맞는 줄은 하얀 번쩍임뿐이라 대기 칸에 색을 입힌다
  }
  const idle = (await strip(P(v.f + "Idle.png"), v.fw)) ?? (await strip(P(v.f + "Idle40x40.png"), v.fw));
  return { idle, move: (await strip(P(v.f + "Walk.png"), v.fw)) ?? idle, atk: await strip(P(v.f + (v.atk ?? "Attack.png")), v.fw), hit: await strip(P(v.f + "Hit.png"), v.fw) };
}

const pick = (a, i) => a[i % a.length];
const tint = (f, rgb, k) => { const d = Buffer.from(f.d); for (let i = 0; i < d.length; i += 4) if (d[i + 3]) for (let c = 0; c < 3; c += 1) d[i + c] = Math.round(d[i + c] * (1 - k) + rgb[c] * k); return { ...f, d }; };

/** creatureChibi 와 같은 꼴의 시트(Dots, 칸 n·z, 4 × 4) */
export async function vendorSheet(id, n, box, flip, z = 2) {
  const A = await frames(id), C = n * z;
  const ref = bbox(A.idle[0]) ?? { x0: 0, y0: 0, x1: A.idle[0].w - 1, y1: A.idle[0].h - 1 }, sw = ref.x1 - ref.x0 + 1, sh = ref.y1 - ref.y0 + 1;
  const th = (box.y1 - box.y0) * C, tw = (box.x1 - box.x0) * C;
  let k = Math.max(1, Math.round(th / sh)); while (k > 1 && sw * k > tw * 1.5) k -= 1; k = Math.max(k, Math.round(((n >= 128 && z === 2 ? 0.5 : 0.34) * C) / sh));   // 원래 상자가 작아도 도트가 읽히게
  const cx0 = ((box.x0 + box.x1) / 2) * C, cx = flip ? C - cx0 : cx0, foot = Math.min(C - 2, box.y1 * C);
  const U = C / 100;
  // 칸 = [동작 그림, 밀기 x(칸 %), 들기 y(칸 %)]
  const atk = A.atk && A.atk.length >= 2 ? A.atk : null;
  const cells = [
    [0, 1, 2, 3].map((i) => [pick(A.idle, i), 0, 0]),
    atk ? [[atk[0], 2, 0], [pick(atk, 1), 4, 0]] : [[pick(A.move, 0), 2, 0], [pick(A.move, 1), 4, 0]],
    atk ? [0, 1, 2, 3].map((i) => [pick(atk, Math.min(atk.length - 1, i + (atk.length > 4 ? 1 : 0))), [-1, -5, -6, -2][i], i === 0 ? 1 : 0]) : [0, 1, 2, 3].map((i) => [pick(A.move, i + 2), [-1, -6, -7, -2][i], i === 1 ? 2 : 0]),
    A.hit ? [[A.hit[0], 4, 0], [tint(pick(A.hit, 1), [230, 80, 80], 0.3), 2, 0]] : [[tint(A.idle[0], [255, 255, 255], 0.75), 4, 0], [tint(A.idle[0], [230, 80, 80], 0.35), 2, 0]],
  ];
  // 칸마다 손으로 찍는다(정수배 최근접 · 칸 밖은 자른다)
  const W = C * 4, out = Buffer.alloc(W * W * 4);
  for (const [j, row] of cells.entries()) for (const [i, [f, dx, up]] of row.entries()) {
    const b = bbox(f); if (!b) continue;
    const left = Math.round(cx - (f.w * k) / 2 + dx * U), top = Math.round(foot - (b.y1 + 1) * k - up * U);
    for (let y = 0; y < f.h * k; y += 1) for (let x = 0; x < f.w * k; x += 1) {
      const si = (Math.floor(y / k) * f.w + Math.floor(x / k)) * 4; if (f.d[si + 3] < 40) continue;
      let px = left + x; const py = top + y; if (px < 0 || px >= C || py < 0 || py >= C) continue;
      if (flip) px = C - 1 - px;
      const di = ((j * C + py) * W + i * C + px) * 4; f.d.copy(out, di, si, si + 3); out[di + 3] = 255;
    }
  }
  const d = new Dots(W, W); out.copy(d.d); return d;
}
