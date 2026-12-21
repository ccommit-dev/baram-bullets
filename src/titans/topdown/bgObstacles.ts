// 지역 지도(bg) 위 장애물 (2026-12-14, 사용자: "맵에 장애물 못가게하는거랑 뒤로갈때 반투명처리")
//   나무 · 바위 · 게르 · 건물은 public/skinpacks/retro/topdown/bg/*.png 에 그려진 그림이라 따로 된 물건이 없다 — 그림 위 자리를 여기 적는다.
//   좌표는 그 그림(768 × 1365/1376) 의 점 자리다. bg 그림을 다시 구우면 이 표도 같이 고친다.
//   발(아래쪽 작은 칸)만 막는다 — 몸 전체를 막으면 뒤로 지나갈 일이 없어 반투명이 안 보인다. 몸 칸은 뒤로 지날 때 비칠 자리다.
//   돌무더기 · 바위(r)와 벼랑(f)은 몸 전체를 막는다(2026-12-15, 사용자: "물이나 돌무더기 같은 장애물은 못가게 몬스터도") — 낮은 돌은 뒤로 숨을 것이 없고, 위쪽 절반에 서면 돌을 밟고 선 것으로 보인다.
//   강 · 허공은 waterMasks.json 이 막고 길 찾기 · 다리는 walkGrid 가 맡는다.
import type { Rect } from "./sim";

/** g 게르 · 천막(o 와 같은 발 · 문 앞에 서면 쉬어 회복한다 — sim stepGers, 2026-12-21. 초원은 게르 넷, 다른 지역은 그림의 천막) · o 둥근 것(바위 · 수레 — 발은 아래 절반 타원) · t 키 큰 것(나무 · 망루 · 기둥 — 발은 밑동만) · b 네모(건물 · 울타리 — 발은 아래 절반 네모) · r 돌(몸 전체 타원) · f 벼랑(몸 전체 네모) */
type Kind = "g" | "o" | "t" | "b" | "r" | "f";
type Ob = [x0: number, y0: number, x1: number, y1: number, kind: Kind];

