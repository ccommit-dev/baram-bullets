// 목동 런 · 내 펫 편성 (2026-12-30, herd/herdRules.ts) 순수 로직 검사 — 펫 역할 · 편성 고르기 · 한 판 능력치 · 아기 동물 길들이기 · 예전 저장 · 지역 코스 · 길들이기 횟수 · 늑대 포획.  node scripts/verify-herd.mjs
import { build } from "esbuild";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const root = process.cwd().replace(/\\/g, "/");
const dir = mkdtempSync(join(tmpdir(), "herd-"));
const entry = join(dir, "entry.ts");
writeFileSync(entry, [
  `export * as H from "${root}/src/herd/herdRules";`,
  `export * as P from "${root}/src/titans/pets";`,
  `export * as MT from "${root}/src/titans/mounts";`,
].join("\n"));
const out = join(dir, "bundle.mjs");
await build({ entryPoints: [entry], bundle: true, format: "esm", platform: "node", outfile: out, logLevel: "error", loader: { ".png": "empty", ".webp": "empty", ".css": "empty" }, define: { "import.meta.env.BASE_URL": '"/"', "import.meta.env.DEV": "false", "import.meta.env.PROD": "true" } });
const { H, P, MT } = await import(pathToFileURL(out).href);
rmSync(dir, { recursive: true, force: true });

let fails = 0;
const ok = (name, cond, detail = "") => { console.log(`${cond ? "PASS" : "FAIL"} ${name}${detail ? " — " + detail : ""}`); if (!cond) fails += 1; };
const seeded = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// ① 펫마다 목동 역할 — 모든 펫, 네 역할이 고르게(2026-12-31 목장 펫 셋을 더해 열다섯 — 셋 · 넷으로 나뉜다)
const roles = P.PET_IDS.map((id) => H.PET_HERD_ROLE[id]);
ok("모든 펫이 목동 역할이 있다", roles.every((r) => r in H.HERD_ROLE), roles.join(","));
const count = Object.fromEntries(Object.keys(H.HERD_ROLE).map((r) => [r, roles.filter((x) => x === r).length]));
ok("네 역할이 고르게 나뉜다(많고 적음이 한 마리 안)", Math.max(...Object.values(count)) - Math.min(...Object.values(count)) <= 1, JSON.stringify(count));

// ② 예전 저장 — 편성 칸이 없던 저장은 "" 로 채우고 길들인 늑대 · 독수리는 그대로 남는다
const old = H.normalizeHerd({ wool: 120, ranchSheep: 60, ranchLevel: 2, tamed: [{ id: "w1", kind: "wolf", name: "바람", at: 1 }, { id: "e1", kind: "eagle", name: "구름", at: 2 }], dog: "w1", hawk: "e1" });
ok("예전 저장: 편성 칸 기본값", old.partyDog === "" && old.partyAux === "");
ok("예전 저장: 길들인 동물 · 목양견 그대로", old.tamed.length === 2 && old.dog === "w1" && old.hawk === "e1");
const legacy = H.resolveParty(old, {}, "");
ok("예전 저장: 펫이 없으면 예전 목양견이 목양견 칸에", legacy.dog?.id === "w1" && legacy.dog.role === "drive" && legacy.dog.level === 1, JSON.stringify(legacy.dog));
ok("예전 저장: 길들이기 횟수는 0 부터", old.tameCount === 0 && H.HERD_DEFAULT.tameCount === 0 && H.normalizeHerd({ tameCount: "x" }).tameCount === 0 && H.normalizeHerd({ tameCount: 3 }).tameCount === 3);
ok("예전 저장: 다시 저장해도 그대로", JSON.stringify(H.normalizeHerd(JSON.parse(JSON.stringify(old)))) === JSON.stringify(old));

