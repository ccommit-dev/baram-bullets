/**
 * 각성(변신, 2026-12-18 12-18 설계 메모 "변신 기능 추가") — 위에서 보기 사냥터 실제 화면
 *   BASE=http://localhost:5180 node scripts/verify-awaken.mjs [캡처 폴더]
 * ① 게이지는 자동 사냥으로도 찬다(타격 · 스킬) · 덜 차면 단추가 꺼져 있고 눌러도 안 켜진다
 * ② 다 차면 단추가 켜진다(data-ready) · 누르면 시간 정지(세상 시계가 AWAKEN_STOP 동안 멈춤) → "칸 각성!" · 게이지는 비고 각성 중엔 다시 차지 않는다
 * ③ 각성 중 주인공 평타 한 방 ≈ 평소 × AWAKEN_ATK · 평타가 더 잦다(× AWAKEN_SPD 근처) · 화면이 느려지지 않는다 · 맞아도 밀리지 않는다(hurtT 그대로)
 * ④ 끝나기 직전 마무리 일격(라벨 "칸의 일격") → 꺼짐 · 단추가 다시 꺼진다
 * ⑤ 푸른 늑대 혼은 "질풍"(정식 각성과 이름을 가른다) · 백호를 타면 백호 빙의 · 페이지 오류 없음
 */
import { launchBrowser } from "./launch-browser.mjs";
const OUT = process.argv[2], BASE = process.env.BASE ?? "http://localhost:5180", H = "mock-local-dev", now = Date.now();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = []; const ok = (n, c, d = "") => results.push([c ? "PASS" : "FAIL", n, d]);
const browser = await launchBrowser({ args: ["--no-sandbox", "--disable-gpu"] });
const page = await browser.newPage();
const errors = []; page.on("pageerror", (e) => errors.push(String(e.message).slice(0, 200)));
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });

