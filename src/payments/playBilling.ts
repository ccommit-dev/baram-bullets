/**
 * Google Play Billing (2026-10-02) — @capgo/native-purchases 8.x (패키지 .d.ts 기준).
 *
 * 순서가 전부다:
 *   1. purchaseProduct({ isConsumable: false, autoAcknowledgePurchases: false }) — 플러그인이 스스로 승인·소비하지 않게 한다.
 *      (기본값은 자동 승인 — 지급 전에 승인되면, 그 사이 앱이 죽었을 때 돈은 나갔는데 상품이 없다)
 *   2. 지급하고 **저장이 확인되면**
 *   3. 소모성은 consumePurchase(승인 포함 · 다시 살 수 있게), 영구 상품은 acknowledgePurchase.
 *   승인하지 않은 구매는 3일 뒤 구글이 자동 환불한다 — 그 전에 다음 실행의 복구(getPurchases)가 2·3 을 다시 한다.
 * purchaseState "1" = 결제 완료, 그 밖(대기 중 결제 등)은 지급하지 않는다. 환불된 구매는 getPurchases 에서 사라진다.
 * 같은 구매의 식별자: 플러그인은 transactionId 에 **구매 토큰**을 넣는다(주문 번호 GPA… 가 아니다 — 플러그인 소스 확인, 리뷰 #3).
 * 지급 기록에는 "play:<토큰>" 을 쓴다 — 실시간·복구가 같은 값이고, 회수가 플레이 지급만 골라낼 수 있다.
 *
 * iOS (2026-12-21, 같은 플러그인의 StoreKit 2 구현 — ios/Sources/NativePurchasesPlugin 확인):
 *   - 구매 결과에는 transactionId(숫자)만 있고 purchaseToken · purchaseState 가 없다. 지급 기록은 "ios:<transactionId>".
 *   - 마무리는 acknowledgePurchase({ purchaseToken: transactionId }) = transaction.finish(). 소모성도 같다(consumePurchase 는 안드로이드 전용).
 *   - getPurchases 는 Transaction.all — 끝낸 소모성은 빠지고(재설치로 보석이 다시 생기지 않는다), 영구 상품은 늘 있다(복원).
 *     환불된 거래는 revocationDate 가 붙은 채 남는다 — 소유로 치지 않는다(회수 대상).
 *   - 플러그인은 실행 때 끝나지 않은 거래를 스스로 finish 하고 transactionUpdated 로 알린다. 지급 전에 앱이 죽은 소모성은
 *     그 알림으로만 다시 온다 — listenStoreUpdates 가 받아 지급한다(멱등).
 *
 * 서버 검증 (2026-12-21, 안드로이드 · VITE_IAP_VERIFY_URL 이 있을 때만 — payments/verify): 지급하기 **전에** 구매 토큰을 Worker 에 묻는다.
 *   invalid 면 지급 · 승인하지 않고, 응답이 없으면 지급을 미루고 승인하지 않는다(정산이 3일 안에 다시 묻는다). 주소가 없으면 예전 그대로.
 */
import type { PurchaseResult } from "./adapter";
import { iapVerifyUrl, verifyPlayPurchase, type VerifyVerdict } from "./verify";

export type PlayPurchase = {
  transactionId: string;
  productIdentifier: string;
  purchaseToken?: string;
  purchaseState?: string;
  isAcknowledged?: boolean;
  /** iOS — 환불 · 취소된 거래 */
  revocationDate?: string;
};

type Billing = {
  purchaseProduct: (o: { productIdentifier: string; productType?: string; quantity?: number; isConsumable?: boolean; autoAcknowledgePurchases?: boolean }) => Promise<PlayPurchase>;
  getPurchases: (o?: { productType?: string }) => Promise<{ purchases: PlayPurchase[] }>;
  getProducts: (o: { productIdentifiers: string[]; productType?: string }) => Promise<{ products: Array<{ identifier?: string; priceString?: string }> }>;
  acknowledgePurchase: (o: { purchaseToken: string }) => Promise<void>;
  consumePurchase: (o: { purchaseToken: string }) => Promise<void>;
  addListener?: (event: string, cb: (p: PlayPurchase) => void) => unknown;
};

/** iOS 앱인가 — 마무리 방식 · 지급 기록 접두가 다르다 */
function isIos(): boolean {
  try {
    return (window as unknown as { Capacitor?: { getPlatform?: () => string } }).Capacitor?.getPlatform?.() === "ios";
  } catch {
    return false;
  }
}