// ③ 편성 고르기 — 칸이 비면(""): 목양견 = 장착 펫(지키는 역할이면) → 가장 높은 지키는 펫, 보조 = 장착 펫(목양견이 아니면)
const fresh = H.normalizeHerd({});
ok("펫 없음 = 빈 편성", (() => { const p = H.resolveParty(fresh, {}, ""); return !p.dog && !p.aux; })());
let p = H.resolveParty(fresh, { wolf: 3 }, "wolf");
ok("장착 펫 하닥 늑대 = 목양견, 보조는 겹치지 않는다", p.dog?.id === "wolf" && p.dog.level === 3 && !p.aux, JSON.stringify(p));
p = H.resolveParty(fresh, { wolf: 3, ogre: 2, boss: 5 }, "ogre");
ok("장착 펫이 짐꾼이면 목양견은 가장 높은 지키는 펫 · 보조는 장착 펫", p.dog?.id === "boss" && p.aux?.id === "ogre", JSON.stringify(p));
p = H.resolveParty({ ...fresh, partyDog: "none", partyAux: "slime" }, { wolf: 3, slime: 4 }, "wolf");
ok("고른 칸이 먼저 · none 은 비움", !p.dog && p.aux?.id === "slime" && p.aux.role === "forage");
p = H.resolveParty({ ...fresh, partyDog: "ogre" }, { ogre: 2 }, "");
ok("짐꾼은 목양견 칸에 들지 않는다", !p.dog);
p = H.resolveParty({ ...fresh, partyDog: "fox" }, { wolf: 1 }, "");
ok("가지지 않은 펫은 칸에 들지 않는다", !p.dog);

// ④ 한 판 능력치 — 역할 · 레벨 · 탈것
const one = (role, level) => H.herdMods({ dog: { id: "x", role, level }, aux: null }, 0);
ok("빈 편성 = 도움 없음(탈것만)", JSON.stringify(H.herdMods({ dog: null, aux: null }, 0)) === JSON.stringify(H.NO_MODS));
ok("몰이 Lv1 떼 유지력 40% · 황금 양 지킴", Math.abs(one("drive", 1).keep - 0.4) < 1e-9 && one("drive", 1).golden);
ok("몰이 Lv10 이 Lv1 보다 세다", one("drive", 10).keep > one("drive", 1).keep, one("drive", 10).keep.toFixed(2));
ok("늑대 쫓기 Lv1 40%(예전 사냥 매와 같다)", Math.abs(one("guard", 1).scare - 0.4) < 1e-9);
ok("짐 나르기 출발 양 Lv1 +1 · Lv10 +3(관문 곱하기로 불어난다)", one("pack", 1).start === 1 && one("pack", 10).start === 3);
ok("줍기 Lv1 범위 +50% · 한 무리 +1", Math.abs(one("forage", 1).pick - 0.5) < 1e-9 && one("forage", 1).stray === 1);
const fastest = Math.max(...MT.MOUNT_IDS.map((id) => MT.MOUNT_DEFS[id].move));
const slowest = Math.min(...MT.MOUNT_IDS.map((id) => MT.MOUNT_DEFS[id].move));
ok("탈것 이동 속도가 그대로 목동 이동 속도", H.herdMods({ dog: null, aux: null }, fastest).speed === fastest && fastest > slowest, `${slowest} ~ ${fastest}`);
ok("바람 저항 상한 70%", H.herdMods({ dog: { id: "a", role: "pack", level: 10 }, aux: { id: "b", role: "pack", level: 10 } }, 1).wind <= 0.7);
const lines = H.herdStatLines(one("drive", 1)).map((l) => l.label);
ok("편성 창 능력치 줄(떼 유지력 · 이동 속도 · 바람 저항)", ["떼 유지력", "이동 속도", "바람 저항"].every((l) => lines.includes(l)), lines.join(","));

