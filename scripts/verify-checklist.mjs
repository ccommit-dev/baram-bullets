import { launchBrowser } from "./launch-browser.mjs";
import { readFileSync } from "node:fs";
const BEAT_ON = /BEAT_ON = true/.test(readFileSync(new URL("../src/beat/beatOn.ts", import.meta.url), "utf8"));   // 비트 수련 콘텐츠 스위치(2026-12-18) — 꺼져 있으면 비트 화면 검사를 건너뛴다
const ALLIES_ON = /ALLIES_ON = true/.test(readFileSync(new URL("../src/progression/contentCut.ts", import.meta.url), "utf8"));   // 동료 콘텐츠 스위치(2026-12-17) — 꺼져 있으면 동료 화면 검사 대신 하단 단추가 없는지 본다
const BASE = "http://localhost:5173";
const H = "mock-local-dev";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const ok = (name, cond, detail = "") => { results.push([cond ? "PASS" : "FAIL", name, detail]); };

const browser = await launchBrowser({ args: ["--no-sandbox", "--disable-gpu"] });
const page = await browser.newPage();
// 2026-12-21 사용자 "ui 바로 띄우지 말고 퀘스트로만 가이드" — 귀환 정산 · 출석은 저절로 뜨지 않고 우편함 줄(data-key idle-return · attendance)로 연다
const openInbox = async (key) => { for (let i = 0; i < 48; i += 1) { const hit = await page.evaluate((k) => { const row = document.querySelector(`.inbox-sheet [data-key="${k}"]`); if (row) { row.click(); return true; } if (!document.querySelector(".inbox-sheet")) document.querySelector(".inbox-btn")?.click(); return false; }, key); if (hit) break; await new Promise((r) => setTimeout(r, 250)); } await new Promise((r) => setTimeout(r, 900)); };
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e.message).slice(0, 100)));

async function seed(progress, titans, extra = {}) {
  await page.goto(BASE, { waitUntil: "networkidle0" });
  await page.evaluate((s) => { localStorage.clear(); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); location.assign(location.origin + "/"); }, {
    [`dodgebullets:progression:v1:${H}`]: JSON.stringify(progress),
    [`dodgebullets:titans:${H}`]: JSON.stringify(titans),
    "dodge-bullets:soundEnabled": "0",
    ...extra,
  });
  await page.waitForNavigation({ waitUntil: "networkidle0" }).catch(() => {});
  await sleep(2400);
}
const closeModal = async () => { await page.evaluate(() => { [...document.querySelectorAll("button")].find((b) => /받기|확인|닫기/.test(b.textContent))?.click(); }); await sleep(900); };
const clickText = (sel, text) => page.evaluate(({ sel, text }) => { const el = [...document.querySelectorAll(sel)].find((b) => b.textContent.trim().includes(text)); el?.click(); return !!el; }, { sel, text });
/** 콘텐츠(성문 방어·비트 수련·대장간)는 하단 바 콘텐츠 팝업에서 연다 */
// 성문 방어 = 목장 → 출정 깃발 → 정복 지도 → 지금 지역 → 던전 → 출정(2026-12-18 ui/GerCamp, verify-weapons-play 와 같은 길). 하단의 예전 모험 단추는 없어졌다
const openDodge = async () => { await clickText(".titans-bottom-nav button", "목장"); await sleep(700); for (const sel of ['.camp-spot[data-spot="banner"]', ".camp-panel .camp-depart", ".camp-node.is-here", '.hub-card[data-card="dodge"]', ".camp-ready .camp-depart"]) { await page.evaluate((q) => document.querySelector(q)?.click(), sel); await sleep(450); } await sleep(1200); };
const openContent = async (label) => { await clickText(".titans-bottom-nav button", "모험"); await sleep(400); await clickText(".nav-popup-grid button", label); await sleep(1200); };
const now = Date.now();

