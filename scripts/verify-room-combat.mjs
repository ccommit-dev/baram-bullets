/**
 * 방 전투 (2026-12-30 라이브 점검 18번, titans/topdown/sim ROOM_RULE · progression/stageChallenge ROOM_STAGES) — 멈추면 쏘고, 움직이면 탄막을 피한다
 *   BASE=http://localhost:5173 node scripts/verify-room-combat.mjs [캡처 폴더]
 * ① 시뮬(실제 sim.ts 번들, 브라우저 없이): 방에서 서 있으면 평타가 나가고 스틱을 기울이면 안 나간다 · 방 밖은 움직여도 쏜다
 *    · 탄막(겨눈 줄 세 자리)에 서 있으면 맞고, 옆으로 비켜서면 안 맞는다 · 한 묶음은 한 번만 맞힌다 · 균열은 열십자 다섯 자리
 * ② 화면(새 계정 = 1층 도전): 방 규칙이 켜진다 · 서 있으면 평타 · 스틱을 쥔 동안 평타 0 · 층을 깨면 방 규칙이 꺼지고 그 층을 자동 사냥(움직여도 쏜다)
 * ③ 차원 균열 = 방 전투의 던전 변형(events/riftRoom): 균열 판을 열면 깬 층에서 rift 규칙 · 처치를 센다 · 움직이는 동안 평타 0 · 끝나면 처치 등급으로 은화를 주고 도달 층은 그대로
 * 2026-12-31 도전 규칙이 꺼져 있으면(stageChallenge STAGE_CHALLENGE_ON = false — 목장의 출동 · 도전 단추를 걷고 자동 사냥이 층을 올린다) ② 는 DEV 훅으로 도전을 걸어 방 규칙만 보고,
 *   깬 뒤에는 "자동 사냥이 이어지고 도전 단추가 없다"를 본다. 균열(③ ④)은 규칙과 상관없이 같다
 * ④ 실제 길(STAGE 14 계정): 목장 균열 단추 → 이벤트 센터 균열 진입 → 두 창이 닫히고 사냥터에서 시간이 줄어든다 · 서서만 30초 버틴 등급을 적는다
 */
import { build } from "esbuild";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { launchBrowser } from "./launch-browser.mjs";

const OUT = process.argv[2], BASE = process.env.BASE ?? "http://localhost:5173", H = "mock-local-dev", now = Date.now();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = []; const ok = (n, c, d = "") => results.push([c ? "PASS" : "FAIL", n, d]);
/** 도전 규칙 스위치(progression/stageChallenge) — 꺼져 있으면 새 계정이 도전으로 시작하지 않고, 깬 뒤 다음 층으로 저절로 올라간다 */
const RULE_ON = /export const STAGE_CHALLENGE_ON = true;/.test(readFileSync("src/progression/stageChallenge.ts", "utf8"));