// ⑤ 같은 손놀림 · 같은 바람과 늑대로 달려 보면 펫이 있을 때 더 많이 데려온다
// 2026-12-31 관문을 바꾼 뒤 1코스 단순 시뮬은 늑대를 비켜 간다 — 늑대 쫓기 비교는 늑대가 잦은 카라코룸 코스(COURSE_4)로 잰다
const run = (mods, seed, events = H.COURSE_1) => {
  const gates = events.filter((e) => e.t === "gate");
  const R = H.newRun(H.startFlock(1), mods, seeded(seed));
  for (let i = 0; i < 60 * 80 && !R.done; i += 1) {
    const g = gates.find((e) => e.y > R.y);
    if (g) R.targetX = H.applyGate(R.n, g.left) >= H.applyGate(R.n, g.right) ? H.TRACK_W * 0.25 : H.TRACK_W * 0.75;
    H.stepRun(R, 1 / 60, events);
  }
  return { n: R.n, wolves: R.lostToWolves, wind: R.windLoss, golden: R.golden, done: R.done };
};
const avg = (mods, events) => { const rs = [1, 2, 3, 4, 5, 6, 7, 8].map((s) => run(mods, s, events)); return { n: rs.reduce((a, r) => a + r.n, 0) / rs.length, wolves: rs.reduce((a, r) => a + r.wolves, 0) / rs.length, done: rs.every((r) => r.done) }; };
const base = avg(H.NO_MODS), drive = avg(one("drive", 5)), guard = avg(one("guard", 5)), pack = avg(one("pack", 5)), full = avg(H.herdMods({ dog: { id: "a", role: "drive", level: 10 }, aux: { id: "b", role: "pack", level: 10 } }, fastest));
ok("시뮬: 판이 끝난다", base.done && full.done);
ok("시뮬: 몰이 펫이 있으면 더 데려온다", drive.n > base.n, `${base.n.toFixed(1)} → ${drive.n.toFixed(1)}`);
const base4 = avg(H.NO_MODS, H.COURSE_4), guard4 = avg(one("guard", 5), H.COURSE_4);
ok("시뮬: 늑대 쫓기 펫이 있으면 늑대에게 덜 잃는다(카라코룸)", guard4.wolves < base4.wolves, `${base4.wolves.toFixed(1)} → ${guard4.wolves.toFixed(1)}`);
ok("시뮬: 짐꾼이 있으면 더 데려온다", pack.n > base.n, `${base.n.toFixed(1)} → ${pack.n.toFixed(1)}`);
ok("시뮬: 다 키운 편성도 코스가 무너지지 않는다(펫 없이의 2배 안)", full.n > drive.n && full.n < base.n * 2, `${full.n.toFixed(1)}`);
console.log(`  시뮬 평균 양: 펫 없음 ${base.n.toFixed(1)} · 몰이 Lv5 ${drive.n.toFixed(1)} · 쫓기 Lv5 ${guard.n.toFixed(1)} · 짐꾼 Lv5 ${pack.n.toFixed(1)} · 몰이+짐꾼 Lv10+가장 빠른 탈것 ${full.n.toFixed(1)}`);

// ⑥ 따라오는 아기 동물 = 도감(부화) 펫만 · 높은 등급일수록 드물고 붙잡기 어렵다
ok("늑대에게 물렸으면 하닥 늑대가 따라온다", H.rollEncounter(true, () => 0.99) === "wolf");
const rnd = seeded(42), seen = {};
let none = 0;
for (let i = 0; i < 20000; i += 1) { const e = H.rollEncounter(false, rnd); if (!e) none += 1; else seen[e] = (seen[e] ?? 0) + 1; }
ok("상점 펫(보석 상품)은 따라오지 않는다", Object.keys(seen).every((id) => !P.isShopPet(id)), Object.keys(seen).join(","));
ok("따라올 확률 40% 안팎", Math.abs(1 - none / 20000 - 0.4) < 0.02, `${((1 - none / 20000) * 100).toFixed(1)}%`);
ok("검독수리(UUR)가 마멋(R)보다 드물다", (seen.boss ?? 0) * 5 < (seen.slime ?? 0), `${seen.boss} vs ${seen.slime}`);
const st = (id) => ({ ...H.newTame(id, id), hp: 40, loyalty: 40 });
ok("같은 상태면 높은 등급이 붙잡기 어렵다", H.catchChance(st("boss")) < H.catchChance(st("slime")), `${H.catchChance(st("boss")).toFixed(2)} < ${H.catchChance(st("slime")).toFixed(2)}`);
const hitA = H.tameTurn(H.newTame("wolf", "하닥 늑대"), "attack", () => 0.5), hitB = H.tameTurn(H.newTame("wolf", "하닥 늑대", { name: "코사크 여우", level: 5 }), "attack", () => 0.5);
ok("목양견이 같이 지치게 한다", hitB.hp < hitA.hp && hitB.log.some((l) => /함께/.test(l)), `${hitA.hp} vs ${hitB.hp} · ${hitB.log[0]}`);

