/**
 * 해금 계단 화면 (2026-11-13, 정리 목표 3 · 4) — 실제 해금 규칙(test-phase=0 · qa-mode=0)으로   node scripts/verify-ladder-ui.mjs [캡처 폴더]
 * (vite dev 서버 필요 · BASE 로 바꿀 수 있다)
 *  2층: 상점 · 스킬 · 유물이 잠겨 흐리다 · 눌러도 그 탭으로 안 가고 "STAGE n 에서 열림" · 퀘스트 · 캠프(성문 방어 2층)는 열림 · 동료 단추 없음(contentCut) ·
 *       다음 목표 한 줄 = 다음 계단(STAGE 3 · 스킬 — 2026-12-28 스킬 3층 · 상점 4층) · 환생 단추 없음 · 우편함에 승급전 · 핫타임 · 긴급 의뢰 없음
 *  5층: 캠프(게르 캠프 로비, 2026-12-18) — 전령의 일일 퀘스트 · 시즌 패스 열림 · 깃발 → 정복 지도 → 던전 고르기 맨 앞이 사냥터 · 성문 방어 열림 · 균열 'STAGE 12' 잠금 · 카드마다 '얻는 것'
 *  16층: 상점이 열린다(2026-12-22 부터 상점은 3층, 12-28 부터 4층 — 5층에서 이미 열림)
 */
import { launchBrowser } from "./launch-browser.mjs";
const OUT = process.argv[2], BASE = process.env.BASE ?? "http://localhost:5173", H = "mock-local-dev";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = []; const ok = (n, c, d = "") => results.push([c ? "PASS" : "FAIL", n, d]);
const browser = await launchBrowser({ args: ["--no-sandbox", "--disable-gpu"] });
const page = await browser.newPage();
const errors = []; page.on("pageerror", (e) => errors.push(String(e.message).slice(0, 200)));
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const today = new Date().toLocaleDateString("sv-SE");

async function boot(stage) {
  const now = Date.now();
  await page.goto(`${BASE}/favicon.png`, { waitUntil: "domcontentloaded" });
  await page.evaluate((s) => { localStorage.clear(); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); location.href = "/"; }, {
    "dodgebullets:test-phase": "0", "dodgebullets:qa-mode": "0", "dodge-bullets:soundEnabled": "0",
    [`dodgebullets:progression:v1:${H}`]: JSON.stringify({ version: 5, unitRev: 1, onboardingStep: 4, level: 5, titanBestStage: stage, dodgeBestStage: 0, pioneeredArea: 1, idleClaimedAt: now, updatedAt: now, partyIds: [], partyCap: 4, sessionCount: 3, ladderSeen: 99, claimedRewards: ["dodge-tutorial"] }),
    [`dodgebullets:titans:${H}`]: JSON.stringify({ gold: 100, stage, bestStage: stage, heroes: {}, lastActiveAt: now }),
    [`dodgebullets:attendance:v1:${H}`]: JSON.stringify({ lastClaimDate: today, totalDays: 1, consecutiveDays: 1 }),
  }).catch(() => {});
  await page.waitForNavigation({ waitUntil: "networkidle0" }).catch(() => {});
  await sleep(2200);
  for (let k = 0; k < 4; k += 1) { await page.evaluate(() => { const c = document.querySelector(".idle-claim"); if (c) { c.click(); return; } const b = [...document.querySelectorAll("button")].find((x) => /^(닫기|확인|나중에|받기)$/.test(x.textContent.trim())); b?.click(); }); await sleep(300); }
}
const nav = () => page.evaluate(() => Object.fromEntries([...document.querySelectorAll(".titans-bottom-nav button")].map((b) => [b.textContent.trim().replace(/\s+/g, ""), b.classList.contains("tab-locked")])));
const tabs = () => page.evaluate(() => Object.fromEntries([...document.querySelectorAll(".titans-growth-tabs button:not(.growth-drawer-close)")].map((b) => [b.textContent.trim().replace(/\s+/g, "").replace(/[0-9]/g, ""), b.classList.contains("tab-locked")])));
const clickNav = (label) => page.evaluate((l) => [...document.querySelectorAll(".titans-bottom-nav button")].find((b) => b.textContent.includes(l))?.click(), label);

