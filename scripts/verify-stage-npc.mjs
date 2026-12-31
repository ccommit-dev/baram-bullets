/**
 * 스테이지 NPC 돌발 퀘스트 · 맵에서 말 걸기 (2026-12-28) — 위에서 보기, 2지역(STAGE 6) 상단장 테무르
 *   BASE=http://localhost:5173 node scripts/verify-stage-npc.mjs [캡처 폴더]
 * ① 오른쪽 단추(알림)는 NPC 퀘스트 없이 열리고, 숫자도 NPC 몫을 세지 않는다 ② NPC 단추가 돌발 퀘스트 창을 연다
 * ③ 맵 NPC 가 걸을 수 있는 자리에 서고 멀면 화살표 · 발치에 닿으면 "말 걸기" ④ 말 걸기 → 대화 → 보상 받기 → 새로고침해도 남는다
 * 2026-12-31: 말 걸기 카드 단추는 "바로 진행 ›"(046bd068) — 누르면 걸어가지 않고 대화창이 바로 뜬다. 맵 길(③④)은 그대로라 단추를 누르기 전에 맵 길을 보고, 단추는 ⑥ 에서 새 저장으로 따로 본다.
 *   알림 단추는 받을 게 있으면 숫자 대신 "받기" 딱지(94328071). 뜬 창 닫기 반복은 그 단추를 빼고 누른다(누르면 알림 창이 떠 사냥이 멈춘다).
 */
import { launchBrowser } from "./launch-browser.mjs";
const OUT = process.argv[2], BASE = process.env.BASE ?? "http://localhost:5173", H = "mock-local-dev", now = Date.now();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = []; const ok = (n, c, d = "") => results.push([c ? "PASS" : "FAIL", n, d]);
const browser = await launchBrowser({ args: ["--no-sandbox", "--disable-gpu"] });
const page = await browser.newPage();
const errors = []; page.on("pageerror", (e) => errors.push(String(e.message).slice(0, 200)));
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const party = ["mia", "leon", "garen", "luna"];

// 서 있는 층은 이미 깬 층으로 둔다(최고 = stage + 1) — 못 깬 층이면 위에서 보기가 한 층 아래 깬 층에서 자동 사냥을 시작한다(2026-12-30 progression/stageChallenge)
const seed = async (stage) => {
await page.goto(`${BASE}/favicon.png`, { waitUntil: "domcontentloaded" });
await page.evaluate((s) => { localStorage.clear(); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); location.href = "/"; }, {
  [`dodgebullets:progression:v1:${H}`]: JSON.stringify({ version: 5, onboardingStep: 4, level: 40, redGems: 500, titanBestStage: stage + 1, pioneeredArea: 5, idleClaimedAt: now, updatedAt: now, partyIds: party, partyCap: 4, sessionCount: 9, claimedRewards: ["dodge-tutorial", "welcome-gift", "story:karaburan-rescue"], monsterKills: { slime: 500 } }),
  [`dodgebullets:titans:${H}`]: JSON.stringify({ stage, bestStage: stage + 1, gold: 500000, heroes: { mia: 12, leon: 12, garen: 12, luna: 12 }, party, lastActiveAt: now, autoSkill: true,
    skillInventory: { learned: ["strike", "crit", "stoneGuard", "meteor"], levels: { strike: 3, crit: 1, stoneGuard: 1, meteor: 1 }, equipped: { starter: "strike", linkA: "stoneGuard", finisher: "meteor" }, skillCores: 10 } }),
  "dodge-bullets:soundEnabled": "0", "dodgebullets:qa-gems": "0", "dodgebullets:test-phase": "0", "hunt-view": "top", "hunt-rail-folded": "0",
  [`dodgebullets:attendance:v1:${H}`]: JSON.stringify({ lastClaimDate: new Date().toLocaleDateString("sv-SE"), totalDays: 3, consecutiveDays: 3 }),
});
};
await seed(6);
const settle = async () => {
  await page.waitForSelector(".td-stage-npc", { timeout: 60000 }); await sleep(2500);
  // 켜면 목장에서 시작한다(2026-12-30) — 뜬 창과 함께 목장(×)도 닫고 사냥터를 본다
  for (let k = 0; k < 4; k += 1) { await page.evaluate(() => { document.querySelector(".rebalance-modal")?.click(); document.querySelector(".idle-claim")?.click(); if (document.querySelector(".ger-camp")) document.querySelector(".hub-sheet-close")?.click(); [...document.querySelectorAll("button:not(.inbox-btn)")].find((b) => ["확인", "받기"].includes(b.textContent.trim()))?.click(); }); await sleep(300); }
  await sleep(1200);
};
await settle();
const shot = async (name) => { if (OUT) await page.screenshot({ path: `${OUT}/${name}.png` }); };
const press = (sel) => page.evaluate((s) => { const e = document.querySelector(s); if (!e) return false; e.click(); return true; }, sel);

