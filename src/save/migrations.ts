/**
 * 세이브 마이그레이션 단계표 (2026-12-18) — 서버 없이 기기 저장만 쓰므로, 업데이트가 콘텐츠를 지우거나 ID · 수치를 바꿀 때
 * 옛 저장을 새 판으로 바꾸는 일은 이 표 한 곳에서만 한다. 실행은 save/runner prepareSave 가 부팅 때 한 번.
 *
 * 판 번호
 *   1 = 기준판. 2026-12-18 origin/main 의 저장 그대로다. 그 전에 쌓인 이전(진행도 unitRev 단위 낮추기 · 은퇴 동료 RETIRED_ALLY_IDS ·
 *       옛 스킬 키 migrateSkillLevels 등)은 각 normalize 가 지금처럼 처리한다 — 여기로 옮기지 않는다(옮기면 옛 코인 키 하한 순서가 바뀐다).
 *   2 부터 = MIGRATIONS 의 단계. 단계 i 는 판 i+1 을 판 i+2 로 바꾼다.
 *
 * 단계를 쓰는 규칙 (docs/SAVE_MIGRATION.md)
 *   - 순수 함수: 저장 데이터(키 앞부분 → 문자열)를 받아 새 데이터를 돌려준다. 저장소를 직접 읽거나 쓰지 않는다.
 *   - 한 번 출시한 단계는 고치지 않는다. 틀렸으면 다음 단계를 하나 더 붙인다.
 *   - 이미 새 모양인 데이터를 받아도 망가뜨리지 않게 쓴다(판 기록이 실패한 기기에서 한 번 더 돌 수 있다).
 *   - ID 를 지우면 save/retiredIds.ts 에 대체 ID 를 적고, 여기서 그 ID 를 쥔 저장을 대체 ID · 환급으로 바꾼다.
 *   - 단계를 붙이면 scripts/save-fixtures 에 그 직전 판의 저장 표본을 남긴다(verify-save-migration 이 표본마다 끝 판까지 돌린다).
 */

/** 저장 데이터 — 키 앞부분(userHash 없이, save/keys SAVE_KEYS) → 저장된 문자열. 없는 키는 빠진다 */
export type SaveData = Record<string, string>;

export type SaveMigration = {
  /** 이 단계가 만드는 판 번호 */
  to: number;
  /** 무엇을 왜 바꾸는가 — 한 줄 */
  note: string;
  run: (data: SaveData) => SaveData;
};

export const BASE_SCHEMA = 1;

/**
 * 판 2 (2026-12-22, 사용자 "R, SR, SSR, SSSR, UR, UUR 등급") — 장비 합성 등급 아홉 칸을 여섯 칸으로.
 * 남는 칸: N · R · SSR · GSR · GSSSR · GSSSSR(화면 R ~ UUR). 빠진 SR · UR · GSSR 은 한 칸 위로 올려 배율이 내려가지 않게 한다.
 * 합성 여분은 예전엔 한 칸에 2개, 새 사다리는 2 · 2 · 3 · 4 · 5 개다. 예전에 쓴 여분이 새 등급까지 드는 여분보다 많으면 그 차이를 여분으로 돌려준다.
 * 등급 옮기기는 두 번 돌아도 같다. 여분 환급은 두 번 돌면 한 번 더 붙는다 — runner 가 이전 중 표시를 보면 직전 사본으로 되돌린 뒤 다시 돌리므로 이미 옮긴 저장에 다시 돌지 않는다.
 * 이 표는 출시 뒤 고치지 않는다 — equipment/gearSets 를 나중에 바꿔도 이 단계는 그대로여야 해서 값을 여기 적는다.
 */
const OLD_GEAR_TIERS = ["N", "R", "SR", "SSR", "UR", "GSR", "GSSR", "GSSSR", "GSSSSR"];
const GEAR_TIER_UP_V2: Record<string, string> = { SR: "SSR", UR: "GSR", GSSR: "GSSSR" };
const NEW_GEAR_SPENT_V2: Record<string, number> = { N: 0, R: 2, SSR: 4, GSR: 7, GSSSR: 11, GSSSSR: 16 };
type GearSave = { gearTiers?: Record<string, unknown>; gearCopies?: Record<string, unknown> };
export function regradeGearV2<T extends GearSave>(p: T): T {
  if (!p || typeof p !== "object" || !p.gearTiers || typeof p.gearTiers !== "object") return p;
  const tiers: Record<string, unknown> = { ...p.gearTiers };
  const copies: Record<string, unknown> = { ...(p.gearCopies && typeof p.gearCopies === "object" ? p.gearCopies : {}) };
  for (const [id, raw] of Object.entries(tiers)) {
    if (typeof raw !== "string") continue;
    const oldIdx = OLD_GEAR_TIERS.indexOf(raw);
    if (oldIdx < 0) continue;
    const next = GEAR_TIER_UP_V2[raw] ?? raw;
    tiers[id] = next;
    const refund = oldIdx * 2 - (NEW_GEAR_SPENT_V2[next] ?? 0);
    if (refund > 0) copies[id] = (typeof copies[id] === "number" ? (copies[id] as number) : 0) + refund;
  }
  return { ...p, gearTiers: tiers, gearCopies: copies };
}