// ── 2층 ──
await boot(2);
const n2 = await nav(), t2 = await tabs();
// 하단 메뉴 = 사냥터 · 캠프 · 캐릭터 · 상점(+ 옆 보기의 설정) — 캠프는 성문 방어 계단(2층, 71859d2c)이라 이미 열림 · 동료는 콘텐츠 제외(ALLIES_ON=false)라 단추가 없다
ok("2층: 상점 잠김 · 사냥터 · 캠프 · 캐릭터 · 설정 열림 · 동료 단추 없음", n2["상점"] && n2["사냥터"] === false && n2["캠프"] === false && n2["캐릭터"] === false && n2["설정"] === false && !("동료" in n2), JSON.stringify(n2));
ok("2층: 성장 탭 일하기(옛 퀘스트) 열림 · 스킬 · 유물 잠김", t2["일하기"] === false && t2["스킬"] && t2["유물"] && t2["장비성장"] === false, JSON.stringify(t2));
await clickNav("상점"); await sleep(300);
const leak2 = await page.evaluate(() => ({ toast: document.querySelector(".titans-toast")?.textContent ?? "", shop: !![...document.querySelectorAll(".titans-bottom-nav button")].find((b) => b.textContent.includes("상점"))?.classList.contains("on") }));   // 상점 단추가 켜졌는가(.titans-shop 은 사냥터 탭에도 있는 공통 판)
ok("2층: 상점도 안 열린다 · 'STAGE 4' 안내(2026-12-22 이벤트 · 상점 계단 6층 → 3층 · 12-28 → 4층)", !leak2.shop && /STAGE 4/.test(leak2.toast), JSON.stringify(leak2));
// 다음 목표 배너는 토스트와 한 번에 하나만 · 내용이 바뀌면 10초 뒤 빨간 점으로 접힌다(goalFresh) — 상점 안내 토스트가 걷히길 기다리고, 접혔으면 점을 눌러 다시 편다
for (let i = 0; i < 40 && (await page.evaluate(() => !!document.querySelector(".titans-toast"))); i += 1) await sleep(150);
// 고유 스킬 토스트("용기의 일격!" 등)가 몇 초마다 다시 떠서 그동안 배너가 숨는다(2026-12-28 실측) — 배너가 보일 때까지 최대 15초, 점이면 눌러 편다
for (let i = 0; i < 100; i += 1) {
  const st = await page.evaluate(() => { const dot = document.querySelector(".battle-alert-stack > .goal-dot"); if (dot && !document.querySelector(".titans-toast")) dot.click(); return !!document.querySelector(".battle-alert-stack > .battle-alert"); });
  if (st) break;
  await sleep(150);
}
const g2 = await page.evaluate(() => ({ goal: [...document.querySelectorAll(".battle-alert-stack > .battle-alert")].map((b) => b.textContent.replace(/\s+/g, " ").trim()), rebirth: !!document.querySelector(".header-rebirth"), inbox: (window.__huntState?.()?.inbox ?? []).map((i) => i.key) }));
ok("2층: 다음 목표 한 줄 = 다음 계단(STAGE 3 · 스킬 — 12-28 스킬이 상점보다 앞)", g2.goal.length === 1 && /STAGE 3/.test(g2.goal[0]) && /스킬/.test(g2.goal[0]), JSON.stringify(g2.goal));
ok("2층: 환생 단추 없음 · 우편함에 승급전 · 핫타임 · 긴급 의뢰 없음", !g2.rebirth && !g2.inbox.some((k) => /promo|hottime|urgent/.test(k)), JSON.stringify(g2));
if (OUT) await page.screenshot({ path: `${OUT}/ladder-s2.png` });

