/**
 * 스테이지 선택 창 (2026-12-31) — 스테이지 줄을 누르면 10지역 카드 · 깬 층 고르기 · 새 층 도전
 *   BASE=http://localhost:5173 node scripts/verify-stage-select.mjs [캡처 폴더]
 * 2026-12-31 도전 규칙이 꺼져 있으면(progression/stageChallenge STAGE_CHALLENGE_ON = false) 새 층 단추는 '이어 오르기'다 — ③ 은 도달 층으로 돌아가 자동 사냥을 잇는지, ④ 는 도전 없이 가장 높은 층에 서는지를 본다
 * ① 카드 열 장 · 도달하지 못한 지역은 잠김 + 이유 ② 깬 층만 고르고 이동(저장 포함) ③ 도전 단추가 도달 층을 연다 ④ 도전 중엔 이동 불가 ⑤ 지역 문이 닫힌 새 층은 나담 활쏘기
 */
import { readFileSync } from "node:fs";
import { launchBrowser } from "./launch-browser.mjs";
/** 도전 규칙 스위치 — 꺼져 있으면 새 층 단추가 도전 대신 이어 오르기(data-act="climb")다 */
const RULE_ON = /export const STAGE_CHALLENGE_ON = true;/.test(readFileSync("src/progression/stageChallenge.ts", "utf8"));
const NEW_BTN = RULE_ON ? '.ss-go[data-act="challenge"]' : '.ss-go[data-act="climb"]';
const OUT = process.argv[2], BASE = process.env.BASE ?? "http://localhost:5173", H = "mock-local-dev", now = Date.now();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = []; const ok = (n, c, d = "") => results.push([c ? "PASS" : "FAIL", n, d]);
const browser = await launchBrowser({ args: ["--no-sandbox", "--disable-gpu"] });
const page = await browser.newPage();
const errors = []; page.on("pageerror", (e) => errors.push(String(e.message).slice(0, 200)));
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const party = ["mia", "leon", "garen", "luna"];

// 서 있는 층은 이미 깬 층으로 둔다(최고 = stage + 1) — 못 깬 층이면 위에서 보기가 한 층 아래 깬 층에서 자동 사냥을 시작한다(2026-12-30 progression/stageChallenge)
const seed = async (stage, best, area) => {
await page.goto(`${BASE}/favicon.png`, { waitUntil: "domcontentloaded" });
await page.evaluate((s) => { localStorage.clear(); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); location.href = "/"; }, {
  [`dodgebullets:progression:v1:${H}`]: JSON.stringify({ version: 5, onboardingStep: 4, level: 40, redGems: 500, titanBestStage: best, pioneeredArea: area, idleClaimedAt: now, updatedAt: now, partyIds: party, partyCap: 4, sessionCount: 9, claimedRewards: ["dodge-tutorial", "welcome-gift", "story:karaburan-rescue"], monsterKills: { slime: 500 } }),
  [`dodgebullets:titans:${H}`]: JSON.stringify({ stage, bestStage: best, gold: 500000, heroes: { mia: 12, leon: 12, garen: 12, luna: 12 }, party, lastActiveAt: now, autoSkill: true,
    skillInventory: { learned: ["strike", "crit", "stoneGuard", "meteor"], levels: { strike: 3, crit: 1, stoneGuard: 1, meteor: 1 }, equipped: { starter: "strike", linkA: "stoneGuard", finisher: "meteor" }, skillCores: 10 } }),
  "dodge-bullets:soundEnabled": "0", "dodgebullets:qa-gems": "0", "dodgebullets:test-phase": "0", "hunt-view": "top", "hunt-rail-folded": "0",
  [`dodgebullets:attendance:v1:${H}`]: JSON.stringify({ lastClaimDate: new Date().toLocaleDateString("sv-SE"), totalDays: 3, consecutiveDays: 3 }),
});
};
const settle = async () => {
  await page.waitForSelector("h1[data-stage-select]", { timeout: 60000 }); await sleep(2500);
  // 켜면 목장에서 시작한다(2026-12-30) — 뜬 창과 함께 목장(×)도 닫고 사냥터를 본다
  for (let k = 0; k < 4; k += 1) { await page.evaluate(() => { document.querySelector(".rebalance-modal")?.click(); document.querySelector(".idle-claim")?.click(); if (document.querySelector(".ger-camp")) document.querySelector(".hub-sheet-close")?.click(); [...document.querySelectorAll("button")].find((b) => ["확인", "받기"].includes(b.textContent.trim()))?.click(); }); await sleep(300); }
  await sleep(1200);
};
const shot = async (name) => { if (OUT) await page.screenshot({ path: `${OUT}/${name}.png` }); };
const stageText = () => page.evaluate(() => document.querySelector(".titans-stagebar.in-field h1")?.textContent?.replace(/\s+/g, " ").trim() ?? "");
const savedStage = () => page.evaluate((h) => JSON.parse(localStorage.getItem("dodgebullets:titans:" + h) ?? "{}").stage, H);
const openSheet = async () => { await page.click("h1[data-stage-select]"); await page.waitForSelector(".stage-select-sheet", { timeout: 5000 }); await sleep(250); };
const cards = () => page.evaluate(() => [...document.querySelectorAll(".ss-area")].map((b) => ({ id: b.dataset.area, state: b.dataset.state, off: b.disabled, line: b.querySelector("small")?.textContent })));
const sheetGone = () => page.evaluate(() => !document.querySelector(".stage-select-sheet"));