/**
 * 판 3 (2026-12-30 라이브 점검 4번 "테스트 재화가 그대로 보인다: 골드 999.00T · 은화 99.00M · 붉은 보석 999.2K …") — 테스트 재화로 부푼 저장을 출시 빌드에서 어떻게 할지.
 * 테스트 빌드(개발 서버 · 테스트판 /qa/)의 재화 무제한(progression/storage qaMoneyEnabled · qaGemsEnabled · TitansGame 사냥터 골드)은 줄면 다시 채워 저장에 그 값을 남긴다.
 * 출시 빌드(공개판 /game/ · 플레이 AAB)에는 그 코드가 없고 새 저장은 초기값(emptyCharacterProgress · defaultTitansSave)으로 시작한다. 다만 12-18 ~ 12-22 공개판이
 * 테스트 빌드였던 동안의 저장과, 테스트판 저장을 백업 코드로 옮긴 저장은 부푼 값을 들고 온다. 그 저장을 어떻게 할지가 이 스위치다.
 *   "keep"(기본) — 그대로 둔다. 사용자가 정하기 전이다.
 *   "reset" — 출시 빌드에서만, 테스트 채움 값의 90% 이상인 재화를 새 저장 초기값으로 되돌린다(은화 미러 coins:u3 도 같이 — 안 그러면 다음 불러오기에서 하한으로 되살아난다).
 *             그 아래 값은 진짜로 모은 것과 가를 수 없어 그대로 둔다. 양털은 상한(999)이 같은 값이라 보지 않는다.
 * 주의: 한 번 출시한 단계는 다시 돌지 않는다. 이 단계가 "keep" 으로 나간 뒤 초기화하기로 하면 이 값을 바꾸지 말고, resetTestPurse 를 부르는 단계를 하나 더 붙인다.
 */
export type TestPursePolicy = "keep" | "reset";
export const TEST_PURSE_POLICY = "keep" as TestPursePolicy;   // "reset" 으로 바꾸면 초기화(위 주의)
const RELEASE_BUILD = !import.meta.env.DEV && import.meta.env.VITE_QA_BUILD !== "true";
/** 테스트 채움 값 → 새 저장 초기값 (progression/storage QA_PURSE · QA_GEMS_AMOUNT 의 12-30 값. 이 표는 출시 뒤 고치지 않는다) */
const TEST_PURSE: Record<string, [filled: number, initial: number]> = {
  sharedCoins: [99_000_000, 0], redGems: [999_999, 0], enhancementMaterials: [999_000, 0], shoulderShards: [99_000, 0], expeditionSeals: [999_000, 0],
  eventCoins: [999_000, 0], skillPoints: [9_999, 0], towerTickets: [99, 3], beatTicketsBought: [99, 0],
};
const TEST_GOLD = 999e12, TEST_CORES = 999, TEST_NEAR = 0.9;
export function resetTestPurse(data: SaveData): SaveData {
  const near = (v: unknown, filled: number) => typeof v === "number" && v >= filled * TEST_NEAR;
  let coinsReset = false;
  let d = editJson<Record<string, unknown>>(data, "dodgebullets:progression:v1:", (p) => {
    const out = { ...p };
    for (const [k, [filled, initial]] of Object.entries(TEST_PURSE)) if (near(out[k], filled)) { out[k] = initial; if (k === "sharedCoins") coinsReset = true; }
    return out;
  });
  d = editJson<{ gold?: unknown; skillInventory?: { skillCores?: unknown } }>(d, "dodgebullets:titans:", (t) => ({
    ...t,
    ...(near(t.gold, TEST_GOLD) ? { gold: 0 } : {}),
    ...(t.skillInventory && near(t.skillInventory.skillCores, TEST_CORES) ? { skillInventory: { ...t.skillInventory, skillCores: 0 } } : {}),
  }));
  if (coinsReset && d["dodgebullets:coins:u3:"] !== undefined) d = { ...d, "dodgebullets:coins:u3:": "0" };
  return d;
}

/**
 * 판 4 (2026-12-30 라이브 점검 17번) — 펫 · 예전 길들인 동물의 충성도 칸(진행도 herd.loyalty, 펫 id 또는 tamed id → 0~100).
 * 이미 가진 펫(pets 레벨 1 이상)과 예전 tamed 동물 중 값이 없는 아이에게 50 을 적는다(herd/herdRules LOYALTY_DEFAULT 와 같은 값을 여기 적는다 — 나중에 기본값이 바뀌어도 옛 아이는 50).
 * 이미 값이 있으면 건드리지 않아 두 번 돌아도 같다.
 */
