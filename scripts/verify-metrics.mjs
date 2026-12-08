#!/usr/bin/env node
// 운영 지표(server/src/metrics.js) 검사 — Durable Object 와 같은 SQL 을 node:sqlite 로 돌린다(서버 없이)
//   ① 형식 틀린 묶음 · 모르는 이벤트는 버린다  ② D1 · D7 은 설치 다음 날 · 7일 뒤 접속으로  ③ 첫 기록만 퍼널에(두 번째 강화는 세지 않음)
//   ④ 테스트 모드(qa) 설치는 기본 요약에서 빠진다  ⑤ 비율 지표(방치 수령 · 광고 완료 · 결제 전환 · 첫 세션 중앙값)
//   node scripts/verify-metrics.mjs
import { DatabaseSync } from "node:sqlite";
import { SCHEMA, cleanBatch, ingest, metrics } from "../server/src/metrics.js";

let fails = 0;
const ok = (name, cond, detail = "") => { console.log(`${cond ? "PASS" : "FAIL"} ${name}${cond ? "" : ` — ${detail}`}`); if (!cond) fails += 1; };
const db = new DatabaseSync(":memory:");
const run = (q, ...p) => (/^\s*(SELECT|WITH)/i.test(q) ? db.prepare(q).all(...p) : (db.prepare(q).run(...p), []));
for (const q of SCHEMA) db.exec(q);

const DAY = 86_400_000, t0 = Date.UTC(2026, 11, 1, 3);
ok("① 형식: iid 없음 · 짧은 iid · 모르는 이벤트만 → null", cleanBatch({ events: [{ e: "session_start" }] }) === null && cleanBatch({ iid: "abc", events: [{ e: "session_start" }] }) === null && cleanBatch({ iid: "abcdefgh-1", events: [{ e: "hack" }] }) === null);
const clipped = cleanBatch({ iid: "abcdefgh-1", events: [...Array(80)].map(() => ({ e: "hunt_upgrade", v: 3 })) });
ok("① 묶음 50건 상한 · 세션 길이는 6시간 상한", clipped.events.length === 50 && cleanBatch({ iid: "abcdefgh-1", events: [{ e: "session_end", v: 99_999 }] }).events[0].v === null);

const send = (iid, at, events, qa = false) => ingest(run, cleanBatch({ iid, qa, events }), at);
// A: 첫날 튜토리얼 · 강화 둘 · 방치 제안 둘 중 수령 하나 · 다음 날 돌아옴 · 7일 뒤 돌아옴 · 결제
send("install-aaaa", t0, [{ e: "session_start" }, { e: "tutorial_complete" }, { e: "hunt_upgrade", v: 2 }, { e: "hunt_upgrade", v: 3 }, { e: "session_end", v: 300 }]);
send("install-aaaa", t0 + DAY, [{ e: "session_start" }, { e: "idle_offer" }, { e: "idle_claim" }, { e: "ad_start" }, { e: "ad_complete" }]);
send("install-aaaa", t0 + 7 * DAY, [{ e: "session_start" }, { e: "idle_offer" }, { e: "purchase_start" }, { e: "purchase_complete" }]);
// B: 첫날만 · 강화 없음
send("install-bbbb", t0, [{ e: "session_start" }, { e: "session_end", v: 120 }, { e: "ad_start" }]);
// C: 테스트 모드 — 기본 요약에서 빠진다
send("install-qaqa", t0, [{ e: "session_start" }, { e: "tutorial_complete" }, { e: "purchase_complete" }], true);

const m = metrics(run, { now: t0 + 8 * DAY });
ok("④ 설치 수는 qa 빼고 2", m.installs === 2, JSON.stringify(m.installs));
ok("② D1 = 1/2 · D7 = 1/2", m.d1.eligible === 2 && m.d1.returned === 1 && m.d7.eligible === 2 && m.d7.returned === 1, JSON.stringify([m.d1, m.d7]));
ok("③ 튜토리얼 1/2 · 첫 강화 1/2(두 번 강화해도 한 번)", m.tutorialRate === 0.5 && m.firstUpgradeRate === 0.5, JSON.stringify([m.tutorialRate, m.firstUpgradeRate]));
ok("⑤ 방치 수령 1/2 · 광고 완료 1/2 · 결제 전환 1/2", m.idleClaimRate === 0.5 && m.adCompleteRate === 0.5 && m.payConversion === 0.5, JSON.stringify([m.idleClaimRate, m.adCompleteRate, m.payConversion]));
ok("⑤ 첫 세션 중앙값 = 120초(표본 2 — 아래쪽 중앙)", m.firstSessionMedianSec === 120 && m.firstSessionSamples === 2, JSON.stringify([m.firstSessionMedianSec, m.firstSessionSamples]));
const mq = metrics(run, { now: t0 + 8 * DAY, includeQa: true });
ok("④ qa 포함 요약은 3 설치 · 결제 전환 2/3", mq.installs === 3 && mq.payConversion === 0.667, JSON.stringify([mq.installs, mq.payConversion]));
ok("② 아직 하루가 안 지난 설치는 D1 분모에서 빠진다", metrics(run, { now: t0 + 1000 }).d1.eligible === 0);

console.log(fails ? `${fails} FAIL` : "ALL PASS");
process.exit(fails ? 1 : 0);
