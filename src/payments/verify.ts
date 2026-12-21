/**
 * 플레이 구매 서버 검증 (2026-12-21) — 지급하기 전에 Worker(server/src/iap.js)의 POST /iap/verify 에 구매 토큰을 묻는다.
 * 루팅 기기에서 결제 결과를 꾸며도 구글 서버에 없는 토큰이면 지급하지 않는다.
 *
 *   VITE_IAP_VERIFY_URL 이 비어 있으면 검증하지 않는다 — 예전과 똑같이 플러그인 결과를 믿는다.
 *   valid        지급하고 소비·승인한다
 *   invalid      지급도 승인도 하지 않는다(승인하지 않은 구매는 3일 뒤 구글이 자동 환불)
 *   unavailable  서버 미설정 · 장애 · 네트워크 · 시간 초과 — 지급을 미루고 승인하지 않는다. 다음 정산(실행 · 복귀)이 다시 묻는다
 * 안드로이드(구글 플레이)만 — iOS 는 Worker 가 모르는 스토어라 검증하지 않는다(playBilling 이 거른다).
 */
export type VerifyVerdict = "valid" | "invalid" | "unavailable";

const TIMEOUT_MS = 8000;

export function iapVerifyUrl(): string {
  return (import.meta.env.VITE_IAP_VERIFY_URL ?? "").trim();
}

/** 이 실행에서 invalid 로 판정된 토큰 — 복귀 정산마다 같은 가짜 토큰을 다시 묻지 않는다 */
const rejected = new Set<string>();

/** productId 는 플레이 SKU(밑줄) — 구글에 그대로 묻는다 */
export async function verifyPlayPurchase(playSku: string, purchaseToken: string): Promise<VerifyVerdict> {
  const url = iapVerifyUrl();
  if (!url) return "valid";
  if (!playSku || !purchaseToken) return "invalid";
  if (rejected.has(purchaseToken)) return "invalid";
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    // text/plain — 미리 묻기(preflight) 없이 간다(서버의 /api/events 와 같은 방식)
    const res = await fetch(url, { method: "POST", headers: { "content-type": "text/plain" }, body: JSON.stringify({ productId: playSku, purchaseToken }), signal: ctrl.signal, cache: "no-store" });
    const data = (await res.json().catch(() => null)) as { status?: unknown } | null;
    if (data?.status === "valid" && res.ok) return "valid";
    if (data?.status === "invalid" && (res.ok || res.status === 400)) {
      rejected.add(purchaseToken);
      return "invalid";
    }
    return "unavailable";
  } catch {
    return "unavailable";
  } finally {
    clearTimeout(timer);
  }
}
