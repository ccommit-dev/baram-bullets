// 3판(굵은 외곽선 2D)으로 남아 있던 마을 주민 · 무기 그림 · 대장간 검 · 모험 카드 = 도트 (2026-12-10, 사용자: "아트풍 균일하지 않은건 없는지 전반적으로 수정 검토")
//   같은 SVG 디자인을 dotify.mjs 로 작은 칸에 계단 없이 굽는다 — 파일 이름 · 칸 수 · manifest 키는 그대로.
//   · 마을 주민: 칸 40점(배경 띠와 같은 점, villageNpcs.css 의 --dot) × 4 = 160 — 원래와 같은 크기
//   · 손 무기 64 보기 상자 → 32점 × 2 · 무기 아이콘(등급 고리) → 32점 × 2 · 대장간 검 → 32점 × 4(크게 보여서)
//   · 모험 카드 160 × 80 보기 상자 → 80 × 40점 × 4
//   다시 굽기:  node scripts/retro/chibi-dots.mjs --write   (manifest 가 가리키는 팩 파일만 덮는다)
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dotSheet } from "./dotify.mjs";
import { NPCS } from "./npcs.mjs";
import { npcChibiSvg } from "./npc-chibi.mjs";
import { badgeSvg, forgeSvg, heldSvg } from "./weapons-chibi.mjs";
import { CARD_IDS, cardSvg } from "./cards-chibi.mjs";
import { KINDS as WEAPONS } from "./weapons.mjs";

export const npcDotSheet = (kind) => dotSheet([0, 1, 2, 3].map((f) => ({ svg: npcChibiSvg(kind, f), col: f, row: 0 })), 40, 40, 4, 1, { colours: 24 });
export const heldDot = (kind, g) => dotSheet([{ svg: heldSvg(kind, g), col: 0, row: 0 }], 32, 32, 1, 1, { K: 2, colours: 16 });
export const badgeDot = (kind, g) => dotSheet([{ svg: badgeSvg(kind, g), col: 0, row: 0 }], 32, 32, 1, 1, { K: 2, colours: 16 });
export const forgeDot = (g, n) => dotSheet([{ svg: forgeSvg(g, n), col: 0, row: 0 }], 32, 32, 1, 1, { K: 4, colours: 16 });
export const cardDot = (id) => dotSheet([{ svg: cardSvg(id), col: 0, row: 0 }], 80, 40, 1, 1, { colours: 32, outline: false });
const STEP = [0, 3, 6, 9, 12, 14, 16];

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href && process.argv.includes("--write")) {
  const OUT = join(dirname(fileURLToPath(import.meta.url)), "../../public/skinpacks/retro"), m = JSON.parse(readFileSync(join(OUT, "manifest.json"), "utf8"));
  const put = async (img, to, webp) => { if (!to) return 0; await (webp ? img.webp({ lossless: true }) : img.png()).toFile(join(OUT, to)); return 1; };
  let n = 0;
  for (const id of NPCS) n += await put(await npcDotSheet(id), m.npcs[id], true);
  for (const k of WEAPONS) { const w = k === "sword" ? "weapon" : k; for (let g = 0; g < 6; g += 1) { n += await put(await heldDot(k, g), m.files["titans/gear/" + w + "-g" + g + ".png"]); n += await put(await badgeDot(k, g), m.files["titans/gear/icon/" + k + "-g" + g + ".png"]); }
    for (const [i, g] of [[1, 0], [2, 2], [3, 4]]) { n += await put(await heldDot(k, g), m.files["titans/gear/" + w + "-" + i + ".png"]); n += await put(await badgeDot(k, g), m.files["titans/gear/icon/" + k + "-" + i + ".png"]); } }
  for (let lv = 0; lv < 16; lv += 1) { const g = STEP.findIndex((t, i) => lv >= t && lv < STEP[i + 1]); n += await put(await forgeDot(g, lv - STEP[g]), m.files["forge/swords/s" + String(lv).padStart(2, "0") + ".png"]); }
  for (const id of CARD_IDS) n += await put(await cardDot(id), m.files["ui/content-cards/" + id + ".webp"], true);
  console.log("chibi-dots: " + n + " files");
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href && process.argv.includes("--preview")) {
  const sharp = (await import("sharp")).default, out = process.argv[process.argv.indexOf("--preview") + 1], tiles = [];
  const add = async (img, h) => tiles.push(await img.resize({ height: h, kernel: "nearest" }).flatten({ background: "#c9a77a" }).png().toBuffer());
  for (const id of NPCS) await add(await npcDotSheet(id), 120);
  for (const k of WEAPONS) for (const g of [0, 3, 5]) { await add(await badgeDot(k, g), 96); await add(await heldDot(k, g), 96); }
  for (const lv of [0, 7, 15]) await add(await forgeDot(STEP.findIndex((t, i) => lv >= t && lv < STEP[i + 1]), lv % 3), 160);
  for (const id of CARD_IDS) await add(await cardDot(id), 120);
  let x = 0, y = 0, rowH = 0; const comp = [];
  for (const t of tiles) { const mt = await sharp(t).metadata(); if (x + mt.width > 1400) { x = 0; y += rowH + 4; rowH = 0; } comp.push({ input: t, left: x, top: y }); x += mt.width + 4; rowH = Math.max(rowH, mt.height); }
  await sharp({ create: { width: 1400, height: y + rowH, channels: 4, background: "#fff" } }).composite(comp).png().toFile(out); console.log("preview " + out);
}
