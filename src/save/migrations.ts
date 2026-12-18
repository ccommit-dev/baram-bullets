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

export const MIGRATIONS: readonly SaveMigration[] = [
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