// ── A. 신규 유저 ──
await seed({ version: 5, onboardingStep: 0, idleClaimedAt: now, updatedAt: now }, { stage: 1, bestStage: 1, gold: 0, heroes: {}, totalTaps: 0, lastActiveAt: now });
await closeModal();
// 2026-12-21 첫 강화 안내는 말풍선 대신 목표 줄 "첫 목표"(.goal-train)
// 새 저장은 표지(.title-start)가 먼저 덮는다 — 이야기는 본 것으로 두고 표지를 넘긴다
await page.evaluate(() => { localStorage.setItem("dodgebullets:prologue-seen:v1", "1"); document.querySelector(".title-start")?.click(); });
for (let i = 0; i < 20 && !(await page.$(".goal-train")); i += 1) await sleep(250);
let r = await page.evaluate(() => ({ coach: document.querySelector(".goal-train")?.textContent?.trim(), locked: document.querySelectorAll(".tab-locked").length }));
// 2026-12-11 탭 공격 삭제(사용자: "탭 누르면 공격하는 기능 삭제") — 코치 첫 단계가 곧 무기 훈련이다(동료 탭은 사냥터 3층 칸이라 그다음)
ok("#1 신규 첫 목표 = 무기 강화(목표 줄 · 말풍선 없음)", /무기 강화/.test(r.coach ?? "") && !(await page.$(".coach-bubble")), r.coach);
// 예전 #2(탭 피해 숫자 src-tap)를 뒤집었다 — 전장을 눌러도 공격하지 않고 저장의 탭 수도 그대로
const tapFloats = new Set();
for (let i = 0; i < 12; i++) {
  await page.evaluate(() => { document.querySelector(".titans-field")?.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, clientX: 200, clientY: 400 })); });
  await sleep(120);
  (await page.evaluate(() => [...document.querySelectorAll(".titans-float")].map((f) => f.className))).forEach((c) => tapFloats.add(c));
  await sleep(200);
}
const taps = await page.evaluate(() => { for (let k = 0; k < localStorage.length; k += 1) { const key = localStorage.key(k); if (key?.startsWith("dodgebullets:titans:")) return JSON.parse(localStorage.getItem(key) || "{}").totalTaps ?? 0; } return -1; });
ok("#2 전장을 눌러도 탭 피해 숫자(src-tap)가 없다 · 탭 수 그대로", ![...tapFloats].some((c) => c.includes("src-tap")) && taps === 0, `탭 수 ${taps} · ${[...tapFloats].slice(0, 2).join(" | ")}`);
// 2026-12-23 봇 피드백 "골드가 쌓여도 쓸 곳이 무기 하나뿐 · 손을 놓으면 강화가 멈춘다" — 첫 목표 다음은 장비 강화(둘째), STAGE 2 부터 자동 강화 켜기(셋째)
await seed({ version: 5, onboardingStep: 0, titanBestStage: 2, idleClaimedAt: now, updatedAt: now }, { stage: 2, bestStage: 2, gold: 60, heroes: {}, totalTaps: 0, lastActiveAt: now, equipmentTraining: { weaponMastery: 2 } });
await page.evaluate(() => { localStorage.setItem("dodgebullets:prologue-seen:v1", "1"); document.querySelector(".title-start")?.click(); });
for (let i = 0; i < 20 && !(await page.$(".goal-gear")); i += 1) await sleep(250);
const gearGoal = await page.evaluate(() => document.querySelector(".goal-gear")?.textContent?.trim());
await page.evaluate(() => document.querySelector(".goal-gear")?.click());
await sleep(1500);   // 장비가 오르고 자동 강화가 저절로 켜질 틈
const gearSaved = await page.evaluate((h) => { const t = JSON.parse(localStorage.getItem(`dodgebullets:titans:${h}`) || "{}").equipmentTraining ?? {}; return ["helmet", "armor", "gloves", "boots"].reduce((n, p) => n + (t[`${p}Mastery`] ?? 0), 0); }, H);
// 2026-12-28 자동 강화 기본 켜짐(6eea6a87) — 손으로 첫 강화를 하면 자동 강화가 저절로 켜진다. 장비 목표를 누르면 그 자리에서 켜지고 골드가 다른 칸으로도 흘러간다
const autoAfterGear = await page.evaluate(() => ({ key: localStorage.getItem("dodgebullets:auto-train"), goal: !!document.querySelector(".goal-auto-train") }));
ok("#1b 둘째 목표 = 장비 강화 한 번 → 누르면 장비가 오르고 자동 강화가 저절로 켜진다", /장비 강화/.test(gearGoal ?? "") && gearSaved >= 1 && autoAfterGear.key === "1" && !autoAfterGear.goal, `${gearGoal} · 장비 합 ${gearSaved} · ${JSON.stringify(autoAfterGear)}`);
// 셋째 목표는 저절로 켜지지 않은 옛 저장에만 남는다 — 장비가 이미 오른 채 자동 강화를 켠 적이 없고 골드도 쌓이지 않은 저장
await seed({ version: 5, onboardingStep: 0, titanBestStage: 2, idleClaimedAt: now, updatedAt: now }, { stage: 2, bestStage: 2, gold: 0, heroes: {}, totalTaps: 0, lastActiveAt: now, equipmentTraining: { weaponMastery: 2, helmetMastery: 1 } });
await page.evaluate(() => { localStorage.setItem("dodgebullets:prologue-seen:v1", "1"); document.querySelector(".title-start")?.click(); });
for (let i = 0; i < 20 && !(await page.$(".goal-auto-train")); i += 1) await sleep(250);
const autoGoal = await page.evaluate(() => document.querySelector(".goal-auto-train")?.textContent?.trim());
await page.evaluate(() => document.querySelector(".goal-auto-train")?.click()); await sleep(600);
// 전장의 "자동 강화" 칩은 뺐다(2026-12-28 UI 리팩토링 1) — 켜짐은 저장 값으로, 칩이 다시 생기지 않았는지도 본다
const autoOn = await page.evaluate(() => ({ pill: !!document.querySelector(".hud-auto-train-pill"), key: localStorage.getItem("dodgebullets:auto-train"), goal: !!document.querySelector(".goal-auto-train") }));
ok("#1c 셋째 목표(STAGE 2) = 자동 강화 켜기 → 누르면 켜지고 목표가 사라진다", /자동 강화 켜기/.test(autoGoal ?? "") && autoOn.key === "1" && !autoOn.pill && !autoOn.goal, `${autoGoal} · ${JSON.stringify(autoOn)}`);