// ── 5층 ──
await boot(5);
const n5 = await nav();
ok("5층: 캠프 열림 · 상점 열림(4층부터) · 동료 단추 없음", n5["캠프"] === false && n5["상점"] === false && !("동료" in n5), JSON.stringify(n5));
// 모험 탭은 게르 캠프 로비(2026-12-18, ui/GerCamp)로 바뀌었다 — 일일 퀘스트 · 시즌 패스는 전령, 던전 카드는 깃발 → 정복 지도 → 던전 고르기
await clickNav("캠프"); await sleep(700);
await page.evaluate(() => document.querySelector('.camp-spot[data-spot="herald"]')?.click()); await sleep(300);
const routine = await page.evaluate(() => [...document.querySelectorAll(".hub-routine > button")].map((b) => ({ t: b.textContent.trim().slice(0, 8), locked: b.classList.contains("tab-locked"), op: getComputedStyle(b).opacity })));
ok("5층 캠프: 전령의 일일 퀘스트 · 시즌 패스는 이벤트 계단(4층) 뒤라 열림", routine.length >= 2 && routine.every((r) => !r.locked && Number(r.op) >= 0.8), JSON.stringify(routine));
await page.evaluate(() => document.querySelector('.camp-spot[data-spot="banner"]')?.click()); await sleep(300);
await page.evaluate(() => document.querySelector(".camp-panel .camp-depart")?.click()); await sleep(400);
await page.evaluate(() => document.querySelector(".camp-node.is-here")?.click()); await sleep(400);
const hub = await page.evaluate(() => ({ cards: [...document.querySelectorAll(".hub-card")].map((c) => ({ id: c.dataset.card, locked: c.classList.contains("tab-locked"), gives: c.dataset.gives ?? "", line: c.querySelector(".hub-remaining")?.textContent ?? "" })) }));
const card = (id) => hub.cards.find((c) => c.id === id);
const dungeons = hub.cards.filter((c) => c.id !== "hunt");
ok("5층 캠프: 던전 고르기 맨 앞이 사냥터(중심 루프)", hub.cards[0]?.id === "hunt", JSON.stringify(hub.cards.map((c) => c.id)));
// 비트 수련 카드는 2026-12-18 콘텐츠에서 뺐다(beat/beatOn) · 대장간은 카드가 아니라 대장장이로 들어간다 — 잠긴 던전은 균열(STAGE 12 — 2026-12-21 18 → 12)
ok("5층 캠프: 성문 방어 열림 · 비트 카드 없음 · 균열은 STAGE 12 잠금", card("dodge") && !card("dodge").locked && !card("beat") && card("rift")?.locked && /STAGE 12/.test(card("rift").line), JSON.stringify(hub.cards));
ok("5층 캠프: 던전 카드마다 얻는 것(data-gives — 성벽 카드는 12-07 · 비트 카드는 12-18 · 파견은 동료 제외로 뺌)", dungeons.length === 2 && dungeons.every((c) => c.gives.length > 2), JSON.stringify(dungeons.map((c) => c.gives)));
if (OUT) await page.screenshot({ path: `${OUT}/ladder-s5-hub.png` });

// ── 16층 ──
await boot(16);
const n16 = await nav();
ok("16층: 상점 열림", n16["상점"] === false, JSON.stringify(n16));
if (OUT) await page.screenshot({ path: `${OUT}/ladder-s16.png` });

ok("페이지 오류 없음", errors.length === 0, errors.join(" | "));
await browser.close();
let fails = 0;
for (const [st, n, d] of results) { console.log(`${st} ${n}${d && st === "FAIL" ? " — " + d : ""}`); if (st === "FAIL") fails += 1; }
console.log(fails ? `\n${fails} FAIL` : "\nALL PASS");
process.exit(fails ? 1 : 0);
