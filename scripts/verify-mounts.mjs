// 탈것 (2026-11-03, 사용자: "탈것도 아이템으로 · 상점에서 팔고 · 강화 가능하게") — 상점에서 산다 · 보석이 준다 · 자동 장착 · 강화석으로 강화 · 효과 값 · 새로 고침 유지 · 전장에 보인다 · 옛 저장은 탈것 없음.
//   node scripts/verify-mounts.mjs [캡처폴더]  (vite 5173)
import { launchBrowser } from "./launch-browser.mjs";
// 2026-11-16 해금 계단 — 상점 · 이벤트는 사냥터 6층 칸. 실제 해금 규칙(test-phase=0)이라 최고 층만 6(지금 층은 그대로)
const BASE = "http://localhost:5173", H = "mock-local-dev", now = Date.now(), OUT = process.argv[2];
const browser = await launchBrowser({ args: ["--no-sandbox"] }); const page = await browser.newPage(); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const errors = []; page.on("pageerror", (e) => errors.push(String(e).slice(0, 200)));
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await page.goto(BASE, { waitUntil: "networkidle0" });
let fails = 0; const ok = (n, c, d = "") => { console.log(`${c ? "PASS" : "FAIL"} ${n}${d ? " — " + d : ""}`); if (!c) fails += 1; };
const today = new Date().toLocaleDateString("sv-SE");
// 옛 저장 — mounts 칸이 없다
const progress = { /* 첫 발견 보석(+20)이 구매 단언에 끼지 않게 — 몬스터는 다 본 것으로 */ version: 5, level: 25, redGems: 700, enhancementMaterials: 50, attendanceStreak: 5, idleClaimedAt: now, updatedAt: now, onboardingStep: 4, sessionCount: 9, partyIds: ["mia", "leon"], partyCap: 4, claimedRewards: ["dodge-tutorial", "welcome-gift", "surprise-gift"], pioneeredArea: 3, discoverySeeded: true, discovered: ["monster:slime"], gachaPulls: 30 };
await page.evaluate((s) => { localStorage.clear(); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); }, {
  [`dodgebullets:progression:v1:${H}`]: JSON.stringify(progress),
  [`dodgebullets:titans:${H}`]: JSON.stringify({ gold: 5e6, stage: 3, bestStage: 6, heroes: { mia: 5, leon: 5 }, lastActiveAt: now }),
  [`dodgebullets:attendance:v1:${H}`]: JSON.stringify({ lastClaimDate: today, totalDays: 3, consecutiveDays: 3 }),
  "dodgebullets:test-phase": "0", "dodgebullets:qa-gems": "0",
});
const reload = () => Promise.all([page.waitForNavigation({ waitUntil: "networkidle0" }).catch(() => {}), page.evaluate(() => { setTimeout(() => location.reload(), 0); })]);
const settle = () => page.evaluate(() => { for (let k = 0; k < 5; k += 1) { const c = document.querySelector(".idle-claim"); if (c) { c.click(); continue; } const b = [...document.querySelectorAll("button")].filter((x) => !x.closest(".titans-bottom-nav")).find((x) => /^(닫기|확인|나중에)$/.test(x.textContent.trim())); if (b) b.click(); } });
await reload(); await sleep(1200); await settle(); await sleep(400);
const prog = () => page.evaluate((h) => JSON.parse(localStorage.getItem(`dodgebullets:progression:v1:${h}`)), H);
const clickText = (sel, text) => page.evaluate(({ sel, text }) => { const el = [...document.querySelectorAll(sel)].find((b) => b.textContent.trim().includes(text)); el?.click(); return !!el; }, { sel, text });
ok("처음엔 전장에 탈것이 없다", !(await page.$(".hero-mount")));
// 탈것은 꾸미기에서 뺐다(2026-12-21) — 장비창 탈것 칸의 ＋상점으로 연다
const openShop = async () => { await clickText(".titans-bottom-nav button", "장비"); await sleep(500); await page.evaluate(() => document.querySelector("[data-equip-slot=mount]")?.click()); await sleep(300); await page.evaluate(() => document.querySelector(".equip-shop-link")?.click()); await sleep(600); await page.evaluate(() => document.querySelector(".camp-merchant-all")?.click()); await sleep(600); };   // 2026-12-28 상점 칸 → 캠프 상인 → 전체 상점(탈것 칸)
await openShop();
ok("장비창 탈것 칸 ＋캠프 상인 → 전체 상점 → 탈것 19종", (await page.$$(".mount-product")).length === 19);   // 2026-12-28 쌍봉낙타 · 큰뿔 아르갈리   // 2026-12-28 초원 당나귀 · 황금 갑옷 말   // 2026-12-09 도트 15종(mount-pixel.mjs)
const card = (id) => `.mount-product[data-mount="${id}"]`;
// 2026-12-28 사용자: "탈것 ui 뽑기로 이동하고 펫처럼" — 뽑기 묶음의 탈것 칸 · 펫과 같은 두 칸 타일
const where = await page.evaluate(() => ({ group: document.querySelector(".shop-merged-tabs button.on")?.textContent.trim(), sub: [...document.querySelectorAll(".shop-sub-tabs button")].find((b) => b.getAttribute("aria-pressed") === "true" || b.classList.contains("active") || b.classList.contains("on"))?.textContent.trim(), cols: [...document.querySelectorAll(".mount-product")].slice(0, 4).map((c) => Math.round(c.getBoundingClientRect().left)) }));
ok("뽑기 › 탈것 칸 · 두 칸 타일", where.group === "뽑기" && where.sub === "탈것" && new Set(where.cols).size === 2, JSON.stringify(where));
const moveText = await page.evaluate(() => ["boar", "deer", "wolf", "unicorn"].map((id) => document.querySelector(`.mount-product[data-mount="${id}"] .mount-move`)?.textContent ?? ""));
// 2027-01-01: 유니콘(UUR)을 UR(백마 · 황금 갑옷 말) 위 한 단으로 새로 잡아(이동 +40 → +50%) 등급 6단이 실제로 다 다르게 했다
ok("카드마다 등급 이동 속도(멧돼지 10 · 푸른 늑대 20 · 백호 30 · 유니콘 50%)", moveText.join("|") === "이동 속도 +10%|이동 속도 +20%|이동 속도 +30%|이동 속도 +50%", moveText.join("|"));
ok("비싼 탈것은 보석이 모자라면 못 산다(보석 70)", await page.$eval(`${card("wolf")} .mount-buy`, (b) => b.disabled));
if (OUT) await page.screenshot({ path: `${OUT}/mount-shop.png` });
const gems0 = (await prog()).redGems;
await page.evaluate((s) => document.querySelector(s)?.click(), `${card("boar")} .mount-buy`);
for (let k = 0; k < 30 && !((await prog()).mounts?.boar > 0); k += 1) await sleep(100);
let p = await prog();
ok("멧돼지 구매: 보석 -30 · Lv.1 · 자동 장착", p.redGems === gems0 - 30 && p.mounts.boar === 1 && p.activeMount === "boar", JSON.stringify({ gems: p.redGems, mounts: p.mounts, a: p.activeMount }));
await sleep(200);
ok("카드에 Lv · 타기/내리기 · 강화", /Lv\.1\/10/.test(await page.$eval(card("boar"), (c) => c.textContent)) && !!(await page.$(`${card("boar")} .mount-upgrade`)));
const stone0 = p.enhancementMaterials;
await page.evaluate((s) => document.querySelector(s)?.click(), `${card("boar")} .mount-upgrade`);
for (let k = 0; k < 30 && !((await prog()).mounts?.boar > 1); k += 1) await sleep(100);
p = await prog();
ok("강화: 강화석 -30 · Lv.2", p.mounts.boar === 2 && p.enhancementMaterials === stone0 - 30, JSON.stringify({ lv: p.mounts.boar, stone: p.enhancementMaterials }));
await sleep(200);
ok("강화석이 모자라면 못 누른다(20 < 60)", await page.$eval(`${card("boar")} .mount-upgrade`, (b) => b.disabled));
ok("효과 표기가 오른다: +2.4% · 다음 +2.8%", /\+2\.4%.*\+2\.8%/.test(await page.$eval(card("boar"), (c) => c.textContent)), await page.$eval(card("boar"), (c) => c.textContent));
await page.evaluate(() => document.querySelector(".hub-sheet-close")?.click()); await sleep(400);
const hero = await page.evaluate(() => { const m = document.querySelector(".hero-mount i"); const c = m ? getComputedStyle(m) : null; const e = document.querySelector(".titans-hero .equipped-character"); return { has: !!m, bg: c?.backgroundImage.slice(0, 80), flip: c?.transform, up: e ? getComputedStyle(e).translate : "", rect: m ? m.getBoundingClientRect().width : 0 }; });
ok("전장: 주인공 아래 탈것 시트 · 오른쪽을 보게 뒤집음 · 주인공은 위로", hero.has && /mount-boar/.test(hero.bg ?? "") && /matrix\(-1/.test(hero.flip ?? "") && hero.up !== "none" && hero.rect > 30, JSON.stringify(hero));
if (OUT) { await sleep(600); await page.screenshot({ path: `${OUT}/mount-field.png` }); }
await reload(); await sleep(1200); await settle(); await sleep(400);
p = await prog();
ok("새로 고침 뒤에도 Lv.2 · 장착", p.mounts.boar === 2 && p.activeMount === "boar" && !!(await page.$(".hero-mount")));
await openShop();
await page.evaluate((s) => document.querySelector(s)?.click(), `${card("boar")} .mount-equip`);
for (let k = 0; k < 30 && (await prog()).activeMount !== ""; k += 1) await sleep(100);
await sleep(200);
ok("내리기: 장착 해제 · 전장에서 사라짐 · 레벨은 남는다", (await prog()).activeMount === "" && !(await page.$(".hero-mount")) && (await prog()).mounts.boar === 2);
ok("페이지 오류 없음", errors.length === 0, errors.join(" | "));
await browser.close();
// 숫자 규칙
const { build } = await import("esbuild");
const out = await build({ entryPoints: ["src/titans/mounts.ts"], bundle: true, write: false, format: "esm", platform: "node" });
const url = "data:text/javascript;base64," + Buffer.from(out.outputFiles[0].text).toString("base64");
const M = await import(url);
ok("미보유 효과 0 · 최대 레벨에서 멈춤 · 비룡 Lv.10 = 골드 +14.2% · 방치 +13.4% · 강화비 등급별(멧돼지 30 · 비룡 70, 2026-11-09)", M.mountGoldBonus("boar", 0) === 0 && M.mountUpgradeCost(10) === null && M.mountUpgradeCost(0) === null && Math.abs(M.mountGoldBonus("drake", 99) - 0.142) < 1e-9 && Math.abs(M.mountIdleBonus("drake", 10) - 0.134) < 1e-9 && M.mountIdleBonus("boar", 5) === 0 && M.mountUpgradeCost(3) === 90 && M.mountUpgradeCost(3, "drake") === 210);
ok("장착 안 했으면 효과 0", M.activeMountGold({ boar: 5 }, "") === 0 && M.activeMountGold({ boar: 5 }, "boar") > 0 && M.activeMountGold({}, "boar") === 0);
// 이동 속도는 등급마다 하나(2026-12-21, 사용자: "탈것중별로 이동속도 빠르게 등급별 추가") — 같은 등급(MOUNT_TIER)은 같은 값, 등급이 오를수록 빠르다.
// 2027-01-01: R·SR·SSR·SSSR·UR·UUR 6등급인데 값은 4단뿐이라(SR=R · UUR=UR) SR · UUR 을 새로 잡아 6단 모두 다르게 했다(upCost 는 라이브 레벨이 흔들리지 않게 그대로라 그룹 기준에서 뺀다)
const moveByTier = new Map(); let sameInTier = true;
for (const id of M.MOUNT_IDS) { const t = M.MOUNT_TIER[id], d = M.MOUNT_DEFS[id]; if (moveByTier.has(t) && moveByTier.get(t) !== d.move) sameInTier = false; moveByTier.set(t, d.move); }
const TIER_RANK = { R: 0, SR: 1, SSR: 2, SSSR: 3, UR: 4, UUR: 5 };
const tiers = [...moveByTier.entries()].sort((a, b) => TIER_RANK[a[0]] - TIER_RANK[b[0]]).map(([, v]) => v);
ok("이동 속도: R +10% · SR +15% · SSR +20% · SSSR +30% · UR +40% · UUR +50%, 같은 등급은 같은 값 · 등급마다 다 다르다", sameInTier && tiers.join(",") === "0.1,0.15,0.2,0.3,0.4,0.5" && new Set(tiers).size === 6, tiers.join(","));
console.log(fails ? `\n${fails} FAIL` : "\nALL PASS");
process.exit(fails ? 1 : 0);
