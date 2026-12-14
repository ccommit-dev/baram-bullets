// 초원 동료 (2026-12-14, 사용자: 릴스에 먼저 들어간 초원 그림을 게임에도 — "필요시 나노바나나2로 이미지 제작해서 마저 수정")
//   12-09 ~ 12-10 의 받은 도트 몸(Classic Hero 계열 · vendor/allies)을 초원 그림으로 바꾼다. 몸 이름(necro · captain …)은 그대로 둔다 —
//   동료 → 몸 짝(ALLY_LOOK)과 topdown-sprites.mjs 의 몸 → 탑뷰 캐릭터 짝이 이 이름을 쓴다. 이름이 가리키는 그림만 바뀐다.
//   몸 그림 두 갈래:
//     khan — 초원 전사 주인공 열하나(vendor/nanobanana/khan/<id>/side3.png). 주인공 옆 보기 시트와 같은 칸(hero-steppe.mjs cell: 자세 · 손 무기 · 휘두름 빛)을 쓴다.
//            주인공과 같은 그림이면 동료 쪽만 색을 바꾼다(12-09 와 같은 규칙). 무기는 동료 공격 방식에 맞춰 칼 · 창 · 활 · 지팡이 중 하나(몸 기본, look.kind 로 바꿈).
//     nb   — 사용자 나노바나나 2 시안에서 오린 한 장(vendor/nanobanana/hunter/reels/ — 소년 사수 · 지룡 기사 · 매 · 아기 늑대 · 텡그리 정령 · 텡그리 빛).
//            k-centroid 로 몸 키까지 줄이고, 동작은 own-derive 와 같은 최근접 재표본(늘이기 · 기울이기 · 옮기기)으로 그 한 장에서 파생한다(칸마다 그리지 않는다).
//   팩 동료 시트 = 8 × 4 칸(줄 = 대기 6 · 걷기 6 · 공격 8 · 피격 4), 칸 168 × 128 — 옛 80 × 61 과 같은 비율이라 게임은 바꿀 것이 없다(칸을 비율로 자른다).
//     점 1배 · 발 줄 122(옛 58/61 과 같은 자리) · 몸 가운데 x 84(공격 67 — 휘두름 · 찌르기가 칸 안에). 몸 키 71 ~ 94 점 = 칸 높이의 0.55 ~ 0.73(옛 동료 평균 0.61).
//   색은 몸마다 정한 옷 색 구간(band)만 동료 색(ALLY_LOOK h · s · v)으로 돌린다 — 외곽선 · 살색은 그대로, 무기는 색을 돌린 뒤에 그려 그대로.
//     회색 · 흰 털 몸(늑대 망토 · 흰 곰 망토)은 색상을 돌릴 수 없어 옅게 물들인다(tint: 채도 look.sa, 기본 0.35).
import sharp from "sharp";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { load, bodyInfo, cell, outline, IDLE, WALK, ATTACK, CX as HCX, FOOT as HFOOT } from "./hero-steppe.mjs";

const HERE = join(dirname(fileURLToPath(import.meta.url)), "vendor");
const CW = 168, CH = 128, COLS = 8, ROWS = 4, FOOT = 122, CX = 84, CXA = 67;
const COUNT = { idle: 6, walk: 6, attack: 8, hit: 4 };

const khan = (id, kind, band, o = {}) => ({ src: "khan", id, kind, band, ...o });
const nb = (file, h, band, o = {}) => ({ src: "nb", file, h, band, ...o });
/** band = [색상 시작, 끝(360 을 넘어가면 0 으로 이어짐), 최소 채도] · tint = 회색 털을 물들임 · skin: false = 살이 안 보이는 몸(살색 거르기 끔) */
const TINT = { tint: true };
const KNIGHT = nb("ally/earth-dragon-knight.png", 86, [8, 48, 0.3], { skin: false });
const CLOUD = nb("pet/tengri-cloud.png", 54, [140, 220, 0.15], { float: 6 });
const ORB = nb("pet/tengri-orb.png", 60, [150, 215, 0.2], { float: 6 });

