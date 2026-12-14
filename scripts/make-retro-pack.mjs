#!/usr/bin/env node
// 기본 스킨 팩 "동전 마을 오락실"(id retro, 2026-12-10 전엔 "산골 도트") 만들기 — sharp 만 쓴다(Blender · GPU 없음). 그림 도구와 디자인은 scripts/retro/ 에 있다.
//   · terrain · scenery: 사냥터 다섯 곳의 바닥과 배경을 처음부터 그린다(풀 · 흙길 · 물가 · 돌바닥 · 나무 · 바위 · 울타리 · 둥지집)
//   · creatures: 몬스터 23 · 대장 15 — 우리 디자인. 크기와 발 자리는 원래 그림 자리에 맞춰 게임 간격표가 그대로 맞는다
//   · figures · hero: 주인공 · 동료는 이 저장소 그림을 점마다 가장 많은 색으로 줄이고 명암과 눈을 새로 찍는다. 기본 주인공은 무기마다 직업 옷
//   · ui · 아이콘: 9칸 테두리, 아이콘은 긴 변 32점
//   · texts: 마을 · 몬스터 · 직업 이름
//
//   node scripts/make-retro-pack.mjs
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { BOSSES, CAST, PET_CAST } from "./retro/creatures.mjs";
import { Dots } from "./retro/dots.mjs";
import { flatImage, isUiIcon, UI_ICON_COLOURS, UI_ICON_DOTS } from "./retro/flat.mjs";
import { figure } from "./retro/figures.mjs";
import { HH, HW, fineFigure } from "./retro/hero.mjs";
import { gateChibi, groundChibiSvg, renderSvg, sceneryChibiSvg } from "./retro/bg-chibi.mjs";
import { gateVendor, groundVendor, skyVendor } from "./retro/bg-vendor.mjs";
import { contentSpriteVendor, iconVendor, skillVendorPngs } from "./retro/icons-vendor.mjs";
import { VENDOR_ALLIES, vendorAllySheet } from "./retro/ally-vendor.mjs";
import { writeAllyPortraits } from "./retro/ally-portrait.mjs";
import { ICON_FILES } from "./retro/icons.mjs";
import { NPCS } from "./retro/npcs.mjs";
import { VENDOR_NPCS, npcVendorSheet } from "./retro/npc-vendor.mjs";
/** 주민 시트 — 2026-12-10 4판: 받은 도트(npc-vendor.mjs), 없으면 3판 굵은 외곽선 2D */
const npcSheet = async (id) => (await npcVendorSheet(id)) ?? npcDotSheet(id);   // 받은 도트가 없으면 옛 디자인 도트화(chibi-dots)
import { PET_SOURCE } from "./retro/pets-pixel.mjs";
import { MOUNT_PIXEL as MOUNTS, mountPixelSheet, mountPixelIcon } from "./retro/mount-pixel.mjs";   // 2026-12-09 탈것 15종 = 기사와 같은 점 크기 도트
import { ALLY_SPECS } from "./retro/party.mjs";
import { chibiPixelSheet } from "./retro/ally-chibi.mjs";
import { buildHeroChibi } from "./retro/hero-chibi.mjs";
import { buildHeroExt } from "./retro/hero-ext.mjs";
import { creatureChibi } from "./retro/creature-chibi.mjs";
import { EXTRA_BOSSES, EXTRA_CAST } from "./retro/creatures-extra.mjs";
import { VENDOR, vendorSheet } from "./retro/vendor-monsters.mjs";
import { fxGlowHas, fxGlowStrip } from "./retro/fx-glow.mjs";   // 2026-12-10 5판: 타격 · 터짐 · 베기 = 빛 문법(흰 심 + 색 띠 + 납작 고리)
import { fxPixelHas, fxPixelStrip } from "./retro/fx-pixel.mjs";   // 2026-12-10 4판: 이펙트 = 주인공과 같은 점 크기 도트(fx-chibi 디자인을 다시 굽는다)
import { badgeDot, cardDot, forgeDot, heldDot, npcDotSheet } from "./retro/chibi-dots.mjs";
import { artJobs } from "./retro/art-dots.mjs";   // 2026-12-10: 팩 밖 원화(곡 표지 · 음표 꾸미기 · 그림자 초상)도 도트   // 2026-12-10: 주민 · 무기 · 대장간 검 · 모험 카드도 도트
import { contentSpriteChibi, iconSvg, png as svgPng, relicSvg, skillSvgs } from "./retro/icons-chibi.mjs";
import { RELICS } from "./retro/relics.mjs";
import { relicPixel } from "./retro/relics-pixel.mjs";
import { HIT_FX, hitFx } from "./retro/hitfx.mjs";
import { CARD_IDS } from "./retro/cards-chibi.mjs";
import { KINDS as WEAPONS } from "./retro/weapons.mjs";
import { texts, JOB_NAMES } from "./retro/texts.mjs";
import { cabinetCard } from "./retro/build-cards.mjs";
import { arcadeIconPng, contentSpriteArcade } from "./retro/icons-arcade.mjs";
import { nbIcon, skillNbPngs } from "./retro/icons-nb.mjs";
import { FRAMES, frame } from "./retro/ui.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), ".."), PUB = join(ROOT, "public"), ID = "retro", OUT = join(PUB, "skinpacks", ID);
const read = (f) => readFileSync(join(ROOT, f), "utf8");
const esbuild = createRequire(import.meta.url)("esbuild");
const js = (await esbuild.build({ entryPoints: [join(ROOT, "src/equipment/anchors.ts")], bundle: true, write: false, format: "esm" })).outputFiles[0].text;
const A = await import("data:text/javascript;base64," + Buffer.from(js).toString("base64"));   // 손 · 머리 앵커 표
const ids = (dir, ext = ".webp") => readdirSync(join(PUB, dir)).filter((f) => f.endsWith(ext)).map((f) => f.slice(0, -ext.length)).sort();
const setOf = (name) => JSON.parse(read("src/titans/animLayout.ts").match(new RegExp(name + ": readonly string\\[\\] = (\\[[^\\]]*\\])"))[1]);
const save = async (d, to) => { await d.save(join(OUT, to)); return to; };