// ── B. 기존 유저(step4, 출석 0, Lv 5) + 방치 3h ──
await seed(
  { version: 5, onboardingStep: 4, level: 5, exp: 800, attendanceStreak: 0, redGems: 500, sharedCoins: 10000, enhancementMaterials: 12, skillPoints: 20,
    titanBestStage: 6, pioneeredArea: 2, dodgeBestStage: 2, idleClaimedAt: now - 3 * 3600 * 1000, updatedAt: now, partyIds: ["mia", "leon"], partyCap: 4,
    // 프리셋은 잠긴 슬롯(비트 숙련 0)을 건드리지 않는다 — 5슬롯 전부 숙련 5로 열어 둔다
    beatSkills: { kick: 5, hat: 5, snare: 5, fire: 5, throat: 5 } },
  { stage: 6, bestStage: 6, gold: 50000, heroes: { mia: 5, leon: 3, sera: 2, garen: 1 }, skillInventory: { learned: ["strike", "crit", "clone"], levels: { strike: 1, crit: 1, clone: 1 }, equipped: { starter: "strike" }, skillCores: 5 }, lastActiveAt: now - 3 * 3600 * 1000 },
);
// 2026-10-27 정산 창 완전 단순화(사용자) — 대장간 바로가기 · R/M/T 막대 · 병목 안내를 빼고 받은 것 · 받기만. 강화석이 받은 것에 보인다
await openInbox("idle-return");
r = await page.evaluate(() => ({ modal: !!document.querySelector(".idle-modal.idle-simple"), stone: [...document.querySelectorAll(".idle-loot article span")].some((x) => /강화석/.test(x.textContent)), claim: document.querySelector(".idle-claim")?.textContent, clutter: document.querySelectorAll(".idle-factors, .idle-bottleneck, .idle-forge-cta, .idle-rays").length }));
ok("#10 정산 팝업 단순(받은 것에 강화석 · 받기 · 막대/병목/바로가기 없음)", r.modal && r.stone && /받기/.test(r.claim ?? "") && r.clutter === 0, JSON.stringify(r));
await closeModal();
// 목표는 전장 알림 줄의 '다음 목표' 한 줄 + 우편함(2026-11-13 정리 — 예전엔 추천 1 + 목표 2 핀이 다퉜다)
// 2026-12-21 목표 배너는 처음 보인 뒤 10초가 지나면 빨간 점(.goal-dot)으로 접힌다(53b15cff) — 펼친 줄이든 접힌 점이든 목표는 하나
r = await page.evaluate(() => ({ goals: [...document.querySelectorAll(".battle-alert-stack > .battle-alert, .battle-alert-stack > .goal-dot")].map((el) => el.querySelector("b")?.textContent ?? (el.getAttribute("aria-label") ?? "").replace(/^다음 목표 · /, "")), inbox: (window.__huntState?.()?.inbox ?? []).length }));
ok("#3 다음 목표 한 줄 (+ 우편함)", r.goals.length === 1 && r.goals[0].length > 2, `${r.goals.join(" / ")} · 우편함 ${r.inbox}`);
await clickText(".titans-tabs button", "스킬");
await sleep(400);
const before = await page.evaluate(() => document.querySelector(".skill-preset-card small")?.textContent);
await page.evaluate(() => document.querySelector(".skill-auto-equip")?.click());
await sleep(500);
r = await page.evaluate((h) => { const t = JSON.parse(localStorage.getItem(`dodgebullets:titans:${h}`)); return { eq: t.skillInventory.equipped, preview: document.querySelector(".skill-preset-card small")?.textContent }; }, H);
// 자동 장착(2026-11-19, 프리셋 대신): 배운 strike · crit · clone 이 각 칸 유일한 후보 → 시동기 strike · 연계 A crit · 연계 B clone
ok("#5 자동 장착 → 배운 스킬만 칸마다 장착", r.eq.starter === "strike" && r.eq.linkA === "crit" && r.eq.linkB === "clone" && Object.values(r.eq).every((id) => ["strike", "crit", "clone"].includes(id)), JSON.stringify(r.eq));
ok("#5 예상 DPS 보정 갱신", /\+\d+%/.test(r.preview ?? "") && r.preview !== before, `${before} → ${r.preview}`);
if (ALLIES_ON) {
await clickText(".titans-bottom-nav button", "동료");
await sleep(400);
r = await page.evaluate(() => ({ chips: [...document.querySelectorAll(".role-filter button")].map((b) => b.textContent), rec: !!document.querySelector(".recommend-party") }));
ok("#4 역할 필터 4종+전체", r.chips.join(",") === "전체,근딜,원딜,탱커,힐러", r.chips.join(","));
await clickText(".role-filter button", "원딜");
await sleep(300);
// 2026-10-08: 도감이 4~6장씩 쪽으로 나뉘어 화면의 카드 수는 늘 한 쪽 분량이다 — 필터 결과 수는 data-roster-count 로 잰다
const rosterCount = () => page.evaluate(() => Number(document.querySelector(".ally-roster-grid")?.getAttribute("data-roster-count") ?? document.querySelectorAll(".ally-card").length));
const rangedCount = await rosterCount();
await clickText(".role-filter button", "전체");
await sleep(300);
const allCount = await rosterCount();
ok("#4 필터가 카드 수를 줄임", rangedCount > 0 && rangedCount < allCount, `${rangedCount}/${allCount}`);
await clickText(".recommend-party", "추천");
// 저장이 바뀔 때까지(최대 6초) — 전체 검사 부하에서 0.6초 안에 옛 편성(mia,leon)을 읽었다(2026-11-02)
for (let i = 0; i < 30; i += 1) { await sleep(200); r = await page.evaluate((h) => JSON.parse(localStorage.getItem(`dodgebullets:progression:v1:${h}`)).partyIds, H); if (r.length >= 3) break; }
ok("#4 추천 편성 → 원거리 2명 보장", r.length >= 3 && r.filter((id) => ["leon", "sera"].includes(id)).length >= 2, r.join(","));
} else {
  // 동료는 콘텐츠에서 뺐다(2026-12-17, progression/contentCut) — 하단 메뉴에 동료 단추가 없다
  r = await page.evaluate(() => [...document.querySelectorAll(".titans-bottom-nav button")].map((b) => b.textContent.trim()));
  ok("#4 동료 콘텐츠 꺼짐: 하단 메뉴에 동료 단추가 없다", r.length > 0 && !r.some((t) => t.includes("동료")), r.join(","));
}
// 개발 서버는 테스트 모드(전부 해금)가 기본 켜짐이라 유료 상품 잠금이 풀린다 — #14 는 실제 해금 규칙(test-phase=0 · qa-mode=0)으로 같은 출석 0일 저장을 다시 심는다
await seed({ version: 5, onboardingStep: 4, level: 5, exp: 800, attendanceStreak: 0, redGems: 500, sharedCoins: 10000, titanBestStage: 6, pioneeredArea: 2, dodgeBestStage: 2, idleClaimedAt: now, updatedAt: now }, { stage: 6, bestStage: 6, gold: 50000, heroes: {}, lastActiveAt: now }, { "dodgebullets:test-phase": "0", "dodgebullets:qa-mode": "0" });
await clickText(".titans-bottom-nav button", "상점");
await sleep(400);
const catBtns = await page.evaluate(() => [...document.querySelectorAll(".titans-shop button, .premium-category button")].map((b) => b.textContent.trim()).filter((t) => t.length < 8).slice(0, 8));
await clickText("button", "패키지");
await sleep(400);
r = await page.evaluate(() => ({ activeCat: [...document.querySelectorAll("button.on")].map((b) => b.textContent.trim()).filter((x) => x.length < 6), note: !!document.querySelector(".paid-gate-note"), paid: [...document.querySelectorAll(".premium-product-card")].filter((c) => /모험가 세트|캐릭터:|월정액/.test(c.textContent)).length }));
ok("#14 출석 0일: 유료 패키지 숨김 + 안내", r.note && r.paid === 0, JSON.stringify(r) + " cats=" + catBtns.join("/"));
await clickText(".settings-toggle", "설정");   // 2026-10-14: 설정 버튼이 하단 바로 옮겨가 DOM 끝에 있다
await sleep(400);
await page.evaluate(() => document.querySelector('.settings-more[aria-expanded="false"]')?.click()); await sleep(200);
r = await page.evaluate(() => document.querySelector(".menu-badge-warn")?.textContent);
ok("#13 세이브 백업 '권장' 배지", r === "권장", r);
// 대장간 = 장비 성장 → 장비창 '.equip-forge-link' → 대장간 허브 작업장(2026-12-21). 작업장은 STAGE 14 부터 열려 그 위 저장을 따로 심는다. 정제 안내는 작업장 '무기 단계'(ForgeGame forge 탭)의 검 강화 판에 있다(12-21 부터 캐릭터마다 무기 하나 · 기본 활 캐릭터는 무기 판이 달라 검 캐릭터로 심는다)
await seed({ version: 5, onboardingStep: 4, level: 20, titanBestStage: 15, pioneeredArea: 3, enhancementMaterials: 12, idleClaimedAt: now, updatedAt: now, equippedWeaponKind: "sword", activeCharacter: "obsidian", ownedCharacters: ["obsidian"] }, { stage: 15, bestStage: 15, gold: 50000, heroes: {}, totalTaps: 0, lastActiveAt: now });
await page.evaluate(() => [...document.querySelectorAll(".titans-growth-tabs button, .titans-bottom-nav button")].find((b) => /장비 성장|^장비$/.test(b.textContent.trim()))?.click()); await sleep(500);
await page.evaluate(() => document.querySelector(".equip-forge-link")?.click());
for (let i = 0; i < 60 && !(await page.$(".smithy-tab-work")); i += 1) await sleep(100);
await page.evaluate(() => document.querySelector(".smithy-tab-work")?.click()); await sleep(400);
await page.evaluate(() => document.querySelector('.smithy-work-card[data-work="forge"] button')?.click());
for (let i = 0; i < 60 && !(await page.$(".forge-refine-note")); i += 1) await sleep(100);
r = await page.evaluate(() => document.querySelector(".forge-refine-note")?.textContent ?? "");
ok("#9 대장간 재료 정제 안내", /정제/.test(r), r);
await page.evaluate(() => document.querySelector(".forge-back")?.click()); await sleep(1500);   // 대장간 화면을 닫고 사냥터로(다음 단계가 페이지를 다시 연다)

