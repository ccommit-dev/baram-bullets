import { skinTable } from "../skin/skinPack";
import { ALLIES_ON } from "../progression/contentCut";
import { SEASON_PAID_SUMMARY } from "./seasonPass";
import { BEAT_ON } from "../beat/beatOn";
export type ProductKind = "consumable" | "bundle" | "entitlement";

/** 진행도 트리거 패키지 (H) — 조건을 만족한 뒤에만 1회 노출·구매 */
export type PackageTrigger = "pioneer" | "wall" | "rebirth";

export type StoreProduct = {
  id: string;
  kind: ProductKind;
  name: string;
  description: string;
  displayPrice: string;
  badge?: string;
  contents: string[];
  visible: boolean;
  /** 있으면 트리거 조건을 만족할 때만 패키지 탭에 노출된다 */
  trigger?: PackageTrigger;
};

/** 트리거 조건 — 개척 2지역 이상 · 벽을 한 번이라도 만남 · 환생 1회 이상 */
export function packageTriggered(trigger: PackageTrigger, progress: { pioneeredArea: number; wallAreas: string[]; rebirthCount: number }): boolean {
  if (trigger === "pioneer") return progress.pioneeredArea >= 2;
  if (trigger === "wall") return progress.wallAreas.length > 0;
  return progress.rebirthCount >= 1;
}

/** 첫 구매 2배 대상 (H) — 보석팩 3종, 팩마다 1회 */
export const FIRST_DOUBLE_IDS = ["gems-80", "gems-450", "gems-1200"] as const;

/**
 * ₩ 카탈로그 (2026-10-08 간결화, 브런치 "모바일 게임 BM/과금 기획 가이드" 송사리 모델: 하루 1천원 · 주말 5천원 · 월 패스 + 광고)
 *   매일·주말   오늘의 보급 ₩1,000(1일 1회) · 주말 보급 ₩5,000(토·일, 주 1회)
 *   보석        80 / 450 / 1,200 — 팩마다 첫 구매 2배
 *   패스·영구   후원 계약 30일 · 광고 제거 · 성문 원정 기금
 *   1회 한정    입문 세트 · 벽 돌파 · 환생 (순간 제안)
 *   외형        캐릭터 2 · 코스튬 2 — 성능 차이는 거의 없다 (한정 아이템은 외형만, 가이드 5.4)
 * 뺀 것: 중급·고급 모험가 세트(보석팩과 겹침) · 개척 축하 세트(오늘의 보급과 겹침) · 성문 수비 보급(보석+인장 조합이라 가치가 안 보였다)
 */
