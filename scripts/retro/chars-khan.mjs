// 칭기즈칸 주인공 — 던전(위에서 보는 사냥터) 시트 (2026-12-11, 사용자: "요느낌 연관된 징기즈칸 캐릭터로 던전 적용")
// 원본: scripts/retro/vendor/nanobanana/khan/<주인공>/{down,up,right}.png — 나노바나나 2(Google Gemini 이미지 모델)로 앞 · 뒤 · 옆을 그리고 sprite-gen 방식으로 배경을 빼
//   k-centroid 로 몸 64px 까지 줄인 한 장씩. 왼쪽은 오른쪽을 뒤집는다. 몬스터와 같은 1배(d = 1)라 화면 크기는 옛 시트(몸 32 × 2배)와 같고 도트만 촘촘하다.
// 동작 칸은 한 장에서 파생한다(정수 줄 밀기 · 줄 빼기만, 보간 없음): 걷기 4 = 발 번갈아 들기 + 허리 1줄 · 공격 3 = 젖히기 → 내지르기 → 거두기 · 대기 2 = 숨 1줄 · 맞음 1 = 뒤로 젖힘.
// 손 무기: scripts/retro/vendor/nanobanana/khan/weapons/{sword,spear,bow,staff}.png — 같은 대화에서 같은 도트 크기로 그린 곡도 · 창 · 각궁 · 무당 지팡이(손잡이 위 · 날 아래).
//   몸과 같은 1배로 그려야 옛 무기(8×13 을 3배)처럼 도트가 굵어지지 않는다. 각궁 시위는 줄이면서 사라져 1px 로 다시 긋는다.
// 결과: public/skinpacks/retro/chars3/khan-<주인공>.png · khan-w-<무기>.png + chars3/index.json 의 그 주인공 줄(손 점 · 부위 구간 · 무기). chars-v3.mjs 를 다시 돌리면 그 주인공 줄을 덮으니 이 스크립트를 뒤에 다시 돌린다.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const SRC = "scripts/retro/vendor/nanobanana/khan", OUT = "public/skinpacks/retro/chars3";
// 2026-12-14 사용자 "캐릭터도 초원전사 관련 칼/창/활/지팡이 관련 캐릭터 리소스" → 주인공 열하나(anim.ts CHARACTER_SKINS)도 같은 방식으로.
//   main 의 기본 주인공(default)은 사냥터가 말가이 시트(TopdownField mongolHero)를 그려 이 줄을 쓰지 않는다. 폴더가 있는 주인공을 모두 굽는다
const HEROES = process.argv.slice(2).length ? process.argv.slice(2) : readdirSync(SRC).filter((d) => d !== "weapons" && d !== "default");
const CW = 40, CH = 76, FOOT = 72;   // 칸 · 발 줄(신발 바닥)
const OL = [0x33, 0x19, 0x0c];       // gearDress 외곽선 색 — 장비 칠하기가 건너뛴다
const DIRS = ["down", "up", "left", "right"];
const ROWS = [["walk", 0], ["walk", 1], ["walk", 2], ["walk", 3], ["attack", 0], ["attack", 1], ["attack", 2], ["idle", 0], ["idle", 1], ["hurt", 0]];

const load = async (f) => { const { data, info } = await sharp(f).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { w: info.width, h: info.height, d: Uint8Array.from(data) }; };
const blank = () => ({ w: CW, h: CH, d: new Uint8Array(CW * CH * 4) });
const get = (p, x, y) => (x < 0 || y < 0 || x >= p.w || y >= p.h ? null : p.d.subarray((y * p.w + x) * 4, (y * p.w + x) * 4 + 4));
const solid = (p, x, y) => { const q = get(p, x, y); return !!q && q[3] > 0; };

/** 살색 덩어리 중 손(몸 높이 45~75% 줄)을 찾는다 — side: "left" | "right" | "near" */
function findHand(p, side) {
  let y0 = p.h, y1 = -1; for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (solid(p, x, y)) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const H = y1 - y0 + 1, pts = [];
  for (let y = y0 + Math.round(H * 0.45); y <= y0 + Math.round(H * 0.75); y++) for (let x = 0; x < p.w; x++) {
    const q = get(p, x, y); if (!q || !q[3]) continue;
    const [r, g, b] = q, mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    if (r > g && g > b && r > 120 && (mx - mn) / mx > 0.22 && r - b > 45) pts.push([x, y]);
  }
  const cx = p.w / 2, pick = side === "left" ? pts.filter(([x]) => x < cx) : side === "right" ? pts.filter(([x]) => x >= cx) : pts;
  if (!pick.length) return [Math.round(side === "left" ? p.w * 0.2 : p.w * 0.8), y0 + Math.round(H * 0.6)];
  return [Math.round(pick.reduce((s, [x]) => s + x, 0) / pick.length), Math.round(pick.reduce((s, [, y]) => s + y, 0) / pick.length)];
}

