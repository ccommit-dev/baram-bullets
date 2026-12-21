// 위에서 보는 사냥터(2026-12-11, 사용자: "사냥터 기준으로 반영 시작" — A안 탑뷰 난전 · 상하좌우 걷기)용 도트 시트.
//   주인공 · 동료 = Ninja Adventure 캐릭터(pixel-boy · CC0, vendor/ninja/Character) — 걷기 4방향 × 4칸 + 공격 4방향.
//     Classic Hero 계열(지금 옆 보기 그림)은 뒷모습이 없어 위로 걷는 칸을 못 만든다. 몬스터와 같은 화가 그림이라 결도 맞는다.
//     동료는 옆 보기 팩과 같은 몸(ally-vendor BODIES) → 같은 Ninja 캐릭터, 색(look)도 같은 값으로 돌려 누가 누군지 이어지게.
//   몬스터 = vendor-monsters VENDOR 그대로 — n4(Ninja 4방향 시트)는 4방향, x · o(옆모습)는 왼쪽 칸(게임이 뒤집어 오른쪽), nb(대장 띠)는 정면.
//   모든 칸에 진갈색 1도트 외곽선(사용자 시안 "픽셀 캐릭터 엣지를 조금 더 살려서"), 확대는 게임이 정수배로 한다.
//   node scripts/retro/topdown-sprites.mjs   → public/skinpacks/retro/topdown/*.png + index.json
//   node scripts/retro/topdown-sprites.mjs --monsters <id ...>   → 그 몬스터만 다시 굽고 index.json 의 그 항목만 바꾼다(다른 항목 · 순서는 그대로)
//   own 몬스터에 nbatk-0..3.png(나노바나나 2 공격 4칸, nb-monster-walk.mjs apply --name nbatk)가 있으면 m-<id>-atk.png 를 같이 굽고 항목에 atk 를 단다
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { VENDOR, rawFrames } from "./vendor-monsters.mjs";
import { VENDOR_ALLIES } from "./ally-vendor.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const CH = join(HERE, "vendor/ninja/Character");
const OUT = join(HERE, "../../public/skinpacks/retro/topdown");
mkdirSync(OUT, { recursive: true });
const OL = [0x33, 0x19, 0x0c];   // 외곽선 진갈색

/** 주인공 캐릭터(anim.ts CHARACTER_SKINS) → Ninja 캐릭터. 옆 보기 팩 이름(texts)과 모습이 닮은 쪽으로 */
const HERO = {
  default: "Knight",          // 은빛 기사
  obsidian: "NinjaDark",      // 흑영 닌자
  dawn: "KnightGold",         // 황금 기사
  ember: "Samurai",           // 삿갓 무사
  frost: "CaveLion2",         // 뿔투구 방패수
  fox: "MaskRacoon",          // 여우 궁수
  crimson: "RedGladiator",    // 진홍 기사
  storm: "NinjaBlue",         // 폭풍 닌자
  shadow: "SamuraiBlue",      // 그림자 무사
  azure: "GladiatorBlue",     // 청금 기사
  rose: "Cavegirl2",          // 장미 방패수
  jade: "ManGreen",           // 비취 궁수
};
/** 옆 보기 동료 몸(ally-vendor BODIES) → Ninja 캐릭터 */
const BODY = {
  necro: "NinjaMageBlack", mechanic: "EggBoy", captain: "Inspector", pirate: "FighterWhite", knife: "Boy", armored: "NinjaGray",
  musket: "Hunter", spike: "Tengu", ogre: "GreenPig", rabbit: "NinjaMasked", frog: "MaskFrog", yellow: "NinjaYellow", girl: "Princess",
  cannon: "CamouflageGreen", skeleton: "Skeleton", fire: "Flam", imp: "DemonRed", trident: "DemonGreen", ninja: "NinjaRed", dwarf: "Caveman2",
};
const HILDA_CHAR = "Woman";

