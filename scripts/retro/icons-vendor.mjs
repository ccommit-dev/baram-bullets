// 아이콘 4판 — 받은 도트(2026-12-09, 사용자가 아이콘 시안 2 Ninja Adventure 스킬 · 아이템 + 5 7Soul1 496 RPG icons 를 고름).
//   스킬 = Ninja Adventure "Ui/Skill Icon" 24 × 24 (속성 색 바탕 네모가 그림에 들어 있다) → 최근접 × 7 = 168.
//   원본은 scripts/retro/vendor/ninja/SkillIcon/ (CC0) — 파일이 없으면 null 을 돌려 make-retro-pack 이 예전 그림(icons-chibi)을 쓴다.
import sharp from "sharp";
import { existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const DIR = join(dirname(fileURLToPath(import.meta.url)), "vendor", "ninja", "SkillIcon");

/** 사냥터 스킬(skills.mjs SKILL_HUNT 키) → Ninja 아이콘 이름 */
export const SKILL_ICON_HUNT = {
  strike: "Guard", pierce: "Kunai", emberCut: "Fireball", frostEdge: "BookIce", crit: "Cut",
  waterStep: "WaterCanon", stoneGuard: "DefenseUpgrade", galeChain: "BookWind", clone: "Permutation", thunderLink: "BookThunder",
  bloodMoon: "Moon", dragonBreath: "Explosion", warcry: "Talk", meteor: "OrbFire", tidalBurst: "OrbWater",
  voidFinish: "Death", steel: "Armor", focus: "Vision", guardianSoul: "Counter", elementalMastery: "Alchemy",
};
/** 성문 방어 스킬(SKILL_GATE 키) → Ninja 아이콘 이름 */
export const SKILL_ICON_GATE = {
  "basic-sword": "AttackUpgrade", "basic-spear": "Hook", "basic-bow": "Arrow", "basic-staff": "MagicWeapon", basic: "Shuriken",
  bolt: "OrbLight", earth: "RockSpike", fire: "BookFire", holy: "BookLight", ice: "Snow",
  meteor: "Explosion", poison: "Potion", shadow: "OrbDarkness", ultimate: "Sun", water: "Rain", wind: "Mist",
};
export const SKILL_ICON_FILES = [...new Set([...Object.values(SKILL_ICON_HUNT), ...Object.values(SKILL_ICON_GATE)])];

const Z = 7;
const one = (name) => { const p = join(DIR, name + ".png"); return existsSync(p) ? sharp(p).resize(24 * Z, 24 * Z, { kernel: "nearest" }).png() : null; };

/** skills.mjs skillIcons() 와 같은 경로 표 → sharp png. 그림이 없는 키는 빠진다(부르는 쪽이 예전 그림으로 채움) */
export function skillVendorPngs() {
  const out = {};
  for (const [k, n] of Object.entries(SKILL_ICON_HUNT)) for (const dir of ["titans", "titans-tile"]) { const s = one(n); if (s) out["ui/skills/" + dir + "/" + k + ".png"] = s; }
  for (const [k, n] of Object.entries(SKILL_ICON_GATE)) for (const dir of ["skills", "skills-tile"]) { const s = one(n); if (s) out["dodge/" + dir + "/" + k + ".png"] = s; }
  return out;
}

// ── 재화 · 메뉴 · 콘텐츠 판 = 7Soul1 "496 pixel art icons"(CC0, vendor/7soul1 — 유물과 같은 시트). 36칸 가운데 × 4 최근접 = 144 (3판과 같은 크기)
const SOUL = join(dirname(fileURLToPath(import.meta.url)), "vendor", "7soul1", "spritesheet_7.png");
/** 아이콘 id(icons.mjs ICON_DRAW 키) → 시트 상자 [x, y, w, h] (알파 덩어리 상자, 2026-12-09) */
export const ICON_VENDOR = {
  gold: [160, 971, 29, 29], silver: [166, 1235, 29, 29], gem: [151, 875, 20, 29], stone: [164, 629, 30, 31], seal: [70, 1834, 30, 32],
  ally: [70, 1902, 31, 32], shop: [163, 1111, 28, 29], gear: [102, 1121, 27, 31],
  hunt: [194, 586, 29, 31], dodge: [70, 1800, 30, 32], beat: [140, 1926, 25, 31], forge: [74, 110, 34, 34], profile: [217, 218, 26, 33], calendar: [36, 1771, 32, 32], compass: [192, 553, 31, 31],
};
const CELL = 36, IZ = 4;
async function soulIcon(id) {
  const [x, y, w, h] = ICON_VENDOR[id];
  const cut = await sharp(SOUL).extract({ left: x, top: y, width: w, height: h }).png().toBuffer();
  const raw = await sharp({ create: { width: CELL, height: CELL, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite([{ input: cut, left: Math.floor((CELL - w) / 2), top: Math.floor((CELL - h) / 2) }]).raw().toBuffer();
  // 2026-12-10 사용자 "아이콘 조금 더 고픽셀로": 32점 원본을 Scale2x 로 두 배 점(대각선이 매끈해진다) → × 2 최근접. 크기는 그대로 144
  return sharp(scale2x(raw, CELL, CELL), { raw: { width: CELL * 2, height: CELL * 2, channels: 4 } }).resize(CELL * IZ, CELL * IZ, { kernel: "nearest" }).png();
}
/** Scale2x(EPX) — 도트 그림 전용 2배 확대. 같은 색 이웃이 이어지는 모서리만 채워 계단을 반 칸으로 줄인다 */
export function scale2x(raw, w, h) {
  const src = new Uint32Array(raw.buffer, raw.byteOffset, w * h), out = new Uint32Array(w * h * 4), W = w * 2;
  const at = (x, y) => src[Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))];
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    const P = at(x, y), A = at(x, y - 1), B = at(x + 1, y), C = at(x - 1, y), D = at(x, y + 1), o = y * 2 * W + x * 2;
    out[o] = C === A && C !== D && A !== B ? A : P;
    out[o + 1] = A === B && A !== C && B !== D ? B : P;
    out[o + W] = D === C && D !== B && C !== A ? C : P;
    out[o + W + 1] = B === D && B !== A && D !== C ? D : P;
  }
  return Buffer.from(out.buffer);
}
/** 재화 · 메뉴 아이콘 한 장(sharp png) — 시트에 없으면 null */
export const iconVendor = (id) => (existsSync(SOUL) && ICON_VENDOR[id] ? soulIcon(id) : null);
/** 콘텐츠 판 — 여덟을 4 × 2 (icons-chibi contentSpriteChibi 와 같은 배치 · 크기) */
export async function contentSpriteVendor() {
  const keys = ["hunt", "dodge", "beat", "forge", "profile", "calendar", "compass", "gear"], C = CELL * IZ;
  if (!existsSync(SOUL)) return null;
  const comps = await Promise.all(keys.map(async (k, i) => ({ input: await (await soulIcon(k)).toBuffer(), left: (i % 4) * C, top: Math.floor(i / 4) * C })));
  return sharp({ create: { width: C * 4, height: C * 2, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(comps).png();
}