/** 한 방향 원본 → 칸 하나(발 줄 · 가운데 맞춤) + 손 점 · 허리 · 치맛단 줄 */
function place(src, hand) {
  let x0 = src.w, x1 = -1, y0 = src.h, y1 = -1;
  for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) if (solid(src, x, y)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const ox = Math.round(CW / 2 - (x0 + x1 + 1) / 2), oy = FOOT - 1 - y1, c = blank();
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const q = get(src, x, y); if (q[3]) c.d.set(q, ((y + oy) * CW + x + ox) * 4); }
  const top = y0 + oy, H = y1 - y0 + 1;
  return { c, top, waist: top + Math.round(H * 0.5), hem: top + Math.round(H * 0.82), hand: [hand[0] + ox, hand[1] + oy] };
}

// 정수 변형 — 원본 칸 b 를 읽어 새 칸을 만든다. 손 점도 같은 규칙으로 옮긴다
function shear(b, s, waist, top) {   // 허리 위를 기울인다(위로 갈수록 s 까지)
  const c = blank();
  for (let y = 0; y < CH; y++) { const k = y < waist ? Math.round((s * (waist - y)) / Math.max(1, waist - top)) : 0; for (let x = 0; x < CW; x++) { const q = get(b, x - k, y); if (q && q[3]) c.d.set(q, (y * CW + x) * 4); } }
  return c;
}
const shearPt = ([x, y], s, waist, top) => [x + (y < waist ? Math.round((s * (waist - y)) / Math.max(1, waist - top)) : 0), y];
function squash(b, n, waist) {   // 허리에서 n 줄을 빼 윗몸을 내린다(음수 = 늘이기)
  const c = blank();
  for (let y = 0; y < CH; y++) { const sy = y >= waist ? y : y - n; for (let x = 0; x < CW; x++) { const q = get(b, x, sy); if (q && q[3]) c.d.set(q, (y * CW + x) * 4); } }
  return c;
}
const squashPt = ([x, y], n, waist) => [x, y < waist ? y + n : y];
function legs(b, hem, side, dx, dy) {   // 치맛단 아래 반쪽(side: -1 왼 · 1 오른 · 0 둘 다)을 (dx, dy) 옮긴다
  const c = { w: CW, h: CH, d: Uint8Array.from(b.d) };
  for (let y = hem; y < CH; y++) for (let x = 0; x < CW; x++) if ((side < 0 && x < CW / 2) || (side > 0 && x >= CW / 2) || side === 0) c.d.fill(0, (y * CW + x) * 4, (y * CW + x) * 4 + 4);
  for (let y = hem; y < CH; y++) for (let x = 0; x < CW; x++) {
    const inSide = (side < 0 && x < CW / 2) || (side > 0 && x >= CW / 2) || side === 0;
    const q = get(b, x, y); if (!q || !q[3]) continue;
    const tx = inSide ? x + dx : x, ty = inSide ? Math.min(FOOT - 1, y + dy) : y;
    if (tx >= 0 && tx < CW && ty >= hem) c.d.set(q, (ty * CW + tx) * 4);
  }
  return c;
}
function outline(b) {
  const c = { w: CW, h: CH, d: Uint8Array.from(b.d) };
  for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) if (!solid(b, x, y) && (solid(b, x - 1, y) || solid(b, x + 1, y) || solid(b, x, y - 1) || solid(b, x, y + 1))) c.d.set([...OL, 255], (y * CW + x) * 4);
  return c;
}

/** 방향 하나의 10줄 — side = 옆모습(기울이기로 공격), 아니면 줄 빼기 · 늘이기로 */
function frames(P, side) {
  const { c: b, top, waist, hem, hand } = P, out = [];
  for (const [kind, i] of ROWS) {
    let c = b, h = hand;
    if (kind === "walk" && i % 2 === 1) {
      c = side ? legs(b, hem, 0, i === 1 ? 1 : -1, 0) : legs(b, hem, i === 1 ? -1 : 1, 0, -1);
      c = squash(c, 1, waist); h = squashPt(h, 1, waist);
    } else if (kind === "attack") {
      const s = [-2, 3, 1][i], n = [-1, 2, 1][i];
      if (side) { c = shear(b, s, waist, top); h = shearPt(h, s, waist, top); if (i === 1) { c = squash(c, 1, waist); h = squashPt(h, 1, waist); } }
      else { c = squash(b, n, waist); h = squashPt(h, n, waist); }
    } else if (kind === "idle" && i === 1) { c = squash(b, 1, waist); h = squashPt(h, 1, waist); }
    else if (kind === "hurt") { c = shear(b, side ? -3 : -2, waist, top); c = squash(c, 2, waist); h = squashPt(shearPt(h, side ? -3 : -2, waist, top), 2, waist); }
    out.push({ c: outline(c), h });
  }
  return out;
}
const flipCell = (c) => { const o = blank(); for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) { const q = get(c, CW - 1 - x, y); if (q[3]) o.d.set(q, (y * CW + x) * 4); } return o; };

