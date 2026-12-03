// 주인공 고운 도트 — 칸 76 × 150(예전 38 × 75 의 두 배). 본 그림을 점마다 가장 많은 색으로 줄인 뒤
// 잡티를 지우고 · 부위마다 명암(왼쪽 위 밝게 · 오른쪽 아래 어둡게)을 넣고 · 눈 · 코를 새로 찍고 · 직업 모자와 목도리를 이 해상도로 그린다.
// 점 크기가 한 가지여야 또렷하다 — 낮은 해상도 무늬를 두 배로 늘려 섞지 않는다
import sharp from "sharp";
import { INK, hex, ramp } from "./dots.mjs";
import { dominant, limit, pupils, raw } from "./figures.mjs";

export const HW = 76, HA = 94, HH = 150;
const WHITE = hex("#fffdf6"), NOSE = ramp("#3d1a2c", "#6d3350", "#b06a88");
const at = (o, x, y) => (o.op(x, y) ? [o.d[(y * o.w + x) * 4], o.d[(y * o.w + x) * 4 + 1], o.d[(y * o.w + x) * 4 + 2]] : null);
const lum = (c) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11, near = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 60;

/** 홀로 떨어진 점 — 둘레 여덟 점에 비슷한 색이 하나도 없으면 가장 흔한 이웃 색으로 */
export function despeckle(o) {
  const s = { ...o, d: Buffer.from(o.d), op: o.op };
  for (let y = 0; y < o.h; y += 1) for (let x = 0; x < o.w; x += 1) {
    const c = at(s, x, y); if (!c) continue;
    const ns = []; for (let v = -1; v <= 1; v += 1) for (let u = -1; u <= 1; u += 1) if (u || v) { const n = at(s, x + u, y + v); if (n) ns.push(n); }
    if (ns.length < 6 || ns.filter((n) => near(n, c)).length > 1) continue;
    let best = null, bn = 0; for (const n of ns) { const k = ns.filter((m) => near(m, n)).length; if (k > bn) { bn = k; best = n; } }
    if (bn >= 4) o.px(x, y, best);
  }
}
/** 부위 명암 — 검은 선과 빈칸을 부위의 끝으로 본다. 흰자 · 검은 선은 그대로 */
export function shade(o, cw, ch, k = 1) {
  const s = { ...o, d: Buffer.from(o.d), op: o.op }, edge = (x, y, X, Y) => { if (Math.floor(x / cw) !== X || Math.floor(y / ch) !== Y || x < 0 || y < 0) return true; const c = at(s, x, y); return !c || lum(c) < 52; };
  for (let y = 0; y < o.h; y += 1) for (let x = 0; x < o.w; x += 1) {
    const c = at(s, x, y); if (!c) continue; const l = lum(c); if (l < 52 || l > 246) continue;
    const X = Math.floor(x / cw), Y = Math.floor(y / ch), e = (u, v) => edge(x + u, y + v, X, Y);
    const r = e(1, 0) || e(2, 1) || e(0, 2) || e(1, 1) ? -2 : e(4, 1) || e(3, 3) || e(0, 4) ? -1 : e(-1, 0) || e(0, -1) ? 1 : e(-2, -1) || e(-1, -3) || e(-3, 0) ? 2 : 0;
    if (!r) continue;
    const f = [0.7, 0.85, 1, 1.07, 1.17][r + 2], g = 1 + (f - 1) * k;
    // 어두운 쪽은 붉게, 밝은 쪽은 노랗게 — 회색으로 죽지 않는다
    o.px(x, y, [Math.min(255, c[0] * (g < 1 ? g + 0.05 : g)), Math.min(255, c[1] * g), Math.min(255, c[2] * (g < 1 ? g + 0.03 : g * 0.97))]);
  }
}
/** 눈 — 흰 테 · 둥근 눈동자 · 큰 반짝임과 아래 되비침. 코는 두 눈 사이 아래 짙은 덩이에 반짝임만 얹는다 */
function eyes(o, src, cols, cw, ch) {
  const CW = src.w / cols; let n = 0;
  for (let c = 0; c < cols; c += 1) {
    const list = pupils(src, Math.round(c * CW), 0, Math.floor(CW) - 1, src.h - 1).map((e) => ({ x: c * cw + (e.x * cw) / CW, y: (e.y * ch) / src.h, w: Math.max(4, (e.w * cw) / CW), h: Math.max(6, (e.h * ch) / src.h) })).sort((a, b) => a.x - b.x);
    const put = (x, y, col) => { if (o.op(Math.round(x), Math.round(y))) o.px(x, y, col); };
    let nose = null;
    if (list.length === 2) { const mx = (list[0].x + list[1].x) / 2, my = (list[0].y + list[1].y) / 2; let a = 0, b = 0, m = 0; const spot = []; for (let v = 3; v <= 14; v += 1) for (let u = -8; u <= 9; u += 1) { const q = at(o, Math.round(mx + u), Math.round(my + v)); if (q && q[0] > 60 && q[0] < 150 && q[1] < 80 && q[2] < 100 && q[0] - q[1] > 24) { a += mx + u; b += my + v; m += 1; spot.push([Math.round(mx + u), Math.round(my + v)]); } } if (m > 8) { nose = [a / m, b / m]; for (const [x, y] of spot) o.px(x, y, hex("#fff3d8")); } }
    // 본 그림 눈동자가 새 눈동자 밖으로 삐져나오지 않게 먼저 눈구멍의 검은 점을 흰자로 지운다(몸 윤곽에서 세 점 안은 둔다)
    const inside = (x, y) => { for (let v = -2; v <= 2; v += 1) for (let u = -2; u <= 2; u += 1) if (!o.op(x + u, y + v)) return false; return true; };
    for (const e of list) for (let v = -8; v <= 7; v += 1) for (let u = -7; u <= 7; u += 1) { const x = Math.round(e.x) + u, y = Math.round(e.y) + v, q = at(o, x, y); if (q && lum(q) < 95 && q[0] - q[1] < 22 && Math.abs(q[0] - q[2]) < 26 && inside(x, y)) o.px(x, y, WHITE); }
    for (const e of list) {
      const far = list.length === 2 && e === list[1] ? 0.8 : 0, rx = 3.4 - far, ry = 4.4, X = Math.round(e.x), Y = Math.round(e.y);
      for (let v = -7; v <= 7; v += 1) for (let u = -6; u <= 6; u += 1) { const q = (u / (rx + 1.6)) ** 2 + (v / (ry + 1.6)) ** 2; if (q <= 1) put(X + u, Y + v, WHITE); }
      for (let v = -5; v <= 5; v += 1) for (let u = -4; u <= 4; u += 1) if ((u / rx) ** 2 + (v / ry) ** 2 <= 1) put(X + u, Y + v, v > ry * 0.62 ? hex("#5a3a2c") : INK);
      put(X - 1, Y - 2, WHITE); put(X, Y - 2, WHITE); put(X - 1, Y - 1, WHITE); put(X, Y - 1, WHITE); put(X - 1, Y - 3, WHITE); put(X + 1, Y + 2, hex("#c98a5a")); n += 1;
    }
    if (nose) {   // 코 — 자리만 본 그림에서 찾고 모양은 늘 같게
      const X = Math.round(nose[0]), Y = Math.round(nose[1]) + 1; for (let v = -2; v <= 2; v += 1) { const w = [3, 4, 3, 2, 1][v + 2]; for (let u = -w; u <= w; u += 1) put(X + u, Y + v, NOSE[v === 2 || u === w ? 0 : 1]); } put(X - 2, Y - 1, NOSE[2]); put(X - 1, Y - 1, NOSE[2]); put(X, Y + 3, NOSE[0]); put(X, Y + 4, NOSE[0]);
      for (const [u, v] of [[-13, 0], [-12, 0], [-14, 1], [-13, 1], [-12, 1], [-13, 2]]) { const q = at(o, X + u, Y + v); if (q && lum(q) > 90 && lum(q) < 225) o.px(X + u, Y + v, hex("#ff8f70")); }   // 볼
    }
  }
  return n;
}

