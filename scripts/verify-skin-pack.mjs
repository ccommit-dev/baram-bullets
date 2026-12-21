#!/usr/bin/env node
/**
 * 스킨 팩 검사 (docs/SKIN_PACK.md) — 정적 검사 + 켬/끔 두 번 화면을 돌며 404 가 없는지.
 *
 *   node scripts/verify-skin-pack.mjs                    정적 검사 + 개발 서버(http://localhost:5180, 먼저 띄워 둔다)
 *   node scripts/verify-skin-pack.mjs --pages            정적 검사 + Pages 빌드(/baram-bullets/game/)를 저장소 밖 임시 폴더에 만들어 직접 띄워서
 *   node scripts/verify-skin-pack.mjs --static           정적 검사만
 *   BASE=http://localhost:5173/ node scripts/verify-skin-pack.mjs      다른 개발 서버
 *   --pack <id>   끔 + 그 팩을 켠 상태로 검사. 없으면 끔 + 기본(저장값 없는 첫 실행 = 레트로 팩) + 설정에서 끔으로 바꾸기
 *   SHOTS=<폴더>  화면 사진(사냥터 · 성문 방어 · 비트 × 켬/끔)
 *
 * 정적: index.json ↔ 폴더, manifest 형식(format · id · 상대 경로 · layout 필드), 적힌 파일이 다 있는가, 대응표 id 가 게임에 있는 id 인가.
 * 화면(끔 · 켬 각각): 사냥터 → 성문 방어(전투 들어가기) → 비트 수련(곡 시작). 같은 출처 요청 중 400 이상 = 실패, 페이지 오류 = 실패.
 *   끔: skinpacks/ 로 가는 요청이 하나도 없다(팩을 안 받는다).
 *   켬: 주인공 · 동료 · 몬스터 · 바닥 그림을 팩에서 받았다, CSS 이펙트 url() 이 팩으로 바뀌었다, 칸 배치가 다른 시트를 다시 짰다.
 */
