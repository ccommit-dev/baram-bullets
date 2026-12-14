// 위에서 보는 사냥터 — 스킬 · 장비 파츠 타격 순서표 (2026-12-11, 사용자: "장비 파츠랑 스킬 이펙트에 몰방" · "준카소 게임개발 모드를 참고")
//   그림은 Ninja Adventure FX(CC0, scripts/retro/topdown-world.mjs 가 굽는 world.json). 준카소 엔진에서 가져온 것은 연출 문법이다:
//   시전 원(발밑) → 탄 · 기둥 · 베기 → 명중(흔들림 · 번쩍임 · 배율 튀김 · 히트스톱), 큰 기술에만 번개. 히트스톱은 잡몹 0.03~0.05 · 마무리 0.18~0.25초.
//   스킬마다 한 줄씩 — 같은 원소라도 모양이 다르게(불: 장작 타 = 베기 + 불꽃, 용암 숨결 = 불꽃 줄기, 유성우 = 떨어지는 바위 + 폭발).
//   명중 숫자는 TitansGame 이 hit() 로 따로 넣는다(SHOT_TRAVEL_MS 뒤). 여기는 그림만.
import { addFx, burst, cluster, juice, later, lightning, nearest, shoot, sparkle, target, type Mon, type Sim } from "./sim";
import { tierRank, type Dress, type DressKind, type DressSlot } from "./gearDress";

type P = { x: number; y: number };
const heroAt = (S: Sim, dy = -30): P => ({ x: S.hero.x, y: S.hero.y + dy });
const aim = (S: Sim): P => { const c = cluster(S) ?? target(S); return c ? { x: c.x, y: c.y - 14 } : { x: S.hero.x, y: S.hero.y - 120 }; };
const spots = (S: Sim, n: number): P[] => { const ms = nearest(S, n); return ms.length ? ms.map((m) => ({ x: m.x, y: m.y - 14 })) : [aim(S)]; };
/** 발밑 시전 원 — 원소 색 고리(흰 띠) + 반짝 원 */
function castCircle(S: Sim, big: boolean) {
  addFx(S, { f: "circle", x: S.hero.x, y: S.hero.y - 4, w: big ? 150 : 104, dur: 0.5, kind: "px", under: true });
  if (big) addFx(S, { f: "ring", x: S.hero.x, y: S.hero.y - 4, w: 190, dur: 0.45, kind: "px", under: true });
}

