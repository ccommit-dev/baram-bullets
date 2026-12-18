/**
 * 사냥터 주목 요소 예산 (2026-12-18 리뷰 7번: "'다음 스킬 학습 가능' 배너, 우편함 타이머, 빨간 점, 구르기 배지 등 4개 이상이 계속 시선을 끈다").
 * 사냥터 화면에 동시에 보이는 알림을 우선순위대로 max 개만 남기고 나머지에 data-quiet 를 단다 — 숨기는 모양은 ui/focusPass.css.
 * 우선순위: 알림 줄 배너(위에서부터) → 우편함 개수 · 긴급 타이머 → 빨간 점(아이콘 줄 · 하단 메뉴, 화면 순서) → 구르기 남은 칸 딱지.
 * 알림마다 상태를 끌어오지 않고 화면에 보이는 것으로 고른다(titans/huntPause 와 같은 방식). 숨김은 visibility 라 자리 · 판단이 흔들리지 않는다
 */
import { useEffect } from "react";

const visible = (e: Element) => e.getClientRects().length > 0 && getComputedStyle(e).display !== "none";

export function useAttentionBudget(on: boolean, max = 2): void {
  useEffect(() => {
    if (!on) return;
    const pick = () => {
      const marked = [...document.querySelectorAll("[data-quiet]")];
      const layer = document.querySelector(".titans-layer:not(.is-management-page)");
      const cands: Element[] = layer ? [
        ...layer.querySelectorAll(".battle-alert-stack > *"),
        ...layer.querySelectorAll(".inbox-btn:has(> b, > .inbox-urgent)"),
        ...layer.querySelectorAll(".tab-dot"),
        ...[...layer.querySelectorAll<HTMLElement>(".td-roll")].filter((e) => (e.dataset.stock ?? "0") !== "0"),
      ].filter(visible) : [];
      const keep = new Set(cands.slice(0, max));
      for (const e of cands) if (keep.has(e)) e.removeAttribute("data-quiet"); else e.setAttribute("data-quiet", "");
      for (const e of marked) if (!cands.includes(e)) e.removeAttribute("data-quiet");
    };
    pick();
    const t = window.setInterval(pick, 700);
    return () => { window.clearInterval(t); for (const e of document.querySelectorAll("[data-quiet]")) e.removeAttribute("data-quiet"); };
  }, [on, max]);
}
