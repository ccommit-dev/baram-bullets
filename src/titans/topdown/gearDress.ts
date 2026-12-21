// 위에서 보는 사냥터 — 낀 장비 파츠를 주인공 도트에 입힌다 (2026-12-11, 사용자: "장비 파츠랑 스킬 이펙트에 몰방")
//   주인공 12명 × 세트 4 × 부위 5 × 등급을 미리 굽지 않고, 주인공 탑뷰 시트(18×18 칸, 진갈색 외곽선)를 읽어 칸마다 부위를 다시 칠한다.
//   칸 안 그림 상자를 재서 위 32% = 투구, 62~88% = 갑옷, 아래 = 신발, 갑옷 줄 양 끝 = 장갑, 갑옷 첫 줄 바깥 = 견갑.
//   색은 세트(검 기사 = 강철 · 창 창기병 = 진홍 · 활 숲 사수 = 숲색 · 지팡이 현자 = 보라)의 4단 사다리에 원래 밝기를 옮긴다.
//   등급: 영웅 이상 = 금 테 줄, 전설 이상 = 보석 한 점, 신화 = 그리는 쪽이 발밑 빛을 더 깐다(gearGlow).
//   DOM 없이 돌아서(픽셀 배열만) 노드 검사에서 그대로 부를 수 있다.
import type { GearTier as Tier } from "../allyRoster";
import { gearItemKind, gearTierOf, isLimitedGear, type EquippedGear, type GearTiers } from "../../equipment/gearSets";

export type DressSlot = "helmet" | "armor" | "gloves" | "boots" | "shoulder";
export type DressKind = "sword" | "spear" | "bow" | "staff";
export type DressPiece = { kind: DressKind; tier: Tier };
export type Dress = Partial<Record<DressSlot, DressPiece>>;
export type Px = { d: Uint8ClampedArray; w: number; h: number };

const OL: [number, number, number] = [0x33, 0x19, 0x0c];
const hex = (h: string): [number, number, number] => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
/** 세트 색 — 어두움 → 밝음 4단 */
export const SET_RAMP: Record<DressKind, [number, number, number][]> = {
  sword: ["#34405e", "#6b7fa8", "#b4c4e2", "#f2f6ff"].map(hex),
  spear: ["#561626", "#9c2a36", "#d8584e", "#ffb79a"].map(hex),
  bow: ["#21422a", "#3c7438", "#76b24a", "#cde68a"].map(hex),
  staff: ["#33205a", "#62409e", "#9c74dc", "#e2ceff"].map(hex),
};
/** 투구 장식 색(깃 · 술 · 깃털 · 별) */
const CREST: Record<DressKind, [number, number, number]> = { sword: hex("#4aa8ff"), spear: hex("#ff3b3b"), bow: hex("#9be05a"), staff: hex("#ffd34d") };
const GOLD = [hex("#b8862b"), hex("#ffd34d")];
const GEM: Record<DressKind, [number, number, number]> = { sword: hex("#5fe0ff"), spear: hex("#ff6ad5"), bow: hex("#ffe14d"), staff: hex("#7dffb0") };
const RANK: Record<Tier, number> = { N: 0, R: 1, SR: 2, SSR: 3, UR: 4, LR: 4, GSR: 4, GSSR: 4, GSSSR: 4, GSSSSR: 4 };   // 신화 위 네 등급(장비 합성)은 입은 모습이 신화와 같다 — 아이콘 · 판에서 갈린다
export const tierRank = (t: Tier) => RANK[t] ?? 0;

/** 열쇠 — 같은 주인공 · 같은 장비면 다시 칠하지 않는다 */
export function dressKey(hero: string, dress: Dress): string {
  return hero + "|" + (["helmet", "armor", "gloves", "boots", "shoulder"] as DressSlot[]).map((s) => (dress[s] ? `${dress[s]!.kind[0]}${tierRank(dress[s]!.tier)}` : "-")).join("");
}

const isOL = (d: Uint8ClampedArray, i: number) => d[i] === OL[0] && d[i + 1] === OL[1] && d[i + 2] === OL[2];
const lum = (d: Uint8ClampedArray, i: number) => 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
/** 살색 — 얼굴 · 손은 칠하지 않는다(topdown-sprites recolor 와 같은 판정) */
function skin(d: Uint8ClampedArray, i: number) {
  const r = d[i], g = d[i + 1], b = d[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), sv = mx ? (mx - mn) / mx : 0;
  return r > g && g > b && r > 150 && sv < 0.55 && r - g < 90;
}

