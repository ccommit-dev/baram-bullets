/**
 * 원거리 몬스터(2026-12-21, 사용자: "원거리 적도 추가") — 시뮬만
 *   node scripts/verify-topdown-ranged.mjs
 * ① 무리 셋 중 하나가 원거리 · 뒷자리(주인공에게서 더 멀다) ② 조준(붉은 원) → 탄 → 가만히 서 있으면 맞는다(mshot hit)
 * ③ 조준 중 옆으로 비키면 피한다(맞지 않는다) ④ 원거리는 근접 덤빔(pickStriker)에 끼지 않는다 ⑤ 대장전엔 쏘지 않는다
 */
import assert from "node:assert/strict";
import { MSHOT_R, MSHOT_TELE, makeSim, pickStriker, spawnEncounter, step } from "../src/titans/topdown/sim.ts";

const fresh = (n = 6) => {
  const S = makeSim({ x0: 0, x1: 900, y0: 0, y1: 900 });
  S.weapon = "bow"; S.hero.x = 200; S.hero.y = 450;
  spawnEncounter(S, ["slime"], n, false);
  return S;
};
// ①
const S = fresh();
const R = S.mons.filter((m) => m.ranged), M = S.mons.filter((m) => !m.ranged);
assert.ok(R.length >= 1 && M.length >= 1, `원거리 ${R.length} · 근접 ${M.length}`);
const freeze = (S) => { S.manual = true; S.hero.x = 200; S.hero.y = 450; };   // 주인공을 세워 둔다(손으로 잡은 것처럼)
for (let i = 0; i < 40; i++) { freeze(S); step(S, 1 / 60); }
for (let i = 0; i < 60 * 8; i++) { freeze(S); step(S, 1 / 60); S.events.length = 0; }   // 자리 잡을 때까지
const dist = (m) => Math.hypot(m.x - S.hero.x, m.y - S.hero.y);
const avgR = R.reduce((a, m) => a + dist(m), 0) / R.length, minR = Math.min(...R.map(dist)), maxM = Math.max(...M.slice(0, 3).map(dist));
assert.ok(minR > 200, `원거리는 거리를 둔다 ${minR.toFixed(0)}`);
console.log(`원거리 평균 거리 ${avgR.toFixed(0)} · 가까운 근접 셋 최대 ${maxM.toFixed(0)}`);
// ④
for (let i = 0; i < 30; i++) { const m = pickStriker(S); assert.ok(!m || !m.ranged, "원거리는 근접 덤빔에 끼지 않는다"); step(S, 1 / 60); }
// ② 가만히 → 맞는다
const evs = [];
let sawTele = false, sawProj = false;
for (let i = 0; i < 60 * 6; i++) { freeze(S); step(S, 1 / 60); if (S.mshots.some((a) => a.land == null)) sawTele = true; if (S.projs.some((p) => p.img === "fireball")) sawProj = true; evs.push(...S.events.splice(0)); }
assert.ok(sawTele && sawProj, `조준 ${sawTele} · 탄 ${sawProj}`);
assert.ok(evs.some((e) => e.kind === "mshot" && e.hit), "가만히 서 있으면 맞는다");
// ③ 조준이 보이면 옆으로 비킨다 → 그 탄은 맞지 않는다
const S2 = fresh();
let dodged = 0, hits = 0, moved = false;
for (let i = 0; i < 60 * 10; i++) {
  const A = S2.mshots.find((a) => a.land == null && S2.t - a.t0 > MSHOT_TELE * 0.3);
  S2.manual = true;
  const safe = (y) => S2.mshots.every((b) => Math.abs(y - b.y) >= MSHOT_R * 2);
  if (A && !safe(S2.hero.y)) { const y = [75, -75, 150, -150].map((d) => S2.hero.y + d).find((y) => y > 120 && y < 780 && safe(y)); if (y != null) { S2.hero.y = y; moved = true; } }   // 걸어서 비킨 것처럼(떨어질 원 모두를 피해서)
  step(S2, 1 / 60);
  for (const e of S2.events.splice(0)) if (e.kind === "mshot") { if (e.hit) hits += 1; else dodged += 1; }
}
assert.ok(moved && hits === 0, `비키면 맞지 않는다 — 맞음 ${hits} · 피함 ${dodged}`);
// ⑤ 대장전
const S3 = fresh();
spawnEncounter(S3, ["slime"], 1, true);
for (let i = 0; i < 60 * 5; i++) step(S3, 1 / 60);
assert.equal(S3.mshots.length, 0, "대장전엔 쏘지 않는다");
console.log("PASS 원거리 몬스터 — 뒷자리 · 조준 → 탄 · 서 있으면 맞음 · 비키면 피함 · 근접 덤빔 제외 · 대장전 쉼");
