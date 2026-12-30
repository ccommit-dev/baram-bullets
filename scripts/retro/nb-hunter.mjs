// 사냥터(위에서 보기) 전투 표현 리소스 — 나노바나나 2 시안 26장(2026-12-14 사용자 첨부, 기준 게임 = 픽셀 방치형 RPG 의 "원칙"만)에서
// 잘라 도트 격자(원본 2.4px = 1점)로 줄인 그림(vendor/nanobanana/hunter/*)을 public/skinpacks/retro/topdown/hunter/ 로 굽는다.
//   node scripts/retro/nb-hunter.mjs
// - font/{gold,silver}-0..9 → 숫자 띠(num-gold.png · num-silver.png). 쉼표 · 점 · K · M · B · T 는 시안에 없어 같은 색 결로 그려 붙인다(아래 LETTERS).
// - type/*(CRITICAL! · BUFF! · STUN) · status/*(화상 · 빙결 아이콘)는 쓰는 것만 그대로 옮기고, fx/*(검기 · 마법구 · 폭발 · 장막)는 움직임 띠(fxa)로 굽는다.
// - hunter.json = 글자 폭 · 그림 크기(TopdownField 가 읽는다).
import fs from "node:fs";
import sharp from "sharp";

const SRC = "scripts/retro/vendor/nanobanana/hunter";
const OUT = "public/skinpacks/retro/topdown/hunter";
fs.mkdirSync(OUT, { recursive: true });

async function load(f) {
  const { data, info } = await sharp(f).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { w: info.width, h: info.height, d: Buffer.from(data) };
}
const save = (im, f) => sharp(im.d, { raw: { width: im.w, height: im.h, channels: 4 } }).png({ compressionLevel: 9 }).toFile(f);

/** 가장 큰 덩어리만 남긴다(옆 글자 부스러기 제거) */
function biggest(im) {
  const { w, h, d } = im, lab = new Int32Array(w * h), sizes = [0];
  for (let s = 0; s < w * h; s++) {
    if (lab[s] || d[s * 4 + 3] < 128) continue;
    const id = sizes.length, q = [s]; lab[s] = id; let n = 0;
    while (q.length) {
      const i = q.pop(), x = i % w, y = (i / w) | 0; n++;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
        const j = Y * w + X; if (!lab[j] && d[j * 4 + 3] >= 128) { lab[j] = id; q.push(j); }
      }
    }
    sizes.push(n);
  }
  const keep = sizes.indexOf(Math.max(...sizes.slice(1)));
  for (let i = 0; i < w * h; i++) if (lab[i] !== keep) d.fill(0, i * 4, i * 4 + 4);
  // 좌우 빈 열 자르기
  let x0 = 0, x1 = w - 1;
  const colEmpty = (x) => { for (let y = 0; y < h; y++) if (d[(y * w + x) * 4 + 3]) return false; return true; };
  while (x0 < x1 && colEmpty(x0)) x0++;
  while (x1 > x0 && colEmpty(x1)) x1--;
  const nw = x1 - x0 + 1, nd = Buffer.alloc(nw * h * 4);
  for (let y = 0; y < h; y++) d.copy(nd, y * nw * 4, (y * w + x0) * 4, (y * w + x1 + 1) * 4);
  return { w: nw, h, d: nd };
}

const lum = (d, i) => 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2];
/** 숫자 8 에서 색 결을 잰다 — 줄마다 속 색, 외곽선 색, 아래 두께(돌출) 색 */
function palette(g) {
  const { w, h, d } = g, rows = [];
  let outline = null, extr = null;
  const op = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] >= 128;
  for (let y = 0; y < h; y++) {
    const cs = [];
    for (let x = 0; x < w; x++) {
      if (!op(x, y)) continue;
      const i = (y * w + x) * 4, inner = op(x - 1, y) && op(x + 1, y) && op(x, y - 1) && op(x, y + 1);
      if (!inner) { if (!outline || lum(d, i) < lum(outline, 0)) outline = d.subarray(i, i + 4); continue; }
      cs.push([d[i], d[i + 1], d[i + 2]]);
    }
    rows.push(cs.length ? cs.sort((a, b) => b[0] + b[1] + b[2] - (a[0] + a[1] + a[2]))[cs.length >> 2] : null);
  }
  // 돌출 = 맨 아래 속 줄들 중 가장 어두운 색
  for (let y = h - 1; y >= 0 && !extr; y--) if (rows[y]) extr = rows[y].map((v) => Math.round(v * 0.55));
  const fill = rows.filter(Boolean);
  return { fill, outline: [outline[0], outline[1], outline[2]], extr };
}

