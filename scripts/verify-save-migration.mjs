/**
 * 세이브 마이그레이션 검사 (2026-12-18) — 업데이트가 옛 저장을 꼬지 않는지 실제 소스(save/* · 각 저장 normalize · 백업)로 본다. 브라우저 없이 노드에서.
 *   node scripts/verify-save-migration.mjs              검사
 *   node scripts/verify-save-migration.mjs --capture    지금 판의 저장 표본을 scripts/save-fixtures 에 남긴다(단계를 붙인 뒤 한 번)
 *   node scripts/verify-save-migration.mjs --update-ids 새로 생긴 ID 를 shipped-ids.json 에 더한다(지우지는 않는다)
 *
 * 보는 것
 *   1. 실행기 규칙 — 새 유저는 지금 판으로 찍힘 · 단계 순서 · 판 번호는 마지막에 · 쓰다가 죽으면 사본으로 되돌려 한 번만 적용 ·
 *      믿을 수 없는 읽기면 아무것도 안 씀 · 단계가 던지면 아무것도 안 씀 · 앱보다 새 판은 그대로 · 동기 미러(칸 성장) 오르내림
 *   2. 저장 표본(scripts/save-fixtures/*.json, 백업 형식) — 가져오기 → 부팅 마이그레이션 → 각 로더. NaN 없음 · 지갑 · 보석 · 결제 기록 ·
 *      칸 성장이 살아 있고 · 이 기기에 남은 옛 지갑 미러가 지갑을 부풀리지 않는다 · 저장이 쥔 ID 는 모두 지금 ID 거나 은퇴 목록에 있다
 *   3. 키 등록 — src 의 `dodgebullets:…${…}` 키 틀이 모두 save/keys 에 있다
 *   4. 출시 ID — shipped-ids.json 의 ID 가 사라지면 save/retiredIds 에 있어야 한다 · 은퇴 ID 를 다시 쓰지 않는다
 *   5. 지금 판(SAVE_SCHEMA) 표본이 있다 — 없으면 다음 단계가 검사되지 않는다
 */
import { build } from "esbuild";
import { mkdtempSync, writeFileSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const root = process.cwd().replace(/\\/g, "/");
const CAPTURE = process.argv.includes("--capture");
const UPDATE_IDS = process.argv.includes("--update-ids");
const FIXTURES = join(root, "scripts/save-fixtures");
const dir = mkdtempSync(join(tmpdir(), "save-migration-"));
writeFileSync(join(dir, "fake-toss.js"), `
export const IAP = undefined;
export const Storage = new Proxy({}, { get: (_, k) => globalThis.__toss?.Storage?.[k] });
export const GoogleAdMob = undefined;
`);
writeFileSync(join(dir, "fake-empty.js"), "export default {}; export const NativePurchases = undefined; export const Preferences = undefined;");
const entry = join(dir, "entry.ts");
writeFileSync(entry, [
  `export * as runner from "${root}/src/save/runner";`,
  `export * as migrations from "${root}/src/save/migrations";`,
  `export * as keys from "${root}/src/save/keys";`,
  `export * as retired from "${root}/src/save/retiredIds";`,
  `export * as backup from "${root}/src/game/backup";`,
  `export * as prog from "${root}/src/progression/storage";`,
  `export * as model from "${root}/src/progression/model";`,
  `export * as units from "${root}/src/economy/units";`,
  `export * as titansStore from "${root}/src/titans/storage";`,
  `export * as titans from "${root}/src/titans/model";`,
  `export * as forgeStore from "${root}/src/forge/storage";`,
  `export * as khan from "${root}/src/progression/khanGrowth";`,
  `export * as coins from "${root}/src/game/storage";`,
  `export * as pets from "${root}/src/titans/pets";`,
  `export * as mounts from "${root}/src/titans/mounts";`,
  `export * as gear from "${root}/src/equipment/gearSets";`,
  `export * as relics from "${root}/src/titans/relics";`,
  `export * as talents from "${root}/src/forge/talents";`,
  `export * as chips from "${root}/src/game/chips";`,
  `export * as catalog from "${root}/src/economy/productCatalog";`,
  `export * as payStore from "${root}/src/payments/store";`,
  `export * as anim from "${root}/src/titans/anim";`,
].join("\n"));
const out = join(dir, "bundle.mjs");
const assetLoaders = Object.fromEntries([".png", ".webp", ".jpg", ".svg", ".mp3", ".ogg", ".wav", ".css", ".json5", ".glb"].map((x) => [x, "empty"]));
await build({
  entryPoints: [entry], bundle: true, format: "esm", outfile: out, platform: "node", logLevel: "error", loader: assetLoaders,
  define: { "import.meta.env.BASE_URL": '"/"', "import.meta.env.DEV": "false", "import.meta.env.PROD": "true", "import.meta.env.VITE_QA_BUILD": "undefined", "import.meta.env.VITE_TOSS_AD_GROUP_ID": "undefined" },
  plugins: [{ name: "fakes", setup(b) {
    b.onResolve({ filter: /^@apps-in-toss\/web-framework$/ }, () => ({ path: join(dir, "fake-toss.js") }));
    b.onResolve({ filter: /^@capgo\/native-purchases$|^@capacitor\/preferences$|^@capacitor-community\/admob$/ }, () => ({ path: join(dir, "fake-empty.js") }));
  } }],
});

// ── 브라우저 흉내: localStorage · window ──
const mem = new Map();
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => { mem.set(k, String(v)); },
  removeItem: (k) => { mem.delete(k); },
  clear: () => mem.clear(),
  key: (i) => [...mem.keys()][i] ?? null,
  get length() { return mem.size; },
};
globalThis.window ??= globalThis;
globalThis.document ??= { createElement: () => ({ style: {}, getContext: () => null }), body: { appendChild() {}, removeChild() {} } };
const M = await import(pathToFileURL(out).href);
rmSync(dir, { recursive: true, force: true });

