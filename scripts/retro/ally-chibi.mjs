// 동료 3판 — 굵은 외곽선 · 큰 머리 2D 동물 (2026-12-07, 사용자: "이런 류의 에셋들로 직접 그려서 수정").
//   참고한 건 그림체(두꺼운 검은 외곽선 · 납작한 색 · 그늘 한 단 · 2.5등신)뿐이고, 캐릭터 디자인은 party.mjs 표(털 · 귀 · 얼굴 무늬 · 모자 · 옷 · 무기)로 우리가 그린다.
//   한 칸 = SVG 한 장(벡터) → sharp 로 굽는다. 시트 8 × 4 · 칸 240 × 182, 줄 = 대기 6 · 걷기 6 · 공격 8 · 피격 4 (게임 쪽은 그대로).
import sharp from "sharp";
import { SPECS, RAMPS as R, METAL as M } from "./party.mjs";

export const CW = 240, CH = 182;
const FY = 164, X = 116, OL = "#2a1b22", SW = 4.2;
const rgb = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;
const mix = (c, k) => c.map((v) => Math.max(0, Math.min(255, Math.round(v * k))));
const at = (r, k) => rgb(r[Math.min(r.length - 1, k)]);
let uid = 0;

/** 동작 — 칸마다 몸 흔들림 · 걸음 · 무기 각도 */
function pose(row, i) {
  if (row === 0) { const t = (i / 6) * Math.PI * 2; return { bob: Math.sin(t) * 2.2, sq: Math.sin(t) * 0.025, lean: 0, step: 0, wa: -55 + Math.sin(t) * 4, dx: 0, cape: Math.sin(t) * 3, blink: i === 4 }; }
  if (row === 1) { const t = (i / 6) * Math.PI * 2; return { bob: -Math.abs(Math.sin(t)) * 5, sq: 0, lean: 4, step: Math.sin(t) * 7, wa: -50 + Math.sin(t) * 10, dx: 0, cape: 4 + Math.cos(t) * 3 }; }
  if (row === 2) {
    const wa = [-70, -95, -110, -40, 35, 50, 20, -30][i], lean = [-2, -6, -8, 6, 12, 10, 5, 1][i], dx = [0, -4, -6, 6, 14, 12, 6, 2][i];
    return { bob: i === 2 ? -3 : 0, sq: i === 4 ? -0.04 : 0, lean, step: [0, -2, -3, 4, 8, 8, 5, 2][i], wa, dx, cape: [0, 2, 4, 8, 12, 10, 6, 3][i], yell: i >= 3 && i <= 5, swing: i === 3 || i === 4 };
  }
  return { bob: 0, sq: 0.03, lean: [-10, -14, -8, -4][i], step: -3, wa: -20, dx: [-6, -9, -5, -2][i], cape: -2, hurt: i < 3, flash: i === 0 };
}

