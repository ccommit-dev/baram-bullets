/**
 * 결제 로직 검증 (2026-10-02) — 진짜 결제는 플레이 내부 테스트 트랙·토스 샌드박스에서만 돈다. 여기서는 **가짜 스토어**로
 * 지급·완료 순서와 복구·복원·회수 규칙을 실제 소스(payments/*)로 확인한다.
 *   node scripts/verify-payments.mjs
 * 가짜: @apps-in-toss/web-framework(IAP · Storage) · @capgo/native-purchases(NativePurchases) — 테스트마다 globalThis 에 갈아 끼운다.
 */
import { build } from "esbuild";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const root = process.cwd().replace(/\\/g, "/");
const dir = mkdtempSync(join(tmpdir(), "payments-"));
writeFileSync(join(dir, "fake-toss.js"), `
export const IAP = new Proxy({}, { get: (_, k) => globalThis.__toss?.IAP?.[k] });
export const Storage = new Proxy({}, { get: (_, k) => globalThis.__toss?.Storage?.[k] });
export const GoogleAdMob = undefined;
`);
writeFileSync(join(dir, "fake-play.js"), `
export const NativePurchases = new Proxy({}, { get: (_, k) => globalThis.__play?.[k] });
export const PURCHASE_TYPE = { INAPP: "inapp", SUBS: "subs" };
`);
const entry = join(dir, "entry.ts");
writeFileSync(entry, [
  `export * as store from "${root}/src/payments/store";`,
  `export * as reconcile from "${root}/src/payments/reconcile";`,
  `export * as tossIap from "${root}/src/payments/tossIap";`,
  `export * as env from "${root}/src/payments/environment";`,
  `export * as prices from "${root}/src/payments/prices";`,
  `export * as prog from "${root}/src/progression/storage";`,
  `export * as catalog from "${root}/src/economy/productCatalog";`,
  `export * as fund from "${root}/src/economy/gateFund";`,
  `export * as moments from "${root}/src/economy/momentOffers";`,
].join("\n"));
const out = join(dir, "bundle.mjs");
// 서버 검증(payments/verify · 2026-12-21): 기존 시험은 전부 검증 주소 **없는** 번들로 돈다(= 예전 그대로인지). 주소가 있는 번들은 따로 만들어 끝에서 시험한다
const VERIFY_URL = "https://verify.test/iap/verify";
const outVerify = join(dir, "bundle-verify.mjs");
for (const [file, verifyUrl] of [[out, "undefined"], [outVerify, JSON.stringify(VERIFY_URL)]]) await build({
  entryPoints: [entry], bundle: true, format: "esm", outfile: file, platform: "node",
  define: { "import.meta.env.BASE_URL": '"/"', "import.meta.env.DEV": "false", "import.meta.env.PROD": "true", "import.meta.env.VITE_QA_BUILD": "undefined", "import.meta.env.VITE_TOSS_AD_GROUP_ID": "undefined", "import.meta.env.VITE_IAP_VERIFY_URL": verifyUrl },
  plugins: [{ name: "fakes", setup(b) {
    b.onResolve({ filter: /^@apps-in-toss\/web-framework$/ }, () => ({ path: join(dir, "fake-toss.js") }));
    b.onResolve({ filter: /^@capgo\/native-purchases$/ }, () => ({ path: join(dir, "fake-play.js") }));
  } }],
});

// ── 브라우저 흉내: localStorage(던지기 스위치 포함) · window ──
const mem = new Map();
let storageThrows = false;
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => { if (storageThrows) throw new Error("quota"); mem.set(k, String(v)); },
  removeItem: (k) => mem.delete(k),
  clear: () => mem.clear(),
  key: (i) => [...mem.keys()][i] ?? null,
  get length() { return mem.size; },
};
globalThis.window = globalThis;
globalThis.window.Capacitor = { isPluginAvailable: () => true };
globalThis.document ??= { createElement: () => ({ style: {}, getContext: () => null }), body: { appendChild() {}, removeChild() {} } };

const { store, reconcile, tossIap, env, prices, prog, catalog, fund, moments } = await import(pathToFileURL(out).href);
const V = await import(pathToFileURL(outVerify).href);
rmSync(dir, { recursive: true, force: true });

// 검증 서버 흉내 — 검증 주소로 가는 fetch 만 가로챈다. 주소 없는 번들은 한 번도 부르면 안 된다
const realFetch = globalThis.fetch;
const verifyCalls = [];
let verifyReply = async () => new Response(JSON.stringify({ status: "valid" }), { status: 200 });
globalThis.fetch = async (url, init) => {
  if (String(url) !== VERIFY_URL) return realFetch(url, init);
  verifyCalls.push(JSON.parse(init.body));
  return verifyReply();
};

let failed = 0;
const ok = (name, cond, detail = "") => { console.log(`${cond ? "PASS" : "FAIL"} ${name}${detail ? " — " + detail : ""}`); if (!cond) failed += 1; };
const H = "u1";
const P = () => prog.loadCharacterProgress(H);
const has = async (key) => (await P()).claimedRewards.includes(key);
// 콘솔 sku 해석(2027-01-01): 실제로는 reconcile 이 부팅 때 getProductItemList 로 한 번 먼저 받아 두니, 시험에서도
// 기본값으로 카탈로그 전체를 꽂아 둔다(sku = 카탈로그 id 로 단순화) — sku 해석 자체를 보는 시험만 따로 덮어쓴다
const defaultTossProducts = () => catalog.STORE_PRODUCTS.map((p) => ({ sku: p.id, displayName: p.name, displayAmount: p.displayPrice }));
const fresh = () => {
  mem.clear(); storageThrows = false;
  globalThis.__toss = { IAP: { getProductItemList: async () => ({ products: defaultTossProducts() }) } };
  globalThis.__play = {}; prices.setStorePrices(null); tossIap.resetTossSkuMapForTests();
};

// ── 카탈로그 ──
{
  const ids = catalog.STORE_PRODUCTS.map((p) => p.id).sort();
  const play = [...store.PLAY_PRODUCT_IDS].sort();
  ok("상품 ID: 카탈로그 = 스토어 등록 목록 (양방향)", JSON.stringify(ids) === JSON.stringify(play), `카탈로그만 ${ids.filter((i) => !play.includes(i)).join(",") || "-"} · 등록만 ${play.filter((i) => !ids.includes(i)).join(",") || "-"}`);
  ok("영구 상품 = 광고 제거 + 캐릭터 4종 + 성문 원정 기금 + 돌파 보급 4종, 시즌 패스·성문 수비 보급·스킬 코어는 소모성", JSON.stringify([...store.PERMANENT_PRODUCT_IDS].sort()) === JSON.stringify(["char-dawn", "char-ember", "char-frost", "char-obsidian", "deal-fang", "deal-gobibear", "deal-subutai", "deal-whitetiger", "dodge-x3", "gate-fund", "remove-ads"]) && store.isConsumableProduct("gate-supply") && store.isConsumableProduct("season-pass") && store.isConsumableProduct("deal-cores"), [...store.PERMANENT_PRODUCT_IDS].join(","));
}

// ── 진행도 갱신은 한 줄로 ──
{
  fresh();
  await Promise.all([1, 2, 3, 4, 5].map(() => prog.updateCharacterProgress(H, (c) => ({ ...c, redGems: c.redGems + 10 }))));
  ok("동시에 다섯 번 갱신해도 하나도 지워지지 않는다 (읽고·쓰기 사이 끼어들기 없음)", (await P()).redGems === 50, String((await P()).redGems));
}

