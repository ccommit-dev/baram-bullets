/**
 * Play 게임즈 저장 검사 (2026-12-21) — 실제 소스(save/playCloud · game/backup)를 가짜 Play 게임즈 서버로 돌린다. 브라우저 없이 노드에서.
 *   node scripts/verify-play-cloud.mjs
 *
 * 보는 것
 *   1. 새 기기(빈 저장)가 클라우드 진행을 덮어쓰지 않는다 — 고르기 전에는 한 번도 올리지 않는다
 *   2. 클라우드가 비면 첫 연결에 올린다 · 다른 기기가 그사이 쓰면 올리지 않고 고르기로 돌아간다
 *   3. 계정이 바뀌면 옛 계정 연결을 쓰지 않는다 · 모든 읽기 · 쓰기에 expectedPlayerId
 *   4. 막 쓴 뒤 목록이 늦게 따라와도 남이 쓴 것으로 보지 않는다(내용 시각 + 체크섬)
 *   5. 앱보다 새 판 클라우드는 불러오지 않고, "이 기기 진행으로 저장"으로도 덮지 않는다
 *   6. 안드로이드 앱이 아니거나 프로젝트 ID 가 없으면 플러그인을 부르지 않는다
 *   7. PLAY_GAMES_PROJECT_ID 와 안드로이드 리소스(games-ids.xml · 매니페스트 APP_ID)가 같이 움직인다
 */
import { build } from "esbuild";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const root = process.cwd().replace(/\\/g, "/");
const dir = mkdtempSync(join(tmpdir(), "play-cloud-"));
writeFileSync(join(dir, "fake-toss.js"), `
export const IAP = undefined;
export const Storage = undefined;
export const GoogleAdMob = undefined;
`);
writeFileSync(join(dir, "fake-empty.js"), "export default {}; export const Preferences = undefined;");
writeFileSync(join(dir, "fake-pg.js"), "globalThis.__pgImports = (globalThis.__pgImports ?? 0) + 1; export const PlayGames = new Proxy({}, { get: (_, k) => k === \"then\" ? (_res, rej) => rej(new Error(\"\\\"PlayGames.then()\\\" is not implemented on android\")) : globalThis.__pg?.[k] });");
writeFileSync(join(dir, "fake-app.js"), "export const App = { addListener: async (ev, fn) => { (globalThis.__appListeners ??= {})[ev] = fn; return { remove() {} }; } };");

const SRC = join(root, "src/save/playCloud.ts");
const source = readFileSync(SRC, "utf8");
const idMatch = source.match(/export const PLAY_GAMES_PROJECT_ID = "([^"]*)";/);

async function load(projectId) {
  const entry = join(dir, `entry-${projectId || "none"}.ts`);
  writeFileSync(entry, [
    `export * as cloud from "${root}/src/save/playCloud";`,
    `export * as backup from "${root}/src/game/backup";`,
    `export * as migrations from "${root}/src/save/migrations";`,
  ].join("\n"));
  const out = join(dir, `bundle-${projectId || "none"}.mjs`);
  await build({
    entryPoints: [entry], bundle: true, format: "esm", outfile: out, platform: "node", logLevel: "error",
    define: { "import.meta.env.BASE_URL": '"/"', "import.meta.env.DEV": "false", "import.meta.env.PROD": "true", "import.meta.env.VITE_QA_BUILD": "undefined" },
    plugins: [{ name: "fakes", setup(b) {
      b.onResolve({ filter: /^@apps-in-toss\/web-framework$/ }, () => ({ path: join(dir, "fake-toss.js") }));
      b.onResolve({ filter: /^@capacitor\/preferences$/ }, () => ({ path: join(dir, "fake-empty.js") }));
      b.onResolve({ filter: /^@idleflowgames\/capacitor-play-games$/ }, () => ({ path: join(dir, "fake-pg.js") }));
      b.onResolve({ filter: /^@capacitor\/app$/ }, () => ({ path: join(dir, "fake-app.js") }));
      // 시험할 때만 프로젝트 ID 를 넣는다 — 소스 값은 7 에서 따로 본다
      b.onLoad({ filter: /save[\\/]playCloud\.ts$/ }, () => ({
        contents: source.replace(/export const PLAY_GAMES_PROJECT_ID = "[^"]*";/, `export const PLAY_GAMES_PROJECT_ID = ${JSON.stringify(projectId)};`),
        loader: "ts",
      }));
    } }],
  });
  return import(pathToFileURL(out).href);
}