// ⑦ 붙잡으면 펫 — 없으면 부화(Lv1), 있으면 Lv+1, 다 키웠으면 그대로
const t1 = H.tamePet({ slime: 0 }, "goblin", P.PET_MAX_LEVEL);
ok("새 펫이 부화한다", t1.result === "new" && t1.pets.goblin === 1);
const t2 = H.tamePet({ goblin: 3 }, "goblin", P.PET_MAX_LEVEL);
ok("가진 펫은 레벨이 오른다", t2.result === "level" && t2.pets.goblin === 4);
const t3 = H.tamePet({ goblin: P.PET_MAX_LEVEL }, "goblin", P.PET_MAX_LEVEL);
ok("다 키운 펫은 그대로(양털로 대신)", t3.result === "max" && t3.pets.goblin === P.PET_MAX_LEVEL && H.TAME_MAX_WOOL > 0);
ok("아기 펫은 붙잡아도 Lv10 에서 멈춘다(진화 전 상한)", H.tamePet({ goblin: 10 }, "goblin", P.petLevelCap(0)).result === "max");

// ⑦-2 펫 진화(2026-12-31) — 아기 10 · 청년 15 · 어른 20, 옛 Lv10 값은 그대로, 어른 Lv20 은 아기 Lv10 의 1.5 ~ 1.7배
ok("아기 Lv10 효과는 예전 식 그대로", Math.abs(P.petEffect("slime", 10) - (P.PET_DEFS.slime.base + P.PET_DEFS.slime.perLevel * 9)) < 1e-9);
const grow = P.petEffect("slime", 20, 2) / P.petEffect("slime", 10, 0);
ok("어른 Lv20 효과 = 아기 Lv10 의 1.5 ~ 1.7배", grow >= 1.5 && grow <= 1.7, grow.toFixed(3));
ok("단계 상한을 넘는 레벨은 상한값으로 친다", P.petEffect("slime", 20, 0) === P.petEffect("slime", 10, 0));
ok("상한에 닿으면 간식이 멈춘다", P.petFeedCost(10, 0) === null && P.petFeedCost(10, 1) === 200 && P.petFeedCost(15, 1) === null);
const kid = { pets: { slime: 10 }, enhancementMaterials: 1000, petStages: {} };
ok("23층에서는 진화 못 한다", !P.petEvolveCheck(kid, "slime", 23).ok && /24층/.test(P.petEvolveCheck(kid, "slime", 23).reason));
ok("Lv9 는 진화 못 한다", !P.petEvolveCheck({ ...kid, pets: { slime: 9 } }, "slime", 99).ok);
ok("강화석이 모자라면 진화 못 한다", !P.petEvolveCheck({ ...kid, enhancementMaterials: 299 }, "slime", 99).ok);
const ev1 = P.evolvePet(kid, "slime", 24);
ok("진화하면 청년 · 강화석 300 차감 · 레벨 유지", ev1.petStages.slime === 1 && ev1.enhancementMaterials === 700 && ev1.pets.slime === 10);
ok("청년 → 어른은 79층 · 강화석 900", !P.petEvolveCheck({ ...ev1, pets: { slime: 15 } }, "slime", 78).ok && P.evolvePet({ ...ev1, pets: { slime: 15 }, enhancementMaterials: 900 }, "slime", 79).petStages.slime === 2);
ok("어른은 더 진화하지 않는다", P.evolvePet({ ...kid, pets: { slime: 20 }, petStages: { slime: 2 } }, "slime", 999).petStages.slime === 2);
ok("진화한 그림 이름(없으면 아기 그림)", P.petArt("slime", 1) === "pet-slime-2" && P.petArt("slime", 2) === "pet-slime-3" && P.petArt("slime", 0) === "pet-slime" && P.petArt("nope", 2) === "pet-nope");
ok("펫 15종 모두 진화 그림이 있다", P.PET_IDS.every((id) => P.petArt(id, 1) === `pet-${id}-2` && P.petArt(id, 2) === `pet-${id}-3`));

