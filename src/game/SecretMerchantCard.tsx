/** 비밀 상인 카드 — 원정 결과 화면(App.tsx)의 갈림길 안내 아래. 규칙과 값은 secretMerchant.ts */
import type { CharacterProgress } from "../progression/model";
import { skinNpcUrl } from "../skin/skinPack";
import { canAffordSecret, secretCostLabel, SECRET_OFFERS, type SecretOfferId } from "./secretMerchant";
import "./secretMerchant.css";

export function SecretMerchantCard({ progress, bought, note, busy, onBuy }: { progress: CharacterProgress; bought: readonly SecretOfferId[]; note: string; busy: boolean; onBuy: (id: SecretOfferId) => void }) {
  const art = skinNpcUrl("merchant");
  return (
    <section className="secret-merchant" aria-label="비밀 상인">
      <div className="sm-head">
        {art && <i className="sm-art" style={{ backgroundImage: `url(${art})` }} aria-hidden="true" />}
        <div>
          <b>비밀 상인이 나타났다!</b>
          <p>"비밀 대장을 쓰러뜨린 자에게만 팔지. 물건마다 한 번씩이야."</p>
        </div>
      </div>
      <div className="sm-offers">
        {SECRET_OFFERS.map((o) => {
          const sold = bought.includes(o.id), afford = canAffordSecret(progress, o);
          return (
            <button key={o.id} type="button" className={`sm-offer ${sold ? "is-sold" : ""}`} data-offer={o.id} disabled={busy || sold || !afford} onClick={() => onBuy(o.id)}>
              <b>{o.name}</b>
              <small>{o.desc}</small>
              <span className="sm-cost">{sold ? "판매 완료" : secretCostLabel(o)}{!sold && o.was && <s>{o.was}</s>}</span>
            </button>
          );
        })}
      </div>
      {note && <p className="sm-note" role="status">{note}</p>}
    </section>
  );
}
