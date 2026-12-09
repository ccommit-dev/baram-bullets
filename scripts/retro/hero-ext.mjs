// 주인공 4판 — 받은 도트 주인공 넷 (2026-12-08, 사용자: 바깥 리소스 시안 중 "캐릭터는 7,2,3,4 … 수정반영")
//   기사 = Classic Knight(Disthron) · 바이킹 = Viking Shieldmaiden(DezrasDragons) · 무사 = Samurai(DezrasDragons). 모두 OGA CC0, 원본은 vendor/heroes.
//   2026-12-09 사용자: "무기 변경시에 캐릭터 변경이 아닌 캐릭터 인벤토리에서 변경되게, 캐릭마다 무기는 동일"
//     → 그림은 무기가 아니라 캐릭터(마이페이지 플레이어블 캐릭터, activeCharacter)로 고른다. 무기마다 다른 시트 이름표(idle-bow …)는
//       모두 그 캐릭터의 같은 파일을 가리킨다(manifest 에서 이름표 여럿 → 파일 하나). 캐릭터 이름은 texts.mjs 가 바꿔 부른다.
//   팩의 주인공 시트 이름 · 칸 수 · 칸 크기는 그대로(대기 · 걷기 6칸 76 × 150 · 공격 8칸 94 × 150 · 탄 방어 4칸). 원본 1px = 4px 로 키운다.
//   그림에 무기가 들어 있으니 팩 manifest 에 hideHeroWeapon 을 켠다(손 앵커 무기 그림을 숨김).
//   탄 모습(ride-*) — 2026-12-09 사용자: "탈것 애니메이션 어색" → 서 있는(걷는) 그림을 안장 위에 올리던 것을, 엉덩이 아래를 잘라
//     안장에 앉히고 앞다리만 옆구리로 늘어뜨린다(seated). 걷기 칸은 다리를 놀리지 않게 대기 칸을 쓴다(흔들림은 탈것 칸 값이 준다).
//   그림결 맞추기 — 2026-12-09 사용자: "캐릭터부터 풍이 안맞는데..? 맞춰줄수 있을까" → 캐릭터 12판(asset-mock-12) 추천대로:
//     모두 Classic Hero 계열 도트(41 × 30 칸 · 1px 검은 외곽선)로. 벡터였던 Golden Knight 를 빼고
//     황금 기사(dawn) = Esquire(umz) 를 금 갑옷으로 칠함 · 흑기사(obsidian) = Ninja(DezrasDragons) · 여우(fox) = Ranger(DezrasDragons).
//     유료 캐릭터(흑요석 · 새벽)가 기본 기사 색만 바꾼 모습이 되지 않게 실루엣이 다른 원본을 쓴다.
//   애니메이션 다듬기 — 2026-12-09 사용자: "캐릭터 애니메이션 어색한지 테스트후 수정해줘" → 칸마다 머리 자리 · 발을 재서(scratch sim)
//     · 발 줄은 Classic Hero 격자 공통 25줄(FOOT_ROW) — 예전엔 대기 칸 맨 아래 알파를 발로 잡아 삿갓 무사가 칼집 끝 탓에 12px 떠 있었다
//     · 대기 · 걷기 · 방어 칸은 머리를 대기 0칸 머리 자리에 맞춘다(headDx) — 뿔투구 방패수 걷기가 2px 옆으로 튀고 기사 칸 묶음이 칸마다 어긋났다
//     · 삿갓 무사 걷기 = 열 1(예전엔 걷기 · 뛰기 · 칼 뽑기 칸이 섞여 몸이 3px씩 튀었다) · 여우 궁수 공격 = 들기 → 당기기 → 놓기(열 3 의 넷째 칸 활 찌르기는 뺌)
//     · 사냥터 발 보정(footFix)은 팩에서 끈다 — ui/pixelMode.css (칼집 · 망토 · 뛰어오른 발을 발로 읽어 칸마다 최대 30px 옮겼다)
//   무기 바꿔 들기 — 2026-12-09 사용자: "캐릭터에 무기를 갈아꼇는데 변경안되는 현상 애니메이션 포함 수정 진행" → 위 "캐릭마다 무기는 동일"을 바꾼다.
//     캐릭터마다 칼 · 창 · 활 · 지팡이 든 시트를 따로 굽는다(scripts/retro/hero-weapons.mjs). 제 무기 시트는 예전 그대로(바이트 같음),
//     다른 무기는 원본 무기를 색으로 지우고 앞손에 받은 원본에서 오린 무기(지팡이는 그림)를 쥐인다. 공격은 대기 0칸 몸에 손 · 무기만 휘두른다(SWING).
//     파일 = <동작>-<무기>[-캐릭터].webp, 이름표 = 무기 없는 이름이 검. 게임은 src/titans/anim.ts skinWeapon 이 무기 이름표를 고른다
//   node scripts/retro/hero-ext.mjs   → public/skinpacks/retro/hero/*.webp + manifest(hero 이름표 · hideHeroWeapon)
import { existsSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { NATIVE, KINDS, FRONT, eraseWeapon, findGrip, liftHand, weaponArt, SWING, CARRY, compose, hiddenFrac, PAD } from "./hero-weapons.mjs";

const V = "scripts/retro/vendor/heroes";
const HW = 76, HA = 94, HH = 150, FOOT = 150, K = 4;
/** 앉은 칸의 엉덩이 줄 — 칸 바닥에서 16px 위. 그 아래로 앞다리가 탈것 옆구리에 늘어진다. 게임은 탄 칸을 16px(10.667%) 내려 그린다(ui/pixelMode.css) */
const SEAT = 134;
/** Classic Hero 격자(41 × 30) 칸의 발 줄 — 모든 원본이 25줄째(0부터 24)를 딛는다. 칼집 · 망토 끝은 그 아래로 늘어질 수 있어 재지 않고 고정 */
const FOOT_ROW = 25;
const CX = { idle: 40, walk: 40, guard: 40, attack: 32 };   // 몸 가운데 x — 공격 칸은 칼끝이 칸 안에 더 들어오게 조금 뒤로
const FRAMES = { idle: 6, walk: 6, attack: 8, guard: 4 };

// Classic Knight 는 칸이 고르지 않은 묶음 — 그림 덩어리 상자 [x, y, w, h] (알파 연결 성분, 위에서부터)
const KNIGHT = [[34, 5, 15, 19], [50, 5, 15, 19], [66, 5, 15, 19], [82, 6, 15, 18], [97, 5, 22, 17], [120, 8, 16, 16], [34, 27, 15, 19], [50, 25, 15, 20], [66, 25, 13, 21], [82, 27, 15, 19], [98, 24, 15, 21], [114, 26, 15, 20], [32, 47, 17, 22], [50, 49, 15, 20], [66, 51, 13, 19], [82, 48, 15, 21], [112, 51, 18, 18], [33, 76, 16, 17], [51, 75, 16, 16], [70, 75, 15, 14], [87, 76, 16, 16], [106, 75, 16, 16], [126, 75, 15, 14], [32, 97, 15, 19], [50, 98, 24, 18], [78, 98, 27, 18], [33, 119, 13, 19], [52, 119, 18, 19]];

/** 받은 주인공 여섯. hip = 엉덩이 줄(원본 칸 위에서, 그 줄부터 아래가 다리)· leg = 다리 줄 수 */
export const HEROES = {
  knight: { file: "classic-knight.png", atlas: KNIGHT, body: 7, hip: (h) => h - 4, leg: 4, idle: [0, 1, 2, 3, 2, 1], walk: [6, 7, 8, 9, 10, 11], attack: [0, 23, 23, 24, 25, 25, 24, 0], guard: [27, 27, 27, 27] },
  // Classic Hero 계열 41 × 30 칸(1px 격자선) — [열, 줄]. 열 0 = 대기 4칸 · 열 1 = 걷기 6칸 · 열 2 · 3 = 공격(시트마다 다름)
  valkyrie: { file: "valkyrie.png", grid: true, body: 16, hip: () => 21, leg: 3, idle: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 2], [0, 1]], walk: [[1, 0], [1, 1], [1, 2], [1, 3], [1, 4], [1, 5]], attack: [[0, 0], [2, 0], [3, 0], [3, 1], [3, 1], [3, 0], [2, 5], [0, 0]], guard: [[0, 0], [0, 1], [0, 2], [0, 3]] },
  samurai: { file: "samurai.png", grid: true, body: 17, hip: () => 21, leg: 3, idle: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 2], [0, 1]], walk: [[1, 0], [1, 1], [1, 2], [1, 3], [1, 4], [1, 5]], attack: [[0, 0], [3, 4], [3, 4], [3, 5], [3, 6], [3, 6], [3, 7], [0, 0]], guard: [[0, 0], [0, 1], [0, 2], [0, 3]] },
  // 종자 기사 — 열 3 = 칼 세우기 → 찌르기
  esquire: { file: "Esquire.png", grid: true, body: 15, hip: () => 22, leg: 3, idle: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 2], [0, 1]], walk: [[1, 0], [1, 1], [1, 2], [1, 3], [1, 4], [1, 5]], attack: [[0, 0], [3, 0], [3, 0], [3, 2], [3, 3], [3, 3], [3, 2], [0, 0]], guard: [[0, 0], [0, 1], [0, 2], [0, 3]] },
  // 닌자 — 열 2 = 뛰어 베기 · 내려 베기 · 휘두르기
  ninja: { file: "Ninja_1.png", grid: true, body: 16, hip: () => 22, leg: 3, idle: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 2], [0, 1]], walk: [[1, 0], [1, 1], [1, 2], [1, 3], [1, 4], [1, 5]], attack: [[0, 0], [2, 0], [2, 1], [2, 2], [2, 3], [2, 3], [3, 1], [0, 0]], guard: [[0, 0], [0, 1], [0, 2], [0, 3]] },
  // 레인저 — 열 3 = 활 들기(0) → 당기기(1) → 놓기(2) · 넷째 칸(3)은 활로 찌르는 근접이라 쏘기에 안 넣는다. 놓는 칸이 공격 가운데(4칸째)
  ranger: { file: "Archer_0.png", grid: true, body: 16, hip: () => 22, leg: 3, idle: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 2], [0, 1]], walk: [[1, 0], [1, 1], [1, 2], [1, 3], [1, 4], [1, 5]], attack: [[0, 0], [3, 0], [3, 1], [3, 1], [3, 2], [3, 2], [3, 0], [0, 0]], guard: [[0, 0], [0, 1], [0, 2], [0, 3]] },
};
/** 캐릭터(activeCharacter — 마이페이지 "플레이어블 캐릭터") → 받은 주인공 · 색. 이름은 texts.mjs WORLD 가 바꿔 부른다 */
export const CHARS = {
  default: { hero: "knight" },
  obsidian: { hero: "ninja" },
  dawn: { hero: "esquire", tint: "gold" },
  ember: { hero: "samurai" },
  frost: { hero: "valkyrie" },
  fox: { hero: "ranger" },
  // 2026-12-09 추가 6종(사용자: "캐릭터 종류 조금 더") — 받은 원본 여섯을 하나씩 새 색으로. 얻는 길은 src/titans/anim.ts CHARACTER_ACQUIRE
  //   통째 tint 는 얼굴까지 물들어 recolor 로 — 피부 · 외곽선은 그대로, 쇠(무채색)는 cast 색을 곱해 섞고, 색 있는 천 · 깃털은 hue 만큼 돌린다
  crimson: { hero: "knight", tint: { recolor: { cast: [255, 80, 70], mix: 0.7, hue: 45 } } },          // 진홍 기사 — 상점 보석
  storm: { hero: "ninja", tint: { recolor: { cast: [110, 150, 255], mix: 0.6, hue: 200 } } },        // 폭풍 닌자 — 환생 1회
  shadow: { hero: "samurai", tint: { recolor: { cast: [90, 80, 120], mix: 0.75, hue: 250, dim: 0.62, skin: false } } },   // 그림자 무사 — 삿갓까지 어둡게(삿갓이 살빛으로 잡혀 원래 무사와 같아 보였다) · 뽑기
  azure: { hero: "esquire", tint: { recolor: { cast: [120, 170, 255], mix: 0.6, hue: 170 } } },      // 청금 기사 — 뽑기
  rose: { hero: "valkyrie", tint: { recolor: { cast: [255, 150, 200], mix: 0.6, hue: 300 } } },      // 장미 방패수 — 뽑기
  jade: { hero: "ranger", tint: { recolor: { cast: [110, 230, 150], mix: 0.6, hue: 100 } } },        // 비취 궁수 — 사냥터 30층
};

