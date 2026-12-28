// 등급표 시안 펫 둘 (2026-12-28 사용자: "등급별 리소스 추가") — UR 금빛 독수리 새끼 · UUR 천상 늑대
//   원본 = 나노바나나 3 한 장(vendor/nanobanana/pets-tier.webp, 자홍 바탕 2×1, 왼쪽을 봄). pets-steppe.mjs 와 같은 길:
//   칸마다 바탕을 빼고 초원 펫과 같은 키(74)로 k-centroid 줄인 뒤 own-derive 로 대기 · 걷기 · 공격 칸을 만든다. 사냥터 공격 띠(nbatk)는 nb-monster-walk 로 따로.
//   node scripts/retro/pets-tier.mjs   → vendor/own/pet-<id>/ (own-derive 를 이어 부른다) · 팩 monsters/pet-<id>.webp · 저장소 titans/anim(-px)/monsters/pet-<id>.webp
//   사냥터 공격 띠: nb-monster-walk ref --bg green → 나노바나나 3(vendor/nanobanana/pets-attack/tier-pets-atk.webp) → nb-hunter-sheet --key flood → apply --name nbatk --fit 3 → topdown-sprites --monsters pet-eaglechick pet-skywolf
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { load, png, keyBackground, cellBox, kcentroid } from "./generals.mjs";
import { vendorSheet } from "./vendor-monsters.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), SRC = join(HERE, "vendor", "nanobanana", "pets-tier.webp");
const ORDER = ["eaglechick", "skywolf"];
const H = 74;   // pets-steppe 와 같은 키

const S = await load(SRC), tmp = join(tmpdir(), "pets-tier");
mkdirSync(tmp, { recursive: true });
keyBackground(S, ORDER.length);
for (const [c, pid] of ORDER.entries()) {
  const id = "pet-" + pid, cell = cellBox(S, c, ORDER.length), small = kcentroid(cell, H / cell.h), f = join(tmp, id + ".png");
  await png(small).png().toFile(f);
  execFileSync(process.execPath, [join(HERE, "own-derive.mjs"), f, id], { stdio: "inherit" });
  console.log(id, `${cell.w}x${cell.h}`, "→", `${small.w}x${small.h}`);
}

// 옆 보기 팩 시트 — make-retro-pack 의 펫 줄(vendorSheet(id, 96, 상자, false, 2))과 같은 값. 팩 전체(make-retro-pack)는 폴더를 지우고 다시 쓰니 이 둘만 굽는다.
//   크기 상자는 검독수리(UUR) 저장소 시트에서 잰다 — 사냥터 · 카드에서 최상위 펫과 같은 몸집(쌍봉낙타 시트는 옛 아기 용 그림이라 상자가 작아 독수리 새끼가 콩알만 했다).
//   저장소 시트(titans/anim · anim-px)는 팩 시트를 점 그대로 2배 — 칸 배치(4 × 4)가 같아 팩을 끈 화면에서도 같은 펫이 나온다
const ROOT = join(HERE, "..", ".."), PUB = join(ROOT, "public"), PACK = join(PUB, "skinpacks", "retro"), TWIN = { eaglechick: "pet-boss", skywolf: "pet-boss" };
async function boxOf(file) {
  const { data, info } = await sharp(file).ensureAlpha().extract({ left: 0, top: 0, width: 384, height: 384 }).raw().toBuffer({ resolveWithObject: true });
  let x0 = 384, y0 = 384, x1 = 0, y1 = 0;
  for (let y = 0; y < 384; y += 1) for (let x = 0; x < 384; x += 1) if (data[(y * info.width + x) * 4 + 3] > 200) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  return { x0: x0 / 384, y0: y0 / 384, x1: x1 / 384, y1: y1 / 384 };
}
const manPath = join(PACK, "manifest.json");
let man = readFileSync(manPath, "utf8");
for (const pid of ORDER) {
  const id = "pet-" + pid, to = "monsters/" + id + ".webp";
  await (await vendorSheet(id, 96, await boxOf(join(PUB, "titans/anim/monsters", TWIN[pid] + ".webp")), false, 2)).save(join(PACK, to));
  const meta = await sharp(join(PACK, to)).metadata();
  const big = await sharp(join(PACK, to)).resize(meta.width * 2, meta.height * 2, { kernel: "nearest" }).webp({ lossless: true }).toBuffer();
  for (const d of ["anim", "anim-px"]) writeFileSync(join(PUB, "titans", d, "monsters", id + ".webp"), big);
  if (!man.includes(`"${id}": "${to}"`)) man = man.replace(/( *)"pet-penguin": "monsters\/pet-penguin\.webp",(\r?\n)/, (all, sp, nl) => `${all}${sp}"${id}": "${to}",${nl}`);
  console.log(id, "팩 시트", `${meta.width}x${meta.height}`);
}
writeFileSync(manPath, man);
