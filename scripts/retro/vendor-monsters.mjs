// 몬스터 · 대장 4판 — 받은 도트 몬스터(2026-12-08, 사용자: "쓸만한 몬스터 4개 골랐어 리소스 수정").
//   묶음 셋(공개 저장소에 넣어도 되는 것만): Ninja Adventure(pixel-boy · CC0) · DungeonTileset II(0x72 · CC0) · Monsters Pack(CookieEfedu · OpenGameArt · CC BY 4.0).
//   원본 PNG 는 scripts/retro/vendor/<묶음>/ 에 라이선스와 같이 둔다. 고른 넷 중 Bear Warrior(joycatdev)는 유료 · 재배포 허락이 없어 뺐다.
//   시트 계약은 creatureChibi 그대로: 4 × 4 칸(대기 4 · 예비 2 · 공격 4 · 피격 2), 크기 · 발 자리는 원래 그림 상자(box)에 맞춘다.
//   적은 왼쪽을 본다. flip(게임이 뒤집는 넷)은 칸을 통째로 뒤집어 오른쪽을 보게. 확대는 정수배 · 최근접(도트 그대로).
import sharp from "sharp";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Dots } from "./dots.mjs";
import { STEPPE8 } from "./steppe8-table.mjs";

const V = join(dirname(fileURLToPath(import.meta.url)), "vendor");
const N = "ninja/", X = "0x72/", O = "oga/";

/** 게임 그림 id → 받은 그림. t: n4 = Ninja 몬스터 64² 시트(열 = 아래 · 위 · 왼 · 오른, 줄 = 걷기 4) · nb = Ninja 대장 가로 띠 · x = 0x72 낱장 · o = OGA 줄 시트
 *  2026-12-08 2판(사용자: "몬스터 1 · 2 · 14 · 20 · 19 · 16 · 22 · 30 · 32 · 42 · 43 · 45 로 바꿔주고 보스몬스터도 비슷하게") — 고른 열둘만 색 돌려 썼다.
 *  3판(같은 날, 사용자: "받은 몬스터 전부 서로 다르게") — 칸마다 다른 받은 그림. 고른 열둘은 자리를 지키고 나머지는 Ninja 몬스터 66종에서 골랐다.
 *  색 돌리기(hue · sat · val)는 쓰지 않는다(필요하면 다시 쓸 수 있게 recolor 는 남김). name = 팩 이름표(그림과 맞게) */
