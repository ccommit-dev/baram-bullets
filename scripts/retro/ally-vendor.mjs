// 받은 도트 동료 (2026-12-09, 사용자: 캐릭터 12판 "2번 6번 동료로 채택" → "이어서 진행" — 주인공과 같은 그림이면 동료 쪽만 색을 바꾼다)
//   원본 = scripts/retro/vendor/heroes/ (주인공 hero-ext.mjs 와 같은 Classic Hero 격자 41 × 30, 1px 격자선)
//   팩 동료 시트 = 8 × 4 칸, 칸 80 × 61 (ally-chibi 와 같은 틀 · 줄 = 대기 6 · 걷기 6 · 공격 8 · 피격 4) — 게임 쪽은 바꿀 것이 없다.
//   그림은 ×2 최근접, 몸 가운데 x 40(공격 32 — 창끝이 칸 안에) · 발 줄 58 (다른 동료 대기 칸 상자 x 22 ~ 56 · y ~ 57 에 맞춤)
//   스킨 팩을 꺼도 빈칸이 없게 원래 자리(public/titans/anim/allies/<id>.webp, 칸 360 × 274)에 같은 그림을 키워 둔다 — origSheet
// 동료 전원 (2026-12-09 저녁, 사용자: 동료 13판 시안 "위 내용들로 모두다 수정 배포진행")
//   손그림 동료 76명(ally-chibi)을 주인공과 같은 Classic Hero 계열 받은 도트 12종(vendor/allies, README 참고)으로 바꾼다.
//   12종으로 76명을 채우므로 역할 · 공격 방식이 맞는 몸을 고르고(지팡이 → 강령술사, 활 · 총 → 머스킷 병사, 방패 → 갑옷 단검수, 도끼 → 오우거 …),
//   같은 몸끼리는 옷(또는 털 · 머리) 색으로 나눈다(ALLY_LOOK). 외곽선 · 살색 · 쇳빛은 그대로 — 바꾸는 건 몸마다 정한 색(coat)뿐.
//   2026-12-10 동료 14판 "3,4 제외하고 동료 추가" → 몸 8종 더(모험가 소녀 · 대포수 · 해골 검사 · 불타는 자 · 꼬마 악마 · 삼지창 도깨비 · 붉은 띠 닌자 · 드워프). 동료 수는 그대로, 한 몸에 몰렸던 동료를 나눴다.
//   원본 칸은 두 가지: 격자(41 × 30, 칸 자리가 곧 몸 자리) · 묶음(Disthron "Ye Oldy" 시트, 칸이 고르지 않아 그림 상자 [x, y, w, h] — 발 줄 = 상자 바닥,
//   몸 가운데 = 대기 첫 칸의 발 점들과 가장 잘 겹치게 옮긴 자리). 원래 자리 시트(origSheet)는 원래 그림이 없는 동료(힐다)만 만든다.
import sharp from "sharp";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = join(dirname(fileURLToPath(import.meta.url)), "vendor");
const CW = 80, CH = 61, COLS = 8, ROWS = 4, K = 2, FOOT = 58;

/** 동료 id → 원본 · 칸 · 색 바꾸기. 칸은 [열, 줄](격자), 피격은 [열, 줄, 뒤로 밀림 px] */
const HILDA = {
  // 뿔투구 방패수 — 주인공 캐릭터 frost 와 같은 원본이라 망토(남보라 → 진홍) · 머리(금발 → 적갈)를 바꾼다 — 투구까지 청동으로 돌리면 얼굴 가리개가 갈색 덩어리가 된다
  hilda: {
    dir: "heroes", file: "valkyrie.png", grid: true, body: 16,
    idle: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 2], [0, 1]],
    walk: [[1, 0], [1, 1], [1, 2], [1, 3], [1, 4], [1, 5]],
    attack: [[0, 0], [2, 0], [3, 0], [3, 1], [3, 1], [3, 0], [2, 5], [0, 0]],
    hit: [[0, 0, -2], [0, 0, -3], [0, 1, -2], [0, 1, -1]],
    recolor: "hilda",
  },
};

