/**
 * 유료 상품 카드에 보이는 "든 것" (2026-12-18, 사용자 표: 상품 · 가격 · 보석 · 보석 말고 든 것 · 구매 한도 · 지금 상태) — 예전엔 접힌 글자 줄로만 있어
 * 무엇을 사는지 펼쳐야 보였다. 지급 표(purchaseGrant) 하나에서 만들어 카드 · 스토어 설명 · 실제 지급이 어긋나지 않게 한다.
 */
import { assetUrl } from "../asset";
import { GATE_FUND_TOTAL_GEMS } from "../economy/gateFund";
import { PATRON } from "../economy/productCatalog";
import { SHOULDER_DEFINITIONS } from "../equipment/shoulders";
import type { ShoulderId } from "../progression/model";
import { MOUNT_DEFS } from "../titans/mounts";
import { PET_DEFS } from "../titans/pets";
import { CHARACTER_LABEL } from "../titans/anim";
import { purchaseGrant } from "./store";

export type PaidContentKind = "gems" | "silver" | "materials" | "cores" | "shoulder" | "boost" | "shards" | "idleCap" | "rift" | "mount" | "pet" | "character";
/** icon — 탈것처럼 그림이 간단한 종류만 여기서 직접 채운다(캐릭터 · 펫은 시트라 돌파 보급 팝업 그림을 따로 쓴다, ui/GrandOfferModal) */
export type PaidContent = { kind: PaidContentKind; amount: string; label: string; shoulder?: ShoulderId; icon?: string };

const n = (v: number) => v.toLocaleString("ko-KR");

export function paidContents(productId: string): PaidContent[] {
  const g = purchaseGrant(productId);
  if (!g) return [];
  const out: PaidContent[] = [];
  if (g.gems) out.push({ kind: "gems", amount: n(g.gems), label: `붉은 보석 ${n(g.gems)}` });
  if (g.patronDays) {
    // 하루 1 · 2 를 번갈아 30일 45 (patronDailyGems)
    out.push({ kind: "gems", amount: "1~2/일", label: `붉은 보석 매일 1~2개 · ${PATRON.days}일 ${n(Math.round(PATRON.dailyGems * PATRON.days))}개` });
    out.push({ kind: "idleCap", amount: `+${PATRON.capHours}h`, label: `방치 상한 +${PATRON.capHours}시간` });
    out.push({ kind: "rift", amount: `+${PATRON.riftBonus}/일`, label: `차원 균열 하루 +${PATRON.riftBonus}회` });
  }
  if (g.gateFund) out.push({ kind: "gems", amount: `총 ${n(GATE_FUND_TOTAL_GEMS)}`, label: `초원 수비전을 깰 때마다 붉은 보석 · 모두 ${n(GATE_FUND_TOTAL_GEMS)}개` });
  if (g.materials) out.push({ kind: "materials", amount: n(g.materials), label: `강화석 ${n(g.materials)}` });
  if (g.gold) out.push({ kind: "silver", amount: n(g.gold), label: `은화 ${n(g.gold)}` });
  if (g.cores) out.push({ kind: "cores", amount: n(g.cores), label: `스킬 코어 ${n(g.cores)}` });
  if (g.shoulder) out.push({ kind: "shoulder", amount: SHOULDER_DEFINITIONS[g.shoulder].name.replace(" 견갑", ""), label: SHOULDER_DEFINITIONS[g.shoulder].name, shoulder: g.shoulder });
  if (g.allyShards) out.push({ kind: "shards", amount: n(g.allyShards), label: `동료 조각 ${n(g.allyShards)}` });
  if (g.idleBoostHours) out.push({ kind: "boost", amount: `${g.idleBoostHours}h`, label: `방치 가속 ${g.idleBoostHours}시간` });
  if (g.character) out.push({ kind: "character", amount: CHARACTER_LABEL[g.character as keyof typeof CHARACTER_LABEL] ?? g.character, label: `캐릭터 ${CHARACTER_LABEL[g.character as keyof typeof CHARACTER_LABEL] ?? g.character}` });
  if (g.mount) out.push({ kind: "mount", amount: MOUNT_DEFS[g.mount].name, label: `탈것 ${MOUNT_DEFS[g.mount].name}`, icon: assetUrl(`titans/mounts/${g.mount}.webp`) });
  if (g.pet) out.push({ kind: "pet", amount: PET_DEFS[g.pet].name, label: `펫 ${PET_DEFS[g.pet].name}` });
  return out;
}
