/**
 * 초원전사키우기 릴스(유도 광고 플레이어블) 그림 준비 (2026-12-14 2판) — 초원전사 그림만 작은 webp data URI 로.
 *   node scripts/reels/prep-art.mjs   → art-gen/out/reels/art.json  { sprites: { key: { src, w, h } } }
 * 1판은 "origin/main 에 있으면 된다"였다. 그런데 main 의 도트 팩에는 옛 그림(꼬마 동료 · 탈것 · 펫 · 성문 배경 · 대장간 검 · 유물 · 곡 표지)이 남아 있어
 * 사용자가 "최신 리소스가 아니다, 초원전사키우기 리소스 기준으로만"이라고 했다. 그래서 출처를 허용 목록(ALLOW · STEPPE_IDS)으로 묶고, 밖을 읽으면 멈춘다.
 *   origin/main — 말가이 시트(src/ui/malgai-*) · public/mongol-px · mongol-reference-sheet(아이콘 칸) · 탑뷰 지역 지도 · 팩의 초원 짐승(creatures-steppe-1~4 로 다시 그린 id, vendor-monsters.mjs 6판)
 *   HEAD(로컬 커밋) — 사용자 나노바나나 2 시안 26~45 를 오린 vendor/nanobanana/hunter/**(reels/ 는 이 릴스용)
 * 시안 한 장짜리 그림(동료 · 펫 · 탈것 · 게르 골렘 · 초원 늑대)은 own-derive.mjs 와 같은 방식(늘이기 · 기울이기 · 옮기기만)으로 동작 칸을 만든다.
 * 3판(2026-12-14 저녁): 게임이 같은 초원 그림을 갖게 되어(동료 77명 · 12-11 유물 · 펫 · 탈것 · 세트 파츠 · 성문 방어 대장) 그 자리는 게임 팩 파일을 그대로 읽는다 — HEAD 의 public/skinpacks/retro(gameFile · gameSheet · 동료 시트).
 *   대장간 검 · 무기 칩은 게임이 그리는 등급 아이콘이다. 2026-12-14 몽골 픽셀 아이콘(main 2d8d8ea6)부터 여섯 등급이 같은 그림이라 릴스도 같은 검을 쓴다.
 * 키 = <id>:<동작>:<칸>. 아군 · 탈것은 오른쪽, 몬스터 · 대장은 왼쪽, 펫은 장면이 뒤집어 그리므로(pet-hatch flip) 왼쪽으로 굽는다.
 */
import sharp from "sharp";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { pixelUi } from "./pixel-ui.mjs";

const MAIN = "origin/main", LOCAL = "HEAD";
const OUT = "art-gen/out/reels";
mkdirSync(OUT, { recursive: true });
const sprites = {};
const used = new Set();