// ① 6지역(STAGE 40)에 서 있고 51층까지 도달 · 7지역까지 개척
await seed(40, 51, 7); await settle();
const t0 = await stageText();
ok("스테이지 줄에 선택 캐럿이 있다", /STAGE 40/.test(t0) && await page.evaluate(() => !!document.querySelector("h1[data-stage-select] .ss-caret")), t0);
await openSheet(); await shot("1-sheet");
const cs = await cards();
ok("지역 카드 열 장", cs.length === 10, String(cs.length));
ok("지금 지역(황혼의 대초원)은 now, 8~10지역(63층~)은 잠김", cs[5].state === "now" && cs.slice(7).every((c) => c.state === "locked" && c.off) && cs.slice(0, 7).every((c) => !c.off), JSON.stringify(cs.map((c) => c.state)));
ok("잠긴 카드는 이유를 적는다", /STAGE 63까지 올라와야 합니다/.test(cs[7].line ?? "") && /STAGE 79/.test(cs[8].line ?? "") && /STAGE 99/.test(cs[9].line ?? ""), JSON.stringify(cs.slice(7).map((c) => c.line)));
const thumbs = await page.evaluate(() => [...document.querySelectorAll(".ss-thumb")].map((e) => getComputedStyle(e).backgroundImage.includes("/bg/")));
ok("카드 그림은 지도 파일을 쓴다", thumbs.length === 10 && thumbs.every(Boolean));
const lowBtn = await page.evaluate(() => [...document.querySelectorAll(".stage-select-sheet button:not(.win-x)")].filter((b) => b.getBoundingClientRect().height < 30).length);
ok("단추 높이 30px 이상", lowBtn === 0, String(lowBtn));
const tiny = await page.evaluate(() => [...document.querySelectorAll(".stage-select-sheet *")].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 11).length);
ok("글자 11px 미만 없음", tiny === 0, String(tiny));

// ② 7지역 카드 → 깬 층(49 · 50)만 고를 수 있고, 49 로 이동
await page.click('.ss-area[data-area="desert2"]'); await sleep(200);
const chips = await page.evaluate(() => [...document.querySelectorAll(".ss-chip")].map((c) => c.dataset.stage));
ok("7지역은 깬 층 49 · 50 만 고른다(51 은 도전)", JSON.stringify(chips) === '["49","50"]', JSON.stringify(chips));
const goTxt = await page.evaluate((q) => document.querySelector(q)?.textContent?.replace(/\s+/g, " ").trim(), NEW_BTN);
ok(RULE_ON ? "도전 단추는 도달 층(51)을 가리킨다" : "규칙 끔: 이어 오르기 단추는 도달 층(51)을 가리킨다", (RULE_ON ? /도전 STAGE 51/ : /이어 오르기 STAGE 51/).test(goTxt ?? ""), String(goTxt));
await page.click('.ss-chip[data-stage="49"]'); await sleep(150);
await shot("2-pick");
await page.click('.ss-go[data-act="pick"]'); await sleep(2600);
const t1 = await stageText();
ok("이동하면 스테이지 줄이 STAGE 49 · 창이 닫힌다", /STAGE 49/.test(t1) && await sheetGone(), t1);
ok("저장된 층도 49", (await savedStage()) === 49, String(await savedStage()));
await shot("3-moved");

