// 도트 UI 조각 — 9칸 테두리(창 · 단추 · 막대)와 직업 문장. css 는 src/ui/dotUi.css
import { Dots, INK, hex } from "./dots.mjs";
/** 12 × 12 테두리 — 모서리를 한 점 깎고 위 · 왼쪽 밝게, 아래 · 오른쪽 어둡게 */
export function frame({ edge, hi, mid, lo, fill, studs = null }) {
  const d = new Dots(12, 12), c = [edge, hi, mid, lo, fill].map((h) => (h ? hex(h) : null));
  for (let y = 0; y < 12; y += 1) for (let x = 0; x < 12; x += 1) {
    const r = Math.min(x, y, 11 - x, 11 - y), corner = (x === 0 || x === 11) && (y === 0 || y === 11);
    if (corner) continue;
    const notch = (x <= 1 || x >= 10) && (y <= 1 || y >= 10);
    d.px(x, y, r === 0 || notch ? c[0] : r === 1 ? (y === 1 || x === 1 ? c[1] : c[3]) : r === 2 ? c[2] : c[4]);
  }
  if (studs) for (const [x, y] of [[2, 2], [9, 2], [2, 9], [9, 9]]) d.px(x, y, hex(studs));
  return d;
}
// 2026-12-10 동전 마을 오락실 — 밝은 판(진한 글자) · 어두운 판(밝은 글자) 역할은 그대로, 색만 오락기로. 나무판 = 남색 기계 몸통, 한지 = 밝은 화면 판, 전장 틀 = 분홍 오락기 테
export const FRAMES = {
  panel: { edge: "#1d1426", hi: "#ffffff", mid: "#c3c8ff", lo: "#8487d8", fill: "#eef0ff", studs: "#ff5fa2" },
  wood: { edge: "#0d0b1f", hi: "#7d6bd6", mid: "#3a2f86", lo: "#1a1540", fill: "#251f55", studs: "#41e0ff" },
  gold: { edge: "#1d1426", hi: "#fff6b0", mid: "#ffd23f", lo: "#c27a12", fill: "#ffc22e" },
  blue: { edge: "#0d0b1f", hi: "#b8f6ff", mid: "#2fa8d8", lo: "#124a70", fill: "#1a72a0" },
  green: { edge: "#0d0b1f", hi: "#c9ffb0", mid: "#3eb86a", lo: "#145c32", fill: "#278a4c" },
  gray: { edge: "#1d1426", hi: "#cfcbe0", mid: "#9791a8", lo: "#5c5770", fill: "#7d778f" },
  field: { edge: "#0d0b1f", hi: "#ff8cc0", mid: "#ff5fa2", lo: "#a02a68", fill: null, studs: "#41e0ff" },
};
export { INK };
