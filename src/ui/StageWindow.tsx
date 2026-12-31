/**
 * 스테이지 창 (2026-12-31, 사용자: "던전을 스테이지 창을 하나둬서 시간제한도 두고 스테이지마다 깨게") — 목장에서 층을 한눈에 보고 다음 층 도전을 고른다.
 *   깬 층(✓) · 지금 도전할 층(제한 시간 · 대장 시간 · 도전 단추) · 아직 잠긴 층을 한 줄씩. 실제 도전은 사냥터의 손으로 깨는 도전(progression/stageChallenge)이 그대로 맡는다.
 *   전면 창(aria-modal)이라 떠 있는 동안 사냥터는 멈춘다(titans/huntPause).
 */
import { huntingArea, BOSS_TIME_SEC } from "../titans/model";
import { CHALLENGE_TIME_SEC, clockText } from "../progression/stageChallenge";
import { CloseX } from "./CloseX";
import "./stageWindow.css";

/** 위로 보여 줄 잠긴 층 수 · 아래로 보여 줄 깬 층 수 */
const AHEAD = 3, BEHIND = 5;

export function StageWindow(props: {
  /** 가장 높이 깬 층(0 = 아직 없음) */
  cleared: number;
  /** 다음 층이 다음 지역이라 진입로가 막혔나 */
  gated: boolean;
  /** 이미 도전 중인가 */
  ongoing: boolean;
  hard: boolean;
  onChallenge: () => void;
  onHunt: () => void;
  onClose: () => void;
}) {
  const next = props.cleared + 1;
  const top = next + AHEAD, bottom = Math.max(1, props.cleared - BEHIND + 1);
  const rows: number[] = [];
  for (let n = top; n >= bottom; n -= 1) rows.push(n);
  const go = () => { props.onClose(); props.onChallenge(); };
  return (
    <div className="stage-window-back" role="presentation" onClick={props.onClose}>
      <section className="stage-window" role="dialog" aria-modal="true" aria-label="스테이지" onClick={(e) => e.stopPropagation()}>
        <header>
          <b>스테이지{props.hard ? " · 어려움" : ""}</b>
          <CloseX onClose={props.onClose} />
        </header>
        <p className="stage-window-rule">새 층은 손으로 깹니다. 제한 시간 {clockText(CHALLENGE_TIME_SEC)} 안에 몬스터를 모두 잡으면 대장이 나오고, 대장은 {BOSS_TIME_SEC}초 안에 쓰러뜨려야 합니다. 시간이 다 되거나 쓰러지면 아래 층에서 자동 사냥으로 힘을 기릅니다.</p>
        <ol className="stage-window-list">
          {rows.map((n) => {
            const state = n <= props.cleared ? "done" : n === next ? (props.gated ? "blocked" : "now") : "locked";
            return (
              <li key={n} className={`stage-row is-${state}`} data-stage={n}>
                <span className="stage-row-n">{state === "done" ? "✓" : state === "now" ? "⚔" : "🔒"}<b>STAGE {n}</b></span>
                <span className="stage-row-area">{huntingArea(n).name}</span>
                {state === "done" && <small>돌파{n === props.cleared ? " · 자동 사냥 층" : ""}</small>}
                {state === "now" && (
                  <button type="button" className="stage-row-go" onClick={go}>
                    <b>{props.ongoing ? "도전 이어 가기" : "도전"}</b>
                    <small>⏱ {clockText(CHALLENGE_TIME_SEC)} + 대장 {BOSS_TIME_SEC}초</small>
                  </button>
                )}
                {state === "blocked" && <small>다음 지역 진입로를 먼저 여세요</small>}
                {state === "locked" && <small>앞 층을 깨면 열립니다</small>}
              </li>
            );
          })}
        </ol>
        <button type="button" className="stage-window-hunt" onClick={() => { props.onClose(); props.onHunt(); }}>STAGE {Math.max(1, props.cleared)} 자동 사냥하러 가기</button>
      </section>
    </div>
  );
}
