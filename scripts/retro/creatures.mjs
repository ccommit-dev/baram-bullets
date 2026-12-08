// 산골 마을의 몬스터 — 열네 가지 몸을 처음부터 그린 우리 디자인. 마을 살림(항아리 · 등 · 볏단 · 맷돌 · 숯 · 연)에 깃든 것들이다.
// 좌표: 원점 = 두 발 사이 바닥, 위가 −y. 모두 왼쪽을 본다(게임이 오른쪽을 보게 다루는 종은 부르는 쪽이 뒤집는다).
import { Dots, INK, hex, ramp } from "./dots.mjs";

const W = hex("#fff8e8"), K = INK, BLUSH = hex("#ef8f80");
const R = {
  gourd: ramp("#4c6a2c", "#74983c", "#9cbd52", "#c5d978", "#e8efad"), leaf: ramp("#2d5a33", "#457d3f", "#6ba552", "#9ccc72"),
  clay: ramp("#5a2f25", "#85472f", "#ad6440", "#cf8857", "#e9b27e"), ash: ramp("#49474f", "#676570", "#8a8890", "#adabb0", "#cfcdcd"),
  paper: ramp("#a05a2a", "#dc9138", "#f7bd52", "#ffdf86", "#fff5c9"), ember: ramp("#7a2419", "#bb3b21", "#ea6a2c", "#ffa448", "#ffe08a"), moon: ramp("#5b5596", "#837fc0", "#aeacdf", "#d4d4f2", "#f6f4ff"),
  straw: ramp("#79551f", "#a87a2f", "#cfa246", "#eac76d", "#fbe8a6"), cone: ramp("#4a2c1e", "#70452b", "#97643c", "#ba8853", "#d8b078"), green: ramp("#2f4d2a", "#4b7038", "#6f9648", "#9aba63", "#c6da8d"),
  cap: ramp("#6e231f", "#a43a2d", "#cf5c41", "#e98a63", "#f8bd92"), stem: ramp("#927a5b", "#c0a780", "#ddc8a1", "#f1e2c2", "#fff6e0"),
  fox: ramp("#65341f", "#97532a", "#c67a3a", "#e6a35a", "#f7cb8b"), mist: ramp("#5d7c88", "#86a6ae", "#b0cacc", "#d6e6e3", "#f6fcf8"), coal: ramp("#1f1b26", "#322d3a", "#4a4452", "#676070", "#878091"), night: ramp("#271f47", "#3d326a", "#584b8e", "#7c70b2", "#a79dd6"),
  ink: ramp("#1c1d33", "#2b2f4d", "#41476c", "#5f6690", "#8990b4"), stone: ramp("#4f5355", "#6f7472", "#919790", "#b2b7ab", "#d4d6c8"), mill: ramp("#57504c", "#7a726b", "#9d958b", "#bfb8ab", "#dfd9cc"), deep: ramp("#27375a", "#3a527c", "#5775a0", "#82a0c0", "#b6cddd"),
  carp: ramp("#23477e", "#3269a4", "#4f93c4", "#85c0dd", "#c9ecf2"), dusk: ramp("#8a3223", "#c4552c", "#eb8440", "#fdb866", "#ffe6ad"), kite: ramp("#8c2a33", "#c4434a", "#e6706a", "#f5a394", "#fdd5c6"), wood: ramp("#3f281d", "#5f3f2a", "#86603e", "#ad8558"),
};

