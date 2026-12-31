/**
 * Google Play 게임즈 저장(Saved Games) — 안드로이드 앱에서 기기를 바꿔도 이어 한다 (2026-12-21, docs/SAVE_MIGRATION.md).
 *
 * 저장 칸에는 백업 코드와 같은 글(game/backup exportSave)을 그대로 넣는다. 불러올 때도 importSave 를 거쳐
 * 판 번호 · 앱보다 새 판 거절 · 체크섬 · 지갑 미러 처리를 백업 코드와 똑같이 받는다.
 *
 * 덮어쓰기 규칙 — 플레이 게임즈는 "마지막에 쓴 쪽이 이긴다"라서, 새 기기가 빈 저장을 먼저 올리면 클라우드 진행이 사라진다.
 * 그래서 이 기기는 **클라우드 칸이 자기가 마지막으로 쓰거나 받은 그 판(modifiedAt)일 때만** 올린다.
 * 처음 연결한 기기 · 다른 기기가 그사이 쓴 경우 · 다른 계정으로 바뀐 경우는 올리지 않고 플레이어에게 고르게 한다.
 * 모든 읽기 · 쓰기에 expectedPlayerId 를 넘겨, 계정이 중간에 바뀌면 플러그인이 거절한다.
 *
 * 켜는 조건 — 안드로이드 앱 + PLAY_GAMES_PROJECT_ID, 또는 iOS 앱(같은 플러그인이 Game Center 저장 게임으로 돈다, 2026-12-31). 이 값은 android/app/src/main/res/values/games-ids.xml 과 같아야 한다
 * (scripts/verify-play-cloud.mjs 가 본다). 비어 있으면 플러그인을 부르지 않는다.
 */
import { exportSave, importSave } from "../game/backup";
import { storageGet } from "../game/toss";
import { PLAY_CLOUD_PREFIX } from "./keys";
import { SAVE_SCHEMA } from "./migrations";

/** 플레이 콘솔 › Play 게임즈 서비스 › 설정의 프로젝트 ID. 콘솔 설정 전에는 비워 둔다 */
export const PLAY_GAMES_PROJECT_ID = "1041926729595";

const SLOT = "main";
/** 앱이 뒤로 갈 때마다 올리되, 너무 잦지 않게 */
const MIN_UPLOAD_GAP_MS = 60_000;

type PlayGamesApi = typeof import("@idleflowgames/capacitor-play-games").PlayGames;

/**
 * 이 기기와 클라우드 칸의 연결 — 기기에만 남긴다(백업 대상 아님).
 * syncedAt 은 이 기기가 마지막으로 쓰거나 받은 칸의 modifiedAt, contentId 는 그 칸에 든 백업 글의 시각 + 체크섬이다.
 * 막 쓴 뒤 칸 목록이 늦게 따라오면 modifiedAt 만으로는 남이 쓴 것처럼 보여서, 내용으로 한 번 더 가린다
 * (시각만 보면 다른 기기가 같은 밀리초에 내보낸 글을 내 것으로 여긴다 — 검사에서 잡혔다)
 */
type Link = { playerId: string; syncedAt: number | null; contentId?: string };

export type CloudStatus =
  | { kind: "off" }
  | { kind: "signed-out" }
  | { kind: "synced"; playerName: string; syncedAt: number | null }
  /** cloudNewer — 클라우드 진행을 이 앱보다 새 판 앱이 썼다. 불러올 수 없고, 덮어쓰기도 막는다(업데이트한 기기의 진행이 사라진다) */
  | { kind: "conflict"; playerName: string; cloudStage: number; cloudAt: number; localStage: number; cloudNewer: boolean }
  | { kind: "error"; message: string };

let api: PlayGamesApi | null = null;
let status: CloudStatus = { kind: "off" };
let player: { id: string; name: string } | null = null;
let lastUploadAt = 0;
let chain: Promise<unknown> = Promise.resolve();
const listeners = new Set<(s: CloudStatus) => void>();

function setStatus(next: CloudStatus): CloudStatus {
  status = next;
  for (const fn of listeners) fn(next);
  return next;
}

export function cloudStatus(): CloudStatus {
  return status;
}

export function onCloudStatus(fn: (s: CloudStatus) => void): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

/** 한 번에 하나씩 — 부팅 연결 · 뒤로 갈 때 올리기 · 단추가 겹쳐도 순서대로 */
function serial<T>(task: () => Promise<T>): Promise<T> {
  const run = chain.then(task, task);
  chain = run.catch(() => undefined);
  return run;
}

function platform(): string {
  try {
    const cap = (window as unknown as { Capacitor?: { getPlatform?: () => string } }).Capacitor;
    return cap?.getPlatform?.() ?? "web";
  } catch {
    return "web";
  }
}

