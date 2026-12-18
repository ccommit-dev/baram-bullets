/**
 * 사냥터가 기다려야 하나 — 화면 위에 전면 창(role="dialog" aria-modal="true")이 떠 있다.
 * 2026-12-17 리뷰: 귀환 정산 · 진행법 같은 창 뒤에서 전투 · 보스 시간 · 퀘스트 골드가 계속 돌아 창을 닫으면 층이 2~6칸 지나 있었다.
 * 창마다 상태를 TitansGame 으로 끌어오지 않고 화면에 보이는 창으로 판단한다 — App 쪽 창(출석 · 이벤트 · 성벽 안내)도 같이 잡힌다.
 * 전장 위 작은 카드(순간 제안 .moment-offer)는 aria-modal 이 없어 멈추지 않는다
 */
export function huntBlocked(): boolean {
  if (typeof document === "undefined") return false;
  for (const el of document.querySelectorAll('[aria-modal="true"]')) if (el.getClientRects().length > 0) return true;
  return false;
}
