// 타격 이펙트 — 산골 도트 팩이 titans/fx/* 띠를 처음부터 다시 그린다. 띠 = 6칸 가로(칸 40²), 게임은 600% 너비 · steps(6) 으로 돌리므로 비율만 맞으면 된다.
// 한 칸의 흐름: 0 하얀 번쩍(가장 크고 밝다) → 1 속성 색 별 · 고리 → 2~3 퍼짐 · 조각이 튐 → 4~5 점점이 흩어지며 사라짐(체크 무늬로 성기게)
// 바깥에 짙은 외곽선 한 점을 둘러 밝은 풀밭 위에서도 읽힌다. 피격 깜빡임은 그림이 아니라 CSS filter(brightness) — 여기서 다루지 않는다
import { Dots, hex, ramp, rng } from "./dots.mjs";

export const FX_CELL = 40, FX_FRAMES = 6;
const W = hex("#ffffff");
/** 속성 색 — [외곽선, 짙은, 가운데, 밝은, 거의 흰] */
const EL = {
  blade: ramp("#1f2a44", "#5a7aa8", "#9cc4ec", "#d8f0ff", "#ffffff"),
  fire: ramp("#4a1208", "#c8341a", "#ff7a1c", "#ffc83c", "#fff4b8"),
  water: ramp("#0c2a52", "#1f6cc0", "#3ab0f0", "#9ae4ff", "#eafcff"),
  earth: ramp("#2e1a0c", "#7a4a1e", "#b88038", "#e8c070", "#fff0c4"),
  wind: ramp("#0c3a34", "#1e8a6c", "#46cc9a", "#a4f4c8", "#f0fff4"),
  light: ramp("#4a3208", "#d08a14", "#ffc830", "#fff07a", "#ffffff"),
  ice: ramp("#10284c", "#3c78c4", "#7cc0f4", "#c8ecff", "#ffffff"),
  bolt: ramp("#2a2040", "#d0a010", "#ffe040", "#fff8a0", "#ffffff"),
  poison: ramp("#1e0c2c", "#5c2a8c", "#9a4ce0", "#c8f060", "#f4ffd0"),
  shadow: ramp("#120822", "#3c1868", "#7232c0", "#b07cff", "#f0e4ff"),
  warcry: ramp("#3a1404", "#c0501a", "#ff8a24", "#ffcc54", "#fff6c8"),
  crit: ramp("#3a0a14", "#d0283c", "#ffb020", "#ffe86a", "#ffffff"),
  crimson: ramp("#2c0610", "#a01428", "#e8384a", "#ff9a9a", "#fff0f0"),
  solar: ramp("#3a2004", "#d07a10", "#ffbc24", "#fff07a", "#ffffff"),
  glacier: ramp("#0c2450", "#3a7ad0", "#78c8ff", "#c8f0ff", "#ffffff"),
  season: ramp("#3a0c2c", "#d0508a", "#ff8cb8", "#c8f08c", "#fff8fc"),
};

/** 한 칸 그리기 도구 — 위치 · 반지름은 실수, 점은 정수로 찍는다 */
function cell() {
  const d = new Dots(FX_CELL, FX_CELL), late = new Dots(FX_CELL, FX_CELL), C = FX_CELL / 2;
  const px = (x, y, c) => d.px(x, y, c), soft = (x, y, c) => late.px(x, y, c);
  const disc = (x, y, r, c) => { for (let j = Math.floor(y - r); j <= Math.ceil(y + r); j += 1) for (let i = Math.floor(x - r); i <= Math.ceil(x + r); i += 1) if ((i - x) ** 2 + (j - y) ** 2 <= r * r + 0.3) px(i, j, c); };
  /** 고리 — 두께 t, sparse 면 체크 무늬로 성기게(사라지는 중) */
  const ring = (x, y, r, t, c, sparse = 0) => { for (let j = Math.floor(y - r - t); j <= Math.ceil(y + r + t); j += 1) for (let i = Math.floor(x - r - t); i <= Math.ceil(x + r + t); i += 1) { const q = Math.hypot(i - x, j - y); if (Math.abs(q - r) <= t / 2 && !(sparse && ((i + j) % 2 === 0 || (sparse > 1 && (i * 3 + j) % 4 !== 1)))) (sparse ? soft : px)(i, j, c); } };
  /** 뾰족한 빛줄기 — 가운데에서 a 방향으로 len, 뿌리 폭 w */
  const spike = (x, y, a, len, w, c) => { for (let k = 0; k <= len * 2; k += 1) { const s = k / 2, half = w * (1 - s / len), cx = x + Math.cos(a) * s, cy = y + Math.sin(a) * s; for (let o = -half; o <= half; o += 0.5) px(cx - Math.sin(a) * o, cy + Math.cos(a) * o, c); } };
  /** 반짝 십자 */
  const twinkle = (x, y, n, c, core = W) => { for (let k = -n; k <= n; k += 1) { px(x + k, y, c); px(x, y + k, c); } px(x, y, core); };
  return { d, late, C, px, soft, disc, ring, spike, twinkle };
}
/** 짙은 외곽선 → 6칸 띠에 붙인다 */
function strip(draw, el) {
  const out = new Dots(FX_CELL * FX_FRAMES, FX_CELL), r = EL[el];
  for (let f = 0; f < FX_FRAMES; f += 1) { const c = cell(); draw(c, f, r); c.d.outline(r[0]); c.d.blit(c.late, 0, 0); out.blit(c.d, f * FX_CELL, 0); }
  return out;
}