let fails = 0;
const ok = (cond, label) => { console.log(`${cond ? "PASS" : "FAIL"} ${label}`); if (!cond) fails += 1; };
const settle = () => new Promise((r) => setTimeout(r, 0));
const H = "user-A";

// ── 1. 실행기 규칙 (가짜 저장소 · 시험용 단계) ──
const { prepareSave, markImportedSchema, saveMetaKey, saveSnapshotKey } = M.runner;
const { BASE_SCHEMA, migrateData, assertMigrationTable, editJson } = M.migrations;
const { SAVE_KEYS } = M.keys;
const P = "dodgebullets:progression:v1:", T = "dodgebullets:titans:", C = "dodgebullets:coins:", K = "dodgebullets:khan-growth:";

function fakeIO(init = {}) {
  const store = new Map(Object.entries(init));
  const local = new Map();
  const io = {
    store, local, writes: 0, unreliable: new Set(), failAtWrite: -1,
    /** 던지지 않고 조용히 버려지는 쓰기(토스 Storage 시간 초과 → localStorage 로 빠짐 — 진짜 저장소 읽기에는 안 보인다) */
    silentDrop: new Set(),
    read: async (k) => ({ value: store.has(k) ? store.get(k) : null, reliable: !io.unreliable.has(k) }),
    set: async (k, v) => { io.writes += 1; if (io.writes === io.failAtWrite) throw new Error("앱이 여기서 죽었다"); if (!io.silentDrop.has(k)) store.set(k, v); },
    remove: async (k) => { io.writes += 1; if (io.writes === io.failAtWrite) throw new Error("앱이 여기서 죽었다"); if (!io.silentDrop.has(k)) store.delete(k); },
    localGet: (k) => (local.has(k) ? local.get(k) : null),
    localSet: (k, v) => { local.set(k, v); },
    localRemove: (k) => { local.delete(k); },
  };
  for (const [k, v] of Object.entries(init)) if (k.startsWith(K)) local.set(k, v);
  return io;
}
/** 시험용 단계 — 두 번 돌면 티가 나게(보석 ×2 · 깃털 +1) · 키 지우기 · 다른 키 고치기 */
const TEST_STEPS = [
  { to: 2, note: "보석 두 배(두 번 돌면 네 배가 된다)", run: (d) => editJson(d, P, (p) => ({ ...p, redGems: p.redGems * 2 })) },
  { to: 3, note: "옛 코인 키 지우기 · 사냥터에 표시 · 깃털 +1", run: (d) => { const n = editJson(editJson(d, T, (t) => ({ ...t, migratedTo3: true })), K, (k) => ({ ...k, feathers: k.feathers + 1 })); delete n[C]; return n; } },
];
const oldSave = () => ({ [P + H]: JSON.stringify({ redGems: 10 }), [T + H]: JSON.stringify({ gold: 5 }), [C + H]: "7", [K + H]: JSON.stringify({ feathers: 1 }) });
const gemsIn = (io) => JSON.parse(io.store.get(P + H)).redGems;
const feathersIn = (io) => [JSON.parse(io.store.get(K + H)).feathers, JSON.parse(io.local.get(K + H)).feathers].join("/");
const metaIn = (io) => JSON.parse(io.store.get(saveMetaKey(H)));

