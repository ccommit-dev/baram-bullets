import type { CSSProperties } from "react";
import { CloseX } from "./ui/CloseX";
import { nextAreaName, stageCeilingFor } from "./progression/idle";
import { HUNTING_AREAS, huntingArea } from "./titans/model";
import { nadamGoal, nadamStage } from "./nadam/nadamRules";
import gateGobiBannerUrl from "./ui/gate-gobi-banner.webp";
import nadamBowIconUrl from "./ui/nadam-bow-icon.png";
import steppeGateCrestUrl from "./ui/steppe-gate-crest.png";
import steppeRewardIconUrl from "./ui/steppe-reward-icon.png";
import steppeHuntIconUrl from "./ui/steppe-hunt-icon.png";

type Props = {
  /** 현재 개척도 (1~10) */
  pioneeredArea: number;
  onGoNadam: () => void;
  onDismiss: () => void;
};

/**
 * 지역 개척 게이트 차단 모달 (2026-12-31 초원·고비 관문 리디자인)
 * - 나노바나나 3 고비 사막 관문 일러스트 + 초원풍 도트 아이콘 4종 + 하단 메뉴 겹침 없는 중앙 고정 배치
 */
export function AreaGateModal({ pioneeredArea, onGoNadam, onDismiss }: Props) {
  const nextArea = huntingArea(stageCeilingFor(pioneeredArea) + 1);
  const goal = nadamGoal(pioneeredArea);
  const bannerArt = nextArea.id === "forest" || nextArea.id === "desert2" ? gateGobiBannerUrl : nextArea.background;
  return (
    <div
      className="exit-modal gate-modal is-steppe-gate"
      role="dialog"
      aria-modal="true"
      aria-label="잠긴 지역 안내"
      onClick={onDismiss}
    >
      <div className="exit-card gate-card is-steppe-gate-card" onClick={(e) => e.stopPropagation()}>
        <CloseX onClose={onDismiss} />
        <div
          className="gate-doors is-art-banner"
          style={{ "--gate-bg": `url(${bannerArt})` } as CSSProperties}
          aria-hidden="true"
        >
          <div className="gate-banner-scrim" />
          <div className="gate-crest-wrap">
            <img className="gate-crest" src={steppeGateCrestUrl} alt="" />
          </div>
          <span className="gate-seal">
            지역 {pioneeredArea} / {HUNTING_AREAS.length}
          </span>
        </div>

        <div className="gate-copy">
          <span className="gate-pill">잠긴 지역 · 초원 관문</span>
          <h2 className="exit-title gate-area-title">{nextAreaName(pioneeredArea) ?? "미지의 영역"}</h2>
          <p className="gate-desc">
            이 땅의 부족은 활 솜씨를 보고 따릅니다.
            <span className="gate-goal-note">{nadamStage(pioneeredArea).windMax > 0 ? "바람과 지나가는 장애물을 보고 쏘세요. " : ""}별 셋까지 단계 보상을 받습니다.</span>
            <span className="gate-goal-chip">
              <img className="gate-inline-icon" src={nadamBowIconUrl} alt="" aria-hidden="true" />
              나담 활쏘기 <b>{goal}점</b> 달성 시 개방
            </span>
          </p>
          <div className="gate-reward-box">
            <span className="gate-reward-label">
              <img className="gate-inline-icon" src={steppeRewardIconUrl} alt="" aria-hidden="true" />
              개방 보상
            </span>
            <strong>사냥 획득 배율 ×{nextArea.rewardMultiplier}</strong>
          </div>
        </div>

        <div className="gate-actions">
          <button type="button" className="cta gate-cta-primary" onClick={onGoNadam}>
            <img className="gate-btn-icon" src={nadamBowIconUrl} alt="" aria-hidden="true" />
            <span>나담 활쏘기 도전 ›</span>
          </button>
          <button type="button" className="cta cta-ghost gate-cta-sub" onClick={onDismiss}>
            <img className="gate-btn-icon" src={steppeHuntIconUrl} alt="" aria-hidden="true" />
            <span>여기서 더 사냥하기</span>
          </button>
        </div>
      </div>
    </div>
  );
}
