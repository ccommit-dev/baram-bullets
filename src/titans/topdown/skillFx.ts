// 위에서 보는 사냥터 — 스킬 · 장비 파츠 타격 순서표 (2026-12-11, 사용자: "장비 파츠랑 스킬 이펙트에 몰방" · "준카소 게임개발 모드를 참고")
//   그림은 Ninja Adventure FX(CC0, scripts/retro/topdown-world.mjs 가 굽는 world.json). 준카소 엔진에서 가져온 것은 연출 문법이다:
//   시전 원(발밑) → 탄 · 기둥 · 베기 → 명중(흔들림 · 번쩍임 · 배율 튀김 · 히트스톱), 큰 기술에만 번개. 히트스톱은 잡몹 0.03~0.05 · 마무리 0.18~0.25초.
//   스킬마다 한 줄씩 — 같은 원소라도 모양이 다르게(불: 장작 타 = 베기 + 불꽃, 용암 숨결 = 불꽃 줄기, 유성우 = 떨어지는 바위 + 폭발).
//   명중 숫자는 TitansGame 이 hit() 로 따로 넣는다(SHOT_TRAVEL_MS 뒤). 여기는 그림만.
import { EL_RGB, MELEE_SKILL_RANGE, addFx, burst, cluster, dirOf, inLaneMons, juice, later, lightning, meleeStopGap, nearest, shoot, sparkle, spray, stepHero, target, warpHero, type CastKind, type Mon, type Sim } from "./sim";
import { tierRank, type Dress, type DressKind, type DressSlot } from "./gearDress";
import { AIM_HALF, AIM_LEN, COUNTER_IFRAME, COUNTER_STEP, DASH_LEN, type Grade } from "./skillControl";

type P = { x: number; y: number };
const heroAt = (S: Sim, dy = -30): P => ({ x: S.hero.x, y: S.hero.y + dy });
// 조준 = 무리 가운데에 가장 가까운 몸(2026-12-15 리포트 3번) — 무리 평균 좌표는 몬스터 사이 빈 땅일 때가 많아 스킬이 허공에 터졌다
const aimMon = (S: Sim): Mon | null => { const c = cluster(S) ?? target(S); if (!c) return null; return nearest(S, 99).sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y))[0] ?? null; };
const aim = (S: Sim): P => { const m = aimMon(S); return m ? { x: m.x, y: m.y - 14 } : { x: S.hero.x, y: S.hero.y - 120 }; };
/** 큰 베기 초승달 — 휘두르는 쪽 d 로 볼록한 쪽을 돌리고, 꼬리가 주인공 가슴에 닿게 그 앞에 둔다(2026-12-18, 사용자: "공격 스킬 이펙트가 부자연스럽지 않게".
 *  전엔 아래로 볼록한 옛 도트를 좌우로만 뒤집어 무리 자리(aim)에 띄워, 조준한 쪽으로 휘두르는 칼과도 몬스터와도 떨어진 그림이 됐다) */
/** 순간이동해 나타난 자리에서 p 를 보게 — 움직이는 동안은 가는 쪽을 보니, 대상 등 뒤에 나타나면 등을 돌린 채 벴다(2026-12-18) */
const face = (S: Sim, p: P): P => { const d = unit(p.x - S.hero.x, p.y + 14 - S.hero.y); S.hero.castDir = d; S.hero.dir = dirOf(d.x, d.y); return d; };
const arc = (S: Sim, f: string, d: P, w: number, dur: number) => addFx(S, { f, x: S.hero.x + d.x * w * 0.38, y: S.hero.y - 30 + d.y * w * 0.38, w, dur, kind: "px", rot: Math.atan2(d.y, d.x) });
const spots = (S: Sim, n: number): P[] => { const ms = nearest(S, n); return ms.length ? ms.map((m) => ({ x: m.x, y: m.y - 14 })) : [aim(S)]; };
const unit = (x: number, y: number): P => { const d = Math.hypot(x, y) || 1; return { x: x / d, y: y / d }; };
/** 시전 방향 — 조준이 있으면 그쪽, 없으면 무리(가운데) 쪽 */
const dirTo = (S: Sim, o: CastOpt): P => o.aim ?? (() => { const p = aim(S); return unit(p.x - S.hero.x, p.y + 14 - S.hero.y); })();
/** 조준 띠 끝(맵 좌표) — 띠 안의 몬스터가 있으면 마지막 몬스터 자리, 없으면 띠 끝 */
const laneEnd = (S: Sim, d: P, len = AIM_LEN): P => ({ x: S.hero.x + d.x * len, y: S.hero.y - 20 + d.y * len });

/** 조작 결과(TitansGame → TopdownField → 여기). 없으면 탭 · 자동 시전 */
/** manual = 손으로 누른 시전(자동 · 키보드는 없다) — 반격처럼 주인공을 옮기는 기술은 손으로 쓸 때만 몸을 옮긴다 */
/** move = 고유 · 탈것 스킬을 손으로 끌어 썼을 때의 몸놀림(돌진 · 비켜 서기, specialMove) */
export type CastOpt = { el: string; aim?: P | null; power?: number; grade?: Grade; manual?: boolean; move?: "dash" | "counter"; /** 때리는 스킬 — 검 · 창은 대상 곁으로 달려든 뒤 쓴다(meleeClose) */ close?: boolean };

/** 시전 몸짓 — TopdownField 가 castKind 로 몸을 움직인다(스킬마다 다른 몸짓, 2026-12-15) */
function pose(S: Sim, kind: CastKind, dur: number, d?: P, el = "blade") {
  const H = S.hero;
  H.castT = S.t; H.castKind = kind; H.castDur = dur; H.castEl = el;
  if (d) { H.castDir = d; H.dir = dirOf(d.x, d.y); }
}
/** 발밑 시전 원 — 원소 색 벡터 마법진(도트 원을 늘리지 않는다) */
function sigil(S: Sim, el: string, big: boolean) {
  S.rings.push({ x: S.hero.x, y: S.hero.y - 4, t0: S.t, rgb: EL_RGB[el] ?? "255,230,160", big, sigil: true });
}
/** 완벽 판정 꽃 — 금빛 고리 · 반짝 · 짧은 멈춤(손맛 판정이 몸으로 느껴지게) */
function perfectPop(S: Sim, p: P) {
  S.rings.push({ x: p.x, y: p.y + 10, t0: S.t, rgb: "255,226,120", big: true });
  sparkle(S, p.x, p.y, "255,236,160", 14, 70);
  juice(S, { freeze: 0.06, punch: 0.05 });
}
/** 띠를 따라 점을 늘어놓는다(숨결 · 잔상 · 물길) */
const along = (a: P, b: P, n: number) => Array.from({ length: n }, (_, i) => { const u = (i + 1) / n; return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u }; });
/** 터진 자리 둘레(r) 몬스터가 맞은 몸짓을 한다(그림만 — 피해 숫자는 TitansGame hit) · 터진 쪽 반대로 파편 */
function bump(S: Sim, p: P, r: number, rgb: string, hitP = 0.9) {
  for (const m of S.mons) { if (m.dead !== null) continue; const dx = m.x - p.x, dy = m.y - 14 - p.y, d = Math.hypot(dx, dy); if (d > r) continue; m.hitT = S.t; m.hitP = Math.max(m.hitP ?? 0, hitP); const u = unit(dx || 1, dy); spray(S, m.x, m.y - 22, u.x, u.y, rgb, 4, 200); }
}

const ranged = (S: Sim) => S.weapon === "bow" || S.weapon === "staff";
/** 던지는 스킬의 탄 — 든 무기를 따른다(2026-12-31, 사용자: "무기가 칼인데 활을 쓰고 · 활인데 칼을 쓰는 현상 모두 수정"). 활 = 화살 · 지팡이 = 마법탄 · 검 · 창 = 단검 */
const throwImg = (S: Sim): string => (S.weapon === "bow" ? "arrow" : S.weapon === "staff" ? "orb" : "kunai");
/** 반격(활 · 지팡이를 든 주인공의 돌진 자리, 2026-12-18 사용자: "원거리 일때는 대시공격이 아닌 추가 반격기 같은 스킬" · "몽골 옆으로 쏘는 화살에 영감") —
 *  몽골 기마 궁수가 물러나며 돌아 쏘던 사법. 쏠 줄(d)은 그대로 보고, 그 줄에서 옆 뒤로 비켜 서며(COUNTER_IFRAME 동안 맞지 않는다) 그 줄로 화살 부채를 쏜다.
 *  비켜 설 쪽은 몬스터 · 대장 예고가 적은 옆. 자동 시전은 몸을 옮기지 않고 무리에 불화살 셋. 지팡이는 화살 대신 불덩이 */
function counterShot(S: Sim, o: CastOpt, d: P) {
  const H = S.hero, perfect = o.grade === "perfect", img = S.weapon === "staff" ? "fireball" : "arrow";
  const hitFx = { f: "cut-fire", w: 70, dur: 0.22, kind: "px" as const };
  pose(S, "throw", 0.42, d, o.el); sigil(S, o.el, perfect);
  if (!o.manual) {
    spots(S, 3).forEach((p, i) => later(S, 0.1 + i * 0.06, () => shoot(S, heroAt(S), p, img, 42, 760, hitFx)));
    return;
  }
  const B = S.bossAtk && !S.bossAtk.done ? S.bossAtk : null;
  const crowd = (sx: number, sy: number) => {
    const x = H.x + sx * COUNTER_STEP, y = H.y + sy * COUNTER_STEP;
    let k = 0;
    for (const m of S.mons) if (m.dead === null && Math.hypot(m.x - x, m.y - y) < 70) k += 1;
    if (B && Math.hypot(B.x - x, B.y - y) < B.r + 24) k += 3;
    return k;
  };
  let px = -d.y, py = d.x;
  if (crowd(-px, -py) < crowd(px, py)) { px = -px; py = -py; }
  const step = unit(px * 0.85 - d.x * 0.5, py * 0.85 - d.y * 0.5);   // 옆으로, 조금 물러나며
  addFx(S, { f: "smoke", x: H.x, y: H.y - 6, w: 56, dur: 0.34, kind: "px", under: true });
  warpHero(S, H.x + step.x * COUNTER_STEP, H.y + step.y * COUNTER_STEP * 0.8, 0.16);
  H.iUntil = Math.max(H.iUntil ?? -9, S.t + COUNTER_IFRAME);
  const lane = inLaneMons(S, d, AIM_LEN, AIM_HALF), n = perfect ? 5 : 3;
  for (let i = 0; i < n; i += 1) later(S, 0.1 + i * 0.05, () => {
    const a = (i - (n - 1) / 2) * 0.1, c = Math.cos(a), sn = Math.sin(a), dd = { x: d.x * c - d.y * sn, y: d.x * sn + d.y * c };
    const m = lane[i];
    shoot(S, heroAt(S), m && m.dead === null ? m : laneEnd(S, dd), img, i === (n - 1) / 2 ? 50 : 42, 820, hitFx);
  });
  lane.forEach((m, i) => later(S, 0.24 + i * 0.04, () => { m.hitT = S.t; m.hitP = 0.9; spray(S, m.x, m.y - 22, d.x, d.y, "255,150,70", 6, 220); }));
  later(S, 0.22, () => juice(S, { shake: 3 + lane.length, flash: perfect ? ["255,170,80", 0.12] : undefined }));
}