{
  const io = fakeIO();
  const r = await prepareSave(H, io, TEST_STEPS);
  ok(r.status === "new" && metaIn(io).schema === 3 && io.store.size === 1, `새 유저는 이전 없이 지금 판(3)으로 찍힌다 — ${r.status}, 키 ${io.store.size}개`);
}
{
  const io = fakeIO(oldSave());
  const r = await prepareSave(H, io, TEST_STEPS);
  const snap = JSON.parse(io.store.get(saveSnapshotKey(H)));
  ok(r.status === "migrated" && r.from === 1 && r.to === 3 && r.applied.length === 2, `판 기록 없는 옛 저장은 기준판 1 에서 3 까지 — ${r.status} ${r.from}→${r.to}`);
  ok(gemsIn(io) === 20 && feathersIn(io) === "2/2" && !io.store.has(C + H) && JSON.parse(io.store.get(T + H)).migratedTo3 === true, `단계가 차례로 한 번씩 — 보석 ${gemsIn(io)}(20) · 옛 코인 키 ${io.store.has(C + H) ? "남음" : "지움"}`);
  ok(snap.schema === 1 && snap.data[C] === "7" && JSON.parse(snap.data[P]).redGems === 10 && snap.data[K] === JSON.stringify({ feathers: 1 }) && snap.data["dodgebullets:forge:"] === null, "이전 직전 사본에 원래 데이터(없던 키는 null)가 남는다");
  ok(metaIn(io).schema === 3 && metaIn(io).migrating === undefined, "끝나면 판 3 · '이전 중' 표시 없음");
  const again = await prepareSave(H, io, TEST_STEPS);
  ok(again.status === "current" && gemsIn(io) === 20, `다시 부팅하면 그대로 — ${again.status}, 보석 ${gemsIn(io)}`);
}
{
  const io = fakeIO(oldSave());
  const r = await prepareSave(H, io, []);
  ok(r.status === "current" && metaIn(io).schema === 1 && io.writes === 1, `판 기록 없는 저장이 이미 끝 판이면 판 기록만 찍는다 — ${r.status}, 쓰기 ${io.writes}`);
}
// 쓰는 도중에 죽는다 — 몇 번째 쓰기에서 죽든 다음 부팅 뒤 결과는 한 번 돈 것과 같다
// 쓰기 차례: 사본 · 표시 · 진행도 · 사냥터 · 옛 코인 지우기 · 칸 성장 · 판 번호(이 앞에서 localStorage 칸 성장을 맞춘다)
for (let at = 1; at <= 7; at += 1) {
  const io = fakeIO(oldSave());
  io.failAtWrite = at;
  let died = false;
  try { await prepareSave(H, io, TEST_STEPS); } catch { died = true; }
  io.failAtWrite = -1;
  const r = await prepareSave(H, io, TEST_STEPS);
  const last = await prepareSave(H, io, TEST_STEPS);
  ok(died && gemsIn(io) === 20 && feathersIn(io) === "2/2" && !io.store.has(C + H) && metaIn(io).schema === 3 && last.status === "current",
    `${at}번째 쓰기에서 죽은 뒤 다시 부팅 — 보석 ${gemsIn(io)}(20, 두 번 적용이면 40) · 깃털 진짜/local ${feathersIn(io)}(2/2) · 판 ${metaIn(io).schema} · ${r.status}${r.restored ? "(사본으로 되돌림)" : ""}`);
}
// 쓰기가 던지지 않고 조용히 다른 저장소로 빠진다 — 판 번호를 올리지 않고, 다음 부팅에 한 번만 적용
for (const [what, key] of [["진행도", P + H], ["칸 성장", K + H], ["이전 직전 사본", saveSnapshotKey(H)], ["'이전 중' 표시", saveMetaKey(H)]]) {
  const io = fakeIO(oldSave());
  io.silentDrop.add(key);
  const r = await prepareSave(H, io, TEST_STEPS);
  const metaNow = io.store.has(saveMetaKey(H)) ? metaIn(io) : null;
  io.silentDrop.clear();
  const r2 = await prepareSave(H, io, TEST_STEPS);
  ok(r.status === "failed" && metaNow?.schema !== 3 && r2.status === "migrated" && gemsIn(io) === 20 && feathersIn(io) === "2/2" && metaIn(io).schema === 3,
    `${what} 쓰기가 조용히 빠지면 판을 안 올린다(${r.status}, 판 ${metaNow ? metaNow.schema : "없음"}) · 다음 부팅 ${r2.status}${r2.restored ? "(되돌림)" : ""} · 보석 ${gemsIn(io)} · 깃털 ${feathersIn(io)}`);
}
{
  const io = fakeIO(oldSave());
  io.unreliable.add(T + H);
  const r = await prepareSave(H, io, TEST_STEPS);
  ok(r.status === "skipped" && io.writes === 0, `믿을 수 없는 읽기가 하나라도 있으면 아무것도 안 쓴다 — ${r.status}, 쓰기 ${io.writes}`);
  const io2 = fakeIO(oldSave());
  io2.unreliable.add(saveMetaKey(H));
  const r2 = await prepareSave(H, io2, TEST_STEPS);
  ok(r2.status === "skipped" && io2.writes === 0, `판 기록을 못 믿어도 안 쓴다 — ${r2.status}`);
  const io3 = fakeIO();
  io3.unreliable.add(P + H);
  const r3 = await prepareSave(H, io3, TEST_STEPS);
  ok(r3.status === "skipped" && io3.writes === 0, "빈 저장처럼 보여도 못 믿으면 새 유저로 찍지 않는다");
}
{
  const io = fakeIO(oldSave());
  const boom = [TEST_STEPS[0], { to: 3, note: "던지는 단계", run: () => { throw new Error("깨진 단계"); } }];
  const r = await prepareSave(H, io, boom);
  ok(r.status === "failed" && io.writes === 0 && gemsIn(io) === 10, `단계가 던지면 하나도 안 쓴다(앞 단계 결과도) — ${r.status}, 쓰기 ${io.writes}`);
}
{
  const io = fakeIO({ ...oldSave(), [saveMetaKey(H)]: JSON.stringify({ schema: 9 }) });
  const r = await prepareSave(H, io, TEST_STEPS);
  ok(r.status === "newer" && io.writes === 0 && gemsIn(io) === 10, `앱보다 새 판 저장은 건드리지 않는다 — ${r.status}`);
}
{
  let threw = false;
  try { assertMigrationTable([TEST_STEPS[0], { ...TEST_STEPS[1], to: 4 }]); } catch { threw = true; }
  ok(threw, "단계표 번호가 건너뛰면 던진다");
  let bad = false;
  try { migrateData({ [P]: "{}" }, 1, [{ to: 2, note: "숫자를 냄", run: (d) => ({ ...d, [P]: 5 }) }]); } catch { bad = true; }
  ok(bad, "단계가 문자열 아닌 값을 내면 던진다");
}
{
  const kv = JSON.stringify({ feathers: 9 });
  const io = fakeIO({ [P + H]: "{}", [saveMetaKey(H)]: JSON.stringify({ schema: 3 }) });
  io.local.set(K + H, kv);
  await prepareSave(H, io, TEST_STEPS);
  ok(io.store.get(K + H) === kv, "칸 성장이 localStorage 에만 있으면(옛 저장) 진짜 사본으로 올린다");
  const io2 = fakeIO({ [P + H]: "{}", [K + H]: kv, [saveMetaKey(H)]: JSON.stringify({ schema: 3 }) });
  await prepareSave(H, io2, TEST_STEPS);
  ok(io2.local.get(K + H) === kv, "localStorage 가 지워져도(네이티브 OS 정리) 진짜 사본에서 되살린다");
  // 화면은 localStorage 에 바로 쓰고 진짜 사본은 비동기로 뒤따른다 — 그 사이 앱이 꺼지면 진짜 사본이 옛 값이다. 옛 값이 새 값을 덮으면 안 된다
  for (const [label, steps, meta] of [["끝 판 부팅", TEST_STEPS, { schema: 3 }], ["이전 부팅", TEST_STEPS, null]]) {
    const io3 = fakeIO({ [P + H]: JSON.stringify({ redGems: 1 }), [K + H]: JSON.stringify({ feathers: 3 }), ...(meta ? { [saveMetaKey(H)]: JSON.stringify(meta) } : {}) });
    io3.local.set(K + H, JSON.stringify({ feathers: 9 }));
    await prepareSave(H, io3, steps);
    const want = meta ? 9 : 10;
    ok(JSON.parse(io3.local.get(K + H)).feathers === want && JSON.parse(io3.store.get(K + H)).feathers === want,
      `${label}: localStorage(9) 가 늦은 진짜 사본(3)보다 먼저 — 결과 local/진짜 ${feathersIn(io3)} (${want})`);
  }
}
{
  const io = fakeIO(oldSave());
  await markImportedSchema(H, 1, io);
  const r = await prepareSave(H, io, TEST_STEPS);
  ok(r.status === "migrated" && gemsIn(io) === 20, `판 1 백업을 가져오면 다음 부팅에 지금 판까지 바뀐다 — ${r.status}`);
}

