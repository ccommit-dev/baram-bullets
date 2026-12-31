// 12-31 피드백 그림(나노바나나 3 · Google Gemini Enterprise) — 제목 로고 · 지역 문장 · 지역 도착 그림 · 캐릭터별 변신 형상 · 활터 아이콘
//
//   node scripts/retro/nb-fb1231.mjs [캡처 폴더]
//
// 캡처 폴더를 주면 그 안의 logo-a · emblems · area-N · journey · spirits-N · nadam-ui (jpg|png)를 vendor 원본(webp)으로 옮기고 굽는다. 없으면 vendor 원본으로 다시 굽는다.
// 바탕은 자홍(#FF00FF)을 빼고, 변신 형상만 검은 바탕이라 밝기를 알파로 쓴다(빛나는 혼이라 어두운 곳이 비친다).
import sharp from "sharp";
import { mkdirSync, existsSync, readdirSync } from "node:fs";
import { resolve } from "node:path";

const VEN = resolve("scripts/retro/vendor/nanobanana/fb1231");
mkdirSync(VEN, { recursive: true });
const cap = process.argv[2];
if (cap) for (const f of readdirSync(cap)) { const m = /^([a-z0-9-]+)\.(jpg|png)$/.exec(f); if (m) await sharp(resolve(cap, f)).removeAlpha().webp({ quality: 95 }).toFile(resolve(VEN, `${m[1]}.webp`)); }
const has = (n) => existsSync(resolve(VEN, `${n}.webp`));
const raw = async (n) => { const { data, info } = await sharp(resolve(VEN, `${n}.webp`)).removeAlpha().raw().toBuffer({ resolveWithObject: true }); return { d: data, w: info.width, h: info.height }; };

