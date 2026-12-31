/**
 * 사냥터가 기다려야 하나 — 화면 위에 전면 창(role="dialog" aria-modal="true")이나 전장을 덮는 패널([data-hunt-pause])이 떠 있다.
 * 2026-12-17 리뷰: 귀환 정산 · 진행법 같은 창 뒤에서 전투 · 보스 시간 · 퀘스트 골드가 계속 돌아 창을 닫으면 층이 2~6칸 지나 있었다.
 * 2026-12-18 리뷰: 장비 · 캐릭터 같은 패널(화면 82%)을 열고 12초 읽는 동안에도 STAGE 4/10 → 6/10 으로 흘렀다 — 패널도 같이 멈춘다.
 * 창마다 상태를 TitansGame 으로 끌어오지 않고 화면에 보이는 창으로 판단한다 — App 쪽 창(출석 · 이벤트 · 성벽 안내)도 같이 잡힌다.
 * 전장 위 작은 카드(순간 제안 .moment-offer)는 aria-modal 이 없어 멈추지 않는다.
 * 퀘스트 서랍 · 알림 · 돌발 퀘스트 · 긴급 의뢰(data-hunt-live)는 전투를 멈추지 않는다.
 * 목장(hub) 판도 data-hunt-live — 목장에서 실시간 사냥 창(herd/CampHuntLive)으로 사냥을 지켜본다(2026-12-31).
 */
const hasBox = (el: Element): boolean => el.getClientRects().length > 0 || [...el.children].some((c) => c.getClientRects().length > 0);

export function huntBlocked(): boolean {
  if (typeof document === "undefined") return false;
  for (const el of document.querySelectorAll('[aria-modal="true"], [data-hunt-pause]')) {
    if (!el.hasAttribute("data-hunt-live") && hasBox(el)) return true;
  }
  return false;
}

/** 전투를 계속하는 창(알림 · 돌발 퀘스트 · 긴급 의뢰)도 다른 자동 팝업과 겹치지 않게 별도로 센다.
 *  skipHome — 목장(data-home)은 들어올 때 창(귀환 정산)을 띄워도 되는 집 화면이라 빼고 본다. */
export function screenOccupied(skipHome = false): boolean {
  if (typeof document === "undefined") return false;
  for (const el of document.querySelectorAll('[aria-modal="true"], [data-hunt-pause], [role="dialog"][data-hunt-live]')) {
    if (skipHome && el.hasAttribute("data-home")) continue;
    if (hasBox(el)) return true;
  }
  return false;
}

/**
 * 들어올 때 뜨는 창(귀환 정산 · 출석 …)을 한 번에 하나씩 — 처음 firstDelayMs 동안은 전투 화면을 먼저 보이고,
 * 그 뒤엔 다른 창이 없는 상태가 0.6초 이어질 때 연다.
 */
const queue: { at: number; open: () => void }[] = [];
let timer = 0, freeSince = 0;
function pump(): void {
  timer = 0;
  if (!queue.length) return;
  const now = Date.now();
  if (screenOccupied(true)) freeSince = 0;
  else if (!freeSince) freeSince = now;
  const head = queue[0];
  if (now >= head.at && freeSince && now - freeSince >= 600) { queue.shift(); freeSince = 0; head.open(); }
  if (queue.length) timer = window.setTimeout(pump, 200);
}
export function whenScreenFree(open: () => void, firstDelayMs = 1200): () => void {
  const item = { at: Date.now() + firstDelayMs, open };
  queue.push(item);
  if (!timer) timer = window.setTimeout(pump, 200);
  return () => { const i = queue.indexOf(item); if (i >= 0) queue.splice(i, 1); };
}