const AREA: Record<string, Ob[]> = {
  meadow: [
    [82, 115, 214, 234, "g"], [25, 282, 158, 394, "g"], [0, 770, 90, 910, "g"], [52, 940, 184, 1080, "g"],
    [585, 415, 735, 560, "r"], [72, 54, 118, 84, "r"], [150, 1270, 190, 1298, "r"], [528, 1246, 566, 1274, "r"], [716, 868, 748, 892, "r"], [616, 1254, 662, 1282, "r"], [0, 932, 40, 978, "o"],
    [28, 222, 84, 270, "o"], [196, 800, 276, 864, "o"], [40, 428, 134, 498, "o"], [148, 1052, 242, 1130, "o"],
    [35, 598, 110, 642, "r"], [44, 1220, 140, 1278, "r"], [628, 1210, 720, 1265, "r"], [692, 266, 736, 296, "r"],
    [245, 136, 314, 220, "b"], [265, 313, 307, 416, "b"], [146, 428, 224, 498, "b"], [78, 744, 174, 785, "b"], [285, 946, 300, 1056, "b"],
  ],
  forest: [
    [28, 28, 134, 162, "t"], [148, 116, 210, 162, "r"], [40, 210, 128, 284, "r"], [108, 180, 168, 230, "r"],
    [0, 560, 45, 805, "f"], [45, 640, 106, 805, "f"], [0, 335, 38, 515, "f"], [34, 345, 104, 505, "t"], [8, 490, 132, 592, "g"],
    [664, 393, 736, 552, "t"], [6, 810, 60, 862, "o"], [662, 752, 738, 830, "r"], [528, 858, 606, 962, "t"],
    [0, 1120, 50, 1376, "f"], [50, 1310, 108, 1376, "f"], [118, 1170, 228, 1272, "g"], [50, 1196, 110, 1264, "r"], [660, 1096, 732, 1242, "t"], [490, 1245, 648, 1328, "b"],
    [0, 0, 110, 60, "f"], [0, 60, 40, 140, "f"], [110, 0, 170, 28, "f"], [575, 0, 768, 60, "f"], [620, 60, 768, 110, "f"], [670, 110, 768, 165, "f"], [710, 165, 768, 215, "f"],
    [730, 702, 768, 840, "f"], [738, 1165, 768, 1250, "f"], [690, 1250, 768, 1300, "f"], [655, 1300, 768, 1330, "f"], [612, 1330, 768, 1376, "f"],
    [656, 535, 768, 640, "g"], [722, 250, 768, 310, "o"], [556, 1160, 642, 1216, "r"], [66, 1282, 106, 1320, "r"], [546, 1340, 594, 1376, "r"],
    [484, 8, 535, 62, "b"], [535, 15, 594, 114, "b"], [602, 80, 656, 176, "b"], [660, 180, 718, 274, "b"], [0, 1066, 46, 1110, "b"], [56, 1085, 98, 1160, "b"], [225, 1190, 270, 1280, "b"], [242, 1275, 282, 1326, "b"],
    [198, 26, 274, 108, "t"], [424, 274, 488, 346, "t"], [470, 320, 548, 402, "t"],
  ],
  ruins: [
    [56, 112, 166, 232, "r"], [10, 182, 112, 280, "r"], [168, 0, 266, 52, "t"], [0, 415, 108, 560, "t"], [0, 555, 105, 700, "t"], [0, 690, 40, 860, "t"],
    [108, 514, 204, 634, "r"], [18, 702, 106, 802, "r"], [552, 158, 708, 298, "g"], [552, 1096, 714, 1232, "g"],
    [0, 1222, 110, 1376, "t"], [130, 1132, 218, 1292, "t"], [148, 1262, 272, 1376, "r"], [550, 1316, 634, 1374, "r"], [604, 1262, 656, 1310, "r"], [530, 0, 606, 60, "r"], [164, 68, 214, 120, "r"],
    [704, 884, 768, 1000, "r"], [660, 940, 712, 988, "r"], [662, 958, 768, 1090, "r"], [718, 1036, 768, 1122, "r"], [714, 658, 766, 710, "r"],
    [710, 15, 768, 170, "t"], [700, 215, 768, 365, "t"], [656, 340, 752, 490, "t"], [722, 430, 768, 580, "t"], [658, 500, 766, 650, "t"],
    [716, 1100, 768, 1290, "t"], [664, 1230, 740, 1376, "t"], [610, 1300, 700, 1376, "t"], [8, 0, 116, 112, "t"], [100, 0, 165, 40, "t"], [0, 80, 50, 200, "t"], [64, 1180, 150, 1310, "t"],
  ],
  volcano: [
    [0, 282, 105, 478, "b"], [0, 540, 105, 795, "b"], [0, 882, 92, 1068, "b"], [0, 1262, 252, 1376, "b"],
    [668, 282, 768, 478, "b"], [665, 540, 768, 795, "b"], [672, 880, 768, 1072, "b"], [512, 1262, 768, 1376, "b"],
    [482, 0, 695, 175, "b"], [512, 168, 690, 300, "b"],
    [82, 0, 158, 92, "t"], [200, 0, 290, 88, "t"], [68, 1060, 142, 1128, "t"], [66, 1182, 144, 1262, "t"],
    [100, 100, 200, 195, "g"], [132, 232, 222, 298, "o"], [160, 872, 212, 972, "b"], [156, 1120, 252, 1190, "o"],
    [552, 972, 606, 1068, "b"], [518, 1072, 612, 1140, "o"], [620, 1098, 700, 1205, "o"], [520, 1188, 656, 1290, "g"],
    [110, 538, 148, 588, "t"], [110, 792, 148, 840, "t"], [620, 532, 660, 585, "t"], [620, 780, 660, 840, "t"],
    [432, 30, 470, 65, "t"], [432, 132, 470, 182, "t"], [250, 1255, 290, 1310, "t"], [478, 1255, 516, 1310, "t"],
    [496, 308, 548, 362, "o"], [450, 195, 518, 305, "o"],
  ],
  abyss: [
    [178, 34, 288, 162, "t"], [10, 488, 108, 608, "t"], [0, 732, 72, 862, "t"], [50, 806, 150, 938, "t"],
    [106, 170, 200, 264, "o"], [574, 170, 656, 264, "o"], [28, 638, 110, 732, "o"], [658, 648, 744, 738, "o"], [584, 1132, 674, 1226, "o"],
    [536, 34, 582, 174, "t"], [52, 212, 98, 302, "t"], [66, 316, 110, 406, "t"], [678, 228, 720, 302, "t"], [660, 768, 706, 840, "t"],
    [20, 850, 68, 972, "t"], [64, 1016, 110, 1088, "t"], [660, 1046, 706, 1120, "t"], [238, 1240, 282, 1312, "t"], [546, 1256, 590, 1336, "t"], [490, 1222, 530, 1308, "t"],
    [120, 1118, 220, 1214, "o"], [630, 408, 702, 508, "g"], [86, 922, 172, 1018, "g"],
    [666, 352, 744, 408, "r"], [660, 562, 734, 630, "r"], [116, 792, 168, 848, "r"], [690, 464, 768, 592, "t"],
  ],
};

