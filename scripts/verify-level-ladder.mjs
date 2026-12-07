/**
 * 성문 방어 새 적 소개 사다리 검사 (2026-12-07, 사용자: 판이 오를 때마다의 레벨 디자인을 영상 "AI로 프로토타입까진 쉬웠습니다"
 * (참고 Ian Schreiber, Game Balance Concepts) 기준으로). 1~50 스테이지의 실제 웨이브 표(stages.ts STAGES)를 읽어 본다:
 *   ① 1스테이지는 한 종류          ② 판마다 새 것은 하나(패턴 · 정예 승격 · 정예 사격)
 *   ③ 처음 나오는 판 = 새 것 + 익숙한 것 하나   ④ 다음 판 = 세 종류 이하, 그 새 것이 짝으로 나온다
 *   ⑤ 이웃 웨이브가 같지 않다        ⑥ 50판의 웨이브 목록이 서로 다르다(같은 템플릿 칸이 장마다 똑같지 않다)
 *   ⑦ 섞인 도전 칸(포위전 · 정예 혼성 · 장 대장)은 세 종류 이상
 *   ⑧ 정예 승격은 ELITE_DEBUT 부터 · 정예 사격은 ELITE_SHOT_DEBUT 부터
 *   node scripts/verify-level-ladder.mjs [--table]
 */
import { build } from "esbuild";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const root = process.cwd().replace(/\\/g, "/");
const dir = mkdtempSync(join(tmpdir(), "ladder-"));
const entry = join(dir, "entry.ts");
writeFileSync(entry, [`export * as stages from "${root}/src/game/stages";`, `export { TUNING } from "${root}/src/game/arrows";`].join("\n"));
const out = join(dir, "bundle.mjs");
await build({ entryPoints: [entry], bundle: true, format: "esm", outfile: out, platform: "node", logLevel: "error", define: { "import.meta.env.BASE_URL": '"/"', "import.meta.env.DEV": "false", "import.meta.env.VITE_QA_BUILD": "undefined", "import.meta.env.VITE_TOSS_AD_GROUP_ID": "undefined", "import.meta.env.PROD": "true" } });
globalThis.window ??= { setTimeout, clearTimeout, addEventListener() {}, removeEventListener() {}, localStorage: { getItem: () => null, setItem() {} } };
globalThis.localStorage ??= window.localStorage;
globalThis.document ??= { createElement: () => ({ getContext: () => null, style: {} }) };
globalThis.Image ??= class { set src(_v) {} };
const { stages: ST, TUNING } = await import(pathToFileURL(out).href);
rmSync(dir, { recursive: true, force: true });

let fails = 0;
const ok = (name, cond, detail = "") => { console.log(`${cond ? "PASS" : "FAIL"} ${name}${detail ? ` — ${detail}` : ""}`); if (!cond) fails += 1; };

const rows = ST.STAGES.map((s, i) => ({ i, name: s.name, slot: s.slotKind, waves: s.patterns.map((p) => p.kind), homing: s.homingChance }));
const kinds = (r) => [...new Set(r.waves)];
const seen = new Set();
for (const r of rows) {
  r.fresh = kinds(r).filter((k) => !seen.has(k));
  for (const k of r.fresh) seen.add(k);
  r.newThings = [...r.fresh, ...(r.i === ST.ELITE_DEBUT ? ["정예 승격"] : []), ...(r.i === TUNING.monsterShotFromStage ? ["정예 사격"] : [])];
}

if (process.argv.includes("--table")) {
  console.log("| 판 | 이름 | 칸 | 웨이브 | 새 것 |\n|---|---|---|---|---|");
  for (const r of rows) console.log(`| ${r.i + 1} | ${r.name} | ${r.slot} | ${r.waves.join(" · ")} | ${r.newThings.join(" · ")} |`);
}

