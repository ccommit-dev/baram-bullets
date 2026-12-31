/**
 * 위에서 보는 사냥터 (2026-12-11, 사용자: "사냥터 기준으로 반영 시작" — A안 탑뷰 난전 · 닿은 자리 스틱 · 사방 적 · 상하좌우 걷기) — 실제 화면 · 실제 터치
 *   BASE=http://localhost:5181 node scripts/verify-hunt-topdown.mjs [캡처 폴더]
 * 자동 브라우저는 옆 보기가 기본(titans/topdown/view.ts)이라 다른 사냥터 검사는 예전 대열 그대로 돈다 — 이 검사만 localStorage hunt-view=top 으로 켠다.
 * ① 옆 보기 기본 · 켜면 캔버스 · 옛 배우는 자리만 지키고 숨김 · 명패 · 대상 이름은 앵커로
 * ② 무리가 사방(3면 이상)에서 · 처치 칸이면 무리가 다 쓰러진다 · 맞은 숫자가 캔버스에
 * ③ 스틱: 닿은 자리에 생김 · 반지름 밖으로 끌면 받침이 따라옴 · 주인공이 그쪽으로 · 상하좌우 걷기 칸 · 눌러도 공격하지 않는다(2026-12-11 탭 공격 삭제)
 * ④ 손 떼고 5초 뒤 자동 · 집중은 스틱으로 움직인 시간만(탭 연타로는 0)
 * ⑤ 대장 · 설정 단추로 옆 보기 되돌리기 · 페이지 오류 없음
 * 3판 (2026-12-15, 플레이 소감 "조작한 결과가 안 보이고 보상이 약하다")
 * ⑦ 누르기만으로는 수동이 아니다(끌어야 수동) · 빈 땅 탭은 아무 일 없음 · 몬스터 탭 = 그 몬스터를 노리고 한 방 · 집중은 손으로 싸운 만큼
 * 2판 (2026-12-11, 사용자: "맵 크기 10배로 키우고 동료 제거하고 장비 파츠랑 스킬 이펙트에 몰방")
 * ⑥ 맵 넓이 = 놀이 칸 × 10 · 카메라가 주인공을 따라간다 · 작은 지도 · 출전 동료가 주인공 곁에 서서 같이 친다(2026-12-15 되살림) · 장비 파츠 타격 · 스킬 순서표 연출 · 손 무기
 */
import { launchBrowser } from "./launch-browser.mjs";
const OUT = process.argv[2], BASE = process.env.BASE ?? "http://localhost:5173", H = "mock-local-dev", now = Date.now();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = []; const ok = (n, c, d = "") => results.push([c ? "PASS" : "FAIL", n, d]);
const browser = await launchBrowser({ args: ["--no-sandbox", "--disable-gpu"] });
const page = await browser.newPage();
const errors = []; page.on("pageerror", (e) => errors.push(String(e.message).slice(0, 200)));
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });

const seed = async (view) => {
  const party = ["mia", "leon", "garen", "luna"];
  await page.goto(`${BASE}/favicon.png`, { waitUntil: "domcontentloaded" });
  await page.evaluate((s) => { localStorage.clear(); for (const [k, v] of Object.entries(s)) if (v !== null) localStorage.setItem(k, v); location.href = "/"; }, {
    // 장비 파츠 다섯(세트 섞어서 · 등급 섞어서) — 2판 장비 타격 · 입힌 주인공을 본다
    [`dodgebullets:progression:v1:${H}`]: JSON.stringify({ version: 5, onboardingStep: 4, level: 40, redGems: 500, titanBestStage: 40, pioneeredArea: 5, idleClaimedAt: now, updatedAt: now, partyIds: party, partyCap: 4, sessionCount: 9, claimedRewards: ["dodge-tutorial", "welcome-gift", "story:karaburan-rescue"],
      ownedGear: ["sword-helmet", "sword-armor", "staff-gloves", "bow-boots", "spear-shoulder"], equippedGear: { helmet: "sword-helmet", armor: "sword-armor", gloves: "staff-gloves", boots: "bow-boots", shoulder: "spear-shoulder" }, gearTiers: { "sword-helmet": "SSR", "sword-armor": "UR", "spear-shoulder": "SR" } }),
    // 스킬은 자동 시전 — 2판 스킬 순서표 연출을 본다
    [`dodgebullets:titans:${H}`]: JSON.stringify({ stage: 6, bestStage: 8, gold: 500000, heroes: { mia: 12, leon: 12, garen: 12, luna: 12 }, party, lastActiveAt: now, autoSkill: true,
      skillInventory: { learned: ["strike", "crit", "stoneGuard", "meteor"], levels: { strike: 3, crit: 1, stoneGuard: 1, meteor: 1 }, equipped: { starter: "strike", linkA: "stoneGuard", finisher: "meteor" }, skillCores: 10 } }),
    "dodge-bullets:soundEnabled": "0", "dodgebullets:qa-gems": "0", "dodgebullets:test-phase": "0",
    [`dodgebullets:attendance:v1:${H}`]: JSON.stringify({ lastClaimDate: new Date().toLocaleDateString("sv-SE"), totalDays: 3, consecutiveDays: 3 }),
    "hunt-view": view, "hunt-rail-folded": "0",   // 아이콘 줄은 기본 접힘(2026-12-21) — 이 검사는 펼친 줄을 본다
  }).catch(() => {});
  await page.waitForNavigation({ waitUntil: "networkidle0", timeout: 60000 }).catch(() => {});
  await sleep(1500);
  // 켜면 목장에서 시작한다(2026-12-30) — 뜬 창과 함께 목장(×)도 닫고 사냥터를 본다. 알림 단추는 받을 게 있으면 "받기" 딱지를 달아(12-30) 글이 "받기"가 되니 빼고 누른다 — 누르면 알림 창이 떠 사냥이 멈춘다
  for (let k = 0; k < 4; k += 1) { await page.evaluate(() => { document.querySelector(".rebalance-modal")?.click(); document.querySelector(".idle-claim")?.click(); if (document.querySelector(".ger-camp")) document.querySelector(".hub-sheet-close")?.click(); [...document.querySelectorAll("button:not(.inbox-btn)")].find((b) => b.textContent.trim() === "확인" || b.textContent.trim() === "받기")?.click(); }); await sleep(300); }
};
// 대장 앞 강화 고르기 창이 뜨면 고르지 않고 넘긴다(터치를 덮는다)
const skipPick = () => page.evaluate(() => document.querySelector(".boss-pick-skip")?.click());
const sim = () => page.evaluate(() => {
  const S = window.__topdown; if (!S) return null;
  const f = document.querySelector(".titans-field");
  return { t: S.t, phase: f?.className.match(/phase-[a-z-]+/)?.[0] ?? "", hero: { x: S.hero.x, y: S.hero.y, dir: S.hero.dir, moving: S.hero.moving },
    allies: S.allies, cam: { ...S.cam }, view: S.view, fx: S.fx.map((f) => f.f).concat(S.rings.some((r) => r.sigil) ? ["sigil"] : []), projs: S.projs.map((p) => p.img), zaps: S.zaps.length, atkT: S.hero.atkT, weapon: S.weapon, alive: S.mons.filter((m) => m.dead === null).length, boss: S.mons.some((m) => m.boss && m.dead === null),
    mdirs: S.mons.map((m) => m.dir), sides: S.marks.map((k) => k.side), enc: S.enc, nums: S.nums.length, manual: S.manual, focus: S.focus,
    stick: S.stick ? { p0: S.stick.p0, base: S.stick.base, knob: S.stick.knob, active: S.stick.active } : null, rect: S.rect };
});
const canvasBox = () => page.evaluate(() => { const r = document.querySelector(".td-canvas")?.getBoundingClientRect(); return r ? { x: r.left, y: r.top, w: r.width, h: r.height } : null; });

