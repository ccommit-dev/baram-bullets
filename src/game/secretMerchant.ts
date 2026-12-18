/**
 * 비밀 상인 (2026-12-10, 사용자: "비밀 stage에서만 나오는 비밀 상점 npc도 낮은 확률로 나오게") —
 * 원정 갈림길 '비밀 대장'(stages.ts kind "secret")을 깬 결과 화면에만 SECRET_MERCHANT_CHANCE 로 나타난다. 다른 칸 · 실패 · 사냥터에는 없다.
 * 새 재화는 없다 — 값은 이미 있는 상점 가격에 묶는다(유물 = 보석 뽑기 RELIC_DRAW · 강화석 = 보석 상자 GEM_PACK). 물건마다 이 만남에서 한 번씩.
 * 결과 화면을 떠나면 상인도 떠난다(다음 비밀 대장 클리어에서 다시 굴림). 화면은 SecretMerchantCard.tsx, 그림은 팩 주민 시트 "merchant"(scripts/retro/npc-vendor.mjs).
 */
import type { CharacterProgress } from "../progression/model";
import { GEM_PACK } from "../economy/gemCatalog";
import { addRelicSpare, drawRelicShards, relicDef, relicMerged, RELIC_DRAW } from "../titans/relics";

/** 비밀 대장 한 번 깰 때 상인이 서 있을 확률 */
export const SECRET_MERCHANT_CHANCE = 0.15;

export type SecretOfferId = "relic" | "material" | "shoulder";
export type SecretOffer = { id: SecretOfferId; name: string; desc: string; cost: { gems?: number; seals?: number }; /** 같은 물건의 상점 값 — 할인 표시 */ was?: string };

const RELIC_N = 3, MATERIAL_N = Math.round(GEM_PACK.materialPackAmount * 1.5), SHOULDER_N = 30;
export const SECRET_OFFERS: readonly SecretOffer[] = [
  { id: "relic", name: `유물 조각 ${RELIC_N}개`, desc: "보석 뽑기와 같은 확률", cost: { gems: RELIC_DRAW.singleCost * RELIC_N * 2 / 3 }, was: `보석 ${RELIC_DRAW.singleCost * RELIC_N}` },
  { id: "material", name: `강화석 ${MATERIAL_N}`, desc: "상자보다 1.5배", cost: { gems: GEM_PACK.materialPackCost }, was: `보석 ${Math.round(GEM_PACK.materialPackCost * MATERIAL_N / GEM_PACK.materialPackAmount)}` },
  { id: "shoulder", name: `견갑 조각 ${SHOULDER_N}`, desc: "인장과 맞바꾼다", cost: { seals: SHOULDER_N / 2 } },
];

/** 이번 클리어에 상인이 나오나 — 비밀 대장 칸만 */
export function rollSecretMerchant(kind: string | undefined, rng: () => number = Math.random): boolean {
  return kind === "secret" && rng() < SECRET_MERCHANT_CHANCE;
}

export const secretCostLabel = (o: SecretOffer): string => (o.cost.gems ? `보석 ${o.cost.gems}` : `수비전 인장 ${o.cost.seals}`);
export const canAffordSecret = (p: CharacterProgress, o: SecretOffer): boolean => p.redGems >= (o.cost.gems ?? 0) && p.expeditionSeals >= (o.cost.seals ?? 0);

/** 산다 — 값이 모자라면 그대로(got 빈 글자). updateCharacterProgress 안에서 부른다 */
export function buySecretOffer(p: CharacterProgress, id: SecretOfferId, rng: () => number = Math.random): { next: CharacterProgress; got: string } {
  const o = SECRET_OFFERS.find((x) => x.id === id);
  if (!o || !canAffordSecret(p, o)) return { next: p, got: "" };
  const paid = { ...p, redGems: p.redGems - (o.cost.gems ?? 0), expeditionSeals: p.expeditionSeals - (o.cost.seals ?? 0) };
  if (id === "relic") {
    const d = drawRelicShards(relicMerged(p.relics, p.relicSpare), RELIC_N, rng, "gem");
    if (d.got.length === 0) return { next: p, got: "" };   // 유물을 다 채운 계정 — 팔지 않는다
    return { next: { ...paid, relicSpare: addRelicSpare(p.relicSpare, d.got) }, got: d.got.map((r) => relicDef(r).name).join(" · ") };
  }
  if (id === "material") return { next: { ...paid, enhancementMaterials: p.enhancementMaterials + MATERIAL_N }, got: o.name };
  return { next: { ...paid, shoulderShards: p.shoulderShards + SHOULDER_N }, got: o.name };
}
