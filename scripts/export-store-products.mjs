/**
 * 스토어 등록 데이터 내보내기 (2026-10-12, 2027-01-01 세 플랫폼 일원화) — 카탈로그(src/economy/productCatalog.ts)와 PLAY_PRODUCT_IDS 에서
 *   store/play-in-app-products.csv   플레이 콘솔 › 수익 창출 › 인앱 상품 › "가져오기" 형식 (관리형 상품 일괄 등록)
 *   store/toss-in-app-products.json  앱인토스 콘솔 › 인앱결제 › 상품 등록에 그대로 옮겨 적을 값 (토스는 가져오기가 없다)
 *   store/app-store-in-app-products.json  App Store Connect 인앱 구입 (2026-12-21) — scripts/asc-iap.mjs 가 이 파일대로 등록한다
 * 세 파일 모두 카탈로그 visible 이 true 인 상품만 올린다 — 앱에 실제로 없는 콘텐츠의 상품을 콘솔에 미리 등록하면
 * 심사에서 "화면에 없는 기능" 으로 걸릴 수 있다(iOS 2.1 거절 경험, 2027-01-01). 전에는 플레이 · 토스만 ALLIES_ON 같은
 * 플래그로 꺼진 상품(pack-wall · pack-rebirth · season-pass)까지 미리 올렸는데, 세 플랫폼을 같은 기준으로 맞췄다.
 * 콘솔 등록은 계정이 필요해 사람 몫이지만, 값을 손으로 옮기다 틀리는 일은 이 파일로 막는다.
 *   node scripts/export-store-products.mjs          파일을 쓴다
 *   node scripts/export-store-products.mjs --check  카탈로그와 다르면 1 로 끝난다 (verify-payments 가 부른다)
 */
