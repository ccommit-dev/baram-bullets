import assert from "node:assert/strict";
import { canHeroAutoAttack, canHeroSkill, heroAttack, makeSim, step, stickDown, stickMove, stickUp } from "../src/titans/topdown/sim.ts";
import { build } from "esbuild";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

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
const frozen = encounter("sword", 200);
stickDown(frozen, 100, 100); stickMove(frozen, 50, 100);
const frozenX = frozen.hero.x;
for (let i = 0; i < 8; i++) { frozen.freeze = .1; step(frozen, .016); }
assert.ok(frozen.hero.x < frozenX - 5, "repeated hit stop cannot lock a held drag");
const missed = encounter("sword", 250);
const enemyX = missed.mons[0].x;
heroAttack(missed, false, undefined, true);
for (let i = 0; i < 10; i++) step(missed, .01);
assert.equal(missed.mons[0].hitT, -9, "missed manual slash must not remotely stun the enemy");
assert.equal(missed.mons[0].x, enemyX, "missed manual slash must not knock the enemy back");
const ranged = encounter("bow", 180);
for (const room of [null, "room", "rift"]) {
  const drag = encounter("sword", 120, 0, true);
  drag.room = room;
  const start = drag.hero.x;
  stickDown(drag, 100, 100); stickMove(drag, 93, 100); stickUp(drag);
  for (let i = 0; i < 8; i++) { drag.freeze = 0.1; step(drag, 0.016); }
  assert.ok(drag.hero.x < start - 3, "short drag must survive pointerup between frames");
  const stop = drag.hero.x;
  for (let i = 0; i < 8; i++) step(drag, 0.016);
  assert.equal(drag.hero.x, stop, "no drift after short drag");
}
const swung = encounter("sword", 72);
const pinned = encounter("sword", 180);
const { x: px, y: py } = pinned.hero;
pinned.blocks = [{ e: false, a: px - 30, b: py - 60, c: px + 30, d: py - 6 }];
stickDown(pinned, 100, 100); stickMove(pinned, 100, 40);
for (let i = 0; i < 40; i++) {
  step(pinned, .02);
  assert.ok(pinned.hero.y >= py - 6 || Math.abs(pinned.hero.x - px) >= 30, "drag cannot cross a blocked tile");
}
assert.ok(pinned.hero.y < py - 40, "drag skirts a solid building instead of stalling against it");
heroAttack(swung);
swung.mons[0].dead = swung.t;
swung.mons.push({ ...swung.mons[0], id: 2, dead: null });
step(swung, .06);
assert.equal(swung.mons[1].hitT, -9, "a delayed swing cannot transfer to the next target");
const giant = encounter("spear", 130);
giant.mons[0].rad = 100;
assert.equal(canHeroAutoAttack(giant), false);
assert.equal(canHeroSkill(giant, { x: -1, y: 0 }), false);
assert.equal(canHeroSkill(giant, { x: 1, y: 0 }), true);
const arrow = encounter("bow", 60, -8);
arrow.lowFx = true;
heroAttack(arrow);
step(arrow, .1);
step(arrow, .08);
assert.ok(arrow.projs.some(p => p.img === "arrow" && Math.abs(p.y - p.ty) < 1), "horizontal arrow remains visible even at low FPS");
assert.equal(canHeroAutoAttack(ranged), true, "ranged weapon keeps ranged attack");
const boss = encounter("sword", 150, 0, true);
for (let i = 0; i < 10 && !canHeroAutoAttack(boss); i++) step(boss, .1);
assert.equal(canHeroAutoAttack(boss), true, "boss can be reached");
// 활 · 지팡이는 베기 스킬도 제자리에서 쏜다(2026-12-21, 사용자: "원거리 무기인데 근거리 기준 스킬로 동작") — skillFx 는 확장자 없는 import 라 esbuild 로 묶는다
const root = process.cwd().replace(/\\/g, "/"), tmp = mkdtempSync(join(tmpdir(), "td-melee-"));
writeFileSync(join(tmp, "entry.ts"), `export * from "${root}/src/titans/topdown/sim"; export { castSkill } from "${root}/src/titans/topdown/skillFx";`);
await build({ entryPoints: [join(tmp, "entry.ts")], bundle: true, format: "esm", platform: "node", outfile: join(tmp, "b.mjs"), logLevel: "error" });
const T = await import(pathToFileURL(join(tmp, "b.mjs")).href);
rmSync(tmp, { recursive: true, force: true });
const { castSkill } = T;
function castRun(weapon, fn) {
  const s = T.makeSim({ x0: 0, x1: 400, y0: 0, y1: 600 });
  s.weapon = weapon;
  s.mons.push({ id: 1, key: "slime", x: s.hero.x + 110, y: s.hero.y - 20, sp: 0, ph: 0, dir: "left", boss: false, dead: null, hitT: -9, enc: 1 });
  const x0 = s.hero.x, y0 = s.hero.y;
  let shots = 0, far = 0;
  fn(s);
  for (let i = 0; i < 40; i++) { T.step(s, .025); shots = Math.max(shots, s.projs.length); far = Math.max(far, Math.hypot(s.hero.x - x0, s.hero.y - y0)); }
  return { shots, far };
}
const SKILLS = [["strike", "blade"], ["voidFinish", "blade"], ["u:default", "light"], ["waterStep", "water"], ["galeChain", "wind"], ["bloodMoon", "blade"]];
for (const weapon of ["bow", "staff"]) {
  for (const [id, el] of SKILLS) {
    const r = castRun(weapon, (s) => castSkill(s, id, el));
    assert.ok(r.far < 30, `${weapon} ${id}: 몸을 옮기지 않는다(${r.far.toFixed(0)}px)`);
    assert.ok(r.shots > 0, `${weapon} ${id}: 탄을 쏜다`);
  }
}
// 검 · 창은 때리는 스킬을 대상 곁에서만 쓴다(2026-12-31, 사용자: "근거리인데 원거리처럼 공격 스킬 써지는거 수정")
function meleeRun(weapon, dx, id, el, opt) {
  const s = T.makeSim({ x0: 0, x1: 700, y0: 0, y1: 600 });
  s.weapon = weapon;
  s.mons.push({ id: 1, key: "slime", x: s.hero.x + dx, y: s.hero.y - 10, sp: 0, ph: 0, dir: "left", boss: false, dead: null, hitT: -9, enc: 1 });
  const can = T.canHeroSkill(s);
  let shots = 0, near = 1e9;
  if (id) castSkill(s, id, el, opt);
  const lunged = !!s.hero.warp;
  for (let i = 0; i < 24; i++) { T.step(s, .025); shots = Math.max(shots, s.projs.length); near = Math.min(near, Math.hypot(s.mons[0].x - s.hero.x, s.mons[0].y - s.hero.y)); }
  return { can, shots, near, lunged };
}
for (const weapon of ["sword", "spear"]) {
  assert.equal(meleeRun(weapon, 320).can, false, `${weapon}: 멀리서는 공격 스킬을 쓰지 못한다`);
  assert.equal(meleeRun(weapon, 150).can, true, `${weapon}: 달려들 거리 안이면 쓴다`);
  for (const [id, el] of [["strike", "blade"], ["pierce", "blade"], ["meteor", "fire"], ["u:default", "light"], ["u:yisunsin", "light"], ["u:tokugawa", "earth"], ["u:skygeneral", "light"]]) {
    const r = meleeRun(weapon, 150, id, el, { close: true });
    assert.ok(r.lunged && r.near <= 90, `${weapon} ${id}: 대상 곁으로 달려든 뒤 쓴다(가장 가까울 때 ${r.near.toFixed(0)}px)`);
    assert.equal(r.shots, 0, `${weapon} ${id}: 던지거나 쏘지 않는다`);
  }
  const buff = meleeRun(weapon, 150, "stoneGuard", "earth", {});
  assert.equal(buff.lunged, false, `${weapon} 강화 스킬: 달려들지 않는다`);
}
assert.equal(meleeRun("bow", 320).can, true, "활은 멀리서도 쓴다");
assert.equal(T.MELEE_SKILL_RANGE > 88 && T.MELEE_SKILL_RANGE < T.HERO_DASH_RANGE, true, "근접 스킬 거리는 평타 거리보다 길고 돌진 거리보다 짧다");
console.log("PASS 근거리 대시 · 사거리 · 방향 · 수동 조작 · 원거리 무기 · 보스 · 활/지팡이 스킬은 제자리에서 쏜다 · 검/창 스킬은 곁으로 달려든 뒤 쓴다");