/** 스킬 id → 순서. el 은 스킬 원소(무기 · 바람 · 불 · 땅 · 빛) */
const SEQ: Record<string, (S: Sim) => void> = {
  strike: (S) => {   // 도토리 일격 — 큰 베기 한 번
    castCircle(S, false);
    later(S, 0.06, () => { const p = aim(S); addFx(S, { f: "big-blade", x: p.x, y: p.y, w: 150, dur: 0.36, kind: "px" }); addFx(S, { f: "cutx-blade", x: p.x, y: p.y, w: 96, dur: 0.24, kind: "px" }); juice(S, { shake: 6, punch: 0.05, freeze: 0.05 }); });
  },
  pierce: (S) => {   // 통나무 관통 — 쿠나이 세 발이 줄지어
    castCircle(S, false);
    for (let i = 0; i < 3; i += 1) later(S, i * 0.07, () => { const m = target(S); if (m) shoot(S, heroAt(S), m, "kunai", 42, 760, { f: "thin-blade", w: 120, dur: 0.24, kind: "px" }); });
    later(S, 0.22, () => juice(S, { shake: 5, punch: 0.04 }));
  },
  emberCut: (S) => {   // 불꽃 장작 타 — 불 베기 + 불꽃 셋
    castCircle(S, false);
    later(S, 0.05, () => { const p = aim(S); addFx(S, { f: "curve-fire", x: p.x, y: p.y, w: 120, dur: 0.26, kind: "px" }); for (let i = 0; i < 3; i += 1) addFx(S, { f: "flam", x: p.x + (i - 1) * 30, y: p.y + (i % 2) * 10, w: 64, dur: 0.5, kind: "px", t0: S.t + i * 0.05 }); juice(S, { shake: 5, flash: ["255,140,60", 0.15] }); });
  },
  frostEdge: (S) => {   // 얼음 물방울 — 가까운 다섯에 얼음
    castCircle(S, false);
    spots(S, 5).forEach((p, i) => later(S, 0.05 + i * 0.05, () => addFx(S, { f: "ice", x: p.x, y: p.y, w: 84, dur: 0.6, kind: "px" })));
    later(S, 0.1, () => juice(S, { flash: ["170,230,255", 0.22], shake: 4 }));
  },
  crit: (S) => {   // 급소 노리기 — 몸에 기운 + 반짝
    castCircle(S, false);
    addFx(S, { f: "boost", x: S.hero.x, y: S.hero.y - 34, w: 130, dur: 0.6, kind: "px" });
    sparkle(S, S.hero.x, S.hero.y - 40, "255,233,168", 14, 70);
  },
  waterStep: (S) => {   // 물수제비 스텝 — 발밑 물보라 + 먼지 고리
    castCircle(S, false);
    addFx(S, { f: "water", x: S.hero.x, y: S.hero.y - 18, w: 130, dur: 0.6, kind: "px" });
    addFx(S, { f: "dust", x: S.hero.x, y: S.hero.y - 2, w: 140, dur: 0.45, kind: "px", under: true });
  },
  stoneGuard: (S) => {   // 댐 방벽 함성 — 방패 + 둘레 바위 가시 넷
    castCircle(S, true);
    addFx(S, { f: "shield", x: S.hero.x, y: S.hero.y - 34, w: 120, dur: 0.6, kind: "px" });
    for (let i = 0; i < 4; i += 1) { const a = (i / 4) * Math.PI * 2 + Math.PI / 4; later(S, 0.05 * i, () => addFx(S, { f: "rockspike", x: S.hero.x + Math.cos(a) * 58, y: S.hero.y + Math.sin(a) * 40 - 20, w: 96, dur: 0.6, kind: "px" })); }
    later(S, 0.12, () => juice(S, { shake: 6 }));
  },
  galeChain: (S) => {   // 급류 연타 — 둘레 회오리 베기 두 번
    castCircle(S, false);
    for (let i = 0; i < 2; i += 1) later(S, i * 0.14, () => addFx(S, { f: "circ", x: S.hero.x, y: S.hero.y - 24, w: 170, dur: 0.4, kind: "px", flip: i === 1 }));
    later(S, 0.16, () => juice(S, { shake: 4 }));
  },
  clone: (S) => {   // 불씨 분신 — 양옆 혼 둘 + 불꽃
    castCircle(S, false);
    for (const s of [-1, 1]) addFx(S, { f: "spirit", x: S.hero.x + s * 44, y: S.hero.y - 30, w: 84, dur: 0.6, kind: "px", flip: s > 0 });
    addFx(S, { f: "flam", x: S.hero.x, y: S.hero.y - 30, w: 70, dur: 0.5, kind: "px" });
  },
  thunderLink: (S) => {   // 번개 결속 — 무리를 잇는 번개 + 몬스터마다 벼락
    castCircle(S, true);
    later(S, 0.08, () => {
      const ps = spots(S, 6);
      lightning(S, [heroAt(S, -50), ...ps], "255,240,150", 3);
      ps.forEach((p, i) => later(S, i * 0.04, () => addFx(S, { f: "thunder", x: p.x, y: p.y - 10, w: 70, dur: 0.4, kind: "px" })));
      juice(S, { flash: ["255,250,200", 0.35], shake: 8, freeze: 0.06 });
    });
  },
  bloodMoon: (S) => {   // 붉은 달 연격 — 핏빛 회오리 + 큰 베기
    castCircle(S, false);
    addFx(S, { f: "circ-crimson", x: S.hero.x, y: S.hero.y - 24, w: 170, dur: 0.4, kind: "px" });
    later(S, 0.12, () => { const p = aim(S); addFx(S, { f: "big-crimson", x: p.x, y: p.y, w: 160, dur: 0.36, kind: "px" }); juice(S, { flash: ["255,60,90", 0.22], shake: 6 }); });
  },
  dragonBreath: (S) => {   // 용암 숨결 — 주인공에서 무리까지 불꽃 줄기
    castCircle(S, false);
    const a = heroAt(S), b = aim(S);
    for (let i = 1; i <= 6; i += 1) later(S, i * 0.04, () => { const u = i / 6; addFx(S, { f: "flam", x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, w: 48 + i * 6, dur: 0.5, kind: "px" }); });
    later(S, 0.26, () => { shoot(S, a, b, "fireball", 42, 520, { f: "explosion", w: 110, dur: 0.5, kind: "px" }); juice(S, { shake: 6, flash: ["255,120,40", 0.18] }); });
  },
  warcry: (S) => {   // 별빛 함성 일격(마무리) — 큰 원 · 번개 · 폭발 · 몬스터마다 반짝
    castCircle(S, true);
    addFx(S, { f: "spark", x: S.hero.x, y: S.hero.y - 50, w: 140, dur: 0.6, kind: "px" });
    later(S, 0.12, () => {
      const p = aim(S);
      lightning(S, [{ x: p.x, y: p.y - 260 }, p], "255,250,210", 4);
      addFx(S, { f: "explosion", x: p.x, y: p.y, w: 190, dur: 0.6, kind: "px" });
      spots(S, 8).forEach((q) => addFx(S, { f: "spark", x: q.x, y: q.y - 10, w: 80, dur: 0.5, kind: "px" }));
      sparkle(S, p.x, p.y, "255,240,150", 24, 110);
      juice(S, { shake: 14, flash: ["255,250,220", 0.5], punch: 0.08, freeze: 0.18 });
    });
  },
  meteor: (S) => {   // 도토리 유성우(마무리) — 바위 다섯이 차례로 떨어져 터진다
    castCircle(S, true);
    const c = aim(S);
    for (let i = 0; i < 5; i += 1) {
      const p = { x: c.x + (S.rnd() - 0.5) * 140, y: c.y + (S.rnd() - 0.5) * 90 };
      later(S, 0.08 + i * 0.09, () => { addFx(S, { f: "rock", x: p.x, y: p.y - 20, w: 90, dur: 0.6, kind: "px" }); later(S, 0.22, () => { addFx(S, { f: "explosion", x: p.x, y: p.y, w: 130, dur: 0.55, kind: "px" }); burst(S, p.x, p.y, "255,170,80", 10, 240); juice(S, { shake: 7, flash: ["255,150,60", 0.2] }); }); });
    }
    later(S, 0.6, () => juice(S, { punch: 0.08, freeze: 0.2 }));
  },
  tidalBurst: (S) => {   // 댐 수문 개방(마무리) — 몬스터마다 물기둥 + 큰 물보라
    castCircle(S, true);
    spots(S, 6).forEach((p, i) => later(S, 0.06 + i * 0.05, () => addFx(S, { f: "pillar", x: p.x, y: p.y - 30, w: 92, dur: 0.6, kind: "px" })));
    later(S, 0.3, () => { const p = aim(S); addFx(S, { f: "water", x: p.x, y: p.y, w: 200, dur: 0.6, kind: "px" }); juice(S, { shake: 12, flash: ["140,220,255", 0.35], punch: 0.07, freeze: 0.18 }); });
  },
  voidFinish: (S) => {   // 가시덤불 처형(마무리) — 공허 큰 베기 · 바위 가시 · 폭발 · 보라 번개
    castCircle(S, true);
    later(S, 0.1, () => {
      const p = aim(S);
      addFx(S, { f: "big-void", x: p.x, y: p.y, w: 220, dur: 0.4, kind: "px" });
      later(S, 0.12, () => { addFx(S, { f: "rockspike", x: p.x, y: p.y - 10, w: 150, dur: 0.6, kind: "px" }); addFx(S, { f: "explosion", x: p.x, y: p.y, w: 160, dur: 0.55, kind: "px" }); lightning(S, [{ x: p.x - 40, y: p.y - 240 }, p], "200,150,255", 4); juice(S, { shake: 16, flash: ["190,140,255", 0.45], punch: 0.1, freeze: 0.25 }); });
    });
  },
};
/** 표에 없는 스킬(캐릭터 고유 스킬 · 새 스킬) — 원소로 */
const BY_EL: Record<string, string> = { blade: "strike", fire: "emberCut", wind: "galeChain", earth: "stoneGuard", light: "thunderLink" };

