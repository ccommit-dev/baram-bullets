#!/usr/bin/env node
// 아이콘만 다시 굽기 — 유물 67 · 재화/메뉴 · 콘텐츠 판 · 스킬(사냥터 · 성문). make-retro-pack 의 아이콘 줄과 같은 경로 · 같은 manifest 키. 2026-12-07 굵은 외곽선 2D
//   node scripts/retro/build-icons.mjs
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { ICON_FILES } from "./icons.mjs";
import { RELICS } from "./relics.mjs";
import { relicPixel } from "./relics-pixel.mjs";
import { contentSpriteChibi, iconSvg, png, relicSvg, skillSvgs } from "./icons-chibi.mjs";
import { contentSpriteVendor, iconVendor, skillVendorPngs } from "./icons-vendor.mjs";
import { arcadeIconPng, contentSpriteArcade } from "./icons-arcade.mjs";
import { nbIcon, skillNbPngs } from "./icons-nb.mjs";
import { softRelicPng, softSkillPngs } from "./nb-soft-icons.mjs";
import sharp from "sharp";

const OUT = resolve("public/skinpacks/retro"), MAN = join(OUT, "manifest.json"), m = JSON.parse(readFileSync(MAN, "utf8"));
mkdirSync(join(OUT, "icons"), { recursive: true });
export async function writeIcons(m, OUT) {
  const put = async (img, path) => { const to = "icons/" + path.split("/").slice(-2).join("-"); await img.toFile(join(OUT, to)); m.files[path] = to; };
  let n = 0;
  // 2026-12-10 make-retro-pack 4판과 같은 길 — 받은 도트(icons-vendor)가 먼저, 없는 칸만 3판 그림. 예전엔 3판만 써서 이 스크립트를 돌리면 받은 도트가 되돌아갔다
  for (const [path, id] of Object.entries(ICON_FILES)) { await put((await nbIcon(id)) ?? (await iconVendor(id)) ?? png(iconSvg(id)), path); n += 1; }
  const skillV = { ...skillVendorPngs(), ...(await skillNbPngs()), ...(await softSkillPngs()) };   // 2026-12-11 5판: 사냥터 스킬 · 재화 = 나노바나나(icons-nb.mjs) · 2026-12-18 부드러운 스킬(nb-soft-icons.mjs)이 먼저
  for (const [path, svg] of Object.entries(skillSvgs())) { await put(skillV[path] ?? png(svg), path); n += 1; }
  for (const id of RELICS) { await put((await softRelicPng(id)) ?? (await relicPixel(id)), "titans/relics/" + id + ".png"); n += 1; }   // 2026-12-09 유물 = 도트(relics-pixel.mjs) · 2026-12-18 부드러운 유물이 있으면 그것
  await put((await contentSpriteVendor()) ? await contentSpriteArcade() : await contentSpriteChibi(), "ui/content-icons/content-sprite-v1.png"); n += 1;   // 2026-12-10 앞 셋 = 오락실 그림
  // 2026-12-10 동전 마을 오락실(make-retro-pack 과 같은 줄) — 동료 = 2P 패드 · 상점 = 동전 더미 · 안내 단추. 빠지면 이 스크립트가 받은 도트로 되돌린다
  for (const [path, k] of [["ui/content-icons/nav-ally.png", "ally"], ["ui/content-icons/nav-shop.png", "shop"]]) { await put(sharp(await arcadeIconPng(k)), path); n += 1; }
  await sharp(await arcadeIconPng("pointer")).toFile(join(OUT, "icons/ui-pointer-arcade.png")); m.files["ui/content-icons/ui-pointer.png"] = "icons/ui-pointer-arcade.png";
  return n;
}
if (process.argv[1]?.endsWith("build-icons.mjs")) { const n = await writeIcons(m, OUT); writeFileSync(MAN, (JSON.stringify(m, null, 1) + "\n").replace(/\n/g, "\r\n")); console.log("build-icons:", n); }
