// 초원 전사 주인공 열하나 — 옆모습(DOM) 시트 (2026-12-14, 사용자: "캐릭터도 초원전사 관련 칼/창/활/지팡이 관련 캐릭터 리소스 · 기존 액션 애니메이션 모두 확장적으로 생각해서 추가 적용")
//   원본: scripts/retro/vendor/nanobanana/khan/<캐릭터>/side3.png — 사냥터 시트(chars-khan.mjs)와 같은 나노바나나 2 옆모습을 k-centroid 1/3 로 줄인 한 장(몸 76~88점, 빈손).
//   무기: khan/weapons/*.png(사냥터 손 무기와 같은 그림) 을 손 점에 쥐인다. 무기는 원래 도트 그대로(돌릴 때도 최근접 표본 — 흐림 없음).
//   동작은 한 장에서 파생한다(칸마다 따로 그리면 체형이 튄다):
//     대기 6 = 숨(허리 위 1줄 내림) · 걷기 6 = 다리 흔들기(허리 아래 기울이기) + 들썩임 · 공격 8 = 무기마다 다른 동작
//       칼 = 젖혀 들기 → 크게 베기(빛 궤적) → 거두기 · 창 = 당기기 → 찌르기(바람 줄) → 거두기
//       활 = 들기 → 시위 당기기(화살) → 놓기(시위 떨림) · 지팡이 = 치켜들기 → 끝에 빛 모으기 → 내밀어 쏘기
//     탄 모습(ride-*) = 엉덩이 아래를 잘라 앉히고 앞다리만 늘어뜨림, 걷기 = 대기 칸, 막기 4 = 무기를 비스듬히 앞에
//   이미 있는 파일 이름 그대로 덮는다(팩 manifest 는 바꾸지 않는다): <ride-><동작>[-<무기>]-<캐릭터>.webp, 무기 꼬리 없는 파일 = 그 캐릭터의 제 무기(hero-weapons NATIVE).
//   node scripts/retro/hero-steppe.mjs [캐릭터 ...]
//   동료(ally-vendor.mjs, 2026-12-14)도 같은 몸 · 무기 · 동작 칸(cell)을 쓴다 — 아래 export. 명령줄로 돌릴 때만 주인공 파일을 굽는다.
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import sharp from "sharp";
sharp.cache(false);   // 같은 파일을 읽고(칸 수) 다시 쓴다 — 캐시가 파일을 붙잡으면 Windows 에서 쓰기 실패

const SRC = "scripts/retro/vendor/nanobanana/khan", OUT = "public/skinpacks/retro/hero";
const HH = 150, FOOT = 149, SEAT = 134, CW = { idle: 76, walk: 76, guard: 76, attack: 94 }, CX = { idle: 40, walk: 40, guard: 40, attack: 32 };
/** 캐릭터 → 무기 꼬리 없는 파일의 무기(옛 받은 주인공의 제 무기 — hero-ext CHARS · hero-weapons NATIVE) */
const NATIVE = { obsidian: "sword", dawn: "sword", ember: "sword", frost: "spear", fox: "bow", crimson: "sword", storm: "sword", shadow: "sword", azure: "sword", rose: "spear", jade: "bow", yisunsin: "sword", tokugawa: "spear", eaglehunter: "bow", khanguard: "spear", khatun: "sword", windmage: "staff", hordegen: "spear", moonarcher: "bow", skygeneral: "sword", skyshaman: "staff", herder: "bow", spearling: "spear", wolfscout: "sword", herbshaman: "staff", blackbanner: "sword", stargazer: "staff", caravan: "spear", gwonyul: "bow", qijiguang: "sword", goldarrow: "bow", zhugeliang: "staff", yukimura: "spear" };
const KINDS = ["sword", "spear", "bow", "staff"];
const OL = [0x33, 0x19, 0x0c];

