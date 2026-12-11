/**
 * 위에서 보는 사냥터 (2026-12-11, 사용자: "사냥터 기준으로 반영 시작" — A안 탑뷰 난전 · 닿은 자리 스틱 · 사방 적 · 상하좌우 걷기) — 실제 화면 · 실제 터치
 *   BASE=http://localhost:5181 node scripts/verify-hunt-topdown.mjs [캡처 폴더]
 * 자동 브라우저는 옆 보기가 기본(titans/topdown/view.ts)이라 다른 사냥터 검사는 예전 대열 그대로 돈다 — 이 검사만 localStorage hunt-view=top 으로 켠다.
 * ① 옆 보기 기본 · 켜면 캔버스 · 옛 배우는 자리만 지키고 숨김 · 명패 · 대상 이름은 앵커로
 * ② 무리가 사방(3면 이상)에서 · 처치 칸이면 무리가 다 쓰러진다 · 맞은 숫자가 캔버스에
 * ③ 스틱: 닿은 자리에 생김 · 반지름 밖으로 끌면 받침이 따라옴 · 주인공이 그쪽으로 · 상하좌우 걷기 칸 · 눌러도 공격하지 않는다(2026-12-11 탭 공격 삭제)
 * ④ 손 떼고 5초 뒤 자동 · 집중은 스틱으로 움직인 시간만(탭 연타로는 0)
 * ⑤ 대장 · 설정 단추로 옆 보기 되돌리기 · 페이지 오류 없음
 */
import { launchBrowser } from "./launch-browser.mjs";
const OUT = process.argv[2], BASE = process.env.BASE ?? "http://localhost:5173", H = "mock-local-dev", now = Date.now();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = []; const ok = (n, c, d = "") => results.push([c ? "PASS" : "FAIL", n, d]);
const browser = await launchBrowser({ args: ["--no-sandbox", "--disable-gpu"] });
const page = await browser.newPage();
const errors = []; page.on("pageerror", (e) => errors.push(String(e.message).slice(0, 200)));
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });

const seed = async (view) => {
  const party = ["mia", "leon", "garen", "luna"];
  await page.goto(`${BASE}/favicon.png`, { waitUntil: "domcontentloaded" });
  await page.evaluate((s) => { localStorage.clear(); for (const [k, v] of Object.entries(s)) if (v !== null) localStorage.setItem(k, v); location.href = "/"; }, {
    [`dodgebullets:progression:v1:${H}`]: JSON.stringify({ version: 5, onboardingStep: 4, level: 40, redGems: 500, titanBestStage: 40, pioneeredArea: 5, idleClaimedAt: now, updatedAt: now, partyIds: party, partyCap: 4, sessionCount: 9, claimedRewards: ["dodge-tutorial", "welcome-gift"] }),
    [`dodgebullets:titans:${H}`]: JSON.stringify({ stage: 6, bestStage: 8, gold: 500000, heroes: { mia: 12, leon: 12, garen: 12, luna: 12 }, party, lastActiveAt: now }),
    "dodge-bullets:soundEnabled": "0", "dodgebullets:qa-gems": "0", "dodgebullets:test-phase": "0",
    [`dodgebullets:attendance:v1:${H}`]: JSON.stringify({ lastClaimDate: new Date().toLocaleDateString("sv-SE"), totalDays: 3, consecutiveDays: 3 }),
    "hunt-view": view,
  }).catch(() => {});
  await page.waitForNavigation({ waitUntil: "networkidle0", timeout: 60000 }).catch(() => {});
  await sleep(1500);
  for (let k = 0; k < 4; k += 1) { await page.evaluate(() => { document.querySelector(".rebalance-modal")?.click(); document.querySelector(".idle-claim")?.click(); [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === "확인" || b.textContent.trim() === "받기")?.click(); }); await sleep(300); }
};
// 대장 앞 강화 고르기 창이 뜨면 고르지 않고 넘긴다(터치를 덮는다)
const skipPick = () => page.evaluate(() => document.querySelector(".boss-pick-skip")?.click());
const sim = () => page.evaluate(() => {
  const S = window.__topdown; if (!S) return null;
  const f = document.querySelector(".titans-field");
  return { t: S.t, phase: f?.className.match(/phase-[a-z-]+/)?.[0] ?? "", hero: { x: S.hero.x, y: S.hero.y, dir: S.hero.dir, moving: S.hero.moving },
    allies: S.allies.map((a) => ({ id: a.id, dir: a.dir })), alive: S.mons.filter((m) => m.dead === null).length, boss: S.mons.some((m) => m.boss && m.dead === null),
    mdirs: S.mons.map((m) => m.dir), sides: S.marks.map((k) => k.side), enc: S.enc, nums: S.nums.length, manual: S.manual, focus: S.focus,
    stick: S.stick ? { p0: S.stick.p0, base: S.stick.base, knob: S.stick.knob, active: S.stick.active } : null, rect: S.rect };
});
const canvasBox = () => page.evaluate(() => { const r = document.querySelector(".td-canvas")?.getBoundingClientRect(); return r ? { x: r.left, y: r.top, w: r.width, h: r.height } : null; });