ok("① 1스테이지는 한 종류", kinds(rows[0]).length === 1, kinds(rows[0]).join(","));
const many = rows.filter((r) => r.newThings.length > 1);
ok("② 판마다 새 것은 하나 (패턴 · 정예 승격 · 정예 사격)", many.length === 0, many.map((r) => `${r.i + 1}: ${r.newThings.join("+")}`).join(" / ") || `새 것이 나오는 판 ${rows.filter((r) => r.newThings.length).map((r) => r.i + 1).join(",")}`);
const debutBad = rows.filter((r) => r.fresh.length && r.i > 0 && (kinds(r).length !== 2 || r.waves[0] !== r.fresh[0]));
ok("③ 처음 나오는 판 = 새 것(첫 웨이브) + 익숙한 것 하나", debutBad.length === 0, debutBad.map((r) => `${r.i + 1}: ${r.waves.join(",")}`).join(" / "));
const pairBad = rows.filter((r) => r.i > 0 && rows[r.i - 1].fresh.length && r.i - 1 > 0 && (kinds(r).length > 3 || !r.waves.includes(rows[r.i - 1].fresh[0])));
ok("④ 다음 판 = 세 종류 이하 · 그 새 것이 짝으로", pairBad.length === 0, pairBad.map((r) => `${r.i + 1}: ${r.waves.join(",")}`).join(" / "));
const adj = rows.filter((r) => r.i > 0 && r.waves.some((w, n) => n > 0 && w === r.waves[n - 1]));
ok("⑤ 이웃 웨이브가 같지 않다 (1스테이지 — 슬라임만 — 은 뺀다)", adj.length === 0, adj.map((r) => `${r.i + 1}: ${r.waves.join(",")}`).join(" / "));
const sig = new Map(), dup = [];
for (const r of rows) { const k = r.waves.join(","); if (sig.has(k)) dup.push(`${sig.get(k) + 1}=${r.i + 1}`); else sig.set(k, r.i); }
ok("⑥ 50판의 웨이브 목록이 서로 다르다", dup.length === 0, dup.join(" / "));
const mixBad = rows.filter((r) => ST.MIX_SLOTS.includes(r.slot) && kinds(r).length < 3);
ok("⑦ 섞인 도전 칸(포위전 · 정예 혼성 · 장 대장)은 세 종류 이상", mixBad.length === 0, mixBad.map((r) => `${r.i + 1}: ${kinds(r).join(",")}`).join(" / "));
ok("⑧ 정예 승격은 ELITE_DEBUT 부터 · 정예 사격은 ELITE_SHOT_DEBUT 부터 (한 판씩 띄움)",
  rows.every((r) => (r.i < ST.ELITE_DEBUT ? r.homing === 0 : r.homing > 0)) && TUNING.monsterShotFromStage === ST.ELITE_SHOT_DEBUT && ST.ELITE_SHOT_DEBUT > ST.ELITE_DEBUT,
  `승격 ${ST.ELITE_DEBUT + 1}판 · 사격 ${TUNING.monsterShotFromStage + 1}판`);
const perChapter = [0, 1, 2, 3, 4].map((c) => rows.filter((r) => Math.floor(r.i / 10) === c).flatMap((r) => r.newThings));
ok("⑨ 장마다 새 것이 있다 — 뒤 장일수록 숫자만 커지지 않는다(4장 멈칫 낙석 · 5장 결계 정예)", perChapter.every((x) => x.length > 0), perChapter.map((x, c) => `${c + 1}장 ${x.join("·") || "없음"}`).join(" | "));
// 새 움직임은 이름만 다른 같은 하강이 아니다 — 실제 동작 필드가 있다(arrows.ts)
ok("⑩ 4 · 5장 새 움직임은 손잡이가 있다 (멈춤 시간 · 낙하 배수 · 결계 반지름 · 피해 배수)", TUNING.hangMs > 0 && TUNING.hangDropMul > 1 && TUNING.wardenRadius > 0 && TUNING.wardenGuard < 1,
  `멈춤 ${TUNING.hangMs}ms × ${TUNING.hangDropMul} · 결계 ${TUNING.wardenRadius}px × ${TUNING.wardenGuard}`);
console.log(fails ? `\n${fails} FAIL` : "\nALL PASS");
process.exit(fails ? 1 : 0);