// 격자 시트 공통 — 열 0 = 대기 4칸 · 열 1 = 걷기 6칸
const GI = [[0, 0], [0, 1], [0, 2], [0, 3], [0, 2], [0, 1]], GW = [[1, 0], [1, 1], [1, 2], [1, 3], [1, 4], [1, 5]];
const gHit = (c, r) => [[c, r, -2], [c, r, -3], [0, 0, -2], [0, 0, -1]];
// 묶음 시트 — 대기 4칸 상자로 6칸(0 1 2 3 2 1), 피격 = 다친 얼굴 칸 둘 + 대기 칸 뒤로 밀림
const bIdle = (f) => [f[0], f[1], f[2], f[3], f[2], f[1]];
const bHit = (hurt, i0) => [[...hurt, -2], [...hurt, -3], [...i0, -2], [...i0, -1]];

/** 받은 몸 12종 — 원본 · 칸 · 바꿀 색(coat: 원본 팔레트의 정확한 색, 첫 색이 기준 색상) */
const BODIES = {
  // 강령술사 — 보라 두건 · 지팡이(열 3 = 지팡이 겨누기)
  necro: (() => {
    const i = [[21, 16, 15, 18], [42, 15, 15, 19], [63, 15, 15, 19], [82, 16, 15, 18]], a = [[19, 95, 16, 18], [40, 96, 26, 17], [70, 96, 25, 17], [100, 96, 23, 17]];
    return { file: "necro.png", idle: bIdle(i), walk: [[21, 38, 16, 18], [39, 35, 18, 20], [60, 36, 17, 20], [79, 38, 19, 18], [100, 35, 20, 20], [120, 37, 20, 19]], attack: [i[0], a[0], a[1], a[2], a[3], a[3], a[2], a[0]], hit: bHit([102, 16, 15, 15], i[0]), coat: [[180, 62, 255], [125, 43, 177], [59, 18, 85]] };
  })(),
  // 총사 대장 — 깃털 모자 · 칼 찌르기(줄 4). 줄 1 의 뒤 두 칸은 칼 드는 칸이라 걷기는 앞 넷만 · 다친 얼굴 칸이 없어 피격은 대기 칸 뒤로 밀림
  captain: (() => {
    const i = [[6, 4, 16, 21], [27, 3, 16, 22], [48, 3, 16, 22], [67, 4, 16, 21]], w = [[5, 31, 17, 22], [25, 31, 18, 21], [46, 31, 18, 22], [65, 31, 18, 22]], a = [[2, 110, 17, 22], [22, 112, 29, 20], [54, 112, 33, 20], [90, 112, 33, 20], [127, 111, 22, 21], [149, 111, 21, 21]];
    return { file: "musket-captain.png", key: [245, 81, 255], idle: bIdle(i), walk: [w[0], w[1], w[2], w[3], w[0], w[1]], attack: [i[0], a[0], a[1], a[2], a[3], a[3], a[4], a[5]], hit: [[...i[0], -2], [...i[0], -3], [...i[1], -2], [...i[1], -1]], coat: [[62, 154, 218], [70, 101, 200]] };
  })(),
  // 해적 선장 — 빨간 두건 · 칼 내려베기(열 2)
  pirate: { file: "pirate.png", grid: true, body: 17, idle: GI, walk: GW, attack: [[0, 0], [2, 1], [2, 1], [2, 2], [2, 3], [2, 3], [3, 2], [0, 0]], hit: gHit(4, 1), coat: [[255, 0, 0], [186, 0, 0], [118, 0, 0]] },
  // 단검 도적 — 주황 머리 · 단검 찌르기(줄 4)
  knife: (() => {
    const i = [[21, 20, 18, 16], [42, 19, 18, 17], [63, 20, 18, 16], [82, 20, 18, 16]], a = [[19, 96, 14, 16], [37, 96, 22, 16], [64, 96, 21, 16], [84, 96, 22, 16], [109, 96, 21, 16]];
    return { file: "knife.png", key: [157, 142, 135], idle: bIdle(i), walk: [[21, 39, 14, 16], [39, 38, 18, 16], [60, 39, 17, 16], [79, 39, 17, 16], [100, 38, 18, 16], [120, 39, 18, 16]], attack: [i[0], a[0], a[1], a[2], a[3], a[4], a[0], i[0]], hit: bHit([102, 19, 15, 15], i[0]), coat: [[228, 115, 0], [140, 70, 0], [63, 31, 0], [248, 150, 66]] };
  })(),
  // 갑옷 단검수 — 쇠 투구 · 갈색 옷(옷만 바꾼다)
  armored: (() => {
    const i = [[24, 20, 15, 16], [45, 19, 15, 17], [66, 20, 15, 16], [85, 20, 15, 16]], a = [[22, 96, 12, 16], [42, 96, 17, 16], [66, 96, 21, 16], [89, 96, 17, 16], [111, 96, 21, 16]];
    return { file: "knife-armored.png", key: [245, 81, 255], idle: bIdle(i), walk: [[24, 39, 12, 16], [45, 38, 12, 16], [66, 39, 12, 16], [85, 39, 12, 16], [106, 38, 12, 16], [126, 39, 12, 16]], attack: [i[0], a[0], a[1], a[2], a[3], a[4], a[0], i[0]], hit: bHit([104, 18, 13, 16], i[0]), coat: [[140, 70, 0], [63, 31, 0]] };
  })(),
  // 머스킷 병사 — 서서 겨누고 쏘기(줄 5)
  musket: (() => {
    const i = [[8, 1, 14, 22], [29, 0, 14, 23], [50, 0, 14, 23], [69, 1, 14, 22]], a = [[5, 94, 16, 21], [24, 97, 25, 18], [53, 97, 28, 18], [82, 97, 30, 18], [116, 97, 28, 18]];
    return { file: "musket.png", key: [245, 81, 255], idle: bIdle(i), walk: [[7, 49, 16, 21], [28, 46, 14, 23], [49, 47, 14, 23], [68, 49, 16, 21], [89, 46, 17, 23], [109, 48, 17, 22]], attack: [i[0], a[0], a[1], a[2], a[3], a[3], a[4], i[0]], hit: bHit([89, 0, 14, 21], i[0]), coat: [[146, 97, 13], [132, 107, 13], [178, 104, 72]] };
  })(),
  // 가시 전사 — 창 찌르기(줄 4)
  spike: (() => {
    const i = [[9, 1, 12, 22], [30, 0, 12, 23], [51, 0, 12, 23], [70, 1, 12, 22]], a = [[7, 94, 13, 21], [25, 97, 24, 18], [54, 99, 27, 16], [83, 99, 29, 16]];
    return { file: "spike.png", idle: bIdle(i), walk: [[9, 49, 13, 21], [30, 46, 12, 23], [51, 47, 12, 23], [70, 49, 13, 21], [91, 46, 14, 23], [111, 48, 14, 22]], attack: [i[0], a[0], a[1], a[2], a[3], a[3], a[2], i[0]], hit: bHit([89, 0, 13, 21], i[0]), coat: [[140, 70, 0], [63, 31, 0], [146, 97, 13]] };
  })(),
  // 오우거 — 몽둥이 내려치기(열 3), 피격 = 눈 감은 칸(열 2 줄 2) · 살색(초록)을 바꾼다
  ogre: { file: "ogre.png", grid: true, body: 15, portrait: { win: 20 }, idle: GI, walk: GW, attack: [[0, 0], [3, 0], [3, 1], [3, 2], [3, 3], [3, 3], [3, 0], [0, 0]], hit: gHit(2, 2), coat: [[41, 165, 35], [36, 114, 32], [8, 132, 19], [129, 208, 125]] },
  // 토끼 Surge — 날아차기(열 4) · 털색을 바꾼다
  rabbit: { file: "rabbit-surge.png", grid: true, body: 16, portrait: { dy: 4 }, idle: GI, walk: GW, attack: [[0, 0], [3, 0], [3, 1], [4, 0], [4, 1], [4, 2], [3, 2], [0, 0]], hit: gHit(5, 2), coat: [[206, 76, 1], [156, 54, 0]] },
  // 개구리 — 한 줄 12칸(32 × 29, 위 3줄 비움), 공격 = 뛰어들기(10번 칸)
  frog: { file: "frog.png", strip: { fw: 32, fh: 29, oy: 3 }, body: 15, idle: [[0], [1], [2], [3], [2], [1]], walk: [[4], [5], [6], [7], [8], [9]], attack: [[0], [11], [10, 3], [10, 6], [10, 8], [10, 6], [11, 2], [0]], hit: [[0, -2], [0, -3], [1, -2], [1, -1]], band: [100, 135, 0.5] },
  // 정비공 — 렌치 휘두르기(열 2 줄 1 = 휘두른 빛) · 머리색을 바꾼다
  mechanic: { file: "mechanic.png", grid: true, body: 15, idle: GI, walk: GW, attack: [[0, 0], [2, 0], [2, 1], [2, 1], [2, 3], [3, 1], [3, 1], [0, 0]], hit: gHit(5, 2), coat: [[250, 228, 74], [200, 181, 59]] },
  // 노란 옷 모험가 — 주먹(열 3) · 윗옷 색을 바꾼다
  // ── 2026-12-10 동료 14판에서 더한 몸 8종(사용자: "3,4 제외하고 동료 추가") — 색만 다르던 동료를 나눠 옮겼다
  // 모험가 소녀 — 맨손 · 파란 옷(줄 4 = 손 내밀기)
  girl: (() => {
    const i = [[30, 21, 12, 16], [51, 20, 12, 17], [72, 20, 12, 17], [91, 21, 12, 16]], a = [[28, 97, 12, 16], [49, 97, 14, 16], [70, 97, 14, 16]];
    return { file: "girl.png", key: [245, 81, 255], idle: bIdle(i), walk: [[30, 40, 12, 16], [51, 39, 13, 16], [72, 40, 12, 16], [91, 40, 12, 16], [112, 39, 13, 16], [132, 40, 13, 16]], attack: [i[0], a[0], a[1], a[2], a[2], a[1], a[0], i[0]], hit: bHit([111, 20, 13, 15], i[0]), coat: [[62, 154, 218], [70, 101, 200], [73, 94, 197]] };
  })(),
  // 대포수 — 총사 대장과 같은 묶음의 병사, 칼 찌르기(줄 6) · 대포 그림은 안 쓴다
  cannon: (() => {
    const i = [[9, 5, 14, 20], [30, 4, 14, 21], [51, 5, 14, 20], [70, 5, 14, 20]], a = [[5, 112, 15, 20], [25, 114, 23, 18], [57, 114, 26, 18], [92, 114, 18, 18], [113, 114, 18, 18]];
    return { file: "cannon.png", key: [245, 81, 255], idle: bIdle(i), walk: [[8, 33, 15, 20], [29, 32, 14, 20], [50, 32, 14, 21], [69, 33, 15, 20], [90, 32, 15, 20], [110, 33, 15, 20]], attack: [i[0], a[0], a[1], a[2], a[2], a[3], a[4], i[0]], hit: bHit([90, 4, 14, 19], i[0]), coat: [[178, 104, 72], [146, 97, 13], [132, 107, 13]] };
  })(),
  // 해골 검사 — 대기 3칸 · 걷기 5칸 · 칼 찌르기(줄 6). 뼈가 흰색이라 색은 뼈에 옅게 입힌다(look.sa)
  skeleton: (() => {
    const i = [[10, 6, 13, 18], [52, 5, 13, 19], [71, 6, 13, 18]], w = [[10, 27, 13, 19], [53, 28, 10, 18], [71, 27, 13, 19], [92, 24, 13, 21], [112, 26, 13, 20]], a = [[8, 90, 13, 19], [28, 92, 23, 17], [56, 94, 26, 15]];
    return { file: "skeleton.png", key: [245, 81, 255], idle: [i[0], i[1], i[2], i[1], i[0], i[1]], walk: [w[0], w[1], w[2], w[3], w[4], w[0]], attack: [i[0], a[0], a[0], a[1], a[2], a[2], a[1], i[0]], hit: [[...i[0], -2], [...i[0], -3], [...i[1], -2], [...i[1], -1]], coat: [[255, 255, 255], [250, 250, 250], [166, 166, 166]] };
  })(),
  // 불타는 자 — 불꽃 몸, 주먹(줄 2 앞 두 칸) · 불꽃 색을 바꾼다. 줄 0 의 뒤 두 칸은 불이 꺼져 가는 칸이라 대기에 안 넣는다
  fire: (() => {
    const i = [[6, 11, 14, 22], [22, 12, 15, 21], [40, 12, 13, 21], [55, 13, 15, 20], [73, 13, 15, 20], [90, 12, 13, 21]], a = [[3, 86, 16, 22], [21, 87, 16, 21]];
    return { file: "burning-man.png", idle: bIdle(i), walk: [[4, 47, 13, 23], [21, 48, 14, 22], [40, 47, 13, 23], [57, 48, 14, 22], [75, 49, 17, 21], [95, 48, 13, 22]], attack: [i[0], a[0], a[0], a[1], a[1], a[1], a[0], i[0]], hit: [[...i[0], -2], [...i[0], -3], [...i[1], -2], [...i[1], -1]], coat: [[235, 137, 49], [247, 226, 107]] };
  })(),
  // 꼬마 악마 — 주먹(열 3)
  imp: { file: "demon-red.png", grid: true, body: 16, idle: GI, walk: GW, attack: [[0, 0], [3, 0], [3, 1], [3, 2], [3, 3], [3, 3], [3, 0], [0, 0]], hit: gHit(0, 1), coat: [[197, 0, 0], [93, 17, 17], [92, 17, 17]] },
  // 삼지창 도깨비 — 삼지창 찌르기(열 3)
  trident: { file: "demon-trident.png", grid: true, body: 16, idle: GI, walk: GW, attack: [[0, 0], [3, 0], [3, 1], [3, 2], [3, 2], [3, 3], [3, 0], [0, 0]], hit: gHit(0, 1), coat: [[197, 0, 0], [93, 17, 17], [92, 17, 17]] },
  // 붉은 띠 닌자 — 32 × 32 칸(격자선 없음, 줄 = 동작). 줄 0 대기 · 줄 1 걷기 · 줄 9 활 · 다친 얼굴 = 줄 0 열 5 · 머리띠 색을 바꾼다
  ninja: { file: "ninja-red.png", grid: true, cell: { w: 32, h: 32 }, body: 16, idle: [[0, 0], [1, 0], [2, 0], [3, 0], [2, 0], [1, 0]], walk: [[0, 1], [1, 1], [2, 1], [3, 1], [0, 1], [1, 1]], attack: [[0, 9], [1, 9], [2, 9], [3, 9], [4, 9], [5, 9], [1, 9], [0, 9]], hit: [[5, 0, -2], [5, 0, -3], [0, 0, -2], [0, 0, -1]], coat: [[205, 0, 0]] },
  // 드워프 — 대기 4칸뿐(CC BY 3.0). 걷기 · 공격은 대기 칸을 앞뒤로 밀어 만든다 · 수염 · 머리(갈색)를 바꾼다
  dwarf: (() => {
    const f = [[0, 0, 19, 21], [20, 0, 22, 21], [43, 0, 20, 21], [64, 1, 19, 20]], d = (b, dx) => [...b, dx];
    return { file: "dwarf.png", idle: [f[0], f[1], f[2], f[3], f[2], f[1]], walk: [f[0], f[1], f[2], f[3], f[2], f[1]], attack: [f[0], d(f[3], -2), d(f[3], -3), d(f[1], 4), d(f[2], 6), d(f[2], 5), d(f[1], 2), f[0]], hit: [d(f[0], -2), d(f[0], -3), d(f[1], -2), d(f[1], -1)], band: [15, 32, 0.9], portrait: { win: 24 } };   // 초상(ally-portrait.mjs) — 머리가 커 창을 넓힌다
  })(),
  yellow: { file: "guy-in-yellow.png", grid: true, body: 15, idle: GI, walk: GW, attack: [[0, 0], [3, 0], [3, 1], [3, 1], [3, 2], [3, 2], [3, 0], [0, 0]], hit: gHit(5, 2), coat: [[255, 241, 90], [218, 206, 78], [255, 215, 0]] },
};