// ── 읽기가 쓰지 않는다 · 레거시 합치기가 있어도 읽기와 지급이 겹쳐 지급이 사라지지 않는다 ──
// 저장소에 실제 지연(1~8ms)을 넣어 읽기·쓰기가 진짜로 엇갈리게 한다 — 동기 가짜로는 겹침이 생기지 않는다
{
  fresh();
  const slow = new Map();
  const wait = () => new Promise((r) => setTimeout(r, 1 + Math.floor(Math.random() * 8)));
  let writes = 0;
  globalThis.__toss.Storage = { getItem: async (k) => { await wait(); return slow.has(k) ? slow.get(k) : null; }, setItem: async (k, v) => { await wait(); writes += 1; slow.set(k, v); } };
  await prog.updateCharacterProgress(H, (c) => ({ ...c, redGems: 0 }));
  await new Promise((r) => setTimeout(r, 20));
  const w0 = writes;
  await P(); await P(); await P();
  ok("변화가 없으면 읽기는 저장하지 않는다", writes === w0, `읽기 3번에 쓰기 ${writes - w0}번`);
  slow.set("dodgebullets:coins:u3:" + H, "777");   // 미러 코인 키가 더 크면 읽을 때 합칠 것이 생긴다 (지금 단위 키 u3 — 예전 키는 단위 이전 때 한 번만 읽는다)
  const jobs = [];
  for (let i = 0; i < 6; i += 1) { jobs.push(P()); jobs.push(prog.updateCharacterProgress(H, (c) => ({ ...c, redGems: c.redGems + 100 }))); }
  await Promise.all(jobs);
  const after = await P();
  ok("읽기와 지급이 겹쳐도 지급 6번(+600)과 레거시 합치기(코인 777)가 모두 남는다", after.redGems === 600 && after.sharedCoins >= 777, `보석 ${after.redGems} 코인 ${after.sharedCoins}`);
  globalThis.__toss.Storage = undefined;
}

// ── 단위 낮추기 2차 (economy/units · 2026-11-10) · 보석 ÷10 (판 2) · 은화 ÷10 (판 3, 2026-11-18): 예전 단위 저장은 읽을 때 한 번만 바뀐다 ──
{
  fresh();
  const key = "dodgebullets:progression:v1:" + H, oldCoins = "dodgebullets:coins:" + H;
  const blank = await P();
  ok("단위: 새 계정은 지금 단위(판 번호 3)로 시작한다", blank.unitRev === 3 && blank.sharedCoins === 0 && blank.exp === 0);
  // 예전 단위 저장 — 판 번호 없음. 예전 필요 경험치(90L + 35L²)로 Lv 58 = 122,960 · Lv 59 = 127,145
  const old = { ...blank, exp: 123_456, level: 58, sharedCoins: 9_876_543, redGems: 1_234 };
  delete old.unitRev;
  mem.set(key, JSON.stringify(old));
  mem.set(oldCoins, "9876543");   // 예전 미러 키에는 옛 금액이 그대로 남아 있다
  const a = await P();
  ok("단위: 예전 저장은 지갑 ÷1000 · 경험치 ÷10 · 보석 ÷10(올림) · 레벨 그대로 · 판 번호 3", a.sharedCoins === 9_876 && a.exp === 12_345 && a.redGems === 124 && a.level === 58 && a.unitRev === 3, `코인 ${a.sharedCoins} 경험치 ${a.exp} 보석 ${a.redGems} Lv ${a.level} 판 ${a.unitRev}`);
  const stored = JSON.parse(mem.get(key));
  const b = await P(), c = await P();
  ok("단위: 바꾼 값이 저장되고 다시 읽어도 또 나누지 않는다 (예전 미러 키도 다시 보지 않는다)", stored.unitRev === 3 && stored.sharedCoins === 9_876 && stored.exp === 12_345 && stored.redGems === 124 && b.sharedCoins === 9_876 && c.exp === 12_345 && c.redGems === 124 && c.level === 58, `저장 ${stored.sharedCoins}/${stored.exp} 다시 ${c.sharedCoins}/${c.exp}`);
  // 예전 미러 키가 진행도보다 컸던 계정 — 예전에도 큰 쪽이 지갑이었다
  fresh();
  const low = { ...blank, sharedCoins: 1_000 }; delete low.unitRev;
  mem.set(key, JSON.stringify(low)); mem.set(oldCoins, "250000");
  const d = await P();
  ok("단위: 예전 미러 키가 더 컸으면 그 금액 ÷1000 이 지갑", d.sharedCoins === 250 && d.unitRev === 3, String(d.sharedCoins));
  // 진행도 저장 없이 예전 코인 키만 있던 계정
  fresh();
  mem.set(oldCoins, "50000");
  const e = await P();
  mem.set(oldCoins, "99999999");
  const f = await P();
  ok("단위: 진행도 없이 예전 코인 키만 있어도 ÷1000 · 판 번호가 붙은 뒤엔 예전 키를 무시한다", e.sharedCoins === 50 && e.unitRev === 3 && f.sharedCoins === 50, `${e.sharedCoins} → ${f.sharedCoins}`);
  // 판 1 저장(지갑 ÷100 · 경험치 ÷10 은 이미) — 보석 ÷10(올림) · 지갑 ÷10. 예전 코인 키를 다시 하한으로 보면 그 뒤에 쓴 지갑이 되살아난다. 결제 장부 · 열린 제안 보너스도 ÷10
  fresh();
  const rev1 = { ...blank, unitRev: 1, sharedCoins: 777, exp: 4_321, redGems: 2_045, claimedRewards: ["purchase:gems-450:T-9", "ledger:gems-450:T-9:900"], momentOffers: { "pack-wall": { kind: "wall", until: 9e12, bonusGems: 30, openedAt: 1 } } };
  mem.set(key, JSON.stringify(rev1)); mem.set(oldCoins, "99999999");
  const g = await P();
  ok("단위: 판 1 저장은 보석 ÷10(2045 → 205) · 지갑 ÷10(777 → 77) · 경험치 그대로 · 예전 코인 키 무시 · 장부 900 → 90 · 제안 보너스 30 → 3", g.redGems === 205 && g.sharedCoins === 77 && g.exp === 4_321 && g.unitRev === 3 && g.claimedRewards.includes("ledger:gems-450:T-9:90") && g.momentOffers["pack-wall"]?.bonusGems === 3, `보석 ${g.redGems} 지갑 ${g.sharedCoins} 경험치 ${g.exp} 장부 ${g.claimedRewards.filter((k) => k.startsWith("ledger:")).join()}`);
  ok("단위: 판 3 저장은 다시 나누지 않는다", (await P()).redGems === 205 && (await P()).sharedCoins === 77);
  // 판 2 저장(보석은 이미 ÷10) — 지갑만 ÷10. 판 2 단위 미러 키(u2)는 이번 한 번만 ÷10 하한(앱이 지갑을 바꿀 때마다 썼다)
  fresh();
  mem.set(key, JSON.stringify({ ...blank, unitRev: 2, sharedCoins: 5_000, redGems: 204 }));
  mem.set("dodgebullets:coins:u2:" + H, "8000");
  const h2 = await P();
  ok("단위: 판 2 저장은 지갑만 ÷10(5000 → 500, u2 미러 8000 → 800 하한) · 보석 그대로", h2.sharedCoins === 800 && h2.redGems === 204 && h2.unitRev === 3, `지갑 ${h2.sharedCoins} 보석 ${h2.redGems} 판 ${h2.unitRev}`);
  mem.set("dodgebullets:coins:u2:" + H, "99999");
  ok("단위: 판 3 이 된 뒤엔 u2 미러 키를 다시 보지 않는다", (await P()).sharedCoins === 800);
  // 지금 단위 미러 키는 계속 하한이다 (App 이 지갑이 바뀔 때마다 쓴다)
  mem.set("dodgebullets:coins:u3:" + H, "900");
  ok("단위: 지금 단위 미러 키(coins:u3)는 그대로 하한", (await P()).sharedCoins === 900);
}