/** 몸 21종(옛 이름) → 초원 그림. 옛 몸 · 역할을 따라 골랐다(지팡이 술사 → 푸른 모자 술사, 활 · 총 → 소년 사수, 방패 → 지룡 기사, 닌자 궁수 → 매 …) */
const BODIES = {
  necro: khan("azure", "staff", [170, 235, 0.3]),            // 강령술사 → 푸른 모자 술사(지팡이)
  mechanic: khan("storm", "staff", [175, 250, 0.25]),        // 정비공(북 · 연주 · 삽) → 깃털 관 무당
  captain: khan("dawn", "sword", [28, 62, 0.55]),            // 총사 대장 → 황금 갑옷 무사
  pirate: khan("obsidian", "sword", [340, 30, 0.35]),        // 해적 선장 → 검은 털모자 무사
  knife: khan("shadow", "sword", null, TINT),                // 단검 도적 → 늑대 망토 무사(회색 털을 물들임)
  armored: KNIGHT,                                           // 갑옷 단검수(방패) → 지룡 기사
  musket: nb("ally/young-archer.png", 80, [190, 250, 0.2]),  // 머스킷 병사 → 소년 사수
  spike: khan("ember", "spear", [330, 30, 0.4]),             // 가시 창병 → 붉은 투구 창병
  ogre: khan("crimson", "sword", [315, 25, 0.35]),           // 오우거(도끼) → 진홍 갑옷 무사
  rabbit: CLOUD,                                             // 토끼 → 텡그리 정령(솜털 구름)
  frog: CLOUD,                                               // 개구리(물 · 치유) → 텡그리 정령
  yellow: ORB,                                               // 노란 옷 모험가(천공 · 대지 · 숲 현자) → 텡그리 빛
  girl: khan("jade", "staff", [80, 175, 0.25]),              // 모험가 소녀(치유) → 비취 옷 약초꾼
  cannon: khan("fox", "bow", [5, 38, 0.6]),                  // 대포수(석궁 · 활) → 여우 망토 사냥꾼
  skeleton: khan("frost", "sword", null, TINT),              // 해골 검사 → 흰 곰 망토 검사
  fire: ORB,                                                 // 불타는 자 → 텡그리 빛(불빛으로 물들임)
  imp: nb("pet/wolf-pup.png", 56, [190, 240, 0.08]),         // 꼬마 악마(주먹) → 아기 늑대
  trident: khan("rose", "spear", [320, 25, 0.35]),           // 삼지창 도깨비 → 장미 옷 창병
  ninja: nb("pet/falcon.png", 58, [190, 240, 0.12], { attack: "pet/falcon-fly.png" }),   // 붉은 띠 닌자(활) → 매(공격 = 날개 펴고 덮치기)
  dwarf: KNIGHT,                                             // 드워프(망치 · 방패) → 지룡 기사
  hilda: khan("frost", "spear", null, TINT),                 // 뿔투구 방패수(창) → 흰 곰 망토 창병(망토를 진홍으로)
};

/** 동료 → 몸 · 색. h = 바꿀 색상(°), s · v = 채도 · 밝기 배율, sa = 물들일 채도, kind = 몸 기본 무기 대신(공격 방식이 다른 동료). 같은 몸끼리 색이 겹치지 않게 골랐다 */
const ALLY_LOOK = {
  necro: { sera: { h: 225 }, dodo: { h: 195, s: 0.7, v: 1.1 }, sisi: { h: 8 }, tide: { h: 165 }, abyss: { h: 276, v: 0.55 }, ember: { h: 42 }, "ember-ruby": { h: 335 } },
  mechanic: { volt: { h: 52 }, pipi: { h: 300 }, ash: { h: 0, s: 0, v: 0.8 }, gugu: { h: 25, v: 0.6, kind: "spear" } },
  captain: { luna: { h: 45 }, "luna-eclipse": { h: 262, v: 0.65 }, solar: { h: 25 }, rex: { h: 0 }, orion: { h: 204 }, "orion-nova": { h: 0, s: 0.1, v: 1.2 } },
  pirate: { nox: { h: 270 }, "nox-abyss": { h: 230, v: 0.6 }, coral: { h: 350, s: 0.55, v: 1.1, kind: "spear" } },
  knife: { mia: { h: 30 }, toto: { h: 90 }, kiki: { h: 205, kind: "bow" }, squirrel: { h: 8, v: 0.85, kind: "bow" } },
  armored: { garen: { h: 0 }, "garen-magma": { h: 15, v: 0.5 }, haha: { h: 215 }, rara: { h: 130 }, duck: { h: 48 }, coco: { h: 30 } },
  musket: { leon: { h: 350 }, "leon-frost": { h: 195, s: 0.4, v: 1.2 }, lulu: { h: 120 }, reed: { h: 160 } },
  spike: { ari: { h: 350 }, "ari-blaze": { h: 15 }, "season-1": { h: 270 }, "season-2": { h: 55, s: 0.6, v: 1.25 }, storm: { h: 220 }, phoenix: { h: 35 } },
  ogre: { bobo: { h: 117 }, blaze: { h: 5 }, titan: { h: 40, s: 0.5 }, bronn: { h: 15, v: 0.55 }, "bronn-iron": { h: 210, s: 0.25, v: 0.85 } },
  rabbit: { bunny: { h: 0, s: 0, v: 1.2 }, dot: { h: 210, s: 0.3, v: 1.1 }, bao: { h: 0, s: 0, v: 0.35 } },
  frog: { marina: { h: 200 }, brook: { h: 165 }, willow: { h: 117 } },
  yellow: { celes: { h: 260 }, sage: { h: 100 }, gaia: { h: 55 } },
  girl: { momo: { h: 120 }, aurora: { h: 175 }, ruby: { h: 350 } },
  cannon: { rocky: { h: 18 }, tempest: { h: 200 }, autumn: { h: 0, v: 1.1 } },
  skeleton: { frost: { h: 200, sa: 0.3 }, kong: { h: 35, sa: 0.35 }, onyx: { h: 0, s: 0, v: 0.55 } },
  fire: { pyro: { h: 28 }, inferno: { h: 320 }, cinder: { h: 200 } },
  imp: { cat: { h: 270 }, flint: { h: 25 } },
  trident: { leviathan: { h: 175 }, nana: { h: 215 }, pebble: { h: 30, s: 0.3, v: 1.1 } },
  ninja: { hawk: { h: 45 }, gale: { h: 150 } },
  dwarf: { anvil: { h: 210, s: 0.3, v: 1.15 }, birch: { h: 40, s: 0.3, v: 1.25 }, moss: { h: 85 } },
  hilda: { hilda: { h: 352, sa: 0.5 } },
};