const raw = async (img) => { const { data, info } = await sharp(img).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { data, w: info.width, h: info.height }; };
const png = (r) => sharp(r.data, { raw: { width: r.w, height: r.h, channels: 4 } }).png().toBuffer();
function crop(r, x, y, w, h) { const o = Buffer.alloc(w * h * 4); for (let j = 0; j < h; j += 1) r.data.copy(o, j * w * 4, ((y + j) * r.w + x) * 4, ((y + j) * r.w + x + w) * 4); return { data: o, w, h }; }

/** 원본 한 칸 → { 그림(1px), 몸 가운데 x, 발 y } */
async function frameOf(hero, src, f) {
  if (hero.atlas) { const [x, y, w, h] = hero.atlas[f]; return { img: crop(src, x, y, w, h), ax: hero.body, fy: h }; }
  const [c, r] = f, cell = crop(src, 1 + c * 41, 1 + r * 30, 40, 29);
  return { img: cell, ax: hero.body, fy: FOOT_ROW };
}

/** 머리 본 — 대기 0칸에서 몸 가운데 −8 ~ +4 열(오른손 무기 빼고)의 맨 위 10줄. [x, y, r, g, b] */
function headTemplate(hero, fr) {
  const r = fr.img, x0 = Math.max(0, hero.body - 8), x1 = Math.min(r.w, hero.body + 5), a = (x, y) => r.data[(y * r.w + x) * 4 + 3];
  let top = -1; for (let y = 0; y < r.h && top < 0; y += 1) for (let x = x0; x < x1; x += 1) if (a(x, y)) { top = y; break; }
  const t = []; for (let y = top; y < Math.min(r.h, top + 10); y += 1) for (let x = x0; x < x1; x += 1) if (a(x, y)) { const i = (y * r.w + x) * 4; t.push([x, y, r.data[i], r.data[i + 1], r.data[i + 2]]); }
  return t;
}
/** 발 줄 바로 위(24줄)에서 몸 가운데 ±9 열 알파의 왼끝 · 오른끝 가운데 — 뛰어올라 발이 없으면 null */
function feetMid(hero, fr) {
  const r = fr.img, y = FOOT_ROW - 1, xs = [];
  for (let x = Math.max(0, hero.body - 9); x <= Math.min(r.w - 1, hero.body + 9); x += 1) if (r.data[(y * r.w + x) * 4 + 3]) xs.push(x);
  return xs.length ? (Math.min(...xs) + Math.max(...xs)) / 2 : null;
}
/** 칸 그림에서 머리 본이 가장 잘 겹치는 가로 어긋남(원본 px). 같은 색 +1 · 빈칸 −0.5 · 다른 색 −0.3, 같으면 덜 움직인 쪽 */
function headDx(tpl, fr) {
  const r = fr.img; let best = -Infinity, bx = 0, bd = 0;
  for (let dy = -6; dy <= 6; dy += 1) for (let dx = -8; dx <= 8; dx += 1) {
    let sc = 0;
    for (const [x, y, R, G, B] of tpl) {
      const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= r.w || Y >= r.h) { sc -= 0.5; continue; }
      const i = (Y * r.w + X) * 4; if (!r.data[i + 3]) { sc -= 0.5; continue; }
      sc += Math.abs(r.data[i] - R) + Math.abs(r.data[i + 1] - G) + Math.abs(r.data[i + 2] - B) < 30 ? 1 : -0.3;
    }
    const d = Math.abs(dx) + Math.abs(dy);
    if (sc > best || (sc === best && d < bd)) { best = sc; bx = dx; bd = d; }
  }
  return bx;
}