rmSync(OUT, { recursive: true, force: true });
const m = { format: 1, id: ID, name: "초원 전사", author: "이 저장소 — scripts/make-retro-pack.mjs · 몬스터 · 대장 · 펫 · 탈것 40종: 이 저장소 그림(scripts/retro/vendor/own) · 몬스터 도트: Ninja Adventure(pixel-boy, CC0) · DungeonTileset II(0x72, CC0) · Monsters Pack(CookieEfedu, CC BY 4.0) · 주인공 도트: Classic Knight(Disthron) · Viking Shieldmaiden · Samurai · Ninja · Ranger(DezrasDragons) · Esquire(umz) · 동료 도트: Ye Oldy 강령술사 · 총사 대장 · 단검 · 갑옷 단검 · 머스킷 · 가시(Disthron) · 해적 선장 · 정비공(DezrasDragons) · 오우거 · 노란 옷(Umz) · 개구리(xxgicoxx) · 모험가 소녀 · 대포수 · 해골 · 불타는 자(Disthron) · 붉은 악마(Umz) · 닌자(morgan3d), CC0 · Rabbit Surge(DezrasDragons) · Dwarf Man(bleddyuffles), CC BY 3.0 · 주민 도트: Aki · Chef · Soldier · Gremlin(Umz) · Green Cap(isaiah658) · Mrs. Man(knekko) · Gentleman Spy(DezrasDragons) · 아이콘: Ninja Adventure 스킬 · 7Soul1 496 · 사냥터 스킬 · 재화 아이콘과 위에서 보는 사냥터 배경: 나노바나나(Google Gemini)로 직접 생성 · 배경: Superpowers 11(Sparklin Labs), CC BY 라고 적은 둘 말고는 모두 CC0", pixelated: true, hideHeroGear: true, hideHeroWeapon: true, uiTheme: "dot", layouts: {}, hero: {}, allies: {}, monsters: {}, bosses: {}, effects: {}, tiles: {}, files: {}, npcs: {}, jobs: JOB_NAMES, texts: texts(read("src/titans/bestiary.ts")) };

