/**
 * 홍보 페이지 그림 조립 (2026-12-21 초원기사키우기 판, 사용자: "바람불렛 기준으로 다시 스크린샷부터 내용 모두 수정").
 *   node scripts/shoot-promo.mjs art-gen/out/promo   (공개 빌드 화면 캡처 · 432×768 × 2.5)
 *   node scripts/make-promo-art.mjs [캡처 폴더]       → docs/assets/gameplay-{current,defense,gear,skills,character}.png (1910×1074) · hero-arcade-v2.png (1915×821)
 * 휴대폰 테두리에 실제 화면을 넣고, 둘레에 지금 캐릭터 그림(src/ui/chars-card 첫 칸 · 장비 창 주인공 캡처)을 도트 그대로 키워 세운다.
 * 2026-10-23 판(비버 · 비트 수련 · 대장간 · 화살 원정)은 지금 게임에 없는 화면이라 통째로 바꿨다.
 */
import sharp from "sharp";
import { existsSync, readdirSync } from "node:fs";

const SHOT = process.argv[2] ?? "art-gen/out/promo";
const CARDS = "src/ui/chars-card";
const BG = "scripts/retro/vendor/nanobanana/bg-meadow.webp";
for (const f of ["02-hunt-fortress", "03-defense", "04-gear", "05-skills", "06-character", "10-hero"]) if (!existsSync(`${SHOT}/${f}.png`)) throw new Error(`캡처 없음 ${SHOT}/${f}.png — scripts/shoot-promo.mjs 먼저`);

/** 바탕 — 초원 원화를 어둡게 깔고 색 그라데이션 · 빛 번짐 · 점 무늬 */
async function backdrop(w, h, a, b, glow) {
  const meadow = await sharp(BG).resize(w, h, { fit: "cover" }).blur(6).modulate({ brightness: 0.55, saturation: 0.8 }).png().toBuffer();
  const tint = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}" stop-opacity=".88"/><stop offset="1" stop-color="${b}" stop-opacity=".72"/></linearGradient>
    <radialGradient id="r" cx="${glow[0]}" cy="${glow[1]}" r="0.55"><stop offset="0" stop-color="#ffd27a" stop-opacity=".45"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient>
    <pattern id="d" width="42" height="42" patternUnits="userSpaceOnUse"><circle cx="21" cy="21" r="2.2" fill="#fff" fill-opacity=".06"/></pattern>
  </defs>
  <rect width="100%" height="100%" fill="url(#g)"/><rect width="100%" height="100%" fill="url(#d)"/><rect width="100%" height="100%" fill="url(#r)"/>
  <ellipse cx="${w / 2}" cy="${h * 1.02}" rx="${w * 0.62}" ry="${h * 0.16}" fill="#000" fill-opacity=".3"/>
