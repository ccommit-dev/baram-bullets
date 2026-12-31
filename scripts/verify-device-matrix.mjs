/**
 * 기기별 화면 검사(2026-12-31, 사용자: "안드로이드 ios 기기별 ui icon 화면 가로 세로 테스트 진행").
 *
 *   node scripts/verify-device-matrix.mjs [outDir] [BASE]     (개발 서버 5173 — App 의 개발 탐침 __areaCut · __openNadamDev 를 쓴다)
 *   DEVICES=se,pixel8 로 일부만, SHOTS=all 로 모든 화면을 찍는다(기본은 문제 난 화면과 기기마다 한 벌)
 *
 * 안드로이드 · iOS 폰과 태블릿 화면 크기를 세로 · 가로로 돌며 화면 다섯(제목 · 사냥터 · 지역 컷씬 3장 · 활터 고르기 · 활터 쏘는 중)을 띄우고 잰다.
 *   ① 가로 넘침: 문서가 옆으로 밀리지 않는다(scrollWidth ≤ 화면 폭)
 *   ② 화면 밖: 꼭 보여야 하는 것(제목 로고 · 시작 단추 · 아래 탭 · 각성 단추 · 컷씬 글 · 다음 단추 · 활터 점수판 · 도전 단추)이 화면 안에 통째로 있다
 *   ③ 겹침: 컷씬 글과 단추, 제목 로고와 시작 단추가 서로 덮지 않는다
 *   ④ 아이콘: 화면에 보이는 그림(img)과 새 배경 그림이 모두 받아졌다(깨진 그림 0)
 *   ⑤ 글자 잘림: 단추 안 글자가 단추 밖으로 나가지 않는다
 *   ⑦ 눌리는가(목장): 맨 아래 시작 단추(양 떼 출정하기 · 출정 › 정복 지도)가 밀어 올리지 않아도 통째로 보이고, 가운데와 아래 끝을 눌렀을 때 그 단추가 받는다
 *   ⑥ 단추 겹침(사냥터): 보이는 단추 둘이 작은 쪽 넓이의 1/4 넘게 서로 덮지 않는다 · 아래(옆) 메뉴 단추는 폭 30px 이상
 * 실제 기기 · 에뮬레이터가 아니라 화면 크기와 터치만 흉내 낸다 — 노치(safe-area) · 실제 글꼴 · WebView 차이는 여기서 못 본다.
 */
import { launchBrowser } from "./launch-browser.mjs";
import { mkdirSync, writeFileSync } from "node:fs";

