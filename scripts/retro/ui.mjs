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
export const FRAMES = {
  panel: { edge: "#1d1426", hi: "#fff6d6", mid: "#dcb983", lo: "#a9794c", fill: "#f6e6c2", studs: "#8a5a38" },
  wood: { edge: "#1d1426", hi: "#c08c58", mid: "#8a5a38", lo: "#4a2f24", fill: "#6b4530", studs: "#e8bd72" },
  gold: { edge: "#1d1426", hi: "#fff3b5", mid: "#ffcf5c", lo: "#b8752c", fill: "#f7bb45" },
  blue: { edge: "#1d1426", hi: "#a9d3e6", mid: "#4f86ab", lo: "#25426b", fill: "#3d6f97" },
  green: { edge: "#1d1426", hi: "#c8e39a", mid: "#6fa352", lo: "#2f5f38", fill: "#4f8a45" },
  gray: { edge: "#1d1426", hi: "#cfcbc4", mid: "#97918f", lo: "#5c575f", fill: "#7d7779" },
  field: { edge: "#1d1426", hi: "#c08c58", mid: "#6b4530", lo: "#4a2f24", fill: null, studs: "#e8bd72" },
};
export { INK };
