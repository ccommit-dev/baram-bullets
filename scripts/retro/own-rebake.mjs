// 몇 종만 팩 그림을 다시 굽는다 (2026-12-14) — make-retro-pack 전체 굽기(파일 900여 개 · manifest 순서 바뀜) 없이, 바꾼 몬스터 id 의 세 가지 그림만:
//   monsters/<id>.webp(사냥터 · 성문 방어 시트) · bosses/<id>.webp(큰 칸 128, 대장 · 정예로 쓰는 id 만) · thumbs/<id>.webp(도감) · generated/<id>{,-hit,-defeat}.png(낱장). 경로는 이미 manifest 에 있어 파일만 바꾼다.
//   계산은 make-retro-pack.mjs 의 몬스터 칸과 같다. 위에서 보는 사냥터 시트는 topdown-sprites.mjs 로 따로 굽는다.
//   node scripts/retro/own-rebake.mjs <id> [id ...]
import sharp from "sharp";
import { existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Dots } from "./dots.mjs";
import { VENDOR, vendorSheet } from "./vendor-monsters.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../.."), PUB = join(ROOT, "public"), OUT = join(PUB, "skinpacks/retro");
const flips = new Set(["fire-demon", "thorn-boar-king", "flame-wyvern-clean", "lava-drake"]);   // make-retro-pack 과 같은 표
async function boxOf(file) { const { data, info } = await sharp(file).ensureAlpha().extract({ left: 0, top: 0, width: 384, height: 384 }).raw().toBuffer({ resolveWithObject: true }); let x0 = 384, y0 = 384, x1 = 0, y1 = 0; for (let y = 0; y < 384; y += 1) for (let x = 0; x < 384; x += 1) if (data[(y * info.width + x) * 4 + 3] > 200) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return { x0: x0 / 384, y0: y0 / 384, x1: x1 / 384, y1: y1 / 384 }; }

for (const id of process.argv.slice(2)) {
  if (!VENDOR[id]) throw new Error("VENDOR 에 없는 id: " + id);
  const n = 96, bx = await boxOf(join(PUB, "titans/anim/monsters/" + id + ".webp")), flip = flips.has(id);
  await (await vendorSheet(id, n, bx, flip, 2)).save(join(OUT, "monsters/" + id + ".webp"));
  if (existsSync(join(PUB, "titans/anim/monsters-hd/" + id + ".webp"))) await (await vendorSheet(id, 128, bx, flip, 2)).save(join(OUT, "bosses/" + id + ".webp"));
  if (existsSync(join(PUB, "titans/generated/monsters/thumbs/" + id + ".webp"))) {
    const dt = await vendorSheet(id, n, bx, flip, 1), t = new Dots(n, n);
    for (let y = 0; y < n; y += 1) dt.d.copy(t.d, y * n * 4, y * dt.w * 4, y * dt.w * 4 + n * 4);
    const b = t.bbox(), s = Math.max(b.x1 - b.x0, b.y1 - b.y0) + 3, c = new Dots(s, s);
    c.blit(t, Math.round(-b.x0 + (s - (b.x1 - b.x0 + 1)) / 2), -b.y0 + s - 2 - (b.y1 - b.y0));
    await c.save(join(OUT, "thumbs/" + id + ".webp"));
  }
  const sheet = await vendorSheet(id, 128, { x0: 0.04, y0: 0.04, x1: 0.96, y1: 0.97 }, flip, 1);
  for (const [suf, c, r] of [["", 0, 0], ["-hit", 0, 3], ["-defeat", 1, 3]]) {
    if (!existsSync(join(PUB, "titans/generated/monsters/" + id + suf + ".png"))) continue;
    const to = join(OUT, "generated", id + suf + ".png"); mkdirSync(dirname(to), { recursive: true });
    await sharp(sheet.d, { raw: { width: sheet.w, height: sheet.h, channels: 4 } }).extract({ left: c * 128, top: r * 128, width: 128, height: 128 }).png({ palette: true, dither: 0 }).toFile(to);
  }
  console.log("rebake", id);
}
