import assert from "node:assert/strict";
import { launchBrowser } from "./launch-browser.mjs";

const browser = await launchBrowser({ args: ["--no-sandbox", "--disable-gpu"] });
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const now = Date.now(), user = "mock-local-dev";
  await page.goto(`${process.env.BASE ?? "http://127.0.0.1:5173"}/favicon.png`);
  await page.evaluate(({ now, user }) => {
    localStorage.clear();
    localStorage.setItem(`dodgebullets:progression:v1:${user}`, JSON.stringify({ version: 5, onboardingStep: 4, level: 30, titanBestStage: 26, pioneeredArea: 5, idleClaimedAt: now, updatedAt: now, sessionCount: 3, claimedRewards: ["dodge-tutorial", "welcome-gift"] }));
    localStorage.setItem(`dodgebullets:titans:${user}`, JSON.stringify({ stage: 26, bestStage: 26, gold: 0, lastActiveAt: now, autoSkill: false, autoAttack: false, equipmentTraining: { weaponMastery: 8 } }));
    localStorage.setItem(`dodgebullets:attendance:v1:${user}`, JSON.stringify({ lastClaimDate: new Date().toLocaleDateString("sv-SE"), totalDays: 3, consecutiveDays: 3 }));
    localStorage.setItem("dodgebullets:prologue-seen:v1", "1");
    localStorage.setItem("dodge-bullets:soundEnabled", "0");
    localStorage.setItem("hunt-view", "top");
    location.href = "/";
  }, { now, user }).catch(() => {});
  await page.waitForSelector(".td-canvas", { timeout: 90000 });
  await new Promise((resolve) => setTimeout(resolve, 2000));
  for (let i = 0; i < 6; i++) {
    await page.evaluate(() => { document.querySelector(".rebalance-modal")?.click(); document.querySelector(".idle-claim")?.click(); if (document.querySelector(".ger-camp")) document.querySelector(".hub-sheet-close")?.click(); [...document.querySelectorAll("button")].find((b) => ["확인", "받기", "닫기"].includes(b.textContent.trim()))?.click(); });
    await new Promise((resolve) => setTimeout(resolve, 400));
  }
  const before = await page.evaluate(() => { const s = window.__topdown; const r = document.querySelector(".td-canvas").getBoundingClientRect(); return { x: s.hero.x, y: s.hero.y, sx: r.left + r.width * .5, sy: r.top + r.height * .55, stage: window.__huntState?.().stage }; });
  assert.equal(before.stage, 26, `expected stage 26, got ${before.stage}`);
  await page.touchscreen.touchStart(before.sx, before.sy);
  for (let i = 1; i <= 10; i++) { await page.touchscreen.touchMove(before.sx - i * 5, before.sy); await new Promise((resolve) => setTimeout(resolve, 30)); }
  await new Promise((resolve) => setTimeout(resolve, 600));
  const after = await page.evaluate(() => ({ x: window.__topdown.hero.x, y: window.__topdown.hero.y, manual: window.__topdown.manual }));
  await page.touchscreen.touchEnd();
  const distance = Math.hypot(after.x - before.x, after.y - before.y);
  assert.ok(after.manual && distance > 20, `stage 26 drag: ${JSON.stringify({ before, after, distance })}`);
  console.log(`PASS stage 26 touch drag ${distance.toFixed(0)}px`);
  const startX = await page.evaluate(() => window.__topdown.hero.x);
  await page.touchscreen.touchStart(before.sx, before.sy);
  await page.touchscreen.touchMove(before.sx + 8, before.sy);
  await page.touchscreen.touchEnd();
  await page.waitForFunction(x => window.__topdown.hero.x > x + 2, { timeout: 2000 }, startX);
  console.log("PASS stage 26 short touch drag");
} finally { await browser.close(); }