/** 안드로이드는 Play 게임즈(프로젝트 ID 가 있을 때), iOS 는 같은 플러그인의 Game Center 저장(2026-12-31 사용자 "ios 배포 버전에는 ios 로그인 연동도").
 *  iOS 저장 칸은 GameKit 저장 게임이라 Game Center · iCloud 권한이 필요하다(ios/App/App/App.entitlements) */
export function playCloudAvailable(): boolean {
  const p = platform();
  return p === "ios" || (p === "android" && !!PLAY_GAMES_PROJECT_ID);
}

/** 화면에 쓸 서비스 이름 */
export function cloudServiceName(): string {
  return platform() === "ios" ? "Game Center" : "Google Play 게임즈";
}

// 플러그인 프록시를 async 함수에서 그대로 돌려주면 Promise 가 .then 을 찾아 부르고, 프록시는 그것을
// 네이티브 "PlayGames.then()" 호출로 보내 거부한다(2026-12-21 에뮬레이터 실측). toss.ts 의 Preferences 와 같은 함정이라 평범한 객체로 감싼다
async function plugin(): Promise<{ pg: PlayGamesApi }> {
  if (!api) {
    const mod = await import("@idleflowgames/capacitor-play-games");
    await mod.PlayGames.initialize();
    api = mod.PlayGames;
  }
  return { pg: api };
}

function readLink(hash: string): Link | null {
  try {
    const raw = localStorage.getItem(PLAY_CLOUD_PREFIX + hash);
    if (!raw) return null;
    const v = JSON.parse(raw) as Partial<Link>;
    if (typeof v.playerId !== "string") return null;
    return { playerId: v.playerId, syncedAt: typeof v.syncedAt === "number" ? v.syncedAt : null, contentId: typeof v.contentId === "string" ? v.contentId : undefined };
  } catch {
    return null;
  }
}

function writeLink(hash: string, link: Link): void {
  try { localStorage.setItem(PLAY_CLOUD_PREFIX + hash, JSON.stringify(link)); } catch { /* 다음 연결이 다시 묻는다 */ }
}

/** 이 기기 진행 — 사냥터 최고 층 */
export async function localStage(hash: string): Promise<number> {
  try {
    const raw = await storageGet("dodgebullets:titans:" + hash);
    const best = raw ? Number((JSON.parse(raw) as { bestStage?: unknown }).bestStage) : 0;
    return Number.isFinite(best) && best > 0 ? Math.floor(best) : 0;
  } catch {
    return 0;
  }
}

function contentIdOf(data: string): string | undefined {
  try {
    const v = JSON.parse(data) as { exportedAt?: unknown; checksum?: unknown };
    return typeof v.exportedAt === "string" && typeof v.checksum === "string" ? `${v.exportedAt}|${v.checksum}` : undefined;
  } catch {
    return undefined;
  }
}

function schemaOf(data: string): number {
  try {
    const v = (JSON.parse(data) as { schema?: unknown }).schema;
    return typeof v === "number" && Number.isInteger(v) ? v : 0;
  } catch {
    return 0;
  }
}