// ── 주인공 ── 칸 76 × 150(공격 94 × 150) — 2026-12-03 에 두 배로(사용자: "캐릭터 픽셀 조금더 고퀄로 선명하게")
// 2026-12-07 3판: 주인공 = 동료와 같은 굵은 외곽선 2D 비버(scripts/retro/hero-chibi.mjs). 이름표 · 칸 수는 원래 주인공 시트 그대로, 기본 몸에 맞춘 장비 겹 그림은 숨긴다
Object.assign(m.hero, await buildHeroChibi(join(PUB, "titans/anim/hero"), OUT, { pixel: true }));   // 2026-12-08 도트판(시안 B · 1/3) m.hideHeroGear = true;
// 2026-12-08 4판: 받은 도트 주인공 넷(무기 직업마다 한 명, scripts/retro/hero-ext.mjs)이 위 시트를 덮어쓴다 — 무기를 그림 안에 들고 있어 손 무기 · 입는 파츠 겹 그림은 숨긴다
Object.assign(m.hero, await buildHeroExt(OUT, Object.keys(m.hero)));   // hideHeroGear · hideHeroWeapon 은 위 m 에서 켠다
for (const g of ids("titans/anim/hero-gear")) m.files["titans/anim/hero-gear/" + g + ".webp"] = await save((await figure(join(PUB, "titans/anim/hero-gear/" + g + ".webp"), { cell: [HW, HH] })).out, "hero-gear/" + g + ".webp");

// ── 동료 ── 표(party.mjs SPECS)가 없는 동료만 저장소 그림을 줄인다(칸 104 × 80). 지금은 모두 표가 있다
for (const a of setOf("ALLY_ANIM_SET")) { const src = join(PUB, "titans/anim/allies/" + a + ".webp"); if (!existsSync(src)) continue; if (ALLY_SPECS.includes(a)) continue; m.allies[a] = await save(await fineFigure(src, { cols: 8, rows: 4, cell: [104, 80] }), "allies/" + a + ".webp"); }