export function castSkill(S: Sim, skill: string, el: string) {
  // 시전 자세(무기를 들어 올리고 빛난다 — TopdownField 가 castT 로 0.42초 그린다, 2026-12-14)
  S.hero.castT = S.t;
  // 웅크려 모은 뒤(0.09초) 솟는 순간 터뜨린다 — 몸짓(TopdownField CI)과 같은 칸
  later(S, 0.09, () => { juice(S, { shake: 3 }); sparkle(S, S.hero.x, S.hero.y - 46, "255,236,170", 8, 60); });
  (SEQ[skill] ?? SEQ[BY_EL[el] ?? "strike"])(S);
}

/* ── 장비 파츠 타격 — 동료가 서던 자리를 주인공의 장비가 맡는다 ── */
export const SLOT_STRIKE: Record<DressSlot, string> = { helmet: "투구 빛살", armor: "갑옷 충격파", gloves: "장갑 연타", boots: "신발 돌진", shoulder: "견갑 가시" };
/** 세트 → 베기 띠 색 */
const SET_TONE: Record<DressKind, string> = { sword: "blade", spear: "crimson", bow: "leaf", staff: "void" };
const SET_RGB: Record<DressKind, string> = { sword: "150,200,255", spear: "255,90,90", bow: "160,230,110", staff: "200,160,255" };

