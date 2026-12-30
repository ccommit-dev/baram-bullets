/**
 * 차원 균열 = 방 전투의 던전 변형 (2026-12-30 라이브 점검 18번: "차원 균열(STAGE 12 잠금)은 던전 변형으로만 재등장하게 해").
 *
 * 예전 균열 진입은 따로 뜨는 두드리기 화면(events/RiftSeal, 20초)이었다. 이제 진입하면 사냥터로 돌아가 깬 층(파밍 층)에서
 * 방 전투(titans/topdown/sim ROOM_RULE.rift — 멈추면 쏘고, 움직이면 열십자 탄막을 피한다)를 RIFT_ROOM_SEC 초 동안 한다.
 * 처치 수로 등급을 매기고, 등급 배율 · 보상 식은 예전 균열과 같다(riftSealRules RIFT_GRADE_MIN · riftGradeMult, events/riftGrant).
 * 도달 층 · 파밍 층 기록은 건드리지 않는다. 대장은 나오지 않는다(무리 열 번째에서 다시 첫 무리로).
 */
import { riftGrade, riftGradeMult } from "./riftSealRules";
import type { RiftResult } from "./RiftSeal";

/** 이벤트 센터 → 사냥터: 균열 한 판을 연다(detail = RiftBase, 진입 때 이미 횟수를 썼다) */
export const RIFT_ROOM_EVENT = "dodgebullets:rift-room";
/** 끝나기 전 판의 RiftBase — 진입 때 이벤트 센터가 쓰고 정산 때 사냥터가 지운다. 앱을 닫아 남았으면 다음 실행에 참가 보상(D)으로 정산 */
export const riftRoomPendingKey = (userHash: string) => `dodgebullets:rift-room-pending:${userHash}`;
/** 한 판 길이(초) — 창이 덮어 사냥이 멈춘 동안은 줄지 않는다 */
export const RIFT_ROOM_SEC = 30;
/** 처치 하나 = 예전 균열 점수 몇 점 — 10 처치(깬 층 한 층 몫)면 S */
export const RIFT_ROOM_KILL_SCORE = 2;

/** 처치 수 → 등급 · 배율 */
export function riftRoomResult(kills: number): RiftResult {
  const score = Math.max(0, Math.floor(kills)) * RIFT_ROOM_KILL_SCORE;
  const grade = riftGrade(score);
  return { score, grade, mult: riftGradeMult(grade) };
}
/** 등급표에 적는 처치 수 문턱(예전 점수 문턱 ÷ 처치 점수, 올림) */
export function riftRoomKillsFor(minScore: number): number {
  return Math.ceil(Math.max(0, minScore) / RIFT_ROOM_KILL_SCORE);
}