// ── 브라우저 흉내 ──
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
globalThis.Capacitor = { getPlatform: () => "android" };

let fails = 0;
const ok = (cond, label) => { console.log(`${cond ? "PASS" : "FAIL"} ${label}`); if (!cond) fails += 1; };

/** 가짜 Play 게임즈 — 계정마다 칸 하나(main). modifiedAt 은 쓸 때마다 오른다 */
function fakeServer() {
  const srv = {
    clock: 1_000_000, signedIn: true, player: { playerId: "P-A", displayName: "초원A" },
    slots: new Map(), writes: 0, listLag: 0, badExpected: 0,
    seed(playerId, data, progressValue) { srv.clock += 1000; srv.slots.set(playerId, { data, modifiedAt: srv.clock, progressValue }); },
  };
  const guard = (opts) => { if (opts?.expectedPlayerId && opts.expectedPlayerId !== srv.player.playerId) { srv.badExpected += 1; throw new Error("player changed"); } };
  globalThis.__pg = {
    initialize: async () => {},
    signIn: async () => (srv.signedIn ? { signedIn: true, player: srv.player } : { signedIn: false, reason: "not_authenticated" }),
    getPlayer: async () => srv.player,
    addListener: async () => ({ remove() {} }),
    listSnapshots: async (opts) => {
      guard(opts);
      if (!opts?.expectedPlayerId) srv.badExpected += 1;
      const s = srv.slots.get(srv.player.playerId);
      if (!s) return { snapshots: [] };
      // 막 쓴 뒤 목록이 한 번 늦게 따라오는 경우 — 옛 modifiedAt 을 돌려준다
      if (srv.listLag > 0 && s.prevModifiedAt) { srv.listLag -= 1; return { snapshots: [{ name: "main", description: "", modifiedAt: s.prevModifiedAt, progressValue: s.progressValue }] }; }
      return { snapshots: [{ name: "main", description: "", modifiedAt: s.modifiedAt, progressValue: s.progressValue }] };
    },
    loadSnapshot: async (opts) => {
      guard(opts);
      if (!opts?.expectedPlayerId) srv.badExpected += 1;
      const s = srv.slots.get(srv.player.playerId);
      return { snapshot: s ? { name: "main", description: "", modifiedAt: s.modifiedAt, data: s.data, progressValue: s.progressValue } : null };
    },
    saveSnapshot: async (opts) => {
      guard(opts);
      srv.writes += 1;
      srv.clock += 1000;
      const prev = srv.slots.get(srv.player.playerId);
      srv.slots.set(srv.player.playerId, { data: opts.data, modifiedAt: srv.clock, progressValue: opts.progressValue, prevModifiedAt: prev?.modifiedAt });
    },
  };
  return srv;
}

const T = "dodgebullets:titans:";
const P = "dodgebullets:progression:v1:";
/** 다른 기기의 진행을 백업 글로 만든다 — 그 기기의 저장소를 잠깐 흉내 낸다 */
async function otherDeviceSave(M, stage, gems, schema) {
  const keep = new Map(mem);
  mem.clear();
  localStorage.setItem(T + "other", JSON.stringify({ stage, bestStage: stage }));
  localStorage.setItem(P + "other", JSON.stringify({ redGems: gems }));
  if (schema) localStorage.setItem("dodgebullets:save-meta:other", JSON.stringify({ schema }));
  const text = await M.backup.exportSave("other");
  mem.clear();
  for (const [k, v] of keep) mem.set(k, v);
  return text;
}
const H = "dev-1";
const bestStage = () => JSON.parse(localStorage.getItem(T + H) ?? "{}").bestStage ?? 0;