/** 부위 구간(칸 위에서 잰 줄, [시작, 끝)) — 캐릭터 3판 index.json zones. 없으면 그림 상자 비율로 */
export type DressZones = { head: [number, number]; armor: [number, number]; boots: [number, number] };
/** 시트 한 칸을 칠한다. cw·ch = 칸 크기, (cx, cy) = 칸 왼쪽 위, side = 옆모습(왼쪽 · 오른쪽 칸) */
function dressCell(p: Px, cx: number, cy: number, cw: number, ch: number, side: boolean, dress: Dress, zones?: DressZones) {
  const { d, w } = p;
  const at = (x: number, y: number) => ((cy + y) * w + (cx + x)) * 4;
  const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < cw && y < ch && d[at(x, y) + 3] > 40;
  // 그림 상자(외곽선 안쪽)
  let x0 = cw, x1 = -1, y0 = ch, y1 = -1;
  for (let y = 0; y < ch; y += 1) for (let x = 0; x < cw; x += 1) { const i = at(x, y); if (d[i + 3] > 40 && !isOL(d, i)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
  if (x1 < 0) return;
  const H = y1 - y0 + 1;
  const helmY = zones ? zones.head[1] : y0 + Math.round(H * 0.32), armY0 = zones ? zones.armor[0] : y0 + Math.round(H * 0.62), armY1 = zones ? zones.armor[1] : y0 + Math.round(H * 0.88);
  if (zones) y1 = Math.min(y1, zones.boots[1]);
  const paint = (x: number, y: number, piece: DressPiece) => {
    const i = at(x, y);
    if (d[i + 3] <= 40 || isOL(d, i) || skin(d, i)) return;
    const L = lum(d, i);
    if (L < 34) return;   // 눈 · 짙은 선은 남긴다
    const ramp = SET_RAMP[piece.kind], c = ramp[Math.min(3, Math.floor((L / 255) * 4.6))];
    d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2];
  };
  const put = (x: number, y: number, c: [number, number, number]) => { if (x < 0 || y < 0 || x >= cw || y >= ch) return; const i = at(x, y); d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; };
  const added: [number, number][] = [];
  const add = (x: number, y: number, c: [number, number, number]) => { if (x < 1 || y < 1 || x >= cw - 1 || y >= ch - 1 || solid(x, y)) return; put(x, y, c); added.push([x, y]); };
  const trim = (y: number, piece: DressPiece) => {
    if (tierRank(piece.tier) < 2) return;
    for (let x = x0; x <= x1; x += 1) { const i = at(x, y); if (d[i + 3] > 40 && !isOL(d, i) && !skin(d, i)) put(x, y, GOLD[(x + y) % 2]); }
  };
  const gem = (y: number, piece: DressPiece) => {
    if (tierRank(piece.tier) < 3) return;
    const mx = Math.round((x0 + x1) / 2), i = at(mx, y);
    if (d[i + 3] > 40 && !isOL(d, i)) put(mx, y, GEM[piece.kind]);
  };
  // 갑옷 — 몸통 줄
  const ar = dress.armor;
  if (ar) { for (let y = armY0; y < armY1; y += 1) for (let x = x0; x <= x1; x += 1) paint(x, y, ar); trim(armY1 - 1, ar); gem(armY0 + 1, ar); }
  // 신발 — 맨 아래 줄들
  const bt = dress.boots;
  if (bt) { for (let y = armY1; y <= y1; y += 1) for (let x = x0; x <= x1; x += 1) paint(x, y, bt); if (tierRank(bt.tier) >= 2) trim(y1, bt); }
  // 장갑 — 갑옷 줄 양 끝 두 칸
  const gl = dress.gloves;
  if (gl) for (let y = armY0; y < armY1; y += 1) {
    let l = -1, r = -1;
    for (let x = x0; x <= x1; x += 1) { const i = at(x, y); if (d[i + 3] > 40 && !isOL(d, i)) { if (l < 0) l = x; r = x; } }
    if (l < 0) continue;
    for (const x of [l, l + 1, r - 1, r]) { const i = at(x, y); if (d[i + 3] > 40 && !isOL(d, i)) { const c = SET_RAMP[gl.kind][tierRank(gl.tier) >= 2 && (x === l || x === r) ? 3 : 1]; put(x, y, c); } }
  }
  // 투구 — 머리 윗부분 + 장식
  const hm = dress.helmet;
  if (hm) {
    for (let y = y0; y < helmY; y += 1) for (let x = x0; x <= x1; x += 1) paint(x, y, hm);
    trim(helmY - 1, hm); gem(helmY - 1, hm);
    // 장식 — 머리 꼭대기 가운데에서 위로(옆모습은 뒤로 흐르는 술)
    let top = -1;
    const mx = Math.round((x0 + x1) / 2);
    for (let y = 0; y < ch; y += 1) if (solid(mx, y)) { top = y; break; }
    if (top > 0) {
      const c = CREST[hm.kind], hi = tierRank(hm.tier) >= 2 ? GOLD[1] : c;
      if (hm.kind === "staff") { add(mx, top - 1, c); add(mx, top - 2, hi); }   // 현자 — 뾰족한 별 끝
      else if (hm.kind === "bow") { add(mx + 1, top - 1, c); add(mx + 2, top - 2, c); add(mx + 3, top - 3, hi); }   // 깃털
      else if (side) { add(mx, top - 1, c); add(mx + 1, top - 1, c); add(mx + 2, top, c); add(mx + 3, top + 1, hi); }   // 뒤로 흐르는 술
      else { add(mx - 1, top - 1, c); add(mx, top - 1, c); add(mx + 1, top - 1, c); add(mx, top - 2, hi); }   // 깃 장식
    }
  }
  // 견갑 — 갑옷 첫 줄 양 바깥에 2칸 판
  const sh = dress.shoulder;
  if (sh) {
    let l = -1, r = -1;
    for (let x = x0; x <= x1; x += 1) if (solid(x, armY0) && !isOL(d, at(x, armY0))) { if (l < 0) l = x; r = x; }
    if (l >= 0) {
      const ramp = SET_RAMP[sh.kind], rim = tierRank(sh.tier) >= 2 ? GOLD[1] : ramp[3];
      const sides = side ? [r] : [l, r];
      for (const s of sides) {
        const dir = s === l && !side ? -1 : 1;
        add(s + dir, armY0 - 1, rim); add(s + dir, armY0, ramp[2]); add(s + dir * 2, armY0, ramp[1]); add(s + dir, armY0 + 1, ramp[1]);
        if (sh.kind === "spear" || tierRank(sh.tier) >= 3) add(s + dir * 2, armY0 - 1, rim);   // 가시
      }
    }
  }
  // 더한 칸에 외곽선
  for (const [x, y] of added) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < cw && ny < ch && !solid(nx, ny)) put(nx, ny, OL); }
}

