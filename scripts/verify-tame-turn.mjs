/**
 * 길들이기 차례 싸움 (2026-12-30 라이브 점검 17번) — 목장 → 양 우리 → 목동 런 → 따라온 아기 동물 → 공격 · 먹이 던지기 · 포획 → 펫 · 충성도 저장
 *   BASE=http://localhost:5173 node scripts/verify-tame-turn.mjs [캡처 폴더]
 * ① 규칙(노드): 첫 길들이기 전엔 아기 동물이 꼭 따라온다 · 체력 30% 에서 포획 확률이 한 단 오른다 · 먹이가 확률을 올린다 · 판 3 저장의 가진 펫 · 예전 동물에 충성도 50 ·
 *    편성으로 데려간 런마다 +5 · 붙잡은 펫의 충성도는 싸움 끝 값(이미 있던 펫은 큰 쪽)
 * ② 화면(브라우저): 런 결과에 길들이기 → 네 단추 → 체력 30% 이하 포획 기회 → 포획 → 진행도 pets · herd.loyalty · tameCount · 양털 → 새로고침 뒤 펫 창 · 편성 칸 충성도
 */
import { build } from "esbuild";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { launchBrowser } from "./launch-browser.mjs";

const OUT = process.argv[2], BASE = process.env.BASE ?? "http://localhost:5173", H = "mock-local-dev", P = "dodgebullets:progression:v1:", now = Date.now();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
const ok = (name, cond, detail = "") => { console.log(`${cond ? "PASS" : "FAIL"} ${name}${detail ? " — " + detail : ""}`); if (!cond) fails += 1; };

// ── ① 규칙 ──
const root = process.cwd().replace(/\\/g, "/");
const dir = mkdtempSync(join(tmpdir(), "tame-"));
writeFileSync(join(dir, "entry.ts"), [`export * as R from "${root}/src/herd/herdRules";`, `export * as G from "${root}/src/save/migrations";`].join("\n"));
await build({ entryPoints: [join(dir, "entry.ts")], bundle: true, format: "esm", platform: "node", outfile: join(dir, "b.mjs"), logLevel: "error", define: { "import.meta.env.BASE_URL": '"/"', "import.meta.env.DEV": "false", "import.meta.env.PROD": "true", "import.meta.env.VITE_QA_BUILD": "\"false\"" } });
const { R, G } = await import(pathToFileURL(join(dir, "b.mjs")).href);
rmSync(dir, { recursive: true, force: true });
ok("첫 길들이기 전엔 아기 동물이 꼭 따라온다(주사위 0.99 여도)", R.rollEncounter(false, () => 0.99, true) !== null && R.rollEncounter(false, () => 0.99) === null);
const st = (hp, loyalty) => ({ ...R.newTame("slime", "아기 마멋"), hp, loyalty });
const c31 = R.catchChance(st(31, 0)), c30 = R.catchChance(st(30, 0)), c30f = R.catchChance(st(30, 26)), c100 = R.catchChance(st(100, 0));
ok("체력 30 에서 포획 기회 · 확률이 한 단 오른다", R.captureMarked(st(30, 0)) && !R.captureMarked(st(31, 0)) && c30 - c31 > 0.09, `마멋(배율 1) 100: ${c100.toFixed(3)} · 31: ${c31.toFixed(3)} · 30: ${c30.toFixed(3)} · 30+먹이1(26): ${c30f.toFixed(3)}`);
ok("먹이(충성도)가 포획 확률을 올린다", c30f > c30);
ok("공격은 체력을 1 밑으로 안 깎는다", R.tameTurn(st(5, 0), "attack", () => 0.99).hp >= 1);
const raw3 = { pets: { slime: 2, wolf: 0, cat: 3 }, herd: { wool: 5, tamed: [{ id: "w1", kind: "wolf", name: "바람", at: 1 }], loyalty: { cat: 80 } } };
const mig = G.migrateData({ [P]: JSON.stringify(raw3) }, 3);
const migL = JSON.parse(mig.data[P]).herd.loyalty;
ok("판 3 저장: 가진 펫 · 예전 동물은 충성도 50, 있던 값 그대로, 없는 펫은 비움", migL.slime === 50 && migL.w1 === 50 && migL.cat === 80 && !("wolf" in migL) && mig.schema === G.SAVE_SCHEMA, JSON.stringify(migL));
ok("충성도 단계는 두 번 돌아도 같다", JSON.stringify(G.petLoyaltyV4(JSON.parse(mig.data[P]))) === mig.data[P]);
const fresh = R.normalizeHerd({});
ok("값이 없으면 충성도 50 · 저장을 거쳐도 남는다", R.loyaltyOf(fresh, "slime") === 50 && R.normalizeHerd(JSON.parse(JSON.stringify(R.gainLoyalty(fresh, ["slime"])))).loyalty.slime === 55);
const g1 = R.catchLoyalty(fresh, "goblin", 37, true), g2 = R.catchLoyalty(g1, "goblin", 20, false), g3 = R.catchLoyalty(g1, "goblin", 70, false);
ok("붙잡은 펫 충성도: 처음은 싸움 값 · 있던 펫은 큰 쪽", g1.loyalty.goblin === 37 && g2.loyalty.goblin === 37 && g3.loyalty.goblin === 70);