export const load = async (f) => { const { data, info } = await sharp(f).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { w: info.width, h: info.height, d: Uint8Array.from(data) }; };
const blank = (w, h) => ({ w, h, d: new Uint8Array(w * h * 4) });
const px = (p, x, y) => (x < 0 || y < 0 || x >= p.w || y >= p.h ? null : p.d.subarray((y * p.w + x) * 4, (y * p.w + x) * 4 + 4));
const solid = (p, x, y) => { const q = px(p, x, y); return !!q && q[3] > 0; };
const put = (p, x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < p.w && y < p.h) p.d.set(c.length === 4 ? c : [...c, 255], (y * p.w + x) * 4); };
const isSkin = (q) => { const [r, g, b] = q, mx = Math.max(r, g, b), mn = Math.min(r, g, b); return r > g && g > b && r > 120 && (mx - mn) / mx > 0.22 && r - b > 45; };

/** 몸 정보 — 상자 · 허리(50%) · 치맛단(82%) · 몸통 가운데 x(40~70% 줄 알파 중앙값) · 앞손(살색, 45~75% 줄 중 가장 앞) */
export function bodyInfo(p) {
  let x0 = p.w, x1 = -1, y0 = p.h, y1 = -1;
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (solid(p, x, y)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const H = y1 - y0 + 1, xs = [];
  for (let y = y0 + Math.round(H * 0.4); y < y0 + Math.round(H * 0.7); y++) for (let x = 0; x < p.w; x++) if (solid(p, x, y)) xs.push(x);
  xs.sort((a, b) => a - b);
  const cx = xs[xs.length >> 1], skin = [];
  for (let y = y0 + Math.round(H * 0.45); y <= y0 + Math.round(H * 0.75); y++) for (let x = 0; x < p.w; x++) { const q = px(p, x, y); if (q && q[3] && isSkin(q)) skin.push([x, y]); }
  // 앞손 = 살색 점 중 가장 앞(오른쪽) 덩어리 — 오른쪽 끝에서 4px 안 점들의 평균
  const xmax = skin.length ? Math.max(...skin.map(([x]) => x)) : cx + 6, near = skin.filter(([x]) => x >= xmax - 4);
  const hand = near.length ? [Math.round(near.reduce((s, [x]) => s + x, 0) / near.length), Math.round(near.reduce((s, [, y]) => s + y, 0) / near.length)] : [cx + 6, y0 + Math.round(H * 0.6)];
  return { x0, x1, y0, y1, H, cx, waist: y0 + Math.round(H * 0.5), hem: y0 + Math.round(H * 0.8), hand };
}

// 정수 변형(보간 없음) — 그림 b 에서 새 그림, 손 점도 같은 규칙으로
function warp(b, f) { const c = blank(b.w, b.h); for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) { const [sx, sy] = f(x, y); const q = px(b, sx, sy); if (q && q[3]) c.d.set(q, (y * b.w + x) * 4); } return c; }
/** 허리 위를 s 만큼 기울인다(맨 위가 s px, 앞 = +) · 허리 위 n 줄 내림(음수 = 늘임) · 치맛단 아래를 k 만큼 기울인다(발끝이 k px) */
function pose(b, I, { s = 0, n = 0, k = 0, dx = 0 }) {
  const top = I.y0, sh = (y) => (y < I.waist ? Math.round((s * (I.waist - y)) / Math.max(1, I.waist - top)) : 0);
  const lg = (y) => (y > I.hem ? Math.round((k * (y - I.hem)) / Math.max(1, I.y1 - I.hem)) : 0);
  const img = warp(b, (x, y) => { const yy = y < I.waist ? y - n : y; return [x - dx - sh(yy) - lg(y), yy]; });
  const at = ([x, y]) => { const yy = y < I.waist ? y + n : y; return [x + dx + (yy < I.waist ? Math.round((s * (I.waist - y)) / Math.max(1, I.waist - top)) : 0), yy]; };
  return { img, at };
}
function outline(b) {
  const c = { w: b.w, h: b.h, d: Uint8Array.from(b.d) };
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) if (!solid(b, x, y) && (solid(b, x - 1, y) || solid(b, x + 1, y) || solid(b, x, y - 1) || solid(b, x, y + 1))) c.d.set([...OL, 255], (y * b.w + x) * 4);
  return c;
}