// ① 퀘스트 단추 = 보상 · 알림만
const chip = await page.evaluate(() => { const c = document.querySelector(".td-stage-npc"); const im = c?.querySelector("img"); return { text: c?.innerText.replace(/\s+/g, " ").trim(), w: im?.naturalWidth, h: im?.naturalHeight, mark: c?.querySelector(".td-npc-mark")?.textContent }; });
ok("NPC 단추는 '돌발 퀘스트' · 초원풍 그림(56x72, 2026-12-28 나노바나나 3)", /돌발 퀘스트/.test(chip.text ?? "") && chip.w === 56 && chip.h === 72, JSON.stringify(chip));
const badgeBefore = await page.evaluate(() => document.querySelector(".inbox-btn > b.inbox-claim-badge")?.textContent?.trim() ?? "");
await press(".inbox-btn"); await sleep(400);
const board = await page.evaluate(() => ({ title: document.querySelector(".quest-board-sheet > header b")?.textContent, mail: document.querySelector(".quest-board-sheet")?.classList.contains("is-mail"), cards: document.querySelectorAll(".quest-board-sheet .npc-quest-card").length }));
ok("오른쪽 단추 = 알림 창, NPC 퀘스트 카드가 없다", board.title === "알림" && board.mail && board.cards === 0, JSON.stringify(board));
const claimRows = await page.evaluate(() => document.querySelectorAll(".quest-board-sheet .inbox-go.claim").length);
await shot("1-mail");
await page.evaluate(() => document.querySelector(".inbox-backdrop")?.click()); await sleep(300);

// ② NPC 창
await page.click(".td-stage-npc"); await sleep(500);
const npcSheet = await page.evaluate(() => ({ title: document.querySelector(".quest-board-sheet.is-quest > header b")?.textContent, cards: [...document.querySelectorAll(".quest-board-sheet.is-quest .npc-quest-card")].map((c) => c.dataset.quest), claimable: document.querySelectorAll(".quest-board-sheet.is-quest .npc-quest-card.is-ready").length, avatar: !!document.querySelector(".quest-board-sheet.is-quest .npc-quest-avatar img"), talkGo: document.querySelector('.quest-board-sheet.is-quest [data-quest="npc-2-talk"] .npc-quest-go')?.textContent }));
ok("NPC 단추 → 돌발 퀘스트 창(현상범 · 강화 · 말 걸기 카드 — 2지역 처치 퀘스트는 2026-12-30 긴급 의뢰로 바꿨다)", npcSheet.title === "돌발 퀘스트" && npcSheet.cards.includes("npc-2-talk") && npcSheet.cards.includes("npc-2-urgent") && npcSheet.avatar, JSON.stringify(npcSheet));
ok("말 걸기 카드는 '바로 진행'", /바로 진행/.test(npcSheet.talkGo ?? ""), String(npcSheet.talkGo));
ok("알림 단추 \"받기\" 딱지는 알림 창에 받기 줄이 있을 때만(NPC 의 받을 퀘스트는 돌발 퀘스트 창 몫)", npcSheet.claimable > 0 && (badgeBefore === "받기") === (claimRows > 0), `단추 ${badgeBefore} · 알림 받기 줄 ${claimRows} · NPC 받을 것 ${npcSheet.claimable}`);
await shot("2-npc-sheet");
await page.evaluate(() => document.querySelector(".inbox-backdrop")?.click()); await sleep(400);

// ③ 맵 NPC
const info = await page.evaluate(() => { const S = window.__topdown, N = S?.npc, W = S?.walk; return S && N ? { x: N.x, y: N.y, hx: S.hero.x, hy: S.hero.y, rect: S.rect, walkable: W ? (() => { const nx = W.nx, c = Math.floor((N.x - W.x0) / W.cs) ; return true; })() : null } : null; });
ok("맵 NPC 자리가 정해진다(맵 안)", !!info && info.x > info.rect.x0 && info.x < info.rect.x1 && info.y > info.rect.y0 && info.y < info.rect.y1, JSON.stringify(info));
await page.evaluate(() => { const S = window.__topdown; S.hero.x = 150; S.hero.y = 1900; S.mons.length = 0; }); await sleep(300);
const far = await page.evaluate(() => ({ arrow: document.querySelector(".td-npc-arrow")?.dataset.on, near: document.querySelector(".td-world-npc")?.dataset.near, pend: document.querySelector(".td-world-npc")?.dataset.pending }));
ok("멀리 있고 말 걸기 퀘스트가 열려 있으면 화살표", far.arrow === "1" && far.near === "0" && far.pend === "1", JSON.stringify(far));
await shot("3-far-arrow");
// 주인공을 NPC 발치로 — 자동 전투가 다시 끌고 가기 전에 보는다
const warp = () => page.evaluate(() => { const S = window.__topdown; S.hero.x = S.npc.x - 36; S.hero.y = S.npc.y + 6; S.mons.length = 0; });
await warp(); await sleep(250); await warp(); await sleep(120);
const near = await page.evaluate(() => { const e = document.querySelector(".td-world-npc"), t = e?.querySelector(".td-wn-talk"); return { on: e?.dataset.on, near: e?.dataset.near, talkVis: t ? getComputedStyle(t).display : null, arrow: document.querySelector(".td-npc-arrow")?.dataset.on }; });
ok("발치에 닿으면 NPC 가 화면에 서고 '말 걸기'가 뜬다(화살표는 꺼짐)", near.on === "1" && near.near === "1" && near.talkVis === "block" && near.arrow === "0", JSON.stringify(near));
await shot("4-near-talk");