// ── ① 기본은 옆 보기(자동 브라우저) ──
await seed(null);
await sleep(1500);
const side = await page.evaluate(() => ({ npcs: document.querySelectorAll(".village-npc").length, top: !!document.querySelector(".titans-field.view-top"), canvas: !!document.querySelector(".td-canvas"), hero: getComputedStyle(document.querySelector(".titans-hero")).visibility }));
ok("자동 브라우저 기본은 옆 보기(예전 사냥터 검사 그대로)", !side.top && !side.canvas && side.hero === "visible", JSON.stringify(side));

// ── 켜기 ──
await seed("top");
let s0 = null; for (let i = 0; i < 60 && !(s0 && s0.phase === "phase-combat" && s0.alive > 0); i += 1) { await sleep(200); s0 = await sim(); }
const view = await page.evaluate(() => {
  const v = (sel) => { const e = document.querySelector(sel); return e ? getComputedStyle(e).visibility : "none"; };
  const cv = document.querySelector(".td-canvas");
  // 그려졌나 — 진갈색 외곽선(#33190c) 칸 수 · 색 가짓수
  let ol = 0; const cols = new Set();
  if (cv) { const g = cv.getContext("2d"), d = g.getImageData(0, 0, cv.width, cv.height).data; for (let i = 0; i < d.length; i += 4 * 7) { if (d[i] === 0x33 && d[i + 1] === 0x19 && d[i + 2] === 0x0c) ol += 1; cols.add((d[i] >> 4) * 256 + (d[i + 1] >> 4) * 16 + (d[i + 2] >> 4)); } }
  return { top: !!document.querySelector(".titans-field.view-top"), cw: cv?.width ?? 0, ch: cv?.height ?? 0, ol, cols: cols.size,
    hero: v(".titans-hero"), heroChar: v(".titans-hero .equipped-character"), ally: v(".titans-allies .titan-ally-art"), monster: v(".titans-monster"), bg: v(".titans-background"),
    heroBox: (document.querySelector(".titans-hero")?.getBoundingClientRect().width ?? 0) > 0,
    plate: document.querySelector(".td-hero-anchor .hero-marker b")?.textContent ?? "", plateVis: v(".td-hero-anchor .hero-marker"),
    name: document.querySelector(".td-target-anchor .td-name")?.textContent ?? "", npcs: document.querySelectorAll(".village-npc").length, touch: getComputedStyle(document.querySelector(".titans-field")).touchAction };
});
// 주인공을 전투 시트(heroArt "nb")로 그리면 몽골 시트는 일부러 안 받는다 — 그때 mongolHero 표시는 "loading" 으로 남으니 nb 도 그려진 것으로 본다(TopdownField.tsx)
const mongolAssets = await page.evaluate(() => ({ ...document.querySelector(".td-canvas").dataset }));
ok("켜면 몽골 배경과 캐릭터가 전장에 그려진다", view.top && view.cw > 300 && view.cols > 40 && mongolAssets.mongolBackground === "loaded" && (mongolAssets.mongolHero === "loaded" || mongolAssets.heroArt === "nb"), `${view.cw}×${view.ch} · 색 ${view.cols} · ${JSON.stringify(mongolAssets)}`);
// 동료 그림은 동료 제외(2026-12-17, progression/contentCut) 동안 아예 그리지 않는다(none)
ok("옛 배우 · 배경은 자리만 지키고 숨김(visibility)", view.hero === "hidden" && view.heroChar === "hidden" && ["hidden", "none"].includes(view.ally) && view.monster === "hidden" && view.bg === "hidden" && view.heroBox, JSON.stringify(view).slice(0, 220));
// 2026-12-18(사용자: "캐릭터 위에 직업명 말고 hp바 추가") — 주인공 머리 위 직업 명패는 빼고 캔버스 체력 막대를 그린다.
// 몬스터 이름 앵커(.td-name)는 2026-12-19(269a1c33)에 빠졌다. 이름은 대장만 BOSS 판(.td-boss-name)에 띄운다
ok("주인공 직업 명패는 없고 · 일반 몬스터 이름 앵커도 없다", view.plate.length === 0 && view.name.length === 0, `명패 "${view.plate}" · 이름 "${view.name}"`);
ok("위에서 보는 사냥터엔 마을 주민이 없다(사용자: 바뀐 던전에 npc는 빼주라)", view.npcs === 0, String(view.npcs));
ok("전장은 손가락 끌기를 스크롤로 뺏기지 않는다(touch-action none)", view.touch === "none", view.touch);
if (OUT) await page.screenshot({ path: `${OUT}/hunt-topdown-auto.png` });