// ── 2. 저장 표본 (실제 저장 코드 · 백업 형식) ──
const { exportSave, importSave } = M.backup;
const { loadCharacterProgress, saveCharacterProgress } = M.prog;
const { emptyCharacterProgress, normalizeCharacterProgress } = M.model;
const { SAVE_SCHEMA } = M.migrations;

function currentIds() {
  const empty = emptyCharacterProgress();
  return {
    ally: M.titans.HEROES.map((h) => h.id),
    titanSkill: M.titans.SKILLS.map((s) => s.id),
    pet: [...M.pets.PET_IDS],
    mount: [...M.mounts.MOUNT_IDS],
    gear: [...M.gear.GEAR_SET_KINDS.flatMap((k) => M.gear.GEAR_SET_SLOTS.map((s) => M.gear.gearItemId(k, s))), ...M.gear.LIMITED_GEAR_IDS],
    relic: M.relics.RELICS.map((r) => r.id),
    talent: M.talents.TALENTS.map((t) => t.id),
    chip: M.chips.CHIPS.map((c) => c.id),
    expeditionSkill: Object.keys(empty.expeditionSkills),
    product: [...new Set([...M.catalog.STORE_PRODUCTS.map((p) => p.id), ...M.payStore.PLAY_PRODUCT_IDS])],
    skin: [...M.anim.CHARACTER_SKINS],
  };
}
const IDS = currentIds();