const R = {
  red: ramp("#5c1a1c", "#a22c2e", "#d4483f", "#f07a62"), blue: ramp("#1f3560", "#31588c", "#4d86ba", "#8ac0e4"), green: ramp("#23492c", "#3a7238", "#5fa04a", "#a0d478"), violet: ramp("#33235a", "#543c8c", "#7c5cbc", "#b094e8"),
  straw: ramp("#6c4a1a", "#b3843a", "#deb65c", "#f8e29c"), bark: ramp("#38231a", "#64402c", "#92643e", "#c4945e"), leaf: ramp("#234c2a", "#3f7c38", "#68ac4c", "#b0e084"), cone: ramp("#3e2416", "#6e4526", "#a06c3a", "#cf9c5c"), glow: ramp("#a0501c", "#ec9a30", "#ffd862", "#fffbd0"), iron: ramp("#2c2636", "#544c64", "#8c84a0", "#ccc6dc"),
};
/** 모자 — (x, y) = 머리 꼭대기 가운데. 폭 40점 안팎 */
const HATS = {
  sword(o, x, y) {   // 둑지기 — 갈대 머리띠 + 버들잎 셋
    for (let u = -19; u <= 19; u += 1) { const b = 2 - Math.round((u / 19) ** 2 * 4); for (let v = 0; v < 6; v += 1) { const w = (((u + v) % 6) + 6) % 6; o.px(x + u, y + b + v, v === 5 || v === 0 ? R.straw[v ? 0 : 3] : R.straw[w < 2 ? 1 : w < 4 ? 2 : 3]); } }
    for (const [a, b, l] of [[-12, -1, 13], [-7, 0, 16], [-1, 0, 12]]) { const dx = a < -6 ? -0.62 : 0.28, px = x + a, py = y + b; for (let t = 0; t <= l; t += 1) { const w = Math.round(Math.sin((t / l) * 3.1) * 2.6); for (let u = -w; u <= w; u += 1) o.px(px + dx * t + u, py - t, R.leaf[u === w ? 0 : u === 0 ? 3 : u < 0 ? 2 : 1]); } }
    o.ell(x - 6, y + 1, 2.6, 2.6, R.red);
  },
  spear(o, x, y) {   // 장대꾼 — 통나무를 켠 둥근 모자(나이테 · 파란 띠)
    o.ell(x, y - 4, 14, 8, R.bark); for (const r of [4.5, 8.5]) for (let a = 3.3; a < 6.2; a += 0.06) o.px(x + Math.cos(a) * r * 1.5, y - 2 + Math.sin(a) * r * 0.9, R.bark[1]);
    o.rect(x - 13, y - 2, 27, 3, R.blue[1]); o.rect(x - 13, y - 2, 27, 1, R.blue[3]);
    for (let u = -22; u <= 22; u += 1) { const t = Math.round((u / 22) ** 2 * 2); for (let v = 0; v < 5; v += 1) o.px(x + u, y + 1 + t + v, R.bark[v === 4 ? 0 : v === 0 ? 3 : (u + 40) % 7 < 2 ? 1 : 2]); }
  },
  bow(o, x, y) {   // 솔매 — 솔방울 두건(비늘) + 솔잎 깃
    o.ell(x, y, 18, 10, R.cone); for (let r = 0; r < 4; r += 1) for (let k = -4; k <= 4; k += 1) { const u = k * 6 + (r % 2 ? 3 : 0), v = -8 + r * 4, w = 18 * Math.sqrt(Math.max(0, 1 - (v / 10.5) ** 2)); if (Math.abs(u) > w - 2) continue; for (const [a, b, t] of [[-2, 0, 0], [-1, 1, 0], [0, 2, 0], [1, 1, 0], [2, 0, 0], [0, 0, 3], [-1, 0, 3], [0, 1, 2]]) o.px(x + u + a, y + v + b, R.cone[t]); }
    for (let u = -18; u <= 18; u += 1) for (let v = 0; v < 4; v += 1) if (Math.abs(u) < 19 - v) o.px(x + u, y + 6 + v + Math.round((u / 20) ** 2 * -2), R.green[v === 3 ? 0 : v === 0 ? 3 : 2]);
    for (const [a, b] of [[-15, -13], [-11, -15], [-17, -8]]) o.line(x - 8, y - 7, x + a, y + b, R.leaf[a % 2 ? 2 : 3], 2);
  },
  staff(o, x, y) {   // 안개등지기 — 보랏빛 고깔 + 등불
    for (let v = 0; v <= 20; v += 1) { const w = 3 + v * 0.72, sx = Math.round((20 - v) * -0.32); for (let u = -Math.round(w); u <= Math.round(w); u += 1) o.px(x + sx + u, y - 17 + v, R.violet[u > w - 2 ? 0 : u < -w + 3 ? 3 : (v + u) % 9 < 2 ? 1 : 2]); }
    for (let u = -22; u <= 22; u += 1) { const t = Math.round((u / 22) ** 2 * 2); for (let v = 0; v < 4; v += 1) o.px(x + u, y + 3 + t + v, R.violet[v === 3 ? 0 : v === 0 ? 3 : 1]); }
    o.rect(x - 14, y, 28, 3, R.straw[1]); o.rect(x - 14, y, 28, 1, R.straw[3]);
    o.ell(x - 7, y - 21, 4.4, 5, R.glow); o.rect(x - 10, y - 27, 7, 2, R.iron[1]); o.rect(x - 10, y - 17, 7, 2, R.iron[1]); o.px(x - 8, y - 22, hex("#ffffff")); o.px(x - 8, y - 23, hex("#ffffff"));
  },
};
const SCARF = { sword: R.red, spear: R.blue, bow: R.green, staff: R.violet };
export function dressHero(kind, anchors, cw) {
  const sc = SCARF[kind];
  return (o, i, x0) => {
    const a = anchors[Math.min(i, anchors.length - 1)].head, hx = Math.round(x0 + (cw - HW) / 2 + (a.x / 100) * HW), hy = Math.round((a.y / 100) * HH), fr = anchors[Math.min(i, anchors.length - 1)], ny = Math.round(Math.min(hy + 40, ((fr.shoulderLeft.y + fr.shoulderRight.y) / 200) * HH - 1));
    const body = (x, y) => o.op(x, y) && x >= x0 && x < x0 + cw;
    for (let u = -24; u <= 18; u += 1) { const b = Math.round((1 - ((u + 3) / 22) ** 2) * 3); for (let v = 0; v < 7; v += 1) { const px = hx + u, py = ny + b + v; if (body(px, py)) o.px(px, py, sc[v === 6 ? 0 : v === 0 ? 3 : (u + v * 2 + 60) % 11 < 2 ? 1 : 2]); } }
    for (const [dx, len, t] of [[-20, 14, 1], [-15, 10, 2]]) for (let v = 0; v < len; v += 1) for (let u = 0; u < 5; u += 1) o.px(hx + dx - Math.round(v * 0.3) + u, ny + 4 + v, v > len - 3 ? sc[3] : sc[u === 4 ? 0 : u === 0 ? 3 : t]);   // 자락 두 갈래 · 끝단
    o.ell(hx - 14, ny + 4, 3.4, 3.2, sc);
    HATS[kind](o, hx, hy + 7);
  };
}

