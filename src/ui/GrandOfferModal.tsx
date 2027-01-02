/**
 * 돌파 보급 전면 팝업 (2027-01-02) — "한 번에 하나의 상품만 적절한 타이밍에" 큰 팝업으로.
 * 작은 인라인 카드(TitansGame momentOfferCard)와 같은 economy/momentOffers 데이터를 쓰되,
 * presentation: "grand" 인 5종(수부타이 · 백호 · 아기 고비곰 · 스킬 코어 · 용아 견갑)만 여기로 뜬다.
 * 수부타이 · 백호 · 아기 고비곰은 이미 있는 자산(캐릭터 시트 · 탈것 그림 · 펫 시트)을 그대로 쓴다 — 새 그림 없음.
 */
import { CloseX } from "./CloseX";
import { assetUrl } from "../asset";
import { cardSheetFor } from "./charCard";
import { heroFrames } from "../titans/spriteAnim";
import { monsterAnimStyle } from "../titans/spriteAnim";
import { rewardIconUrl } from "./RewardIcon";
import { shoulderIconUrl } from "./ShoulderIcon";
import { MOUNT_DEFS } from "../titans/mounts";
import { PET_GEM_PRICE } from "../titans/pets";
import { STORE_PRODUCTS, type StoreProduct } from "../economy/productCatalog";
import { priceNumber } from "../economy/gateFund";
import { momentTimeLeft, type MomentOfferDef, type MomentOfferState } from "../economy/momentOffers";
import { priceLabel } from "../payments/prices";
import "./grandOffer.css";

/** 보석 1개당 원화 — 기준 보석팩(gems-80)의 가격으로 환산. 못 구하면 null(근거 없는 숫자를 쓰지 않는다) */
function krwPerGem(): number | null {
  const base = STORE_PRODUCTS.find((p) => p.id === "gems-80");
  const n = base ? priceNumber(base.displayPrice) : null;
  return n ? n / 8 : null;
}

/** 취소선 정가 — 상품마다 비교 대상이 다르다(수부타이: 기존 캐릭터 정가, 백호·고비곰: 보석 환산가, 코어·견갑: 없음) */
function listPriceLabel(productId: string): string | null {
  if (productId === "deal-subutai") return STORE_PRODUCTS.find((p) => p.id === "char-obsidian")?.displayPrice ?? null;
  const rate = krwPerGem();
  if (!rate) return null;
  if (productId === "deal-whitetiger") return `₩${Math.round(MOUNT_DEFS.wolf.gemPrice * rate).toLocaleString("ko-KR")}`;
  if (productId === "deal-gobibear") return `₩${Math.round(PET_GEM_PRICE.skywolf * rate).toLocaleString("ko-KR")}`;
  return null;
}

function OfferArt({ productId }: { productId: string }) {
  switch (productId) {
    case "deal-subutai":
      return <i className="grand-offer-art grand-offer-art-char" style={{ backgroundImage: `url(${cardSheetFor("obsidian")})`, backgroundSize: `${heroFrames("idle") * 100}% 100%` }} aria-hidden="true" />;
    case "deal-whitetiger":
      return <img className="grand-offer-art" src={assetUrl("titans/mounts/wolf.webp")} alt="" />;
    case "deal-gobibear":
      return <i className="grand-offer-art grand-offer-art-pet" style={monsterAnimStyle("pet-skywolf", "idle")} aria-hidden="true" />;
    case "deal-cores":
      return <img className="grand-offer-art grand-offer-art-icon" src={rewardIconUrl("cores") ?? ""} alt="" />;
    case "deal-fang":
      return <img className="grand-offer-art grand-offer-art-icon" src={shoulderIconUrl("fang")} alt="" />;
    default:
      return null;
  }
}

export function GrandOfferModal({ offer, def, product, doubleReady, claimingProduct, nowTick, onBuy, onDismiss }: {
  offer: { productId: string } & MomentOfferState;
  def: MomentOfferDef;
  product: StoreProduct;
  doubleReady: boolean;
  claimingProduct: string | null;
  nowTick: number;
  onBuy: () => void;
  onDismiss: () => void;
}) {
  const listPrice = listPriceLabel(offer.productId);
  return (
    <div className="exit-modal grand-offer-modal" data-product={offer.productId} role="dialog" aria-modal="true" onPointerDown={(e) => e.stopPropagation()}>
      <div className="exit-card grand-offer-card">
        <CloseX onClose={onDismiss} />
        <span className="grand-offer-ribbon">한정 시간 특가</span>
        <div className="grand-offer-art-frame"><OfferArt productId={offer.productId} /></div>
        <h2 className="exit-title grand-offer-title">{def.title}</h2>
        <p className="grand-offer-sub">{def.subtitle}</p>
        <span className="grand-offer-timer">{momentTimeLeft(offer.until, nowTick)} 남음</span>
        <div className="grand-offer-price-row">
          {listPrice && <s className="grand-offer-list-price">{listPrice}</s>}
          <strong className="grand-offer-now-price">{priceLabel(product)}</strong>
          {doubleReady && <em className="grand-offer-double">첫 구매 2배</em>}
        </div>
        <p className="grand-offer-bonus">지금 사면 보석 +{offer.bonusGems}</p>
        <button type="button" className="grand-offer-buy" disabled={claimingProduct !== null} onClick={onBuy}>
          {claimingProduct === product.id ? "결제 중…" : `${product.name} 지금 받기`}
        </button>
        <button type="button" className="grand-offer-later" onClick={onDismiss}>나중에</button>
      </div>
    </div>
  );
}