// 팩 이름표(skinTable, 2026-12-11) — 캐릭터 · 코스튬 상품이 팩의 외형 이름(흑영 닌자 · 황금 기사 …)으로 보이게. 스토어 등록 글(export-store-products)은
// 팩 없이 읽어 그대로 → 콘솔(토스)에도 그 이름으로 올라간다. 그래서 RAW_STORE_PRODUCTS(이 이름 그대로)를 따로 두고, 토스 IAP sku 해석
// (payments/tossIap)은 화면용 STORE_PRODUCTS 대신 이걸로 맞춘다 — 안 그러면 스킨 팩이 기본으로 켜진(skinPack.ts DEFAULT_SKIN_PACK) 실기기에서
// 화면 이름("만두하이 카툰")과 콘솔에 등록한 이름("새벽의 무희")이 달라 상품을 못 찾는다(2027-01-01 토스 콘솔 실등록 중 발견)
export const RAW_STORE_PRODUCTS: StoreProduct[] = [
  { id: "gems-80", kind: "consumable", name: "붉은 보석 8", description: "성장 선택권과 외형 구매에 사용", displayPrice: "₩1,500", contents: ["붉은 보석 ×8"], visible: true },
  { id: "gems-450", kind: "consumable", name: "붉은 보석 45", description: "보너스 5개 포함", displayPrice: "₩7,500", badge: "인기", contents: ["붉은 보석 ×45"], visible: true },
  { id: "gems-1200", kind: "consumable", name: "붉은 보석 120", description: "보너스 40개 포함", displayPrice: "₩15,000", contents: ["붉은 보석 ×120"], visible: true },
  // ── 송사리 모델 (2026-10-08): 하루 ₩1,000 · 주말 ₩5,000 — 커피 한 잔 값의 습관 결제. 한도는 dealState 가 센다 ──
  { id: "daily-deal", kind: "bundle", name: "오늘의 보급", description: "하루에 한 번 사는 작은 보급", displayPrice: "₩1,000", badge: "매일", contents: ["붉은 보석 ×4", "강화석 ×15", "은화 ×300"], visible: true },
  { id: "weekend-pack", kind: "bundle", name: "주말 보급 상자", description: "토요일과 일요일에만 주 1회", displayPrice: "₩5,000", badge: "주말", contents: ["붉은 보석 ×30", "강화석 ×60", "방치 가속 24h"], visible: true },
  { id: "adventurer-starter", kind: "bundle", name: "초급 모험가 세트", description: "초반 성장 시간을 줄이는 입문 패키지", displayPrice: "₩3,900", badge: "1회", contents: ["보석 ×8", "강화석 ×10", "정찰 견갑", "은화 ×500"], visible: true },
  // 중급 · 고급 모험가 세트 되살림(2026-12-18 사용자: "재화에는 현금 결제 보석구매 추가 — 광고 제거 + 초보자/중급/고급 패키지"). 수량은 2026-10-08 판을 보석 ÷10 · 은화 ÷10 으로
  { id: "adventurer-mid", kind: "bundle", name: "중급 모험가 세트", description: "스킬과 견갑 성장을 위한 패키지", displayPrice: "₩12,000", badge: "1회", contents: ["보석 ×25", "스킬 코어 ×5", "그림자 견갑", "은화 ×5,000"], visible: true },
  { id: "adventurer-advanced", kind: "bundle", name: "고급 모험가 세트", description: "후반 장비와 스킬 성장을 위한 패키지", displayPrice: "₩29,000", badge: "1회", contents: ["보석 ×70", "스킬 코어 ×15", "용린 견갑", "강화석 ×30"], visible: true },
  // L 광고 제거 — 보상형 자리 3곳(정산 2배·가속 4h·보스 +10초)을 광고 없이 자동 적용하는 상품
  { id: "remove-ads", kind: "entitlement", name: "광고 제거", description: BEAT_ON ? "보상형 광고 5곳을 광고 없이 바로 받기 (정산 2배 / 가속 4h / 대장 +10초 / 수비전 2배 / 비트 2배)" : "보상형 광고 4곳을 광고 없이 바로 받기 (정산 2배 / 가속 4h / 대장 +10초 / 수비전 2배)", displayPrice: "₩4,900", badge: "영구", contents: ["방치 정산 2배 하루 3회", "방치 가속 4h 하루 1회", "대장 실패 후 +10초 하루 3회", "초원 수비전 보상 2배 하루 3회", ...(BEAT_ON ? ["비트 디펜스 보상 2배 하루 3회"] : [])], visible: true },
  // ── LIVEOPS §3.3 — 실결제(₩) 상품. Play Billing 연동 전까지 not-configured 경로 ──
  // 캐릭터 4종의 패시브 · 고유 스킬 글자는 titans/characterKit 표와 같아야 한다(verify-systems) — 2026-12-09 모든 캐릭터에 패시브 · 고유 스킬
  { id: "char-obsidian", kind: "entitlement", name: "캐릭터: 흑요석 검사", description: "전용 외형 + 방치 효율 +1%p + 고유 스킬", displayPrice: "₩5,900", contents: ["플레이어블 캐릭터", "패시브: 방치 효율 +1%p", "고유 스킬: 흑요 연참"], visible: true },
  { id: "char-dawn", kind: "entitlement", name: "캐릭터: 새벽의 무희", description: "전용 외형 + 방치 시간 +30분 + 고유 스킬", displayPrice: "₩5,900", contents: ["플레이어블 캐릭터", "패시브: 방치 캡 +30분", "고유 스킬: 여명의 축복"], visible: true },
  // I 코스튬 2종 — 예전엔 외형 전용, 2026-12-09 부터 패시브 · 고유 스킬도 붙는다
  { id: "char-ember", kind: "entitlement", name: "코스튬: 붉은 잔영", description: "전용 외형 + 치명 확률 +1%p + 고유 스킬", displayPrice: "₩5,900", contents: ["코스튬", "패시브: 치명 확률 +1%p", "고유 스킬: 잔영 일섬"], visible: true },
  { id: "char-frost", kind: "entitlement", name: "코스튬: 서리 무희", description: "전용 외형 + 대장 시간 +1초 + 고유 스킬", displayPrice: "₩5,900", contents: ["코스튬", "패시브: 대장 시간 +1초", "고유 스킬: 서리 방패"], visible: true },
  // 과금 점검: 20/일(600)은 ₩9.17/보석으로 1,200팩(₩12.50)을 무의미하게 만들었다 → 15/일(450, ₩12.2/보석) + 편의 효과
  { id: "patron-30d", kind: "bundle", name: "초원 후원 계약 30일", description: "30일 동안 매일 보석 1~2(합계 45) / 방치 시간 +2시간 / 균열 하루 +1회", displayPrice: "₩5,500", badge: "월정액", contents: ["일일 보석 1~2", "방치 캡 +2h", "차원 균열 +1회/일"], visible: true },
  // ── 순간 제안 패키지 (벽·환생) — 감정 고점에서 1회. 개척 축하는 뺐다 (오늘의 보급과 겹침, 2026-10-08) ──
  { id: "pack-wall", kind: "bundle", name: "벽 돌파 세트", description: "성장이 막혔을 때 한 번 열리는 묶음", displayPrice: "₩5,900", badge: "1회", contents: ["출전 동료 조각 ×30", "방치 가속 24h", "보석 ×10"], visible: ALLIES_ON, trigger: "wall" },   // 동료 조각이 주 내용 — 동료 콘텐츠 제외(2026-12-17, progression/contentCut) 동안 팔지 않는다
  { id: "pack-rebirth", kind: "bundle", name: "환생 세트", description: "첫 환생 뒤 한 번 열리는 묶음", displayPrice: "₩12,000", badge: "1회", contents: ["보석 ×40", "스킬 코어 ×10", "출전 동료 조각 ×40"], visible: ALLIES_ON, trigger: "rebirth" },   // 같은 이유로 동료 제외 중엔 팔지 않는다
  // ── 돌파 보급 5종(2027-01-02) — 캐릭터·탈것·무기·펫·스킬 우선순위, 적절한 타이밍에 하나씩 큰 팝업(economy/momentOffers presentation:"grand").
  //   wall·rebirth 트리거는 pack-wall·pack-rebirth(동료 콘텐츠라 ALLIES_ON 꺼짐으로 죽어 있던 자리)를 대신 채운다. 전부 이미 있는 자산 재사용 — 새 밸런스 없음 ──
  { id: "deal-subutai", kind: "entitlement", name: "수부타이", description: "벽에 막혔을 때 한 번 — 전용 캐릭터", displayPrice: "₩1,900", badge: "1회", contents: ["플레이어블 캐릭터 수부타이", "패시브: 방치 효율 +1%p", "고유 스킬: 포위 연베기"], visible: true, trigger: "wall" },
  { id: "deal-whitetiger", kind: "entitlement", name: "백호", description: "첫 환생 뒤 한 번 — 최상급 탈것", displayPrice: "₩2,900", badge: "1회", contents: ["탈것 백호(SSSR)", "사냥 골드 증가 · 이동 속도 +30%"], visible: true, trigger: "rebirth" },
  { id: "deal-gobibear", kind: "entitlement", name: "아기 고비곰", description: "출석 3일째 한 번 — 최고 등급 펫", displayPrice: "₩3,900", badge: "1회", contents: ["펫 아기 고비곰(UUR)", "방치 배율 증가"], visible: true },
  { id: "deal-cores", kind: "bundle", name: "스킬 코어 10개", description: "스킬 배우기가 코어로 막혔을 때 한 번", displayPrice: "₩2,200", badge: "1회", contents: ["스킬 코어 ×10"], visible: true },
  { id: "deal-fang", kind: "entitlement", name: "용아 견갑", description: "전설 견갑이 하나도 없을 때 한 번 — 팩 전용 디자인", displayPrice: "₩1,900", badge: "1회", contents: ["전설 등급 용아 견갑"], visible: true },
  // 성문 원정 기금 (2026-10-02) — 한 번 사면 성문을 깰 때마다 보석. 수비 보급(소모성)은 BM 간결화로 뺐다 (2026-10-08)
  // 성문 방어 ×3 배속 (2026-10-12, 사용자: "댐원정 X3 유료 결제 아이템") — 영구. 시간 절약형(가이드 3.6 플레이 효율), 밸런스는 그대로
  { id: "dodge-x3", kind: "entitlement", name: "초원 수비전 ×3 배속", description: "초원 수비전 전투를 3배 빠르게 (한 판이 1/3 시간)", displayPrice: "₩2,900", badge: "영구", contents: ["초원 수비전 ×3 배속 버튼"], visible: true },
  { id: "gate-fund", kind: "entitlement", name: "수비전 기금", description: "초원 수비전 단계를 깰 때마다 보석 (이미 깬 단계 몫은 바로 지급)", displayPrice: "₩9,900", badge: "영구", contents: ["스테이지 1~4 돌파 보석 10 · 15 · 25 · 40", "원정 별 6개 · 12개 보석 30 · 50", "1~5장 대장 돌파 보석 15 · 20 · 25 · 30 · 40", "모두 달성 시 보석 ×300 (달성한 단계만큼 받는다)"], visible: true },
  // G 시즌 패스 유료 트랙 — 이벤트 센터 시즌 탭에서 판매 (패키지 탭에는 숨김)
  { id: "season-pass", kind: "entitlement", name: "시즌 패스", description: `4주 시즌 유료 트랙: ${SEASON_PAID_SUMMARY}`, displayPrice: "₩7,900", badge: "시즌", contents: ["유료 트랙 30단"], visible: false },
];