/** 동료 → 몸 · 색. h = 바꿀 색상(°), s · v = 채도 · 밝기 배율. 같은 몸끼리 색이 겹치지 않게 골랐다(겉모습 스킨은 본 동료와 같은 몸, 다른 색) */
const ALLY_LOOK = {
  necro: { sera: { h: 225 }, dodo: { h: 195, s: 0.7, v: 1.1 }, sisi: { h: 8 }, tide: { h: 165 }, abyss: { h: 276, v: 0.55 }, ember: { h: 42 }, "ember-ruby": { h: 335 } },
  mechanic: { volt: { h: 52 }, pipi: { h: 300 }, ash: { h: 0, s: 0, v: 0.8 }, gugu: { h: 25, v: 0.6 } },
  captain: { luna: { h: 45 }, "luna-eclipse": { h: 262, v: 0.65 }, solar: { h: 25 }, rex: { h: 0 }, orion: { h: 204 }, "orion-nova": { h: 0, s: 0.1, v: 1.2 } },
  pirate: { nox: { h: 270 }, "nox-abyss": { h: 230, v: 0.6 }, coral: { h: 350, s: 0.55, v: 1.1 } },
  knife: { mia: { h: 30 }, toto: { h: 90 }, kiki: { h: 205 }, squirrel: { h: 8, v: 0.85 } },
  armored: { garen: { h: 0 }, "garen-magma": { h: 15, v: 0.5 }, haha: { h: 215 }, rara: { h: 130 }, duck: { h: 48 }, coco: { h: 30 } },
  musket: { leon: { h: 350 }, "leon-frost": { h: 195, s: 0.4, v: 1.2 }, lulu: { h: 120 }, reed: { h: 160 } },
  spike: { ari: { h: 350 }, "ari-blaze": { h: 15 }, "season-1": { h: 270 }, "season-2": { h: 55, s: 0.6, v: 1.25 }, storm: { h: 220 }, phoenix: { h: 35 } },
  ogre: { bobo: { h: 117 }, blaze: { h: 5 }, titan: { h: 40, s: 0.5 }, bronn: { h: 15, v: 0.55 }, "bronn-iron": { h: 210, s: 0.25, v: 0.85 } },
  rabbit: { bunny: { h: 0, s: 0, v: 1.2 }, dot: { h: 210, s: 0.3, v: 1.1 }, bao: { h: 0, s: 0, v: 0.35 } },
  frog: { marina: { h: 200 }, brook: { h: 165 }, willow: { h: 117 } },
  yellow: { celes: { h: 260 }, sage: { h: 100 }, gaia: { h: 30 } },
  girl: { momo: { h: 120 }, aurora: { h: 175 }, ruby: { h: 350 } },
  cannon: { rocky: { h: 18 }, tempest: { h: 200 }, autumn: { h: 0, v: 1.1 } },
  skeleton: { frost: { h: 200, sa: 0.3 }, kong: { h: 35, sa: 0.35 }, onyx: { h: 0, s: 0, v: 0.55 } },
  fire: { pyro: { h: 28 }, inferno: { h: 320 }, cinder: { h: 200 } },
  imp: { cat: { h: 270 }, flint: { h: 25 } },
  trident: { leviathan: { h: 175 }, nana: { h: 215 }, pebble: { h: 30, s: 0.3, v: 1.1 } },
  ninja: { hawk: { h: 45 }, gale: { h: 150 } },
  dwarf: { anvil: { h: 210, s: 0.3, v: 1.15 }, birch: { h: 24 }, moss: { h: 5, v: 1.2 } },
};

