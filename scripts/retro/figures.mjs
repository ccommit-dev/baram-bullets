// 우리 캐릭터 시트 → 도트. 평균으로 줄이면 얼굴이 뭉개지므로 점마다 '가장 많은 색'을 고르고, 눈은 원본에서 눈동자를 찾아 점 크기에 맞춰 새로 찍는다.
import sharp from "sharp";
import { Dots, INK, hex, ramp } from "./dots.mjs";

async function raw(path) { const { data, info } = await sharp(path).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { d: data, w: info.width, h: info.height }; }

/** 점 하나 = 원본 네모 안에서 가장 많은 색(검은 선은 절반을 넘을 때만) */
function dominant(src, cols, rows, cw, ch) {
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
function pupils(src, X0, Y0, W, H) {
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

/** 동료 눈 — 눈동자만 새까맣고(외곽선 · 코는 갈색) 왼쪽에 흰자가 붙어 있다. 앞눈(왼쪽), 먼눈 순서 */
function allyEyes(src, X0, Y0, W, H) {
  const px = (x, y) => ((Y0 + y) * src.w + X0 + x) * 4, seen = new Uint8Array(W * H), found = [];
  const black = (x, y) => { const i = px(x, y); return src.d[i + 3] > 200 && src.d[i] < 30 && src.d[i + 1] < 26 && src.d[i + 2] < 26; };
  const white = (x, y) => { if (x < 0 || y < 0 || x >= W || y >= H) return 0; const i = px(x, y); return src.d[i + 3] > 200 && src.d[i] > 200 && src.d[i + 1] > 200 && src.d[i + 2] > 195 ? 1 : 0; };
  for (let y = 0; y < Math.round(H * 0.8); y += 1) for (let x = 0; x < W; x += 1) {
    if (seen[y * W + x] || !black(x, y)) continue;
    const st = [[x, y]]; seen[y * W + x] = 1; let a = x, b = x, c = y, d = y, n = 0;
    while (st.length) { const [u, v] = st.pop(); n += 1; a = Math.min(a, u); b = Math.max(b, u); c = Math.min(c, v); d = Math.max(d, v); for (const [q, t] of [[u + 1, v], [u - 1, v], [u, v + 1], [u, v - 1]]) if (q >= 0 && t >= 0 && q < W && t < H && !seen[t * W + q] && black(q, t)) { seen[t * W + q] = 1; st.push([q, t]); } }
    const w = b - a + 1, h = d - c + 1; if (h < 9 || h > 30 || w < 5 || w > 28 || n < w * h * 0.45) continue;
    let left = 0; for (let v = c; v <= d; v += 1) { let hit = 0; for (let u = a - 7; u <= a + 3; u += 1) hit |= white(u, v); left += hit; }
    if (left > h * 0.55) found.push({ x: (a + b) / 2, y: (c + d) / 2, w, h, n });
  }
  found.sort((p, q) => q.n - p.n);
  const one = found[0]; if (!one) return [];
  const two = found.find((q) => q !== one && Math.abs(q.y - one.y) < 16 && Math.abs(q.x - one.x) > 16 && Math.abs(q.x - one.x) < 62);
  return two ? [one, two].sort((p, q) => p.x - q.x) : [one];
}

const WHITE = hex("#fffdf4");
let noses = 0;
export const noseCount = () => noses;
function stampAlly(out, src, cols, rows, cw, ch, panda = false) {
  const CW = src.w / cols, CH = src.h / rows; let n = 0;
  for (let r = 0; r < rows; r += 1) for (let c = 0; c < cols; c += 1) {
    const list = allyEyes(src, Math.round(c * CW), Math.round(r * CH), Math.floor(CW) - 1, Math.floor(CH) - 1);
    const f = list[0];
    if (f) {
      const X0 = Math.round(c * CW), Y0 = Math.round(r * CH); let best = null;   // 코: 앞눈 오른쪽 아래에서 어둡거나 분홍인 점들의 가운데
      let sx = 0, sy = 0, n2 = 0, R = 0, G = 0, B = 0;
      for (let v = 6; v <= 19; v += 1) for (let u = 10; u <= 30; u += 1) { const i = ((Y0 + Math.round(f.y) + v) * src.w + X0 + Math.round(f.x) + u) * 4, R1 = src.d[i], G1 = src.d[i + 1], B1 = src.d[i + 2]; if (src.d[i + 3] < 200) continue; if ((R1 + G1 + B1 < 190 && R1 > 32) || (R1 > 185 && R1 - G1 > 70 && B1 > 110)) { sx += u; sy += v; n2 += 1; R += R1; G += G1; B += B1; } }
      if (n2 > 18 && n2 < 190) best = { x: f.x + sx / n2, y: f.y + sy / n2, c: [R / n2, G / n2, B / n2] };
      // 코 색을 못 찾은 칸 — 두 눈이 다 보이면(얼굴이 이쪽을 향하면) 머리 뼈대가 같으니 앞눈에서 정해진 자리에
      else if (list.length === 2) best = { x: f.x + 20, y: f.y + 12, c: hex("#4a2c2a") };
      if (best) {
        const x = c * cw + Math.floor((best.x * cw) / CW), y = r * ch + Math.floor((best.y * ch) / CH), put = (u, v, col) => { if (out.op(x + u, y + v)) out.px(x + u, y + v, col); };
        put(0, 0, best.c); put(1, 0, best.c); put(0, 2, hex("#5a2f2a")); put(1, 2, hex("#5a2f2a")); put(-1, 1, hex("#5a2f2a")); noses += 1;
      }
    }
    list.forEach((e, k) => {
      const x = c * cw + Math.floor((e.x * cw) / CW), y = r * ch + Math.floor((e.y * ch) / CH), put = (u, v, col) => { if (out.op(x + u, y + v)) out.px(x + u, y + v, col); };
      if (panda) {   // 눈 둘레가 검은 무늬라 흰자 고리 대신 무늬를 먼저 깔고 흰자 · 눈동자를 얹는다
        const lo = k === 0 ? -3 : -1; for (let v = -2; v <= 2; v += 1) for (let u = lo; u <= 1; u += 1) if (!(Math.abs(v) === 2 && (u === lo || u === 1))) put(u, v, hex("#3a2a2c"));
        if (k === 0) { for (const v of [-1, 0, 1]) { put(-2, v, WHITE); put(-1, v, WHITE); put(0, v, INK); } put(-1, 0, INK); put(-1, 1, INK); } else { put(0, -1, WHITE); put(0, 0, INK); for (const v of [-1, 0, 1]) put(-2, v, WHITE); }
      } else if (k === 0) { for (const [u, v] of [[-1, -2], [0, -2], [-2, -1], [-2, 0], [-2, 1], [1, -1], [1, 0], [1, 1], [-1, 2], [0, 2]]) put(u, v, WHITE); for (let v = -1; v <= 1; v += 1) { put(-1, v, INK); put(0, v, INK); } put(-1, -1, WHITE); }
      else { for (let v = -1; v <= 1; v += 1) { put(-1, v, WHITE); put(0, v, INK); } }
      n += 1;
    });
  }
  return n;
}
const NOSE = hex("#5a2742");
function stampEyes(out, src, cols, rows, cw, ch, muzzle) {
  const CW = src.w / cols, CH = src.h / rows; let n = 0;
  for (let r = 0; r < rows; r += 1) for (let c = 0; c < cols; c += 1) {
    const X0 = Math.round(c * CW), Y0 = Math.round(r * CH), list = pupils(src, X0, Y0, Math.floor(CW) - 1, Math.floor(CH) - 1);
    const px = list.map((e) => ({ x: c * cw + Math.round((e.x * cw) / CW - 0.5), y: r * ch + Math.round((e.y * ch) / CH - 0.5), w: Math.max(2, Math.round((e.w * cw) / CW)), h: Math.max(3, Math.round((e.h * ch) / CH)) })).sort((a, b) => a.x - b.x);
    if (px.length === 2 && px[1].x - px[0].x < px[0].w + 2) px[1].x = px[0].x + px[0].w + 2;   // 두 눈 사이 흰 점을 지킨다
    // 코 · 입 · 앞니 — 얼굴 비례가 칸마다 같아 두 눈 가운데에서 정해진 자리. 몸 점 위에만 찍는다
    if (px.length === 2 && muzzle) {
      const mx = Math.round((px[0].x + px[1].x) / 2 + 1), my = Math.round((px[0].y + px[1].y) / 2), put = (x, y, col) => { if (out.op(mx + x, my + y)) out.px(mx + x, my + y, col); };
      for (let x = -3; x <= 3; x += 1) for (let y = 5; y <= 7; y += 1) put(x, y, hex(y === 7 && Math.abs(x) === 3 ? "#e9cfa4" : "#fff3d6"));
      for (let x = -2; x <= 2; x += 1) put(x, 3, NOSE); for (let x = -1; x <= 1; x += 1) put(x, 4, NOSE); put(-1, 3, hex("#a56a86"));
      put(0, 5, NOSE); put(0, 6, NOSE); for (const x of [-3, -2, 2, 3]) put(x, x === -3 || x === 3 ? 6 : 7, NOSE);
      for (let y = 7; y <= 9; y += 1) { put(-1, y, WHITE); put(0, y, y === 9 ? hex("#d8d2c4") : WHITE); put(1, y, WHITE); } put(0, 8, hex("#d8d2c4")); for (const x of [-1, 0, 1]) put(x, 10, INK);
    }
    for (const e of px) {
      const x0 = e.x - Math.floor((e.w - 1) / 2), y0 = e.y - Math.floor(e.h / 2);
      for (let y = -1; y <= e.h; y += 1) for (let x = -1; x <= e.w; x += 1) if (!((y === -1 || y === e.h) && (x === -1 || x === e.w)) && out.op(x0 + x, y0 + y)) out.px(x0 + x, y0 + y, WHITE);
      for (let y = 0; y < e.h; y += 1) for (let x = 0; x < e.w; x += 1) out.px(x0 + x, y0 + y, INK);
      out.px(x0, y0, WHITE); n += 1;
    }
  }
  return n;
}

async function limit(out, colours) {
  const png = await sharp(out.d, { raw: { width: out.w, height: out.h, channels: 4 } }).png({ palette: true, colours, dither: 0, effort: 10 }).toBuffer();
  out.d = Buffer.from(await sharp(png).ensureAlpha().raw().toBuffer());
  for (let i = 3; i < out.d.length; i += 4) out.d[i] = out.d[i] >= 128 ? 255 : 0;
}

/** 펫 · 황금사자 — 푸르스름한 흰자 덩이를 찾아 또렷한 흰자 · 눈동자로 다시 찍고, 두 눈 사이 아래에 입을 둔다. 흰자가 안 보이는 종은 건너뛴다 */
function stampCritter(out, src, cols, rows, cw, ch) {
  const CW = src.w / cols, CH = src.h / rows; let n = 0;
  for (let r = 0; r < rows; r += 1) for (let c = 0; c < cols; c += 1) {
    const W = Math.floor(CW), H = Math.floor(CH), X0 = Math.round(c * CW), Y0 = Math.round(r * CH), seen = new Uint8Array(W * H), list = [];
    const eye = (x, y) => { const i = ((Y0 + y) * src.w + X0 + x) * 4, R = src.d[i], G = src.d[i + 1], B = src.d[i + 2]; return src.d[i + 3] > 200 && R > 135 && R < 205 && Math.abs(R - G) < 12 && B - R > 8 && B - R < 48; };
    for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
      if (seen[y * W + x] || !eye(x, y)) continue;
      const st = [[x, y]]; seen[y * W + x] = 1; let a = x, b = x, f = y, d = y, m = 0;
      while (st.length) { const [u, v] = st.pop(); m += 1; a = Math.min(a, u); b = Math.max(b, u); f = Math.min(f, v); d = Math.max(d, v); for (const [q, t] of [[u + 1, v], [u - 1, v], [u, v + 1], [u, v - 1]]) if (q >= 0 && t >= 0 && q < W && t < H && !seen[t * W + q] && eye(q, t)) { seen[t * W + q] = 1; st.push([q, t]); } }
      const w = b - a + 1, h = d - f + 1; if (w > 13 && h > 18 && w < 80 && h < 80 && w / h < 1.5 && m > w * h * 0.5) list.push({ x: (a + b) / 2, y: (f + d) / 2, m });
    }
    list.sort((u, v) => v.m - u.m);
    const pts = list.slice(0, 3).map((e) => [c * cw + Math.round((e.x * cw) / CW), r * ch + Math.round((e.y * ch) / CH)]);
    for (const [x, y] of pts) { for (let v = -2; v <= 2; v += 1) for (let u = -2; u <= 2; u += 1) if (!(Math.abs(u) === 2 && Math.abs(v) === 2) && out.op(x + u, y + v)) out.px(x + u, y + v, WHITE); for (const [u, v] of [[-1, 0], [0, 0], [-1, 1], [0, 1], [0, -1]]) out.px(x + u, y + v, INK); n += 1; }
  }
  return n;
}
/** 탈것 — 머리는 왼쪽 위 끝. 눈 한 점과 콧구멍 */
function stampMount(out, cols, rows, cw, ch) {
  let n = 0;
  for (let r = 0; r < rows; r += 1) for (let c = 0; c < cols; c += 1) {
    let top = ch, low = -1; for (let y = 0; y < ch; y += 1) for (let x = 0; x < cw; x += 1) if (out.op(c * cw + x, r * ch + y)) { top = Math.min(top, y); low = Math.max(low, y); }
    if (low < 0) continue;
    let hx = cw, hy = 0; for (let y = top; y < top + (low - top) * 0.45; y += 1) for (let x = 0; x < cw; x += 1) if (out.op(c * cw + x, r * ch + y) && x < hx) { hx = x; hy = y; }
    if (hx > cw - 8) continue;
    const X = c * cw + hx, Y = r * ch + hy; if (out.op(X + 4, Y - 1)) { out.px(X + 4, Y - 1, INK); n += 1; } if (out.op(X + 1, Y)) out.px(X + 1, Y, hex("#4a2c2a"));
  }
  return n;
}

/** cell = 도트 칸 크기 [가로, 세로]. dress(out, 칸 번호, 왼쪽 x) 로 옷을 덧그린다 */
export async function figure(path, { cols = 1, rows = 1, cell, colours = 28, eyes = true, outline = true, dress = null, muzzle = false }) {
  const src = await raw(path), [cw, ch] = cell, out = dominant(src, cols, rows, cw, ch);
  out.vivid(1.16, 1.06);
  await limit(out, colours);
  const n = eyes === "critter" ? stampCritter(out, src, cols, rows, cw, ch) : eyes === "mount" ? stampMount(out, cols, rows, cw, ch) : eyes === "ally" || eyes === "panda" ? stampAlly(out, src, cols, rows, cw, ch, eyes === "panda") : eyes ? stampEyes(out, src, cols, rows, cw, ch, muzzle) : 0;
  if (dress) for (let c = 0; c < cols; c += 1) dress(out, c, c * cw);
  if (outline) out.outline(INK, cw, ch);
  return { out, eyes: n };
}

// ── 직업 네 가지 — 무기마다 모자와 목도리가 다르다(기본 주인공만. 구매 외형은 제 옷 그대로) ──
const C = { r: ramp("#6e231f", "#b23a35", "#dd6455", "#f39a82"), g: ramp("#2d5a33", "#457d3f", "#6ba552", "#a5d07a"), s: ramp("#79551f", "#b98a38", "#dcb355", "#f6dc90"), w: ramp("#3f281d", "#6b4630", "#976b45", "#c19561"), b: ramp("#25426b", "#3b6795", "#5e93bd", "#9cc9e0"), y: ramp("#a05a2a", "#e79a38", "#ffce5e", "#fff4bd"), m: ramp("#3d326a", "#5f5494", "#8a7fbe", "#bfb6e6") };
const pal = { k: INK, a: C.g[1], A: C.g[2], l: C.g[3], d: C.g[0], s: C.s[1], S: C.s[2], t: C.s[3], q: C.s[0], w: C.w[1], W: C.w[2], x: C.w[3], v: C.w[0], y: C.y[1], Y: C.y[2], z: C.y[3], m: C.m[1], M: C.m[2], n: C.m[3], o: C.m[0] };
export const JOBS = {
  // 둑지기 — 갈대 머리띠에 버들잎 둘
  sword: { name: "둑지기", scarf: C.r, hat: ["......ll............", "..ll..lAa...........", ".lAAa.aAAa..........", "..aAAa.aAa..........", "...aAAaaad..........", "..tSSttSSttSSttSSt..", ".sSqsSSqsSSqsSSqsSs.", "..qqqqqqqqqqqqqqqq.."] },
  // 장대꾼 — 통나무를 얇게 켠 둥근 모자
  spear: { name: "장대꾼", scarf: C.b, hat: ["....xxxxxxxxxxxx....", "..xxWWxxxxxxxxWWxx..", "..xWxxWWWWWWWWxxWx..", "..WxxWxxxxxxxxWxxW..", "..wWWWWWWWWWWWWWWw..", "..wWvWWwWWvWWwWWvw..", ".wwvwwwwvwwwwvwwwww.", "vvvvvvvvvvvvvvvvvvvv"] },
  // 솔매 — 솔방울 두건에 솔잎 깃
  bow: { name: "솔매", scarf: C.g, hat: ["..a.A.a.............", "..aAAA....xx........", "...aAa..xxWWxx......", "....a.xxWWxxWWxx....", "...dWWxxWWxxWWxxW...", "..wWvvWWvvWWvvWWvw..", ".wvWWvvWWvvWWvvWWvw.", ".vwwvvwwvvwwvvwwvvv."] },
  // 안개등지기 — 등불을 얹은 보랏빛 고깔
  staff: { name: "안개등지기", scarf: C.m, hat: [".........vv.........", "........vYYv........", "........YzzY........", "........yYYy........", ".......vvvvvv.......", ".....nMMMMMMMMm.....", "...nnMMMMMMMMMMmm...", ".oommmmmmmmmmmmmmoo."] },
};
/** 머리 앵커(칸 %)에 모자, 목 자리에 목도리 */
export function dressJob(kind, anchors, cw, ch, baseW) {
  const job = JOBS[kind];
  return (out, i, x0) => {
    const a = anchors[Math.min(i, anchors.length - 1)].head, hx = x0 + (cw - baseW) / 2 + (a.x / 100) * baseW, hy = (a.y / 100) * ch, n = Math.round(ch * 0.265), lift = Math.round(ch * 0.045);
    // 목도리 — 몸 점 위에만
    const ny = Math.round(hy + n); for (let y = 0; y < 3; y += 1) for (let x = -10; x <= 8; x += 1) { const px = Math.round(hx + x), py = ny + y + (Math.abs(x + 1) < 6 ? 1 : 0); if (out.op(px, py)) out.px(px, py, job.scarf[y === 2 ? 0 : x < -3 ? 3 : y === 0 ? 2 : 1]); }
    for (let y = 0; y < 5; y += 1) for (let x = 0; x < 3; x += 1) out.px(hx - 9 + x - Math.floor(y / 2), ny + 3 + y, job.scarf[x === 2 ? 0 : 2 - (y % 2)]);
    out.map(job.hat, Math.round(hx - 10), Math.round(hy + lift - job.hat.length + 2), pal);
  };
}
export { raw };
