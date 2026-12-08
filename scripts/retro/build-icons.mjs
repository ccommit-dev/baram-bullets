#!/usr/bin/env node
// 아이콘만 다시 굽기 — 유물 67 · 재화/메뉴 · 콘텐츠 판 · 스킬(사냥터 · 성문). make-retro-pack 의 아이콘 줄과 같은 경로 · 같은 manifest 키. 2026-12-07 굵은 외곽선 2D
//   node scripts/retro/build-icons.mjs
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { ICON_FILES } from "./icons.mjs";
import { RELICS } from "./relics.mjs";
import { contentSpriteChibi, iconSvg, png, relicSvg, skillSvgs } from "./icons-chibi.mjs";

const OUT = resolve("public/skinpacks/retro"), MAN = join(OUT, "manifest.json"), m = JSON.parse(readFileSync(MAN, "utf8"));
mkdirSync(join(OUT, "icons"), { recursive: true });
export async function writeIcons(m, OUT) {
  const put = async (img, path) => { const to = "icons/" + path.split("/").slice(-2).join("-"); await img.toFile(join(OUT, to)); m.files[path] = to; };
  let n = 0;
  for (const [path, id] of Object.entries(ICON_FILES)) { await put(png(iconSvg(id)), path); n += 1; }
  for (const [path, svg] of Object.entries(skillSvgs())) { await put(png(svg), path); n += 1; }
  for (const id of RELICS) { await put(png(relicSvg(id)), "titans/relics/" + id + ".png"); n += 1; }
  await put(await contentSpriteChibi(), "ui/content-icons/content-sprite-v1.png"); n += 1;
  return n;
}
if (process.argv[1]?.endsWith("build-icons.mjs")) { const n = await writeIcons(m, OUT); writeFileSync(MAN, JSON.stringify(m)); console.log("build-icons:", n); }