/** 자홍 바탕 빼기 — 자홍 정도 m = min(r, b) − g. 60 아래는 그림, 150 위는 바탕, 사이는 반투명 + 자홍 물 빼기 */
function keyMagenta({ d, w, h }) {
  const o = Buffer.alloc(w * h * 4);
  for (let i = 0, j = 0; i < d.length; i += 3, j += 4) {
    let r = d[i], g = d[i + 1], b = d[i + 2];
    const m = Math.min(r, b) - g, a = m <= 60 ? 1 : m >= 150 ? 0 : 1 - (m - 60) / 90;
    if (m > 20 && a > 0) { const cut = Math.min(m - 20, 120); r = Math.max(g, r - cut); b = Math.max(g, b - cut); }
    o[j] = r; o[j + 1] = g; o[j + 2] = b; o[j + 3] = Math.round(a * 255);
  }
  return { d: o, w, h };
}
/** 검은 바탕 빼기 — 밝기를 알파로(빛 그림). 색은 알파로 나눠 되살린다 */
function keyBlack({ d, w, h }, floor = 18) {
  const o = Buffer.alloc(w * h * 4);
  for (let i = 0, j = 0; i < d.length; i += 3, j += 4) {
    const r = d[i], g = d[i + 1], b = d[i + 2], mx = Math.max(r, g, b), a = mx <= floor ? 0 : Math.min(1, (mx - floor) / (150 - floor));
    const k = a > 0 ? Math.min(255 / Math.max(1, mx), 1 / a) : 0;
    o[j] = Math.min(255, r * k); o[j + 1] = Math.min(255, g * k); o[j + 2] = Math.min(255, b * k); o[j + 3] = Math.round(a * 255);
  }
  return { d: o, w, h };
}
const img = ({ d, w, h }) => sharp(d, { raw: { width: w, height: h, channels: 4 } });
/** 칸 하나 잘라 알맹이만 남기고(trim) 정사각 size 안에 맞춘다 */
async function cell(src, x, y, cw, ch, size, out, { pad = 0.04, fit = "contain" } = {}) {
  const cut = await img(src).extract({ left: Math.round(x), top: Math.round(y), width: Math.round(cw), height: Math.round(ch) }).png().toBuffer();
  let t; try { t = await sharp(cut).trim({ threshold: 8 }).png().toBuffer(); } catch { t = cut; }
  const inner = Math.round(size * (1 - pad * 2));
  const body = await sharp(t).resize(inner, inner, { fit, background: { r: 0, g: 0, b: 0, alpha: 0 }, kernel: "nearest" }).png().toBuffer();
  await sharp({ create: { width: size, height: size, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite([{ input: body, gravity: "center" }]).webp({ quality: 92, alphaQuality: 100 }).toFile(out);
}
const done = [];

// ── 제목 로고: 알맹이만 잘라 폭 900
if (has("logo-a")) {
  mkdirSync(resolve("public/ui/title"), { recursive: true });
  const k = keyMagenta(await raw("logo-a"));
  const t = await img(k).png().toBuffer();
  await sharp(await sharp(t).trim({ threshold: 8 }).png().toBuffer()).resize({ width: 900 }).webp({ quality: 92, alphaQuality: 100 }).toFile(resolve("public/ui/title/logo.webp"));
  done.push("logo");
}
// ── 지역 문장 5 × 2 → public/ui/area/emblem-<id>.webp (192)
const AREAS = ["meadow", "forest", "ruins", "volcano", "abyss", "steppe2", "desert2", "tundra", "citadel", "sky"];
if (has("emblems")) {
  mkdirSync(resolve("public/ui/area"), { recursive: true });
  const k = keyMagenta(await raw("emblems")), cw = k.w / 5, ch = k.h / 2;
  for (let i = 0; i < 10; i++) await cell(k, (i % 5) * cw, Math.floor(i / 5) * ch, cw, ch, 192, resolve(`public/ui/area/emblem-${AREAS[i]}.webp`));
  done.push("emblems");
}
// ── 지역 도착 그림: 한 장에 두 지역(왼쪽 · 오른쪽 반) → public/ui/area/arrive-<id>.webp (640 × 720)
for (let n = 0; n < 5; n++) {
  if (!has(`area-${n + 1}`)) continue;
  mkdirSync(resolve("public/ui/area"), { recursive: true });
  const f = resolve(VEN, `area-${n + 1}.webp`), { width: w, height: h } = await sharp(f).metadata(), half = Math.floor(w / 2), gut = Math.round(w * 0.006);
  for (let s = 0; s < 2; s++) await sharp(f).extract({ left: s * half + gut, top: gut, width: half - gut * 2, height: h - gut * 2 }).resize(640, 720, { fit: "cover" }).webp({ quality: 84 }).toFile(resolve(`public/ui/area/arrive-${AREAS[n * 2 + s]}.webp`));
  done.push(`area-${n + 1}`);
}
if (has("journey")) { await sharp(resolve(VEN, "journey.webp")).resize(960, 540, { fit: "cover" }).webp({ quality: 84 }).toFile(resolve("public/ui/area/journey.webp")); done.push("journey"); }
// ── 캐릭터별 변신 형상: 검은 바탕 4 × 3 석 장 → public/titans/awaken/<id>.webp (224)
const SPIRITS = [
  ["default", "obsidian", "dawn", "ember", "frost", "fox", "crimson", "storm", "shadow", "azure", "rose", "jade"],
  ["yisunsin", "tokugawa", "eaglehunter", "khanguard", "khatun", "windmage", "hordegen", "moonarcher", "skygeneral", "skyshaman", "herder", "spearling"],
  ["wolfscout", "herbshaman", "blackbanner", "stargazer", "caravan", "gwonyul", "qijiguang", "goldarrow", "zhugeliang", "yukimura"],
];
for (let n = 0; n < 3; n++) {
  if (!has(`spirits-${n + 1}`)) continue;
  mkdirSync(resolve("public/titans/awaken"), { recursive: true });
  const k = keyBlack(await raw(`spirits-${n + 1}`)), cw = k.w / 4, ch = k.h / 3;
  for (let i = 0; i < SPIRITS[n].length; i++) await cell(k, (i % 4) * cw, Math.floor(i / 4) * ch, cw, ch, 224, resolve(`public/titans/awaken/${SPIRITS[n][i]}.webp`), { pad: 0.02 });
  done.push(`spirits-${n + 1}`);
}
// ── 활터 아이콘 3 × 3 → public/nadam/ui-<name>.webp (128)
const NADAM_UI = ["arrow", "combo", "wind", "star", "star-off", "bullseye", "crest", "medal", "goal"];
if (has("nadam-ui")) {
  const k = keyMagenta(await raw("nadam-ui")), cw = k.w / 3, ch = k.h / 3;
  for (let i = 0; i < 9; i++) await cell(k, (i % 3) * cw, Math.floor(i / 3) * ch, cw, ch, 128, resolve(`public/nadam/ui-${NADAM_UI[i]}.webp`));
  done.push("nadam-ui");
}
console.log("구웠다:", done.join(" · ") || "(원본 없음)");
