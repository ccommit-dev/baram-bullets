import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";

const srcPx = "public/titans/anim-px/monsters", srcCel = "public/titans/anim/monsters";
const same = readdirSync(srcPx).filter((name) => name.endsWith(".webp") && existsSync(join(srcCel, name)) && readFileSync(join(srcPx, name)).equals(readFileSync(join(srcCel, name))));
const different = readdirSync(srcPx).find((name) => name.endsWith(".webp") && !same.includes(name));
assert.ok(same.length && different, "need both identical and distinct pixel assets");
const tmp = mkdtempSync(join(tmpdir(), "pixel-dedupe-")), bundled = join(tmp, "art.mjs");
try {
  await build({ entryPoints: ["src/ui/artStyle.ts"], bundle: true, platform: "node", format: "esm", outfile: bundled, define: { __IDENTICAL_PIXEL_MONSTERS__: JSON.stringify(same) }, logLevel: "error" });
  const art = await import(pathToFileURL(bundled).href);
  art.setArtStyle("pixel", false);
  for (const name of same) {
    assert.equal(art.pixelPath(`titans/anim/monsters/${name}`), `titans/anim/monsters/${name}`);
    assert.ok(!existsSync(join("docs/game/titans/anim-px/monsters", name)), `${name}: duplicate remains in output`);
    assert.ok(existsSync(join("docs/game/titans/anim/monsters", name)), `${name}: canonical asset missing`);
    assert.ok(existsSync(join(srcPx, name)), `${name}: source must be preserved`);
  }
  assert.equal(art.pixelPath(`titans/anim/monsters/${different}`), `titans/anim-px/monsters/${different}`);
  assert.ok(existsSync(join("docs/game/titans/anim-px/monsters", different)), "distinct pixel sheet must remain");
  art.setArtStyle("cel", false);
  assert.equal(art.pixelPath(`titans/anim/monsters/${different}`), `titans/anim/monsters/${different}`);
  console.log(`PASS ${same.length} identical sheets deduplicated; distinct sheets and sources preserved`);
} finally { rmSync(tmp, { recursive: true, force: true }); }