/** 동료 id → { 몸, 색 } (힐다 포함) — make-retro-pack · build-allies 가 이 목록을 돈다 */
export const VENDOR_ALLIES = {
  ...HILDA,
  ...Object.fromEntries(Object.entries(ALLY_LOOK).flatMap(([b, m]) => Object.entries(m).map(([id, look]) => [id, { ...BODIES[b], bodyId: b, look }]))),
};

const raw = async (img, key) => {
  const { data, info } = await sharp(img).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  if (key) for (let i = 0; i < data.length; i += 4) if (Math.abs(data[i] - key[0]) + Math.abs(data[i + 1] - key[1]) + Math.abs(data[i + 2] - key[2]) < 12) data[i + 3] = 0;
  return { data, w: info.width, h: info.height };
};
function crop(r, x, y, w, h) { const o = Buffer.alloc(w * h * 4); for (let j = 0; j < h; j += 1) r.data.copy(o, j * w * 4, ((y + j) * r.w + x) * 4, ((y + j) * r.w + x + w) * 4); return { data: o, w, h }; }
const cellAt = (src, c, r, cell) => cell ? crop(src, c * cell.w, r * cell.h, cell.w, cell.h) : crop(src, 1 + c * 41, 1 + r * 30, 40, 29);
const feetRow = (r) => { for (let y = r.h - 1; y >= 0; y -= 1) for (let x = 0; x < r.w; x += 1) if (r.data[(y * r.w + x) * 4 + 3] > 0) return y + 1; return r.h; };
/** 발 점(바닥 6줄)의 열 마스크 */
const feetMask = (r) => { const m = new Uint8Array(r.w); for (let y = Math.max(0, r.h - 6); y < r.h; y += 1) for (let x = 0; x < r.w; x += 1) if (r.data[(y * r.w + x) * 4 + 3] > 0) m[x] += 1; return m; };
/** 묶음 칸의 몸 가운데 — 기준 칸(대기 0)의 발 점과 가장 잘 겹치게 옮긴 자리 */
function anchorX(ref, refX, f) {
  const R = feetMask(ref), F = feetMask(f);
  let best = -1, bs = 0;
  for (let s = -16; s <= 16; s += 1) { let sc = 0; for (let x = 0; x < R.length; x += 1) { const fx = x + s; if (fx >= 0 && fx < F.length) sc += Math.min(R[x], F[fx]); } if (sc > best || (sc === best && Math.abs(s) < Math.abs(bs))) { best = sc; bs = s; } }
  return refX + bs;
}

