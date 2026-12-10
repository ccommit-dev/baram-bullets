#!/usr/bin/env node
// 동료 그림만 다시 굽기 — make-retro-pack 의 동료 줄과 같은 결과(public/skinpacks/retro/allies/<id>.webp). 팩 전체를 다시 쓰지 않는다.
//   초상(allies/portrait/<id>.webp, ally-portrait.mjs)도 같이 굽고 manifest.files 에는 그 줄만 더한다(다른 줄 순서 · 내용 그대로).
//   node scripts/retro/build-allies.mjs [출력 폴더]   (기본: public/skinpacks/retro)
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { writeAllyPortraits } from "./ally-portrait.mjs";
import { ALLY_SPECS } from "./party.mjs";
import { chibiPixelSheet } from "./ally-chibi.mjs";
import { VENDOR_ALLIES, vendorAllySheet } from "./ally-vendor.mjs";

const OUT = resolve(process.argv[2] ?? "public/skinpacks/retro");
let n = 0;
for (const id of new Set([...ALLY_SPECS, ...Object.keys(VENDOR_ALLIES)])) { await (await (VENDOR_ALLIES[id] ? vendorAllySheet(id) : chibiPixelSheet(id))).webp({ lossless: true, effort: 5 }).toFile(join(OUT, "allies", id + ".webp")); n += 1; }
const MAN = join(OUT, "manifest.json"), m = JSON.parse(readFileSync(MAN, "utf8"));
const np = await writeAllyPortraits(m, OUT);
writeFileSync(MAN, (JSON.stringify(m, null, 1) + "\n").replace(/\n/g, "\r\n"));   // 저장소 파일은 CRLF
console.log(`build-allies: ${n}명 · 초상 ${np} → ${OUT}/allies`);