// ── 웹: 판매 없음 ──
{
  fresh(); env.setPaymentEnvironment("web");
  const r = await store.buyWithStore(H, "gems-80");
  ok("웹: 결제 불가 · 유료 상품 숨김 (출시 빌드)", r.status === "unavailable" && !store.paymentsConfigured() && !store.paidStoreVisible(), r.status);
}

// ── 토스: 실시간 결제 ──
{
  fresh(); env.setPaymentEnvironment("toss");
  let grantedAtCallback = null;
  globalThis.__toss.IAP.createOneTimePurchaseOrder = ({ options, onEvent }) => {
    setTimeout(async () => {
      const r = await options.processProductGrant({ orderId: "T-1" });
      grantedAtCallback = r && (await has("purchase:gems-80:T-1"));
      onEvent({ type: "success", data: { orderId: "T-1" } });
    }, 0);
    return () => undefined;
  };
  const r = await store.buyWithStore(H, "gems-80");
  ok("토스: 지급 콜백은 저장이 확인된 뒤에만 true", grantedAtCallback === true);
  ok("토스: 결제 → 지급 1회", r.status === "granted" && (await P()).redGems > 0, `${r.status} · 보석 ${(await P()).redGems}`);
}

// ── 토스: 결제 후 지급 전에 앱이 죽었다 → 다음 실행에서 대기 주문을 지급하고 완료를 알린다 ──
{
  fresh(); env.setPaymentEnvironment("toss");
  let pending = [{ orderId: "T-2", sku: "gems-450" }];
  const completedCalls = [];
  let completeFails = false;
  Object.assign(globalThis.__toss.IAP, {
    getPendingOrders: async () => ({ orders: pending }),
    completeProductGrant: async ({ params }) => { completedCalls.push(params.orderId); if (!completeFails) pending = pending.filter((o) => o.orderId !== params.orderId); return !completeFails; },
    getCompletedOrRefundedOrders: async () => ({ hasNext: false, orders: [] }),
    getProductItemList: async () => ({ products: [{ sku: "gems-450", displayName: "붉은 보석 45", displayAmount: "7,500원" }] }),
  });
  const r1 = await reconcile.reconcileStore(H);
  const gems1 = (await P()).redGems;
  ok("토스 복구: 대기 주문을 한 번 지급하고 완료를 알린다", r1.granted === 1 && gems1 > 0 && completedCalls.join() === "T-2", `${JSON.stringify(r1)} · 완료 ${completedCalls.join()}`);
  const r2 = await reconcile.reconcileStore(H);
  ok("토스 복구: 다시 돌려도 아무것도 지급하지 않는다", r2.granted === 0 && (await P()).redGems === gems1 && completedCalls.length === 1, JSON.stringify(r2));
  pending = [{ orderId: "T-2", sku: "gems-450" }]; completeFails = true;
  const r3 = await reconcile.reconcileStore(H);
  ok("토스 복구: 완료 알림이 실패해 같은 주문이 또 와도 두 번 지급하지 않는다", r3.granted === 0 && (await P()).redGems === gems1 && completedCalls.length === 2, JSON.stringify(r3));
}

// ── 토스: 재설치 복원(영구 상품만, 페이지 끝까지) · 환불 회수 ──
{
  fresh(); env.setPaymentEnvironment("toss");
  let history = {
    k0: { hasNext: true, nextKey: "k2", orders: [{ orderId: "T-3", sku: "char-dawn", status: "COMPLETED" }, { orderId: "T-4", sku: "gems-80", status: "COMPLETED" }] },
    k2: { hasNext: false, orders: [{ orderId: "T-5", sku: "remove-ads", status: "COMPLETED" }] },
  };
  Object.assign(globalThis.__toss.IAP, {
    getPendingOrders: async () => ({ orders: [] }),
    completeProductGrant: async () => true,
    getCompletedOrRefundedOrders: async (p) => history[p?.key ?? "k0"],
    getProductItemList: async () => ({ products: [
      { sku: "gems-80", displayName: "붉은 보석 8", displayAmount: "1,500원" },
      { sku: "char-dawn", displayName: "캐릭터: 새벽의 무희", displayAmount: "5,900원" },
      { sku: "remove-ads", displayName: "광고 제거", displayAmount: "4,900원" },
    ] }),
  });
  await reconcile.reconcileStore(H);
  let p = await P();
  ok("토스 복원: 두 페이지의 영구 상품(캐릭터 · 광고 제거)을 되살린다", p.ownedCharacters.includes("dawn") && p.adFree === true, `chars ${p.ownedCharacters} adFree ${p.adFree}`);
  ok("토스 복원: 소모성(보석)은 재설치로 다시 생기지 않는다", !p.claimedRewards.includes("purchase:gems-80:T-4") && p.redGems === 0, `보석 ${p.redGems}`);
  ok("토스 가격: 콘솔 가격을 쓰고, 콘솔에 없는 상품은 팔지 않는다", prices.priceLabel({ id: "gems-80", displayPrice: "₩1,500" }) === "1,500원" && !prices.productOnSale("gems-450") && prices.productOnSale("char-dawn"));
  history = { k0: { hasNext: false, orders: [{ orderId: "T-5", sku: "remove-ads", status: "REFUNDED" }, { orderId: "T-3", sku: "char-dawn", status: "COMPLETED" }] } };
  const r = await reconcile.reconcileStore(H);
  p = await P();
  ok("토스 회수: 환불된 광고 제거를 거둔다", r.revoked === 1 && p.adFree === false && p.claimedRewards.includes("revoked:remove-ads:T-5"), JSON.stringify(r));
  history = { k0: { hasNext: false, orders: [{ orderId: "T-5", sku: "remove-ads", status: "COMPLETED" }] } };
  await reconcile.reconcileStore(H);
  ok("토스 회수: 회수한 주문은 나중에 다시 와도 지급하지 않는다", (await P()).adFree === false);
  history = { k0: { hasNext: true, nextKey: "k9", orders: [{ orderId: "T-3", sku: "char-dawn", status: "REFUNDED" }] }, k9: undefined };
  await reconcile.reconcileStore(H);
  ok("토스 회수: 페이지 하나라도 실패하면(불완전) 아무것도 거두지 않는다", (await P()).ownedCharacters.includes("dawn"));
  globalThis.__toss.IAP.getCompletedOrRefundedOrders = async () => undefined;   // 토스 앱 구버전
  globalThis.__toss.IAP.getPendingOrders = async () => undefined;
  const rOld = await reconcile.reconcileStore(H);
  ok("토스 구버전(조회가 undefined): 아무것도 하지 않는다", rOld.granted === 0 && rOld.revoked === 0 && (await P()).ownedCharacters.includes("dawn"));
}

// ── 토스: Storage 쓰기가 응답이 없어 localStorage 로 떨어지면 지급을 완료로 알리지 않는다 ──
{
  fresh(); env.setPaymentEnvironment("toss");
  const tossMap = new Map();
  globalThis.__toss.Storage = { getItem: async (k) => (tossMap.has(k) ? tossMap.get(k) : null), setItem: () => new Promise(() => undefined) };
  let callbackResult = null;
  globalThis.__toss.IAP.createOneTimePurchaseOrder = ({ options, onEvent }) => {
    setTimeout(async () => { callbackResult = await options.processProductGrant({ orderId: "T-9" }); onEvent({ type: "success", data: { orderId: "T-9" } }); }, 0);
    return () => undefined;
  };
  const r = await store.buyWithStore(H, "gems-80");
  ok("토스: 지급이 토스 Storage 에 남지 않았으면 콜백 false · 결과 대기(복구가 다시 지급)", callbackResult === false && r.status === "pending", `${callbackResult} · ${r.status}`);
  globalThis.__toss.Storage = undefined;
}