import { spawnSync } from "node:child_process";
import { createReadStream, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const PUB = join(ROOT, "public");
const args = process.argv.slice(2);
const PAGES = args.includes("--pages"), STATIC_ONLY = args.includes("--static");
const SHOTS = process.env.SHOTS;
let fails = 0;
const ok = (name, pass, detail = "") => { console.log(`${pass ? "PASS" : "FAIL"} ${name}${detail ? ` — ${detail}` : ""}`); if (!pass) fails += 1; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ───────────── 정적 ─────────────
const safeRel = (p) => typeof p === "string" && p.length > 0 && !/^[a-z]+:|^\/|\\|(^|\/)\.\.(\/|$)/i.test(p);
const layoutSrc = readFileSync(join(ROOT, "src/titans/animLayout.ts"), "utf8");
const setOf = (name) => JSON.parse(layoutSrc.match(new RegExp(`${name}: readonly string\\[\\] = (\\[[^\\]]*\\])`))[1]);
const GAME_IDS = {
  allies: new Set(setOf("ALLY_ANIM_SET")),
  monsters: new Set(readdirSync(join(PUB, "titans/anim/monsters")).map((f) => f.replace(/\.webp$/, ""))),
  bosses: new Set(readdirSync(join(PUB, "titans/anim/monsters-hd")).map((f) => f.replace(/\.webp$/, ""))),
  effects: new Set(readdirSync(join(PUB, "titans/fx")).filter((f) => f.endsWith(".webp")).map((f) => f.replace(/\.webp$/, ""))),
  tiles: new Set(readdirSync(join(PUB, "titans/backgrounds")).filter((f) => f.endsWith(".webp")).map((f) => f.replace(/\.webp$/, ""))),
  hero: new Set(["portrait", ...readdirSync(join(PUB, "titans/anim/hero")).map((f) => f.replace(/^hero-/, "").replace(/\.webp$/, ""))]),
};
// 주인공 키는 파일 이름 그대로 또는 줄인 꼴(attack-bow-frost → attack-bow → attack) — 줄인 꼴도 받는다
for (const r of ["", "ride-"]) for (const m of ["idle", "walk", "guard"]) for (const w of ["spear", "bow", "staff"]) GAME_IDS.hero.add(`${r}${m}-${w}`);   // 직업 시트(skinHeroKind)
// 스킨 캐릭터도 무기마다 대기 · 걷기 · 탄 시트를 부른다(2026-12-09 무기 바꿔 들기 — src/titans/anim.ts skinWeapon). 아래 BASE_LOOK 줄이 새 6종으로 넓힌다
for (const k of [...GAME_IDS.hero]) { const m = /^((?:ride-)?(?:idle|walk|guard))-([a-z]+)$/.exec(k); if (m && !["spear", "bow", "staff"].includes(m[2])) for (const w of ["spear", "bow", "staff"]) GAME_IDS.hero.add(`${m[1]}-${w}-${m[2]}`); }
// 팩에만 그림이 있는 캐릭터(2026-12-09 새 6종) — 기본 그림 없이 팩을 끄면 기존 스킨을 빌려 입는다(src/titans/anim.ts BASE_LOOK). 빌려 입는 스킨의 이름표를 그 id 로도 허용
{ const src = readFileSync("src/titans/anim.ts", "utf8"), body = /const BASE_LOOK[^{]*\{([^}]*)\}/.exec(src)?.[1] ?? "";
  for (const [, id, look] of body.matchAll(/(\w+):\s*"(\w+)"/g)) for (const k of [...GAME_IDS.hero]) if (k.endsWith(`-${look}`)) GAME_IDS.hero.add(k.slice(0, -look.length) + id); }
for (const k of [...GAME_IDS.hero]) { const p = k.split("-"); for (let n = 1; n < p.length; n += 1) GAME_IDS.hero.add(p.slice(0, n).join("-")); }

const checkLayout = (l, where, errs) => {
  if (l === undefined) return;
  const pair = (v) => Array.isArray(v) && v.length === 2 && v.every((x) => typeof x === "number" && Number.isFinite(x));
  if (!pair(l.cell) || l.cell[0] <= 0 || l.cell[1] <= 0) errs.push(`${where}.cell`);
  if (!pair(l.feet)) errs.push(`${where}.feet`);
  if (l.hand !== undefined && !pair(l.hand)) errs.push(`${where}.hand`);
  if (!l.actions && !l.frames) errs.push(`${where}: actions 나 frames`);
  for (const [k, a] of Object.entries(l.actions ?? {})) if (!(a && a.row >= 0 && a.frames >= 1)) errs.push(`${where}.actions.${k}`);
};

const indexPath = join(PUB, "skinpacks/index.json");
ok("public/skinpacks/index.json 이 있다", existsSync(indexPath));
const index = existsSync(indexPath) ? JSON.parse(readFileSync(indexPath, "utf8")) : { packs: [] };
const folders = readdirSync(join(PUB, "skinpacks"), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();
ok("index.json 의 팩과 폴더가 같다", JSON.stringify((index.packs ?? []).map((p) => p.id).sort()) === JSON.stringify(folders), `index ${(index.packs ?? []).map((p) => p.id)} · 폴더 ${folders}`);
const packs = [];
for (const id of folders) {
  const dir = join(PUB, "skinpacks", id), errs = [], missing = [], unknown = [];
  let m = null;
  try { m = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8")); } catch (e) { errs.push(`manifest.json: ${String(e).slice(0, 80)}`); }
  if (m) {
    if (m.format !== 1) errs.push("format 은 1");
    if (m.id !== id) errs.push(`id(${m.id}) ≠ 폴더(${id})`);
    for (const [k, l] of Object.entries(m.layouts ?? {})) { if (!["hero", "ally", "monster", "boss", "effect"].includes(k)) errs.push(`layouts.${k}: 모르는 분류`); checkLayout(l, `layouts.${k}`, errs); }
    for (const cat of Object.keys(GAME_IDS)) {
      for (const [eid, v] of Object.entries(m[cat] ?? {})) {
        const src = typeof v === "string" ? v : v?.src;
        if (!safeRel(src)) { errs.push(`${cat}.${eid}: src`); continue; }
        if (typeof v === "object") checkLayout(v.layout, `${cat}.${eid}.layout`, errs);
        if (!existsSync(join(dir, src))) missing.push(`${cat}.${eid} → ${src}`);
        if (!GAME_IDS[cat].has(eid)) unknown.push(`${cat}.${eid}`);
      }
    }
    for (const [gp, src] of Object.entries(m.files ?? {})) {
      if (!safeRel(gp) || !safeRel(src)) { errs.push(`files.${gp}`); continue; }
      if (!existsSync(join(dir, src))) missing.push(`files.${gp} → ${src}`);
      if (!existsSync(join(PUB, gp)) && !/^titans\/gear\/(icon\/)?\w+-g[0-5]\.png$/.test(gp) /* 무기 등급 — 팩에만 있는 경로 */
        && !((gp.match(/^titans\/anim\/allies\/portrait\/([\w-]+)\.webp$/)?.[1] ?? "") in (m.allies ?? {})) /* 동료 초상(2026-12-10) — 팩에만 있는 경로, 같은 팩 allies 에 있는 id 만 */) unknown.push(`files.${gp}(게임에 없는 경로)`);
    }
  }
  ok(`팩 ${id}: manifest 형식`, errs.length === 0, errs.join(" · "));
  ok(`팩 ${id}: 적힌 파일이 다 있다`, missing.length === 0, missing.join(" · "));
  ok(`팩 ${id}: 대응표 id 가 게임에 있는 id 다(없는 id 는 쓰이지 않는다)`, unknown.length === 0, unknown.join(" · "));
  const kb = (function size(d) { return readdirSync(d, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? size(join(d, e.name)) : statSync(join(d, e.name)).size), 0); })(dir) / 1024;
  console.log(`     ${id}: ${Math.round(kb)}KB`);
  if (m) packs.push({ id, manifest: m });
}
if (STATIC_ONLY) { console.log(fails ? `\n${fails} FAIL` : "\nALL PASS"); process.exit(fails ? 1 : 0); }
const PACK_ARG = args.includes("--pack") ? args[args.indexOf("--pack") + 1] : null;
const DEFAULT_ID = readFileSync(join(ROOT, "src/skin/skinPack.ts"), "utf8").match(/DEFAULT_SKIN_PACK = "([^"]+)"/)?.[1];
const pack = packs.find((p) => p.id === (PACK_ARG ?? DEFAULT_ID));
if (!pack) { ok("화면 검사에 쓸 팩이 있다", false); process.exit(1); }

// ───────────── 서버 ─────────────
let BASE = process.env.BASE ?? "http://localhost:5180/";
let server = null, buildDir = null;
if (PAGES) {
  buildDir = join(tmpdir(), "baram-skin-verify", `pages-${process.pid}`);
  rmSync(buildDir, { recursive: true, force: true }); mkdirSync(buildDir, { recursive: true });
  console.log(`Pages 빌드 → ${buildDir}`);
  const b = spawnSync(process.execPath, ["node_modules/vite/bin/vite.js", "build", "--outDir", buildDir, "--emptyOutDir", "--logLevel", "warn"], { cwd: ROOT, stdio: "inherit", env: { ...process.env, GITHUB_PAGES: "true", VITE_QA_BUILD: "true" } });
  if (b.status !== 0) { ok("Pages 빌드", false); process.exit(1); }
  const PREFIX = "/baram-bullets/game/";
  const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".svg": "image/svg+xml", ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json" };
  server = createServer((req, res) => {
    const u = decodeURIComponent((req.url ?? "/").split("?")[0]);
    if (!u.startsWith(PREFIX)) { res.writeHead(404); res.end(); return; }
    let f = join(buildDir, u.slice(PREFIX.length) || "index.html");
    if (!f.startsWith(buildDir)) { res.writeHead(403); res.end(); return; }
    if (existsSync(f) && statSync(f).isDirectory()) f = join(f, "index.html");
    if (!existsSync(f)) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "content-type": TYPES[extname(f)] ?? "application/octet-stream" });
    createReadStream(f).pipe(res);
  });
  await new Promise((r) => server.listen(5181, "127.0.0.1", r));
  BASE = `http://127.0.0.1:5181${PREFIX}`;
}
if (!BASE.endsWith("/")) BASE += "/";
const ORIGIN = new URL(BASE).origin;
// Pages 빌드는 localStorage 키에 접두가 붙는다(src/ui/storageScope.ts) — 앱이 뜨기 전에 심을 때는 직접 붙인다
const KP = PAGES ? "baram-bullets/" : "";

