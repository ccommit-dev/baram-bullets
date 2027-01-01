/**
 * 사냥터 속도 고정 (2026-11-06 사용자 "지금처럼" → 2026-11-16 검사로) — node scripts/verify-pace-lock.mjs
 * balance-sim 균형형이 30일차 24~25층 · 벽 27~28일이어야 한다. 재화 합치기 · 수치 조정은 이걸 지켜야 들어간다.
 * 지갑 실험(통합 지갑)은 balance-sim --wallet merged --policy forge|hunt --idlek K [--rebirth reset] 로 따로 돌린다(2026-11-16 결과는 docs/FOCUS_2026-11-13.md).
 * 2027-01-01: 60일("2달치") 결정 트리 고정도 같이 잰다 — balance-sim.mjs 의 ctLockOk (Stage 자체는 유물 미시뮬레이션이라 아직 안 잠근다).
 */
import { execFileSync } from "node:child_process";
let fails = 0;
for (const days of [30, 60]) {
  try {
    const out = execFileSync(process.execPath, ["scripts/balance-sim.mjs", "--days", String(days), "--check"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    console.log(out.trim().split("\n").filter(Boolean).join("\n"));
  } catch (e) {
    console.log(String(e.stdout ?? "").trim().split("\n").filter(Boolean).join("\n"));
    fails += 1;
  }
}
console.log(fails ? `\n${fails} FAIL` : "\nALL PASS");
if (fails) process.exit(1);
