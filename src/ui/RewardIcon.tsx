import { assetUrl } from "../asset";
import type { EventGrant } from "../economy/eventShop";
import { CURRENCY_ICON_PATH } from "./CurrencyIcon";

/**
 * 보상 아이콘 — 텍스트 라벨("보석 35")만 있던 시즌 패스·토벌령·주간 도전·원정 일지·이벤트 상점에 실제 에셋을 붙인다.
 * 파일: public/ui/rewards/<id>.png (art-gen batch-icons.sh → scripts/place-icons.mjs) + 기존 출석 아이콘(public/ui/attendance).
 */
export type RewardIconKind =
  | "gems" | "materials" | "shards" | "cores" | "boost" | "allySkin" | "weaponFx"
  | "gold" | "silver" | "shoulderShards" | "forgeTickets" | "seasonXp";

const ICON_PATH: Record<RewardIconKind, string> = {
  gems: CURRENCY_ICON_PATH.gem,   // 재화 셋(보석 · 골드 · 은화)은 지갑과 같은 그림
  materials: "ui/attendance/enhance-stone.png",
  shards: "ui/rewards/ally-shard.png",
  cores: "ui/attendance/skill-orb.png",
  boost: "ui/rewards/boost.png",
  allySkin: "ui/rewards/ally-skin.png",
  weaponFx: "ui/rewards/weapon-fx.png",
  gold: CURRENCY_ICON_PATH.gold,
  /** 은화 = 공유 코인(sharedCoins) — 사냥터 골드와 다른 재화라 다른 그림(2026-11-13, 골드는 하나) */
  silver: CURRENCY_ICON_PATH.silver,
  shoulderShards: "ui/attendance/shoulder-shards.png",
  forgeTickets: "ui/rewards/forge-ticket.png",
  seasonXp: "ui/rewards/season-xp.png",
};

export const REWARD_ICON_KINDS = Object.keys(ICON_PATH) as RewardIconKind[];
/** 표에 없는 종류면 null — 예전엔 assetUrl(undefined) 가 터져 레벨업 화면째 멈췄다(App.tsx PERK_SKILL_ICON 주석, 2026-12-18 점검 4/7) */
export function rewardIconUrl(kind: RewardIconKind): string | null {
  const path = ICON_PATH[kind];
  return path ? assetUrl(path) : null;
}

export function RewardIcon({ kind, size = 22, className = "" }: { kind: RewardIconKind; size?: number; className?: string }) {
  const src = rewardIconUrl(kind);
  if (!src) return null;   // 그림만 비고 화면은 그대로 열린다
  return <img className={`reward-icon reward-icon-${kind} ${className}`} src={src} width={size} height={size} alt="" aria-hidden="true" data-reward={kind} />;
}

/** 아이콘 + 라벨 한 줄 — 셀·칩 공용 */
export function RewardChip({ kind, label, size = 20 }: { kind: RewardIconKind; label: string; size?: number }) {
  return <span className="reward-chip"><RewardIcon kind={kind} size={size} />{label}</span>;
}

/** 이벤트 상점 지급 내용 → 아이콘 종류 (카탈로그 순서 고정) */
export function grantRewardKinds(g: EventGrant): RewardIconKind[] {
  const out: RewardIconKind[] = [];
  if (g.gems) out.push("gems");
  if (g.gold) out.push("gold");
  if (g.materials) out.push("materials");
  if (g.allyShards) out.push("shards");
  if (g.cores) out.push("cores");
  if (g.shoulderShards) out.push("shoulderShards");
  if (g.forgeTickets) out.push("forgeTickets");
  if (g.idleBoostHours) out.push("boost");
  return out;
}
