// 기본 주인공 DOM 시트를 말가이로 (2026-12-14) — 사냥터(캔버스)는 말가이 대장군인데 캐릭터 탭 · 장비창 · 뽑기 판은 옛 은빛 기사(도트 기사)라 같은 주인공이 둘로 보였다
//   검 시트(대기 · 걷기 76x150 ×6, 공격 94x150 ×8)는 2026-12-18 부터 malgai-fit.png 에서 옮긴다. 예전 원본 src/ui/malgai-combat-v2.png(사냥터 캔버스가 그대로 쓴다)은
//   칼을 앞으로 뻗고 망토가 넓어 팩 칸(76)보다 10~25점 넓었고, 넘친 칼끝 · 망토를 칸에서 잘라 내 장비창 인형이 잘려 보였다(사용자 스크린샷).
//   malgai-fit = 나노바나나 3 (Google Gemini) 에 같은 말가이를 칼을 세워 들고 망토를 내린 좁은 자세로 4×4 다시 그리게 한 것(원본 malgai-fit-nb3.webp
//   → nb-hunter-sheet.mjs --key flood 로 칸 312 · 발 0.905 에 맞춤). 칸마다 몸통 가운데를 예전 자리(대기 38 · 걷기 37 · 공격 33)에 두고, 칸을 넘으면 그 칸만 안쪽으로 디딘다.
//   공격 칸에 안 들어가는 내려베기 칸(2줄 2칸, 97점)은 쓰지 않는다 — 치켜들기 다음 베기 궤적 칸으로 잇는다. 칸에 안 들어가는 칸이 생기면 굽기를 멈춘다(잘라 내지 않는다).
//   창 · 활 · 지팡이는 아래 khan-base 로. 탈것(ride-*) 시트는 맨 아래에서 이 서 있는 시트를 앉혀 만든다(말가이 말 시트는 말까지 그려져 있어 앉은 층으로 못 쓴다).
//   node scripts/retro/hero-malgai.mjs → public/skinpacks/retro/hero/[ride-]{idle,walk,attack}[-spear|-bow|-staff].webp · ride-guard* · portrait.webp
import sharp from "sharp";
const SRC = "scripts/retro/vendor/nanobanana/hunter/hero/malgai-fit.png", PORTRAIT_SRC = "src/ui/malgai-combat-v2.png", CELL = 312, FOOT = Math.round(CELL * 0.905), BODY = 205;   // 원본 칸 · 발 줄 · 몸 높이(px)
const OUT = "public/skinpacks/retro/hero/", H = 150, K = 80 / BODY;                                     // 팩 칸 높이 150, 몸 80px(기사 75 + 머리칼)
/** 칸 · 몸통 가운데(팩 점) · 고른 칸 [줄, 칸] */
const JOBS = [
  { file: "idle", cw: 76, mid: 38, frames: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 2], [0, 1]] },
  { file: "walk", cw: 76, mid: 37, frames: [[1, 0], [1, 1], [1, 1], [1, 2], [1, 3], [1, 3]] },
  // 준비 · 치켜들기 · 베기 궤적(5번째 = 맞는 칸, spriteAnim HERO_ATTACK_IMPACT 4) · 내려 벤 뒤 · 준비
  { file: "attack", cw: 94, mid: 33, frames: [[2, 0], [2, 1], [2, 1], [2, 3], [2, 3], [3, 0], [3, 2], [3, 3]] },
];
const S = Math.round(CELL * K);
/** 줄인 칸의 몸통 가운데(키 45~75% 줄 알파 중앙값)와 좌우 끝 */
async function measure(buf) {
  const { data } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let x0 = S, x1 = -1, y0 = S, y1 = -1;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (data[(y * S + x) * 4 + 3] > 40) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const xs = [];
  for (let y = y0 + Math.round((y1 - y0) * 0.45); y < y0 + Math.round((y1 - y0) * 0.75); y++) for (let x = 0; x < S; x++) if (data[(y * S + x) * 4 + 3] > 40) xs.push(x);
  xs.sort((a, b) => a - b);
  return { x0, x1, mid: xs[xs.length >> 1] };
}
for (const J of JOBS) {
  const comps = [], at = [];
  for (const [i, [r, c]] of J.frames.entries()) {
    const cell = await sharp(SRC).extract({ left: c * CELL, top: r * CELL, width: CELL, height: CELL }).resize(S, S, { kernel: "lanczos3" }).png().toBuffer();
    const m = await measure(cell), L = m.mid - m.x0, R = m.x1 - m.mid;
    if (L + R > J.cw - 1) throw new Error(`${J.file} ${i} (${r},${c}) 폭 ${L + R + 1} > 칸 ${J.cw} — 칸에 안 들어간다`);
    const g = L + R <= J.cw - 3 ? 1 : 0, mid = Math.min(J.cw - 1 - g - R, Math.max(L + g, J.mid));   // 넘치면 그 칸만 안쪽으로(들어가면 1점 여백 — 반투명 테두리까지)
    const left = i * J.cw + mid - m.mid, top = H - 1 - Math.round(FOOT * K);
    const ct = Math.max(0, -top), cb = Math.max(0, top + S - H);
    const cl = Math.max(0, i * J.cw - left), cr = Math.max(0, left + S - (i + 1) * J.cw);   // 투명 여백만 — 그림은 위에서 칸 안에 들어간 것을 확인했다
    comps.push({ input: await sharp(cell).extract({ left: cl, top: ct, width: S - cl - cr, height: S - ct - cb }).png().toBuffer(), left: left + cl, top: top + ct });
    at.push(mid);
  }
  await sharp({ create: { width: J.cw * J.frames.length, height: H, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(comps).webp({ lossless: true }).toFile(OUT + J.file + ".webp");
  console.log(J.file, J.cw * J.frames.length, H, "몸통", at.join(","));
}
// 초상 — 대기 첫 칸의 머리 ~ 가슴 정사각
await sharp(PORTRAIT_SRC).extract({ left: 86, top: 64, width: 140, height: 140 }).resize(96, 96, { kernel: "lanczos3" }).webp({ lossless: true }).toFile(OUT + "portrait.webp");
console.log("portrait 96");
// 창 · 활 · 지팡이 시트 — 사냥터가 검 말고는 khan-base(같은 말가이 얼굴 · 64 칸, 몸 60px)를 그린다. 같은 칸을 같은 몸 높이(80)로 옮긴다:
//   대기 = 0줄(정면), 걷기 = 1줄 옆모습 두 칸(1 · 3), 공격 = 창 2줄 · 활 3줄 · 지팡이 4줄 — 사냥터 TopdownField 와 같은 줄
const KB = "public/mongol-px/hero/khan-base/sprite-sheet-alpha.png", KC = 64, KFOOT = 61, KS = Math.round(KC * (80 / 60));
const KJOBS = (w) => [
  { file: `idle-${w}`, cw: 76, cx: 41, frames: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 2], [0, 1]] },
  { file: `walk-${w}`, cw: 76, cx: 42, frames: [[1, 1], [1, 1], [1, 1], [1, 3], [1, 3], [1, 3]] },
  // 2줄 3칸 · 4줄 1칸은 금 갑옷(다른 차림)이라 뺀다
  { file: `attack-${w}`, cw: 94, cx: 38, frames: { spear: [0, 0, 1, 1, 2, 2, 1, 1], bow: [0, 0, 1, 1, 2, 2, 3, 3], staff: [0, 0, 3, 3, 2, 2, 3, 3] }[w].map((c) => [{ spear: 2, bow: 3, staff: 4 }[w], c]) },
];
for (const w of ["spear", "bow", "staff"]) for (const J of KJOBS(w)) {
  const comps = [];
  for (const [i, [r, c]] of J.frames.entries()) {
    const cell = await sharp(KB).extract({ left: c * KC, top: r * KC, width: KC, height: KC }).resize(KS, KS, { kernel: "nearest" }).png().toBuffer();
    const left = i * J.cw + J.cx - Math.round(KS / 2), top = H - 1 - Math.round(KFOOT * (KS / KC));
    const cl = Math.max(0, i * J.cw - left), cr = Math.max(0, left + KS - (i + 1) * J.cw), ct = Math.max(0, -top), cb = Math.max(0, top + KS - H);
    comps.push({ input: await sharp(cell).extract({ left: cl, top: ct, width: KS - cl - cr, height: KS - ct - cb }).png().toBuffer(), left: left + cl, top: top + ct });
  }
  await sharp({ create: { width: J.cw * J.frames.length, height: H, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(comps).webp({ lossless: true }).toFile(OUT + J.file + ".webp");
  console.log(J.file);
}

// 탄 모습(ride-*) 16장 — 위에서 구운 서 있는 시트를 앉힌다 (2026-12-18). 예전엔 12-09 의 은빛 기사 그림이 그대로 남아, 기본 주인공이 말에 타면 다른 사람이 됐고
// 2026-12-22: 이 앉힌 시트는 다리가 말 몸에 묻혀 장비창에서 안 보였다. 지금 팩의 ride-* 는 `node scripts/retro/generals.mjs ride default`(나노바나나 3 말 탄 그림)가 굽는다. 이 스크립트를 다시 돌렸다면 그 명령을 꼭 뒤이어 돌린다
//   활 · 창 · 지팡이 탄 시트는 무기 끝이 칸에서 잘렸다. 앉히기는 hero-steppe.mjs seat() 과 같다: 엉덩이(키 72%) 아래는 몸통 가운데 앞쪽 7줄(내린 다리)만 남기고
//   엉덩이를 SEAT 줄(134)에 놓는다. 그림에 붙은 무기(칼날 · 빛)는 엉덩이 아래로 내려가도 남긴다(몸 앞 · 밝은 무채색 점). 걷기 · 막기는 hero-steppe 처럼 서 있는 칸으로.
const SEAT = 134;
function seatCell(src, k, cw) {
  const al = (x, y) => (x < 0 || y < 0 || x >= cw || y >= H ? 0 : src.d[(y * src.w + k * cw + x) * 4 + 3]);
  const out = new Uint8Array(cw * H * 4);
  let y0 = H, y1 = -1; for (let y = 0; y < H; y++) for (let x = 0; x < cw; x++) if (al(x, y) > 40) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const xs = []; for (let y = y0 + Math.round((y1 - y0) * 0.45); y < y0 + Math.round((y1 - y0) * 0.75); y++) for (let x = 0; x < cw; x++) if (al(x, y) > 40) xs.push(x);
  xs.sort((p, q) => p - q);
  const mid = xs[xs.length >> 1], hip = y0 + Math.round((y1 - y0) * 0.72), dy = SEAT - hip;
  for (let y = 0; y < H; y++) for (let x = 0; x < cw; x++) {
    const i = (y * src.w + k * cw + x) * 4; if (!src.d[i + 3]) continue;
    const mx = Math.max(src.d[i], src.d[i + 1], src.d[i + 2]), mn = Math.min(src.d[i], src.d[i + 1], src.d[i + 2]);
    let nx = x, keep = y < hip;
    if (!keep && y < hip + 7 && x >= mid) { keep = true; nx = x + 1; }
    if (!keep && x > mid + 6 && mx > 150 && mx - mn < 60) keep = true;
    const ty = y + dy; if (!keep || ty < 0 || ty >= H || nx >= cw) continue;
    out.set(src.d.subarray(i, i + 4), (ty * cw + nx) * 4);
  }
  return out;
}
for (const w of ["", "-spear", "-bow", "-staff"]) {
  // 창 · 활 · 지팡이 대기는 정면(khan-base 0줄)이라 말 위에선 옆모습 걷기 칸(1줄)을 앉힌다 — 말 옆모습과 같은 쪽을 본다
  const still = w ? "walk" : "idle";
  for (const [mode, from, n] of [["idle", still, 6], ["walk", still, 6], ["attack", "attack", 8], ["guard", still, 4]]) {
    const { data, info } = await sharp(OUT + from + w + ".webp").ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const cw = from === "attack" ? 94 : 76, src = { w: info.width, d: data }, comps = [];
    for (let k = 0; k < n; k++) comps.push({ input: await sharp(Buffer.from(seatCell(src, k % Math.round(info.width / cw), cw)), { raw: { width: cw, height: H, channels: 4 } }).png().toBuffer(), left: k * cw, top: 0 });
    await sharp({ create: { width: cw * n, height: H, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(comps).webp({ lossless: true }).toFile(OUT + "ride-" + mode + w + ".webp");
    console.log("ride-" + mode + w);
  }
}