// 단위 글자 모양(속 채움, 16줄) — 숫자와 같은 굵기 3점 획
const LETTERS = {
  ".": ["....", "....", "....", "....", "....", "....", "....", "....", "....", "....", "....", "....", "XXX.", "XXX.", "XXX.", "...."],
  ",": ["....", "....", "....", "....", "....", "....", "....", "....", "....", "....", "....", "....", "XXX.", "XXX.", ".XX.", "XX.."],
  K: ["XXX.....XXX", "XXX....XXX.", "XXX...XXX..", "XXX..XXX...", "XXX.XXX....", "XXXXXX.....", "XXXXX......", "XXXXX......", "XXXXXX.....", "XXX.XXX....", "XXX..XXX...", "XXX...XXX..", "XXX....XXX.", "XXX.....XXX", "XXX.....XXX", "XXX.....XXX"],
  M: ["XXX.......XXX", "XXXX.....XXXX", "XXXXX...XXXXX", "XXXXXX.XXXXXX", "XXX.XXXXX.XXX", "XXX..XXX..XXX", "XXX...X...XXX", "XXX.......XXX", "XXX.......XXX", "XXX.......XXX", "XXX.......XXX", "XXX.......XXX", "XXX.......XXX", "XXX.......XXX", "XXX.......XXX", "XXX.......XXX"],
  B: ["XXXXXXXXX..", "XXXXXXXXXX.", "XXX....XXXX", "XXX.....XXX", "XXX.....XXX", "XXX....XXXX", "XXXXXXXXXX.", "XXXXXXXXX..", "XXXXXXXXXX.", "XXX....XXXX", "XXX.....XXX", "XXX.....XXX", "XXX.....XXX", "XXX....XXXX", "XXXXXXXXXX.", "XXXXXXXXX.."],
  T: ["XXXXXXXXXXX", "XXXXXXXXXXX", "XXXXXXXXXXX", "....XXX....", "....XXX....", "....XXX....", "....XXX....", "....XXX....", "....XXX....", "....XXX....", "....XXX....", "....XXX....", "....XXX....", "....XXX....", "....XXX....", "....XXX...."],
};
/** 속 채움 모양 → 외곽선 1점 + 아래 돌출 2점 + 줄마다 숫자 속 색 */
function stylize(rows, pal, H) {
  const mw = rows[0].length, mh = rows.length, w = mw + 2, top = 1, h = H;
  const m = (x, y) => y >= 0 && y < mh && x >= 0 && x < mw && rows[y][x] === "X";
  const d = Buffer.alloc(w * h * 4);
  const put = (x, y, c) => { if (x < 0 || y < 0 || x >= w || y >= h) return; const i = (y * w + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; };
  // 돌출(아래로 2점) → 외곽선 → 속
  const solid = (x, y) => m(x, y) || m(x, y - 1) || m(x, y - 2);
  for (let y = -1; y <= mh + 2; y++) for (let x = -1; x <= mw; x++) {
    let edge = false;
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) if (solid(x + dx, y + dy)) edge = true;
    if (edge) put(x + 1, y + top, pal.outline);
  }
  for (let y = 0; y < mh + 2; y++) for (let x = 0; x < mw; x++) if (!m(x, y) && solid(x, y)) put(x + 1, y + top, pal.extr);
  for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) if (m(x, y)) put(x + 1, y + top, pal.fill[Math.min(pal.fill.length - 1, Math.round((y / (mh - 1)) * (pal.fill.length - 1)))]);
  return { w, h, d };
}