// ── ① 시뮬 ──
{
  const dir = mkdtempSync(join(tmpdir(), "room-sim-"));
  const out = join(dir, "sim.mjs");
  await build({ entryPoints: ["src/titans/topdown/sim.ts"], bundle: true, format: "esm", platform: "neutral", outfile: out, logLevel: "error" });
  const sim = await import(pathToFileURL(out).href);
  rmSync(dir, { recursive: true, force: true });
  const view = { x0: 20, x1: 520, y0: 180, y1: 1100 };
  const fresh = (room, seed = 7) => {
    const S = sim.makeSim(view, seed);
    S.weapon = "bow"; S.challenge = true; S.wall = 100; S.lastTouch = 100;
    sim.setRoom(S, room);
    sim.spawnEncounter(S, ["slime"], 5, false);
    for (let i = 0; i < 60; i += 1) sim.step(S, 1 / 60);
    return S;
  };
  const tilt = (S, ux, uy) => { sim.stickDown(S, 200, 400); sim.stickMove(S, 200 + ux * sim.STICK_R, 400 + uy * sim.STICK_R); };

  const S = fresh("room");
  const still = sim.canHeroAutoAttack(S);
  tilt(S, 1, 0); const moving = sim.canHeroAutoAttack(S);
  sim.step(S, 0.08); sim.stickUp(S); const after = sim.canHeroAutoAttack(S);
  ok("방: 서 있으면 평타가 나간다 · 스틱을 기울이면 안 나간다 · 손을 떼면 다시 나간다", still && !moving && after, JSON.stringify({ still, moving, after }));
  const O = fresh(null); tilt(O, 1, 0);
  ok("방 밖(평소 도전 · 자동 사냥)은 움직여도 쏜다", sim.canHeroAutoAttack(O), String(sim.canHeroAutoAttack(O)));
  { const R = fresh("room"); sim.heroRoll(R, { x: 0, y: 1 }); ok("방: 구르는 동안도 쏘지 않는다", !sim.canHeroAutoAttack(R) && !!R.hero.warp); }

  // 탄막 — 원거리 한 마리만 남기고 첫 묶음이 날아올 때까지. 서 있기 vs 겨눈 줄과 직각으로 비켜서기
  const volley = (room, dodge) => {
    const T = fresh(room, 11);
    T.mons = T.mons.filter((m) => m.ranged).slice(0, 1);
    const m = T.mons[0];
    if (!m) return { none: true };
    m.shotNext = T.t + 0.05;
    const ev = [];
    let spots = 0, steps = 0;
    while (steps++ < 60 * 6) {
      sim.step(T, 1 / 60);
      ev.push(...T.events.splice(0));
      if (!spots && T.mshots.length) {
        spots = T.mshots.length;
        if (dodge) { const dx = T.hero.x - m.x, dy = T.hero.y - m.y, l = Math.hypot(dx, dy) || 1; tilt(T, -dy / l, dx / l); }
      }
      if (spots && !T.mshots.length) break;
    }
    const sh = ev.filter((e) => e.kind === "mshot");
    return { spots, hits: sh.filter((e) => e.hit).length, misses: sh.filter((e) => !e.hit).length, moved: Math.round(Math.hypot(T.hero.x - 270, T.hero.y - 640)) };
  };
  const stand = volley("room", false), dodge = volley("room", true);
  ok("방 탄막: 겨눈 줄 위 세 자리로 떨어진다", stand.spots === 3, JSON.stringify(stand));
  ok("방 탄막: 서 있으면 한 번 맞는다(한 묶음은 한 번만)", stand.hits === 1, JSON.stringify(stand));
  ok("방 탄막: 옆으로 비켜서면 맞지 않는다", dodge.spots === 3 && dodge.hits === 0 && dodge.misses >= 1, JSON.stringify(dodge));
  const rift = volley("rift", false);
  ok("균열 탄막: 원거리는 열십자 다섯 자리 · 서 있으면 한 번 맞는다", rift.spots === 5 && rift.hits === 1, JSON.stringify(rift));
  const plain = volley(null, false);
  ok("방 밖 원거리 탄은 예전처럼 한 자리", plain.spots === 1, JSON.stringify(plain));
}
// 균열 등급 — 처치 하나 = 예전 균열 점수 2. 0 → D · 1 → C · 4 → B · 7 → A · 10 → S
let riftRoom;
{
  const dir = mkdtempSync(join(tmpdir(), "rift-room-"));
  const out = join(dir, "rr.mjs");
  await build({ entryPoints: ["src/events/riftRoom.ts"], bundle: true, format: "esm", platform: "neutral", outfile: out, logLevel: "error" });
  riftRoom = await import(pathToFileURL(out).href);
  rmSync(dir, { recursive: true, force: true });
  const g = (k) => riftRoom.riftRoomResult(k).grade;
  ok("균열 등급: 처치 0 D · 1 C · 4 B · 7 A · 10 S · 3 은 아직 C", g(0) === "D" && g(1) === "C" && g(3) === "C" && g(4) === "B" && g(7) === "A" && g(10) === "S", [0, 1, 3, 4, 7, 10].map(g).join(""));
}

