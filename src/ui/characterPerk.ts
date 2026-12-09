import type { CharacterSkinId } from "../titans/anim";

/** 캐릭터마다 붙는 작은 효과 — 마이페이지 칩 · 아래 메뉴 "캐릭터" 탭이 같은 말을 쓴다 */
export function characterPerk(skin: CharacterSkinId): string {
  return skin === "obsidian" ? "방치 효율 +1%p" : skin === "dawn" ? "방치 캡 +30분" : "";
}
