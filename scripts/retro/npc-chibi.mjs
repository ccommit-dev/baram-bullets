// 마을 주민 3판 — 동료와 같은 굵은 외곽선 2D (2026-12-07, 사용자: "이거 기준으로 모두 다 수정").
//   디자인은 npcs.mjs DRAW 그대로(같은 그리기 함수 ell · rect · px · line · poly)이고, 받는 쪽만 SVG 로 바꾼다.
//   시트 4칸(서기 · 숨 · 눈 감기 · 서기), 칸 = 40 단위 × Z 배.
import sharp from "sharp";
import { DRAW, NPC_INK as INK } from "./npcs.mjs";

const OL = "#2a1b22", Z = 4, SW = 0.95;
const rgb = (c) => `rgb(${c[0]},${c[1]},${c[2]})`, same = (a, b) => a && b && a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
let uid = 0;

function recorder(out, o = {}) {
  const mid = (r) => rgb(r[Math.min(2, r.length - 1)]), shade = (r) => rgb(r[Math.max(0, Math.min(1, r.length - 1))]), hi = (r) => rgb(r[Math.min(r.length - 1, 3)]);
  return {
    ell(cx, cy, rx, ry, r, opt = {}) {
      if (opt.edge === false || opt.flat) { out.push(`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${mid(r)}"/>`); return; }
      const id = `n${uid++}`;
      out.push(`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${mid(r)}"/><clipPath id="${id}"><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/></clipPath><ellipse cx="${cx + rx * 0.38}" cy="${cy + ry * 0.42}" rx="${rx}" ry="${ry}" fill="${shade(r)}" opacity=".5" clip-path="url(#${id})"/>`
        + (rx > 2.4 && ry > 2.4 ? `<ellipse cx="${cx - rx * 0.36}" cy="${cy - ry * 0.45}" rx="${rx * 0.26}" ry="${ry * 0.18}" fill="${hi(r)}" opacity=".75"/>` : "")
        + `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke="${OL}" stroke-width="${SW}"/>`);
    },
    rect(x, y, w, h, c) {
      if (same(c, INK) && w === 2 && h === 3) {   // 눈(2 × 3 검은 네모) → 동그란 눈 + 반짝임, 눈 감기 칸은 선
        const cx = x + 1, cy = y + 1.5;
        out.push(o.shut ? `<path d="M${cx - 1.4},${cy + 0.4} Q${cx},${cy + 1.4} ${cx + 1.4},${cy + 0.4}" stroke="${OL}" stroke-width=".8" fill="none" stroke-linecap="round"/>` : `<ellipse cx="${cx}" cy="${cy}" rx="1.25" ry="1.7" fill="${OL}"/><circle cx="${cx - 0.45}" cy="${cy - 0.7}" r=".5" fill="white"/>`);
        o.skipEyePx = 2; return;
      }
      out.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${Math.min(w, h) * 0.35}" fill="${rgb(c)}" ${w * h >= 12 ? `stroke="${OL}" stroke-width="${SW * 0.8}"` : ""}/>`);
    },
    px(x, y, c) { if (o.skipEyePx && same(c, [255, 253, 244])) { o.skipEyePx -= 1; return; } out.push(`<circle cx="${x + 0.5}" cy="${y + 0.5}" r=".62" fill="${rgb(c)}"/>`); },
    line(x0, y0, x1, y1, c, t = 1) { out.push(`<path d="M${x0},${y0} L${x1},${y1}" stroke="${OL}" stroke-width="${t + 0.9}" stroke-linecap="round"/><path d="M${x0},${y0} L${x1},${y1}" stroke="${rgb(c)}" stroke-width="${t}" stroke-linecap="round"/>`); },
    poly(pts, r, opt = {}) { const d = "M" + pts.map(([x, y]) => `${x},${y}`).join(" L") + " Z", f = opt.tone != null ? rgb(r[Math.max(0, Math.min(r.length - 1, opt.tone + 1))]) : mid(r); out.push(opt.edge === false ? `<path d="${d}" fill="${f}"/>` : `<path d="${d}" fill="${f}" stroke="${OL}" stroke-width="${SW}" stroke-linejoin="round"/>`); },
    outline() {},
  };
}
function frameSvg(kind, f) {
  const out = [];
  DRAW[kind](recorder(out, { shut: f === 2 }), 20, 36);
  const g = f === 1 ? `<g transform="translate(0,36) scale(1,1.03) translate(0,-36)">${out.join("")}</g>` : out.join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${40 * Z}" height="${40 * Z}" viewBox="0 0 40 40">${g}</svg>`;
}
/** 한 칸 SVG — npc-pixel(chibi-dots.mjs)이 40칸 도트로 다시 굽는다. 넷째 칸은 첫째 칸 */
export const npcChibiSvg = (kind, f) => frameSvg(kind, f === 3 ? 0 : f);
/** npcSheet 과 같은 4칸 시트(칸 160 × 160) */
export async function npcChibiSheet(kind) {
  const C = 40 * Z, comps = [];
  for (let f = 0; f < 4; f += 1) comps.push({ input: await sharp(Buffer.from(frameSvg(kind, f === 3 ? 0 : f))).png().toBuffer(), left: f * C, top: 0 });
  return sharp({ create: { width: C * 4, height: C, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(comps);
}
