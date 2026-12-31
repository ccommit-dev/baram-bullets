// 위에서 보는 사냥터 2판 재료 (2026-12-11, 사용자: "바뀐 쪽에 맵 크기 10배로 키우고 동료 제거하고 장비 파츠랑 스킬 이펙트에 몰방")
//   손 무기 · 스킬 이펙트 · 투사체 · 지형지물 = Ninja Adventure(pixel-boy · AAA, CC0)의 Items/WeaponCharacter · FX · Backgrounds/Tilesets/TilesetNature.
//   쓰는 파일만 vendor/ninja 에 옮겨 두고(원본 묶음 전체는 저장소에 넣지 않는다) 여기서 굽는다.
//   베기 띠는 원본이 하늘색 한 벌이라 속성 색 띠(불 · 땅 · 빛 · 무기 · 핏빛 · 공허 · 얼음)를 밝기 대응으로 더 굽는다.
//   node scripts/retro/topdown-world.mjs                  → public/skinpacks/retro/topdown/{fx,gear,props,bg}/* + world.json
//   node scripts/retro/topdown-world.mjs --import <팩 폴더> → 쓰는 원본을 vendor/ninja 로 먼저 옮긴다(한 번만)
import { copyFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const HERE = dirname(fileURLToPath(import.meta.url));
const VND = join(HERE, "vendor/ninja");
const OUT = join(HERE, "../../public/skinpacks/retro/topdown");

/** 이펙트 띠 — 칸 폭 cw · 칸 수 n 은 원본 Preview.gif 와 견줘 맞췄다(가로 칸 = 높이가 아니다) */
const FX = {
  explosion: { src: "FX/Elemental/Explosion/SpriteSheet.png", cw: 40, n: 9 },
  flam: { src: "FX/Elemental/Flam/SpriteSheet.png", cw: 25, n: 8 },
  ice: { src: "FX/Elemental/Ice/SpriteSheet.png", cw: 32, n: 10 },
  plant: { src: "FX/Elemental/Plant/SpriteSheet.png", cw: 30, n: 8 },
  rock: { src: "FX/Elemental/Rock/SpriteSheet.png", cw: 30, n: 14 },
  rockspike: { src: "FX/Elemental/RockSpike/SpriteSheet.png", cw: 54, n: 10 },
  thunder: { src: "FX/Elemental/Thunder/SpriteSheet.png", cw: 20, n: 8 },
  water: { src: "FX/Elemental/Water/SpriteSheet.png", cw: 40, n: 11 },
  pillar: { src: "FX/Elemental/WaterPillar/SpriteSheet.png", cw: 30, n: 9 },
  aura: { src: "FX/Magic/Aura/SpriteSheet.png", cw: 25, n: 5 },
  circle: { src: "FX/Magic/Circle/SpriteSheetSpark.png", cw: 32, n: 6 },
  ring: { src: "FX/Magic/Circle/SpriteSheetWhite.png", cw: 32, n: 4 },
  shield: { src: "FX/Magic/Shield/SpriteSheetYellow.png", cw: 24, n: 6 },
  spark: { src: "FX/Magic/Spark/SpriteSheet.png", cw: 27, n: 10 },
  spirit: { src: "FX/Magic/Spirit/SpriteSheetDouble.png", cw: 32, n: 5 },
  boost: { src: "FX/Magic/Boost/SpriteSheet.png", cw: 53, n: 8 },
  smoke: { src: "FX/Smoke/Smoke/SpriteSheet.png", cw: 32, n: 6 },
  dust: { src: "FX/Smoke/SmokeCircular/SpriteSheet.png", cw: 30, n: 8 },
  claw: { src: "FX/Attack/ClawDouble/SpriteSheet.png", cw: 32, n: 4 },
  // 베기 — 속성 색으로 더 굽는다(TONED)
  arc: { src: "FX/Slash/SpriteSheetArc.png", cw: 38, n: 6, toned: true },
  circ: { src: "FX/Slash/SpriteSheetCircular.png", cw: 54, n: 7, toned: true },
  big: { src: "FX/Slash/SpriteSheetSlash02.png", cw: 66, n: 6, toned: true },
  thin: { src: "FX/Slash/SpriteSheetSlash03.png", cw: 57, n: 4, toned: true },
  curve: { src: "FX/Attack/SlashCurved/SpriteSheet.png", cw: 32, n: 4, toned: true },
  cut: { src: "FX/Attack/Cut/SpriteSheet.png", cw: 32, n: 4, toned: true },
  cutx: { src: "FX/Attack/CutX/SpriteSheet.png", cw: 32, n: 4, toned: true },
  whirl: { src: "FX/Attack/CircularSlash/SpriteSheet.png", cw: 32, n: 4, toned: true },
  // 투사체(칸이 여럿이면 돌려 그린다)
  arrow: { src: "FX/Projectile/Arrow.png", cw: 13, n: 1 },
  orb: { src: "FX/Projectile/EnergyBall.png", cw: 16, n: 4 },
  fireball: { src: "FX/Projectile/Fireball.png", cw: 16, n: 4 },
  bigorb: { src: "FX/Projectile/BigEnergyBall.png", cw: 24, n: 4 },
  kunai: { src: "FX/Projectile/Kunai.png", cw: 14, n: 1 },
};
/** 속성 색 4단(어두움 → 밝음) — 베기 띠의 밝기를 이 사다리에 옮긴다. wind 는 원본 하늘색 그대로 */
const TONES = {
  blade: ["#4f5f82", "#a3b4d6", "#e6eeff", "#ffffff"],
  fire: ["#8a2a12", "#e0602a", "#ffb347", "#fff1c2"],
  earth: ["#6b4a1e", "#b88a3a", "#ecc66a", "#fff3c4"],
  light: ["#9c7410", "#e8c23a", "#fff08a", "#ffffff"],
  crimson: ["#5a0f22", "#b0203c", "#ff5a6e", "#ffd0d8"],
  void: ["#2e1450", "#6a34b0", "#b07cff", "#efe0ff"],
  ice: ["#2a5a8a", "#5fa8e0", "#bfe8ff", "#ffffff"],
  leaf: ["#21422a", "#3c7438", "#76b24a", "#e2f5a8"],
};

/** 손 무기 — SpriteInHand 는 칼끝이 아래(손잡이가 위). 활은 손 그림이 없어 Sprite(가로) */
const WEAPONS = {
  sword: "Items/WeaponCharacter/Sword/SpriteInHand.png",
  sword2: "Items/WeaponCharacter/BigSword/SpriteInHand.png",
  spear: "Items/WeaponCharacter/Lance/SpriteInHand.png",
  bow: "Items/WeaponCharacter/Bow/Sprite.png",
  bow2: "Items/WeaponCharacter/Bow2/Sprite.png",
  staff: "Items/WeaponCharacter/MagicWand/SpriteInHand.png",
};

/** 지형지물 — TilesetNature 에서 대략 칸을 잡고 투명 여백을 깎는다. [x, y, w, h] (원본 1배 도트) */
const NATURE = "Backgrounds/Tilesets/TilesetNature.png";
const PROPS = {
  "tree-round": [0, 0, 32, 32], "tree-pine": [32, 0, 32, 32], "tree-dead": [64, 0, 32, 32], "tree-bonsai": [96, 0, 32, 32],
  "tree-pink": [224, 0, 32, 32], "tree-green": [256, 0, 32, 32], "tree-lime": [288, 0, 32, 32],
  "grove-pine": [0, 32, 64, 48], "grove-green": [64, 32, 64, 48], "grove-pink": [192, 32, 64, 48], "grove-lime": [320, 32, 64, 48],
  "grove-dead": [0, 80, 64, 48], "rocks-brown": [192, 80, 64, 48], "rocks-gray": [256, 80, 64, 48],
  "stump": [0, 128, 32, 32], "stump-big": [32, 128, 32, 32], "tree-small": [96, 128, 32, 32],
  "rock-brown": [208, 128, 32, 32], "rock-gray": [256, 128, 32, 32],
  "boulder-brown": [272, 160, 64, 48], "boulder-gray": [272, 224, 64, 48], "cliff-brown": [336, 160, 32, 48], "cliff-gray": [336, 224, 32, 48],
  "crystal-teal": [112, 224, 32, 32], "crystal-rust": [144, 224, 32, 32], "crystal-blue": [112, 256, 32, 32],
  "bush": [0, 160, 16, 16], "bush2": [16, 160, 16, 16], "grass": [48, 160, 16, 16], "grass2": [64, 160, 16, 16], "fern": [128, 160, 16, 16],
  "flower-sun": [0, 176, 16, 16], "flower-sun2": [16, 176, 16, 16], "flower-red": [48, 176, 16, 16], "flower-white": [96, 176, 16, 16],
  "pond": [0, 192, 32, 32], "pond-snow": [32, 192, 32, 32],
  "oak-pink": [0, 288, 48, 48], "oak-green": [48, 288, 48, 48], "oak-orange": [144, 288, 48, 48],
};

if (process.argv[2] === "--import") {
  const src = process.argv[3];
  if (!src || !existsSync(src)) { console.error("팩 폴더를 주세요: --import <Ninja Adventure - Asset Pack>"); process.exit(1); }
  const files = [...Object.values(FX).map((f) => f.src), ...Object.values(WEAPONS), NATURE];
  for (const f of files) { mkdirSync(dirname(join(VND, f)), { recursive: true }); copyFileSync(join(src, f), join(VND, f)); }
  console.log(`vendor/ninja 로 ${files.length}개 옮김`);
  process.exit(0);
}

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const raw = async (file) => { const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { d: data, w: info.width, h: info.height }; };
const png = (f, path) => sharp(f.d, { raw: { width: f.w, height: f.h, channels: 4 } }).png({ compressionLevel: 9 }).toFile(path);

/** 밝기 → 4단 색. 반투명 칸은 알파 그대로. 쓰는 자리는 src/titans/topdown/skillFx.ts(스킬 · 장비 타격 · 무기 평타) */
function tone(f, ramp) {
  const d = Buffer.from(f.d), R = ramp.map(hex);
  // 원본의 밝기 폭을 재서 4단으로 고르게 나눈다
  let lo = 255, hi = 0;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 20) { const y = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; lo = Math.min(lo, y); hi = Math.max(hi, y); }
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] <= 20) continue;
    const y = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2], k = hi > lo ? (y - lo) / (hi - lo) : 1;
    const c = R[Math.min(3, Math.floor(k * 3.999))];
    d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2];
  }
  return { ...f, d };
}

