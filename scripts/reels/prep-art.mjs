/**
 * 초원전사키우기 릴스(유도 광고 플레이어블) 그림 준비 (2026-12-14 2판) — 초원전사 그림만 작은 webp data URI 로.
 *   node scripts/reels/prep-art.mjs   → art-gen/out/reels/art.json  { sprites: { key: { src, w, h } } }
 * 1판은 "origin/main 에 있으면 된다"였다. 그런데 main 의 도트 팩에는 옛 그림(꼬마 동료 · 탈것 · 펫 · 성문 배경 · 대장간 검 · 유물 · 곡 표지)이 남아 있어
 * 사용자가 "최신 리소스가 아니다, 초원전사키우기 리소스 기준으로만"이라고 했다. 그래서 출처를 허용 목록(ALLOW · STEPPE_IDS)으로 묶고, 밖을 읽으면 멈춘다.
 *   origin/main — 말가이 시트(src/ui/malgai-*) · public/mongol-px · mongol-reference-sheet(아이콘 칸) · 탑뷰 지역 지도 · 팩의 초원 짐승 여섯(e8f7dd98)
 *   HEAD(로컬 커밋) — 사용자 나노바나나 2 시안 26~45 를 오린 vendor/nanobanana/hunter/**(reels/ 는 이 릴스용) · 38888899 가 시안 그림으로 구운 팩 시트 넷
 * 시안 한 장짜리 그림(동료 · 펫 · 탈것 · 게르 골렘 · 초원 늑대)은 own-derive.mjs 와 같은 방식(늘이기 · 기울이기 · 옮기기만)으로 동작 칸을 만든다.
 * 키 = <id>:<동작>:<칸>. 아군 · 탈것은 오른쪽, 몬스터 · 대장은 왼쪽, 펫은 장면이 뒤집어 그리므로(pet-hatch flip) 왼쪽으로 굽는다.
 */
import sharp from "sharp";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";

const MAIN = "origin/main", LOCAL = "HEAD";
const OUT = "art-gen/out/reels";
mkdirSync(OUT, { recursive: true });
const sprites = {};
const used = new Set();

const ALLOW = [
  /^src\/ui\/malgai-(combat|horse)-v2\.png$/, /^src\/ui\/mongol-reference-sheet\.png$/,
  /^public\/mongol-px\//, /^public\/skinpacks\/retro\/topdown\/bg\//, /^public\/skinpacks\/retro\/manifest\.json$/,
  /^scripts\/retro\/vendor\/nanobanana\/hunter\//,
];
// 팩 시트는 초원 그림으로 바뀐 id 만 — 셋(sf-mushy · goblin-shaman · sf-eyeplant)은 main 과 로컬이 둘 다 바꿨고 main(사용자 쪽)을 따른다
const STEPPE_IDS = {
  [MAIN]: ["sf-mushy", "goblin-shaman", "sf-eyeplant", "frost-wolf", "shadow-wolf-clean", "stone-troll"],
  [LOCAL]: ["armored-ogre", "thorn-boar-king", "wolf-king-clean", "abyss-titan"],
};
/** ref 트리의 파일 — 허용 목록 밖이거나 없으면 멈춘다(옛 그림으로 대신하지 않는다) */
function live(path, ref = MAIN, packOk = false) {
  if (!packOk && !ALLOW.some((re) => re.test(path))) throw new Error(`초원 그림 허용 목록 밖: ${path}`);
  used.add(`${ref === MAIN ? "main" : "local"}  ${path}`);
  return execFileSync("git", ["show", `${ref}:${path}`], { maxBuffer: 256 << 20 });
}
const MAN = { [MAIN]: JSON.parse(live("public/skinpacks/retro/manifest.json", MAIN)), [LOCAL]: JSON.parse(live("public/skinpacks/retro/manifest.json", LOCAL)) };
function packSheet(id) {
  const ref = STEPPE_IDS[MAIN].includes(id) ? MAIN : STEPPE_IDS[LOCAL].includes(id) ? LOCAL : null;
  if (!ref) throw new Error(`초원 그림이 아닌 팩 id: ${id}`);
  const f = MAN[ref].bosses?.[id] ?? MAN[ref].monsters[id];
  return live(`public/skinpacks/retro/${f}`, ref, true);
}
const HUNTER = "scripts/retro/vendor/nanobanana/hunter/";
const cut = (rel) => live(HUNTER + rel, LOCAL);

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
/** 칸 묶음 → 한 합집합 상자로 잘라 height 로. 발이 칸마다 흔들리지 않는다. o.tint 금빛 입히기 */
async function framesToSprites(id, frames, height, o = {}) {
  const boxes = (await Promise.all(frames.map(([, , b]) => bbox(b)))).filter(Boolean);
  const u = boxes.reduce((m, b) => ({ x0: Math.min(m.x0, b.x0), x1: Math.max(m.x1, b.x1), y0: Math.min(m.y0, b.y0), y1: Math.max(m.y1, b.y1) }), { x0: 1e9, x1: -1, y0: 1e9, y1: -1 });
  const cw = u.x1 - u.x0, ch = u.y1 - u.y0;
  const w = Math.max(1, Math.round((cw / ch) * height));
  const kernel = height > ch ? "nearest" : "lanczos3";   // 도트는 키울 때 번지지 않게
  for (const [a, n, b] of frames) {
    let png = await sharp(b).extract({ left: u.x0, top: u.y0, width: cw, height: ch }).resize(w, height, { kernel }).png().toBuffer();
    if (o.tint) png = await sharp(png).modulate({ brightness: 1.12, saturation: 1.35 }).tint(o.tint).png().toBuffer();
    sprites[`${id}:${a}:${n}`] = { src: await uri(png), w, h: height };
  }
}
async function character(id, buf, cols, rows, plan, height, o = {}) {
  const frames = await Promise.all(plan.map(async ([a, n, c, r]) => [a, n, await cell(buf, cols, rows, c, r)]));
  await framesToSprites(id, frames, height, o);
}