// ── C. 저사양 모드 ──
await page.evaluateOnNewDocument(() => { Object.defineProperty(navigator, "hardwareConcurrency", { get: () => 2 }); });
await page.goto(BASE, { waitUntil: "load" });   // 2026-12-30 목장에서 시작한 뒤로 networkidle0 이 30초를 넘기는 판이 있다 — 아래 2.2초 대기로 충분하다
await sleep(2200);
await closeModal();
r = await page.evaluate(() => ({ low: document.querySelector(".titans-layer")?.classList.contains("perf-low"), idleAnim: document.querySelector(".ally-idle") ? getComputedStyle(document.querySelector(".ally-idle")).animationName : "n/a" }));
ok("#12 저사양(코어2) → perf-low + 호흡 애니 제거", r.low === true && (r.idleAnim === "none" || r.idleAnim === "n/a"), JSON.stringify(r));

// ── D. 성문 방어 슬로모 튜토리얼 ──
await page.evaluate((h) => { const k = `dodgebullets:progression:v1:${h}`; const p = JSON.parse(localStorage.getItem(k)); p.dodgeBestStage = 1; p.claimedRewards = []; p.onboardingStep = 4; localStorage.setItem(k, JSON.stringify(p)); }, H);
await page.goto(BASE, { waitUntil: "load" });   // 2026-12-30 목장에서 시작한 뒤로 networkidle0 이 30초를 넘기는 판이 있다 — 아래 2.2초 대기로 충분하다
await sleep(2200);
await closeModal();
await openDodge();
await clickText(".exp-menu-tabs button", "출전"); await sleep(500);
await clickText("button", "스테이지");   // 첫 칸 시작 단추(verify-weapons-play 와 같은 고르기)
await sleep(1800);
r = await page.evaluate((h) => ({ tut: !!document.querySelector(".dodge-tutorial"), claimed: JSON.parse(localStorage.getItem(`dodgebullets:progression:v1:${h}`)).claimedRewards.includes("dodge-tutorial") }), H);
ok("#6 첫 원정 슬로모 튜토리얼 표시 + 1회 기록", r.tut && r.claimed, JSON.stringify(r));
await sleep(7000);
r = await page.evaluate(() => !!document.querySelector(".dodge-tutorial"));
ok("#6 7초 후 튜토리얼 종료", r === false);

