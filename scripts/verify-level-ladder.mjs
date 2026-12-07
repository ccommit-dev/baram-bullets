/**
 * 성문 방어 새 적 소개 사다리 검사 (2026-12-07, 사용자: 판이 오를 때마다의 레벨 디자인을 영상 "AI로 프로토타입까진 쉬웠습니다"
 * (참고 Ian Schreiber, Game Balance Concepts) 기준으로). 1~50 스테이지의 실제 웨이브 표(stages.ts STAGES)를 읽어 본다:
 *   ① 1스테이지는 한 종류          ② 판마다 새 것은 하나(패턴 · 정예 승격 · 정예 사격)
 *   ③ 처음 나오는 판 = 새 것 + 익숙한 것 하나   ④ 다시 나오는 첫 판 = 세 종류 이하, 그 새 것이 짝으로 나온다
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
writeFileSync(entry, [`export * as stages from "${root}/src/game/stages";`, `export { TUNING } from "${root}/src/game/arrows";`, `export * as hunt from "${root}/src/titans/model";`, `export { huntMonsterVariant, HUNT_VARIANTS } from "${root}/src/titans/bestiary";`].join("\n"));
const out = join(dir, "bundle.mjs");
await build({ entryPoints: [entry], bundle: true, format: "esm", outfile: out, platform: "node", logLevel: "error", define: { "import.meta.env.BASE_URL": '"/"', "import.meta.env.DEV": "false", "import.meta.env.VITE_QA_BUILD": "undefined", "import.meta.env.VITE_TOSS_AD_GROUP_ID": "undefined", "import.meta.env.PROD": "true" } });
globalThis.window ??= { setTimeout, clearTimeout, addEventListener() {}, removeEventListener() {}, localStorage: { getItem: () => null, setItem() {} } };
globalThis.localStorage ??= window.localStorage;
globalThis.document ??= { createElement: () => ({ getContext: () => null, style: {} }) };
globalThis.Image ??= class { set src(_v) {} };
const { stages: ST, TUNING, hunt: HU, huntMonsterVariant, HUNT_VARIANTS } = await import(pathToFileURL(out).href);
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
// 다시 나오는 첫 판 = 처음 나온 판 다음의, 그 자신이 첫 판이 아닌 판(21 비룡 · 22 연속 습격처럼 첫 판이 이어지면 비룡은 23 에서 짝)
const pairBad = [];
for (const r of rows) {
  if (!r.fresh.length || r.i === 0) continue;
  let j = r.i + 1;
  while (j < rows.length && rows[j].fresh.length) j += 1;
  if (j < rows.length && j - r.i <= 2 && (kinds(rows[j]).length > 3 || !rows[j].waves.includes(r.fresh[0]))) pairBad.push(`${r.fresh[0]} → ${j + 1}: ${rows[j].waves.join(",")}`);
  if (j - r.i > 2) pairBad.push(`${r.fresh[0]} → 짝 판이 ${j - r.i}판 뒤`);
}
ok("④ 다시 나오는 첫 판(첫 판이 이어지면 그 다음) = 세 종류 이하 · 그 새 것이 짝으로 · 두 판 안", pairBad.length === 0, pairBad.join(" / "));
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
// ── 사냥터 (titans/model.monsterKind) — 한 층 10마리. 예전엔 한 층이 늘 한 종류였다 ──
{
  const LAST = 40;
  const floors = Array.from({ length: LAST }, (_, i) => { const s = i + 1; return { s, area: HU.huntingArea(s), kinds: Array.from({ length: HU.MOBS_PER_STAGE }, (_, w) => HU.monsterKind(s, false, false, w + 1)) }; });
  const debut = {};
  for (const f of floors) for (const k of f.kinds) debut[k] ??= f.s;
  const kindsOf = (f) => [...new Set(f.kinds)];
  const alone = Object.entries(debut).filter(([k, s]) => { const f = floors[s - 1]; return !(kindsOf(f).length === 1 && kindsOf(f)[0] === k); });
  ok("⑪ 사냥터 — 새 종류가 처음 나오는 층은 10마리 모두 그 종류(혼자)", alone.length === 0, Object.entries(debut).map(([k, s]) => `${k} ${s}층`).join(" · "));
  const pairBad = Object.entries(debut).filter(([, s]) => s > 1 && s < LAST).filter(([k, s]) => { const f = floors[s]; return !(kindsOf(f).length === 2 && kindsOf(f).includes(k)); });
  ok("⑫ 사냥터 — 다음 층은 그 종류와 다른 하나가 번갈아(짝)", pairBad.length === 0, pairBad.map(([k, s]) => `${k} ${s + 1}층: ${kindsOf(floors[s]).join(",")}`).join(" / "));
  const mixed = floors.filter((f) => !Object.values(debut).includes(f.s) && !Object.values(debut).includes(f.s - 1) && f.area.normalKinds.filter((k) => debut[k] <= f.s).length >= 2);
  const mixBad = mixed.filter((f) => kindsOf(f).length < 2);
  ok("⑬ 사냥터 — 그 뒤 층은 지역의 소개된 종류가 섞인다(두 종류 이상)", mixBad.length === 0, `섞인 층 ${mixed.length}개${mixBad.length ? " · 한 종류: " + mixBad.map((f) => f.s).join(",") : ""}`);
  const early = floors.filter((f) => f.kinds.some((k) => debut[k] > f.s));
  ok("⑭ 사냥터 — 소개 전 종류가 먼저 섞이지 않는다", early.length === 0, early.map((f) => f.s).join(","));
  // 지역의 첫 층에서 그 지역 대표 그림(변종 목록 첫째)이 나온다 — 예전엔 절대 층으로 세어 숲 첫 늑대가 보라 박쥐였다
  const repBad = [];
  for (const area of HU.HUNTING_AREAS ?? []) {
    for (const k of area.normalKinds) {
      const first = floors.find((f) => f.area.id === area.id && f.kinds.includes(k));
      const rep = HUNT_VARIANTS[area.id]?.[k]?.[0];
      if (first && rep && huntMonsterVariant(k, area, first.s)?.art !== rep.art) repBad.push(`${area.id}/${k} ${first.s}층 ${huntMonsterVariant(k, area, first.s)?.name}`);
    }
  }
  ok("⑮ 사냥터 — 지역에서 처음 보는 종류는 그 지역 대표 그림", repBad.length === 0 && (HU.HUNTING_AREAS ?? []).length > 0, repBad.join(" / ") || "다섯 지역");
}
console.log(fails ? `\n${fails} FAIL` : "\nALL PASS");
process.exit(fails ? 1 : 0);
