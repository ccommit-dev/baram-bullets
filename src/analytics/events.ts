/**
 * 분석 이벤트 큐 (계획안 §41) — SDK 없이 구조만 준비한다.
 * 로컬 링버퍼(최근 200건)에 쌓고 DEV 콘솔에 찍는다. P3에서 실제 Analytics 연동 시 flush 지점만 바꾼다.
 * 각 이벤트는 최소 데이터(stage·score·duration·reward·player_power)만 싣는다 — 개인정보 없음.
 *
 * 2026-12-08 운영 지표(계획서 ⑤): SEND 에 든 이벤트만 익명 설치 id(무작위 · 이 기기 저장소에만)와 함께 서버(server/src/metrics.js)로 보낸다.
 * 주소는 온라인 서버 주소(사이트 빌드) 또는 VITE_ANALYTICS_URL — 둘 다 없으면 지금처럼 로컬에만 쌓이고 아무것도 보내지 않는다.
 * 이름 · 기기 정보 · 위치는 싣지 않는다. 테스트 모드(qaUnlock)에서 보낸 묶음은 qa 표시가 붙어 기본 요약에서 빠진다.
 */
import { onlineUrl } from "../online/config";
import { qaUnlockOpen } from "../progression/qaUnlock";

export type AnalyticsEvent =
  | "game_start" | "game_end"
  | "beat_expedition_start" | "beat_expedition_end" | "beat_score_record"
  | "dungeon_enter" | "dungeon_start" | "dungeon_complete" | "dungeon_reward_claim"
  | "arrow_expedition_start" | "arrow_expedition_end" | "arrow_expedition_clear" | "arrow_expedition_fail"
  | "upgrade" | "reward_claim" | "ad_start" | "ad_complete" | "revive"
  | "session_start" | "session_end" | "tutorial_complete" | "hunt_upgrade" | "idle_offer" | "idle_claim" | "purchase_start" | "purchase_complete";

export type AnalyticsData = Partial<{
  stage: number; score: number; duration: number; reward: number; player_power: number;
  track: string; difficulty: string; combo: number; placement: string; content: string; result: string;
}>;

export type AnalyticsEntry = { event: AnalyticsEvent; at: number; data: AnalyticsData };

const KEY = "dodgebullets:analytics";
const MAX = 200;
let buffer: AnalyticsEntry[] | null = null;

function load(): AnalyticsEntry[] {
  if (buffer) return buffer;
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    buffer = Array.isArray(parsed) ? (parsed as AnalyticsEntry[]).filter((e) => e && typeof e.event === "string") : [];
  } catch {
    buffer = [];
  }
  return buffer;
}

/** 이벤트 기록 — 실패해도 게임을 멈추지 않는다 */
export function track(event: AnalyticsEvent, data: AnalyticsData = {}): void {
  try {
    const list = load();
    list.push({ event, at: Date.now(), data });
    while (list.length > MAX) list.shift();
    localStorage.setItem(KEY, JSON.stringify(list));
    if (import.meta.env.DEV) console.debug("[analytics]", event, data);
  } catch {
    /* storage unavailable */
  }
  if (SEND.has(event)) { try { enqueue(event, data); } catch { /* 보내기 실패는 게임과 무관 — Node 검사 번들처럼 import.meta.env 가 없을 때도 */ } }
}

/** 설치마다 한 번만 — 첫 강화 · 튜토리얼 완료처럼 "도달했나"만 보는 이벤트 */
export function trackOnce(event: AnalyticsEvent, data: AnalyticsData = {}): void {
  const key = `${ONCE_KEY}:${event}`;
  try {
    if (localStorage.getItem(key)) return;
    localStorage.setItem(key, "1");
  } catch { return; }
  track(event, data);
}

// ── 서버로 보내기 ──
const SEND = new Set<AnalyticsEvent>(["session_start", "session_end", "tutorial_complete", "hunt_upgrade", "idle_offer", "idle_claim", "ad_start", "ad_complete", "purchase_start", "purchase_complete"]);
const IID_KEY = "dodgebullets:iid", OUTBOX_KEY = "dodgebullets:analytics-outbox", ONCE_KEY = "dodgebullets:analytics-once";
const OUTBOX_MAX = 100, BATCH = 50;
type Outgoing = { e: AnalyticsEvent; v?: number };
let outbox: Outgoing[] | null = null;
let timer: number | undefined;