/** 조각 모양 — 속성마다 다르게 튄다 */
function shard(c, el, x, y, a, size, col, hi) {
  if (el === "fire") { c.disc(x, y, size * 0.9, col); c.px(x - 0.5, y - 0.5, hi); }
  else if (el === "water" || el === "ice" || el === "glacier") { c.disc(x, y, size * 0.7, col); c.px(x - Math.cos(a), y - Math.sin(a), col); c.px(x, y, hi); }
  else if (el === "earth") { const s = Math.max(1, Math.round(size)); for (let j = 0; j < s + 1; j += 1) for (let i = 0; i < s + 1; i += 1) c.px(x + i - s / 2, y + j - s / 2, j === 0 ? hi : col); }
  else if (el === "wind") { for (let k = 0; k < 3 + size; k += 1) c.px(x - Math.cos(a + 0.5) * k, y - Math.sin(a + 0.5) * k, k < 1 ? hi : col); }
  else if (el === "light" || el === "bolt" || el === "solar") c.twinkle(x, y, Math.max(1, Math.round(size)), col, hi);
  else if (el === "poison" || el === "shadow") { c.ring(x, y, size, 1, col); c.px(x - 1, y - 1, hi); }
  else c.spike(x, y, a + Math.PI, 2 + size * 1.6, Math.max(0.5, size * 0.45), col);   // 칼날 · 기본: 가는 조각
}

/** 작은 타격 불꽃(hit-*) — 맞을 때마다 뜬다. 짧고 또렷하게 */
function hit(el) {
  const R = rng(el.length * 97 + 11), dirs = Array.from({ length: 7 }, (_, k) => (k / 7) * 6.283 + R() * 0.6), sp = dirs.map(() => 0.8 + R() * 0.5);
  return strip((c, f, r) => {
    const { C } = c;
    if (f === 0) { for (let k = 0; k < 4; k += 1) c.spike(C, C, (k * Math.PI) / 2 + 0.3, 11, 2.2, r[4]); c.disc(C, C, 4.5, W); return; }
    if (f === 1) { for (let k = 0; k < 4; k += 1) c.spike(C, C, (k * Math.PI) / 2 + 0.3, 13, 2.6, r[2]); for (let k = 0; k < 4; k += 1) c.spike(C, C, (k * Math.PI) / 2 + 0.3, 9, 1.4, r[4]); c.ring(C, C, 7, 1.6, r[3]); c.disc(C, C, 3, W); }
    if (f === 2) { c.ring(C, C, 10, 1.6, r[2]); c.disc(C, C, 2, r[4]); }
    if (f === 3) c.ring(C, C, 13, 1, r[2], 1);
    if (f === 4) c.ring(C, C, 15, 1, r[1], 2);
    const t = [0, 5, 9, 12.5, 15, 17][f], sz = [0, 2.2, 2, 1.6, 1.1, 0.7][f];
    dirs.forEach((a, k) => { if (f === 5 && k % 2) return; shard(c, el, C + Math.cos(a) * t * sp[k], C + Math.sin(a) * t * sp[k], a, sz, f > 3 ? r[1] : r[2], f > 3 ? r[3] : r[4]); });
  }, el);
}