// ── 안드로이드: 결제 준비 전에는 "불러오는 중", 준비되면 상점이 다시 그려지고 보인다 (가격 목록을 못 받아도) ──
{
  fresh(); env.setPaymentEnvironment("android");
  const before = { visible: store.paidStoreVisible(), note: store.paidStoreNote() };
  let redraws = 0;
  const off = prices.onStorePricesChanged(() => { redraws += 1; });
  store.setBillingReady(true);
  off();
  ok("안드로이드: 준비 전 숨김 · '불러오는 중' 문구 (웹 문구가 아님)", before.visible === false && /불러오는 중/.test(before.note), JSON.stringify(before));
  ok("안드로이드: 결제가 준비되면 상점을 다시 그리고 유료 상품이 보인다", redraws === 1 && store.paidStoreVisible() === true, `다시 그림 ${redraws}`);
}

// ── 안드로이드: 실시간 결제 ──
{
  fresh(); env.setPaymentEnvironment("android"); store.setBillingReady(true);
  const calls = [];
  globalThis.__play = {
    purchaseProduct: async (o) => { calls.push(`buy:${o.productIdentifier}:ack=${o.autoAcknowledgePurchases}:consumable=${o.isConsumable}`); return { transactionId: "tok1", orderId: "GPA.1", productIdentifier: o.productIdentifier, purchaseToken: "tok1", purchaseState: "1" }; },
    consumePurchase: async (o) => { calls.push(`consume:${o.purchaseToken}:saved=${await has("purchase:gems-80:play:tok1")}`); },
    acknowledgePurchase: async (o) => { calls.push(`ack:${o.purchaseToken}`); },
  };
  const r = await store.buyWithStore(H, "gems-80");
  ok("플레이: 자동 승인·자동 소비를 끄고 산다 · 상품 ID 는 플레이 형식(밑줄)", calls[0] === "buy:gems_80:ack=false:consumable=false", calls[0]);
  ok("플레이: 소모성은 지급이 저장된 뒤에 소비한다", r.status === "granted" && calls[1] === "consume:tok1:saved=true" && !calls.some((c) => c.startsWith("ack:")), calls.join(" → "));
  calls.length = 0;
  globalThis.__play.purchaseProduct = async (o) => { calls.push("buy"); return { transactionId: "tok7", orderId: "GPA.7", productIdentifier: o.productIdentifier, purchaseToken: "tok7", purchaseState: "1", isAcknowledged: false }; };
  await store.buyWithStore(H, "char-ember");
  ok("플레이: 영구 상품은 소비하지 않고 승인한다", calls.join() === "buy,ack:tok7" && (await P()).ownedCharacters.includes("ember"), calls.join());
  calls.length = 0; storageThrows = true;
  globalThis.__play.purchaseProduct = async (o) => ({ transactionId: "tok8", orderId: "GPA.8", productIdentifier: o.productIdentifier, purchaseToken: "tok8", purchaseState: "1" });
  const rFail = await store.buyWithStore(H, "gems-450");
  storageThrows = false;
  ok("플레이: 저장이 실패하면 소비·승인하지 않는다(복구가 다시 지급, 아니면 3일 뒤 자동 환불)", rFail.status === "pending" && calls.length === 0, `${rFail.status} · ${calls.join()}`);
}

// ── 안드로이드: 지급 전에 죽은 구매 복구 · 대기 결제 · 환불 회수 ──
{
  fresh(); env.setPaymentEnvironment("android");
  const consumed = [];
  let owned = [{ transactionId: "tok2", orderId: "GPA.2", productIdentifier: "gems_450", purchaseToken: "tok2", purchaseState: "1" }, { transactionId: "tok3", orderId: "GPA.3", productIdentifier: "gems_80", purchaseToken: "tok3", purchaseState: "2" }];
  globalThis.__play = {
    getPurchases: async () => ({ purchases: owned }),
    getProducts: async (o) => ({ products: o.productIdentifiers.includes("gems_450") ? [{ identifier: "gems_450", priceString: "₩7,500" }] : [] }),
    consumePurchase: async (o) => { consumed.push(o.purchaseToken); },
    acknowledgePurchase: async () => undefined,
  };
  const r1 = await reconcile.reconcileStore(H);
  const gems1 = (await P()).redGems;
  ok("플레이 복구: 결제 완료된 구매를 한 번 지급하고 소비한다", r1.granted === 1 && gems1 > 0 && consumed.join() === "tok2", `${JSON.stringify(r1)} · 소비 ${consumed}`);
  ok("플레이 가격: 밑줄 ID(gems_450)로 묻고 받은 가격은 카탈로그 ID(gems-450)에 붙인다", prices.priceLabel({ id: "gems-450", displayPrice: "₩0" }) === "₩7,500", prices.priceLabel({ id: "gems-450", displayPrice: "₩0" }));
  ok("플레이 복구: 대기 중 결제(purchaseState 2)는 지급하지 않는다", !(await has("purchase:gems-80:play:tok3")));
  const r2 = await reconcile.reconcileStore(H);
  ok("플레이 복구: 소비가 실패해 같은 구매가 또 와도 두 번 지급하지 않는다", r2.granted === 0 && (await P()).redGems === gems1, JSON.stringify(r2));
  // 회수
  await prog.updateCharacterProgress(H, (c) => ({ ...c, adFree: true, ownedCharacters: [...c.ownedCharacters, "obsidian"], claimedRewards: [...c.claimedRewards, "purchase:remove-ads:play:tok9", "purchase:char-obsidian:qa-123"] }));
  owned = [{ transactionId: "tok9", orderId: "GPA.9", productIdentifier: "remove_ads", purchaseToken: "tok9", purchaseState: "1", isAcknowledged: true }];
  await reconcile.reconcileStore(H);
  ok("플레이 회수: 소유 목록에 있으면 그대로", (await P()).adFree === true);
  globalThis.__play.getPurchases = async () => { throw new Error("network"); };
  await reconcile.reconcileStore(H);
  ok("플레이 회수: 조회가 실패하면 아무것도 거두지 않는다", (await P()).adFree === true);
  owned = [];
  globalThis.__play.getPurchases = async () => ({ purchases: owned });
  const r3 = await reconcile.reconcileStore(H);
  const p3 = await P();
  ok("플레이 회수: 성공한 조회에서 사라진 영구 상품(환불)을 거두고, QA 지급은 건드리지 않는다", r3.revoked === 1 && p3.adFree === false && p3.ownedCharacters.includes("obsidian"), JSON.stringify(r3));
}

