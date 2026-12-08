/**
 * 운영 지표 (2026-12-08, 계획서 ⑤ "튜토리얼 완료율 · 첫 세션 시간 · 첫 강화 · D1/D7 · 방치 수령 · 광고 완료 · 결제 전환").
 * 게임이 익명 설치 id(무작위) 하나와 이벤트 몇 개만 보낸다 — 이름 · 기기 · IP 는 받지도 저장하지도 않는다.
 * SQL 은 Durable Object SQLite 와 node:sqlite(scripts/verify-metrics.mjs) 가 같이 돌리도록 run(query, ...params) → rows 하나로만 쓴다.
 */

/** 받는 이벤트 — 이 밖의 이름은 버린다 */
export const METRIC_EVENTS = [
  "session_start", "session_end", "tutorial_complete", "hunt_upgrade",
  "idle_offer", "idle_claim", "ad_start", "ad_complete", "purchase_start", "purchase_complete",
];
const EVENT_SET = new Set(METRIC_EVENTS);
export const MAX_BATCH = 50;
export const MAX_BODY = 16_384;

export const SCHEMA = [
  "CREATE TABLE IF NOT EXISTS installs (iid TEXT PRIMARY KEY, first_day TEXT NOT NULL, qa INTEGER NOT NULL DEFAULT 0)",
  "CREATE TABLE IF NOT EXISTS active (iid TEXT NOT NULL, day TEXT NOT NULL, PRIMARY KEY (iid, day))",
  "CREATE TABLE IF NOT EXISTS firsts (iid TEXT NOT NULL, event TEXT NOT NULL, day TEXT NOT NULL, val REAL, PRIMARY KEY (iid, event))",
  "CREATE TABLE IF NOT EXISTS counts (day TEXT NOT NULL, event TEXT NOT NULL, qa INTEGER NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (day, event, qa))",
];

const finite = (v, max) => (typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= max ? v : null);

/** 보낸 그대로를 믿지 않는다 — 형식이 틀리면 null, 모르는 이벤트는 뺀다 */
export function cleanBatch(body) {
  if (!body || typeof body !== "object") return null;
  const iid = typeof body.iid === "string" && /^[A-Za-z0-9-]{8,40}$/.test(body.iid) ? body.iid : null;
  if (!iid || !Array.isArray(body.events)) return null;
  const events = [];
  for (const raw of body.events.slice(0, MAX_BATCH)) {
    if (!raw || typeof raw !== "object" || !EVENT_SET.has(raw.e)) continue;
    // 값은 하나만 — 세션 길이(초, 6시간 상한) 또는 층
    const v = raw.e === "session_end" ? finite(raw.v, 6 * 3600) : finite(raw.v, 100_000);
    events.push({ e: raw.e, v });
  }
  return events.length ? { iid, qa: body.qa ? 1 : 0, events } : null;
}

export const dayOf = (now) => new Date(now).toISOString().slice(0, 10);

/** 한 묶음 기록 — 날짜는 서버 시각(UTC)으로 */
export function ingest(run, batch, now = Date.now()) {
  const day = dayOf(now);
  run("INSERT OR IGNORE INTO installs (iid, first_day, qa) VALUES (?, ?, ?)", batch.iid, day, batch.qa);
  if (batch.qa) run("UPDATE installs SET qa = 1 WHERE iid = ?", batch.iid);
  run("INSERT OR IGNORE INTO active (iid, day) VALUES (?, ?)", batch.iid, day);
  for (const ev of batch.events) {
    run("INSERT INTO counts (day, event, qa, n) VALUES (?, ?, ?, 1) ON CONFLICT(day, event, qa) DO UPDATE SET n = n + 1", day, ev.e, batch.qa);
    run("INSERT OR IGNORE INTO firsts (iid, event, day, val) VALUES (?, ?, ?, ?)", batch.iid, ev.e, day, ev.v ?? null);
  }
}

const rate = (a, b) => (b > 0 ? Math.round((a / b) * 1000) / 1000 : null);

/** 계획서 지표 7개 — 기본은 테스트 모드(qa) 설치를 뺀다 */
export function metrics(run, { includeQa = false, now = Date.now() } = {}) {
  const today = dayOf(now), qa = includeQa ? "" : " AND i.qa = 0";
  const installs = Number(run(`SELECT COUNT(*) AS n FROM installs i WHERE 1 = 1${qa}`)[0]?.n ?? 0);
  const retention = (k) => {
    const row = run(
      `SELECT COUNT(*) AS n, COALESCE(SUM(EXISTS (SELECT 1 FROM active a WHERE a.iid = i.iid AND a.day = date(i.first_day, ?))), 0) AS r
       FROM installs i WHERE i.first_day <= date(?, ?)${qa}`,
      `+${k} day`, today, `-${k} day`,
    )[0] ?? { n: 0, r: 0 };
    return { eligible: Number(row.n), returned: Number(row.r), rate: rate(Number(row.r), Number(row.n)) };
  };
  const reached = (event) => Number(run(`SELECT COUNT(*) AS n FROM firsts f JOIN installs i ON i.iid = f.iid WHERE f.event = ?${qa}`, event)[0]?.n ?? 0);
  const total = (event) => Number(run(`SELECT COALESCE(SUM(n), 0) AS n FROM counts WHERE event = ?${includeQa ? "" : " AND qa = 0"}`, event)[0]?.n ?? 0);
  const firstSessions = run(`SELECT f.val AS v FROM firsts f JOIN installs i ON i.iid = f.iid WHERE f.event = 'session_end' AND f.val IS NOT NULL${qa} ORDER BY f.val`).map((r) => Number(r.v));
  const median = firstSessions.length ? firstSessions[Math.floor((firstSessions.length - 1) / 2)] : null;
  const byDay = run(`SELECT i.first_day AS day, COUNT(*) AS n FROM installs i WHERE i.first_day >= date(?, '-13 day')${qa} GROUP BY i.first_day ORDER BY i.first_day`, today).map((r) => ({ day: String(r.day), installs: Number(r.n) }));
  return {
    today, installs, includeQa,
    tutorialRate: rate(reached("tutorial_complete"), installs),
    firstSessionMedianSec: median, firstSessionSamples: firstSessions.length,
    firstUpgradeRate: rate(reached("hunt_upgrade"), installs),
    d1: retention(1), d7: retention(7),
    idleClaimRate: rate(total("idle_claim"), total("idle_offer")),
    adCompleteRate: rate(total("ad_complete"), total("ad_start")),
    payConversion: rate(reached("purchase_complete"), installs),
    byDay,
  };
}