// ③ 다시 열면 지금 지역이 7지역으로 바뀌어 있다
await openSheet();
const cs2 = await cards();
ok("지금 지역 표시가 붉은 모래 협곡으로 옮겨졌다", cs2[6].state === "now" && cs2[5].state === "open", JSON.stringify(cs2.map((c) => c.state)));
// ④ 새 층 도전 — 7지역(개척됨)이라 도전이 열린다
await page.click(NEW_BTN); await sleep(2800);
const t2 = await stageText();
ok(RULE_ON ? "도전 단추가 STAGE 51 도전을 연다" : "규칙 끔: 이어 오르기가 STAGE 51 로 돌아간다", /STAGE 51/.test(t2) && await sheetGone(), t2);
await shot("4-challenge");
await openSheet();
if (RULE_ON) {
  const busy = await page.evaluate(() => ({ txt: document.querySelector(".ss-busy")?.textContent, go: document.querySelector('.ss-go[data-act="pick"]')?.disabled }));
  ok("도전 중에는 이동이 막히고 이유가 뜬다", /도전 중에는/.test(busy.txt ?? "") && busy.go === true, JSON.stringify(busy));
} else {
  // 도전 판이 아니라 자동 사냥이다 — 도전 상태가 없고, 이미 가장 높은 층이라 단추는 눌리지 않는다
  await page.click('.ss-area[data-area="desert2"]').catch(() => {}); await sleep(200);
  const climb = await page.evaluate(() => ({ ch: window.__stageChallenge?.state().challenge ?? null, busy: document.querySelector(".ss-busy")?.textContent ?? null, off: document.querySelector('.ss-go[data-act="climb"]')?.disabled, txt: document.querySelector('.ss-go[data-act="climb"]')?.textContent, old: !!document.querySelector('.ss-go[data-act="challenge"]') }));
  ok("규칙 끔: 도전 판 없이 자동 사냥으로 서고, 가장 높은 층에서는 단추가 잠긴다", climb.ch === null && !climb.busy && climb.off === true && /가장 높은/.test(climb.txt ?? "") && !climb.old, JSON.stringify(climb));
}
await page.evaluate(() => document.querySelector(".stage-select-sheet .win-x")?.click()); await sleep(300);

// ⑤ 지역 문이 닫혀 있으면(도달 36 · 개척 5지역) 새 층 카드는 나담 활쏘기로 안내한다
await seed(35, 36, 5); await settle();
await openSheet();
await page.click('.ss-area[data-area="steppe2"]'); await sleep(200);
const gate = await page.evaluate(() => ({ nadam: !!document.querySelector('.ss-go[data-act="nadam"]'), challenge: !!document.querySelector('.ss-go[data-act="challenge"], .ss-go[data-act="climb"]'), note: document.querySelector(".ss-note")?.textContent }));
ok("지역 문이 닫혔으면 나담 활쏘기 단추만(도전 단추 없음)", gate.nadam && !gate.challenge && /깬 스테이지가 없습니다/.test(gate.note ?? ""), JSON.stringify(gate));
await shot("5-gate");
ok("페이지 오류 없음", errors.length === 0, errors.join(" | "));
await browser.close();
for (const r of results) console.log(r.join(" "));
const fails = results.filter((r) => r[0] === "FAIL").length;
console.log(fails ? fails + " FAIL" : "ALL PASS");
process.exit(fails ? 1 : 0);