/** 앉은 칸 — 엉덩이 줄 아래는 몸 가운데 앞쪽(앞다리 · 칼끝)만 남긴다. 뒷다리 · 방패 아래 · 늘어진 무기는 탈것 몸 뒤라 지운다.
 *  앞다리는 무릎을 앞으로 내밀게 한 칸(황금 기사는 4px) 앞으로 민다 — 안장에 걸터앉아 옆구리로 늘어진 다리. 발 y = 엉덩이 줄 */
function seated(hero, fr) {
  const pt = fr.padT ?? 0, r = fr.img, hip = Math.min(r.h, hero.hip(fr.fy - pt) + pt), ax = Math.round(fr.ax), out = Buffer.alloc(r.w * r.h * 4);
  r.data.copy(out, 0, 0, hip * r.w * 4);
  const L = Math.min(hero.leg, r.h - hip), push = 1;
  for (let y = 0; y < L; y += 1) for (let x = ax; x < r.w; x += 1) {
    const i = ((hip + y) * r.w + x) * 4; if (r.data[i + 3] === 0) continue;
    const dx = x + push; if (dx >= r.w) continue;
    r.data.copy(out, ((hip + y) * r.w + dx) * 4, i, i + 4);
  }
  return { ...fr, img: { data: out, w: r.w, h: r.h }, fy: hip };
}

