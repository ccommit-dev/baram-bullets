import { useEffect, useState } from "react";
import { assetUrl } from "./asset";
import type { HuntingAreaDef } from "./titans/model";

/** 초원 지역마다 한 줄 이야기(2026-12-18 피드백 "초원 몽골 시나리오나 개연성이 부족함") — 시작 이야기(ui/Prologue)의 적장 카라부란을 쫓는 길 — 팩 이름으로 바뀐 지역 이름이 열쇠라 팩이 없으면 비운다 */
const AREA_STORY: Record<string, string> = {
  "푸른 초원": "카라부란의 기병이 오보(돌무지)를 짓밟아 수호령이 성났습니다. 부모님을 끌고 간 발자국을 찾습니다.",
  "고비 사막": "발자국은 사막으로 이어집니다. 카라부란이 부른 눈보라에 서리 예티가 내려왔습니다.",
  "알타이 설원": "늑대 왕이 카라부란 편에 섰습니다. 왕관을 꺾으면 부모님이 끌려간 길이 열립니다.",
  "카라코룸 성": "불꽃 와이번이 지키는 옛 도읍 카라코룸, 카라부란의 진영이 가까워졌습니다.",
  "텡그리 하늘": "카라부란이 부른 먹구름 거인이 하늘을 가렸습니다. 거인을 넘어 부모님을 구합니다.",
};

type Props = {
  area: HuntingAreaDef;
  onDone: () => void;
};

/**
 * 지역 개척 성공 연출 — 성문이 갈라지며 새 사냥터 배경이 드러난다.
 * 성문 방어이 사냥터에 영향을 준다는 사실을 유저가 눈으로 확인하는 유일한 순간이라
 * 토스트가 아니라 전체 화면 연출로 처리한다.
 */
export function AreaUnlockBanner({ area, onDone }: Props) {
  const [phase, setPhase] = useState<"open" | "reveal" | "out">("open");

  useEffect(() => {
    const toReveal = window.setTimeout(() => setPhase("reveal"), 620);
    const toOut = window.setTimeout(() => setPhase("out"), 2900);
    const done = window.setTimeout(onDone, 3400);
    return () => {
      window.clearTimeout(toReveal);
      window.clearTimeout(toOut);
      window.clearTimeout(done);
    };
  }, [onDone]);

  return (
    <div className={`area-unlock phase-${phase}`} role="status" aria-live="polite">
      <div
        className="area-unlock-bg"
        style={{ backgroundImage: `url(${area.background})` }}
        aria-hidden="true"
      />
      <div className="area-unlock-scrim" style={{ background: `linear-gradient(180deg, ${area.sky}cc, ${area.ground}ee)` }} aria-hidden="true" />
      <span className="area-gate-half left" aria-hidden="true" />
      <span className="area-gate-half right" aria-hidden="true" />
      <div className="area-unlock-copy">
        <img className="area-unlock-crest" src={assetUrl("ui/idle/pioneer-flag.png")} alt="" aria-hidden="true" />
        <p className="brand">지역 개척</p>
        <h2 style={{ color: area.accent }}>{area.name}</h2>
        <p className="area-unlock-range">
          STAGE {area.stageFrom} – {area.stageTo >= 9999 ? "∞" : area.stageTo}
        </p>
        {AREA_STORY[area.name] && <p className="area-unlock-story">{AREA_STORY[area.name]}</p>}
        <p className="area-unlock-mult">획득 배율 ×{area.rewardMultiplier}</p>
        <div className="area-unlock-boss">
          <span>보스 · {area.bossName}</span>
        </div>
      </div>
    </div>
  );
}