const nm = (dir, file = "SpriteSheet.png") => ({ t: "n4", f: N + "Monster/" + dir + "/" + file });
const nb = (dir, more = {}) => ({ t: "nb", f: N + "Boss/" + dir + "/", ...more });
export const VENDOR = {
  // ── 몬스터 ── 사냥터 초원 · 숲 · 폐허 · 용암 · 심연 순
  slime: { t: "o", f: O + "slime_sheet_v3.png", name: "슬라임" },
  "sf-mushy": { ...nm("Mushroom", "mushroom.png"), name: "버섯 방울이" },
  "sf-cyclops": { ...nm("Cyclope2"), name: "말랑이" },
  goblin: { ...nm("Slime2", "Slime2.png"), name: "풀잎 슬라임" },
  "goblin-shaman": { ...nm("Mushroom2", "mushroom2.png"), name: "파랑 버섯" },
  "sf-eyeplant": { ...nm("Eye", "Eye.png"), name: "외눈 잎새" },
  "sf-plant": { ...nm("Bamboo"), name: "대나무 꼬마" },
  "frost-wolf": { ...nm("Spirit"), name: "서리 유령" },
  "shadow-wolf-clean": { ...nm("Beast2", "Beast2.png"), name: "그림자 짐승" },
  "sf-bat": { ...nm("BlueBat"), name: "파랑 박쥐" },
  "skeleton-goblin": { ...nm("Skull"), name: "해골 방울" },
  "sf-tentacle": { ...nm("Slime", "Slime.png"), name: "물방울" },
  "stone-troll": { t: "x", f: X + "big_zombie", min: 0.55, name: "돌 거인" },
  ogre: { t: "x", f: X + "ogre", name: "오우거" },
  "magma-imp": { ...nm("Spirit2"), name: "불씨 도깨비" },
  "lava-drake": { ...nm("Flam"), name: "용암 불꽃" },
  hellhound: { ...nm("Beast", "Beast.png"), name: "불꽃 짐승" },
  "sf-dragon-red": { ...nm("DragonYellow"), name: "붉은 비룡" },
  "storm-drake": { ...nm("Reptile", "Reptile.png"), name: "폭풍 도마뱀" },
  dragon: { ...nm("Dragon"), name: "아기 비룡" },
  "void-imp": { ...nm("Eye2", "Eye2.png"), name: "공허의 눈" },
  "sf-ghost": { ...nm("Mole2", "Mole2.png"), name: "잿빛 유령" },
  "armored-ogre": { ...nm("Mollusc2", "Mollusc2.png"), name: "등딱지 거북" },
  "golden-lion-clean": { ...nm("GoldRacoon"), name: "황금 너구리" },
  "sf-dragon-blue": { ...nm("AxolotBlue"), name: "파랑 도롱뇽" },
  "sf-iceelemental": { ...nm("Slime3", "Slime3.png"), name: "얼음 슬라임" },
  "sf-icegolem": { ...nm("Octopus2"), name: "얼음 해파리" },
  "sf-insect": { ...nm("SpiderRed"), name: "붉은 거미" },
  "sf-lavagolem": { ...nm("Mole", "Mole.png"), name: "용암 두더지" },
  "sf-magicgolem": { ...nm("LanternRed"), name: "마법 등롱" },
  "sf-magmahound": { ...nm("Lizard2", "Lizard2.png"), name: "불 도마뱀" },
  "sf-mushking": { ...nm("KappaGreen"), name: "초록 갓파" },
  "sf-sandgolem": { ...nm("TRex"), name: "모래 공룡" },
  "sf-treefellow": { ...nm("Larva", "Larva.png"), min: 0.45, name: "숲 애벌레" },
  "sf-werewolf": { ...nm("Grey Trex"), name: "달빛 늑대룡" },
  // ── 대장 ── 같은 작가의 대장 띠 열다섯(서로 다른 그림)
  "moss-golem-clean": { ...nb("GiantSlime2", { fw: 62 }), name: "이끼 큰슬라임" },
  "thorn-boar-king": { ...nb("GiantFrog"), name: "가시 개구리 왕" },
  "goblin-warlord": { ...nb("DemonCyclop2"), name: "외눈 도깨비 대장" },
  "moon-wolf-king-clean": { ...nb("TenguBlue"), name: "월광 텐구" },
  "ancient-treant": { ...nb("GiantBamboo"), name: "고목 대나무 거인" },
  "spider-queen": { ...nb("SquidGreen"), name: "독 문어 여왕" },
  "wolf-king-clean": { ...nb("GiantRacoon"), name: "폐허 너구리 왕" },
  "ruin-sentinel": { ...nb("GiantRedSamurai", { fw: 96, atk: "AttackLeft.png" }), name: "폐허 무사" },
  minotaur: { ...nb("GiantFrog2"), name: "광폭 개구리" },
  "flame-wyvern-clean": { ...nb("GiantFlam"), name: "화염 큰불꽃" },
  "magma-golem": { ...nb("DemonCyclop"), name: "용암 외눈 도깨비" },
  "fire-demon": { ...nb("TenguRed"), name: "화염 텐구" },
  "abyss-titan": { ...nb("GiantSlime", { fw: 62 }), name: "심연 큰슬라임" },
  "void-lich": { ...nb("GiantSpirit"), name: "공허의 큰 정령" },
  "bone-dragon": { ...nb("SquidRed"), name: "심해 문어 대왕" },
};
/** 5판(2026-12-11, 사용자: "모두 게임에 적용 애니메이션 어색하지 않게 스프라이트 젠으로") — 이 저장소 원화 몬스터 10 · 대장 10 · 펫 10.
 *  원본은 한 장(정지 그림)뿐이다. 동작 칸은 그 한 장에서 파생해 vendor/own/<id>/ 에 둔다 — 칸마다 몸 · 색이 같아 어색하지 않다(칸별 생성은 체형이 튄다).
 *    idle-0..3 = sprite-gen(aldegad/sprite-gen, Apache-2.0) breathe 숨쉬기 · move-0..3 = 다리 흔들기/통통 뛰기 · atk-0..2 = 젖힘 → 찌름 → 거둠(자리 이동은 vendorSheet 가 더한다).
 *  모두 왼쪽을 본다. 옛 받은 도트 항목은 위 표에 남기고 여기서 덮는다 — 남은 칸(몬스터 14 · 대장 5)은 받은 도트 그대로 */
