/**
 * 해금 계단 (2026-11-13, 사용자 목표 "해금 계단 늘리기 — 한 번에 새 시스템 하나만") — **사냥터가 중심 루프**다.
 * 사냥터 최고 층(CharacterProgress.titanBestStage — 환생해도 줄지 않는다)이 오를 때마다 시스템이 **하나씩** 열린다.
 * 모든 진입점(아래 메뉴 · 성장 탭 · 모험 카드 · 이벤트 · 알림)이 이 표 하나를 읽는다 — 표에 없는 진입점은 새어 나간다(verify-ladder 가 잰다).
 * 각 칸의 gives 는 "사냥터에 무엇을 더해 주나" — 모험 카드 · 열림 안내 · 다음 목표 한 줄이 같은 문구를 쓴다(중심 루프 연결, 목표 1번).
 * 테스트 모드(qaUnlockOpen)는 전부 연다. 저장값은 바꾸지 않는다 — 읽을 때만 판정한다.
 * 예전 온보딩(onboarding.ts 의 4단계: 성문 방어 · 대장간 · 비트 · 이벤트)은 그대로 두고 이 계단과 **둘 다** 만족해야 열린다(대장간은 첫 지역 개척이 여전히 필요).
 */
import { qaUnlockOpen } from "./qaUnlock";
import { ALLIES_ON } from "./contentCut";
import { BEAT_ON } from "../beat/beatOn";

export type LadderId =
  | "quest" | "allies" | "skills" | "dodge" | "urgent" | "promotion" | "beat" | "forge"
  | "relic" | "events" | "rift" | "tower" | "expedition" | "karaburan";

export type LadderStep = {
  id: LadderId;
  /** 사냥터 최고 층이 이 값 이상이면 열린다 */
  stage: number;
  /** 화면에 쓰는 이름 */
  name: string;
  /** 사냥터에 더해 주는 것 — "얻는 것: …" */
  gives: string;
};

/** 위에서 아래로 한 칸씩 — 같은 층에 둘이 열리지 않는다(verify-ladder) */
const LADDER_ALL: readonly LadderStep[] = [
  // 2026-12-22 사용자 "성문방어 해금이 너무 김 1-2정도로 수정 상점 오픈 · 1-10 깨는 과정이 재밌어야" — 퀘스트(화면 안내)는 처음부터, 수비전 2층 · 상점 3층.
  // 동료(빠진 칸)가 쥐고 있던 3층을 상점에 주고 동료는 5층으로 민다(같은 층에 둘이 열리지 않는다)
  { id: "quest", stage: 1, name: "일하기", gives: "시간마다 골드" },
  { id: "dodge", stage: 2, name: "초원 수비전", gives: "강화석 · 은화 · 매일 출석" },
  // 2026-12-28 봇 피드백("STAGE 2 진입이 보상으로 느껴지지 않는다 · 스킬 AUTO 는 처음부터 있는데 스킬 탭만 4층") — 사용자 고름: 스킬 4 → 3층 · 상점 3 → 4층(수비전 2층 · 한 층에 하나는 그대로)
  { id: "skills", stage: 3, name: "스킬", gives: "사냥터 스킬 · 대장 처치" },
  { id: "events", stage: 4, name: "이벤트 · 상점", gives: "이벤트 보상 · 보석" },
  // 2026-12-30 사용자 "5층이 비어 있다" — 동료는 빠진 칸(ladderCut)이라 5층에 아무것도 안 열렸다. 긴급 의뢰를 6 → 5층으로 당기고 동료(빠진 칸)를 6층으로 민다(칸 수는 그대로)
  { id: "urgent", stage: 5, name: "긴급 의뢰", gives: "현상범 처치 골드 · 강화석" },
  { id: "allies", stage: 6, name: "동료", gives: "함께 싸우는 동료 · 사냥 속도" },
  { id: "promotion", stage: 7, name: "승급전", gives: "주인공 공격력 영구 상승" },
  // 따로 들어가는 화면(비트 · 대장간 · 유물 · 균열 · 성벽 · 파견)은 하루 하나꼴로(2026-11-16 정리, 탕탕에이스 기준 "곁가지는 늦게"):
  // balance-sim 균형형 1일 5층 · 2일 10 · 3일 11 · 4일 15 · 5일 16 · 6일 19 · 7일 21 · 10일 24 — 예전엔 2일차에 넷(이벤트 · 의뢰 · 승급전 · 비트)이 한꺼번에 열렸다.
  // 긴급 의뢰 · 승급전은 사냥터 전장 안의 싸움이라 그대로 둔다
  { id: "beat", stage: 11, name: "비트 수련", gives: "SP(스킬 포인트) · 은화" },
  // 비트(11)를 뺀 뒤 3일차(11층)에 열리는 게 없었다 — 대장간 14→11 · 유물 16→15 · 균열 18→16 · 천탑 21→19 로 당겨 3~6일차에 하루 하나씩(2026-12-21 점검 6/7-1).
  // 7~10일차(20~24층)는 스킬 칸 Lv2(progression/idle, 층마다 한 칸) 가 받는다 — 2026-12-22 봇 피드백
  { id: "forge", stage: 8, name: "대장간", gives: "은화로 무기 강화(사냥터 공격력)" },
  { id: "relic", stage: 9, name: "유물", gives: "사냥터 능력치 영구 상승" },
  { id: "rift", stage: 12, name: "균열", gives: "방치 보상 즉시 정산" },
  { id: "tower", stage: 15, name: "끝없는 천탑", gives: ALLIES_ON ? "동료 조각 · 방치 배율" : "방치 배율" },
  // 2026-12-30 사용자: 카라부란이 싸움에 한 번도 안 나온다 — 빈 24층(파견은 빠진 칸)에 카라부란 결전 · 부모님 구출(titans/karaburan.ts). 파견은 25층으로 민다
  { id: "karaburan", stage: 24, name: "카라부란 결전", gives: "부모님 구출 · 이야기 마무리" },
  { id: "expedition", stage: 25, name: "파견", gives: "자는 동안 강화석 · 조각" },
];