// ── 무기 — 그림은 손잡이 위 · 날 아래(+y). θ = 날이 향하는 방향(도, 0 = 앞 · −90 = 위). grip = 쥐는 줄
const WGRIP = { sword: 5, spear: 12, staff: 8 };
const WEAP = {};
for (const k of KINDS) {
  const p = await load(join(SRC, "weapons", k + ".png"));
  if (k === "bow") {   // 시위(위 두 끝을 잇는 1px) — chars-khan 과 같게
    const top = (x) => { for (let y = 0; y < p.h; y++) if (p.d[(y * p.w + x) * 4 + 3]) return y; return -1; };
    let xl = 0; while (top(xl) < 0) xl++; let xr = p.w - 1; while (top(xr) < 0) xr--;
    const yl = top(xl), yr = top(xr);
    for (let x = xl + 1; x < xr; x++) { const y = Math.round(yl + ((yr - yl) * (x - xl)) / (xr - xl)), i = (y * p.w + x) * 4; if (!p.d[i + 3]) p.d.set([226, 214, 180, 255], i); }
    WEAP[k] = { p, gx: Math.floor(p.w / 2), gy: Math.floor(p.h / 2), str: [[xl, yl], [xr, yr]] };
  } else WEAP[k] = { p, gx: Math.floor(p.w / 2), gy: WGRIP[k] };
}
/** 무기를 (hx, hy) 에 θ 로 그린다 — 대상 칸마다 원본을 거꾸로 찾아 최근접 표본 */
function drawWeapon(c, kind, hx, hy, th) {
  const W = WEAP[kind], a = ((th - 90) * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a), R = Math.hypot(W.p.w, W.p.h) + 2;
  for (let y = Math.floor(hy - R); y <= hy + R; y++) for (let x = Math.floor(hx - R); x <= hx + R; x++) {
    const dx = x + 0.5 - hx, dy = y + 0.5 - hy, u = dx * ca + dy * sa, v = -dx * sa + dy * ca;   // 원본 축으로 되돌림
    const q = px(W.p, Math.floor(W.gx + 0.5 + u), Math.floor(W.gy + 0.5 + v)); if (q && q[3]) put(c, x, y, q);
  }
}
/** 무기 끝(날 끝) 좌표 */
function tipOf(kind, hx, hy, th) { const W = WEAP[kind], L = kind === "bow" ? 0 : W.p.h - W.gy, a = (th * Math.PI) / 180; return [hx + Math.cos(a) * L, hy + Math.sin(a) * L]; }

const LIGHT = [[255, 255, 255], [255, 240, 170], [255, 200, 90]];
/** 베기 빛 궤적 — 손을 축으로 반지름 r0~r1, 각 a0→a1(도) 사이 띠. 바깥일수록 짙은 금빛 */
function arc(c, hx, hy, r0, r1, a0, a1) {
  const n = Math.max(8, Math.abs(a1 - a0) / 3);
  for (let i = 0; i <= n; i++) { const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180, f = i / n; for (let r = r0; r <= r1; r += 0.7) { const t = (r - r0) / Math.max(1, r1 - r0); if (t < 1 - f * 0.9) continue; put(c, hx + Math.cos(a) * r, hy + Math.sin(a) * r, LIGHT[t > 0.75 ? 2 : t > 0.4 ? 1 : 0]); } }
}
function glow(c, x, y, r, col = [190, 150, 255]) { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = Math.hypot(i, j); if (d <= r) put(c, x + i, y + j, d < r * 0.45 ? [255, 255, 255] : d < r * 0.75 ? [235, 220, 255] : col); } }
function line(c, x0, y0, x1, y1, col) { const n = Math.max(1, Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 0; i <= n; i++) put(c, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, col); }
/** 화살(시위에서 앞으로) */
function arrow(c, x, y, len) { line(c, x, y, x + len, y, [150, 102, 56]); put(c, x + len + 1, y, [220, 226, 236]); put(c, x + len, y - 1, [220, 226, 236]); put(c, x + len, y + 1, [220, 226, 236]); put(c, x + 1, y - 1, [240, 240, 240]); put(c, x + 1, y + 1, [240, 240, 240]); }

