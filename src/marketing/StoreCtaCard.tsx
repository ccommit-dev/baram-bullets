import { CloseX } from "../ui/CloseX";
import { openPlayStore } from "./storeLink";
import "./storeCta.css";

/**
 * 웹 판의 Play 설치 권유 (2026-12-30) — 앱이면 리뷰 창이 뜰 기분 좋은 순간(첫 나담 우승 · 첫 +15 강화)에 설치마다 한 번.
 * 띄울지는 App 이 marketing/storeLink 의 claimStoreCta 로 정한다. 닫기 X · 나중에 · 바깥 누르기로 닫힌다.
 */
export function StoreCtaCard({ trigger, onClose }: { trigger: string; onClose: () => void }) {
  return (
    <div className="exit-modal store-cta-modal" role="dialog" aria-modal="true" aria-labelledby="store-cta-title" onClick={onClose}>
      <div className="exit-card store-cta-card" onClick={(e) => e.stopPropagation()}>
        <CloseX onClose={onClose} />
        <p className="brand">Google Play</p>
        <h2 id="store-cta-title" className="exit-title">앱으로도 할 수 있습니다</h2>
        <p className="exit-desc">앱은 홈 화면에서 바로 열리고 방치 보상이 가득 차면 알려 줍니다. 웹 진행은 설정의 세이브 백업 코드로 옮깁니다.</p>
        <button type="button" className="cta store-cta-go" onClick={() => { openPlayStore(`cta-${trigger}`); onClose(); }}>
          Google Play 에서 받기
        </button>
        <button type="button" className="cta cta-ghost" onClick={onClose}>나중에</button>
      </div>
    </div>
  );
}