// ── 몬스터 · 대장 ── 새로 그린 것은 칸 48² · 64², 나머지(탈것 · 펫 · 황금 사자)는 저장소 그림을 줄인다
const flips = new Set(["fire-demon", "thorn-boar-king", "flame-wyvern-clean", "lava-drake"]);   // SpriteArt FLIP_MONSTERS — 게임이 뒤집으니 오른쪽을 보게
async function boxOf(file) { const { data, info } = await sharp(file).ensureAlpha().extract({ left: 0, top: 0, width: 384, height: 384 }).raw().toBuffer({ resolveWithObject: true }); let x0 = 384, y0 = 384, x1 = 0, y1 = 0; for (let y = 0; y < 384; y += 1) for (let x = 0; x < 384; x += 1) if (data[(y * info.width + x) * 4 + 3] > 200) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return { x0: x0 / 384, y0: y0 / 384, x1: x1 / 384, y1: y1 / 384 }; }
const PETS = { "pet-slime": "slime", "pet-goblin": "goblin", "pet-wolf": "shadow-wolf-clean", "pet-ogre": "ogre", "pet-dragon": "dragon", "pet-boss": "storm-drake" };
for (const id of ids("titans/anim/monsters")) {
  const src = join(PUB, "titans/anim/monsters/" + id + ".webp"), def = PET_CAST[id] ?? CAST[PETS[id] ?? id] ?? BOSSES[id] ?? EXTRA_CAST[id], to = "monsters/" + id + ".webp";
  if (MOUNTS.includes(id)) { mkdirSync(join(OUT, "monsters"), { recursive: true }); await (await mountPixelSheet(id)).webp({ lossless: true, effort: 4 }).toFile(join(OUT, "monsters/" + id + ".webp")); m.monsters[id] = "monsters/" + id + ".webp"; continue; }   // 탈것 15종 = 도트(mount-pixel.mjs) — 안장 자리 · 칸마다 움직임(mountRide.ts)도 같은 스크립트가 쓴다
  // 2026-12-11 5판: 펫 열 = 이 저장소 원화(vendor-monsters.mjs OWN) — 짝 몬스터 도트보다 먼저
  if (id.startsWith("pet-") && VENDOR[id]?.t === "own") { m.monsters[id] = await save(await vendorSheet(id, 96, await boxOf(src), false, 2), to); continue; }
  // 2026-12-11 부화 펫 = 짝 몬스터의 받은 도트(retro/pets-pixel.mjs PET_SOURCE) — 몬스터와 그림결을 맞춘다
  if (PET_SOURCE[id] && VENDOR[PET_SOURCE[id]]) { m.monsters[id] = await save(await vendorSheet(PET_SOURCE[id], 96, await boxOf(src), false, 2), to); continue; }
  // 2026-12-08 4판: 몬스터 · 대장 = 받은 도트(vendor-monsters.mjs). 펫 · 탈것은 그대로
  const vend = VENDOR[id] && !id.startsWith("pet-");
  if (vend || def) {
    // 2026-12-07 3판: 몬스터 · 펫 = 굵은 외곽선 2D(creature-chibi.mjs, 같은 몸 디자인 · 같은 상자). 시트는 2배, 도감 썸네일은 1배로
    const n = 96, bx = await boxOf(src), d = vend ? await vendorSheet(id, n, bx, flips.has(id), 2) : await creatureChibi(def[1], n, bx, flips.has(id), 2), dt = vend ? await vendorSheet(id, n, bx, flips.has(id), 1) : await creatureChibi(def[1], n, bx, flips.has(id), 1); m.monsters[id] = await save(d, to);
    if (existsSync(join(PUB, "titans/generated/monsters/thumbs/" + id + ".webp"))) { const t = new Dots(n, n); for (let y = 0; y < n; y += 1) dt.d.copy(t.d, y * n * 4, y * dt.w * 4, y * dt.w * 4 + n * 4); const b = t.bbox(), s = Math.max(b.x1 - b.x0, b.y1 - b.y0) + 3, c = new Dots(s, s); c.blit(t, Math.round(-b.x0 + (s - (b.x1 - b.x0 + 1)) / 2), -b.y0 + s - 2 - (b.y1 - b.y0)); m.files["titans/generated/monsters/thumbs/" + id + ".webp"] = await save(c, "thumbs/" + id + ".webp"); }
  } else m.monsters[id] = await save(await fineFigure(src, id.startsWith("mount-") ? { cols: 6, rows: 4, cell: [120, 120], lift: 0 } : { cols: 4, rows: 4, cell: [96, 96], lift: 0 }), to);
}
for (const id of ids("titans/anim/monsters-hd")) m.bosses[id] = await save(VENDOR[id] ? await vendorSheet(id, 128, await boxOf(join(PUB, "titans/anim/monsters/" + id + ".webp")), flips.has(id), 2) : (BOSSES[id] ?? EXTRA_BOSSES[id]) ? await creatureChibi((BOSSES[id] ?? EXTRA_BOSSES[id])[1], 128, await boxOf(join(PUB, "titans/anim/monsters/" + id + ".webp")), flips.has(id), 2) : (await figure(join(PUB, "titans/anim/monsters-hd/" + id + ".webp"), { cols: 4, rows: 4, cell: [128, 128] })).out, "bosses/" + id + ".webp");

