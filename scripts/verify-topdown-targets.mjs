import assert from "node:assert/strict";
import { makeSim, spawnEncounter, killTarget, step, canHeroAutoAttack } from "../src/titans/topdown/sim.ts";

const sim = makeSim({ x0: 0, y0: 0, x1: 400, y1: 600 });
const live = () => sim.mons.filter((m) => m.dead === null);
spawnEncounter(sim, ["slime"], 6, false);
const ids = new Set(live().map((m) => m.id));
killTarget(sim);
assert.equal(live().length, 5, "one defeated target must not wipe the crowd");
spawnEncounter(sim, ["slime"], 6, false);
assert.equal(live().length, 6);
assert.equal(live().filter((m) => ids.has(m.id)).length, 5, "survivors persist in the next encounter");
spawnEncounter(sim, ["boss"], 1, true);
assert.equal(live().length, 1);
assert.equal(live()[0].boss, true);
const boss = live()[0];
boss.x = sim.hero.x + 300; boss.y = sim.hero.y; boss.sp = 0;
sim.freeze = 0; // Ignore the deliberate boss entrance hit-stop.
const x = sim.hero.x;
step(sim, 0.1);
assert.ok(sim.hero.x - x > 30, "dash toward a distant boss");
for (let i = 0; i < 15 && !canHeroAutoAttack(sim); i++) step(sim, 0.1);
assert.ok(canHeroAutoAttack(sim), "boss remains reachable");
console.log("PASS individual targets, survivor retention, boss transition and approach");
