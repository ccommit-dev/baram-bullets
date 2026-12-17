// 사냥터 보기 — 위에서(탑뷰 난전) / 옆에서(예전 대열) (2026-12-11)
//   위에서 보기는 도트 스킨 팩(retro)의 탑뷰 시트(public/skinpacks/retro/topdown, scripts/retro/topdown-sprites.mjs)가 있을 때만.
//   기본은 위에서. 개발 서버의 자동 브라우저(navigator.webdriver — puppeteer · playwright 검사)만 옆에서가 기본이라 예전 대열 검사가 그대로 돈다.
//   공개 사이트 · 앱은 자동 브라우저에도 이용자와 같은 화면을 준다 — 매일 도는 자동 플레이 평가가 아무도 안 보는 옆 보기를 채점했다(2026-12-17).
//   localStorage "hunt-view" 가 있으면 그 값이 이긴다(설정 단추 · 탑뷰 검사 scripts/verify-hunt-topdown.mjs).
import { useEffect, useState } from "react";
import { activeSkinPack } from "../../skin/skinPack";

const KEY = "hunt-view";
const EVENT = "hunt-view-change";
export type HuntView = "top" | "side";

export function topdownAvailable(): boolean { return activeSkinPack()?.id === "retro"; }

/**
 * 옆에서 보기를 고를 수 있나 — 개발 서버만(검사 스크립트가 예전 대열을 본다).
 * 2026-12-17 리뷰: 세로 휴대폰에서 옆 보기 구도가 깨졌다(사냥터 3/5 가 빈 흙바닥 · 몬스터가 사냥터 오른쪽 밖 · 큰 베기 그림이 몸을 덮음).
 * 고치기 전까지 공개 사이트 · 앱은 설정 단추를 숨기고, 예전에 옆 보기로 저장한 사람도 위에서 본다
 */
export const SIDE_VIEW_OPEN: boolean = import.meta.env.DEV;

function pref(): HuntView | null {
  try { const v = localStorage.getItem(KEY); return v === "top" || v === "side" ? v : null; } catch { return null; }
}

export function huntView(): HuntView {
  if (!topdownAvailable()) return "side";
  if (!SIDE_VIEW_OPEN) return "top";
  return pref() ?? (import.meta.env.DEV && typeof navigator !== "undefined" && navigator.webdriver ? "side" : "top");
}

export function setHuntView(v: HuntView): void {
  try { localStorage.setItem(KEY, v); } catch { /* 저장 못 하면 이번 실행만 */ }
  window.dispatchEvent(new Event(EVENT));
}

export function useHuntView(): HuntView {
  const [v, setV] = useState<HuntView>(huntView);
  useEffect(() => {
    const on = () => setV(huntView());
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, []);
  return v;
}
