/**
 * 맵 스테이지별 NPC & 토벌/수비 퀘스트 (2026-12-23). 2026-12-28 — NPC 퀘스트는 퀘스트 보상 창과 떼어 NPC 가 주는 "돌발 퀘스트"로 따로 연다 · 맵에서 NPC 를 찾아가 말 거는 퀘스트(talk) 추가.
 * 각 지역(1~5지역)에 고유 NPC가 배치되어 스테이지 토벌 · 보스 격파 · 초원 수비 · 강화 퀘스트를 제공한다.
 * 기존 우편 자리가 '퀘스트' 로 전환되며, 들판 위 NPC 를 직접 눌러도 해당 지역 퀘스트 창이 열린다.
 */
import type { CharacterProgress } from "../progression/model";
import { HUNTING_AREAS, huntingArea } from "./model";
import { KARABURAN_STAGE } from "./karaburan";
import { STAGE_CHALLENGE_ON } from "../progression/stageChallenge";
import { gateContentFor, gateContentLabel } from "../progression/idle";

export type StageQuestReward =
  | { kind: "gems"; amount: number }
  | { kind: "materials"; amount: number }
  | { kind: "silver"; amount: number }
  | { kind: "gold"; amount: number };

export type StageQuestDef = {
  id: string;
  areaId: number;
  title: string;
  desc: string;
  goal: number;
  /** talked = 맵에서 말을 건 NPC id 들(loadStageNpcTalked) */
  progressOf: (p: CharacterProgress, stage: number, weaponMastery: number, talked: readonly string[]) => number;
  reward: StageQuestReward;
  /** 미달성 시 바로 이동할 대상 */
  go?: "dodge" | "smithy" | "hunt" | "events" | "nadam" | "herd" | "challenge";
  /** main = 이야기를 잇는 메인 퀘스트(나담 활쏘기 우승) · side = 골라서 하는 곁 퀘스트(초원 수비전) */
  kind?: "main" | "side";
  /** 맵에서 이 NPC 에게 가서 말을 걸면 달성(NPC id) */
  talk?: string;
};

export type StageNpcDef = {
  areaId: number;
  id: string;
  name: string;
  role: string;
  greeting: string;
  /** 들판 위 NPC 도트 톤 */
  robe: string;
  hat: string;
  accent: string;
  /** 맵 위 안전한 배치 위치 (0~1 비율, 길가/게르 옆) */
  pos: [number, number];
  /** 이야기 장(2026-12-28, 사용자: "스테이지별 npc 퀘스트가 메인으로 해서 시나리오가 이어졌으면") — 시작 이야기(카라부란이 부모님을 끌고 감) 뒤를 잇는다 */
  chapter: string;
  story: readonly string[];
};