/** 동료 id → { 몸, 색 } — make-retro-pack · build-allies · ally-portrait · topdown-sprites 가 이 목록을 돈다 */
export const VENDOR_ALLIES = Object.fromEntries(Object.entries(ALLY_LOOK).flatMap(([b, m]) => Object.entries(m).map(([id, look]) => [id, { ...BODIES[b], bodyId: b, look }])));

// ── 색
function hsv(r, g, b) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0;
  if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, mx ? d / mx : 0, mx / 255];
}
function rgb(h, s, v) {
  h = ((h % 360) + 360) % 360;
  const c = v * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = v - c;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return [r, g, b].map((t) => Math.round((t + m) * 255));
}
const clamp = (t) => Math.max(0, Math.min(1, t));
/** 얼굴 · 손 살색(좁게) — 금빛 갑옷 · 여우 털은 채도가 높아 빠진다 */
const isSkin = (h, s, v) => h >= 8 && h <= 38 && s >= 0.18 && s <= 0.58 && v > 0.45;
const inBand = (h, [a, b]) => (a <= b ? h >= a && h <= b : h >= a || h <= b);
/** 그림(RGBA 버퍼)의 옷 색을 동료 색으로 — 그 자리에서 바꾼다 */
function recolor(d, B, look) {
  const { h: H = 0, s: S = 1, v: Vm = 1, sa } = look;
  const base = B.band ? (B.band[0] <= B.band[1] ? (B.band[0] + B.band[1]) / 2 : ((B.band[0] + B.band[1] + 360) / 2) % 360) : 0;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 128) continue;
    const [h, s, v] = hsv(d[i], d[i + 1], d[i + 2]);
    if (v < 0.18 || (B.skin !== false && isSkin(h, s, v))) continue;   // 외곽선 · 살색
    let o = null;
    if (B.tint) { if (s < 0.18 && v > 0.35) o = rgb(H, sa ?? clamp(0.35 * S), clamp(v * Vm)); }
    else if (s >= B.band[2] && inBand(h, B.band)) { let dh = h - base; if (dh > 180) dh -= 360; if (dh < -180) dh += 360; o = rgb(H + dh, sa ?? clamp(s * S), clamp(v * Vm)); }
    if (o) { d[i] = o[0]; d[i + 1] = o[1]; d[i + 2] = o[2]; }
  }
}