/** 손을 무기 위에 다시 — 손 점 둘레 3px 의 살색 칸 */
function handOver(c, body, hx, hy) { for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const q = px(body, hx + i, hy + j); if (q && q[3] && isSkin(q)) put(c, hx + i, hy + j, q); } }

/** 앉은 몸 — 치맛단보다 조금 위(엉덩이) 아래는 몸통 가운데 앞쪽만 남기고 1px 앞으로 */
function seat(b, I) {
  const hip = I.y0 + Math.round(I.H * 0.72), c = blank(b.w, b.h);
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) { const q = px(b, x, y); if (!q || !q[3]) continue; if (y < hip) c.d.set(q, (y * b.w + x) * 4); else if (x >= I.cx && y < hip + 7) put(c, x + 1, y, q); }
  return { img: c, hip };
}

// ── 칸 설계: [몸 자세, 무기 각, 손 이동, 덧그림]
const IDLE = [0, 0, 1, 1, 1, 0].map((n) => ({ n }));
const WALK = [{ k: 3, n: 1, s: 1 }, { k: 1, n: 0, s: 1 }, { k: -1, n: -1, s: 1 }, { k: -3, n: 1, s: 1 }, { k: -1, n: 0, s: 1 }, { k: 1, n: -1, s: 1 }];
const GUARD = [{ s: -1 }, { s: -2, n: 1 }, { s: -2, n: 1 }, { s: -1 }];
/** 들고 있을 때 무기 각(날 방향) — 칼 · 창 · 지팡이는 위 앞, 활은 앞을 보게 세운다 */
const CARRY = { sword: -62, spear: -78, staff: -84, bow: 0 };
/** 막기 무기 각 — 2026-12-18 칼 -35 · 창 -40 · 지팡이 -50 에서 세웠다. 탄 막기 칸(76)에서 무기 끝이 오른쪽 끝을 넘어 잘렸다 */
const GUARD_TH = { sword: -58, spear: -68, staff: -68, bow: -20 };
/** 들 때 손 이동 — 활은 몸 앞으로 내밀어 쥔다(몸 위에 세우면 묻힌다) */
const CARRY_HD = { bow: [6, -2] };
/** 공격 8칸: 몸(s 기울기 · n 숙임 · dx 디딤) · th 무기 각 · hd 손 이동 · fx 덧그림 */
const ATTACK = {
  sword: [
    { th: -62 }, { s: -2, th: -120, hd: [-3, -4] }, { s: -3, n: -1, th: -150, hd: [-4, -6] },
    { s: 3, dx: 2, n: 1, th: -40, hd: [3, -2], fx: ["arc", -150, -40] }, { s: 4, dx: 3, n: 2, th: 30, hd: [5, 2], fx: ["arc", -120, 30] },
    { s: 3, dx: 3, n: 2, th: 55, hd: [4, 3], fx: ["arc", -20, 55] }, { s: 1, dx: 1, n: 1, th: 20, hd: [2, 1] }, { th: -40 },
  ],
  spear: [
    { th: -78 }, { s: -1, th: -10, hd: [-2, 0] }, { s: -2, th: 0, hd: [-6, 0] }, { s: -2, th: 0, hd: [-7, 0] },
    { s: 3, dx: 3, n: 1, th: 0, hd: [8, 0], fx: ["wind"] }, { s: 3, dx: 3, n: 1, th: 0, hd: [10, 0], fx: ["wind"] }, { s: 1, dx: 1, th: 0, hd: [3, 0] }, { th: -40 },
  ],
  bow: [
    { th: 0 }, { s: -1, th: 0, hd: [2, -3] }, { s: -1, th: 0, hd: [3, -3], fx: ["draw", 4] }, { s: -2, th: 0, hd: [3, -3], fx: ["draw", 8] },
    { s: -2, th: 0, hd: [3, -3], fx: ["draw", 10] }, { s: 1, dx: 1, th: 0, hd: [3, -3], fx: ["loose", 1] }, { th: 0, hd: [2, -2], fx: ["loose", 0] }, { th: 0 },
  ],
  staff: [
    { th: -84 }, { s: -1, n: -1, th: -100, hd: [-1, -6] }, { s: -2, n: -1, th: -100, hd: [-1, -9], fx: ["orb", 2] }, { s: -2, n: -1, th: -100, hd: [-1, -9], fx: ["orb", 4] },
    { s: 3, dx: 2, n: 1, th: -20, hd: [5, -3], fx: ["orb", 5] }, { s: 3, dx: 2, n: 1, th: -10, hd: [6, -2], fx: ["shot", 6] }, { s: 1, dx: 1, th: -30, hd: [3, -1], fx: ["orb", 2] }, { th: -70 },
  ],
};

