// 나노바나나 2 · sprite-gen 으로 그린 무기 아이콘 24 · 세트 파츠 아이콘 20 · 마을 주민 7 을 팩에 굽는다 (2026-12-11, 사용자: "바람 불렛에 나노바나나2, sprite gen 으로 만든 리소스 모두 적용 배포")
//   원본 = scripts/retro/vendor/nanobanana/{weapons,parts,npcs}/ — 무기 · 파츠는 32점 도트 한 장, 주민은 정면 한 장을 sprite-gen breathe 로 숨쉬기 네 칸(idle-0..3)으로 미리 구운 것.
//   · 무기 아이콘: 지금 등급 빛 고리(weapons-chibi glowRing · sparkles, dotify)를 깔고 그 위에 새 그림 → ×2 = 64. 손에 드는 무기(세로)는 그대로 둔다.
//   · 세트 파츠: 받은 그림은 한 등급뿐이라 -2(SR · SSR) · -3(UR · LR) 은 같은 그림 밑에 자수정 · 황금 빛 고리를 깐다. 36 × 36.
//   · 주민: npc-vendor 와 같은 틀(4칸 × 칸 160, 발 줄 148 · 가운데 x 84), 그림은 ×3 최근접. id 는 옛 이름 그대로.
//   · 성문 방어 스킬: 24점 색 타일 한 장 → ×7 = 168, skills-<id> · skills-tile-<id> 둘 다(지금도 같은 그림). 사냥터 스킬(titans)은 icons-nb.mjs 가 맡아 건드리지 않는다.
//   다시 굽기:  node scripts/retro/nb-gear-npc.mjs   (manifest 가 가리키는 팩 파일만 덮는다)
import sharp from "sharp";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { dotSheet } from "./dotify.mjs";
import { TIER, glowRing, sparkles } from "./weapons-chibi.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), NB = join(HERE, "vendor", "nanobanana");
const OUT = join(HERE, "../../public/skinpacks/retro"), m = JSON.parse(readFileSync(join(OUT, "manifest.json"), "utf8"));
const KINDS = ["sword", "spear", "bow", "staff"], SLOTS = ["helmet", "armor", "shoulder", "gloves", "boots"];
const SKILLS = ["basic-bow", "basic-spear", "basic-staff", "basic-sword", "basic", "bolt", "earth", "fire", "holy", "ice", "meteor", "poison", "shadow", "ultimate", "water", "wind"];
const NPC = ["badger", "otter", "hog", "crane", "mole", "frog", "merchant"];
const clear = { r: 0, g: 0, b: 0, alpha: 0 };
const big = (file, k) => sharp(file).metadata().then((md) => sharp(file).resize(md.width * k, md.height * k, { kernel: "nearest" }).png().toBuffer());
const ring = async (g, size, k, { box = 64, r = 22 } = {}) => {
  const t = TIER[g], glow = glowRing(t, 0).replace('r="22"', `r="${r}"`);
  return (await dotSheet([{ svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${box} ${box}">${glow}${sparkles(t, g >= 4 ? 1 : 0)}</svg>`, col: 0, row: 0 }], size, size, 1, 1, { K: k, colours: 16 })).png().toBuffer();
};
let n = 0;
const put = async (img, to, webp) => { if (!to) throw new Error("manifest 에 자리 없음"); await (webp ? sharp(img).webp({ lossless: true }) : sharp(img).png()).toFile(join(OUT, to)); n += 1; };

for (const k of KINDS) for (let g = 0; g < 6; g += 1) {
  const icon = await sharp(await ring(g, 32, 2)).composite([{ input: await big(join(NB, "weapons", `${k}-g${g}.png`), 2), left: 0, top: 0 }]).png().toBuffer();
  await put(icon, m.files[`titans/gear/icon/${k}-g${g}.png`]);
  const old = [[1, 0], [2, 2], [3, 4]].find(([, gg]) => gg === g);
  if (old) await put(icon, m.files[`titans/gear/icon/${k}-${old[0]}.png`]);
}
for (const k of KINDS) for (const s of SLOTS) {
  const src = join(NB, "parts", `${k}-${s}.png`), base = await sharp(src).extend({ top: 2, bottom: 2, left: 2, right: 2, background: clear }).png().toBuffer();
  await put(base, m.files[`titans/gear/set-${k}-${s}.png`]);
  for (const [step, g] of [[2, 3], [3, 4]]) await put(await sharp(await ring(g, 36, 1, { r: 28 })).composite([{ input: base, left: 0, top: 0 }]).png().toBuffer(), m.files[`titans/gear/set-${k}-${s}-${step}.png`]);
}
const CELL = 160, K = 3, FOOT = 148, CX = 84;
for (const id of NPC) {
  const frames = await Promise.all([0, 1, 2, 3].map((i) => sharp(join(NB, "npcs", id, `idle-${i}.png`)).ensureAlpha().raw().toBuffer({ resolveWithObject: true })));
  const { width: w, height: h } = frames[0].info;
  let x0 = w, x1 = -1, y1 = -1;
  for (const { data } of frames) for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) if (data[(y * w + x) * 4 + 3]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const left = Math.round(CX - ((x0 + x1 + 1) / 2) * K), top = FOOT - (y1 + 1) * K;
  if (left < 0 || top < 0 || left + w * K > CELL) throw new Error(`${id}: 칸 밖`);
  const comp = await Promise.all(frames.map(async ({ data }, i) => ({ input: await sharp(data, { raw: { width: w, height: h, channels: 4 } }).resize(w * K, h * K, { kernel: "nearest" }).png().toBuffer(), left: i * CELL + left, top })));
  await put(await sharp({ create: { width: CELL * 4, height: CELL, channels: 4, background: clear } }).composite(comp).png().toBuffer(), m.npcs[id], true);
}
for (const id of SKILLS) { const img = await big(join(NB, "skills", `${id}.png`), 7); await put(img, `icons/skills-${id}.png`); await put(img, `icons/skills-tile-${id}.png`); }
console.log(`nb-gear-npc: ${n} files`);
