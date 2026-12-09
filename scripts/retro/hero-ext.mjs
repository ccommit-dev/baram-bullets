// 주인공 4판 — 받은 도트 주인공 넷 (2026-12-08, 사용자: 바깥 리소스 시안 중 "캐릭터는 7,2,3,4 … 수정반영")
//   기사 = Classic Knight(Disthron) · 바이킹 = Viking Shieldmaiden(DezrasDragons) · 무사 = Samurai(DezrasDragons) · 황금 기사 = Golden Knight(Flixberry Entertainment)
//   모두 OGA CC0(Golden Knight 는 CC0 · CC BY 중 CC0). 원본은 vendor/heroes(Golden Knight 는 prep-golden-knight.mjs 가 줄인 띠).
//   2026-12-09 사용자: "무기 변경시에 캐릭터 변경이 아닌 캐릭터 인벤토리에서 변경되게, 캐릭마다 무기는 동일"
//     → 그림은 무기가 아니라 캐릭터(마이페이지 플레이어블 캐릭터, activeCharacter)로 고른다. 무기마다 다른 시트 이름표(idle-bow …)는
//       모두 그 캐릭터의 같은 파일을 가리킨다(manifest 에서 이름표 여럿 → 파일 하나). 캐릭터 이름은 texts.mjs 가 바꿔 부른다.
//   팩의 주인공 시트 이름 · 칸 수 · 칸 크기는 그대로(대기 · 걷기 6칸 76 × 150 · 공격 8칸 94 × 150 · 탄 방어 4칸). 원본 1px = 4px 로 키운다.
//   그림에 무기가 들어 있으니 팩 manifest 에 hideHeroWeapon 을 켠다(손 앵커 무기 그림을 숨김).
//   탄 모습(ride-*) — 2026-12-09 사용자: "탈것 애니메이션 어색" → 서 있는(걷는) 그림을 안장 위에 올리던 것을, 엉덩이 아래를 잘라
//     안장에 앉히고 앞다리만 옆구리로 늘어뜨린다(seated). 걷기 칸은 다리를 놀리지 않게 대기 칸을 쓴다(흔들림은 탈것 칸 값이 준다).
//   node scripts/retro/hero-ext.mjs   → public/skinpacks/retro/hero/*.webp + manifest(hero 이름표 · hideHeroWeapon)
import { existsSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const V = "scripts/retro/vendor/heroes";
const HW = 76, HA = 94, HH = 150, FOOT = 150, K = 4;
/** 앉은 칸의 엉덩이 줄 — 칸 바닥에서 16px 위. 그 아래로 앞다리가 탈것 옆구리에 늘어진다. 게임은 탄 칸을 16px(10.667%) 내려 그린다(ui/pixelMode.css) */
const SEAT = 134;
const CX = { idle: 40, walk: 40, guard: 40, attack: 32 };   // 몸 가운데 x — 공격 칸은 칼끝이 칸 안에 더 들어오게 조금 뒤로
const FRAMES = { idle: 6, walk: 6, attack: 8, guard: 4 };

// Classic Knight 는 칸이 고르지 않은 묶음 — 그림 덩어리 상자 [x, y, w, h] (알파 연결 성분, 위에서부터)
const KNIGHT = [[34, 5, 15, 19], [50, 5, 15, 19], [66, 5, 15, 19], [82, 6, 15, 18], [97, 5, 22, 17], [120, 8, 16, 16], [34, 27, 15, 19], [50, 25, 15, 20], [66, 25, 13, 21], [82, 27, 15, 19], [98, 24, 15, 21], [114, 26, 15, 20], [32, 47, 17, 22], [50, 49, 15, 20], [66, 51, 13, 19], [82, 48, 15, 21], [112, 51, 18, 18], [33, 76, 16, 17], [51, 75, 16, 16], [70, 75, 15, 14], [87, 76, 16, 16], [106, 75, 16, 16], [126, 75, 15, 14], [32, 97, 15, 19], [50, 98, 24, 18], [78, 98, 27, 18], [33, 119, 13, 19], [52, 119, 18, 19]];

/** 받은 주인공 넷. hip = 엉덩이 줄(원본 칸 위에서, 그 줄부터 아래가 다리)· leg = 다리 줄 수 */
const HEROES = {
  knight: { file: "classic-knight.png", atlas: KNIGHT, body: 7, hip: (h) => h - 4, leg: 4, idle: [0, 1, 2, 3, 2, 1], walk: [6, 7, 8, 9, 10, 11], attack: [0, 23, 23, 24, 25, 25, 24, 0], guard: [27, 27, 27, 27] },
  // DezrasDragons 두 장은 41 × 30 칸(1px 검은 격자선) — [열, 줄]
  valkyrie: { file: "valkyrie.png", grid: true, body: 16, hip: () => 21, leg: 3, idle: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 2], [0, 1]], walk: [[1, 0], [1, 1], [1, 2], [1, 3], [1, 4], [1, 5]], attack: [[0, 0], [2, 0], [3, 0], [3, 1], [3, 1], [3, 0], [2, 5], [0, 0]], guard: [[0, 0], [0, 1], [0, 2], [0, 3]] },
  samurai: { file: "samurai.png", grid: true, body: 17, hip: () => 21, leg: 3, idle: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 2], [0, 1]], walk: [[1, 0], [2, 0], [3, 0], [1, 3], [2, 3], [3, 3]], attack: [[0, 0], [3, 4], [3, 4], [3, 5], [3, 6], [3, 6], [3, 7], [0, 0]], guard: [[0, 0], [0, 1], [0, 2], [0, 3]] },
  gold: { gk: true, hip: (h) => h - 4, leg: 4 },
};
/** 캐릭터(activeCharacter — 마이페이지 "플레이어블 캐릭터") → 받은 주인공 · 색. 이름은 texts.mjs WORLD 가 바꿔 부른다 */
export const CHARS = {
  default: { hero: "knight" },
  obsidian: { hero: "knight", tint: "dark" },
  dawn: { hero: "gold" },
  ember: { hero: "samurai" },
  frost: { hero: "valkyrie" },
  fox: { hero: "samurai", tint: { r: 255, g: 160, b: 70 } },
};