/** 시트 전체 — cols 4(아래 · 위 · 왼쪽 · 오른쪽) × rows 5(걷기 4 + 공격) */
export function dressSheet(src: Px, cw: number, ch: number, dress: Dress, zones?: DressZones): Px {
  const out: Px = { d: new Uint8ClampedArray(src.d), w: src.w, h: src.h };
  const cols = Math.floor(src.w / cw), rows = Math.floor(src.h / ch);
  for (let r = 0; r < rows; r += 1) for (let c = 0; c < cols; c += 1) dressCell(out, c * cw, r * ch, cw, ch, c >= 2, dress, zones);
  return out;
}

/** 발밑 빛 — 낀 파츠 등급 중 가장 높은 것. 0 = 없음 */
export function gearGlow(dress: Dress): number {
  return Math.max(0, ...Object.values(dress).map((p) => (p ? tierRank(p.tier) : 0)));
}

/** 저장의 낀 장비(부위 → 파츠 id) · 합성 등급 → 입힐 옷. 한정 파츠(동료 전용)는 지금 든 무기 세트 색으로 */
export function dressFrom(equipped: EquippedGear | undefined, tiers: GearTiers | undefined, weapon: DressKind): Dress {
  const out: Dress = {};
  for (const [slot, id] of Object.entries(equipped ?? {}) as [DressSlot, EquippedGear[DressSlot]][]) {
    if (!id) continue;
    out[slot] = { kind: isLimitedGear(id) ? weapon : gearItemKind(id), tier: gearTierOf(tiers, id) };
  }
  return out;
}
