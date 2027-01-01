// 펫 15종 전면 재작업 (2027-01-02, 사용자: "펫 퀄이 너무후져 나노바나나3로 다시 생성해서 적용") — 부화 펫 여섯(슬라임·고블린·늑대·오우거·용·보스)은
//   그동안 다 큰 몬스터 시트를 아기 상자로 줄인 것뿐이라 고유 원화가 없었고, 상점 펫 아홉(고양이·개구리·병아리·새·독수리새끼·고비곰·양·염소·방카르)도
//   이미 나노바나나로 그렸지만 칸이 작아 밋밋했다. 15종을 한 그림체로 새로 그려 own-derive → vendorSheet 로 통일한다(own 원화 펫과 같은 길).
//   원본 = 나노바나나 3 석 장(vendor/nanobanana/pets-redraw-{1,2,3}.webp, 자홍 바탕 5×1, 왼쪽을 봄) — 굵은 외곽 비네트가 있어 generals.mjs 의
//   keyBackground(코너 표본)가 속아, 칸 추출은 scratchpad 파이썬(자홍 색상 판정 + 가장 큰 덩어리만 남김)으로 미리 해 PRE 에 둔다.
// node scripts/retro/pets-redraw.mjs <PRE 폴더(펫당 pet-<id>.png, 키 74, 투명)>
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { vendorSheet } from "./vendor-monsters.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..", ".."), PUB = join(ROOT, "public"), PACK = join(PUB, "skinpacks", "retro");
const PRE = process.argv[2];
if (!PRE) { console.error("usage: pets-redraw.mjs <pre-extracted pngs folder>"); process.exit(1); }

const IDS = ["slime", "goblin", "wolf", "ogre", "dragon", "boss", "cat", "frog", "fox", "penguin", "eaglechick", "skywolf", "lamb", "goatkid", "bankhar"];

for (const pid of IDS) {
  const id = "pet-" + pid, f = join(PRE, id + ".png");
  execFileSync(process.execPath, [join(HERE, "own-derive.mjs"), f, id], { stdio: "inherit" });
}

// 몸집 상자 — 기존 펫 저장소 시트에서 그대로 잰다(pets-ranch.mjs 와 같은 값)
async function boxOf(file) {
  const { data, info } = await sharp(file).ensureAlpha().extract({ left: 0, top: 0, width: 384, height: 384 }).raw().toBuffer({ resolveWithObject: true });
  let x0 = 384, y0 = 384, x1 = 0, y1 = 0;
  for (let y = 0; y < 384; y += 1) for (let x = 0; x < 384; x += 1) if (data[(y * info.width + x) * 4 + 3] > 200) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  return { x0: x0 / 384, y0: y0 / 384, x1: x1 / 384, y1: y1 / 384 };
}
const box = await boxOf(join(PUB, "titans/anim/monsters", "pet-wolf.webp"));

for (const pid of IDS) {
  const id = "pet-" + pid, to = "monsters/" + id + ".webp";
  await (await vendorSheet(id, 96, box, false, 2)).save(join(PACK, to));
  const meta = await sharp(join(PACK, to)).metadata();
  const big = await sharp(join(PACK, to)).resize(meta.width * 2, meta.height * 2, { kernel: "nearest" }).webp({ lossless: true }).toBuffer();
  for (const d of ["anim", "anim-px"]) writeFileSync(join(PUB, "titans", d, "monsters", id + ".webp"), big);
  console.log(id, "팩 시트", `${meta.width}x${meta.height}`);
}