function hatSvg(c, kind, hx, hy, p) {
  const top = hy - 34, h = c.hatRamp ?? null, trim = c.trim, coat = c.coat;
  const s = (d, f) => `<path d="${d}" fill="${f}" stroke="${OL}" stroke-width="${SW}" stroke-linejoin="round"/>`;
  const e = (cx, cy, rx, ry, f, extra = "") => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${f}" stroke="${OL}" ${/stroke-width/.test(extra) ? "" : `stroke-width="${SW}"`} ${extra}/>`;
  switch (kind) {
    case "knight": case "helm": {
      const st = kind === "helm" ? (h ?? M.steel) : M.steel;
      return s(`M${hx - 40},${hy - 2} Q${hx - 42},${top - 6} ${hx},${top - 8} Q${hx + 42},${top - 6} ${hx + 42},${hy - 2} Z`, at(st, 2))
        + `<rect x="${hx - 8}" y="${hy - 18}" width="48" height="8" rx="3" fill="${at(st, 0)}" stroke="${OL}" stroke-width="3"/>`
        + (kind === "knight" ? s(`M${hx - 6},${top - 6} Q${hx - 20 - p.cape},${top - 34} ${hx - 44 - p.cape},${top - 18} Q${hx - 26},${top - 8} ${hx - 14},${top + 2} Z`, at(trim, 2)) : "");
    }
    case "wizard": return s(`M${hx - 48},${top + 12} Q${hx},${top + 2} ${hx + 50},${top + 12} Q${hx},${top + 24} ${hx - 48},${top + 12} Z`, at(h ?? coat, 2))
      + s(`M${hx - 28},${top + 10} L${hx - 10 - p.cape * 0.6},${top - 48} Q${hx - 4},${top - 52} ${hx + 2},${top - 44} L${hx + 30},${top + 10} Z`, at(h ?? coat, 2))
      + `<path d="M${hx - 24},${top + 4} L${hx + 26},${top + 4}" stroke="${at(trim, 2)}" stroke-width="6"/>`;
    case "hood": return s(`M${hx - 44},${hy + 10} Q${hx - 50},${top - 14} ${hx},${top - 12} Q${hx + 40},${top - 10} ${hx + 40},${hy - 18} Q${hx + 10},${top + 2} ${hx - 24},${hy - 4} Z`, at(h ?? coat, 2));
    case "crown": return s(`M${hx - 22},${top + 6} L${hx - 26},${top - 16} L${hx - 12},${top - 4} L${hx},${top - 22} L${hx + 12},${top - 4} L${hx + 26},${top - 16} L${hx + 22},${top + 6} Z`, at(M.gold, 2))
      + (c.halo ? `<ellipse cx="${hx}" cy="${top - 30}" rx="26" ry="6" fill="none" stroke="${at(M.gold, 3)}" stroke-width="5"/>` : "");
    case "band": case "scout": return `<path d="M${hx - 40},${hy - 16} Q${hx},${hy - 28} ${hx + 42},${hy - 16}" fill="none" stroke="${OL}" stroke-width="12" stroke-linecap="round"/><path d="M${hx - 40},${hy - 16} Q${hx},${hy - 28} ${hx + 42},${hy - 16}" fill="none" stroke="${at(h ?? trim, 2)}" stroke-width="6" stroke-linecap="round"/>`
      + s(`M${hx - 38},${hy - 16} Q${hx - 54 - p.cape},${hy - 14} ${hx - 60 - p.cape},${hy - 2} Q${hx - 48},${hy - 6} ${hx - 36},${hy - 10} Z`, at(h ?? trim, 2));
    case "hunter": case "cap": case "beanie": case "hardhat": case "sailor": case "leafcap": case "straw": {
      const col = kind === "hardhat" ? at(R.lemon, 2) : kind === "sailor" ? at(R.pearl, 2) : kind === "straw" ? at(R.honey, 2) : kind === "leafcap" ? at(R.leaf, 2) : at(h ?? coat, 2);
      const brim = kind === "straw" ? e(hx, top + 14, 54, 10, col) : kind === "cap" || kind === "hunter" ? s(`M${hx + 10},${top + 14} Q${hx + 40},${top + 8} ${hx + 56},${top + 18} Q${hx + 36},${top + 24} ${hx + 10},${top + 22} Z`, col) : "";
      return brim + s(`M${hx - 34},${top + 18} Q${hx - 34},${top - 18} ${hx},${top - 18} Q${hx + 34},${top - 18} ${hx + 34},${top + 18} Z`, col)
        + (kind === "beanie" ? e(hx - 4, top - 20, 8, 8, at(R.pearl, 2)) : kind === "hunter" ? s(`M${hx - 10},${top - 12} Q${hx - 40},${top - 40} ${hx - 52},${top - 30} Q${hx - 34},${top - 18} ${hx - 14},${top - 2} Z`, at(M.cream, 2)) : "");
    }
    case "goggles": return `<path d="M${hx - 40},${hy - 18} L${hx + 42},${hy - 18}" stroke="${OL}" stroke-width="10"/><path d="M${hx - 40},${hy - 18} L${hx + 42},${hy - 18}" stroke="${at(M.wood, 1)}" stroke-width="5"/>` + e(hx + 6, hy - 20, 11, 9, at(M.gold, 2)) + e(hx + 30, hy - 20, 10, 8, at(M.gold, 2)) + e(hx + 6, hy - 20, 6, 5, at(trim, 3), 'stroke-width="2"') + e(hx + 30, hy - 20, 5, 4, at(trim, 3), 'stroke-width="2"');
    case "viking": case "horns": {
      const hn = kind === "viking" ? at(M.cream, 2) : at(R.coal, 2);
      return (kind === "viking" ? s(`M${hx - 36},${top + 18} Q${hx - 36},${top - 16} ${hx},${top - 16} Q${hx + 36},${top - 16} ${hx + 36},${top + 18} Z`, at(M.steel, 2)) : "")
        + s(`M${hx - 28},${top + 4} Q${hx - 56},${top - 6} ${hx - 52},${top - 36} Q${hx - 40},${top - 12} ${hx - 20},${top - 6} Z`, hn) + s(`M${hx + 28},${top + 4} Q${hx + 56},${top - 6} ${hx + 52},${top - 36} Q${hx + 40},${top - 12} ${hx + 20},${top - 6} Z`, hn);
    }
    case "tricorn": return s(`M${hx - 50},${top + 14} Q${hx - 20},${top - 30} ${hx},${top - 26} Q${hx + 20},${top - 30} ${hx + 50},${top + 14} Q${hx},${top + 2} ${hx - 50},${top + 14} Z`, at(R.navy, 2));
    case "topper": return e(hx, top + 12, 40, 8, at(R.coal, 2)) + `<rect x="${hx - 22}" y="${top - 30}" width="44" height="42" rx="4" fill="${at(R.coal, 2)}" stroke="${OL}" stroke-width="${SW}"/>` + `<rect x="${hx - 22}" y="${top - 2}" width="44" height="8" fill="${at(coat, 2)}"/>`;
    case "sprout": return `<path d="M${hx},${top + 4} Q${hx + 2},${top - 14} ${hx},${top - 22}" stroke="${OL}" stroke-width="7" fill="none"/><path d="M${hx},${top + 4} Q${hx + 2},${top - 14} ${hx},${top - 22}" stroke="${at(R.leaf, 1)}" stroke-width="3" fill="none"/>` + e(hx - 12, top - 26, 13, 7, at(R.leaf, 2), `transform="rotate(-20 ${hx - 12} ${top - 26})"`) + e(hx + 12, top - 28, 13, 7, at(R.bamboo, 2), `transform="rotate(20 ${hx + 12} ${top - 28})"`);
    case "antlers": { const b = at(M.wood, 2), a = (k) => `<path d="M${hx + k * 16},${top + 6} L${hx + k * 26},${top - 26} M${hx + k * 22},${top - 12} L${hx + k * 40},${top - 18} M${hx + k * 25},${top - 22} L${hx + k * 20},${top - 38}" stroke="${OL}" stroke-width="10" stroke-linecap="round"/><path d="M${hx + k * 16},${top + 6} L${hx + k * 26},${top - 26} M${hx + k * 22},${top - 12} L${hx + k * 40},${top - 18} M${hx + k * 25},${top - 22} L${hx + k * 20},${top - 38}" stroke="${b}" stroke-width="5" stroke-linecap="round"/>`; return a(-1) + a(1); }
    case "crest": return s(`M${hx - 6},${top + 6} L${hx - 18},${top - 30} L${hx},${top - 14} L${hx + 6},${top - 40} L${hx + 14},${top - 12} L${hx + 30},${top - 28} L${hx + 22},${top + 6} Z`, at(trim, 2));
    default: return c.wreath || kind === "wreath" ? [...Array(7)].map((_, k) => e(hx - 34 + k * 11, top + 8 - Math.sin((k / 6) * Math.PI) * 12, 7, 5, at(R.leaf, 2))).join("") : "";
  }
}

