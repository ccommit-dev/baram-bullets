/**
 * 토스 인앱결제 (2026-10-02, 2027-01-01 sku 해석 추가) — @apps-in-toss/web-framework 의 IAP (설치된 SDK 3.13.0 의 .d.ts 기준).
 *
 * 계약(SDK 정의에서 읽은 그대로):
 *   · createOneTimePurchaseOrder({ options: { sku, processProductGrant }, onEvent, onError }) → cleanup.
 *     결제가 끝나면 processProductGrant({ orderId }) 가 불리고, **지급에 성공했을 때만 true** 를 돌려준다. 예제도 여기서 지급한다.
 *   · 지급 전에 앱이 죽은 주문은 getPendingOrders() 에 남는다 → 지급한 뒤 completeProductGrant({ params: { orderId } }).
 *   · getCompletedOrRefundedOrders({ key }) — 완료·환불 주문, 페이지네이션(hasNext · nextKey).
 *   · getProductItemList() — 콘솔에 등록한 상품과 표시 가격(displayAmount).
 *   · 토스 앱 5.233.0 미만이면 조회 함수가 undefined 를 돌려준다 → "아무것도 하지 않음"으로 본다.
 * 조회에는 타임아웃을 두되, 결제창(createOneTimePurchaseOrder) 자체에는 두지 않는다 — 사용자가 결제하는 시간이다.
 *
 * **sku 해석(2027-01-01)** — 콘솔(앱인토스 › 인앱 결제 › 상품 등록)은 우리가 정한 id(gems-80 등)를 받지 않고,
 * 등록할 때마다 `ait.0000059408.xxxxxxxx.xxxxxxxxxx.xxxxxxxxxx` 같은 불투명한 sku 를 스스로 매긴다(상품 상세의 "상품 ID").
 * 그래서 카탈로그 id 와 콘솔 sku 를 직접 매칭할 수 없다 — 대신 두 쪽 다 우리가 적은 **상품명(표시 이름)** 으로 잇는다
 * (store/toss-in-app-products.json 의 name 을 그대로 콘솔 상품명에 입력했다는 전제). loadSkuMap() 이 getProductItemList()
 * 로 받은 목록을 카탈로그(STORE_PRODUCTS)의 name 과 맞춰 양방향 맵을 한 번만 만들어 둔다.
 */
import type { PurchaseResult } from "./adapter";
import { withTimeout } from "../game/toss";
import { RAW_STORE_PRODUCTS } from "../economy/productCatalog";

const QUERY_TIMEOUT_MS = 6_000;
const MAX_HISTORY_PAGES = 40;

type TossIap = {
  createOneTimePurchaseOrder: (params: {
    options: { sku: string; processProductGrant: (p: { orderId: string }) => boolean | Promise<boolean> };
    onEvent: (event: { type: string; data?: { orderId?: string } }) => void | Promise<void>;
    onError: (error: unknown) => void | Promise<void>;
  }) => () => void;
  getPendingOrders: () => Promise<{ orders: Array<{ orderId: string; sku: string }> } | undefined>;
  getCompletedOrRefundedOrders: (params?: { key?: string | null }) => Promise<unknown>;
  completeProductGrant: (params: { params: { orderId: string } }) => Promise<boolean | undefined>;
  getProductItemList: () => Promise<{ products: Array<{ sku?: string; displayAmount?: string; displayName?: string }> } | undefined>;
};

/** IAP 객체를 감싸서 돌려준다 — 모듈 객체를 async 경계 너머로 그대로 넘기지 않는다 (Capacitor 프록시 then 사고와 같은 종류 방지) */
async function loadIap(): Promise<{ iap: TossIap } | null> {
  try {
    const mod = (await import("@apps-in-toss/web-framework")) as unknown as { IAP?: TossIap };
    // 함수 존재는 쓰는 자리마다 따로 본다 — SDK 버전에 따라 일부만 있을 수 있다
    return mod.IAP && typeof mod.IAP === "object" ? { iap: mod.IAP } : null;
  } catch {
    return null;
  }
}

