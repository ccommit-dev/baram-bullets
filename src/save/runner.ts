/**
 * 세이브 마이그레이션 실행 (2026-12-18) — 부팅 때 저장을 읽는 어떤 코드보다 먼저 한 번 돈다(App 부팅 · 결제 정산 앞).
 *
 * 꼬이지 않게 지키는 것
 *   - 판 번호는 **데이터를 다 쓴 뒤 마지막에** 올린다. 중간에 앱이 죽어도 같은 단계가 두 번 돌지 않게, 쓰기 전에
 *     이전 직전 사본(save-snapshot)과 "이전 중" 표시를 먼저 남긴다. 다음 부팅에 표시가 보이면 사본으로 되돌린 뒤 처음부터 다시 한다.
 *   - 저장소가 믿을 수 없는 값을 주면(토스 Storage 무응답) 이번 부팅은 아무것도 쓰지 않는다 — 빈 저장을 새 유저로 착각하던 버그와 같은 길.
 *   - 단계가 던지면 아무것도 쓰지 않고 옛 판 그대로 쓴다(각 normalize 가 기본값으로 연다). 다음 부팅에 다시 해 본다.
 *   - 저장이 하나도 없는 새 유저는 이전 없이 지금 판으로 찍는다 — 안 찍으면 다음 업데이트가 새 저장에 옛 판 단계를 돌린다.
 *   - 앱보다 새 판의 저장(앱을 되돌려 깐 경우)은 건드리지 않는다.
 *   - 이전 직전 사본은 성공한 뒤에도 남긴다(한 칸, 다음 이전이 덮는다) — 잘못된 단계를 출시했을 때 되살릴 근거.
 */
import { storageRead, storageRemove, storageSet } from "../game/toss";
import { SAVE_KEYS, SAVE_META_PREFIX, SAVE_SNAPSHOT_PREFIX } from "./keys";
import { BASE_SCHEMA, MIGRATIONS, migrateData, schemaOf, type SaveData, type SaveMigration } from "./migrations";

export type SaveIO = {
  read: (key: string) => Promise<{ value: string | null; reliable: boolean }>;
  set: (key: string, value: string) => Promise<void>;
  remove: (key: string) => Promise<void>;
  /** 동기 미러(localStorage) — save/keys syncMirror 키 */
  localGet: (key: string) => string | null;
  localSet: (key: string, value: string) => void;
};

const defaultIO: SaveIO = {
  read: storageRead,
  set: storageSet,
  remove: storageRemove,
  localGet: (key) => { try { return localStorage.getItem(key); } catch { return null; } },
  localSet: (key, value) => { try { localStorage.setItem(key, value); } catch { /* 공간 부족 — 진짜 사본은 남아 있다 */ } },
};

type SaveMeta = { schema: number; migrating?: number };
type SaveSnapshot = { schema: number; at: number; data: Record<string, string | null> };

export type PrepareResult = {
  status: "new" | "current" | "migrated" | "newer" | "skipped" | "failed";
  from: number;
  to: number;
  applied: string[];
  /** 지난번 이전이 도중에 끊겨 사본으로 되돌렸다 */
  restored: boolean;
  error?: string;
};

function parseJson<T>(raw: string | null): T | null {
  if (!raw) return null;
  try { return JSON.parse(raw) as T; } catch { return null; }
}
const metaOf = (raw: string | null): SaveMeta | null => {
  const m = parseJson<SaveMeta>(raw);
  return m && Number.isInteger(m.schema) && m.schema >= BASE_SCHEMA ? m : null;
};

export const saveMetaKey = (userHash: string) => SAVE_META_PREFIX + userHash;
export const saveSnapshotKey = (userHash: string) => SAVE_SNAPSHOT_PREFIX + userHash;

/** 이 저장의 판 — 판 기록이 없으면 기준판(판 기록이 생기기 전의 저장). 백업 내보내기가 쓴다 */
export async function readSaveSchema(userHash: string, io: SaveIO = defaultIO): Promise<number> {
  return metaOf((await io.read(saveMetaKey(userHash))).value)?.schema ?? BASE_SCHEMA;
}

/** 백업 가져오기 — 가져온 데이터의 판을 적는다. 다음 부팅의 prepareSave 가 거기서부터 끝 판까지 바꾼다 */
export async function markImportedSchema(userHash: string, schema: number, io: SaveIO = defaultIO): Promise<void> {
  await io.set(saveMetaKey(userHash), JSON.stringify({ schema: Math.max(BASE_SCHEMA, Math.floor(schema)) } satisfies SaveMeta));
}