export const STORE_PRODUCTS: StoreProduct[] = skinTable<StoreProduct[]>(RAW_STORE_PRODUCTS);

/** 원정 후원 계약(월정액) 효과 — 실결제 연동 시 patronUntil을 30일 뒤로 세팅한다 */
export const PATRON = {
  days: 30,
  /** 평균 하루 1.5 — 날마다 1 · 2 를 번갈아(patronDailyGems), 30일 45 (보석 ÷10 전 15/일 450 과 값어치 같다) */
  dailyGems: 1.5,
  capHours: 2,
  riftBonus: 1,
} as const;

/** 플레이어블 캐릭터 방치 패시브 — 카탈로그 설명과 정확히 일치해야 한다 (허위 표시 방지). 사냥터 패시브 · 고유 스킬은 titans/characterKit */
export const CHARACTER_PASSIVE = {
  /** 흑요석 검사: 방치 효율 +1%p (캡 밖 가산) */
  obsidianIdleRate: 0.01,
  /** 새벽의 무희: 방치 캡 +30분 (캡 밖 가산) */
  dawnCapHours: 0.5,
} as const;

/**
 * 보석 소비형 상품 (LIVEOPS §3.3) — 이미 결제로 얻은 하드 화폐를 쓰는 것이므로
 * 클라이언트 지급이 허용된다 (₩ 상품과 달리 어댑터 검증 불필요).
 */
