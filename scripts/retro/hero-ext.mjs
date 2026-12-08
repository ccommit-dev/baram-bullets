// 주인공 4판 — 받은 도트 주인공 넷을 무기 직업마다 한 명씩 (2026-12-08, 사용자: 바깥 리소스 시안 중 "캐릭터는 7,2,3,4 … 수정반영" → "무기 직업마다 한 명")
//   검 = Classic Knight(Disthron) · 창 = Viking Shieldmaiden(DezrasDragons) · 활 = Samurai(DezrasDragons) · 지팡이 = Golden Knight(Flixberry Entertainment)
//   모두 OGA CC0(Golden Knight 는 CC0 · CC BY 중 CC0). 원본은 vendor/heroes(Golden Knight 는 prep-golden-knight.mjs 가 줄인 띠).
//   팩의 주인공 시트 이름 · 칸 수 · 칸 크기는 그대로(대기 · 걷기 6칸 76 × 150 · 공격 8칸 94 × 150 · 탄 방어 4칸). 원본 1px = 4px 로 키운다.
//   그림에 무기가 들어 있으니 팩 manifest 에 hideHeroWeapon 을 켠다(손 앵커 무기 그림을 숨김).
//   스킨(dawn · ember …) 시트도 같은 주인공에 스킨 색을 입힌다 — 비버로 두면 무기 없는 비버가 된다(손 무기를 숨기니까).
//   탄 모습(ride-*)은 서 있는 그림을 그대로 안장 위에 올린다.
//   node scripts/retro/hero-ext.mjs   → public/skinpacks/retro/hero/*.webp + manifest(hideHeroWeapon)
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const V = "scripts/retro/vendor/heroes";
const HW = 76, HA = 94, HH = 150, FOOT = 150, K = 4;
const CX = { idle: 40, walk: 40, guard: 40, attack: 32 };   // 몸 가운데 x — 공격 칸은 칼끝이 칸 안에 더 들어오게 조금 뒤로
const FRAMES = { idle: 6, walk: 6, attack: 8, guard: 4 };
/** 스킨 색 — 밝기는 그대로 두고 빛깔만 바꾼다(sharp tint). obsidian 은 어둡게 */
const SKIN_TINT = { dawn: { r: 255, g: 214, b: 130 }, ember: { r: 255, g: 112, b: 70 }, fox: { r: 255, g: 160, b: 70 }, frost: { r: 140, g: 212, b: 255 }, obsidian: null };

// Classic Knight 는 칸이 고르지 않은 묶음 — 그림 덩어리 상자 [x, y, w, h] (알파 연결 성분, 위에서부터)
const KNIGHT = [[34, 5, 15, 19], [50, 5, 15, 19], [66, 5, 15, 19], [82, 6, 15, 18], [97, 5, 22, 17], [120, 8, 16, 16], [34, 27, 15, 19], [50, 25, 15, 20], [66, 25, 13, 21], [82, 27, 15, 19], [98, 24, 15, 21], [114, 26, 15, 20], [32, 47, 17, 22], [50, 49, 15, 20], [66, 51, 13, 19], [82, 48, 15, 21], [112, 51, 18, 18], [33, 76, 16, 17], [51, 75, 16, 16], [70, 75, 15, 14], [87, 76, 16, 16], [106, 75, 16, 16], [126, 75, 15, 14], [32, 97, 15, 19], [50, 98, 24, 18], [78, 98, 27, 18], [33, 119, 13, 19], [52, 119, 18, 19]];

const HEROES = {
  sword: { file: "classic-knight.png", atlas: KNIGHT, body: 7, idle: [0, 1, 2, 3, 2, 1], walk: [6, 7, 8, 9, 10, 11], attack: [0, 23, 23, 24, 25, 25, 24, 0], guard: [27, 27, 27, 27] },
  // DezrasDragons 두 장은 41 × 30 칸(1px 검은 격자선) — [열, 줄]
  spear: { file: "valkyrie.png", grid: true, body: 16, idle: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 2], [0, 1]], walk: [[1, 0], [1, 1], [1, 2], [1, 3], [1, 4], [1, 5]], attack: [[0, 0], [2, 0], [3, 0], [3, 1], [3, 1], [3, 0], [2, 5], [0, 0]], guard: [[0, 0], [0, 1], [0, 2], [0, 3]] },
  bow: { file: "samurai.png", grid: true, body: 17, idle: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 2], [0, 1]], walk: [[1, 0], [2, 0], [3, 0], [1, 3], [2, 3], [3, 3]], attack: [[0, 0], [3, 4], [3, 4], [3, 5], [3, 6], [3, 6], [3, 7], [0, 0]], guard: [[0, 0], [0, 1], [0, 2], [0, 3]] },
  staff: { gk: true },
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

/** 칸 하나 그리기 — 1px 그림을 K 배로 키워 몸 가운데 · 발을 칸 기준에 놓고, 칸 밖은 자른다 */
async function cellOf(fr, mode) {
  const cw = mode === "attack" ? HA : HW;
  const k = fr.k ?? K;
  const big = k === 1 ? fr.img.data : await sharp(await png(fr.img)).resize(fr.img.w * k, fr.img.h * k, { kernel: "nearest" }).raw().toBuffer();
  const B = { data: big, w: fr.img.w * k, h: fr.img.h * k };
  let left = Math.round(CX[mode] - fr.ax * k), top = FOOT - fr.fy * k;
  const sx = Math.max(0, -left), sy = Math.max(0, -top), ex = Math.min(B.w, cw - left), ey = Math.min(B.h, HH - top);
  const part = crop(B, sx, sy, ex - sx, ey - sy);
  return { input: await png(part), left: left + sx, top: top + sy };
}