const own = (name) => ({ t: "own", name });
export const OWN = {
  slime: own("초원 우는토끼"), "sf-cyclops": own("가시꼬리 토끼"), goblin: own("카라부란 약탈병"), "sf-plant": own("수정 딱정벌레"), "sf-bat": own("큰귀 박쥐"),
  "skeleton-goblin": own("모래 전갈"), "sf-tentacle": own("초원 오소리"), "magma-imp": own("불꼬리 도롱뇽"), "sf-ghost": own("오보 도깨비불"), "void-imp": own("까마귀 척후"),
  "moss-golem-clean": own("석인상 수호령"), "goblin-warlord": own("철갑 야크 대장"), "moon-wolf-king-clean": own("서리 예티"), "ancient-treant": own("룬 나무 정령"), "spider-queen": own("모래벌레 여왕"),
  minotaur: own("사슴돌 거인"), "ruin-sentinel": own("번개 그리폰"), "magma-golem": own("불꽃 낙타 왕"), "void-lich": own("검은 무당"), "bone-dragon": own("화석 거룡"),
  // 6판(2026-12-14, 사용자: "초원전사키우기 관점에서 어색한거 모두 재생성"): 1 · 2 지역의 18px 받은 도트(버섯 · 물방울 · 늑대) 다섯과 3 지역 돌 꼬마를 초원 짐승으로.
  //   원본 = 나노바나나 2 한 장(vendor/nanobanana/creatures-steppe-1.webp, 위 원화 넷을 참조로 같은 그림결), 칸 = own-derive.mjs, 팩 = own-rebake.mjs + topdown-sprites.mjs
  "sf-mushy": own("초원 마멋"), "goblin-shaman": own("긴귀 고슴도치"), "sf-eyeplant": own("아기 수리"), "frost-wolf": own("서리 늑대"), "shadow-wolf-clean": own("그림자 늑대"), "stone-troll": own("아기 야크"),
  //   두 번째 장(creatures-steppe-2.webp): 사냥터 3~5 지역과 황금 몬스터에 남은 받은 도트 여덟 + 성문 방어 모래 공룡
  "golden-lion-clean": own("황금 눈표범"), ogre: own("초원 불곰"), "lava-drake": own("불꼬리 여우"), hellhound: own("불뿔 산양"), "sf-dragon-red": own("붉은 아기 용"),
  "storm-drake": own("천둥 수리"), dragon: own("구름 아기 용"), "armored-ogre": own("철갑 멧돼지"), "sf-sandgolem": own("모래 도마뱀"),
  //   세 번째 장(creatures-steppe-3.webp): 성문 방어에만 나오는 sf-* 열 종(남은 두 칸 사이가 영양 · 쌍봉낙타는 아직 안 쓴다)
  "sf-dragon-blue": own("푸른 물도롱뇽"), "sf-iceelemental": own("얼음 결정 정령"), "sf-icegolem": own("아기 매머드"), "sf-insect": own("붉은 눈 거미"), "sf-lavagolem": own("용암 거북"),
  "sf-magicgolem": own("북 무당"), "sf-magmahound": own("불꽃 망아지"), "sf-mushking": own("연못 두꺼비"), "sf-treefellow": own("초원 애벌레"), "sf-werewolf": own("뿔 늑대"),
  //   네 번째 장(creatures-steppe-4.webp): 남은 받은 도트 대장 넷(멧돼지 왕은 오른쪽을 봐서 뒤집어 넣었다)
  "thorn-boar-king": own("가시덤불 멧돼지 왕"), "wolf-king-clean": own("늑대 왕"), "flame-wyvern-clean": own("불꽃 와이번"), "abyss-titan": own("망가스"),
  // 펫 — 시트를 이 표로 굽는다. 위에서 보는 사냥터 시트는 topdown-sprites --monsters pet-<id> 가 nbatk 공격 띠와 함께 굽는다
  "pet-slime": own("아기 마멋"), "pet-goblin": own("마눌 고양이"), "pet-wolf": own("하닥 늑대"), "pet-ogre": own("아기 야크"), "pet-dragon": own("아기 쌍봉낙타"),
  "pet-boss": own("검독수리"), "pet-cat": own("아기 눈표범"), "pet-frog": own("긴귀 날쥐"), "pet-fox": own("코사크 여우"), "pet-penguin": own("아기 망아지"),
  "pet-eaglechick": own("금빛 독수리 새끼"), "pet-skywolf": own("천상 늑대"),   // 2026-12-28 등급표 시안 UR · UUR (pets-tier.mjs)
  "pet-lamb": own("아기 양"), "pet-goatkid": own("아기 염소"), "pet-bankhar": own("방카르 강아지"),   // 2026-12-31 목장 펫 R · SR · SSR (pets-ranch.mjs)
  // 7판(2026-12-31, creatures-steppe6.mjs): 남은 흔한 판타지 여덟(슬라임 · 등불 고블린 · 고글 두더지 · 외눈 박쥐구슬 · 촛불 유령 · 돌 골렘 · 먹구름 거인 · 용암 골렘)을 초원 동물 · 몽골 옛이야기로 — 이름은 위 줄에서 바꿨다. 카라부란은 주인공과 같은 2.5등신으로 다시(나노바나나 3, creatures-steppe-7.webp)
  // 적장 카라부란(2026-12-30, 24층 결전 · titans/karaburan.ts) — 나노바나나 3 한 장(vendor/nanobanana/karaburan.webp, 자홍 바탕 · 왼쪽을 봄)을 키 104 로 줄여 own-derive
  karaburan: own("적장 카라부란"),
  // 9판(2026-12-31, creatures-steppe6.mjs 14번 장): 받은 도트 화염 텐구를 대장간 거인으로
  "fire-demon": own("대장간 거인"),
  // 8판(2026-12-31, creatures-steppe6.mjs 8~12번 장): 두 달치 지역 6~10 의 몬스터 열넷 · 대장 열 — 새 id(팩 시트 없음). 지역 표는 src/titans/bestiary.ts
  "dusk-wolf": own("황혼 늑대"), "dusk-raider": own("황혼 창병"), "steppe-bison": own("초원 들소"), "sand-hyena": own("모래 하이에나"), "canyon-brute": own("협곡 거한"),
  "death-worm": own("올고이 호르호이"), "snow-lynx": own("설원 스라소니"), "woolly-rhino": own("털코뿔소"), "snow-owl": own("흰올빼미"), "iron-guard": own("흑철 근위병"),
  "fire-archer": own("불화살 궁수"), "sky-luu": own("구름 용"), "sky-guard": own("천공 수호병"), "star-deer": own("별빛 사슴"),
  "dusk-captain": own("황혼 기병대장"), "redsand-tyrant": own("적사 폭군"), "frost-giant-king": own("서리 거인왕"), "iron-khan": own("흑철 대칸"), "storm-luu": own("태초의 폭풍룡"),
  "siege-hammerer": own("공성 망치병"), "war-mastiff": own("흑철 군견"), "fort-crossbow": own("흑철 쇠뇌병"), "storm-golem": own("뇌운 거인"), "wind-fox": own("바람 여우"), "wind-foal": own("바람말 히모리"),   // 15번 장: 성채 · 천공왕좌 일반 몬스터
  "desert-scorpion-king": own("사막 전갈왕"), "steel-helm-king": own("강철 투구왕"), "snow-wolf-king": own("설산 늑대왕"),   // 13번 장: 지역 2~4 대장
  "dusk-eagle-king": own("황혼 수리 왕"), "death-worm-king": own("올고이 호르호이 왕"), "mammoth-chief": own("매머드 족장"), "siege-yak": own("공성 야크"), "khan-garid": own("칸 가리드"),
};
// 8판(2026-12-31, creatures-steppe8.mjs · steppe8-table.mjs): 지역 열 곳 몬스터 60 · 대장 29 새 id(m8- · b8-) · 펫 진화 2단 · 3단(pet-<종>-2 · -3). 이미 있는 펫 자리는 위 이름 그대로
for (const sh of STEPPE8) for (const cell of sh.cells) {
  if (!cell || OWN[cell[0]]) continue;
  const evo = /^(pet-[a-z]+)-([23])$/.exec(cell[0]);
  OWN[cell[0]] = own(cell[1] ?? (evo ? `${OWN[evo[1]]?.name ?? evo[1]} ${evo[2]}단` : cell[0]));
}
Object.assign(VENDOR, OWN);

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

