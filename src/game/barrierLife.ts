import type { GameWorld } from "./types";

/**
 * 방어막 = 유일한 생명 (2026-10-02, 사용자: "HP 아이콘이 너무 많음 — 방어막 기준으로만"). 별점·보상·견갑 드롭이 예전 "남은 HP"를 보던 자리는
 * 이제 방어막을 얼마나 지켰는가를 본다. 0~1
 */
export function barrierRatio(world: Pick<GameWorld, "barrierHp" | "barrierMaxHp">): number {
  return world.barrierMaxHp > 0 ? Math.max(0, Math.min(1, world.barrierHp / world.barrierMaxHp)) : 0;
}

/** 별점 — ★ 클리어 · ★★ 방어막 50% 이상 지킴 · ★★★ 방어막 90% 이상 + 콤보 10 */
export function starsForClear(world: Pick<GameWorld, "barrierHp" | "barrierMaxHp" | "maxCombo">): number {
  const r = barrierRatio(world);
  if (r >= 0.9 && world.maxCombo >= 10) return 3;
  return r >= 0.5 ? 2 : 1;
}

/**
 * 같은 층 연속 실패 보정 (2026-12-11, docs/LEVEL_DESIGN_TEST_2026-12-03 "고친다면" 4번) — 덜 자란 사람은 10층부터 갑자기 0/5 로 막혔다.
 * 같은 층을 GATE_ASSIST_AFTER 번 연달아 지면 다음 판부터 방어막 최대치 +GATE_ASSIST_BONUS · 그 판 피해 +GATE_ASSIST_DAMAGE. 그 층을 깨거나 다른 층을 하면 센 수가 0.
 * 방어막만 두껍게 하면 덜 자란 계정은 쌓이는 몬스터에 결국 깎여 거의 그대로였다(dodge-sim 덜 자람 −8: 방어막 +60% 도 10층 1/5).
 * 피해 +10% 를 함께 주면 10 · 15층 0 → 3/5, 35 · 50층 0 → 1/5 — 막히던 자리가 완만해지고, 지지 않는 사람은 그대로다(GATE_ASSIST · GATE_DMG 로 잰다).
 * 저장은 기기 하나(localStorage) — 보상 · 진행 저장에 들어가지 않는 도움이라 잃어도 손해가 없다.
 */
export const GATE_ASSIST_AFTER = 3;
export const GATE_ASSIST_BONUS = 0.25;
export const GATE_ASSIST_DAMAGE = 0.1;
const GATE_FAILS_KEY = "dodgebullets:gate-fails:v1";
type GateFails = { stage: number; fails: number };
function readGateFails(): GateFails {
  try {
    const v = JSON.parse(localStorage.getItem(GATE_FAILS_KEY) ?? "null") as Partial<GateFails> | null;
    return { stage: Number.isInteger(v?.stage) ? (v?.stage as number) : -1, fails: Math.max(0, Math.floor(Number(v?.fails) || 0)) };
  } catch { return { stage: -1, fails: 0 }; }
}
/** 이 층(0부터)의 방어막 덤 — 0 이거나 GATE_ASSIST_BONUS */
export function gateAssistFor(stageIndex: number): number {
  const g = readGateFails();
  return g.stage === stageIndex && g.fails >= GATE_ASSIST_AFTER ? GATE_ASSIST_BONUS : 0;
}
/** 판이 끝났을 때 — 지면 같은 층 수 +1(다른 층이면 1부터), 깨면 0 */
export function recordGateResult(stageIndex: number, cleared: boolean): void {
  const g = readGateFails();
  const next: GateFails = cleared ? { stage: stageIndex, fails: 0 } : { stage: stageIndex, fails: g.stage === stageIndex ? g.fails + 1 : 1 };
  try { localStorage.setItem(GATE_FAILS_KEY, JSON.stringify(next)); } catch { /* 저장 막힘 — 보정 없이 그대로 */ }
}