export type GemProduct = {
  id: string;
  name: string;
  gemCost: number;
  description: string;
};

export const GEM_PRODUCTS: GemProduct[] = [
  { id: "shard-pack", name: "성급 조각 선택팩", gemCost: 12, description: "원하는 동료의 조각 ×10 · 주당 동료별 3회" },
  { id: "idle-booster", name: "방치 가속권 24h", gemCost: 8, description: "24시간 동안 방치 산출 2배 (중첩 불가)" },
];

/** 조각팩 주간 구매 제한 — 과금 상한 설계 (동료당/주) */
export const SHARD_PACK_WEEKLY_LIMIT = 3;
export const SHARD_PACK_AMOUNT = 10;
/** 보석 값 — 화면 · 구매가 같은 값을 읽는다(예전엔 TitansGame 에 120 · 80 이 따로 박혀 있었다) */
export const SHARD_PACK_GEMS = GEM_PRODUCTS.find((p) => p.id === "shard-pack")!.gemCost;
export const IDLE_BOOST_GEMS = GEM_PRODUCTS.find((p) => p.id === "idle-booster")!.gemCost;

/** 후원 계약 하루 보석 — 날(UTC 일수)마다 2 · 1 을 번갈아 평균 1.5(PATRON.dailyGems), 30일 45 */
export function patronDailyGems(now: number): number {
  return Math.floor(now / 86_400_000) % 2 === 0 ? 2 : 1;
}