const seed = async (extra = {}) => {
  await page.goto(`${BASE}/favicon.png`, { waitUntil: "domcontentloaded" });
  await page.evaluate((s) => { localStorage.clear(); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); location.href = "/"; }, {
    [`dodgebullets:progression:v1:${H}`]: JSON.stringify({ version: 5, onboardingStep: 4, level: 40, redGems: 500, titanBestStage: 40, pioneeredArea: 5, idleClaimedAt: now, updatedAt: now, partyIds: [], partyCap: 4, sessionCount: 9, claimedRewards: ["dodge-tutorial", "welcome-gift", "story:karaburan-rescue"], ...extra }),
    // 40층 · 칼 숙련 20 — 무리가 평타를 여러 번 버텨 평타 한 방 · 빠르기를 잴 수 있다(숙련이 낮으면 한 방이 1 로 내림에 묻히고, 높으면 스킬이 먼저 쓸어 평타가 드물다)
    [`dodgebullets:titans:${H}`]: JSON.stringify({ stage: 40, bestStage: 42, gold: 500000, heroes: {}, lastActiveAt: now, autoSkill: true, equipmentTraining: { weaponMastery: 20, shoulderMastery: 0, helmetMastery: 0, armorMastery: 0, glovesMastery: 0, bootsMastery: 0 },
      skillInventory: { learned: ["strike", "crit", "stoneGuard", "meteor"], levels: { strike: 3, crit: 1, stoneGuard: 1, meteor: 1 }, equipped: { starter: "strike", linkA: "stoneGuard", finisher: "meteor" }, skillCores: 10 } }),
    "dodge-bullets:soundEnabled": "0", "dodgebullets:qa-gems": "0", "dodgebullets:test-phase": "0",
    [`dodgebullets:attendance:v1:${H}`]: JSON.stringify({ lastClaimDate: new Date().toLocaleDateString("sv-SE"), totalDays: 3, consecutiveDays: 3 }),
    "hunt-view": "top",
  }).catch(() => {});
  await page.waitForNavigation({ waitUntil: "load", timeout: 60000 }).catch(() => {});
  await sleep(1500);
  // 켜면 목장에서 시작한다(2026-12-30) — 뜬 창과 함께 목장(×)도 닫고 사냥터를 본다. 알림 단추는 받을 게 있으면 "받기" 딱지를 달아(12-30) 글이 "받기"가 되니 빼고 누른다 — 누르면 알림 창이 떠 사냥이 멈춘다
  for (let k = 0; k < 4; k += 1) { await page.evaluate(() => { document.querySelector(".rebalance-modal")?.click(); document.querySelector(".idle-claim")?.click(); if (document.querySelector(".ger-camp")) document.querySelector(".hub-sheet-close")?.click(); [...document.querySelectorAll("button:not(.inbox-btn)")].find((b) => b.textContent.trim() === "확인" || b.textContent.trim() === "받기")?.click(); }); await sleep(300); }
  await page.waitForFunction(() => !!window.__topdown && document.querySelector(".td-awaken"), { timeout: 20000 }).catch(() => {});
};
const st = () => page.evaluate(() => { const S = window.__topdown, B = document.querySelector(".td-awaken"); return { t: S.t, awk: S.awk, until: S.awkUntil, form: S.awkForm, freeze: S.freeze, hurtT: S.hero.hurtT, ready: B?.dataset.ready, on: B?.dataset.on, fill: B?.style.getPropertyValue("--fill"), label: B?.getAttribute("aria-label") }; });
const press = async () => { const b = await page.$(".td-awaken"); const r = await b.boundingBox(); await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); };
// 게임 시계(S.t)로 기다린다 — 자동 브라우저는 프레임이 느려 실제 시간과 어긋난다
const waitSim = (sec) => page.evaluate((sec) => new Promise((done) => { const S = window.__topdown, t0 = S.t; const f = () => (S.t - t0 >= sec ? done() : requestAnimationFrame(f)); requestAnimationFrame(f); }), sec);
// 일반 몬스터와 싸우는 동안(대장 · 무리 사이 걷기 빼고)의 주인공 평타 한 방 피해 · 초당 횟수 — 무기 기술 · 스킬 · 마무리는 빼고
const autoDps = (sec) => page.evaluate((sec) => new Promise((done) => {
  // 빠르기는 실제 시계로 잰다 — 평타 고리(TitansGame)는 실제 시간으로 돌고, 자동 브라우저는 프레임이 느려 게임 시계가 실제보다 늦게 간다
  const S = window.__topdown, t0 = S.t; let last = performance.now(), live = 0, frames = 0, wall = 0;
  window.__huntDmgReset();
  const f = () => {
    const now = performance.now(), dt = (now - last) / 1000, h = window.__huntState(); last = now; frames += 1; wall += dt;
    if (h.phase === "combat" && !h.boss && S.mons.some((m) => m.dead === null)) live += dt;
    if (S.t - t0 < sec) { requestAnimationFrame(f); return; }
    const d = window.__huntState().dmg;
    done({ perHit: (d.auto ?? 0) / Math.max(1, d["#auto"] ?? 0), rate: (d["#auto"] ?? 0) / Math.max(0.1, live), n: d["#auto"] ?? 0, fps: frames / Math.max(0.1, wall) });
  };
  requestAnimationFrame(f);
}), sec);
// 단추를 눌렀을 때 바로(같은 틱) 시간 정지가 걸렸는지 · 0.15초 뒤에도 시계가 멈춰 있는지
const pressNow = () => page.evaluate(async () => {
  const S = window.__topdown, B = document.querySelector(".td-awaken"), t0 = S.t;
  B.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "touch" }));
  const f0 = S.freeze; await new Promise((r) => setTimeout(r, 150));
  return { f0, dt: S.t - t0 };
});

