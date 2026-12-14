// 기본 주인공 DOM 시트를 말가이로 (2026-12-14) — 사냥터(캔버스)는 말가이 대장군인데 캐릭터 탭 · 장비창 · 뽑기 판은 옛 은빛 기사(도트 기사)라 같은 주인공이 둘로 보였다.
//   src/ui/malgai-combat-v2.png(normalize-malgai.mjs 로 칸 312 · 발 0.905)에서 칸을 골라 팩 시트 칸(대기 · 걷기 76x150 ×6, 공격 94x150 ×8)에
//   기사와 같은 몸 높이 · 발 자리로 옮긴다. 창 · 활 · 지팡이는 아래 khan-base 로. 탈것(ride-*) 시트는 그대로 — 말가이 말 시트는 말까지 그려져 있어 앉은 층으로 못 쓴다.
//   node scripts/retro/hero-malgai.mjs → public/skinpacks/retro/hero/{idle,walk,attack}[-spear|-bow|-staff].webp · portrait.webp
import sharp from "sharp";
const SRC = "src/ui/malgai-combat-v2.png", CELL = 312, FOOT = Math.round(CELL * 0.905), BODY = 205;   // 원본 칸 · 발 줄 · 몸 높이(px)
const OUT = "public/skinpacks/retro/hero/", H = 150, K = 80 / BODY;                                     // 팩 칸 높이 150, 몸 80px(기사 75 + 머리칼)
const JOBS = [
  { file: "idle", cw: 76, cx: 41, frames: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 2], [0, 1]] },
  { file: "walk", cw: 76, cx: 42, frames: [[1, 0], [1, 1], [1, 1], [1, 2], [1, 3], [1, 3]] },
  { file: "attack", cw: 94, cx: 38, frames: [[2, 0], [2, 0], [2, 1], [2, 1], [2, 2], [2, 2], [2, 3], [2, 3]] },
];
const S = Math.round(CELL * K);
for (const J of JOBS) {
  const comps = [];
  for (const [i, [r, c]] of J.frames.entries()) {
    const cell = await sharp(SRC).extract({ left: c * CELL, top: r * CELL, width: CELL, height: CELL }).resize(S, S, { kernel: "lanczos3" }).png().toBuffer();
    // 칸 밖으로 넘치는 부분(공격 칼끝)은 잘라 낸다
    let left = i * J.cw + J.cx - Math.round((CELL / 2) * K), top = H - 1 - Math.round(FOOT * K);
    const cl = Math.max(0, i * J.cw - left), ct = Math.max(0, -top), cr = Math.max(0, left + S - (i + 1) * J.cw), cb = Math.max(0, top + S - H);
    const piece = await sharp(cell).extract({ left: cl, top: ct, width: S - cl - cr, height: S - ct - cb }).png().toBuffer();
    comps.push({ input: piece, left: left + cl, top: top + ct });
  }
  await sharp({ create: { width: J.cw * J.frames.length, height: H, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(comps).webp({ lossless: true }).toFile(OUT + J.file + ".webp");
  console.log(J.file, J.cw * J.frames.length, H);
}
// 초상 — 대기 첫 칸의 머리 ~ 가슴 정사각
await sharp(SRC).extract({ left: 86, top: 64, width: 140, height: 140 }).resize(96, 96, { kernel: "lanczos3" }).webp({ lossless: true }).toFile(OUT + "portrait.webp");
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
