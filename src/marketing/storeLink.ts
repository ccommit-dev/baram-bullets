/**
 * 웹 판 → Google Play 설치 길 (2026-12-30, 사용자 마케팅 메모 "웹 플레이 → 스토어 설치 전환이 위시리스트 역할").
 * 설치 없이 도는 웹 판(GitHub Pages)에서만 Play 링크를 보인다. 앱 · 토스 미니앱 · 아이폰 브라우저(Play 가 없다)에선 숨긴다.
 *
 * 링크마다 Play 캠페인 referrer(utm_source · utm_medium · utm_campaign)를 단다 — Play Console 사용자 획득 보고서가 이 값으로 설치를 나눠 센다.
 *   utm_source   = 어느 자리에서 눌렀나(title 첫 화면, settings 설정, cta-pioneer 첫 나담 우승, cta-plus15 첫 +15 강화, landing 홍보 페이지)
 *   utm_medium   = web_game(게임 안) · site(홍보 페이지)
 *   utm_campaign = 이 사람이 웹 판에 처음 들어온 길(?utm_source= 로 들어온 커뮤니티 이름, 없으면 direct)
 * 우리 서버로는 아무것도 보내지 않는다(데이터 보안 답과 같다).
 */
import { isNativePlatform } from "../game/native";
import { paymentEnvironment } from "../payments/environment";

export const PLAY_APP_ID = "com.ccommit.barambullets";
const KEY = "dodgebullets:store-cta:v1:";   // save/keys DEVICE_KEY_PREFIXES 에 등록 — 저장이 아니라 화면 기억
const FIRST_SRC = `${KEY}src`, SHOWN = `${KEY}shown`;

const clean = (v: string | null | undefined) => (v ?? "").toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 40);

/** 웹 판에 처음 들어온 길 — 부팅 때 한 번. 이미 적혀 있으면 덮지 않는다(첫 접촉 기준) */
export function rememberFirstTouch(): void {
  try {
    if (localStorage.getItem(FIRST_SRC)) return;
    const src = clean(new URLSearchParams(location.search).get("utm_source"));
    localStorage.setItem(FIRST_SRC, src || "direct");
  } catch { /* 저장소가 막힌 브라우저 */ }
}

/** Play 링크를 보일 곳인가 — 웹 판(앱 · 토스 아님)이고 아이폰 · 아이패드가 아닐 때. 자동 브라우저(검사 · 스토어 스크린샷)는 ?storelink=1 일 때만 */
export function showStoreLinks(): boolean {
  try {
    if (isNativePlatform() || paymentEnvironment() !== "web") return false;
    const ua = navigator.userAgent;
    if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1)) return false;
    if (navigator.webdriver && !/[?&]storelink=1\b/.test(location.search)) return false;
    return true;
  } catch { return false; }
}

/** Play 설치 주소 — referrer 는 Google Play 캠페인 URL 규칙대로 한 번 더 인코딩한다 */
export function playStoreUrl(source: string, medium = "web_game"): string {
  let campaign = "direct";
  try { campaign = clean(localStorage.getItem(FIRST_SRC)) || "direct"; } catch { /* 그대로 */ }
  const referrer = `utm_source=${clean(source)}&utm_medium=${clean(medium)}&utm_campaign=${campaign}`;
  return `https://play.google.com/store/apps/details?id=${PLAY_APP_ID}&referrer=${encodeURIComponent(referrer)}`;
}

/** 새 탭으로 Play 를 연다 */
export function openPlayStore(source: string): void {
  try { window.open(playStoreUrl(source), "_blank", "noopener"); } catch { /* 팝업 차단 — 아무 일 없음 */ }
}

/** 기분 좋은 순간의 설치 권유 카드 — 설치마다 한 번만. 띄웠으면 true */
export function claimStoreCta(): boolean {
  if (!showStoreLinks()) return false;
  try {
    if (localStorage.getItem(SHOWN)) return false;
    localStorage.setItem(SHOWN, String(Date.now()));
    return true;
  } catch { return false; }
}