/** 색 돌리기(°) · 채도 · 밝기 — 같은 그림을 다른 몬스터로 가를 때 */
function recolor(f, hue = 0, sat = 1, val = 1) {
  if (!hue && sat === 1 && val === 1) return f;
  const d = Buffer.from(f.d), c = Math.cos((hue * Math.PI) / 180), s = Math.sin((hue * Math.PI) / 180);
  // YIQ 색상 회전(밝기 축은 그대로)
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const r = d[i], g = d[i + 1], b = d[i + 2];
    const y = 0.299 * r + 0.587 * g + 0.114 * b; let ii = 0.596 * r - 0.274 * g - 0.322 * b, q = 0.211 * r - 0.523 * g + 0.312 * b;
    const i2 = (ii * c - q * s) * sat, q2 = (ii * s + q * c) * sat, Y = y * val;
    d[i] = Math.max(0, Math.min(255, Math.round(Y + 0.956 * i2 + 0.621 * q2)));
    d[i + 1] = Math.max(0, Math.min(255, Math.round(Y - 0.272 * i2 - 0.647 * q2)));
    d[i + 2] = Math.max(0, Math.min(255, Math.round(Y - 1.106 * i2 + 1.703 * q2)));
  }
  return { ...f, d };
}
const recolorAll = (A, v) => Object.fromEntries(Object.entries(A).map(([k, list]) => [k, list ? list.map((f) => recolor(f, v.hue ?? 0, v.sat ?? 1, v.val ?? 1)) : list]));

