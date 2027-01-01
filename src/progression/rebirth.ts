/**
 * 환생 (마이페이지 단추 · 사냥터 자동 환생이 같이 쓴다).
 *
 * 2026-10-22 아처 키우기 7번 — "언제까지 환생하냐, 귀찮다"를 피하려고 자동 환생(설정)을 더했다.
 * 켜 두면 사냥터에서 벽 기록이 환생 조건을 채우는 순간 바로 환생하고 1층부터 다시 오른다.
 *
 * 2026-12-18 사용자: "환생을 조건 없이, 스테이지마다 다시 1-1로 돌아가되 자원을 처음 시작보다 차등 지급해 성장에 유리하게".
 * 손으로 하는 환생은 언제든 된다(벽 기록은 자동 환생이 언제 도는지만 정한다). 늘 1층부터 다시 오른다.
 * 받는 것은 이번 판에 닿은 층(사냥터 저장 bestStage — 환생이 1로 비운다)으로 정한다. 평생 최고(titanBestStage)로 주면
 * 1층에서 환생만 거듭해 매번 같은 보상을 받을 수 있었다. 보상 문턱(rebirthRewardFrom) 아래에서 환생하면 사냥터만 비우고 아무것도 받지 않으며 환생 횟수에도 넣지 않는다.
 *
 * 2026-12-18 검토: 문턱이 10층 고정이면 "10층만 찍고 환생"을 되풀이하는 게 벽까지 오르는 것보다 분당 결정이 세 배였다(10층 재도달 3~6분).
 * 그래서 문턱을 평생 최고 층의 70% 로 올리고, 열쇠 값(KEY_CRYSTALS)과 24시간 방치 2배는 벽 조건(canRebirthNow)을 채운 환생에만 준다.
 */
import type { CharacterProgress } from "./model";
import { updateCharacterProgress } from "./storage";
import { earnedBadgeIds } from "./badges";
import { openMomentOffer } from "../economy/momentOffers";
import { loadTitansSave, rebirthResetTitans } from "../titans/storage";
import { HUNTING_AREAS, huntingArea, rebirthCrystals, rebirthStartGold, type TitansSave } from "../titans/model";
import { KEY_CRYSTALS, boostedRebirthCrystals } from "./crystalTree";
import { gateContentFor, gateContentLabel, requiredDodgeStage, stageCeilingFor } from "./idle";

// 3 → 2: 밸런스 시뮬에서 15~30일이 Stage 29 정체였고 환생이 30일에야 1회 — 2개 지역이면 개척 완료(9일) 직후 열린다
export const REBIRTH_WALL_AREAS = 2;

/** 첫 환생 뒤에는 한 지역이면 된다 — 환생이 벽 기록을 비우고 다시 오르면 마지막 지역에서만 막히므로 (2026-10-01) */
export function rebirthNeedAreas(progress: Pick<CharacterProgress, "rebirthCount">): number {
  return progress.rebirthCount >= 1 ? 1 : REBIRTH_WALL_AREAS;
}

export function canRebirthNow(progress: Pick<CharacterProgress, "rebirthCount" | "wallAreas">): boolean {
  return progress.wallAreas.length >= rebirthNeedAreas(progress);
}

/**
 * 한 지역의 벽 = 그 지역 스테이지 대장에게 이만큼 연속으로 진 것 (TitansGame 대장 실패 처리).
 * 2 → 5 (2027-01-02, 60일 밸런스 점검): 결정 트리·유물이 꺼져 있던 2026-10-22엔 2연패가 적당했지만, 둘이 살아난 뒤로는
 * balance-sim 실측에서 2연패 수준(자동 환생 대기 ≈ 1~2일 몫)으로는 60일 내내 Stage 25 벽에 그대로 묶이고, 더 버틸수록
 * (10일 몫 환산 → Stage 31 · 15일 몫 → Stage 39) 실제로 층이 밀렸다 — 너무 빨리 포기하면 막 쌓인 영구 배율이 동료 레벨
 * 리셋에 묻혀 버린다. 5는 balance-sim 기본 --rebirth-wait(5)와 맞춘 값 — 그 가정으로 30일 속도 고정도 그대로 지킨다.
 */