/** 1도트 진갈색 외곽선 + 1도트 여백 — 주인공 · 몬스터 시트와 같은 결 */
const OL = [0x33, 0x19, 0x0c];
function outline(f) {
  const W = f.w + 2, H = f.h + 2, d = Buffer.alloc(W * H * 4);
  const A = (x, y) => x >= 0 && y >= 0 && x < f.w && y < f.h && f.d[(y * f.w + x) * 4 + 3] > 40;
  for (let y = -1; y <= f.h; y += 1) for (let x = -1; x <= f.w; x += 1) {
    const o = ((y + 1) * W + (x + 1)) * 4;
    if (A(x, y)) { f.d.copy(d, o, (y * f.w + x) * 4, (y * f.w + x) * 4 + 4); d[o + 3] = 255; continue; }
    if (A(x + 1, y) || A(x - 1, y) || A(x, y + 1) || A(x, y - 1)) { d[o] = OL[0]; d[o + 1] = OL[1]; d[o + 2] = OL[2]; d[o + 3] = 255; }
  }
  return { d, w: W, h: H };
}

async function main() {
  for (const sub of ["fx", "gear", "props"]) mkdirSync(join(OUT, sub), { recursive: true });
  const index = { format: 1, fx: {}, weapons: {}, props: {} };
  for (const [id, f] of Object.entries(FX)) {
    const file = join(VND, f.src);
    const img = await raw(file);
    const ch = img.h, n = Math.min(f.n, Math.floor(img.w / f.cw));
    await png(img, join(OUT, `fx/${id}.png`));
    index.fx[id] = { file: `topdown/fx/${id}.png`, cw: f.cw, ch, n };
    if (f.toned) for (const [t, ramp] of Object.entries(TONES)) {
      await png(tone(img, ramp), join(OUT, `fx/${id}-${t}.png`));
      index.fx[`${id}-${t}`] = { file: `topdown/fx/${id}-${t}.png`, cw: f.cw, ch, n };
    }
  }
  for (const [id, src] of Object.entries(WEAPONS)) {
    const o = outline(await raw(join(VND, src)));
    await png(o, join(OUT, `gear/w-${id}.png`));
    index.weapons[id] = { file: `topdown/gear/w-${id}.png`, w: o.w, h: o.h };
  }
  const nat = await raw(join(VND, NATURE));
  for (const [id, [x, y, w, h]] of Object.entries(PROPS)) {
    // 대략 칸 → 투명 여백 깎기
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) { if (nat.d[((y + j) * nat.w + (x + i)) * 4 + 3] > 20) { x0 = Math.min(x0, i); y0 = Math.min(y0, j); x1 = Math.max(x1, i); y1 = Math.max(y1, j); } }
    if (x1 < 0) { console.warn("빈 칸:", id); continue; }
    const cw = x1 - x0 + 1, chh = y1 - y0 + 1, d = Buffer.alloc(cw * chh * 4);
    for (let j = 0; j < chh; j += 1) nat.d.copy(d, j * cw * 4, ((y + y0 + j) * nat.w + (x + x0)) * 4, ((y + y0 + j) * nat.w + (x + x0 + cw)) * 4);
    await png({ d, w: cw, h: chh }, join(OUT, `props/${id}.png`));
    index.props[id] = { file: `topdown/props/${id}.png`, w: cw, h: chh };
  }
  // 지역 배경 원화(2026-12-11) — 나노바나나로 그린 세로 지도 한 장(vendor/nanobanana/bg-<지역>.webp)을 바닥 점(DOT 3) 격자로 줄인다.
  //   폭 BG_DOTS 점 ≈ 화면 폭 390 × √10 / 3 — 지도 한 장이 넓힌 사냥터 하나를 덮는다. 64색 팔레트로 도트 결을 맞춘다
  const BG_DOTS = 768, NB = join(HERE, "vendor/nanobanana");
  index.bg = {};
  mkdirSync(join(OUT, "bg"), { recursive: true });
  for (const area of ["meadow", "forest", "ruins", "volcano", "abyss", "steppe2", "desert2", "tundra", "citadel", "sky"]) {
    const src = join(NB, `bg-${area}.webp`);
    if (!existsSync(src)) continue;
    const meta = await sharp(src).metadata(), h = Math.round((BG_DOTS * meta.height) / meta.width);
    await sharp(src).resize(BG_DOTS, h, { kernel: "lanczos3" }).png({ palette: true, colors: 64, dither: 0, compressionLevel: 9 }).toFile(join(OUT, `bg/${area}.png`));
    index.bg[area] = { file: `topdown/bg/${area}.png`, w: BG_DOTS, h };
  }
  writeFileSync(join(OUT, "world.json"), JSON.stringify(index, null, 1) + "\n");
  console.log(`이펙트 ${Object.keys(index.fx).length} · 무기 ${Object.keys(index.weapons).length} · 지형지물 ${Object.keys(index.props).length} · 배경 ${Object.keys(index.bg).length} → ${OUT}`);
}
await main();