/** 활 · 지팡이로 쓰는 베기 스킬(2026-12-21, 사용자: "원거리 무기인데 근거리 기준 스킬로 동작") — 내딛어 베지 않고 제자리에서 쏜다.
 *  활 = 가까운 셋에 화살 부채, 지팡이 = 무리 가운데에 큰 마법탄 하나. 꽂힌 자리에 그 스킬의 베기 그림(hit)이 터진다 */
function rangedStrike(S: Sim, o: CastOpt, hit: string, w: number) {
  const d = dirTo(S, o), staff = S.weapon === "staff", ms = nearest(S, 3);
  pose(S, staff ? "raise" : "throw", 0.32, d, o.el); sigil(S, o.el, false);
  if (staff) { const m = aimMon(S); later(S, 0.1, () => shoot(S, heroAt(S), m ?? aim(S), "orb", 60, 560, { f: hit, w: w * 1.2, dur: 0.3, kind: "px" })); }
  else if (ms.length) ms.forEach((m, i) => later(S, 0.08 + i * 0.05, () => shoot(S, heroAt(S), m, "arrow", 46, 900, { f: hit, w, dur: 0.24, kind: "px" })));
  else later(S, 0.08, () => shoot(S, heroAt(S), aim(S), "arrow", 46, 900));
  later(S, 0.24, () => juice(S, { shake: 4, freeze: 0.03 }));
}
/** 공허 마무리가 터지는 그림 — 베기(근접)와 쏘기(원거리)가 같이 쓴다 */
function voidBoom(S: Sim, p: P) {
  bump(S, p, 90, "200,150,255", 1); addFx(S, { f: "rockspike", x: p.x, y: p.y - 10, w: 150, dur: 0.6, kind: "px" }); addFx(S, { f: "explosion", x: p.x, y: p.y, w: 160, dur: 0.55, kind: "px" }); lightning(S, [{ x: p.x - 40, y: p.y - 240 }, p], "200,150,255", 4); juice(S, { shake: 16, flash: ["190,140,255", 0.45], punch: 0.1, freeze: 0.25 });
}

