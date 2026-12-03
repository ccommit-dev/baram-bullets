// 자주 쓰는 동료 여덟 — 얼굴 · 옷 · 무기를 처음부터 새로 디자인(역할과 종족은 그대로). 칸 65 × 49, 줄 = 대기 6 · 걷기 6 · 공격 8 · 피격 4, 오른쪽을 본다
import { Dots, HK, INK, fine, hex, ramp } from "./dots.mjs";
export const PW = 65, PH = 49;   // 그림은 65 × 49 좌표로 그리고 두 배 촘촘한 점(130 × 98)에 찍는다 — 곡선 · 선은 그 해상도로 새로 계산한다
const W = hex("#fffdf6"), P = hex("#ff8f8a"), FEET = 42.6;
const S = { steel: ramp("#46546e", "#7e90aa", "#b8c8d8", "#f2f8fc"), gold: ramp("#95571a", "#df9628", "#ffcf4c", "#fff3b0"), wood: ramp("#4a2c1c", "#7c4c2a", "#ac7440", "#d8a468"), cream: ramp("#b99468", "#ebcfa2", "#fcefd2", "#fffaf0") };
const C = {
  mia: { fur: ramp("#8c3f1a", "#cf6f28", "#f49a44", "#ffc67e"), coat: ramp("#12524e", "#1f8478", "#42b8a2", "#8ae6cc"), trim: ramp("#2c6236", "#4a9c48", "#86cc5c", "#c8f090"), ears: "cat" },
  leon: { fur: ramp("#8a5a1e", "#c88e32", "#efbc56", "#ffe094"), coat: ramp("#6c2028", "#b03a3a", "#e0665a", "#ff9e86"), trim: ramp("#6a3014", "#a4501e", "#d87a30", "#f8ac5c"), ears: "mane" },
  sera: { fur: ramp("#a2805a", "#d8b98c", "#f4dfb8", "#fff4dc"), coat: ramp("#22337c", "#3b56bc", "#6488ec", "#a4c4ff"), trim: ramp("#a06414", "#e8a428", "#ffd85c", "#fff6bc"), ears: "flop" },
  garen: { fur: ramp("#7a4420", "#b4713a", "#dfa05c", "#f8cc92"), coat: ramp("#3f4c66", "#6c7f9e", "#a4b8d0", "#e4eef8"), trim: ramp("#8c1c2c", "#d23c42", "#f87264", "#ffb09c"), ears: "flop" },
  ari: { fur: ramp("#a04410", "#e87820", "#ffa544", "#ffd08a"), coat: ramp("#8f8398", "#cfc6d4", "#f2ecf2", "#ffffff"), trim: ramp("#8c1428", "#d82c3c", "#ff5e58", "#ffa494"), ears: "round", stripes: true },
  nox: { fur: ramp("#343449", "#535470", "#7b7d9c", "#adb0c8"), coat: ramp("#2c1c54", "#4b3288", "#7652c0", "#ac88ec"), trim: ramp("#7a1c6c", "#be3ca2", "#f074d0", "#ffbcec"), ears: "cat" },
  luna: { fur: ramp("#9aa2bc", "#ccd4e4", "#edf2fa", "#ffffff"), coat: ramp("#a9966c", "#e2d4a8", "#fbf4da", "#ffffff"), trim: ramp("#95571a", "#df9628", "#ffcf4c", "#fff3b0"), ears: "flop" },
  volt: { fur: ramp("#a45218", "#e08830", "#ffb658", "#ffdc98"), coat: ramp("#8a6410", "#dba41c", "#ffd43c", "#fff29a"), trim: ramp("#1c4c74", "#2f86b8", "#5cc4ec", "#b4f0ff"), ears: "tall" },
};
/** 동작 값 — bob 위아래, lean 앞으로, arm 무기 든 팔 각도(라디안, 0 = 앞), step 다리, cape 자락 */
function pose(row, i) {
  if (row === 0) { const t = (i / 6) * 6.283; return { bob: Math.sin(t) * 0.8, lean: 0, arm: 0.25 + Math.sin(t) * 0.06, step: 0, cape: Math.sin(t) * 0.8, blink: i === 4 }; }
  if (row === 1) { const t = (i / 6) * 6.283; return { bob: -Math.abs(Math.sin(t)) * 1.6, lean: 1, arm: 0.35 + Math.sin(t) * 0.25, step: Math.sin(t) * 4, cape: 2 + Math.cos(t) }; }
  if (row === 2) { const a = [-0.5, -1.4, -2, -1.2, 0.2, 0.75, 0.6, 0.35][i]; return { bob: i === 2 ? -1 : 0, lean: [-0.5, -1.5, -2, 1, 4, 4, 2.5, 1][i], arm: a, step: [0, -1, -2, 2, 4, 4, 3, 1][i], cape: [0, 1, 2, 3, 4, 3, 2, 1][i], yell: i > 2 && i < 6, swing: i === 3 || i === 4 }; }
  return { bob: 0, lean: [-3, -4, -2, -1][i], arm: [1, 1.1, 0.7, 0.4][i], step: -2, cape: -1, hurt: i < 3 };
}
/** 외곽선을 두르지 않는 빛(베는 궤적 · 고리 · 불꽃)은 모아 두었다 마지막에 */
function weapon(d, id, x, y, a, c, ps) {
  const glow = (u, v, col) => d.fx.push([u, v, col]);
  const at = (r, o = 0) => [x + Math.cos(a) * r - Math.sin(a) * o, y + Math.sin(a) * r + Math.cos(a) * o], L = (r0, r1, col, t = 1, o = 0) => d.line(...at(r0, o), ...at(r1, o), col, t), poly = (p, rmp, o) => d.poly(p.map(([r, s]) => at(r, s)), rmp, o);
  if (id === "mia") { poly([[2, -1.6], [9, -1.8], [13, 0], [9, 1.8], [2, 1.6]], S.steel, { tone: 2 }); L(3, 11, W); L(-1, 2, c.trim[2], 3); }
  if (id === "garen" || id === "nox" || id === "ari") { const n = id === "ari" ? 18 : 15, w = id === "ari" ? 3 : 2.1, b = id === "nox" ? c.trim : S.steel; poly([[3, -w], [n - 3, -w], [n + 1, 0], [n - 3, w], [3, w]], b, { tone: 2 }); L(4, n - 1, b[3]); L(2, 3, S.gold[2], 2, -3); L(2, 3, S.gold[2], 2, 3); L(-2, 2, S.wood[1], 2); if (ps.swing) for (let k = 0; k < 15; k += 0.4) { const q = a - 1.3 + k * 0.09; for (let z = 0; z < 1 + k / 5; z += 0.5) glow(x + Math.cos(q) * (n + 1 - z), y + Math.sin(q) * (n + 1 - z), z < 1 ? W : b[3]); } }
  if (id === "sera") { L(-7, 12, S.wood[1], 2); d.ell(...at(14), 3.6, 3.6, C.volt.trim); d.ell(...at(11), 2.2, 1.6, S.gold); if (ps.swing) for (const [u, v] of [[18, -4], [20, 1], [17, 5]]) { const [p, q] = at(u, v); glow(p, q, W); glow(p + 1, q, C.volt.trim[3]); glow(p, q + 1, C.volt.trim[3]); } }
  if (id === "luna") { L(-4, 9, S.gold[1], 2); d.ell(...at(12), 3.8, 3.8, S.gold); for (const [u, v] of [[16, 0], [12, -4.4], [12, 4.4]]) d.ell(...at(u, v), 1.3, 1.3, S.gold, { edge: false }); }
  if (id === "leon") { const b = ps.arm < -1 ? -2.4 : 0; for (let k = -9; k <= 9; k += 0.5) { const q = k / 9; const [p, r] = [x + 4 + Math.cos(q * 1.35) * 4.5, y + k]; d.rect(Math.round(p), Math.round(r), 2, 1, S.wood[Math.abs(k) > 7 ? 3 : 2]); } d.line(x + 5, y - 9, x + 4 + b, y, W); d.line(x + 4 + b, y, x + 5, y + 9, W); if (!ps.swing) { d.line(x + 2 + b, y, x + 13, y, S.cream[1]); d.px(x + 13, y, S.steel[3]); } }
  if (id === "volt") { d.rect(Math.round(x - 1), Math.round(y - 2), 12, 4, c.trim[1]); d.rect(Math.round(x - 1), Math.round(y - 2), 12, 1, c.trim[3]); d.rect(Math.round(x + 10), Math.round(y - 3), 2, 6, S.gold[2]); d.line(x + 2, y + 2, x + 1, y + 5, S.wood[1], 2); if (ps.swing) for (const [u, v] of [[13, 0], [14, -1], [15, 1], [16, -1], [17, 1], [18, 0]]) { glow(x + u, y + v, S.gold[3]); glow(x + u, y + v + 1, S.gold[2]); } }
}
export function figureCell(id, row, i) {
  const d = fine(PW, PH); const c = C[id], p = pose(row, i), x = 31, y = FEET, bx = x + p.lean * 0.5, by = y - 9 + p.bob * 0.5, hx = x + p.lean + 0.5, hy = y - 21 + p.bob;
  // 망토 · 꼬리
  if (["mia", "nox", "luna", "ari"].includes(id)) d.poly([[bx - 3, by - 6], [bx - 9 - p.cape, by + 7], [bx - 1, by + 6]], id === "luna" ? C.sera.coat : id === "ari" ? c.trim : c.coat, { tone: 1 });
  else d.line(bx - 4, by + 4, bx - 9 - p.cape * 0.5, by - 1 + p.cape * 0.4, c.fur[2], 3);
  if (["mia", "nox"].includes(id)) { d.line(bx - 5, by + 4, bx - 10, by, c.fur[2], 2); d.line(bx - 10, by, bx - 11, by - 4 - p.cape * 0.4, c.fur[2], 2); }
  // 뒷손 — 방패 · 둘째 단검
  if (id === "garen" || id === "luna") { const sx = bx - 5, sy = by + 1, r = id === "luna" ? c.coat : c.coat; d.poly([[sx - 5, sy - 6], [sx + 5, sy - 6], [sx + 5, sy + 2], [sx, sy + 7], [sx - 5, sy + 2]], r); d.ell(sx, sy, 2, 1.7, c.trim); for (const u of [-2, 0, 2]) d.px(sx + u, sy - 3, c.trim[2]); }
  if (id === "mia") weapon(d, "mia", bx - 5, by + 1, Math.PI - p.arm * 0.6, c, p);
  // 다리 · 신발
  for (const [s, k] of [[-2.8, -1], [2.8, 1]]) { const fx = x + s + p.step * k * 0.6, fy = y - 1.3 - Math.max(0, p.step * k) * 0.35; d.line(bx + s, by + 4, fx, fy, c.coat[0], 3); d.ell(fx + 0.6, fy, 3, 2, id === "luna" || id === "garen" ? S.steel : S.wood); }
  // 몸 · 옷
  d.ell(bx, by, 6, 6.2, c.coat); if (id === "sera") d.poly([[bx - 6, by], [bx + 6, by], [bx + 7.5, by + 7], [bx - 7.5, by + 7]], c.coat);
  d.rect(Math.round(bx - 5), Math.round(by + 2), 11, 2, c.trim[1]); d.rect(Math.round(bx), Math.round(by + 2), 2, 2, S.gold[3]);
  if (id === "garen" || id === "luna") { d.ell(bx - 5, by - 3, 2.8, 2.4, S.steel); d.line(bx, by - 4, bx, by + 1, c.trim[2]); } if (id === "ari") { d.line(bx - 3, by - 5, bx + 2, by + 2, c.trim[1]); d.line(bx + 4, by - 5, bx - 1, by + 1, c.trim[1]); } if (id === "volt") { d.rect(Math.round(bx), Math.round(by - 5), 1, 7, c.trim[0]); d.px(bx + 3, by - 2, c.trim[3]); }
  d.ell(bx + 0.5, by - 5.5, 5, 2.2, c.trim);   // 목도리 · 깃
  // 귀(뒤) · 갈기
  const ear = (u, v) => { d.poly(u, c.fur); d.poly(v, [P, P], { edge: false }); };
  if (c.ears === "mane") { for (let k = 0; k < 11; k += 1) { const a = (k / 11) * 6.283; d.ell(hx - 1.5 + Math.cos(a) * 8.6, hy + Math.sin(a) * 7.6, 3.5, 3.3, c.trim); } }
  if (c.ears === "cat" || c.ears === "tall") { const h = c.ears === "tall" ? 6 : 3; ear([[hx - 8, hy - 3], [hx - 7, hy - 9 - h], [hx - 1, hy - 7]], [[hx - 6, hy - 5], [hx - 6, hy - 7 - h], [hx - 3, hy - 6]]); ear([[hx + 2, hy - 7], [hx + 7, hy - 9 - h], [hx + 8, hy - 3]], [[hx + 4, hy - 6], [hx + 6, hy - 7 - h], [hx + 6, hy - 5]]); }
  if (c.ears === "round") { d.ell(hx - 6, hy - 6, 3, 3, c.fur); d.ell(hx + 6, hy - 6, 3, 3, c.fur); }
  // 얼굴
  d.ell(hx, hy, 9, 8, c.fur); d.ell(hx + 3.5, hy + 3, 5, 3.6, S.cream, { edge: false });
  if (c.stripes) for (const l of [[-1, -7, -1, -4], [2, -7, 2, -5], [-8, 0, -5, 0], [-7, 3, -4, 3]]) d.line(hx + l[0], hy + l[1], hx + l[2], hy + l[3], hex("#5a2410"));
  if (id === "sera" || id === "nox") d.ell(hx - 4, hy - 1, 2.6, 2.6, c.fur, { edge: false, flat: true });
  if (c.ears === "flop") { d.ell(hx - 7, hy + 1 + p.cape * 0.2, 2.8, 5.4, c.fur.map((v) => v.map((q) => Math.round(q * 0.8)))); if (id !== "garen") d.ell(hx + 8, hy + 0.5, 1.8, 4, c.fur.map((v) => v.map((q) => Math.round(q * 0.8)))); }
  const EX = Math.round(hx), EY = Math.round(hy), iris = { mia: "#2f9c50", leon: "#8a4a14", sera: "#2f64d8", garen: "#5a3418", ari: "#c27812", nox: "#d83cae", luna: "#3c8ee0", volt: "#1f94b8" }[id];
  for (const [u, w] of [[-1, 3], [5, 2]]) {   // 큰 눈 — 눈꺼풀 · 눈동자 · 반짝임
    if (p.hurt) { for (const k of [-1, 0, 1]) { d.px(EX + u + 1 + k, EY - 1 + k, INK); d.px(EX + u + 1 + k, EY - 1 - k, INK); } continue; }
    if (p.blink) { d.rect(EX + u, EY, w, 1, INK); continue; }
    const X = (EX + u + w / 2) * HK, Y = (EY - 0.5) * HK + 1, rx = w > 2 ? 3.2 : 2.5, ry = 5; const o = d.o;   // 흰 테 → 짙은 눈동자 → 아래쪽 홍채 → 반짝임 둘
    for (let v = -7; v <= 7; v += 1) for (let h = -5; h <= 5; h += 1) if ((h / (rx + 1.2)) ** 2 + (v / (ry + 1)) ** 2 <= 1) o.px(X + h, Y + v, W);
    for (let v = -5; v <= 5; v += 1) for (let h = -4; h <= 4; h += 1) if ((h / rx) ** 2 + (v / ry) ** 2 <= 1) o.px(X + h, Y + v, v > 0.5 ? hex(iris) : INK);
    o.rect(Math.round(X) - 2, Math.round(Y) - 3, 2, 3, W); o.px(X + 1, Y + 2, W); for (let h = -rx; h <= rx; h += 1) o.px(X + h, Y - 5 + (Math.abs(h) > rx - 1 ? 1 : 0), INK);
  }
  d.rect(EX + 4, EY + 2, 2, 1, INK); d.px(EX - 2, EY + 3, P); d.px(EX - 1, EY + 3, P); if (p.yell) { d.rect(EX + 3, EY + 4, 3, 2, hex("#8a2436")); d.px(EX + 4, EY + 5, P); } else { d.px(EX + 3, EY + 4, INK); d.px(EX + 4, EY + 5, INK); d.px(EX + 5, EY + 4, INK); }
  // 머리 장식
  if (id === "mia") { d.poly([[hx - 8, hy - 4], [hx + 7, hy - 5], [hx + 7, hy - 7], [hx - 7, hy - 7]], c.coat, { tone: 2 }); d.poly([[hx + 2, hy - 6], [hx + 9, hy - 11], [hx + 8, hy - 5]], c.trim); d.poly([[hx + 1, hy - 6], [hx - 1, hy - 12], [hx + 4, hy - 8]], c.trim); }
  if (id === "leon") { d.ell(hx - 1, hy - 7, 9, 2.4, c.coat); d.ell(hx - 1, hy - 9, 5.5, 3.2, c.coat); d.poly([[hx - 5, hy - 9], [hx - 13, hy - 15], [hx - 8, hy - 7]], S.cream); }
  if (id === "sera") { d.poly([[hx - 8, hy - 6], [hx - 6 - p.cape, hy - 20], [hx + 8, hy - 6]], c.coat); d.ell(hx, hy - 6, 11, 2.6, c.coat); d.rect(EX - 6, EY - 9, 13, 2, c.trim[2]); d.px(EX - 2, EY - 12, c.trim[3]); d.px(EX - 3, EY - 11, c.trim[3]); d.px(EX - 1, EY - 11, c.trim[3]); d.px(EX - 2, EY - 10, c.trim[3]); }
  if (id === "garen") { d.poly([[hx - 9, hy - 2], [hx - 8, hy - 7], [hx - 2, hy - 10], [hx + 5, hy - 9], [hx + 9, hy - 4]], S.steel); d.rect(EX - 8, EY - 5, 17, 2, S.steel[3]); d.poly([[hx + 1, hy - 9], [hx - 4, hy - 15], [hx - 12 - p.cape, hy - 11], [hx - 5, hy - 8]], c.trim); }
  if (id === "ari") { d.rect(EX - 8, EY - 6, 17, 2, c.trim[1]); d.rect(EX - 8, EY - 6, 17, 1, c.trim[2]); d.line(hx - 8, hy - 5, hx - 14 - p.cape * 0.5, hy - 3, c.trim[2], 2); d.line(hx - 8, hy - 5, hx - 13 - p.cape * 0.5, hy, c.trim[1], 2); }
  if (id === "nox") { d.poly([[hx - 10, hy + 4], [hx - 10, hy - 5], [hx - 3, hy - 10], [hx + 6, hy - 9], [hx + 3, hy - 6], [hx - 4, hy - 5], [hx - 6, hy + 5]], c.coat); d.poly([[hx + 4, hy - 8], [hx + 8, hy - 9], [hx + 7, hy - 5]], c.trim, { edge: false }); }
  if (id === "luna") { d.rect(EX - 6, EY - 8, 13, 2, S.gold[2]); for (const u of [-5, 0, 5]) { d.rect(EX + u, EY - 11 + (u ? 1 : -1), 2, 4, S.gold[3]); } d.px(EX + 1, EY - 8, C.sera.coat[2]); for (let a = 0; a < 6.28; a += 0.08) d.fx.push([hx + Math.cos(a) * 7, hy - 14 + Math.sin(a) * 1.8, S.gold[3]]); }
  if (id === "volt") { d.rect(EX - 9, EY - 7, 18, 2, S.wood[1]); for (const u of [-2, 5]) { d.ell(hx + u, hy - 6.5, 3.2, 2.6, S.gold); d.ell(hx + u, hy - 6.5, 1.8, 1.4, c.trim, { edge: false }); } }
  // 앞팔 · 무기
  const ax = bx + 6, ay = by - 0.5 + Math.sin(p.arm) * 1.5; d.line(bx + 3, by - 3, ax, ay, c.coat[1], 3); weapon(d, id, ax + 1, ay, id === "volt" || id === "leon" ? 0 : p.arm - 0.35, c, p); d.ell(ax, ay, 1.9, 1.9, c.fur);
  if (p.hurt) for (let k = 0; k < d.d.length; k += 4) if (d.d[k + 3] && i === 0) { d.d[k] = Math.min(255, d.d[k] + 50); d.d[k + 1] = Math.round(d.d[k + 1] * 0.85); }
  d.outline(); for (const [u, v, col] of d.fx) d.px(u, v, col); return d.o;
}
export function partySheet(id) { const out = new Dots(PW * HK * 8, PH * HK * 4); [6, 6, 8, 4].forEach((n, r) => { for (let i = 0; i < n; i += 1) out.blit(figureCell(id, r, i), i * PW * HK, r * PH * HK); }); return out; }
export const PARTY = Object.keys(C);
