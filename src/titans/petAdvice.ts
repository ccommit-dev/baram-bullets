/**
 * 펫 훈수 (2026-12-22, 사용자: "펫이 나의 행동패턴에 맞춰서 훈수를 글자로 뒀으면 좋겠어").
 * 사냥 중에 일어난 일(대장 실패 · 붉은 원에 맞음 · 원거리 탄에 맞음 · 잘 피함 · 손으로 스킬을 쓰는지 · 강화할 골드가 쌓였는지 · 한 층에 오래 있는지)을
 * 세어 두었다가, 지금 가장 도움이 될 한 줄을 고른다. 글은 펫 머리 위 말풍선(TopdownField petSay)으로만 보인다 — 토스트 · 팝업은 늘리지 않는다(2026-12-18 팝업 줄임).
 * 같은 말은 TIP_REPEAT_MS 안에 다시 하지 않고, 말과 말 사이는 SAY_GAP_MS 넘게 둔다.
 */

export type PetTipKey = "bossUpgrade" | "bossSkill" | "redCircle" | "rangedShot" | "niceDodge" | "upgradeReady" | "skillTap" | "stuckFloor" | "awakenReady" | "bossSpawn" | "idleCheer";

const TIPS: Record<PetTipKey, string[]> = {
  bossUpgrade: ["대장은 강화부터 해요!", "골드로 무기 올리고 다시 가요"],
  bossSkill: ["스킬 끼우고 대장 잡아요!", "대장엔 스킬 폭딜이 최고예요"],
  redCircle: ["붉은 원은 굴러서 피해요!", "바닥 원 뜨면 옆으로 휙!"],
  rangedShot: ["뒤에서 쏘는 놈부터 잡아요!", "조준선 밖으로 살짝 비켜요"],
  niceDodge: ["오~ 멋지게 피했어요!", "구르기 감각 좋은데요?"],
  upgradeReady: ["골드 쌓였어요! 무기 강화해요", "강화 단추 반짝여요, 눌러요!"],
  skillTap: ["스킬 다 찼는데 왜 안 써요?", "스킬 AUTO 켜 두면 편해요"],
  stuckFloor: ["장비 합성해서 티어 올려볼까요?", "대장간이나 캠프 상인 들러봐요"],
  awakenReady: ["각성 100%! 지금 변신해요!", "변신 게이지 꽉 찼어요, 눌러요!"],
  bossSpawn: ["보스 출현! 스킬 아끼지 마요!", "대장 떴다! 집중 공격해요!"],
  idleCheer: ["주인, 오늘 초원 바람 좋네요!", "캠프 상인 시간별 특가 봤어요?", "옆에 NPC 퀘스트도 챙겨요!"],
};

/** 말풍선이 떠 있는 시간(TopdownField 가 그린다) */
export const PET_SAY_MS = 4000;
/** 말과 말 사이 최소 간격 */
export const SAY_GAP_MS = 14_000;
/** 같은 말을 다시 하기까지 */
export const TIP_REPEAT_MS = 95_000;
/** 원 · 탄에 맞은 횟수를 세는 창 */
const WINDOW_MS = 25_000;

export type PetCoach = {
  lastSayAt: number;
  saidAt: Partial<Record<PetTipKey, number>>;
  picks: Partial<Record<PetTipKey, number>>;
  hits: number[];
  shots: number[];
  dodges: number[];
  bossFailAt: number;
  skillTapAt: number;
  richSince: number;
  floor: number;
  floorSince: number;
};

export function newPetCoach(now = 0): PetCoach {
  return { lastSayAt: now - SAY_GAP_MS + 8000, saidAt: {}, picks: {}, hits: [], shots: [], dodges: [], bossFailAt: 0, skillTapAt: now, richSince: 0, floor: 0, floorSince: now };
}

const recent = (list: number[], now: number) => { while (list.length && now - list[0] > WINDOW_MS) list.shift(); return list.length; };

/** 사냥 들판 사건 — 대장 기술 적중 · 회피, 원거리 탄 적중 */
export function coachField(c: PetCoach, kind: "hit" | "dodge" | "shot", now: number) {
  (kind === "hit" ? c.hits : kind === "shot" ? c.shots : c.dodges).push(now);
}
export function coachBossFail(c: PetCoach, now: number) { c.bossFailAt = now; }
/** 손으로 스킬을 눌렀다 */
export function coachSkillTap(c: PetCoach, now: number) { c.skillTapAt = now; }

export type CoachState = {
  /** 지금 사냥 층 */
  floor: number;
  /** 강화 단추를 지금 살 수 있나 */
  canUpgrade: boolean;
  /** 스킬 AUTO 가 꺼져 있고 장착한 스킬이 있나 */
  manualSkills: boolean;
  /** 장착한 스킬 수 */
  skillsEquipped: number;
  /** 설정에서 스킬 단추를 숨겼나 — 숨겼으면 누르라는 말 대신 AUTO 를 켜라고 한다 */
  skillUiHidden?: boolean;
  /** 각성(변신) 게이지가 100% 찼나 */
  awakenReady?: boolean;
  /** 보스전 중인가 */
  isBoss?: boolean;
};

/** 지금 할 말 — 없으면 null. 고른 말은 기록해 같은 말이 이어지지 않게 한다 */
export function coachTick(c: PetCoach, s: CoachState, now: number): { key: PetTipKey; text: string } | null {
  if (s.floor !== c.floor) { c.floor = s.floor; c.floorSince = now; }
  if (s.canUpgrade) { if (!c.richSince) c.richSince = now; } else c.richSince = 0;
  if (now - c.lastSayAt < SAY_GAP_MS) return null;
  const ok = (k: PetTipKey) => now - (c.saidAt[k] ?? -Infinity) > TIP_REPEAT_MS;
  const order: Array<[PetTipKey, boolean]> = [
    ["awakenReady", !!s.awakenReady],
    ["bossSpawn", !!s.isBoss],
    // 대장에게 막 졌다 — 살 강화가 있으면 강화, 없으면 스킬
    ["bossUpgrade", now - c.bossFailAt < 8000 && s.canUpgrade],
    ["bossSkill", now - c.bossFailAt < 8000 && !s.canUpgrade && s.skillsEquipped < 2],
    ["redCircle", recent(c.hits, now) >= 2],
    ["rangedShot", recent(c.shots, now) >= 3],
    ["upgradeReady", !!c.richSince && now - c.richSince > 10_000],
    ["skillTap", s.manualSkills && now - c.skillTapAt > 25_000],
    ["niceDodge", recent(c.dodges, now) >= 2],
    ["stuckFloor", now - c.floorSince > 180_000],
    ["idleCheer", now - c.lastSayAt > 36_000],
  ];
  for (const [k, want] of order) {
    if (!want || !ok(k)) continue;
    const lines = TIPS[k], n = c.picks[k] ?? 0;
    c.picks[k] = n + 1; c.saidAt[k] = now; c.lastSayAt = now;
    if (k === "niceDodge") c.dodges.length = 0;
    if (k === "redCircle") c.hits.length = 0;
    if (k === "rangedShot") c.shots.length = 0;
    if (k === "stuckFloor") c.floorSince = now;
    if (k === "skillTap" && s.skillUiHidden) return { key: k, text: "스킬 AUTO 를 켜 봐요" };
    return { key: k, text: lines[n % lines.length] };
  }
  return null;
}