// ── ② 화면 ──
const browser = await launchBrowser({ args: ["--no-sandbox", "--disable-gpu"] });
const page = await browser.newPage();
const errors = []; page.on("pageerror", (e) => errors.push(String(e.message).slice(0, 200)));
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await page.goto(`${BASE}/favicon.png`, { waitUntil: "domcontentloaded" });
await page.evaluate((s) => { localStorage.clear(); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); location.href = "/"; }, {
  [`${P}${H}`]: JSON.stringify({ version: 5, onboardingStep: 4, level: 20, redGems: 50, titanBestStage: 4, idleClaimedAt: now, updatedAt: now, sessionCount: 9, claimedRewards: ["dodge-tutorial", "welcome-gift"], herd: { wool: 100, ranchLevel: 1, tamed: [] } }),
  [`dodgebullets:titans:${H}`]: JSON.stringify({ stage: 3, bestStage: 4, gold: 5000, lastActiveAt: now }),
  "dodge-bullets:soundEnabled": "0", "dodgebullets:test-phase": "0", "dodgebullets:qa-mode": "0", "dodgebullets:prologue-seen:v1": "1", "hunt-view": "top",
  [`dodgebullets:attendance:v1:${H}`]: JSON.stringify({ lastClaimDate: new Date().toLocaleDateString("sv-SE"), totalDays: 3, consecutiveDays: 3 }),
});
const shot = async (name) => { if (OUT) await page.screenshot({ path: `${OUT}/${name}.png` }); };
const press = (sel) => page.evaluate((s) => { const e = document.querySelector(s); if (!e) return false; e.click(); return true; }, sel);
// 목장 자리 말 상자 열기 — 이미 열린 자리를 누르면 닫히므로 열려 있지 않을 때만 누른다(켜면 양 우리가 열려 있기도 하다)
const openSpot = (id) => page.evaluate((i) => { if (!document.querySelector(`.camp-panel.at-${i}`)) document.querySelector(`.camp-spot[data-spot="${i}"]`)?.click(); }, id);
const prog = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? "{}"), `${P}${H}`);
const boot = async () => {
  // 켜면 목장이 덮고 있다(2026-12-30) — 목장은 두고 뜬 창만 닫는다
  await page.waitForSelector(".ger-camp", { timeout: 60000 }); await sleep(1500);
  for (let k = 0; k < 4; k += 1) { await page.evaluate(() => { document.querySelector(".rebalance-modal")?.click(); document.querySelector(".idle-claim")?.click(); [...document.querySelectorAll("button")].find((b) => ["확인", "받기"].includes(b.textContent.trim()))?.click(); }); await sleep(300); }
};
const openHerd = async () => { await openSpot("pen"); await sleep(300); await press(".camp-herd-go"); await sleep(600); };
await boot();
await openHerd();
await press(".herd-go"); await sleep(400);
await page.evaluate(() => window.__herdRun?.skip()); await sleep(1200);
const enc = await page.evaluate(() => ({ phase: window.__herdRun?.state().phase, text: document.querySelector(".herd-encounter p")?.textContent, btn: [...document.querySelectorAll(".herd-encounter button")].map((b) => b.textContent.trim()) }));
ok("첫 목동 런 결과에 따라온 아기 동물 · 길들이기 단추", enc.phase === "result" && /따라왔습니다/.test(enc.text ?? "") && enc.btn.includes("길들이기"), JSON.stringify(enc));
await page.evaluate(() => [...document.querySelectorAll(".herd-encounter button")].find((b) => b.textContent.trim() === "길들이기")?.click()); await sleep(300);
// 주사위만 씨앗으로, 상대는 아기 마멋으로 고정해 같은 판을 되풀이한다(화면 · 저장 길은 그대로)
await page.evaluate((seed) => window.__herdRun.tame("slime", seed), Number(process.env.SEED ?? 7)); await sleep(400);
const wool0 = (await prog()).herd?.wool ?? 0;
const view = () => page.evaluate(() => {
  const c = document.querySelector(".herd-tame");
  return c ? { over: c.dataset.tameOver, marked: c.classList.contains("is-marked"), mark: c.querySelector(".herd-tame-mark")?.textContent ?? null, name: c.querySelector(".herd-tame-wild strong")?.textContent, hp: c.querySelector(".herd-tame-wild .herd-hp span")?.textContent, me: c.querySelector(".herd-hp.is-me span")?.textContent, loyal: c.querySelector(".herd-hearts b")?.textContent, acts: [...c.querySelectorAll(".herd-acts button")].map((b) => b.firstChild?.textContent?.trim()), chance: c.querySelector('[data-tame="catch"] small')?.textContent, log: [...c.querySelectorAll(".herd-log li")].map((l) => l.textContent) } : null;
});
const v0 = await view();
ok("싸움 화면: 네 단추(공격 · 먹이 던지기 · 포획 · 도망) · 체력 100/100 · 충성도 0", JSON.stringify(v0?.acts) === JSON.stringify(["공격", "먹이 던지기", "포획", "도망"]) && v0.hp === "100/100" && v0.loyal === "0" && !v0.marked, JSON.stringify(v0));
await shot("tame-1-start");
let v = v0, attacks = 0;
while (v && !v.marked && !v.over && attacks < 8) { await press('[data-tame="attack"]'); attacks += 1; await sleep(150); v = await view(); }
ok("공격으로 체력이 30% 이하 → 포획 기회 표시", v?.marked && v.mark === "포획 기회" && parseInt(v.hp, 10) <= 30, `${attacks}번 공격 · ${JSON.stringify(v)}`);
const chanceMarked = parseInt(v?.chance?.replace(/\D/g, "") ?? "0", 10);
await shot("tame-2-marked");
let feeds = 0;
for (; feeds < 2 && v && !v.over; feeds += 1) { await press('[data-tame="feed"]'); await sleep(150); v = await view(); }
const chanceFed = parseInt(v?.chance?.replace(/\D/g, "") ?? "0", 10);
ok("먹이 던지기 → 충성도 · 포획 확률이 오른다", Number(v?.loyal) > 0 && chanceFed > chanceMarked, `포획 ${chanceMarked}% → ${chanceFed}% · 충성도 ${v?.loyal}`);
let tries = 0;
while (v && !v.over && tries < 10) { await press('[data-tame="catch"]'); tries += 1; await sleep(150); v = await view(); }
const loyalEnd = Number(v?.loyal);
ok("포획 성공", v?.over === "caught", `${tries}번 던짐 · ${JSON.stringify(v?.log)}`);
await sleep(900);
const note = await page.evaluate(() => document.querySelector(".herd-tame .herd-note")?.textContent);
ok("결과: 내 펫이 됨 · 충성도 표시", /내 펫이 되었습니다/.test(note ?? "") && note.includes(`충성도는 ${loyalEnd}입니다`), note);
await shot("tame-3-result");
const p1 = await prog();
ok("진행도 저장: 마멋 Lv1 · herd.loyalty = 싸움 끝 충성도 · 길들이기 1번", p1.pets?.slime === 1 && p1.herd?.loyalty?.slime === loyalEnd && loyalEnd > 0 && p1.herd?.tameCount === 1, JSON.stringify({ slime: p1.pets?.slime, loyalty: p1.herd?.loyalty, tameCount: p1.herd?.tameCount }));
ok(`양털이 먹이만큼 준다(${feeds}번 × ${R.FEED_WOOL})`, wool0 - p1.herd.wool === feeds * R.FEED_WOOL, `${wool0} → ${p1.herd?.wool}`);