export const STAGE_NPCS: readonly StageNpcDef[] = [
  { areaId: 1, id: "batu", name: "장로 바투", role: "초원 촌장", greeting: "초원의 바람이 심상치 않구먼. 몬스터를 물리치고 내 말을 들어 보게!", robe: "#3b6ea5", hat: "#d8b25c", accent: "#facc15", pos: [0.18, 0.38], chapter: "1장 목동", story: ["자네 부모님을 끌고 간 카라부란의 기병은 고비 사막으로 넘어갔네.","혼자서는 못 이기네. 초원 대장을 넘고 나담 활쏘기에서 이기면 사막 부족이 자네를 따를 걸세."] },
  { areaId: 2, id: "temur", name: "상단장 테무르", role: "고비 상단", greeting: "사막 교역로가 막혔소! 도적과 괴수를 물리쳐 주면 후히 갚겠소.", robe: "#b45309", hat: "#fef3c7", accent: "#fb923c", pos: [0.80, 0.36], chapter: "2장 부족 규합", story: ["우리 상단도 카라부란에게 털렸소. 사막 부족들은 힘센 사람만 따른다오.","사막 대장을 넘고 초원 수비전에서 도적떼를 막아 내면 부족들이 자네 깃발 아래 모일 거요."] },
  { areaId: 3, id: "altan", name: "정찰병 알탄", role: "설산 감시자", greeting: "눈보라 너머로 괴수 무리가 몰려옵니다. 전선을 지켜 주십시오!", robe: "#0f766e", hat: "#e2e8f0", accent: "#67e8f9", pos: [0.20, 0.42], chapter: "3장 초원 통일", story: ["설원의 늑대 왕이 카라부란 편에 섰습니다. 설원 부족만 남았습니다.","늑대 왕을 꺾고 목동 런에서 양 떼를 지켜 내면 초원이 하나가 됩니다."] },
  { areaId: 4, id: "orhon", name: "대장장이 오르혼", role: "성채 장인", greeting: "강철 같은 무기가 필요할 때지. 장비를 단련하고 성채를 돌파하게!", robe: "#991b1b", hat: "#f59e0b", accent: "#fde047", pos: [0.78, 0.40], chapter: "4장 칸 즉위", story: ["모든 부족이 자네를 칸으로 부르네. 옛 도읍 카라코룸에서 칸의 칼을 받아 가게.","성채 대장을 넘고 나담에서 이기면 하늘 길이 열리네."] },
  { areaId: 5, id: "sor", name: "수호자 소르", role: "천탑 현자", greeting: "카라부란이 바로 위 구름 절벽에 있네. 그를 꺾고 부모님을 구한 뒤, 달아나면 천탑까지 쫓게!", robe: "#5b21b6", hat: "#fde68a", accent: "#c4b5fd", pos: [0.22, 0.36], chapter: "5장 카라부란 결전", story: ["카라부란은 먹구름 거인 뒤 하늘 진영에 숨었네. 부모님도 거기 계시네.","칸이여, 원정을 떠나게. 하늘을 넘으면 부모님을 만날 걸세."] },
];

// 6~10지역은 1~5지역의 다섯 사람이 원정을 따라온 것이다(2026-12-31) — 이름만 바뀐 같은 얼굴이라 다른 사람처럼 읽혔다. 인사말 첫 마디에 어디서 왔는지를 넣는다
const EXPANDED_STAGE_NPCS: readonly StageNpcDef[] = [
  ...STAGE_NPCS,
  { areaId: 6, id: "batu", name: "원로 바투", role: "황혼 기병대", greeting: "새벽 초원에서 여기까지 따라왔네. 카라부란의 잔존 기병들이 집결했으니 더욱 단련해 돌파하게!", robe: "#581c87", hat: "#fbbf24", accent: "#f59e0b", pos: [0.20, 0.40], chapter: "6장 황혼의 대초원", story: ["부모님을 구했으니 이제 달아난 카라부란의 잔당을 쫓을 차례네.", "황혼 초원을 평정하고 붉은 협곡으로 나아가게."] },
  { areaId: 7, id: "temur", name: "대상주 테무르", role: "적사 상단", greeting: "고비에서 여기까지 상단을 끌고 왔소. 협곡의 폭군을 꺾으면 전설의 교역로가 열리오!", robe: "#9a3412", hat: "#fed7aa", accent: "#fb923c", pos: [0.78, 0.38], chapter: "7장 붉은 협곡", story: ["협곡의 괴수들은 이전보다 훨씬 강인하오.", "어려움 난이도에도 도전해 보상을 키워 보시오."] },
  { areaId: 8, id: "altan", name: "빙하 척후 알탄", role: "빙하 감시자", greeting: "알타이에 이어 빙하령도 제가 살핍니다. 서리 거인이 깨어났습니다. 전선을 지켜 주십시오!", robe: "#0e7490", hat: "#e0f2fe", accent: "#38bdf8", pos: [0.22, 0.42], chapter: "8장 혹한의 빙하", story: ["서리 거인왕을 꺾어야 검은 성채로 진군할 수 있습니다.", "빙하령의 추위를 견디려면 장비와 유물을 더욱 단련해야 합니다."] },
  { areaId: 9, id: "orhon", name: "대장인 오르혼", role: "흑철 대장간", greeting: "카라코룸의 화로를 여기로 옮겼네. 검은 칸의 성채를 뚫으려면 최고의 무기가 필요할 걸세!", robe: "#7f1d1d", hat: "#fca5a5", accent: "#f43f5e", pos: [0.78, 0.40], chapter: "9장 검은 성채", story: ["흑철 대칸의 군단을 무너뜨리고 천공왕좌로 향하게.", "어려움 난이도의 보상으로 무기를 한계까지 단련할 수 있네."] },
  { areaId: 10, id: "sor", name: "대현자 소르", role: "천공 수호자", greeting: "하늘 진영에서 여기까지 함께 올랐네. 태초 폭풍룡이 왕좌를 지키네. 초원의 전설을 완성하게!", robe: "#4c1d95", hat: "#f5d0fe", accent: "#e879f9", pos: [0.24, 0.36], chapter: "10장 천공왕좌", story: ["모든 초원과 하늘을 정복한 대칸의 여정이 여기서 완성되네.", "태초의 폭풍룡을 넘어 영원한 초원의 수호자가 되게."] },
];

