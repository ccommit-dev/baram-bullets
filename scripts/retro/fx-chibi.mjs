// 타격 이펙트 3판 — 굵은 외곽선 2D (2026-12-07, "이거 기준으로 모두 다"). hitfx.mjs 와 같은 id · 같은 띠(6칸, 칸 40 단위), 4배로 굽는다.
//   흐름은 그대로: 0 하얀 번쩍 → 1 속성 색 모양 → 2~3 퍼짐 · 조각 → 4~5 흩어지며 사라짐. 모양마다 짙은 외곽선을 둘러 풀밭 위에서도 읽힌다
import sharp from "sharp";
import { FX_EL as EL } from "./hitfx.mjs";

const OL = "#2a1b22", N = 40, C = 20, Z = 4;
const rgb = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;
const star = (cx, cy, r, ri, n, rot = 0) => { const p = []; for (let k = 0; k < n * 2; k += 1) { const a = rot - Math.PI / 2 + (k * Math.PI) / n, q = k % 2 ? ri : r; p.push(`${cx + Math.cos(a) * q},${cy + Math.sin(a) * q}`); } return "M" + p.join(" L") + " Z"; };
const P = (d, f, o = 1, w = 1.4) => `<path d="${d}" fill="${f}" stroke="${OL}" stroke-width="${w}" stroke-linejoin="round" opacity="${o}"/>`;
const circ = (cx, cy, r, f, o = 1, w = 1.2) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${f}" ${w ? `stroke="${OL}" stroke-width="${w}"` : ""} opacity="${o}"/>`;
const ring = (r, col, t, o = 1) => `<circle cx="${C}" cy="${C}" r="${r}" fill="none" stroke="${OL}" stroke-width="${t + 1.6}" opacity="${o}"/><circle cx="${C}" cy="${C}" r="${r}" fill="none" stroke="${col}" stroke-width="${t}" opacity="${o}"/>`;
const sparks = (r, n, col, s, o = 1, rot = 0.3) => [...Array(n)].map((_, k) => { const a = rot + (k / n) * Math.PI * 2; return P(star(C + Math.cos(a) * r, C + Math.sin(a) * r, s, s * 0.4, 4, a), col, o, 0.9); }).join("");

