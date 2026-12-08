// 몬스터 · 대장 4판 — 받은 도트 몬스터(2026-12-08, 사용자: "쓸만한 몬스터 4개 골랐어 리소스 수정").
//   묶음 셋(공개 저장소에 넣어도 되는 것만): Ninja Adventure(pixel-boy · CC0) · DungeonTileset II(0x72 · CC0) · Monsters Pack(CookieEfedu · OpenGameArt · CC BY 4.0).
//   원본 PNG 는 scripts/retro/vendor/<묶음>/ 에 라이선스와 같이 둔다. 고른 넷 중 Bear Warrior(joycatdev)는 유료 · 재배포 허락이 없어 뺐다.
//   시트 계약은 creatureChibi 그대로: 4 × 4 칸(대기 4 · 예비 2 · 공격 4 · 피격 2), 크기 · 발 자리는 원래 그림 상자(box)에 맞춘다.
//   적은 왼쪽을 본다. flip(게임이 뒤집는 넷)은 칸을 통째로 뒤집어 오른쪽을 보게. 확대는 정수배 · 최근접(도트 그대로).
import sharp from "sharp";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Dots } from "./dots.mjs";

const V = join(dirname(fileURLToPath(import.meta.url)), "vendor");
const N = "ninja/", X = "0x72/", O = "oga/";