function errorText(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

async function cloudMeta(pg: PlayGamesApi, playerId: string) {
  const { snapshots } = await pg.listSnapshots({ expectedPlayerId: playerId });
  return snapshots.find((s) => s.name === SLOT) ?? null;
}

async function write(pg: PlayGamesApi, hash: string, playerId: string): Promise<void> {
  const data = await exportSave(hash);
  const stage = await localStage(hash);
  await pg.saveSnapshot({ name: SLOT, data, description: `STAGE ${stage}`, progressValue: stage, expectedPlayerId: playerId });
  lastUploadAt = Date.now();
  const meta = await cloudMeta(pg, playerId);
  writeLink(hash, { playerId, syncedAt: meta?.modifiedAt ?? null, contentId: contentIdOf(data) });
}

/** 클라우드 칸을 보고 올려도 되는지 정한다. 올려도 되면 올린다 */
async function check(hash: string, pg: PlayGamesApi, upload: boolean): Promise<CloudStatus> {
  if (!player) return setStatus({ kind: "signed-out" });
  let link = readLink(hash);
  // 다른 계정으로 바뀌었다 — 예전 계정의 연결은 이 계정 칸과 상관없다
  if (!link || link.playerId !== player.id) {
    link = { playerId: player.id, syncedAt: null };
    writeLink(hash, link);
  }
  const meta = await cloudMeta(pg, player.id);
  if (meta && meta.modifiedAt !== link.syncedAt) {
    const { snapshot } = await pg.loadSnapshot({ name: SLOT, expectedPlayerId: player.id });
    // 이 기기가 마지막에 쓴 그 글이면 남이 쓴 것이 아니다 — 목록이 늦었을 뿐
    if (snapshot && link.contentId && contentIdOf(snapshot.data) === link.contentId) {
      link = { ...link, syncedAt: snapshot.modifiedAt };
      writeLink(hash, link);
    } else {
      return setStatus({
        kind: "conflict",
        playerName: player.name,
        cloudStage: Math.floor(meta.progressValue ?? 0),
        cloudAt: meta.modifiedAt,
        localStage: await localStage(hash),
        cloudNewer: snapshot ? schemaOf(snapshot.data) > SAVE_SCHEMA : false,
      });
    }
  }
  if (!meta || upload) {
    await write(pg, hash, player.id);
    link = readLink(hash) ?? link;
  }
  return setStatus({ kind: "synced", playerName: player.name, syncedAt: link.syncedAt });
}

/** 로그인(부팅 때는 조용히, 단추로는 화면을 띄워서) 뒤 클라우드 칸을 본다 */
export function connectPlayCloud(hash: string, interactive: boolean): Promise<CloudStatus> {
  if (!playCloudAvailable()) return Promise.resolve(setStatus({ kind: "off" }));
  return serial(async () => {
    try {
      const { pg } = await plugin();
      const res = await pg.signIn({ silent: !interactive });
      if (!res.signedIn) {
        player = null;
        return setStatus({ kind: "signed-out" });
      }
      const p = res.player ?? await pg.getPlayer();
      player = { id: p.playerId, name: p.displayName };
      return await check(hash, pg, false);
    } catch (e) {
      return setStatus({ kind: "error", message: errorText(e) });
    }
  });
}

/** 지금 진행을 올린다 — 클라우드가 이 기기가 아는 판일 때만. force 는 플레이어가 "이 기기 진행"을 고른 경우 */
export function uploadPlayCloud(hash: string, opts: { force?: boolean; throttle?: boolean } = {}): Promise<CloudStatus> {
  if (!playCloudAvailable()) return Promise.resolve(status);
  return serial(async () => {
    if (!api || !player) return status;
    if (!opts.force && status.kind !== "synced") return status;
    // "이 기기 진행으로 저장"은 고르기 창에서만, 그리고 새 판 앱이 쓴 클라우드 진행은 덮지 않는다
    if (opts.force && (status.kind !== "conflict" || status.cloudNewer)) return status;
    if (opts.throttle && Date.now() - lastUploadAt < MIN_UPLOAD_GAP_MS) return status;
    try {
      if (opts.force) {
        await write(api, hash, player.id);
        return setStatus({ kind: "synced", playerName: player.name, syncedAt: readLink(hash)?.syncedAt ?? null });
      }
      return await check(hash, api, true);
    } catch (e) {
      return setStatus({ kind: "error", message: errorText(e) });
    }
  });
}

/** 클라우드 진행으로 이 기기 저장을 바꾼다. ok 면 다시 시작해야 한다 */
export function restorePlayCloud(hash: string): Promise<{ ok: true } | { ok: false; reason: string }> {
  if (!playCloudAvailable()) return Promise.resolve({ ok: false, reason: "Play 게임즈를 쓸 수 없습니다." });
  return serial(async () => {
    if (!api || !player) return { ok: false as const, reason: "Play 게임즈에 먼저 로그인하세요." };
    try {
      const { snapshot } = await api.loadSnapshot({ name: SLOT, expectedPlayerId: player.id });
      if (!snapshot) return { ok: false as const, reason: "클라우드에 저장이 없습니다." };
      const result = await importSave(hash, snapshot.data);
      if (!result.ok) return result;
      writeLink(hash, { playerId: player.id, syncedAt: snapshot.modifiedAt, contentId: contentIdOf(snapshot.data) });
      return { ok: true as const };
    } catch (e) {
      return { ok: false as const, reason: errorText(e) };
    }
  });
}

/** 부팅 때 한 번 — 조용히 로그인하고, 앱이 뒤로 갈 때마다 올린다 */
export async function startPlayCloud(hash: string): Promise<void> {
  if (!playCloudAvailable()) return;
  await connectPlayCloud(hash, false);
  try {
    const { App } = await import("@capacitor/app");
    await App.addListener("pause", () => { void uploadPlayCloud(hash, { throttle: true }); });
    const { pg } = await plugin();
    // 안드로이드 설정에서 계정을 바꾸거나 로그아웃하면 다시 본다(다른 계정이면 고르기로 돌아간다)
    await pg.addListener("signInStateChanged", () => { void connectPlayCloud(hash, false); });
  } catch {
    // 듣기를 못 걸어도 단추로 저장할 수 있다
  }
}
