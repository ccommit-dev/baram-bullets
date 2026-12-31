/**
 * 사냥터 위 UI 끼리 안 겹친다 — 폰 화면 기준 (2026-11-04, 사용자: "자동사냥이나 다음스테이지 · 오른쪽 하단 퀘스트 ui 팝업 위치 모바일 기준 겹치는 거 없게 · 퀘스트 탭 맨 왼쪽")
 *   node scripts/verify-hud-layout.mjs [캡처 폴더]   (vite dev 서버 5173 필요 · BASE 로 바꿀 수 있다)
 * 2판 (2026-12-31, 사용자: "UI 모두 네모나게 간격 맞춰서") — 옆 보기는 개발 서버에만 남아, 실제 게임인 위에서 보기를 재도록 바꿨다.
 *   위에서 보기 HUD 네모 칸(src/ui/hudSquare1231.css): 왼쪽 줄(돌발 퀘스트 얼굴 칸 + 목표 알약 한 줄 · 유료 칸 · 무기 강화 · 자동 · 배속)과 오른쪽 줄(알림 · 목장 · 구르기 · 스킬)이 화면 끝 8px,
 *   칸끼리 안 겹치고, 화면 밖이나 하단 메뉴 밑으로 안 나간다. 변신 아치는 캐릭터 칸에 일부러 내려앉으니 하단 메뉴와의 겹침은 뺀다.
 *   옛 판의 "스킬 네 칸 · 몸 겹침 · 성장 탭 맨 왼쪽 퀘스트"는 옆 보기 대열 기준이라 뺐다(위에서 보기는 스킬 상한만큼 · 동료 DOM 없음 · 성장 탭은 목장 하나).
 */
