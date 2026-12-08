// 아이콘 3판 — 유물 67 · 재화/메뉴 아이콘 · 콘텐츠 판 · 스킬 아이콘(사냥터 20 · 성문 16)을 동료와 같은 굵은 외곽선 2D 로 (2026-12-07, "이거 기준으로 모두 다").
//   그림 디자인은 relics.mjs · icons.mjs · skills.mjs 의 DRAW 그대로. 같은 그리기 함수(ell · poly · line · rect · px)를 SVG 로 받는다.
import sharp from "sharp";
import { RELIC_DRAW } from "./relics.mjs";
import { ICON_DRAW } from "./icons.mjs";
import { SKILL_HUNT, SKILL_GATE, SKILL_BG } from "./skills.mjs";
import { heldSvg } from "./weapons-chibi.mjs";

const OL = "#2a1b22";
const rgb = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;
let uid = 0;

/** Dots 와 같은 이름의 그리기 함수 — 받아 적고 svg() 로 꺼낸다. sw = 외곽선 굵기(그림 단위) */
export class SvgCanvas {
  constructor(w, h, sw = 0.95) {
    this.w = w; this.h = h; this.sw = sw; this.out = []; this.holes = new Set();
    // relics.mjs hole() 처럼 알파를 직접 0 으로 지우는 곳 → 마스크 구멍으로 받는다
    this.d = new Proxy([], { set: (t, k, v) => { const i = Number(k); if (Number.isInteger(i) && i % 4 === 3 && v === 0) this.holes.add(i >> 2); return true; }, get: () => 255 });
  }
  #mid(r) { return rgb(r[Math.min(2, r.length - 1)]); }
  ell(cx, cy, rx, ry, r, o = {}) {
    const sw = this.sw;
    if (o.edge === false || o.flat || r.length < 3) { this.out.push(`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${this.#mid(r)}"/>`); return; }
    const id = `k${uid++}`;
    this.out.push(`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${this.#mid(r)}"/><clipPath id="${id}"><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/></clipPath><ellipse cx="${cx + rx * 0.38}" cy="${cy + ry * 0.42}" rx="${rx}" ry="${ry}" fill="${rgb(r[1])}" opacity=".5" clip-path="url(#${id})"/>`
      + (rx > 2.4 && ry > 2.4 ? `<ellipse cx="${cx - rx * 0.36}" cy="${cy - ry * 0.45}" rx="${rx * 0.26}" ry="${ry * 0.18}" fill="${rgb(r[Math.min(r.length - 1, 3)])}" opacity=".8"/>` : "")
      + `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke="${OL}" stroke-width="${sw}"/>`);
  }
  poly(pts, r, o = {}) {
    const d = "M" + pts.map(([x, y]) => `${x},${y}`).join(" L") + " Z", f = o.tone != null ? rgb(r[Math.max(0, Math.min(r.length - 1, o.tone + 1))]) : this.#mid(r);
    this.out.push(o.edge === false ? `<path d="${d}" fill="${f}"/>` : `<path d="${d}" fill="${f}" stroke="${OL}" stroke-width="${this.sw}" stroke-linejoin="round"/>`);
  }
  line(x0, y0, x1, y1, c, t = 1) {
    this.out.push(t >= 2 ? `<path d="M${x0},${y0} L${x1},${y1}" stroke="${OL}" stroke-width="${t + this.sw * 1.6}" stroke-linecap="round"/><path d="M${x0},${y0} L${x1},${y1}" stroke="${rgb(c)}" stroke-width="${t}" stroke-linecap="round"/>`
      : `<path d="M${x0},${y0} L${x1},${y1}" stroke="${rgb(c)}" stroke-width="${t}" stroke-linecap="round"/>`);
  }
  rect(x, y, w, h, c) { this.out.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${Math.min(w, h) * 0.3}" fill="${rgb(c)}" ${w >= 3 && h >= 3 ? `stroke="${OL}" stroke-width="${this.sw * 0.8}"` : ""}/>`); }
  px(x, y, c) { this.out.push(`<rect x="${x}" y="${y}" width="1" height="1" rx=".35" fill="${rgb(c)}"/>`); }
  map() {} outline() {} op() { return false; }
  svg(z, extra = "", under = "") {
    let body = this.out.join("");
    if (this.holes.size) { const id = `m${uid++}`, cut = [...this.holes].map((i) => `<rect x="${i % this.w}" y="${Math.floor(i / this.w)}" width="1.02" height="1.02" fill="black"/>`).join(""); body = `<mask id="${id}"><rect width="${this.w}" height="${this.h}" fill="white"/>${cut}</mask><g mask="url(#${id})">${body}</g>`; }
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${this.w * z}" height="${this.h * z}" viewBox="0 0 ${this.w} ${this.h}">${under}${body}${extra}</svg>`;
  }
}
const sparkle = (x, y, r) => `<path d="M${x},${y - r} Q${x + r * 0.2},${y - r * 0.2} ${x + r},${y} Q${x + r * 0.2},${y + r * 0.2} ${x},${y + r} Q${x - r * 0.2},${y + r * 0.2} ${x - r},${y} Q${x - r * 0.2},${y - r * 0.2} ${x},${y - r} Z" fill="white" stroke="${OL}" stroke-width=".5"/>`;
export const png = (svg) => sharp(Buffer.from(svg)).png();

/** 유물 — 40 단위, 160 × 160 */
export function relicSvg(id, z = 4) {
  const c = new SvgCanvas(40, 40), pts = (RELIC_DRAW[id] ?? RELIC_DRAW.shard)(c) ?? [];
  return c.svg(z, pts.map(([x, y]) => sparkle(x, y, 2.6)).join(""));
}
/** 재화 · 메뉴 아이콘 — 36 단위 */
export function iconSvg(id, z = 4) { const c = new SvgCanvas(36, 36); ICON_DRAW[id](c); return c.svg(z); }
/** 콘텐츠 판 — 아이콘 여덟을 4 × 2 로 (원래 144 × 72 와 같은 배치) */
export async function contentSpriteChibi(z = 4) {
  const keys = ["hunt", "dodge", "beat", "forge", "profile", "calendar", "compass", "gear"], C = 36 * z;
  const comps = await Promise.all(keys.map(async (k, i) => ({ input: await png(iconSvg(k, z)).toBuffer(), left: (i % 4) * C, top: Math.floor(i / 4) * C })));
  return sharp({ create: { width: C * 4, height: C * 2, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(comps).png();
}
/** 스킬 판 — 속성 바탕 둥근 네모 + 금 테 + 굵은 외곽선, 안에 그림 */
function skillSvg([bg, draw], key, z = 4) {
  const col = SKILL_BG[bg], c = new SvgCanvas(40, 40), gid = `g${uid++}`;
  const under = `<defs><radialGradient id="${gid}" cx="40%" cy="35%" r="75%"><stop offset="0" stop-color="${col[2]}"/><stop offset=".7" stop-color="${col[1]}"/><stop offset="1" stop-color="${col[0]}"/></radialGradient></defs>`
    + `<rect x="1.2" y="1.2" width="37.6" height="37.6" rx="7" fill="url(#${gid})" stroke="${OL}" stroke-width="1.6"/><rect x="3" y="3" width="34" height="34" rx="5.4" fill="none" stroke="#ffcf4c" stroke-width="1.4"/>`;
  const weapon = /^basic-(sword|spear|bow|staff)$/.exec(key);
  if (weapon) return `<svg xmlns="http://www.w3.org/2000/svg" width="${40 * z}" height="${40 * z}" viewBox="0 0 40 40">${under}<g transform="translate(20 20) rotate(45) translate(-17 -17) scale(.53)">${heldSvg(weapon[1], 2).replace(/^<svg[^>]*>|<\/svg>$/g, "")}</g></svg>`;
  draw(c);
  return c.svg(z, "", under);
}
/** skills.mjs skillIcons() 와 같은 경로 표 → SVG */
export function skillSvgs(z = 4) {
  const out = {};
  for (const [k, v] of Object.entries(SKILL_HUNT)) for (const dir of ["titans", "titans-tile"]) out["ui/skills/" + dir + "/" + k + ".png"] = skillSvg(v, k, z);
  for (const [k, v] of Object.entries(SKILL_GATE)) for (const dir of ["skills", "skills-tile"]) out["dodge/" + dir + "/" + k + ".png"] = skillSvg(v, k, z);
  return out;
}
