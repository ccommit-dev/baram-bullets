// 한 장 원화 → own 동작 칸 (2026-12-14) — vendor/own/<id>/ 의 idle-0..3 · move-0..3 · atk-0..2 를 같은 그림 한 장에서 만든다.
//   칸마다 다시 그리면 체형 · 색이 튀어 어색하다(앞선 피드백). 그래서 점 하나 새로 칠하지 않고 최근접 재표본(늘이기 · 기울이기 · 옮기기)만 쓴다.
//   대기 = 숨쉬기(세로로 살짝 눌렸다 펴짐), 걷기 = 통통 뛰기(뜨기 · 착지 찌그러짐), 공격 = 젖힘 → 찌름(왼쪽으로 늘어남) → 거둠. 모두 왼쪽을 본다.
//   node scripts/retro/own-derive.mjs <원화.png(투명 · 왼쪽을 봄 · 도트 크기)> <id>
import sharp from "sharp";
import { mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const [src, id] = process.argv.slice(2);
if (!src || !id) { console.error("usage: own-derive.mjs <png> <id>"); process.exit(1); }
const OUT = join(dirname(fileURLToPath(import.meta.url)), "vendor", "own", id);
const { data: S, info } = await sharp(src).ensureAlpha().trim({ threshold: 0 }).raw().toBuffer({ resolveWithObject: true });
const w = info.width, h = info.height, PAD = 5, W = w + PAD * 2, H = h + PAD + 2;   // 위 · 옆은 늘어날 자리, 발은 바닥에서 2점 위
const bx = PAD + w / 2, by = H - 2;   // 기준점 = 발 가운데

/** 발 가운데를 기준으로 가로 sx · 세로 sy 배, 위쪽을 kx 만큼 기울이고(+ 는 왼쪽으로) dx · dy 옮긴 칸 */
function frame(sx, sy, kx, dx, dy) {
  const D = Buffer.alloc(W * H * 4);
  for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
    const ly = (y - dy - by) / sy, lx = (x - dx - bx + kx * (-ly / h)) / sx;   // 높이에 비례해 기울인다
    const u = Math.floor(lx + w / 2), v = Math.floor(ly + h);
    if (u < 0 || v < 0 || u >= w || v >= h) continue;
    S.copy(D, (y * W + x) * 4, (v * w + u) * 4, (v * w + u) * 4 + 4);
  }
  return sharp(D, { raw: { width: W, height: H, channels: 4 } }).png();
}
const JOBS = {
  "idle-0": [1, 1, 0, 0, 0], "idle-1": [1.02, 0.975, 0, 0, 0], "idle-2": [1.035, 0.955, 0, 0, 0], "idle-3": [1.02, 0.975, 0, 0, 0],
  "move-0": [0.98, 1.03, 0, 0, -2], "move-1": [1, 1, 0, 0, -3], "move-2": [1.04, 0.95, 0, 0, 0], "move-3": [1, 1, 0, 0, -1],
  "atk-0": [0.97, 1.02, -3, 2, 0], "atk-1": [1.08, 0.96, 4, -4, 0], "atk-2": [1.02, 0.99, 1, -1, 0],
};
mkdirSync(OUT, { recursive: true });
for (const [k, a] of Object.entries(JOBS)) await frame(...a).toFile(join(OUT, k + ".png"));
console.log(id, W + "x" + H, Object.keys(JOBS).length, "칸 →", OUT);