// 새로고침 → 목동 편성 칸 · 펫 창에 충성도
// 목장은 세션 첫 진입에만 덮는다(894efa55) — 이 검사는 목장에서 다시 들어가려고 세션 표시를 지우고 새로 고친다
await page.evaluate(() => sessionStorage.removeItem("dodgebullets:ranch-entered"));
await page.reload({ waitUntil: "load" });
await boot();
await openHerd();
const slots = await page.evaluate(() => [...document.querySelectorAll(".herd-slot .herd-slot-loyal")].map((e) => e.textContent));
ok("새로고침 뒤 목동 편성 칸에 충성도", slots.includes(`충성도 ${loyalEnd}`), JSON.stringify(slots));
await shot("tame-4-party");
await press(".herd-x"); await sleep(400);
await page.evaluate(() => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === "펫")?.click()); await sleep(700);
const petLine = await page.evaluate(() => document.querySelector(".pet-panel-main .pet-panel-info small")?.textContent);
ok("펫 창 동행 펫 줄에 충성도", petLine === `동행 펫 / 충성도 ${loyalEnd}`, String(petLine));
await shot("tame-5-pet");
ok("페이지 오류 없음", errors.length === 0, errors.join(" | "));
await browser.close();
console.log(fails ? `\n${fails} FAIL` : "\nALL PASS");
process.exit(fails ? 1 : 0);
