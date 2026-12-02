#!/usr/bin/env node
// 예제 스킨 팩 만들기 — 이 저장소의 기본(비버) 그림 일부를 색만 돌려 public/skinpacks/sample/ 에 docs/SKIN_PACK.md 형식으로 쓴다.
// 색을 돌리는 까닭: 켰을 때 정말 팩 그림이 쓰였는지 화면만 보고 알 수 있게. 몬스터 slime 은 일부러 반 크기 칸(192²)으로 써서
// "칸 배치가 다른 시트 → 게임 배치로 다시 짜기" 경로도 실제로 돈다. 바꾸지 않은 id 는 게임이 기본 그림을 쓴다.
//
//   node scripts/make-sample-skinpack.mjs
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const PUB = join(ROOT, "public");
const ID = "sample";
const OUT = join(PUB, "skinpacks", ID);
const HUE = 150;   // 색상환을 150° 돌린다 — 갈색 비버 → 파랑 · 보라 쪽

rmSync(OUT, { recursive: true, force: true });
const write = async (from, to, { half = false } = {}) => {
  const dst = join(OUT, to);
  mkdirSync(dirname(dst), { recursive: true });
  let img = sharp(join(PUB, from)).ensureAlpha().modulate({ hue: HUE, saturation: 1.15 });
  if (half) { const m = await sharp(join(PUB, from)).metadata(); img = img.resize(Math.round(m.width / 2), Math.round(m.height / 2)); }
  await img.webp({ quality: 80, alphaQuality: 90 }).toFile(dst);
  return to;
};

const manifest = {
  format: 1,
  id: ID,
  name: "예제 팩",
  author: "이 저장소의 기본 그림(색만 바꿈)",
  // 게임 칸 배치와 같은 시트는 layout 을 안 적어도 된다. 여기서는 형식을 보여 주려고 동료 배치를 적어 둔다(게임과 같아 그대로 쓴다)
  layouts: {
    ally: { cell: [360, 274], cols: 8, feet: [0.5, 0.87], actions: { idle: { row: 0, frames: 6 }, walk: { row: 1, frames: 6 }, attack: { row: 2, frames: 8 }, hit: { row: 3, frames: 4 } } },
  },
  hero: {
    idle: await write("titans/anim/hero/hero-idle.webp", "hero/idle.webp"),
    walk: await write("titans/anim/hero/hero-walk.webp", "hero/walk.webp"),
    attack: await write("titans/anim/hero/hero-attack.webp", "hero/attack.webp"),
    portrait: await write("titans/anim/hero/hero-portrait.webp", "hero/portrait.webp"),
  },
  allies: {
    mia: await write("titans/anim/allies/mia.webp", "allies/mia.webp"),
    leon: await write("titans/anim/allies/leon.webp", "allies/leon.webp"),
  },
  monsters: {
    // 반 크기 칸 — 부팅 때 게임 배치(384² · 발 0.955)로 다시 짜인다
    slime: {
      src: await write("titans/anim/monsters/slime.webp", "monsters/slime-half.webp", { half: true }),
      layout: { cell: [192, 192], cols: 4, feet: [0.5, 0.955], actions: { idle: { row: 0, frames: 4 }, prepare: { row: 1, frames: 2 }, attack: { row: 2, frames: 4 }, hit: { row: 3, frames: 2 } } },
    },
    goblin: await write("titans/anim/monsters/goblin.webp", "monsters/goblin.webp"),
  },
  bosses: {
    "moss-golem-clean": await write("titans/anim/monsters-hd/moss-golem-clean.webp", "bosses/moss-golem.webp"),
  },
  effects: {
    "impact-blade": await write("titans/fx/impact-blade.webp", "fx/impact-blade.webp"),
    "impact-fire": await write("titans/fx/impact-fire.webp", "fx/impact-fire.webp"),
    "burst-fire": await write("titans/fx/burst-fire.webp", "fx/burst-fire.webp"),
    "slash-default": await write("titans/fx/slash-default.webp", "fx/slash-default.webp"),
  },
  tiles: {
    "ground-meadow": await write("titans/backgrounds/ground-meadow.webp", "tiles/ground-meadow.webp"),
    meadow: await write("titans/backgrounds/meadow.webp", "tiles/meadow.webp"),
  },
  files: {
    "beat/bg/stage.webp": await write("beat/bg/stage.webp", "misc/beat-stage.webp"),
  },
  hideHeroGear: false,
};

writeFileSync(join(OUT, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
writeFileSync(join(PUB, "skinpacks", "index.json"), JSON.stringify({ packs: [{ id: ID, name: manifest.name }] }, null, 2) + "\n");
console.log(`make-sample-skinpack: ${OUT} 에 썼어요`);
