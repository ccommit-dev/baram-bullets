// 도트 그리기 도구 — 낮은 해상도 캔버스에 한 점씩. 빛은 왼쪽 위에서, 면은 색 계단(ramp: 어두운 → 밝은)으로 끊는다
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import sharp from "sharp";

export const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const INK = hex("#1d1426");
/** 되풀이해도 같은 난수 */
export function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/** 부드러운 값 잡음 0~1 */
export function noise2(seed) {
  const h = (x, y) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed, 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const f = (t) => t * t * (3 - 2 * t);
  return (x, y) => { const x0 = Math.floor(x), y0 = Math.floor(y), u = f(x - x0), v = f(y - y0); return (h(x0, y0) * (1 - u) + h(x0 + 1, y0) * u) * (1 - v) + (h(x0, y0 + 1) * (1 - u) + h(x0 + 1, y0 + 1) * u) * v; };
}

export class Dots {
  constructor(w, h) { this.w = w; this.h = h; this.d = Buffer.alloc(w * h * 4); }
  px(x, y, c, a = 255) { x = Math.round(x); y = Math.round(y); if (!c || x < 0 || y < 0 || x >= this.w || y >= this.h) return; const i = (y * this.w + x) * 4; this.d[i] = c[0]; this.d[i + 1] = c[1]; this.d[i + 2] = c[2]; this.d[i + 3] = a; }
  op(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h && this.d[(y * this.w + x) * 4 + 3] >= 128; }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) this.px(x + i, y + j, c); }
  line(x0, y0, x1, y1, c, t = 1) { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let k = 0; k <= n; k += 1) { const x = x0 + ((x1 - x0) * k) / n, y = y0 + ((y1 - y0) * k) / n; if (t <= 1) this.px(x, y, c); else this.rect(Math.round(x - t / 2), Math.round(y - t / 2), t, t, c); } }
  /** 글자 그림: 한 글자 = 한 점. 빈칸 · 점은 투명 */
  map(rows, x, y, pal) { rows.forEach((r, j) => [...r].forEach((ch, i) => { if (pal[ch]) this.px(x + i, y + j, pal[ch]); })); }
  /** 공 · 타원 — 빛 방향으로 계단 음영, 가장자리 한 점은 가장 어두운 색(부위가 서로 떨어져 보이게) */
  ell(cx, cy, rx, ry, ramp, { edge = true, flat = false } = {}) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y += 1) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x += 1) {
      const u = (x - cx) / rx, v = (y - cy) / ry, r = u * u + v * v;
      if (r > 0.995) continue;   // 반지름이 정수면 네 끝에 점이 하나씩 튀어나온다
      const out = edge && (((x + 1 - cx) / rx) ** 2 + v * v > 0.995 || ((x - 1 - cx) / rx) ** 2 + v * v > 0.995 || u * u + ((y + 1 - cy) / ry) ** 2 > 0.995 || u * u + ((y - 1 - cy) / ry) ** 2 > 0.995);
      const lit = flat ? 0.6 : -u * 0.42 - v * 0.62 + Math.sqrt(1 - r) * 0.5;
      const k = out ? 0 : Math.max(1, Math.min(ramp.length - 1, 1 + Math.floor((lit + 0.45) * (ramp.length - 1) * 0.72)));
      this.px(x, y, ramp[k]);
    }
  }
  /** 다각형 — 위쪽 · 왼쪽이 밝다 */
  poly(pts, ramp, { edge = true, tone = null } = {}) {
    const ys = pts.map((p) => p[1]), xs = pts.map((p) => p[0]), y0 = Math.floor(Math.min(...ys)), y1 = Math.ceil(Math.max(...ys)), x0 = Math.floor(Math.min(...xs)), x1 = Math.ceil(Math.max(...xs));
    const inside = (x, y) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i, i += 1) { const [ax, ay] = pts[i], [bx, by] = pts[j]; if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) c = !c; } return c; };
    for (let y = y0; y <= y1; y += 1) for (let x = x0; x <= x1; x += 1) {
      if (!inside(x + 0.01, y + 0.01)) continue;
      const out = edge && (!inside(x + 1.01, y + 0.01) || !inside(x - 0.99, y + 0.01) || !inside(x + 0.01, y + 1.01) || !inside(x + 0.01, y - 0.99));
      const lit = 1 - ((y - y0) / Math.max(1, y1 - y0)) * 0.6 - ((x - x0) / Math.max(1, x1 - x0)) * 0.4;
      this.px(x, y, ramp[out ? 0 : tone ?? Math.max(1, Math.min(ramp.length - 1, 1 + Math.floor(lit * (ramp.length - 1))))]);
    }
  }
  /** 바깥 외곽선 한 점. 칸(cw × ch)을 넘지 않는다 */
  outline(c = INK, cw = this.w, ch = this.h) {
    const s = Buffer.from(this.d), op = (x, y) => s[(y * this.w + x) * 4 + 3] >= 128;
    for (let y = 0; y < this.h; y += 1) for (let x = 0; x < this.w; x += 1) {
      if (op(x, y)) continue;
      const cx = x % cw, cy = y % ch;
      if ((cx > 0 && op(x - 1, y)) || (cx < cw - 1 && op(x + 1, y)) || (cy > 0 && op(x, y - 1)) || (cy < ch - 1 && op(x, y + 1))) this.px(x, y, c);
    }
  }
  blit(o, x, y, flip = false) { for (let j = 0; j < o.h; j += 1) for (let i = 0; i < o.w; i += 1) { const k = (j * o.w + i) * 4; if (o.d[k + 3]) this.px(x + (flip ? o.w - 1 - i : i), y + j, [o.d[k], o.d[k + 1], o.d[k + 2]], o.d[k + 3]); } }
  /** 밝고 선명하게 — 채도 · 밝기를 올린다(어두운 외곽선은 그대로) */
  vivid(sat = 1.2, val = 1.06) { for (let i = 0; i < this.d.length; i += 4) { if (!this.d[i + 3]) continue; const r = this.d[i], g = this.d[i + 1], b = this.d[i + 2], m = Math.max(r, g, b); if (m < 60) continue; const l = r * 0.3 + g * 0.59 + b * 0.11; for (let k = 0; k < 3; k += 1) this.d[i + k] = Math.max(0, Math.min(255, Math.round((l + (this.d[i + k] - l) * sat) * val))); } return this; }
  bbox() { let x0 = this.w, y0 = this.h, x1 = -1, y1 = -1; for (let y = 0; y < this.h; y += 1) for (let x = 0; x < this.w; x += 1) if (this.op(x, y)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return { x0, y0, x1, y1 }; }
  async save(path) { mkdirSync(dirname(path), { recursive: true }); await sharp(this.d, { raw: { width: this.w, height: this.h, channels: 4 } }).webp({ lossless: true, effort: 6 }).toFile(path); }
}
/** 색 계단 — 어두운 → 밝은 */
export const ramp = (...hs) => hs.map(hex);
export const HK = 2;
/** 좌표만 두 배로 옮겨 주는 붓 — 속 캔버스(o)에 매끈하게 그린다 */
export function fine(w, h) {
  const k = HK, o = new Dots(w * k, h * k), m = (v) => v * k + (k - 1) / 2;
  return { o, fx: [], get d() { return o.d; },
    px: (x, y, c, a) => { const X = Math.round(x) * k, Y = Math.round(y) * k; for (let v = 0; v < k; v += 1) for (let u = 0; u < k; u += 1) o.px(X + u, Y + v, c, a); },
    rect: (x, y, w2, h2, c) => o.rect(Math.round(x) * k, Math.round(y) * k, Math.round(w2 * k), Math.round(h2 * k), c),
    ell: (x, y, rx, ry, r, q) => o.ell(m(x), m(y), (rx + 0.1) * k, (ry + 0.1) * k, r, q),
    poly: (pts, r, q) => o.poly(pts.map(([x, y]) => [m(x), m(y)]), r, q),
    line: (x0, y0, x1, y1, c, t = 1) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * k * 1.5) + 1, q = (t * k) / 2; for (let i = 0; i <= n; i += 1) { const X = m(x0 + ((x1 - x0) * i) / n), Y = m(y0 + ((y1 - y0) * i) / n); for (let v = -Math.ceil(q); v <= q; v += 1) for (let u = -Math.ceil(q); u <= q; u += 1) if (u * u + v * v <= q * q + 0.3) o.px(X + u, Y + v, c); } },
    outline: () => o.outline() };
}