// ── ② 무리 · 사방 · 처치 ──
const sides = new Set(), mdirs = new Set(), fxSeen = new Set(), projSeen = new Set(); let zapSeen = 0, atkSeen = 0; let maxAlive = 0, numsSeen = 0, encs = new Set();
// 처치 한 번에 한 마리(2026-12-14 규칙) — 처치 칸이 시작된 뒤 다음 만남 전까지 쓰러진 마리 수를 화면 칸마다 센다
await page.evaluate(() => {
  const K = window.__kills = { runs: [], stop: false }; let cur = null, was = "";
  // 체력이 0 이 되는 칸과 처치 칸(phase)은 한 프레임 어긋날 수 있어 만남(enc)마다 센다
  const fresh = (S) => ({ enc: S.enc, ids: new Set(), dead: new Set(), boss: false, kill: false });
  const f = () => {
    const S = window.__topdown, ph = document.querySelector(".titans-field")?.className.match(/phase-[a-z-]+/)?.[0] ?? "";
    if (S) {
      // 느린 기기(헤드리스 저프레임)에서는 "쓰러짐"과 "다음 만남"이 두 표본 사이에 같이 일어난다 — 닫기 전에 이 만남 몬스터의 쓰러짐을 마저 센다(2026-12-22: 안 세면 5→5 로 보였다)
      if (cur && cur.enc !== S.enc) { for (const m of S.mons) if (m.dead !== null && cur.ids.has(m.id)) cur.dead.add(m.id); if (cur.kill && cur.whole) K.runs.push(cur); cur = null; }
      if (!cur) { cur = fresh(S); cur.whole = was !== ""; }
      for (const m of S.mons) { if (m.dead === null) { cur.ids.add(m.id); if (m.boss) cur.boss = true; } else if (cur.ids.has(m.id)) cur.dead.add(m.id); }
      if (ph === "phase-monster-death" && was !== ph) cur.kill = true;
      was = ph;
    }
    if (!K.stop) requestAnimationFrame(f);
  };
  f();
});
const t0 = Date.now();
while (Date.now() - t0 < 30000) {   // 30초: 처치 · 파츠 타격 · 견갑 쿠나이를 넉넉히 본다(예전엔 사방 등장 3면을 기다리느라 늘 30초를 돌았다)
  const s = await sim(); if (!s) break;
  s.sides.forEach((x) => sides.add(x)); s.mdirs.forEach((d) => mdirs.add(d)); s.fx.forEach((f) => fxSeen.add(f)); s.projs.forEach((f) => projSeen.add(f)); zapSeen += s.zaps; if (s.t - s.atkT < 0.25) atkSeen += 1; encs.add(s.enc);
  maxAlive = Math.max(maxAlive, s.alive); numsSeen = Math.max(numsSeen, s.nums);
  await sleep(90);
}
ok("한 만남이 여러 마리 무리로(≥ 4)", maxAlive >= 4, `최대 ${maxAlive}마리 · 만남 ${encs.size}번`);
// 2026-12-19(269a1c33 "몬스터 부채꼴 배치") 부터 무리는 사방이 아니라 오른쪽 한 면에서 부채꼴로 들어온다
ok("적 무리가 들어오는 쪽에 등장 표시가 뜬다", sides.size >= 1, [...sides].join(","));
// 만남이 느리면(30초에 3번) 끝까지 본 처치 묶음이 0 일 수 있다 — 하나 잡힐 때까지 최대 30초 더 본다
for (let i = 0; i < 60 && !(await page.evaluate(() => window.__kills.runs.length)); i += 1) await sleep(500);
const kills = await page.evaluate(() => { const K = window.__kills; K.stop = true; return K.runs.map((r) => ({ down: r.dead.size, before: r.ids.size, boss: r.boss })); });
ok("처치 한 번에 한 마리만 쓰러지고 나머지는 남는다", kills.length > 0 && kills.every((k) => k.down === 1), kills.map((k) => `${k.boss ? "대장 " : ""}${k.before}→${k.before - k.down}`).join(" · "));
ok("맞은 숫자가 캔버스에 뜬다", numsSeen > 0, String(numsSeen));
// 무리는 269a1c33(12-19)부터 오른쪽 부채꼴에서 온다 — 주인공을 보며 오니 거의 왼쪽이고 위 · 아래가 섞인다. 3방향을 요구하면 느린 판(만남 3번)에서 left,down 만 나와 흔들렸다
ok("몬스터가 여러 방향을 본다(한 칸에 굳지 않는다)", mdirs.size >= 2, [...mdirs].join(","));
// ── ⑥ 2판: 넓은 맵 · 동료 · 장비 타격 · 스킬 연출 · 손 무기 ──
const w2 = await sim();
const areaK = ((w2.rect.x1 - w2.rect.x0) * (w2.rect.y1 - w2.rect.y0)) / ((w2.view.x1 - w2.view.x0) * (w2.view.y1 - w2.view.y0));
ok("맵 넓이 = 놀이 칸의 10배", areaK > 9.5 && areaK < 10.5, `×${areaK.toFixed(2)} · 맵 ${w2.rect.x1}×${w2.rect.y1}`);
// 동료(2026-12-15 되살림) — 최대 12초(몬스터 사이를 걷는 동안은 아무도 안 친다): 넷 다 주인공 곁(화면 안) · 저마다 공격 · 서로 안 포개짐. 컷인은 여전히 숨긴다
{
  const far = {}, atk = {}; let n = 0, stack = 0, seen = 0;
  for (let i = 0; i < 120 && (i < 90 ||   // 3초만 재면 동료 둘이 스쳐 지나가는 한 번에 흔들린다(전체로는 2~3%)
    Object.values(atk).filter((v) => v.size > 1).length < 3); i += 1) {
    const A = await page.evaluate(() => { const S = window.__topdown; return S.allies.map((a) => ({ id: a.id, d: Math.hypot(a.x - S.hero.x, a.y - S.hero.y), x: a.x, y: a.y, atkT: a.atkT })); });
    n = A.length; seen += 1;
    for (const a of A) { (far[a.id] ??= []).push(a.d); (atk[a.id] ??= new Set()).add(a.atkT); }
    if (A.some((a, p) => A.some((b, q) => q > p && Math.hypot(a.x - b.x, (a.y - b.y) * 1.5) < 14))) stack += 1;
    await sleep(100);
  }
  const med = Object.fromEntries(Object.entries(far).map(([k, v]) => [k, Math.round(v.sort((a, b) => a - b)[v.length >> 1])])), hits = Object.fromEntries(Object.entries(atk).map(([k, v]) => [k, v.size - 1]));
  // 동료 제외(2026-12-17, progression/contentCut) 동안은 사냥터에 동료가 없는지만 본다
  if (n === 0) ok("동료 제외 중: 위에서 보는 사냥터에 동료가 없다", !(await page.evaluate(() => document.querySelector(".titans-allies .titan-ally-art"))));
  else ok("출전 동료가 모두 주인공 곁에서 같이 싸운다", n === 4 && Object.values(med).every((d) => d < 150) && Object.values(hits).filter((h) => h > 0).length >= 3, `거리 ${JSON.stringify(med)} · 공격 ${JSON.stringify(hits)}`);
  ok("동료 몸이 포개지지 않는다", stack <= seen * 0.15, `${stack}/${seen}`);
  ok("동료 컷인은 숨긴다", !(await page.evaluate(() => [...document.querySelectorAll(".ally-cutin")].some((e) => getComputedStyle(e).visibility === "visible"))));
}
const GEAR_FX = ["spark", "dust", "claw", "smoke"].filter((f) => fxSeen.has(f)).concat([...fxSeen].filter((f) => /^(arc|cut)-/.test(f)));
ok("장비 파츠 타격이 그려진다 — 동료가 없으면 주인공 평타 사이사이(투구 빛살 · 갑옷 충격 · 장갑 할퀴기 · 신발 돌진 · 견갑 쿠나이)", GEAR_FX.length >= 3 && (projSeen.has("kunai") || zapSeen > 0), `${GEAR_FX.join(",")} · 탄 ${[...projSeen]} · 번개 ${zapSeen}`);
// 시전 원은 2026-12-15부터 벡터 마법진(S.rings sigil) — 32px 도트 원(circle)을 150px 로 늘린 계단 덩어리를 걷어 냈다
ok("스킬 시전이 순서표대로 그려진다(발밑 시전 원 + 스킬 그림)", fxSeen.has("sigil") && ["big-blade", "cutx-blade", "shield", "rockspike", "rock", "explosion", "boost"].some((f) => fxSeen.has(f)), [...fxSeen].join(","));
ok("주인공이 무기를 휘두른다(평타 그림 · 공격 칸)", atkSeen > 0 && (fxSeen.has("curve-blade") || fxSeen.has("cut-blade") || projSeen.has("arrow") || projSeen.has("orb")), `공격 칸 ${atkSeen} · 무기 ${w2.weapon}`);
const mini = await page.evaluate(() => { const c = document.querySelector(".td-mini"); return c ? getComputedStyle(c).display : "missing"; });
ok("세로 전장의 중복 미니맵은 숨긴다", mini === "none", mini);
// 2026-12-14 사용자: 성장 탭은 오른쪽 세로 아이콘 줄(ui/huntRail.css) — 하단 메뉴의 성장 · 사냥터 · 상점 단추는 숨긴다
const nav = await page.evaluate(() => { const tabs = document.querySelector(".titans-growth-tabs"), button = document.querySelector(".nav-growth"), panel = document.querySelector(".hub-inline"), r = tabs?.getBoundingClientRect(); return { rail: !!tabs && getComputedStyle(tabs).flexDirection === "column" && r.left > innerWidth / 2, button: !!button && getComputedStyle(button).display === "none", panelHidden: !!panel && panel.hidden && getComputedStyle(panel).display === "none" }; });
ok("게임 시작 시 장비 성장 서랍은 닫힌다", nav.panelHidden, JSON.stringify(nav));
ok("성장 탭은 오른쪽 세로 아이콘 줄 · 하단 메뉴 성장 단추는 숨김", nav.rail && nav.button, JSON.stringify(nav));
await page.evaluate(() => document.querySelector(".nav-growth")?.click()); await sleep(500);
const open = await page.evaluate(() => ({ tabs: getComputedStyle(document.querySelector(".titans-growth-tabs")).display !== "none", expanded: document.querySelector(".nav-growth")?.getAttribute("aria-expanded"), panelHidden: document.querySelector(".hub-inline")?.hidden }));
// 2026-12-18(사용자: "장비나 스킬 인벤토리도 스크롤하지 않고 모두다 보이게") — 장비 · 스킬 · 칸 성장 서랍이 열린 동안엔 오른쪽 아이콘 줄을 숨긴다(ui/khanPixel.css)
ok("성장 메뉴를 누르면 성장 서랍이 열린다(여는 동안 아이콘 줄은 숨김)", !open.tabs && open.expanded === "true" && open.panelHidden === false, JSON.stringify(open));
await page.evaluate(() => document.querySelector(".nav-growth")?.click()); await sleep(300);
const layout = await page.evaluate(() => {
  const field = document.querySelector(".titans-field.view-top"), nav = document.querySelector(".titans-bottom-nav"), power = field?.querySelector(".hud-power");
  const skills = [...field.querySelectorAll(".titans-skill small")];
  const fits = skills.every((s) => { const r = s.getBoundingClientRect(), b = s.parentElement.getBoundingClientRect(); return r.top >= b.top && r.bottom <= b.bottom && r.left >= b.left && r.right <= b.right; });
  const skip = document.createElement("button"); skip.className = "titans-transition-skip"; field.append(skip);
  const hidden = !power || getComputedStyle(power).visibility === "hidden";
  skip.remove();
  // 집중 칩은 주인공 옆으로 옮겨 50% 넘을 때만 뜬다(2026-12-28 UI 리팩토링 1) — 떠 있을 때만 버프와 견준다
  const modeEl = field.querySelector(".td-mode"), mode = modeEl && getComputedStyle(modeEl).display !== "none" ? modeEl.getBoundingClientRect() : null, buffs = document.querySelector(".titans-buffs")?.getBoundingClientRect();
  const buffClear = !mode || !buffs || buffs.height < 2 || buffs.top >= mode.bottom || buffs.bottom <= mode.top || buffs.left >= mode.right || buffs.right <= mode.left;
  return { gap: nav.getBoundingClientRect().top - field.getBoundingClientRect().bottom, fits, hidden, buffClear, skillCount: skills.length };
});
ok("스킬 남은 시간은 버튼 안에 표시된다", layout.skillCount > 0 && layout.fits, JSON.stringify(layout));
ok("스킵과 전투력은 겹치지 않는다", layout.hidden, JSON.stringify(layout));
ok("버프와 자동/수동 칩은 겹치지 않는다", layout.buffClear, JSON.stringify(layout));
ok("전장과 하단 메뉴 사이 빈 공간은 작다", layout.gap >= -2 && layout.gap <= 12, JSON.stringify(layout));
// 관리 페이지(캐릭터) 열었을 때 하단 메뉴가 1줄로 유지되고 제목이 보인다
await page.evaluate(() => [...document.querySelectorAll(".titans-bottom-nav > button")].find((b) => b.textContent.includes("캐릭터"))?.click());
await sleep(400);
const sheetNav = await page.evaluate(() => {
  const nav = document.querySelector(".titans-bottom-nav"), title = document.querySelector(".hub-sheet-title")?.textContent?.trim() ?? "";
  const sheet = document.querySelector(".hub-sheet")?.getBoundingClientRect(), head = document.querySelector(".titans-header")?.getBoundingClientRect();
  return { h: Math.round(nav?.getBoundingClientRect().height ?? 0), title, headTop: Math.round(head?.top ?? -1), sheetLeft: Math.round(sheet?.left ?? -1), sheetW: Math.round(sheet?.width ?? 0), vw: window.innerWidth };
});
ok("관리 탭에서도 하단 메뉴는 1줄 · 상단 네비와 시트 여백 없이 정렬", sheetNav.h > 0 && sheetNav.h <= 66 && sheetNav.title === "캐릭터" && sheetNav.headTop === 0 && Math.abs(sheetNav.sheetLeft) <= 1 && Math.abs(sheetNav.sheetW - sheetNav.vw) <= 2, JSON.stringify(sheetNav));
await page.evaluate(() => [...document.querySelectorAll(".titans-bottom-nav > button")].find((b) => b.textContent.includes("사냥터"))?.click());
await sleep(300);
if (OUT) await page.screenshot({ path: `${OUT}/hunt-topdown-fx.png` });