/** 칸 하나 그리기 — 1px 그림을 K 배로 키워 몸 가운데 · 발을 칸 기준에 놓고, 칸 밖은 자른다 */
async function cellOf(fr, mode, foot = FOOT) {
  const cw = mode === "attack" ? HA : HW;
  const k = fr.k ?? K;
  const big = k === 1 ? fr.img.data : await sharp(await png(fr.img)).resize(fr.img.w * k, fr.img.h * k, { kernel: "nearest" }).raw().toBuffer();
  const B = { data: big, w: fr.img.w * k, h: fr.img.h * k };
  let left = Math.round(CX[mode] - fr.ax * k), top = foot - fr.fy * k;
  const sx = Math.max(0, -left), sy = Math.max(0, -top), ex = Math.min(B.w, cw - left), ey = Math.min(B.h, HH - top);
  const part = crop(B, sx, sy, ex - sx, ey - sy);
  return { input: await png(part), left: left + sx, top: top + sy };
}

async function framesFor(id, mode) {
  const hero = HEROES[id];
  const src = await raw(join(V, hero.file));
  const frames = await Promise.all(hero[mode].map((f) => frameOf(hero, src, f)));
  // 대기 · 걷기 · 방어 칸은 머리를 대기 0칸 자리에. 공격 칸은 원본의 물러섬 · 내딛음(머리만 또는 발만 움직임)을 살리고,
  // 머리와 발이 같은 쪽으로 같이 옮겨진 만큼(원본 칸 안 배치가 다른 것 — 여우 궁수 활 들기 2px · 황금 기사 방패 들기 1px)만 되돌린다
  const i0 = await frameOf(hero, src, hero.idle[0]), tpl = headTemplate(hero, i0);
  if (mode !== "attack") return frames.map((fr) => ({ ...fr, ax: fr.ax + headDx(tpl, fr) }));
  if (!hero.grid) return frames;
  const f0 = feetMid(hero, i0);
  return frames.map((fr) => {
    const h = headDx(tpl, fr), f = feetMid(hero, fr);
    if (f === null || f0 === null || !h || Math.sign(h) !== Math.sign(f - f0)) return fr;
    return { ...fr, ax: fr.ax + Math.sign(h) * Math.floor(Math.min(Math.abs(h), Math.abs(f - f0))) };
  });
}

