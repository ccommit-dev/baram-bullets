// 캐릭터 창 카드 — 말가이 대장군 결로 다시 그린 대기 6칸(scripts/retro/nb-char-cards.mjs, 2026-12-18 사용자: "캐릭터 창에 말가이 형태로 모든 리소스 수정").
//   카드는 캐릭터 고정 무기(titans/weapons CHARACTER_WEAPON)를 든다 — 무기를 고르는 건 말가이뿐이고, 말가이는 무기마다 다른 대기 시트(sheetFor)를 그대로 쓴다.
//   카드는 도트 팩(retro) 그림이라 팩이 꺼져 있거나 카드가 없는 캐릭터(말가이 = 팩 대기 시트)는 예전 대기 시트.
//   import.meta.glob 이 있어 노드 검사(verify-systems 번들)가 읽는 titans/ 밖, UI 쪽에 둔다.
import { sheetFor } from "../titans/anim";
import { activeSkinPack } from "../skin/skinPack";

const CARD_SHEETS = import.meta.glob("./chars-card/card-*.webp", { eager: true, query: "?url", import: "default" }) as Record<string, string>;

export function cardSheetFor(character: string, weaponKind?: string): string {
  const fallback = () => sheetFor(character, "idle", weaponKind);
  if (activeSkinPack()?.id !== "retro") return fallback();
  return CARD_SHEETS[`./chars-card/card-${character}.webp`] ?? fallback();
}