const raw = async (img) => { const { data, info } = await sharp(img).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { data, w: info.width, h: info.height }; };
const png = (r) => sharp(r.data, { raw: { width: r.w, height: r.h, channels: 4 } }).png().toBuffer();
function crop(r, x, y, w, h) { const o = Buffer.alloc(w * h * 4); for (let j = 0; j < h; j += 1) r.data.copy(o, j * w * 4, ((y + j) * r.w + x) * 4, ((y + j) * r.w + x + w) * 4); return { data: o, w, h }; }
const feetRow = (r) => { for (let y = r.h - 1; y >= 0; y -= 1) for (let x = 0; x < r.w; x += 1) if (r.data[(y * r.w + x) * 4 + 3] > 0) return y + 1; return r.h; };

/** 원본 한 칸 → { 그림(1px), 몸 가운데 x, 발 y } */
async function frameOf(hero, src, f) {
  if (hero.atlas) { const [x, y, w, h] = hero.atlas[f]; return { img: crop(src, x, y, w, h), ax: hero.body, fy: h }; }
  const [c, r] = f, cell = crop(src, 1 + c * 41, 1 + r * 30, 40, 29);
  return { img: cell, ax: hero.body, fy: hero.feet };
}

/** 앉은 칸 — 엉덩이 줄 아래는 몸 가운데 앞쪽(앞다리 · 칼끝)만 남긴다. 뒷다리 · 방패 아래 · 늘어진 무기는 탈것 몸 뒤라 지운다.
 *  앞다리는 무릎을 앞으로 내밀게 한 칸(황금 기사는 4px) 앞으로 민다 — 안장에 걸터앉아 옆구리로 늘어진 다리. 발 y = 엉덩이 줄 */