/** 플러그인을 감싸서 돌려준다 — Capacitor 플러그인 프록시를 async 함수에서 그대로 return 하면 Promise 가 .then 을 네이티브로 보낸다 */
async function loadBilling(): Promise<{ billing: Billing; inapp: string } | null> {
  try {
    const cap = (window as unknown as { Capacitor?: { isPluginAvailable?: (n: string) => boolean } }).Capacitor;
    if (cap?.isPluginAvailable && !cap.isPluginAvailable("NativePurchases")) return null;
    const mod = (await import("@capgo/native-purchases")) as unknown as { NativePurchases: Billing; PURCHASE_TYPE?: { INAPP?: string } };
    return { billing: mod.NativePurchases, inapp: mod.PURCHASE_TYPE?.INAPP ?? "inapp" };
  } catch {
    return null;
  }
}

/**
 * 플레이 상품 ID — 콘솔은 소문자 · 숫자 · 밑줄 · 마침표만 받는다(하이픈 불가, 2026-12-18 등록 때 확인).
 * 카탈로그 ID(remove-ads)는 하이픈을 쓰므로 플레이에 물을 때만 밑줄로 바꾸고, 받은 ID 는 되돌린다. 카탈로그 ID 에는 밑줄이 없다.
 */
export const toPlaySku = (productId: string): string => productId.replace(/-/g, "_");
export const fromPlaySku = (sku: string): string => sku.replace(/_/g, "-");

/** 지급 기록의 거래 식별자 — 실시간·복구·회수가 모두 이것을 쓴다 */
export function playTxId(p: PlayPurchase): string {
  const id = p.transactionId || p.purchaseToken || "";
  return id ? `${isIos() ? "ios" : "play"}:${id}` : "";
}

function completed(p: PlayPurchase): boolean {
  if (p.revocationDate) return false;
  return !p.purchaseState || p.purchaseState === "1";
}

/** 지급 전 서버 검증 — 안드로이드이고 검증 주소가 있을 때만 묻는다. iOS · 주소 없음은 valid(예전 그대로). 구글에는 플레이 SKU 로 */
async function serverVerdict(p: PlayPurchase, productId: string): Promise<VerifyVerdict> {
  if (isIos() || !iapVerifyUrl()) return "valid";
  return verifyPlayPurchase(toPlaySku(productId), p.purchaseToken || p.transactionId);
}

/** 지급이 끝난 뒤 — 소모성은 소비, 영구 상품은 승인. 실패해도 다음 실행 복구가 다시 한다 */
async function finish(billing: Billing, p: PlayPurchase, consumable: boolean): Promise<void> {
  if (isIos()) {
    // iOS 는 소모성 · 영구 모두 transaction.finish() 하나 — 이미 끝난 거래면 플러그인이 거부한다(무시)
    if (!p.transactionId) return;
    try { await billing.acknowledgePurchase({ purchaseToken: p.transactionId }); } catch { /* 이미 끝났거나 다음 실행에서 */ }
    return;
  }
  if (!p.purchaseToken) return;
  try {
    if (consumable) await billing.consumePurchase({ purchaseToken: p.purchaseToken });
    else if (!p.isAcknowledged) await billing.acknowledgePurchase({ purchaseToken: p.purchaseToken });
  } catch {
    /* 다음 실행에서 다시 */
  }
}

export async function playPurchase(productId: string, consumable: boolean, grant: (transactionId: string) => Promise<boolean>): Promise<PurchaseResult> {
  const loaded = await loadBilling();
  if (!loaded) return { status: "not-configured", productId };
  let purchase: PlayPurchase;
  try {
    purchase = await loaded.billing.purchaseProduct({ productIdentifier: toPlaySku(productId), productType: loaded.inapp, quantity: 1, isConsumable: false, autoAcknowledgePurchases: false });
  } catch (error) {
    // 플러그인은 대기 중 결제(현금 결제 등)를 거부로 돌려준다 — 취소가 아니라 대기 (리뷰 #6). 승인되면 복구가 지급한다
    if (/pending/i.test(String((error as { message?: string } | null)?.message ?? error))) return { status: "pending", productId };
    return { status: "cancelled", productId };   // 사용자 취소 · 네트워크 · 미등록 상품
  }
  if (!completed(purchase)) return { status: "pending", productId };
  const txId = playTxId(purchase);
  if (!txId) return { status: "cancelled", productId };
  const verdict = await serverVerdict(purchase, productId);
  if (verdict === "invalid") return { status: "cancelled", productId };   // 구글에 없는 구매 — 지급도 승인도 하지 않는다
  if (verdict === "unavailable") return { status: "pending", productId };   // 확인 못 함 — 승인하지 않고 둔다, 정산이 다시 묻는다
  let ok = false;
  try { ok = await grant(txId); } catch { ok = false; }
  if (!ok) return { status: "pending", productId };   // 승인하지 않고 둔다 — 복구가 다시 지급
  await finish(loaded.billing, purchase, consumable);
  return { status: "verified", transactionId: txId, productId };
}