/** 스킬 id → 순서. 탭 · 자동은 o.aim · o.grade 가 없다 */
const SEQ: Record<string, (S: Sim, o: CastOpt) => void> = {
  strike: (S, o) => {   // 도토리 일격 — 내딛으며 큰 베기 한 번
    if (ranged(S)) { rangedStrike(S, o, "cutx-blade", 96); return; }
    const d = dirTo(S, o); pose(S, "slash", 0.34, d, o.el); sigil(S, o.el, false);
    later(S, 0.08, () => { const p = aim(S); arc(S, "big-blade", d, 170, 0.36); addFx(S, { f: "cutx-blade", x: p.x, y: p.y, w: 96, dur: 0.24, kind: "px" }); addFx(S, { f: "dust", x: S.hero.x, y: S.hero.y - 2, w: 70, dur: 0.3, kind: "px", under: true }); juice(S, { shake: 6, punch: 0.05, freeze: 0.05 }); });
  },
  pierce: (S, o) => {   // 통나무 관통 — 활 · 지팡이는 뒤로 젖혔다 세 발을 조준한 줄로(완벽: 금빛 네 번째 + 꿰뚫는 빛줄기), 검 · 창은 던지지 않고 곁에서 연달아 찌른다
    const d = dirTo(S, o);
    const lane = o.aim ? inLaneMons(S, d, AIM_LEN, AIM_HALF) : [];
    const n = o.grade === "perfect" ? 4 : 3;
    if (!ranged(S)) {   // 2026-12-31 "근거리인데 원거리처럼 공격 스킬 써지는거 수정" — 전엔 검 · 창도 단검을 던졌다
      pose(S, "slash", 0.36, d, o.el); sigil(S, o.el, false);
      const ms = lane.length ? lane : nearest(S, n);
      for (let i = 0; i < n; i += 1) later(S, 0.08 + i * 0.07, () => {
        const m = ms[i % Math.max(1, ms.length)], live = m && m.dead === null;
        const p = live ? { x: m.x, y: m.y - 14 } : { x: S.hero.x + d.x * 64, y: S.hero.y - 24 + d.y * 64 };
        addFx(S, { f: "thin-blade", x: p.x, y: p.y, w: i === 3 ? 150 : 120, dur: 0.24, kind: "px" });
        if (live) { m.hitT = S.t; m.hitP = 0.85; spray(S, m.x, m.y - 22, d.x, d.y, i === 3 ? "255,236,160" : "220,240,255", 5, 200); }
      });
      later(S, 0.08, () => arc(S, "big-blade", d, 150, 0.3));
      later(S, 0.24, () => juice(S, { shake: 6, punch: 0.05, freeze: 0.04 }));
      return;
    }
    pose(S, "throw", 0.32, d, o.el); sigil(S, o.el, false);
    for (let i = 0; i < n; i += 1) later(S, 0.1 + i * 0.06, () => {
      const m = lane[i % Math.max(1, lane.length)] ?? (o.aim ? null : target(S)), to: Mon | P = m ?? laneEnd(S, d);
      shoot(S, heroAt(S), to, throwImg(S), i === 3 ? 56 : 42, 820, { f: "thin-blade", w: i === 3 ? 150 : 120, dur: 0.24, kind: "px" });
    });
    if (o.aim) later(S, 0.16, () => { lightning(S, [heroAt(S), laneEnd(S, d)], o.grade === "perfect" ? "255,236,160" : "220,240,255", o.grade === "perfect" ? 3 : 1.5); lane.forEach((m, i) => later(S, 0.05 + i * 0.04, () => { m.hitT = S.t; m.hitP = 0.8; spray(S, m.x, m.y - 22, d.x, d.y, "220,240,255", 5, 220); })); });
    later(S, 0.24, () => juice(S, { shake: 5, punch: 0.04 }));
  },
  emberCut: (S, o) => {   // 불꽃 장작 타 — 손으로 쓰면 끈 쪽으로 불을 끌며 돌진해 지나간 몬스터를 벤다(자동은 제자리 불 베기 + 불꽃 셋)
    const d = dirTo(S, o);
    if (ranged(S)) { counterShot(S, o, d); return; }   // 활 · 지팡이 — 달려들지 않고 비켜 서며 쏜다
    if (o.grade !== undefined) {
      const H = S.hero, from = { x: H.x, y: H.y }, to = { x: H.x + d.x * DASH_LEN, y: H.y + d.y * DASH_LEN };
      pose(S, "dash", 0.28, d, o.el); sigil(S, o.el, false);
      const lane = inLaneMons(S, d, DASH_LEN + 30, 30);
      addFx(S, { f: "step-dust", x: H.x, y: H.y - 14, w: 64, dur: 0.34, kind: "px", under: true });
      warpHero(S, to.x, to.y, 0.18);
      along(from, to, 4).forEach((p, i) => later(S, 0.03 + i * 0.04, () => addFx(S, { f: "flam", x: p.x, y: p.y - 18, w: 60, dur: 0.42, kind: "px" })));
      lane.forEach((m, i) => later(S, 0.06 + i * 0.04, () => { m.hitT = S.t; m.hitP = 1; addFx(S, { f: "curve-fire", x: m.x, y: m.y - 22, w: 110, dur: 0.26, kind: "px", flip: d.x < 0 }); spray(S, m.x, m.y - 22, d.x, d.y, "255,150,70", 7, 230); }));
      later(S, 0.2, () => { addFx(S, { f: "dust", x: S.hero.x, y: S.hero.y - 2, w: 90, dur: 0.34, kind: "px", under: true }); juice(S, { shake: 4 + lane.length * 2, flash: ["255,140,60", 0.12 + 0.04 * lane.length], freeze: lane.length ? 0.05 : 0 }); });
      return;
    }
    pose(S, "slash", 0.34, d, o.el); sigil(S, o.el, false);
    later(S, 0.07, () => { const p = aim(S); addFx(S, { f: "curve-fire", x: p.x, y: p.y, w: 120, dur: 0.26, kind: "px", flip: d.x < 0 }); for (let i = 0; i < 3; i += 1) addFx(S, { f: "flam", x: p.x + (i - 1) * 30, y: p.y + (i % 2) * 10, w: 64, dur: 0.5, kind: "px", t0: S.t + i * 0.05 }); juice(S, { shake: 5, flash: ["255,140,60", 0.15] }); });
  },
  frostEdge: (S, o) => {   // 얼음 물방울 — 몸을 돌려 가까운 다섯에 얼음(받아치기: 막고 얼린다)
    pose(S, "spin", 0.36, undefined, o.el); sigil(S, o.el, false);
    later(S, 0.06, () => addFx(S, { f: "circ-ice", x: S.hero.x, y: S.hero.y - 24, w: 150, dur: 0.36, kind: "px" }));
    spots(S, 5).forEach((p, i) => later(S, 0.1 + i * 0.05, () => addFx(S, { f: "ice", x: p.x, y: p.y, w: 84, dur: 0.6, kind: "px" })));
    later(S, 0.12, () => juice(S, { flash: ["170,230,255", 0.22], shake: 4 }));
  },
  crit: (S, o) => {   // 급소 노리기 — 숨을 모아 몸에 기운(모으기만큼 크게)
    const k = o.power ?? 0; pose(S, "channel", 0.5, undefined, o.el); sigil(S, o.el, k > 0.9);
    addFx(S, { f: "boost", x: S.hero.x, y: S.hero.y - 34, w: 130 + 40 * k, dur: 0.6, kind: "px" });
    sparkle(S, S.hero.x, S.hero.y - 40, "255,233,168", 14 + Math.round(10 * k), 70);
    later(S, 0.2, () => lightning(S, [heroAt(S, -50), ...spots(S, 1)], "255,233,168", 1.5 + k));
  },
  waterStep: (S, o) => {   // 물수제비 스텝 — 끈 쪽으로 몸을 날려 지나간 몬스터를 물살로 벤다
    if (ranged(S)) { counterShot(S, o, dirTo(S, o)); return; }   // 활 · 지팡이 — 조작도 반격(ctlFor)이라 달려들지 않고 비켜 서며 쏜다(2026-12-21)
    const d = dirTo(S, o), H = S.hero, from = { x: H.x, y: H.y };
    pose(S, "dash", 0.26, d, o.el); sigil(S, o.el, false);
    const lane = inLaneMons(S, d, DASH_LEN + 30, 30);
    addFx(S, { f: "water", x: H.x, y: H.y - 18, w: 110, dur: 0.5, kind: "px" });
    warpHero(S, H.x + d.x * DASH_LEN, H.y + d.y * DASH_LEN, 0.2);
    along(from, { x: from.x + d.x * DASH_LEN, y: from.y + d.y * DASH_LEN }, 3).forEach((p, i) => later(S, 0.05 * i, () => addFx(S, { f: "dust", x: p.x, y: p.y - 2, w: 80, dur: 0.4, kind: "px", under: true })));
    lane.forEach((m, i) => later(S, 0.06 + i * 0.04, () => { m.hitT = S.t; m.hitP = 0.9; addFx(S, { f: "cut-ice", x: m.x, y: m.y - 22, w: 72, dur: 0.22, kind: "px", flip: d.x < 0 }); spray(S, m.x, m.y - 22, -d.y, d.x, "140,210,255", 6, 200); }));
    later(S, 0.22, () => { addFx(S, { f: "water", x: S.hero.x, y: S.hero.y - 18, w: 130, dur: 0.6, kind: "px" }); juice(S, { shake: 4 + lane.length * 2 }); });
  },
  stoneGuard: (S, o) => {   // 댐 방벽 함성 — 낮게 버티며 방패 + 둘레 바위 가시 넷(받아치기)
    pose(S, "guard", 0.5, undefined, o.el); sigil(S, o.el, true);
    addFx(S, { f: "shield", x: S.hero.x, y: S.hero.y - 34, w: 120, dur: 0.6, kind: "px" });
    for (let i = 0; i < 4; i += 1) { const a = (i / 4) * Math.PI * 2 + Math.PI / 4; later(S, 0.08 + 0.05 * i, () => addFx(S, { f: "rockspike", x: S.hero.x + Math.cos(a) * 58, y: S.hero.y + Math.sin(a) * 40 - 20, w: 96, dur: 0.6, kind: "px" })); }
    later(S, 0.12, () => juice(S, { shake: 6 }));
  },
  galeChain: (S, o) => {   // 급류 연타 — 팽이처럼 돌며 회오리 베기 두 번
    if (ranged(S)) { rangedStrike(S, o, "circ-leaf", 120); return; }
    pose(S, "spin", 0.4, undefined, o.el); sigil(S, o.el, false);
    for (let i = 0; i < 2; i += 1) later(S, i * 0.14, () => addFx(S, { f: "circ", x: S.hero.x, y: S.hero.y - 24, w: 170, dur: 0.4, kind: "px", flip: i === 1 }));
    later(S, 0.16, () => juice(S, { shake: 4 }));
  },
  clone: (S, o) => {   // 불씨 분신 — 모은 만큼 혼이 늘어난다(둘 → 완벽 넷)
    const k = o.power ?? 0, n = o.grade === "perfect" ? 4 : 2; pose(S, "channel", 0.45, undefined, o.el); sigil(S, o.el, k > 0.9);
    for (let i = 0; i < n; i += 1) { const s = i % 2 ? 1 : -1, r = 44 + Math.floor(i / 2) * 30; later(S, 0.06 * i, () => addFx(S, { f: "spirit", x: S.hero.x + s * r, y: S.hero.y - 30 - Math.floor(i / 2) * 14, w: 84, dur: 0.6, kind: "px", flip: s > 0 })); }
    addFx(S, { f: "flam", x: S.hero.x, y: S.hero.y - 30, w: 70, dur: 0.5, kind: "px" });
  },
  thunderLink: (S, o) => {   // 번개 결속 — 손을 들어 조준한 줄의 무리를 번개로 잇는다
    const d = dirTo(S, o); pose(S, "raise", 0.42, o.aim ? d : undefined, o.el); sigil(S, o.el, true);
    later(S, 0.1, () => {
      const lane = o.aim ? inLaneMons(S, d, AIM_LEN, AIM_HALF + 10).slice(0, 6) : [];
      const ps = lane.length ? lane.map((m) => ({ x: m.x, y: m.y - 14 })) : o.aim ? [laneEnd(S, d)] : spots(S, 6);
      lightning(S, [heroAt(S, -50), ...ps], "255,240,150", o.grade === "perfect" ? 4 : 3);
      ps.forEach((p, i) => later(S, i * 0.04, () => { addFx(S, { f: "thunder", x: p.x, y: p.y - 10, w: 70, dur: 0.4, kind: "px" }); bump(S, p, 30, "255,240,150", 0.8); }));
      juice(S, { flash: ["255,250,200", 0.35], shake: 8, freeze: 0.06 });
    });
  },
  bloodMoon: (S, o) => {   // 붉은 달 연격 — 한 바퀴 돌고 내리친다
    if (ranged(S)) { rangedStrike(S, o, "cutx-crimson", 120); return; }
    const d = dirTo(S, o); pose(S, "spin", 0.4, undefined, o.el); sigil(S, o.el, false);
    addFx(S, { f: "circ-crimson", x: S.hero.x, y: S.hero.y - 24, w: 170, dur: 0.4, kind: "px" });
    later(S, 0.2, () => { pose(S, "slash", 0.26, d, o.el); arc(S, "big-crimson", d, 180, 0.36); juice(S, { flash: ["255,60,90", 0.22], shake: 6 }); });
  },
  dragonBreath: (S, o) => {   // 용암 숨결 — 숨을 들이켰다(뒤로 젖힘) 조준한 쪽으로 불꽃 줄기
    const d = dirTo(S, o); pose(S, "throw", 0.5, d, o.el); sigil(S, o.el, false);
    const a = heroAt(S), b = o.aim ? laneEnd(S, d, AIM_LEN * 0.9) : aim(S);
    for (let i = 1; i <= 7; i += 1) later(S, 0.12 + i * 0.035, () => { const u = i / 7; addFx(S, { f: "flam", x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, w: 44 + i * 7, dur: 0.5, kind: "px" }); });
    if (o.aim) later(S, 0.2, () => inLaneMons(S, d, AIM_LEN, AIM_HALF).forEach((m, i) => later(S, i * 0.05, () => { m.hitT = S.t; m.hitP = 0.7; spray(S, m.x, m.y - 22, d.x, d.y, "255,150,70", 6, 200); })));
    later(S, 0.38, () => { shoot(S, a, b, "fireball", 42, 560, { f: "explosion", w: 110, dur: 0.5, kind: "px" }); juice(S, { shake: 6, flash: ["255,120,40", 0.18] }); });
  },
  warcry: (S, o) => {   // 별빛 함성 일격(마무리) — 뛰어올라 내려찍는다. 내려찍는 순간 큰 원 · 번개 · 폭발
    const k = o.power ?? 0; pose(S, "leap", 0.56, dirTo(S, o), o.el); sigil(S, o.el, true);
    later(S, 0.3, () => {
      const p = aim(S), H = S.hero;
      S.rings.push({ x: H.x, y: H.y - 4, t0: S.t, rgb: "255,250,210", big: true });
      addFx(S, { f: "dust", x: H.x, y: H.y - 2, w: 150, dur: 0.4, kind: "px", under: true });
      lightning(S, [{ x: p.x, y: p.y - 260 }, p], "255,250,210", 4 + k);
      addFx(S, { f: "explosion", x: p.x, y: p.y, w: 190 + 40 * k, dur: 0.6, kind: "px" });
      spots(S, 8).forEach((q) => addFx(S, { f: "spark", x: q.x, y: q.y - 10, w: 80, dur: 0.5, kind: "px" }));
      sparkle(S, p.x, p.y, "255,240,150", 24, 110);
      juice(S, { shake: 14, flash: ["255,250,220", 0.5], punch: 0.08, freeze: 0.18 });
    });
  },
  meteor: (S, o) => {   // 도토리 유성우(마무리) — 두 손을 들어 부른 바위가 차례로 떨어져 터진다. 끌어 조준하면 그 줄을 따라 떨어진다(완벽: 다섯 → 일곱)
    const d = dirTo(S, o); pose(S, "channel", 0.6, o.aim ? d : undefined, o.el); sigil(S, o.el, true);
    const c = aim(S), n = o.grade === "perfect" ? 7 : 5;
    for (let i = 0; i < n; i += 1) {
      const u = 70 + ((AIM_LEN - 70) * i) / (n - 1);
      const p = o.aim ? { x: S.hero.x + d.x * u + (S.rnd() - 0.5) * 30, y: S.hero.y - 14 + d.y * u + (S.rnd() - 0.5) * 24 } : { x: c.x + (S.rnd() - 0.5) * 140, y: c.y + (S.rnd() - 0.5) * 90 };
      later(S, 0.14 + i * 0.08, () => { addFx(S, { f: "rock", x: p.x, y: p.y - 20, w: 90, dur: 0.6, kind: "px" }); later(S, 0.22, () => { addFx(S, { f: "explosion", x: p.x, y: p.y, w: 130, dur: 0.55, kind: "px" }); burst(S, p.x, p.y, "255,170,80", 10, 240); bump(S, p, 64, "255,170,80"); juice(S, { shake: 7, flash: ["255,150,60", 0.2] }); }); });
    }
    later(S, 0.66 + (n - 5) * 0.08, () => juice(S, { punch: 0.08, freeze: 0.2 }));
  },
  tidalBurst: (S, o) => {   // 댐 수문 개방(마무리) — 발을 굴러 몬스터마다 물기둥 + 큰 물보라
    pose(S, "leap", 0.42, undefined, o.el); sigil(S, o.el, true);
    later(S, 0.22, () => addFx(S, { f: "water", x: S.hero.x, y: S.hero.y - 10, w: 120, dur: 0.5, kind: "px" }));
    spots(S, 6).forEach((p, i) => later(S, 0.24 + i * 0.05, () => addFx(S, { f: "pillar", x: p.x, y: p.y - 30, w: 92 + 20 * (o.power ?? 0), dur: 0.6, kind: "px" })));
    later(S, 0.46, () => { const p = aim(S); addFx(S, { f: "water", x: p.x, y: p.y, w: 200, dur: 0.6, kind: "px" }); juice(S, { shake: 12, flash: ["140,220,255", 0.35], punch: 0.07, freeze: 0.18 }); });
  },
  voidFinish: (S, o) => {   // 가시덤불 처형(마무리) — 사라졌다가 대상 곁에 나타나 공허 베기, 다시 제자리로
    // 대상 = 스킬 숫자가 뜨는 몸(sim hit 이 고르는 무리 가운데 몸, 2026-12-18) — 전엔 가장 가까운 몬스터 곁에 나타나 무리 자리를 벴다
    const H = S.hero, home = { x: H.x, y: H.y }, m = aimMon(S);
    if (ranged(S)) {   // 활 · 지팡이 — 사라졌다 곁에 나타나 베지 않고, 큰 한 발을 쏘아 꽂힌 자리에서 터진다(2026-12-21)
      const p = m ? { x: m.x, y: m.y - 14 } : aim(S), d = face(S, p), staff = S.weapon === "staff", sp = staff ? 560 : 900;
      pose(S, staff ? "raise" : "throw", 0.5, d, o.el); sigil(S, o.el, true);
      later(S, 0.12, () => shoot(S, heroAt(S), m ?? p, staff ? "orb" : "arrow", staff ? 72 : 60, sp, { f: "ring", w: 120, dur: 0.3, kind: "px" }));
      later(S, 0.12 + Math.hypot(p.x - H.x, p.y - (H.y - 30)) / sp, () => voidBoom(S, p));
      return;
    }
    pose(S, "vanish", 0.62, dirTo(S, o), o.el); sigil(S, o.el, true);
    if (m) later(S, 0.06, () => { const side = m.x > H.x ? -1 : 1; warpHero(S, m.x + side * ((m.rad ?? 20) + 24), m.y + 4, 0.06); });
    later(S, 0.16, () => {
      const p = m ? { x: m.x, y: m.y - 14 } : aim(S);
      arc(S, "big-void", face(S, p), 220, 0.4);
      later(S, 0.12, () => voidBoom(S, p));
    });
    if (m) later(S, 0.5, () => warpHero(S, home.x, home.y, 0.1));
  },

  /* ── 캐릭터 고유 스킬(u:<캐릭터>) — 효과는 characterKit, 연출은 캐릭터마다 따로(2026-12-15. 전엔 look 슬롯 스킬 것을 빌렸다) ── */
  "u:default": (S, o) => {   // 용기의 일격 — 한 걸음 내딛어 금빛 X 베기
    if (ranged(S)) { rangedStrike(S, o, "cutx-light", 120); return; }   // 말가이가 활 · 지팡이를 들면 내딛지 않고 쏜다
    const d = dirTo(S, o); pose(S, "slash", 0.36, d, o.el); sigil(S, o.el, false);
    warpHero(S, S.hero.x + d.x * 22, S.hero.y + d.y * 22, 0.1);
    later(S, 0.1, () => { const p = aim(S); addFx(S, { f: "cutx-light", x: p.x, y: p.y, w: 120, dur: 0.28, kind: "px" }); arc(S, "big-blade", d, 160, 0.3); sparkle(S, p.x, p.y, "255,236,160", 10, 60); juice(S, { shake: 6, freeze: 0.05 }); });
  },
  "u:yisunsin": (S, o) => {   // 학익진 — 대상 곁으로 파고들어 좌우 날개 베기 두 번(전엔 순서표가 없어 번개 사슬로 멀리서 터졌다)
    const H = S.hero, m = aimMon(S), d = m ? unit(m.x - H.x, m.y - H.y) : dirTo(S, o);
    pose(S, "slash", 0.46, d, o.el); sigil(S, o.el, true);
    [-1, 1].forEach((side, i) => later(S, 0.08 + i * 0.14, () => {
      const p = m && m.dead === null ? { x: m.x, y: m.y - 14 } : { x: S.hero.x + d.x * 60, y: S.hero.y - 30 + d.y * 60 };
      arc(S, "big-blade", { x: d.x - d.y * 0.5 * side, y: d.y + d.x * 0.5 * side }, 180, 0.3);
      addFx(S, { f: "cutx-light", x: p.x + side * 16, y: p.y, w: 130, dur: 0.28, kind: "px" });
      bump(S, p, 110, "255,236,160", 0.9); sparkle(S, p.x, p.y, "255,236,160", 10, 70);
      juice(S, { shake: 7 + i * 3, freeze: 0.05, flash: i ? ["255,236,160", 0.14] : undefined });
    }));
  },
  "u:tokugawa": (S, o) => {   // 인내의 진 — 창을 세워 버틴 뒤 곁의 무리를 크게 찌른다
    const H = S.hero, m = aimMon(S), d = m ? unit(m.x - H.x, m.y - H.y) : dirTo(S, o);
    pose(S, "raise", 0.5, d, o.el); sigil(S, o.el, true);
    S.rings.push({ x: H.x, y: H.y, t0: S.t, rgb: "214,190,130", big: true });
    later(S, 0.2, () => {
      const p = m && m.dead === null ? { x: m.x, y: m.y - 14 } : { x: S.hero.x + d.x * 70, y: S.hero.y - 30 + d.y * 70 };
      arc(S, "big-blade", d, 200, 0.34);
      addFx(S, { f: "thin-blade", x: p.x, y: p.y, w: 170, dur: 0.3, kind: "px" }); addFx(S, { f: "rockspike", x: p.x, y: p.y - 6, w: 120, dur: 0.5, kind: "px" });
      bump(S, p, 120, "214,190,130", 1); juice(S, { shake: 11, punch: 0.06, freeze: 0.08 });
    });
  },
  "u:obsidian": (S, o) => {   // 흑요 연참 — 가까운 셋 사이를 번갈아 순간이동하며 벤다
    const H = S.hero, home = { x: H.x, y: H.y }, ms = nearest(S, 3);
    pose(S, "vanish", 0.24 + ms.length * 0.12, dirTo(S, o), o.el); sigil(S, o.el, true);
    ms.forEach((m, i) => later(S, 0.05 + i * 0.12, () => { const side = i % 2 ? 1 : -1; warpHero(S, m.x + side * ((m.rad ?? 20) + 20), m.y + 4, 0.05); later(S, 0.05, () => { addFx(S, { f: "cut-void", x: m.x, y: m.y - 22, w: 96, dur: 0.22, kind: "px", flip: side > 0 }); m.hitT = S.t; m.hitP = 1; spray(S, m.x, m.y - 22, -side, 0, "190,140,255", 6, 220); juice(S, { shake: 4, freeze: 0.03 }); }); }));
    later(S, 0.1 + ms.length * 0.12, () => { warpHero(S, home.x, home.y, 0.08); if (ms[0]) lightning(S, ms.map((m) => ({ x: m.x, y: m.y - 22 })), "190,140,255", 2); });
  },
  "u:dawn": (S, o) => {   // 여명의 축복 — 두 손을 들면 하늘에서 빛기둥이 내려와 일행을 감싼다
    pose(S, "channel", 0.6, undefined, o.el); sigil(S, o.el, true);
    later(S, 0.14, () => { const H = S.hero; lightning(S, [{ x: H.x, y: H.y - 300 }, { x: H.x, y: H.y - 60 }], "255,240,170", 5); addFx(S, { f: "aura", x: H.x, y: H.y - 30, w: 120, dur: 0.6, kind: "px" }); S.rings.push({ x: H.x, y: H.y - 4, t0: S.t, rgb: "255,240,170", big: true }); sparkle(S, H.x, H.y - 60, "255,240,170", 20, 90); juice(S, { flash: ["255,246,210", 0.3] }); });
  },
  "u:ember": (S, o) => {   // 잔영 일섬 — 몬스터를 꿰뚫고 지나간 뒤 지나온 길에 불 베기가 늦게 터진다
    const d = dirTo(S, o), H = S.hero, from = { x: H.x, y: H.y }, len = DASH_LEN + 30;
    pose(S, "dash", 0.24, d, o.el); sigil(S, o.el, false);
    const lane = inLaneMons(S, d, len, 34);
    warpHero(S, H.x + d.x * len, H.y + d.y * len, 0.14);
    along(from, { x: from.x + d.x * len, y: from.y + d.y * len }, 4).forEach((p, i) => later(S, 0.24 + i * 0.04, () => addFx(S, { f: "cut-fire", x: p.x, y: p.y - 22, w: 84, dur: 0.24, kind: "px", rot: Math.atan2(d.y, d.x) })));
    later(S, 0.26, () => { lane.forEach((m) => { m.hitT = S.t; m.hitP = 1; spray(S, m.x, m.y - 22, d.x, d.y, "255,150,70", 7, 230); }); juice(S, { shake: 7, flash: ["255,140,60", 0.2], freeze: 0.06 }); });
  },
  "u:frost": (S, o) => {   // 서리 방패 — 버티고 서면 둘레에 얼음 여섯이 솟아 막아 준다
    pose(S, "guard", 0.5, undefined, o.el); sigil(S, o.el, true);
    addFx(S, { f: "shield", x: S.hero.x, y: S.hero.y - 34, w: 110, dur: 0.6, kind: "px" });
    for (let i = 0; i < 6; i += 1) { const a = (i / 6) * Math.PI * 2; later(S, 0.06 + i * 0.04, () => addFx(S, { f: "ice", x: S.hero.x + Math.cos(a) * 62, y: S.hero.y + Math.sin(a) * 38 - 16, w: 72, dur: 0.6, kind: "px" })); }
    later(S, 0.2, () => juice(S, { flash: ["170,230,255", 0.25], shake: 4 }));
  },
  "u:fox": (S, o) => {   // 여우비 화살 — 하늘로 쏘아 올린 화살이 비처럼 쏟아진다
    pose(S, "throw", 0.38, { x: 0, y: -1 }, o.el); sigil(S, o.el, false);
    for (let i = 0; i < 3; i += 1) later(S, 0.08 + i * 0.04, () => shoot(S, heroAt(S, -40), { x: S.hero.x + (i - 1) * 20, y: S.hero.y - 320 }, "arrow", 39, 900));
    spots(S, 6).forEach((p, i) => later(S, 0.3 + i * 0.05, () => shoot(S, { x: p.x + 30, y: p.y - 260 }, p, "arrow", 39, 1100, { f: "cut-leaf", w: 56, dur: 0.2, kind: "px" })));
    later(S, 0.62, () => juice(S, { shake: 5 }));
  },
  "u:crimson": (S, o) => {   // 진홍 돌격 — 붉은 몸으로 대상에게 들이받고 크게 터진다
    // 조준하면 그 줄의 가장 가까운 몬스터, 아니면 가장 가까운 몬스터 쪽으로 — 달리는 쪽 · 칼 · 베기가 한 쪽을 보게(2026-12-18.
    //   전엔 조준과 상관없이 가장 가까운 몬스터로 달려, 몸은 뒤를 보고 베기는 조준한 쪽에 떴다). 조준 없으면 숫자가 뜨는 몸에게
    const H = S.hero, m = o.aim ? inLaneMons(S, o.aim, AIM_LEN, AIM_HALF)[0] ?? null : aimMon(S), d = m && !o.aim ? unit(m.x - H.x, m.y - H.y) : dirTo(S, o);
    pose(S, "dash", 0.34, d, o.el); sigil(S, o.el, true);
    // 이미 닿는 거리면 제자리에서 — 도착 자리가 주인공 뒤로 잡혀 옆으로 미끄러졌다
    if (m) { const r = (m.rad ?? 20) + 18; if (Math.hypot(m.x - H.x, m.y - H.y) > r + 4) warpHero(S, m.x - d.x * r, m.y - d.y * r, 0.16); } else warpHero(S, H.x + d.x * DASH_LEN, H.y + d.y * DASH_LEN, 0.16);
    later(S, 0.16, () => { const p = m ? { x: m.x, y: m.y - 14 } : { x: S.hero.x + d.x * 60, y: S.hero.y - 30 + d.y * 60 }; arc(S, "big-crimson", d, 190, 0.36); addFx(S, { f: "explosion", x: p.x, y: p.y, w: 150, dur: 0.5, kind: "px" }); burst(S, p.x, p.y, "255,90,90", 14, 260); juice(S, { shake: 12, flash: ["255,60,90", 0.2], punch: 0.07, freeze: 0.12 }); });
  },
  "u:storm": (S, o) => {   // 뇌우 표창(화면 이름 텡그리 천둥) — 부채꼴로 마법탄 넷, 꽂힌 자리마다 벼락. 지팡이 캐릭터라 표창 대신 마법탄(2026-12-31)
    pose(S, "throw", 0.3, dirTo(S, o), o.el); sigil(S, o.el, false);
    nearest(S, 4).forEach((m, i) => later(S, 0.08 + i * 0.05, () => { shoot(S, heroAt(S), m, "orb", 42, 620, { f: "thunder", w: 70, dur: 0.4, kind: "px" }); }));
    later(S, 0.34, () => juice(S, { flash: ["255,250,200", 0.25], shake: 6 }));
  },
  "u:shadow": (S, o) => {   // 그림자 처형 — 대상 등 뒤에 나타나 X 로 긋고 보라 번개(대상 = 숫자가 뜨는 몸, voidFinish 와 같이)
    const H = S.hero, home = { x: H.x, y: H.y }, m = aimMon(S);
    pose(S, "vanish", 0.56, dirTo(S, o), o.el); sigil(S, o.el, true);
    if (m) later(S, 0.05, () => { const side = m.x > H.x ? 1 : -1; warpHero(S, m.x + side * ((m.rad ?? 20) + 22), m.y - 6, 0.05); });
    later(S, 0.14, () => { const p = m ? { x: m.x, y: m.y - 14 } : aim(S); face(S, p); addFx(S, { f: "cutx-void", x: p.x, y: p.y, w: 130, dur: 0.3, kind: "px" }); lightning(S, [{ x: p.x + 30, y: p.y - 220 }, p], "190,140,255", 3); juice(S, { shake: 10, flash: ["160,110,240", 0.3], freeze: 0.1 }); });
    if (m) later(S, 0.44, () => warpHero(S, home.x, home.y, 0.1));
  },
  "u:azure": (S, o) => {   // 청금 수호 — 물 고리가 일행을 감싸며 방패
    pose(S, "guard", 0.5, undefined, o.el); sigil(S, o.el, true);
    addFx(S, { f: "circ-ice", x: S.hero.x, y: S.hero.y - 24, w: 180, dur: 0.45, kind: "px" });
    later(S, 0.12, () => { addFx(S, { f: "shield", x: S.hero.x, y: S.hero.y - 34, w: 120, dur: 0.6, kind: "px" }); addFx(S, { f: "water", x: S.hero.x, y: S.hero.y - 10, w: 150, dur: 0.6, kind: "px" }); juice(S, { shake: 5 }); });
  },
  "u:rose": (S, o) => {   // 장미 맹세 — 꽃잎이 둘레로 피어나고 혼 둘이 곁에 선다
    pose(S, "channel", 0.5, undefined, o.el); sigil(S, o.el, false);
    for (let i = 0; i < 6; i += 1) { const a = (i / 6) * Math.PI * 2 + 0.3; later(S, 0.05 * i, () => addFx(S, { f: "plant", x: S.hero.x + Math.cos(a) * 54, y: S.hero.y + Math.sin(a) * 34 - 14, w: 60, dur: 0.6, kind: "px" })); }
    for (const s of [-1, 1]) later(S, 0.2, () => addFx(S, { f: "spirit", x: S.hero.x + s * 46, y: S.hero.y - 30, w: 84, dur: 0.6, kind: "px", flip: s > 0 }));
    later(S, 0.22, () => sparkle(S, S.hero.x, S.hero.y - 40, "255,150,200", 18, 80));
  },
  "u:jade": (S, o) => {   // 비취 관통(화면 이름 명궁 관통) — 큰 화살 한 발이 줄지어 선 무리를 꿰뚫는다. 활 캐릭터라 창 대신 화살(2026-12-31)
    const d = dirTo(S, o); pose(S, "throw", 0.34, d, o.el); sigil(S, o.el, false);
    later(S, 0.12, () => { const end = laneEnd(S, d); shoot(S, heroAt(S), end, "arrow", 64, 1000, { f: "thin-leaf", w: 160, dur: 0.26, kind: "px" }); lightning(S, [heroAt(S), end], "150,240,170", 2); inLaneMons(S, d, AIM_LEN, AIM_HALF).forEach((m, i) => later(S, 0.04 + i * 0.04, () => { m.hitT = S.t; m.hitP = 0.9; spray(S, m.x, m.y - 22, d.x, d.y, "150,240,170", 6, 230); })); juice(S, { shake: 6, freeze: 0.05 }); });
  },

  // 2026-12-28 등급표 시안 여덟 — 있는 그림 조각(화살 · 회오리 · 벼락 · 폭발 · 고리)만 엮었다
  "u:eaglehunter": (S, o) => {   // 검독수리 사냥 — 가까운 셋에 화살을 날리고, 하늘에서 독수리가 대상에게 내리꽂힌다
    rangedStrike(S, o, "cut-leaf", 70);
    later(S, 0.32, () => { const m = aimMon(S), p = m ? { x: m.x, y: m.y - 14 } : aim(S); lightning(S, [{ x: p.x - 120, y: p.y - 260 }, p], "230,190,120", 3); addFx(S, { f: "claw", x: p.x, y: p.y, w: 110, dur: 0.3, kind: "px" }); if (m) { m.hitT = S.t; m.hitP = 1; } juice(S, { shake: 7, freeze: 0.05 }); });
  },
  "u:khanguard": (S, o) => {   // 근위 방진 — 창을 세우면 둘레에 돌창이 솟고 방패가 일행을 감싼다
    pose(S, "guard", 0.5, undefined, o.el); sigil(S, o.el, true);
    addFx(S, { f: "shield", x: S.hero.x, y: S.hero.y - 34, w: 120, dur: 0.6, kind: "px" });
    for (let i = 0; i < 6; i += 1) { const a = (i / 6) * Math.PI * 2; later(S, 0.06 + i * 0.04, () => addFx(S, { f: "rockspike", x: S.hero.x + Math.cos(a) * 64, y: S.hero.y + Math.sin(a) * 40 - 12, w: 70, dur: 0.5, kind: "px" })); }
    later(S, 0.24, () => juice(S, { shake: 5, flash: ["240,200,140", 0.18] }));
  },
  "u:khatun": (S, o) => {   // 카툰의 칼춤 — 대상 곁으로 붙어 붉은 베기 두 번
    const H = S.hero, m = aimMon(S), d = m ? unit(m.x - H.x, m.y - H.y) : dirTo(S, o);
    pose(S, "dash", 0.46, d, o.el); sigil(S, o.el, false);
    if (m) { const r = (m.rad ?? 20) + 18; if (Math.hypot(m.x - H.x, m.y - H.y) > r + 4) warpHero(S, m.x - d.x * r, m.y - d.y * r, 0.12); }
    for (let i = 0; i < 2; i += 1) later(S, 0.12 + i * 0.16, () => { const p = m ? { x: m.x, y: m.y - 14 } : aim(S); arc(S, "big-crimson", i ? { x: -d.x, y: d.y } : d, 170, 0.26); addFx(S, { f: "cut-fire", x: p.x, y: p.y - 6, w: 96, dur: 0.24, kind: "px", flip: i === 1 }); if (m) { m.hitT = S.t; m.hitP = 1; } juice(S, { shake: 5, freeze: 0.04 }); });
  },
  "u:windmage": (S, o) => {   // 회오리 부름 — 지팡이를 들면 회오리 셋이 둘레를 휩쓸고 일행에게 바람이 감긴다
    const H = S.hero; pose(S, "channel", 0.6, undefined, o.el); sigil(S, o.el, true);
    spots(S, 3).forEach((p, i) => later(S, 0.1 + i * 0.12, () => addFx(S, { f: "whirl-leaf", x: p.x, y: p.y - 24, w: 130, dur: 0.4, kind: "px" })));
    later(S, 0.2, () => { S.rings.push({ x: H.x, y: H.y, t0: S.t, rgb: "170,255,220", big: true }); sparkle(S, H.x, H.y - 40, "170,255,220", 16, 80); });
  },
  "u:hordegen": (S, o) => {   // 만인대 돌격 — 금빛 몸으로 대상에게 내달려 크게 터진다
    mountSlam(S, o, "explosion", "255,214,90");
    later(S, 0.3, () => { const H = S.hero; addFx(S, { f: "aura", x: H.x, y: H.y - 30, w: 110, dur: 0.5, kind: "px" }); });
  },
  "u:moonarcher": (S, o) => {   // 달빛 저격 — 큰 화살 한 발이 대상에 꽂히며 푸른 달빛 고리
    const m = aimMon(S), p = m ? { x: m.x, y: m.y - 14 } : aim(S), d = face(S, p);
    pose(S, "throw", 0.42, d, o.el); sigil(S, o.el, true);
    later(S, 0.12, () => shoot(S, heroAt(S), m ?? p, "arrow", 64, 1100, { f: "circ-ice", w: 130, dur: 0.34, kind: "px" }));
    later(S, 0.3, () => { sparkle(S, p.x, p.y, "190,210,255", 14, 70); juice(S, { shake: 6, flash: ["170,190,255", 0.2], freeze: 0.06 }); });
  },
  "u:skygeneral": (S, o) => {   // 천군 강림 — 하늘에서 빛기둥이 대상에 떨어지고 금빛 X 베기
    const m = aimMon(S), p = m ? { x: m.x, y: m.y - 14 } : aim(S);
    pose(S, "raise", 0.5, face(S, p), o.el); sigil(S, o.el, true);
    later(S, 0.14, () => lightning(S, [{ x: p.x, y: p.y - 320 }, p], "255,240,170", 6));
    later(S, 0.22, () => { addFx(S, { f: "cutx-light", x: p.x, y: p.y, w: 140, dur: 0.3, kind: "px" }); addFx(S, { f: "pillar", x: p.x, y: p.y - 30, w: 100, dur: 0.5, kind: "px" }); if (m) { m.hitT = S.t; m.hitP = 1; } juice(S, { shake: 10, flash: ["255,240,170", 0.3], freeze: 0.08 }); });
  },
  "u:skyshaman": (S, o) => {   // 텡그리의 부름 — 하늘 빛이 무당에게 내려오고 빛 고리가 둘레의 적을 친다
    const H = S.hero; pose(S, "channel", 0.6, undefined, o.el); sigil(S, o.el, true);
    later(S, 0.12, () => { lightning(S, [{ x: H.x, y: H.y - 300 }, { x: H.x, y: H.y - 60 }], "170,220,255", 5); addFx(S, { f: "aura", x: H.x, y: H.y - 30, w: 120, dur: 0.6, kind: "px" }); });
    later(S, 0.3, () => { addFx(S, { f: "circ-light", x: H.x, y: H.y - 20, w: 220, dur: 0.45, kind: "px" }); S.rings.push({ x: H.x, y: H.y, t0: S.t, rgb: "170,220,255", big: true }); bump(S, { x: H.x, y: H.y - 20 }, 150, "170,220,255", 0.8); juice(S, { shake: 6 }); });
  },

  // 2026-12-28 R · SR · UR 둘씩 — 같은 그림 조각으로 갈래만 다르게(연사 · 찌르기 · 기습 · 연기 · 깃발 돌파 · 별똥)
  "u:herder": (S, o) => {   // 목동의 연사 — 가까운 둘에게 화살 두 발씩
    pose(S, "throw", 0.36, dirTo(S, o), o.el); sigil(S, o.el, false);
    nearest(S, 2).forEach((m, i) => { for (let k = 0; k < 2; k += 1) later(S, 0.08 + i * 0.06 + k * 0.12, () => shoot(S, heroAt(S), m, "arrow", 39, 1000, { f: "cut-leaf", w: 56, dur: 0.2, kind: "px" })); });
    later(S, 0.4, () => juice(S, { shake: 4 }));
  },
  "u:spearling": (S, o) => {   // 찌르기 연습 — 한 걸음 내딛어 창으로 길게 찌른다
    const d = dirTo(S, o); pose(S, "slash", 0.34, d, o.el); sigil(S, o.el, false);
    warpHero(S, S.hero.x + d.x * 18, S.hero.y + d.y * 18, 0.08);
    later(S, 0.1, () => { const p = aim(S); addFx(S, { f: "thin-leaf", x: p.x, y: p.y, w: 130, dur: 0.24, kind: "px", rot: Math.atan2(d.y, d.x) }); sparkle(S, p.x, p.y, "255,236,180", 8, 50); juice(S, { shake: 5, freeze: 0.04 }); });
  },
  "u:wolfscout": (S, o) => {   // 늑대 기습 — 대상 옆으로 사라졌다 나타나 발톱 베기
    const H = S.hero, home = { x: H.x, y: H.y }, m = aimMon(S);
    pose(S, "vanish", 0.44, dirTo(S, o), o.el); sigil(S, o.el, false);
    if (m) later(S, 0.05, () => { const side = m.x > H.x ? -1 : 1; warpHero(S, m.x + side * ((m.rad ?? 20) + 20), m.y - 4, 0.05); });
    later(S, 0.14, () => { const p = m ? { x: m.x, y: m.y - 14 } : aim(S); face(S, p); addFx(S, { f: "claw", x: p.x, y: p.y, w: 110, dur: 0.28, kind: "px" }); addFx(S, { f: "cut-fire", x: p.x, y: p.y - 4, w: 84, dur: 0.22, kind: "px" }); if (m) { m.hitT = S.t; m.hitP = 1; } juice(S, { shake: 7, freeze: 0.06 }); });
    if (m) later(S, 0.36, () => warpHero(S, home.x, home.y, 0.08));
  },
  "u:herbshaman": (S, o) => {   // 약초 연기 — 풀 연기가 일행을 감싸고 대상 발밑에 서리 덩굴
    const H = S.hero; pose(S, "channel", 0.54, undefined, o.el); sigil(S, o.el, true);
    for (let i = 0; i < 5; i += 1) { const a = (i / 5) * Math.PI * 2; later(S, 0.04 * i, () => addFx(S, { f: "plant", x: H.x + Math.cos(a) * 50, y: H.y + Math.sin(a) * 30 - 12, w: 58, dur: 0.55, kind: "px" })); }
    later(S, 0.22, () => { const m = aimMon(S), p = m ? { x: m.x, y: m.y - 10 } : aim(S); addFx(S, { f: "ice", x: p.x, y: p.y, w: 90, dur: 0.4, kind: "px" }); if (m) { m.hitT = S.t; m.hitP = 1; } sparkle(S, H.x, H.y - 40, "170,240,170", 14, 70); juice(S, { shake: 4 }); });
  },
  "u:blackbanner": (S, o) => {   // 흑기 돌파 — 검은 깃발 기세로 대상에게 내달려 보라 X 베기
    mountSlam(S, o, "cutx-void", "170,120,240");
    later(S, 0.28, () => { const H = S.hero; S.rings.push({ x: H.x, y: H.y, t0: S.t, rgb: "170,120,240", big: false }); juice(S, { flash: ["140,100,220", 0.22] }); });
  },
  "u:stargazer": (S, o) => {   // 별똥 점괘 — 지팡이를 들면 별똥 셋이 떨어지고 빛이 일행을 감싼다
    const H = S.hero; pose(S, "raise", 0.56, undefined, o.el); sigil(S, o.el, true);
    spots(S, 3).forEach((p, i) => later(S, 0.12 + i * 0.1, () => { lightning(S, [{ x: p.x + 60, y: p.y - 300 }, p], "200,190,255", 3); addFx(S, { f: "explosion", x: p.x, y: p.y, w: 100, dur: 0.4, kind: "px" }); }));
    later(S, 0.46, () => { addFx(S, { f: "aura", x: H.x, y: H.y - 30, w: 110, dur: 0.5, kind: "px" }); juice(S, { shake: 8, flash: ["200,190,255", 0.22] }); });
  },
  // 2026-12-30 SR · UR 셋씩 — 방진 · 화살비 · 원앙진 · 황금 화살 · 팔진도 · 적진 돌파
  "u:caravan": (S, o) => {   // 대상 호위병 · 대상 방진 — 창을 땅에 짚으면 흙벽 고리가 일행을 두르고 대상을 한 번 찌른다
    const H = S.hero; pose(S, "channel", 0.44, undefined, o.el); sigil(S, o.el, false);
    later(S, 0.1, () => { addFx(S, { f: "circ-earth", x: H.x, y: H.y - 16, w: 170, dur: 0.42, kind: "px" }); S.rings.push({ x: H.x, y: H.y, t0: S.t, rgb: "230,200,140", big: false }); });
    later(S, 0.26, () => { const m = aimMon(S), p = m ? { x: m.x, y: m.y - 12 } : aim(S); addFx(S, { f: "thin-leaf", x: p.x, y: p.y, w: 120, dur: 0.24, kind: "px" }); if (m) { m.hitT = S.t; m.hitP = 1; } juice(S, { shake: 5 }); });
  },
  "u:gwonyul": (S, o) => {   // 권율 · 행주 화살비 — 불화살 두 발씩 가까운 둘에게
    pose(S, "throw", 0.4, dirTo(S, o), o.el); sigil(S, o.el, false);
    nearest(S, 2).forEach((m, i) => { for (let k = 0; k < 2; k += 1) later(S, 0.08 + i * 0.07 + k * 0.13, () => shoot(S, heroAt(S), m, "arrow", 41, 1050, { f: "cut-fire", w: 64, dur: 0.22, kind: "px" })); });
    later(S, 0.44, () => juice(S, { shake: 6, flash: ["255,180,110", 0.16] }));
  },
  "u:qijiguang": (S, o) => {   // 척계광 · 원앙진 — 앞으로 내디뎌 X 베기, 서리 조각이 흩어진다
    const d = dirTo(S, o); pose(S, "slash", 0.36, d, o.el); sigil(S, o.el, false);
    warpHero(S, S.hero.x + d.x * 16, S.hero.y + d.y * 16, 0.08);
    later(S, 0.12, () => { const m = aimMon(S), p = m ? { x: m.x, y: m.y - 14 } : aim(S); addFx(S, { f: "cutx-light", x: p.x, y: p.y, w: 120, dur: 0.28, kind: "px" }); sparkle(S, p.x, p.y, "190,220,255", 10, 60); if (m) { m.hitT = S.t; m.hitP = 1; } juice(S, { shake: 7, freeze: 0.05 }); });
  },
  "u:goldarrow": (S, o) => {   // 황금 화살 칸비 · 황금 화살 — 금빛 화살 두 발이 한 대상에게
    const m = aimMon(S), p = m ? { x: m.x, y: m.y - 14 } : aim(S);
    pose(S, "throw", 0.42, face(S, p), o.el); sigil(S, o.el, true);
    for (let k = 0; k < 2; k += 1) later(S, 0.1 + k * 0.16, () => shoot(S, heroAt(S), m ?? p, "arrow", 64, 1150, { f: "cut-light", w: 90, dur: 0.26, kind: "px" }));
    later(S, 0.46, () => { sparkle(S, p.x, p.y, "255,220,120", 14, 70); juice(S, { shake: 6, flash: ["255,220,120", 0.2] }); });
  },
  "u:zhugeliang": (S, o) => {   // 제갈량 · 팔진도 — 발밑에 여덟 갈래 빛 고리가 퍼지고 대상에 번개가 떨어진다
    const H = S.hero; pose(S, "raise", 0.56, undefined, o.el); sigil(S, o.el, true);
    for (let i = 0; i < 8; i += 1) { const a = (i / 8) * Math.PI * 2; later(S, 0.03 * i, () => addFx(S, { f: "spark", x: H.x + Math.cos(a) * 70, y: H.y + Math.sin(a) * 40 - 10, w: 40, dur: 0.4, kind: "px" })); }
    later(S, 0.3, () => { const m = aimMon(S), p = m ? { x: m.x, y: m.y - 14 } : aim(S); lightning(S, [{ x: p.x, y: p.y - 300 }, p], "190,220,255", 4); if (m) { m.hitT = S.t; m.hitP = 1; } S.rings.push({ x: H.x, y: H.y, t0: S.t, rgb: "190,220,255", big: true }); juice(S, { shake: 7, flash: ["190,220,255", 0.22] }); });
  },
  "u:yukimura": (S, o) => {   // 사나다 유키무라 · 적진 돌파 — 붉은 기세로 내달려 불꽃 X 베기
    mountSlam(S, o, "cutx-fire", "255,120,90");
    later(S, 0.3, () => { const H = S.hero; S.rings.push({ x: H.x, y: H.y, t0: S.t, rgb: "255,120,90", big: false }); juice(S, { flash: ["255,120,90", 0.2] }); });
  },
  /* ── 탈것 고유 스킬(m:<탈것>, 2026-12-21) — 효과는 mountKit, 연출은 갈래 여섯(돌진 · 내려찍기 · 회오리 · 발톱 · 포효 · 쉼터)과 기마 사법 둘 ── */
  "m:horse": (S, o) => mountArchery(S, o, 5, "arrow", "255,214,150"),
  "m:drake": (S, o) => { mountArchery(S, o, 5, "arrow", "255,226,120"); later(S, 0.42, () => mountArchery(S, o, 5, "arrow", "255,226,120", true)); },
  "m:boar": (S, o) => mountDash(S, o, "dust", "cut-blade", "220,180,120"),
  "m:donkey": (S, o) => mountDash(S, o, "dust", "cut-earth", "200,190,170"),
  "m:ram": (S, o) => mountDash(S, o, "rock", "cut-earth", "240,190,90"),
  "m:yak": (S, o) => mountDash(S, o, "ice", "cut-ice", "170,230,255"),
  "m:unicorn": (S, o) => { mountDash(S, o, "spark", "cut-light", "255,180,240"); later(S, 0.3, () => { const H = S.hero; addFx(S, { f: "aura", x: H.x, y: H.y - 30, w: 110, dur: 0.5, kind: "px" }); sparkle(S, H.x, H.y - 40, "200,255,220", 16, 70); }); },
  "m:bear": (S, o) => mountSlam(S, o, "rockspike", "200,160,110"),
  "m:ostrich": (S, o) => mountSlam(S, o, "explosion", "190,140,255"),
  "m:goldhorse": (S, o) => { mountSlam(S, o, "explosion", "255,214,90"); later(S, 0.36, () => mountSlam(S, o, "explosion", "255,214,90")); },
  "m:panda": (S, o) => mountWhirl(S, o, "whirl-leaf", "150,240,170"),
  "m:camel": (S, o) => mountWhirl(S, o, "whirl-earth", "240,200,120"),
  "m:wolf": (S, o) => mountClaw(S, o, 3, "214,240,255"),
  "m:raptor": (S, o) => mountClaw(S, o, 4, "170,240,110"),
  "m:deer": (S, o) => mountRoar(S, o, "circ-ice", "120,200,255"),
  "m:lion": (S, o) => mountRoar(S, o, "circ-light", "255,240,170"),
  "m:capy": (S, o) => {   // 방울 쉼터(초원 야크, 2026-12-28 등불 거북에서 바뀜) — 초록 빛이 둘레를 채운다
    const H = S.hero; pose(S, "channel", 0.5, undefined, o.el); sigil(S, o.el, true);
    later(S, 0.12, () => { addFx(S, { f: "aura", x: H.x, y: H.y - 30, w: 130, dur: 0.6, kind: "px" }); S.rings.push({ x: H.x, y: H.y, t0: S.t, rgb: "140,255,160", big: true }); sparkle(S, H.x, H.y - 46, "140,255,160", 20, 90); juice(S, { flash: ["140,255,160", 0.18] }); });
    bump(S, { x: H.x, y: H.y - 20 }, 110, "255,230,150", 0.6);
  },
};
/** 기마 사법(밤색 말 · 백마) — 탄 채 옆으로 빠지며 몸을 돌려 뒤쪽 무리에 화살 부채. back = 두 번째 연사(반대로 빠진다) */
function mountArchery(S: Sim, o: CastOpt, n: number, img: string, rgb: string, back = false) {
  // 검 · 창을 든 주인공은 말 위에서 활을 쏘지 않는다 — 말을 몰아 앞줄을 꿰뚫고 벤다(2026-12-31). 지팡이는 화살 대신 마법탄
  if (!ranged(S)) { mountDash(S, o, "dust", S.weapon === "spear" ? "thin-blade" : "cutx-blade", rgb); if (S.weapon === "sword") later(S, 0.08, () => arc(S, "big-blade", dirTo(S, o), 160, 0.3)); return; }
  if (S.weapon === "staff") img = "orb";
  const H = S.hero, d = dirTo(S, o), side = back ? -1 : 1, step = unit(-d.y * side - d.x * 0.4, d.x * side - d.y * 0.4);
  pose(S, "throw", 0.42, d, o.el); if (!back) sigil(S, o.el, false);
  addFx(S, { f: "dust", x: H.x, y: H.y - 2, w: 70, dur: 0.34, kind: "px", under: true });
  warpHero(S, H.x + step.x * 70, H.y + step.y * 50, 0.18);
  const ms = nearest(S, n);
  for (let i = 0; i < n; i += 1) later(S, 0.12 + i * 0.05, () => {
    const m = ms[i % Math.max(1, ms.length)];
    const a = (i - (n - 1) / 2) * 0.12, c = Math.cos(a), sn = Math.sin(a), dd = { x: d.x * c - d.y * sn, y: d.x * sn + d.y * c };
    shoot(S, heroAt(S), m && m.dead === null ? m : laneEnd(S, dd), img, 44, 880, { f: "cut-fire", w: 64, dur: 0.2, kind: "px" });
  });
  later(S, 0.3, () => { sparkle(S, S.hero.x, S.hero.y - 40, rgb, 8, 50); juice(S, { shake: 4 }); });
}
/** 돌진 갈래 — 앞줄을 꿰뚫고 지나가며 지나온 길에 베기 */
function mountDash(S: Sim, o: CastOpt, trail: string, cut: string, rgb: string) {
  const d = dirTo(S, o), H = S.hero, from = { x: H.x, y: H.y }, len = DASH_LEN;
  pose(S, "dash", 0.26, d, o.el); sigil(S, o.el, false);
  const lane = inLaneMons(S, d, len, 40);
  warpHero(S, H.x + d.x * len, H.y + d.y * len, 0.16);
  along(from, { x: from.x + d.x * len, y: from.y + d.y * len }, 4).forEach((p, i) => later(S, 0.05 + i * 0.04, () => addFx(S, { f: trail, x: p.x, y: p.y - 6, w: 66, dur: 0.34, kind: "px", under: true })));
  later(S, 0.2, () => { lane.forEach((m) => { m.hitT = S.t; m.hitP = 1; addFx(S, { f: cut, x: m.x, y: m.y - 22, w: 90, dur: 0.24, kind: "px", rot: Math.atan2(d.y, d.x) }); spray(S, m.x, m.y - 22, d.x, d.y, rgb, 6, 220); }); juice(S, { shake: 6, freeze: 0.05 }); });
}
/** 내려찍기 갈래 — 뛰어올라 대상 옆에 떨어지며 터진다 */
function mountSlam(S: Sim, o: CastOpt, f: string, rgb: string) {
  const H = S.hero, m = aimMon(S), p = m ? { x: m.x, y: m.y } : { x: H.x + dirTo(S, o).x * 90, y: H.y + dirTo(S, o).y * 90 };
  pose(S, "leap", 0.4, dirTo(S, o), o.el); sigil(S, o.el, true);
  const r = m ? (m.rad ?? 20) + 24 : 0, d = unit(p.x - H.x, p.y - H.y);
  if (Math.hypot(p.x - H.x, p.y - H.y) > r + 6) warpHero(S, p.x - d.x * r, p.y - d.y * r, 0.26);
  later(S, 0.28, () => { addFx(S, { f, x: p.x, y: p.y - 14, w: 150, dur: 0.5, kind: "px" }); S.rings.push({ x: p.x, y: p.y, t0: S.t, rgb, big: true }); burst(S, p.x, p.y - 6, rgb, 12, 240); bump(S, { x: p.x, y: p.y - 14 }, 100, rgb, 1); juice(S, { shake: 11, punch: 0.05, freeze: 0.07 }); });
}
/** 회오리 갈래 — 제자리에서 세 번 휩쓴다 */
function mountWhirl(S: Sim, o: CastOpt, f: string, rgb: string) {
  const H = S.hero; pose(S, "spin", 0.6, undefined, o.el); sigil(S, o.el, false);
  for (let i = 0; i < 3; i += 1) later(S, 0.08 + i * 0.16, () => { addFx(S, { f, x: H.x, y: H.y - 24, w: 170, dur: 0.3, kind: "px" }); bump(S, { x: H.x, y: H.y - 20 }, 120, rgb, 0.8); juice(S, { shake: 3 }); });
}
/** 발톱 갈래 — 가까운 몸들을 번갈아 할퀸다 */
function mountClaw(S: Sim, o: CastOpt, n: number, rgb: string) {
  pose(S, "slash", 0.2 + n * 0.08, dirTo(S, o), o.el); sigil(S, o.el, false);
  const ms = nearest(S, n);
  for (let i = 0; i < n; i += 1) later(S, 0.06 + i * 0.08, () => { const m = ms[i % Math.max(1, ms.length)]; const p = m ? { x: m.x, y: m.y - 22 } : aim(S); addFx(S, { f: "claw", x: p.x, y: p.y, w: 90, dur: 0.24, kind: "px", flip: i % 2 === 1 }); if (m) { m.hitT = S.t; m.hitP = 0.9; } sparkle(S, p.x, p.y, rgb, 5, 40); juice(S, { shake: 3, freeze: 0.03 }); });
}
/** 포효 갈래 — 둘레로 퍼지는 고리 · 맞은 몸이 움찔 */
function mountRoar(S: Sim, o: CastOpt, f: string, rgb: string) {
  const H = S.hero; pose(S, "raise", 0.5, undefined, o.el); sigil(S, o.el, true);
  later(S, 0.14, () => { addFx(S, { f, x: H.x, y: H.y - 20, w: 220, dur: 0.45, kind: "px" }); S.rings.push({ x: H.x, y: H.y, t0: S.t, rgb, big: true }); S.rings.push({ x: H.x, y: H.y, t0: S.t + 0.1, rgb, big: true }); bump(S, { x: H.x, y: H.y - 20 }, 150, rgb, 0.8); juice(S, { shake: 8, flash: [rgb, 0.18] }); });
}
/** 표에 없는 스킬(새 스킬) — 원소로 */
const BY_EL: Record<string, string> = { blade: "strike", fire: "emberCut", wind: "galeChain", earth: "stoneGuard", light: "thunderLink" };

