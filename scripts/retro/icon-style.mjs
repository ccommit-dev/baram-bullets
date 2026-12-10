// 아이콘 그림 문법 하나로 (2026-12-10 사용자 "모두진행" — 동료 · 유물 리소스를 한 결로).
//   받은 도트와 우리 그림이 섞여도 같은 규칙을 거치면 같은 결이 된다. 순서가 중요하다:
//   알파 끊기 → 공용 팔레트(가까운 색, 디더 없음) → 외곽선 1점 정리 → 오른쪽 아래 그림자 1점.
//   팔레트: Resurrect 64 (Kerrie Lake, lospec.com/palette-list/resurrect-64) + 잉크 1색.
//   잉크 (25,14,14) 는 Classic Hero 동료 시트의 외곽선 색 — 유물 외곽선을 동료와 같은 색으로 맞춘다.

/** Resurrect 64 — 64색 */
const R64 = "2e222f 3e3546 625565 966c6c ab947a 694f62 7f708a 9babb2 c7dcd0 ffffff 6e2727 b33831 ea4f36 f57d4a ae2334 e83b3b fb6b1d f79617 f9c22b 7a3045 9e4539 cd683d e6904e fbb954 4c3e24 676633 a2a947 d5e04b fbff86 165a4c 239063 1ebc73 91db69 cddf6c 313638 374e4a 547e64 92a984 b2ba90 0b5e65 0b8a8f 0eaf9b 30e1b9 8ff8e2 323353 484a77 4d65b4 4d9be6 8fd3ff 45293f 6b3e75 905ea9 a884f3 eaaded 753c54 a24b6f cf657f ed8099 831c5d c32454 f04f78 f68181 fca790 fdcbb0";
export const INK = [25, 14, 14];
export const PALETTE = [...R64.split(" ").map((h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))), INK];
/** 그림자 — 잉크를 반쯤 비친다(외곽선은 두르지 않는다) */
const SHADOW_A = 110;

// 색 거리는 OKLab — RGB 거리로 고르면 어두운 색끼리 엉뚱하게 붙는다
const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
function oklab([r, g, b]) {
  const R = lin(r), G = lin(g), B = lin(b);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B), m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B), s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
const PAL_LAB = PALETTE.map(oklab);
const cache = new Map();
/** 가장 가까운 팔레트 색 */
export function nearest(r, g, b) {
  const k = (r << 16) | (g << 8) | b;
  let hit = cache.get(k);
  if (hit) return hit;
  const [L, A, B] = oklab([r, g, b]);
  let best = 0, bd = Infinity;
  for (let i = 0; i < PAL_LAB.length; i += 1) { const p = PAL_LAB[i], d = (p[0] - L) ** 2 + (p[1] - A) ** 2 + (p[2] - B) ** 2; if (d < bd) { bd = d; best = i; } }
  hit = PALETTE[best];
  cache.set(k, hit);
  return hit;
}
const luma = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;
/** 외곽선으로 볼 만큼 어두운 색 */
const DARK = 70;

/**
 * 그림 문법 맞추기 — raw RGBA(w × h)를 제자리에서 바꾼다. 그림이 가장자리에 닿지 않게 둘레 2점은 비워 두고 부른다.
 *   1 알파 끊기(반투명 → 불투명/투명) 2 팔레트 3 외곽선: 가장자리 점이 이미 어두우면 잉크로 칠하고,
 *   밝으면 바깥 4-이웃 한 점에 잉크를 두른다(받은 도트는 외곽선이 있고 우리 그림은 없어 두께가 1점으로 같아진다)
 *   4 그림자: 오른쪽 아래로 한 점 민 실루엣의 빈 칸에 반투명 잉크(빛은 왼쪽 위)
 */
export function styleRaw(px, w, h, { alphaCut = 110, minSpeck = 0 } = {}) {
  const at = (x, y) => (y * w + x) * 4;
  for (let i = 0; i < px.length; i += 4) if (px[i + 3] < alphaCut) px[i] = px[i + 1] = px[i + 2] = px[i + 3] = 0;
  if (minSpeck > 0) dropSpecks(px, w, h, minSpeck);
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] === 0) continue;
    const [r, g, b] = nearest(px[i], px[i + 1], px[i + 2]);
    px[i] = r; px[i + 1] = g; px[i + 2] = b; px[i + 3] = 255;
  }
  const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && px[at(x, y) + 3] === 255;
  const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const ink = (i) => { px[i] = INK[0]; px[i + 1] = INK[1]; px[i + 2] = INK[2]; px[i + 3] = 255; };
  const recolor = [], grow = new Set();
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    if (!solid(x, y)) continue;
    const open = N4.filter(([dx, dy]) => !solid(x + dx, y + dy));
    if (!open.length) continue;
    const i = at(x, y);
    if (luma(px[i], px[i + 1], px[i + 2]) < DARK) recolor.push(i);
    else for (const [dx, dy] of open) { const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < w && ny < h) grow.add(at(nx, ny)); }
  }
  for (const i of recolor) ink(i);
  for (const i of grow) ink(i);
  const shadow = [];
  for (let y = 1; y < h; y += 1) for (let x = 1; x < w; x += 1) if (!solid(x, y) && solid(x - 1, y - 1)) shadow.push(at(x, y));
  for (const i of shadow) { px[i] = INK[0]; px[i + 1] = INK[1]; px[i + 2] = INK[2]; px[i + 3] = SHADOW_A; }
  return px;
}

/** 떨어져 있는 작은 조각(반짝이 점 따위, 8-이웃 덩어리 n 점 미만)을 지운다 — 외곽선을 두르면 검은 얼룩이 된다 */
function dropSpecks(px, w, h, n) {
  const seen = new Uint8Array(w * h);
  for (let s = 0; s < w * h; s += 1) {
    if (seen[s] || px[s * 4 + 3] === 0) continue;
    const st = [s], part = [];
    seen[s] = 1;
    while (st.length) {
      const j = st.pop(); part.push(j);
      const jx = j % w, jy = (j / w) | 0;
      for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) {
        const x = jx + dx, y = jy + dy, k = y * w + x;
        if (x >= 0 && y >= 0 && x < w && y < h && !seen[k] && px[k * 4 + 3] !== 0) { seen[k] = 1; st.push(k); }
      }
    }
    if (part.length < n) for (const j of part) px[j * 4 + 3] = 0;
  }
}

/** 불투명 점의 상자 [x0, y0, x1, y1] (없으면 null) */
export function alphaBox(px, w, h, cut = 1) {
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) if (px[(y * w + x) * 4 + 3] >= cut) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return x1 < 0 ? null : [x0, y0, x1, y1];
}