export async function prepareSave(userHash: string, io: SaveIO = defaultIO, migrations: readonly SaveMigration[] = MIGRATIONS): Promise<PrepareResult> {
  const target = schemaOf(migrations);
  const result = (status: PrepareResult["status"], from: number, extra: Partial<PrepareResult> = {}): PrepareResult => ({ status, from, to: status === "migrated" || status === "new" ? target : from, applied: [], restored: false, ...extra });
  const metaKey = saveMetaKey(userHash);
  const snapKey = saveSnapshotKey(userHash);

  const metaRead = await io.read(metaKey);
  if (!metaRead.reliable) return result("skipped", 0);
  let meta = metaOf(metaRead.value);
  let restored = false;

  // 지난번 이전이 쓰는 도중에 끊겼다 — 이전 직전 사본으로 되돌린 뒤 처음부터 다시 한다
  if (meta?.migrating !== undefined) {
    const snapRead = await io.read(snapKey);
    if (!snapRead.reliable) return result("skipped", meta.schema);
    const snap = parseJson<SaveSnapshot>(snapRead.value);
    if (!snap || !snap.data || snap.schema !== meta.migrating) return result("failed", meta.schema, { error: "이전 직전 사본이 없다 — 되돌리지 못해 그대로 둔다" });
    for (const { prefix } of SAVE_KEYS) {
      const v = snap.data[prefix];
      if (typeof v === "string") await io.set(prefix + userHash, v);
      else await io.remove(prefix + userHash);
    }
    meta = { schema: snap.schema };
    await io.set(metaKey, JSON.stringify(meta));
    restored = true;
  }

  // 모든 저장 키를 읽는다 — 하나라도 믿을 수 없으면 이번 부팅은 손대지 않는다
  const reads = await Promise.all(SAVE_KEYS.map((k) => io.read(k.prefix + userHash)));
  if (reads.some((r) => !r.reliable)) return result("skipped", meta?.schema ?? BASE_SCHEMA, { restored });
  const data: SaveData = {};
  /** 진짜 사본이 없고 localStorage 에만 있던 동기 미러 키 — 진짜 사본으로 올린다 */
  const pushUp: string[] = [];
  SAVE_KEYS.forEach((k, i) => {
    let v = reads[i].value;
    if (v === null && k.syncMirror) {
      v = io.localGet(k.prefix + userHash);
      if (v !== null) pushUp.push(k.prefix);
    }
    if (v !== null) data[k.prefix] = v;
  });

  const settle = async (final: SaveData) => {
    for (const k of SAVE_KEYS) {
      if (!k.syncMirror) continue;
      const v = final[k.prefix];
      if (v === undefined) continue;
      io.localSet(k.prefix + userHash, v);
      if (pushUp.includes(k.prefix) && v === data[k.prefix]) await io.set(k.prefix + userHash, v);
    }
  };

  let stamped = true;
  if (!meta) {
    if (Object.keys(data).length === 0) {
      await io.set(metaKey, JSON.stringify({ schema: target } satisfies SaveMeta));
      return result("new", target);
    }
    // 판 기록이 생기기 전(2026-12-18 이전)의 저장 = 기준판
    meta = { schema: BASE_SCHEMA };
    stamped = false;
  }
  if (meta.schema > target) {
    await settle(data);
    return result("newer", meta.schema, { restored });
  }
  if (meta.schema === target) {
    if (!stamped) await io.set(metaKey, JSON.stringify({ schema: target } satisfies SaveMeta));
    await settle(data);
    return result("current", meta.schema, { restored });
  }

  const from = meta.schema;
  let migrated: { data: SaveData; applied: string[] };
  try {
    migrated = migrateData(data, from, migrations);
  } catch (e) {
    await settle(data);
    return result("failed", from, { restored, error: e instanceof Error ? e.message : String(e) });
  }

  // 쓰는 순서: 사본 → "이전 중" 표시 → 데이터 → 판 번호(표시 지움). 판 번호가 맨 마지막이다
  const snapshot: SaveSnapshot = { schema: from, at: Date.now(), data: Object.fromEntries(SAVE_KEYS.map((k) => [k.prefix, data[k.prefix] ?? null])) };
  await io.set(snapKey, JSON.stringify(snapshot));
  await io.set(metaKey, JSON.stringify({ schema: from, migrating: from } satisfies SaveMeta));
  for (const { prefix } of SAVE_KEYS) {
    const before = data[prefix];
    const after = migrated.data[prefix];
    if (after === before) continue;
    if (after === undefined) await io.remove(prefix + userHash);
    else await io.set(prefix + userHash, after);
  }
  await io.set(metaKey, JSON.stringify({ schema: target } satisfies SaveMeta));
  await settle(migrated.data);
  return { status: "migrated", from, to: target, applied: migrated.applied, restored };
}
