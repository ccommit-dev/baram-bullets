// 목동 런 · 내 펫 편성 (2026-12-30, herd/herdRules.ts) 순수 로직 검사 — 펫 역할 · 편성 고르기 · 한 판 능력치 · 아기 동물 길들이기 · 예전 저장.  node scripts/verify-herd.mjs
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

// ① 펫마다 목동 역할 — 열두 펫 모두, 네 역할이 셋씩
const roles = P.PET_IDS.map((id) => H.PET_HERD_ROLE[id]);
ok("열두 펫 모두 목동 역할이 있다", roles.every((r) => r in H.HERD_ROLE), roles.join(","));
const count = Object.fromEntries(Object.keys(H.HERD_ROLE).map((r) => [r, roles.filter((x) => x === r).length]));
ok("네 역할이 셋씩 나뉜다", Object.values(count).every((n) => n === 3), JSON.stringify(count));

// ② 예전 저장 — 편성 칸이 없던 저장은 "" 로 채우고 길들인 늑대 · 독수리는 그대로 남는다
const old = H.normalizeHerd({ wool: 120, ranchSheep: 60, ranchLevel: 2, tamed: [{ id: "w1", kind: "wolf", name: "바람", at: 1 }, { id: "e1", kind: "eagle", name: "구름", at: 2 }], dog: "w1", hawk: "e1" });
ok("예전 저장: 편성 칸 기본값", old.partyDog === "" && old.partyAux === "");
ok("예전 저장: 길들인 동물 · 목양견 그대로", old.tamed.length === 2 && old.dog === "w1" && old.hawk === "e1");
const legacy = H.resolveParty(old, {}, "");
ok("예전 저장: 펫이 없으면 예전 목양견이 목양견 칸에", legacy.dog?.id === "w1" && legacy.dog.role === "drive" && legacy.dog.level === 1, JSON.stringify(legacy.dog));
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
const gates = H.COURSE_1.filter((e) => e.t === "gate");
const run = (mods, seed) => {
  const R = H.newRun(H.startFlock(1), mods, seeded(seed));
  for (let i = 0; i < 60 * 80 && !R.done; i += 1) {
    const g = gates.find((e) => e.y > R.y);
    if (g) R.targetX = H.applyGate(R.n, g.left) >= H.applyGate(R.n, g.right) ? H.TRACK_W * 0.25 : H.TRACK_W * 0.75;
    H.stepRun(R, 1 / 60);
  }
  return { n: R.n, wolves: R.lostToWolves, wind: R.windLoss, golden: R.golden, done: R.done };
};
const avg = (mods) => { const rs = [1, 2, 3, 4, 5, 6, 7, 8].map((s) => run(mods, s)); return { n: rs.reduce((a, r) => a + r.n, 0) / rs.length, wolves: rs.reduce((a, r) => a + r.wolves, 0) / rs.length, done: rs.every((r) => r.done) }; };
const base = avg(H.NO_MODS), drive = avg(one("drive", 5)), guard = avg(one("guard", 5)), pack = avg(one("pack", 5)), full = avg(H.herdMods({ dog: { id: "a", role: "drive", level: 10 }, aux: { id: "b", role: "pack", level: 10 } }, fastest));
ok("시뮬: 판이 끝난다", base.done && full.done);
ok("시뮬: 몰이 펫이 있으면 더 데려온다", drive.n > base.n, `${base.n.toFixed(1)} → ${drive.n.toFixed(1)}`);
ok("시뮬: 늑대 쫓기 펫이 있으면 늑대에게 덜 잃는다", guard.wolves < base.wolves, `${base.wolves.toFixed(1)} → ${guard.wolves.toFixed(1)}`);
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

// ⑧ 귀환 별
ok("별: 0 → 0 · 1 → 1 · 50 → 2 · 90 → 3", [0, 1, 49, 50, 89, 90].map(H.runStars).join("") === "011223");

console.log(fails ? `\n${fails} FAIL` : "\nALL PASS");
process.exit(fails ? 1 : 0);