// ── ② 화면 ──
const browser = await launchBrowser({ args: ["--no-sandbox", "--disable-gpu"] });
const page = await browser.newPage();
const errors = []; page.on("pageerror", (e) => errors.push(String(e.message).slice(0, 200)));
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
// 아직 아무 층도 못 깬 계정(도달 1) — 켜면 1층 도전으로 시작한다(stageChallenge resumeStageFor). 숙련 8 — 무리 하나를 평타 서너 번에 잡아 서 있기 · 움직이기 차이가 보이고, 층도 1분 안에 깬다
await page.goto(`${BASE}/favicon.png`, { waitUntil: "domcontentloaded" });
await page.evaluate((s) => { localStorage.clear(); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); location.href = "/"; }, {
  [`dodgebullets:progression:v1:${H}`]: JSON.stringify({ version: 5, onboardingStep: 4, level: 5, titanBestStage: 1, pioneeredArea: 1, activeCharacter: "fox", ownedCharacters: ["default", "fox"], idleClaimedAt: now, updatedAt: now, sessionCount: 3, claimedRewards: ["dodge-tutorial", "welcome-gift"] }),
  [`dodgebullets:titans:${H}`]: JSON.stringify({ stage: 1, bestStage: 1, gold: 0, lastActiveAt: now, autoSkill: true, autoAttack: true, equipmentTraining: { weaponMastery: 8, shoulderMastery: 0, helmetMastery: 0, armorMastery: 0, glovesMastery: 0, bootsMastery: 0 } }),
  "dodge-bullets:soundEnabled": "0", "dodgebullets:qa-gems": "0", "dodgebullets:test-phase": "0", "dodgebullets:qa-mode": "0", "dodgebullets:prologue-seen:v1": "1", "hunt-view": "top", "hunt-rail-folded": "0",
  [`dodgebullets:attendance:v1:${H}`]: JSON.stringify({ lastClaimDate: new Date().toLocaleDateString("sv-SE"), totalDays: 3, consecutiveDays: 3 }),
}).catch(() => {});
await page.waitForSelector(".td-canvas", { timeout: 90000 }).catch(() => {});
await sleep(2000);
// 켜면 목장에서 시작한다(2026-12-30) — 뜬 창과 함께 목장(×)도 닫고 사냥터를 본다
for (let k = 0; k < 6; k += 1) { await page.evaluate(() => { document.querySelector(".rebalance-modal")?.click(); document.querySelector(".idle-claim")?.click(); if (document.querySelector(".ger-camp")) document.querySelector(".hub-sheet-close")?.click(); [...document.querySelectorAll("button")].find((b) => ["확인", "받기", "닫기"].includes(b.textContent.trim()))?.click(); }); await sleep(400); }
await sleep(1500);
const state = () => page.evaluate(() => ({ ch: window.__stageChallenge?.state(), room: window.__topdown?.room ?? null, auto: window.__huntState?.().dmg?.["#auto"] ?? 0, kills: window.__huntState?.().kills ?? 0 }));
const shot = async (name) => { if (OUT) await page.screenshot({ path: `${OUT}/${name}.png` }); };
// 방 카드(2026-12-31 라이브 재테스트 P3-6) — 처치 3 · 6 · 9번째에 강화 3장이 뜨고 그동안 사냥이 멈춘다. 뜨면 첫 장을 고르고 방 번호 · 장 수를 적는다
const picks = [];
// 손가락을 다시 대는 순간 카드를 눌러 닫을 수도 있어 — 뜬 카드는 페이지 안에서 바로 적는다
await page.evaluate(() => { window.__roomPicks = []; new MutationObserver(() => { const d = document.querySelector(".room-pick"); if (d && !window.__roomPicks.some((p) => p.at === +d.dataset.roomPick)) window.__roomPicks.push({ at: +d.dataset.roomPick, n: d.querySelectorAll(".boss-pick-card").length, modal: d.getAttribute("aria-modal") }); }).observe(document.body, { childList: true, subtree: true }); });
const takePick = async () => { const p = await page.evaluate(() => { const d = document.querySelector(".room-pick"); if (!d) return null; const r = { at: +d.dataset.roomPick, n: d.querySelectorAll(".boss-pick-card").length, modal: d.getAttribute("aria-modal"), rift: /균열/.test(d.textContent ?? "") }; d.querySelector(".boss-pick-card")?.click(); return r; }); if (p) { picks.push(p); if (picks.length === 1) await sleep(50); } return p; };
if (!RULE_ON) { await page.evaluate(() => window.__stageChallenge?.start()); await sleep(1200); }
let st = await state();
ok(RULE_ON ? "새 계정은 1층 도전으로 시작하고 방 규칙이 켜진다" : "규칙 끔: 도전을 걸면(DEV 훅) 1층 방 규칙이 켜진다", st.ch?.challenge === 1 && st.room === "room", JSON.stringify(st));
await shot("room-1-start");

