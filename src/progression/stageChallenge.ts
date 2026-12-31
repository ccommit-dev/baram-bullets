/**
 * 손으로 깨는 새 층 (2026-12-30, 사용자: "자동사냥은 있지만 궁수의전설처럼 스테이지별로 깨서 컨트롤에 집중할 수 있게")
 *
 * 한 번도 못 깬 층(도달한 가장 높은 층)은 "도전"이다. 도전은 손으로 한다: 자동 걸음 · 자동 구르기가 꺼지고, 일반 몬스터의 덤빔 · 탄도
 * 원정대 체력을 깎는다(평소엔 숫자만). 체력이 다하거나 대장 시간이 끝나면 도전 실패 → 바로 아래 깬 층으로 돌아가 자동 사냥.
 * 깬 층은 자동 사냥이 돈다. 자동 사냥은 깬 층 끝까지만 올라가고, 그 층을 되풀이해 골드를 모은다(파밍).
 * 방치(오프라인) 따라잡기도 깬 층까지만 올린다.
 *
 * "도달"은 사냥터 저장 bestStage · 진행도 titanBestStage 와 같은 뜻이다 — 대장을 잡은 층 + 1. 그래서 도달 층 아래가 깬 층이다.
 * 환생은 이번 판 bestStage 만 비우고 titanBestStage 는 남으니, 환생 뒤에도 예전에 깬 층은 자동으로 올라간다.
 * 위에서 보기 사냥터에서만 쓴다(옆 보기는 개발 서버 전용이고 스틱이 없다).
 */

/**
 * 도전 규칙 스위치 — 끄면 예전처럼 자동 사냥이 층을 끝없이 올린다.
 * 2026-12-31 끔(사용자: "스테이지 어려움 일반 출동 도전은 삭제하고 그냥 자동 사냥으로 진행하게") — 목장의 출동 · 도전 · 난이도 단추와 스테이지 창을 걷고,
 * 사냥터의 도전 단추 · 도전 퀘스트(titans/stageNpcs)도 이 스위치를 따라 숨는다. 새 계정도 1층 도전 없이 자동 사냥으로 시작한다. 다시 켜면 그 단추들을 되살려야 한다
 */
export const STAGE_CHALLENGE_ON = false;
/** 도전 중 일반 몬스터 한 번 덤빔 · 원거리 탄 한 발이 깎는 원정대 체력(0~1). 대장 공격은 원래 식(bossPressure) 그대로 */
export const CHALLENGE_MOB_HIT = 0.05;
export const CHALLENGE_SHOT_HIT = 0.07;
/**
 * 방 전투를 여는 도전 층(2026-12-30 라이브 점검 18번, 규칙은 titans/topdown/sim ROOM_RULE) — 멈추면 쏘고, 움직이면 탄막을 피한다.
 * 시험판은 한 층: 새 계정이 켜자마자 처음 만나는 도전 층(1층, 아래 resumeStageFor). 깬 층은 예전처럼 자동 사냥으로 돈다
 */
export const ROOM_STAGES: readonly number[] = [1];
export function isRoomStage(stage: number): boolean { return ROOM_STAGES.includes(Math.floor(stage)); }
/**
 * 도전 제한 시간(초, 2026-12-31 사용자: "스테이지 창을 하나둬서 시간제한도 두고 스테이지마다 깨게") — 도전 층의 일반 몬스터(10마리)를 이 안에 다 잡아야 대장이 나온다.
 * 대장은 원래 대장 시간(BOSS_TIME_SEC, 30초)을 따로 쓴다. 다 쓰면 도전 실패(체력이 다한 것과 같다) → 바로 아래 깬 층에서 자동 사냥.
 * 창이 떠 있거나 탭이 숨으면 사냥 틱과 같이 멈춘다(배속도 대장 시간처럼 같이 받는다)
 * 3분: 손을 안 대면 STAGE 11 자동 사냥이 몬스터 한 마리에 사냥 틱 13초쯤(10마리 130초) 걸려 처음 정한 90초는 깰 수 없었다 — 그 위에 여유를 둔다
 */
export const CHALLENGE_TIME_SEC = 180;
/** 남은 초 → "1:05" */
export function clockText(sec: number): string { const s = Math.max(0, Math.ceil(sec)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; }
/** 도전을 깬 뒤 결과 카드가 떠 있는 시간(ms) — 아무것도 안 누르면 깬 층에서 자동 사냥을 이어 간다 */
export const CHALLENGE_CARD_MS = 7000;

/** 도달 층 — 사냥터 저장 bestStage 와 진행도 titanBestStage 중 큰 값 */
export function reachedStage(bestStage: number, titanBestStage: number): number {
  return Math.max(1, Math.floor(bestStage) || 1, Math.floor(titanBestStage) || 1);
}
/** 지금 도전할 층 = 도달 층 */
export function challengeStage(reached: number): number { return Math.max(1, Math.floor(reached)); }
/** 자동 사냥이 머무는 층 = 깬 층 가운데 가장 높은 층(도달 층 − 1). 아직 아무 층도 못 깼으면 1 */
export function farmStage(reached: number): number { return Math.max(1, Math.floor(reached) - 1); }
/** 이 층이 아직 못 깬 새 층인가 */
export function isFrontier(stage: number, reached: number): boolean { return Math.floor(stage) >= Math.floor(reached); }
/** 자동 사냥이 이 층 대장을 잡고 다음 층으로 넘어가도 되나 — 다음 층도 이미 깬 층일 때만 */
export function autoMayAdvance(stage: number, reached: number): boolean { return !STAGE_CHALLENGE_ON || Math.floor(stage) + 1 < Math.floor(reached); }
/** 방치 따라잡기가 올려 줄 수 있는 가장 높은 층 */
export function idleStageCap(reached: number): number { return STAGE_CHALLENGE_ON ? farmStage(reached) : Number.MAX_SAFE_INTEGER; }
/**
 * 부팅 때 이어 갈 층 — 저장이 못 깬 층에 서 있으면 깬 층(파밍)으로 내린다. 아무 층도 못 깬 새 계정(도달 1)만 1층 도전으로 시작한다.
 * 반환: 이어 갈 층 · 바로 도전으로 시작하나
 */
export function resumeStageFor(stage: number, reached: number): { stage: number; challenge: boolean } {
  const s = Math.max(1, Math.floor(stage));
  if (!STAGE_CHALLENGE_ON || !isFrontier(s, reached)) return { stage: s, challenge: false };
  if (Math.floor(reached) <= 1) return { stage: 1, challenge: true };
  return { stage: farmStage(reached), challenge: false };
}
