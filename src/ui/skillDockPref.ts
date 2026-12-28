/**
 * 사냥터 스킬 칸 위치 (2026-11-04, 사용자: "스킬아이콘 캐릭터 가까이" · 그 전: "엄지에서 멀다") — 둘이 서로 반대라 기본은 주인공 곁, 설정에서 왼쪽으로.
 * 기기에만 저장한다(게임 진행과 무관한 손 편의).
 */
const KEY = "dodge-bullets:skillDockLeft";
export const SKILL_DOCK_EVENT = "dodge-skill-dock-pref";

export function skillDockLeft(): boolean {
  try { return localStorage.getItem(KEY) === "1"; } catch { return false; }
}

export function setSkillDockLeft(left: boolean): void {
  try { localStorage.setItem(KEY, left ? "1" : "0"); } catch { /* 저장이 막혀도 이번 실행에는 적용한다 */ }
  window.dispatchEvent(new CustomEvent(SKILL_DOCK_EVENT, { detail: left }));
}

/**
 * 스킬 단추 숨기기 (2026-12-22, 사용자: "스킬 ui 숨기기 on/off") — 사냥 화면의 장착 스킬 단추만 감춘다. AUTO · ×2 단추는 남고, 스킬 AUTO 가 켜져 있으면 스킬은 그대로 나간다.
 * html 에 skill-ui-hidden 을 달아 CSS(ui/feedback1222.css)로만 감춘다. 기기에만 저장한다.
 */
const HIDE_KEY = "dodge-bullets:skillUiHidden";

export function skillUiHidden(): boolean {
  try { return localStorage.getItem(HIDE_KEY) === "1"; } catch { return false; }
}

export function setSkillUiHidden(hidden: boolean): void {
  try { localStorage.setItem(HIDE_KEY, hidden ? "1" : "0"); } catch { /* 저장이 막혀도 이번 실행에는 적용한다 */ }
  applySkillUiHidden(hidden);
}

export function applySkillUiHidden(hidden = skillUiHidden()): void {
  if (typeof document !== "undefined") document.documentElement.classList.toggle("skill-ui-hidden", hidden);
}

/**
 * 전투 배속 ×2 (2026-12-28, 12/23 손맛 피드백 1 "×2 는 설정으로 옮겨 하단 한 줄에 AUTO 두 개만") — 값은 그대로 사냥 저장(battleSpeed)에 있고,
 * 설정 창(App)은 사냥 화면(TitansGame)과 다른 컴포넌트라 이벤트로 바꿔 달라고 부탁한다. 지금 값은 사냥 화면이 알려 준 것을 쓴다.
 * 마이페이지에서 설정을 열면 사냥 화면이 내려가 있어 이벤트를 못 받는다 — 부탁을 맡겨 두고 사냥 화면이 다시 뜰 때 가져간다(takeBattleSpeedRequest).
 */
export const BATTLE_SPEED_EVENT = "dodge-battle-speed";
let battleSpeedNow: 1 | 2 = 1;
let pendingSpeed: 1 | 2 | null = null;
export const currentBattleSpeed = (): 1 | 2 => battleSpeedNow;
export function noteBattleSpeed(speed: 1 | 2): void { battleSpeedNow = speed; }
export function takeBattleSpeedRequest(): 1 | 2 | null { const p = pendingSpeed; pendingSpeed = null; return p; }
export function requestBattleSpeed(speed: 1 | 2): void {
  battleSpeedNow = speed;
  pendingSpeed = speed;
  window.dispatchEvent(new CustomEvent<1 | 2>(BATTLE_SPEED_EVENT, { detail: speed }));
}
