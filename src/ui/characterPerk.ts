import type { CharacterSkinId } from "../titans/anim";
import { characterKit, passiveLabel, uniqueSkillLabel } from "../titans/characterKit";

/** 캐릭터마다 붙는 패시브 한 줄 — 마이페이지 칩 · 아래 메뉴 "캐릭터" 탭이 같은 말을 쓴다. 값은 titans/characterKit (2026-12-09 모든 캐릭터에 하나씩) */
export function characterPerk(skin: CharacterSkinId): string {
  return passiveLabel(characterKit(skin).passive);
}
/** 고유 스킬 — 이름 · 효과 한 줄(장착하면 사냥터에서 쿨마다 저절로) */
export function characterUnique(skin: CharacterSkinId): { name: string; effect: string } {
  const s = characterKit(skin).skill;
  return { name: s.name, effect: uniqueSkillLabel(s) };
}
