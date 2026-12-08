// 몬스터 · 대장 · 펫 3판 — 동료 74명(ally-chibi.mjs)과 같은 굵은 외곽선 2D (2026-12-07, 사용자: "이거 기준으로 모두 다 수정").
//   몸 디자인은 creatures.mjs 의 BODY 그대로(같은 붓 함수 ell · poly · line · dot · eye · mouth · blush)이고, 붓만 SVG 로 바꿔 그림체가 바뀐다.
//   칸 배치 · 크기 · 발 자리는 creatureSheet 와 같은 계산(원래 그림 상자에 맞춤). z 배 해상도로 굽는다.
import sharp from "sharp";
import { Dots, hex } from "./dots.mjs";
import { drawOne, ROWS, REST } from "./creatures.mjs";

const OL = "#2a1b22";
const rgb = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;
let uid = 0;

/** creatures.mjs brush 와 같은 좌표 계산 · 같은 함수 이름, 그리는 것만 SVG */
function svgBrush(out, ox, oy, s, a) {
  const X = (x, y) => ox + (x * (1 + a.sq) + a.lean * -y * 0.1) * s + a.dx * s, Y = (y) => oy + (y * (1 - a.sq) - a.up) * s;
  const sw = Math.max(1.1, 0.95 * s);
  const mid = (r) => rgb(r[Math.min(2, r.length - 1)]), shade = (r) => rgb(r[Math.max(0, Math.min(1, r.length - 1))]), hi = (r) => rgb(r[Math.min(r.length - 1, 3)]);
  return {
    s, a,
    ell: (x, y, rx, ry, r, o = {}) => {
      const cx = X(x, y), cy = Y(y), RX = Math.max(0.8, rx * s * (1 + a.sq)), RY = Math.max(0.8, ry * s * (1 - a.sq));
      if (o.edge === false || o.flat) { out.push(`<ellipse cx="${cx}" cy="${cy}" rx="${RX}" ry="${RY}" fill="${o.flat ? mid(r) : mid(r)}"/>`); return; }
      const id = `e${uid++}`;
      out.push(`<ellipse cx="${cx}" cy="${cy}" rx="${RX}" ry="${RY}" fill="${mid(r)}" stroke="${OL}" stroke-width="${sw}"/>`
        + `<clipPath id="${id}"><ellipse cx="${cx}" cy="${cy}" rx="${RX}" ry="${RY}"/></clipPath>`
        + `<ellipse cx="${cx + RX * 0.38}" cy="${cy + RY * 0.42}" rx="${RX}" ry="${RY}" fill="${shade(r)}" opacity=".55" clip-path="url(#${id})"/>`
        + (RX > 3 && RY > 3 ? `<ellipse cx="${cx - RX * 0.38}" cy="${cy - RY * 0.45}" rx="${RX * 0.28}" ry="${RY * 0.2}" fill="${hi(r)}" opacity=".75"/>` : "")
        + `<ellipse cx="${cx}" cy="${cy}" rx="${RX}" ry="${RY}" fill="none" stroke="${OL}" stroke-width="${sw}"/>`);
    },
    poly: (pts, r, o = {}) => {
      const d = "M" + pts.map(([x, y]) => `${X(x, y)},${Y(y)}`).join(" L") + " Z";
      const f = o.tone != null ? rgb(r[Math.max(0, Math.min(r.length - 1, o.tone + 1))]) : mid(r);
      out.push(o.edge === false ? `<path d="${d}" fill="${f}"/>` : `<path d="${d}" fill="${f}" stroke="${OL}" stroke-width="${sw}" stroke-linejoin="round"/>`);
    },
    line: (x0, y0, x1, y1, c, t = 1) => out.push(`<path d="M${X(x0, y0)},${Y(y0)} L${X(x1, y1)},${Y(y1)}" stroke="${rgb(c)}" stroke-width="${Math.max(1, t * s * 0.9)}" stroke-linecap="round" fill="none"/>`),
    dot: (x, y, c, w = 1, h = 1) => out.push(`<ellipse cx="${X(x, y)}" cy="${Y(y)}" rx="${Math.max(0.7, w * s * 0.5)}" ry="${Math.max(0.7, h * s * 0.5)}" fill="${rgb(c)}"/>`),
    eye: (x, y, big = 1, col = null) => {
      const px = X(x, y), py = Y(y), u = big * s;
      if (a.hurt) { out.push(`<path d="M${px - u},${py - u} L${px + u},${py + u} M${px + u},${py - u} L${px - u},${py + u}" stroke="${OL}" stroke-width="${sw}" stroke-linecap="round"/>`); return; }
      if (a.blink) { out.push(`<path d="M${px - u},${py} Q${px},${py + u * 0.7} ${px + u},${py}" stroke="${OL}" stroke-width="${sw}" fill="none" stroke-linecap="round"/>`); return; }
      out.push(`<ellipse cx="${px}" cy="${py}" rx="${u * 1.05}" ry="${u * 1.35}" fill="${col ? rgb(col) : OL}"/><circle cx="${px - u * 0.35}" cy="${py - u * 0.5}" r="${u * 0.42}" fill="white"/>`);
      if (a.angry) out.push(`<path d="M${px - u * 1.6},${py - u * 2.1} L${px + u * 1.2},${py - u * 1.3}" stroke="${OL}" stroke-width="${sw}" stroke-linecap="round"/>`);
    },
    mouth: (x, y, w = 2) => {
      const px = X(x, y), py = Y(y), n = w * s;
      out.push(a.bite ? `<ellipse cx="${px}" cy="${py + n * 0.5}" rx="${n * 0.9}" ry="${n * 0.7}" fill="#5c1f2b" stroke="${OL}" stroke-width="${sw * 0.8}"/><path d="M${px - n * 0.6},${py} L${px - n * 0.3},${py + n * 0.4} L${px},${py} L${px + n * 0.3},${py + n * 0.4} L${px + n * 0.6},${py}" fill="white"/>`
        : `<path d="M${px - n},${py} Q${px - n / 2},${py + n * 0.6} ${px},${py} Q${px + n / 2},${py + n * 0.6} ${px + n},${py}" stroke="${OL}" stroke-width="${sw * 0.8}" fill="none" stroke-linecap="round"/>`);
    },
    blush: (x, y) => out.push(`<ellipse cx="${X(x, y) + s}" cy="${Y(y)}" rx="${1.6 * s}" ry="${0.9 * s}" fill="#ef8f80" opacity=".6"/>`),
  };
}