/** 보낼 곳 — 없으면 보내지 않는다 */
export function analyticsUrl(): string {
  return onlineUrl() || (import.meta.env.VITE_ANALYTICS_URL ?? "").trim().replace(/\/+$/, "");
}

/** 익명 설치 id — 무작위, 이 기기 저장소에만. 지우면 새 설치로 센다 */
export function installId(): string {
  try {
    const have = localStorage.getItem(IID_KEY);
    if (have && /^[A-Za-z0-9-]{8,40}$/.test(have)) return have;
    const id = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `i-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(IID_KEY, id);
    return id;
  } catch {
    return "";
  }
}

function loadOutbox(): Outgoing[] {
  if (outbox) return outbox;
  try { const raw = JSON.parse(localStorage.getItem(OUTBOX_KEY) ?? "[]") as unknown; outbox = Array.isArray(raw) ? (raw as Outgoing[]).filter((x) => x && SEND.has(x.e)) : []; } catch { outbox = []; }
  return outbox;
}
function saveOutbox(): void {
  try { localStorage.setItem(OUTBOX_KEY, JSON.stringify(loadOutbox())); } catch { /* ignore */ }
}

function enqueue(event: AnalyticsEvent, data: AnalyticsData): void {
  if (!analyticsUrl()) return;
  const list = loadOutbox();
  const v = data.duration ?? data.stage;
  list.push(typeof v === "number" && Number.isFinite(v) ? { e: event, v } : { e: event });
  while (list.length > OUTBOX_MAX) list.shift();
  saveOutbox();
  if (timer === undefined && typeof window !== "undefined") timer = window.setTimeout(() => { timer = undefined; void flushAnalytics(); }, 8000);
}

/** 쌓인 것을 한 묶음 보낸다 — beacon 은 페이지를 떠날 때(응답을 못 읽으니 보냈다고 치고 비운다) */
export async function flushAnalytics(beacon = false): Promise<void> {
  const url = analyticsUrl(), iid = installId(), list = loadOutbox();
  if (!url || !iid || !list.length) return;
  const sending = list.slice(0, BATCH);
  const body = JSON.stringify({ iid, qa: qaUnlockOpen(), events: sending });
  const drop = () => { outbox = loadOutbox().slice(sending.length); saveOutbox(); };
  try {
    // text/plain = 미리 묻기(preflight) 없는 요청 — 서버는 Origin 으로만 거른다
    if (beacon && typeof navigator !== "undefined" && navigator.sendBeacon) { if (navigator.sendBeacon(`${url}/api/events`, new Blob([body], { type: "text/plain" }))) drop(); return; }
    const res = await fetch(`${url}/api/events`, { method: "POST", body, headers: { "content-type": "text/plain" }, keepalive: true });
    if (res.ok || res.status === 400) drop();   // 400 = 서버가 버린 형식 — 다시 보내도 같다
  } catch { /* 오프라인 — 다음에 */ }
}

let sessionStart = 0, sessionWired = false;
/** 앱 시작에 한 번(main) — 세션 시작 · 화면을 떠날 때 세션 길이(초)를 보낸다 */
export function startAnalyticsSession(): void {
  if (sessionWired || typeof window === "undefined") return;
  sessionWired = true;
  sessionStart = Date.now();
  track("session_start");
  // pagehide 와 visibilitychange(hidden)가 연달아 와도 한 번만 — 먼저 온 쪽이 세션을 닫는다
  const leave = () => {
    if (!sessionStart) return;
    const ms = Date.now() - sessionStart;
    sessionStart = 0;
    track("session_end", { duration: Math.round(Math.min(6 * 3600_000, ms) / 1000) });
    void flushAnalytics(true);
  };
  // 휴대폰은 pagehide 없이 앱이 죽기도 해서 숨겨질 때마다 보낸다(첫 숨김까지가 "첫 세션 시간") · 돌아오면 새 세션
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") leave();
    else if (!sessionStart) { sessionStart = Date.now(); track("session_start"); }
  });
  window.addEventListener("pagehide", leave);
}

export function readEvents(): AnalyticsEntry[] {
  return [...load()];
}

export function clearEvents(): void {
  buffer = [];
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
}