// ── iOS (2026-12-21): 같은 플러그인의 StoreKit 2 — transactionId 만 오고, 마무리는 acknowledgePurchase(=finish) 하나 ──
{
  globalThis.window.Capacitor = { isPluginAvailable: () => true, getPlatform: () => "ios" };
  ok("iOS: 네이티브 iOS 는 ios 환경, 안드로이드는 android, 웹은 web", env.detectPaymentEnvironment("mock", true, "ios") === "ios" && env.detectPaymentEnvironment("mock", true, "android") === "android" && env.detectPaymentEnvironment("mock", false, "web") === "web" && env.detectPaymentEnvironment("sdk", true, "ios") === "toss");
  fresh(); env.setPaymentEnvironment("ios");
  store.setBillingReady(false);
  const note0 = store.paidStoreNote();
  store.setBillingReady(true);
  ok("iOS: 결제를 못 쓰면 App Store 를 확인하라고 하고, 준비되면 유료 상품이 보인다", /App Store 확인/.test(note0) && store.paidStoreVisible() === true, note0);
  const calls = [];
  globalThis.__play = {
    purchaseProduct: async (o) => { calls.push(`buy:${o.productIdentifier}:ack=${o.autoAcknowledgePurchases}`); return { transactionId: "2000001", productIdentifier: o.productIdentifier }; },
    consumePurchase: async () => { calls.push("consume"); throw new Error("consumePurchase is only available on Android"); },
    acknowledgePurchase: async (o) => { calls.push(`finish:${o.purchaseToken}:saved=${(await P()).claimedRewards.some((k) => k.endsWith(`:ios:${o.purchaseToken}`))}`); },
  };
  const r = await store.buyWithStore(H, "gems-80");
  ok("iOS: 소모성도 지급이 저장된 뒤 finish(transactionId) — 안드로이드 전용 소비는 부르지 않는다 · 기록은 ios:", r.status === "granted" && calls.join() === "buy:gems_80:ack=false,finish:2000001:saved=true", calls.join(" → "));
  calls.length = 0;
  globalThis.__play.purchaseProduct = async (o) => { calls.push("buy"); return { transactionId: "2000002", productIdentifier: o.productIdentifier }; };
  await store.buyWithStore(H, "char-ember");
  ok("iOS: 영구 상품도 finish 하나", calls.join() === "buy,finish:2000002:saved=true" && (await P()).ownedCharacters.includes("ember") && (await has("purchase:char-ember:ios:2000002")), calls.join());
  calls.length = 0; storageThrows = true;
  globalThis.__play.purchaseProduct = async (o) => ({ transactionId: "2000003", productIdentifier: o.productIdentifier });
  const rFail = await store.buyWithStore(H, "gems-450");
  storageThrows = false;
  ok("iOS: 저장이 실패하면 finish 하지 않는다 (다음 실행에 다시 온다)", rFail.status === "pending" && calls.length === 0, `${rFail.status} · ${calls.join()}`);

  // 정산: 복원 · 환불 회수 · 실행 때 플러그인이 끝낸 거래 알림
  fresh(); env.setPaymentEnvironment("ios");
  let listener = null;
  let owned = [{ transactionId: "2000010", productIdentifier: "remove_ads" }, { transactionId: "2000011", productIdentifier: "char_dawn", revocationDate: "2026-12-20T00:00:00Z" }];
  globalThis.__play = {
    getPurchases: async () => ({ purchases: owned }),
    getProducts: async () => ({ products: [{ identifier: "gems_80", priceString: "₩1,500" }] }),
    acknowledgePurchase: async () => { throw new Error("Transaction not found or already finished"); },
    addListener: async (ev, cb) => { if (ev === "transactionUpdated") listener = cb; return { remove() {} }; },
  };
  const r1 = await reconcile.reconcileStore(H);
  const p1 = await P();
  ok("iOS 복원: 재설치 뒤 영구 상품(광고 제거)을 되살리고, 환불된 거래(revocationDate)는 지급하지 않는다", r1.granted === 1 && p1.adFree === true && !p1.ownedCharacters.includes("dawn"), JSON.stringify(r1));
  ok("iOS 가격: 앱스토어 가격을 카탈로그 ID 에 붙인다", prices.priceLabel({ id: "gems-80", displayPrice: "₩0" }) === "₩1,500");
  ok("iOS: 실행 때 끝난 거래 알림(transactionUpdated)을 한 번만 듣는다", typeof listener === "function");
  const g0 = (await P()).redGems;
  listener({ transactionId: "2000020", productIdentifier: "gems_450" });
  listener({ transactionId: "2000020", productIdentifier: "gems_450" });
  await new Promise((res) => setTimeout(res, 30));
  const g1 = (await P()).redGems;
  ok("iOS: 지급 전에 죽은 소모성은 알림으로 지급하고, 같은 거래가 두 번 와도 한 번만", g1 > g0 && (await has("purchase:gems-450:ios:2000020")) && (await P()).claimedRewards.filter((k) => k === "purchase:gems-450:ios:2000020").length === 1, `${g0} → ${g1}`);
  owned = [{ transactionId: "2000010", productIdentifier: "remove_ads", revocationDate: "2026-12-21T00:00:00Z" }];
  const r2 = await reconcile.reconcileStore(H);
  ok("iOS 회수: 환불(revocationDate)된 영구 상품을 거둔다", r2.revoked === 1 && (await P()).adFree === false, JSON.stringify(r2));
  globalThis.window.Capacitor = { isPluginAvailable: () => true };
}

// ── 리뷰 반영 (2026-10-02) ──
{
  // #6 플레이 대기 결제: 플러그인이 거부로 돌려준다 → "대기"
  fresh(); env.setPaymentEnvironment("android"); store.setBillingReady(true);
  globalThis.__play = { purchaseProduct: async () => { throw new Error("Purchase is pending"); } };
  const r = await store.buyWithStore(H, "gems-80");
  ok("플레이: 대기 중 결제는 취소가 아니라 '결제 확인 중' (리뷰 #6)", r.status === "pending", r.status);
}
{
  // #5 결제된 트리거 팩 두 번째 주문도 지급, QA 지급만 1회
  fresh();
  const base = await P();
  const w1 = store.applyPurchase(base, "pack-wall", "play:a", 0);
  const w2 = store.applyPurchase(w1.progress, "pack-wall", "play:b", 0);
  const q1 = store.applyPurchase(base, "pack-wall", "qa-1", 0);
  const q2 = store.applyPurchase(q1.progress, "pack-wall", "qa-2", 0);
  ok("결제된 트리거 팩 재주문은 지급한다 — 돈을 냈는데 못 받는 일이 없게 (리뷰 #5)", w1.applied && w2.applied, `${w1.applied}/${w2.applied}`);
  ok("QA 테스트 지급은 트리거 팩 1회 규칙을 지킨다", q1.applied && !q2.applied);
}
{
  // #4 스킬 코어는 진행도의 pendingSkillCores 로 — 호출부가 사냥터 저장에 직접 더하지 않는다
  fresh();
  const r = store.applyPurchase(await P(), "pack-rebirth", "play:c", 0);
  ok("결제 코어는 pendingSkillCores 에 쌓인다 (사냥터가 준비되면 옮긴다, 리뷰 #4)", r.progress.pendingSkillCores === 10 && r.cores === 10, String(r.progress.pendingSkillCores));
}
{
  // #1 지급 확인 읽기가 응답이 없으면 durable=false (로컬 사본을 '있다'로 착각하지 않는다)
  fresh(); env.setPaymentEnvironment("toss");
  const tossMap = new Map();
  let hangReads = false;
  globalThis.__toss.Storage = {
    getItem: (k) => (hangReads ? new Promise(() => undefined) : Promise.resolve(tossMap.has(k) ? tossMap.get(k) : null)),
    setItem: async (k, v) => { tossMap.set(k, v); },
  };
  await P();   // 진행도 레코드를 토스 쪽에 만든다
  let callback = null;
  globalThis.__toss.IAP.createOneTimePurchaseOrder = ({ options, onEvent }) => {
    setTimeout(async () => {
      // 지급 쓰기는 됐다고 치고, 그 뒤 확인 읽기부터 응답이 없다
      const origSet = globalThis.__toss.Storage.setItem;
      globalThis.__toss.Storage.setItem = async (k, v) => { await origSet(k, v); hangReads = true; };
      callback = await options.processProductGrant({ orderId: "T-H1" });
      onEvent({ type: "success", data: { orderId: "T-H1" } });
    }, 0);
    return () => undefined;
  };
  const r = await store.buyWithStore(H, "gems-80");
  ok("토스: 확인 읽기가 응답이 없으면 완료로 알리지 않는다 (리뷰 #1)", callback === false && r.status === "pending", `${callback} · ${r.status}`);
  // #2 읽기가 응답이 없으면 갱신을 멈춘다 — "새 유저"로 착각해 빈 진행도로 덮어쓰지 않는다
  const before = tossMap.get("dodgebullets:progression:v1:" + H);
  let threw = false;
  await prog.updateCharacterProgress(H, (c) => ({ ...c, redGems: c.redGems + 1 })).catch(() => { threw = true; });
  ok("토스: 진행도 읽기가 응답이 없으면 갱신을 멈추고 저장본을 건드리지 않는다 (리뷰 #2)", threw && tossMap.get("dodgebullets:progression:v1:" + H) === before);
  globalThis.__toss.Storage = undefined;
}
{
  // 복귀 정산이 실시간 결제보다 먼저 지급해도, 이번 결제는 "구매 완료"
  fresh(); env.setPaymentEnvironment("toss");
  globalThis.__toss.IAP.createOneTimePurchaseOrder = ({ options, onEvent }) => {
    setTimeout(async () => {
      ok("결제 시트가 떠 있는 동안 purchaseInFlight = true", store.purchaseInFlight() === true);
      await store.grantDurably(H, "gems-450", "T-RACE");   // 복귀 정산이 먼저 지급했다고 치자
      const ok2 = await options.processProductGrant({ orderId: "T-RACE" });
      onEvent({ type: "success", data: { orderId: "T-RACE" } });
      void ok2;
    }, 0);
    return () => undefined;
  };
  const r = await store.buyWithStore(H, "gems-450");
  ok("실시간 결제: 복귀 정산이 먼저 지급했어도 '구매 완료'로 보인다 (이미 지급 X)", r.status === "granted" && !store.purchaseInFlight(), r.status);
}

