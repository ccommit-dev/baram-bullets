/**
 * 세이브 마이그레이션 실행 (2026-12-18) — 부팅 때 저장을 읽는 어떤 코드보다 먼저 한 번 돈다(App 부팅 · 결제 정산 앞).
 *
 * 꼬이지 않게 지키는 것
 *   - 판 번호는 **데이터를 다 쓰고 다시 읽어 확인한 뒤 마지막에** 올린다. 쓰기 전에 이전 직전 사본(save-snapshot)과 "이전 중" 표시를
 *     먼저 남기고 그것도 다시 읽어 확인한다. 중간에 앱이 죽거나 쓰기가 조용히 다른 저장소로 빠지면(토스 Storage 시간 초과 →
 *     localStorage — storageSet 은 던지지 않는다) 표시가 남아, 다음 부팅이 사본으로 되돌린 뒤 처음부터 다시 한다. 단계가 두 번 적용되지 않는다.
 *   - 저장소가 믿을 수 없는 값을 주면(토스 Storage 무응답) 이번 부팅은 아무것도 쓰지 않는다 — 빈 저장을 새 유저로 착각하던 버그와 같은 길.
 *   - 단계가 던지면 아무것도 쓰지 않고 옛 판 그대로 쓴다(각 normalize 가 기본값으로 연다). 다음 부팅에 다시 해 본다.
 *   - 저장이 하나도 없는 새 유저는 이전 없이 지금 판으로 찍는다 — 안 찍으면 다음 업데이트가 새 저장에 옛 판 단계를 돌린다.
 *   - 앱보다 새 판의 저장(앱을 되돌려 깐 경우)은 건드리지 않는다.
 *   - 이전 직전 사본은 성공한 뒤에도 남긴다(한 칸, 다음 이전이 덮는다) — 잘못된 단계를 출시했을 때 되살릴 근거.
 *   - 동기 미러 키(칸 성장)는 **localStorage 가 먼저**다 — 화면이 거기에 바로 쓰고 진짜 사본은 뒤따라 비동기로 쓴다(save/mirror).
 *     진짜 사본은 localStorage 가 비었을 때(네이티브 OS 정리)만 되살리는 데 쓴다. 둘이 다르면 localStorage 값을 진짜 사본으로 올린다.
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
  localRemove: (key: string) => void;
};

const defaultIO: SaveIO = {
  read: storageRead,
  set: storageSet,
  remove: storageRemove,
  localGet: (key) => { try { return localStorage.getItem(key); } catch { return null; } },
  localSet: (key, value) => { try { localStorage.setItem(key, value); } catch { /* 공간 부족 — 진짜 사본은 남아 있다 */ } },
  localRemove: (key) => { try { localStorage.removeItem(key); } catch { /* 없음 */ } },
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

/** 같은 저장에 두 번 겹쳐 돌지 않게(개발 모드 StrictMode 의 부팅 두 번 등) — 결제 정산 reconcileStore 와 같은 방식 */
const running = new Map<string, Promise<PrepareResult>>();

export function prepareSave(userHash: string, io: SaveIO = defaultIO, migrations: readonly SaveMigration[] = MIGRATIONS): Promise<PrepareResult> {
  const key = io === defaultIO ? userHash : "";
  const busy = key ? running.get(key) : undefined;
  if (busy) return busy;
  const run = prepare(userHash, io, migrations).finally(() => { if (key) running.delete(key); });
  if (key) running.set(key, run);
  return run;
}