// ── 칸 놓기
const sheetBuf = () => new Uint8Array(CW * COLS * CH * ROWS * 4);
/** 그림 p({w, h, d})를 칸 (col, row) 의 (left, top) 에 — 칸 밖은 자른다 */
function blit(S, p, col, row, left, top) {
  for (let y = 0; y < p.h; y++) {
    const ty = top + y; if (ty < 0 || ty >= CH) continue;
    for (let x = 0; x < p.w; x++) {
      const tx = left + x; if (tx < 0 || tx >= CW) continue;
      const i = (y * p.w + x) * 4; if (!p.d[i + 3]) continue;
      S.set(p.d.subarray(i, i + 4), (((row * CH + ty) * CW * COLS) + col * CW + tx) * 4);
    }
  }
}

// ── khan: 주인공 칸 그대로(피격 = 뒤로 젖히며 밀림)
const HIT = [{ s: -2, dx: -3 }, { s: -3, n: 1, dx: -5 }, { s: -2, dx: -3 }, { s: -1, dx: -1 }];
async function khanSheet(A) {
  const src = await load(join(HERE, "nanobanana", "khan", A.id, "side3.png")), I = bodyInfo(src);   // 손 · 허리는 원래 색에서 찾는다
  recolor(src.d, A, A.look);
  const kind = A.look.kind ?? A.kind, S = sheetBuf();
  const plan = { idle: IDLE, walk: WALK, attack: ATTACK[kind], hit: HIT };
  for (const [row, key] of ["idle", "walk", "attack", "hit"].entries()) {
    const mode = key === "hit" ? "idle" : key;
    for (let i = 0; i < COUNT[key]; i++) {
      const c = cell(src, I, mode, kind, plan[key][i % plan[key].length], false);
      blit(S, c, i, row, (key === "attack" ? CXA : CX) - HCX[mode], FOOT - HFOOT);
    }
  }
  return S;
}

