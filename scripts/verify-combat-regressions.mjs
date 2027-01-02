import assert from "node:assert/strict";
import { makeSim, killTarget } from "../src/titans/topdown/sim.ts";
import { build } from "esbuild";
import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { pathToFileURL } from "node:url";

const dir = mkdtempSync(join(tmpdir(), "character-grade-"));
const bundled = join(dir, "character.mjs");
await build({ entryPoints: ["src/titans/characterUnlock.ts"], bundle: true, format: "esm", platform: "node", outfile: bundled, logLevel: "error" });
const { CHARACTER_TIER, GACHA_POOL } = await import(pathToFileURL(bundled).href);
rmSync(dir, { recursive: true, force: true });

assert.equal(CHARACTER_TIER.zhugeliang, "UUR");
assert.equal(CHARACTER_TIER.skyshaman, "UR");
assert.equal(CHARACTER_TIER.skygeneral, "UUR");
for (const character of GACHA_POOL) assert.equal(character.tier, CHARACTER_TIER[character.id]);

const sim = makeSim({ x0: 0, x1: 400, y0: 0, y1: 600 });
sim.mons.push({ id: 1, key: "boss", x: sim.hero.x + 70, y: sim.hero.y, sp: 0, ph: 0, dir: "left", boss: true, dead: null, hitT: -9, enc: 1 });
sim.hero.impactAt = sim.t + 0.7;
killTarget(sim);
assert.equal(sim.slow, 1, "boss death must not linger in slow motion");
assert.ok(sim.freeze < .1);
assert.notEqual(sim.mons[0].dead, null, "a defeated boss should not wait for another attack animation");
console.log("PASS boss defeat and character rarity consistency");