const totalKills = (p: CharacterProgress) => Object.values(p.monsterKills).reduce((a, b) => a + b, 0);

/** 스테이지가 속한 지역 번호(1~5) — NPC · 퀘스트의 areaId */
export function stageAreaIndex(stage: number): number {
  const area = huntingArea(stage);
  return Math.max(0, HUNTING_AREAS.findIndex((a) => a.id === area.id)) + 1;
}
/** 말 걸기 퀘스트 — 그 지역을 이미 지나쳤으면 만난 것으로 친다(이전 지역으로 돌아갈 수 없다) */
const talkQuest = (areaId: number, npc: string, title: string, reward: StageQuestReward): StageQuestDef => ({
  id: `npc-${areaId}-talk`, areaId, title, desc: "맵에서 찾아가 말 걸기", goal: 1, talk: npc, go: "hunt", reward,
  progressOf: (p, s, _wm, talked) => (talked.includes(npc) || stageAreaIndex(Math.max(p.titanBestStage, s)) > areaId ? 1 : 0),
});
/**
 * 지역 게이트 우승(메인) — 그 지역 다음 땅이 열렸으면 달성. 콘텐츠는 지역마다 다르다(나담 활쏘기 · 초원 수비전 · 목동 런 번갈아,
 * 2027-01-02 — progression/idle gateContentFor). id 는 예전처럼 -nadam 으로 둔다(이미 깬 사람의 보상 수령 기록이 그대로 쓰인다)
 */