// ── nb: 한 장 → k-centroid 로 줄이기 → 최근접 재표본 동작
/** 칸마다 덩어리 안 불투명 점을 밝기로 두 무리로 나눠 큰 무리의 평균 색 — 외곽선 · 면 색이 섞인 중간색이 덜 생긴다 */
async function kcentroid(file, scale) {
  const { data, info } = await sharp(file).ensureAlpha().trim({ threshold: 0 }).raw().toBuffer({ resolveWithObject: true });
  const W = Math.max(1, Math.round(info.width * scale)), H = Math.max(1, Math.round(info.height * scale)), d = new Uint8Array(W * H * 4);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x0 = Math.floor(i / scale), x1 = Math.max(x0 + 1, Math.floor((i + 1) / scale)), y0 = Math.floor(j / scale), y1 = Math.max(y0 + 1, Math.floor((j + 1) / scale));
    const pts = []; let n = 0;
    for (let y = y0; y < Math.min(y1, info.height); y++) for (let x = x0; x < Math.min(x1, info.width); x++) { n++; const k = (y * info.width + x) * 4; if (data[k + 3] >= 128) pts.push([data[k], data[k + 1], data[k + 2]]); }
    if (!pts.length || pts.length * 2 < n) continue;
    const lum = (p) => p[0] * 0.3 + p[1] * 0.59 + p[2] * 0.11;
    let c = [pts.reduce((a, p) => (lum(p) < lum(a) ? p : a)), pts.reduce((a, p) => (lum(p) > lum(a) ? p : a))], g = [];
    for (let it = 0; it < 4; it++) {
      g = [[], []];
      for (const p of pts) { const e = c.map((q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2); g[e[0] <= e[1] ? 0 : 1].push(p); }
      c = g.map((m, t) => (m.length ? [0, 1, 2].map((ch) => m.reduce((a, p) => a + p[ch], 0) / m.length) : c[t]));
    }
    const best = g[0].length >= g[1].length ? 0 : 1, o = (j * W + i) * 4;
    d.set([...c[best].map(Math.round), 255], o);
  }
  return { w: W, h: H, d };
}
/** 동작 칸 설계(오른쪽을 봄): [가로 배, 세로 배, 위쪽 앞 기울기, 앞 이동, 위 이동] — 키 50 점 기준값, 몸 키 비례로 키운다 */
const DERIVE = {
  idle: [[1, 1, 0, 0, 0], [1.01, 0.985, 0, 0, 0], [1.02, 0.97, 0, 0, 0], [1.025, 0.965, 0, 0, 0], [1.02, 0.97, 0, 0, 0], [1.01, 0.985, 0, 0, 0]],
  walk: [[0.98, 1.03, 1, 0, 2], [1, 1, 1, 0, 3], [1.04, 0.95, 1, 0, 0], [0.98, 1.03, 1, 0, 2], [1, 1, 1, 0, 3], [1.04, 0.95, 1, 0, 0]],
  attack: [[1, 1, 0, 0, 0], [0.97, 1.02, -2, -1, 0], [0.96, 1.03, -3, -2, 0], [1.08, 0.96, 4, 4, 0], [1.06, 0.97, 5, 6, 0], [1.03, 0.99, 3, 4, 0], [1.01, 1, 1, 2, 0], [1, 1, 0, 0, 0]],
  hit: [[1.04, 0.95, -3, -3, 0], [1.02, 0.97, -4, -5, 0], [1, 1, -2, -3, 0], [1, 1, -1, -1, 0]],
};
/** 뜨는 몸(정령)은 대기도 위아래로 떠다닌다 */
const FLOAT_IDLE = [0, 1, 2, 2, 1, 0];
/** 매 공격 — 앉은 칸 둘 · 날개 편 칸 다섯(날아올라 앞으로 덮침) · 앉은 칸 */
const SWOOP = [[1, 1, 0, 0, 0], [0.97, 1.02, -2, -1, 0], [1, 1, 0, 2, 6], [1, 1, 0, 6, 4], [1, 1, 0, 9, 1], [1, 1, 0, 7, 2], [1, 1, 0, 3, 4], [1, 1, 0, 0, 0]];
/** 그림 p 를 칸에 — 발 가운데(ax, ay)를 기준으로 [sx, sy, kx, dx, dy] 변형, k = 몸 키 / 50 */
function drawDerived(S, p, col, row, ax, ay, [sx, sy, kx, dx, dy], k) {
  kx *= k; dx *= k; dy *= k;
  for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
    const ly = (y + dy - ay) / sy, t = -ly / p.h, lx = (x - dx - ax - kx * t) / sx;
    const u = Math.floor(lx + p.w / 2), v = Math.floor(ly + p.h);
    if (u < 0 || v < 0 || u >= p.w || v >= p.h) continue;
    const i = (v * p.w + u) * 4; if (!p.d[i + 3]) continue;
    S.set(p.d.subarray(i, i + 4), (((row * CH + y) * CW * COLS) + col * CW + x) * 4);
  }
}
async function nbSheet(A) {
  const dir = join(HERE, "nanobanana", "hunter", "reels"), meta = await sharp(join(dir, A.file)).trim({ threshold: 0 }).toBuffer({ resolveWithObject: true });
  const scale = A.h / meta.info.height, prep = async (f) => { const p = await kcentroid(join(dir, f), scale); recolor(p.d, A, A.look); return outline(p); };
  const body = await prep(A.file), fly = A.attack ? await prep(A.attack) : null, k = A.h / 50, lift = A.float ?? 0, S = sheetBuf();
  for (const [row, key] of ["idle", "walk", "attack", "hit"].entries()) {
    for (let i = 0; i < COUNT[key]; i++) {
      let f = DERIVE[key][i], p = body;
      if (key === "attack" && fly) { f = SWOOP[i]; if (i >= 2 && i <= 6) p = fly; }
      if (key === "idle" && lift) f = [f[0], f[1], f[2], f[3], FLOAT_IDLE[i]];
      drawDerived(S, p, i, row, key === "attack" ? CXA + 6 : CX, FOOT - lift, f, k);
    }
  }
  return S;
}

/** 팩 동료 시트(sharp, 1344 × 512) */
export async function vendorAllySheet(id) {
  const A = VENDOR_ALLIES[id];
  const S = A.src === "khan" ? await khanSheet(A) : await nbSheet(A);
  return sharp(Buffer.from(S), { raw: { width: CW * COLS, height: CH * ROWS, channels: 4 } }).png();
}

/** 원래 자리 시트(2880 × 1096, 칸 360 × 274) — 팩 칸을 칸마다 최근접으로 키운다(스킨 팩을 꺼도 빈칸이 없게) */
export async function origSheet(id) {
  const small = await (await vendorAllySheet(id)).toBuffer(), comps = [];
  for (let r = 0; r < ROWS; r += 1) for (let c = 0; c < COLS; c += 1) {
    const cell = await sharp(small).extract({ left: c * CW, top: r * CH, width: CW, height: CH }).resize(360, 274, { kernel: "nearest" }).png().toBuffer();
    comps.push({ input: cell, left: c * 360, top: r * 274 });
  }
  return sharp({ create: { width: 2880, height: 1096, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(comps).webp({ lossless: true, effort: 5 });
}