// ⑧ 귀환 별
ok("별: 0 → 0 · 1 → 1 · 50 → 2 · 90 → 3", [0, 1, 49, 50, 89, 90].map(H.runStars).join("") === "011223");

// ⑨ 길들이기 횟수 — 붙잡을 때마다 +1(펫이 된 아이는 tamed 에 쌓이지 않는다)
const c1 = H.countTame(fresh), c2 = H.countTame(c1);
ok("길들이기 성공마다 tameCount +1 · tamed 는 그대로", c1.tameCount === 1 && c2.tameCount === 2 && c2.tamed.length === 0 && fresh.tameCount === 0);
ok("길들이기 횟수는 저장을 거쳐도 남는다", H.normalizeHerd(JSON.parse(JSON.stringify(c2))).tameCount === 2);

// ⑩ 지역 코스 — 하나씩 · 1코스 그대로 · 연 지역까지만
ok("보상 · 하루 상한 그대로(런 5 · 황금 양 보석 2 · 하루 6 · 골드 × 0.3)", H.HERD_RUNS_PER_DAY === 5 && H.GOLDEN_GEMS === 2 && H.GOLDEN_GEMS_DAY_CAP === 6 && H.GOLD_PER_SHEEP_KILLS === 0.3);
{
  const day = "2026-12-30";
  let sv = { ...H.HERD_DEFAULT };
  const first = H.runReward(sv, 40, 5, 100, day);
  ok("보상 식 — 양털 = 양 · 골드 = 처치 골드 × 양 × 0.3 · 보석은 하루 6까지", first.wool === 40 && first.gold === Math.floor(100 * 40 * 0.3) && first.gems === 6, JSON.stringify(first));
  for (let i = 0; i < H.HERD_RUNS_PER_DAY; i++) sv = H.applyRunReward(sv, H.runReward(sv, 10, 0, 100, day), day);
  ok("6번째 런은 보상 없음", H.runReward(sv, 10, 0, 100, day).rewarded === false && H.runsLeft(sv, day) === 0);
}
ok("코스 5개 · 지역 1~5 에 하나씩", H.COURSES.length === 5 && H.COURSES.every((c, i) => c.area === i + 1), H.COURSES.map((c) => `${c.area}:${c.id}`).join(" "));
ok("코스 id 가 겹치지 않는다", new Set(H.COURSES.map((c) => c.id)).size === H.COURSES.length);
ok("1코스는 그대로(초원 목초지 · COURSE_1)", H.COURSES[0].id === "meadow" && H.COURSES[0].events === H.COURSE_1 && H.COURSES[0].len === H.COURSE_LEN);
ok("코스 길이는 모두 같다", H.COURSES.every((c) => c.len === H.COURSE_LEN));
ok("연 지역까지만 — 1 → 1개 · 3 → 3개 · 5 → 5개", H.coursesFor(1).length === 1 && H.coursesFor(3).length === 3 && H.coursesFor(5).length === 5);
ok("이상한 값 — 0 · NaN → 1코스 · 99 → 5개", H.coursesFor(0).length === 1 && H.coursesFor(Number.NaN).length === 1 && H.coursesFor(99).length === 5 && H.coursesFor(0)[0].id === "meadow");
const validOp = (op) => ["add", "mul", "sub", "div"].includes(op.kind) && Number.isInteger(op.n) && op.n >= (op.kind === "mul" || op.kind === "div" ? 2 : 1);
for (const c of H.COURSES) {
  const bad = [];
  c.events.forEach((e, i) => {
    if (i > 0 && e.y < c.events[i - 1].y) bad.push(`${i}: y 순서`);
    if (!(e.y > 0 && e.y < c.len)) bad.push(`${i}: y 범위`);
    if ("x" in e && !(e.x >= 0 && e.x <= H.TRACK_W)) bad.push(`${i}: x 범위`);
    if ((e.t === "wind" || e.t === "ice") && !(e.y1 > e.y && e.y1 <= c.len)) bad.push(`${i}: y1`);
    if (e.t === "wind" && e.dir !== 1 && e.dir !== -1) bad.push(`${i}: dir`);
    if (e.t === "wolf" && (e.y < H.WOLF_LEAD || (e.from !== 1 && e.from !== -1))) bad.push(`${i}: 늑대`);
    if (e.t === "gate" && !(validOp(e.left) && validOp(e.right))) bad.push(`${i}: 관문`);
    if (e.t === "stray" && !(Number.isInteger(e.n) && e.n > 0)) bad.push(`${i}: 길 잃은 양`);
  });
  const kinds = c.events.reduce((m, e) => ({ ...m, [e.t]: (m[e.t] ?? 0) + 1 }), {});
  ok(`${c.name} — 사건 정렬 · 값 확인`, bad.length === 0 && (kinds.gate ?? 0) >= 6, bad.join(", ") || JSON.stringify(kinds));
}
{
  const a = H.newRun(5, H.NO_MODS, () => 0.5), b = H.newRun(5, H.NO_MODS, () => 0.5);
  for (let i = 0; i < 60 * 60 && !a.done; i++) { H.stepRun(a, 1 / 60); H.stepRun(b, 1 / 60, H.COURSE_1, H.COURSE_LEN); }
  ok("stepRun(R, dt) = 1코스와 같다", a.n === b.n && a.y === b.y && a.gates.length === b.gates.length, `${a.n} / ${b.n}`);
}
{
  const ice = [{ t: "ice", y: 10, y1: 5000 }];
  const R1 = H.newRun(5, H.NO_MODS), R2 = H.newRun(5, H.NO_MODS);
  R1.y = R2.y = 100; R1.targetX = R2.targetX = 330;
  for (let i = 0; i < 30; i++) { H.stepRun(R1, 1 / 60, ice, 9600); H.stepRun(R2, 1 / 60, [], 9600); }
  ok("빙판 위에선 양 떼가 손가락을 느슨하게 따라온다(맨땅의 0.6배 안)", R1.x - 180 < (R2.x - 180) * 0.6, `빙판 ${Math.round(R1.x)} · 맨땅 ${Math.round(R2.x)}`);
}
/**
 * 무난한 플레이어 흉내 — 0.2초마다 다시 보고 ±20 만큼 흔들린다. 앞 관문은 더 많이 남는 쪽, 없으면 길 잃은 양 · 황금 양을 줍고, 진흙 · 늑대는 비켜 가고, 돌풍엔 맞바람 쪽으로 손을 더 민다.
 * 서툰 플레이어(careful=false) — 0.45초마다 · ±50, 관문 고르기와 줍기만 한다.
 */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function play(course, { seed, lv = 1, mods = H.NO_MODS, careful = true }) {
  const rnd = seeded(seed), react = careful ? 0.2 : 0.45, jitter = careful ? 20 : 50;
  const R = H.newRun(H.startFlock(lv), mods, seeded(seed * 7 + 1));
  const ev = course.events;
  let next = 0, want = H.TRACK_W / 2;
  const decide = () => {
    const rad = H.flockRadius(R.n);
    const gate = ev.find((e) => e.t === "gate" && e.y > R.y && e.y - R.y < 900);
    const pk = ev.find((e, i) => (e.t === "stray" || e.t === "golden") && !R.picked.has(i) && e.y > R.y - 10 && e.y - R.y < 600);
    let desired = R.x;
    if (pk && (!gate || pk.y < gate.y)) desired = pk.x;
    else if (gate) {
      const l = H.applyGate(R.n, gate.left), r = H.applyGate(R.n, gate.right);
      desired = l > r || (l === r && R.x < H.TRACK_W / 2) ? 90 : 270;
    }
    if (careful) {
      ev.forEach((e, i) => {
        if (e.t !== "mud" || R.picked.has(i) || e.y < R.y - 20 || e.y - R.y > 400) return;
        const need = rad * 0.7 + H.MUD_R + 14;
        if (Math.abs(desired - e.x) < need) desired = e.x + (desired === e.x ? (e.x < H.TRACK_W / 2 ? 1 : -1) : Math.sign(desired - e.x)) * need;
      });
      for (const w of R.wolves) {
        if (w.done || w.hit || w.scared || w.y < R.y || w.y - R.y > 320 || (gate && gate.y < w.y)) continue;
        const wx = w.x - w.from * H.WOLF_SP * ((w.y - R.y) / H.RUN_SPEED);
        if (Math.abs(desired - wx) < rad + 30) desired = wx < H.TRACK_W / 2 ? wx + rad + 40 : wx - rad - 40;
      }
      const wind = ev.find((e) => e.t === "wind" && R.y + 60 >= e.y && R.y <= e.y1);
      if (wind) {
        const onIce = ev.some((e) => e.t === "ice" && R.y >= e.y && R.y <= e.y1);
        const grip = Math.min(H.WIND_GRIP + (1 - H.WIND_GRIP) * mods.wind * 0.5, onIce ? H.ICE_GRIP : 1);
        desired -= wind.dir * H.WIND_PUSH * (1 - mods.wind) / (H.FOLLOW * (1 + mods.speed) * grip);
      }
    }
    return desired + (rnd() * 2 - 1) * jitter;
  };
  while (!R.done) {
    if (R.t >= next) { want = decide(); next = R.t + react; }
    R.targetX = clamp(want, 0, H.TRACK_W);
    H.stepRun(R, 1 / 60, ev, course.len);
  }
  return R;
}
const SEEDS = 24;
const setups = [{ lv: 1 }, { lv: 1, mods: H.herdMods({ dog: { id: "a", role: "drive", level: 1 }, aux: { id: "b", role: "guard", level: 1 } }, 0) }, { lv: 5 }];
console.log("  코스            | 무난한 플레이어 평균(최소~최대) | 서툰 플레이어 평균(최소~최대) | 황금 양 평균");
for (const c of H.COURSES) {
  const good = [], sloppy = [], golden = [];
  for (const su of setups) for (let seed = 1; seed <= SEEDS; seed++) {
    const r = play(c, { ...su, seed }); good.push(r.n); golden.push(r.golden);
    sloppy.push(play(c, { ...su, seed, careful: false }).n);
  }
  const av = (a) => Math.round(a.reduce((x, y) => x + y, 0) / a.length), f = (a) => `${av(a)} (${Math.min(...a)}~${Math.max(...a)})`;
  console.log(`  ${c.name.padEnd(12)} | ${f(good).padEnd(28)} | ${f(sloppy).padEnd(26)} | ${(golden.reduce((x, y) => x + y, 0) / golden.length).toFixed(1)}`);
  ok(`${c.name} — 무난한 플레이어는 늘 양을 데려온다`, Math.min(...good) > 0, `최소 ${Math.min(...good)}`);
}