// ── ③ 스틱 ──
await skipPick(); await sleep(200);
// 자동으로 나간 돌진 스킬은 스틱과 달리 스킬 쪽을 보고 몸을 날린다(의도) — 스틱만 재게 자동 스킬을 끄고, 나가던 돌진이 끝나길 기다린다
// AUTO 하나(2026-12-28 UI 리팩토링 1) → 2026-12-31(046bd068 · 라이브 재테스트 P2-3): 단추는 "스킬 자동". 끄면 평타 · 스킬 자동이 같이 꺼지고(autoAttack · autoSkill), 공격 단추(.td-attack, "공격")를 눌러 직접 친다(손 조작 +N%)
const autoToggle = (_which, on) => page.evaluate((on) => { const b = document.querySelector('.qol-btn[data-auto="all"]'); if (b && (b.getAttribute("aria-pressed") === "true") !== on) b.click(); return !!b; }, on);
const autoSkill = (on) => autoToggle("all", on);
// 저장은 조금 늦게 써진다(부하가 크면 0.6초를 넘는다) — 기대한 값이 될 때까지 3초 안에서 기다린다
const autoSaved = async (want) => { let v; for (let k = 0; k < 30; k += 1) { v = await page.evaluate(() => { const t = JSON.parse(localStorage.getItem("dodgebullets:titans:mock-local-dev") || "{}"); return { attack: t.autoAttack, skill: t.autoSkill }; }); if (v.skill === want) break; await sleep(100); } return v; };
ok("AUTO 단추가 하나 있다(예전 평타 · 스킬 둘 대신)", (await page.$$(".qol-btn[data-auto]")).length === 1 && await autoSkill(false));
{ const sv = await autoSaved(false); const hint = await page.evaluate(() => document.querySelector("[data-hunt-hint]")?.textContent ?? ""); ok("AUTO 를 끄면 평타 · 스킬 자동이 같이 꺼지고 · 안내 줄이 직접 누르기와 손 조작 보상을 말한다", sv.skill === false && sv.attack === false && /자동 끔/.test(hint) && /직접/.test(hint) && /\+\d+%/.test(hint), `${JSON.stringify(sv)} · ${hint}`); }
await sleep(900);
// 평타 횟수 = DEV 피해 장부의 #auto(주인공 자동 공격만). 휘두름 그림(atkT)은 캐릭터 고유 스킬도 쓰므로 세지 않는다. 맞는 숫자가 0.3초쯤 늦게 오니 창 끝에 기다린다
const autoHits = () => page.evaluate(() => { const d = window.__huntState?.().dmg ?? {}; return (d["#auto"] ?? 0) + (d["#auto@boss"] ?? 0); });
const swings = async (ms) => { await sleep(400); const a = await autoHits(); await sleep(ms); return (await autoHits()) - a; };
await autoToggle("all", true);
{ const sv = await autoSaved(true); ok("AUTO 를 켜면 스킬 자동이 켜진다", sv.skill === true && await page.evaluate(() => document.querySelector('.qol-btn[data-auto="all"]')?.getAttribute("aria-pressed") === "true"), JSON.stringify(sv)); }
await autoToggle("all", false); await sleep(400);
const offSw = await swings(3000);
// 끈 동안엔 공격 단추가 "공격"(수동)으로 서고, 누르면 친다(tapMonster) — 저장의 탭 수(totalTaps)가 오른다. 전투 칸에서만 친다
const atkBtn = await page.evaluate(() => { const b = document.querySelector(".td-attack"); return b ? { manual: b.classList.contains("is-manual"), label: b.querySelector("small")?.textContent?.trim() } : null; });
const tapsNow = () => page.evaluate((h) => JSON.parse(localStorage.getItem(`dodgebullets:titans:${h}`) || "{}").totalTaps ?? 0, H);
const h0 = await tapsNow();
for (let k = 0, pressed = 0; k < 40 && pressed < 4; k += 1) {
  const pt = await page.evaluate(() => { const h = window.__huntState?.(), b = document.querySelector(".td-attack"); if (!b || h?.phase !== "combat" || !h.formation) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  if (!pt) { await sleep(250); continue; }
  await page.touchscreen.tap(pt.x, pt.y); pressed += 1; await sleep(400);
}
await sleep(1200);
const tapHits = (await tapsNow()) - h0;
await autoToggle("all", true); await sleep(300);
ok("AUTO 를 끄면 평타가 저절로 나가지 않고 · 공격 단추가 '공격'(수동)으로 서서 누르면 친다", offSw <= 1 && atkBtn?.manual === true && atkBtn?.label === "공격" && tapHits >= 1, `끔 동안 저절로 평타 ${offSw}회 · 단추 ${JSON.stringify(atkBtn)} · 눌러서 맞힌 ${tapHits}회`);
// 강 · 바위가 막으니(2026-12-15) 사방 160px 가 트인 자리에서 잰다 — 지도 가운데에 가장 가까운 곳(가장자리면 카메라가 더 못 간다). 방향마다 여기서 다시 시작한다(걷다가 바위에 닿으면 멈춰 서서 몬스터를 본다)
const toOpen = () => page.evaluate(() => {
  const S = window.__topdown, W = S.walk; if (!W) return;
  let best = null, bd = Infinity;
  for (let cy = 20; cy < W.ny - 20; cy += 2) for (let cx = 20; cx < W.nx - 20; cx += 2) {
    let free = true;
    for (let y = cy - 20; y <= cy + 20 && free; y += 1) for (let x = cx - 20; x <= cx + 20; x += 1) if (W.cell[y * W.nx + x]) { free = false; break; }
    const d = Math.hypot(cx - W.nx / 2, cy - W.ny / 2);
    if (free && d < bd) { bd = d; best = { x: W.x0 + cx * 8, y: W.y0 + cy * 8 }; }
  }
  if (best) { S.hero.x = best.x; S.hero.y = best.y; }
});
await toOpen();
const box = await canvasBox();
const sx = box.x + box.w * 0.5, sy = box.y + box.h * 0.62;
await page.touchscreen.touchStart(sx, sy);
await sleep(120);
let st = await sim();
// 2026-12-15: 누르기만 해서는 수동이 아니다 — 끌어야(DRAG_PX) 수동. 대장 연타 뒤 남은 탭이 주인공을 5초 세우던 문제
ok("닿은 자리에 스틱이 생긴다(누르기만으로는 수동이 아니다)", !!st.stick && Math.abs(st.stick.p0.x - (sx - box.x)) < 2 && Math.abs(st.stick.p0.y - (sy - box.y)) < 2 && !st.manual, JSON.stringify(st.stick?.p0));
const dirsSeen = {}; let camMoved = 0, camIn = true;
for (const [name, dx, dy] of [["left", -110, 0], ["up", 0, -110], ["right", 110, 0], ["down", 0, 110]]) {
  await toOpen(); await sleep(350);
  const before = await sim();
  for (let k = 1; k <= 6; k += 1) { await page.touchscreen.touchMove(sx + (dx * k) / 6, sy + (dy * k) / 6); await sleep(16); }
  await sleep(500);
  // 캐릭터 고유 스킬은 자동 스킬을 꺼도 나간다 — 몸을 날리는 중이면 끝난 뒤에 잰다
  for (let k = 0; k < 15 && await page.evaluate(() => { const S = window.__topdown, H = S.hero; return !!H.warp || (H.castT !== undefined && S.t - H.castT < 0.6); }); k += 1) await sleep(80);
  const after = await sim();
  camMoved = Math.max(camMoved, Math.hypot(after.cam.x - before.cam.x, after.cam.y - before.cam.y));
  { const hx = after.hero.x - after.cam.x, hy = after.hero.y - after.cam.y; if (hx < after.view.x0 - 4 || hx > after.view.x1 + 4 || hy < after.view.y0 - 4 || hy > after.view.y1 + 8) camIn = false; }
  dirsSeen[name] = { dir: after.hero.dir, dx: Math.round(after.hero.x - before.hero.x), dy: Math.round(after.hero.y - before.hero.y), follow: after.stick ? Math.round(Math.hypot(after.stick.knob.x - after.stick.base.x, after.stick.knob.y - after.stick.base.y)) : -1 };
  if (name === "left" && OUT) await page.screenshot({ path: `${OUT}/hunt-topdown-stick.png` });
  await page.touchscreen.touchMove(sx, sy); await sleep(60);
}
ok("반지름 밖으로 끌면 받침이 따라온다(손잡이 거리 = 반지름 46)", Object.values(dirsSeen).every((d) => Math.abs(d.follow - 46) <= 1), JSON.stringify(Object.fromEntries(Object.entries(dirsSeen).map(([k, v]) => [k, v.follow]))));
ok("카메라가 주인공을 따라간다(주인공 화면 자리가 놀이 칸 안)", camMoved > 15 && camIn, `카메라 이동 ${Math.round(camMoved)}px`);
ok("주인공이 스틱 쪽으로 움직이고 그쪽을 본다(상하좌우)", dirsSeen.left.dx < -15 && dirsSeen.right.dx > 15 && dirsSeen.up.dy < -15 && dirsSeen.down.dy > 15 && Object.entries(dirsSeen).every(([k, v]) => v.dir === k), JSON.stringify(dirsSeen));
await autoSkill(true);
// 스틱을 쥔 채 서 있으면 몰려온 무리와 싸운다 — 손으로 싸운 한 방이 집중을 채운다(무리가 오는 박자에 따라 몇 초)
st = await sim(); for (let i = 0; i < 30 && st.focus <= 0.05; i += 1) { await sleep(200); st = await sim(); }
// 2026-12-15: 집중은 움직인 시간이 아니라 손으로 싸운 만큼(스틱으로 움직이는 중 주인공 한 방 = 1/15)
ok("스틱으로 싸우면 집중이 찬다", st.focus > 0.05, st.focus.toFixed(2));
await page.touchscreen.touchEnd();
const upAt = Date.now();
await sleep(3800);
const mid = await sim();
let back = null; while (Date.now() - upAt < 7000) { back = await sim(); if (!back.manual) break; await sleep(100); }
const backMs = Date.now() - upAt;
ok("손 떼고 5초 뒤 자동으로 돌아간다", mid.manual && !back.manual && backMs >= 4800 && backMs <= 6200, `${(backMs / 1000).toFixed(1)}초`);

// ── ④ 탭 — 빈 땅은 아무 일 없음 · 몬스터는 그 몬스터를 노리고 한 방(2026-12-15 되살림, 12-11 "탭 누르면 공격하는 기능 삭제"를 뒤집음) ──
await skipPick();
const savedTaps = () => page.evaluate((h) => JSON.parse(localStorage.getItem(`dodgebullets:titans:${h}`) || "{}").totalTaps ?? 0, H);
// 화면 위 점 고르기 — want "empty": 어느 산 몬스터와도 먼 땅 · "mon": 지금 대상이 아니고 홀로 선 몬스터
const pickPoint = (want) => page.evaluate((b, want) => {
  // 대열이 다 선 뒤(formation) — 그 전엔 자동 공격처럼 탭 한 방도 쉰다
  const S = window.__topdown; if (!S || !document.querySelector(".titans-field")?.className.includes("phase-combat") || !window.__huntState?.().formation) return null;
  const z = b.w > b.h ? 0.8 : 0.68, alive = S.mons.filter((m) => m.dead === null && !m.boss);
  const onScreen = (x, y) => (x - S.cam.x) * z > 30 && (x - S.cam.x) * z < b.w - 30 && (y - S.cam.y) * z > b.h * 0.3 && (y - S.cam.y) * z < b.h - 120
    && !document.elementFromPoint(b.x + (x - S.cam.x) * z, b.y + (y - 22 - S.cam.y) * z)?.closest("button");   // 오른쪽 아이콘 줄(huntRail) 밑이면 단추가 탭을 받는다
  const scr = (x, y, id) => ({ id, x: b.x + (x - S.cam.x) * z, y: b.y + (y - S.cam.y) * z });
  if (want === "empty") {
    for (let gy = 0; gy < 8; gy += 1) for (let gx = 0; gx < 6; gx += 1) {
      const x = S.cam.x + (b.w * (0.15 + gx * 0.14)) / z, y = S.cam.y + (b.h * (0.32 + gy * 0.06)) / z;
      if (onScreen(x, y) && S.mons.every((m) => m.dead !== null || Math.hypot(m.x - x, m.y - 22 - y) > 110)) return scr(x, y, null);
    }
    return null;
  }
  let cur = null, bd = Infinity; for (const m of alive) { const d = Math.hypot(m.x - S.hero.x, m.y - S.hero.y); if (d < bd) { bd = d; cur = m; } }
  const m = alive.find((q) => q !== cur && alive.every((o) => o === q || Math.hypot(o.x - q.x, o.y - q.y) > 36) && onScreen(q.x, q.y));
  return m ? scr(m.x, m.y - 22, m.id) : null;
}, box, want);
let emptyRes = null;
for (let tries = 0; tries < 30 && !emptyRes; tries += 1) {
  const pt = await pickPoint("empty");
  if (!pt) { await sleep(300); continue; }
  const t0 = await savedTaps(), l0 = await page.evaluate(() => window.__topdown.lockId);
  for (let k = 0; k < 4; k += 1) { await page.touchscreen.tap(pt.x, pt.y); await sleep(160); }
  await sleep(1200);
  const st2 = await sim(), l1 = await page.evaluate(() => window.__topdown.lockId);
  emptyRes = { taps: `${t0}→${await savedTaps()}`, same: (await savedTaps()) === t0, lock: `${l0}→${l1}`, lockSame: l1 === l0, manual: st2.manual };
}
ok("빈 땅을 눌러도 공격하지 않는다(탭 수 그대로 · 대상 그대로)", !!emptyRes && emptyRes.same && emptyRes.lockSame, JSON.stringify(emptyRes));
ok("빈 땅을 눌러도 주인공이 서지 않는다(수동으로 바뀌지 않음)", !!emptyRes && !emptyRes.manual, `수동 ${emptyRes?.manual}`);
// 몬스터를 누르면 그 몬스터를 노리고 한 방 — 주인공 큰 숫자(kind h)가 그 몬스터에 뜨고 저장의 탭 수가 오른다
// 고르고 누르는 사이에 무리가 다 쓰러지면(전투 칸 끝) 한 방이 없는 게 맞다 — 손을 뗀 순간이 전투 중이었던 탭만 본다
await page.evaluate(() => document.querySelector(".titans-field").addEventListener("pointerup", () => { const h = window.__huntState(); window.__tapLive = h.phase === "combat" && h.formation; }, true));
// 자리를 고르고 누르는 사이에도 몬스터는 걷는다 — 손을 뗀 순간 그 점에 닿는 몬스터들 중 하나를 고르면 맞다
await page.evaluate((b) => document.querySelector(".titans-field").addEventListener("pointerup", (e) => { const S = window.__topdown, z = b.w > b.h ? 0.8 : 0.68, x = S.cam.x + (e.clientX - b.x) / z, y = S.cam.y + (e.clientY - b.y) / z; window.__tapNear = S.mons.filter((m) => m.dead === null && Math.hypot(m.x - x, m.y - (m.boss ? 40 : 22) - y) < (m.rad ?? 20) + 42).map((m) => m.id); }, true), box);
let lockRes = null;
for (let tries = 0; tries < 90 && !lockRes; tries += 1) {   // 공속 3배(2026-12-21) 뒤엔 살아 있는 둘째 몬스터가 드물다
  const pt = await pickPoint("mon");
  if (!pt) { await sleep(300); continue; }
  const t0 = await savedTaps();
  await page.touchscreen.tap(pt.x, pt.y);
  if (!(await page.evaluate(() => window.__tapLive))) { await sleep(300); continue; }
  await sleep(80);
  const lock = await page.evaluate(() => ({ lock: window.__topdown.lockId, near: window.__tapNear, manual: window.__topdown.manual }));
  let num = false; for (let i = 0; i < 12 && !num; i += 1) { await sleep(60); num = await page.evaluate((id) => window.__topdown.nums.some((n) => (n.kind === "h" || n.kind === "c") && n.mon === id), lock.lock); }
  await sleep(1200);
  lockRes = { id: pt.id, ...lock, num, taps: `${t0}→${await savedTaps()}`, more: (await savedTaps()) > t0 };
}
ok("몬스터를 누르면 그 몬스터를 노리고 한 방(대상 고정 · 주인공 숫자 · 탭 수 +)", !!lockRes && lockRes.near.includes(lockRes.lock) && !lockRes.manual && lockRes.num && lockRes.more, JSON.stringify(lockRes));

// ── ⑤ 대장 ──
let bossShown = false;
for (let i = 0; i < 300 && !bossShown; i += 1) {
  await skipPick();
  bossShown = await page.evaluate(() => { const b = document.querySelector(".titans-boss-challenge"), f = document.querySelector(".titans-field"); if (b && f?.className.includes("phase-combat")) { b.click(); return true; } return false; });
  if (!bossShown && (await sim())?.boss) break;   // 대장 층이 저절로(자동 도전) 오면 단추 없이 대장이 선다
  if (!bossShown) await sleep(200);
}
let bossSim = null; for (let i = 0; i < 80 && !(bossSim && bossSim.boss); i += 1) { await sleep(200); await skipPick(); bossSim = await sim(); }
// 느린 실행에선 단추를 찾기 전에 대장 층이 저절로 와 단추가 안 뜬다 — 그때도 캔버스에 대장이 서면 같은 결과로 본다
const bossAlready = !bossShown && !!bossSim?.boss;
ok("대장 도전 → 캔버스에 대장이 선다", (bossShown || bossAlready) && !!bossSim?.boss, `단추 ${bossShown} · 대장 ${bossSim?.boss}${bossAlready ? " (대장 층이 먼저 옴)" : ""}`);
if (OUT) await page.screenshot({ path: `${OUT}/hunt-topdown-boss.png` });

// ── ⑥ 설정 단추로 옆 보기 ──
// 설정은 마이페이지 위로 옮겼다(2026-12-18 사용자: "하단 설정을 마이페이지 적당한 상단위에") — 왼쪽 위 초상으로 마이페이지를 연 뒤 설정
if (!(await page.$(".settings-toggle"))) { await page.evaluate(() => document.querySelector(".mypage-icon")?.closest("button")?.click()); await sleep(1200); }
await page.evaluate(() => document.querySelector(".settings-toggle")?.click()); await sleep(400);
await page.evaluate(() => document.querySelector('.settings-more[aria-expanded="false"]')?.click()); await sleep(200);
const btn = await page.evaluate(() => { const b = document.querySelector(".settings-hunt-view"); return b ? b.textContent : ""; });
await page.evaluate(() => document.querySelector(".settings-hunt-view")?.click()); await sleep(800);
// 마이페이지에서 바꿨으면 사냥터로 돌아가 본다
if (await page.$(".character-back")) { await page.evaluate(() => document.querySelector(".character-back")?.click()); await sleep(1500); }
const back2 = await page.evaluate(() => ({ top: !!document.querySelector(".titans-field.view-top"), canvas: !!document.querySelector(".td-canvas"), hero: getComputedStyle(document.querySelector(".titans-hero")).visibility, saved: localStorage.getItem("hunt-view") }));
ok("설정 '사냥터 보기'로 옆 보기로 되돌린다", /사냥터 보기/.test(btn) && !back2.top && !back2.canvas && back2.hero === "visible" && back2.saved === "side", `${btn} · ${JSON.stringify(back2)}`);

ok("페이지 오류 없음", errors.length === 0, errors.join(" | "));
await browser.close();
for (const [s, n, d] of results) console.log(`${s} ${n}${d ? ` — ${d}` : ""}`);
const fail = results.filter((r) => r[0] === "FAIL").length;
console.log(fail ? `${fail} FAIL` : "ALL PASS");
process.exit(fail ? 1 : 0);
