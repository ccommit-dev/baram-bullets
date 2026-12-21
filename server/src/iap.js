/**
 * 구글 플레이 인앱 구매 서버 검증 (2026-12-21) — POST /iap/verify { productId, purchaseToken }.
 * 루팅 기기에서 가짜 결제 결과(구매 토큰)를 만들어도 구글 서버에 그 토큰이 없으면 지급하지 않게 한다.
 *
 *   Android Publisher API v3 purchases.products.get (패키지 com.ccommit.barambullets)
 *   인증: 서비스 계정 JSON(Worker 시크릿 GOOGLE_PLAY_SA_JSON) → RS256 JWT(WebCrypto) → OAuth 액세스 토큰(만료 1분 전까지 재사용)
 *
 * 응답 — { status } 하나만 본다:
 *   200 valid        결제 완료된 진짜 구매(라이선스 테스트 구매 포함)
 *   200 invalid      구글에 없는 토큰 · 이 상품의 토큰이 아님 · 취소된 구매 · 이미 소비된 토큰(재사용)
 *   400 invalid      요청 모양이 틀림(진짜 구매 토큰일 수 없다)
 *   503 unavailable  시크릿 없음("not configured") · 권한 아직 없음(401/403) · 구글 장애 · 대기 중 결제 — 클라이언트는 지급을 미루고 다시 묻는다
 * 토큰 · 키 · 구글 오류 본문은 기록하지도 돌려주지도 않는다.
 */

const PACKAGE_NAME = "com.ccommit.barambullets";
const SCOPE = "https://www.googleapis.com/auth/androidpublisher";
const DEFAULT_TOKEN_URI = "https://oauth2.googleapis.com/token";
const API = "https://androidpublisher.googleapis.com/androidpublisher/v3/applications";
const PRODUCT_RE = /^[a-z0-9][a-z0-9_.]{0,63}$/;
const TOKEN_RE = /^[A-Za-z0-9._\-]{10,2048}$/;
const GOOGLE_TIMEOUT_MS = 8000;

/** 액세스 토큰 캐시 — 같은 isolate 안에서만. 키가 바뀌면(client_email) 새로 받는다 */
let cached = null;

const b64url = (bytes) => {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const b64urlText = (text) => b64url(new TextEncoder().encode(text));

function pemToPkcs8(pem) {
  const body = String(pem).replace(/-----(BEGIN|END) PRIVATE KEY-----/g, "").replace(/\s+/g, "");
  const raw = atob(body);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) out[i] = raw.charCodeAt(i);
  return out.buffer;
}

function readServiceAccount(env) {
  const text = env.GOOGLE_PLAY_SA_JSON;
  if (!text) return null;
  try {
    const sa = JSON.parse(text);
    return sa && sa.client_email && sa.private_key ? sa : null;
  } catch {
    return null;
  }
}

async function accessToken(sa, fetchImpl) {
  const now = Math.floor(Date.now() / 1000);
  if (cached && cached.email === sa.client_email && cached.exp - 60 > now) return cached.token;
  const tokenUri = sa.token_uri || DEFAULT_TOKEN_URI;
  const head = b64urlText(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = b64urlText(JSON.stringify({ iss: sa.client_email, scope: SCOPE, aud: tokenUri, iat: now, exp: now + 3600 }));
  const key = await crypto.subtle.importKey("pkcs8", pemToPkcs8(sa.private_key), { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(`${head}.${claims}`)));
  const res = await fetchImpl(tokenUri, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${head}.${claims}.${b64url(sig)}` }),
    signal: AbortSignal.timeout(GOOGLE_TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`oauth ${res.status}`);
  const data = await res.json();
  if (!data || typeof data.access_token !== "string") throw new Error("oauth body");
  cached = { email: sa.client_email, token: data.access_token, exp: now + (Number(data.expires_in) || 3600) };
  return cached.token;
}

/**
 * 구글에 묻고 판정한다. 예외를 던지지 않는다 — 모르는 것은 전부 unavailable(지급 보류 · 다시 묻기).
 * 반환 { status: "valid" | "invalid" | "unavailable", reason }
 */
export async function verifyPlayProduct(env, productId, purchaseToken, fetchImpl = fetch) {
  const sa = readServiceAccount(env);
  if (!sa) return { status: "unavailable", reason: "not configured" };
  let token;
  try {
    token = await accessToken(sa, fetchImpl);
  } catch {
    return { status: "unavailable", reason: "auth" };
  }
  let res;
  try {
    res = await fetchImpl(`${API}/${PACKAGE_NAME}/purchases/products/${encodeURIComponent(productId)}/tokens/${encodeURIComponent(purchaseToken)}`, {
      headers: { authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(GOOGLE_TIMEOUT_MS),
    });
  } catch {
    return { status: "unavailable", reason: "google unreachable" };
  }
  // 400 · 404 · 410 = 이 패키지 · 상품에 그런 토큰이 없다. 401 · 403 은 우리 쪽 권한 문제(새 서비스 계정은 몇 시간 403) — 사용자 탓으로 거절하지 않는다
  if (res.status === 400 || res.status === 404 || res.status === 410) return { status: "invalid", reason: "unknown token" };
  if (res.status === 401 || res.status === 403) {
    cached = null;
    return { status: "unavailable", reason: "permission" };
  }
  if (!res.ok) return { status: "unavailable", reason: `google ${res.status}` };
  let p;
  try {
    p = await res.json();
  } catch {
    return { status: "unavailable", reason: "google body" };
  }
  if (p && typeof p.productId === "string" && p.productId && p.productId !== productId) return { status: "invalid", reason: "product mismatch" };
  const state = Number(p?.purchaseState ?? 0);
  if (state === 2) return { status: "unavailable", reason: "pending" };
  if (state !== 0) return { status: "invalid", reason: "canceled" };
  // 클라이언트는 지급하기 전에 묻고, 지급한 뒤에야 소비한다 — 소비된 토큰이 다시 오면 남의 · 지난 토큰의 재사용이다
  if (Number(p?.consumptionState ?? 0) === 1) return { status: "invalid", reason: "consumed" };
  return { status: "valid", test: Number(p?.purchaseType) === 0 };
}

/** POST /iap/verify — 본문 모양을 확인하고 verifyPlayProduct 결과를 HTTP 로 */
export async function handleIapVerify(req, env, extraHeaders = {}) {
  const reply = (status, body) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...extraHeaders } });
  if (req.method !== "POST") return reply(405, { status: "invalid", reason: "POST only" });
  let body;
  try {
    const text = await req.text();
    if (text.length > 4096) return reply(400, { status: "invalid", reason: "bad request" });
    body = JSON.parse(text);
  } catch {
    return reply(400, { status: "invalid", reason: "bad request" });
  }
  const productId = typeof body?.productId === "string" ? body.productId : "";
  const purchaseToken = typeof body?.purchaseToken === "string" ? body.purchaseToken : "";
  if (!PRODUCT_RE.test(productId) || !TOKEN_RE.test(purchaseToken)) return reply(400, { status: "invalid", reason: "bad request" });
  const r = await verifyPlayProduct(env, productId, purchaseToken);
  return reply(r.status === "unavailable" ? 503 : 200, r);
}

/** 시험용 — 액세스 토큰 캐시 비우기 */
export function resetIapCache() {
  cached = null;
}