export function castSkill(S: Sim, skill: string, el: string, ctl: Omit<CastOpt, "el"> = {}) {
  const o: CastOpt = { ...ctl, el };
  // 웅크려 모은 뒤(0.09초) 솟는 순간 터뜨린다 — 몸짓은 순서표마다 pose 가 정한다
  later(S, 0.09, () => { juice(S, { shake: 3 }); sparkle(S, S.hero.x, S.hero.y - 46, "255,236,170", 8, 60); });
  if (/^[um]:/.test(skill)) specialMove(S, o);
  const run = () => (SEQ[skill] ?? SEQ[BY_EL[el] ?? "strike"])(S, o);
  // 검 · 창의 때리는 스킬은 대상 곁으로 달려든 뒤에 순서표가 돈다 — 멀리 서서 터뜨리지 않는다
  if (meleeClose(S, o)) later(S, MELEE_CLOSE_SEC + 0.01, run); else run();
  if (o.grade === "perfect") later(S, 0.1, () => perfectPop(S, heroAt(S, -40)));
}

const MELEE_CLOSE_SEC = 0.12;
/** 근접 달려들기(2026-12-31, 사용자: "근거리인데 원거리처럼 공격 스킬 써지는거 수정") — 검 · 창이 때리는 스킬(o.close)을 쓸 때 대상이 팔 닿는 거리 밖이면
 *  먼지를 차고 곁(자동 이동의 멈춤 거리)까지 몸을 날린다. 끌어서 겨눈 돌진 · 조준(o.aim)은 그 방향 몸놀림이 따로 있어 건너뛴다. 달려들었으면 true */