/** 배율 · 눌림 · 기울기 · 이동을 먹인 붓 — 같은 몸을 동작마다 다시 그린다 */
function brush(d, ox, oy, s, a) {
  const X = (x, y) => ox + (x * (1 + a.sq) + a.lean * -y * 0.1) * s + a.dx * s, Y = (y) => oy + (y * (1 - a.sq) - a.up) * s;
  return {
    s, a,
    ell: (x, y, rx, ry, r, o) => d.ell(X(x, y), Y(y), Math.max(0.8, rx * s * (1 + a.sq)), Math.max(0.8, ry * s * (1 - a.sq)), r, o),
    poly: (pts, r, o) => d.poly(pts.map(([x, y]) => [X(x, y), Y(y)]), r, o),
    line: (x0, y0, x1, y1, c, t = 1) => d.line(X(x0, y0), Y(y0), X(x1, y1), Y(y1), c, Math.max(1, Math.round(t * s))),
    dot: (x, y, c, w = 1, h = 1) => { if (s > 1.2) { w = Math.max(1, Math.round(w * s * 0.85)); h = Math.max(1, Math.round(h * s * 0.85)); } d.rect(Math.round(X(x, y) - (w - 1) / 2), Math.round(Y(y) - (h - 1) / 2), w, h, c); },
    /** 눈 — 흰자 · 눈동자 · 반짝임. 배율에 맞춰 점 수를 고르되 늘 또렷한 네모 점 */
    eye: (x, y, big = 1, col = K) => {
      const px = Math.round(X(x, y)), py = Math.round(Y(y)), u = Math.max(1, Math.round(big * s));
      if (a.hurt) { for (let k = -u; k <= u; k += 1) { d.px(px + k, py + k, col); d.px(px + k, py - k, col); } return; }
      if (a.blink) { d.rect(px - u, py, u * 2 + 1, 1, col); return; }
      d.rect(px - u, py - u - 1, u * 2 + 1, u * 2 + 2, W); d.rect(px - u, py - u, u + 1, u * 2, col); d.px(px - u, py - u, W);
      if (a.angry) d.line(px - u - 1, py - u - 1, px + u, py - u - 3, col);
    },
    mouth: (x, y, w = 2) => { const px = Math.round(X(x, y)), py = Math.round(Y(y)), n = Math.max(1, Math.round(w * s)); if (a.bite) { d.rect(px - n, py - 1, n * 2 + 1, 3 + Math.round(s), hex("#5c1f2b")); d.px(px - n + 1, py - 1, W); d.px(px + n - 1, py - 1, W); } else { d.rect(px - n + 1, py, n * 2 - 1, s > 1.2 ? 2 : 1, K); d.px(px - n, py - 1, K); d.px(px + n, py - 1, K); } },
    blush: (x, y) => { d.rect(Math.round(X(x, y)), Math.round(Y(y)), Math.max(2, Math.round(2 * s)), 1, BLUSH); },
  };
}
const feet = (b, c, w = 6) => { const k = b.a.step; b.ell(-w, -1.6 - Math.max(0, k) * 2, 3.6, 2.2, c); b.ell(w, -1.6 - Math.max(0, -k) * 2, 3.6, 2.2, c); };
/** 대장 장식 — 들꽃 · 잎을 엮은 관 */
const crown = (b, x, y, w, gold = R.paper) => { b.poly([[x - w, y], [x - w - 1, y - 7], [x - w * 0.45, y - 3.5], [x, y - 9], [x + w * 0.45, y - 3.5], [x + w + 1, y - 7], [x + w, y]], gold); b.dot(x, y - 4, hex("#d94a4a"), 2, 2); };

