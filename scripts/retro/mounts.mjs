// 탈것 넷 — 우리 디자인(도토리 당나귀 · 숲 사슴 · 은빛 늑대 · 천상의 백마). 원본보다 몸을 크게(통통한 몸 · 큰 머리)
// 시트 = 6칸 × 4줄(대기 4 · 걷기 6 · 덤비기 6 · 버티기 4), 왼쪽을 본다(게임이 뒤집는다). 발 = 칸 아래 94.5%.
// 탄 사람은 게임 코드(titans/mountRide.ts)가 안장 자리(MOUNT_SEAT) + 칸마다 [dx, dy, 기울기]로 옮긴다 — 같은 값으로 몸통을 움직여 안장이 늘 사람 밑에 오게 한다.
import { readFileSync } from "node:fs";
import { Dots, HK, fine, hex, ramp } from "./dots.mjs";

const L = 76, FEET = 0.945 * L - 1.7;   // 발굽 타원 · 외곽선이 기준선 밑으로 1.7 나온다 — 그림 맨 아래 점이 칸 94.5% 에 오게(게임 .hero-mount 발 자리)   // 좌표 76 × 76 → 두 배 점(152²) — 주인공 칸(76 폭)과 같은 점 크기(탈것 상자는 주인공 상자의 두 배)
const ride = JSON.parse(readFileSync(new URL("../../src/titans/mountRide.ts", import.meta.url), "utf8").match(/MOUNT_RIDE[^=]*= (\{.*\});/)[1]);
const seat = JSON.parse(readFileSync(new URL("../../src/titans/mountRide.ts", import.meta.url), "utf8").match(/MOUNT_SEAT[^=]*= (\{.*\});/)[1]);
const W = hex("#fffdf6"), INKC = hex("#1d1426");
const G = { gold: ramp("#95571a", "#df9628", "#ffcf4c", "#fff3b0"), red: ramp("#6c1424", "#b42c34", "#e85a4c", "#ff9a80"), wood: ramp("#4a2c1c", "#7c4c2a", "#ac7440", "#d8a468"),
  steel: ramp("#46546e", "#7e90aa", "#b8c8d8", "#f2f8fc"), leaf: ramp("#2c6236", "#4a9c48", "#86cc5c", "#c8f090"), ember: ramp("#7c1c08", "#d4400c", "#ff8a1c", "#ffd25a"), ice: ramp("#2c6c9c", "#4ca4d4", "#8cdcf4", "#e2fbff"), pink: ramp("#a03c64", "#e0709a", "#ffa8c4", "#ffe0ec") };