const OUT = process.argv[2] ?? "device-matrix", BASE = process.argv[3] ?? "http://localhost:5173", H = "mock-local-dev";
mkdirSync(OUT, { recursive: true });
const DEVICES = [
  { id: "android-small", os: "Android", name: "작은 안드로이드 폰", w: 360, h: 640 },
  { id: "galaxy-s", os: "Android", name: "갤럭시 S 계열", w: 360, h: 800 },
  { id: "pixel8", os: "Android", name: "픽셀 8", w: 412, h: 915 },
  { id: "galaxy-fold", os: "Android", name: "갤럭시 폴드(펼침)", w: 673, h: 841 },
  { id: "galaxy-tab", os: "Android", name: "갤럭시 탭", w: 800, h: 1280 },
  { id: "se", os: "iOS", name: "아이폰 SE", w: 375, h: 667 },
  // 인앱 브라우저 — 위 주소줄과 아래 도구줄이 화면을 먹는다(카카오톡 iOS 에서 잰 값, 2026-12-31 사용자 캡처: 430 × 932 폰의 보이는 높이 736)
  { id: "inapp-se", os: "iOS", name: "아이폰 SE · 카카오톡 인앱", w: 375, h: 553, portraitOnly: true },
  { id: "inapp-promax", os: "iOS", name: "아이폰 15 프로 맥스 · 카카오톡 인앱", w: 430, h: 736, portraitOnly: true },
  { id: "iphone15", os: "iOS", name: "아이폰 15", w: 393, h: 852 },
  { id: "promax", os: "iOS", name: "아이폰 15 프로 맥스", w: 430, h: 932 },
  { id: "ipad", os: "iOS", name: "아이패드", w: 768, h: 1024 },
  { id: "ipadpro", os: "iOS", name: "아이패드 프로 11", w: 834, h: 1194 },
].filter((d) => !process.env.DEVICES || process.env.DEVICES.split(",").includes(d.id));
const ALL_SHOTS = process.env.SHOTS === "all";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await launchBrowser({ args: ["--no-sandbox", "--disable-gpu", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
// 화면 크기마다 새 페이지 — 한 페이지에서 세로 다음 가로로 넘기면 활터(three.js)가 떠 있는 채 다음 이동이 끝나지 않았다
let page = await browser.newPage();

const seed = () => {
  const now = Date.now();
  return {
    [`dodgebullets:progression:v1:${H}`]: JSON.stringify({ version: 5, onboardingStep: 4, level: 40, redGems: 500, titanBestStage: 40, pioneeredArea: 5, idleClaimedAt: now, updatedAt: now, partyIds: [], partyCap: 4, sessionCount: 9, claimedRewards: ["dodge-tutorial"] }),
    [`dodgebullets:titans:${H}`]: JSON.stringify({ stage: 12, bestStage: 30, gold: 500000, heroes: {}, lastActiveAt: now, autoSkill: true }),
    "dodge-bullets:soundEnabled": "0", "dodgebullets:qa-gems": "0", "dodgebullets:test-phase": "0",
    [`dodgebullets:attendance:v1:${H}`]: JSON.stringify({ lastClaimDate: new Date().toLocaleDateString("sv-SE"), totalDays: 3, consecutiveDays: 3 }),
    "hunt-view": "top",
  };
};
/** 화면 하나 재기 — must: 화면 안에 통째로 있어야 하는 것, apart: 서로 덮으면 안 되는 짝, bg: 받아졌어야 하는 배경 그림 주인 */
const measure = (spec) => page.evaluate(async (spec) => {
  await document.fonts.ready;
  const vw = innerWidth, vh = innerHeight, bad = [];
  const box = (sel) => { const el = [...document.querySelectorAll(sel)].find((e) => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && cs.display !== "none"; }); return el ? { el, r: el.getBoundingClientRect() } : null; };
  if (document.documentElement.scrollWidth > vw + 1) bad.push(`가로 넘침 ${document.documentElement.scrollWidth} > ${vw}`);
  for (const sel of spec.must ?? []) {
    const b = box(sel);
    if (!b) { bad.push(`없음 ${sel}`); continue; }
    const { r } = b, out = Math.max(-r.left, -r.top, r.right - vw, r.bottom - vh);
    if (out > 1.5) bad.push(`화면 밖 ${sel} ${Math.round(out)}px (${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}×${Math.round(r.height)})`);
  }
  for (const [a, b] of spec.apart ?? []) {
    const A = box(a), B = box(b);
    if (!A || !B) continue;
    const ox = Math.min(A.r.right, B.r.right) - Math.max(A.r.left, B.r.left), oy = Math.min(A.r.bottom, B.r.bottom) - Math.max(A.r.top, B.r.top);
    if (ox > 2 && oy > 2) bad.push(`겹침 ${a} ↔ ${b} ${Math.round(ox)}×${Math.round(oy)}px`);
  }
  if (spec.noOverlap) {
    const vis = (e) => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 4 && r.height > 4 && cs.visibility !== "hidden" && cs.display !== "none" && Number(cs.opacity) > 0.05 && r.right > 0 && r.bottom > 0 && r.left < vw && r.top < vh; };
    const nm = (e) => `${String(e.className).trim().split(/\s+/).slice(0, 2).join(".")}"${(e.textContent || "").trim().slice(0, 6)}"`;
    const btns = [...document.querySelectorAll(spec.noOverlap)].filter(vis);
    for (let i = 0; i < btns.length; i += 1) for (let j = i + 1; j < btns.length; j += 1) {
      const a = btns[i], b = btns[j]; if (a.contains(b) || b.contains(a)) continue;
      const A = a.getBoundingClientRect(), B = b.getBoundingClientRect();
      const ox = Math.min(A.right, B.right) - Math.max(A.left, B.left), oy = Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top);
      if (ox > 3 && oy > 3 && ox * oy > 0.25 * Math.min(A.width * A.height, B.width * B.height)) bad.push(`단추 겹침 ${nm(a)} ↔ ${nm(b)} ${Math.round(ox)}×${Math.round(oy)}px`);
    }
  }
  for (const sel of spec.hit ?? []) {
    const b = box(sel); if (!b) { bad.push(`없음 ${sel}`); continue; }
    const { r, el } = b, on = (x, y) => { const h = x >= 0 && y >= 0 && x < vw && y < vh ? document.elementFromPoint(x, y) : null; return !!h && (h === el || el.contains(h)); };
    if (!on(r.left + r.width / 2, r.top + r.height / 2) || !on(r.left + r.width / 2, r.bottom - 4) || !on(r.left + r.width / 2, r.top + 4)) bad.push(`안 눌림 ${sel} (${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}×${Math.round(r.height)}) — 시트나 메뉴에 가렸다`);
  }
  for (const sel of spec.minWidth ?? []) for (const e of document.querySelectorAll(sel)) {
    const r = e.getBoundingClientRect(); if (r.height > 4 && r.width < 30 && getComputedStyle(e).display !== "none") bad.push(`찌그러진 단추 ${String(e.className).split(" ")[0]} 폭 ${Math.round(r.width)}px`);
  }
  // 깨진 그림 — 화면에 보이는 img
  const scope = spec.scope ? document.querySelector(spec.scope) ?? document : document;
  for (const im of scope.querySelectorAll("img")) {
    const r = im.getBoundingClientRect();
    if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > vh || getComputedStyle(im).visibility === "hidden") continue;
    if (!im.complete) await new Promise((res) => { im.addEventListener("load", res, { once: true }); im.addEventListener("error", res, { once: true }); setTimeout(res, 4000); });
    if (im.naturalWidth === 0) bad.push(`깨진 그림 ${im.getAttribute("src")?.split("/").slice(-2).join("/")}`);
  }
  for (const sel of spec.bg ?? []) {
    const b = box(sel); if (!b) continue;
    const m = /url\("?([^")]+)"?\)/.exec(getComputedStyle(b.el).backgroundImage);
    if (!m) { bad.push(`배경 그림 없음 ${sel}`); continue; }
    const ok = await new Promise((res) => { const i = new Image(); i.onload = () => res(i.naturalWidth > 0); i.onerror = () => res(false); i.src = m[1]; setTimeout(() => res(false), 6000); });
    if (!ok) bad.push(`깨진 배경 ${m[1].split("/").slice(-2).join("/")}`);
  }
  // 단추 안 글자 잘림
  for (const btn of scope.querySelectorAll("button")) {
    const br = btn.getBoundingClientRect(); if (br.width < 2 || br.height < 2 || br.bottom < 0 || br.top > vh) continue;
    const w = document.createTreeWalker(btn, NodeFilter.SHOW_TEXT);
    for (let t = w.nextNode(); t; t = w.nextNode()) {
      if (!t.textContent.trim() || !t.parentElement) continue;
      const pr = t.parentElement.getBoundingClientRect(); if (pr.width <= 2 || pr.height <= 2) continue;
      const rg = document.createRange(); rg.selectNodeContents(t); const rr = rg.getBoundingClientRect(); if (!rr.width) continue;
      const over = Math.max(br.left - rr.left, rr.right - br.right);
      if (over > 2 && getComputedStyle(btn).overflow !== "visible") bad.push(`글자 잘림 "${t.textContent.trim().slice(0, 14)}" ${Math.round(over)}px (${String(btn.className).slice(0, 30)})`);
    }
  }
  return bad;
}, spec);