const raw = async (file) => { const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { d: data, w: info.width, h: info.height }; };
const cut = (f, x, y, w, h) => { const d = Buffer.alloc(w * h * 4); for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) { const sx = x + i, sy = y + j; if (sx < 0 || sy < 0 || sx >= f.w || sy >= f.h) continue; f.d.copy(d, (j * w + i) * 4, (sy * f.w + sx) * 4, (sy * f.w + sx) * 4 + 4); } return { d, w, h }; };

/** 색 돌리기 — 살색 · 회색은 그대로 두고 옷 · 머리 같은 짙은 색만(옆 보기 팩 look 값 h · s · v) */
function recolor(f, look) {
  if (!look || (!look.h && (look.s ?? 1) === 1 && (look.v ?? 1) === 1)) return f;
  const d = Buffer.from(f.d), hue = ((look.h ?? 0) * Math.PI) / 180, c = Math.cos(hue), s = Math.sin(hue), sat = look.s ?? 1, val = look.v ?? 1;
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const r = d[i], g = d[i + 1], b = d[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), sv = mx ? (mx - mn) / mx : 0;
    if (sv < 0.28 || mx < 40) continue;   // 회색 · 외곽선
    const skin = r > g && g > b && r > 150 && sv < 0.55 && (r - g) < 90;   // 살색
    if (skin) continue;
    const y = 0.299 * r + 0.587 * g + 0.114 * b, ii = 0.596 * r - 0.274 * g - 0.322 * b, q = 0.211 * r - 0.523 * g + 0.312 * b;
    const i2 = (ii * c - q * s) * sat, q2 = (ii * s + q * c) * sat, Y = y * val;
    d[i] = Math.max(0, Math.min(255, Math.round(Y + 0.956 * i2 + 0.621 * q2)));
    d[i + 1] = Math.max(0, Math.min(255, Math.round(Y - 0.272 * i2 - 0.647 * q2)));
    d[i + 2] = Math.max(0, Math.min(255, Math.round(Y - 1.106 * i2 + 1.703 * q2)));
  }
  return { ...f, d };
}

/** 칸 그림들을 한 시트로 — 칸마다 1도트 여백 + 4이웃 외곽선. cells[row][col] = 그림(같은 크기) */
async function sheet(name, cells) {
  const cw = cells[0][0].w, ch = cells[0][0].h, C = cw + 2, R = ch + 2, cols = Math.max(...cells.map((r) => r.length)), rows = cells.length;
  const W = cols * C, H = rows * R, out = Buffer.alloc(W * H * 4);
  for (const [r, row] of cells.entries()) for (const [c, f] of row.entries()) {
    const A = (x, y) => x >= 0 && y >= 0 && x < f.w && y < f.h && f.d[(y * f.w + x) * 4 + 3] > 40;
    for (let y = -1; y <= ch; y += 1) for (let x = -1; x <= cw; x += 1) {
      const o = ((r * R + y + 1) * W + (c * C + x + 1)) * 4;
      if (A(x, y)) { const i = (y * f.w + x) * 4; out[o] = f.d[i]; out[o + 1] = f.d[i + 1]; out[o + 2] = f.d[i + 2]; out[o + 3] = 255; continue; }
      if (A(x + 1, y) || A(x - 1, y) || A(x, y + 1) || A(x, y - 1)) { out[o] = OL[0]; out[o + 1] = OL[1]; out[o + 2] = OL[2]; out[o + 3] = 255; }
    }
  }
  await sharp(out, { raw: { width: W, height: H, channels: 4 } }).png({ compressionLevel: 9, palette: true }).toFile(join(OUT, name + ".png"));
  return { file: `topdown/${name}.png`, cw: C, ch: R };
}