const nadamQuest = (areaId: number, reward: StageQuestReward): StageQuestDef => {
  const kind = gateContentFor(areaId), label = gateContentLabel(kind);
  // 제목은 곁 퀘스트(dodgeQuest "초원 수비전 돌파" · herdQuest "양 떼 몰아오기")와 안 겹치게 고른다
  const title = kind === "nadam" ? "나담 활쏘기 우승" : kind === "dodge" ? "초원 수비전 승전" : "목동 런 완주";
  return {
    id: `npc-${areaId}-nadam`, areaId, kind: "main", title,
    desc: kind === "nadam" ? "지역 대장을 넘고 나담에서 이기기" : `지역 대장을 넘고 ${label}으로 다음 지역 열기`,
    goal: 1, go: kind, reward,
    progressOf: (p) => (p.pioneeredArea > areaId ? 1 : 0),
  };
};
/** 초원 수비전(곁 퀘스트) — 수비전 최고 기록 n 판 */
const dodgeQuest = (areaId: number, n: number, reward: StageQuestReward): StageQuestDef => ({
  id: `npc-${areaId}-dodge`, areaId, kind: "side", title: "초원 수비전 돌파", desc: `초원 수비전 ${n}판 깨기`, goal: n, go: "dodge", reward,
  progressOf: (p) => (p.firstClearDates.dodge ? Math.floor(p.dodgeBestStage) : 0),   // dodgeBestStage 는 최솟값이 1이라 한 판도 안 깨도 1 로 보인다
});
/** 새 콘텐츠를 쓰는 퀘스트(2026-12-30, 사용자: "처치 수 · STAGE 퀘스트가 저절로 깨져 새 콘텐츠를 안 쓴다") — 목동 런 · 길들이기 · 손으로 깨는 도전 · 긴급 의뢰 */
const herdQuest = (areaId: number, n: number, reward: StageQuestReward): StageQuestDef => ({
  id: `npc-${areaId}-herd`, areaId, title: "양 떼 몰아오기", desc: `목동 런 한 판에 양 ${n}마리 데려오기`, goal: n, go: "herd", reward,
  progressOf: (p) => p.herd.bestFlock,
});
const tameQuest = (areaId: number, reward: StageQuestReward): StageQuestDef => ({
  id: `npc-${areaId}-tame`, areaId, title: "초원 짐승 길들이기", desc: "목동 런 끝에 따라온 아기 동물 1마리 길들이기", goal: 1, go: "herd", reward,
  progressOf: (p) => Math.max(p.herd.tameCount, p.herd.tamed.length),   // 예전 저장의 길들인 늑대 · 독수리도 친다
});
const challengeQuest = (areaId: number, n: number, reward: StageQuestReward): StageQuestDef => ({
  id: `npc-${areaId}-challenge`, areaId, title: "도전 층 돌파", desc: `도전 STAGE ${n}번 손으로 깨기`, goal: n, go: "challenge", reward,
  progressOf: (p) => p.handClears,
});
const urgentQuest = (areaId: number, n: number, title: string, reward: StageQuestReward): StageQuestDef => ({
  id: `npc-${areaId}-urgent`, areaId, title, desc: `긴급 의뢰 현상범 ${n}명 잡기`, goal: n, go: "hunt", reward,
  progressOf: (p) => p.urgentCleared,
});
/**
 * 퀘스트 미리보기 애니메이션 종류(2026-12-31, 사용자: "그 퀘스트가 뭔지 미리 실행해서 보는 짧은 영상 또는 애니메이션") —
 *   public/ui/quest-preview/<종류>.webp 4칸 띠(나노바나나 3). 퀘스트가 무엇을 시키는지 그림 네 장으로 먼저 보여 준다.
 */
export type QuestPreviewKind = "hunt" | "boss" | "talk" | "smithy" | "nadam" | "dodge" | "urgent" | "herd";
export function questPreviewKind(q: StageQuestDef): QuestPreviewKind {
  if (q.talk) return "talk";
  if (q.go === "nadam") return "nadam";
  if (q.go === "dodge") return "dodge";
  if (q.go === "herd") return "herd";
  if (q.go === "smithy") return "smithy";
  if (q.go === "challenge") return "boss";
  if (q.id.endsWith("-urgent")) return "urgent";
  return q.id.endsWith("-kill") ? "hunt" : "boss";   // STAGE n 도달 = 그 층 대장을 넘는 일
}
export const questPreviewPath = (kind: QuestPreviewKind) => `ui/quest-preview/${kind}.webp`;
/** 맵 위 NPC 그림(28x36 도트) */
export const npcArtPath = (id: string) => `ui/npc/${id}.png`;