// ── 낱장 몬스터(도감 실루엣 등) — <id>.png · -hit · -defeat. 게임이 파일 이름으로 상태를 고르므로 이름을 지킨다
for (const [id, [, fn]] of Object.entries({ ...CAST, ...BOSSES, ...EXTRA_CAST, ...EXTRA_BOSSES })) {
  const sheet = VENDOR[id] ? await vendorSheet(id, 128, { x0: 0.04, y0: 0.04, x1: 0.96, y1: 0.97 }, flips.has(id), 1) : await creatureChibi(fn, 128, { x0: 0.04, y0: 0.04, x1: 0.96, y1: 0.97 }, flips.has(id), 1);
  for (const [suf, c, r] of [["", 0, 0], ["-hit", 0, 3], ["-defeat", 1, 3]]) {
    const path = "titans/generated/monsters/" + id + suf + ".png"; if (!existsSync(join(PUB, path))) continue;
    const to = join(OUT, "generated", id + suf + ".png"); mkdirSync(dirname(to), { recursive: true });
    await sharp(sheet.d, { raw: { width: sheet.w, height: sheet.h, channels: 4 } }).extract({ left: c * 128, top: r * 128, width: 128, height: 128 }).png({ palette: true, dither: 0 }).toFile(to);
    m.files[path] = "generated/" + id + suf + ".png";
  }
}

// ── 이펙트 ── 칸 40² × 6. 타격감에 쓰는 것은 새로 그리고, 나머지(날아가는 탄 · 등급 빛)는 빛이라 알파만 4단으로 줄인다
for (const f of ids("titans/fx")) {
  // 2026-12-07 3판: 타격 · 치명 · 베기 · 터짐 = 굵은 외곽선 2D(fx-chibi.mjs, 6칸 · 칸 160)
  if (fxGlowHas(f)) { mkdirSync(join(OUT, "fx"), { recursive: true }); await (await fxGlowStrip(f)).webp({ lossless: true }).toFile(join(OUT, "fx/" + f + ".webp")); m.effects[f] = "fx/" + f + ".webp"; continue; }
  if (fxPixelHas(f)) { mkdirSync(join(OUT, "fx"), { recursive: true }); await (await fxPixelStrip(f)).webp({ lossless: true }).toFile(join(OUT, "fx/" + f + ".webp")); m.effects[f] = "fx/" + f + ".webp"; continue; }
  if (HIT_FX[f]) { m.effects[f] = await save(hitFx(f), "fx/" + f + ".webp"); continue; }   // 타격 · 치명 · 베기 · 터짐은 새로 그린 도트(hitfx.mjs)
  const src = join(PUB, "titans/fx/" + f + ".webp"), w = 240, h = 40, d = new Dots(w, h);
  d.d = Buffer.from(await sharp(src).ensureAlpha().resize(w, h, { fit: "fill", kernel: "cubic" }).raw().toBuffer());
  for (let i = 0; i < d.d.length; i += 4) { const a = d.d[i + 3]; d.d[i + 3] = a < 40 ? 0 : a < 110 ? 96 : a < 190 ? 176 : 255; for (let k = 0; k < 3; k += 1) d.d[i + k] = Math.min(255, Math.round(d.d[i + k] / 32) * 32); }
  m.effects[f] = await save(d, "fx/" + f + ".webp");
}

// ── 바닥 · 배경 ──
// 2026-12-08 3판: 하늘 · 바닥 = 동료와 같은 굵은 외곽선 2D(bg-chibi.mjs, 원래 구도 × 4)
const saveBuf = async (buf, to) => { mkdirSync(dirname(join(OUT, to)), { recursive: true }); writeFileSync(join(OUT, to), buf); return to; };
// 2026-12-09 4판: 받은 도트 맵이 있는 지역은 그 맵(bg-vendor.mjs — 지평선 위 장면 + 바닥 길 띠 외곽선), 없으면 3판
for (const id of ["meadow", "forest", "ruins", "volcano", "abyss"]) { m.tiles["ground-" + id] = await saveBuf((await groundVendor(id)) ?? (await renderSvg(groundChibiSvg(id))), "tiles/ground-" + id + ".webp"); m.tiles[id] = m.tiles[id + "-sm"] = await saveBuf((await skyVendor(id)) ?? (await renderSvg(sceneryChibiSvg(id))), "tiles/" + id + ".webp"); }