if (CAPTURE) {
  mem.clear();
  const ally = IDS.ally;
  const base = emptyCharacterProgress();
  const progressed = normalizeCharacterProgress({
    ...base, exp: 4200, sharedCoins: 12_345, redGems: 321, titanBestStage: 42,
    claimedRewards: ["dodge-tutorial", "purchase:gems-80:ord-1", "ledger:gems-80:ord-1:8", "purchase:remove-ads:ord-2"],
    allyStars: { ...base.allyStars, [ally[0]]: 3, [ally[1]]: 1 },
    pets: { ...base.pets, [IDS.pet[0]]: 2 },
    mounts: { [IDS.mount[1]]: 3 },
    ownedGear: [IDS.gear[0]],
  });
  await saveCharacterProgress(H, progressed);
  const t = M.titans.defaultTitansSave();
  await M.titansStore.saveTitansSave(H, { ...t, bestStage: 42, gold: 987_654, heroes: { ...t.heroes, [ally[0]]: 12 } });
  await M.forgeStore.saveForgeSave(H, await M.forgeStore.loadForgeSave(H));
  await M.coins.saveCoins(H, 12_345);
  const k = M.khan.emptyKhanGrowth();
  M.khan.saveKhanGrowth(H, { ...k, stats: { ...k.stats, atk: 17, critChance: 4 }, feathers: 6, awakening: 2 });
  await settle();
  const progressedBackup = JSON.parse(await exportSave(H));
  writeFileSync(join(FIXTURES, `schema${SAVE_SCHEMA}-progressed.json`), JSON.stringify(progressedBackup, null, 1) + "\n");
  // 판 기록이 생기기 전(2026-12-18 이전) 앱이 내보낸 백업 모양 — 칸 성장 · coins:u3 · schema 가 없다. 한 번만 만든다
  const mainFile = join(FIXTURES, "old-main-progressed.json");
  let hasMain = true;
  try { statSync(mainFile); } catch { hasMain = false; }
  if (!hasMain) {
    mem.delete(`dodgebullets:khan-growth:${H}`);
    mem.delete(`dodgebullets:coins:u3:${H}`);
    const b = JSON.parse(await exportSave(H));
    delete b.schema;
    writeFileSync(mainFile, JSON.stringify(b, null, 1) + "\n");
  }
  mem.clear();
  await saveCharacterProgress(H, base);
  await M.titansStore.saveTitansSave(H, t);
  const freshBackup = JSON.parse(await exportSave(H));
  writeFileSync(join(FIXTURES, `schema${SAVE_SCHEMA}-fresh.json`), JSON.stringify(freshBackup, null, 1) + "\n");
  // 예전 단위 저장(판 번호 unitRev 없음 — 2026-11 단위 낮추기 전) 백업. 한 번만 만든다
  const oldFile = join(FIXTURES, "old-unit0.json");
  let hasOld = true;
  try { statSync(oldFile); } catch { hasOld = false; }
  if (!hasOld) {
    mem.clear();
    const { unitRev: _drop, ...old } = { ...progressed, sharedCoins: 1_234_500, redGems: 3210, claimedRewards: ["dodge-tutorial", "purchase:gems-80:ord-1", "ledger:gems-80:ord-1:80"] };
    mem.set(P + H, JSON.stringify(old));
    mem.set(`dodgebullets:coins:${H}`, "1234500");
    const b = JSON.parse(await exportSave(H));
    delete b.schema;
    writeFileSync(oldFile, JSON.stringify(b, null, 1) + "\n");
  }
  console.log(`표본 저장: schema${SAVE_SCHEMA}-progressed.json · schema${SAVE_SCHEMA}-fresh.json${hasOld ? "" : " · old-unit0.json"}`);
  process.exit(0);
}