/** 발 — 그림 점 좌표. 타원(e) 이면 cx · cy · rx · ry, 네모(r) 면 x0 · y0 · x1 · y1 */
export type Foot = { e: boolean; a: number; b: number; c: number; d: number };
export function footOf([x0, y0, x1, y1, k]: Ob): Foot {
  const w = x1 - x0, h = y1 - y0, mx = (x0 + x1) / 2;
  if (k === "b") return { e: false, a: x0, b: y0 + h * 0.45, c: x1, d: y1 };
  if (k === "f") return { e: false, a: x0, b: y0, c: x1, d: y1 };
  if (k === "r") return { e: true, a: mx, b: (y0 + y1) / 2, c: w * 0.48, d: h * 0.46 };
  if (k === "t") return { e: true, a: mx, b: y1 - h * 0.08, c: Math.max(8, w * 0.28), d: Math.max(6, h * 0.08) };
  return { e: true, a: mx, b: y1 - h * 0.32, c: w * 0.46, d: h * 0.26 };
}
export function obstaclesFor(area: string): Ob[] { return AREA[area] ?? []; }

/** 맵에 깐 장애물 하나 — 맵 좌표. 막기(sim)와 비치기(그리기)가 같이 쓴다 */
export type Block = {
  /** 발: 타원이면 cx · cy · rx · ry, 네모면 x0 · y0 · x1 · y1 (맵 좌표) */
  e: boolean; a: number; b: number; c: number; d: number;
  /** 그림 앞뒤를 가르는 y(발 가운데) */
  sy: number;
  /** 몸(비칠 자리) — 맵 좌표 */
  box: Rect;
  /** 그릴 때 — 깐 칸(i, j) · 그림 점 상자 · 모양 */
  i: number; j: number; src: [number, number, number, number]; round: boolean;
  /** 이 칸이 위아래 뒤집혀 깔렸나 — 뒤집힌 칸은 그림이 거꾸로라 뒤로 지나가기(반투명)를 하지 않는다 */
  flipY: boolean;
  /** 게르(쉬어 가는 자리) · 마지막으로 쉰 시각(S.t) */
  ger?: boolean; gerT?: number;
};

/** 지역 지도를 까는 모양(TopdownField draw 와 같다) — 가로 2장 · 세로 여러 장, 이웃 칸은 좌우 · 상하 뒤집기 */
export type Tiling = { x0: number; top: number; tw: number; th: number; ny: number; iw: number; ih: number };
export function tilingFor(R: Rect, dot: number, iw: number, ih: number): Tiling {
  const fw = Math.ceil((R.x1 - R.x0) / dot), fh = Math.ceil((R.y1 - R.y0 + 220) / dot);
  const tw = (fw * dot) / 2, th = (tw * ih) / iw;
  return { x0: R.x0, top: R.y0 - 220, tw, th, ny: Math.ceil((fh * dot) / th), iw, ih };
}

/** 그림 점(u, v) → 맵 좌표 (칸 i, j) — 그리기가 Math.ceil(tw)+1 로 늘리는 것과 맞춘다 */
function mapPt(T: Tiling, i: number, j: number, u: number, v: number) {
  const kx = (Math.ceil(T.tw) + 1) / T.iw, ky = (Math.ceil(T.th) + 1) / T.ih;
  const lx = u * kx, ly = v * ky;
  return { x: T.x0 + i * T.tw + (i % 2 ? T.tw - lx : lx), y: T.top + j * T.th + (j % 2 ? T.th - ly : ly), kx, ky };
}

export function placeBlocks(area: string, R: Rect, T: Tiling): Block[] {
  const out: Block[] = [];
  const obs = obstaclesFor(area);
  for (let j = 0; j < T.ny; j += 1) for (let i = 0; i < 2; i += 1) for (const o of obs) {
    const f = footOf(o);
    const p0 = mapPt(T, i, j, o[0], o[1]), p1 = mapPt(T, i, j, o[2], o[3]);
    const box = { x0: Math.min(p0.x, p1.x), x1: Math.max(p0.x, p1.x), y0: Math.min(p0.y, p1.y), y1: Math.max(p0.y, p1.y) };
    // 맵 밖(위 여백 · 아래 끝 너머)은 버린다
    if (box.y1 < R.y0 || box.y0 > R.y1 + 40 || box.x1 < R.x0 || box.x0 > R.x1) continue;
    let e = f.e, a: number, b: number, c: number, d: number;
    if (f.e) { const q = mapPt(T, i, j, f.a, f.b); a = q.x; b = q.y; c = f.c * q.kx; d = f.d * q.ky; }
    else { const q0 = mapPt(T, i, j, f.a, f.b), q1 = mapPt(T, i, j, f.c, f.d); a = Math.min(q0.x, q1.x); b = Math.min(q0.y, q1.y); c = Math.max(q0.x, q1.x); d = Math.max(q0.y, q1.y); e = false; }
    out.push({ e, a, b, c, d, sy: e ? b : (b + d) / 2, box, i, j, src: [o[0], o[1], o[2], o[3]], round: o[4] !== "b" && o[4] !== "f", flipY: j % 2 === 1, ger: o[4] === "g" || undefined });
  }
  return out;
}