// Golden Knight — 굵은 외곽선 벡터 그림이라 도트(22px × 4)로 줄이면 칼 · 외곽선이 뭉개진다(12-08 시트 확인) — 시안 그대로 화면 키 84px 로 바로 줄인다(k 1)
const GK_ART = 84;
async function gkStrip(name) {
  const src = await raw(join(V, `golden-knight-${name}.png`)), n = 6, fw = src.w / n;
  return Array.from({ length: n }, (_, i) => crop(src, i * fw, 0, fw, src.h));
}
/** 다리(아래 30%) 무게 가운데 x — 띠 칸끼리 같은 기준 */
function legCenter(r) { let s = 0, n = 0; for (let y = Math.floor(r.h * 0.7); y < r.h; y += 1) for (let x = 0; x < r.w; x += 1) { const a = r.data[(y * r.w + x) * 4 + 3]; if (a > 128) { s += x; n += 1; } } return n ? s / n : r.w / 2; }
async function pixelize(hi, ax) {
  const k = GK_ART / hi.h, w = Math.max(1, Math.round(hi.w * k));
  const small = await raw(await sharp(await png(hi)).resize(w, GK_ART, { kernel: "lanczos3" }).png().toBuffer());
  for (let i = 3; i < small.data.length; i += 4) small.data[i] = small.data[i] >= 110 ? 255 : 0;
  return { img: small, ax: ax * k, fy: GK_ART, k: 1 };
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

async function framesFor(job, mode) {
  const hero = HEROES[job];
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
/** 직업 · 동작 시트(png 버퍼) — 탄 모습 · 스킨이 같은 그림을 다시 쓴다 */
async function sheet(job, mode) {
  const id = job + "/" + mode;
  if (sheets.has(id)) return sheets.get(id);
  const n = FRAMES[mode], cw = mode === "attack" ? HA : HW, frames = await framesFor(job, mode);
  const comps = [];
  for (let i = 0; i < n; i += 1) { const c = await cellOf(frames[i % frames.length], mode); comps.push({ ...c, left: c.left + i * cw }); }
  const buf = await sharp({ create: { width: cw * n, height: HH, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(comps).png().toBuffer();
  sheets.set(id, buf);
  return buf;
}
function skinned(buf, skin) {
  if (!skin) return sharp(buf);
  const t = SKIN_TINT[skin];
  return t ? sharp(buf).tint(t) : sharp(buf).modulate({ brightness: 0.55, saturation: 0.5 });
}

/** 초상(96 × 96) — 검 주인공 머리 ~ 가슴을 6배로 */
async function portrait() {
  const src = await raw(join(V, HEROES.sword.file)), [x, y, w] = KNIGHT[0], head = crop(src, x, y, w, 16);
  const big = await sharp(await png(head)).resize(w * 6, 96, { kernel: "nearest" }).png().toBuffer();
  return sharp({ create: { width: 96, height: 96, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite([{ input: big, left: Math.round((96 - w * 6) / 2), top: 0 }]).webp({ lossless: true });
}

/** 팩 주인공 이름표 모두 → 받은 주인공(스킨은 색만 입힘). keys = 팩 hero 이름 목록 */
export async function buildHeroExt(out, keys) {
  const done = {};
  for (const key of keys) {
    if (key === "portrait") { await (await portrait()).toFile(join(out, "hero/portrait.webp")); done.portrait = "hero/portrait.webp"; continue; }
    const parts = key.split("-"), ride = parts[0] === "ride", mode = ride ? parts[1] : parts[0], job = parts.find((p) => p in HEROES) ?? "sword", skin = parts.find((p) => p in SKIN_TINT);
    if (!(mode in FRAMES)) continue;
    await skinned(await sheet(job, mode), skin).webp({ lossless: true, effort: 4 }).toFile(join(out, "hero", key + ".webp"));
    done[key] = "hero/" + key + ".webp";
  }
  return done;
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, "/")}`) {
  const OUT = "public/skinpacks/retro", mf = join(OUT, "manifest.json"), text = readFileSync(mf, "utf8"), m = JSON.parse(text);
  const done = await buildHeroExt(OUT, Object.keys(m.hero));
  // manifest 는 make-retro-pack 과 같은 꼴(들여쓰기 1칸 · 줄 끝 그대로)로 한 줄만 더한다
  //   손 앵커 무기 · 입는 파츠(hero-gear)는 비버 몸 자리에 맞춘 그림이라 받은 주인공 위에선 엉뚱한 데 뜬다 — 둘 다 숨긴다
  const add = ["hideHeroGear", "hideHeroWeapon"].filter((k) => !m[k]).map((k) => `"${k}": true,`);
  if (add.length) writeFileSync(mf, text.replace(/("pixelated": true,)(\r?\n)/, (_, a, nl) => a + nl + add.map((s) => " " + s + nl).join("")));
  console.log("hero-ext:", Object.keys(done).length, "장");
}
