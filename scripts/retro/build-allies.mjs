#!/usr/bin/env node
// 동료 그림만 다시 굽기 — make-retro-pack 의 동료 줄과 같은 결과(public/skinpacks/retro/allies/<id>.webp). 팩 전체를 다시 쓰지 않는다.
//   node scripts/retro/build-allies.mjs [출력 폴더]   (기본: public/skinpacks/retro)
import { join, resolve } from "node:path";
import { ALLY_SPECS } from "./party.mjs";
import { allyPixelSheet } from "./ally-pixel.mjs";

const OUT = resolve(process.argv[2] ?? "public/skinpacks/retro");
let n = 0;
for (const id of ALLY_SPECS) { await (await allyPixelSheet(resolve("public/titans/anim/allies", id + ".webp"))).save(join(OUT, "allies", id + ".webp")); n += 1; }
console.log(`build-allies: ${n}명 → ${OUT}/allies`);