// 서 있기 — 평타가 나간다
await page.evaluate(() => window.__huntDmgReset?.());
for (let i = 0; i < 40 && (await state()).auto < 2; i += 1) { await takePick(); await sleep(250); }
st = await state();
ok("방: 손을 대지 않고 서 있으면 평타가 나간다", st.auto >= 2, `평타 ${st.auto}번`);

// 스틱을 쥐고 움직이기 — 그동안 평타 0
const box = await page.evaluate(() => { const r = document.querySelector(".td-canvas")?.getBoundingClientRect(); return r ? { x: r.left, y: r.top, w: r.width, h: r.height } : null; });
const sx = box.x + box.w * 0.5, sy = box.y + box.h * 0.6;
// 방 카드 창이 뜨면 전장 위 손가락이 끊긴다 — 고른 뒤 다시 대고 처음부터 잰다
const grab = async () => {
  const origin = await page.evaluate(() => ({ x: window.__topdown.hero.x, y: window.__topdown.hero.y }));
  await page.touchscreen.touchStart(sx, sy);
  for (let k = 1; k <= 6; k++) { await page.touchscreen.touchMove(sx, sy - 10 * k); await sleep(16); }
  await sleep(300);
  await page.evaluate(() => window.__huntDmgReset?.());
  return origin;
};
let hero0 = await grab();
// 맞선 표본 = 전투 중 · 대열이 자리 잡음 · 살아 있는 몬스터 — 무리 사이 넘어가는 틈엔 원래 쏠 대상이 없어 표본에서 뺀다. 맞선 표본이 넷 모일 때까지(최대 6초)
const engagedNow = () => page.evaluate(() => { const h = window.__huntState(); return h.phase === "combat" && h.formation && window.__topdown.mons.some((m) => m.dead === null); });
let engaged = 0;
for (let k = 0; k < 24 && engaged < 4; k += 1) { if (await takePick()) { await page.touchscreen.touchEnd(); hero0 = await grab(); engaged = 0; } await page.touchscreen.touchMove(sx + (k % 2 ? 4 : -4), sy - 60); await sleep(250); if (await engagedNow()) engaged += 1; }
const held = await state();
const hero1 = await page.evaluate(() => ({ x: window.__topdown.hero.x, y: window.__topdown.hero.y }));
await shot("room-2-moving");
await page.touchscreen.touchEnd();
ok("방: 스틱으로 움직이는 동안 평타가 나가지 않는다(몬스터와 맞선 채)", held.ch?.challenge === 1 && held.auto === 0 && engaged >= 4 && Math.hypot(hero1.x - hero0.x, hero1.y - hero0.y) > 20, `평타 ${held.auto}번 · 맞선 표본 ${engaged} · 걸음 ${Math.round(Math.hypot(hero1.x - hero0.x, hero1.y - hero0.y))}px`);