const walkBad = (v, path = "", out = []) => {
  if (typeof v === "number" && !Number.isFinite(v)) out.push(path);
  else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) walkBad(x, `${path}.${k}`, out);
  return out;
};
const known = (cat, ids) => ids.filter((id) => !IDS[cat].includes(id) && !(id in M.retired.RETIRED_IDS[cat]));
async function loadAll(hash) {
  await prepareSave(hash);
  return {
    p: await loadCharacterProgress(hash),
    t: await M.titansStore.loadTitansSave(hash),
    f: await M.forgeStore.loadForgeSave(hash),
    k: M.khan.loadKhanGrowth(hash),
    meta: JSON.parse(mem.get(saveMetaKey(hash)) ?? "null"),
  };
}

const fixtureFiles = readdirSync(FIXTURES).filter((f) => /^schema\d+-.*\.json$/.test(f) || /^old-.*\.json$/.test(f)).sort();
ok(fixtureFiles.some((f) => f.startsWith(`schema${SAVE_SCHEMA}-`)), `지금 판(${SAVE_SCHEMA}) 표본이 있다 — 없으면 --capture`);
for (const file of fixtureFiles) {
  const raw = readFileSync(join(FIXTURES, file), "utf8");
  const fx = JSON.parse(raw);
  const fxProg = fx.data[P] ? JSON.parse(fx.data[P]) : null;
  for (const dirty of [false, true]) {
    mem.clear();
    const label = `${file}${dirty ? " (이 기기에 남은 옛 지갑 미러 위에)" : ""}`;
    if (dirty) { mem.set(`dodgebullets:coins:u3:${H}`, "900000000"); mem.set(`dodgebullets:coins:u2:${H}`, "900000000"); mem.set(`dodgebullets:khan-growth:${H}`, JSON.stringify({ feathers: 999 })); }
    const imp = await importSave(H, raw);
    ok(imp.ok, `${label} 가져오기 — ${imp.ok ? `${imp.restoredKeys}개 키` : imp.reason}`);
    if (!imp.ok) continue;
    const s = await loadAll(H);
    ok(s.meta?.schema === SAVE_SCHEMA, `${label} 부팅 뒤 판 ${s.meta?.schema}(=${SAVE_SCHEMA})`);
    const bad = [...walkBad(s.p, "p"), ...walkBad(s.t, "t"), ...walkBad(s.f, "f"), ...walkBad(s.k, "k")];
    ok(bad.length === 0, `${label} NaN · 무한대 없음${bad.length ? ` — ${bad.slice(0, 5).join(", ")}` : ""}`);
    if (fxProg && typeof fxProg.unitRev === "number" && fxProg.unitRev === M.units.UNIT_REV) {
      ok(s.p.sharedCoins === fxProg.sharedCoins && s.p.redGems === fxProg.redGems, `${label} 지갑 ${s.p.sharedCoins}(${fxProg.sharedCoins}) · 보석 ${s.p.redGems}(${fxProg.redGems}) 그대로`);
      const keep = (fxProg.claimedRewards ?? []).filter((x) => /^(purchase|ledger|revoked):/.test(x));
      ok(keep.every((x) => s.p.claimedRewards.includes(x)), `${label} 결제 기록 ${keep.length}건 그대로`);
    }
    if (fxProg && typeof fxProg.unitRev !== "number") {
      const div = M.units.unitDivisors(0);
      const gems = Math.ceil(fxProg.redGems / div.gems);
      ok(s.p.redGems === gems && s.p.sharedCoins < fxProg.sharedCoins && s.p.claimedRewards.includes(`ledger:gems-80:ord-1:${Math.ceil(80 / div.gems)}`),
        `${label} 예전 단위 저장 — 보석 ${fxProg.redGems}→${s.p.redGems}(${gems}) · 지갑 ${fxProg.sharedCoins}→${s.p.sharedCoins} · 결제 장부도 같은 배로`);
    }
    if (fx.data[K]) {
      const want = JSON.parse(fx.data[K]);
      ok(JSON.stringify(s.k.stats) === JSON.stringify({ ...M.khan.emptyKhanGrowth().stats, ...want.stats }) && s.k.feathers === want.feathers, `${label} 칸 성장(백업에 들어 있던 것) 되살림 — 공격 ${s.k.stats.atk} · 깃털 ${s.k.feathers}`);
    }
    const unknown = [
      ...known("ally", Object.keys(s.p.allyStars)), ...known("pet", Object.keys(s.p.pets)), ...known("mount", Object.keys(s.p.mounts)),
      ...known("gear", s.p.ownedGear), ...known("ally", Object.keys(s.t.heroes)), ...known("expeditionSkill", Object.keys(s.p.expeditionSkills)),
    ];
    ok(unknown.length === 0, `${label} 저장이 쥔 ID 는 모두 지금 ID 거나 은퇴 목록에 있다${unknown.length ? ` — 모름: ${unknown.join(", ")}` : ""}`);
  }
  // 깨끗한 기기와 옛 미러가 남은 기기에서 지갑이 같아야 한다(옛 미러가 하한으로 끼어들면 부푼다)
  mem.clear();
  await importSave(H, raw);
  const clean = (await loadAll(H)).p.sharedCoins;
  mem.clear();
  mem.set(`dodgebullets:coins:u3:${H}`, "900000000"); mem.set(`dodgebullets:coins:u2:${H}`, "900000000");
  await importSave(H, raw);
  const dirty = (await loadAll(H)).p.sharedCoins;
  ok(clean === dirty, `${file} 지갑이 기기에 남은 옛 미러에 흔들리지 않는다 — 깨끗한 기기 ${clean} · 옛 미러 기기 ${dirty}`);
}