// ── ① 자동으로도 찬다 · 덜 차면 꺼짐 ──
await seed();
await waitSim(3);
// 줍기 아이템(푸른 늑대 혼 · 질풍 +0.25)은 운이라 빼고 싸움으로만 차는 빠르기를 잰다
await page.evaluate(() => new Promise((done) => { const S = window.__topdown; S.awk = 0; const t0 = S.t; const f = () => { S.items = []; if (S.t - t0 >= 10) done(); else requestAnimationFrame(f); }; requestAnimationFrame(f); }));
let s = await st();
// 계속 싸우면 다 차는 데 약 20~27초(자동 사냥 · 타격 + 스킬 · 피격) — 스킬이 몇 번 터지느냐로 흔들려 게임 시계 10초면 0.2~0.6(17~50초)
ok("① 자동 사냥 10초 — 게이지가 찬다(다 차는 데 17~50초 빠르기)", s.awk > 0.2 && s.awk < 0.6, `${s.awk.toFixed(3)} → 다 차는 데 약 ${Math.round(10 / Math.max(0.001, s.awk))}초`);
ok("① 덜 찼으면 단추가 꺼져 있다", s.ready === "0" && s.on === "0", JSON.stringify(s));
// 덜 찬 고리는 손가락을 받지 않는다(2026-12-28 하단 메뉴 캐릭터 칸 위 고리 — 누르면 캐릭터 탭이 눌린다). 단추에 직접 눌림을 보내도 각성하지 않는지 본다
const pe0 = await page.evaluate(() => getComputedStyle(document.querySelector(".td-awaken")).pointerEvents);
await page.evaluate(() => document.querySelector(".td-awaken").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "touch" }))); await sleep(300); s = await st();
ok("① 덜 찬 단추를 눌러도 각성하지 않는다(고리는 손가락을 안 받는다)", !s.until && pe0 === "none", JSON.stringify({ ...s, pe0 }));

// ── ② · ③ 다 차면 켜짐 → 누르면 시간 정지 → 각성 ──
const base = await autoDps(10);
await page.evaluate(() => { window.__topdown.awk = 1; }); await sleep(300); s = await st();
ok("② 다 차면 단추가 켜진다", s.ready === "1" && s.label === "칸 각성", JSON.stringify(s));
const fz = await pressNow();
// 2027-01-02 사용자 "흔들림/타격감/시간정지 연출은 이어서 적당한 설정으로" — AWAKEN_STOP 0.3 → 0.2초, 문턱도 같이 낮춘다
ok("② 누르면 시간 정지 — 세상 시계가 멈춘다", fz.f0 >= 0.19 && fz.dt < 0.02, `freeze ${fz.f0.toFixed(2)} · 0.15초 뒤 Δt ${fz.dt.toFixed(3)}`);
await waitSim(0.3); s = await st();
ok("② 각성 중 — 단추 켜짐(남은 시간) · 게이지 0 · 형태 칸", s.on === "1" && s.ready === "0" && s.awk === 0 && s.until > s.t && s.form === "khan", JSON.stringify(s));
const big = await page.evaluate(() => window.__topdown.nums.some((n) => n.text === "칸 각성!"));
ok("② \"칸 각성!\" 글자", big);
if (OUT) await page.screenshot({ path: `${OUT}/awaken-on.png` });
const boosted = await autoDps(7);
const hitK = boosted.perHit / Math.max(1e-9, base.perHit), rateK = boosted.rate / Math.max(1e-9, base.rate);
ok("③ 각성 평타 한 방 피해 ≈ 평소 × AWAKEN_ATK(1.3)", hitK > 1.3 * 0.88 && hitK < 1.3 * 1.12, `${base.perHit.toFixed(1)} → ${boosted.perHit.toFixed(1)} (×${hitK.toFixed(2)}, ${base.n} · ${boosted.n}번)`);
// 빠르기는 무리 사이 걷기 · 닿는 거리 때문에 흔들려 느슨하게 — 적어도 평소보다 빠르고, 1.2배를 크게 넘지 않는다
// 각성 그림이 화면을 느리게 하지 않는다 — 주인공에 캔버스 filter 를 걸었을 땐 23 → 4fps 였다
ok("③ 각성 중에도 화면 빠르기가 크게 떨어지지 않는다", boosted.fps >= base.fps * 0.7, `${base.fps.toFixed(1)} → ${boosted.fps.toFixed(1)}fps`);
ok("③ 각성 평타가 더 잦다(× AWAKEN_SPD 1.2 근처)", rateK > 1.02 && rateK < 1.6, `${base.rate.toFixed(2)} → ${boosted.rate.toFixed(2)}/초 (×${rateK.toFixed(2)}) · 화면 ${base.fps.toFixed(0)} → ${boosted.fps.toFixed(0)}fps`);
s = await st();
ok("③ 각성 중 게이지는 다시 차지 않는다", s.awk === 0, s.awk.toFixed(3));
// 맞힌다(앱과 같은 모듈 — vite 가 같은 주소로 한 번만 싣는다). 각성 중엔 hurtT(밀림 · 붉은 깜빡임)를 찍지 않는다
const hurtOn = await page.evaluate(async () => { const m = await import("/src/titans/topdown/sim.ts"), S = window.__topdown, h0 = S.hero.hurtT; m.heroHurt(S, "-1"); return { h0, h1: S.hero.hurtT, awk: S.awk }; });
ok("③ 각성 중 맞아도 밀리지 않는다(경직 무시) · 게이지도 차지 않는다", hurtOn.h1 === hurtOn.h0 && hurtOn.awk === 0, JSON.stringify(hurtOn));