/** 주인공 시트 한 장. dress(out, 칸 번호, 왼쪽 x) */
export async function heroFigure(path, { cols = 1, cell, face = true, dress = null, colours = 48, k = 1 }) {
  const src = await raw(path), [cw, ch] = cell, o = dominant(src, cols, 1, cw, ch);
  o.vivid(1.12, 1.05); await limit(o, colours); despeckle(o); shade(o, cw, ch, k);
  const n = face ? eyes(o, src, cols, cw, ch) : 0;
  if (dress) for (let c = 0; c < cols; c += 1) dress(o, c, c * cw);
  o.outline(INK, cw, ch);
  return { out: o, eyes: n };
}
/** 동료 · 탈것처럼 무늬가 잔 본 그림 — 잔무늬를 먼저 거르고(가운데값) 어두운 옷을 밝힌 뒤 같은 손질. 얼굴은 본 그림 눈을 살린다 */
export async function fineFigure(path, { cols, rows, cell, colours = 40, median = 5, lift = 1 }) {
  const { data, info } = await sharp(path).ensureAlpha().median(median).raw().toBuffer({ resolveWithObject: true }), sharpSrc = await raw(path), [cw, ch] = cell;
  for (let i = 0; i < data.length; i += 4) data[i + 3] = sharpSrc.d[i + 3];
  const o = dominant({ d: data, w: info.width, h: info.height }, cols, rows, cw, ch), face = dominant(sharpSrc, cols, rows, cw, ch);
  // 얼굴(칸마다 위쪽 절반) 의 검정 · 흰색은 거르지 않은 쪽에서 — 눈이 무뎌지지 않게
  for (let r = 0; r < rows; r += 1) for (let c = 0; c < cols; c += 1) {
    let top = ch, low = 0; for (let y = 0; y < ch; y += 1) for (let x = 0; x < cw; x += 1) if (o.op(c * cw + x, r * ch + y)) { top = Math.min(top, y); low = y; }
    for (let y = top; y < top + (low - top) * 0.56; y += 1) for (let x = 0; x < cw; x += 1) { const q = at(face, c * cw + x, r * ch + y); if (q && (lum(q) < 45 || lum(q) > 225)) o.px(c * cw + x, r * ch + y, q); }
    for (let y = Math.round(top + (low - top) * 0.5); y <= low; y += 1) for (let x = 0; x < cw; x += 1) { const q = at(o, c * cw + x, r * ch + y); if (!q) continue; const l = lum(q); if (l < 24 || l > 150) continue; const g = 1 + lift * 0.95 * (1 - l / 150); const m = (q[0] + q[1] + q[2]) / 3; o.px(c * cw + x, r * ch + y, q.map((v) => Math.max(0, Math.min(255, (m + (v - m) * 1.25) * g + 14 * lift)))); }
  }
  o.vivid(1.16, 1.06); await limit(o, colours); despeckle(o); shade(o, cw, ch, 0.8); o.outline(INK, cw, ch);
  return o;
}