// 층을 깬다(서 있으면 저절로 쏜다) → 방 규칙이 꺼지고 1층 자동 사냥
let bossClicked = false;
for (let i = 0; i < 240; i += 1) {
  if (await takePick()) await shot("room-pick");
  // 보스는 자동 등장하지 않고 플레이어가 도전 버튼을 눌러야 한다.
  if (!bossClicked) bossClicked = await page.evaluate(() => { const b = document.querySelector(".titans-boss-challenge"); if (!b) return false; b.click(); return true; });
  st = await state();
  if (st.ch?.challenge === null && (st.ch?.best ?? 0) >= 2) break;
  if (st.ch?.challenge === null) break;
  await sleep(500);
}
ok("방: 열 번째 몬스터 뒤 보스 도전 버튼으로 전투를 시작한다", bossClicked);
// 도전 값(challengeRef)은 곧바로 비고 도달 층은 저장이 렌더된 뒤에 오른다 — 끝난 뒤 3초 안에서 기다린다
for (let k = 0; k < 30 && st.ch?.challenge === null && (st.ch?.best ?? 0) < 2; k += 1) { await sleep(100); st = await state(); }
ok("방을 깬다: 도전이 끝나고 도달 층이 2 가 된다", st.ch?.challenge === null && st.ch?.best >= 2, JSON.stringify(st));
{ const modsNow = () => page.evaluate((h) => JSON.parse(localStorage.getItem(`dodgebullets:titans:${h}`) ?? "{}").huntMods ?? null, H);
  let mods = await modsNow(); for (let k = 0; k < 30 && (mods?.picked?.length ?? 0) > 0; k += 1) { await sleep(100); mods = await modsNow(); }   // 저장은 조금 늦게 써진다
  const seen = await page.evaluate(() => window.__roomPicks ?? []);
  ok("방 3 · 6 · 9 를 지날 때마다 강화 3장이 뜬다(전면 창이라 사냥이 멈춘다)", [3, 6, 9].every((n) => seen.some((p) => p.at === n && p.n === 3 && p.modal === "true")), JSON.stringify(seen));
  ok("방 카드로 고른 강화는 도전 동안만 — 깬 뒤 사냥 강화가 비워진다", !!mods && (mods.picked?.length ?? 0) === 0 && mods.lastPickStage !== 1e9 && mods.tapMul === 1, JSON.stringify(mods)); }
await sleep(2500);
st = await state();
const go = await page.evaluate(() => ({ card: document.querySelector(".td-challenge-card")?.innerText.replace(/\s+/g, " ").trim() ?? "", btn: document.querySelector(".td-challenge-go")?.innerText.replace(/\s+/g, " ").trim() ?? "" }));
if (RULE_ON) ok("깬 층은 방 규칙 없이 그 층(1층)을 자동 사냥한다 · 다음 도전은 STAGE 2", st.room === null && st.ch?.stage === 1 && /STAGE 2/.test(go.card + go.btn), JSON.stringify({ st, go }));
else ok("규칙 끔: 깬 뒤에는 방 규칙 없이 자동 사냥이 이어지고 도전 단추가 없다", st.room === null && st.ch?.stage >= 1 && go.btn === "", JSON.stringify({ st, go }));
await page.evaluate(() => document.querySelector(".td-challenge-card button:not(.is-main)")?.click());
await shot("room-3-farm");
const farmOrigin = await page.evaluate(() => window.__topdown.hero.x);
const k0 = st.kills;
await page.touchscreen.touchStart(sx, sy);
for (let k = 1; k <= 6; k += 1) { await page.touchscreen.touchMove(sx + (60 * k) / 6, sy); await sleep(16); }
await page.evaluate(() => window.__huntDmgReset?.());
for (let k = 0; k < 10; k += 1) { await page.touchscreen.touchMove(sx + 60 + (k % 2 ? 4 : -4), sy); await sleep(250); }
const farm = await state();
const moved = await page.evaluate(x => window.__topdown.hero.x - x, farmOrigin);
ok("자동 사냥: 터치 드래그로 오른쪽 이동", moved > 10, String(moved));
await page.touchscreen.touchEnd();
for (let i = 0; i < 20 && (await state()).kills <= k0; i += 1) await sleep(500);
const farm2 = await state();
ok("자동 사냥 층에서는 원거리 캐릭터가 움직이는 동안에도 쏘고, 처치가 이어진다", farm.auto > 0 && farm2.kills > k0 && (RULE_ON ? farm2.ch?.stage === 1 : farm2.ch?.stage >= 1), JSON.stringify({ auto: farm.auto, kills: [k0, farm2.kills], stage: farm2.ch?.stage }));

