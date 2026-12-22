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
