/**
 * App Store Connect 인앱 구입 등록 (2026-12-21) — store/app-store-in-app-products.json 대로 만든다.
 * 플레이는 CSV 가져오기가 있지만 App Store Connect 는 없어서, 16개를 손으로 넣는 대신 API 로 넣는다.
 *
 *   ASC_KEY_ID=… ASC_ISSUER_ID=… ASC_KEY_P8_BASE64=… node scripts/asc-iap.mjs [--dry-run]
 *   (CI: Actions › iOS Build › Run workflow › register_iap)
 *
 * 여러 번 돌려도 된다. 이미 있는 상품 · 현지화(ko, en-US) · 가격 · 판매 국가 · 심사 스크린샷은 건너뛰고 빠진 것만 채운다.
 * 이미 있는 값을 바꾸지는 않는다 — 고칠 때는 App Store Connect 화면에서 고친다.
 * 심사 제출은 하지 않는다. 첫 인앱 구입은 앱 버전 화면의 "앱 내 구입 및 구독"에서 골라 앱과 같이 낸다.
 *
 * 외부 라이브러리 없이 node 내장 crypto · fetch 만 쓴다(play-upload.mjs 와 같은 이유 — 키를 남의 코드에 넘기지 않는다).
 * ASC_API_BASE 로 주소를 바꿀 수 있다(검사용 가짜 서버).
 */
import { createHash, createPrivateKey, sign } from "node:crypto";
import { existsSync, readFileSync, statSync } from "node:fs";
import { basename } from "node:path";

const BUNDLE_ID = process.env.ASC_BUNDLE_ID || "com.ccommit.barambullets";
const BASE = (process.env.ASC_API_BASE || "https://api.appstoreconnect.apple.com").replace(/\/+$/, "");
const TERRITORY = "KOR";
const REVIEW_SHOT = process.env.ASC_REVIEW_SHOT || "store/screenshots-ios/iap-review.png";
const DRY = process.argv.includes("--dry-run");

const { ASC_KEY_ID, ASC_ISSUER_ID } = process.env;
// ASC_KEY_P8_BASE64 에 .p8 원문을 그대로 넣었어도 받는다(ios.yml 과 같은 규칙)
const p8b64 = process.env.ASC_KEY_P8_BASE64 || "";
const pem = process.env.ASC_KEY_P8 || (p8b64.includes("BEGIN PRIVATE KEY") ? p8b64.replace(/\r/g, "") : p8b64 ? Buffer.from(p8b64, "base64").toString("utf8") : "");
if (!ASC_KEY_ID || !ASC_ISSUER_ID || !pem) {
  console.error("ASC_KEY_ID · ASC_ISSUER_ID · ASC_KEY_P8(또는 ASC_KEY_P8_BASE64) 가 필요하다");
  process.exit(2);
}
const key = createPrivateKey(pem);
const { products } = JSON.parse(readFileSync("store/app-store-in-app-products.json", "utf8"));