// ── ① 기본은 옆 보기(자동 브라우저) ──
await seed(null);
await sleep(1500);
const side = await page.evaluate(() => ({ npcs: document.querySelectorAll(".village-npc").length, top: !!document.querySelector(".titans-field.view-top"), canvas: !!document.querySelector(".td-canvas"), hero: getComputedStyle(document.querySelector(".titans-hero")).visibility }));
ok("자동 브라우저 기본은 옆 보기(예전 사냥터 검사 그대로)", !side.top && !side.canvas && side.hero === "visible", JSON.stringify(side));

// ── 켜기 ──
await seed("top");
let s0 = null; for (let i = 0; i < 60 && !(s0 && s0.phase === "phase-combat" && s0.alive > 0); i += 1) { await sleep(200); s0 = await sim(); }
const view = await page.evaluate(() => {
  const v = (sel) => { const e = document.querySelector(sel); return e ? getComputedStyle(e).visibility : "none"; };
  const cv = document.querySelector(".td-canvas");
  // 그려졌나 — 진갈색 외곽선(#33190c) 칸 수 · 색 가짓수
  let ol = 0; const cols = new Set();
  if (cv) { const g = cv.getContext("2d"), d = g.getImageData(0, 0, cv.width, cv.height).data; for (let i = 0; i < d.length; i += 4 * 7) { if (d[i] === 0x33 && d[i + 1] === 0x19 && d[i + 2] === 0x0c) ol += 1; cols.add((d[i] >> 4) * 256 + (d[i + 1] >> 4) * 16 + (d[i + 2] >> 4)); } }
  return { top: !!document.querySelector(".titans-field.view-top"), cw: cv?.width ?? 0, ch: cv?.height ?? 0, ol, cols: cols.size,
    hero: v(".titans-hero"), heroChar: v(".titans-hero .equipped-character"), ally: v(".titans-allies .titan-ally-art"), monster: v(".titans-monster"), bg: v(".titans-background"),
    heroBox: (document.querySelector(".titans-hero")?.getBoundingClientRect().width ?? 0) > 0,
    plate: document.querySelector(".td-hero-anchor .hero-marker b")?.textContent ?? "", plateVis: v(".td-hero-anchor .hero-marker"),
    name: document.querySelector(".td-target-anchor .td-name")?.textContent ?? "", npcs: document.querySelectorAll(".village-npc").length, touch: getComputedStyle(document.querySelector(".titans-field")).touchAction };
});
ok("켜면 전장에 캔버스가 그려진다(외곽선 도트 · 여러 색)", view.top && view.cw > 300 && view.ol > 40 && view.cols > 40, `${view.cw}×${view.ch} · 외곽선 ${view.ol} · 색 ${view.cols}`);
ok("옛 배우 · 배경은 자리만 지키고 숨김(visibility)", view.hero === "hidden" && view.heroChar === "hidden" && view.ally === "hidden" && view.monster === "hidden" && view.bg === "hidden" && view.heroBox, JSON.stringify(view).slice(0, 220));
ok("주인공 명패 · 맞는 몬스터 이름은 캔버스 위 앵커로", view.plate.length > 0 && view.plateVis === "visible" && view.name.length > 0, `${view.plate} · ${view.name}`);
ok("위에서 보는 사냥터엔 마을 주민이 없다(사용자: 바뀐 던전에 npc는 빼주라)", view.npcs === 0, String(view.npcs));
ok("전장은 손가락 끌기를 스크롤로 뺏기지 않는다(touch-action none)", view.touch === "none", view.touch);
if (OUT) await page.screenshot({ path: `${OUT}/hunt-topdown-auto.png` });