</svg>`);
  return sharp(meadow).composite([{ input: tint }]).png().toBuffer();
}

/** 휴대폰 — 둥근 화면 + 검은 테 + 그림자 */
async function phone(file, height) {
  const meta = await sharp(file).metadata();
  const H = height, W = Math.round((meta.width / meta.height) * H);
  const R = Math.round(W * 0.09), bez = Math.round(W * 0.035);
  const screen = await sharp(file).resize(W, H).composite([{ input: Buffer.from(`<svg width="${W}" height="${H}"><rect width="${W}" height="${H}" rx="${R}" ry="${R}"/></svg>`), blend: "dest-in" }]).png().toBuffer();
  const FW = W + bez * 2, FH = H + bez * 2;
  const frame = Buffer.from(`<svg width="${FW}" height="${FH}"><rect width="${FW}" height="${FH}" rx="${R + bez}" ry="${R + bez}" fill="#120d16"/><rect x="2" y="2" width="${FW - 4}" height="${FH - 4}" rx="${R + bez - 2}" fill="none" stroke="#c99a3b" stroke-width="3"/></svg>`);
  const body = await sharp({ create: { width: FW, height: FH, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite([{ input: frame }, { input: screen, left: bez, top: bez }]).png().toBuffer();
  return withShadow(body, 26, 0.55);
}

/** 그림자 — 알파를 흐려 아래 깐다 */
async function withShadow(buf, blur, alpha, dy = 18) {
  const m = await sharp(buf).metadata();
  const pad = blur * 2;
  const { data, info } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) { data[i] = 8; data[i + 1] = 6; data[i + 2] = 14; data[i + 3] = Math.round(data[i + 3] * alpha); }
  const shadowImg = await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
  const out = await sharp({ create: { width: m.width + pad * 2, height: m.height + pad * 2, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: await sharp(shadowImg).extend({ top: pad, bottom: pad, left: pad, right: pad, background: { r: 0, g: 0, b: 0, alpha: 0 } }).blur(blur).toBuffer(), top: dy, left: 0 }, { input: buf, top: pad, left: pad }])
    .png().toBuffer();
  return { buf: out, pad };
}

/** 캐릭터 카드 시트(76×150 칸 여섯)의 첫 칸 — 도트 그대로(nearest) 키운다 */
async function card(id, height, flip = false) {
  const cell = await sharp(`${CARDS}/card-${id}.webp`).extract({ left: 0, top: 0, width: 76, height: 150 }).png().toBuffer();
  let img = sharp(cell).trim({ threshold: 1 });
  if (flip) img = img.flop();
  const buf = await img.resize({ height, kernel: "nearest" }).png().toBuffer();
  return withShadow(buf, 12, 0.4, 8);
}

/** 장비 창 주인공 캡처 — 남색 바탕을 테두리부터 지운다(어두운 파란 계열만, 칼날 은색은 밝아서 남는다) */
async function heroFigure(height, flip = false) {
  const { data, info } = await sharp(`${SHOT}/10-hero.png`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const bgLike = (i) => { const r = data[i], g = data[i + 1], b = data[i + 2]; return b >= r + 8 && r + g + b < 260; };
  const seen = new Uint8Array(w * h), q = [];
  for (let x = 0; x < w; x += 1) q.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y += 1) q.push(y * w, y * w + w - 1);
  while (q.length) {
    const p = q.pop();
    if (seen[p]) continue;
    seen[p] = 1;
    if (!bgLike(p * 4)) continue;
    data[p * 4 + 3] = 0;
    const x = p % w, y = (p / w) | 0;
    if (x > 0) q.push(p - 1);
    if (x < w - 1) q.push(p + 1);
    if (y > 0) q.push(p - w);
    if (y < h - 1) q.push(p + w);
  }
  const keyed = await sharp(data, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer();
  let img = sharp(keyed).trim({ threshold: 1 });
  if (flip) img = img.flop();
  const buf = await img.resize({ height }).png().toBuffer();
  return withShadow(buf, 14, 0.4, 10);
}

/** 놓기 — (cx, 발 y) 기준 */
async function place(list, item, cx, footY) {
  const m = await sharp(item.buf).metadata();
  list.push({ input: item.buf, left: Math.round(cx - m.width / 2), top: Math.round(footY - m.height + item.pad) });
}

async function scene(out, W, H, colors, glow, build) {
  const layers = [];
  await build(layers);
  await sharp(await backdrop(W, H, colors[0], colors[1], glow)).composite(layers).png({ compressionLevel: 9 }).toFile(out);
  console.log("wrote", out);
}

// 1 · 사냥터 (첫 화면 · og:image)
await scene("docs/assets/gameplay-current.png", 1910, 1074, ["#0b1a2e", "#3a5a2a"], [0.55, 0.4], async (L) => {
  await place(L, await card("jade", 330), 230, 1010);
  await place(L, await heroFigure(470), 520, 1040);
  await place(L, await phone(`${SHOT}/02-hunt-fortress.png`, 900), 1060, 1074 - 22);
  await place(L, await card("fox", 340, true), 1560, 1020);
  await place(L, await card("frost", 320, true), 1770, 1050);
});
// 2 · 초원 수비전
await scene("docs/assets/gameplay-defense.png", 1910, 1074, ["#0d1630", "#3a2a5a"], [0.45, 0.35], async (L) => {
  await place(L, await card("crimson", 360), 300, 1030);
  await place(L, await phone(`${SHOT}/03-defense.png`, 900), 900, 1074 - 22);
  await place(L, await card("dawn", 360, true), 1480, 1030);
  await place(L, await card("storm", 330, true), 1720, 1050);
});
// 3 · 장비
await scene("docs/assets/gameplay-gear.png", 1910, 1074, ["#2a1408", "#6a3a14"], [0.5, 0.42], async (L) => {
  await place(L, await heroFigure(500), 400, 1040);
  await place(L, await phone(`${SHOT}/04-gear.png`, 900), 960, 1074 - 22);
  await place(L, await card("obsidian", 350, true), 1550, 1030);
});
// 4 · 스킬
await scene("docs/assets/gameplay-skills.png", 1910, 1074, ["#1a0c2a", "#5a2a6a"], [0.5, 0.35], async (L) => {
  await place(L, await card("azure", 360), 380, 1030);
  await place(L, await phone(`${SHOT}/05-skills.png`, 900), 960, 1074 - 22);
  await place(L, await card("ember", 360, true), 1540, 1030);
});
// 5 · 캐릭터
await scene("docs/assets/gameplay-character.png", 1910, 1074, ["#0b2420", "#2a5a3a"], [0.5, 0.4], async (L) => {
  await place(L, await card("rose", 320), 200, 1040);
  await place(L, await card("shadow", 340), 430, 1020);
  await place(L, await phone(`${SHOT}/06-character.png`, 900), 960, 1074 - 22);
  await place(L, await card("fox", 340, true), 1490, 1020);
  await place(L, await card("frost", 320, true), 1720, 1040);
});
// 6 · 첫 화면 배경(투명도 .24 로 깔린다) — 주인공과 캐릭터 열한 명
await scene("docs/assets/hero-arcade-v2.png", 1915, 821, ["#0b1a2e", "#3a2a14"], [0.5, 0.5], async (L) => {
  const ids = readdirSync(CARDS).filter((f) => /^card-.+\.webp$/.test(f)).map((f) => f.slice(5, -5));
  const mid = Math.floor(ids.length / 2), step = 1915 / (ids.length + 2);
  await place(L, await heroFigure(400), step * (mid + 1), 800);
  for (const [i, id] of ids.entries()) await place(L, await card(id, 300, i >= mid), step * (i + (i >= mid ? 2 : 1)), 790);
});
console.log("done");