type SkuMap = { toSku: Map<string, string>; toCatalogId: Map<string, string>; toDisplayAmount: Map<string, string> };
let skuMapPromise: Promise<SkuMap | null> | null = null;

/** 테스트 전용 — 가짜 콘솔 상품 목록이 테스트마다 바뀌니 캐시를 비워야 다음 테스트가 새로 묻는다 */
export function resetTossSkuMapForTests(): void { skuMapPromise = null; }

/** 카탈로그 id ↔ 콘솔 sku 양방향 맵 — 앱 세션당 한 번만 getProductItemList() 를 묻는다 */
function loadSkuMap(iap: TossIap): Promise<SkuMap | null> {
  if (!skuMapPromise) {
    skuMapPromise = (async () => {
      if (typeof iap.getProductItemList !== "function") return null;
      const res = await withTimeout(Promise.resolve().then(() => iap.getProductItemList()), QUERY_TIMEOUT_MS, undefined);
      if (!res || !Array.isArray(res.products)) return null;
      const toSku = new Map<string, string>();
      const toCatalogId = new Map<string, string>();
      const toDisplayAmount = new Map<string, string>();
      for (const p of res.products) {
        if (!p?.sku || !p.displayName) continue;
        // RAW_STORE_PRODUCTS(스킨 팩 적용 전) 이름과 맞춘다 — 콘솔에 등록한 글도 이 이름이다(export-store-products.mjs 와 동일 기준)
        const catalogProduct = RAW_STORE_PRODUCTS.find((c) => c.name === p.displayName);
        if (!catalogProduct) continue; // 콘솔에 등록됐지만 카탈로그 이름과 안 맞는 항목(옛 테스트 등) — 무시
        toSku.set(catalogProduct.id, p.sku);
        toCatalogId.set(p.sku, catalogProduct.id);
        if (p.displayAmount) toDisplayAmount.set(catalogProduct.id, p.displayAmount);
      }
      return { toSku, toCatalogId, toDisplayAmount };
    })();
  }
  return skuMapPromise;
}

/**
 * 결제 → 지급. grant(orderId) 는 **저장이 확인된 뒤에만** true — 그래야 토스가 지급 완료로 넘어가고, false 면 주문이 대기로 남아
 * 다음 실행의 복구가 다시 지급한다.
 */
export async function tossPurchase(productId: string, grant: (orderId: string) => Promise<boolean>): Promise<PurchaseResult> {
  const loaded = await loadIap();
  if (!loaded || typeof loaded.iap.createOneTimePurchaseOrder !== "function") return { status: "not-configured", productId };
  const map = await loadSkuMap(loaded.iap);
  const sku = map?.toSku.get(productId);
  if (!sku) return { status: "not-configured", productId };
  return new Promise<PurchaseResult>((resolve) => {
    let settled = false;
    let granted = false;
    let orderSeen = "";
    let cleanup: (() => void) | undefined;
    const finish = (result: PurchaseResult) => {
      if (settled) return;
      settled = true;
      try { cleanup?.(); } catch { /* ignore */ }
      resolve(result);
    };
    try {
      cleanup = loaded.iap.createOneTimePurchaseOrder({
        options: {
          sku,
          processProductGrant: async ({ orderId }) => {
            orderSeen = orderId;
            try { granted = await grant(orderId); } catch { granted = false; }
            return granted;
          },
        },
        onEvent: (event) => {
          if (event?.type !== "success") return;
          const orderId = orderSeen || event.data?.orderId || "";
          finish(granted && orderId ? { status: "verified", transactionId: orderId, productId } : { status: "pending", productId });
        },
        onError: (error) => {
          const code = (error as { code?: string } | null)?.code;
          // 결제는 됐는데 지급·승인이 남은 경우 — 대기 주문 복구가 맡는다
          const pending = code === "PAYMENT_PENDING" || code === "PRODUCT_NOT_GRANTED_BY_PARTNER" || code === "TOSS_SERVER_VERIFICATION_FAILED";
          finish(pending ? { status: "pending", productId } : { status: "cancelled", productId });
        },
      });
    } catch {
      finish({ status: "cancelled", productId });
    }
  });
}