function hsv([r, g, b]) {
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
/** 색 바꾸기 — 색상 구간마다. 살색 · 쇳빛 투구 · 외곽선(어두움) · 하얀 창날은 그대로 */
const RECOLOR = {
  hilda(c) {
    const [h, s, v] = hsv(c);
    if (v < 0.16) return c;   // 외곽선
    if (h >= 215 && h <= 290 && s > 0.25) return rgb(352, Math.min(1, s + 0.1), Math.min(1, v * 1.05));   // 망토 남보라 → 진홍
    if (h >= 40 && h <= 62 && s > 0.45) return rgb(h - 30, s, v * 0.92);   // 금발 → 적갈
    return c;
  },
};
/** 몸의 바꿀 색(coat 정확한 색 · band 색상 구간)을 동료 색으로 — 기준 색상과의 차이는 남긴다 */
function lookFn(A) {
  const { h: H, s: S = 1, v: Vm = 1, sa } = A.look;   // sa = 채도를 이 값으로(흰 뼈처럼 채도 0 인 색에 옅게 입힐 때)
  const coat = new Set((A.coat ?? []).map((c) => c.join(",")));
  const base = A.coat ? hsv(A.coat[0])[0] : (A.band[0] + A.band[1]) / 2;
  return (c) => {
    const [h, s, v] = hsv(c);
    if (A.coat ? !coat.has(c.join(",")) : !(h >= A.band[0] && h <= A.band[1] && s >= A.band[2])) return c;
    let dh = h - base; if (dh > 180) dh -= 360; if (dh < -180) dh += 360;
    return rgb(H + dh, sa ?? clamp(s * S), clamp(v * Vm));
  };
}

/** 원본 칸 하나 → { 그림, 몸 가운데 x, 발 줄 } */
function frameOf(A, src, f, ref) {
  if (A.grid) { const [c, r, dx = 0] = f; return { img: cellAt(src, c, r, A.cell), ax: A.body, dx }; }
  if (A.strip) { const [i, dx = 0] = f, { fw, fh, oy } = A.strip; return { img: crop(src, i * fw, oy, fw, fh), ax: A.body, dx }; }
  const [x, y, w, h, dx = 0] = f, img = crop(src, x, y, w, h);
  return { img, ax: ref ? anchorX(ref.img, ref.ax, img) : null, dx, box: true };
}

/** 팩 동료 시트(sharp, 640 × 244) */
export async function vendorAllySheet(id) {
  const A = VENDOR_ALLIES[id], src = await raw(join(HERE, A.dir ?? "allies", A.file), A.key);
  // 기준 칸 = 대기 0. 묶음 칸은 발 점 가운데를 몸 가운데로 잡는다
  const ref = frameOf(A, src, A.idle[0]);
  if (ref.box) { const m = feetMask(ref.img); let n = 0, sx = 0; m.forEach((k, x) => { n += k; sx += k * x; }); ref.ax = Math.round(sx / Math.max(1, n)); }
  const feet = ref.box ? null : Math.max(...A.idle.map((f) => feetRow(frameOf(A, src, f).img)));
  const comps = [];
  for (const [row, key] of ["idle", "walk", "attack", "hit"].entries()) {
    const cx = key === "attack" ? 32 : 40;
    for (const [i, f] of A[key].entries()) {
      const fr = frameOf(A, src, f, ref.box ? ref : null), { img } = fr;
      const big = await sharp(img.data, { raw: { width: img.w, height: img.h, channels: 4 } }).resize(img.w * K, img.h * K, { kernel: "nearest" }).raw().toBuffer();
      // 칸 안에 놓기 — 몸 가운데 · 발 줄 맞추고 칸 밖은 자른다
      const left = cx + fr.dx - fr.ax * K, top = FOOT - (feet ?? feetRow(img)) * K;
      const sx = Math.max(0, -left), sy = Math.max(0, -top), ex = Math.min(img.w * K, CW - left), ey = Math.min(img.h * K, CH - top);
      if (ex <= sx || ey <= sy) continue;
      const part = crop({ data: big, w: img.w * K, h: img.h * K }, sx, sy, ex - sx, ey - sy);
      comps.push({ input: await sharp(part.data, { raw: { width: part.w, height: part.h, channels: 4 } }).png().toBuffer(), left: i * CW + left + sx, top: row * CH + top + sy });
    }
  }
  const sheet = await sharp({ create: { width: CW * COLS, height: CH * ROWS, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(comps).raw().toBuffer();
  const fn = A.recolor ? RECOLOR[A.recolor] : A.look ? lookFn(A) : null;
  if (fn) for (let i = 0; i < sheet.length; i += 4) if (sheet[i + 3]) { const o = fn([sheet[i], sheet[i + 1], sheet[i + 2]]); sheet[i] = o[0]; sheet[i + 1] = o[1]; sheet[i + 2] = o[2]; }
  return sharp(sheet, { raw: { width: CW * COLS, height: CH * ROWS, channels: 4 } }).png();
}

/** 원래 자리 시트(2880 × 1096, 칸 360 × 274) — 팩 칸을 칸마다 최근접으로 키운다(스킨 팩을 꺼도 빈칸이 없게). 원래 그림이 없는 동료(힐다)만 */
export async function origSheet(id) {
  const small = await (await vendorAllySheet(id)).toBuffer(), comps = [];
  for (let r = 0; r < ROWS; r += 1) for (let c = 0; c < COLS; c += 1) {
    const cell = await sharp(small).extract({ left: c * CW, top: r * CH, width: CW, height: CH }).resize(360, 274, { kernel: "nearest" }).png().toBuffer();
    comps.push({ input: cell, left: c * 360, top: r * 274 });
  }
  return sharp({ create: { width: 2880, height: 1096, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(comps).webp({ lossless: true, effort: 5 });
}