/** 큰 충격(impact-*) — 스킬 · 강타. 번쩍 → 별 → 퍼지는 고리 · 파편 */
function impact(el) {
  const R = rng(el.length * 131 + 7), dirs = Array.from({ length: 10 }, (_, k) => (k / 10) * 6.283 + R() * 0.5), sp = dirs.map(() => 0.75 + R() * 0.5);
  return strip((c, f, r) => {
    const { C } = c;
    if (f === 0) { c.disc(C, C, 9, r[3]); c.disc(C, C, 7, W); for (let k = 0; k < 8; k += 1) c.spike(C, C, (k * Math.PI) / 4, k % 2 ? 12 : 17, k % 2 ? 1.8 : 2.8, W); return; }
    if (f === 1) { c.ring(C, C, 11, 2.2, r[2]); for (let k = 0; k < 8; k += 1) c.spike(C, C, (k * Math.PI) / 4, k % 2 ? 12 : 19, k % 2 ? 1.6 : 2.6, k % 2 ? r[3] : r[4]); c.disc(C, C, 6, r[3]); c.disc(C, C, 4, W); }
    if (f === 2) { c.ring(C, C, 14, 2.6, r[2]); c.ring(C, C, 13.5, 0.8, r[4]); c.disc(C, C, 3, r[3]); c.disc(C, C, 1.5, r[4]); }
    if (f === 3) c.ring(C, C, 16, 1.8, r[2], 1);
    if (f === 4) c.ring(C, C, 17.5, 1.2, r[1], 2);
    if (f >= 1) { const t = [0, 7, 11, 14, 16.5, 18.5][f], sz = [0, 2.4, 2.2, 1.7, 1.2, 0.8][f]; dirs.forEach((a, k) => { if (f >= 4 && k % 2) return; shard(c, el, C + Math.cos(a) * t * sp[k], C + Math.sin(a) * t * sp[k], a, sz, f > 3 ? r[1] : r[2], r[4]); }); }
  }, el);
}

/** 치명타 — 가장 크고 화려하게: 흰 번쩍 + 금빛 8갈래 별 + 두 겹 고리 + 반짝이 */
function crit() {
  const R = rng(4242), tw = Array.from({ length: 8 }, (_, k) => [(k / 8) * 6.283 + 0.2 + R() * 0.3, 0.8 + R() * 0.35]);
  return strip((c, f, r) => {
    const { C } = c;
    if (f === 0) { c.disc(C, C, 12, r[3]); c.disc(C, C, 10, W); for (let k = 0; k < 8; k += 1) c.spike(C, C, (k * Math.PI) / 4, k % 2 ? 15 : 20, k % 2 ? 2.4 : 3.6, W); return; }
    if (f === 1) { for (let k = 0; k < 8; k += 1) c.spike(C, C, (k * Math.PI) / 4 + Math.PI / 8, k % 2 ? 13 : 19, k % 2 ? 2.2 : 3.6, k % 2 ? r[2] : r[3]); for (let k = 0; k < 4; k += 1) c.spike(C, C, (k * Math.PI) / 2 + Math.PI / 8, 14, 1.6, W); c.ring(C, C, 12, 1.6, r[2]); c.disc(C, C, 6, r[4]); c.disc(C, C, 4, W); }
    if (f === 2) { c.ring(C, C, 15, 2.8, r[2]); c.ring(C, C, 14.5, 1, r[4]); c.ring(C, C, 9, 1.4, r[1], 1); c.disc(C, C, 4, r[3]); c.disc(C, C, 2.5, W); }
    if (f === 3) { c.ring(C, C, 17, 2, r[2], 1); c.ring(C, C, 13, 1, r[1], 2); c.disc(C, C, 1.5, r[3]); }
    if (f === 4) c.ring(C, C, 18.5, 1.2, r[1], 2);
    if (f >= 1) tw.forEach(([a, s], k) => { const t = [0, 9, 13, 15.5, 17, 18][f] * s; if (f === 5 && k % 2) return; c.twinkle(C + Math.cos(a) * t, C + Math.sin(a) * t, f < 3 ? 2 : 1, f < 4 ? r[3] : r[2], W); });
  }, "crit");
}