import { build } from "esbuild";
import { mkdtempSync, writeFileSync, readFileSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const root = process.cwd().replace(/\\/g, "/");
const dir = mkdtempSync(join(tmpdir(), "store-export-"));
const entry = join(dir, "entry.ts");
writeFileSync(entry, [`export * as catalog from "${root}/src/economy/productCatalog";`, `export * as store from "${root}/src/payments/store";`].join("\n"));
await build({ entryPoints: [entry], bundle: true, format: "esm", platform: "neutral", outfile: join(dir, "out.mjs"), define: { "import.meta.env.BASE_URL": '"/"', "import.meta.env.DEV": "false", "import.meta.env.VITE_QA_BUILD": '""' }, logLevel: "error" });
const { catalog, store } = await import(pathToFileURL(join(dir, "out.mjs")).href);
rmSync(dir, { recursive: true, force: true });

const won = (displayPrice) => Number(String(displayPrice).replace(/[^0-9]/g, ""));
// visible 이 아닌 상품(예: ALLIES_ON 꺼진 pack-wall · pack-rebirth, 아직 없는 season-pass)은 세 콘솔 어디에도 올리지 않는다
const rows = store.PLAY_PRODUCT_IDS.map((id) => {
  // RAW_STORE_PRODUCTS(스킨 팩 적용 전 이름) — 이 파일로 콘솔에 올리는 이름이 실기기 화면 이름과 다르면(스킨 팩이 기본으로 켜진다) 안 된다.
  // 토스는 이 이름(상품명)으로 콘솔 sku 를 되찾는다(payments/tossIap.ts loadSkuMap) — 여기서 쓰는 이름과 정확히 같아야 한다.
  const p = catalog.RAW_STORE_PRODUCTS.find((x) => x.id === id);
  if (!p) throw new Error(`카탈로그에 없는 상품: ${id}`);
  return { id, p };
}).filter(({ p }) => p.visible === true).map(({ id, p }) => {
  for (const s of [p.name, p.description]) if (/[;\n"]/.test(s)) throw new Error(`${id}: 이름·설명에 ; 줄바꿈 " 은 못 쓴다 (CSV 로케일 칸 구분자)`);
  return { id, name: p.name, description: p.description, won: won(p.displayPrice), permanent: store.isPermanentProduct(id) };
});

// 플레이 콘솔 CSV: Product ID,Published State,Purchase Type,Auto Translate,Locale; Title; Description,Auto Fill Prices,Price,Pricing Template ID
// 가격은 마이크로 단위(₩2,900 → 2900000000). 소모성·영구 구분은 콘솔 유형이 아니라 앱이 소비 호출로 정한다(둘 다 managed_by_android).
const csvField = (s) => (/[,"]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
const csv = ["Product ID,Published State,Purchase Type,Auto Translate,Locale; Title; Description,Auto Fill Prices,Price,Pricing Template ID",
  ...rows.map((r) => [r.id.replace(/-/g, "_"), "published", "managed_by_android", "false", csvField(`ko_KR; ${r.name}; ${r.description}`), "true", String(r.won * 1_000_000), ""].join(","))].join("\n") + "\n";
const toss = JSON.stringify({
  note: "앱인토스 콘솔 › 인앱결제 › 상품 등록에 옮겨 적는 값. sku 는 참고용 — 실제 등록은 콘솔이 내부 ID를 따로 매긴다(코드가 고를 수 없다, 2027-01-01 확인). " +
    "상품명(name)은 콘솔에 적을 그대로, 토스 SDK 가 돌려주는 상품명과 이 값을 맞춰 코드가 콘솔 ID를 알아낸다(payments/tossIap.ts loadSkuMap) — 토씨 하나도 다르면 안 된다. " +
    "type: 영구 = 일회성(복원 가능), 소모성 = 소비 후 재구매.",
  // 광고 제거는 토스 광고 그룹 ID(VITE_TOSS_AD_GROUP_ID)를 받아 광고가 실제로 뜰 때 등록한다 — 광고 없는 앱에 광고 제거를 파는 꼴이었다(2026-12-18 점검 5/7). 받으면 이 거르기를 뺀다
  products: rows.filter((r) => r.id !== "remove-ads").map((r) => ({ sku: r.id, type: r.permanent ? "영구(일회성)" : "소모성", name: r.name, description: r.description, price: r.won, currency: "KRW" })),
}, null, 2) + "\n";

// App Store (2026-12-21). 표시 이름 30자 · 설명 45자 제한이 있어 카탈로그 설명 대신 짧은 글을 따로 둔다(ko · en-US).
// rows 가 이미 visible 인 상품만이라 여기서 따로 거르지 않는다.
// 광고 제거는 2026-12-31 부터 올린다 — 사냥터 왼쪽 아래 단추와 상점 바로가기 띠가 플랫폼과 상관없이 이 상품을 사게 해서 iOS 앱에서도 찾을 수 있다.
// iOS 엔 광고가 없으니 이 상품이 주는 것은 광고 보상 자리를 광고 없이 여는 것이다(rewardedAvailability "free"). 글도 그렇게 쓴다
const ASC_COPY = {
  "remove-ads": ["광고 제거", "광고 보상을 광고 없이 바로 받는 영구 혜택", "Remove Ads", "Claim ad rewards instantly, no ads, forever"],
  "gems-80": ["붉은 보석 8", "성장과 외형 구매에 쓰는 붉은 보석 8개", "Red Gems 8", "8 red gems for upgrades and looks"],
  "gems-450": ["붉은 보석 45", "붉은 보석 45개 (보너스 5개 포함)", "Red Gems 45", "45 red gems, 5 bonus gems included"],
  "gems-1200": ["붉은 보석 120", "붉은 보석 120개 (보너스 40개 포함)", "Red Gems 120", "120 red gems, 40 bonus gems included"],
  "adventurer-starter": ["초급 모험가 세트", "초반 성장 시간을 줄이는 입문 패키지", "Starter Adventurer Set", "A starter pack to speed up early growth"],
  "adventurer-mid": ["중급 모험가 세트", "스킬과 견갑 성장을 위한 패키지", "Adventurer Set II", "A pack for skill and shoulder gear growth"],
  "adventurer-advanced": ["고급 모험가 세트", "후반 장비와 스킬 성장을 위한 패키지", "Adventurer Set III", "A pack for late-game gear and skills"],
  "daily-deal": ["오늘의 보급", "하루 한 번 살 수 있는 보급품", "Daily Supply", "A supply pack you can buy once a day"],
  "weekend-pack": ["주말 보급 상자", "토요일과 일요일에 주 1회 살 수 있는 상자", "Weekend Supply Box", "Once a week on Saturday or Sunday"],
  "char-obsidian": ["캐릭터: 흑요석 검사", "전용 외형, 방치 효율 +1%p, 고유 스킬", "Hero: Obsidian Swordsman", "Unique look, +1%p idle gain, unique skill"],
  "char-dawn": ["캐릭터: 새벽의 무희", "전용 외형, 방치 시간 +30분, 고유 스킬", "Hero: Dawn Dancer", "Unique look, +30 min idle time, unique skill"],
  "char-ember": ["코스튬: 붉은 잔영", "전용 외형, 치명 확률 +1%p, 고유 스킬", "Costume: Ember Shade", "Unique look, +1%p crit chance, unique skill"],
  "char-frost": ["코스튬: 서리 무희", "전용 외형, 대장 시간 +1초, 고유 스킬", "Costume: Frost Dancer", "Unique look, +1s boss timer, unique skill"],
  "patron-30d": ["초원 후원 계약 30일", "30일 동안 매일 보석, 방치 시간 +2시간", "Steppe Patron 30 Days", "Daily gems and +2h idle time for 30 days"],
  "dodge-x3": ["초원 수비전 ×3 배속", "초원 수비전 전투를 3배 속도로", "Steppe Defense x3 Speed", "Play Steppe Defense battles at 3x speed"],
  "gate-fund": ["수비전 기금", "초원 수비전 단계를 깰 때마다 보석 지급", "Defense Fund", "Gems each time you clear a defense stage"],
  // 돌파 보급 5종(2027-01-02) — 벽·환생 등 적절한 타이밍에 한 번씩
  "deal-subutai": ["캐릭터: 수부타이", "전용 캐릭터, 방치 효율 +1%p, 고유 스킬", "Hero: Subutai", "Unique hero, +1%p idle gain, unique skill"],
  "deal-whitetiger": ["탈것: 백호", "최상급 탈것(SSSR), 사냥 골드·이동 속도 증가", "Mount: White Tiger", "Top-tier mount (SSSR), more gold and speed"],
  "deal-gobibear": ["펫: 아기 고비곰", "최고 등급 펫(UUR), 방치 배율 증가", "Pet: Baby Gobi Bear", "Top-tier pet (UUR), boosts idle multiplier"],
  "deal-cores": ["스킬 코어 10개", "스킬 배우기에 쓰는 스킬 코어 10개", "Skill Cores x10", "10 skill cores for learning skills"],
  "deal-fang": ["견갑: 용아 견갑", "팩 전용 전설 등급 견갑, 연속 공격·치명타 강화", "Shoulder: Fang Pauldron", "Exclusive legendary shoulder gear"],
};
const ascMissing = rows.filter((r) => !ASC_COPY[r.id]).map((r) => r.id);
if (ascMissing.length) throw new Error(`App Store 글(ASC_COPY)이 없는 상품: ${ascMissing.join(", ")}`);
for (const [id, [koN, koD, enN, enD]] of Object.entries(ASC_COPY)) {
  if (!rows.some((r) => r.id === id)) throw new Error(`ASC_COPY 에 올리지 않는 상품이 있다: ${id}`);
  for (const n of [koN, enN]) if ([...n].length < 2 || [...n].length > 30) throw new Error(`${id}: 표시 이름은 2~30자 (${n})`);
  for (const d of [koD, enD]) if ([...d].length > 45) throw new Error(`${id}: 설명은 45자 이하 (${d})`);
}
const appStore = JSON.stringify({
  note: "App Store Connect 인앱 구입. productId 는 플레이와 같은 밑줄 ID(앱이 같은 ID 로 묻는다). type 은 앱의 영구/소모 구분(PERMANENT_PRODUCT_IDS)을 따른다. 가격은 대한민국 기준이고 다른 나라는 App Store 가 맞춘다. 등록: scripts/asc-iap.mjs",
  products: rows.map((r) => {
    const [koN, koD, enN, enD] = ASC_COPY[r.id];
    return { productId: r.id.replace(/-/g, "_"), referenceName: `${r.name} (${r.id})`.slice(0, 64), type: r.permanent ? "NON_CONSUMABLE" : "CONSUMABLE", priceKRW: r.won, localizations: { ko: { name: koN, description: koD }, "en-US": { name: enN, description: enD } } };
  }),
}, null, 2) + "\n";

const files = { "store/play-in-app-products.csv": csv, "store/toss-in-app-products.json": toss, "store/app-store-in-app-products.json": appStore };
if (process.argv.includes("--check")) {
  const stale = Object.entries(files).filter(([f, body]) => !existsSync(f) || readFileSync(f, "utf8").replace(/\r\n/g, "\n") !== body);
  if (stale.length) { console.log("STALE " + stale.map(([f]) => f).join(", ") + " — node scripts/export-store-products.mjs"); process.exit(1); }
  console.log(`store export up to date (${rows.length} products)`);
} else {
  for (const [f, body] of Object.entries(files)) writeFileSync(f, body);
  console.log(`wrote ${Object.keys(files).join(", ")} (${rows.length} products)`);
}