// ── ③ 차원 균열 판 — 이벤트 센터 '균열 진입'이 쏘는 신호를 그대로 보낸다(단추 쪽은 verify-retention 이 누른다) ──
const progOf = () => page.evaluate((h) => JSON.parse(localStorage.getItem(`dodgebullets:progression:v1:${h}`) ?? "{}"), H);
const coins0 = (await progOf()).sharedCoins ?? 0, best0 = (await state()).ch?.best;
const base = { name: "시험 균열", gold: 1000, exp: 10, materials: 5, shards: 0, mult: 1 };
await page.evaluate((b, h) => { localStorage.setItem(`dodgebullets:rift-room-pending:${h}`, JSON.stringify(b)); window.dispatchEvent(new CustomEvent("dodgebullets:rift-room", { detail: b })); }, base, H);
await sleep(1800);
st = await state();
const riftSt = await page.evaluate(() => ({ rift: window.__stageChallenge?.state().rift ?? null, hud: document.querySelector('[data-rift-room="hud"]')?.textContent ?? "" }));
ok("균열 판을 열면 깬 층(1층)에서 균열 규칙이 켜지고 남은 시간 · 처치가 보인다", st.room === "rift" && st.ch?.challenge === null && (RULE_ON ? st.ch?.stage === 1 : st.ch?.stage >= 1) && !!riftSt.rift && /차원 균열/.test(riftSt.hud) && /초/.test(riftSt.hud), JSON.stringify({ st, riftSt }));
await shot("room-4-rift");
for (let i = 0; i < 40 && ((await page.evaluate(() => window.__stageChallenge?.state().rift?.kills ?? 0)) < 1); i += 1) await sleep(250);
const rk = await page.evaluate(() => window.__stageChallenge?.state().rift);
ok("균열: 서 있으면 쏘고 처치를 센다", (rk?.kills ?? 0) >= 1, JSON.stringify(rk));
await page.touchscreen.touchStart(sx, sy);
for (let k = 1; k <= 6; k += 1) { await page.touchscreen.touchMove(sx, sy + (60 * k) / 6); await sleep(16); }
await sleep(300);
await page.evaluate(() => window.__huntDmgReset?.());
let rEngaged = 0;
for (let k = 0; k < 24 && rEngaged < 4; k += 1) { if (await takePick()) { await page.touchscreen.touchEnd(); await sleep(200); await page.touchscreen.touchStart(sx, sy + 60); rEngaged = 0; await page.evaluate(() => window.__huntDmgReset?.()); } await page.touchscreen.touchMove(sx + (k % 2 ? 4 : -4), sy + 60); await sleep(250); if (await engagedNow()) rEngaged += 1; }
const rmove = await state();
await page.touchscreen.touchEnd();
ok("균열: 움직이는 동안 평타 0(몬스터와 맞선 채)", rmove.room === "rift" && rmove.auto === 0 && rEngaged >= 4, JSON.stringify({ room: rmove.room, auto: rmove.auto, engaged: rEngaged }));
// 균열 = 방 전투의 던전 변형이라 방 카드도 같다(2026-12-31 층 도전이 꺼진 뒤 실제로 카드가 도는 곳) — 3마리째를 잡으면 강화 3장
let riftPick = picks.find((p) => p.rift) ?? null;
for (let i = 0; i < 120 && !riftPick; i += 1) { await takePick(); riftPick = picks.find((p) => p.rift) ?? null; if (!riftPick) await sleep(250); }
// 저장은 조금 늦게 쓰인다 — 고른 강화가 저장에 보일 때까지 3초 안에서 기다린다
let riftMods = null;
for (let i = 0; i < 12; i += 1) { riftMods = await page.evaluate((h) => JSON.parse(localStorage.getItem(`dodgebullets:titans:${h}`) ?? "{}").huntMods ?? null, H); if ((riftMods?.picked?.length ?? 0) >= 1) break; await sleep(250); }
ok("균열: 3마리째를 잡으면 강화 3장이 뜨고(전면 창) · 고른 강화가 이번 균열에 얹힌다", riftPick?.at === 3 && riftPick?.n === 3 && riftPick?.modal === "true" && (riftMods?.picked?.length ?? 0) >= 1 && riftMods?.lastPickStage === 1e9, JSON.stringify({ riftPick, picked: riftMods?.picked, mark: riftMods?.lastPickStage }));
const killsAtEnd = (await page.evaluate(() => window.__stageChallenge?.state().rift?.kills)) ?? 0;
await page.evaluate(() => window.__stageChallenge?.riftEnd());
let pop = "";
for (let i = 0; i < 30 && !/차원 균열/.test(pop); i += 1) { await sleep(150); pop = await page.evaluate(() => document.querySelector(".reward-pop")?.textContent ?? ""); }
await sleep(500);
st = await state();
const after = await progOf();
const want = Math.floor(base.gold * riftRoom.riftRoomResult(killsAtEnd).mult);
const pending = await page.evaluate((h) => localStorage.getItem(`dodgebullets:rift-room-pending:${h}`), H);
let riftModsEnd = null;
for (let i = 0; i < 12; i += 1) { riftModsEnd = await page.evaluate((h) => JSON.parse(localStorage.getItem(`dodgebullets:titans:${h}`) ?? "{}").huntMods ?? null, H); if ((riftModsEnd?.picked?.length ?? 0) === 0) break; await sleep(250); }
ok("균열이 끝나면 균열에서 고른 강화가 비워진다", (riftModsEnd?.picked?.length ?? 0) === 0 && riftModsEnd?.lastPickStage !== 1e9, JSON.stringify(riftModsEnd));
ok("균열이 끝나면 처치 등급만큼 은화를 주고 · 균열 규칙이 꺼지고 · 도달 층은 그대로", st.room === null && !st.ch?.rift && (after.sharedCoins ?? 0) - coins0 >= want && st.ch?.best === best0 && pending === null && /차원 균열/.test(pop), JSON.stringify({ kills: killsAtEnd, gain: (after.sharedCoins ?? 0) - coins0, want, best: [best0, st.ch?.best], pending, pop }));