// ── ④ 마무리 → 꺼짐 ──
// 꺼질 때까지 프레임마다 본다 — 마무리 숫자(라벨)가 꺼지기 전에 떴는가
const fin = await page.evaluate(() => new Promise((done) => { const S = window.__topdown; let at = null; const f = () => { if (at === null && S.nums.some((n) => n.label === "칸의 일격")) at = S.awkUntil - S.t; if (!S.awkUntil) done(at); else requestAnimationFrame(f); }; requestAnimationFrame(f); }));
ok("④ 끝나기 직전 마무리 일격(칸의 일격)", fin !== null && fin > 0 && fin < 0.7, `꺼지기 ${fin?.toFixed(2)}초 전`);
await waitSim(0.3); s = await st();
const hurtOff = await page.evaluate(async () => { const m = await import("/src/titans/topdown/sim.ts"), S = window.__topdown, a0 = S.awk; m.heroHurt(S, "-1"); return { t: S.t, h1: S.hero.hurtT, da: S.awk - a0 }; });
ok("④ 꺼진 뒤엔 맞으면 밀린다 · 피격으로 게이지가 찬다", Math.abs(hurtOff.h1 - hurtOff.t) < 1e-6 && hurtOff.da > 0.03, JSON.stringify(hurtOff));
ok("④ 꺼지면 단추도 꺼진다", !s.until && s.on === "0" && s.ready === "0", JSON.stringify(s));

// ── ⑤ 늑대 혼 이름 · 백호 빙의 ──
const label = await page.evaluate(async () => (await import("/src/titans/topdown/sim.ts")).ITEM_LABEL.wolf);
ok("⑤ 푸른 늑대 혼은 \"질풍\"(정식 각성과 갈랐다)", label.includes("질풍") && !label.includes("변신"), label);
await seed({ mounts: { wolf: 1 }, activeMount: "wolf" });
await waitSim(3);
await page.evaluate(() => { window.__topdown.awk = 1; }); await waitSim(0.2);
s = await st();
ok("⑤ 백호를 타면 단추가 백호 빙의", s.label === "백호 빙의", JSON.stringify(s));
await press(); await waitSim(0.5); s = await st();
ok("⑤ 백호 빙의로 각성", s.form === "baekho" && s.until > s.t, JSON.stringify(s));
if (OUT) await page.screenshot({ path: `${OUT}/awaken-baekho.png` });
ok("페이지 오류 없음", errors.length === 0, errors.join(" | "));

await browser.close();
for (const [r, n, d] of results) console.log(`${r}  ${n}${d ? `  — ${d}` : ""}`);
const fail = results.filter((r) => r[0] === "FAIL").length;
console.log(fail ? `\n${fail} FAIL` : "\nALL PASS");
process.exit(fail ? 1 : 0);