// ── 성문 방어 결제 (2026-10-02) ──
{
  fresh();
  const p0 = await P();
  {
    const x = store.applyPurchase(p0, "dodge-x3", "play:x3", 0);
    const back = store.revokePurchase(x.progress, "dodge-x3", "play:x3");
    ok("성문 ×3 배속(영구): 사면 dodgeSpeed3 · 환불하면 거둔다 · 패스·영구 묶음에 있다", x.applied && x.progress.dodgeSpeed3 === true && back.progress.dodgeSpeed3 === false && catalog.PAID_GROUPS.find((g) => g.id === "pass").ids.includes("dodge-x3"));
  }
  ok("성문 수비 보급은 카탈로그·스토어 목록에서 뺐다 (2026-10-08 BM 간결화)", !catalog.STORE_PRODUCTS.some((p) => p.id === "gate-supply") && !store.PLAY_PRODUCT_IDS.includes("gate-supply") && store.purchaseGrant("gate-supply") === null);
  // 기금: 산 뒤 이미 깬 단계는 바로 받고, 못 깬 단계는 못 받는다 · 두 번 받지 못한다
  const withStars = { ...p0, dodgeStars: { "0": 3, "1": 2, "2": 1 } };
  ok("기금: 사기 전에는 받을 수 없다", fund.claimGateFundTier(withStars, "s1").gems === 0);
  ok("기금: 사기 전 화면의 '바로 받는 몫' = 깬 단계 합 (10+15+25+별 6개 30)", fund.gateFundReadyGems(withStars) === 80, String(fund.gateFundReadyGems(withStars)));
  const bought = store.applyPurchase(withStars, "gate-fund", "play:f1", 0).progress;
  const c1 = fund.claimGateFundTier(bought, "s3");
  const c2 = fund.claimGateFundTier(c1.progress, "s3");
  const c3 = fund.claimGateFundTier(c1.progress, "s4");
  ok("기금: 깬 단계 수령 · 중복 수령 없음 · 못 깬 단계 불가", bought.gateFund.paid && c1.gems === 25 && c2.gems === 0 && c3.gems === 0);
  ok("기금 합계 300(장 대장 다섯 단계 2026-12-21) · 같은 금액 보석팩(8개, ₩1,500) 대비 ×5.7", fund.GATE_FUND_TOTAL_GEMS === 300 && Math.abs(fund.gemValueRatio(300, "₩9,900", "₩1,500", 8) - 5.68) < 0.01, String(fund.gemValueRatio(300, "₩9,900", "₩1,500", 8)));
  ok("보석팩 보너스 %: 450 개 +12% · 1,200 개 +50% · 통화가 다르면 계산 안 함", fund.gemPackBonusPercent(450, "₩7,500", "₩1,500", 80) === 12 && fund.gemPackBonusPercent(1200, "₩15,000", "₩1,500", 80) === 50 && fund.gemPackBonusPercent(1200, "$12.99", "₩1,500", 80) === null);
  // 환불: 남은 단계만 거둔다
  const refunded = store.revokePurchase(c1.progress, "gate-fund", "play:f1").progress;
  ok("기금 환불: 기금을 거두되 이미 받은 보석은 그대로", refunded.gateFund.paid === false && refunded.redGems === c1.progress.redGems && refunded.gateFund.claimed.includes("s3"));
}
{
  // 토스: 재설치 때 기금 복원(영구) · 환불된 소모성은 그 주문의 보석만 거둔다 · 장부 없는 옛 지급은 건드리지 않는다
  fresh(); env.setPaymentEnvironment("toss");
  await prog.updateCharacterProgress(H, (c) => store.applyPurchase(c, "gems-450", "T-L1", 0).progress);   // 첫 구매 2배 → 90
  await prog.updateCharacterProgress(H, (c) => ({ ...c, redGems: c.redGems + 50, claimedRewards: [...c.claimedRewards, "purchase:gems-80:T-OLD"] }));   // 장부 없는 옛 지급
  const before = (await P()).redGems;
  Object.assign(globalThis.__toss.IAP, {
    getPendingOrders: async () => ({ orders: [] }),
    completeProductGrant: async () => true,
    getProductItemList: async () => ({ products: [
      { sku: "gems-450", displayName: "붉은 보석 45", displayAmount: "7,500원" },
      { sku: "gems-80", displayName: "붉은 보석 8", displayAmount: "1,500원" },
      { sku: "gate-fund", displayName: "수비전 기금", displayAmount: "9,900원" },
    ] }),
    getCompletedOrRefundedOrders: async () => ({ hasNext: false, orders: [
      { orderId: "T-L1", sku: "gems-450", status: "REFUNDED" },
      { orderId: "T-OLD", sku: "gems-80", status: "REFUNDED" },
      { orderId: "T-F1", sku: "gate-fund", status: "COMPLETED" },
    ] }),
  });
  const r = await reconcile.reconcileStore(H);
  const after = await P();
  ok("토스 소모성 환불: 그 주문이 준 보석(첫 구매 2배 포함 90)만 거둔다", after.redGems === before - 90 && after.claimedRewards.includes("revoked:gems-450:T-L1"), `${before} → ${after.redGems}`);
  ok("토스 소모성 환불: 장부 없는 옛 지급은 거두지 않는다", !after.claimedRewards.includes("revoked:gems-80:T-OLD"));
  ok("토스: 재설치 때 성문 원정 기금(영구)을 되살린다", after.gateFund.paid === true && r.granted === 1, JSON.stringify(r));
  await reconcile.reconcileStore(H);
  ok("토스 소모성 환불: 다시 돌려도 두 번 거두지 않는다", (await P()).redGems === after.redGems);
}
{
  // 송사리 모델 (2026-10-08): 오늘의 보급·주말 보급 — 결제된 주문은 한도와 무관하게 지급하고, 한도 키(deal:)는 하루/주에 하나만
  fresh();
  const p0 = await P();
  const sat = Date.UTC(2026, 9, 10, 3);
  const a = store.applyPurchase(p0, "daily-deal", "play:dd1", sat);
  const b = store.applyPurchase(a.progress, "daily-deal", "play:dd2", sat + 1000);
  const dealKeys = b.progress.claimedRewards.filter((k) => k.startsWith("deal:daily-deal:"));
  ok("오늘의 보급 결제 2건: 둘 다 지급(보석 8·은화 600) · deal 키는 하루 1개", a.applied && b.applied && b.progress.redGems === p0.redGems + 8 && b.progress.sharedCoins === p0.sharedCoins + 600 && dealKeys.length === 1, dealKeys.join(","));
  const w = store.applyPurchase(p0, "weekend-pack", "play:wk1", sat);
  ok("주말 보급 결제: 보석 30 · 강화석 60 · 가속 24h · 환불 장부(ledger) 기록", w.applied && w.progress.redGems === p0.redGems + 30 && w.progress.enhancementMaterials === p0.enhancementMaterials + 60 && w.progress.idleBoostUntil === sat + 24 * 3600000 && w.progress.claimedRewards.includes("ledger:weekend-pack:play:wk1:30"));
  // 중급 · 고급 모험가는 2026-12-18 다시 판다(사용자: "초보자/중급/고급 패키지") — 개척 축하 · 성문 수비 보급만 계속 없다
  ok("카탈로그 묶음: 광고 제거 묶음이 첫 번째(2026-11-02) · 매일·주말이 그다음 · 개척 축하·성문 수비 보급 없음 · 중급/고급 모험가 있음", catalog.PAID_GROUPS[0].ids.join(",") === "remove-ads" && catalog.PAID_GROUPS[1].ids.join(",") === "daily-deal,weekend-pack" && ["pack-pioneer", "gate-supply"].every((id) => !store.PLAY_PRODUCT_IDS.includes(id)) && ["adventurer-mid", "adventurer-advanced"].every((id) => store.PLAY_PRODUCT_IDS.includes(id)));
}

