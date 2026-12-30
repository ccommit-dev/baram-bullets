// 홍보 페이지 캡처 (2026-12-21 초원기사키우기 판, 사용자: "바람불렛 기준으로 다시 스크린샷부터 내용 모두 수정").
//   npm run build:web && node scripts/shoot-promo.mjs [outDir=art-gen/out/promo] [장면 접두,…]
//   공개 빌드(dist)를 vite preview 5195 로 띄워 찍는다. BASE=https://ccommit-dev.github.io/baram-bullets/game/ 면 공개 사이트를 바로 찍는다.
// 장면: 사냥터 · 성채 사냥터 · 초원 수비전 · 장비 · 스킬 · 캐릭터 · 유물 · 게르 캠프 · 상점 뽑기 · 장비 창 주인공(10-hero, 조립 장식용).
// App Store 스크린샷(2026-12-21): STORE_SHOT=ios 면 6.9인치 iPhone 규격 1320×2868(CSS 440×956 × 3배율)로 찍는다 — store/screenshots-ios
//   npm run build:web && DEF_WAIT=45000 STORE_SHOT=ios node scripts/shoot-promo.mjs store/screenshots-ios 01,02,03,04,05,06,08,09
// scripts/store-screenshots.mjs 에서 갈라 나왔다 — 메뉴가 바뀌어(모험 → 캠프 · 출정 깃발) 장면 경로가 다르다. 조립은 scripts/make-promo-art.mjs
import { mkdirSync } from "node:fs";
import { launchBrowser } from "./launch-browser.mjs";

const OUT = process.argv[2] ?? "art-gen/out/promo", BASE = process.env.BASE ?? "http://localhost:5195/", H = "mock-local-dev";
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const { preview } = await import("vite");
const server = process.env.BASE ? null : await preview({ preview: { port: 5195, strictPort: true }, logLevel: "error" });
const browser = await launchBrowser({ args: ["--no-sandbox", "--disable-gpu"] });
const page = await browser.newPage();
const errors = []; page.on("pageerror", (e) => errors.push(e.message.slice(0, 160)));
await page.setViewport(process.env.STORE_SHOT === "ios" ? { width: 440, height: 956, deviceScaleFactor: 3, isMobile: true, hasTouch: true } : { width: 432, height: 768, deviceScaleFactor: 2.5, isMobile: true, hasTouch: true });

