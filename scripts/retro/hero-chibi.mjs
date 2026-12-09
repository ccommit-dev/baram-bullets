// 주인공 3판 — 동료(ally-chibi.mjs)와 같은 굵은 외곽선 2D 비버 (2026-12-07, 사용자: "캐릭터도 전체 다 바꿔 줬으면 … 동료랑 · 탈것 · 무기 등등").
//   팩의 주인공 시트 이름 · 칸 수 · 칸 비율은 그대로: 대기 · 걷기 6칸(76 × 150 비율) · 공격 8칸(94 × 150) · 탄 방어 4칸, 무기 넷(검 · 창 · 활 · 지팡이) × 직업 옷, 스킨 다섯.
//   기본 몸에 맞춘 장비 겹 그림(hero-gear)은 이 몸과 안 맞으니 팩 manifest 에 hideHeroGear 를 켠다.
import { mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { chibiSvg } from "./ally-chibi.mjs";
import { pixelSheet } from "./pixel-chibi.mjs";
import { RAMPS as R, METAL as M } from "./party.mjs";

const K3 = 3, HW = 76 * K3, HA = 94 * K3, HH = 150 * K3;   // 칸 228 × 450 (공격 282 × 450)
const FRAMES = { idle: 6, walk: 6, attack: 8, guard: 4 }, KINDS = ["sword", "spear", "bow", "staff"], SKINS = ["dawn", "ember", "fox", "frost", "obsidian"];   // 2026-12-09 추가 6종(crimson …)은 hero-ext.mjs 가 frost 이름표를 본떠 붙인다
const BASE = { fur: R.amber, ears: "round", muzzle: M.cream, teeth: true, tail: "beaver", iris: "#5a3418", boots: null };
const JOB = {
  sword: { coat: R.iron, trim: R.scarlet, hat: "sprout", off: "shield", shield: R.scarlet, pauldron: true, weapon: "blade", blade: [16, 2] },
  spear: { coat: R.rust, trim: R.honey, hat: "band", hatRamp: R.scarlet, weapon: "spear", tip: M.steel, straps: true },
  bow: { coat: R.forest, trim: R.leaf, hat: "hunter", hatRamp: R.forest, cape: R.forest, weapon: "bow" },
  staff: { coat: R.cobalt, trim: R.honey, hat: "wizard", hatRamp: R.cobalt, robe: true, weapon: "orb", orb: R.sky },
};
const SKIN = {
  dawn: { coat: R.pearl, trim: R.sun, cape: R.sun },
  ember: { coat: R.scarlet, trim: R.ember, cape: R.ember },
  fox: { fur: R.ginger, ears: "tall", coat: R.teal, trim: R.leaf, tail: null, catTail: true },
  frost: { fur: R.snow, coat: R.ice, trim: R.sky, cape: R.ice },
  obsidian: { coat: R.coal, trim: R.violet, cape: R.violet },
};
const specOf = (job, skin) => ({ ...BASE, ...JOB[job], ...(skin ? SKIN[skin] : {}) });

async function sheet(spec, mode, ride, pixel = false) {
  const n = FRAMES[mode], cw = mode === "attack" ? HA : HW, row = { idle: 0, walk: 1, attack: 2, guard: 3 }[mode];
  const comps = [];
  for (let i = 0; i < n; i += 1) {
    const svg = chibiSvg(spec, row, i, { cw, ch: HH, x: mode === "attack" ? 132 : 120, fy: HH - 4, scale: 1.52, ride, guard: mode === "guard", pixel });
    if (pixel) { comps.push({ svg, col: i, row: 0 }); continue; }
    comps.push({ input: await sharp(Buffer.from(svg)).png().toBuffer(), left: i * cw, top: 0 });
  }
  if (pixel) return pixelSheet(comps, cw / K3, HH / K3, n, 1);   // 도트판: 원래 팩 칸 크기(76 · 94 × 150) 그대로
  return sharp({ create: { width: cw * n, height: HH, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(comps);
}

/** 팩의 주인공 이름표대로 모두 굽는다. src = 원래 주인공 시트 폴더(이름만 읽는다) */
export async function buildHeroChibi(src, out, { pixel = false } = {}) {
  mkdirSync(join(out, "hero"), { recursive: true });
  const keys = {};
  for (const stem of readdirSync(src).filter((f) => f.endsWith(".webp")).map((f) => f.replace(/^hero-/, "").replace(/\.webp$/, ""))) {
    if (stem === "portrait") {
      const svg = chibiSvg(specOf("sword"), 0, 0, { cw: 288, ch: 288, x: 132, fy: 430, scale: 3, pixel });
      await (pixel ? await pixelSheet([{ svg, col: 0, row: 0 }], 96, 96, 1, 1) : sharp(Buffer.from(svg))).webp({ lossless: true }).toFile(join(out, "hero/portrait.webp")); keys.portrait = "hero/portrait.webp"; continue;
    }
    const parts = stem.split("-"), ride = parts[0] === "ride", mode = ride ? parts[1] : parts[0], kind = parts.find((x) => KINDS.includes(x)), skin = parts.find((x) => SKINS.includes(x));
    for (const job of skin ? [kind ?? "sword"] : mode === "attack" ? [kind ?? "sword"] : KINDS) {
      const key = !skin && mode !== "attack" && job !== "sword" ? stem + "-" + job : stem;
      await (await sheet(specOf(job, skin), mode, ride, pixel)).webp({ lossless: true, effort: 4 }).toFile(join(out, "hero", key + ".webp"));
      keys[key] = "hero/" + key + ".webp";
    }
  }
  return keys;
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, "/")}`) {
  const keys = await buildHeroChibi(process.argv[2] ?? "public/titans/anim/hero", process.argv[3] ?? "public/skinpacks/retro", { pixel: process.argv.includes("--pixel") });
  console.log("hero-chibi:", Object.keys(keys).length);
}