/** 한 칸 — 원본 몸(1배)을 자세대로 바꾸고 무기 · 덧그림을 얹어 칸(cw × 150)에 몸 가운데 · 발을 맞춘다 */
export function cell(src, I, mode, kind, f, ride) {
  const P = 30, big = blank(src.w + P * 2, src.h + P * 2);   // 무기가 몸 밖으로 나갈 여백
  for (let y = 0; y < src.h; y++) big.d.set(src.d.subarray(y * src.w * 4, (y + 1) * src.w * 4), ((y + P) * big.w + P) * 4);
  const J = { ...I, x0: I.x0 + P, x1: I.x1 + P, y0: I.y0 + P, y1: I.y1 + P, waist: I.waist + P, hem: I.hem + P, cx: I.cx + P, hand: [I.hand[0] + P, I.hand[1] + P] };
  let { img, at } = pose(big, J, f);
  let footY = J.y1;
  if (ride) { const s = seat(img, J); img = s.img; footY = s.hip; }
  let [hx, hy] = at(J.hand); const hd = f.hd ?? (mode === "attack" ? [0, 0] : CARRY_HD[kind] ?? [0, 0]); hx += hd[0] + (kind === "bow" && mode === "attack" ? 6 : 0); hy += hd[1];
  const body = img, c = { w: img.w, h: img.h, d: Uint8Array.from(img.d) };
  const th = f.th ?? (mode === "guard" ? GUARD_TH[kind] : CARRY[kind]);
  const fx = f.fx ?? [];
  if (fx[0] === "arc") { const W = WEAP[kind]; arc(c, hx, hy, Math.max(4, W.p.h - W.gy - 14), W.p.h - W.gy + 2, fx[1], fx[2]); }
  if (fx[0] === "wind") { const [tx, ty] = tipOf(kind, hx, hy, th); for (const dy of [-4, 0, 4]) line(c, tx - 22 + Math.abs(dy) * 2, ty + dy, tx - 6, ty + dy, [255, 248, 220]); }
  drawWeapon(c, kind, hx, hy, th);
  if (kind === "bow") {   // 시위 당기기 · 화살 — 활 그림의 시위는 몸 쪽 끝 두 점을 잇는 선. 당기면 가운데를 뒤로
    const W = WEAP.bow, half = Math.floor(W.p.w / 2), top = [hx - 1, hy - half + 1], bot = [hx - 1, hy + half - 1];
    if (fx[0] === "draw") { const back = fx[1]; for (const e of [top, bot]) line(c, e[0], e[1], hx - 1 - back, hy, [236, 226, 190]); arrow(c, hx - 1 - back, hy, back + 10); }
    if (fx[0] === "loose") { for (const e of [top, bot]) line(c, e[0], e[1], hx - 1 + (fx[1] ? 2 : -1), hy, [236, 226, 190]); }
  }
  if (fx[0] === "orb" || fx[0] === "shot") { const [tx, ty] = tipOf(kind, hx, hy, th); glow(c, tx, ty, fx[1]); if (fx[0] === "shot") { glow(c, tx + 12, ty, 3, [150, 200, 255]); line(c, tx + 3, ty, tx + 9, ty, [235, 220, 255]); } }
  handOver(c, body, Math.round(hx), Math.round(hy));
  const o = outline(c);
  // 칸에 놓기 — 몸 가운데 = CX, 발(또는 엉덩이) = FOOT(SEAT)
  const cw = CW[mode], out = blank(cw, HH), ox = CX[mode] - J.cx, oy = (ride ? SEAT : FOOT) - footY;
  for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) { const q = px(o, x, y); if (q[3]) put(out, x + ox, y + oy, q); }
  return out;
}