/** 중반 진행 상태 — 4지역 · 26층, 모든 콘텐츠가 열린 계정 */
const seed = async (stage = 26) => {
  const now = Date.now(), today = new Date().toLocaleDateString("sv-SE");
  await page.goto(`${BASE}favicon.png`, { waitUntil: "domcontentloaded" });
  await page.evaluate((s) => { localStorage.clear(); const pre = location.pathname.startsWith("/baram-bullets/") ? "baram-bullets/" : ""; for (const [k, v] of Object.entries(s)) localStorage.setItem(pre + k, v); }, {
    "hunt-view": "top", "hunt-rail-folded": "0", "dodge-bullets:soundEnabled": "0", "dodgebullets:prologue-seen:v1": "1", "dodgebullets:guide-seen:v1": "1", "dodgebullets:hint:skill-tap": "1", "dodgebullets:hint:focus": "1",   /* 처음 한 번 안내(12-28)가 장비 · 스킬 · 캐릭터 화면을 덮지 않게 */
    [`dodgebullets:progression:v1:${H}`]: JSON.stringify({ version: 5, unitRev: 3, onboardingStep: 4, level: 42, sharedCoins: 48200, redGems: 320, enhancementMaterials: 86, equippedWeaponLevel: 12, bestForgeLevel: 12, pioneeredArea: 4, dodgeBestStage: 18, towerBestFloor: 40, titanBestStage: stage, skillPoints: 6, beatSkills: { kick: 12, hat: 9, snare: 8, fire: 6, throat: 5 }, partyIds: ["mia", "leon", "sera", "garen"], partyCap: 4, sessionCount: 12, idleClaimedAt: now, updatedAt: now, claimedRewards: ["dodge-tutorial", "welcome-gift"] }),
    [`dodgebullets:titans:${H}`]: JSON.stringify({ goldUnit: 2, gemUnit: 1, gold: 284000, stage, bestStage: stage, swordLevel: 60, equipmentTraining: { weaponMastery: 40, shoulderMastery: 18, helmetMastery: 18, armorMastery: 18, glovesMastery: 14, bootsMastery: 14 }, skillInventory: { learned: ["strike", "emberCut", "crit", "clone", "meteor"], levels: { strike: 8, emberCut: 6, crit: 5, clone: 4, meteor: 3 }, equipped: { starter: "strike", linkA: "emberCut", linkB: "clone", finisher: "meteor" }, skillCores: 2, loadouts: {}, loadoutKind: "sword", copies: {} }, heroes: { mia: 60, leon: 52, sera: 48, garen: 44, ari: 30, nox: 22, toto: 18, kiki: 18, luna: 12, pyro: 8 }, lastActiveAt: now }),
    [`dodgebullets:attendance:v1:${H}`]: JSON.stringify({ lastClaimDate: today, lastClaimTimestamp: now, consecutiveDays: 6, boardIndex: 6, totalDays: 6 }),
    [`dodgebullets:beatUnlock:${H}`]: "v2:8", "dodgebullets:beat:calibrationMs": "0",
  });
};
const click = (sel, re) => page.evaluate(({ sel, re }) => { const e = [...document.querySelectorAll(sel)].find((x) => x.offsetParent && new RegExp(re).test(x.textContent)); e?.click(); return !!e; }, { sel, re });
const boot = async (stage) => {
  await seed(stage); await page.goto(BASE, { waitUntil: "networkidle2", timeout: 60000 }); await sleep(2500);
  await click(".title-start", "시작"); await sleep(1200);
  for (let i = 0; i < 5; i += 1) { await click("button, .idle-claim", "^(닫기|확인|나중에|받기|×)$"); await sleep(350); }
};
const shot = async (name) => { await page.screenshot({ path: `${OUT}/${name}.png` }); console.log("shot", name); };
const nav = async (re) => { const r = await click(".titans-bottom-nav button, nav button, .rail-shop, .rail-hub", re); await sleep(1400); if (!r) console.log("못 찾음:", re); };
const only = process.argv[3]?.split(",");
const scene = async (name, stage, fn) => { if (only && !only.some((o) => name.startsWith(o))) return; await boot(stage); await fn(); if (name !== "10-hero") await shot(name); };

await scene("01-hunt", 6, async () => { await sleep(5000); });
await scene("02-hunt-fortress", 26, async () => { await sleep(5000); });
await scene("03-defense", 26, async () => {
  await nav("목장"); await click("button", "출정 깃발"); await sleep(700); await click(".camp-depart", "정복 지도"); await sleep(900); await click(".camp-node.is-here", "."); await sleep(900);
  await click(".hub-card", "초원 수비전"); await sleep(900); await click(".camp-depart", "출정"); await sleep(3000);
  await click("button", "^1-5"); await sleep(1200); await click("button", "^(출전|도전|시작|▶)"); await sleep(Number(process.env.DEF_WAIT ?? 14000));
});
await scene("04-gear", 26, async () => { await nav("^장비"); });
await scene("05-skills", 26, async () => { await nav("^스킬"); });
await scene("06-character", 26, async () => { await nav("캐릭터"); });
await scene("07-relic", 26, async () => { await nav("^유물"); });
await scene("08-hub", 26, async () => { await nav("목장"); });
await scene("09-gacha", 26, async () => { await nav("상점"); await click("button", "^뽑기$"); await sleep(1200); });
await scene("10-hero", 26, async () => { await nav("^장비"); await sleep(800); const el = await page.$(".equip-rider"); await page.evaluate(() => { const keep = document.querySelector(".equip-rider"); document.documentElement.style.background = "transparent"; for (const e of document.querySelectorAll("body *")) { if (e.contains(keep) || keep.contains(e)) { if (!keep.contains(e) || e === keep) { e.style.setProperty("background", "transparent", "important"); e.style.setProperty("box-shadow", "none", "important"); e.style.setProperty("border-color", "transparent", "important"); } } else e.style.setProperty("visibility", "hidden", "important"); } document.body.style.background = "transparent"; document.querySelector(".equip-pad")?.style.setProperty("display", "none", "important"); }); await sleep(300); await el.screenshot({ path: `${OUT}/10-hero.png`, omitBackground: true }); });
if (errors.length) console.log("페이지 오류", errors);
await browser.close(); if (server) await server.close(); process.exit(0);
