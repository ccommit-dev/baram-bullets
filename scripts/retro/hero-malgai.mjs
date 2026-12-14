// 기본 주인공 DOM 시트를 말가이로 (2026-12-14) — 사냥터(캔버스)는 말가이 대장군인데 캐릭터 탭 · 장비창 · 뽑기 판은 옛 은빛 기사(도트 기사)라 같은 주인공이 둘로 보였다.
//   src/ui/malgai-combat-v2.png(normalize-malgai.mjs 로 칸 312 · 발 0.905)에서 칸을 골라 팩 시트 칸(대기 · 걷기 76x150 ×6, 공격 94x150 ×8)에
//   기사와 같은 몸 높이 · 발 자리로 옮긴다. 검 시트만 — 창 · 활 · 지팡이 · 탈것 시트는 그대로.
//   node scripts/retro/hero-malgai.mjs → public/skinpacks/retro/hero/{idle,walk,attack,portrait}.webp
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