/**
 * 한 장 → 동작 칸(own-derive.mjs 와 같은 변환 — 점 하나 새로 칠하지 않고 최근접 재표본만).
 * 원본 변환값은 도트 크기(키 50점 안팎) 기준이라 k = 키/50 배로 키운다. face: 그림이 보는 쪽 — 공격은 그쪽으로 늘어난다
 */
async function derive(buf, face) {
  const { data: S, info } = await sharp(buf).ensureAlpha().trim({ threshold: 0 }).raw().toBuffer({ resolveWithObject: true });
  const w = info.width, h = info.height, k = h / 50, PAD = Math.round(5 * k), W = w + PAD * 2, H = h + PAD + Math.round(2 * k);
  const bx = PAD + w / 2, by = H - Math.round(2 * k), dir = face === "right" ? -1 : 1;
  const frame = async (sx, sy, kx, dx, dy) => {
    const D = Buffer.alloc(W * H * 4);
    kx *= k * dir; dx *= k * dir; dy *= k;
    for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
      const ly = (y - dy - by) / sy, lx = (x - dx - bx + kx * (-ly / h)) / sx;
      const uu = Math.floor(lx + w / 2), v = Math.floor(ly + h);
      if (uu < 0 || v < 0 || uu >= w || v >= h) continue;
      S.copy(D, (y * W + x) * 4, (v * w + uu) * 4, (v * w + uu) * 4 + 4);
    }
    return sharp(D, { raw: { width: W, height: H, channels: 4 } }).png().toBuffer();
  };
  const JOBS = {
    idle: [[1, 1, 0, 0, 0], [1.02, 0.975, 0, 0, 0], [1.035, 0.955, 0, 0, 0], [1.02, 0.975, 0, 0, 0]],
    walk: [[0.98, 1.03, 0, 0, -2], [1, 1, 0, 0, -3], [1.04, 0.95, 0, 0, 0], [1, 1, 0, 0, -1]],
    attack: [[0.97, 1.02, -3, 2, 0], [1.08, 0.96, 4, -4, 0], [1.02, 0.99, 1, -1, 0], [1, 1, 0, 0, 0]],
    hit: [[1.04, 0.95, -2, 3, 0], [1, 1, 0, 1, 0]],
  };
  const out = [];
  for (const [a, list] of Object.entries(JOBS)) for (const [n, args] of list.entries()) out.push([a, n, await frame(...args)]);
  return out;
}
/** 한 장 캐릭터 — 그림이 보는 쪽(srcFace)과 화면에서 볼 쪽(face)이 다르면 먼저 뒤집는다 */
async function single(id, buf, height, srcFace, face, o = {}) {
  const src = srcFace === face ? buf : await sharp(buf).flop().png().toBuffer();
  await framesToSprites(id, await derive(src, face), height, o);
}
async function flat(key, buf, height, opts = {}) {
  let b = await (opts.trim !== false ? sharp(buf).trim({ threshold: 1 }) : sharp(buf)).png().toBuffer();
  if (opts.tint) b = await sharp(b).tint(opts.tint).png().toBuffer();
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

/** mongol-reference-sheet 의 아이콘 칸 — 바탕 체크 무늬가 구워진 불투명 그림이라, 가운데에서 바깥으로 걸어 체크 무늬(밝은 무채색 8점 이상)에 닿는 곳까지를 칸으로 본다 */
const REF = live("src/ui/mongol-reference-sheet.png");
const REFRAW = await sharp(REF).raw().toBuffer({ resolveWithObject: true });
function refEdge(cx, cy, dx, dy) {
  const { data, info } = REFRAW, ch = info.channels;
  const checker = (x, y) => { const i = (y * info.width + x) * ch, r = data[i], g = data[i + 1], b = data[i + 2]; return Math.min(r, g, b) > 150 && Math.max(r, g, b) - Math.min(r, g, b) < 14; };
  let x = cx, y = cy, run = 0;
  while (x > 0 && y > 0 && x < info.width - 1 && y < info.height - 1) {
    x += dx; y += dy;
    run = checker(x, y) ? run + 1 : 0;
    if (run >= 8) return dx ? x - dx * 8 : y - dy * 8;
  }
  return dx ? x : y;
}
async function refTile(cx, cy, cutBottom = 0) {
  const L = refEdge(cx, cy, -1, 0), R = refEdge(cx, cy, 1, 0), T = refEdge(cx - 22, cy, 0, -1), B = refEdge(cx - 22, cy, 0, 1);
  const h = B - T + 1;
  return sharp(REF).extract({ left: L, top: T, width: R - L + 1, height: Math.round(h * (1 - cutBottom)) }).png().toBuffer();
}
const RT = {   // 칸 가운데(1408×768 시트 좌표)
  sword1: [73, 558], sword2: [73, 630], helmet: [371, 630], armor: [443, 630], shoulder: [515, 630], gloves: [587, 630], boots: [659, 630],
  redSword: [73, 702], fire: [371, 702], stone: [517, 360],
};
const range = (n) => [...Array(n).keys()];

// ── 주인공 — 말가이 검 시트. 대기 · 걷기 4칸, 베기 4칸을 8칸 키에 두 번씩(장면이 hero:attack:5 를 직접 쓴다)
await character("hero", live("src/ui/malgai-combat-v2.png"), 4, 4, [...range(4).map((n) => ["idle", n, n, 0]), ...range(4).map((n) => ["walk", n, n, 1]), ...range(8).map((n) => ["attack", n, n >> 1, 2])], 150);
// 말 탄 주인공 — 게임 탑뷰가 밤색 말(horse)을 탔을 때 그리는 그 시트(TopdownField horseHero). 대기는 게임처럼 첫 칸에 멈춘다
await character("ride-horse", live("src/ui/malgai-horse-v2.png"), 4, 2, [...range(4).map((n) => ["idle", n, 0, 0]), ...range(4).map((n) => ["walk", n, n, 0]), ...range(4).map((n) => ["attack", n, n, 1])], 190);

// ── 몬스터 · 대장 — 팩 시트 4×4(대기 · 준비 · 공격 · 피격). 왼쪽을 본다(팩이 그렇게 구웠다)
const MONPLAN = [...range(4).map((n) => ["idle", n, n, 0]), ...range(4).map((n) => ["attack", n, n, 2]), ...[0, 1].map((n) => ["hit", n, n, 3])];
for (const id of STEPPE_IDS[MAIN]) await character(id, packSheet(id), 4, 4, MONPLAN, 130);
for (const id of STEPPE_IDS[LOCAL]) await character(id, packSheet(id), 4, 4, MONPLAN, 200);
// 황금 몬스터 — 초원 마멋에 금빛을 입힌다
await character("golden-marmot", packSheet("sf-mushy"), 4, 4, MONPLAN, 130, { tint: { r: 255, g: 206, b: 72 } });
// 시안 한 장 몬스터 — 게르 골렘(정면) · 초원 늑대(38888899 가 이미 왼쪽으로 뒤집어 둔 한 장)
await single("ger-golem", cut("mon/ger-golem.png"), 200, "left", "left");
await single("meadow-wolf", cut("mon/meadow-wolf.png"), 130, "left", "left");

// ── 동료 — 시안 26 · 27 (오른쪽을 본다)
for (const [id, file, h] of [["young-archer", "ally/young-archer", 120], ["earth-dragon-knight", "ally/earth-dragon-knight", 130], ["falcon", "pet/falcon", 96], ["falcon-fly", "pet/falcon-fly", 96], ["wolf-pup", "pet/wolf-pup", 92], ["tengri-cloud", "pet/tengri-cloud", 92], ["tengri-orb", "pet/tengri-orb", 96]]) {
  await single(id, cut(`reels/${file}.png`), h, "right", "right");
}
// ── 펫 — 장면이 flip 으로 오른쪽을 보게 그리므로 왼쪽으로 굽는다
for (const [id, file] of [["pet-falcon", "pet/falcon"], ["pet-wolf-pup", "pet/wolf-pup"], ["pet-tengri", "pet/tengri-cloud"]]) await single(id, cut(`reels/${file}.png`), 120, "right", "left");
// ── 탈것 카드 — 시안 38 조랑말(왼쪽을 봄) · 31 붉은 늑대를 푸른 늑대 색으로 · 31 천상의 백마
await single("mount-pony", cut("reels/mount/pony.png"), 120, "left", "right");
await single("mount-blue-wolf", await sharp(cut("reels/mount/red-wolf.png")).modulate({ hue: 215, saturation: 0.55, brightness: 1.15 }).png().toBuffer(), 120, "right", "right");
await single("mount-white-horse", cut("reels/mount/white-horse.png"), 120, "right", "right");

// ── 아이콘 · 장비 · 무기
await flat("acorn", live("public/mongol-px/icons/currencies/gold.png"), 64);   // 골드 = CurrencyIcon gold
await flat("gem", live("public/mongol-px/icons/currencies/gem.png"), 48);
await flat("chest", cut("ui/chest.png"), 90);
await flat("stone", await refTile(...RT.stone, 0.42), 48);   // 강화석 칸 — 아래 글자 줄은 뺀다
await flat("gear:bow-3", live("public/mongol-px/icons/weapons/bow.png"), 90);
await flat("gear:spear-3", live("public/mongol-px/icons/weapons/spear.png"), 90);
await flat("gear:staff-3", live("public/mongol-px/icons/weapons/staff.png"), 90);
await flat("gear:shoulder-dragon", cut("reels/gear/mythic-shoulder.png"), 110);
// 세트 파츠 — 기사(검) 세트 = 시안 26 신화 장비, 다른 무기 세트 = 참고 시트 칸(활 · 지팡이의 투구 · 갑옷은 mongol-px 칸)
for (const p of ["helmet", "armor", "gloves", "boots", "shoulder"]) {
  await flat(`gear:set-sword-${p}`, cut(`reels/gear/mythic-${p}.png`), 72);
  await flat(`gear:set-spear-${p}`, await refTile(...RT[p]), 72);
  for (const k of ["bow", "staff"]) await flat(`gear:set-${k}-${p}`, p === "helmet" || p === "armor" ? live(`public/mongol-px/icons/gear/${p}.png`) : await refTile(...RT[p]), 72);
}
// 대장간 검 — 새 모습 단계(+3 · +6 · +9 · +12 · +14, titans/weapons WEAPON_GRADE_LEVELS)마다 초원 검 칸 하나씩, +14 부터 금빛 검기 칸
{
  const looks = [await refTile(...RT.sword1), await refTile(...RT.sword2), live("public/mongol-px/icons/weapons/sword.png"), await refTile(...RT.redSword), cut("reels/gear/mythic-sword.png"), live("public/mongol-px/icons/skills/slash.png")];
  const band = (lv) => (lv < 3 ? 0 : lv < 6 ? 1 : lv < 9 ? 2 : lv < 12 ? 3 : lv < 14 ? 4 : 5);
  for (let l = 0; l < 16; l += 1) await flat(`drum:${l}`, looks[band(l)], 150);
}
// 화살 — 시안 45 의 날아가는 화살. 원소 화살은 같은 그림에 색을 입힌다
{
  const arrow = cut("reels/fx/arrow.png");
  await flat("arrow:basic", arrow, 14);
  for (const [k, c] of [["fire", { r: 255, g: 140, b: 60 }], ["ice", { r: 120, g: 220, b: 255 }], ["bolt", { r: 255, g: 230, b: 90 }]]) await flat(`arrow:${k}`, arrow, 14, { tint: c });
}
// 스킬 — 참고 시트 불 칸 · 시안 빙결 · mongol-px 번개 · 날개 · 시안 폭발(운석)
await flat("skill:fire", await refTile(...RT.fire), 72);
await flat("skill:ice", cut("status/st-freeze.png"), 72);
await flat("skill:bolt", live("public/mongol-px/icons/skills/lightning.png"), 72);
await flat("skill:holy", live("public/mongol-px/icons/skills/wings.png"), 72);
await flat("skill:meteor", cut("fx/boom.png"), 72);
// 유물 — 불 계열 셋(태양 날개 · 불꽃 문장 · 붉은 검기)과 다른 계열 여섯(시안 33 훈장 · 28 번개 오라 · 고대 유물 · mongol-px 깃털)
for (const [k, b] of [["sun-wings", cut("reels/relic/sun-moon-wings.png")], ["burn-crest", cut("status/st-burn.png")], ["red-slash", cut("fx/slash-red.png")],
  ["silver-fox", cut("reels/relic/medal-silver-fox.png")], ["bronze-eagle", cut("reels/relic/medal-bronze-eagle.png")], ["gold-lion", cut("reels/relic/medal-gold-lion.png")],
  ["lightning-aura", cut("reels/relic/lightning-aura.png")], ["sky-feather", live("public/mongol-px/icons/currencies/feather.png")], ["ancient-relic", cut("reels/relic/ancient-relic.png")]]) await flat(`relic:${k}`, b, 76);

// ── 배경 — 사냥터 지역 = 몽골 배경 다섯(사냥터 stage 배경과 같은 그림), 전장의 북 = 카라코룸 성
const AREA_BG = { meadow: "area1-steppe", forest: "area2-gobi", ruins: "area3-altai", volcano: "area4-karakoram", abyss: "area5-tengri" };
for (const [k, a] of Object.entries(AREA_BG)) await backdrop(`bg:${k}`, live(`public/mongol-px/backgrounds/${a}/backdrop.png`));
await backdrop("bg:beat", live("public/mongol-px/backgrounds/area4-karakoram/backdrop.png"));
// 성문 방어 = 위에서 본 지역 지도(초원 · 고비) + 성문 줄(GATE_Y 312)에 선 게르 진지. 그림 크기 = 화면 G.bg(-60, 526) 칸의 2배
{
  const W = 720, H = 1052, gateImgY = (312 + 60) * 2;
  const ger = cut("reels/camp/ger.png"), tent = cut("reels/camp/tent.png");
  const place = async (buf, cx, h) => { const r = await sharp(buf).resize({ height: h }).png().toBuffer(); const m = await sharp(r).metadata(); return { input: r, left: Math.round(cx - m.width / 2), top: gateImgY + 22 - h }; };
  for (const [key, map] of [["bg:dam1", "meadow"], ["bg:dam3", "forest"]]) {
    const ground = await sharp(live(`public/skinpacks/retro/topdown/bg/${map}.png`)).resize({ width: W, kernel: "nearest" }).png().toBuffer();
    const gm = await sharp(ground).metadata();
    const base = await sharp(ground).extract({ left: 0, top: Math.max(0, gm.height - H), width: W, height: Math.min(H, gm.height) }).resize(W, H, { fit: "cover" }).png().toBuffer();
    const camp = [await place(tent, 40, 92), await place(ger, 260, 120), await place(ger, 460, 120), await place(tent, 680, 92)];
    sprites[key] = { src: await uri(await sharp(base).composite(camp).png().toBuffer(), 72), w: W, h: H };
  }
}
// 로고 = 앱 아이콘
await flat("logo", live("public/mongol-px/icons/app-icon.png"), 128, { trim: false });

const json = JSON.stringify({ sprites });
writeFileSync(`${OUT}/art.json`, json);
writeFileSync(`${OUT}/sources.txt`, [...used].sort().join("\n") + "\n");
console.log("sprites", Object.keys(sprites).length, "bytes", json.length, "sources", used.size, `(main ${[...used].filter((u) => u.startsWith("main")).length} · local ${[...used].filter((u) => u.startsWith("local")).length})`);