// ── 서버 검증 (2026-12-21) — 검증 주소가 없으면 예전 그대로, 있으면 지급 전에 묻고 invalid · 응답 없음은 지급 · 승인하지 않는다 ──
{
  ok("검증 주소 없음: 위의 플레이 · iOS 시험 내내 검증 서버를 한 번도 부르지 않았다(예전 그대로)", verifyCalls.length === 0, `${verifyCalls.length}번`);
  globalThis.window.Capacitor = { isPluginAvailable: () => true, getPlatform: () => "android" };
  const reply = (status, body) => async () => new Response(JSON.stringify(body), { status });
  const freshV = () => { fresh(); V.prices.setStorePrices(null); V.env.setPaymentEnvironment("android"); V.store.setBillingReady(true); verifyCalls.length = 0; };
  const hasV = async (key) => (await V.prog.loadCharacterProgress(H)).claimedRewards.includes(key);
  const calls = [];
  const play = (tok) => ({
    purchaseProduct: async (o) => { calls.push("buy"); return { transactionId: tok, orderId: "GPA.v", productIdentifier: o.productIdentifier, purchaseToken: tok, purchaseState: "1", isAcknowledged: false }; },
    consumePurchase: async (o) => { calls.push(`consume:${o.purchaseToken}`); },
    acknowledgePurchase: async (o) => { calls.push(`ack:${o.purchaseToken}`); },
  });

  // 실시간 — valid
  freshV(); calls.length = 0; globalThis.__play = play("tokV1"); verifyReply = reply(200, { status: "valid" });
  const rValid = await V.store.buyWithStore(H, "gems-80");
  ok("검증 valid: 플레이 SKU(gems_80)와 구매 토큰을 묻고, 지급 · 저장 뒤 소비한다", rValid.status === "granted" && verifyCalls.length === 1 && verifyCalls[0].productId === "gems_80" && verifyCalls[0].purchaseToken === "tokV1" && (await hasV("purchase:gems-80:play:tokV1")) && calls.join() === "buy,consume:tokV1", `${rValid.status} · ${calls.join()} · ${JSON.stringify(verifyCalls)}`);

  // 실시간 — invalid · 503 · 네트워크 오류 · 깨진 응답: 지급 · 소비 · 승인 모두 없음 (토큰은 경우마다 따로 — invalid 토큰은 그 실행 동안 기억된다)
  let n = 0;
  for (const [label, rep2, want] of [
    ["invalid", reply(200, { status: "invalid", reason: "unknown token" }), "cancelled"],
    ["503 미설정", reply(503, { status: "unavailable", reason: "not configured" }), "pending"],
    ["네트워크 오류", async () => { throw new TypeError("network"); }, "pending"],
    ["깨진 응답", async () => new Response("<html>bad gateway</html>", { status: 502 }), "pending"],
  ]) {
    freshV(); calls.length = 0; globalThis.__play = play(`tokX${(n += 1)}`); verifyReply = rep2;
    const r = await V.store.buyWithStore(H, "remove-ads");
    const p = await V.prog.loadCharacterProgress(H);
    ok(`검증 ${label}: 지급하지 않고 승인 · 소비도 하지 않는다 (결과 ${want})`, r.status === want && !p.adFree && !p.claimedRewards.some((k) => k.startsWith("purchase:remove-ads:")) && calls.join() === "buy", `${r.status} · ${calls.join()}`);
  }

  // 복구 — 응답이 없으면 지급 · 소비하지 않고 두었다가, 다음 정산에서 valid 면 지급 · 소비
  freshV(); calls.length = 0;
  globalThis.__play = { ...play("-"), getPurchases: async () => ({ purchases: [{ transactionId: "tokR", productIdentifier: "gems_450", purchaseToken: "tokR", purchaseState: "1", isAcknowledged: false }] }), getProducts: async () => ({ products: [] }) };
  verifyReply = reply(503, { status: "unavailable", reason: "google 500" });
  const r1 = await V.reconcile.reconcileStore(H);
  ok("검증 복구 · 응답 없음: 지급 · 소비하지 않는다(다음 정산이 다시 묻는다)", r1.granted === 0 && !(await hasV("purchase:gems-450:play:tokR")) && calls.length === 0 && verifyCalls.length === 1 && verifyCalls[0].productId === "gems_450", `${JSON.stringify(r1)} · ${calls.join()}`);
  verifyReply = reply(200, { status: "valid" });
  const r2 = await V.reconcile.reconcileStore(H);
  ok("검증 복구 · 다음 정산에서 valid: 지급하고 소비한다", r2.granted === 1 && (await hasV("purchase:gems-450:play:tokR")) && calls.join() === "consume:tokR", `${JSON.stringify(r2)} · ${calls.join()}`);

  // 복구 — invalid(가짜 영구 상품): 지급 · 승인하지 않고, 같은 실행에서는 다시 묻지 않는다
  freshV(); calls.length = 0;
  globalThis.__play = { ...play("-"), getPurchases: async () => ({ purchases: [{ transactionId: "tokF", productIdentifier: "remove_ads", purchaseToken: "tokF", purchaseState: "1", isAcknowledged: true }] }), getProducts: async () => ({ products: [] }) };
  verifyReply = reply(200, { status: "invalid", reason: "unknown token" });
  await V.reconcile.reconcileStore(H);
  await V.reconcile.reconcileStore(H);
  const pF = await V.prog.loadCharacterProgress(H);
  ok("검증 복구 · invalid: 가짜 영구 상품을 복원하지 않고 승인하지 않는다 · 같은 실행에서 다시 묻지 않는다", !pF.adFree && !pF.claimedRewards.some((k) => k.startsWith("purchase:remove-ads:")) && calls.length === 0 && verifyCalls.length === 1, `${calls.join()} · 물음 ${verifyCalls.length}`);

  // 복구 — 이미 지급 기록이 있는 영구 상품은 묻지 않는다(실행 · 복귀마다 서버를 부르지 않게)
  freshV(); calls.length = 0;
  await V.prog.updateCharacterProgress(H, (c) => ({ ...c, adFree: true, claimedRewards: [...c.claimedRewards, "purchase:remove-ads:play:tokOld"] }));
  globalThis.__play = { ...play("-"), getPurchases: async () => ({ purchases: [{ transactionId: "tokOld", productIdentifier: "remove_ads", purchaseToken: "tokOld", purchaseState: "1", isAcknowledged: true }] }), getProducts: async () => ({ products: [] }) };
  verifyReply = reply(503, { status: "unavailable" });
  await V.reconcile.reconcileStore(H);
  ok("검증 복구: 이미 지급한 영구 상품은 서버에 묻지 않고 그대로 둔다", verifyCalls.length === 0 && (await V.prog.loadCharacterProgress(H)).adFree === true, `물음 ${verifyCalls.length}`);

  // iOS — Worker 는 구글 플레이만 안다: 검증 주소가 있어도 묻지 않는다
  globalThis.window.Capacitor = { isPluginAvailable: () => true, getPlatform: () => "ios" };
  freshV(); V.env.setPaymentEnvironment("ios"); calls.length = 0; globalThis.__play = play("777"); verifyReply = reply(503, { status: "unavailable" });
  const rIos = await V.store.buyWithStore(H, "gems-80");
  ok("검증: iOS 는 검증 주소가 있어도 묻지 않는다(예전 그대로 지급 · 마무리)", rIos.status === "granted" && verifyCalls.length === 0, `${rIos.status} · 물음 ${verifyCalls.length}`);
  globalThis.window.Capacitor = { isPluginAvailable: () => true };
}