function meleeClose(S: Sim, o: CastOpt): boolean {
  if (!o.close || ranged(S) || (o.manual && o.aim)) return false;
  const H = S.hero, near = target(S), c = aimMon(S);
  // 무리 한가운데 몬스터가 닿는 거리 안이면 그쪽으로, 아니면 가장 가까운 대상에게
  const m = c && Math.hypot(c.x - H.x, c.y - H.y) <= MELEE_SKILL_RANGE + (c.rad ?? 20) ? c : near;
  if (!m) return false;
  const dx = m.x - H.x, dy = m.y - H.y, dist = Math.hypot(dx, dy), stop = meleeStopGap(m);
  if (dist <= stop + 14) return false;
  const u = unit(dx, dy);
  pose(S, "dash", MELEE_CLOSE_SEC + 0.04, u, o.el);
  addFx(S, { f: "step-dust", x: H.x, y: H.y - 14, w: 64, dur: 0.34, kind: "px", under: true });
  warpHero(S, m.x - u.x * stop, m.y - u.y * stop, MELEE_CLOSE_SEC);
  return true;
}

/**
 * 고유 · 탈것 스킬 몸놀림(2026-12-28) — 끌어서 쓰면 그쪽으로 몸을 날리거나(돌진: 지나간 줄의 몬스터가 맞은 몸짓) 옆으로 비켜 선다(반격: 잠깐 맞지 않는다).
 * 그다음 그 스킬 순서표가 같은 방향(o.aim)으로 나간다. 탭 · 자동은 몸을 옮기지 않는다
 */
