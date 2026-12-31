/**
 * SNS 소재 만들기 (2026-12-31) — 10지역 지도 비교 이미지 + 새 5지역 캐러셀 카드 → store/social/
 *   node scripts/make-social-cards.mjs
 * 그림은 public/skinpacks/retro/topdown/bg/*.png(게임이 쓰는 지도) 그대로, 글은 지역 표(model.ts)와 같은 값이다.
 * 올릴 글 · 링크(utm)는 store/social/CAPTIONS.md — 숫자나 규칙을 지어내지 않는다.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { launchBrowser } from "./launch-browser.mjs";

const BG = "public/skinpacks/retro/topdown/bg/", OUT = "store/social/";
mkdirSync(OUT, { recursive: true });

// 게임 안 이름(스킨 표 반영) · 범위 · 대장 — 6~10지역은 model.ts, 1~5지역 이름은 선택 창에 뜨는 그대로
const AREAS = [
  { id: "meadow", n: 1, name: "푸른 초원", range: "1~5" },
  { id: "forest", n: 2, name: "고비 사막", range: "6~10" },
  { id: "ruins", n: 3, name: "알타이 설산", range: "11~15" },
  { id: "volcano", n: 4, name: "카라코룸 성채", range: "16~23" },
  { id: "abyss", n: 5, name: "하늘 진영", range: "24~35" },
  { id: "steppe2", n: 6, name: "황혼의 대초원", range: "36~48", boss: "황혼 기병대장", tag: "해 질 녘 보랏빛 초원에서 늑대 떼와 싸웁니다" },
  { id: "desert2", n: 7, name: "붉은 모래 협곡", range: "49~62", boss: "적사 폭군", tag: "붉은 절벽 사이로 마른 물길이 이어집니다" },
  { id: "tundra", n: 8, name: "혹한의 빙하령", range: "63~78", boss: "서리 거인왕", tag: "얼어붙은 호수를 가로질러 싸웁니다" },
  { id: "citadel", n: 9, name: "검은 칸의 성채", range: "79~98", boss: "흑철 대칸", tag: "횃불이 타는 성채 안뜰에서 싸웁니다" },
  { id: "sky", n: 10, name: "영원한 천공왕좌", range: "99+", boss: "태초의 폭풍룡", tag: "구름 위 금빛 왕좌에서 99층부터 끝없이 이어집니다" },
];

const png = (id) => readFileSync(BG + id + ".png");
const uri = (buf) => "data:image/png;base64," + buf.toString("base64");
// 카드 한 장 크기(1080 폭)로 도트를 칸 번지지 않게(nearest) 키워 둔다 — 브라우저가 1:1 로 그린다
const big = async (id) => uri(await sharp(png(id)).resize({ width: 1080, kernel: "nearest" }).png().toBuffer());
const small = (id) => uri(png(id));

const FONT = `"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif`;
const base = `*{box-sizing:border-box;margin:0}body{font-family:${FONT};color:#fff7e6;background:#0b1120}
.o{text-shadow:0 2px 0 #1a0f06,0 0 12px rgba(0,0,0,.7)}`;

function tile(a, h) {
  return `<div class="t" style="height:${h}px"><i style="background-image:url(${small(a.id)})"></i><b>${a.n}지역</b><span>${a.name}</span></div>`;
}
const tileCss = `.t{position:relative;border-radius:14px;overflow:hidden;border:3px solid #d4a448;background:#000}
.t i{position:absolute;inset:0;background-size:cover;background-position:center 45%}
.t b{position:absolute;left:8px;top:8px;font-size:22px;background:rgba(15,23,42,.85);color:#fde68a;padding:2px 9px;border-radius:8px}
.t span{position:absolute;left:0;right:0;bottom:0;padding:26px 4px 8px;font-size:21px;font-weight:800;text-align:center;white-space:nowrap;background:linear-gradient(transparent,rgba(8,6,14,.92));text-shadow:0 2px 0 #000}`;

function compareHtml(w, h, rowH, pad) {
  const row = (list) => `<div style="display:grid;grid-template-columns:repeat(5,1fr);gap:14px">${list.map((a) => tile(a, rowH)).join("")}</div>`;
  return `<style>${base}${tileCss}
.wrap{width:${w}px;height:${h}px;padding:${pad}px;background:radial-gradient(ellipse at 50% 0,#27324f,#0b1120 70%);display:flex;flex-direction:column;gap:16px}
h1{font-size:${w > 1300 ? 54 : 66}px;line-height:1.15;color:#fde68a}h1 em{font-style:normal;color:#fb923c}
.sub{font-size:${w > 1300 ? 26 : 32}px;color:#e2e8f0}
.lab{display:flex;align-items:center;gap:12px;font-size:${w > 1300 ? 24 : 30}px;font-weight:800;color:#cbd5e1}
.lab u{text-decoration:none;background:#ef4444;color:#fff;border-radius:8px;padding:2px 12px;font-size:${w > 1300 ? 22 : 26}px}
.foot{margin-top:auto;display:flex;justify-content:space-between;align-items:baseline;font-size:${w > 1300 ? 26 : 32}px;color:#cbd5e1}.foot b{color:#fde68a;font-size:${w > 1300 ? 34 : 42}px}</style>
<div class="wrap"><h1 class="o">5지역에서 <em>10지역</em>으로,<br>두 달치 지도</h1><p class="sub">말 탄 초원기사가 알아서 사냥하는 목동 방치형 RPG</p>
<div class="lab">처음 5지역</div>${row(AREAS.slice(0, 5))}<div class="lab"><u>NEW</u>새로 열리는 5지역</div>${row(AREAS.slice(5))}
<div class="foot"><span>지도를 깰수록 다음 땅이 열립니다</span><b>초원기사키우기</b></div></div>`;
}

async function cardHtml(a) {
  return `<style>${base}
.c{position:relative;width:1080px;height:1350px;overflow:hidden;background:#000}
.m{position:absolute;left:0;top:0;width:1080px;height:1919px;transform:translateY(${a.n === 9 ? -240 : -285}px);background-size:1080px auto;image-rendering:pixelated}
.b{position:absolute;left:36px;top:36px;display:flex;gap:12px;font-size:36px;font-weight:800}
.b span{background:rgba(15,23,42,.88);border:3px solid #d4a448;color:#fde68a;border-radius:14px;padding:6px 20px}.b u{text-decoration:none;background:#ef4444;color:#fff;border-radius:14px;padding:6px 20px}
.p{position:absolute;left:0;right:0;bottom:0;padding:150px 52px 56px;background:linear-gradient(transparent,rgba(8,6,14,.94) 55%)}
.p h2{font-size:104px;line-height:1.1;color:#fde68a}.p .st{margin-top:14px;font-size:50px;font-weight:800}.p .st em{font-style:normal;color:#fb923c}
.p .tg{margin-top:12px;font-size:36px;color:#e2e8f0}.p .g{margin-top:22px;font-size:34px;color:#cbd5e1}.p .g b{color:#fde68a}</style>
<div class="c"><div class="m" style="background-image:url(${await big(a.id)})"></div>
<div class="b"><span>${a.n}지역</span><u>NEW</u></div>
<div class="p"><h2 class="o">${a.name}</h2><div class="st o">STAGE ${a.range} · 대장 <em>${a.boss}</em></div><p class="tg o">${a.tag}</p><p class="g">초원기사키우기 · 목동 방치형 RPG</p></div></div>`;
}

function endHtml() {
  return `<style>${base}
.c{width:1080px;height:1350px;padding:90px 70px;background:radial-gradient(ellipse at 50% 20%,#2b3858,#0b1120 75%);display:flex;flex-direction:column;gap:34px}
h1{font-size:96px;line-height:1.15;color:#fde68a}h1 small{display:block;font-size:44px;color:#cbd5e1;font-weight:600;margin-top:10px}
ul{list-style:none;padding:0;display:flex;flex-direction:column;gap:20px}
li{font-size:46px;font-weight:800;background:rgba(30,41,70,.85);border:3px solid rgba(240,196,85,.55);border-radius:18px;padding:22px 30px}
li small{display:block;font-size:32px;font-weight:600;color:#cbd5e1;margin-top:6px}
.f{margin-top:auto;font-size:38px;color:#e2e8f0}.f b{color:#fde68a}</style>
<div class="c"><h1 class="o">초원기사키우기<small>양 떼를 몰아 관문을 고르는 목동 방치형 RPG</small></h1>
<ul><li>설치 없이 브라우저로 바로<small>마음에 들면 Google Play 앱으로 진행을 옮길 수 있습니다</small></li>
<li>광고 없음<small>인앱 구매와 뽑기가 있습니다(확률은 게임 안에 표시)</small></li>
<li>앱을 꺼 둔 동안에도 진행<small>돌아오면 쌓인 골드를 한 번에 받습니다</small></li></ul>
<p class="f">프로필 링크 · 설명란의 주소에서 <b>지금 해 보세요</b></p></div>`;
}

const browser = await launchBrowser({ args: ["--no-sandbox", "--disable-gpu"] });
const page = await browser.newPage();
async function shoot(html, w, h, file) {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  await page.setContent(`<html><body>${html}</body></html>`, { waitUntil: "load" });
  await new Promise((r) => setTimeout(r, 300));
  await page.screenshot({ path: OUT + file, clip: { x: 0, y: 0, width: w, height: h } });
  console.log("wrote", OUT + file);
}
await shoot(compareHtml(1600, 900, 232, 36), 1600, 900, "00-compare-1600x900.png");
await shoot(compareHtml(1080, 1350, 400, 56), 1080, 1350, "01-cover-1080x1350.png");
for (const a of AREAS.slice(5)) await shoot(await cardHtml(a), 1080, 1350, `${String(a.n - 4).padStart(2, "0")}-area${a.n}-${a.id}-1080x1350.png`);
await shoot(endHtml(), 1080, 1350, "07-end-1080x1350.png");
await browser.close();