// ── 낱장: 아이콘 · 장비 · 성문 방어 · 비트 배경 ── 확장자는 그대로 둔다(파일 이름으로 무기 단계를 고르는 코드가 있다)
async function flat(path, to, w, h, colours, hard) { await flatImage(PUB, OUT, path, to, w, h, colours, hard); m.files[path] = to; }   // 본체는 retro/flat.mjs(부분 굽기와 같이 쓴다)
const walk = (dir) => readdirSync(join(PUB, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(dir + "/" + e.name) : /\.(png|webp)$/.test(e.name) ? [dir + "/" + e.name] : []));
for (const p of ["ui", "titans/gear", "titans/relics", "titans/titles", "titans/quests", "titans/quests-tile", "titans/mounts", "dodge", "forge"].flatMap(walk)) {
  const { width: W, height: H } = await sharp(join(PUB, p)).metadata(), big = Math.max(W, H);
  const k = /^dodge\/bg\//.test(p) ? 1 / 4 : /^ui\/(bg|stage)\//.test(p) ? 1 / 5 : /^ui\/content-cards\//.test(p) ? 1 / 3 : /content-sprite/.test(p) ? 144 / 888 : /^titans\/gear\/(skins\/[\w-]+\/)?(weapon|spear|bow|staff)-\d/.test(p) ? 64 / big : Math.min(1, (isUiIcon(p) ? UI_ICON_DOTS : 36) / big);
  await flat(p, "flat/" + p, Math.max(1, Math.round(W * k)), Math.max(1, Math.round(H * k)), /bg|stage|cards/.test(p) ? 40 : isUiIcon(p) ? UI_ICON_COLOURS : 24, !/^(ui|dodge)\/(bg|stage|content-cards)\//.test(p));
}
await flat("beat/bg/stage.webp", "flat/beat/stage.webp", 180, 123, 40, false);
// 새로 그린 것은 줄인 그림을 덮는다 — 성문 다섯(장마다 쓰는 번호는 draw.ts STAGE_BACKGROUNDS), 재화 · 메뉴 아이콘
for (const [n, id] of [[1, "meadow"], [5, "forest"], [3, "ruins"], [2, "volcano"], [4, "abyss"]]) for (const w of ["", "-wide"]) m.files["dodge/bg/s" + n + w + ".webp"] = await saveBuf((await gateVendor(id, !!w, npcSheet)) ?? (await gateChibi(id, !!w, npcSheet)), "gates/" + id + w + ".webp");   // 2026-12-09 4판: 받은 맵 장면 + 같은 점 크기 성문(bg-vendor gateVendor), 맵이 없으면 3판   // 성문도 굵은 외곽선 2D(bg-chibi.mjs) · 문 옆 주민은 npc-chibi 첫 칸
const png = async (d, path) => { const to = "icons/" + path.split("/").slice(-2).join("-"); mkdirSync(join(OUT, "icons"), { recursive: true }); await sharp(d.d, { raw: { width: d.w, height: d.h, channels: 4 } }).png().toFile(join(OUT, to)); m.files[path] = to; };
// 2026-12-07 3판: 아이콘 = 굵은 외곽선 2D(icons-chibi.mjs, 같은 디자인) — 재화/메뉴 · 스킬 · 유물 · 콘텐츠 판
const pngSvg = async (img, path) => { const to = "icons/" + path.split("/").slice(-2).join("-"); mkdirSync(join(OUT, "icons"), { recursive: true }); await img.toFile(join(OUT, to)); m.files[path] = to; };
// 2026-12-09 4판: 재화 · 메뉴 · 콘텐츠 판 = 7Soul1 496 도트(icons-vendor.mjs), 없으면 3판
for (const [path, id] of Object.entries(ICON_FILES)) await pngSvg((await nbIcon(id)) ?? (await iconVendor(id)) ?? svgPng(iconSvg(id)), path);
// 2026-12-09 4판: 스킬 = Ninja Adventure 스킬 아이콘(icons-vendor.mjs), 없는 칸만 3판
const skillV = { ...skillVendorPngs(), ...(await skillNbPngs()) };   // 2026-12-11 5판: 사냥터 스킬 · 재화 = 나노바나나(retro/icons-nb.mjs)
for (const [path, svg] of Object.entries(skillSvgs())) await pngSvg(skillV[path] ?? svgPng(svg), path);
// 2026-12-07 3판: 모험 카드 = 굵은 외곽선 2D(cards-chibi.mjs)
for (const id of CARD_IDS) { mkdirSync(join(OUT, "cards"), { recursive: true }); await (await cabinetCard(id)).webp({ lossless: true }).toFile(join(OUT, "cards/" + id + ".webp")); m.files["ui/content-cards/" + id + ".webp"] = "cards/" + id + ".webp"; }
// 동료 74(겉모습 포함) · 유물 · 주민 · 무기 여섯 등급(gN 은 이 팩에만 있는 경로 — titans/weapons.ts 가 있는지 묻고 쓴다) · 대장간 검 열여섯 단계
for (const id of MOUNTS) { await (await mountPixelIcon(id)).webp({ lossless: true }).toFile(join(OUT, "icons/" + id + ".webp")); m.files["titans/mounts/" + id.replace("mount-", "") + ".webp"] = "icons/" + id + ".webp"; }   // 장비창 · 상점 아이콘
// 동료 = 굵은 외곽선 2D(scripts/retro/ally-chibi.mjs, 2026-12-07 "이런 류의 에셋들로 직접 그려서"). party.mjs 는 동료 표(SPECS)를 준다
for (const id of ALLY_SPECS) { if (VENDOR_ALLIES[id]) continue; mkdirSync(join(OUT, "allies"), { recursive: true }); await (await chibiPixelSheet(id)).webp({ lossless: true, effort: 5 }).toFile(join(OUT, "allies/" + id + ".webp")); m.allies[id] = "allies/" + id + ".webp"; }
// 2026-12-09 받은 도트 동료(ally-vendor.mjs) — 같은 8 × 4 칸 틀. 저녁부터 동료 전원(손그림 줄은 목록에 없는 동료만 남는다)
for (const id of Object.keys(VENDOR_ALLIES)) { await (await vendorAllySheet(id)).webp({ lossless: true, effort: 5 }).toFile(join(OUT, "allies/" + id + ".webp")); m.allies[id] = "allies/" + id + ".webp"; }
await writeAllyPortraits(m, OUT);   // 2026-12-10 동료 초상(목록 · 도감 칸) — 위에서 구운 시트 대기 첫 칸의 머리 · 윗몸
for (const id of RELICS) await pngSvg(await relicPixel(id), "titans/relics/" + id + ".png");   // 2026-12-09 유물 = 도트(relics-pixel.mjs: 7Soul1 받은 도트 + 우리 그림 40칸 도트화)
// 2026-12-07 3판: 마을 주민 = 굵은 외곽선 2D(npc-chibi.mjs, 같은 디자인 · 4칸 · 칸 160) → 2026-12-10 4판: 받은 도트(npc-vendor.mjs, 같은 틀) · 비밀 상인(merchant)도 같이
for (const id of [...new Set([...NPCS, ...Object.keys(VENDOR_NPCS)])]) { mkdirSync(join(OUT, "npcs"), { recursive: true }); await (await npcSheet(id)).webp({ lossless: true, effort: 4 }).toFile(join(OUT, "npcs/" + id + ".webp")); m.npcs[id] = "npcs/" + id + ".webp"; }
// 2026-12-07 3판: 무기 = 굵은 외곽선 2D(scripts/retro/weapons-chibi.mjs) — 손 무기 64 · 아이콘 48 · 대장간 검 16단계
const gear = async (img, path) => { const to = "gear/" + path.split("/").slice(-2).join("-"); mkdirSync(join(OUT, "gear"), { recursive: true }); await (await img).png().toFile(join(OUT, to)); m.files[path] = to; };   // 2026-12-10: SVG 대신 도트(chibi-dots.mjs)
for (const k of WEAPONS) { const w = k === "sword" ? "weapon" : k; for (let g = 0; g < 6; g += 1) { await gear(heldDot(k, g), "titans/gear/" + w + "-g" + g + ".png"); await gear(badgeDot(k, g), "titans/gear/icon/" + k + "-g" + g + ".png"); } for (const [n, g] of [[1, 0], [2, 2], [3, 4]]) { await gear(heldDot(k, g), "titans/gear/" + w + "-" + n + ".png"); await gear(badgeDot(k, g), "titans/gear/icon/" + k + "-" + n + ".png"); } }
const STEP = [0, 3, 6, 9, 12, 14, 16];
for (let lv = 0; lv < 16; lv += 1) { const g = STEP.findIndex((t, i) => lv >= t && lv < STEP[i + 1]); await gear(forgeDot(g, lv - STEP[g]), "forge/swords/s" + String(lv).padStart(2, "0") + ".png"); }
await pngSvg(existsSync(join(dirname(fileURLToPath(import.meta.url)), "retro", "vendor", "7soul1", "spritesheet_7.png")) ? await contentSpriteArcade() : await contentSpriteChibi(), "ui/content-icons/content-sprite-v1.png");   // 2026-12-10 앞 셋 = 오락실 그림(icons-arcade.mjs)
// 2026-12-10 동전 마을 오락실: 동료 = 2P 게임패드 · 상점 = 동전 더미 · 안내 '자동 사냥' = 오락기 단추
for (const [path, k] of [["ui/content-icons/nav-ally.png", "ally"], ["ui/content-icons/nav-shop.png", "shop"], ["ui/content-icons/ui-pointer.png", "pointer"]]) await pngSvg(sharp(await arcadeIconPng(k)), path);
for (const [k, v] of Object.entries(FRAMES)) { const to = join(OUT, "ui", k + ".png"); mkdirSync(dirname(to), { recursive: true }); await sharp(frame(v).d, { raw: { width: 12, height: 12, channels: 4 } }).png().toFile(to); }

for (const j of artJobs()) { mkdirSync(join(OUT, "art"), { recursive: true }); await (await j.make()).png({ palette: true, dither: 0 }).toFile(join(OUT, j.to)); m.files[j.from] = j.to; }

// 새 그림으로 덮여 아무도 안 쓰는 파일은 지운다(ui/ 테두리는 CSS 가 직접 쓴다)
const used = new Set([...["hero", "allies", "monsters", "bosses", "effects", "tiles"].flatMap((c) => Object.values(m[c])), ...Object.values(m.files), ...Object.values(m.npcs)]);
const prune = (dir, rel = "") => { for (const e of readdirSync(dir, { withFileTypes: true })) { const r = rel ? rel + "/" + e.name : e.name; if (e.isDirectory()) { if (r !== "ui") prune(join(dir, e.name), r); } else if (!used.has(r)) rmSync(join(dir, e.name)); } };
prune(OUT);
writeFileSync(join(OUT, "manifest.json"), JSON.stringify(m, null, 1) + "\n");
const indexPath = join(PUB, "skinpacks", "index.json"), index = JSON.parse(readFileSync(indexPath, "utf8")), row = index.packs.find((x) => x.id === ID);
if (row) row.name = m.name; else index.packs.unshift({ id: ID, name: m.name });
writeFileSync(indexPath, JSON.stringify(index, null, 2) + "\n");
const size = (d) => readdirSync(d, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? size(join(d, e.name)) : statSync(join(d, e.name)).size), 0);
console.log("make-retro-pack: files " + Object.keys(m.files).length + " · " + Math.round(size(OUT) / 1024) + "KB → " + OUT);
// 2026-12-14: 기본 주인공 검 시트(대기 · 걷기 · 공격 · 초상)는 사냥터와 같은 말가이로 덮는다 — 전체 굽기가 옛 은빛 기사로 되돌리지 않게
await import("./retro/hero-malgai.mjs");