const ALLOW = [
  /^src\/ui\/malgai-(combat|horse)-v2\.(png|shift\.json)$/, /^src\/ui\/malgai-bow-v1\.png$/, /^src\/ui\/mongol-reference-sheet\.png$/,
  /^public\/mongol-px\//, /^public\/skinpacks\/retro\/topdown\/bg\//, /^public\/skinpacks\/retro\/manifest\.json$/,
  /^public\/skinpacks\/retro\/topdown\/hunter\/fx\/boom-anim\.png$/,
  /^scripts\/retro\/vendor\/nanobanana\/hunter\//, /^public\/skinpacks\/retro\/allies\/[a-z0-9-]+\.webp$/,
];
// 팩 시트는 main 에서 초원 짐승으로 다시 그린 id 만(릴스가 쓰는 것). 로컬 커밋이 같은 id 를 다르게 구운 것은 쓰지 않는다 — main(사용자 쪽)이 라이브 그림이다
const STEPPE_IDS = ["sf-mushy", "goblin-shaman", "sf-eyeplant", "frost-wolf", "shadow-wolf-clean", "dragon", "golden-lion-clean", "thorn-boar-king", "wolf-king-clean", "flame-wyvern-clean", "abyss-titan"];
const BOSS_IDS = new Set(["thorn-boar-king", "wolf-king-clean", "flame-wyvern-clean", "abyss-titan"]);
// 팩이 오른쪽을 보게 구운 종 — 게임이 그릴 때 뒤집는다(SpriteArt FLIP_MONSTERS · draw.ts FLIP_RIGHT_FACING). 릴스도 왼쪽을 보게 되돌린다
const BAKED_MIRROR = new Set(["fire-demon", "thorn-boar-king", "flame-wyvern-clean", "lava-drake"]);
/** ref 트리의 파일 — 허용 목록 밖이거나 없으면 멈춘다(옛 그림으로 대신하지 않는다) */
// 시트 옆 칸 맞춤 기록 — 그 커밋에 없으면(옮긴 칸이 없던 시트) 빈 표
function liveFit(path, ref = MAIN) { try { return JSON.parse(live(path, ref)); } catch { return {}; } }
function live(path, ref = MAIN, packOk = false) {
  if (!packOk && !ALLOW.some((re) => re.test(path))) throw new Error(`초원 그림 허용 목록 밖: ${path}`);
  used.add(`${ref === MAIN ? "main" : "local"}  ${path}`);
  return execFileSync("git", ["show", `${ref}:${path}`], { maxBuffer: 256 << 20 });
}
const MAN = JSON.parse(live("public/skinpacks/retro/manifest.json"));
function packSheet(id) {
  if (!STEPPE_IDS.includes(id)) throw new Error(`초원 그림이 아닌 팩 id: ${id}`);
  return live(`public/skinpacks/retro/${MAN.bosses?.[id] ?? MAN.monsters[id]}`, MAIN, true);
}
const HUNTER = "scripts/retro/vendor/nanobanana/hunter/";
const cut = (rel) => live(HUNTER + rel, LOCAL);
// 게임 팩(HEAD) — 게임 경로 → 팩 파일은 manifest 의 files 표로 찾는다. 릴스가 게임과 같은 그림을 쓰는 것만 허용한다
const MANL = JSON.parse(live("public/skinpacks/retro/manifest.json", LOCAL));
const GAME_FILES = [/^titans\/relics\/[a-z-]+\.png$/, /^titans\/gear\/set-[a-z]+-[a-z]+\.png$/, /^titans\/gear\/icon\/[a-z]+-g\d\.png$/, /^titans\/gear\/shoulder-dragon\.png$/, /^titans\/mounts\/[a-z]+\.webp$/];
const GAME_SHEETS = new Set(["moss-golem-clean", "pet-slime", "pet-goblin", "pet-wolf"]);
function gameFile(p) {
  if (!GAME_FILES.some((re) => re.test(p)) || !MANL.files[p]) throw new Error(`게임 팩 파일이 아니다: ${p}`);
  return live(`public/skinpacks/retro/${MANL.files[p]}`, LOCAL, true);
}
function gameSheet(id) {
  if (!GAME_SHEETS.has(id)) throw new Error(`게임 팩 시트가 아니다: ${id}`);
  return live(`public/skinpacks/retro/${MANL.bosses?.[id] ?? MANL.monsters[id]}`, LOCAL, true);
}

const uri = async (buf, q = 80, lossless = false) => "data:image/webp;base64," + (await sharp(buf).webp(lossless ? { lossless: true } : { quality: q, alphaQuality: 90 }).toBuffer()).toString("base64");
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
/** 칸 묶음 → 한 합집합 상자로 잘라 height 로. 발이 칸마다 흔들리지 않는다. o.flip 좌우 뒤집기 · o.px = 배율: 도트를 줄이지 않고 그대로 넣고(무손실) 엔진이 최근접으로 그 배율만큼 키운다
 *  o.raw: 원본 크기 그대로 넣고 화면 높이만 height 로 적는다 — 'px' 는 엔진이 최근접(도트가 또렷), 'smooth' 는 부드럽게. 미리 height 로 줄이면 휴대폰(2~3배 화면)에서 번져 보였다(2026-12-15) */
