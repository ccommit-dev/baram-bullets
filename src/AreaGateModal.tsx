import { CloseX } from "./ui/CloseX";
import { assetUrl } from "./asset";
import { nextAreaName, stageCeilingFor } from "./progression/idle";
import { HUNTING_AREAS, huntingArea } from "./titans/model";
import { nadamGoal } from "./nadam/nadamRules";

type Props = {
  /** 현재 개척도 (1~5) */
  pioneeredArea: number;
  onGoNadam: () => void;
  onDismiss: () => void;
};

/**
 * 지역 개척 게이트 차단 모달.
 *
 * 지역 대장을 넘으면 뜬다. 2026-12-28 부터 다음 땅은 나담 활쏘기 우승으로 연다(예전엔 초원 수비전 장 대장).
 * 몇 번이든 다시 쏠 수 있어 벽에 갇힌 느낌이 되지 않게 바로 도전 단추를 둔다.
 */
export function AreaGateModal({ pioneeredArea, onGoNadam, onDismiss }: Props) {
  const nextArea = huntingArea(stageCeilingFor(pioneeredArea) + 1);
  return (
    <div className="exit-modal gate-modal" role="dialog" aria-modal="true">
      <div className="exit-card gate-card">
        <CloseX onClose={onDismiss} />
        <div className="gate-doors" aria-hidden="true">
          <span className="gate-door left" />
          <span className="gate-door right" />
          <img className="gate-crest" src={assetUrl("ui/idle/gate-locked.png")} alt="" />
          <span className="gate-seal">
            {pioneeredArea}/{HUNTING_AREAS.length}
          </span>
        </div>
        <p className="brand">잠긴 지역</p>
        <h2 className="exit-title">{nextAreaName(pioneeredArea) ?? "미지의 영역"}</h2>
        <p className="gate-desc">
          이 땅의 부족은 활 솜씨를 보고 따릅니다.
          <br />
          <b>나담 활쏘기 {nadamGoal(pioneeredArea)}점</b>을 넘기면 길이 열립니다.
        </p>
        <p className="gate-reward">개방 시 획득 배율 ×{nextArea.rewardMultiplier}</p>
        <button type="button" className="cta" onClick={onGoNadam}>
          나담 활쏘기 도전
        </button>
        <button type="button" className="cta cta-ghost" onClick={onDismiss}>
          여기서 더 사냥하기
        </button>
      </div>
    </div>
  );
}