/** 한 id 의 동작 묶음 — 모두 왼쪽을 보게, 색은 hue · sat · val 대로 { idle, move, atk, hit } */
async function frames(id) { return recolorAll(await rawFrames(id), VENDOR[id]); }
export async function rawFrames(id) {
  const v = VENDOR[id], P = (p) => join(V, p);
  if (v.t === "own") {   // 한 장에서 파생한 칸(왼쪽을 봄) — 맞는 칸은 대기 칸에 색을 입힌다
    const get = async (k) => { const out = []; for (let i = 0; i < 8; i += 1) { const p = P("own/" + id + "/" + k + "-" + i + ".png"); if (!(await exists(p))) break; out.push(await raw(p)); } return out.length ? out : null; };
    return { idle: await get("idle"), move: await get("move"), atk: await get("atk"), hit: null };
  }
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
    return { idle: rows[0], move: rows[5] ?? rows[0], atk: rows[1], hit: null };   // 맞는 줄은 하얀 번쩍임뿐이라 대기 칸에 색을 입힌다
  }
  const idle = (await strip(P(v.f + "Idle.png"), v.fw)) ?? (await strip(P(v.f + "Idle40x40.png"), v.fw));
  return { idle, move: (await strip(P(v.f + "Walk.png"), v.fw)) ?? idle, atk: await strip(P(v.f + (v.atk ?? "Attack.png")), v.fw), hit: await strip(P(v.f + "Hit.png"), v.fw) };
}

const pick = (a, i) => a[i % a.length];
const tint = (f, rgb, k) => { const d = Buffer.from(f.d); for (let i = 0; i < d.length; i += 4) if (d[i + 3]) for (let c = 0; c < 3; c += 1) d[i + c] = Math.round(d[i + c] * (1 - k) + rgb[c] * k); return { ...f, d }; };