const ALL_STAGE_QUESTS: readonly StageQuestDef[] = [
  // 1지역 초원 (장로 바투)
  talkQuest(1, "batu", "장로 바투에게 인사", { kind: "materials", amount: 3 }),
  { id: "npc-1-kill", areaId: 1, title: "초원 토벌 시작", desc: "몬스터 20마리 처치", goal: 20, progressOf: (p) => totalKills(p), reward: { kind: "gold", amount: 500 }, go: "hunt" },   // 180 → 500(2026-12-30) — 1층 처치 골드 5 · 첫 강화 16~47 이라 처치 100마리 치. 더 올리면 첫 몇 분 강화가 한꺼번에 풀린다
  { id: "npc-1-weapon", areaId: 1, title: "무기 손질하기", desc: "무기 숙련 Lv.3 달성", goal: 3, progressOf: (_p, _s, wm) => wm, reward: { kind: "materials", amount: 6 }, go: "smithy" },
  { id: "npc-1-stage", areaId: 1, title: "초원 보스 격파", desc: "사냥터 STAGE 3 도달", goal: 3, progressOf: (p, s) => Math.max(p.titanBestStage, s), reward: { kind: "gems", amount: 8 }, go: "hunt" },
  challengeQuest(1, 2, { kind: "materials", amount: 5 }),
  // 메인 — 지역 대장을 넘은 뒤 나담 활쏘기에서 이기면 다음 지역이 열린다(2026-12-28, 예전엔 초원 수비전 장 대장이 열었다)
  nadamQuest(1, { kind: "gems", amount: 15 }),
  // 곁 퀘스트 — 초원 수비전은 이제 골라서 하는 콘텐츠(아이템 · 재화만). 지역 개척(pioneeredArea)으로는 달성되지 않는다
  { id: "npc-1-dodge", areaId: 1, kind: "side", title: "초원 수비 출정", desc: "초원 수비전 1회 돌파", goal: 1, progressOf: (p) => (p.firstClearDates.dodge || p.dodgeBestStage >= 2 ? 1 : 0), reward: { kind: "gems", amount: 10 }, go: "dodge" },
  // 2지역 고비 사막 (상단장 테무르)
  talkQuest(2, "temur", "상단장 테무르의 부탁", { kind: "silver", amount: 60 }),
  // 2지역 게이트는 나담이 아니라 초원 수비전(gateContentFor) — nadamQuest 가 알아서 수비전 퀘스트를 만든다
  nadamQuest(2, { kind: "gems", amount: 20 }),
  // 곁 퀘스트(최고 기록 N판, 메인과 별개) — 판 수는 1 · 3 · 5 · 5(2026-12-30) — 예전 5 · 10 · 20 은 곁 콘텐츠치고 너무 길었다
  dodgeQuest(2, 3, { kind: "silver", amount: 150 }),
  urgentQuest(2, 1, "교역로의 현상범", { kind: "silver", amount: 120 }),
  { id: "npc-2-stage", areaId: 2, title: "고비 사막 전진", desc: "사냥터 STAGE 8 도달", goal: 8, progressOf: (p, s) => Math.max(p.titanBestStage, s), reward: { kind: "gems", amount: 10 }, go: "hunt" },
  { id: "npc-2-weapon", areaId: 2, title: "사막의 명검", desc: "무기 숙련 Lv.12 달성", goal: 12, progressOf: (_p, _s, wm) => wm, reward: { kind: "materials", amount: 12 }, go: "smithy" },
  // 3지역 설산 (정찰병 알탄)
  talkQuest(3, "altan", "정찰병 알탄의 보고", { kind: "materials", amount: 8 }),
  // 3지역 게이트는 목동 런(gateContentFor) — 한 판에 양 30마리(idle.ts GATE_CONTENT 문턱과 같은 수)
  nadamQuest(3, { kind: "gems", amount: 25 }),
  dodgeQuest(3, 5, { kind: "materials", amount: 20 }),
  herdQuest(3, 30, { kind: "silver", amount: 220 }),
  { id: "npc-3-stage", areaId: 3, title: "설산 정상 돌파", desc: "사냥터 STAGE 15 도달", goal: 15, progressOf: (p, s) => Math.max(p.titanBestStage, s), reward: { kind: "gems", amount: 15 }, go: "hunt" },
  { id: "npc-3-forge", areaId: 3, title: "강철의 결의", desc: "대장간 강화 +5 달성", goal: 5, progressOf: (p) => p.bestForgeLevel, reward: { kind: "materials", amount: 18 }, go: "smithy" },
  // 4지역 황금 성채 (대장장이 오르혼)
  talkQuest(4, "orhon", "대장장이 오르혼의 주문", { kind: "silver", amount: 100 }),
  nadamQuest(4, { kind: "gems", amount: 30 }),
  dodgeQuest(4, 5, { kind: "materials", amount: 30 }),
  tameQuest(4, { kind: "gems", amount: 15 }),
  { id: "npc-4-stage", areaId: 4, title: "성채 수비 돌파", desc: "사냥터 STAGE 22 도달", goal: 22, progressOf: (p, s) => Math.max(p.titanBestStage, s), reward: { kind: "gems", amount: 18 }, go: "hunt" },
  { id: "npc-4-weapon", areaId: 4, title: "칸의 무기 단련", desc: "무기 숙련 Lv.30 달성", goal: 30, progressOf: (_p, _s, wm) => wm, reward: { kind: "materials", amount: 24 }, go: "smithy" },
  // 5지역 천탑 (수호자 소르)
  talkQuest(5, "sor", "수호자 소르의 가르침", { kind: "gems", amount: 8 }),
  // 메인 — 24층 카라부란 결전(titans/karaburan.ts). 깨면 부모님 구출 이야기가 뜨고 천탑으로 잇는다
  { id: "npc-5-karaburan", areaId: 5, kind: "main", title: "카라부란 결전", desc: `${STAGE_CHALLENGE_ON ? "도전 " : ""}STAGE 24 대장 카라부란 쓰러뜨리기`, goal: 1, progressOf: (p) => (p.titanBestStage > KARABURAN_STAGE ? 1 : 0), reward: { kind: "gems", amount: 30 }, go: "challenge" },
  nadamQuest(5, { kind: "gems", amount: 35 }),   // 5 ~ 9지역도 다음 땅은 나담 우승으로 연다(2026-12-31 지역 10개) — 보석은 1 ~ 4지역처럼 10 + 5 × 지역
  { id: "npc-5-stage", areaId: 5, title: "천탑의 정복자", desc: "사냥터 STAGE 30 도달", goal: 30, progressOf: (p, s) => Math.max(p.titanBestStage, s), reward: { kind: "gems", amount: 25 }, go: "hunt" },
  urgentQuest(5, 5, "전설의 현상금 사냥꾼", { kind: "gems", amount: 20 }),
  challengeQuest(5, 25, { kind: "gems", amount: 15 }),
  // 6~10지역 장기 원정(60일 플레이타임) 퀘스트
  { id: "npc-6-stage", areaId: 6, kind: "main", title: "황혼 초원 평정", desc: "사냥터 STAGE 45 도달", goal: 45, progressOf: (p, s) => Math.max(p.titanBestStage, s), reward: { kind: "gems", amount: 30 }, go: "hunt" },
  nadamQuest(6, { kind: "gems", amount: 40 }),
  { id: "npc-6-herd", areaId: 6, title: "황혼의 대목장", desc: "목동 런 한 판에 양 45마리 데려오기", goal: 45, progressOf: (p) => p.herd.bestFlock, reward: { kind: "silver", amount: 350 }, go: "herd" },
  { id: "npc-7-stage", areaId: 7, kind: "main", title: "붉은 협곡 돌파", desc: "사냥터 STAGE 60 도달", goal: 60, progressOf: (p, s) => Math.max(p.titanBestStage, s), reward: { kind: "gems", amount: 35 }, go: "hunt" },
  nadamQuest(7, { kind: "gems", amount: 45 }),
  { id: "npc-7-forge", areaId: 7, title: "적사의 대장장이", desc: "대장간 강화 +12 달성", goal: 12, progressOf: (p) => p.bestForgeLevel, reward: { kind: "materials", amount: 40 }, go: "smithy" },
  { id: "npc-8-stage", areaId: 8, kind: "main", title: "빙하령 수복", desc: "사냥터 STAGE 75 도달", goal: 75, progressOf: (p, s) => Math.max(p.titanBestStage, s), reward: { kind: "gems", amount: 40 }, go: "hunt" },
  nadamQuest(8, { kind: "gems", amount: 50 }),
  { id: "npc-9-stage", areaId: 9, kind: "main", title: "검은 성채 함락", desc: "사냥터 STAGE 95 도달", goal: 95, progressOf: (p, s) => Math.max(p.titanBestStage, s), reward: { kind: "gems", amount: 50 }, go: "hunt" },
  nadamQuest(9, { kind: "gems", amount: 55 }),
  { id: "npc-10-stage", areaId: 10, kind: "main", title: "천공왕좌 등극", desc: "사냥터 STAGE 120 도달", goal: 120, progressOf: (p, s) => Math.max(p.titanBestStage, s), reward: { kind: "gems", amount: 80 }, go: "hunt" },
];
/** 도전 규칙이 꺼져 있으면(progression/stageChallenge) 손으로 깨는 도전 퀘스트는 깰 길이 없으니 내놓지 않는다 */
export const STAGE_QUESTS: readonly StageQuestDef[] = STAGE_CHALLENGE_ON ? ALL_STAGE_QUESTS : ALL_STAGE_QUESTS.filter((q) => q.go !== "challenge");

