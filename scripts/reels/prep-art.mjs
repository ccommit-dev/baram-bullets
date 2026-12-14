/**
 * 초원전사키우기 릴스(유도 광고 플레이어블) 그림 준비 (2026-12-14) — 라이브(origin/main)에 올라간 게임 그림만 작은 webp data URI 로.
 *   node scripts/reels/prep-art.mjs   → art-gen/out/reels/art.json  { sprites: { key: { src, w, h } } }
 * 그림은 전부 `git show origin/main:<경로>` 로 읽는다 — 아직 올리지 않은 로컬 그림이 광고에 새어 들지 않게.
 *   주인공 = src/ui/malgai-combat-v2.png(4×4: 대기 · 달리기 · 오른쪽 베기 · 아래 베기), 말 탄 주인공 = malgai-horse-v2.png(4×2: 달리기 · 베기)
 *   동료 · 몬스터 · 대장 · 탈것 · 펫 = 도트 스킨 팩(public/skinpacks/retro) 시트, 아이콘 · 유물 · 장비 = 팩 files 표, 배경 · 로고 · 골드 = public/mongol-px
 * 팩 시트는 게임 칸 배치를 줄인 것이라 칸 = 넓이/열 · 높이/행. 캐릭터는 쓰는 칸들의 합집합 상자로 잘라 발이 칸마다 흔들리지 않게 한다. 키 = <id>:<동작>:<칸>
 */
import sharp from "sharp";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";

const REF = "origin/main";
const OUT = "art-gen/out/reels";
mkdirSync(OUT, { recursive: true });
const sprites = {};
const used = new Set();

/** 라이브 트리의 파일 — 없으면 멈춘다(옛 그림으로 대신하지 않는다) */
function live(path) {
  used.add(path);
  return execFileSync("git", ["show", `${REF}:${path}`], { maxBuffer: 256 << 20 });
}
const MAN = JSON.parse(live("public/skinpacks/retro/manifest.json").toString("utf8"));
const PACK = "public/skinpacks/retro/";
/** 게임 경로(public 기준) → 팩이 주는 파일 */
function packFile(rel) {
  const f = MAN.files[rel];
  if (!f) throw new Error(`팩 files 에 없음: ${rel}`);
  return live(PACK + f);
}
function sheetOf(section, id) {
  const f = MAN[section]?.[id];
  if (!f) throw new Error(`팩 ${section} 에 없음: ${id}`);
  return live(PACK + f);
}