// ── 서버 검증 Worker (server/src/iap.js) — 가짜 구글로 판정 · 인증 · 응답 모양 ──
{
  const { generateKeyPairSync, createVerify } = await import("node:crypto");
  const iap = await import(pathToFileURL(`${root}/server/src/iap.js`).href);
  const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048, privateKeyEncoding: { type: "pkcs8", format: "pem" }, publicKeyEncoding: { type: "spki", format: "pem" } });
  const env = { GOOGLE_PLAY_SA_JSON: JSON.stringify({ client_email: "sa@test.iam.example", private_key: privateKey, token_uri: "https://oauth.test/token" }) };
  let oauth = 0, jwtOk = false, google = { status: 200, body: { purchaseState: 0, consumptionState: 0, purchaseType: 0 } }, lastApi = "";
  const outer = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    const u = String(url);
    if (u === "https://oauth.test/token") {
      oauth += 1;
      const [h, c, sig] = new URLSearchParams(String(init.body)).get("assertion").split(".");
      const claims = JSON.parse(Buffer.from(c, "base64url").toString());
      jwtOk = createVerify("RSA-SHA256").update(`${h}.${c}`).verify(publicKey, Buffer.from(sig, "base64url")) && claims.scope === "https://www.googleapis.com/auth/androidpublisher" && claims.aud === "https://oauth.test/token";
      return new Response(JSON.stringify({ access_token: "at-1", expires_in: 3600 }), { status: 200 });
    }
    if (u.startsWith("https://androidpublisher.googleapis.com/")) { lastApi = u; return new Response(JSON.stringify(google.body), { status: google.status }); }
    return outer(url, init);
  };
  const call = async (e, body) => { const res = await iap.handleIapVerify(new Request("https://w.test/iap/verify", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) }), e); const text = await res.text(); return { code: res.status, body: JSON.parse(text), text }; };
  const good = { productId: "remove_ads", purchaseToken: "tok.SECRET-123456" };
  try {
    iap.resetIapCache();
    const nc = await call({}, good);
    ok("Worker: 시크릿이 없으면 503 not configured", nc.code === 503 && nc.body.status === "unavailable" && nc.body.reason === "not configured", JSON.stringify(nc.body));
    const v = await call(env, good);
    ok("Worker: 서비스 계정 JWT(RS256) 서명이 맞고, 패키지 · 상품 · 토큰으로 구글에 묻는다 → valid", v.code === 200 && v.body.status === "valid" && jwtOk && lastApi.endsWith("/applications/com.ccommit.barambullets/purchases/products/remove_ads/tokens/tok.SECRET-123456"), `${v.code} ${JSON.stringify(v.body)} jwt=${jwtOk}`);
    await call(env, good);
    ok("Worker: 액세스 토큰은 다시 받지 않는다(캐시)", oauth === 1, `oauth ${oauth}번`);
    const cases = [
      ["구글 404(없는 토큰)", { status: 404, body: { error: { message: "x" } } }, 200, "invalid"],
      ["구글 400", { status: 400, body: {} }, 200, "invalid"],
      ["구글 403(권한 아직 없음) — 거절하지 않는다", { status: 403, body: {} }, 503, "unavailable"],
      ["구글 500", { status: 500, body: {} }, 503, "unavailable"],
      ["취소된 구매(purchaseState 1)", { status: 200, body: { purchaseState: 1 } }, 200, "invalid"],
      ["대기 중 결제(purchaseState 2)", { status: 200, body: { purchaseState: 2 } }, 503, "unavailable"],
      ["이미 소비된 토큰(재사용)", { status: 200, body: { purchaseState: 0, consumptionState: 1 } }, 200, "invalid"],
      ["다른 상품의 토큰", { status: 200, body: { purchaseState: 0, productId: "gems_80" } }, 200, "invalid"],
    ];
    for (const [label, g, code, status] of cases) {
      google = g;
      const r = await call(env, good);
      ok(`Worker: ${label} → ${code} ${status}`, r.code === code && r.body.status === status && !r.text.includes("SECRET"), `${r.code} ${JSON.stringify(r.body)}`);
    }
    const bad = await call(env, "not json");
    const badId = await call(env, { productId: "../x", purchaseToken: "tok.SECRET-123456" });
    ok("Worker: 모양이 틀린 요청은 구글에 묻지 않고 400 invalid", bad.code === 400 && badId.code === 400 && badId.body.status === "invalid");
  } finally {
    globalThis.fetch = outer;
  }
}

{
  // 콘솔 등록 데이터(store/play-in-app-products.csv · toss-in-app-products.json)가 카탈로그·PLAY_PRODUCT_IDS 와 같은가 (2026-10-12)
  const r = spawnSync(process.execPath, ["scripts/export-store-products.mjs", "--check"], { encoding: "utf8" });
  ok("스토어 등록 데이터(플레이 CSV · 토스 JSON)가 카탈로그와 같다 — 다르면 node scripts/export-store-products.mjs", r.status === 0, (r.stdout + r.stderr).trim().split("\n").pop());
  // 사이트 확률 공시(docs/rates.html)가 게임 뽑기 표와 같은가 (2026-12-18 게임산업법 — 홈페이지에도 표시)
  const rr = spawnSync(process.execPath, ["scripts/export-rates-page.mjs", "--check"], { encoding: "utf8" });
  ok("사이트 확률 공시(docs/rates.html)가 게임 뽑기 표와 같다 — 다르면 node scripts/export-rates-page.mjs", rr.status === 0, (rr.stdout + rr.stderr).trim().split("\n").pop());
}

console.log(failed ? `${failed} FAIL` : "ALL PASS");
process.exit(failed ? 1 : 0);