async function framesToSprites(id, frames, height, o = {}) {
  const boxes = (await Promise.all(frames.map(([, , b]) => bbox(b)))).filter(Boolean);
  const u = boxes.reduce((m, b) => ({ x0: Math.min(m.x0, b.x0), x1: Math.max(m.x1, b.x1), y0: Math.min(m.y0, b.y0), y1: Math.max(m.y1, b.y1) }), { x0: 1e9, x1: -1, y0: 1e9, y1: -1 });
  const cw = u.x1 - u.x0, ch = u.y1 - u.y0;
  if (o.px) {
    for (const [a, n, b] of frames) sprites[`${id}:${a}:${n}`] = { src: await uri(await sharp(b).extract({ left: u.x0, top: u.y0, width: cw, height: ch }).png().toBuffer(), 100, true), w: cw * o.px, h: ch * o.px, px: true };
    return;
  }
  const w = Math.max(1, Math.round((cw / ch) * height));
  if (o.raw) {
    for (const [a, n, b] of frames) {
      let png = await sharp(b).extract({ left: u.x0, top: u.y0, width: cw, height: ch }).png().toBuffer();
      if (o.flip) png = await sharp(png).flop().png().toBuffer();
      sprites[`${id}:${a}:${n}`] = { src: await uri(png, o.raw === "px" ? 90 : 84), w, h: height, ...(o.raw === "px" ? { px: true } : {}) };
    }
    return;
  }
  const kernel = height > ch ? "nearest" : "lanczos3";   // 도트는 키울 때 번지지 않게
  for (const [a, n, b] of frames) {
    let png = await sharp(b).extract({ left: u.x0, top: u.y0, width: cw, height: ch }).resize(w, height, { kernel }).png().toBuffer();
    if (o.flip) png = await sharp(png).flop().png().toBuffer();
    sprites[`${id}:${a}:${n}`] = { src: await uri(png), w, h: height };
  }
}
// fit: <시트>.shift.json — 칸 안으로 옮긴 칸(normalize-malgai 2026-12-18). 모든 칸을 PAD 만큼 넓혀 옮긴 칸만 제자리로 되돌린다(합집합 상자가 남는 여백을 깎는다)
async function character(id, buf, cols, rows, plan, height, o = {}, fit = {}) {
  const PAD = 32, back = async (b, c, r) => {
    const [ex = 0, ey = 0, s = 1] = fit[`${r}.${c}`] ?? [];
    if (s !== 1) throw new Error(`${id} ${r}.${c}: 줄인 칸은 아직 못 되돌린다`);
    const m = await sharp(b).metadata();
    return sharp({ create: { width: m.width + PAD * 2, height: m.height + PAD * 2, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite([{ input: b, left: Math.round(PAD - ex), top: Math.round(PAD - ey) }]).png().toBuffer();
  };
  const frames = await Promise.all(plan.map(async ([a, n, c, r]) => [a, n, await back(await cell(buf, cols, rows, c, r), c, r)]));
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
/** 한 장 그림. opts.px: 도트 아이콘 — 줄이지 않고 넣고 엔진이 최근접으로 height 까지 키운다 */
async function flat(key, buf, height, opts = {}) {
  let b = await (opts.trim !== false ? sharp(buf).trim({ threshold: 1 }) : sharp(buf)).png().toBuffer();
  if (opts.tint) b = await sharp(b).tint(opts.tint).png().toBuffer();
  const m = await sharp(b).metadata();
  if (opts.px) { sprites[key] = { src: await uri(b, 100, true), w: Math.round((m.width / m.height) * height), h: height, px: true }; return; }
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
async function refTile(cx, cy) {
  const L = refEdge(cx, cy, -1, 0), R = refEdge(cx, cy, 1, 0), T = refEdge(cx - 22, cy, 0, -1), B = refEdge(cx - 22, cy, 0, 1);
  return sharp(REF).extract({ left: L, top: T, width: R - L + 1, height: B - T + 1 }).png().toBuffer();
}
const RT = { fire: [371, 702] };   // 칸 가운데(1408×768 시트 좌표)
const range = (n) => [...Array(n).keys()];

// ── 주인공 — 말가이 검 시트. 대기 · 걷기 4칸, 베기 4칸을 8칸 키에 두 번씩(장면이 hero:attack:5 를 직접 쓴다)
await character("hero", live("src/ui/malgai-combat-v2.png"), 4, 4, [...range(4).map((n) => ["idle", n, n, 0]), ...range(4).map((n) => ["walk", n, n, 1]), ...range(8).map((n) => ["attack", n, n >> 1, 2])], 150, { raw: "smooth" }, liveFit("src/ui/malgai-combat-v2.shift.json"));
// 활 든 주인공 — 게임 탑뷰가 활을 장착했을 때 그리는 같은 4×4 말가이 시트(TopdownField bowSheetUrl, 220716d2 — 아직 이 브랜치에만 있어 HEAD 에서 읽는다). 성문 방어 두 편은 화살을 쏘니 이 시트를 쓴다
await character("hero-bow", live("src/ui/malgai-bow-v1.png", LOCAL), 4, 4, [...range(4).map((n) => ["idle", n, n, 0]), ...range(4).map((n) => ["walk", n, n, 1]), ...range(8).map((n) => ["attack", n, n >> 1, 2])], 150, { raw: "smooth" });
// 말 탄 주인공 — 게임 탑뷰가 밤색 말(horse)을 탔을 때 그리는 그 시트(TopdownField horseHero). 대기는 게임처럼 첫 칸에 멈춘다
await character("ride-horse", live("src/ui/malgai-horse-v2.png"), 4, 2, [...range(4).map((n) => ["idle", n, 0, 0]), ...range(4).map((n) => ["walk", n, n, 0]), ...range(4).map((n) => ["attack", n, n, 1])], 190, { raw: "smooth" });

// ── 몬스터 · 대장 — 팩 시트 4×4(대기 · 준비 · 공격 · 피격). 왼쪽을 본다(팩이 그렇게 구웠다)
const MONPLAN = [...range(4).map((n) => ["idle", n, n, 0]), ...range(4).map((n) => ["attack", n, n, 2]), ...[0, 1].map((n) => ["hit", n, 0, 0])];   // 피격 = 대기 첫 칸. 팩의 피격 칸은 몸이 통째로 하얗게 칠해져 연타 · 조각 연출에서 흰 덩어리로 보였다. 번쩍임 · 찌그러짐은 엔진이 얹는다(2026-12-15)
for (const id of STEPPE_IDS) await character(id, packSheet(id), 4, 4, MONPLAN, BOSS_IDS.has(id) ? 200 : 130, { flip: BAKED_MIRROR.has(id), raw: "px" });
// 게임 팩 시트 — 성문 방어 1장 대장 호박 기사(draw.ts BOSS_SPRITE moss-golem-clean) · 펫 셋(pets.ts slime · goblin · wolf 의 아기). 왼쪽을 본다 — 펫은 장면이 뒤집어 그린다
await character("moss-golem-clean", gameSheet("moss-golem-clean"), 4, 4, MONPLAN, 200, { raw: "px" });
for (const id of ["pet-slime", "pet-goblin", "pet-wolf"]) await character(id, gameSheet(id), 4, 4, MONPLAN, 120, { raw: "px" });

// ── 동료 — 게임 동료 시트 8 × 4 칸(대기 6 · 걷기 6 · 공격 8 · 피격 4, scripts/retro/ally-vendor.mjs). 몸 키 약 80 점을 1.5배로, 오른쪽을 본다. 이름 · 등급은 장면이 allies.ts 그대로 적는다
const ALLY_PLAN = [...range(6).map((n) => ["idle", n, n, 0]), ...range(6).map((n) => ["walk", n, n, 1]), ...range(8).map((n) => ["attack", n, n, 2]), ...range(4).map((n) => ["hit", n, n, 3])];
for (const id of ["toto", "lulu", "haha", "mia", "leon", "reed", "brook", "hawk", "ari", "garen", "marina"]) await character(id, live(`public/skinpacks/retro/allies/${id}.webp`, LOCAL), 8, 4, ALLY_PLAN, 0, { px: 1.5 });
// ── 탈것 카드 — 게임 탈것 아이콘(mounts.ts → titans/mounts/<id>.webp: 밤색 말 · 푸른 늑대 · 백호 · 백마). 아이콘이 왼쪽을 보니 뒤집어 오른쪽으로
for (const id of ["horse", "deer", "wolf", "drake"]) await single(`mount-${id}`, gameFile(`titans/mounts/${id}.webp`), 120, "left", "right");

// ── 아이콘 · 장비 · 무기 — 무기 칩 · 세트 파츠 · 용린 견갑은 게임 아이콘(weaponBadgePath · gearSets · ShoulderIcon)
await flat("acorn", live("public/mongol-px/icons/currencies/gold.png"), 64);   // 골드 = CurrencyIcon gold
await flat("gem", live("public/mongol-px/icons/currencies/gem.png"), 48);
await flat("chest", cut("ui/chest.png"), 90);
for (const k of ["bow", "spear", "staff"]) await flat(`gear:${k}-3`, gameFile(`titans/gear/icon/${k}-g3.png`), 90, { px: true });
await flat("gear:shoulder-dragon", gameFile("titans/gear/shoulder-dragon.png"), 110, { px: true });
for (const k of ["sword", "spear", "bow", "staff"]) for (const p of ["helmet", "armor", "gloves", "boots", "shoulder"]) await flat(`gear:set-${k}-${p}`, gameFile(`titans/gear/set-${k}-${p}.png`), 72, { px: true });
// 대장간 검 — 게임 대장간이 그리는 등급 아이콘(weaponBadgePath → titans/gear/icon/sword-g<등급>, WEAPON_GRADE_LEVELS 0 · 3 · 6 · 9 · 12 · 14)
{
  const grade = (lv) => [0, 3, 6, 9, 12, 14].filter((t) => lv >= t).length - 1;
  for (let l = 0; l < 16; l += 1) await flat(`drum:${l}`, gameFile(`titans/gear/icon/sword-g${grade(l)}.png`), 150, { px: true });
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
// 유물 — 게임 유물 아이콘(relics.ts relicIconUrl). 불 계열 셋 + 다른 계열 여섯(계열마다 하나)
for (const id of ["ember-ring", "lava-heart", "sun-core", "snow-crystal", "beaver-crown", "feather-fan", "mountain-heart", "galaxy-pearl", "mermaid-harp"]) await flat(`relic:${id}`, gameFile(`titans/relics/${id}.png`), 76, { px: true });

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
// ── 우와 조각(2026-12-15) — 폭발 5칸 · 베기 호 3색 4칸(게임 탑뷰 사냥터 이펙트와 같은 그림) · 큰 보상 아이콘 · 도트 화면 조각(pixel-ui)
{
  const boom = live("public/skinpacks/retro/topdown/hunter/fx/boom-anim.png", LOCAL);
  for (let n = 0; n < 5; n += 1) { const b = await cell(boom, 5, 1, n, 0), m = await sharp(b).metadata(); sprites[`fx:boom:${n}`] = { src: await uri(b, 100, true), w: m.width, h: m.height, px: true }; }
  // 베기 호 — 왼쪽에서 오른쪽으로 드러난다. 끝을 칼같이 자르지 않고 폭의 30% 를 옅어지게 한다
  const REVEAL = [[0.55, 1], [0.95, 1], [2, 1], [2, 0.5]];
  for (const c of ["gold", "red", "blue"]) {
    const { data, info } = await sharp(cut(`fx/slash-${c}.png`)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    for (const [n, [rev, al]] of REVEAL.entries()) {
      const d = Buffer.from(data);
      for (let i = 0; i < info.width * info.height; i += 1) d[i * 4 + 3] = Math.round(d[i * 4 + 3] * al * Math.max(0, Math.min(1, (rev - (i % info.width) / info.width) / 0.3)));
      sprites[`fx:slash-${c}:${n}`] = { src: await uri(await sharp(d, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer(), 100, true), w: info.width, h: info.height, px: true };
    }
  }
}
// 큰 금화 더미 — 게임 골드 아이콘에서 테 · 남색 바탕을 걷고 금화만(액자에 다시 담으니 테가 두 겹이 됐다)
{
  const { data, info } = await sharp(live("public/mongol-px/icons/currencies/gold.png")).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const N = info.width, keep = new Uint8Array(N * N);
  for (let y = 16; y < 80; y += 1) for (let x = 18; x < 88; x += 1) { const i = (y * N + x) * 4; if (data[i] - data[i + 2] > 10) keep[y * N + x] = 1; }
  // 금화 사이 그늘은 남기고, 떨어진 티끌은 뺀다 — 이웃 여덟 칸 가운데 다섯 이상이 금화면 금화로
  const fill = Uint8Array.from(keep);
  for (let y = 1; y < N - 1; y += 1) for (let x = 1; x < N - 1; x += 1) { let n = 0; for (let a = -1; a < 2; a += 1) for (let b = -1; b < 2; b += 1) if (a || b) n += keep[(y + a) * N + x + b]; if (n >= 5) fill[y * N + x] = 1; if (n <= 2) fill[y * N + x] = 0; }
  for (let i = 0; i < N * N; i += 1) data[i * 4 + 3] = fill[i] ? 255 : 0;
  await flat("prize:gold", await sharp(data, { raw: { width: N, height: N, channels: 4 } }).png().toBuffer(), 90, { px: true });
}
/** 숫자 한 자 — 시안을 오릴 때 옆 글자 테두리가 한 줄 딸려 온 것(silver-2)은 빈 줄까지 잘라 낸다 */
async function digit(set, n) {
  const b = cut(`font/${set}-${n}.png`), { data, info } = await sharp(b).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let left = 0;
  for (let x = 1; x < 4; x += 1) { let solid = false; for (let y = 0; y < info.height; y += 1) if (data[(y * info.width + x) * 4 + 3] > 40) solid = true; if (!solid) left = x + 1; }
  return sharp(b).extract({ left, top: 0, width: info.width - left, height: info.height }).png().toBuffer();
}
for (const [k, v] of Object.entries(await pixelUi(digit))) {
  const m = await sharp(v.png).metadata();
  sprites[k] = { src: await uri(v.png, 100, true), w: (m.width / m.height) * v.h, h: v.h, px: true };
}
// 로고 = 앱 아이콘
await flat("logo", live("public/mongol-px/icons/app-icon.png"), 128, { trim: false });

const json = JSON.stringify({ sprites });
writeFileSync(`${OUT}/art.json`, json);
writeFileSync(`${OUT}/sources.txt`, [...used].sort().join("\n") + "\n");
console.log("sprites", Object.keys(sprites).length, "bytes", json.length, "sources", used.size, `(main ${[...used].filter((u) => u.startsWith("main")).length} · local ${[...used].filter((u) => u.startsWith("local")).length})`);