// ── ② 무리 · 사방 · 처치 ──
const sides = new Set(), mdirs = new Set(), adirs = new Set(); let maxAlive = 0, deathOk = true, deathSeen = 0, numsSeen = 0, encs = new Set();
const t0 = Date.now();
while (Date.now() - t0 < 9000) {
  const s = await sim(); if (!s) break;
  s.sides.forEach((x) => sides.add(x)); s.mdirs.forEach((d) => mdirs.add(d)); s.allies.forEach((a) => adirs.add(a.dir)); encs.add(s.enc);
  maxAlive = Math.max(maxAlive, s.alive); numsSeen = Math.max(numsSeen, s.nums);
  if (s.phase === "phase-monster-death" || s.phase === "phase-stage-clear") { deathSeen += 1; await sleep(120); const s2 = await sim(); if (s2 && s2.phase !== "phase-combat" && s2.alive > 0) deathOk = false; }
  await sleep(90);
}
ok("한 만남이 여러 마리 무리로(≥ 4)", maxAlive >= 4, `최대 ${maxAlive}마리 · 만남 ${encs.size}번`);
ok("적이 사방에서 온다(등장 표시 3면 이상)", sides.size >= 3, [...sides].join(","));
ok("처치 칸이면 무리가 다 쓰러진다", deathSeen > 0 && deathOk, `처치 칸 ${deathSeen}번 · ${deathOk}`);
ok("맞은 숫자가 캔버스에 뜬다", numsSeen > 0, String(numsSeen));
ok("몬스터 · 동료가 여러 방향을 본다(상하좌우 칸)", mdirs.size >= 3 && adirs.size >= 2, `몬스터 ${[...mdirs]} · 동료 ${[...adirs]}`);

// ── ③ 스틱 ──
await skipPick(); await sleep(200);
const box = await canvasBox();
const sx = box.x + box.w * 0.5, sy = box.y + box.h * 0.62;
await page.touchscreen.touchStart(sx, sy);
await sleep(120);
let st = await sim();
ok("닿은 자리에 스틱이 생긴다", !!st.stick && Math.abs(st.stick.p0.x - (sx - box.x)) < 2 && Math.abs(st.stick.p0.y - (sy - box.y)) < 2 && st.manual, JSON.stringify(st.stick?.p0));
const dirsSeen = {};
for (const [name, dx, dy] of [["left", -110, 0], ["up", 0, -110], ["right", 110, 0], ["down", 0, 110]]) {
  const before = await sim();
  for (let k = 1; k <= 6; k += 1) { await page.touchscreen.touchMove(sx + (dx * k) / 6, sy + (dy * k) / 6); await sleep(16); }
  await sleep(500);
  const after = await sim();
  dirsSeen[name] = { dir: after.hero.dir, dx: Math.round(after.hero.x - before.hero.x), dy: Math.round(after.hero.y - before.hero.y), follow: after.stick ? Math.round(Math.hypot(after.stick.knob.x - after.stick.base.x, after.stick.knob.y - after.stick.base.y)) : -1 };
  if (name === "left" && OUT) await page.screenshot({ path: `${OUT}/hunt-topdown-stick.png` });
  await page.touchscreen.touchMove(sx, sy); await sleep(60);
}
ok("반지름 밖으로 끌면 받침이 따라온다(손잡이 거리 = 반지름 46)", Object.values(dirsSeen).every((d) => Math.abs(d.follow - 46) <= 1), JSON.stringify(Object.fromEntries(Object.entries(dirsSeen).map(([k, v]) => [k, v.follow]))));
ok("주인공이 스틱 쪽으로 움직이고 그쪽을 본다(상하좌우)", dirsSeen.left.dx < -15 && dirsSeen.right.dx > 15 && dirsSeen.up.dy < -15 && dirsSeen.down.dy > 15 && Object.entries(dirsSeen).every(([k, v]) => v.dir === k), JSON.stringify(dirsSeen));
st = await sim();
ok("스틱으로 움직이면 집중이 찬다", st.focus > 0.2, st.focus.toFixed(2));
await page.touchscreen.touchEnd();
const upAt = Date.now();
await sleep(3800);
const mid = await sim();
let back = null; while (Date.now() - upAt < 7000) { back = await sim(); if (!back.manual) break; await sleep(100); }
const backMs = Date.now() - upAt;
ok("손 떼고 5초 뒤 자동으로 돌아간다", mid.manual && !back.manual && backMs >= 4800 && backMs <= 6200, `${(backMs / 1000).toFixed(1)}초`);