export const WALL_BOSS_LOSSES = 5;

/**
 * 벽 조건을 풀어 쓴 것 (2026-11-03, 사용자: "벽조건은 뭔지 구체화") — 마이페이지 · 사냥터 환생 단추가 같이 쓴다.
 * areas: 지역마다 기록 여부 · 지금 있는 곳 / next: 지금 무엇을 하면 조건이 차는지 한 문장
 */
export function rebirthWallStatus(progress: Pick<CharacterProgress, "rebirthCount" | "wallAreas" | "pioneeredArea">, stage: number) {
  const need = rebirthNeedAreas(progress), have = progress.wallAreas.length, ready = have >= need;
  const here = huntingArea(Math.max(1, stage));
  const areas = HUNTING_AREAS.map((a) => ({ id: a.id, name: a.name, done: progress.wallAreas.includes(a.id), here: a.id === here.id }));
  const later = HUNTING_AREAS.find((a) => a.stageFrom > here.stageTo && !progress.wallAreas.includes(a.id));
  // 다음 지역이 아직 안 열렸으면(개척도) 올라가라는 말 대신 여는 길을 — 1장 대장을 못 깬 계정에 "다음 지역까지 올라가"가 나와 길을 잃었다(2026-12-18 점검 6/7)
  const gate = requiredDodgeStage(progress.pioneeredArea);
  const gateKind = gateContentFor(progress.pioneeredArea);
  const gateLabel = gateContentLabel(gateKind);
  const locked = !!later && gate !== null && later.stageFrom > stageCeilingFor(progress.pioneeredArea);
  const next = ready
    ? "조건을 채웠습니다. 지금 환생할 수 있습니다"
    : !progress.wallAreas.includes(here.id)
      ? `지금 ${here.name}(Stage ${Math.max(1, stage)})에서 대장에게 ${WALL_BOSS_LOSSES}번 연속 지면 벽 ${have + 1}/${need}`
      : locked && later
        ? gateKind === "herd"
          ? `${here.name} 기록 완료. 지역 대장을 넘고 ${gateLabel}에서 양을 모아 다음 지역(${later.name})을 여세요`
          : `${here.name} 기록 완료. 지역 대장을 넘고 ${gateLabel}에서 이겨 다음 지역(${later.name})을 여세요`
        : later
        ? `${here.name} 기록 완료. ${later.name}(Stage ${later.stageFrom}~) 대장에게 ${WALL_BOSS_LOSSES}번 연속 지면 됩니다`
        : `${here.name} 기록 완료. 기록 안 한 지역에서 대장에게 ${WALL_BOSS_LOSSES}번 연속 지면 됩니다`;
  // 사냥터 요약용 짧은 문구 (2026-11-04, 사용자: "환생 팝업 글자 축약 짧게")
  const nextShort = ready
    ? "조건 완료 — 환생할 수 있어요"
    : !progress.wallAreas.includes(here.id)
      ? `${here.name} 대장 ${WALL_BOSS_LOSSES}연패 → ${have + 1}/${need}`
      : locked
        ? `먼저 ${gateLabel} ${gateKind === "herd" ? "완주" : "우승"} → ${later?.name ?? "다음 지역"} 열기`
        : later
        ? `다음: ${later.name}(${later.stageFrom}층~) 대장 ${WALL_BOSS_LOSSES}연패`
        : `다른 지역 대장 ${WALL_BOSS_LOSSES}연패`;
  return {
    need, have, ready, areas, next, nextShort,
    ruleShort: `대장 ${WALL_BOSS_LOSSES}연패한 지역 ${need}곳`,
    rule: `대장에게 ${WALL_BOSS_LOSSES}번 연속 지면 그 지역이 벽으로 기록됩니다. 첫 기록마다 보석 +3.`,
    needText: need > 1 ? `서로 다른 지역 ${need}곳` : "지역 1곳",
  };
}

/** 이번 판에 이 층까지 닿아야 환생 보상이 붙는다 — 그 아래 환생은 사냥터만 비운다 */
export const REBIRTH_REWARD_FROM = 10;
/** 평생 최고 층의 이만큼은 다시 올라야 보상이 붙는다 */
export const REBIRTH_REWARD_SHARE = 0.7;
export function rebirthRewardFrom(lifetimeBest: number): number {
  return Math.max(REBIRTH_REWARD_FROM, Math.floor(lifetimeBest * REBIRTH_REWARD_SHARE));
}