// ── 6. 꺼진 경우 ──
{
  const M = await load("");
  fakeServer();
  globalThis.__pgImports = 0;
  const s = await M.cloud.connectPlayCloud(H, false);
  await M.cloud.startPlayCloud(H);
  ok(s.kind === "off" && !M.cloud.playCloudAvailable() && (globalThis.__pgImports ?? 0) === 0, `프로젝트 ID 가 없으면 꺼짐 · 플러그인을 부르지 않는다 — ${s.kind}, import ${globalThis.__pgImports}`);
}
const M = await load("123456789");
{
  globalThis.Capacitor = { getPlatform: () => "web" };
  ok(!M.cloud.playCloudAvailable() && (await M.cloud.connectPlayCloud(H, false)).kind === "off", "웹 · 토스에서는 꺼짐");
  globalThis.Capacitor = { getPlatform: () => "android" };
}

// ── 1. 새 기기 + 클라우드 진행 ──
{
  mem.clear();
  const srv = fakeServer();
  srv.seed("P-A", await otherDeviceSave(M, 30, 777), 30);
  const before = srv.slots.get("P-A").data;
  localStorage.setItem(T + H, JSON.stringify({ stage: 1, bestStage: 1 }));
  const s = await M.cloud.connectPlayCloud(H, false);
  ok(s.kind === "conflict" && s.cloudStage === 30 && s.localStage === 1, `새 기기는 고르기로 — ${s.kind} 클라우드 ${s.cloudStage} · 이 기기 ${s.localStage}`);
  await M.cloud.uploadPlayCloud(H, { throttle: true });
  await M.cloud.uploadPlayCloud(H);
  ok(srv.writes === 0 && srv.slots.get("P-A").data === before, `고르기 전에는 앱이 뒤로 가도 · 지금 저장을 눌러도 올리지 않는다 — 쓰기 ${srv.writes}`);
  const r = await M.cloud.restorePlayCloud(H);
  ok(r.ok && bestStage() === 30 && JSON.parse(localStorage.getItem(P + H)).redGems === 777, `클라우드 진행 불러오기 — 최고 층 ${bestStage()} · 보석 ${JSON.parse(localStorage.getItem(P + H) ?? "{}").redGems}`);
  const again = await M.cloud.connectPlayCloud(H, false);
  ok(again.kind === "synced" && srv.writes === 0, `불러온 뒤 다시 시작하면 같은 판 — ${again.kind}`);
  const up = await M.cloud.uploadPlayCloud(H);
  ok(up.kind === "synced" && srv.writes === 1, `그 뒤로는 올린다 — 쓰기 ${srv.writes}`);
  ok(srv.badExpected === 0, `모든 읽기 · 쓰기에 지금 계정(expectedPlayerId) — 어긋남 ${srv.badExpected}`);
  ok(localStorage.getItem("dodgebullets:play-cloud:" + H) !== null && !(await M.backup.exportSave(H)).includes("play-cloud"), "연결 기록은 기기에만 · 백업 글에 들어가지 않는다");
}

// ── 2. 빈 클라우드 · 다른 기기가 그사이 씀 ──
{
  mem.clear();
  const srv = fakeServer();
  localStorage.setItem(T + H, JSON.stringify({ stage: 12, bestStage: 12 }));
  const s = await M.cloud.connectPlayCloud(H, false);
  ok(s.kind === "synced" && srv.writes === 1 && srv.slots.get("P-A").progressValue === 12, `빈 클라우드면 첫 연결에 올린다 — ${s.kind}, 쓰기 ${srv.writes}`);
  srv.seed("P-A", await otherDeviceSave(M, 40, 5), 40);   // 다른 기기가 씀
  const after = srv.slots.get("P-A").data;
  const up = await M.cloud.uploadPlayCloud(H);
  ok(up.kind === "conflict" && srv.writes === 1 && srv.slots.get("P-A").data === after, `다른 기기가 쓴 판은 덮지 않는다 — ${up.kind}, 쓰기 ${srv.writes}`);
  const keep = await M.cloud.uploadPlayCloud(H, { force: true });
  ok(keep.kind === "synced" && srv.writes === 2 && srv.slots.get("P-A").progressValue === 12, `"이 기기 진행으로 저장"을 고르면 덮는다 — ${keep.kind}`);
  const t0 = srv.writes;
  await M.cloud.uploadPlayCloud(H, { throttle: true });
  ok(srv.writes === t0, "앱이 뒤로 갈 때 올리기는 1분에 한 번");
}