const uri = async (buf, q = 80) => "data:image/webp;base64," + (await sharp(buf).webp({ quality: q, alphaQuality: 90 }).toBuffer()).toString("base64");
async function bbox(buf) {
  const { data, info } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let x0 = info.width, x1 = -1, y0 = info.height, y1 = -1;
  for (let y = 0; y < info.height; y += 1) for (let x = 0; x < info.width; x += 1) if (data[(y * info.width + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return x1 < 0 ? null : { x0, x1: x1 + 1, y0, y1: y1 + 1 };
}
/** 시트의 (열, 행) 칸 — 칸 경계가 정수가 아니면 내림해 옆 칸이 번지지 않게 */
async function cell(buf, cols, rows, c, r) {
  const m = await sharp(buf).metadata();
  const L = Math.floor((c * m.width) / cols), T = Math.floor((r * m.height) / rows);
  const R = Math.floor(((c + 1) * m.width) / cols), B = Math.floor(((r + 1) * m.height) / rows);
  return sharp(buf).extract({ left: L, top: T, width: R - L, height: B - T }).png().toBuffer();
}

/**
 * 캐릭터 — frames: [[동작, 칸 번호, 열, 행], …] 을 한 합집합 상자로 잘라 height 로.
 * flip: 오른쪽을 보게(아군) 또는 왼쪽을 보게(적) 맞추려 뒤집는다
 */
async function character(id, buf, cols, rows, frames, height, flip = false) {
  const cells = await Promise.all(frames.map(([, , c, r]) => cell(buf, cols, rows, c, r)));
  const boxes = (await Promise.all(cells.map(bbox))).filter(Boolean);
  const u = boxes.reduce((m, b) => ({ x0: Math.min(m.x0, b.x0), x1: Math.max(m.x1, b.x1), y0: Math.min(m.y0, b.y0), y1: Math.max(m.y1, b.y1) }), { x0: 1e9, x1: -1, y0: 1e9, y1: -1 });
  const cw = u.x1 - u.x0, ch = u.y1 - u.y0;
  const w = Math.max(1, Math.round((cw / ch) * height));
  const kernel = height > ch ? "nearest" : "lanczos3";   // 도트는 키울 때 번지지 않게
  for (let i = 0; i < frames.length; i += 1) {
    const [a, n] = frames[i];
    let img = sharp(cells[i]).extract({ left: u.x0, top: u.y0, width: cw, height: ch }).resize(w, height, { kernel });
    if (flip) img = img.flop();
    sprites[`${id}:${a}:${n}`] = { src: await uri(await img.png().toBuffer()), w, h: height };
  }
}
async function flat(key, buf, height, opts = {}) {
  let img = sharp(buf);
  if (opts.trim !== false) img = img.trim({ threshold: 1 });
  const b = await img.png().toBuffer();
  const m = await sharp(b).metadata();
  const w = Math.round((m.width / m.height) * height);
  const r = sharp(b).resize(w, height, { kernel: height > m.height ? "nearest" : "lanczos3" });
  sprites[key] = { src: await uri(await r.png().toBuffer()), w, h: height };
}
/** 배경 — 엔진이 칸에 맞춰 가운데 · 아래 기준으로 잘라 그린다(G.bg). 도트라 키울 때 nearest */
async function backdrop(key, buf, scale = 2, q = 72) {
  const m = await sharp(buf).metadata();
  const w = m.width * scale, h = m.height * scale;
  sprites[key] = { src: await uri(await sharp(buf).resize(w, h, { kernel: "nearest" }).png().toBuffer(), q), w, h };
}

const range = (n) => [...Array(n).keys()];
// 팩 시트 칸 배치(게임 ANIM_LAYOUT 을 줄인 것) — 동료 8×4(대기 · 걷기 · 공격 · 피격), 몬스터 · 대장 · 펫 4×4(대기 · 준비 · 공격 · 피격), 탈것 6×4(대기 · 걷기 · 공격 · 방어)
const ALLY = { cols: 8, rows: 4, row: { idle: 0, walk: 1, attack: 2, hit: 3 } };
const MON = { cols: 4, rows: 4, row: { idle: 0, attack: 2, hit: 3 } };
const plan = (layout, acts) => Object.entries(acts).flatMap(([a, idx]) => idx.map((n) => [a, n, n, layout.row[a]]));
// 팩에서 거울로 구운 몬스터 — 게임이 그릴 때 다시 뒤집는다(SpriteArt FLIP_MONSTERS · draw.ts FLIP_RIGHT_FACING). 릴스도 왼쪽을 보게 되돌린다
const BAKED_MIRROR = new Set(["fire-demon", "thorn-boar-king", "flame-wyvern-clean", "lava-drake"]);
async function monster(key, art, height, section = "monsters", acts = { idle: range(4), attack: range(4), hit: [0, 1] }) {
  await character(key, sheetOf(section, art), MON.cols, MON.rows, plan(MON, acts), height, BAKED_MIRROR.has(art));
}

// 주인공 — 말가이 검 시트. 대기 · 걷기 4칸, 베기 4칸을 8칸 키에 두 번씩(장면이 hero:attack:5 를 직접 쓴다)
{
  const buf = live("src/ui/malgai-combat-v2.png");
  const frames = [...range(4).map((n) => ["idle", n, n, 0]), ...range(4).map((n) => ["walk", n, n, 1]), ...range(8).map((n) => ["attack", n, n >> 1, 2])];
  await character("hero", buf, 4, 4, frames, 150);
}
// 말 탄 주인공 — 게임 탑뷰가 밤색 말(horse)을 탔을 때 그리는 그 시트(TopdownField horseHero). 대기는 게임처럼 첫 칸에 멈춘다
{
  const buf = live("src/ui/malgai-horse-v2.png");
  const frames = [...range(4).map((n) => ["idle", n, 0, 0]), ...range(4).map((n) => ["walk", n, n, 0]), ...range(4).map((n) => ["attack", n, n, 1])];
  await character("ride-horse", buf, 4, 2, frames, 190);
}
// 동료 — 팩 동료 시트(오른쪽을 본다)
for (const id of ["mia", "leon", "sera", "garen"]) await character(id, sheetOf("allies", id), ALLY.cols, ALLY.rows, plan(ALLY, { idle: [0, 2, 4], attack: [0, 2, 4, 6], walk: [0, 2, 4] }), 120);
await character("ari", sheetOf("allies", "ari"), ALLY.cols, ALLY.rows, plan(ALLY, { idle: [0, 2, 4], attack: [0, 2, 4, 6] }), 130);
for (const id of ["toto", "kiki", "momo", "bobo"]) await character(id, sheetOf("allies", id), ALLY.cols, ALLY.rows, plan(ALLY, { idle: [0, 2, 4] }), 120);
// 몬스터 — 게임의 늑대(kind wolf)는 shadow-wolf-clean 그림, 황금 몬스터는 황금사자(golden-lion-clean)
for (const id of ["slime", "goblin"]) await monster(id, id, 130);
await monster("wolf", "shadow-wolf-clean", 130, "monsters", { idle: range(4), hit: [0, 1] });
await monster("golden-lion-clean", "golden-lion-clean", 130);
for (const id of ["armored-ogre", "dragon"]) await monster(id, id, 200);
// 대장 — 대장 시트가 있으면 그것(게임 BOSS_ASSET), 없으면 몬스터 시트
for (const id of ["moss-golem-clean", "moon-wolf-king-clean", "wolf-king-clean", "flame-wyvern-clean", "abyss-titan", "thorn-boar-king", "ancient-treant", "ruin-sentinel"]) await monster(id, id, 200, MAN.bosses[id] ? "bosses" : "monsters");
// 탈것 카드 — 팩 탈것 시트 대기 4칸(6×4). 왼쪽을 보는 시트라 오른쪽으로 뒤집는다
for (const id of ["mount-horse", "mount-deer", "mount-wolf", "mount-drake"]) await character(id, sheetOf("monsters", id), 6, 4, range(4).map((n) => ["idle", n, n, 0]), 120, true);
// 펫 — 팩 펫 시트
for (const id of ["pet-slime", "pet-goblin", "pet-wolf"]) await monster(id, id, 120, "monsters", { idle: range(4), hit: [0, 1] });

// 아이콘 · 장비 · 유물 — 팩 files 표(게임 경로 → 팩 파일)
for (let l = 0; l < 16; l += 1) await flat(`drum:${l}`, packFile(`forge/swords/s${String(l).padStart(2, "0")}.png`), 150);
await flat("acorn", live("public/mongol-px/icons/currencies/gold.png"), 64);   // 골드 = CurrencyIcon gold
await flat("gem", packFile("ui/attendance/gem.png"), 48);                     // 붉은 보석 = CurrencyIcon gem
await flat("chest", packFile("ui/attendance/event-chest.png"), 90);
await flat("stone", packFile("ui/attendance/enhance-stone.png"), 48);
for (const g of ["helmet-3", "armor-3", "boots-3", "bow-3", "staff-3", "spear-3"]) await flat(`gear:${g}`, packFile(`titans/gear/${g}.png`), 90);
await flat("gear:shoulder-dragon", packFile("titans/gear/shoulder-dragon.png"), 110);
for (const k of ["sword", "spear", "bow", "staff"]) for (const p of ["helmet", "armor", "gloves", "boots", "shoulder"]) await flat(`gear:set-${k}-${p}`, packFile(`titans/gear/set-${k}-${p}.png`), 72);
for (const a of ["basic", "fire", "ice", "bolt"]) await flat(`arrow:${a}`, packFile(`dodge/arrows/${a}.png`), 14);
for (const k of ["fire", "ice", "meteor", "bolt", "holy"]) await flat(`skill:${k}`, packFile(`dodge/skills/${k}.png`), 72);
for (const r of ["ember-spark", "ember-ring", "lava-heart", "sun-core", "frost-horn", "king-scepter", "kingfisher-feather", "pinwheel", "bronze-shovel", "star-arrow"]) await flat(`relic:${r}`, packFile(`titans/relics/${r}.png`), 76);
await flat("cover:plasma-gun", packFile("beat/covers/plasma-gun.png"), 96, { trim: false });

// 배경 — 사냥터 지역 = 몽골 배경 다섯(사냥터 stage 배경과 같은 그림), 초원 수비전 = 팩 성문 배경, 전장의 북 = 팩 무대
const AREA_BG = { meadow: "area1-steppe", forest: "area2-gobi", ruins: "area3-altai", volcano: "area4-karakoram", abyss: "area5-tengri" };
for (const [k, a] of Object.entries(AREA_BG)) await backdrop(`bg:${k}`, live(`public/mongol-px/backgrounds/${a}/backdrop.png`));
for (const n of [1, 3]) await backdrop(`bg:dam${n}`, packFile(`dodge/bg/s${n}.webp`), 1, 70);
await backdrop("bg:beat", packFile("beat/bg/stage.webp"), 1, 72);
// 로고 = 앱 아이콘
await flat("logo", live("public/mongol-px/icons/app-icon.png"), 128, { trim: false });

const json = JSON.stringify({ sprites });
writeFileSync(`${OUT}/art.json`, json);
writeFileSync(`${OUT}/sources.txt`, [...used].sort().join("\n") + "\n");
console.log("sprites", Object.keys(sprites).length, "bytes", json.length, "sources", used.size, `(${REF})`);
