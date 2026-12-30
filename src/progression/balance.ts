/** 경험치는 2026-11-10 단위 낮추기 2차(economy/units EXP_UNIT)로 예전의 1/10 — 필요 경험치도 1/10 이라 레벨 속도는 같다. 지급은 반올림해 정수로 준다 */
export const PROGRESSION_BALANCE = {
  dodge: {
    clearExpBase: 4.2,
    clearExpPerStage: 1.2,
    materialBase: 7,
    maxSkillBonus: 0.08,
  },
  beat: {
    clearExp: 2,
  },
  forge: {
    successExp: 1.2,
    successExpPerLevel: 0.2,
  },
  titans: {
    bossExpBase: 3.6,
    bossExpPerStage: 0.8,
    // 초반 경험치(2026-12-21 라이브 점검 "5분에 1레벨") — 이 층까지 대장 경험치 ×2: 1~5층 대장만 잡아도 30 → 60 으로 Lv.3(58)
    earlyExpUntil: 8,
    earlyExpMul: 2,
  },
} as const;

/**
 * 손으로 한 판의 경험치를 "그 계정 최고 사냥 층의 방치 N분 치"에 묶는다 (2026-12-18 점검 6/7) — 방치 경험치는 층 × 0.0015/초(idle.ts expPerStageSecond)라
 * 30층 방치 한 시간이 162 인데 비트 한 판은 늘 2 · 대장간 성공 1.2~4.2 · 성문 1-1 은 4 였다. 레벨이 전투력에 ×20 으로 들어가도 손으로 한 판은 숫자를 못 움직였다.
 * 비트 = 방치 10분 · 대장간 성공 = 3분 · 성문 클리어 = 15분(지금 값보다 작으면 지금 값)
 * idleMul = 그 계정의 방치 산출 배율(idle.ts idleMultiplier) — 방치 경험치에 곱해지는 값이라 "방치 N분 치"에도 곱한다.
 *   안 곱하면 키울수록 손 한 판 값이 줄었다(대장간 +15 배율 1.9 면 성문 15분 치가 8분 치 · 2026-12-30 준카소 피드백 6/7-3). 부르는 쪽이 모르면 1
 */
const IDLE_EXP_PER_STAGE_MINUTE = 0.0015 * 60;
const bestOf = (titanBestStage: number) => Math.max(1, Math.floor(titanBestStage || 1));
export function beatClearExp(titanBestStage: number, idleMul = 1): number {
  return Math.round(PROGRESSION_BALANCE.beat.clearExp + bestOf(titanBestStage) * IDLE_EXP_PER_STAGE_MINUTE * 10 * Math.max(1, idleMul));
}
export function forgeSuccessExp(nextLevel: number, titanBestStage: number, idleMul = 1): number {
  return Math.max(1, Math.round(PROGRESSION_BALANCE.forge.successExp + nextLevel * PROGRESSION_BALANCE.forge.successExpPerLevel + bestOf(titanBestStage) * IDLE_EXP_PER_STAGE_MINUTE * 3 * Math.max(1, idleMul)));
}

export function dodgeClearReward(stageIndex: number, maxCombo: number, titanBestStage = 0, idleMul = 1) {
  const stage = Math.max(0, Math.floor(stageIndex));
  return {
    exp: Math.max(Math.round(PROGRESSION_BALANCE.dodge.clearExpBase + stage * PROGRESSION_BALANCE.dodge.clearExpPerStage), Math.round(bestOf(titanBestStage) * IDLE_EXP_PER_STAGE_MINUTE * 15 * Math.max(1, idleMul))),
    materials:
      PROGRESSION_BALANCE.dodge.materialBase + stage * 2 + Math.min(8, Math.floor(maxCombo / 5)),
  };
}