const srcs = new Map();
async function srcOf(id) { if (!srcs.has(id)) srcs.set(id, await raw(join(V, HEROES[id].file))); return srcs.get(id); }
let ARTS = null;
/** 무기 그림 묶음(hero-weapons.mjs) — 받은 원본 칸에서 오린다 */
async function arts() {
  if (ARTS) return ARTS;
  for (const id of Object.keys(HEROES)) await srcOf(id);
  const frame = (id, f) => { const hero = HEROES[id], src = srcs.get(id); if (hero.atlas) { const [x, y, w, h] = hero.atlas[f]; return { img: crop(src, x, y, w, h), ax: hero.body, fy: h }; } const [c, r] = f; return { img: crop(src, 1 + c * 41, 1 + r * 30, 40, 29), ax: hero.body, fy: FOOT_ROW }; };
  ARTS = weaponArt(frame);
  return ARTS;
}
/** 제 무기가 아닌 무기를 든 칸 — { back, body, front, hand(네 층), ax, fy, padT }. 몸 맞춤(headDx)은 무기를 지운 몸으로 잰다 */
async function weaponFrames(id, mode, kind) {
  const hero = HEROES[id], src = await srcOf(id), art = (await arts())[kind], front = !!FRONT[kind];
  const i0 = await frameOf(hero, src, hero.idle[0]), e0 = eraseWeapon(id, i0.img), b0 = { ...i0, img: e0.img }, tpl = headTemplate(hero, b0);
  const g0 = findGrip(id, b0.img, i0.fy, e0.removed);
  if (!g0) throw new Error(`${id}: 대기 0칸에서 앞손을 못 찾음`);
  if (mode === "attack") {
    // 대기 0칸 몸에서 앞손을 떼어 무기와 같이 옮긴다 — 몸은 그대로, 손 · 무기가 동작을 맡는다
    const { body, hand } = liftHand(id, b0.img, g0);
    return SWING[kind].map(([name, dx, dy, gl]) => {
      const c = compose(body, art[name], { x: g0.x + dx, y: g0.y + dy }, hand.map(([x, y, ...rest]) => [x + dx, y + dy, ...rest]), gl, front);
      return { ...c, ax: i0.ax + PAD.l, fy: i0.fy + PAD.t, padT: PAD.t };
    });
  }
  const frames = await Promise.all(hero[mode].map((f) => frameOf(hero, src, f)));
  return frames.map((fr) => {
    const e = eraseWeapon(id, fr.img), b = { ...fr, img: e.img }, hdx = headDx(tpl, b), g = findGrip(id, b.img, fr.fy, e.removed);
    // 손을 찾으면 손을 무기 위 층으로(몸 앞 무기도 손이 덮는다), 못 찾으면(돌아선 칸 · 손이 가려진 칸) 대기 0칸 손 자리를 머리 따라 옮긴다
    const lifted = g ? liftHand(id, b.img, g) : null, a = art[CARRY[kind]], body = lifted ? lifted.body : b.img;
    // 손이 몸 안쪽에 있는 칸(걷기 앞발 칸)은 몸 뒤 무기가 거의 다 가려진다 — 손과 무기를 같이 앞으로(최대 4칸) 내민다.
    // 칸(76px = 원본 19칸) 오른쪽 끝을 넘으면 잘리니 그 안에서만. 그래도 가려지면 이 칸은 무기를 몸 앞(손 아래)에 든다
    //   손을 못 찾은 칸(돌아선 칸)은 내밀지 않고 몸 앞 · 뒤만 고른다
    const at = g ?? { x: g0.x + hdx, y: g0.y };
    let dx = 0, over = front;
    if (!front && !a.front) {
      const cellR = fr.ax + hdx + (HW - CX[mode]) / K - 1, maxDx = Math.min(lifted ? 4 : 0, cellR - (at.x + a.w - 1 - a.gx));
      while (dx < maxDx && hiddenFrac(body, a, { x: at.x + dx, y: at.y }) > 0.4) dx += 1;
      if (maxDx < 0) dx = maxDx;
      over = hiddenFrac(body, a, { x: at.x + dx, y: at.y }) > 0.4;
    }
    const c = compose(body, a, { x: at.x + dx, y: at.y }, lifted ? lifted.hand.map(([x, y, ...rest]) => [x + dx, y, ...rest]) : null, 0, over);
    return { ...c, ax: fr.ax + hdx + PAD.l, fy: fr.fy + PAD.t, padT: PAD.t };
  });
}