function specialMove(S: Sim, o: CastOpt) {
  if (!o.manual || !o.aim || !o.move) return;
  const H = S.hero, d = o.aim;
  if (o.move === "dash") {
    const lane = inLaneMons(S, d, DASH_LEN + 30, 30);
    pose(S, "dash", 0.24, d, o.el);
    addFx(S, { f: "step-dust", x: H.x, y: H.y - 14, w: 64, dur: 0.34, kind: "px", under: true });
    warpHero(S, H.x + d.x * DASH_LEN, H.y + d.y * DASH_LEN, 0.18);
    lane.forEach((m, i) => later(S, 0.06 + i * 0.04, () => { m.hitT = S.t; m.hitP = 0.9; spray(S, m.x, m.y - 22, -d.y, d.x, "255,220,150", 6, 200); }));
    return;
  }
  const step = unit(-d.y * 0.85 - d.x * 0.5, d.x * 0.85 - d.y * 0.5);
  addFx(S, { f: "smoke", x: H.x, y: H.y - 6, w: 56, dur: 0.34, kind: "px", under: true });
  warpHero(S, H.x + step.x * COUNTER_STEP, H.y + step.y * COUNTER_STEP * 0.8, 0.16);
  H.iUntil = Math.max(H.iUntil ?? -9, S.t + COUNTER_IFRAME);
}

/** 조준 띠 · 돌진 길에 걸린 마릿수(판정용). dir 이 없으면 무리 쪽 */
export function laneCount(S: Sim, dir: P | null, kind: "aim" | "dash" | "counter"): number {
  const d = dir ?? dirTo(S, { el: "" });
  return kind === "dash" ? inLaneMons(S, d, DASH_LEN + 30, 30).length : inLaneMons(S, d, AIM_LEN, AIM_HALF).length;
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
    if (!S.manual) { const dx = m.x - H.x, dy = m.y - H.y, d = Math.hypot(dx, dy) || 1, step = Math.min(20, Math.max(0, d - 48)); stepHero(S, (dx / d) * step, (dy / d) * step); }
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