/**
 * 소유 중인 구매(소비·환불되지 않은 것) — 지급 전에 죽은 구매와 영구 상품이 여기 있다.
 * 조회 실패면 null (그때는 아무것도 회수하지 않는다). 성공한 빈 목록은 []
 */
export async function playOwnedPurchases(): Promise<PlayPurchase[] | null> {
  const loaded = await loadBilling();
  if (!loaded) return null;
  try {
    const res = await loaded.billing.getPurchases({ productType: loaded.inapp });
    // iOS 는 환불된 거래가 revocationDate 를 단 채 남는다 — 소유 목록에서 빼야 회수가 된다
    return Array.isArray(res?.purchases) ? res.purchases.filter((p) => !p?.revocationDate).map((p) => (p?.productIdentifier ? { ...p, productIdentifier: fromPlaySku(p.productIdentifier) } : p)) : null;
  } catch {
    return null;
  }
}

/**
 * 복구 — 결제 완료된 구매를 지급(멱등)하고 소비·승인한다. 지급한 건수.
 * alreadyGranted: 이미 지급 기록이 있는 구매는 서버에 다시 묻지 않는다 — 영구 상품마다 실행 · 복귀 때마다 묻지 않게
 */
export async function playRecover(owned: PlayPurchase[], isConsumable: (productId: string) => boolean, grant: (productId: string, transactionId: string) => Promise<boolean>, alreadyGranted: (productId: string, transactionId: string) => boolean = () => false): Promise<number> {
  const loaded = await loadBilling();
  if (!loaded) return 0;
  let done = 0;
  for (const p of owned) {
    if (!completed(p) || !p.productIdentifier) continue;
    const txId = playTxId(p);
    if (!txId) continue;
    if (!alreadyGranted(p.productIdentifier, txId) && (await serverVerdict(p, p.productIdentifier)) !== "valid") continue;   // invalid · 확인 못 함 — 지급 · 승인하지 않는다
    let ok = false;
    try { ok = await grant(p.productIdentifier, txId); } catch { ok = false; }
    if (!ok) continue;
    await finish(loaded.billing, p, isConsumable(p.productIdentifier));
    done += 1;
  }
  return done;
}

export async function playPrices(productIds: readonly string[]): Promise<Map<string, string> | null> {
  const loaded = await loadBilling();
  if (!loaded) return null;
  try {
    const res = await loaded.billing.getProducts({ productIdentifiers: productIds.map(toPlaySku), productType: loaded.inapp });
    if (!Array.isArray(res?.products)) return null;
    const map = new Map<string, string>();
    for (const p of res.products) if (p?.identifier && p.priceString) map.set(fromPlaySku(p.identifier), p.priceString);
    return map;
  } catch {
    return null;
  }
}

/**
 * iOS — 플러그인이 실행 때 스스로 끝낸 거래(지급 전에 앱이 죽은 구매 · 앱 밖에서 승인된 구매)를 받아 지급한다. 한 번만 건다.
 * 지급은 거래 ID 로 멱등이라 복구와 겹쳐도 두 번 주지 않는다. 안드로이드는 getPurchases 복구가 이미 한다.
 */
let listening = false;
export async function listenStoreUpdates(grant: (productId: string, transactionId: string) => Promise<boolean>): Promise<void> {
  if (listening || !isIos()) return;
  const loaded = await loadBilling();
  if (!loaded?.billing.addListener) return;
  listening = true;
  try {
    await loaded.billing.addListener("transactionUpdated", (p) => {
      if (!p?.productIdentifier || !completed(p)) return;
      const txId = playTxId(p);
      if (txId) void grant(fromPlaySku(p.productIdentifier), txId).catch(() => false);
    });
  } catch {
    listening = false;
  }
}

export async function playBillingAvailable(): Promise<boolean> {
  return (await loadBilling()) !== null;
}
