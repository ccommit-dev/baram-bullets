// 무기 3판 — 굵은 외곽선 2D (2026-12-07, 사용자: "탈것, 무기 등등"). weapons.mjs 와 같은 파일 · 크기:
//   손 무기 64 × 64(세로, 끝이 위) · 장비 아이콘 48 × 48(비스듬히 + 등급 빛) · 대장간 검 16단계(64 × 64, 단계마다 반짝임)
//   등급 g0~g5: 나무/무쇠 → 강철 → 청옥 → 자수정 → 황금 → 전설
import sharp from "sharp";

const OL = "#2a1b22";
export const TIER = [
  { metal: "#c3c8d2", dark: "#8a92a2", trim: "#a8743f", gem: null, glow: null },
  { metal: "#e8eef6", dark: "#a4b0c2", trim: "#7c4c2a", gem: "#5cc4ec", glow: null },
  { metal: "#8ae6dc", dark: "#3fa8a4", trim: "#4a5a78", gem: "#5cc4ec", glow: "#8ae6dc" },
  { metal: "#cfb2ff", dark: "#8a64d8", trim: "#4b3288", gem: "#f074d0", glow: "#cfb2ff" },
  { metal: "#ffd85c", dark: "#d89a24", trim: "#8c3408", gem: "#e0484c", glow: "#ffe9a8" },
  { metal: "#f2fbff", dark: "#9cc8f0", trim: "#ffcf4c", gem: "#ff5e9a", glow: "#fff3b0" },
];
export const KINDS = ["sword", "spear", "bow", "staff"];
const sw = 2.4;
const p = (d, f, w = sw) => `<path d="${d}" fill="${f}" stroke="${OL}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
const line = (x1, y1, x2, y2, c, w) => `<path d="M${x1},${y1} L${x2},${y2}" stroke="${OL}" stroke-width="${w + 2.6}" stroke-linecap="round"/><path d="M${x1},${y1} L${x2},${y2}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
const gemAt = (x, y, r, t) => (t.gem ? `<circle cx="${x}" cy="${y}" r="${r}" fill="${t.gem}" stroke="${OL}" stroke-width="1.6"/><circle cx="${x - r / 3}" cy="${y - r / 3}" r="${r / 3}" fill="white"/>` : "");

/** 세로 무기(끝이 위) — 64 칸 좌표 */
function shape(kind, g) {
  const t = TIER[g];
  if (kind === "sword") {
    const w = 5 + Math.min(g, 3) * 0.6;
    return p(`M32,5 L${32 + w},13 L${32 + w},41 L${32 - w},41 L${32 - w},13 Z`, t.metal) + `<path d="M${32 - w / 3},13 L${32 - w / 3},39" stroke="white" stroke-width="1.6" opacity=".8"/>`
      + p(`M${19 - g},41 L${45 + g},41 L${45 + g},46 L${19 - g},46 Z`, t.trim) + line(32, 47, 32, 55, t.dark, 4) + `<circle cx="32" cy="58" r="3.4" fill="${t.trim}" stroke="${OL}" stroke-width="2"/>` + gemAt(32, 43.5, 2.4, t);
  }
  if (kind === "spear") return line(32, 22, 32, 60, t.trim, 3.6) + p(`M32,3 L38,16 Q32,24 26,16 Z`, t.metal) + `<path d="M32,7 L32,18" stroke="white" stroke-width="1.4" opacity=".8"/>` + p(`M27,22 L37,22 L36,26 L28,26 Z`, t.dark) + (g >= 2 ? p(`M37,24 Q46,28 42,36 Q40,30 36,27 Z`, t.gem ?? t.metal, 1.8) : "") + gemAt(32, 24, 2, t);
  if (kind === "bow") return `<path d="M24,6 Q48,32 24,58" fill="none" stroke="${OL}" stroke-width="8" stroke-linecap="round"/><path d="M24,6 Q48,32 24,58" fill="none" stroke="${t.trim}" stroke-width="4.4" stroke-linecap="round"/><path d="M24,6 L24,58" stroke="${t.metal === "#c3c8d2" ? "#e8e4dc" : t.metal}" stroke-width="1.4"/>` + p(`M31,28 L37,28 L37,36 L31,36 Z`, t.metal, 1.8) + gemAt(34, 32, 2.2, t) + (g >= 3 ? p(`M35,10 L42,6 L40,14 Z`, t.metal, 1.6) + p(`M35,54 L42,58 L40,50 Z`, t.metal, 1.6) : "");
  // staff
  return line(32, 24, 32, 60, t.trim, 4) + (g >= 2 ? p(`M22,14 Q20,24 30,24 M42,14 Q44,24 34,24`, "none", 2.4) : "") + `<circle cx="32" cy="14" r="${7 + Math.min(g, 3) * 0.6}" fill="${t.gem ?? "#8cdcf4"}" stroke="${OL}" stroke-width="2.4"/><circle cx="29.5" cy="11.5" r="2.4" fill="white" opacity=".9"/>` + p(`M26,22 L38,22 L37,26 L27,26 Z`, t.metal, 1.8);
}
export const glowRing = (t, n) => (t.glow ? `<filter id="gl"><feGaussianBlur stdDeviation="2.2"/></filter><g filter="url(#gl)" opacity="${0.55 + n * 0.15}"><circle cx="32" cy="32" r="22" fill="${t.glow}"/></g>` : "");
export const sparkles = (t, n) => (n >= 2 ? [[12, 14, 3.2], [52, 22, 2.4], [16, 46, 2.2]] : n >= 1 ? [[52, 22, 2.6]] : []).map(([x, y, r]) => `<path d="M${x},${y - r * 1.8} L${x + r * 0.5},${y - r * 0.5} L${x + r * 1.8},${y} L${x + r * 0.5},${y + r * 0.5} L${x},${y + r * 1.8} L${x - r * 0.5},${y + r * 0.5} L${x - r * 1.8},${y} L${x - r * 0.5},${y - r * 0.5} Z" fill="${t.glow ?? "#fff3b0"}" stroke="${OL}" stroke-width="1"/>`).join("");

export const heldSvg = (kind, g) => `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">${shape(kind, g)}</svg>`;
export const badgeSvg = (kind, g) => `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 64 64">${glowRing(TIER[g], 0)}<g transform="rotate(45 32 32) translate(0 1) scale(.92) translate(2.8 2.8)">${shape(kind, g)}</g>${sparkles(TIER[g], g >= 4 ? 1 : 0)}</svg>`;
export const forgeSvg = (g, n) => `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">${n >= 1 ? glowRing(TIER[g], n) : ""}${shape("sword", g)}${sparkles(TIER[g], n)}</svg>`;
export const png = (svg) => sharp(Buffer.from(svg)).png();