/** 패키지 탭 묶음 — 화면 순서. 카탈로그에 없는 id 는 무시된다 (시즌 패스는 이벤트 센터에서 판다) */
export const PAID_GROUPS: ReadonlyArray<{ id: string; label: string; note: string; ids: readonly string[] }> = [
  // 광고 제거를 맨 위 묶음으로 (2026-11-02, 사용자: "실 유저가 광고 제거를 결제하기 위한 BM") — 예전엔 패스·영구 묶음 둘째 칸이라 찾기 어려웠다
  { id: "adfree", label: "광고 제거", note: "한 번 사면 영구 · 보상을 광고 없이 바로", ids: ["remove-ads"] },
  { id: "daily", label: "매일·주말", note: "하루 1회 · 주말 1회", ids: ["daily-deal", "weekend-pack"] },
  { id: "gems", label: "붉은 보석", note: "팩마다 첫 구매 2배", ids: ["gems-80", "gems-450", "gems-1200"] },
  { id: "pass", label: "패스·영구", note: "한 번 사면 계속", ids: ["patron-30d", "dodge-x3", "gate-fund"] },
  { id: "once", label: "1회 한정", note: "계정마다 한 번", ids: ["adventurer-starter", "pack-wall", "pack-rebirth", "deal-subutai", "deal-whitetiger", "deal-gobibear", "deal-cores", "deal-fang"] },
  { id: "look", label: "캐릭터·코스튬", note: "외형 + 작은 패시브 · 고유 스킬", ids: ["char-obsidian", "char-dawn", "char-ember", "char-frost"] },
];

/** 한도 상품 — 오늘의 보급은 하루 1회, 주말 보급은 토·일에 주 1회. 기록 키는 deal:<id>:<날짜|주> (claimedRewards) */
export const DEAL_IDS = ["daily-deal", "weekend-pack"] as const;
export type DealState = "available" | "bought" | "weekday";

function localDayKey(now: number): string { return new Date(now).toLocaleDateString("sv-SE"); }
/** 월요일 시작 주 키 — 그 주 월요일의 날짜 */
function localWeekKey(now: number): string {
  const d = new Date(now);
  const back = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - back);
  return "w" + d.toLocaleDateString("sv-SE");
}
export function dealKey(productId: string, now: number): string | null {
  if (productId === "daily-deal") return `deal:daily-deal:${localDayKey(now)}`;
  if (productId === "weekend-pack") return `deal:weekend-pack:${localWeekKey(now)}`;
  return null;
}
/** null = 한도 상품이 아니다. 주말 보급은 토(6)·일(0)만 판다 */
export function dealState(progress: { claimedRewards: string[] }, productId: string, now: number = Date.now()): DealState | null {
  const key = dealKey(productId, now);
  if (!key) return null;
  if (progress.claimedRewards.includes(key)) return "bought";
  if (productId === "weekend-pack") { const day = new Date(now).getDay(); if (day !== 0 && day !== 6) return "weekday"; }
  return "available";
}