/** 지급 전에 앱이 죽은 주문을 지급하고 완료를 알린다. grant 는 멱등(같은 주문은 한 번만 지급). 첫 인자는 카탈로그 id(콘솔 sku 아님) */
export async function tossRecoverPending(grant: (catalogId: string, orderId: string) => Promise<boolean>): Promise<number> {
  const loaded = await loadIap();
  if (!loaded || typeof loaded.iap.getPendingOrders !== "function" || typeof loaded.iap.completeProductGrant !== "function") return 0;
  const map = await loadSkuMap(loaded.iap);
  const res = await withTimeout(Promise.resolve().then(() => loaded.iap.getPendingOrders()), QUERY_TIMEOUT_MS, undefined);
  if (!res || !Array.isArray(res.orders)) return 0;
  let done = 0;
  for (const order of res.orders) {
    if (!order?.orderId || !order.sku) continue;
    const catalogId = map?.toCatalogId.get(order.sku);
    if (!catalogId) continue; // 카탈로그 이름과 안 맞는 콘솔 상품 — 알 수 없으니 지급하지 않는다
    let ok = false;
    try { ok = await grant(catalogId, order.orderId); } catch { ok = false; }
    if (!ok) continue;
    await withTimeout(Promise.resolve().then(() => loaded.iap.completeProductGrant({ params: { orderId: order.orderId } })), QUERY_TIMEOUT_MS, undefined);
    done += 1;
  }
  return done;
}

/** sku 는 카탈로그 id(콘솔 sku 를 loadSkuMap 으로 되돌린 값) — reconcile.ts 는 이걸 그대로 productId 로 쓴다 */
export type TossOrder = { orderId: string; sku: string; status: "COMPLETED" | "REFUNDED" };

/** 완료·환불 주문 전체 — 페이지를 끝까지 넘긴다. 한 페이지라도 실패하면 null (불완전한 목록으로 회수하지 않는다) */
export async function tossOrderHistory(): Promise<TossOrder[] | null> {
  const loaded = await loadIap();
  if (!loaded || typeof loaded.iap.getCompletedOrRefundedOrders !== "function") return null;
  const map = await loadSkuMap(loaded.iap);
  const out: TossOrder[] = [];
  let key: string | null = null;
  for (let page = 0; page < MAX_HISTORY_PAGES; page += 1) {
    const query = key;
    const res = (await withTimeout(Promise.resolve().then(() => loaded.iap.getCompletedOrRefundedOrders(query ? { key: query } : undefined)), QUERY_TIMEOUT_MS, undefined)) as
      | { hasNext?: boolean; nextKey?: string | null; orders?: Array<{ orderId: string; sku: string; status: string }> }
      | undefined;
    if (!res || !Array.isArray(res.orders)) return null;
    for (const o of res.orders) {
      if (!o?.orderId || !o.sku || (o.status !== "COMPLETED" && o.status !== "REFUNDED")) continue;
      const catalogId = map?.toCatalogId.get(o.sku);
      if (!catalogId) continue;
      out.push({ orderId: o.orderId, sku: catalogId, status: o.status });
    }
    if (!res.hasNext) return out;
    if (!res.nextKey) return null;
    key = res.nextKey;
  }
  return null;
}

/** 콘솔 상품과 표시 가격 — 카탈로그 id 로 맞춰 돌려준다(실패·구버전이면 null) */
export async function tossPrices(): Promise<Map<string, string> | null> {
  const loaded = await loadIap();
  if (!loaded || typeof loaded.iap.getProductItemList !== "function") return null;
  const map = await loadSkuMap(loaded.iap);
  return map?.toDisplayAmount ?? null;
}
