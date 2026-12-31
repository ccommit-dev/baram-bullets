/**
 * store/screenshots-v2 5장(01-herd-gates, 02-hunt, 03-rift, 05-wolf-raid, 08-characters) 다시 찍기 (2027-01-01).
 * 04-ranch · 06-tamed-pet · 07-nadam(키아트 합성판)은 건드리지 않는다.
 *
 * 기본은 "마지막 웹 배포" 그대로 — 공개 GitHub Pages 사이트를 직접 찍는다(BASE로 덮어쓸 수 있다).
 *   node scripts/reshoot-store-v2.mjs [outDir=store/screenshots-v2] [장면 접두,…]
 *
 * Play 규격: 세로 1080×1920 (CSS 432×768 × 2.5배율). store-screenshots.mjs 와 같은 보정값을 쓴다.
 */
import { mkdirSync } from "node:fs";
import { launchBrowser } from "./launch-browser.mjs";

const OUT = process.argv[2] ?? "store/screenshots-v2";
const BASE = process.env.BASE ?? "https://ccommit-dev.github.io/baram-bullets/game/";
const H = "mock-local-dev";
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await launchBrowser({ args: ["--no-sandbox", "--disable-gpu", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message.slice(0, 160)));
await page.setViewport({ width: 432, height: 768, deviceScaleFactor: 2.5, isMobile: true, hasTouch: true });

/** 4지역(카라코룸) 중반 진행 — 늑대 첫 등장 거리 계산이 맞는 코스 */
const seed = async () => {
  const now = Date.now(), today = new Date().toLocaleDateString("sv-SE");
  await page.goto(`${BASE}favicon.png`, { waitUntil: "domcontentloaded" });
  await page.evaluate((s) => {
    localStorage.clear();
    const pre = location.pathname.startsWith("/baram-bullets/") ? "baram-bullets/" : "";
    for (const [k, v] of Object.entries(s)) localStorage.setItem(pre + k, v);
  }, {
    "hunt-view": "top", "hunt-rail-folded": "0", "dodge-bullets:soundEnabled": "0",
    "dodgebullets:prologue-seen:v1": "1", "dodgebullets:guide-seen:v1": "1", "dodgebullets:hint:skill-tap": "1", "dodgebullets:hint:focus": "1",
    [`dodgebullets:progression:v1:${H}`]: JSON.stringify({ version: 5, unitRev: 3, onboardingStep: 4, level: 42, sharedCoins: 48200, redGems: 320, enhancementMaterials: 86, equippedWeaponLevel: 12, bestForgeLevel: 12, pioneeredArea: 4, dodgeBestStage: 18, towerBestFloor: 40, titanBestStage: 26, skillPoints: 6, beatSkills: { kick: 12, hat: 9, snare: 8, fire: 6, throat: 5 }, partyIds: ["mia", "leon", "sera", "garen"], partyCap: 4, sessionCount: 12, idleClaimedAt: now, updatedAt: now, claimedRewards: ["dodge-tutorial", "welcome-gift", "story:karaburan-rescue"], herd: { wool: 340, ranchSheep: 86, ranchLevel: 3, bestFlock: 42, totalRuns: 14 } }),
    [`dodgebullets:titans:${H}`]: JSON.stringify({ goldUnit: 2, gemUnit: 1, gold: 284000, stage: 26, bestStage: 26, swordLevel: 60, equipmentTraining: { weaponMastery: 40, shoulderMastery: 18, helmetMastery: 18, armorMastery: 18, glovesMastery: 14, bootsMastery: 14 }, skillInventory: { learned: ["strike", "emberCut", "crit", "clone", "meteor"], levels: { strike: 8, emberCut: 6, crit: 5, clone: 4, meteor: 3 }, equipped: { starter: "strike", linkA: "emberCut", linkB: "clone", finisher: "meteor" }, skillCores: 2, loadouts: {}, loadoutKind: "sword", copies: {} }, heroes: { mia: 60, leon: 52, sera: 48, garen: 44, ari: 30, nox: 22, toto: 18, kiki: 18, luna: 12, pyro: 8 }, lastActiveAt: now, huntResume: { stage: 26, wave: 10, awk: 0, focus: 0 } }),
    [`dodgebullets:attendance:v1:${H}`]: JSON.stringify({ lastClaimDate: today, lastClaimTimestamp: now, consecutiveDays: 6, boardIndex: 6, totalDays: 6 }),
    [`dodgebullets:beatUnlock:${H}`]: "v2:8", "dodgebullets:beat:calibrationMs": "0",
  });
};
const click = (sel, re) => page.evaluate(({ sel, re }) => { const e = [...document.querySelectorAll(sel)].find((x) => x.offsetParent && new RegExp(re).test(x.textContent)); e?.click(); return !!e; }, { sel, re });
const visible = (sel) => page.evaluate((sel) => !!document.querySelector(sel)?.offsetParent, sel);
const waitFor = async (sel, ms = 15000, step = 300) => { for (let t = 0; t < ms; t += step) { if (await visible(sel)) return true; await sleep(step); } return false; };
const boot = async () => {
  await page.mouse.up().catch(() => {});
  await seed(); await page.goto(BASE, { waitUntil: "networkidle2", timeout: 60000 }); await sleep(2500);
  await click(".title-start", "시작"); await sleep(1200);
  for (let i = 0; i < 5; i += 1) { await click("button, .idle-claim", "^(닫기|확인|나중에|받기|×)$"); await sleep(350); }
};
const shot = async (name) => { await page.screenshot({ path: `${OUT}/${name}.png` }); console.log("shot", name); };
const only = process.argv[3]?.split(",");
const scene = async (name, fn) => { if (only && !only.some((o) => name.startsWith(o))) return; await boot(); await fn(); await shot(name); };

// 01 — 목동 런 관문: 목장 › 양 돌보기 › 목동 출발 뒤 좌우로 몰며 관문을 지난다
await scene("01-herd-gates", async () => {
  await click(".rail-hub", ""); await sleep(1400);
  await click('.camp-spot[data-spot="pen"]', ""); await sleep(1200);
  await click(".pen-care-depart", ""); await sleep(1500);
  await click(".herd-go", "목동 출발"); await sleep(1200);
  for (let i = 0; i < 8; i += 1) { await page.keyboard.down(i % 2 ? "ArrowLeft" : "ArrowRight"); await sleep(450); await page.keyboard.up(i % 2 ? "ArrowLeft" : "ArrowRight"); }
});

// 02 — 사냥터 대장: 10웨이브 째에서 재개하도록 심어, 보스 도전 버튼을 눌러 등장 연출을 찍는다
await scene("02-hunt", async () => {
  await sleep(8000);
  const ready = await waitFor(".titans-boss-challenge", 60000);
  if (!ready) console.log("보스 도전 버튼을 못 찾음");
  await click(".titans-boss-challenge", ""); await sleep(2200);
});

// 03 — 차원 균열: 목장 › 균열 문 › 균열 진입 뒤 모달을 닫고 전투 HUD가 보일 때 찍는다
await scene("03-rift", async () => {
  await click(".rail-hub", ""); await sleep(1400);
  await click('.camp-spot[data-camp="rift"]', ""); await sleep(1200);
  await click(".cta", "균열 진입"); await sleep(1500);
  await click(".cta.cta-ghost", "닫기"); await sleep(400);
  await click(".event-close-x", ""); await sleep(2800);
});

// 05 — 늑대 습격: 목동 런 중 첫 늑대 등장 배너("늑대 습격!")를 그대로 찍는다 (4지역 코스 첫 늑대는 y=1700, 속도 210 → 약 6초)
await scene("05-wolf-raid", async () => {
  await click(".rail-hub", ""); await sleep(1400);
  await click('.camp-spot[data-spot="pen"]', ""); await sleep(1200);
  await click(".pen-care-depart", ""); await sleep(1500);
  await click(".herd-go", "목동 출발"); await sleep(900);
  const seen = await waitFor(".herd-ambush", 10000, 150);
  if (!seen) console.log("늑대 습격 배너를 못 찾음");
});

// 08 — 캐릭터
await scene("08-characters", async () => { await click(".titans-bottom-nav button, nav button, .rail-shop, .rail-hub", "캐릭터"); await sleep(1400); });

if (errors.length) console.log("페이지 오류", errors);
await browser.close();
process.exit(0);