export { KINDS, CW, CX, FOOT, HH, IDLE, WALK, ATTACK, outline };
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
const chars = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(NATIVE);
const FRAMES = { idle: 6, walk: 6, attack: 8, guard: 4 };
/** 캐릭터마다 굽는 파일 28장 — 서기 3동작 × 무기 4 + 탄 4동작 × 무기 4. 무기 꼬리 없는 파일 = 제 무기 */
const filesOf = (ch) => KINDS.flatMap((k) => { const t = k === NATIVE[ch] ? "" : "-" + k; return [...["idle", "walk", "attack"].map((m) => `${m}${t}-${ch}.webp`), ...["idle", "walk", "attack", "guard"].map((m) => `ride-${m}${t}-${ch}.webp`)]; });
for (const ch of chars) {
  const src = await load(join(SRC, ch, "side3.png")), I = bodyInfo(src);
  let n = 0;
  for (const file of filesOf(ch)) {
    const parts = file.slice(0, -(".webp".length + ch.length + 1)).split("-"), ride = parts[0] === "ride", mode = parts[ride ? 1 : 0];
    const kind = parts.find((p) => KINDS.includes(p)) ?? NATIVE[ch];
    if (!(mode in CW)) continue;
    const plan = mode === "attack" ? ATTACK[kind] : mode === "walk" ? (ride ? IDLE : WALK) : mode === "guard" ? GUARD : IDLE;
    const cw = CW[mode], count = FRAMES[mode];
    const comps = [];
    for (let i = 0; i < count; i++) { const c = cell(src, I, mode, kind, plan[i % plan.length], ride); comps.push({ input: await sharp(Buffer.from(c.d), { raw: { width: c.w, height: c.h, channels: 4 } }).png().toBuffer(), left: i * cw, top: 0 }); }
    await sharp({ create: { width: cw * count, height: HH, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(comps).webp({ lossless: true, effort: 4 }).toFile(join(OUT, file));
    n++;
  }
  console.log(ch, `${src.w}x${src.h}`, "hand", I.hand.join(","), "cx", I.cx, "files", n);
}
// 팩 manifest 에 이름표가 없는 캐릭터(여우 궁수는 탄 이름표가 없어 말 위에서 옛 기사로 보였다) — 같은 무기 캐릭터의 이름표 꼴을 본떠 더한다
const MF = "public/skinpacks/retro/manifest.json", m = JSON.parse(readFileSync(MF, "utf8"));
let added = 0;
for (const ch of chars) {
  const twin = Object.keys(NATIVE).find((o) => o !== ch && NATIVE[o] === NATIVE[ch] && Object.keys(m.hero).some((k) => k.startsWith("ride-") && k.endsWith("-" + o)));
  // 같은 제 무기 캐릭터가 없으면(지팡이 — 폭풍 · 청금은 제 무기가 칼이다, 2026-12-28 바람 술사 · 하늘 무당) 이름표 규칙대로 만든다:
  //   무기 꼬리 없는 이름표 = 칼, 무기 꼬리 없는 파일 = 제 무기(twin 으로 옮긴 이름표와 같은 꼴)
  if (!twin) {
    for (const mode of ["idle", "walk", "attack", "ride-idle", "ride-walk", "ride-attack", "ride-guard"]) for (const k of KINDS) {
      const nk = `${mode}${k === "sword" ? "" : "-" + k}-${ch}`;
      if (!(nk in m.hero)) { m.hero[nk] = `hero/${mode}${k === NATIVE[ch] ? "" : "-" + k}-${ch}.webp`; added++; }
    }
    continue;
  }
  for (const [k, v] of Object.entries(m.hero)) if (k.endsWith("-" + twin)) { const nk = k.slice(0, -twin.length) + ch; if (!(nk in m.hero)) { m.hero[nk] = v.slice(0, -(twin.length + 5)) + ch + ".webp"; added++; } }
}
if (added) { writeFileSync(MF, JSON.stringify(m, null, 1) + "\n"); console.log("manifest 이름표 +" + added); }
}
