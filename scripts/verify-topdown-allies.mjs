// 위에서 보기 동료 — 다섯 지역에서 2분씩: 물을 밟지 않는다 · 주인공에게서 떨어져 남지 않는다 · 공격 신호에 친다 (2026-12-15)
//   node scripts/verify-topdown-allies.mjs   (브라우저 없이 sim.ts 를 바로 돌린다)
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { allyAttack, killTarget, makeSim, setAllies, setView, setWalk, spawnEncounter, step, target } from "../src/titans/topdown/sim.ts";
import { placeBlocks, tilingFor } from "../src/titans/topdown/bgObstacles.ts";
import { BRIDGE, buildWalk, cellAt, WATER } from "../src/titans/topdown/walkGrid.ts";

const masks = JSON.parse(readFileSync(new URL("../src/titans/topdown/waterMasks.json", import.meta.url), "utf8"));
const PARTY = [["mia", "melee", "wind"], ["garen", "tank", "earth"], ["leon", "ranged", "water"], ["luna", "healer", "light"], ["ari", "melee", "fire"], ["ember", "ranged", "fire"]];
for (const [area, mask] of Object.entries(masks)) {
  const S = makeSim({ x0: 0, x1: 400, y0: 0, y1: 600 });
  setView(S, { x0: 8, x1: 540, y0: 90, y1: 620 });
  const T = tilingFor(S.rect, 3, mask.iw, mask.ih);
  S.blocks = placeBlocks(area, S.rect, T);
  setWalk(S, buildWalk(area, mask, S.rect, T, S.blocks));
  setAllies(S, PARTY.map(([id, role, el]) => ({ id, key: id, role, el })));
  const dt = 1 / 30, late = {}; let wet = 0, n = 0, worst = 0, cuts = 0, far = 0, bridge = 0, detour = 0, walked = 0;
  for (let i = 0; i < 120 * 30; i += 1) {
    if (i % 240 === 0) spawnEncounter(S, ["slime"], 6, false);
    if (i % 240 < 200 ? i % 40 === 20 && target(S) : target(S)) killTarget(S);
    if (i % 25 === 0) { const a = S.allies[(i / 25) % S.allies.length], t = S.t; if (target(S)) { allyAttack(S, a.id); if (a.atkT === t) cuts += 1; } }
    const h0 = { x: S.hero.x, y: S.hero.y };
    step(S, dt);
    walked += Math.hypot(S.hero.x - h0.x, S.hero.y - h0.y);
    for (const a of S.allies) {
      n += 1;
      if (S.walk.cell[cellAt(S.walk, a.x, a.y)] === WATER) wet += 1;
      if (S.walk.cell[cellAt(S.walk, a.x, a.y)] === BRIDGE) bridge += 1;
      if ((a.pathT ?? -9) > S.t) detour += 1;
      const d = Math.hypot(a.x - S.hero.x, a.y - S.hero.y);
      if (d > 260) far += 1;
      late[a.id] = d > 260 ? (late[a.id] ?? 0) + dt : 0; worst = Math.max(worst, late[a.id]);
    }
  }
  const line = `${area}: 물 ${wet}/${n} · 260px 밖 ${((far / n) * 100).toFixed(1)}% · 가장 오래 ${worst.toFixed(1)}초 · 공격 ${cuts} · 주인공 ${Math.round(walked)}px · 다리 위 ${bridge} · 돌아가기 ${detour}`;
  assert.ok(wet <= n * 0.002, line); assert.ok(worst < 4, line); assert.ok(cuts > 60, line);
  console.log("PASS", line);
}