/** creatureChibi 와 같은 꼴의 시트(Dots, 칸 n·z, 4 × 4) */
/** 원화(own)를 비율 s 로 — 정수배면 최근접 그대로, 아니면 최근접으로 올린 뒤 부드럽게 줄이고 알파만 딱 끊는다 */
async function scaleAll(A, s) {
  const one = async (f) => { const w = Math.max(1, Math.round(f.w * s)), h = Math.max(1, Math.round(f.h * s)), up = Math.max(1, Math.ceil(s)); let img = sharp(f.d, { raw: { width: f.w, height: f.h, channels: 4 } }); if (up > 1) img = sharp(await img.resize(f.w * up, f.h * up, { kernel: "nearest" }).raw().toBuffer(), { raw: { width: f.w * up, height: f.h * up, channels: 4 } }); const d = await img.resize(w, h, { kernel: "lanczos3" }).raw().toBuffer(); for (let q = 3; q < d.length; q += 4) d[q] = d[q] >= 128 ? 255 : 0; return { w, h, d }; };
  return Object.fromEntries(await Promise.all(Object.entries(A).map(async ([k, list]) => [k, list ? await Promise.all(list.map(one)) : list])));
}
export async function vendorSheet(id, n, box, flip, z = 2) {
  let A = await frames(id); const C = n * z, OWNED = VENDOR[id].t === "own";
  const ref = bbox(A.idle[0]) ?? { x0: 0, y0: 0, x1: A.idle[0].w - 1, y1: A.idle[0].h - 1 }, sw = ref.x1 - ref.x0 + 1, sh = ref.y1 - ref.y0 + 1;
  const th = (box.y1 - box.y0) * C, tw = (box.x1 - box.x0) * C;
  let k = Math.max(1, Math.round(th / sh)); while (k > 1 && sw * k > tw * 1.5) k -= 1; k = Math.max(k, Math.round(((VENDOR[id].min ?? (n >= 128 && z === 2 ? 0.5 : 0.34)) * C) / sh));   // 원래 상자가 작아도 도트가 읽히게
  // 원화: 원래 그림 상자 높이에 맞춘 비율(폭은 칸 90% · 높이 86% · 상자 폭 1.3배 안 — 덤빔 기울기 자리) — 칸마다 같은 비율이라 몸이 안 튄다. 정수배에 가까우면 최근접 그대로
  if (OWNED) { let s = Math.min(th / sh, (tw * 1.3) / sw, (C * 0.9) / sw, (C * 0.86) / sh); if (Math.abs(s - Math.round(s)) < 0.12 && Math.round(s) >= 1) k = Math.round(s); else { A = await scaleAll(A, s); k = 1; } }
  const cx0 = ((box.x0 + box.x1) / 2) * C, cx = flip ? C - cx0 : cx0, foot = Math.min(C - 2, box.y1 * C);
  const U = C / 100;
  // 칸 = [동작 그림, 밀기 x(칸 %), 들기 y(칸 %)]
  const atk = A.atk && A.atk.length >= 2 ? A.atk : null;
  const cells = [
    [0, 1, 2, 3].map((i) => [pick(A.idle, i), 0, 0]),
    atk ? [[atk[0], 2, 0], [VENDOR[id].t === "own" ? atk[0] : pick(atk, 1), 4, 0]] : [[pick(A.move, 0), 2, 0], [pick(A.move, 1), 4, 0]],
    atk ? [0, 1, 2, 3].map((i) => [pick(atk, Math.min(atk.length - 1, i + (atk.length > 4 ? 1 : 0))), [-1, -5, -6, -2][i], i === 0 ? 1 : 0]) : [0, 1, 2, 3].map((i) => [pick(A.move, i + 2), [-1, -6, -7, -2][i], i === 1 ? 2 : 0]),
    A.hit ? [[A.hit[0], 4, 0], [tint(pick(A.hit, 1), [230, 80, 80], 0.3), 2, 0]] : [[tint(A.idle[0], [255, 255, 255], 0.75), 4, 0], [tint(A.idle[0], [230, 80, 80], 0.35), 2, 0]],
  ];
  // 칸마다 손으로 찍는다(정수배 최근접 · 칸 밖은 자른다)
  const W = C * 4, out = Buffer.alloc(W * W * 4); let clipped = 0;
  for (const [j, row] of cells.entries()) for (const [i, [f, dx, up]] of row.entries()) {
    const b = bbox(f); if (!b) continue;
    let left = Math.round(cx - (f.w * k) / 2 + dx * U), top = Math.round(foot - (b.y1 + 1) * k - up * U);
    if (OWNED) { left = Math.max(-b.x0 * k, Math.min(C - (b.x1 + 1) * k, left)); top = Math.max(-b.y0 * k, top); }   // 원화는 칸 안으로 당긴다
    for (let y = 0; y < f.h * k; y += 1) for (let x = 0; x < f.w * k; x += 1) {
      const si = (Math.floor(y / k) * f.w + Math.floor(x / k)) * 4; if (f.d[si + 3] < 40) continue;
      let px = left + x; const py = top + y; if (px < 0 || px >= C || py < 0 || py >= C) { clipped += 1; continue; }
      if (flip) px = C - 1 - px;
      const di = ((j * C + py) * W + i * C + px) * 4; f.d.copy(out, di, si, si + 3); out[di + 3] = 255;
    }
  }
  if (clipped && OWNED) throw new Error(`칸 밖으로 잘린 점 ${clipped} — ${id} (n ${n} · z ${z})`);
  const d = new Dots(W, W); out.copy(d.d); return d;
}