// ⑪ 늑대 포획(시안 10, 2026-12-31) — 보상 런에만 처음 달려드는 늑대 한 마리가 표시되고, 가까울 때만 밧줄이 닿는다
{
  const run = (lassoOk, pressAt) => {
    const R = H.newRun(20, H.NO_MODS, seeded(3)); R.lassoOk = lassoOk; R.targetX = H.TRACK_W / 2;
    const log = { markAt: -1, far: 0, caught: false, reachSeen: false };
    while (!R.done) {
      H.stepRun(R, 1 / 60, H.COURSE_1, H.COURSE_LEN);
      if (R.mark >= 0 && log.markAt < 0) log.markAt = R.y;
      if (H.lassoReach(R)) log.reachSeen = true;
      if (pressAt && H.markedWolf(R)) { const g = pressAt(R); if (g === "far") log.far += 1; if (g === "caught") log.caught = true; }
    }
    return { R, log };
  };
  const off = run(false, null);
  ok("연습 런(보상 없음)에는 표시 늑대가 없다", off.R.mark === -1 && !H.markedWolf(off.R));
  const miss = run(true, null);
  ok("보상 런: 처음 달려드는 늑대가 표시된다(COURSE_1 첫 늑대 y 3400)", miss.log.markAt > 0 && miss.log.markAt >= 3400 - H.WOLF_LEAD - 5 && miss.log.markAt < 3400, `표시 y ${miss.log.markAt.toFixed(0)}`);
  ok("밧줄이 닿는 때가 있다", miss.log.reachSeen);
  ok("누르지 않으면 한 판에 한 번 — 지나간 뒤 기회 끝(-2) · 포획 없음", miss.R.mark === -2 && !miss.R.lassoed);
  // 멀 때 누르면 아무 일도 없고, 가까울 때 누르면 붙잡는다(그 늑대는 양을 물지 않는다)
  let farTries = 0;
  const hit = run(true, (R) => { if (!H.lassoReach(R)) { if (farTries < 3) { farTries += 1; return H.lassoWolf(R); } return "skip"; } return H.lassoWolf(R); });
  ok("멀 때 누르면 far · 늑대는 그대로", hit.log.far === 3, `far ${hit.log.far}`);
  ok("가까울 때 누르면 붙잡는다 · 다시 누를 늑대는 없다", hit.R.lassoed && hit.log.caught && H.lassoWolf(hit.R) === "none");
  ok("포획한 판은 첫 늑대에게 잃지 않는다(못 잡은 판보다 덜 잃는다)", hit.R.lostToWolves < miss.R.lostToWolves, `${miss.R.lostToWolves} → ${hit.R.lostToWolves}`);
  const worn = H.newTame("wolf", "하닥 늑대", null, H.LASSO_WORN);
  ok("밧줄에 걸린 늑대는 기운이 깎인 채 시작한다 · 붙잡기 쉽다", worn.hp === 100 - H.LASSO_WORN && H.catchChance(worn) > H.catchChance(H.newTame("wolf", "하닥 늑대")), `hp ${worn.hp}`);
  ok("기운은 40 아래로 깎이지 않는다(worn 상한 60)", H.newTame("wolf", "x", null, 999).hp === 40);
}