// App Store Connect API 토큰: ES256 JWT, 최대 20분. 요청마다 새로 만들어 만료를 신경 쓰지 않는다
const b64u = (v) => Buffer.from(v).toString("base64url");
function token() {
  const now = Math.floor(Date.now() / 1000);
  const head = b64u(JSON.stringify({ alg: "ES256", kid: ASC_KEY_ID, typ: "JWT" }));
  const body = b64u(JSON.stringify({ iss: ASC_ISSUER_ID, iat: now, exp: now + 15 * 60, aud: "appstoreconnect-v1" }));
  const sig = sign("sha256", Buffer.from(`${head}.${body}`), { key, dsaEncoding: "ieee-p1363" });
  return `${head}.${body}.${b64u(sig)}`;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** 404 는 "아직 없음"으로 null 을 돌려준다(allow404). 429 는 잠깐 쉬고 다시 */
async function api(method, path, body, { allow404 = false } = {}) {
  for (let attempt = 0; ; attempt += 1) {
    const res = await fetch(BASE + path, { method, headers: { authorization: `Bearer ${token()}`, "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
    if (res.status === 429 && attempt < 3) { await sleep(5000 * (attempt + 1)); continue; }
    if (res.status === 404 && allow404) return null;
    const text = await res.text();
    if (!res.ok) {
      let detail = text.slice(0, 600);
      try { detail = JSON.parse(text).errors.map((e) => `${e.code}: ${e.detail ?? e.title}`).join(" / "); } catch { /* 본문 그대로 */ }
      throw new Error(`${method} ${path} → ${res.status} ${detail}`);
    }
    return text ? JSON.parse(text) : {};
  }
}
const ref = (type, id) => ({ data: { type, id } });

let made = 0;
const step = async (label, fn) => {
  if (DRY) { console.log(`  (dry-run) ${label}`); return; }
  await fn(); made += 1; console.log(`  + ${label}`);
};

const app = (await api("GET", `/v1/apps?filter[bundleId]=${encodeURIComponent(BUNDLE_ID)}&limit=1`)).data?.[0];
if (!app) {
  console.error(`App Store Connect 에 ${BUNDLE_ID} 앱이 없다 — 나의 앱 › 새로운 앱을 먼저 만든다`);
  process.exit(1);
}
console.log(`앱 ${app.attributes?.name ?? ""} (${app.id})`);

const existing = new Map();
for (let url = `/v1/apps/${app.id}/inAppPurchasesV2?limit=200`; url;) {
  const page = await api("GET", url);
  for (const d of page.data ?? []) existing.set(d.attributes.productId, d);
  url = page.links?.next ? page.links.next.replace(BASE, "") : null;
}

let territories = null;
const allTerritories = async () => {
  if (!territories) territories = (await api("GET", "/v1/territories?limit=200")).data.map((t) => ({ type: "territories", id: t.id }));
  return territories;
};
const shot = existsSync(REVIEW_SHOT) ? readFileSync(REVIEW_SHOT) : null;
if (!shot) console.log(`심사 스크린샷 ${REVIEW_SHOT} 이 없어 올리지 않는다`);

const warnings = [];
for (const p of products) {
  console.log(`${p.productId} (${p.type}, ₩${p.priceKRW.toLocaleString("ko-KR")})`);
  let iap = existing.get(p.productId);
  if (iap && iap.attributes.inAppPurchaseType !== p.type) warnings.push(`${p.productId}: 이미 ${iap.attributes.inAppPurchaseType} 로 있다(원하는 값 ${p.type}). 유형은 바꿀 수 없어 지우고 다시 만들어야 한다`);
  if (!iap) {
    await step("인앱 구입 만들기", async () => {
      iap = (await api("POST", "/v2/inAppPurchases", { data: { type: "inAppPurchases", attributes: { name: p.referenceName, productId: p.productId, inAppPurchaseType: p.type, familySharable: false, reviewNote: "사냥터 화면 오른쪽의 상점 단추에서 살 수 있습니다. 로그인 없이 바로 시험할 수 있습니다." }, relationships: { app: ref("apps", app.id) } } })).data;
    });
    if (!iap) continue; // dry-run: 없는 상품의 하위 항목은 볼 수 없다
  }
  const id = iap.id;

  const locs = new Set(((await api("GET", `/v2/inAppPurchases/${id}/inAppPurchaseLocalizations?limit=50`)).data ?? []).map((l) => l.attributes.locale));
  for (const [locale, { name, description }] of Object.entries(p.localizations)) {
    if (locs.has(locale)) continue;
    await step(`현지화 ${locale}: ${name}`, () => api("POST", "/v1/inAppPurchaseLocalizations", { data: { type: "inAppPurchaseLocalizations", attributes: { locale, name, description }, relationships: { inAppPurchaseV2: ref("inAppPurchases", id) } } }));
  }

  const schedule = await api("GET", `/v2/inAppPurchases/${id}/iapPriceSchedule`, null, { allow404: true });
  const hasPrice = schedule?.data?.id ? ((await api("GET", `/v1/inAppPurchasePriceSchedules/${schedule.data.id}/manualPrices?limit=1`, null, { allow404: true }))?.data ?? []).length > 0 : false;
  if (!hasPrice) {
    const points = (await api("GET", `/v2/inAppPurchases/${id}/pricePoints?filter[territory]=${TERRITORY}&limit=8000`)).data ?? [];
    if (!points.length) throw new Error(`${p.productId}: ${TERRITORY} 가격표를 못 받았다`);
    const best = points.reduce((a, b) => (Math.abs(Number(b.attributes.customerPrice) - p.priceKRW) < Math.abs(Number(a.attributes.customerPrice) - p.priceKRW) ? b : a));
    const won = Number(best.attributes.customerPrice);
    if (won !== p.priceKRW) warnings.push(`${p.productId}: ₩${p.priceKRW} 가격점이 없어 가장 가까운 ₩${won} 로 잡았다 — 게임 카탈로그 표시 가격과 맞는지 본다`);
    await step(`가격 ₩${won} (${TERRITORY} 기준, 다른 나라는 자동)`, () => api("POST", "/v1/inAppPurchasePriceSchedules", {
      data: { type: "inAppPurchasePriceSchedules", relationships: { inAppPurchase: ref("inAppPurchases", id), baseTerritory: ref("territories", TERRITORY), manualPrices: { data: [{ type: "inAppPurchasePrices", id: "${price0}" }] } } },
      included: [{ type: "inAppPurchasePrices", id: "${price0}", attributes: { startDate: null }, relationships: { inAppPurchasePricePoint: ref("inAppPurchasePricePoints", best.id) } }],
    }));
  }

  const avail = await api("GET", `/v2/inAppPurchases/${id}/inAppPurchaseAvailability`, null, { allow404: true });
  if (!avail?.data?.id) {
    const all = await allTerritories();
    await step(`판매 국가 ${all.length}곳 + 새 국가 자동`, () => api("POST", "/v1/inAppPurchaseAvailabilities", { data: { type: "inAppPurchaseAvailabilities", attributes: { availableInNewTerritories: true }, relationships: { inAppPurchase: ref("inAppPurchases", id), availableTerritories: { data: all } } } }));
  }

  const review = await api("GET", `/v2/inAppPurchases/${id}/appStoreReviewScreenshot`, null, { allow404: true });
  if (!review?.data?.id && shot) {
    await step(`심사 스크린샷 ${basename(REVIEW_SHOT)}`, async () => {
      const r = (await api("POST", "/v1/inAppPurchaseAppStoreReviewScreenshots", { data: { type: "inAppPurchaseAppStoreReviewScreenshots", attributes: { fileName: basename(REVIEW_SHOT), fileSize: statSync(REVIEW_SHOT).size }, relationships: { inAppPurchaseV2: ref("inAppPurchases", id) } } })).data;
      for (const op of r.attributes.uploadOperations ?? []) {
        const headers = Object.fromEntries((op.requestHeaders ?? []).map((h) => [h.name, h.value]));
        const res = await fetch(op.url, { method: op.method, headers, body: shot.subarray(op.offset, op.offset + op.length) });
        if (!res.ok) throw new Error(`스크린샷 조각 올리기 실패 ${res.status}`);
      }
      await api("PATCH", `/v1/inAppPurchaseAppStoreReviewScreenshots/${r.id}`, { data: { type: "inAppPurchaseAppStoreReviewScreenshots", id: r.id, attributes: { uploaded: true, sourceFileChecksum: createHash("md5").update(shot).digest("hex") } } });
    });
  }
}

for (const w of warnings) console.log(`주의: ${w}`);
console.log(DRY ? "dry-run 끝 — 아무것도 바꾸지 않았다" : `끝 — ${made}건 추가. 첫 인앱 구입은 앱 버전 화면에서 골라 앱과 같이 심사에 낸다`);