const KIND = {
  "mount-boar": { fur: ramp("#3e3e4c", "#6c6c7e", "#a0a0b2", "#d4d4e0"), dark: ramp("#24222c", "#3a3844", "#55525e", "#6e6a78"), body: [13, 7.6], head: [-18, -7], headR: [5.6, 5], neck: 5.5, ears: "donkey", tail: "tuft", blanket: G.red },
  "mount-deer": { fur: ramp("#6a3418", "#a4582a", "#d4843e", "#f4b46c"), dark: ramp("#3c1c0c", "#5c2c14", "#7c401c", "#9c5628"), body: [12.5, 7], head: [-16, -15], headR: [5, 4.6], neck: 4.6, ears: "deer", tail: "flag", blanket: G.leaf },
  "mount-wolf": { fur: ramp("#3c4458", "#6c7890", "#a4b0c4", "#dce4f0"), dark: ramp("#1c2030", "#2c3244", "#424a60", "#5a6478"), body: [13.5, 7.4], head: [-18, -4], headR: [5.8, 5.2], neck: 6, ears: "wolf", tail: "bush", blanket: G.ice },
  "mount-drake": { fur: ramp("#8c94ae", "#c4ccdc", "#e8eef8", "#ffffff"), dark: ramp("#5c6480", "#8890a8", "#b0b8cc", "#d4dae6"), body: [14, 7.4], head: [-18, -12], headR: [5.4, 4.8], neck: 5.6, ears: "horse", tail: "plume", blanket: G.red },
};
const ACT = [["idle", 4], ["walk", 6], ["attack", 6], ["guard", 4]];
/** 칸 하나 — act 동작, i 칸 번호 */
function cell(id, act, i) {
  const k = KIND[id], d = fine(L, L), [dxF, dyF, rot] = ride[id]?.[act]?.[i] ?? [0, 0, 0];
  const SX = seat[id][0] * L, SY = seat[id][1] * L, DX = dxF * L, DY = dyF * L, a = (rot * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a);
  /** 몸통 좌표(쉬는 자세) → 이 칸 좌표: 안장을 축으로 기울이고 옮긴다 */
  const T = (x, y) => [SX + DX + (x - SX) * ca - (y - SY) * sa, SY + DY + (x - SX) * sa + (y - SY) * ca];
  const [rx, ry] = k.body, bx = SX + 2, by = SY + ry - 2.4;   // 등 꼭대기가 안장 높이
  const t = act === "walk" ? (i / 6) * Math.PI * 2 : 0;
  // 머리 움직임 — 걷기는 끄덕, 덤비기는 앞으로 내밀고, 버티기는 숙인다
  const head = act === "walk" ? [0, Math.sin(t * 2) * 0.8] : act === "attack" ? [[0, 0], [1.5, -1.5], [-2, 0], [-4, 1.5], [-3, 1], [-1, 0]][i] : act === "guard" ? [[1, 1], [2, 3], [2, 2.5], [1, 1]][i] : [0, i === 2 ? 0.6 : 0];
  const hx0 = bx + k.head[0] + head[0], hy0 = SY + k.head[1] + head[1], [HX, HY] = T(hx0, hy0);
  // 다리 — 허리 · 어깨는 몸통을 따라가고, 발은 땅(들리면 떠 있다)
  const legs = [[-rx + 4.5, true], [rx - 4, false]];   // [몸통 가운데에서, 앞다리인가]
  const swing = (front, far) => {
    if (act === "walk") return Math.sin(t + (front ? 0 : Math.PI) + (far ? Math.PI * 0.85 : 0)) * 4.2;
    if (act === "attack") return front ? [0, -2, -3, -5, -4, -1][i] * (far ? 0.7 : 1) : [0, 1, 2, 3, 2, 1][i];
    if (act === "guard") return front ? -2.5 : 2.5;
    return 0;
  };
  const legOf = (u, front, far) => {
    const [px, py] = T(bx + u, by + ry * 0.45), sw = swing(front, far), lift = act === "walk" ? Math.max(0, -Math.cos(t + (front ? 0 : Math.PI) + (far ? Math.PI * 0.85 : 0))) * 2.4 : 0;
    const fy = Math.min(FEET, Math.max(py + 4, FEET - lift - Math.max(0, -DY - 0.5) * 1.2)), fx = px + sw;
    return [px, py, fx, fy];
  };
  const drawLeg = (u, front, far) => { const [px, py, fx, fy] = legOf(u, front, far), r = far ? k.dark : k.fur, thick = id === "mount-deer" ? 2.4 : 3; const kx = (px + fx) / 2 + (front ? -0.8 : 0.8), ky = (py + fy) / 2; d.line(px, py, kx, ky, r[far ? 1 : 2], thick + 0.6); d.line(kx, ky, fx, fy - 1, r[far ? 1 : 2], thick); d.ell(fx - 0.4, fy - 0.8, thick * 0.62, 1.2, id === "mount-wolf" ? r : G.wood.map((c, j) => (j < 2 ? c : k.dark[1]))); };
  // 뒤쪽(먼 다리 · 날개 · 꼬리)
  for (const [u, front] of legs) drawLeg(u + (front ? 2 : -2), front, true);
  if (id === "mount-drake") { const [wx, wy] = T(bx + 1, by - 5), fl = act === "walk" ? Math.sin(t) * 2 : act === "attack" ? -3 : 0; d.poly([[wx - 2, wy], [wx + 4, wy - 13 + fl], [wx + 13, wy - 16 + fl], [wx + 10, wy - 9 + fl], [wx + 14, wy - 8 + fl], [wx + 7, wy - 3], [wx + 9, wy + 1]], G.ember); }
  const tail = T(bx + rx - 1, by - 3);
  if (k.tail === "tuft") { d.line(...tail, tail[0] + 5, tail[1] + 6 + Math.sin(t) * 1, k.fur[1], 1.6); d.ell(tail[0] + 5.5, tail[1] + 7.5 + Math.sin(t), 1.6, 2.2, k.dark); }
  if (k.tail === "flag") { d.ell(tail[0] + 2, tail[1] - 1, 2.2, 2.6, k.fur); d.ell(tail[0] + 2.4, tail[1], 1.2, 1.6, [W, W], { edge: false }); }
  if (k.tail === "bush") { const w = act === "walk" ? Math.sin(t) * 1.5 : act === "guard" ? 2 : 0; for (const [u, v, r] of [[3, -1, 3.2], [6, -2 + w * 0.5, 3.4], [9, -2 + w, 3]]) d.ell(tail[0] + u, tail[1] + v, r, r * 0.8, k.fur); d.ell(tail[0] + 10, tail[1] - 2 + w, 1.8, 1.6, [W, W], { edge: false }); }
  if (k.tail === "plume") { const w = act === "walk" ? Math.sin(t) * 2 : 0; d.poly([[tail[0], tail[1] - 1], [tail[0] + 9, tail[1] - 2 + w], [tail[0] + 12, tail[1] + 4 + w], [tail[0] + 6, tail[1] + 3], [tail[0] + 8, tail[1] + 9 + w], [tail[0] + 1, tail[1] + 3]], G.gold); }
  // 몸통 · 배 · 무늬
  const [cx, cy] = T(bx, by); d.ell(cx, cy, rx, ry, k.fur); d.ell(cx - 1, cy + ry * 0.45, rx * 0.7, ry * 0.4, k.fur.map((c, j) => k.fur[Math.min(3, j + 1)]), { edge: false, flat: true });
  if (id === "mount-deer") for (const [u, v] of [[-4, -3], [1, -4], [5, -2], [-1, -1], [8, -3]]) { const [p, q] = T(bx + u, by + v); d.ell(p, q, 0.9, 0.8, [W, W], { edge: false }); }
  if (id === "mount-wolf") for (const [u, v] of [[-6, -1], [-4, 1], [7, -1]]) { const [p, q] = T(bx + u, by + v); d.line(p, q - 1.5, p + 1, q + 1.5, G.ice[3], 1); }
  // 목 · 머리
  const [nx, ny] = T(bx - rx + 4, by - 2); d.line(nx, ny, HX + 2, HY + 1, k.fur[2], k.neck * 1.6); d.line(nx + 1, ny + 1, HX + 2.5, HY + 2.5, k.fur[1], k.neck * 0.8);
  if (k.ears === "horse") { d.line(HX + 3.5, HY - 3, nx + 2, ny - 3, G.gold[1], 3.4); d.line(HX + 3, HY - 3.5, nx + 1.5, ny - 3.5, G.gold[2], 2); d.line(HX + 3, HY - 4, nx + 1, ny - 4, G.gold[3], 0.8); }
  if (k.ears === "donkey") for (let s = 0; s < 5; s += 1) { const q = s / 4; d.rect(Math.round(HX + 3 + (nx - HX - 3) * q), Math.round(HY - 3 + (ny - HY + 3) * q - 2), 2, 2, k.dark[2]); }
  const er = k.fur;
  if (k.ears === "donkey") { d.poly([[HX + 1, HY - 3], [HX + 2, HY - 14], [HX + 4.5, HY - 13], [HX + 4, HY - 3]], er); d.poly([[HX + 3, HY - 3], [HX + 6, HY - 13], [HX + 8, HY - 11.5], [HX + 5.5, HY - 2]], er); d.line(HX + 3.2, HY - 11, HX + 3.2, HY - 5, G.pink[1]); }
  if (k.ears === "deer") { for (const [s, o] of [[0, 0], [3.5, 1.5]]) { const bx2 = HX + 2 + s, by2 = HY - 4; d.line(bx2, by2, bx2 + o, by2 - 9, G.wood[2], 1.4); d.line(bx2 + o * 0.6, by2 - 5, bx2 - 3 + o, by2 - 8, G.wood[2], 1.2); d.line(bx2 + o * 0.8, by2 - 7, bx2 + 3 + o, by2 - 10, G.wood[2], 1.2); d.fx.push([bx2 + o, by2 - 10, G.leaf[3]], [bx2 - 3 + o, by2 - 9, G.leaf[3]], [bx2 + 3 + o, by2 - 11, G.leaf[2]]); } d.poly([[HX + 4, HY - 2], [HX + 9, HY - 4], [HX + 6, HY]], er); }
  if (k.ears === "wolf") { d.poly([[HX, HY - 3], [HX + 2, HY - 10], [HX + 5, HY - 4]], er); d.poly([[HX + 3, HY - 3], [HX + 6.5, HY - 9.5], [HX + 8, HY - 2]], er); }
  if (k.ears === "horse") { d.poly([[HX + 1, HY - 3], [HX + 2.5, HY - 8], [HX + 4, HY - 3]], er); }
  const [hr, hr2] = k.headR; d.ell(HX + 1, HY, hr, hr2, k.fur);
  const snout = id === "mount-wolf" ? [HX - 5, HY + 1.8, 4.2, 2.6] : id === "mount-deer" ? [HX - 4.5, HY + 2, 3.4, 2.6] : [HX - 4.6, HY + 2.2, 4, 3.2];
  d.ell(...snout, k.fur.map((c, j) => k.fur[Math.min(3, j + (id === "mount-wolf" ? 0 : 1))]));
  d.ell(snout[0] - snout[2] + 1.4, snout[1] - 0.6, 1.1, 0.9, k.dark, { edge: false });   // 코
  if (id === "mount-wolf" && act === "attack" && i > 1 && i < 5) { d.rect(Math.round(snout[0] - 3), Math.round(snout[1] + 1), 5, 2, hex("#8a2436")); d.px(snout[0] - 2, snout[1] + 1, W); d.px(snout[0] + 1, snout[1] + 1, W); }
  const shut = act === "idle" && i === 2, ex = Math.round(HX - 0.6), ey = Math.round(HY - 1);
  if (shut) d.rect(ex - 1, ey, 2, 1, INKC); else { d.rect(ex - 1, ey - 1, 2, 2, INKC); d.px(ex - 1, ey - 1, W); }
  // 꾸밈 — 투구 · 왕관 · 꽃 목걸이 · 도토리
  if (id === "mount-wolf") { d.poly([[HX - 3, HY - 3], [HX - 1, HY - 6], [HX + 5, HY - 6], [HX + 7, HY - 2]], G.steel); d.line(HX - 2, HY - 3, HX + 6, HY - 3, G.steel[3]); d.fx.push([HX + 2, HY - 5, G.ice[3]]); }
  if (id === "mount-drake") { const cx2 = HX + 1.5, cy2 = HY - 5; d.rect(Math.round(cx2 - 3), Math.round(cy2), 6, 2, G.gold[2]); for (const u of [-3, 0, 2.5]) d.rect(Math.round(cx2 + u), Math.round(cy2 - 2), 1, 2, G.gold[3]); d.fx.push([cx2, cy2 + 1, G.red[2]]); }
  if (id === "mount-deer") { const [p, q] = T(bx - rx + 4, by - 4); for (let s = 0; s < 5; s += 1) d.ell(p - 2 + s * 1.4, q + 2 + Math.abs(s - 2) * 0.6, 1.1, 1.1, s % 2 ? G.pink : ramp("#c89a14", "#ffd84c", "#fff2a8", "#ffffff"), { edge: false }); }
  if (id === "mount-boar") { d.line(HX - 3, HY + 3, HX + 4, HY - 1, G.red[1], 1); const [p, q] = [HX + 1, HY + 5]; d.ell(p, q, 1.8, 2, G.wood); d.ell(p, q - 1.6, 2.2, 1.1, ramp("#3c2414", "#5c3a20", "#7c5230", "#9c6c40")); }
  // 안장 천 · 안장
  const bl = k.blanket, s0 = T(SX - 6, SY - 0.5), s1 = T(SX + 7, SY - 0.5), s2 = T(SX + 6, SY + 6), s3 = T(SX - 5, SY + 6);
  d.poly([s0, s1, s2, s3], bl); d.line(...s2, ...s3, G.gold[2], 1); d.line(...T(SX - 3, SY - 1.5), ...T(SX + 4, SY - 1.5), G.wood[1], 2);
  // 가까운 다리
  for (const [u, front] of legs) drawLeg(u, front, false);
  d.outline(); for (const [u, v, col] of d.fx) d.px(u, v, col);
  return d.o;
}
export const MOUNTS = Object.keys(KIND);
export function mountSheet(id) {
  const N = L * HK, out = new Dots(N * 6, N * 4);
  ACT.forEach(([act, n], r) => { for (let i = 0; i < n; i += 1) out.blit(cell(id, act, i), i * N, r * N); });
  return out;
}
/** 장비창 · 상점 아이콘 — 대기 첫 칸을 몸에 맞춰 자른다(정사각) */
export function mountIcon(id, size = 48) {
  const c = cell(id, "idle", 0), b = c.bbox(), s = Math.max(b.x1 - b.x0, b.y1 - b.y0) + 4, o = new Dots(s, s);
  o.blit(c, Math.round(-b.x0 + (s - (b.x1 - b.x0 + 1)) / 2), Math.round(-b.y0 + (s - (b.y1 - b.y0 + 1)) / 2));
  return { dots: o, size };
}