const sheets = new Map();
/** 주인공 · 동작 시트(png 버퍼). ride 면 앉은 칸(걷기는 대기 칸으로). kind 가 제 무기가 아니면 { back, body, front, hand } 네 장 */
async function sheet(id, mode, ride, kind) {
  if (kind && kind !== NATIVE[id]) return weaponSheet(id, mode, ride, kind);
  const key = id + "/" + mode + (ride ? "/ride" : "");
  if (sheets.has(key)) return sheets.get(key);
  const n = FRAMES[mode], cw = mode === "attack" ? HA : HW;
  let frames = await framesFor(id, ride && mode === "walk" ? "idle" : mode);
  if (ride) frames = frames.map((f) => seated(HEROES[id], f));
  const comps = [];
  for (let i = 0; i < n; i += 1) { const c = await cellOf(frames[i % frames.length], mode, ride ? SEAT : FOOT); comps.push({ ...c, left: c.left + i * cw }); }
  const buf = await sharp({ create: { width: cw * n, height: HH, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(comps).png().toBuffer();
  sheets.set(key, buf);
  return buf;
}
async function weaponSheet(id, mode, ride, kind) {
  const key = id + "/" + mode + (ride ? "/ride" : "") + "/" + kind;
  if (sheets.has(key)) return sheets.get(key);
  const n = FRAMES[mode], cw = mode === "attack" ? HA : HW;
  let frames = await weaponFrames(id, ride && mode === "walk" ? "idle" : mode, kind);
  const layer = async (pick) => {
    const comps = [];
    for (let i = 0; i < n; i += 1) {
      let fr = frames[i % frames.length]; fr = { img: fr[pick], ax: fr.ax, fy: fr.fy, padT: fr.padT };
      if (ride) fr = seated(HEROES[id], fr);
      const c = await cellOf(fr, mode, ride ? SEAT : FOOT); comps.push({ ...c, left: c.left + i * cw });
    }
    return sharp({ create: { width: cw * n, height: HH, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(comps).png().toBuffer();
  };
  const out = { back: await layer("back"), body: await layer("body"), front: await layer("front"), hand: await layer("hand") };
  sheets.set(key, out);
  return out;
}
/** 금 갑옷 — 채도 낮은 회색 칸(투구 · 갑옷)만 밝기 따라 금빛 4단으로. 깃털 · 방패 · 살색 · 외곽선 · 하얀 칼날은 그대로 */
const GOLD = [[255, 244, 160], [250, 212, 70], [214, 160, 40], [150, 102, 26]];   // 노란 쪽 금 — 주황이면 살색 얼굴과 섞인다
async function goldify(buf) {
  const r = await raw(buf);
  for (let i = 0; i < r.data.length; i += 4) {
    if (!r.data[i + 3]) continue;
    const mx = Math.max(r.data[i], r.data[i + 1], r.data[i + 2]), mn = Math.min(r.data[i], r.data[i + 1], r.data[i + 2]);
    if (mx - mn > 30 || mx < 60 || mx > 235) continue;
    const L = mx / 255, g = GOLD[L > 0.66 ? 0 : L > 0.46 ? 1 : L > 0.3 ? 2 : 3];
    r.data[i] = g[0]; r.data[i + 1] = g[1]; r.data[i + 2] = g[2];
  }
  return png(r);
}
/** 갑옷 · 옷만 다시 칠하기 — 피부(살빛) · 진한 외곽선은 둔다 */
async function recolored(buf, { cast, mix, hue, dim = 1, skin = true }) {
  const r = await raw(buf), d = r.data;
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const R = d[i], G = d[i + 1], B = d[i + 2], mx = Math.max(R, G, B), mn = Math.min(R, G, B), l = (mx + mn) / 510, s = mx === mn ? 0 : (mx - mn) / (255 - Math.abs(mx + mn - 255));
    if (l < 0.16) continue;                                                     // 외곽선
    if (skin && R > G && G > B && R - B > 40 && R - B < 150 && G - B >= 30 && R >= 180 && B >= 60) continue;   // 살빛(밝은 살구빛 — 채도는 보지 않는다: 밝은 살빛은 HSL 채도가 높다)
    let o;
    if (s < 0.2) o = [0, 1, 2].map((c) => d[i + c] * (1 - mix) + (d[i + c] * cast[c] / 255) * mix * 1.25);   // 쇠 · 흰 천 — 색 곱해 섞기(조금 밝게)
    else {                                                                       // 색 있는 천 · 깃털 — 색상만 돌린다
      let h = mx === R ? ((G - B) / (mx - mn)) % 6 : mx === G ? (B - R) / (mx - mn) + 2 : (R - G) / (mx - mn) + 4;
      h = ((h * 60 + hue) % 360 + 360) % 360;
      const C = (1 - Math.abs(2 * l - 1)) * s, X = C * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - C / 2;
      const [a, b, c] = h < 60 ? [C, X, 0] : h < 120 ? [X, C, 0] : h < 180 ? [0, C, X] : h < 240 ? [0, X, C] : h < 300 ? [X, 0, C] : [C, 0, X];
      o = [(a + m) * 255, (b + m) * 255, (c + m) * 255];
    }
    for (let c = 0; c < 3; c += 1) d[i + c] = Math.max(0, Math.min(255, Math.round(o[c] * dim)));
  }
  return sharp(d, { raw: { width: r.w, height: r.h, channels: 4 } });
}
async function tinted(buf, tint) {
  if (!tint) return sharp(buf);
  if (tint.recolor) return recolored(buf, tint.recolor);
  if (tint === "gold") return sharp(await goldify(buf));
  return tint === "dark" ? sharp(buf).modulate({ brightness: 0.55, saturation: 0.5 }) : sharp(buf).tint(tint);
}

/** 초상(96 × 96) — 기사 머리 ~ 가슴을 6배로 */
async function portrait() {
  const src = await raw(join(V, HEROES.knight.file)), [x, y, w] = KNIGHT[0], head = crop(src, x, y, w, 16);
  const big = await sharp(await png(head)).resize(w * 6, 96, { kernel: "nearest" }).png().toBuffer();
  return sharp({ create: { width: 96, height: 96, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite([{ input: big, left: Math.round((96 - w * 6) / 2), top: 0 }]).webp({ lossless: true });
}

/** 팩 주인공 이름표 모두 → 캐릭터마다 받은 주인공 한 명. 무기 꼬리(-bow · -spear · -staff)는 보지 않고 같은 파일을 가리킨다.
 *  keys = 팩 hero 이름표 목록(hero-chibi 가 만든 것). 쓰지 않게 된 hero-chibi 파일은 지운다 */
export async function buildHeroExt(out, keys) {
  // 새 캐릭터 이름표 — hero-chibi SKINS 에 없더라도 기존 캐릭터(frost)와 같은 13개 이름표를 붙인다
  const tmpl = keys.filter((k) => k.endsWith("-frost")).map((k) => k.slice(0, -"-frost".length));
  keys = [...keys, ...Object.keys(CHARS).filter((c) => c !== "default" && !keys.some((k) => k.endsWith("-" + c))).flatMap((c) => tmpl.map((s) => `${s}-${c}`))];
  // 무기 4종 이름표(2026-12-09) — 스킨 캐릭터의 대기 · 걷기 · 탄 칸에도 무기 꼬리를 붙인다(게임 titans/anim.ts sheetFor 가 찾는다)
  const has = new Set(keys);
  for (const k of [...keys]) {
    const parts = k.split("-"); if (parts.some((p) => KINDS.includes(p)) || k === "portrait") continue;
    const ride = parts[0] === "ride", head = parts.slice(0, ride ? 2 : 1).join("-"), tail = parts.slice(ride ? 2 : 1);
    for (const w of KINDS.slice(1)) { const nk = [head, w, ...tail].join("-"); if (!has.has(nk)) { keys.push(nk); has.add(nk); } }
  }
  const done = {}, written = new Set();
  for (const key of keys) {
    if (key === "portrait") { await (await portrait()).toFile(join(out, "hero/portrait.webp")); done.portrait = "hero/portrait.webp"; continue; }
    const parts = key.split("-"), ride = parts[0] === "ride", mode = ride ? parts[1] : parts[0];
    if (!(mode in FRAMES)) continue;
    const char = parts.find((p) => p !== "default" && p in CHARS) ?? "default", heroId = CHARS[char].hero;
    const kind = parts.find((p) => KINDS.includes(p)) ?? "sword", native = kind === NATIVE[heroId];
    // 제 무기 시트는 예전 파일 이름 그대로(바이트 같음) — 다른 무기만 무기 꼬리 파일
    const file = `hero/${ride ? "ride-" : ""}${mode}${native ? "" : "-" + kind}${char === "default" ? "" : "-" + char}.webp`;
    if (!written.has(file)) {
      const sh = await sheet(heroId, mode, ride, kind);
      if (native) await (await tinted(sh, CHARS[char].tint)).webp({ lossless: true, effort: 4 }).toFile(join(out, file));
      else {
        const tint = async (b) => (await tinted(b, CHARS[char].tint)).png().toBuffer();
        await sharp(sh.back).composite([{ input: await tint(sh.body) }, { input: sh.front }, { input: await tint(sh.hand) }]).webp({ lossless: true, effort: 4 }).toFile(join(out, file));
      }
      written.add(file);
    }
    done[key] = file;
  }
  for (const [key, file] of Object.entries(done)) { const own = join(out, "hero", key + ".webp"); if (file !== "hero/" + key + ".webp" && !written.has("hero/" + key + ".webp") && existsSync(own)) unlinkSync(own); }
  return done;
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, "/")}`) {
  // 팩 전체를 다시 만들지 않고 주인공만 — manifest 는 make-retro-pack 과 같은 꼴(JSON 들여쓰기 1칸 + 줄바꿈)로 hero 이름표만 바꾼다
  const OUT = "public/skinpacks/retro", mf = join(OUT, "manifest.json"), m = JSON.parse(readFileSync(mf, "utf8"));
  Object.assign(m.hero, await buildHeroExt(OUT, Object.keys(m.hero)));
  writeFileSync(mf, JSON.stringify(m, null, 1) + "\n");
  console.log("hero-ext:", Object.keys(m.hero).length, "이름표 ·", new Set(Object.values(m.hero)).size, "파일");
}