let turn = 0;
/** 한 번 칠 때마다 낀 부위를 돌아가며. 낀 게 없으면 무기 평타 한 번 더(빈 부위는 아무 일도 안 일어나지 않게) */
export function gearStrike(S: Sim, dress: Dress): DressSlot | null {
  const slots = (["helmet", "armor", "gloves", "boots", "shoulder"] as DressSlot[]).filter((s) => dress[s]);
  const m = target(S);
  if (!m) return null;
  if (!slots.length) { weaponEcho(S, m); return null; }
  const slot = slots[turn++ % slots.length], piece = dress[slot]!, tone = SET_TONE[piece.kind], rgb = SET_RGB[piece.kind], hi = tierRank(piece.tier) >= 3;
  const H = S.hero, p = { x: m.x, y: m.y - 22 };
  if (slot === "helmet") {
    lightning(S, [{ x: H.x, y: H.y - 66 }, p], rgb, hi ? 4 : 2);
    addFx(S, { f: "spark", x: p.x, y: p.y, w: hi ? 90 : 64, dur: 0.4, kind: "px" });
  } else if (slot === "armor") {
    addFx(S, { f: "dust", x: H.x, y: H.y - 2, w: hi ? 170 : 130, dur: 0.42, kind: "px", under: true });
    S.rings.push({ x: H.x, y: H.y - 6, t0: S.t, rgb, big: hi });
    juice(S, { shake: hi ? 5 : 3 });
  } else if (slot === "gloves") {
    addFx(S, { f: "claw", x: p.x, y: p.y, w: hi ? 96 : 72, dur: 0.26, kind: "px" });
    later(S, 0.08, () => addFx(S, { f: `cut-${tone}`, x: p.x + 8, y: p.y - 6, w: 64, dur: 0.2, kind: "px", flip: true }));
  } else if (slot === "boots") {
    // 돌진 — 몬스터 쪽으로 한 발 내딛고, 뒤에 먼지. 스틱을 쥐고 있으면 발을 빼앗지 않는다(그림만)
    addFx(S, { f: "smoke", x: H.x, y: H.y - 8, w: 60, dur: 0.4, kind: "px" });
    if (!S.manual) { const dx = m.x - H.x, dy = m.y - H.y, d = Math.hypot(dx, dy) || 1, step = Math.min(20, Math.max(0, d - 48)); H.x += (dx / d) * step; H.y += (dy / d) * step; }
    addFx(S, { f: `arc-${tone}`, x: p.x, y: p.y, w: hi ? 110 : 84, dur: 0.3, kind: "px" });
  } else {
    for (const s of [-1, 1]) shoot(S, { x: H.x + s * 18, y: H.y - 44 }, m, "kunai", 36, 700, { f: `cut-${tone}`, w: 56, dur: 0.2, kind: "px" });
  }
  if (hi) sparkle(S, H.x, H.y - 40, rgb, 6, 40);
  return slot;
}
/** 장비가 없을 때 — 무기 평타 그림 한 번 더 */
function weaponEcho(S: Sim, m: Mon) {
  const p = { x: m.x, y: m.y - 22 };
  if (S.weapon === "bow") shoot(S, { x: S.hero.x, y: S.hero.y - 30 }, m, "arrow", 39, 640, { f: "cut-leaf", w: 50, dur: 0.2, kind: "px" });
  else if (S.weapon === "staff") shoot(S, { x: S.hero.x, y: S.hero.y - 40 }, m, "orb", 32, 420, { f: "ring", w: 50, dur: 0.24, kind: "px" });
  else addFx(S, { f: S.weapon === "spear" ? "cut-blade" : "curve-blade", x: p.x, y: p.y, w: 76, dur: 0.2, kind: "px" });
}
