/**
 * 결제 환경 (2026-10-02) — 부팅 때 **한 번** 정한다. 결제·광고·가격은 전부 이 값으로 갈라진다.
 *   toss    토스 미니앱 (사용자 키를 토스 SDK 에서 받았다)   → 토스 인앱결제 · 토스 AdMob
 *   android Capacitor 네이티브 (안드로이드)                 → Google Play Billing (@capgo/native-purchases)
 *   ios     Capacitor 네이티브 (iOS, 2026-12-21)           → App Store StoreKit 2 (같은 플러그인, 상품 ID 도 같다)
 *   web     그 밖의 브라우저                                 → 판매 없음 (데모·QA 전용)
 * 매 호출마다 SDK 를 더듬지 않는다 — 브리지가 응답 없이 멈추는 WebView 가 있었다(안드로이드 부팅 멈춤).
 */
export type PaymentEnvironment = "toss" | "android" | "ios" | "web";

let current: PaymentEnvironment = "web";

export function setPaymentEnvironment(env: PaymentEnvironment): void {
  current = env;
}

export function paymentEnvironment(): PaymentEnvironment {
  return current;
}

/** 앱 스토어 결제(플레이 · 앱스토어)를 쓰는 네이티브 앱인가 */
export function isStoreApp(env: PaymentEnvironment = current): boolean {
  return env === "android" || env === "ios";
}

/** 환불 · 결제 확인을 안내할 스토어 이름 */
export function storeName(env: PaymentEnvironment = current): string {
  return env === "ios" ? "App Store" : env === "toss" ? "토스" : "Google Play";
}

/** 부팅 결과로 환경을 고른다 — 키 출처가 sdk 면 토스, 아니면 네이티브 플랫폼(ios · android) 여부 */
export function detectPaymentEnvironment(keySource: "sdk" | "mock", native: boolean, platform?: string): PaymentEnvironment {
  if (keySource === "sdk") return "toss";
  if (!native) return "web";
  return platform === "ios" ? "ios" : "android";
}