function weaponSvg(c, kind, p) {
  const s = (d, f, w = SW) => `<path d="${d}" fill="${f}" stroke="${OL}" stroke-width="${w}" stroke-linejoin="round"/>`;
  const stick = (len, col = at(M.wood, 1), w = 8) => `<path d="M-14,0 L${len},0" stroke="${OL}" stroke-width="${w + 5}" stroke-linecap="round"/><path d="M-14,0 L${len},0" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`;
  const blade = (len, w, col) => s(`M6,-${w} L${len - 10},-${w} L${len + 4},0 L${len - 10},${w} L6,${w} Z`, col) + `<path d="M10,-${w / 3} L${len - 8},-${w / 3}" stroke="white" stroke-width="2.4" opacity=".75"/>` + s(`M2,-${w + 7} L8,-${w + 7} L8,${w + 7} L2,${w + 7} Z`, at(M.gold, 2), 3) + stick(2, at(M.wood, 0), 6);
  const bc = c.bladeRamp ? at(c.bladeRamp, 2) : at(M.steel, 3);
  switch (kind) {
    case "blade": return blade((c.blade?.[0] ?? 15) * 3.2, 6, bc);
    case "greatsword": return blade(72, 9, bc);
    case "dagger": return blade(32, 5, at(M.steel, 3));
    case "orb": case "wand": case "sun": case "leafstaff": case "bamboo": {
      const len = kind === "wand" ? 36 : 58, o = c.orb ?? (kind === "sun" ? M.gold : kind === "leafstaff" ? R.leaf : kind === "bamboo" ? R.bamboo : R.sky);
      const head = kind === "leafstaff" ? s(`M${len},0 Q${len + 14},-18 ${len + 26},-6 Q${len + 14},8 ${len},0 Z`, at(o, 2)) : kind === "bamboo" ? "" : `<circle cx="${len + 8}" cy="0" r="${kind === "wand" ? 8 : 12}" fill="${at(o, 2)}" stroke="${OL}" stroke-width="${SW}"/><circle cx="${len + 4}" cy="-4" r="3.5" fill="white" opacity=".8"/>`;
      return stick(len, kind === "bamboo" ? at(R.bamboo, 1) : at(M.wood, 1)) + head;
    }
    case "spear": case "trident": { const t = c.tip ?? M.steel; return stick(74) + (kind === "spear" ? s(`M70,-8 L92,0 L70,8 Z`, at(t, 2)) : s(`M70,-14 L90,-14 L78,-6 L94,0 L78,6 L90,14 L70,14 Z`, at(t, 2))); }
    case "axe": case "greataxe": { const big = kind === "greataxe", hd = c.head ?? M.steel; return stick(big ? 56 : 44) + s(big ? `M40,-6 Q50,-34 70,-30 Q62,-10 70,10 Q50,8 40,6 Z` : `M32,-4 Q40,-24 54,-22 Q48,-6 54,8 Q40,6 32,4 Z`, at(hd, 2)); }
    case "hammer": return stick(44) + `<rect x="38" y="-16" width="22" height="32" rx="4" fill="${at(M.steel, 2)}" stroke="${OL}" stroke-width="${SW}"/>`;
    case "shovel": return stick(46) + s(`M42,-10 L58,-10 Q66,0 58,10 L42,10 Z`, at(M.steel, 2));
    case "bow": { const bw = c.bowRamp ?? M.wood; return `<path d="M8,-34 Q30,0 8,34" fill="none" stroke="${OL}" stroke-width="10" stroke-linecap="round"/><path d="M8,-34 Q30,0 8,34" fill="none" stroke="${at(bw, 2)}" stroke-width="5" stroke-linecap="round"/><path d="M8,-34 L${p.swing ? -4 : 8},0 L8,34" stroke="white" stroke-width="2" fill="none"/>`; }
    case "crossbow": return stick(34) + `<path d="M30,-24 Q40,0 30,24" fill="none" stroke="${OL}" stroke-width="9"/><path d="M30,-24 Q40,0 30,24" fill="none" stroke="${at(M.steel, 1)}" stroke-width="4"/>`;
    case "blaster": return `<rect x="-4" y="-9" width="44" height="16" rx="5" fill="${at(c.trim, 2)}" stroke="${OL}" stroke-width="${SW}"/><rect x="36" y="-12" width="10" height="22" rx="3" fill="${at(M.gold, 2)}" stroke="${OL}" stroke-width="3"/>`;
    case "drum": return `<ellipse cx="14" cy="10" rx="20" ry="17" fill="${at(R.scarlet, 2)}" stroke="${OL}" stroke-width="${SW}"/><ellipse cx="14" cy="6" rx="14" ry="10" fill="${at(R.pearl, 3)}" stroke="${OL}" stroke-width="3"/>`;
    case "lute": return `<ellipse cx="16" cy="6" rx="16" ry="13" fill="${at(M.wood, 2)}" stroke="${OL}" stroke-width="${SW}"/><circle cx="16" cy="6" r="4" fill="${OL}"/>` + stick(56, at(M.wood, 0), 5);
    case "carrot": return s(`M0,-9 L40,0 L0,9 Z`, at(R.carrot, 2)) + s(`M0,-4 Q-14,-16 -18,-8 Q-10,-2 0,0 Z`, at(R.leaf, 2));
    case "acorn": return `<ellipse cx="12" cy="4" rx="10" ry="11" fill="${at(M.wood, 2)}" stroke="${OL}" stroke-width="${SW}"/><path d="M1,-3 Q12,-14 23,-3 Z" fill="${at(R.cocoa, 1)}" stroke="${OL}" stroke-width="3"/>`;
    case "sling": return stick(18) + `<path d="M18,0 Q30,-12 34,0 Q30,12 18,0" fill="none" stroke="${OL}" stroke-width="4"/>`;
    default: return "";
  }
}

