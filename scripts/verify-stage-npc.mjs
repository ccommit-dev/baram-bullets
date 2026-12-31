/**
 * 스테이지 NPC 돌발 퀘스트 · 맵에서 말 걸기 (2026-12-28) — 위에서 보기, 2지역(STAGE 6) 상단장 테무르
 *   BASE=http://localhost:5173 node scripts/verify-stage-npc.mjs [캡처 폴더]
 * ① 오른쪽 단추(알림)는 NPC 퀘스트 없이 열리고, 숫자도 NPC 몫을 세지 않는다 ② NPC 단추가 돌발 퀘스트 창을 연다
 * ③ 맵 NPC 가 걸을 수 있는 자리에 서고 멀면 화살표 · 발치에 닿으면 "말 걸기" ④ 말 걸기 → 대화 → 보상 받기 → 새로고침해도 남는다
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
const seed = async (stage, area = 5) => {
await page.goto(`${BASE}/favicon.png`, { waitUntil: "domcontentloaded" });
await page.evaluate((s) => { localStorage.clear(); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); location.href = "/"; }, {
  [`dodgebullets:progression:v1:${H}`]: JSON.stringify({ version: 5, onboardingStep: 4, level: 40, redGems: 500, titanBestStage: stage + 1, pioneeredArea: area, idleClaimedAt: now, updatedAt: now, partyIds: party, partyCap: 4, sessionCount: 9, claimedRewards: ["dodge-tutorial", "welcome-gift", "story:karaburan-rescue"], monsterKills: { slime: 500 } }),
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
  for (let k = 0; k < 4; k += 1) { await page.evaluate(() => { document.querySelector(".rebalance-modal")?.click(); document.querySelector(".idle-claim")?.click(); if (document.querySelector(".ger-camp")) document.querySelector(".hub-sheet-close")?.click(); [...document.querySelectorAll("button")].find((b) => ["확인", "받기"].includes(b.textContent.trim()))?.click(); }); await sleep(300); }
  await sleep(1200);
};
await settle();
const shot = async (name) => { if (OUT) await page.screenshot({ path: `${OUT}/${name}.png` }); };
const press = (sel) => page.evaluate((s) => { const e = document.querySelector(s); if (!e) return false; e.click(); return true; }, sel);

// ① 퀘스트 단추 = 보상 · 알림만
const chip = await page.evaluate(() => { const c = document.querySelector(".td-stage-npc"); const im = c?.querySelector("img"); return { text: c?.innerText.replace(/\s+/g, " ").trim(), label: c?.getAttribute("aria-label"), w: im?.naturalWidth, h: im?.naturalHeight, mark: c?.querySelector(".td-npc-mark")?.textContent }; });
// 2026-12-31 라이브 재테스트 P2-1: 목표 알약과 한 줄로 합치며 글자는 숨기고 얼굴 · "!" 만 — 이름은 aria-label 에 남는다
ok("NPC 단추는 '돌발 퀘스트'(이름표) · 초원풍 그림(56x72, 2026-12-28 나노바나나 3)", /돌발 퀘스트/.test(chip.label ?? "") && chip.w === 56 && chip.h === 72, JSON.stringify(chip));
const badgeBefore = await page.evaluate(() => document.querySelector(".inbox-btn > b")?.textContent ?? "0");
await press(".inbox-btn"); await sleep(400);
const board = await page.evaluate(() => ({ title: document.querySelector(".quest-board-sheet > header b")?.textContent, mail: document.querySelector(".quest-board-sheet")?.classList.contains("is-mail"), cards: document.querySelectorAll(".quest-board-sheet .npc-quest-card").length }));
ok("오른쪽 단추 = 알림 창, NPC 퀘스트 카드가 없다", board.title === "알림" && board.mail && board.cards === 0, JSON.stringify(board));
const claimRows = await page.evaluate(() => document.querySelectorAll(".quest-board-sheet .inbox-go.claim").length);
await shot("1-mail");
await page.evaluate(() => document.querySelector(".inbox-backdrop")?.click()); await sleep(300);

// ② NPC 창
await page.click(".td-stage-npc"); await sleep(500);
// 돌발 퀘스트 창은 한 번에 한 장(2026-12-31) — 받을 보상이 있는 줄부터 보이고, 다 받으면 이 지역의 못 끝낸 첫 줄(말 걸기)이 온다
const readSheet = () => page.evaluate(() => { const S = ".quest-board-sheet.is-quest", pv = document.querySelector(S + " .npc-quest-preview > i"); return { title: document.querySelector(S + " > header b")?.textContent, cards: [...document.querySelectorAll(S + " .npc-quest-card")].map((c) => c.dataset.quest), claimable: document.querySelectorAll(S + " .npc-quest-card.is-ready").length, avatar: !!document.querySelector(S + " .npc-quest-avatar img"), claimAll: !!document.querySelector(S + " .inbox-claim-all"), preview: document.querySelector(S + " .npc-quest-preview")?.dataset.preview, previewAnim: pv ? getComputedStyle(pv).animationName : null, previewImg: pv ? getComputedStyle(pv).backgroundImage : null, go: document.querySelector(S + " .npc-quest-go")?.textContent, claim: document.querySelector(S + " .npc-quest-claim")?.textContent }; });
const npcSheet = await readSheet();
const gems0 = await page.evaluate((h) => JSON.parse(localStorage.getItem(`dodgebullets:progression:v1:${h}`) ?? "{}").redGems ?? 0, H);
const seen = [npcSheet.cards[0]];
for (let i = 0; i < 12 && (await press(".quest-board-sheet.is-quest .npc-quest-claim")); i += 1) { await sleep(450); seen.push((await readSheet()).cards[0]); }
const talkCard = await readSheet();
const previewOk = await page.evaluate(async (u) => { const m = /url\("?([^")]+)"?\)/.exec(u ?? ""); if (!m) return false; const im = new Image(); im.src = m[1]; await im.decode().catch(() => {}); return im.naturalWidth === 960 && im.naturalHeight === 190; }, talkCard.previewImg);
ok("NPC 단추 → 돌발 퀘스트 창에 카드는 한 장 · 모두 받기 없음 · 받을 보상이 있는 줄부터", npcSheet.title === "돌발 퀘스트" && npcSheet.cards.length === 1 && npcSheet.avatar && !npcSheet.claimAll && /^보상 (\d+개 모두 )?받기$/.test(npcSheet.claim ?? ""), JSON.stringify(npcSheet));
const paid = await page.evaluate((h) => ({ gems: JSON.parse(localStorage.getItem(`dodgebullets:progression:v1:${h}`) ?? "{}").redGems ?? 0, claimed: JSON.parse(localStorage.getItem("dodgebullets:stage-npc-quests:v1:" + h) ?? "[]") }), H);
ok("쌓인 보상은 한 번에 받는다(누른 횟수 2번 이하 · 받음 표에 모두 적힘 · 보석이 늘었다)", seen.length <= 3 && paid.claimed.length >= 2 && new Set(paid.claimed).size === paid.claimed.length && paid.gems > gems0, JSON.stringify({ seen, gems0, ...paid }));
ok("보상을 다 받으면 이 지역 말 걸기 퀘스트 한 장 · 단추는 '퀘스트 받기'", talkCard.cards.length === 1 && talkCard.cards[0] === "npc-2-talk" && /퀘스트 받기/.test(talkCard.go ?? "") && !talkCard.claim, JSON.stringify({ seen, go: talkCard.go }));
ok("카드 위에 4칸 미리보기 애니메이션(말 걸기 그림 960x190 · 재생 중)", talkCard.preview === "talk" && talkCard.previewAnim === "npc-quest-preview" && previewOk, JSON.stringify({ kind: talkCard.preview, anim: talkCard.previewAnim, img: talkCard.previewImg }));
ok("퀘스트 단추 숫자는 NPC 의 받을 퀘스트를 세지 않는다(알림 창의 받기 줄만 센다)", npcSheet.claimable > 0 && (Number(badgeBefore) || 0) === claimRows, `단추 ${badgeBefore} · 알림 받기 줄 ${claimRows} · NPC 받을 것 ${npcSheet.claimable}`);
await shot("2-npc-sheet");
// 카드의 "퀘스트 받기"는 대화창을 바로 연다(2026-12-31 바로 진행) — 맵에서 걸어가 말 거는 길은 창을 닫고 본다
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
const reload = await page.evaluate((h) => ({ card: document.querySelector(".quest-board-sheet.is-quest .npc-quest-card")?.dataset.quest ?? null, count: document.querySelector(".quest-board-sheet.is-quest .npc-quest-count")?.textContent, saved: localStorage.getItem("dodgebullets:stage-npc-quests:v1:" + h) }), H);
ok("새로고침 뒤에도 말 걸기 퀘스트는 받은 것으로 남고 다음 퀘스트가 온다", /npc-2-talk/.test(reload.saved ?? "") && reload.card !== "npc-2-talk", JSON.stringify(reload));
ok("페이지 오류 없음", errors.length === 0, errors.join(" | "));

// ⑤ 열 지역 모두 NPC 가 걸어서 닿는 칸에 서고, 주인공이 닿는 땅이 지도의 대부분이다(6~10지역은 2026-12-31 새 지도 — 허공 · 얼음 틈 · 용암이 땅을 섬으로 가르지 않는다)
for (const [stage, id] of [[1, "batu"], [6, "temur"], [11, "altan"], [16, "orhon"], [24, "sor"], [36, "batu"], [49, "temur"], [63, "altan"], [79, "orhon"], [99, "sor"]]) {
  await seed(stage, 10); await settle();
  const r = await page.evaluate(() => { const S = window.__topdown, W = S.walk, N = S.npc; if (!N) return null; if (!W) return { npc: true, walk: false, x: N.x, y: N.y };
    const cx = Math.floor((N.x - W.x0) / 8), cy = Math.floor((N.y - W.y0) / 8), i = cy * W.nx + cx; return { npc: true, walk: true, cell: W.cell[i], reach: N.reach, x: Math.round(N.x), y: Math.round(N.y), id: document.querySelector(".td-world-npc")?.dataset.npc }; });
  ok(`STAGE ${stage} · ${id} 가 걸어서 닿는 칸에 선다`, !!r && r.id === id && (!r.walk || ((r.cell === 0 || r.cell === 3) && r.reach === true)), JSON.stringify(r));
  const land = await page.evaluate(() => { const S = window.__topdown, W = S.walk; if (!W) return null; const n = W.nx * W.ny, seen = new Uint8Array(n); let open = 0;
    for (let i = 0; i < n; i += 1) if (W.cell[i] === 0 || W.cell[i] === 3) open += 1;
    const hx = Math.floor((S.hero.x - W.x0) / 8), hy = Math.floor((S.hero.y - W.y0) / 8); const q = [hy * W.nx + hx]; seen[q[0]] = 1; let got = 0;
    for (let h = 0; h < q.length; h += 1) { const i = q[h], x = i % W.nx, y = (i / W.nx) | 0; got += 1;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W.nx || ny >= W.ny) continue; const j = ny * W.nx + nx; if (seen[j] || !(W.cell[j] === 0 || W.cell[j] === 3)) continue; seen[j] = 1; q.push(j); } }
    return { open, got, frac: +(got / Math.max(1, open)).toFixed(3), heroCell: W.cell[hy * W.nx + hx] }; });
  ok(`STAGE ${stage} · 주인공이 닿는 땅이 열린 땅의 95% 이상이다`, !land || (land.frac >= 0.95 && (land.heroCell === 0 || land.heroCell === 3)), JSON.stringify(land));
  if (OUT) await page.screenshot({ path: `${OUT}/area-${stage}.png` });
}
ok("페이지 오류 없음(열 지역)", errors.length === 0, errors.join(" | "));
await browser.close();
for (const r of results) console.log(r.join(" "));
const fails = results.filter((r) => r[0] === "FAIL").length;
console.log(fails ? `${fails} FAIL` : "ALL PASS");
process.exit(fails ? 1 : 0);