const LOYALTY_V4 = 50;
type LoyaltySave = { pets?: Record<string, unknown>; herd?: { tamed?: unknown; loyalty?: Record<string, unknown> } };
export function petLoyaltyV4<T extends LoyaltySave>(p: T): T {
  if (!p || typeof p !== "object") return p;
  const ids = [
    ...Object.entries(p.pets && typeof p.pets === "object" ? p.pets : {}).filter(([, lv]) => typeof lv === "number" && lv > 0).map(([id]) => id),
    ...(p.herd && Array.isArray(p.herd.tamed) ? p.herd.tamed : []).map((a) => (a && typeof a === "object" && typeof (a as { id?: unknown }).id === "string" ? (a as { id: string }).id : "")).filter(Boolean),
  ];
  const old = p.herd && p.herd.loyalty && typeof p.herd.loyalty === "object" ? p.herd.loyalty : {};
  const add = ids.filter((id) => typeof old[id] !== "number");
  if (add.length === 0) return p;
  return { ...p, herd: { ...(p.herd ?? {}), loyalty: { ...old, ...Object.fromEntries(add.map((id) => [id, LOYALTY_V4])) } } };
}

export const MIGRATIONS: readonly SaveMigration[] = [
  { to: 2, note: "장비 합성 등급 9칸 → 6칸(R ~ UUR) · 빠진 칸은 한 칸 위 · 더 쓴 여분은 돌려줌", run: (d) => editJson<GearSave>(d, "dodgebullets:progression:v1:", regradeGearV2) },
  { to: 3, note: `채움 값으로 부푼 옛 저장(출시 번들 검사가 테스트 문구를 막는다) — TEST_PURSE_POLICY(지금 ${TEST_PURSE_POLICY}) · 출시 빌드에서만`, run: (d) => (TEST_PURSE_POLICY === "reset" && RELEASE_BUILD ? resetTestPurse(d) : d) },
  { to: 4, note: "펫 · 예전 길들인 동물에 충성도 칸 · 가진 아이는 50", run: (d) => editJson<LoyaltySave>(d, "dodgebullets:progression:v1:", petLoyaltyV4) },
  // 예: { to: 2, note: "동료 cain 삭제 → 별 1개당 펫 먹이 10", run: (d) => editJson(d, "dodgebullets:progression:v1:", (p) => ({ ...p, ... })) },
];

export function schemaOf(list: readonly SaveMigration[] = MIGRATIONS): number {
  return BASE_SCHEMA + list.length;
}

/** 지금 앱이 쓰는 저장 판 */
export const SAVE_SCHEMA = schemaOf();

/** 단계표가 1씩 이어지는가 — 어긋나면 던진다(표를 잘못 고친 것을 출시 전에 잡는다) */
export function assertMigrationTable(list: readonly SaveMigration[] = MIGRATIONS): void {
  list.forEach((m, i) => {
    const want = BASE_SCHEMA + i + 1;
    if (m.to !== want) throw new Error(`세이브 단계표가 어긋났다: ${i}번째 단계는 판 ${want} 을 만들어야 하는데 ${m.to}`);
  });
}

/**
 * 판 from 의 데이터를 끝 판까지 바꾼다 — 메모리에서만. 단계가 던지면 그대로 던진다(호출한 쪽이 아무것도 쓰지 않는다).
 * 단계가 돌려준 값이 문자열이 아니면 던진다.
 */
export function migrateData(data: SaveData, from: number, list: readonly SaveMigration[] = MIGRATIONS): { data: SaveData; schema: number; applied: string[] } {
  assertMigrationTable(list);
  let cur: SaveData = { ...data };
  const applied: string[] = [];
  for (const step of list) {
    if (step.to <= from) continue;
    const next = step.run({ ...cur });
    for (const [k, v] of Object.entries(next)) if (typeof v !== "string") throw new Error(`단계 ${step.to}(${step.note}) 가 ${k} 에 문자열이 아닌 값을 냈다`);
    cur = next;
    applied.push(`${step.to}: ${step.note}`);
  }
  return { data: cur, schema: Math.max(from, schemaOf(list)), applied };
}

/**
 * 단계 작성 도우미 — JSON 으로 저장된 키 하나를 고친다. 키가 없으면 그대로 둔다(그 기능을 안 쓴 저장).
 * 읽을 수 없는 JSON 이면 던진다 — 조용히 넘기면 그 저장만 판이 올라가고 이전이 빠진다.
 */
export function editJson<T = Record<string, unknown>>(data: SaveData, prefix: string, fn: (value: T) => T): SaveData {
  const raw = data[prefix];
  if (raw === undefined) return data;
  const next = fn(JSON.parse(raw) as T);
  return { ...data, [prefix]: JSON.stringify(next) };
}