// ── ④ 누르기는 공격이 아니다(사용자: "탭 누르면 공격하는 기능 삭제") · 집중도 안 채움 ──
await skipPick();
let fz = await sim(); for (let i = 0; i < 40 && fz.focus > 0; i += 1) { await sleep(200); fz = await sim(); }
// 전투 칸에서만 누른다 — 예전엔 여기서 탭 피해 숫자(.titans-float.src-tap)가 떴다. 저장의 탭 수(totalTaps)도 그대로여야 한다
const taps0 = await page.evaluate((h) => JSON.parse(localStorage.getItem(`dodgebullets:titans:${h}`) || "{}").totalTaps ?? 0, H);
let tapHit = 0, taps = 0; const tapT0 = Date.now();
while (Date.now() - tapT0 < 9000 && taps < 12) {
  const inCombat = await page.evaluate(() => document.querySelector(".titans-field")?.className.includes("phase-combat"));
  if (inCombat) { await page.touchscreen.tap(sx + (taps % 3) * 20, sy - 40); taps += 1; tapHit = Math.max(tapHit, await page.evaluate(() => document.querySelectorAll(".titans-float.src-tap").length)); }
  await sleep(90);
}
await sleep(1200);
const taps1 = await page.evaluate((h) => JSON.parse(localStorage.getItem(`dodgebullets:titans:${h}`) || "{}").totalTaps ?? 0, H);
const afterTaps = await sim();
ok("전장을 눌러도 공격하지 않는다(탭 피해 숫자 0 · 탭 수 그대로)", taps >= 3 && tapHit === 0 && taps1 === taps0, `탭 ${taps}번 · 숫자 ${tapHit} · 탭 수 ${taps0}→${taps1}`);
ok("탭만으로는 집중이 차지 않는다", fz.focus === 0 && afterTaps.focus === 0, `${fz.focus} → ${afterTaps.focus}`);

// ── ⑤ 대장 ──
let bossShown = false;
for (let i = 0; i < 300 && !bossShown; i += 1) {
  await skipPick();
  bossShown = await page.evaluate(() => { const b = document.querySelector(".titans-boss-challenge"), f = document.querySelector(".titans-field"); if (b && f?.className.includes("phase-combat")) { b.click(); return true; } return false; });
  if (!bossShown) await sleep(200);
}
let bossSim = null; for (let i = 0; i < 80 && !(bossSim && bossSim.boss); i += 1) { await sleep(200); await skipPick(); bossSim = await sim(); }
ok("대장 도전 → 캔버스에 대장이 선다", bossShown && !!bossSim?.boss, `단추 ${bossShown} · 대장 ${bossSim?.boss}`);
if (OUT) await page.screenshot({ path: `${OUT}/hunt-topdown-boss.png` });

// ── ⑥ 설정 단추로 옆 보기 ──
await page.evaluate(() => document.querySelector(".settings-toggle")?.click()); await sleep(400);
await page.evaluate(() => document.querySelector('.settings-more[aria-expanded="false"]')?.click()); await sleep(200);
const btn = await page.evaluate(() => { const b = document.querySelector(".settings-hunt-view"); return b ? b.textContent : ""; });
await page.evaluate(() => document.querySelector(".settings-hunt-view")?.click()); await sleep(800);
const back2 = await page.evaluate(() => ({ top: !!document.querySelector(".titans-field.view-top"), canvas: !!document.querySelector(".td-canvas"), hero: getComputedStyle(document.querySelector(".titans-hero")).visibility, saved: localStorage.getItem("hunt-view") }));
ok("설정 '사냥터 보기'로 옆 보기로 되돌린다", /사냥터 보기/.test(btn) && !back2.top && !back2.canvas && back2.hero === "visible" && back2.saved === "side", `${btn} · ${JSON.stringify(back2)}`);

ok("페이지 오류 없음", errors.length === 0, errors.join(" | "));
await browser.close();
for (const [s, n, d] of results) console.log(`${s} ${n}${d ? ` — ${d}` : ""}`);
const fail = results.filter((r) => r[0] === "FAIL").length;
console.log(fail ? `${fail} FAIL` : "ALL PASS");
process.exit(fail ? 1 : 0);