const BODY = {
  gourd(b, c) { feet(b, R.leaf, 5); b.ell(0, -10, 12, 9.5, c); b.ell(0, -22, 7.5, 7, c); b.line(1, -29, 3, -34, R.wood[2], 2); b.poly([[2, -31], [13, -36], [16, -30], [8, -28]], R.leaf); b.eye(-5, -23); b.eye(1.5, -23); b.blush(-6, -19.5); b.mouth(-2.5, -18.5, 1.4); b.line(3, -15, 6, -8, c[4]); },
  shroom(b, c) { feet(b, R.stem, 4.5); b.ell(0, -9, 8, 8.5, R.stem); b.ell(0, -20, 16, 10, c); b.poly([[-16, -18], [16, -18], [11, -14], [-11, -14]], R.stem, { tone: 1 }); for (const [x, y, r] of [[-8, -22, 2.4], [1, -26, 3], [9, -21, 2.2]]) b.ell(x, y, r, r * 0.8, R.stem, { edge: false, flat: true }); b.eye(-5, -9); b.eye(1, -9); b.mouth(-2, -4.5, 1.2); },
  straw(b, c) { feet(b, R.wood, 5); b.poly([[-12, -2], [-7, -15], [7, -15], [12, -2]], c); b.poly([[-7, -15], [-13, -32], [-6, -29], [-2, -35], [3, -29], [8, -34], [12, -29], [7, -15]], c); b.poly([[-8, -17], [8, -17], [8, -13.5], [-8, -13.5]], R.kite); for (const x of [-8, -4, 0, 4, 8]) { b.line(x, -2, x * 0.6, -12, c[1]); b.line(x * 0.7, -18, x * 0.95, -27, c[1]); } b.eye(-5, -22); b.eye(1.5, -22); b.mouth(-2, -9, 1.5); b.line(8, -15, 15, -10 - b.a.step * 2, c[2], 2); b.line(-8, -15, -15, -10 + b.a.step * 2, c[3], 2); },
  potcrab(b, c) { for (const k of [-1, 1]) for (let i = 0; i < 3; i += 1) b.line(k * (5 + i * 3), -5, k * (9 + i * 4), -(i === 1 ? b.a.step : -b.a.step) - 1, c[1], 2); b.ell(0, -14, 13, 11, c); b.poly([[-8, -24], [8, -24], [9, -28], [-9, -28]], c); b.ell(0, -28, 8, 2, [c[0], c[0], c[0]]); for (let x = -11; x <= 11; x += 2) b.dot(x, -16 + (x % 4 ? 1 : 0), c[4]); b.ell(-15, -13 - b.a.claw * 3, 5.5, 4.5, c); b.poly([[-21, -16 - b.a.claw * 5], [-14, -17 - b.a.claw * 4], [-18, -12 - b.a.claw * 3]], [K, K]); b.ell(15, -10, 4.5, 3.8, c); b.eye(-5, -28); b.eye(3, -28); b.mouth(-2, -10, 1.6); },
  moth(b, c) { const f = b.a.flap; b.poly([[3, -20], [17, -30 - f * 8], [22, -22 - f * 6], [15, -13], [4, -14]], c.wing); b.poly([[-3, -20], [-16, -31 - f * 8], [-21, -23 - f * 6], [-14, -13], [-4, -14]], c.wing); b.dot(-15, -22 - f * 5, c.glow[4], 2, 2); b.dot(15, -22 - f * 5, c.glow[4], 2, 2); b.poly([[-7, -27], [7, -27], [7, -24.5], [-7, -24.5]], R.wood); b.ell(0, -16, 8.5, 9.5, c.glow); b.line(-4, -24, -4, -8, c.glow[1]); b.line(4, -24, 4, -8, c.glow[1]); b.poly([[-5, -7], [5, -7], [4, -5], [-4, -5]], R.wood); b.line(0, -5, 0, -1, c.wing[2]); b.line(-3, -27, -7, -33, K); b.line(3, -27, 6, -33, K); b.dot(-7, -33, c.glow[3], 2, 2); b.dot(6, -33, c.glow[3], 2, 2); b.eye(-4, -17); b.eye(2, -17); b.mouth(-1, -12, 1); },
  cone(b, c) { for (const k of [-1, 1]) for (let i = 0; i < 2; i += 1) b.line(k * (4 + i * 5), -4, k * (8 + i * 5), -(i ? b.a.step : -b.a.step), R.wood[1], 2); b.ell(2, -13, 13, 11, c); for (let j = 0; j < 4; j += 1) for (let i = -3; i <= 3; i += 1) { const x = 3 + i * 4.4 + (j % 2) * 2.2, y = -21 + j * 4.6; if (((x - 2) / 12) ** 2 + ((y + 13) / 10) ** 2 < 0.86) { b.dot(x, y, c[4], 2, 1); b.dot(x, y + 1.4, c[0], 3, 1); } } b.ell(-9, -11, 6, 6, R.stem); b.eye(-11, -12); b.eye(-6, -12); b.mouth(-10, -7.5, 1); b.line(-9, -17, -13, -22, K); b.line(-6, -17, -6, -23, K); },
  fox(b, c, tip = R.straw) { const w = b.a.flap; b.poly([[9, -10], [17, -22 - w * 3], [26, -27 - w * 4], [27, -15 - w * 2], [17, -7]], tip); for (let k = 0; k < 4; k += 1) b.line(15 + k, -13 - k * 2, 23 + k * 0.8, -23 + k * 3 - w * 3, tip[1]); for (const [x, t] of [[-8, 1], [-3, -1], [6, -1], [11, 1]]) b.poly([[x - 2, -8], [x + 2, -8], [x + 1.5 - b.a.step * t * 2, 0], [x - 2 - b.a.step * t * 2, 0]], c, { tone: 1 }); b.ell(2, -11, 12, 6.5, c); b.ell(-10, -18, 8, 7, c); b.poly([[-17, -22], [-16, -32], [-10, -24]], c); b.poly([[-9, -24], [-4, -32], [-3, -22]], c); b.poly([[-14, -16], [-22, -13], [-13, -11]], R.stem); b.dot(-21, -13.5, K, 2, 2); b.eye(-12, -19); b.eye(-6, -19); if (b.a.bite) b.mouth(-15, -11, 1.4); b.ell(-6, -10, 4, 4, R.stem, { edge: false }); },
  pup(b, c, hot) { for (const [x, t] of [[-7, 1], [-2, -1], [5, -1], [9, 1]]) b.poly([[x - 2.2, -7], [x + 2.2, -7], [x + 2 - b.a.step * t * 2, 0], [x - 2 - b.a.step * t * 2, 0]], c, { tone: 1 }); b.line(11, -12, 16, -18 - b.a.flap * 3, c[2], 3); b.dot(16, -20 - b.a.flap * 3, hot[3], 3, 3); b.ell(2, -11, 11, 7.5, c); b.ell(-8, -19, 9, 8, c); b.poly([[-15, -24], [-18, -14], [-12, -17]], c); b.poly([[-4, -25], [1, -15], [-4, -17]], c); for (const l of [[-2, -14, 3, -10], [3, -10, 2, -6], [3, -10, 8, -12], [-7, -26, -5, -23]]) b.line(...l, hot[3]); b.eye(-12, -20); b.eye(-5, -20); b.ell(-10, -14.5, 4, 2.8, R.ash, { edge: false }); b.dot(-11, -16, K, 3, 2); b.mouth(-10, -13, 1); },
  kite(b, c) { const f = b.a.flap; for (let k = 0; k < 16; k += 1) b.dot(6 + k * 0.9 + Math.sin(k / 2 + f * 2) * 2, -8 + k * 0.55, c[3], 1, 1); for (const k of [5, 10, 15]) b.poly([[4 + k, -8 + k * 0.5], [8 + k, -11 + k * 0.5], [8 + k, -5 + k * 0.5]], R.paper); b.poly([[-20, -20 - f * 2], [0, -35], [21, -21 + f * 2], [1, -6]], c); b.poly([[-10, -20.5], [0, -28], [11, -20.5], [1, -13]], R.stem); b.line(0, -34, 1, -7, R.wood[1]); b.line(-19, -20 - f * 2, 20, -21 + f * 2, R.wood[1]); b.eye(-5, -22); b.eye(4, -22); b.mouth(0, -16.5, 1.5); },
  toad(b, c) { b.ell(-11, -2.5, 6, 3, c); b.ell(11, -2.5, 6.5, 3, c); b.ell(0, -10, 14.5, 9.5, c); b.ell(-2, -7, 10, 5.5, R.mist, { edge: false }); b.ell(-7, -19, 4.5, 4.5, c); b.ell(5, -19, 4.5, 4.5, c); b.eye(-8, -19.5); b.eye(4, -19.5); for (const [x, y] of [[9, -14], [11, -9], [2, -15]]) b.ell(x, y, 1.8, 1.5, c, { flat: true }); if (b.a.bite) { b.mouth(-4, -10, 4); b.line(-7, -9, -20, -8, hex("#e3606a"), 2); } else { b.line(-12, -11, 8, -11, c[0]); } b.poly([[2, -23], [10, -36], [13, -34], [6, -22]], R.wood); b.poly([[9, -35], [14, -40], [14, -33]], [K, K]); },
  cairn(b, c, moss = R.leaf) { feet(b, c, 6); const w = b.a.step; b.ell(0, -8, 14, 6.5, c); b.ell(-1 + w, -18, 11, 5.8, c); b.ell(1 - w, -27, 7.5, 5, c); for (let x = -10; x < 2; x += 1) b.dot(x, -13.4 + Math.abs(x + 4) * 0.28, moss[3], 1, 2); for (let x = -4; x < 5; x += 1) b.dot(x + 1 - w, -31.4 + Math.abs(x) * 0.25, moss[2], 1, 2); b.eye(-6 + w, -18.5); b.eye(1 + w, -18.5); b.mouth(-3, -8, 2); b.line(-13, -17, -18, -12 - b.a.claw * 8, c[1], 3); b.ell(-18, -11 - b.a.claw * 8, 3.5, 3, c); b.ell(15, -11, 3.5, 3, c); },
  mill(b, c) { for (const [x, t] of [[-9, 1], [9, -1]]) b.ell(x, -2.5 - Math.max(0, b.a.step * t) * 2, 4.5, 3, R.green); b.poly([[14, -5], [21, -2], [14, -8]], R.green); b.ell(1, -9, 16, 6, c); b.ell(1, -16, 14, 6.5, c); for (let k = 0; k < 7; k += 1) { const t = k / 6, x = -11 + t * 24; b.line(1, -19, x, -14 - Math.sin(t * 3.14) * -2, c[1]); } b.line(-12, -11.5, 14, -11.5, c[0]); b.ell(1, -20, 3, 1.6, [K, K]); b.line(10, -19, 10, -27, R.wood[2], 2); b.ell(-16, -13 - b.a.claw, 6, 5.5, R.green); b.eye(-19, -14 - b.a.claw); b.eye(-14, -14 - b.a.claw); b.mouth(-18, -10 - b.a.claw, 1); },
  carp(b, c) { const f = b.a.flap; b.poly([[12, -18], [25, -29 - f * 3], [21, -18], [25, -8 + f * 3]], c); b.poly([[-4, -25], [4, -34 - f * 2], [10, -25]], c); b.ell(0, -18, 15, 9, c); b.poly([[-2, -12], [4, -5 + f * 3], [7, -13]], c); for (let j = 0; j < 3; j += 1) for (let i = 0; i < 4; i += 1) b.dot(-1 + i * 4 + (j % 2) * 2, -22 + j * 4, c[4], 2, 1); b.ell(-9, -17, 5.5, 6, R.stem, { edge: false }); b.eye(-9, -20, 1.2); b.mouth(-13, -14, 1); b.line(-13, -13, -19, -8 - f * 2, R.paper[3]); b.line(-11, -12, -15, -5 - f * 2, R.paper[3]); },
  kiln(b, c) { feet(b, R.coal, 8); b.ell(0, -15, 17, 14.5, c); b.poly([[4, -27], [12, -25], [13, -36], [6, -36]], c); for (const l of [[-10, -23, -5, -23], [1, -25, 6, -25], [9, -17, 14, -17], [10, -9, 15, -9], [-15, -15, -12, -15]]) b.line(...l, c[0]); b.ell(-3, -9, 8, 6.5, R.ember); b.dot(-6, -8, W, 2, 2); b.dot(0, -8, W, 2, 2); b.eye(-9, -20); b.eye(-1, -20); for (let k = 0; k < 4; k += 1) b.ell(9 + k, -39 - k * 2.4 - b.a.flap, 2 + k * 0.5, 1.6 + k * 0.4, R.ash, { edge: false }); b.line(-16, -14, -22, -9 - b.a.claw * 8, c[1], 3); b.ell(-22, -8 - b.a.claw * 8, 4, 3.5, R.coal); b.ell(19, -10, 4, 3.5, R.coal); },
};
const M = (wing, glow) => ({ wing: R[wing], glow: R[glow] });
/** 게임 그림 id → [이름, 그리기]. 이름은 팩 texts 로도 쓴다 */
export const CAST = {
  slime: ["박둥이", (b) => BODY.gourd(b, R.gourd)], "sf-mushy": ["갓버섯", (b) => BODY.shroom(b, R.cap)], "sf-cyclops": ["볏단이", (b) => BODY.straw(b, R.straw)],
  goblin: ["옹기게", (b) => BODY.potcrab(b, R.clay)], "goblin-shaman": ["등불나방", (b) => BODY.moth(b, M("stem", "paper"))], "sf-eyeplant": ["솔방울벌레", (b) => BODY.cone(b, R.cone)],
  "sf-plant": ["풋솔벌레", (b) => BODY.cone(b, R.green)], "frost-wolf": ["안개여우", (b) => BODY.fox(b, R.mist, R.mist)], "shadow-wolf-clean": ["싸리여우", (b) => BODY.fox(b, R.fox)], "sf-bat": ["연가오리", (b) => BODY.kite(b, R.kite)],
  "skeleton-goblin": ["금간옹기게", (b) => BODY.potcrab(b, R.ash)], "sf-tentacle": ["먹물두꺼비", (b) => BODY.toad(b, R.ink)], "stone-troll": ["돌탑이", (b) => BODY.cairn(b, R.stone)], ogre: ["맷돌거북", (b) => BODY.mill(b, R.mill)],
  "magma-imp": ["숯강아지", (b) => BODY.pup(b, R.coal, R.ember)], "lava-drake": ["불씨나방", (b) => BODY.moth(b, M("kite", "ember"))], hellhound: ["잿불여우", (b) => BODY.fox(b, R.coal, R.ember)], "sf-dragon-red": ["불티연", (b) => BODY.kite(b, R.ember)],
  "storm-drake": ["달못잉어", (b) => BODY.carp(b, R.carp)], dragon: ["노을잉어", (b) => BODY.carp(b, R.dusk)], "void-imp": ["밤숯강아지", (b) => BODY.pup(b, R.night, R.moon)], "sf-ghost": ["달등나방", (b) => BODY.moth(b, M("deep", "moon"))], "armored-ogre": ["물이끼맷돌거북", (b) => BODY.mill(b, R.deep)],
};
/** 상점 펫 중 눈이 안 보이던 개구리 — 노랑 두꺼비 몸으로 */
export const PET_CAST = { "pet-frog": ["노랑 개구리", (b) => BODY.toad(b, R.straw)] };
export const BOSSES = {
  "moss-golem-clean": ["이끼 돌탑 할멈", (b) => { BODY.cairn(b, R.stone); crown(b, 1, -31, 5, R.leaf); }], "thorn-boar-king": ["볏단 장수", (b) => { BODY.straw(b, R.straw); crown(b, 0, -29, 8); }], "goblin-warlord": ["큰독 옹기게", (b) => { BODY.potcrab(b, R.clay); crown(b, 0, -32, 6); }],
  "moon-wolf-king-clean": ["달빛 싸리여우", (b) => { BODY.fox(b, R.mist, R.moon); crown(b, -9, -25, 5); }], "ancient-treant": ["천년 갓버섯", (b) => { BODY.shroom(b, R.green); crown(b, 0, -28, 6); }], "spider-queen": ["솔방울 여왕벌레", (b) => { BODY.cone(b, R.cone); crown(b, 3, -23, 6); }],
  "wolf-king-clean": ["무너진 맷돌거북", (b) => { BODY.mill(b, R.clay); crown(b, -16, -18, 4); }], "ruin-sentinel": ["돌탑 파수꾼", (b) => { BODY.cairn(b, R.clay, R.straw); crown(b, 1, -31, 5); }], minotaur: ["먹물두꺼비 대왕", (b) => { BODY.toad(b, R.ink); crown(b, -1, -22, 5); }],
  "flame-wyvern-clean": ["불티 큰연", (b) => { BODY.kite(b, R.ember); crown(b, 0, -33, 5); }], "magma-golem": ["숯가마 지기", (b) => BODY.kiln(b, R.ash)], "fire-demon": ["잿불 여우왕", (b) => { BODY.fox(b, R.coal, R.ember); crown(b, -9, -25, 5); }],
  "abyss-titan": ["달못 큰잉어", (b) => { BODY.carp(b, R.carp); crown(b, -5, -26, 5); }], "void-lich": ["밤등불 나방왕", (b) => { BODY.moth(b, M("night", "moon")); crown(b, 0, -28, 5); }], "bone-dragon": ["가라앉은 맷돌거북", (b) => { BODY.mill(b, R.deep); crown(b, -16, -18, 4, R.moon); }],
};

