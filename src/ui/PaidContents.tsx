import { assetUrl } from "../asset";
import { paidContents, type PaidContentKind } from "../payments/contents";
import { rewardIconUrl } from "./RewardIcon";
import { shoulderIconUrl } from "./ShoulderIcon";
import "./paidContents.css";

const ICON: Record<Exclude<PaidContentKind, "shoulder" | "mount" | "pet" | "character">, () => string | null> = {
  gems: () => rewardIconUrl("gems"),
  silver: () => rewardIconUrl("silver"),
  materials: () => rewardIconUrl("materials"),
  cores: () => rewardIconUrl("cores"),
  shards: () => rewardIconUrl("shards"),
  boost: () => rewardIconUrl("boost"),
  idleCap: () => assetUrl("ui/idle/idle-report.png"),
  rift: () => assetUrl("ui/idle/rift.png"),
};

/** 상점 카드의 든 것 줄 — 그림 + 수량. 보석만 든 보석팩은 이름이 곧 내용이라 그리지 않는다 */
export function PaidContents({ productId }: { productId: string }) {
  const items = paidContents(productId);
  if (items.length === 0 || (productId.startsWith("gems-") && items.every((i) => i.kind === "gems"))) return null;
  return (
    <span className="paid-contents" data-paid-contents={productId}>
      {items.map((item) => {
        // 캐릭터 · 펫은 시트 그림이라 여기선 아이콘 없이 글자만(카드가 좁다) — mount/character는 contents.ts 가 채운 icon, 나머지는 위 ICON 표
        const src = item.shoulder ? shoulderIconUrl(item.shoulder) : item.icon ?? (item.kind in ICON ? ICON[item.kind as keyof typeof ICON]() : null);
        return (
          <span key={item.kind + item.amount} className={`paid-content paid-content-${item.kind}`} title={item.label} aria-label={item.label} data-kind={item.kind}>
            {src && <img src={src} alt="" aria-hidden="true" />}
            <b>{item.amount}</b>
          </span>
        );
      })}
    </span>
  );
}