// ⑫ 관문 판단(2026-12-31 평가: 다섯 중 셋이 정답이 뻔했다) — 좋은 쪽 대 나쁜 쪽 맞대기 금지 · 손해 관문엔 보상 · 코스마다 보상 관문 둘 이상
for (const c of H.COURSES) {
  const gs = c.events.filter((e) => e.t === "gate");
  const lopsided = gs.filter((g) => H.gateGood(g.left) !== H.gateGood(g.right) && !(g.left.wool || g.left.golden || g.right.wool || g.right.golden));
  const bareLoss = gs.filter((g) => [g.left, g.right].some((o) => !H.gateGood(o) && !o.wool && !o.golden));
  const trade = gs.filter((g) => !H.gateGood(g.left) && !H.gateGood(g.right));
  ok(`${c.name} — 뻔한 관문 없음 · 손해엔 보상 · 보상 관문 ${trade.length}개`, lopsided.length === 0 && bareLoss.length === 0 && trade.length >= 2, `${lopsided.length} · ${bareLoss.length}`);
}
{
  const R = { gates: [{ y: 5600, side: 1 }, { y: 8950, side: 1 }, { y: 1250, side: -1 }] };
  const bw = H.gateBonusWool(R, H.COURSE_1);
  ok("보상 관문 양털이 판 끝 양털에 더해진다", bw === 50 && H.runReward({ ...H.HERD_DEFAULT }, 40, 0, 100, "2026-12-31", bw).wool === 90, `${bw}`);
  const rg = H.newRun(10); rg.x = rg.targetX = 60; H.stepRun(rg, 0.1, [{ t: "gate", y: 5, left: { kind: "div", n: 2, golden: 1 }, right: { kind: "add", n: 1 } }], 9999);
  ok("÷2 황금 양 관문 — 양 절반 · 황금 양 +1", rg.n === 5 && rg.golden === 1, `${rg.n} · ${rg.golden}`);
  const miss = H.tameTurn({ ...H.newTame("wolf", "하닥 늑대"), hp: 90 }, "catch", () => 0.999);
  ok("포획에 실패해도 충성도가 오른다(다음 확률이 오른다)", miss.over === null && miss.loyalty === H.CATCH_MISS_LOYALTY && H.catchChance(miss) > H.catchChance({ ...H.newTame("wolf", "하닥 늑대"), hp: 90 }), `${miss.loyalty}`);
}
console.log(fails ? `\n${fails} FAIL` : "\nALL PASS");
process.exit(fails ? 1 : 0);