// 백업을 내보내면 칸 성장 · 지금 지갑 미러 · 판 번호가 들어간다
{
  mem.clear();
  await saveCharacterProgress(H, emptyCharacterProgress());
  await M.coins.saveCoins(H, 55);
  M.khan.saveKhanGrowth(H, { ...M.khan.emptyKhanGrowth(), feathers: 5 });
  await settle();
  await prepareSave(H);
  const b = JSON.parse(await exportSave(H));
  ok(typeof b.data[K] === "string" && b.data["dodgebullets:coins:u3:"] === "55" && b.schema === SAVE_SCHEMA, `백업에 칸 성장 · coins:u3 · 판(${b.schema}) 이 들어간다`);
  const newer = JSON.stringify({ ...b, schema: SAVE_SCHEMA + 1 });
  const r = await importSave(H, newer);
  ok(!r.ok, `앱보다 새 판 백업은 거절 — ${r.ok ? "받아들였다" : r.reason}`);
}

// ── 3. 키 등록 ──
{
  const registered = [...M.keys.SAVE_KEY_PREFIXES, ...M.keys.DEVICE_KEY_PREFIXES, ...M.keys.SYSTEM_KEY_PREFIXES];
  const files = [];
  const walk = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (/\.(ts|tsx)$/.test(f)) files.push(p); } };
  walk(join(root, "src"));
  const missing = new Set();
  for (const f of files) {
    const text = readFileSync(f, "utf8");
    for (const m of text.matchAll(/dodgebullets:([A-Za-z0-9:_-]*)\$\{/g)) {
      const prefix = `dodgebullets:${m[1]}`;
      if (!registered.includes(prefix)) missing.add(`${prefix} (${f.slice(root.length + 1).replace(/\\/g, "/")})`);
    }
  }
  ok(missing.size === 0, `src 의 유저 키 틀이 모두 save/keys 에 등록돼 있다${missing.size ? ` — 빠짐: ${[...missing].join(", ")}` : ""}`);
}

// ── 4. 출시 ID ──
{
  const file = join(FIXTURES, "shipped-ids.json");
  let shipped = {};
  try { shipped = JSON.parse(readFileSync(file, "utf8")); } catch { /* 처음 */ }
  const gone = [];
  const reused = [];
  for (const [cat, ids] of Object.entries(IDS)) {
    const retired = M.retired.RETIRED_IDS[cat] ?? {};
    for (const id of shipped[cat] ?? []) if (!ids.includes(id) && !(id in retired)) gone.push(`${cat}:${id}`);
    for (const id of ids) if (id in retired) reused.push(`${cat}:${id}`);
    for (const [id, to] of Object.entries(retired)) if (to !== null && !ids.includes(to)) gone.push(`${cat}:${id}→${to}(대체 ID 가 지금 없다)`);
  }
  ok(gone.length === 0, `출시한 ID 가 매핑 없이 사라지지 않았다${gone.length ? ` — ${gone.join(", ")} → save/retiredIds.ts 에 적고 단계를 붙인다` : ""}`);
  ok(reused.length === 0, `은퇴 ID 를 다시 쓰지 않는다${reused.length ? ` — ${reused.join(", ")}` : ""}`);
  const added = Object.fromEntries(Object.entries(IDS).map(([cat, ids]) => [cat, ids.filter((id) => !(shipped[cat] ?? []).includes(id))]).filter(([, a]) => a.length));
  if (UPDATE_IDS || Object.keys(shipped).length === 0) {
    const merged = Object.fromEntries(Object.keys(IDS).map((cat) => [cat, [...new Set([...(shipped[cat] ?? []), ...IDS[cat]])].sort()]));
    writeFileSync(file, JSON.stringify(merged, null, 1) + "\n");
    console.log(`shipped-ids.json 갱신 — 새 ID ${Object.values(added).flat().length}개`);
  } else if (Object.keys(added).length) {
    console.log(`알림: 출시 목록에 없는 새 ID ${Object.values(added).flat().length}개 — 출시할 때 --update-ids (${Object.entries(added).map(([c, a]) => `${c} ${a.length}`).join(", ")})`);
  }
}