/** 게임 그림 id → 받은 그림. t: n4 = Ninja 몬스터 64² 시트(열 = 아래 · 위 · 왼 · 오른, 줄 = 걷기 4) · nb = Ninja 대장 가로 띠 · x = 0x72 낱장 · o = OGA 줄 시트 */
export const VENDOR = {
  // ── 몬스터 ──
  slime: { t: "o", f: O + "slime_sheet_v3.png" },                     // 슬라임
  "sf-mushy": { t: "n4", f: N + "Monster/Mushroom/mushroom.png" },     // 버섯 방울이
  "sf-cyclops": { t: "n4", f: N + "Monster/Cyclope/SpriteSheet.png" }, // 더듬이 말랑이
  goblin: { t: "o", f: O + "goblin_sheet_1.png" },                     // 고블린
  "goblin-shaman": { t: "x", f: X + "orc_shaman" },                    // 고블린 주술사
  "sf-eyeplant": { t: "n4", f: N + "Monster/Eye/Eye.png" },            // 더듬이 외계인
  "sf-plant": { t: "n4", f: N + "Monster/Bamboo/SpriteSheet.png" },    // 꼬마 선인장
  "frost-wolf": { t: "x", f: X + "ice_zombie" },                       // 서리 설인
  "shadow-wolf-clean": { t: "n4", f: N + "Monster/Beast2/Beast2.png" }, // 그림자 늑대
  "sf-bat": { t: "n4", f: N + "Monster/BlueBat/SpriteSheet.png" },     // 보라 박쥐
  "skeleton-goblin": { t: "o", f: O + "skeleton_sheet.png" },          // 해골 고블린
  "sf-tentacle": { t: "n4", f: N + "Monster/Octopus/SpriteSheet.png" }, // 꼬마 오징어
  "stone-troll": { t: "x", f: X + "muddy" },                           // 돌 꼬마
  ogre: { t: "x", f: X + "ogre" },                                     // 오우거
  "magma-imp": { t: "x", f: X + "imp" },                               // 용암 임프
  "lava-drake": { t: "n4", f: N + "Monster/Spirit2/SpriteSheet.png" }, // 보라 회오리
  hellhound: { t: "n4", f: N + "Monster/TRex/SpriteSheet.png" },       // 불꽃 공룡
  "sf-dragon-red": { t: "x", f: X + "chort" },                         // 불꽃 꼬마 악마
  "storm-drake": { t: "n4", f: N + "Monster/Slime/Slime.png" },        // 폭풍 물방울
  dragon: { t: "n4", f: N + "Monster/Dragon/SpriteSheet.png" },        // 아기 비룡
  "void-imp": { t: "x", f: X + "necromancer" },                        // 공허 임프
  "sf-ghost": { t: "n4", f: N + "Monster/Spirit/SpriteSheet.png" },    // 꼬마 유령
  "armored-ogre": { t: "x", f: X + "orc_warrior" },                    // 선인장 무사
  "golden-lion-clean": { t: "n4", f: N + "Monster/GoldRacoon/SpriteSheet.png" },
  "sf-dragon-blue": { t: "n4", f: N + "Monster/Reptile/Reptile.png" },
  "sf-iceelemental": { t: "n4", f: N + "Monster/Flam2/SpriteSheet.png" },
  "sf-icegolem": { t: "n4", f: N + "Monster/SkullBlue/SpriteSheet.png" },
  "sf-insect": { t: "n4", f: N + "Monster/SpiderYellow/SpriteSheet.png" },
  "sf-lavagolem": { t: "x", f: X + "big_demon" },
  "sf-magicgolem": { t: "n4", f: N + "Monster/Cyclope2/SpriteSheet.png" },
  "sf-magmahound": { t: "n4", f: N + "Monster/Beast/Beast.png" },
  "sf-mushking": { t: "n4", f: N + "Monster/Mushroom2/mushroom2.png" },
  "sf-sandgolem": { t: "n4", f: N + "Monster/Mole/Mole.png" },
  "sf-treefellow": { t: "n4", f: N + "Monster/BambooYellow/SpriteSheet.png" },
  "sf-werewolf": { t: "n4", f: N + "Monster/Racoon/SpriteSheet.png" },
  // ── 대장 ──
  "moss-golem-clean": { t: "nb", f: N + "Boss/GiantBamboo/" },         // 이끼 골렘
  "thorn-boar-king": { t: "nb", f: N + "Boss/GiantBamboo2/" },         // 가시 덩이 왕
  "goblin-warlord": { t: "nb", f: N + "Boss/GiantRedSamurai/", fw: 96, atk: "AttackLeft.png" },       // 고블린 대족장
  "moon-wolf-king-clean": { t: "nb", f: N + "Boss/GiantRacoonGold/" }, // 월광 원숭이왕
  "ancient-treant": { t: "nb", f: N + "Boss/GiantFrog/" },             // 버섯 대왕
  "spider-queen": { t: "nb", f: N + "Boss/TenguRed/" },                // 여왕벌
  "wolf-king-clean": { t: "x", f: X + "big_zombie" },                  // 고대 오우거
  "ruin-sentinel": { t: "nb", f: N + "Boss/GiantSpirit/" },            // 폐허의 가면 정령
  minotaur: { t: "nb", f: N + "Boss/GiantRacoon/" },                   // 광폭 토끼
  "flame-wyvern-clean": { t: "nb", f: N + "Boss/GiantFlam/" },         // 화염 비룡
  "magma-golem": { t: "nb", f: N + "Boss/SquidRed/" },                 // 용암 해파리
  "fire-demon": { t: "nb", f: N + "Boss/DemonCyclop/" },               // 화염 마신
  "abyss-titan": { t: "nb", f: N + "Boss/DemonCyclop2/" },             // 심연의 타이탄
  "void-lich": { t: "nb", f: N + "Boss/SquidGreen/" },                 // 공허의 물고기
  "bone-dragon": { t: "nb", f: N + "Boss/TenguBlue/" },                // 심해 어인
};

/** 저장소에 옮길 원본 파일 목록(vendor 기준 경로) */
export function vendorFiles(fs) {
  const out = new Set();
  for (const v of Object.values(VENDOR)) {
    if (v.t === "n4" || v.t === "o") out.add(v.f);
    else if (v.t === "x") for (const k of ["_idle_anim_f", "_run_anim_f", "_anim_f"]) for (let i = 0; i < 4; i += 1) out.add(v.f + k + i + ".png");
    else if (v.t === "nb") for (const k of ["Idle.png", "Idle40x40.png", "Walk.png", "Attack.png", "Hit.png", v.atk ?? "Attack.png"]) out.add(v.f + k);
  }
  return [...out].filter((p) => fs.existsSync(join(V, p)));
}

