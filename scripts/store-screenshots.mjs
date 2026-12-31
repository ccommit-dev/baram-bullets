/**
 * 스토어 스크린샷 촬영 (2026-12-17, 초원전사키우기 판) — 출시 빌드를 그대로 띄워 실제 앱 화면만 찍는다(합성 · 테스트 모드 없음).
 *
 *   npm run build:web && node scripts/store-screenshots.mjs [폴더=store/screenshots]
 *
 * Play Console 규격: 세로 1080×1920 (CSS 432×768 × 2.5배율). 자동 브라우저는 옆 보기가 기본이라 휴대폰 기본인 위에서 보기를 직접 켠다.
 * 2026-12-30 (사용자 마케팅 메모 "첫 장에 다른 방치형과 갈리는 장면") — 첫 장은 게르 캠프(메모의 "목장 로비"), 둘째 장은 황금 양 잡기, 셋째 장은 나담 활쏘기. 위에서 보기의 하단 메뉴에는 모험 · 상점이 없어 캠프 단추(.rail-hub)를 거친다. 파일 이름 순서가 올릴 순서다(Play 는 8장까지).
 */
import { mkdirSync } from "node:fs";
import { preview } from "vite";
import { launchBrowser } from "./launch-browser.mjs";
import { readFileSync } from "node:fs";
// 꺼진 콘텐츠는 찍지 않는다(2026-12-18) — 스토어에 없는 콘텐츠를 보여 주면 "오해 소지" 정책에 걸린다
const on = (file, name) => new RegExp(`${name} = true`).test(readFileSync(new URL(`../src/${file}`, import.meta.url), "utf8"));
const BEAT_ON = on("beat/beatOn.ts", "BEAT_ON"), ALLIES_ON = on("progression/contentCut.ts", "ALLIES_ON");