/** Ninja 캐릭터 — 줄 0~3 걷기(열 = 아래 · 위 · 왼 · 오른) · 줄 4 공격 */
async function charSheet(key, ninjaName, look) {
  const walk = recolor(await raw(join(CH, ninjaName, "Walk.png")), look);
  let atk = null; try { atk = recolor(await raw(join(CH, ninjaName, "Attack.png")), look); } catch { /* 공격 칸 없는 캐릭터는 걷기 첫 칸 */ }
  const rows = [0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((c) => cut(walk, c * 16, r * 16, 16, 16)));
  rows.push([0, 1, 2, 3].map((c) => (atk ? cut(atk, c * 16, 0, 16, 16) : rows[0][c])));
  return { ...(await sheet(key, rows)), mode: "char" };
}

/** 몬스터 그림 하나 — n4 는 4방향 걷기, 나머지는 대기 칸 띠(왼쪽 · 정면) */
async function monsterSheet(id) {
  const v = VENDOR[id];
  if (v.t === "n4") {
    const f = await raw(join(HERE, "vendor", v.f));
    const rows = [0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((c) => cut(f, c * 16, r * 16, 16, 16)));
    return { ...(await sheet("m-" + id, rows)), mode: "4dir" };
  }
  const A = await rawFrames(id);
  const list = (A.move && A.move.length ? A.move : A.idle).slice(0, 4);
  const atkP = [0, 1, 2, 3].map((i) => join(HERE, "vendor", "own", id, `nbatk-${i}.png`)), atk = v.t === "own" && atkP.every((p) => existsSync(p)) ? await Promise.all(atkP.map((p) => raw(p))) : null;
  const w = Math.max(...list.map((f) => f.w)), h = Math.max(...list.map((f) => f.h));
  const pad = (f) => { const d = Buffer.alloc(w * h * 4); const ox = Math.floor((w - f.w) / 2), oy = h - f.h; for (let y = 0; y < f.h; y += 1) f.d.copy(d, ((y + oy) * w + ox) * 4, y * f.w * 4, (y + 1) * f.w * 4); return { d, w, h }; };
  const out = { ...(await sheet("m-" + id, [list.map(pad)])), mode: v.t === "nb" ? "front" : "side", n: list.length };
  // 공격 칸은 걷기 칸보다 크다(좌우 대칭 · 위로만 넓힘) — 게임은 칸 가운데 · 바닥에 그리니 발 · 가운데가 걷기 칸과 같다
  if (atk) { const s2 = await sheet("m-" + id + "-atk", [atk]); out.atk = s2.file; out.acw = s2.cw; out.ach = s2.ch; }
  return out;
}

const ONLY = process.argv.includes("--monsters") ? process.argv.slice(process.argv.indexOf("--monsters") + 1) : null;
const index = ONLY ? JSON.parse(readFileSync(join(OUT, "index.json"), "utf8")) : { format: 1, heroes: {}, allies: {}, monsters: {} };
const made = new Map();
const charOnce = async (key, name, look) => { if (!made.has(key)) made.set(key, await charSheet(key, name, look)); return made.get(key); };
if (!ONLY) for (const [skin, name] of Object.entries(HERO)) index.heroes[skin] = await charOnce("h-" + skin, name);
for (const [id, a] of ONLY ? [] : Object.entries(VENDOR_ALLIES)) {
  const name = id === "hilda" ? HILDA_CHAR : BODY[a.bodyId];
  if (!name) { console.log("몸 없음", id, a.bodyId); continue; }
  index.allies[id] = await charOnce("a-" + id, name, a.look);
}
for (const id of ONLY ?? Object.keys(VENDOR).filter((k) => !k.startsWith("pet-"))) {   // 펫(공격 띠만 쓴다)은 --monsters pet-<id> 로 따로 굽는다
  try { index.monsters[id] = await monsterSheet(id); } catch (e) { console.log("몬스터 실패", id, String(e).slice(0, 120)); }
}
writeFileSync(join(OUT, "index.json"), JSON.stringify(index, null, 1).replace(/\n/g, "\r\n") + "\r\n");
console.log(`주인공 ${Object.keys(index.heroes).length} · 동료 ${Object.keys(index.allies).length} · 몬스터 ${Object.keys(index.monsters).length}`);
