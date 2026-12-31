/**
 * 적장 카라부란 결전 (2026-12-30, 사용자: "카라부란이 싸움에 한 번도 안 나온다 — 빈 24층에 보스전 · 부모님 구출 장면, 구출 뒤 천탑으로 잇는 한 줄").
 *
 * 24층(텡그리 하늘 첫 층, 사다리 "카라부란 결전")이 아직 못 깬 도전 층이면 그 층 대장이 카라부란이다. 깬 뒤 파밍하면 원래 대장으로 돌아간다(달아났으니까).
 * 24층을 처음 깨면(또는 이미 깬 옛 저장이면 다음 접속 때 한 번) 구출 이야기(KaraburanRescue)가 뜬다. 본 표시는 claimedRewards 의 KARABURAN_SEEN.
 * 그림 = 나노바나나 3(위에서 보는 사냥터 시트 topdown/m-karaburan.png · 옆 보기 titans/generated/monsters/karaburan.png · 이야기 ui/story/rescue-*.webp).
 */
import { ladderStep } from "../progression/ladder";

export const KARABURAN_STAGE = ladderStep("karaburan").stage;
export const KARABURAN_FACE = { art: "karaburan", name: "적장 카라부란" } as const;
/** claimedRewards 에 남기는 표시 — 구출 이야기를 봤고 보상을 받았다 */
export const KARABURAN_SEEN = "story:karaburan-rescue";
/** 구출 이야기를 닫을 때 한 번 주는 보석 */
export const KARABURAN_GEMS = 50;

/** 도달 층(못 깬 첫 층) — 사냥터가 바뀔 때마다 TitansGame 이 알려 준다. 대장 그림을 고르는 곳(bestiary.huntBossVariant)이 진행도를 모르기 때문 */
let reached = 0;
export function setKaraburanReached(stage: number): void { reached = Math.floor(stage) || 0; }

/** 이 층 대장이 카라부란인가 — 24층이 아직 도전 층일 때만 */
export function isKaraburanStage(stage: number): boolean {
  return Math.floor(stage) === KARABURAN_STAGE && reached > 0 && reached <= KARABURAN_STAGE;
}

/** 구출 이야기를 띄울 때인가 — 24층을 깼고 아직 안 봤다.
 * 자동 브라우저(navigator.webdriver — 검사 스크립트)는 건너뛴다: 25층 넘게 심은 옛 시드가 사냥터를 덮어 검사 20여 개가 통째로 깨졌다(2026-12-31).
 * 로고 스플래시(StudioSplash)와 같은 규칙 · ?story=1 로 강제 확인 */
export function karaburanRescueDue(titanBestStage: number, claimed: readonly string[]): boolean {
  return titanBestStage > KARABURAN_STAGE && !claimed.includes(KARABURAN_SEEN) && storyAllowed();
}
function storyAllowed(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined" || !navigator.webdriver) return true;
  return new URLSearchParams(window.location.search).get("story") === "1";
}