const OUT = process.argv[2] ?? "store/screenshots", PORT = 5195, BASE = `http://localhost:${PORT}`, H = "mock-local-dev";
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const server = await preview({ preview: { port: PORT, strictPort: true }, logLevel: "error" });
const browser = await launchBrowser({ args: ["--no-sandbox", "--disable-gpu", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });   // 나담 3D 활터(WebGL)도 찍히게
const page = await browser.newPage();
const errors = []; page.on("pageerror", (e) => errors.push(e.message.slice(0, 160)));
await page.setViewport({ width: 432, height: 768, deviceScaleFactor: 2.5, isMobile: true, hasTouch: true });

/** 중반 진행 상태 — 4지역 · 26층, 모든 콘텐츠가 열린 계정 */
const seed = async (stage = 26) => {
  const now = Date.now(), today = new Date().toLocaleDateString("sv-SE");
  await page.goto(`${BASE}/favicon.png`, { waitUntil: "domcontentloaded" });
  await page.evaluate((s) => { localStorage.clear(); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); }, {
    "hunt-view": "top", "hunt-rail-folded": "0", "dodge-bullets:soundEnabled": "0",
    [`dodgebullets:progression:v1:${H}`]: JSON.stringify({ version: 5, unitRev: 3, onboardingStep: 4, level: 42, sharedCoins: 48200, redGems: 320, enhancementMaterials: 86, equippedWeaponLevel: 12, bestForgeLevel: 12, pioneeredArea: stage > 23 ? 5 : 4, dodgeBestStage: 18, towerBestFloor: 40, titanBestStage: stage, skillPoints: 6, beatSkills: { kick: 12, hat: 9, snare: 8, fire: 6, throat: 5 }, partyIds: ["mia", "leon", "sera", "garen"], partyCap: 4, sessionCount: 12, idleClaimedAt: now, updatedAt: now, claimedRewards: ["dodge-tutorial", "welcome-gift", "story:karaburan-rescue"], herd: { wool: 340, ranchSheep: 86, ranchLevel: 3, bestFlock: 42, totalRuns: 14 } }),
    [`dodgebullets:titans:${H}`]: JSON.stringify({ goldUnit: 2, gemUnit: 1, gold: 284000, stage, bestStage: stage, swordLevel: 60, equipmentTraining: { weaponMastery: 40, shoulderMastery: 18, helmetMastery: 18, armorMastery: 18, glovesMastery: 14, bootsMastery: 14 }, skillInventory: { learned: ["strike", "emberCut", "crit", "clone", "meteor"], levels: { strike: 8, emberCut: 6, crit: 5, clone: 4, meteor: 3 }, equipped: { starter: "strike", linkA: "emberCut", linkB: "clone", finisher: "meteor" }, skillCores: 2, loadouts: {}, loadoutKind: "sword", copies: {} }, heroes: { mia: 60, leon: 52, sera: 48, garen: 44, ari: 30, nox: 22, toto: 18, kiki: 18, luna: 12, pyro: 8 }, lastActiveAt: now }),
    [`dodgebullets:attendance:v1:${H}`]: JSON.stringify({ lastClaimDate: today, lastClaimTimestamp: now, consecutiveDays: 6, boardIndex: 6, totalDays: 6 }),
    [`dodgebullets:beatUnlock:${H}`]: "v2:8", "dodgebullets:beat:calibrationMs": "0",
  });
};
const click = (sel, re) => page.evaluate(({ sel, re }) => { const e = [...document.querySelectorAll(sel)].find((x) => x.offsetParent && new RegExp(re).test(x.textContent)); e?.click(); return !!e; }, { sel, re });
const boot = async (stage) => {
  await page.mouse.up().catch(() => {});   // 앞 장면(나담 당겨 보기)이 누른 채 끝난다
  await seed(stage); await page.goto(BASE, { waitUntil: "networkidle2", timeout: 60000 }); await sleep(2500);
  await click(".title-start", "시작"); await sleep(1200);
  for (let i = 0; i < 5; i += 1) { await click("button, .idle-claim", "^(닫기|확인|나중에|받기|×)$"); await sleep(350); }
};
const shot = async (name) => { await page.screenshot({ path: `${OUT}/${name}.png` }); console.log("shot", name); };
const nav = async (re) => { const r = await click(".titans-bottom-nav button, nav button, .rail-shop, .rail-hub", re); await sleep(1400); if (!r) console.log("못 찾음:", re); };
const only = process.argv[3]?.split(",");
const scene = async (name, stage, fn) => { if (only && !only.some((o) => name.startsWith(o))) return; await boot(stage); await fn(); await shot(name); };