/** 한 칸 SVG */
export function chibiCellSvg(id, row, i) { return chibiSvg(SPECS[id], row, i); }
/** 표 한 줄(spec)로 한 칸 — 주인공(hero-chibi.mjs)도 쓴다. o: 칸 크기 · 발 자리 · 배율 · ride(앉은 자세) · guard */
export function chibiSvg(c, row, i, o = {}) {
  const CWo = o.cw ?? CW, CHo = o.ch ?? CH, Xo = o.x ?? X, FYo = o.fy ?? FY, K = o.scale ?? 0.84;
  const p = o.guard ? { bob: 0, sq: 0, lean: -5 + Math.sin((i / 4) * Math.PI * 2), step: -2, wa: -15, dx: -2, cape: 1 } : pose(row, i), u = `u${uid++}`;
  const fur = c.fur, coat = c.coat, trim = c.trim, ear = c.earRamp ?? c.fur, mz = c.muzzle ?? M.cream;
  const s = (d, f, extra = "") => `<path d="${d}" fill="${f}" stroke="${OL}" stroke-width="${SW}" stroke-linejoin="round" ${extra}/>`;
  const e = (cx, cy, rx, ry, f, extra = "") => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${f}" stroke="${OL}" ${/stroke-width/.test(extra) ? "" : `stroke-width="${SW}"`} ${extra}/>`;
  const hx = 6, hy = -94, body = -38;
  let back = "", front = "";
  // 그늘 · 꼬리 · 망토
  const cape = typeof c.cape === "string" ? (c.cape === "trim" ? trim : coat) : c.cape;
  if (cape) back += s(`M-14,${body - 22} Q${-40 - p.cape},${body + 4} ${-34 - p.cape},${-8} L10,${-10} L14,${body - 22} Z`, at(cape, 1));
  if (c.back === "bushy") back += s(`M-22,-30 Q-60,-40 -54,-90 Q-40,-110 -26,-86 Q-36,-60 -14,-44 Z`, at(fur, 2));
  else if (c.back === "puff") back += e(-28, -30, 10, 10, at(R.snow, 3));
  else if (c.catTail) back += `<path d="M-20,-24 Q-50,-30 -44,-62" fill="none" stroke="${OL}" stroke-width="15" stroke-linecap="round"/><path d="M-20,-24 Q-50,-30 -44,-62" fill="none" stroke="${at(fur, 2)}" stroke-width="8" stroke-linecap="round"/>`;
  else if (c.tail === "beaver") back += e(-34, -16, 22, 10, at(R.cocoa, 1), `transform="rotate(-24 -34 -16)"`) + `<path d="M-48,-14 L-22,-24 M-46,-6 L-24,-14" stroke="${OL}" stroke-width="2" opacity=".5" transform="rotate(-24 -34 -16)"/>`;
  else back += e(-26, -28, 9, 7, at(fur, 2));
  // 뒷손 방패
  if (c.off === "shield") { const sh = c.shield ?? coat; back += s(`M-46,-66 L-14,-66 L-14,-36 Q-30,-14 -30,-14 Q-46,-36 -46,-36 Z`, at(sh, 2)) + `<circle cx="-30" cy="-46" r="6" fill="${at(trim, 2)}" stroke="${OL}" stroke-width="3"/>`; }
  else back += e(-22, body - 6, 9, 11, at(coat, 1));
  // 다리
  const leg = (x, k) => { if (o.ride) return `<rect x="${x - 4}" y="-26" width="24" height="13" rx="6" fill="${at(coat, 0)}" stroke="${OL}" stroke-width="${SW}"/>` + e(x + 22, -20, 8, 7, at(c.boots === "steel" ? M.steel : M.wood, 2)); const st = p.step * k; return `<rect x="${x + st - 7}" y="-18" width="14" height="16" rx="5" fill="${at(coat, 0)}" stroke="${OL}" stroke-width="${SW}"/>` + e(x + st + 2, -2, 10, 6, at(c.boots === "steel" ? M.steel : M.wood, 2)); };
  back += leg(-10, -1);
  // 몸통 · 옷
  let torso = e(0, body, 28, 26, at(coat, 2), `id="b${u}"`);
  if (c.robe) torso = s(`M-26,${body - 14} Q0,${body - 34} 26,${body - 14} L34,-4 Q0,4 -34,-4 Z`, at(coat, 2), `id="b${u}"`);
  torso += `<clipPath id="cb${u}">${c.robe ? `<path d="M-26,${body - 14} Q0,${body - 34} 26,${body - 14} L34,-4 Q0,4 -34,-4 Z"/>` : `<ellipse cx="0" cy="${body}" rx="28" ry="26"/>`}</clipPath>`
    + `<ellipse cx="14" cy="${body + 10}" rx="26" ry="24" fill="${at(coat, 1)}" clip-path="url(#cb${u})"/>`
    + `<rect x="-28" y="${body + 6}" width="56" height="8" fill="${at(trim, 2)}" stroke="${OL}" stroke-width="3" clip-path="url(#cb${u})"/><rect x="-4" y="${body + 4}" width="10" height="12" rx="2" fill="${at(M.gold, 3)}" stroke="${OL}" stroke-width="2.5"/>`;
  if (c.pauldron) torso += e(16, body - 18, 11, 9, at(M.steel, 2));
  if (c.straps) torso += `<path d="M-16,${body - 18} L12,${body + 8}" stroke="${OL}" stroke-width="7"/><path d="M-16,${body - 18} L12,${body + 8}" stroke="${at(trim, 1)}" stroke-width="3"/>`;
  // 머리 — 귀(뒤) → 얼굴 → 무늬 → 눈코입 → 모자
  let head = "";
  const tri = (pts, f, inner) => s(`M${pts.map((q) => q.join(",")).join(" L")} Z`, f) + (inner ? `<path d="M${inner.map((q) => q.join(",")).join(" L")} Z" fill="#f4a0b0"/>` : "");
  if (c.ears === "mane") head += s([...Array(14)].map((_, k) => { const a = (k / 14) * Math.PI * 2, r = k % 2 ? 46 : 54; return `${k ? "L" : "M"}${hx + Math.cos(a) * r},${hy + Math.sin(a) * r * 0.92}`; }).join(" ") + " Z", at(c.maneRamp ?? trim, 2));
  if (c.ears === "cat" || c.ears === "tall") { const t = c.ears === "tall" ? 16 : 0; head += tri([[hx - 34, hy - 12], [hx - 32, hy - 50 - t], [hx - 8, hy - 32]], at(ear, 2), [[hx - 28, hy - 18], [hx - 28, hy - 40 - t], [hx - 14, hy - 30]]) + tri([[hx + 4, hy - 34], [hx + 26, hy - 52 - t], [hx + 34, hy - 14]], at(ear, 2), [[hx + 10, hy - 32], [hx + 24, hy - 44 - t], [hx + 28, hy - 20]]); }
  if (c.ears === "round") head += e(hx - 28, hy - 28, 13, 13, at(ear, 2)) + e(hx + 26, hy - 30, 13, 13, at(ear, 2)) + `<circle cx="${hx - 27}" cy="${hy - 28}" r="6" fill="#f4a0b0"/><circle cx="${hx + 25}" cy="${hy - 30}" r="6" fill="#f4a0b0"/>`;
  if (c.ears === "bunny") head += e(hx - 14, hy - 56, 10, 28, at(ear, 2), `transform="rotate(-12 ${hx - 14} ${hy - 56})"`) + e(hx + 12, hy - 58, 10, 28, at(ear, 2), `transform="rotate(10 ${hx + 12} ${hy - 58})"`) + `<ellipse cx="${hx + 12}" cy="${hy - 58}" rx="4" ry="18" fill="#f4a0b0" transform="rotate(10 ${hx + 12} ${hy - 58})"/>`;
  const hr = c.ears === "round" ? 42 : 40;
  head += e(hx, hy, hr, 34, at(fur, 2)) + `<clipPath id="ch${u}"><ellipse cx="${hx}" cy="${hy}" rx="${hr}" ry="34"/></clipPath><ellipse cx="${hx + 16}" cy="${hy + 12}" rx="${hr}" ry="32" fill="${at(fur, 1)}" opacity=".55" clip-path="url(#ch${u})"/>`;
  if (c.face === "panda") head += `<ellipse cx="${hx + 12}" cy="${hy - 2}" rx="9" ry="11" fill="${OL}"/><ellipse cx="${hx + 32}" cy="${hy - 2}" rx="8" ry="10" fill="${OL}"/>`;
  if (c.face === "mask") head += `<path d="M${hx - 30},${hy - 8} Q${hx + 10},${hy - 18} ${hx + 42},${hy - 6} L${hx + 40},${hy + 6} Q${hx + 10},${hy - 2} ${hx - 30},${hy + 6} Z" fill="${OL}" opacity=".85"/>`;
  if (c.face === "stripes") head += `<path d="M${hx - 4},${hy - 32} L${hx - 2},${hy - 20} M${hx + 8},${hy - 33} L${hx + 8},${hy - 22} M${hx - 36},${hy + 2} L${hx - 26},${hy + 2}" stroke="${OL}" stroke-width="4" stroke-linecap="round"/>`;
  if (c.face === "patch") head += `<ellipse cx="${hx + 12}" cy="${hy - 2}" rx="12" ry="12" fill="${at(fur, 0)}" opacity=".7"/>`;
  if (c.face === "spots") head += `<circle cx="${hx - 18}" cy="${hy - 14}" r="5" fill="${OL}" opacity=".6"/><circle cx="${hx - 10}" cy="${hy + 14}" r="4" fill="${OL}" opacity=".6"/>`;
  if (c.face !== "beak") head += e(hx + 24, hy + 12, 16, 11, at(mz, 2), 'stroke-width="3"');
  if (c.ears === "flop") { const fl = c.earRamp ?? fur; head += e(hx - 34, hy + 4 + p.cape * 0.3, 11, 22, at(fl, 1), `transform="rotate(12 ${hx - 34} ${hy + 4})"`); }
  // 눈
  const eye = (x, y, big) => {
    if (o.pixel && !p.hurt) return p.blink ? `<rect x="${x - 7}" y="${y}" width="14" height="4" fill="${OL}"/>` : `<rect x="${x - 6}" y="${y - 9}" width="12" height="17" fill="${OL}"/><rect x="${x - 6}" y="${y + 2}" width="12" height="6" fill="${c.iris}"/><rect x="${x - 5}" y="${y - 8}" width="6" height="6" fill="white"/>`;
    if (p.hurt) return `<path d="M${x - 5},${y - 5} L${x + 5},${y + 5} M${x + 5},${y - 5} L${x - 5},${y + 5}" stroke="${OL}" stroke-width="4" stroke-linecap="round"/>`;
    if (p.blink) return `<path d="M${x - 6},${y + 1} Q${x},${y + 5} ${x + 6},${y + 1}" stroke="${OL}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    return `<ellipse cx="${x}" cy="${y}" rx="${big ? 6 : 5}" ry="${big ? 8 : 7}" fill="${OL}"/><ellipse cx="${x}" cy="${y + 3}" rx="${big ? 4 : 3}" ry="3" fill="${c.iris}" opacity=".9"/><circle cx="${x - 2}" cy="${y - 3}" r="2.6" fill="white"/>`;
  };
  head += eye(hx + 14, hy - 4, false) + eye(hx + 34, hy - 4, true);
  if (c.face === "beak") head += s(`M${hx + 26},${hy + 6} Q${hx + 58},${hy + 8} ${hx + 26},${hy + 20} Z`, at(R.honey, 2));
  else head += `<ellipse cx="${hx + 38}" cy="${hy + 8}" rx="5" ry="4" fill="${OL}"/>` + (p.yell ? `<ellipse cx="${hx + 30}" cy="${hy + 20}" rx="6" ry="5" fill="#8a2436" stroke="${OL}" stroke-width="2.5"/>` : `<path d="M${hx + 26},${hy + 16} Q${hx + 31},${hy + 21} ${hx + 36},${hy + 16} Q${hx + 41},${hy + 21} ${hx + 45},${hy + 15}" fill="none" stroke="${OL}" stroke-width="2.8" stroke-linecap="round"/>`);
  if (c.teeth) head += `<rect x="${hx + 31}" y="${hy + 14}" width="9" height="9" rx="2" fill="white" stroke="${OL}" stroke-width="2.5"/><path d="M${hx + 35.5},${hy + 15} L${hx + 35.5},${hy + 22}" stroke="${OL}" stroke-width="1.5"/>`;
  head += `<ellipse cx="${hx + 2}" cy="${hy + 10}" rx="7" ry="4" fill="#ff8f8a" opacity=".55"/>`;
  head += hatSvg(c, c.hat, hx, hy, p);
  // 앞발 · 무기
  const a = (p.wa * Math.PI) / 180, sx = 16, sy = body - 10, hxp = sx + Math.cos(a + 1.2) * 4 + 8, hyp = sy + 8;
  front += `<g transform="translate(${hxp},${hyp}) rotate(${p.wa})">${weaponSvg(c, c.weapon, p)}</g>` + e(hxp, hyp, 8, 8, at(fur, 2));
  if (p.swing) front += `<path d="M${hxp + 18},${hyp - 62} Q${hxp + 84},${hyp - 46} ${hxp + 74},${hyp + 26}" fill="none" stroke="white" stroke-width="7" opacity=".7" stroke-linecap="round"/>`;
  if (c.off === "dagger") back += `<g transform="translate(-24,${body + 2}) rotate(${150 - p.wa * 0.3})">${weaponSvg(c, "dagger", p)}</g>`;
  const lean = p.lean, sq = p.sq;
  const fig = `<g transform="translate(${Xo + p.dx},${FYo + p.bob}) rotate(${lean}) scale(${K * (1 + sq)},${K * (1 - sq)})">${back}${leg(10, 1)}${torso}${head}${front}</g>`;
  const flash = p.flash ? `<rect width="${CWo}" height="${CHo}" fill="white" opacity="0" />` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${CWo}" height="${CHo}" viewBox="0 0 ${CWo} ${CHo}">${o.ride ? "" : `<ellipse cx="${Xo + p.dx * 0.5}" cy="${FYo + 1}" rx="${34 * K / 0.84}" ry="${6 * K / 0.84}" fill="black" opacity=".22"/>`}${fig}${flash}</svg>`;
}

export async function chibiSheet(id) {
  const comps = [];
  for (const [r, n] of [6, 6, 8, 4].entries()) for (let i = 0; i < n; i += 1) {
    let img = sharp(Buffer.from(chibiCellSvg(id, r, i)));
    if (r === 3 && i < 2) img = img.modulate({ brightness: 1.35 });   // 맞은 칸 번쩍
    comps.push({ input: await img.png().toBuffer(), left: i * CW, top: r * CH });
  }
  return sharp({ create: { width: CW * 8, height: CH * 4, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(comps);
}
/** 도트판(2026-12-08 시안 B) — 같은 그림을 1/3(칸 80 × 61) 도트로, 시트 한 팔레트 */
export async function chibiPixelSheet(id) {
  const { pixelSheet } = await import("./pixel-chibi.mjs");
  const cells = [];
  for (const [r, n] of [6, 6, 8, 4].entries()) for (let i = 0; i < n; i += 1) cells.push({ svg: chibiSvg(SPECS[id], r, i, { pixel: true }), col: i, row: r });
  return pixelSheet(cells, 80, 61, 8, 4);
}
