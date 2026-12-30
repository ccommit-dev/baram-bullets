import type { CSSProperties } from "react";
import { CloseX } from "./ui/CloseX";
import { assetUrl } from "./asset";
import { nextAreaName, stageCeilingFor } from "./progression/idle";
import { HUNTING_AREAS, huntingArea } from "./titans/model";
import { nadamGoal, nadamStage } from "./nadam/nadamRules";

type Props = {
  /** 현재 개척도 (1~10) */
  pioneeredArea: number;
  onGoNadam: () => void;
  onDismiss: () => void;
};

/**
 * 지역 개척 게이트 차단 모달 (2026-12-31 UI 리디자인)
 * - 실제 다음 지역 배경 일러스트 + 고급 몽골 골드 배지/아이콘/타이포그래피
 */
export function AreaGateModal({ pioneeredArea, onGoNadam, onDismiss }: Props) {
  const nextArea = huntingArea(stageCeilingFor(pioneeredArea) + 1);
  const goal = nadamGoal(pioneeredArea);
  return (
    <div className="exit-modal gate-modal is-steppe-gate" role="dialog" aria-modal="true" aria-label="잠긴 지역 안내">
      <div className="exit-card gate-card is-steppe-gate-card">
        <CloseX onClose={onDismiss} />
        <div
          className="gate-doors is-art-banner"
          style={{ "--gate-bg": `url(${nextArea.background})` } as CSSProperties}
          aria-hidden="true"
        >
          <div className="gate-banner-scrim" />
          <div className="gate-crest-wrap">
            <img className="gate-crest" src={assetUrl("ui/idle/lock.png")} alt="" />
          </div>
          <span className="gate-seal">
            지역 {pioneeredArea} / {HUNTING_AREAS.length}
          </span>
        </div>

        <div className="gate-copy">
          <span className="gate-pill">잠긴 지역 · 관문</span>
          <h2 className="exit-title gate-area-title">{nextAreaName(pioneeredArea) ?? "미지의 영역"}</h2>
          <p className="gate-desc">
            이 땅의 부족은 활 솜씨를 보고 따릅니다.
            <span className="gate-goal-note">{nadamStage(pioneeredArea).windMax > 0 ? "바람과 지나가는 장애물을 보고 쏘세요. " : ""}별 셋까지 단계 보상을 받습니다.</span>
            <span className="gate-goal-chip">🏹 나담 활쏘기 <b>{goal}점</b> 달성 시 개방</span>
          </p>
          <div className="gate-reward-box">
            <span>✨ 개방 보상</span>
            <strong>사냥 획득 배율 ×{nextArea.rewardMultiplier}</strong>
          </div>
        </div>

        <div className="gate-actions">
          <button type="button" className="cta gate-cta-primary" onClick={onGoNadam}>
            🏹 나담 활쏘기 도전 ›
          </button>
          <button type="button" className="cta cta-ghost gate-cta-sub" onClick={onDismiss}>
            여기서 더 사냥하기
          </button>
        </div>
      </div>
    </div>
  );
}