/** 베기 궤적(slash-*) — 왼쪽 아래 → 위 → 오른쪽으로 휘는 초승달. 바깥 날은 흰색, 안쪽은 무기 색 */
function slash(el) {
  const R = rng(el.length * 53 + 3);
  return strip((c, f, r) => {
    const { C } = c, cx = C - 1, cy = C + 4, rad = 17;
    const a0 = Math.PI * 0.85, span = Math.PI * 1.15;   // 시작 각(왼쪽 아래) · 휘는 폭
    const head = [0.45, 1, 1, 1, 1, 1][f], tail = [0, 0.05, 0.35, 0.6, 0.82, 1][f], thick = [5, 7.5, 6, 4.5, 3, 1.5][f];
    for (let s = tail; s <= head; s += 0.006) {
      const a = a0 + span * s, w = thick * Math.sin(Math.min(1, (s - tail) / Math.max(0.05, head - tail)) * Math.PI) + 0.6;   // 가운데가 가장 두껍다
      for (let o = 0; o <= w; o += 0.5) {
        const q = rad - o, x = cx + Math.cos(a) * q, y = cy + Math.sin(a) * q;
        const col = o < 1 ? (f < 3 ? W : r[3]) : o < w * 0.5 ? r[3] : r[2];
        if (f >= 4) { if ((Math.round(x) + Math.round(y)) % 2 === 0) c.soft(x, y, col); continue; }
        c.px(x, y, col);
      }
    }
    if (f <= 2) { const a = a0 + span * head; c.twinkle(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, f === 0 ? 3 : 2, r[4], W); }
    // 궤적 끝에서 흩어지는 불티 — 계절 무기는 꽃잎 · 잎
    if (f >= 2) for (let k = 0; k < 5; k += 1) {
      const s = 0.5 + k * 0.12 + R() * 0.05, a = a0 + span * s, out = (f - 1) * 2.2 + R() * 2, x = cx + Math.cos(a) * (rad + out), y = cy + Math.sin(a) * (rad + out);
      if (f === 5 && k % 2) continue;
      if (el === "season") { c.px(x, y, k % 2 ? r[2] : r[3]); c.px(x + 1, y, k % 2 ? r[3] : r[2]); c.px(x, y - 1, r[4]); }
      else c.px(x, y, f < 4 ? r[4] : r[2]);
    }
  }, el);
}

/** 터짐(burst-*) — 스킬 탄이 닿을 때. 동그란 연기 덩이 여러 개가 부풀었다가 꺼진다 */
function burst(el) {
  const R = rng(el.length * 71 + 5), puffs = Array.from({ length: 7 }, (_, k) => [(k / 7) * 6.283 + R() * 0.5, 0.7 + R() * 0.4, 2.5 + R() * 1.5]);
  return strip((c, f, r) => {
    const { C } = c;
    if (f === 0) { c.disc(C, C, 8, r[4]); c.disc(C, C, 5, W); for (let k = 0; k < 6; k += 1) c.spike(C, C, (k * Math.PI) / 3 + 0.2, 13, 2, r[4]); return; }
    const t = [0, 7, 10.5, 13, 15, 16.5][f];
    puffs.forEach(([a, s, rr], k) => {
      const x = C + Math.cos(a) * t * s, y = C + Math.sin(a) * t * s, q = rr * [0, 1.3, 1.25, 1, 0.75, 0.45][f];
      if (f === 5 && k % 2) return;
      c.disc(x, y, q, f > 3 ? r[1] : r[2]); c.disc(x - q * 0.3, y - q * 0.3, q * 0.6, f > 3 ? r[2] : r[3]); if (f < 3) c.px(x - q * 0.4, y - q * 0.5, r[4]);
    });
    if (f <= 2) { c.disc(C, C, [0, 6, 3.5][f], r[3]); c.disc(C, C, [0, 4, 2][f], r[4]); }
    if (f === 2 || f === 3) c.ring(C, C, t + 3, 1, r[3], f === 3 ? 2 : 1);
  }, el);
}