function cellSvg(fn, n, s, ox, oy, pose, z, flip) {
  const out = [];
  fn(svgBrush(out, ox, oy, s, { ...REST, ...pose }));
  const g = flip ? `<g transform="translate(${n},0) scale(-1,1)">${out.join("")}</g>` : out.join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${n * z}" height="${n * z}" viewBox="0 0 ${n} ${n}">${g}</svg>`;
}

/** creatureSheet 과 같은 상자 맞춤 — 4 × 4 칸(대기 4 · 예비 2 · 공격 4 · 피격 2), Dots(n·z·4) 로 돌려준다 */
export async function creatureChibi(fn, n, box, flip, z = 2) {
  const probe = drawOne(fn, 96, 1, 48, 80, {}).bbox(), pw = probe.x1 - probe.x0 + 3, ph = probe.y1 - probe.y0 + 3;
  const tw = (box.x1 - box.x0) * n, th = (box.y1 - box.y0) * n;
  const s = Math.max(0.72, Math.min(n / 56, Math.max(tw / pw, th / ph) * 0.97)), midx = (probe.x0 + probe.x1) / 2 - 48, low = probe.y1 - 80;
  const cx = ((box.x0 + box.x1) / 2) * n, ox = (flip ? n - cx : cx) - midx * s, oy = Math.min(n - 3, box.y1 * n - 1) - low * s;
  const C = n * z, comps = [];
  for (const [j, row] of ROWS.entries()) for (const [i, pose] of row.entries()) {
    // flip 은 creatureSheet 처럼 칸을 통째로 뒤집는다 — 좌표는 뒤집기 전 자리(ox)에 그리고 SVG 에서 거울
    const ox0 = flip ? n - ox : ox;
    comps.push({ input: await sharp(Buffer.from(cellSvg(fn, n, s, flip ? n - ox0 : ox0, oy, pose, z, flip))).png().toBuffer(), left: i * C, top: j * C });
  }
  const buf = await sharp({ create: { width: C * 4, height: C * 4, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(comps).raw().toBuffer();
  const d = new Dots(C * 4, C * 4); buf.copy(d.d); return d;
}
export { hex };
