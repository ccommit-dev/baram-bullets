// 우리 캐릭터 시트 → 도트. 평균으로 줄이면 얼굴이 뭉개지므로 점마다 '가장 많은 색'을 고른다. 눈동자 자리는 본 그림에서 찾는다(얼굴 손질은 hero.mjs)
import sharp from "sharp";
import { Dots, INK } from "./dots.mjs";

async function raw(path) { const { data, info } = await sharp(path).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { d: data, w: info.width, h: info.height }; }

/** 점 하나 = 원본 네모 안에서 가장 많은 색(검은 선은 절반을 넘을 때만) */
export function dominant(src, cols, rows, cw, ch) {
  const out = new Dots(cols * cw, rows * ch), bins = new Map();
  for (let y = 0; y < out.h; y += 1) for (let x = 0; x < out.w; x += 1) {
    const x0 = Math.floor((x * src.w) / out.w), x1 = Math.max(x0 + 1, Math.floor(((x + 1) * src.w) / out.w)), y0 = Math.floor((y * src.h) / out.h), y1 = Math.max(y0 + 1, Math.floor(((y + 1) * src.h) / out.h));
    bins.clear(); let op = 0, dark = 0;
    for (let v = y0; v < y1; v += 1) for (let u = x0; u < x1; u += 1) {
      const i = (v * src.w + u) * 4; if (src.d[i + 3] < 128) continue; op += 1;
      const r = src.d[i], g = src.d[i + 1], b = src.d[i + 2], isDark = r + g + b < 170; if (isDark) dark += 1;
      const k = isDark ? -1 : ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5), e = bins.get(k); if (e) { e[0] += r; e[1] += g; e[2] += b; e[3] += 1; } else bins.set(k, [r, g, b, 1]);
    }
    const all = (x1 - x0) * (y1 - y0); if (op < all * 0.5) continue;
    let best = null; for (const [k, e] of bins) { if (k === -1 && dark < op * 0.5) continue; if (!best || e[3] > best[3]) best = e; }
    if (!best) best = bins.get(-1);
    out.px(x, y, [best[0] / best[3], best[1] / best[3], best[2] / best[3]]);
  }
  return out;
}

/** 칸마다 눈동자 — 얇은 외곽선을 깎아 낸 뒤 남는 동그란 검은 덩이 중 바로 곁에 흰자가 있는 것. [{x, y, w, h}] 원본 픽셀 */
export function pupils(src, X0, Y0, W, H) {
  const at = (x, y) => ((Y0 + y) * src.w + X0 + x) * 4, e = Math.max(2, Math.round(H / 150)), min = H * 0.012, max = H * 0.1;
  const D = new Uint8Array(W * H), Wt = new Uint8Array(W * H), E = new Uint8Array(W * H);
  for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) { const i = at(x, y), r = src.d[i], g = src.d[i + 1], b = src.d[i + 2]; if (src.d[i + 3] < 200) continue; if (r < 62 && g < 56 && b < 60) D[y * W + x] = 1; else if (r > 214 && g > 210 && b > 196) Wt[y * W + x] = 1; }
  for (let y = e; y < H - e; y += 1) for (let x = e; x < W - e; x += 1) { let ok = 1; for (let v = -e; v <= e && ok; v += 1) for (let u = -e; u <= e; u += 1) if (!D[(y + v) * W + x + u]) { ok = 0; break; } E[y * W + x] = ok; }
  const found = [];
  for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
    if (E[y * W + x] !== 1) continue;
    const st = [[x, y]]; E[y * W + x] = 2; let a = x, b = x, c = y, d = y, n = 0;
    while (st.length) { const [u, v] = st.pop(); n += 1; a = Math.min(a, u); b = Math.max(b, u); c = Math.min(c, v); d = Math.max(d, v); for (const [q, t] of [[u + 1, v], [u - 1, v], [u, v + 1], [u, v - 1]]) if (q >= 0 && t >= 0 && q < W && t < H && E[t * W + q] === 1) { E[t * W + q] = 2; st.push([q, t]); } }
    const w = b - a + 1 + 2 * e, h = d - c + 1 + 2 * e; if (w < min || h < min || w > max || h > max * 1.4 || w / h > 1.7 || h / w > 2.6) continue;
    const m = Math.round(Math.max(w, h) * 0.55); let white = 0, all = 0;
    for (let v = c - e - m; v <= d + e + m; v += 1) for (let u = a - e - m; u <= b + e + m; u += 1) if (u >= 0 && v >= 0 && u < W && v < H) { all += 1; white += Wt[v * W + u]; }
    if (white > all * 0.13) found.push({ x: (a + b) / 2, y: (c + d) / 2, w, h, s: white / all });
  }
  // 가장 흰 덩이를 첫 눈으로, 둘째는 비슷한 높이 · 크기만(무기 · 단추를 눈으로 보지 않게)
  found.sort((p, q) => q.s * Math.min(q.w, q.h) - p.s * Math.min(p.w, p.h));
  const one = found[0]; if (!one) return [];
  const two = found.slice(1).find((q) => Math.abs(q.y - one.y) < one.h * 0.9 && Math.abs(q.x - one.x) < one.w * 5 && q.h > one.h * 0.45);
  return two ? [one, two] : [one];
}

export async function limit(out, colours) {
  const png = await sharp(out.d, { raw: { width: out.w, height: out.h, channels: 4 } }).png({ palette: true, colours, dither: 0, effort: 10 }).toBuffer();
  out.d = Buffer.from(await sharp(png).ensureAlpha().raw().toBuffer());
  for (let i = 3; i < out.d.length; i += 4) out.d[i] = out.d[i] >= 128 ? 255 : 0;
}

/** 손질 없이 줄이기만 — 얼굴이 없는 그림(장비 조각)과 고해상도 대장. cell = 도트 칸 크기 [가로, 세로] */
export async function figure(path, { cols = 1, rows = 1, cell, colours = 28, outline = true }) {
  const src = await raw(path), [cw, ch] = cell, out = dominant(src, cols, rows, cw, ch);
  out.vivid(1.16, 1.06); await limit(out, colours); if (outline) out.outline(INK, cw, ch);
  return { out };
}
// ── 직업 네 가지 — 무기마다 이름과 옷이 다르다(모자 · 목도리 그림은 hero.mjs) ──
export const JOBS = { sword: { name: "둑지기" }, spear: { name: "장대꾼" }, bow: { name: "솔매" }, staff: { name: "안개등지기" } };
export { raw };