fs.rmSync(OUT, { recursive: true, force: true });   // 지난 굽기에서 남은 안 쓰는 그림까지 지운다
fs.mkdirSync(`${OUT}/fx`, { recursive: true });
const meta = { dot: 2.4, num: {}, type: {}, fx: {}, status: {} };
for (const tone of ["gold", "silver"]) {
  const glyphs = [];
  for (let n = 0; n <= 9; n++) glyphs.push([String(n), biggest(await load(`${SRC}/font/${tone}-${n}.png`))]);
  const H = Math.max(...glyphs.map(([, g]) => g.h));
  const pal = palette(glyphs[8][1]);
  for (const [ch, rows] of Object.entries(LETTERS)) glyphs.push([ch, stylize(rows, pal, H)]);
  // 한 줄 띠로 — 칸 사이 1점 비움
  const W = glyphs.reduce((s, [, g]) => s + g.w + 1, 0), d = Buffer.alloc(W * H * 4), map = {};
  let x = 0;
  for (const [ch, g] of glyphs) {
    for (let y = 0; y < g.h; y++) g.d.copy(d, ((y + H - g.h) * W + x) * 4, y * g.w * 4, (y + 1) * g.w * 4);
    map[ch] = [x, g.w]; x += g.w + 1;
  }
  await save({ w: W, h: H, d }, `${OUT}/num-${tone}.png`);
  meta.num[tone] = { file: `topdown/hunter/num-${tone}.png`, h: H, glyphs: map };
}
// 게임이 쓰는 것만 옮긴다 — MISS · 독 · 출혈 · 기절 · 강화 그림은 그 상태가 게임에 없어 원본(vendor)에만 둔다. fx 는 아래 띠(fxa)로만 쓴다
const USED = { type: ["buff", "critical", "stun"], fx: [], status: ["st-burn", "st-freeze"] };   // st-freeze = 시안 40 의 빙결 눈꽃을 st-slow 판에 얹은 것(2026-12-14, 빙결 배지가 장화라 "빙결"과 안 맞았다)
for (const group of ["type", "fx", "status"]) {
  for (const id of USED[group]) {
    const f = `${id}.png`, m = await sharp(`${SRC}/${group}/${f}`).metadata();
    fs.mkdirSync(`${OUT}/${group}`, { recursive: true });
    fs.copyFileSync(`${SRC}/${group}/${f}`, `${OUT}/${group}/${f}`);
    meta[group][id] = { file: `topdown/hunter/${group}/${f}`, w: m.width, h: m.height };
  }
}
// 한 장 이펙트 → 움직임 띠(world.json fx 와 같은 꼴 {file, cw, ch, n}) — 시안은 정지 그림 한 장이라 칸은 드러남 · 크기 · 투명도로 만든다
async function strip(id, frames, rotate = 0, keepRight = 1) {
  let src = sharp(`${SRC}/fx/${id}.png`);
  if (keepRight < 1) {
    const m = await src.metadata(), left = Math.round(m.width * (1 - keepRight));
    src = sharp(await src.extract({ left, top: 0, width: m.width - left, height: m.height }).png().toBuffer());
  }
  // 돌리면 캔버스가 넓어진다 — 투명 가장자리를 따로 한 번 더 잘라 그림이 칸을 채우게(extract 와 trim 을 한 파이프에 두지 않는다)
  if (rotate) src = sharp(await sharp(await src.rotate(rotate, { background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer()).trim({ threshold: 8 }).png().toBuffer());
  const im = await (async () => { const { data, info } = await src.ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { w: info.width, h: info.height, d: Buffer.from(data) }; })();
  const S = Math.max(...frames.map((f) => f.scale ?? 1));
  const cw = Math.ceil(im.w * S) + 2, ch = Math.ceil(im.h * S) + 2, n = frames.length, d = Buffer.alloc(cw * n * ch * 4);
  for (const [fi, f] of frames.entries()) {
    const s = f.scale ?? 1, w = Math.max(1, Math.round(im.w * s)), h = Math.max(1, Math.round(im.h * s));
    const { data } = await sharp(im.d, { raw: { width: im.w, height: im.h, channels: 4 } }).resize(w, h, { kernel: "nearest" }).raw().toBuffer({ resolveWithObject: true });
    const ox = fi * cw + Math.floor((cw - w) / 2), oy = Math.floor((ch - h) / 2);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      // 드러남은 끝을 흐리게(폭 FEATHER) — 칸을 x 에서 딱 자르면 검기가 세로 직선으로 잘려 보였다(2026-12-15 캡처)
      const r = f.reveal === undefined ? 1 : Math.max(0, Math.min(1, (w * f.reveal - x) / (w * FEATHER)));
      if (r <= 0) continue;
      const i = (y * w + x) * 4, o = ((oy + y) * cw * n + ox + x) * 4;
      d[o] = data[i]; d[o + 1] = data[i + 1]; d[o + 2] = data[i + 2]; d[o + 3] = Math.round(data[i + 3] * (f.alpha ?? 1) * r);
    }
  }
  const file = `topdown/hunter/fx/${id}-anim.png`;
  await save({ w: cw * n, h: ch, d }, `${OUT}/fx/${id}-anim.png`);
  return { file, cw, ch, n };
}
const FEATHER = 0.3;
const SLASH = [{ reveal: 0.55 }, { reveal: 0.95 }, {}, { alpha: 0.55 }];
// 시안 검기는 볼록한 쪽이 오른쪽 위(약 35°) — 옛 curve-blade 처럼 오른쪽(+x)을 보게 돌린다(사냥터가 몬스터 쪽 각도로 다시 돌린다)
const slash = { gold: await strip("slash-gold", SLASH, 35), blue: await strip("slash-blue", SLASH, 35), red: await strip("slash-red", SLASH, 35) };
// 사냥터 이펙트 이름(world.json fx) → 이 띠로 덮는다. 검 휘두르기 · 칼날 원소 = 금, 불 · 핏빛 = 빨강, 얼음 = 파랑
meta.fxa = {
  "curve-blade": slash.gold, "curve-light": slash.gold, "curve-earth": slash.gold, "curve-fire": slash.red, "curve-crimson": slash.red, "curve-ice": slash.blue,
  explosion: await strip("boom", [{ scale: 0.45 }, { scale: 0.75 }, { scale: 1 }, { scale: 1.06, alpha: 0.7 }, { scale: 1.1, alpha: 0.35 }]),
  shield: await strip("barrier", [{ alpha: 0.35 }, { alpha: 0.75 }, {}, {}, { alpha: 0.5 }]),
  // 탄은 위(-y)를 보는 그림으로 돌린다(시안은 오른쪽으로 날아가는 그림)
  orb: await strip("orb", [{}], 270, 0.6),   // 꼬리는 앞 60%만 — 탄 자리가 머리에 가깝게
};
// 나노바나나 3 효과 띠(2026-12-17 손맛 리뷰) — 시안이 처음부터 4칸이라 칸을 만들지 않고 그대로 옮긴다.
//   vendor fx2/sheet-*.webp(원본 시트) → scripts/retro/nb-fx2.mjs 가 칸을 잘라 fx2/<이름>.png 띠로 둔다. 쓰는 곳은 titans/topdown(sim · TopdownField)
//   2026-12-18 베기 · 돌진 효과(sheet-slash) — 원소 색을 입힌 옛 도트 이름(big · cutx · cut · circ · flam)을 덮는다
//   2026-12-18 캐릭터 고유 스킬에 남은 옛 도트(번개 · 금빛 기운 · 혼불 · 얼음 · 강화 · 고리 · 반짝 · 발톱 · 물 · 돌가시 · 바위 · 물기둥 · 잎 · 쿠나이 · 탄 베기)도 덮는다.
//   먼지 · 연기는 같은 뜻의 띠(step-dust · smoke-poof)를 그 이름으로 가리킨다
const OLD_FX = ["thunder", "aura", "spirit", "ice", "boost", "ring", "spark", "claw", "water", "rockspike", "rock", "pillar", "plant", "kunai", "thin-blade", "thin-leaf"];
const SLASH_FX = ["big-blade", "big-crimson", "big-void", "cutx-blade", "cutx-void", "cutx-light", "cutx-crimson", "cut-blade", "cut-fire", "cut-ice", "cut-void", "cut-leaf", "circ", "circ-ice", "circ-leaf", "circ-crimson", "circ-light", "claw-ice", "flam", "awk-burst", "awk-khan", "awk-baekho", "awk-finish"];
for (const id of ["speed-lines", "rush-aura", "warn-mark", "charge-aura", "parry-flash", "step-dust", "smoke-poof", ...SLASH_FX, ...OLD_FX]) {
  const m = await sharp(`${SRC}/fx2/${id}.png`).metadata();
  fs.copyFileSync(`${SRC}/fx2/${id}.png`, `${OUT}/fx/${id}.png`);
  meta.fxa[id] = { file: `topdown/hunter/fx/${id}.png`, cw: m.width / 4, ch: m.height, n: 4 };
}
meta.fxa.dust = meta.fxa["step-dust"]; meta.fxa.smoke = meta.fxa["smoke-poof"];
// 초원 이펙트 6판(2026-12-30) — 폭발 · 보호막도 nb-fx2 띠(sheet-steppe-glow2)로 덮는다. 옛 boom · barrier 는 반짝이 많은 판타지 풍이었다
for (const id of ["explosion", "shield"]) {
  const m = await sharp(`${SRC}/fx2/${id}.png`).metadata();
  fs.copyFileSync(`${SRC}/fx2/${id}.png`, `${OUT}/fx/${id}.png`);
  meta.fxa[id] = { file: `topdown/hunter/fx/${id}.png`, cw: m.width / 4, ch: m.height, n: 4 };
}
fs.writeFileSync(`${OUT}/../hunter.json`, JSON.stringify(meta, null, 1) + "\n");
console.log("num", Object.keys(meta.num.gold.glyphs).join(""), "· type", Object.keys(meta.type).join(" "), "· fx", Object.keys(meta.fx).join(" "), "· status", Object.keys(meta.status).join(" "));