const REST = { sq: 0, lean: 0, dx: 0, up: 0, step: 0, flap: 0, claw: 0 };
/** 줄 = 대기 4 · 예비 2 · 공격 4 · 피격 2 (게임 몬스터 배치) */
const ROWS = [
  [{}, { sq: 0.03, flap: 0.6 }, { sq: 0.05, flap: 1, step: 0.2 }, { sq: 0.02, flap: 0.4 }],
  [{ sq: 0.08, lean: -0.8, dx: 1.5, claw: 0.4, angry: true, flap: 1 }, { sq: 0.12, lean: -1.3, dx: 3, claw: 1, angry: true, flap: 1.4 }],
  [{ sq: -0.05, lean: -0.4, dx: -1, up: 2, claw: 1, angry: true, step: 1, flap: 1 }, { sq: -0.04, lean: 1.6, dx: -5, up: 1, bite: true, angry: true, claw: 0.1, step: -1, flap: -0.6 }, { sq: 0.06, lean: 1.8, dx: -5, bite: true, angry: true, step: -1, flap: -0.4 }, { sq: 0.03, lean: 0.5, dx: -2, angry: true, flap: 0.3 }],
  [{ sq: 0.06, lean: -1.4, dx: 3, hurt: true, flap: -0.5 }, { sq: 0.02, lean: -0.6, dx: 1.5, hurt: true }],
];
export function drawOne(fn, n, s, ox, oy, pose) { const d = new Dots(n, n); fn(brush(d, ox, oy, s, { ...REST, ...pose })); return d; }
/** box = 원래 그림이 칸에서 차지한 자리(비율 x0 y0 x1 y1) — 크기 · 발 자리를 거기에 맞춰 게임의 간격표가 그대로 맞는다 */
export function creatureSheet(fn, n, box, flip) {
  const probe = drawOne(fn, 96, 1, 48, 80, {}).bbox(), pw = probe.x1 - probe.x0 + 3, ph = probe.y1 - probe.y0 + 3;
  const tw = (box.x1 - box.x0) * n, th = (box.y1 - box.y0) * n;
  const s = Math.max(0.72, Math.min(n / 56, Math.max(tw / pw, th / ph) * 0.97)), mid = (probe.x0 + probe.x1) / 2 - 48, low = probe.y1 - 80;
  const cx = ((box.x0 + box.x1) / 2) * n, ox = (flip ? n - cx : cx) - mid * s, oy = Math.min(n - 3, box.y1 * n - 1) - low * s;
  const out = new Dots(n * 4, n * 4);
  ROWS.forEach((row, j) => row.forEach((pose, i) => { const c = drawOne(fn, n, s, ox, oy, pose); c.outline(); out.blit(c, i * n, j * n, flip); }));
  return out.vivid(1.22, 1.07);
}
/** 굵은 외곽선 2D 판(creature-chibi.mjs)이 같은 동작 표를 쓴다 */
export { ROWS, REST, BODY, R as CRE_R, crown, M as mothColors };
