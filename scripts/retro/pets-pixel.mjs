// 부화 펫 6종 = 그 몬스터의 받은 도트(2026-12-11, 사용자: "펫이랑 탈것 각각 특징별로 등급 및 특색 살리고 … 아트풍 비슷한거 기준으로").
//   부화 펫은 "그 몬스터의 아기 버전"이다(titans/pets.ts — 도감 1,000 처치로 부화). 예전 팩은 펫만 굵은 외곽선 2D(creatureChibi)로 그려
//   받은 도트 몬스터 옆에서 그림결이 달랐다. 이제 같은 몬스터 시트(vendorSheet)를 펫 원래 상자(아기 체형 — 몬스터보다 작다)에 맞춰 굽는다.
//   상점 펫 넷(고양이 · 개구리 · 병아리 · 새)은 짝 몬스터가 없어 그대로 둔다.
//   node scripts/retro/pets-pixel.mjs   (make-retro-pack 도 같은 규칙 — PET_SOURCE)
import sharp from "sharp";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { VENDOR, vendorSheet } from "./vendor-monsters.mjs";

/** 부화 펫 → 짝 몬스터(게임 그림 id). make-retro-pack 의 PETS 와 같다 */
export const PET_SOURCE = { "pet-slime": "slime", "pet-goblin": "goblin", "pet-wolf": "shadow-wolf-clean", "pet-ogre": "ogre", "pet-dragon": "dragon", "pet-boss": "storm-drake" };

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../.."), PUB = join(ROOT, "public"), OUT = join(PUB, "skinpacks", "retro");
async function boxOf(file) {
  const { data } = await sharp(file).ensureAlpha().extract({ left: 0, top: 0, width: 384, height: 384 }).raw().toBuffer({ resolveWithObject: true });
  let x0 = 384, y0 = 384, x1 = 0, y1 = 0;
  for (let y = 0; y < 384; y += 1) for (let x = 0; x < 384; x += 1) if (data[(y * 384 + x) * 4 + 3] > 40) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  return { x0: x0 / 384, y0: y0 / 384, x1: (x1 + 1) / 384, y1: (y1 + 1) / 384 };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const m = JSON.parse(readFileSync(join(OUT, "manifest.json"), "utf8"));
  for (const [pet, src] of Object.entries(PET_SOURCE)) {
    if (!VENDOR[src]) throw new Error(pet + " 짝 몬스터 " + src + " 가 받은 도트 표에 없다");
    const bx = await boxOf(join(PUB, "titans/anim/monsters/" + pet + ".webp"));
    const d = await vendorSheet(src, 96, bx, false, 2);
    await d.save(join(OUT, "monsters", pet + ".webp"));
    if (m.monsters[pet] !== "monsters/" + pet + ".webp") throw new Error("manifest monsters." + pet + " 경로가 다르다");
    console.log(pet, "←", src, VENDOR[src].name, "상자", Object.values(bx).map((v) => v.toFixed(2)).join(","));
  }
}