import { launchBrowser } from "./launch-browser.mjs";
// 저장 심기는 게임 없는 favicon 페이지에서 — 떠 있는 게임이 비동기로 옛 저장을 써 심은 값을 덮었다(전체 실행에서만 드물게: 골드 31 · 표본 0 · 창을 심었는데 검, 2026-11-04)
const OUT = process.argv[2], BASE = process.env.BASE ?? "http://localhost:5173", H = "mock-local-dev";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = []; const ok = (n, c, d = "") => results.push([c ? "PASS" : "FAIL", n, d]);
const browser = await launchBrowser({ args: ["--no-sandbox", "--disable-gpu"] });
const SCREENS = [["iPhone 카톡", 390, 664], ["iPhone SE", 375, 553], ["안드로이드 작은", 360, 640], ["좁은 폰", 320, 640], ["iPhone 긴", 390, 844], ["Max", 430, 932]];
// 하나씩 있는 칸 · 여럿 있는 칸(번호를 붙인다)
const ONE = { 목표: ".titans-field > .battle-alert-stack > :is(.goal-dot, .battle-alert)", 돌발: ".titans-field > .td-stage-npc", 알림: ".titans-field > .inbox-btn", 목장: ".titans-growth-tabs > .rail-hub", 무기강화: ".titans-field > .hud-best-upgrade", 자동: ".battle-qol > .qol-btn[data-auto]", 배속: ".battle-qol > .qol-speed", 평타: ".titans-skill-dock > .td-attack", 구르기: ".titans-field > .td-roll", 변신: ".titans-bottom-nav > .td-awaken" };
const MANY = { 유료: ".hud-paid-stack > .hud-paid-btn", 스킬: ".titans-skill-dock > .titans-skill", 자동스킬: ".auto-skill-row > .auto-skill" };
const LEFT = ["돌발", "유료1", "무기강화", "자동"], RIGHT = ["알림", "목장", "구르기", "스킬1"];
const probe = ({ one, many, left, right }) => {
  const field = document.querySelector(".titans-field.view-top"); if (!field) return null;
  const vis = (e) => { if (!e || !e.getClientRects().length) return null; const cs = getComputedStyle(e); if (cs.visibility === "hidden" || cs.display === "none" || Number(cs.opacity) < 0.1) return null; const r = e.getBoundingClientRect(); return r.width < 2 || r.height < 2 ? null : { l: r.left, r: r.right, t: r.top, b: r.bottom }; };
  const boxes = {};
  for (const [k, s] of Object.entries(one)) { const b = vis([...document.querySelectorAll(s)].find((e) => vis(e))); if (b) boxes[k] = b; }
  for (const [k, s] of Object.entries(many)) [...document.querySelectorAll(s)].map(vis).filter(Boolean).forEach((b, i) => { boxes[`${k}${i + 1}`] = b; });
  const overlap = (a, b) => Math.min(a.r, b.r) - Math.max(a.l, b.l) > 1 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 1;
  const names = Object.keys(boxes), hits = [];
  for (let i = 0; i < names.length; i += 1) for (let j = i + 1; j < names.length; j += 1) if (overlap(boxes[names[i]], boxes[names[j]])) hits.push(`${names[i]}×${names[j]}`);
  const nav = document.querySelector(".titans-bottom-nav")?.getBoundingClientRect();
  const out = names.filter((k) => k !== "변신").filter((k) => { const b = boxes[k]; return b.l < -1 || b.r > innerWidth + 1 || b.t < 0 || (nav && b.b > nav.top + 1); });
  const edge = (k, side) => (boxes[k] ? Math.round(side === "l" ? boxes[k].l : innerWidth - boxes[k].r) : null);
  const goal = boxes.목표, npc = boxes.돌발;
  const goalRow = goal && npc ? (Math.abs(goal.t - npc.t) < 2 ? { row: 1, gap: Math.round(goal.l - npc.r) } : { row: 2, left: Math.round(goal.l) }) : null;
  return { hits, out, names, goalRow, left: Object.fromEntries(left.map((k) => [k, edge(k, "l")])), right: Object.fromEntries(right.map((k) => [k, edge(k, "r")])) };
};
for (const [name, w, h] of SCREENS) {
  const page = await browser.newPage();
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const errors = []; page.on("pageerror", (e) => errors.push(String(e.message).slice(0, 160)));
  const now = Date.now();
  // 무기 강화 단추는 살 수 있을 때만 보인다(huntCalm.css) — 골드를 넉넉히. 돌발 퀘스트 · 유료 칸이 같이 서는 40층 저장
  const progress = { version: 5, onboardingStep: 4, level: 40, redGems: 5000, sharedCoins: 500000, enhancementMaterials: 2000, titanBestStage: 40, pioneeredArea: 5, idleClaimedAt: now, updatedAt: now, partyIds: [], partyCap: 4, sessionCount: 9, claimedRewards: ["dodge-tutorial", "welcome-gift", "story:karaburan-rescue"], lastSessionAt: now - 3 * 86400000, lastPlayedAt: now - 3 * 86400000 };
  const titans = { stage: 22, bestStage: 40, gold: 2000000, heroes: {}, autoSkill: true, skillInventory: { learned: ["strike", "crit", "clone", "thunderLink", "meteor"], levels: { strike: 3, crit: 1, clone: 1, thunderLink: 1, meteor: 1 }, equipped: { starter: "strike", linkA: "crit", linkB: "thunderLink", finisher: "meteor" }, skillCores: 30 }, lastActiveAt: now };
  await page.goto(`${BASE}/favicon.png`, { waitUntil: "domcontentloaded" }); await page.evaluate((s) => { localStorage.clear(); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); location.href = "/"; }, {
    [`dodgebullets:progression:v1:${H}`]: JSON.stringify(progress), [`dodgebullets:titans:${H}`]: JSON.stringify(titans), "dodge-bullets:soundEnabled": "0", "dodgebullets:qa-gems": "0", "dodgebullets:test-phase": "0",
    [`dodgebullets:attendance:v1:${H}`]: JSON.stringify({ lastClaimDate: new Date().toLocaleDateString("sv-SE"), totalDays: 3, consecutiveDays: 3 }),
    "hunt-view": "top", "hunt-rail-folded": "0",
  }).catch(() => {});
  await page.waitForNavigation({ waitUntil: "load", timeout: 90000 }).catch(() => {});
  await page.waitForSelector(".titans-field", { timeout: 90000 }).catch(() => {});
  await sleep(2000);
  // 켜면 목장에서 시작한다(2026-12-30) — 뜬 창과 목장(×)을 닫고 사냥터를 본다. 알림 단추는 "받기" 딱지를 달 수 있어 빼고 누른다(누르면 알림 창이 떠 사냥이 멈춘다)
  for (let k = 0; k < 5; k += 1) { await page.evaluate(() => { document.querySelector(".rebalance-modal")?.click(); document.querySelector(".idle-claim")?.click(); if (document.querySelector(".ger-camp")) document.querySelector(".hub-sheet-close")?.click(); document.querySelector(".boss-pick-skip")?.click(); [...document.querySelectorAll("button:not(.inbox-btn)")].filter((x) => !x.closest(".titans-bottom-nav, .titans-header, .titans-field")).find((x) => /^(닫기|확인|나중에|받기)$/.test(x.textContent.trim()))?.click(); }); await sleep(300); }
  await page.waitForSelector(".titans-field.view-top .titans-skill-dock", { timeout: 60000 }).catch(() => {});
  await sleep(1500);
  const hitAll = new Set(), outAll = new Set(), namesAll = new Set(); let sample = null;
  for (let i = 0; i < 24; i += 1) {
    const s = await page.evaluate(probe, { one: ONE, many: MANY, left: LEFT, right: RIGHT });
    if (s) { sample = s; s.names.forEach((n) => namesAll.add(n)); s.hits.forEach((x) => hitAll.add(x)); s.out.forEach((x) => outAll.add(x)); }
    await sleep(120);
  }
  if (OUT) await page.screenshot({ path: `${OUT}/hud-layout-${w}x${h}.png` });
  const label = `[${name} ${w}×${h}]`;
  const need = ["목표", "알림", "목장", "자동", "배속", "평타", "스킬1", "구르기", "변신"].filter((n) => !namesAll.has(n));
  ok(`${label} 위에서 보기 HUD 칸이 다 보인다`, !!sample && need.length === 0, need.length ? `안 보임: ${need.join(", ")}` : [...namesAll].join(" "));
  ok(`${label} HUD 칸끼리 안 겹친다`, !!sample && hitAll.size === 0, [...hitAll].slice(0, 6).join(" · "));
  ok(`${label} HUD 칸이 화면 밖 · 하단 메뉴 밑으로 안 나간다(변신 아치 빼고)`, !!sample && outAll.size === 0, [...outAll].join(" · "));
  const edges = sample ? [...Object.entries(sample.left), ...Object.entries(sample.right)].filter(([, v]) => v !== null && Math.abs(v - 8) > 1) : [["표본 없음", null]];
  ok(`${label} 왼쪽 줄 · 오른쪽 줄이 화면 끝 8px`, edges.length === 0, edges.map(([k, v]) => `${k} ${v}px`).join(" · ") || JSON.stringify({ ...sample?.left, ...sample?.right }));
  // 목표 알약은 돌발 퀘스트 얼굴 칸 오른쪽 6px(한 줄 · 12-31 라이브 재테스트 P2-1). 폭 339px 이하는 얼굴이 아래 줄이고 알약이 끝 8px
  const gr = sample?.goalRow;
  ok(`${label} 목표 알약 · 돌발 퀘스트 얼굴이 한 줄(사이 6px · 좁으면 두 줄 끝 8px)`, !!gr && (gr.row === 1 ? Math.abs(gr.gap - 6) <= 1 && w > 339 : Math.abs(gr.left - 8) <= 1 && w <= 339), JSON.stringify(gr));
  const tn = await page.evaluate(() => { const r = (q) => document.querySelector(q)?.getBoundingClientRect(); const t = r(".titans-growth-tabs"), n = r(".titans-bottom-nav"); return t && n ? Math.round(t.bottom - n.top) : null; });
  ok(`${label} 성장 탭(목장)이 하단 메뉴에 안 가린다`, tn !== null && tn <= 2, `${tn}px`);
  ok(`${label} 페이지 오류 없음`, errors.length === 0, errors.join(" | "));
  await page.close();
}
await browser.close();
for (const [s, n, d] of results) console.log(`${s} ${n}${d ? ` — ${d}` : ""}`);
const fail = results.filter((r) => r[0] === "FAIL").length;
console.log(fail ? `${fail} FAIL` : "ALL PASS");
process.exit(fail ? 1 : 0);
