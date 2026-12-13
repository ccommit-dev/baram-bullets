import assert from "node:assert/strict";
import { canHeroAutoAttack, heroAttack, makeSim, step, stickDown, stickMove } from "../src/titans/topdown/sim.ts";

function encounter(weapon, dx, dy = 0, boss = false) {
  const s = makeSim({ x0: 0, x1: 400, y0: 0, y1: 600 });
  s.weapon = weapon;
  s.mons.push({ id: 1, key: "slime", x: s.hero.x + dx, y: s.hero.y + dy, sp: 0, ph: 0, dir: "left", boss, dead: null, hitT: -9, enc: 1 });
  return s;
}
for (const weapon of ["sword", "spear"]) {
  const s = encounter(weapon, 180);
  const start = s.hero.x;
  assert.equal(canHeroAutoAttack(s), false);
  step(s, .1);
  assert.ok(s.hero.x - start >= 30, `${weapon}: dash toward target`);
  assert.equal(s.hero.dir, "right");
  for (let i = 0; i < 10 && !canHeroAutoAttack(s); i++) step(s, .1);
  assert.equal(canHeroAutoAttack(s), true);
  assert.ok(s.mons[0].x - s.hero.x >= 40, `${weapon}: no overshoot`);
  heroAttack(s);
  assert.equal(s.hero.atkDir, "right");
  assert.ok(s.fx.length > 0);
}
const left = encounter("sword", -120);
step(left, .1);
assert.equal(left.hero.dir, "left");
const manual = encounter("sword", 120);
const x = manual.hero.x;
stickDown(manual, 100, 100); stickMove(manual, 54, 100); step(manual, .1);
assert.ok(manual.hero.x < x, "manual control overrides auto dash");
const ranged = encounter("bow", 180);
assert.equal(canHeroAutoAttack(ranged), true, "ranged weapon keeps ranged attack");
const boss = encounter("sword", 150, 0, true);
for (let i = 0; i < 10 && !canHeroAutoAttack(boss); i++) step(boss, .1);
assert.equal(canHeroAutoAttack(boss), true, "boss can be reached");
console.log("PASS 근거리 대시 · 사거리 · 방향 · 수동 조작 · 원거리 무기 · 보스");
