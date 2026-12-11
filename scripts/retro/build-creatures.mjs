#!/usr/bin/env node
// 몬스터 · 펫 · 대장 · 도감 낱장만 다시 굽기 — make-retro-pack 의 몬스터 줄과 같은 결과(팩 전체를 다시 쓰지 않는다). 2026-12-07 굵은 외곽선 2D
//   node scripts/retro/build-creatures.mjs
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import sharp from "sharp";
import { BOSSES, CAST, PET_CAST } from "./creatures.mjs";
import { creatureChibi } from "./creature-chibi.mjs";
import { EXTRA_BOSSES, EXTRA_CAST } from "./creatures-extra.mjs";
import { Dots } from "./dots.mjs";
import { PET_SOURCE } from "./pets-pixel.mjs";
import { MOUNT_PIXEL as MOUNTS } from "./mount-pixel.mjs";   // 탈것 15종은 mount-pixel.mjs 가 굽는다

const PUB = resolve("public"), OUT = join(PUB, "skinpacks", "retro"), MAN = join(OUT, "manifest.json");
const m = JSON.parse(readFileSync(MAN, "utf8"));
const ids = (dir) => readdirSync(join(PUB, dir)).filter((f) => f.endsWith(".webp")).map((f) => f.slice(0, -5)).sort();
const save = async (d, to) => { await d.save(join(OUT, to)); return to; };
const flips = new Set(["fire-demon", "thorn-boar-king", "flame-wyvern-clean", "lava-drake"]);
async function boxOf(file) { const { data, info } = await sharp(file).ensureAlpha().extract({ left: 0, top: 0, width: 384, height: 384 }).raw().toBuffer({ resolveWithObject: true }); let x0 = 384, y0 = 384, x1 = 0, y1 = 0; for (let y = 0; y < 384; y += 1) for (let x = 0; x < 384; x += 1) if (data[(y * info.width + x) * 4 + 3] > 200) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return { x0: x0 / 384, y0: y0 / 384, x1: x1 / 384, y1: y1 / 384 }; }
const PETS = { "pet-slime": "slime", "pet-goblin": "goblin", "pet-wolf": "shadow-wolf-clean", "pet-ogre": "ogre", "pet-dragon": "dragon", "pet-boss": "storm-drake" };
let nMon = 0, nBoss = 0, nOne = 0;
for (const id of ids("titans/anim/monsters")) {
  const src = join(PUB, "titans/anim/monsters/" + id + ".webp"), def = PET_CAST[id] ?? CAST[PETS[id] ?? id] ?? BOSSES[id] ?? EXTRA_CAST[id], to = "monsters/" + id + ".webp";
  if (MOUNTS.includes(id) || !def || PET_SOURCE[id]) continue;   // 부화 펫은 pets-pixel.mjs(받은 도트, 2026-12-11)
  const n = 96, bx = await boxOf(src), d = await creatureChibi(def[1], n, bx, flips.has(id), 2), dt = await creatureChibi(def[1], n, bx, flips.has(id), 1);
  m.monsters[id] = await save(d, to); nMon += 1;
  if (existsSync(join(PUB, "titans/generated/monsters/thumbs/" + id + ".webp"))) { const t = new Dots(n, n); for (let y = 0; y < n; y += 1) dt.d.copy(t.d, y * n * 4, y * dt.w * 4, y * dt.w * 4 + n * 4); const b = t.bbox(), s = Math.max(b.x1 - b.x0, b.y1 - b.y0) + 3, c = new Dots(s, s); c.blit(t, Math.round(-b.x0 + (s - (b.x1 - b.x0 + 1)) / 2), -b.y0 + s - 2 - (b.y1 - b.y0)); m.files["titans/generated/monsters/thumbs/" + id + ".webp"] = await save(c, "thumbs/" + id + ".webp"); }
}
for (const id of ids("titans/anim/monsters-hd")) if (BOSSES[id] ?? EXTRA_BOSSES[id]) { m.bosses[id] = await save(await creatureChibi((BOSSES[id] ?? EXTRA_BOSSES[id])[1], 128, await boxOf(join(PUB, "titans/anim/monsters/" + id + ".webp")), flips.has(id), 2), "bosses/" + id + ".webp"); nBoss += 1; }
for (const [id, [, fn]] of Object.entries({ ...CAST, ...BOSSES, ...EXTRA_CAST, ...EXTRA_BOSSES })) {
  const sheet = await creatureChibi(fn, 128, { x0: 0.04, y0: 0.04, x1: 0.96, y1: 0.97 }, flips.has(id), 1);
  for (const [suf, c, r] of [["", 0, 0], ["-hit", 0, 3], ["-defeat", 1, 3]]) {
    const path = "titans/generated/monsters/" + id + suf + ".png"; if (!existsSync(join(PUB, path))) continue;
    const to = join(OUT, "generated", id + suf + ".png"); mkdirSync(dirname(to), { recursive: true });
    await sharp(sheet.d, { raw: { width: sheet.w, height: sheet.h, channels: 4 } }).extract({ left: c * 128, top: r * 128, width: 128, height: 128 }).png().toFile(to);
    m.files[path] = "generated/" + id + suf + ".png"; nOne += 1;
  }
}
writeFileSync(MAN, JSON.stringify(m));
console.log(`build-creatures: 몬스터 · 펫 ${nMon} · 대장 ${nBoss} · 낱장 ${nOne}`);