// ── E. 비트 ──
await page.goto(BASE, { waitUntil: "load" });   // 2026-12-30 목장에서 시작한 뒤로 networkidle0 이 30초를 넘기는 판이 있다 — 아래 2.2초 대기로 충분하다
await sleep(2200);
await closeModal();
if (BEAT_ON) {
await openContent("비트 수련");
await sleep(1500);
// 싱크 보정 UI는 사용자 개편에서 제거됐다(곡 오디오 시계를 직접 판정 기준으로 사용). 상중하 없음 + 곡별 커버 이미지를 확인한다
r = await page.evaluate(() => ({ diff: !!document.querySelector(".beat-difficulty"), cards: document.querySelectorAll(".schedule-card").length, covers: [...document.querySelectorAll(".schedule-cover")].filter((i) => i.complete && i.naturalWidth > 0).length }));
ok("#7 비트 메뉴: 상중하 없음 + 곡별 커버 이미지", !r.diff && r.cards > 0 && r.covers === r.cards, JSON.stringify(r));
} else {
  // 비트 수련은 콘텐츠에서 뺐다(2026-12-18) — 모험 목록에 없고 비트 화면이 뜨지 않는다
  const opened = await openContent("비트 수련").then(() => true, () => false);
  await sleep(800);
  r = await page.evaluate(() => ({ beat: !!document.querySelector(".schedule-card, .beat-layer"), text: /비트 수련|전장의 북/.test(document.body.innerText) }));
  ok("#7 비트 수련 콘텐츠 꺼짐: 모험에 없고 비트 화면이 뜨지 않는다", !r.beat && !r.text, JSON.stringify({ opened, ...r }));
}

ok("런타임 에러 0건", errors.length === 0, errors.join(" | "));
await browser.close();
for (const [s, n, d] of results) console.log(s, n, d ? "— " + d : "");
console.log(results.every((x) => x[0] === "PASS") ? "\nALL PASS" : `\n${results.filter((x) => x[0] === "FAIL").length} FAIL`);