// ── 5. 진짜 단계표 ──
{
  let threw = null;
  try { assertMigrationTable(); } catch (e) { threw = e; }
  ok(!threw, `src/save/migrations 단계표가 1씩 이어진다 — 지금 판 ${SAVE_SCHEMA}`);
  ok(SAVE_KEYS.length === new Set(SAVE_KEYS.map((k) => k.prefix)).size, "저장 키 앞부분이 겹치지 않는다");
}

// ── 6. 판 2 — 장비 합성 등급 9칸 → 6칸(R ~ UUR) ──
{
  const { regradeGearV2 } = M.migrations;
  const G = M.gear;
  ok(G.GEAR_TIERS.join(",") === "N,R,SSR,GSR,GSSSR,GSSSSR" && G.GEAR_TIERS.map(G.gearTierLabel).join(",") === "R,SR,SSR,SSSR,UR,UUR", `장비 등급 여섯 — ${G.GEAR_TIERS.map(G.gearTierLabel).join(" · ")}`);
  ok(G.GEAR_TIERS.map((t) => G.GEAR_TIER_MUL[t]).join(",") === "1,1.2,1.75,2.45,3.3,3.8", "배율은 예전 값 그대로(끝 ×3.8)");
  ok(G.gearCopiesSpent("GSSSSR") === 16, `끝 등급까지 여분 ${G.gearCopiesSpent("GSSSSR")}개(예전 2개 × 8 = 16)`);
  // 옛 등급 → 새 등급 · 돌려받는 여분
  const want = { N: ["N", 0], R: ["R", 0], SR: ["SSR", 0], SSR: ["SSR", 2], UR: ["GSR", 1], GSR: ["GSR", 3], GSSR: ["GSSSR", 1], GSSSR: ["GSSSR", 3], GSSSSR: ["GSSSSR", 0] };
  for (const [old, [to, refund]] of Object.entries(want)) {
    const r = regradeGearV2({ gearTiers: { "sword-helmet": old }, gearCopies: { "sword-helmet": 1 } });
    const mulOk = G.GEAR_TIER_MUL[to] >= G.GEAR_TIER_MUL[old];
    ok(r.gearTiers["sword-helmet"] === to && r.gearCopies["sword-helmet"] === 1 + refund && mulOk, `${old} → ${r.gearTiers["sword-helmet"]}(${G.gearTierLabel(to)}) · 여분 1 → ${r.gearCopies["sword-helmet"]}(+${refund}) · 배율 ${G.GEAR_TIER_MUL[old]} → ${G.GEAR_TIER_MUL[to]}`);
  }
  ok(regradeGearV2({ gearTiers: { "bow-boots": "UR" } }).gearCopies["bow-boots"] === 1, "여분 칸이 없던 저장도 돌려받는다");
  const none = { level: 3 };
  ok(regradeGearV2(none) === none, "장비 등급이 없는 저장은 그대로");
  // 실제 부팅 경로: 판 1 저장 → 판 2 → 정규화
  const fx = JSON.parse(readFileSync(join(FIXTURES, "schema1-progressed.json"), "utf8"));
  const p0 = JSON.parse(fx.data[P]);
  p0.ownedGear = ["sword-helmet", "bow-armor", "staff-boots"];
  p0.gearTiers = { "sword-helmet": "UR", "bow-armor": "GSSR", "staff-boots": "SSR" };
  p0.gearCopies = { "sword-helmet": 2 };
  mem.clear();
  const imp = await importSave(H, JSON.stringify(fx));   // 판 1 백업을 가져온 뒤(판 기록 1), 부팅 전에 진행 저장만 등급 든 것으로 바꾼다 — 백업 체크섬은 건드리지 않는다
  mem.set(P + H, JSON.stringify(p0));
  ok(imp.ok, `판 1 저장(등급 UR · GSSR · SSR) 가져오기${imp.ok ? "" : ` — ${imp.reason}`}`);
  const s2 = await loadAll(H);
  ok(s2.meta?.schema === SAVE_SCHEMA && s2.p.gearTiers["sword-helmet"] === "GSR" && s2.p.gearTiers["bow-armor"] === "GSSSR" && s2.p.gearTiers["staff-boots"] === "SSR",
    `부팅 뒤 등급 ${JSON.stringify(s2.p.gearTiers)}(신화 → SSSR · GSSR → UR · 전설 SSR 그대로)`);
  ok(s2.p.gearCopies["sword-helmet"] === 3 && s2.p.gearCopies["bow-armor"] === 1 && s2.p.gearCopies["staff-boots"] === 2, `부팅 뒤 여분 ${JSON.stringify(s2.p.gearCopies)}`);
}

console.log(fails ? `\n${fails} FAIL` : "\nALL PASS");
process.exit(fails ? 1 : 0);
