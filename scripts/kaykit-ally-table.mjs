// KayKit 동료 표(2026-11-30) — 동료마다 등급 · 속성 · 역할을 게임 코드(src/titans/allies · model)에서 뽑아 art-gen/out/kaykit/allies.json 에 쓴다. art-gen/blender/kaykit_allies.py 가 읽는다
//   node scripts/kaykit-ally-table.mjs [출력 경로]
import { build } from "esbuild";
import { writeFileSync, mkdtempSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { pathToFileURL } from "node:url";
const root = "D:/game/dodge-bullets";
const dir = mkdtempSync(join(tmpdir(), "allydump-"));
const entry = join(dir, "e.ts");
writeFileSync(entry, `export * as allies from "${root}/src/titans/allies"; export * as model from "${root}/src/titans/model";`);
const out = join(dir, "b.mjs");
await build({ entryPoints: [entry], bundle: true, format: "esm", outfile: out, platform: "node", logLevel: "error", define: { "import.meta.env.BASE_URL": '"/"', "import.meta.env.DEV": "false", "import.meta.env.VITE_QA_BUILD": "undefined", "import.meta.env.VITE_COMMUNITY_URL": "undefined", "import.meta.env.MODE": '"production"', "import.meta.env.PROD": "true" } });
const { allies, model } = await import(pathToFileURL(out).href);
const rows = allies.ALLY_IDS.map((id) => ({ id, name: model.HEROES.find((h) => h.id === id)?.name, hue: model.HEROES.find((h) => h.id === id)?.hue, role: allies.ALLY_ROLE[id], el: allies.ALLY_ELEMENT[id], tier: allies.ALLY_RARITY[id] }));
writeFileSync(process.argv[2] ?? `${root}/art-gen/out/kaykit/allies.json`, JSON.stringify(rows, null, 1));
console.log(rows.length, JSON.stringify(rows.reduce((a, r) => ((a[r.role] = (a[r.role] || 0) + 1), a), {})));