function seated(hero, fr) {
  const r = fr.img, hip = Math.min(r.h, hero.hip(fr.fy)), ax = Math.round(fr.ax), out = Buffer.alloc(r.w * r.h * 4);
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

// Golden Knight — 굵은 외곽선 벡터 그림. 12-08 엔 화면 키 84px 로 바로 줄였는데(k 1) 2026-12-09 사용자: "4번만 혼자 픽셀이 다름 통일"
//   → 다른 셋과 같은 도트 격자(원본 1점 = 4px)로: 21점 키로 줄이고 · 알파 0/255 · 10색 · 가장자리 안쪽 1점을 진한 외곽선으로. 화면 키는 그대로 84px
const GK_ART = 21, GK_INK = [34, 22, 18];
async function gkStrip(name) {
  const src = await raw(join(V, `golden-knight-${name}.png`)), n = 6, fw = src.w / n;
  return Array.from({ length: n }, (_, i) => crop(src, i * fw, 0, fw, src.h));
}
/** 다리(아래 30%) 무게 가운데 x — 띠 칸끼리 같은 기준 */
function legCenter(r) { let s = 0, n = 0; for (let y = Math.floor(r.h * 0.7); y < r.h; y += 1) for (let x = 0; x < r.w; x += 1) { const a = r.data[(y * r.w + x) * 4 + 3]; if (a > 128) { s += x; n += 1; } } return n ? s / n : r.w / 2; }
async function pixelize(hi, ax) {
  const k = GK_ART / hi.h, w = Math.max(1, Math.round(hi.w * k));
  const a = await raw(await sharp(await png(hi)).resize(w, GK_ART, { kernel: "mitchell" }).modulate({ brightness: 1.12, saturation: 1.3 }).linear(1.25, -28).png().toBuffer());   // 줄이면 금빛이 올리브색으로 탁해진다 — 밝기 · 채도 · 대비를 올린 뒤 색을 줄인다
  for (let i = 3; i < a.data.length; i += 4) a.data[i] = a.data[i] >= 120 ? 255 : 0;
  const small = await raw(await sharp(await png(a)).png({ palette: true, colours: 10, dither: 0, effort: 10 }).toBuffer());
  // 알파 경계(위 · 아래 · 옆이 빈 칸)인 안쪽 점 → 진한 외곽선(다른 주인공처럼 1점 테두리, 몸집은 그대로)
  const op = (x, y) => x >= 0 && y >= 0 && x < small.w && y < small.h && small.data[(y * small.w + x) * 4 + 3] > 0;
  const edge = [];
  for (let y = 0; y < small.h; y += 1) for (let x = 0; x < small.w; x += 1) if (op(x, y) && (!op(x - 1, y) || !op(x + 1, y) || !op(x, y - 1) || !op(x, y + 1))) edge.push((y * small.w + x) * 4);
  for (const i of edge) { const l = small.data[i] * 0.3 + small.data[i + 1] * 0.59 + small.data[i + 2] * 0.11; if (l > 70) small.data.set(GK_INK, i); }
  return { img: small, ax: ax * k, fy: GK_ART };
}
/** 공격 — 칼 든 대기 첫 칸을 발 기준으로 뒤로 젖혔다 앞으로 기울이며 내딛는다(원본에 공격 동작이 없다) */
async function gkAttack(base, ax) {
  const POSE = [[0, 0], [-7, -6], [-11, -10], [8, 8], [17, 18], [15, 16], [7, 8], [0, 0]], pad = 70;
  const b64 = (await png(base)).toString("base64"), W = base.w + pad * 2, fx = ax + pad, fy = base.h;
  const out = [];
  for (const [deg, dx] of POSE) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${base.h}"><g transform="translate(${dx} 0) rotate(${deg} ${fx} ${fy})"><image href="data:image/png;base64,${b64}" x="${pad}" y="0" width="${base.w}" height="${base.h}"/></g></svg>`;
    out.push(await pixelize(await raw(await sharp(Buffer.from(svg)).png().toBuffer()), fx));
  }
  return out;
}

async function framesFor(id, mode) {
  const hero = HEROES[id];
  if (hero.gk) {
    const idle = await gkStrip("idle"), walk = await gkStrip("walk"), ax = legCenter(idle[0]), axw = legCenter(walk[0]);
    if (mode === "attack") return gkAttack(idle[0], ax);
    if (mode === "walk") return Promise.all(walk.map((f) => pixelize(f, axw)));
    const list = mode === "guard" ? [0, 1, 2, 3] : [0, 1, 2, 3, 4, 5];
    return Promise.all(list.map((i) => pixelize(idle[i], ax)));
  }
  const src = await raw(join(V, hero.file));
  if (hero.grid && hero.feet === undefined) hero.feet = Math.max(...await Promise.all(hero.idle.map(async ([c, r]) => feetRow(crop(src, 1 + c * 41, 1 + r * 30, 40, 29)))));
  return Promise.all(hero[mode].map((f) => frameOf(hero, src, f)));
}

const sheets = new Map();
/** 주인공 · 동작 시트(png 버퍼). ride 면 앉은 칸(걷기는 대기 칸으로) */
async function sheet(id, mode, ride) {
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
function tinted(buf, tint) {
  if (!tint) return sharp(buf);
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
  const done = {}, written = new Set();
  for (const key of keys) {
    if (key === "portrait") { await (await portrait()).toFile(join(out, "hero/portrait.webp")); done.portrait = "hero/portrait.webp"; continue; }
    const parts = key.split("-"), ride = parts[0] === "ride", mode = ride ? parts[1] : parts[0];
    if (!(mode in FRAMES)) continue;
    const char = parts.find((p) => p !== "default" && p in CHARS) ?? "default", file = `hero/${ride ? "ride-" : ""}${mode}${char === "default" ? "" : "-" + char}.webp`;
    if (!written.has(file)) { await tinted(await sheet(CHARS[char].hero, mode, ride), CHARS[char].tint).webp({ lossless: true, effort: 4 }).toFile(join(out, file)); written.add(file); }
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