// ───────────── 화면 ─────────────
const { launchBrowser } = await import("./launch-browser.mjs");
const browser = await launchBrowser({ args: ["--no-sandbox", "--autoplay-policy=no-user-gesture-required"] });
const H = "mock-local-dev", today = new Date().toLocaleDateString("sv-SE");

async function run(mode) {
  // on: 팩을 심어 켬 · default: 스킨 값을 안 심음(첫 실행 → 기본 팩이어야) · off: 끔을 심음
  const on = mode === "on" || mode === "default";
  const page = await browser.newPage();
  const bad = new Set(), skinReq = new Set(), errors = [], logs = [];
  page.on("pageerror", (e) => errors.push(String(e).slice(0, 200)));
  page.on("console", (m) => logs.push(m.text()));
  page.on("response", (r) => { const u = r.url(); if (!u.startsWith(ORIGIN)) return; if (r.status() >= 400 && !u.endsWith("/favicon.ico") /* 브라우저가 스스로 찾는 아이콘(favicon.png 쪽에서) — 게임 요청 아님 */) bad.add(`${r.status()} ${u.replace(ORIGIN, "")}`); if (u.includes("/skinpacks/") && !u.includes("import") /* 개발 서버가 번들에 넣은 기본 팩 manifest 를 모듈로 주는 요청 — 그림 아님 */) skinReq.add(u.replace(ORIGIN, "")); });
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  page.setDefaultNavigationTimeout(120000); page.setDefaultTimeout(60000);
  await page.goto(`${BASE}favicon.png`, { waitUntil: "domcontentloaded" });
  const now = Date.now();
  const seed = {
    [`dodgebullets:progression:v1:${H}`]: JSON.stringify({ version: 5, unitRev: 1, level: 30, redGems: 500, sharedCoins: 50000, skillPoints: 0, beatSpMigrated: 40, titanBestStage: 40, dodgeBestStage: 4, pioneeredArea: 5, idleClaimedAt: now, updatedAt: now, onboardingStep: 4, sessionCount: 9, partyIds: ["mia", "leon"], partyCap: 4, beatSkills: { kick: 5, hat: 5, snare: 5, fire: 5, throat: 5 }, claimedRewards: ["dodge-tutorial", "welcome-gift", "surprise-gift"], routineClaimedDate: today, discoverySeeded: true, discovered: ["monster:slime", "ally:mia", "ally:leon"] }),
    [`dodgebullets:titans:${H}`]: JSON.stringify({ gold: 40000, stage: 3, bestStage: 40, heroes: { mia: 10, leon: 10 }, lastActiveAt: now }),
    [`dodgebullets:attendance:v1:${H}`]: JSON.stringify({ lastClaimDate: today, totalDays: 3, consecutiveDays: 3 }),
    [`dodgebullets:beatRpg:${H}`]: JSON.stringify({ sp: 40, skills: { kick: 5, hat: 5, snare: 5, fire: 5, throat: 5 }, records: {}, grades: {} }),
    "dodge-bullets:soundEnabled": "0", "dodgebullets:test-phase": "0", "dodgebullets:beat:calibrationMs": "0", "dodgebullets:guide-seen:v1": "1", "dodgebullets:prologue-seen:v1": "1", "dodgebullets:inapp-fs-hint": "1",
  };
  if (mode !== "default") seed["dodgebullets:skin-pack-default"] = "1";   // 기본 팩 옮기기를 이미 한 기기로(끔 · 고른 팩을 지킨다)
  if (mode === "off") seed["dodgebullets:skin-pack"] = "off";
  if (mode === "on") { seed["dodgebullets:skin-pack"] = pack.id; seed["dodgebullets:skin-pack-manifest"] = readFileSync(join(PUB, "skinpacks", pack.id, "manifest.json"), "utf8"); }
  await page.evaluate((s, kp) => { localStorage.clear(); for (const [k, v] of Object.entries(s)) localStorage.setItem(kp + k, v); }, seed, KP);
  await page.goto(BASE, { waitUntil: "load" });
  await sleep(1500);
  const dismiss = () => page.evaluate(() => {
    for (let k = 0; k < 6; k += 1) {
      const c = document.querySelector(".idle-claim, .rebalance-modal"); if (c) { c.click(); continue; }
      const b = [...document.querySelectorAll("button")].filter((x) => !x.closest(".titans-bottom-nav, .hub-sheet, .nav-popup-grid, .settings-menu")).find((x) => /^(닫기|확인|나중에|수령|받기)$/.test(x.textContent.trim()));
      if (!b) break; b.click();
    }
  });
  const clickText = (sel, re) => page.evaluate(({ sel, src }) => { const el = [...document.querySelectorAll(sel)].find((b) => new RegExp(src).test(b.textContent)); el?.click(); return !!el; }, { sel, src: re.source });
  const shot = async (name) => { if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, `${name}-${mode === "on" ? pack.id : mode}${PAGES ? "-pages" : ""}.png`) }); } };
  await dismiss(); await sleep(300); await dismiss();

  // 1) 사냥터 — 첫 화면. 몇 초 싸우게 둔다(이펙트 · 몬스터)
  const hunt = await page.waitForSelector(".titans-field", { timeout: 20000 }).then(() => true, () => false);
  await sleep(6000);
  await shot("hunt");
  const huntRes = await page.evaluate(() => ({ field: !!document.querySelector(".titans-field"), monsters: document.querySelectorAll(".titans-field [data-art], .titans-field .monster, .titans-field [class*='monster']").length }));
  ok(`[${mode}] 사냥터가 뜬다`, hunt && huntRes.field, JSON.stringify(huntRes));
  // 설정 줄 — 끔이면 "끔", 켬이면 팩 이름
  await page.evaluate(() => document.querySelector(".settings-gear")?.closest("button")?.click()); await sleep(500);
  await clickText("[role=menuitem], .settings-menu button, button", /더 보기/); await sleep(400);
  const skinRow = await page.evaluate(() => document.querySelector(".settings-skin-pack")?.textContent ?? "");
  await shot("settings");
  ok(`[${mode}] 설정에 스킨 팩 줄이 있고 상태가 맞다`, skinRow.includes(on ? pack.manifest.name : "끔"), skinRow);
  await page.keyboard.press("Escape"); await page.evaluate(() => document.querySelector(".settings-gear")?.closest("button")?.click()); await sleep(400);

  // 2) 성문 방어 — 모험 → 성문 방어 → 스테이지 → 전투
  await clickText(".titans-bottom-nav button", /모험/); await sleep(800);
  const gate = await clickText(".nav-popup-grid button, .hub-cards > button, .hub-card", /성문 방어/); await sleep(1800);
  await clickText("button", /스테이지/); await sleep(1800);
  await page.evaluate(() => { const c = document.querySelector("canvas"); if (!c) return; const r = c.getBoundingClientRect(); c.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, clientX: r.x + r.width / 2, clientY: r.y + r.height * 0.8, pointerId: 1, pointerType: "touch" })); });
  await sleep(5000);
  await shot("gate");
  const gateRes = await page.evaluate(() => ({ canvas: !!document.querySelector("canvas"), text: document.body.innerText.replace(/\s+/g, " ").slice(0, 80) }));
  ok(`[${mode}] 성문 방어 전투에 들어간다`, gate && gateRes.canvas, JSON.stringify(gateRes));

  // 3) 비트 수련 — 처음 화면으로 돌아와 모험 → 비트 수련 → 곡 시작
  await page.goto(BASE, { waitUntil: "load" }); await sleep(1500); await dismiss(); await sleep(300);
  await clickText(".titans-bottom-nav button", /모험/); await sleep(800);
  const beatOpen = await clickText(".nav-popup-grid button, .hub-cards > button, .hub-card", /비트 수련/);
  // 곡 목록은 나중에 받는 조각이라 새로 띄운 서버 · 바쁜 PC 에서는 1.8초를 넘긴다 — 뜰 때까지 기다린다(판정은 그대로)
  await page.waitForSelector(".schedule-card", { timeout: 40000 }).catch(() => {}); await sleep(500);
  await clickText("button", /^확인$/); await sleep(400);
  await page.evaluate(() => document.querySelector(".schedule-card")?.click()); await new Promise((r) => setTimeout(r, 300)); await page.evaluate(() => document.querySelector(".perk-pick-card")?.click());   // 출격 강화 3택(2026-12-07) await sleep(600);
  for (let k = 0; k < 5 && !(await page.$(".beat-command-track, .beat-monster-wrap")); k += 1) { await clickText("button", /시작/); await sleep(900); }
  const beat = await page.waitForSelector(".beat-command-track, .beat-monster-wrap", { timeout: 15000 }).then(() => true, () => false);
  await sleep(1500);   // 입력이 없으면 몇 초 뒤 비트 아웃 — 그 전에 찍는다
  await shot("beat");
  ok(`[${mode}] 비트 수련 곡이 시작된다`, beatOpen && beat);

  // 공통
  ok(`[${mode}] 같은 출처 요청에 404 · 오류 응답이 없다`, bad.size === 0, [...bad].slice(0, 10).join(" · "));
  ok(`[${mode}] 페이지 오류가 없다`, errors.length === 0, errors.slice(0, 3).join(" | "));
  if (!on) ok(`[${mode}] 스킨 팩 파일을 받지 않는다`, skinReq.size === 0, [...skinReq].slice(0, 5).join(" · "));
  else {
    const dir = `/skinpacks/${pack.id}/`;
    const got = (part) => [...skinReq].some((u) => u.includes(dir + part));
    const m = pack.manifest, want = [];
    const srcOf = (v) => (typeof v === "string" ? v : v.src);
    for (const [cat, ids] of [["hero", ["idle"]], ["allies", ["mia", "leon"]], ["tiles", ["ground-meadow"]]]) for (const id of ids) if (m[cat]?.[id]) want.push(srcOf(m[cat][id]));
    const missing = want.filter((s) => !got(s));
    // 몬스터는 어느 종이 나오는지 스테이지마다 달라 — 팩이 대주는 몬스터 중 하나라도 받았으면 된다
    const monSrcs = Object.values(m.monsters ?? {}).map(srcOf);
    if (monSrcs.length && !monSrcs.some((s) => got(s))) missing.push("monsters/*");
    ok(`[${mode}] ${pack.id}: 주인공 · 동료 · 바닥 · 몬스터 그림을 팩에서 받았다`, missing.length === 0 && want.length >= 3, `안 받음: ${missing.join(", ") || "-"} · 받은 수 ${skinReq.size}`);
    const cssHit = await page.evaluate((d) => {
      for (const s of Array.from(document.styleSheets)) { let rules; try { rules = s.cssRules; } catch { continue; }
        const walk = (rs) => { for (const r of Array.from(rs)) { if (r.style && r.style.cssText.includes(d + "fx/")) return true; if (r.cssRules && walk(r.cssRules)) return true; } return false; };
        if (walk(rules)) return true; }
      return false;
    }, dir);
    ok(`[${mode}] CSS 이펙트 url() 이 팩 그림으로 바뀌었다`, cssHit);
    const repackWant = Object.values(m.monsters ?? {}).concat(Object.values(m.allies ?? {}), Object.values(m.hero ?? {})).some((v) => typeof v === "object" && v.layout);
    if (repackWant) ok(`[${mode}] 칸 배치가 다른 시트를 게임 배치로 다시 짰다(실패 없음)`, logs.some((l) => /다시 짰어요/.test(l)) && !logs.some((l) => /다시 짜기 실패/.test(l)), logs.filter((l) => /skin-pack/.test(l)).join(" | ").slice(0, 200));
  }
  if (mode === "default") {
    // 설정에서 끔으로 — 누를 때마다 다음 팩(다시 불러옴). 끔이 될 때까지, 그 뒤 다시 불러와도 끔이 남는다
    // 다시 불러온 직후엔 첫 그리기가 팩 준비 뒤라 늦다 — 톱니가 뜰 때까지 기다리고, 메뉴 · 더 보기가 안 열렸으면 다시 연다
    const row = async () => {
      await page.waitForSelector(".settings-gear", { timeout: 60000 }).catch(() => {});
      for (let k = 0; k < 4; k += 1) {
        const t = await page.evaluate(() => document.querySelector(".settings-skin-pack")?.textContent ?? null);
        if (t !== null) return t;
        const open = await page.evaluate(() => !!document.querySelector(".settings-more"));
        if (!open) await page.evaluate(() => document.querySelector(".settings-gear")?.closest("button")?.click());
        else await page.evaluate(() => document.querySelector(".settings-more")?.click());
        await sleep(600);
      }
      return "";
    };
    await page.goto(BASE, { waitUntil: "load" }); await sleep(1500); await dismiss();
    let text = await row(), steps = 0;
    while (!text.includes("끔") && steps < packs.length + 1) {
      steps += 1;
      await Promise.all([page.waitForNavigation({ waitUntil: "load" }).catch(() => {}), page.evaluate(() => document.querySelector(".settings-skin-pack")?.click())]);
      await sleep(1500); await dismiss(); text = await row();
    }
    skinReq.clear();
    await page.goto(BASE, { waitUntil: "load" }); await sleep(3000); await dismiss();
    const after = await row();
    await shot("hunt-after-off");
    ok("[default] 설정에서 끔으로 바꾸면 다시 불러와도 끔이 남는다(기본 팩으로 안 돌아감)", text.includes("끔") && after.includes("끔"), `누름 ${steps} · ${after}`);
    ok("[default] 끔으로 바꾼 뒤엔 스킨 팩 파일을 받지 않는다", skinReq.size === 0, [...skinReq].slice(0, 5).join(" · "));
  }
  await page.close();
}

try {
  await run("off");
  await run(PACK_ARG ? "on" : "default");
} finally {
  await browser.close();
  if (server) server.close();
  if (buildDir) rmSync(buildDir, { recursive: true, force: true });
}
console.log(fails ? `\n${fails} FAIL` : "\nALL PASS");
process.exit(fails ? 1 : 0);