// ── ④ 실제 길 — 목장 균열 단추 → 이벤트 센터 → 균열 진입 ──
await page.goto(`${BASE}/favicon.png`, { waitUntil: "domcontentloaded" });
await page.evaluate((s) => { localStorage.clear(); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); location.href = "/"; }, {
  [`dodgebullets:progression:v1:${H}`]: JSON.stringify({ version: 5, onboardingStep: 4, level: 30, titanBestStage: 14, pioneeredArea: 3, idleClaimedAt: now, updatedAt: now, sessionCount: 9, claimedRewards: ["dodge-tutorial", "welcome-gift"] }),
  [`dodgebullets:titans:${H}`]: JSON.stringify({ stage: 13, bestStage: 14, gold: 0, lastActiveAt: now, autoSkill: true, autoAttack: true, huntMods: { picked: ["bossTime"], bossTimeBonus: 5, lastPickStage: 1e9 }, equipmentTraining: { weaponMastery: 60, shoulderMastery: 0, helmetMastery: 0, armorMastery: 0, glovesMastery: 0, bootsMastery: 0 } }),
  "dodge-bullets:soundEnabled": "0", "dodgebullets:qa-gems": "0", "dodgebullets:test-phase": "0", "dodgebullets:qa-mode": "0", "dodgebullets:prologue-seen:v1": "1", "hunt-view": "top", "hunt-rail-folded": "0",
  [`dodgebullets:attendance:v1:${H}`]: JSON.stringify({ lastClaimDate: new Date().toLocaleDateString("sv-SE"), totalDays: 3, consecutiveDays: 3 }),
}).catch(() => {});
await page.waitForSelector(".td-canvas", { timeout: 90000 }).catch(() => {});
await sleep(2500);
for (let k = 0; k < 4; k += 1) { await page.evaluate(() => { document.querySelector(".rebalance-modal")?.click(); document.querySelector(".idle-claim")?.click(); }); await sleep(300); }
// 판 도중 앱을 닫아 방 카드 강화가 저장에 남은 계정(표식 1e9) — 다시 열면 비워진다
let leak = null;
for (let i = 0; i < 12; i += 1) { leak = await page.evaluate((h) => JSON.parse(localStorage.getItem(`dodgebullets:titans:${h}`) ?? "{}").huntMods ?? null, H); if ((leak?.picked?.length ?? 1) === 0) break; await sleep(250); }
ok("판 도중 닫혀 남은 방 카드 강화는 다시 열면 비워진다", (leak?.picked?.length ?? 1) === 0 && leak?.bossTimeBonus === 0 && leak?.lastPickStage !== 1e9, JSON.stringify(leak));
// 목장이 닫혀 있으면 목장 단추로 연다
if (!(await page.$(".camp-rift"))) await page.evaluate(() => [...document.querySelectorAll("button")].find((b) => /목장/.test(b.textContent ?? "") && !b.closest(".ger-camp"))?.click());
await page.waitForSelector(".camp-rift", { timeout: 8000 }).catch(() => {});
await page.evaluate(() => document.querySelector(".camp-rift")?.click());
await page.waitForSelector(".rift-event", { timeout: 15000 }).catch(() => {});
const hadEvent = !!(await page.$(".rift-event"));
await page.evaluate(() => [...document.querySelectorAll(".rift-event button")].find((b) => /균열 진입/.test(b.textContent ?? ""))?.click());
await sleep(2500);
const realCoins = (await progOf()).sharedCoins ?? 0;
const realBase = await page.evaluate(h => JSON.parse(localStorage.getItem(`dodgebullets:rift-room-pending:${h}`) ?? "null"), H);
const r1 = await page.evaluate(() => ({ rift: window.__stageChallenge?.state().rift ?? null, stage: window.__stageChallenge?.state().stage, best: window.__stageChallenge?.state().best, room: window.__topdown?.room ?? null, event: !!document.querySelector(".event-modal"), camp: !!document.querySelector(".ger-camp") }));
await sleep(2000);
const r2 = await page.evaluate(() => window.__stageChallenge?.state().rift ?? null);
ok("실제 길: 목장 균열 → 균열 진입 → 이벤트 센터 · 목장이 닫히고 사냥터에서 균열 시간이 줄어든다", hadEvent && !!r1.rift && !r1.event && !r1.camp && r1.room === "rift" && !!r2 && r2.left < r1.rift.left && r1.best === 14, JSON.stringify({ hadEvent, r1, r2 }));
await shot("room-5-rift-real");
// 서서만 끝까지 — 몇 처치 · 몇 등급인지 적는다(밸런스 참고, 문턱 없음)
let last = r2;
// 방 카드 창이 뜨면 균열 시간이 멈춘다 — 첫 장을 바로 골라 판을 잇는다
for (let i = 0; i < 120; i += 1) { await takePick(); const cur = await page.evaluate(() => window.__stageChallenge?.state().rift ?? null); if (!cur) break; last = cur; await sleep(500); }
await page.waitForFunction(() => /차원 균열/.test(document.querySelector(".reward-pop")?.textContent ?? ""), {timeout: 5000}).catch(() => {});
const popReal = await page.evaluate(() => document.querySelector(".reward-pop")?.textContent ?? "");
console.log(`참고 — STAGE 14 계정(숙련 60) 13층 균열을 서서만: 처치 ${last?.kills} · 남은 ${last?.left}ms · 정산 "${popReal}"`);
const settled = await page.evaluate(h => ({
  state: window.__stageChallenge?.state(),
  pending: localStorage.getItem(`dodgebullets:rift-room-pending:${h}`),
}), H);
const gain = ((await progOf()).sharedCoins ?? 0) - realCoins;
const expected = Math.floor(realBase?.gold * riftRoom.riftRoomResult(last?.kills ?? 0).mult);
ok("실제 길: 시간 종료 → 균열 보상 지급 · 중복 정산 방지 · 층 보존", !!r2 && !settled.state?.rift && settled.state?.best === 14 && settled.pending === null && /차원 균열/.test(popReal) && gain >= expected && expected > 0, JSON.stringify({ last, gain, expected, popReal }));
ok("페이지 오류 없음", errors.length === 0, errors.join(" | "));
await browser.close();

for (const [r, n, d] of results) console.log(`${r} ${n}${d ? ` — ${d}` : ""}`);
const fail = results.filter((r) => r[0] === "FAIL").length;
console.log(fail ? `\n${fail} FAIL` : "\nALL PASS");
process.exit(fail ? 1 : 0);