/** 맵 좌표 (x, y) 가 막힌 발 안인가 — 몸 반지름 rad 만큼 넓혀 본다 */
export function blockedAt(blocks: Block[], x: number, y: number, rad = 0): boolean {
  for (const k of blocks) {
    if (k.e) { const ex = (x - k.a) / (k.c + rad), ey = (y - k.b) / (k.d + rad * 0.5); if (ex * ex + ey * ey < 1) return true; }
    else if (x > k.a - rad && x < k.c + rad && y > k.b - rad * 0.5 && y < k.d + rad * 0.5) return true;
  }
  return false;
}

/** 발 안으로 들어간 몸을 가장 가까운 바깥으로 민다(맵 칸 lim 밖으로는 밀지 않는다 — 가장자리 건물에 붙으면 위아래로).
 *  붙어 선 장애물끼리 서로 밀어 넣지 않게 몇 번 되풀이한다. 밀었으면 바깥쪽(법선) 방향을, 아니면 null */
export function pushOut(blocks: Block[], p: { x: number; y: number }, rad: number, lim?: Rect): { nx: number; ny: number } | null {
  let hit: { nx: number; ny: number } | null = null;
  const ok = (x: number, y: number) => !lim || (x >= lim.x0 && x <= lim.x1 && y >= lim.y0 && y <= lim.y1);
  for (let pass = 0; pass < 3; pass += 1) {
    let moved = false;
    for (const k of blocks) {
      // 나갈 자리 후보 [x, y, 법선 x, 법선 y] — 가까운 것부터, 맵 안인 것
      const outs: [number, number, number, number][] = [];
      if (k.e) {
        const rx = k.c + rad, ry = k.d + rad * 0.5, ex = (p.x - k.a) / rx, ey = (p.y - k.b) / ry, d = Math.hypot(ex, ey);
        if (d >= 1) continue;
        const ux = d > 1e-6 ? ex / d : 0, uy = d > 1e-6 ? ey / d : 1, nl = Math.hypot(ux / rx, uy / ry) || 1;
        outs.push([k.a + ux * rx * 1.001, k.b + uy * ry * 1.001, ux / rx / nl, uy / ry / nl]);
        // 위아래로 나갈 때도 법선은 타원 면의 것 — (0, ±1) 로 두면 옆으로 돌 방향이 프레임마다 뒤집혀 제자리에서 떤다
        const hy = ry * Math.sqrt(Math.max(0, 1 - ex * ex)) * 1.001 + 0.01, gx = (p.x - k.a) / (rx * rx), gl = (s: number) => Math.hypot(gx, (s * hy) / (ry * ry)) || 1;
        outs.push([p.x, k.b - hy, gx / gl(-1), -hy / (ry * ry) / gl(-1)], [p.x, k.b + hy, gx / gl(1), hy / (ry * ry) / gl(1)]);
      } else {
        const x0 = k.a - rad, x1 = k.c + rad, y0 = k.b - rad * 0.5, y1 = k.d + rad * 0.5;
        if (p.x <= x0 || p.x >= x1 || p.y <= y0 || p.y >= y1) continue;
        outs.push([x0 - 0.01, p.y, -1, 0], [x1 + 0.01, p.y, 1, 0], [p.x, y0 - 0.01, 0, -1], [p.x, y1 + 0.01, 0, 1]);
      }
      const dist = (o: [number, number, number, number]) => Math.hypot(o[0] - p.x, o[1] - p.y);
      // 맞붙은 장애물(이음매 양쪽 건물 등) 안으로 밀지 않는 자리를 먼저
      outs.sort((a, b) => dist(a) - dist(b));
      const best = outs.find((o) => ok(o[0], o[1]) && !blockedAt(blocks, o[0], o[1], rad * 0.98)) ?? outs.find((o) => ok(o[0], o[1])) ?? outs[0];
      p.x = best[0]; p.y = best[1]; hit = { nx: best[2], ny: best[3] }; moved = true;
    }
    if (!moved) break;
  }
  return hit;
}