/** 환생 강화석 — 닿은 층에 비례 (층 40 ≈ 대장간 던전 세 판) */
export function rebirthStones(runBest: number): number {
  return Math.floor(runBest * 3);
}

/**
 * 환생하면 받는 것 — 마이페이지 · 사냥터 미리 보기와 performRebirth 가 같은 값을 쓴다. runBest = 이번 판에 닿은 층.
 * 결정 = 층 식 × 비버 왕관 유물(+ 벽 조건을 채웠으면 열쇠 값 KEY_CRYSTALS) · 출발 골드 = 층 식 · 강화석 = 층 × 3. 시작은 늘 1층.
 * rewardFrom = 이번 문턱, walled = 벽 조건을 채웠나(열쇠 값 · 방치 2배).
 */
export type RebirthGains = { rewarded: boolean; walled: boolean; rewardFrom: number; runBest: number; crystals: number; startGold: number; stones: number; startStage: number };
export function rebirthGains(progress: Pick<CharacterProgress, "crystalTree" | "relics" | "titanBestStage" | "rebirthCount" | "wallAreas">, runBest: number): RebirthGains {
  const s = Math.max(1, Math.floor(runBest)), rewardFrom = rebirthRewardFrom(progress.titanBestStage), walled = canRebirthNow(progress);
  if (s < rewardFrom) return { rewarded: false, walled, rewardFrom, runBest: s, crystals: 0, startGold: 0, stones: 0, startStage: 1 };
  const crystals = boostedRebirthCrystals(rebirthCrystals(s), progress) + (walled ? KEY_CRYSTALS : 0);
  return { rewarded: true, walled, rewardFrom, runBest: s, crystals, startGold: rebirthStartGold(s), stones: rebirthStones(s), startStage: 1 };
}

/** 사냥터를 1층으로 초기화하고 이번 판에 닿은 층만큼 받는다. 조건은 없다 — 자동 환생만 벽 기록(canRebirthNow)을 본다 */
export async function performRebirth(userHash: string, progress: CharacterProgress, runBest?: number): Promise<{ next: CharacterProgress; titans: TitansSave } & RebirthGains> {
  const gains = rebirthGains(progress, Math.max(runBest ?? 1, (await loadTitansSave(userHash)).bestStage));
  const titans = await rebirthResetTitans(userHash, gains.startGold, 1);
  const next = await updateCharacterProgress(userHash, (current) => {
    const base = {
      ...current,
      // 벽 기록은 소모 — 다음 자동 환생도 다시 벽을 봐야 한다
      wallAreas: [],
      // 동료 레벨이 리셋되므로 편성·파견도 비운다 (partyCap 하한과 펫은 보존)
      partyIds: [],
      expeditions: [],
    };
    // 보상 없는 환생은 횟수에 넣지 않는다 — 3층에서 두 번 눌러 "환생 1회" 해금(폭풍 닌자 · 일지 · 배지 · 환생 세트)을 여는 길을 막는다
    if (!gains.rewarded) return base;
    // retention-4: 환생 직후 축하 제안(환생 세트) — 같은 갱신에서 열어 lost update 방지. 보상 없는 환생엔 열지 않는다
    return openMomentOffer({
      ...base,
      rebirthCount: current.rebirthCount + 1,
      claimedBadges: [...new Set([...current.claimedBadges, ...earnedBadgeIds(current), "rebirth-one"])],
      // 결정 = 층 결정 + 열쇠 값(예전 진화 포인트, 2026-11-16 합침)
      inheritanceCrystals: current.inheritanceCrystals + gains.crystals,
      enhancementMaterials: current.enhancementMaterials + gains.stones,
      // 복귀 버프: 24시간 방치 산출 2배 (P1 따라잡기와 함께 재등반을 가속)
      idleBoostUntil: gains.walled ? Date.now() + 24 * 3600 * 1000 : current.idleBoostUntil,
    }, "rebirth");
  });
  return { next, titans, ...gains };
}
