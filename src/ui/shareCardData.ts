import { assetUrl } from "../asset";
import { SHOULDER_DEFINITIONS } from "../equipment/shoulders";
import { shoulderIconUrl } from "./ShoulderIcon";
import { weaponBadgePath, weaponHuntLevel, weaponLevelName } from "../titans/weapons";
import { SKILL_BY_ID } from "../game/skills";
import { BRANCHES, STAGES } from "../game/stages";
import type { CharacterProgress, ShoulderId } from "../progression/model";
import { HEROES, type TitanHeroId } from "../titans/model";
import { allyIdleCell } from "../titans/SpriteArt";
import { loadTitansSave } from "../titans/storage";
import { ALLIES_ON } from "../progression/contentCut";
import type { ShareCardInput } from "./shareCard";

const SHOULDER_COL: Partial<Record<ShoulderId, number>> = { scout: 0, shadow: 1, ogre: 2, dragon: 3 };

/**
 * 공유 카드의 동료 · 장비 · 기록 칸 (2026-10-06) — 원정 결과 카드와 마이페이지 카드가 같은 것을 쓴다.
 * 동료는 편성(partyIds) 순서 그대로 넷, 레벨은 사냥터 저장에서 읽는다
 */
export async function shareCardExtras(userHash: string, progress: CharacterProgress): Promise<Pick<ShareCardInput, "allies" | "items" | "stats">> {
  const save = await loadTitansSave(userHash).catch(() => null);
  // 동료를 콘텐츠에서 뺀 판(contentCut)에선 "함께한 동료" 칸을 그리지 않는다 — 편성 id 가 저장에 남아 옛 동료 초상이 찍혔다
  const allies = (ALLIES_ON ? progress.partyIds : []).slice(0, 4).map((id) => {
    const def = HEROES.find((h) => h.id === id);
    const cell = allyIdleCell(id as TitanHeroId, progress.equippedAllySkins[id as TitanHeroId]);
    return { name: def?.name ?? id, level: save ? save.heroes[id as TitanHeroId] ?? undefined : undefined, ...cell };
  });
  const wk = progress.equippedWeaponKind ?? "sword";
  const wl = weaponHuntLevel(wk, progress.equippedWeaponLevel, progress.expeditionWeaponForge ?? {});
  const items: NonNullable<ShareCardInput["items"]> = [
    { name: weaponLevelName(wk, wl), sub: `+${wk === "sword" ? progress.equippedWeaponLevel : progress.expeditionWeaponForge?.[wk] ?? 0}`, src: assetUrl(weaponBadgePath(wk, wl)) },   // 장착 무기 그대로(2026-12-28 대장간 · 무기 일원화) — 예전엔 무엇을 껴도 "대검"과 검 그림
  ];
  if (progress.equippedShoulder) {
    const id = progress.equippedShoulder;
    const col = SHOULDER_COL[id];
    // 용아 견갑(돌파 보급, 2027-01-02)은 아직 시트에 없다 — 전용 아이콘을 통째로(크롭 없이)
    items.push(col !== undefined
      ? { name: SHOULDER_DEFINITIONS[id].name, sub: "견갑", src: assetUrl("titans/equipment/shoulders/shoulder-tier-sheet.png"), crop: { cols: 4, col } }
      : { name: SHOULDER_DEFINITIONS[id].name, sub: "견갑", src: shoulderIconUrl(id) });
  }
  for (const id of progress.expeditionLoadout.slice(0, 4)) {
    const def = SKILL_BY_ID[id];
    if (!def) continue;
    items.push({ name: def.weapon, sub: `Lv.${progress.expeditionSkills[id] ?? 0}`, src: assetUrl(`dodge/skills/${def.icon}.png`) });
  }
  const cleared = STAGES.filter((_, i) => (progress.dodgeStars[String(i)] ?? 0) >= 1).length;
  const stars = Object.values(progress.dodgeStars).reduce((a, b) => a + b, 0);
  const routes = BRANCHES.filter((b) => (progress.dodgeBranches[b.id] ?? 0) >= 1).length;
  const stats = [
    { label: "모험가", value: `Lv.${progress.level}` },
    { label: "수비전 진척", value: `${cleared}/${STAGES.length} · 갈림길 ${routes}` },
    { label: "수비전 별", value: `★ ${stars}/${STAGES.length * 3}` },
    progress.towerBestFloor > 0 ? { label: "끝없는 천탑", value: `${progress.towerBestFloor}층` } : { label: "사냥터 최고", value: `Stage ${progress.titanBestStage}` },
  ];
  return { allies, items, stats };
}