/** 열리는 계단 — 비트 수련은 콘텐츠에서 뺐다(2026-12-18, beat/rpg BEAT_ON). 정의는 BY_ID 에 남겨 ladderStep("beat") 은 그대로 읽힌다 */
export const LADDER: readonly LadderStep[] = LADDER_ALL.filter((s) => BEAT_ON || s.id !== "beat");

const BY_ID = new Map(LADDER_ALL.map((s) => [s.id, s]));

export function ladderStep(id: LadderId): LadderStep {
  return BY_ID.get(id) as LadderStep;
}

/** 열렸나 — 테스트 모드는 전부 열림 */
export function ladderOpen(id: LadderId, huntBest: number): boolean {
  if (id === "beat" && !BEAT_ON) return false;
  return qaUnlockOpen() || huntBest >= ladderStep(id).stage;
}

/** 지금 열린 칸 수(0~LADDER.length) — 테스트 모드와 무관한 실제 진행 */
export function ladderCount(huntBest: number): number {
  return LADDER.filter((s) => huntBest >= s.stage).length;
}

/** 빠진 칸 (2026-12-17, progression/contentCut) — 동료 · 파견은 열림 안내 · 다음 목표에 나오지 않는다. 칸 수(ladderSeen)는 그대로 센다 */
export function ladderCut(id: LadderId): boolean {
  return !ALLIES_ON && (id === "allies" || id === "expedition");
}

/** 다음에 열릴 칸 — 다 열렸으면 null */
export function nextLadder(huntBest: number): LadderStep | null {
  return LADDER.find((s) => huntBest < s.stage && !ladderCut(s.id)) ?? null;
}

/** 사냥터 안내 띠용 짧은 한 줄 (2026-12-28 UI/ICON 피드백: 긴 안내가 네 줄로 고유 · 구르기 칸 옆까지 올라왔다) — 얻는 것은 캠프 카드(ladderLockHint)에 남는다 */
export function ladderLockLine(id: LadderId): string {
  const s = ladderStep(id);
  return id === "forge" ? `STAGE ${s.stage} · 첫 지역 개척 뒤 ${s.name} 열림` : `STAGE ${s.stage}에서 ${s.name} 열림`;
}

/** 잠긴 진입점을 눌렀을 때 — "무엇을 하면 열리는지" 한 줄 */
export function ladderLockHint(id: LadderId): string {
  const s = ladderStep(id);
  // 대장간은 첫 지역 개척(onboarding)도 있어야 열린다 — 층만 말하면 11층에 와도 안 열려 헷갈린다
  return `사냥터 STAGE ${s.stage}에서 ${s.name} 열림${id === "forge" ? "(나담 활쏘기로 첫 지역 개척도 필요)" : ""}. 얻는 것: ${s.gives}`;
}