const raw = async (file, ext) => { const { data, info } = await sharp(file).ensureAlpha().extract(ext ?? { left: 0, top: 0, width: (await sharp(file).metadata()).width, height: (await sharp(file).metadata()).height }).raw().toBuffer({ resolveWithObject: true }); return { w: info.width, h: info.height, d: data }; };
const flop = (f) => { const d = Buffer.alloc(f.d.length); for (let y = 0; y < f.h; y += 1) for (let x = 0; x < f.w; x += 1) f.d.copy(d, (y * f.w + (f.w - 1 - x)) * 4, (y * f.w + x) * 4, (y * f.w + x) * 4 + 4); return { ...f, d }; };
const bbox = (f) => { let x0 = f.w, y0 = f.h, x1 = -1, y1 = -1; for (let y = 0; y < f.h; y += 1) for (let x = 0; x < f.w; x += 1) if (f.d[(y * f.w + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return x1 < 0 ? null : { x0, y0, x1, y1 }; };
const exists = async (p) => { try { await sharp(p).metadata(); return true; } catch { return false; } };

/** 가로 띠를 정사각에 가까운 칸으로 자른다(칸 수 = 너비 / 높이 반올림) */
async function strip(file, fw0) {
  if (!(await exists(file))) return null;
  const m = await sharp(file).metadata(), n = fw0 ? Math.max(1, Math.round(m.width / fw0)) : Math.max(1, Math.round(m.width / m.height)), fw = Math.floor(m.width / n), out = [];
  for (let i = 0; i < n; i += 1) out.push(await raw(file, { left: i * fw, top: 0, width: fw, height: m.height }));
  return out;
}

/** 투명 줄 · 칸 틈으로 나눈 격자(OGA 시트: 줄 = 대기 · 공격 · 점프 · 피격 · 죽음 · 달리기) */
async function gridRows(file) {
  const f = await raw(file), solidRow = (y) => { for (let x = 0; x < f.w; x += 1) if (f.d[(y * f.w + x) * 4 + 3] > 0) return true; return false; };
  const rows = []; let y = 0;
  while (y < f.h) { while (y < f.h && !solidRow(y)) y += 1; const y0 = y; while (y < f.h && solidRow(y)) y += 1; if (y > y0) rows.push([y0, y]); }
  const out = [];
  for (const [y0, y1] of rows) {
    const solidCol = (x) => { for (let yy = y0; yy < y1; yy += 1) if (f.d[(yy * f.w + x) * 4 + 3] > 0) return true; return false; };
    const frames = []; let x = 0;
    while (x < f.w) { while (x < f.w && !solidCol(x)) x += 1; const x0 = x; while (x < f.w && solidCol(x)) x += 1; if (x > x0) frames.push([x0, x]); }
    // 칸을 16 폭 상자로 맞춰 자른다(발 자리가 줄마다 같게) — 가운데 기준
    out.push(await Promise.all(frames.map(([a, b]) => { const c = Math.round((a + b) / 2), L = Math.max(0, Math.min(f.w - 18, c - 9)); return raw(file, { left: L, top: Math.max(0, y1 - 18), width: 18, height: Math.min(18, y1) }); })));
  }
  return out;
}

/** 한 id 의 동작 묶음 — 모두 왼쪽을 보게 돌려준다 { idle, move, atk, hit } */
async function frames(id) {
  const v = VENDOR[id], P = (p) => join(V, p);
  if (v.t === "n4") {
    const col = 2, fr = []; for (let r = 0; r < 4; r += 1) fr.push(await raw(P(v.f), { left: col * 16, top: r * 16, width: 16, height: 16 }));
    return { idle: [fr[0], fr[1], fr[2], fr[3]], move: fr, atk: null, hit: null };
  }
  if (v.t === "x") {
    const get = async (k) => { const out = []; for (let i = 0; i < 4; i += 1) { const p = P(v.f + k + i + ".png"); if (await exists(p)) out.push(flop(await raw(p))); } return out.length ? out : null; };
    const idle = (await get("_idle_anim_f")) ?? (await get("_anim_f")), move = (await get("_run_anim_f")) ?? idle;
    return { idle, move, atk: null, hit: null };
  }
  if (v.t === "o") {
    const rows = (await gridRows(P(v.f))).map((r) => r.map(flop));
    return { idle: rows[0], move: rows[5] ?? rows[0], atk: rows[1], hit: rows[3] };
  }
  const idle = (await strip(P(v.f + "Idle.png"), v.fw)) ?? (await strip(P(v.f + "Idle40x40.png"), v.fw));
  return { idle, move: (await strip(P(v.f + "Walk.png"), v.fw)) ?? idle, atk: await strip(P(v.f + (v.atk ?? "Attack.png")), v.fw), hit: await strip(P(v.f + "Hit.png"), v.fw) };
}

const pick = (a, i) => a[i % a.length];
const tint = (f, rgb, k) => { const d = Buffer.from(f.d); for (let i = 0; i < d.length; i += 4) if (d[i + 3]) for (let c = 0; c < 3; c += 1) d[i + c] = Math.round(d[i + c] * (1 - k) + rgb[c] * k); return { ...f, d }; };

/** creatureChibi 와 같은 꼴의 시트(Dots, 칸 n·z, 4 × 4) */
export async function vendorSheet(id, n, box, flip, z = 2) {
  const A = await frames(id), C = n * z;
  const ref = bbox(A.idle[0]) ?? { x0: 0, y0: 0, x1: A.idle[0].w - 1, y1: A.idle[0].h - 1 }, sw = ref.x1 - ref.x0 + 1, sh = ref.y1 - ref.y0 + 1;
  const th = (box.y1 - box.y0) * C, tw = (box.x1 - box.x0) * C;
  let k = Math.max(1, Math.round(th / sh)); while (k > 1 && sw * k > tw * 1.5) k -= 1;
  const cx0 = ((box.x0 + box.x1) / 2) * C, cx = flip ? C - cx0 : cx0, foot = Math.min(C - 2, box.y1 * C);
  const U = C / 100;
  // 칸 = [동작 그림, 밀기 x(칸 %), 들기 y(칸 %)]
  const atk = A.atk && A.atk.length >= 2 ? A.atk : null;
  const cells = [
    [0, 1, 2, 3].map((i) => [pick(A.idle, i), 0, 0]),
    atk ? [[atk[0], 2, 0], [pick(atk, 1), 4, 0]] : [[pick(A.move, 0), 2, 0], [pick(A.move, 1), 4, 0]],
    atk ? [0, 1, 2, 3].map((i) => [pick(atk, Math.min(atk.length - 1, i + (atk.length > 4 ? 1 : 0))), [-1, -5, -6, -2][i], i === 0 ? 1 : 0]) : [0, 1, 2, 3].map((i) => [pick(A.move, i + 2), [-1, -6, -7, -2][i], i === 1 ? 2 : 0]),
    A.hit ? [[A.hit[0], 4, 0], [tint(pick(A.hit, 1), [230, 80, 80], 0.3), 2, 0]] : [[tint(A.idle[0], [255, 255, 255], 0.75), 4, 0], [tint(A.idle[0], [230, 80, 80], 0.35), 2, 0]],
  ];
  // 칸마다 손으로 찍는다(정수배 최근접 · 칸 밖은 자른다)
  const W = C * 4, out = Buffer.alloc(W * W * 4);
  for (const [j, row] of cells.entries()) for (const [i, [f, dx, up]] of row.entries()) {
    const b = bbox(f); if (!b) continue;
    const left = Math.round(cx - (f.w * k) / 2 + dx * U), top = Math.round(foot - (b.y1 + 1) * k - up * U);
    for (let y = 0; y < f.h * k; y += 1) for (let x = 0; x < f.w * k; x += 1) {
      const si = (Math.floor(y / k) * f.w + Math.floor(x / k)) * 4; if (f.d[si + 3] < 40) continue;
      let px = left + x; const py = top + y; if (px < 0 || px >= C || py < 0 || py >= C) continue;
      if (flip) px = C - 1 - px;
      const di = ((j * C + py) * W + i * C + px) * 4; f.d.copy(out, di, si, si + 3); out[di + 3] = 255;
    }
  }
  const d = new Dots(W, W); out.copy(d.d); return d;
}