export function stageNpcFor(stage: number): StageNpcDef {
  const idx = stageAreaIndex(stage) - 1;
  return EXPANDED_STAGE_NPCS[Math.min(EXPANDED_STAGE_NPCS.length - 1, idx)] ?? EXPANDED_STAGE_NPCS[0];
}

export function stageQuestsForArea(areaId: number): StageQuestDef[] {
  return STAGE_QUESTS.filter((q) => q.areaId === areaId);
}

/** 보상 아이콘(나노바나나 3 초원풍, 2026-12-28) — ui/npc/reward-<kind>.png */
export const rewardIconPath = (kind: StageQuestReward["kind"]) => `ui/npc/reward-${kind}.png`;
export function stageRewardText(r: StageQuestReward): string {
  switch (r.kind) {
    case "gems": return `보석 +${r.amount}`;
    case "materials": return `강화석 +${r.amount}`;
    case "silver": return `은화 +${r.amount}`;
    case "gold": return `골드 +${r.amount.toLocaleString()}`;
  }
}

const KEY_PREFIX = "dodgebullets:stage-npc-quests:v1:";

export function loadStageQuestClaimed(userHash: string): string[] {
  try {
    const raw = localStorage.getItem(KEY_PREFIX + userHash);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

const TALK_PREFIX = "dodgebullets:stage-npc-talk:v1:";

/** 맵에서 말을 건 NPC id 들 — 퀘스트 받은 표(claimed)와 같은 곁 키에 둔다(저장 세이브 필드를 늘리지 않는다) */
export function loadStageNpcTalked(userHash: string): string[] {
  try {
    const raw = localStorage.getItem(TALK_PREFIX + userHash);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export function saveStageNpcTalked(userHash: string, talked: string[]): void {
  try {
    localStorage.setItem(TALK_PREFIX + userHash, JSON.stringify(talked));
  } catch {
    // ignore
  }
}

export function saveStageQuestClaimed(userHash: string, claimed: string[]): void {
  try {
    localStorage.setItem(KEY_PREFIX + userHash, JSON.stringify(claimed));
  } catch {
    // ignore
  }
}