// 2026-12-31 (사용자 메모 "목동 방치형 정체성과 목장 스크린샷을 앞에") — 첫 장 목장(양 우리 방목), 둘째 장 목동 런. 목장 · 목동 런은 0.1.7(107)부터 앱에 있다.
// 그 전 판(01-camp · 02-sheep · 04-hunt)은 이 순서에서 뺐다. 황금 양 잡기는 04 로 내렸다.
await scene("01-ranch", 26, async () => { await click(".rail-hub", ""); await sleep(1400); await click('.camp-spot[data-spot="pen"]', ""); await sleep(2600); });
await scene("02-herd", 26, async () => {
  await click(".rail-hub", ""); await sleep(1400); await click('.camp-spot[data-spot="pen"]', ""); await sleep(1200);
  await click(".pen-care-depart", ""); await sleep(1500); await click(".herd-go", "목동 출발"); await sleep(1200);
  // 양 떼를 좌우로 몰며 달린다 — 관문과 양 떼가 같이 보이는 때에 찍는다
  for (let i = 0; i < 8; i += 1) { await page.keyboard.down(i % 2 ? "ArrowLeft" : "ArrowRight"); await sleep(450); await page.keyboard.up(i % 2 ? "ArrowLeft" : "ArrowRight"); }
});
// 나담 활쏘기 — 4지역 대장(23층)까지 넘긴 계정으로 돌발 퀘스트 창의 "나담 활쏘기 우승 › 이동"을 눌러 연다. 과녁에 몇 발 쏜 뒤 찍는다
await scene("03-nadam", 23, async () => {
  // 지역 대장(23층)을 넘어야 나담이 열린다 — 도전 단추는 2026-12-31 에 걷었다(stageChallenge STAGE_CHALLENGE_ON). 자동 사냥이 대장을 잡을 때까지 기다린다(시드는 23층에 선다)
  for (let i = 0; i < 180; i += 1) { if (await page.evaluate((h) => (JSON.parse(localStorage.getItem(`dodgebullets:progression:v1:${h}`) ?? "{}").titanBestStage ?? 0) > 23, H)) break; await page.evaluate(() => document.querySelector(".titans-boss-challenge")?.click()); await sleep(500); }
  await sleep(1500);
  await click(".td-stage-npc", ""); await sleep(1200);
  // 돌발 퀘스트 창은 한 번에 한 장(2026-12-31) — 쌓인 보상을 받으면(여럿이면 한 번에) 나담 카드가 온다
  for (let i = 0; i < 16; i += 1) { const r = await page.evaluate(() => { const c = document.querySelector(".npc-quest-claim"); if (c) { c.click(); return "claim"; } const g = document.querySelector(".npc-quest-card .npc-quest-go"); if (g && /나담/.test(g.closest(".npc-quest-card")?.textContent ?? "")) { g.click(); return "go"; } return "none"; }); if (r !== "claim") break; await sleep(450); }
  await sleep(3500);
  await click(".nadam-pick .nadam-btn", "도전"); await sleep(1800);   // 2026-12-30 3D 활터 — 단계 고르기 카드에서 시작
  for (let i = 0; i < 4; i += 1) { await page.mouse.click(216, 520); await sleep(1400); }
  await page.mouse.down({ button: "left" }); await sleep(900);   // 누르고 있으면 과녁을 당겨 본다 — 조준점이 보이는 장면을 담는다
});
// 황금 양 잡기 — 지역 첫 판 + 3 판(4지역 16층 → 19층)에 들어서면 하루 한 번 저절로 열린다(titans/sheepRun)
await scene("04-sheep", 19, async () => { await sleep(4500); await page.mouse.click(216, 420); await sleep(700); });
await scene("05-hunt-fortress", 26, async () => { await sleep(5000); });
await scene("06-defense", 26, async () => {
  // 목장 왼쪽 위 수비전 칩은 뺐다(2026-12-30) — 깃발 › 정복 지도 › 지금 땅 › 초원 수비전 › 출정
  await click(".rail-hub", ""); await sleep(1400);
  for (const sel of ['.camp-spot[data-spot="banner"]', ".camp-panel .camp-depart", ".camp-node.is-here", '.hub-card[data-card="dodge"]', ".camp-ready .camp-depart"]) { await click(sel, ""); await sleep(500); }
  await sleep(2000);
  await click("button", "^1-5"); await sleep(1200); await click("button", "^(출전|도전|시작|▶)"); await sleep(130000);   // 3웨이브 끝의 대장전
});
if (BEAT_ON) await scene("04-beat", 26, async () => {
  await nav("모험"); await click(".hub-card", "전장의 북"); await sleep(2500);
  await page.evaluate(() => document.querySelector('.beat-song-chip[data-track="arcade-overdrive"]')?.click()); await sleep(500);
  await click(".schedule-play", "시작"); await sleep(600); await page.evaluate(() => document.querySelector(".perk-pick-card")?.click()); 
  // 네 방향 키를 번갈아 눌러 실제로 연주한다(입력이 없으면 MISS 만 찍힌다)
  for (const t = Date.now(); Date.now() - t < 13500;) { for (const k of ["ArrowLeft", "ArrowDown", "ArrowUp", "ArrowRight"]) await page.keyboard.press(k); await sleep(55); }
});
if (ALLIES_ON) await scene("05-ally", 26, async () => { await nav("동료"); });
await scene("07-character", 26, async () => { await nav("캐릭터"); });
await scene("08-gacha", 26, async () => {
  await click(".rail-hub", ""); await sleep(1400); await click(".camp-spot", "상인"); await sleep(1000);
  await click("button", "전체 상점"); await sleep(1200); await click("button", "^뽑기$"); await sleep(1200);
});
if (errors.length) console.log("페이지 오류", errors);
await browser.close(); await server.close(); process.exit(0);