/** 번개(impact-bolt) — 가운데 번쩍 · 사방으로 꺾여 뻗는 줄기 */
function bolt() {
  const R = rng(777), arms = Array.from({ length: 5 }, (_, k) => { const a = (k / 5) * 6.283 + R() * 0.6, pts = [[0, 0]]; let x = 0, y = 0; for (let s = 0; s < 4; s += 1) { x += Math.cos(a) * 4.2 + (R() - 0.5) * 4; y += Math.sin(a) * 4.2 + (R() - 0.5) * 4; pts.push([x, y]); } return pts; });
  return strip((c, f, r) => {
    const { C } = c;
    if (f === 0) { c.disc(C, C, 8, r[3]); c.disc(C, C, 6, W); return; }
    const reach = [0, 2, 4, 4, 3, 2][f];
    arms.forEach((pts, k) => { if (f >= 4 && k % 2) return; for (let s = 0; s < reach && s < pts.length - 1; s += 1) { const [x0, y0] = pts[s], [x1, y1] = pts[s + 1]; c.d.line(C + x0, C + y0, C + x1, C + y1, f < 4 ? W : r[3], f < 3 ? 2 : 1); if (f < 3) c.d.line(C + x0 + 1, C + y0, C + x1 + 1, C + y1, r[2]); } });
    if (f <= 2) c.disc(C, C, [0, 4, 2.5][f], f === 1 ? W : r[3]);
    if (f === 3) c.ring(C, C, 14, 1, r[2], 1);
    if (f >= 4) for (let k = 0; k < 6; k += 1) { const a = k * 1.05 + f, q = 15 + f; if (k % 2 && f === 5) continue; c.px(C + Math.cos(a) * q, C + Math.sin(a) * q, r[3]); }
  }, "bolt");
}

/** 함성(impact-warcry) — 양옆으로 퍼지는 겹 괄호 물결 */
function warcry() {
  return strip((c, f, r) => {
    const { C } = c;
    if (f === 0) { c.disc(C, C, 5, W); c.ring(C, C, 7, 1.6, r[3]); }
    for (let n = 0; n < 3; n += 1) {
      const q = 5 + f * 2.6 + n * 3.4; if (q > 19) continue;
      const col = n === 0 ? (f < 3 ? W : r[3]) : n === 1 ? r[3] : r[2], sparse = f >= 4 ? 1 : 0;
      for (const side of [0, Math.PI]) for (let a = -0.7; a <= 0.7; a += 0.03) { const x = C + Math.cos(side + a) * q, y = C + Math.sin(side + a) * q; if (sparse) { if ((Math.round(x) + Math.round(y)) % 2 === 0) c.soft(x, y, col); continue; } c.px(x, y, col); if (n === 0 && f < 4) c.px(x + Math.cos(side + a), y + Math.sin(side + a), r[2]); }
    }
    if (f >= 1 && f <= 3) for (const [x, y] of [[0, -12], [-4, -9], [4, -10]]) c.twinkle(C + x, C + y - f, 1, r[3], W);
  }, "warcry");
}

/** id → 띠. 다루지 않는 id(proj-* · tier-* · debris-rock)는 팩이 원래 그림을 줄여 쓴다 */
export const HIT_FX = {
  "hit-blade": () => hit("blade"), "hit-fire": () => hit("fire"), "hit-water": () => hit("water"), "hit-earth": () => hit("earth"), "hit-wind": () => hit("wind"), "hit-light": () => hit("light"),
  "impact-blade": () => impact("blade"), "impact-fire": () => impact("fire"), "impact-water": () => impact("water"), "impact-earth": () => impact("earth"), "impact-wind": () => impact("wind"),
  "impact-light": () => impact("light"), "impact-ice": () => impact("ice"), "impact-poison": () => impact("poison"), "impact-shadow": () => impact("shadow"),
  "impact-crit": crit, "impact-bolt": bolt, "impact-warcry": warcry,
  "slash-default": () => slash("blade"), "slash-crimson": () => slash("crimson"), "slash-glacier": () => slash("glacier"), "slash-solar": () => slash("solar"), "slash-season": () => slash("season"),
  "burst-blade": () => burst("blade"), "burst-fire": () => burst("fire"), "burst-water": () => burst("water"), "burst-earth": () => burst("earth"), "burst-wind": () => burst("wind"), "burst-light": () => burst("light"),
};
/** 띠 하나 — 없는 id 면 null */
export function hitFx(id) { return HIT_FX[id] ? HIT_FX[id]() : null; }
/** 굵은 외곽선 2D 판(fx-chibi.mjs)이 같은 속성 색을 쓴다 */
export { EL as FX_EL };