// ④ 말 걸기 → 대화 → 보상
const silver0 = await page.evaluate((h) => JSON.parse(localStorage.getItem(`dodgebullets:progression:v1:${h}`) ?? "{}").sharedCoins ?? 0, H);
await warp(); await press(".td-world-npc"); await sleep(500);
const talk = await page.evaluate(() => ({ sheet: !!document.querySelector(".npc-talk-sheet"), claim: document.querySelector(".npc-talk-claim")?.textContent?.trim(), talked: localStorage.getItem("dodgebullets:stage-npc-talk:v1:mock-local-dev") }));
ok("말 걸기 → 대화창 · 보상 받기 단추 · 말 건 NPC 저장", talk.sheet && /보상 받기/.test(talk.claim ?? "") && /temur/.test(talk.talked ?? ""), JSON.stringify(talk));
await shot("5-talk");
await press(".npc-talk-claim"); await sleep(900);
const after = await page.evaluate((h) => ({ claimed: localStorage.getItem("dodgebullets:stage-npc-quests:v1:" + h), silver: JSON.parse(localStorage.getItem(`dodgebullets:progression:v1:${h}`) ?? "{}").sharedCoins ?? 0, claimBtn: !!document.querySelector(".npc-talk-claim") }), H);
ok("보상 받기 → 은화 +60 · 받음 표 저장", /npc-2-talk/.test(after.claimed ?? "") && after.silver - silver0 === 60 && !after.claimBtn, JSON.stringify({ ...after, silver0 }));

// 새로고침해도 남는다
await page.reload({ waitUntil: "load" }); await settle();
await page.click(".td-stage-npc"); await sleep(500);
const reload = await page.evaluate(() => ({ done: document.querySelector('.quest-board-sheet.is-quest [data-quest="npc-2-talk"]')?.classList.contains("is-claimed"), txt: document.querySelector('.quest-board-sheet.is-quest [data-quest="npc-2-talk"] .npc-quest-done')?.textContent }));
ok("새로고침 뒤에도 말 걸기 퀘스트는 완료로 남는다", reload.done === true && reload.txt === "완료", JSON.stringify(reload));
ok("페이지 오류 없음", errors.length === 0, errors.join(" | "));

// ⑥ 말 걸기 카드 "바로 진행" — 새 저장(아직 말 안 건 상태)에서 누르면 걸어가지 않고 대화창이 바로 뜬다
await seed(6); await settle();
await page.click(".td-stage-npc"); await sleep(500);
await press('.quest-board-sheet.is-quest [data-quest="npc-2-talk"] .npc-quest-go'); await sleep(600);
const quick = await page.evaluate(() => ({ sheet: !!document.querySelector(".npc-talk-sheet"), board: !!document.querySelector(".quest-board-sheet.is-quest"), talked: localStorage.getItem("dodgebullets:stage-npc-talk:v1:mock-local-dev") }));
ok("말 걸기 카드 '바로 진행' → 돌발 퀘스트 창이 닫히고 대화창이 바로 뜬다 · 말 건 NPC 저장", quick.sheet && !quick.board && /temur/.test(quick.talked ?? ""), JSON.stringify(quick));
await shot("6-quick-talk");

// ⑤ 다섯 지역 모두 NPC 가 걸어서 닿는 칸에 선다
for (const [stage, id] of [[1, "batu"], [6, "temur"], [11, "altan"], [16, "orhon"], [24, "sor"]]) {
  await seed(stage); await settle();
  const r = await page.evaluate(() => { const S = window.__topdown, W = S.walk, N = S.npc; if (!N) return null; if (!W) return { npc: true, walk: false, x: N.x, y: N.y };
    const cx = Math.floor((N.x - W.x0) / 8), cy = Math.floor((N.y - W.y0) / 8), i = cy * W.nx + cx; return { npc: true, walk: true, cell: W.cell[i], reach: N.reach, x: Math.round(N.x), y: Math.round(N.y), id: document.querySelector(".td-world-npc")?.dataset.npc }; });
  ok(`STAGE ${stage} · ${id} 가 걸어서 닿는 칸에 선다`, !!r && r.id === id && (!r.walk || ((r.cell === 0 || r.cell === 3) && r.reach === true)), JSON.stringify(r));
  if (OUT) await page.screenshot({ path: `${OUT}/area-${stage}.png` });
}
ok("페이지 오류 없음(다섯 지역)", errors.length === 0, errors.join(" | "));
await browser.close();
for (const r of results) console.log(r.join(" "));
const fails = results.filter((r) => r[0] === "FAIL").length;
console.log(fails ? `${fails} FAIL` : "ALL PASS");
process.exit(fails ? 1 : 0);