// 손 무기 — grip = 손이 쥐는 줄(그림 위에서 px). 곡도는 자루 가운데, 창 · 지팡이는 자루 위쪽 1/5
const WEAPONS = { sword: { grip: 5 }, spear: { grip: 12 }, bow: {}, staff: { grip: 8 } };
const weapons = {};
for (const [kind, w] of Object.entries(WEAPONS)) {
  const p = await load(join(SRC, "weapons", kind + ".png"));
  if (kind === "bow") {   // 시위: 왼쪽 · 오른쪽 끝 열의 맨 위 점을 1px 선으로 잇는다(빈 칸에만)
    const top = (x) => { for (let y = 0; y < p.h; y++) if (p.d[(y * p.w + x) * 4 + 3]) return y; return -1; };
    let xl = 0; while (top(xl) < 0) xl++;
    let xr = p.w - 1; while (top(xr) < 0) xr--;
    const yl = top(xl), yr = top(xr);
    for (let x = xl + 1; x < xr; x++) { const y = Math.round(yl + ((yr - yl) * (x - xl)) / (xr - xl)), i = (y * p.w + x) * 4; if (!p.d[i + 3]) p.d.set([226, 214, 180, 255], i); }
  }
  await sharp(Buffer.from(p.d), { raw: { width: p.w, height: p.h, channels: 4 } }).png().toFile(join(OUT, `khan-w-${kind}.png`));
  weapons[kind] = { file: `chars3/khan-w-${kind}.png`, w: p.w, h: p.h, ...w };
}

const indexPath = join(OUT, "index.json");
const index = JSON.parse(readFileSync(indexPath, "utf8"));
for (const key of HEROES) {
  const views = { down: await load(join(SRC, key, "down.png")), up: await load(join(SRC, key, "up.png")), right: await load(join(SRC, key, "right.png")) };
  const P = { down: place(views.down, findHand(views.down, "right")), up: place(views.up, findHand(views.up, "left")), right: place(views.right, findHand(views.right, "near")) };
  const F = { down: frames(P.down, false), up: frames(P.up, false), right: frames(P.right, true) };
  F.left = F.right.map(({ c, h }) => ({ c: flipCell(c), h: [CW - 1 - h[0], h[1]] }));
  const W = CW * DIRS.length, H = CH * ROWS.length, buf = Buffer.alloc(W * H * 4), hand = {};
  DIRS.forEach((d, k) => { hand[d] = []; F[d].forEach(({ c, h }, r) => { hand[d].push(h); for (let y = 0; y < CH; y++) buf.set(c.d.subarray(y * CW * 4, (y + 1) * CW * 4), ((r * CH + y) * W + k * CW) * 4); }); });
  await sharp(buf, { raw: { width: W, height: H, channels: 4 } }).png({ compressionLevel: 9 }).toFile(join(OUT, `khan-${key}.png`));
  const t = P.down.top;
  const old = index.heroes[key] ?? {};
  index.heroes[key] = { ...old, file: `chars3/khan-${key}.png`, cw: CW, ch: CH, mode: "char", d: 1, rows: { walk: [0, 4], attack: [4, 3], idle: [7, 2], hurt: [9, 1] }, hand,
    // 부위 구간 — 모자 · 얼굴 = 위 27줄, 델(겉옷) = 치맛단까지, 그 아래 = 장화
    zones: { head: [t, t + 27], armor: [t + 27, P.down.hem], boots: [P.down.hem, FOOT] }, weapons };
  console.log(key, `${W}x${H}`, "hand", JSON.stringify({ down: hand.down[7], up: hand.up[7], right: hand.right[7] }), "zones", JSON.stringify(index.heroes[key].zones));
}
writeFileSync(indexPath, JSON.stringify(index, null, 1).replace(/\n/g, "\r\n") + "\r\n");
