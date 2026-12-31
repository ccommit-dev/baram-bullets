// 목장 펫 셋 + 목장 양 (2026-12-31 사용자: "현재 펫은 이런데 우리 목장에 맞게 알맞게 더추가") — R 아기 양 · SR 아기 염소 · SSR 방카르 강아지, 넷째 칸은 목장을 돌아다니는 다 큰 양
//   원본 = 나노바나나 3 한 장(vendor/nanobanana/pets-ranch.webp, 자홍 바탕 4×1, 왼쪽을 봄). pets-tier.mjs 와 같은 길:
//   칸마다 바탕을 빼고 초원 펫과 같은 키(74)로 k-centroid 줄인 뒤 own-derive 로 대기 · 걷기 · 공격 칸, 팩 옆 보기 시트 · 저장소 시트를 굽는다.
//   양(넷째 칸)은 펫이 아니라 목장 그림 위에 돌아다니는 양(herd/RanchLife) — public/ui/herd/sheep-side.png 한 장만 쓴다.
//   node scripts/retro/pets-ranch.mjs   → 이어서 node scripts/retro/topdown-sprites.mjs --monsters pet-lamb pet-goatkid pet-bankhar
//   사냥터 공격 띠: nb-monster-walk ref <png> pet-lamb,pet-goatkid,pet-bankhar,pet-lamb --bg green → 나노바나나 3(vendor/nanobanana/pets-attack/ranch-pets-atk.webp, 줄 = 양 · 염소 · 방카르 · 양)
//     → nb-hunter-sheet <원본> <출력> 4 4 --key flood → nb-monster-walk apply <출력> pet-lamb,pet-goatkid,pet-bankhar,pet-lamb --name nbatk --fit 3 → topdown-sprites --monsters pet-lamb pet-goatkid pet-bankhar
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { load, png, keyBackground, cellBox, kcentroid } from "./generals.mjs";
import { vendorSheet } from "./vendor-monsters.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), SRC = join(HERE, "vendor", "nanobanana", "pets-ranch.webp");
const CELLS = ["lamb", "goatkid", "bankhar", "sheep"], PETS = CELLS.slice(0, 3);
const H = 74;   // pets-steppe · pets-tier 와 같은 키
const ROOT = join(HERE, "..", ".."), PUB = join(ROOT, "public"), PACK = join(PUB, "skinpacks", "retro");

const S = await load(SRC), tmp = join(tmpdir(), "pets-ranch");
mkdirSync(tmp, { recursive: true });
keyBackground(S, CELLS.length);
for (const [c, pid] of CELLS.entries()) {
  const cell = cellBox(S, c, CELLS.length);
  if (pid === "sheep") {
    // 목장 양 — 펫보다 조금 크게(다 큰 양). 그리는 쪽이 오른쪽으로 갈 때 뒤집는다
    const small = kcentroid(cell, 64 / cell.h);
    await png(small).png({ palette: true }).toFile(join(PUB, "ui", "herd", "sheep-side.png"));
    console.log("sheep-side", `${cell.w}x${cell.h}`, "→", `${small.w}x${small.h}`);
    continue;
  }
  const id = "pet-" + pid, small = kcentroid(cell, H / cell.h), f = join(tmp, id + ".png");
  await png(small).png().toFile(f);
  execFileSync(process.execPath, [join(HERE, "own-derive.mjs"), f, id], { stdio: "inherit" });
  console.log(id, `${cell.w}x${cell.h}`, "→", `${small.w}x${small.h}`);
}

// 옆 보기 팩 시트 — pets-tier.mjs 와 같은 값(vendorSheet(id, 96, 상자, false, 2)). 몸집 상자는 같은 등급대 하닥 늑대(SSR) 저장소 시트에서 잰다
async function boxOf(file) {
  const { data, info } = await sharp(file).ensureAlpha().extract({ left: 0, top: 0, width: 384, height: 384 }).raw().toBuffer({ resolveWithObject: true });
  let x0 = 384, y0 = 384, x1 = 0, y1 = 0;
  for (let y = 0; y < 384; y += 1) for (let x = 0; x < 384; x += 1) if (data[(y * info.width + x) * 4 + 3] > 200) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  return { x0: x0 / 384, y0: y0 / 384, x1: x1 / 384, y1: y1 / 384 };
}
const manPath = join(PACK, "manifest.json"), box = await boxOf(join(PUB, "titans/anim/monsters", "pet-wolf.webp"));
let man = readFileSync(manPath, "utf8");
for (const pid of PETS) {
  const id = "pet-" + pid, to = "monsters/" + id + ".webp";
  await (await vendorSheet(id, 96, box, false, 2)).save(join(PACK, to));
  const meta = await sharp(join(PACK, to)).metadata();
  const big = await sharp(join(PACK, to)).resize(meta.width * 2, meta.height * 2, { kernel: "nearest" }).webp({ lossless: true }).toBuffer();
  for (const d of ["anim", "anim-px"]) writeFileSync(join(PUB, "titans", d, "monsters", id + ".webp"), big);
  if (!man.includes(`"${id}": "${to}"`)) man = man.replace(/( *)"pet-skywolf": "monsters\/pet-skywolf\.webp",(\r?\n)/, (all, sp, nl) => `${all}${sp}"${id}": "${to}",${nl}`);
  console.log(id, "팩 시트", `${meta.width}x${meta.height}`);
}
writeFileSync(manPath, man);