const KIND = {
  hit: (e, f) => [P(star(C, C, 14, 6, 8), "white"), P(star(C, C, 13, 6, 8, 0.2), rgb(e[2])) + circ(C, C, 4.5, rgb(e[4]), 1, 0), ring(11, rgb(e[3]), 2.6) + sparks(15, 4, rgb(e[3]), 3), ring(15, rgb(e[2]), 1.8, 0.85) + sparks(18, 5, rgb(e[3]), 2.6, 0.9), sparks(17, 4, rgb(e[4]), 2.2, 0.7), sparks(18, 3, rgb(e[4]), 1.6, 0.4)][f],
  impact: (e, f) => [circ(C, C, 16, "white"), P(star(C, C, 18, 9, 10), rgb(e[2])) + P(star(C, C, 11, 6, 10, 0.3), rgb(e[3])) + circ(C, C, 4, "white", 1, 0), ring(14, rgb(e[3]), 3.4) + sparks(17, 6, rgb(e[2]), 3.4), ring(18, rgb(e[2]), 2.2, 0.85) + sparks(19, 6, rgb(e[3]), 2.8, 0.9, 0.6), sparks(18, 6, rgb(e[3]), 2.2, 0.6, 0.9), sparks(19, 4, rgb(e[4]), 1.6, 0.35, 1.2)][f],
  burst: (e, f) => {
    const puff = (k, r, o) => [...Array(7)].map((_, j) => { const a = (j / 7) * Math.PI * 2 + k; return circ(C + Math.cos(a) * r, C + Math.sin(a) * r, r * 0.55, rgb(e[j % 2 ? 2 : 3]), o, 1.1); }).join("");
    return [circ(C, C, 10, "white"), puff(0, 8, 1) + circ(C, C, 7, rgb(e[4]), 1, 0), puff(0.4, 11, 1) + circ(C, C, 6, rgb(e[3]), 1, 0), puff(0.8, 14, 0.85), puff(1.2, 16, 0.55), sparks(17, 5, rgb(e[3]), 1.8, 0.4)][f];
  },
  slash: (e, f) => {
    const arc = (w, o, fill = rgb(e[2])) => P(`M${C - 16},${C + 13} Q${C + 12},${C - 2 - w} ${C + 16},${C - 15} Q${C - 2},${C + 12 - w * 0.3} ${C - 16},${C + 13} Z`, fill, o);
    return [arc(2, 1, "white"), arc(8, 1) + `<path d="M${C - 13},${C + 11} Q${C + 6},${C - 2} ${C + 14},${C - 13}" stroke="white" stroke-width="1.6" fill="none"/>`, arc(10, 1, rgb(e[3])) + sparks(15, 3, rgb(e[4]), 2.2, 0.9, -0.7), arc(5, 0.7) + sparks(17, 4, rgb(e[3]), 2, 0.8, -0.4), sparks(17, 4, rgb(e[3]), 1.8, 0.5, -0.1), sparks(18, 3, rgb(e[4]), 1.4, 0.3, 0.2)][f];
  },
  crit: (e, f) => [circ(C, C, 17, "white"), P(star(C, C, 19, 8, 8), rgb(e[2])) + P(star(C, C, 12, 5, 8, 0.4), rgb(e[3])) + `<path d="M${C},${C - 8} L${C},${C + 2}" stroke="${OL}" stroke-width="3.4" stroke-linecap="round"/><circle cx="${C}" cy="${C + 6}" r="1.8" fill="${OL}"/>`, ring(15, rgb(e[3]), 3.6) + sparks(18, 8, rgb(e[2]), 3.2), ring(18, rgb(e[2]), 2.4, 0.85) + sparks(19, 8, rgb(e[3]), 2.6, 0.85, 0.5), sparks(18, 6, rgb(e[4]), 2.2, 0.55, 0.9), sparks(19, 4, rgb(e[4]), 1.6, 0.3)][f],
  bolt: (e, f) => {
    const z = (o, s = 1) => P(`M${C + 3 * s},${C - 17 * s} L${C - 7 * s},${C + 1 * s} L${C - 1 * s},${C + 1 * s} L${C - 5 * s},${C + 17 * s} L${C + 8 * s},${C - 4 * s} L${C + 1 * s},${C - 4 * s} Z`, rgb(e[2]), o);
    return [circ(C, C, 14, "white"), z(1) + circ(C, C, 3, "white", 1, 0), z(1, 1.1) + ring(13, rgb(e[3]), 2.2), z(0.7, 1.05) + sparks(17, 5, rgb(e[3]), 2.6, 0.85), sparks(17, 5, rgb(e[3]), 2, 0.5), sparks(18, 3, rgb(e[4]), 1.4, 0.3)][f];
  },
  warcry: (e, f) => {
    const rays = (r0, r1, o) => [...Array(10)].map((_, k) => { const a = (k / 10) * Math.PI * 2; return `<path d="M${C + Math.cos(a) * r0},${C + Math.sin(a) * r0} L${C + Math.cos(a) * r1},${C + Math.sin(a) * r1}" stroke="${OL}" stroke-width="4.4" stroke-linecap="round" opacity="${o}"/><path d="M${C + Math.cos(a) * r0},${C + Math.sin(a) * r0} L${C + Math.cos(a) * r1},${C + Math.sin(a) * r1}" stroke="${rgb(e[3])}" stroke-width="2.4" stroke-linecap="round" opacity="${o}"/>`; }).join("");
    return [circ(C, C, 12, "white"), circ(C, C, 9, rgb(e[2])) + rays(11, 16, 1), ring(12, rgb(e[3]), 3) + rays(14, 19, 1), ring(16, rgb(e[2]), 2, 0.8) + rays(16, 19.5, 0.8), rays(17, 19.5, 0.5), sparks(18, 4, rgb(e[4]), 1.6, 0.3)][f];
  },
  proj: (e, f) => {
    const a = (f / 6) * Math.PI * 2, trail = [...Array(4)].map((_, k) => circ(C - 6 - k * 4.2, C + Math.sin(a + k) * 1.2, 5 - k * 1.1, rgb(e[k < 2 ? 3 : 2]), 0.85 - k * 0.18, 0.9)).join("");
    return trail + circ(C + 2, C, 7.5, rgb(e[2]), 1, 1.4) + circ(C + 0.5, C - 1.6, 3.6, rgb(e[4]), 1, 0) + sparks(10, 3, rgb(e[3]), 2, 0.9, a);
  },
  tier: (e, f) => {
    const a = (f / 6) * Math.PI * 2, gid = "t" + Math.random().toString(36).slice(2, 7);
    return `<defs><radialGradient id="${gid}"><stop offset="0" stop-color="${rgb(e[3])}" stop-opacity=".9"/><stop offset=".6" stop-color="${rgb(e[2])}" stop-opacity=".45"/><stop offset="1" stop-color="${rgb(e[2])}" stop-opacity="0"/></radialGradient></defs><circle cx="${C}" cy="${C}" r="19" fill="url(#${gid})"/>` + ring(12 + Math.sin(a) * 1.2, rgb(e[3]), 1.6, 0.9) + sparks(15, 4, rgb(e[4]), 2.4, 0.95, a / 2);
  },
  debris: (e, f) => {
    const t = f / 5, rock = (dx, dy, r, rot) => P(star(C + dx * (4 + t * 14), C + dy * (4 + t * 14) + t * t * 10, r, r * 0.8, 3, rot + f), rgb(e[f % 2 ? 2 : 3]), 1 - t * 0.6, 1.2);
    return (f === 0 ? circ(C, C, 9, "white") : "") + rock(-1, -0.6, 4, 0) + rock(1, -0.8, 3.4, 1) + rock(0.2, -1, 3, 2) + rock(-0.6, 0.3, 2.6, 3) + rock(0.8, 0.2, 2.4, 4);
  },
};
const SPEC = {
  "impact-crit": ["crit", "crit"], "impact-bolt": ["bolt", "bolt"], "impact-warcry": ["warcry", "warcry"],
  "slash-default": ["slash", "blade"], "slash-crimson": ["slash", "crimson"], "slash-glacier": ["slash", "glacier"], "slash-solar": ["slash", "solar"], "slash-season": ["slash", "season"],
  "debris-rock": ["debris", "earth"], "tier-r": ["tier", "tr"], "tier-sr": ["tier", "tsr"], "tier-ssr": ["tier", "tssr"], "tier-ur": ["tier", "tur"], "tier-lr": ["tier", "tlr"],
};
const TIERC = { tr: ["#0c2a52", "#1f6cc0", "#3ab0f0", "#9ae4ff", "#ffffff"], tsr: ["#1e0c2c", "#5c2a8c", "#9a4ce0", "#d0a8ff", "#ffffff"], tssr: ["#4a3208", "#d08a14", "#ffc830", "#fff07a", "#ffffff"], tur: ["#3a0a14", "#d0283c", "#ff5c74", "#ffb0b8", "#ffffff"], tlr: ["#123040", "#3cc8c0", "#ff8cd8", "#fff07a", "#ffffff"] };
const PAL = (el) => EL[el] ?? (TIERC[el] ? TIERC[el].map((h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]) : null);
function specOf(id) { if (SPEC[id]) return SPEC[id]; const [k, el] = id.split("-"); return KIND[k] && PAL(el) ? [k, el] : null; }
export const fxChibiHas = (id) => !!specOf(id);
/** 한 칸 SVG(보기 상자 40 단위) — size 는 굽는 픽셀 크기. fx-pixel.mjs 가 작은 도트로 다시 굽는다 */
export function fxChibiSvg(id, f, size = N * Z) { const [k, el] = specOf(id); return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${N} ${N}">${KIND[k](PAL(el), f)}</svg>`; }
/** 띠 하나(6칸) — sharp png */
export async function fxChibiStrip(id) {
  const comps = [];
  for (let f = 0; f < 6; f += 1) {
    const svg = fxChibiSvg(id, f);
    comps.push({ input: await sharp(Buffer.from(svg)).png().toBuffer(), left: f * N * Z, top: 0 });
  }
  return sharp({ create: { width: N * Z * 6, height: N * Z, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(comps);
}