const rows = [], fails = [], T0 = Date.now(), lap = (m) => process.env.TRACE && console.log(`  ${((Date.now() - T0) / 1000).toFixed(1)}s ${m}`);
for (const d of DEVICES) for (const land of [false, true]) {
  if (process.env.ORIENT && (process.env.ORIENT === "land") !== land) continue;
  if (land && d.portraitOnly) continue;
  await page.close().catch(() => {});
  page = await browser.newPage();
  page.setDefaultTimeout(60000);
  const w = land ? d.h : d.w, h = land ? d.w : d.h, tag = `${d.id}-${land ? "가로" : "세로"}`;
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 2, isMobile: true, hasTouch: true, isLandscape: land });
  const load = async (s) => {
    await page.goto(`${BASE}/favicon.png`, { waitUntil: "domcontentloaded" });
    await page.evaluate((s) => { localStorage.clear(); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); location.href = "/"; }, s).catch(() => {});
    await page.waitForNavigation({ waitUntil: "load", timeout: 60000 }).catch(() => {});
  };
  const res = {};
  const check = async (name, spec) => {
    const bad = await measure(spec).catch((e) => [`검사 오류 ${String(e.message).slice(0, 80)}`]);
    res[name] = bad; lap(`${name} ${bad.join(" | ")}`);
    if (bad.length) fails.push(...bad.map((b) => `${tag} · ${name}: ${b}`));
    if (bad.length || ALL_SHOTS || (d.id === "galaxy-s" || d.id === "ipad" || d.id === "se")) await page.screenshot({ path: `${OUT}/${tag}-${name}.png` }).catch(() => {});
  };
  // 1) 제목 — 새 저장에만 뜬다(하던 저장은 앱에서만). 빈 저장으로 한 번 열어 재고, 하던 저장으로 다시 연다
  await load({ "dodge-bullets:soundEnabled": "0", "dodgebullets:test-phase": "0" });
  await page.waitForSelector(".title-start", { timeout: 30000 }).catch(() => {});
  await sleep(900);
  await check("1제목", { scope: ".title-screen", must: [".title-logo", ".title-start"], apart: [[".title-logo", ".title-start"]] });
  await load(seed());
  await sleep(1500);
  for (let k = 0; k < 5; k += 1) { await page.evaluate(() => { document.querySelector(".rebalance-modal")?.click(); document.querySelector(".idle-claim")?.click(); if (document.querySelector(".ger-camp")) document.querySelector(".hub-sheet-close")?.click(); [...document.querySelectorAll("button")].find((b) => /^(닫기|확인|나중에|받기|×)$/.test(b.textContent.trim()) && b.offsetParent)?.click(); }); await sleep(350); }
  await page.waitForFunction(() => !!window.__topdown && document.querySelector(".td-awaken"), { timeout: 25000 }).catch(() => {});
  await sleep(600);
  // 2) 사냥터
  await check("2사냥터", { must: [".titans-bottom-nav", ".td-awaken"], noOverlap: "button, [role=button]", minWidth: [".titans-bottom-nav > button:not(.td-awaken)"] });
  // 3) 지역 컷씬 — 이름이 가장 긴 10지역과 2지역
  for (const area of [2, 10]) {
    await page.evaluate((a) => window.__areaCut?.(a), area);
    await page.waitForSelector(".area-cut", { timeout: 8000 }).catch(() => {});
    for (const sc of ["leave", "arrive", "crest"]) {
      await page.waitForFunction((s) => document.querySelector(".area-cut")?.dataset.scene === s, { timeout: 8000 }, sc).catch(() => {});
      await sleep(1700);
      await check(`3컷씬${area}-${sc}`, { scope: ".area-cut", must: [".area-cut-body", ".area-cut-next", ".area-cut-body h2"], apart: [[".area-cut-body", ".area-cut-next"]], bg: [".area-cut-art"] });
      await page.evaluate(() => document.querySelector(".area-cut-next")?.click());
      await sleep(250);
    }
    await page.waitForFunction(() => !document.querySelector(".area-cut"), { timeout: 5000 }).catch(() => {});
  }
  // 6) 목장(활터보다 먼저 — 활터의 three.js 가 떠 있으면 다음 이동이 끝나지 않는다) — 양 우리의 "양 떼 출정하기", 출정 깃발의 "출정 › 정복 지도". 세로에서만(가로 사냥터 배치는 ⑥ 이 따로 잡는다)
  if (!land) {
    const ranch = async (spot) => {
      if (!(await page.$(".ger-camp:not(.camp-step)"))) { await page.evaluate(() => { document.querySelector(".camp-home")?.click(); if (!document.querySelector(".ger-camp")) [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === "목장" && b.getClientRects().length)?.click(); }); await sleep(1200); }
      await page.evaluate((s) => document.querySelector(`.camp-spot.spot-${s}`)?.click(), spot);
      await sleep(1600);
    };
    await ranch("pen");
    await check("6목장-양우리", { scope: ".ger-camp", must: [".pen-care-depart", ".pen-care-actions"], hit: [".pen-care-depart"], apart: [[".pen-care-actions", ".pen-care-depart"]] });
    await ranch("banner");
    await check("6목장-출정깃발", { scope: ".ger-camp", must: [".camp-panel .camp-depart"], hit: [".camp-panel .camp-depart"] });
    await page.evaluate(() => document.querySelector(".hub-sheet-close")?.click());
    await sleep(500);
  }
  // 4) 활터 — 고르기 카드, 쏘는 중
  await page.evaluate(() => window.__openNadamDev?.());
  await page.waitForSelector(".nadam-pick .nadam-btn", { timeout: 30000 }).catch(() => {});
  await sleep(1500);
  await check("4활터-고르기", { scope: ".nadam-screen", must: [".nadam-title", ".nadam-pick .nadam-btn", ".nadam-rewards"] });
  await page.evaluate(() => document.querySelector(".nadam-pick .nadam-btn")?.click());
  await sleep(1200);
  await check("5활터-쏘는중", { scope: ".nadam-screen", must: [".nadam-title", ".nadam-board", ".nadam-arrows", ".nadam-wind", ".nadam-hint"], apart: [[".nadam-board", ".nadam-hint"], [".nadam-title", ".nadam-board"]] });
  const n = Object.values(res).reduce((a, b) => a + b.length, 0);
  rows.push({ os: d.os, device: d.name, size: `${w}×${h}`, orient: land ? "가로" : "세로", issues: n, detail: res });
  console.log(`${n ? "FAIL" : "PASS"} ${d.os} ${d.name} ${w}×${h} ${land ? "가로" : "세로"}${n ? ` — ${n}건` : ""}`);
}
await browser.close();
writeFileSync(`${OUT}/device-matrix.json`, JSON.stringify(rows, null, 1));
if (fails.length) { console.log(`\n${fails.length}건`); for (const f of fails) console.log("  " + f); process.exit(1); }
console.log(`\nALL PASS — ${rows.length}개 화면 크기 × 화면 ${Object.keys(rows[0]?.detail ?? {}).length}개`);