async function prepare(userHash: string, io: SaveIO, migrations: readonly SaveMigration[]): Promise<PrepareResult> {
  const target = schemaOf(migrations);
  const result = (status: PrepareResult["status"], from: number, extra: Partial<PrepareResult> = {}): PrepareResult => ({ status, from, to: status === "migrated" || status === "new" ? target : from, applied: [], restored: false, ...extra });
  const metaKey = saveMetaKey(userHash);
  const snapKey = saveSnapshotKey(userHash);
  const mirrorKeys = SAVE_KEYS.filter((k) => k.syncMirror);

  /** 쓰고 다시 읽어 그 값이 진짜 저장소에 있는지 본다(value null = 지웠다). 조용히 다른 저장소로 빠진 쓰기를 잡는다 */
  const writeChecked = async (k: string, value: string | null): Promise<boolean> => {
    if (value === null) await io.remove(k);
    else await io.set(k, value);
    const back = await io.read(k);
    return back.reliable && back.value === value;
  };

  /**
   * 동기 미러 키 맞추기 — localStorage 가 먼저, 비었으면 진짜 사본에서 되살린다. 둘이 다르면 localStorage 값을 진짜 사본으로 올린다.
   * final 이 있으면(이전 결과) 그 값으로 둘 다 맞춘다
   */
  const settleMirrors = async (durable: Record<string, string | null>, final?: SaveData) => {
    for (const k of mirrorKeys) {
      const full = k.prefix + userHash;
      const want = final ? final[k.prefix] ?? null : io.localGet(full) ?? durable[k.prefix];
      if (want === null) continue;
      if (io.localGet(full) !== want) io.localSet(full, want);
      if (durable[k.prefix] !== want) await io.set(full, want);
    }
  };

  const metaRead = await io.read(metaKey);
  if (!metaRead.reliable) return result("skipped", 0);
  let meta = metaOf(metaRead.value);
  let restored = false;

  // 가벼운 길 — 이미 끝 판이고 끊긴 이전도 없으면 동기 미러 키만 본다(토스 부팅마다 열네 키를 다 읽지 않게)
  if (meta && meta.migrating === undefined && meta.schema >= target) {
    const reads = await Promise.all(mirrorKeys.map((k) => io.read(k.prefix + userHash)));
    if (reads.every((r) => r.reliable)) await settleMirrors(Object.fromEntries(mirrorKeys.map((k, i) => [k.prefix, reads[i].value])));
    return result(meta.schema > target ? "newer" : "current", meta.schema);
  }

  // 지난번 이전이 쓰는 도중에 끊겼다 — 이전 직전 사본으로 되돌린 뒤 처음부터 다시 한다
  if (meta?.migrating !== undefined) {
    const snapRead = await io.read(snapKey);
    if (!snapRead.reliable) return result("skipped", meta.schema);
    const snap = parseJson<SaveSnapshot>(snapRead.value);
    if (!snap || !snap.data || snap.schema !== meta.migrating) return result("failed", meta.schema, { error: "이전 직전 사본이 없다 — 되돌리지 못해 그대로 둔다" });
    for (const { prefix, syncMirror } of SAVE_KEYS) {
      const v = typeof snap.data[prefix] === "string" ? snap.data[prefix] : null;
      if (!(await writeChecked(prefix + userHash, v))) return result("failed", meta.schema, { error: `되돌리기 쓰기를 확인하지 못했다(${prefix}) — 표시를 남겨 다음 부팅에 다시` });
      if (syncMirror) { if (v === null) io.localRemove(prefix + userHash); else io.localSet(prefix + userHash, v); }
    }
    meta = { schema: snap.schema };
    if (!(await writeChecked(metaKey, JSON.stringify(meta)))) return result("failed", snap.schema, { error: "되돌린 판 기록을 확인하지 못했다" });
    restored = true;
  }

  // 모든 저장 키를 읽는다 — 하나라도 믿을 수 없으면 이번 부팅은 손대지 않는다
  const reads = await Promise.all(SAVE_KEYS.map((k) => io.read(k.prefix + userHash)));
  if (reads.some((r) => !r.reliable)) return result("skipped", meta?.schema ?? BASE_SCHEMA, { restored });
  const durable: Record<string, string | null> = {};
  const data: SaveData = {};
  SAVE_KEYS.forEach((k, i) => {
    durable[k.prefix] = reads[i].value;
    const v = k.syncMirror ? io.localGet(k.prefix + userHash) ?? reads[i].value : reads[i].value;
    if (v !== null) data[k.prefix] = v;
  });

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
  if (meta.schema >= target) {
    if (!stamped) await io.set(metaKey, JSON.stringify({ schema: meta.schema } satisfies SaveMeta));
    await settleMirrors(durable);
    return result(meta.schema > target ? "newer" : "current", meta.schema, { restored });
  }

  const from = meta.schema;
  let migrated: { data: SaveData; applied: string[] };
  try {
    migrated = migrateData(data, from, migrations);
  } catch (e) {
    await settleMirrors(durable);
    return result("failed", from, { restored, error: e instanceof Error ? e.message : String(e) });
  }

  // 쓰는 순서: 사본 → "이전 중" 표시 → 데이터 → 판 번호. 앞의 둘과 데이터는 다시 읽어 확인한다. 판 번호가 맨 마지막이다
  const snapshot: SaveSnapshot = { schema: from, at: Date.now(), data: Object.fromEntries(SAVE_KEYS.map((k) => [k.prefix, data[k.prefix] ?? null])) };
  if (!(await writeChecked(snapKey, JSON.stringify(snapshot)))) return result("failed", from, { restored, error: "이전 직전 사본을 확인하지 못했다 — 아무것도 바꾸지 않는다" });
  if (!(await writeChecked(metaKey, JSON.stringify({ schema: from, migrating: from } satisfies SaveMeta)))) return result("failed", from, { restored, error: "'이전 중' 표시를 확인하지 못했다 — 아무것도 바꾸지 않는다" });
  for (const { prefix } of SAVE_KEYS) {
    const before = durable[prefix];
    const after = migrated.data[prefix] ?? null;
    if (after === before) continue;
    if (!(await writeChecked(prefix + userHash, after))) return result("failed", from, { restored, error: `이전 쓰기를 확인하지 못했다(${prefix}) — 표시를 남겨 다음 부팅에 되돌린 뒤 다시` });
  }
  // 동기 미러는 판 번호 **전에** 맞춘다 — 판 번호 뒤에 죽으면 다음 부팅이 localStorage(옛 값)를 먼저 믿어 이전된 값을 되돌린다
  for (const k of mirrorKeys) {
    const v = migrated.data[k.prefix];
    if (v === undefined) io.localRemove(k.prefix + userHash);
    else io.localSet(k.prefix + userHash, v);
  }
  await io.set(metaKey, JSON.stringify({ schema: target } satisfies SaveMeta));
  await settleMirrors(Object.fromEntries(SAVE_KEYS.map((k) => [k.prefix, migrated.data[k.prefix] ?? null])), migrated.data);
  return { status: "migrated", from, to: target, applied: migrated.applied, restored };
}