// ── 3. 계정이 바뀜 ──
{
  const srv = fakeServer();
  mem.clear();
  localStorage.setItem(T + H, JSON.stringify({ stage: 8, bestStage: 8 }));
  await M.cloud.connectPlayCloud(H, false);
  const aData = srv.slots.get("P-A").data;
  srv.player = { playerId: "P-B", displayName: "초원B" };
  srv.seed("P-B", await otherDeviceSave(M, 50, 1), 50);
  const bData = srv.slots.get("P-B").data;
  const s = await M.cloud.connectPlayCloud(H, false);
  await M.cloud.uploadPlayCloud(H);
  ok(s.kind === "conflict" && s.playerName === "초원B" && srv.slots.get("P-B").data === bData && srv.slots.get("P-A").data === aData, `다른 계정 칸은 고르기 전까지 그대로 · 옛 계정 칸도 그대로 — ${s.kind}`);
}

// ── 4. 목록이 늦게 따라옴 ──
{
  mem.clear();
  const srv = fakeServer();
  localStorage.setItem(T + H, JSON.stringify({ stage: 3, bestStage: 3 }));
  await M.cloud.connectPlayCloud(H, false);
  srv.listLag = 1;
  await M.cloud.uploadPlayCloud(H);     // 쓰고 나서 목록이 옛 시각을 준다
  const s = await M.cloud.connectPlayCloud(H, false);
  ok(s.kind === "synced", `막 쓴 내 판을 남이 쓴 것으로 보지 않는다 — ${s.kind}`);
}

// ── 5. 앱보다 새 판 ──
{
  mem.clear();
  const srv = fakeServer();
  const newer = M.migrations.SAVE_SCHEMA + 1;
  srv.seed("P-A", await otherDeviceSave(M, 60, 9, newer), 60);
  const before = srv.slots.get("P-A").data;
  localStorage.setItem(T + H, JSON.stringify({ stage: 2, bestStage: 2 }));
  await M.cloud.connectPlayCloud(H, false);
  const st = M.cloud.cloudStatus();
  const r = await M.cloud.restorePlayCloud(H);
  await M.cloud.uploadPlayCloud(H);
  await M.cloud.uploadPlayCloud(H, { force: true });   // 불러오기가 막히자 "이 기기 진행으로 저장"을 누른 경우
  ok(st.kind === "conflict" && st.cloudNewer === true, `새 판 클라우드는 고르기 창에 업데이트 안내로 — cloudNewer ${st.cloudNewer}`);
  ok(!r.ok && bestStage() === 2 && srv.slots.get("P-A").data === before && srv.writes === 0 && M.cloud.cloudStatus().kind === "conflict", `앱보다 새 판은 불러오지도 덮지도 않는다(강제 저장 포함) — ${r.ok ? "불러옴" : r.reason}, 쓰기 ${srv.writes}`);
}

// ── 7. 프로젝트 ID 와 안드로이드 리소스 ──
{
  const id = idMatch?.[1];
  const res = join(root, "android/app/src/main/res/values/games-ids.xml");
  const manifest = readFileSync(join(root, "android/app/src/main/AndroidManifest.xml"), "utf8");
  const hasMeta = /com\.google\.android\.gms\.games\.APP_ID/.test(manifest);
  const resId = existsSync(res) ? readFileSync(res, "utf8").match(/name="game_services_project_id"[^>]*>([^<]*)</)?.[1] ?? null : null;
  ok(id !== undefined, "save/playCloud.ts 에 PLAY_GAMES_PROJECT_ID 줄이 있다");
  ok(id ? (/^\d+$/.test(id) && resId === id && hasMeta) : (!hasMeta && resId === null),
    id ? `프로젝트 ID ${id} = games-ids.xml ${resId} · 매니페스트 APP_ID ${hasMeta ? "있음" : "없음"}` : `ID 가 비면 안드로이드 쪽도 없다 — games-ids.xml ${resId ?? "없음"} · APP_ID ${hasMeta ? "있음" : "없음"}`);
}

rmSync(dir, { recursive: true, force: true });
console.log(fails ? `\n${fails} FAIL` : "\nALL PASS");
process.exit(fails ? 1 : 0);
