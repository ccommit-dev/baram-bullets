/**
 * 균열 정산 (2026-12-30, 예전 EventCenter grantRift 를 옮김) — 균열이 사냥터 방 전투(events/riftRoom)가 되어 판이 끝나는 곳이
 * 이벤트 센터가 아니라 사냥터라서, 두 곳이 같은 식을 쓰게 한 곳에 둔다.
 * 등급 배율은 은화 · 강화석 · 캐릭터 EXP 에만 탄다. 계정 EXP · 동료 조각은 그대로. 시즌 패스 XP 는 판마다 SEASON.xp.rift.
 */
import { addSeasonXp, SEASON } from "../economy/seasonPass";
import type { CharacterProgress } from "../progression/model";
import { updateCharacterProgress } from "../progression/storage";
import { ALLIES_ON } from "../progression/contentCut";
import { randomOwnedAlly } from "../titans/allies";
import { riftCharExp } from "../titans/characterLevel";
import { formatGold } from "../titans/model";
import { loadTitansSave } from "../titans/storage";
import type { RiftBase, RiftResult } from "./RiftSeal";

export async function grantRiftReward(userHash: string, base: RiftBase, r: RiftResult): Promise<{ progress: CharacterProgress; text: string }> {
  const gold = Math.floor(base.gold * r.mult), materials = Math.floor(base.materials * r.mult);
  const titans = await loadTitansSave(userHash);
  await updateCharacterProgress(userHash, (current) => {
    const shards = { ...current.allyShards };
    for (let i = 0; i < base.shards; i += 1) {
      const target = randomOwnedAlly(titans.heroes, Math.random, current.partyIds, current.allyStars);
      shards[target] = (shards[target] ?? 0) + 1;
    }
    const cid = current.activeCharacter || "default", characterExp = { ...current.characterExp, [cid]: (current.characterExp[cid] ?? 0) + riftCharExp(r.mult) };
    return { ...current, sharedCoins: current.sharedCoins + gold, exp: current.exp + base.exp, characterExp, enhancementMaterials: current.enhancementMaterials + materials, allyShards: shards };
  });
  const progress = await updateCharacterProgress(userHash, (current) => addSeasonXp(current, SEASON.xp.rift));
  const text = `은화 +${formatGold(gold)} / 캐릭터 EXP +${riftCharExp(r.mult)} / 계정 EXP +${base.exp.toLocaleString()} / 강화석 +${materials}${ALLIES_ON ? ` / 동료 조각 +${base.shards}` : ""}${base.mult > 1 ? ` / 이벤트 ×${base.mult}` : ""}`;
  return { progress, text };
}
