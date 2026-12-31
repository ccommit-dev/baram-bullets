import { useMemo, useState } from "react";
import { HUNTING_AREAS, type HuntingAreaDef } from "./model";
import { assetUrl } from "../asset";
import { CloseX } from "../ui/CloseX";
import { STAGE_CHALLENGE_ON } from "../progression/stageChallenge";
import "./stageSelect.css";

/**
 * 스테이지 선택 (2026-12-31, 사용자: "스테이지 선택 ui도 마저 생성") — 10지역 카드 · 깬 층 고르기 · 새 층 도전.
 * 고르는 것은 깬 층(도달 층 − 1 까지)이고, 새 층은 '도전' 단추가 연다(손으로 깨는 규칙은 progression/stageChallenge).
 * 아직 열리지 않은 지역은 이유를 적는다: 나담 활쏘기로 개척하거나, 앞 지역을 먼저 깨야 한다.
 * 도전 규칙이 꺼진 동안(STAGE_CHALLENGE_ON = false, 2026-12-31 사용자: "도전은 삭제하고 그냥 자동 사냥으로 진행하게")은 새 층 단추가 '이어 오르기'다 —
 *   고른 층 되풀이를 풀고 도달 층으로 돌아가 자동 사냥으로 오른다(onChallenge 를 부르는 쪽이 가른다). 이 단추가 없으면 한 번 아래층을 고른 사람이 다시 오를 길이 없다.
 */
export type StageSelectProps = {
  /** 지금 서 있는 층 */
  stage: number;
  /** 도달 층(못 깬 가장 낮은 층 = 도전 층) */
  reached: number;
  /** 지역 개척으로 갈 수 있는 가장 높은 층 */
  ceiling: number;
  /** 테스트 모드 — 지역 문이 없다 */
  qaOpen: boolean;
  /** 전투 중이라 층을 못 옮기는 이유(없으면 옮길 수 있다) */
  busy: string | null;
  onPick: (stage: number) => void;
  onChallenge: () => void;
  onNadam: () => void;
  onClose: () => void;
};

/** 지도 그림 — 6~10지역은 자기 지도, 못 찾는 지역은 옛 지도(TopdownField 의 키와 같다) */
const THUMB: Record<string, string> = { steppe2: "steppe2", desert2: "desert2", tundra: "tundra", citadel: "citadel", sky: "sky" };
const thumbOf = (a: HuntingAreaDef) => assetUrl(`skinpacks/retro/topdown/bg/${THUMB[a.id] ?? a.id}.png`);
const rangeText = (a: HuntingAreaDef) => (a.stageTo >= 9999 ? `${a.stageFrom}+` : `${a.stageFrom}~${a.stageTo}`);

type Lock = null | { line: string };

export function StageSelect(p: StageSelectProps) {
  const farm = Math.max(1, p.reached - 1);
  const nowIdx = Math.max(0, HUNTING_AREAS.findIndex((a) => p.stage >= a.stageFrom && p.stage <= a.stageTo));
  const [openId, setOpenId] = useState<string>(HUNTING_AREAS[nowIdx].id);
  const [pick, setPick] = useState<number>(p.stage);
  // 도달 층이 이 지역에 닿았으면 연다(깬 층을 고르거나 새 층에 도전). 아직 닿지 못한 지역만 잠긴다
  const lockOf = (a: HuntingAreaDef): Lock => (a.stageFrom <= p.reached ? null : { line: `STAGE ${a.stageFrom}까지 올라와야 합니다` });
  const open = HUNTING_AREAS.find((a) => a.id === openId) ?? HUNTING_AREAS[nowIdx];
  const lo = open.stageFrom, hi = Math.min(open.stageTo, farm);
  const canPick = hi >= lo;
  const clamped = Math.min(hi, Math.max(lo, pick));
  const frontierHere = p.reached >= open.stageFrom && p.reached <= open.stageTo;
  const frontierBlocked = frontierHere && !p.qaOpen && p.reached > p.ceiling;
  const chips = useMemo(() => {
    const out: number[] = [];
    for (let s = lo; s <= hi; s += 1) out.push(s);
    return out;
  }, [lo, hi]);

  return (
    <div className="inbox-backdrop" role="presentation" onClick={p.onClose}>
      <section className="inbox-sheet stage-select-sheet" role="dialog" aria-modal="true" aria-label="스테이지 선택" onClick={(e) => e.stopPropagation()}>
        <header><b>스테이지 선택</b><small>도달 STAGE {p.reached}</small></header>
        <CloseX onClose={p.onClose} />
        <ul className="ss-areas" aria-label="지역">
          {HUNTING_AREAS.map((a, i) => {
            const lock = lockOf(a), isNow = i === nowIdx, isOpen = a.id === open.id, shut = !!lock;
            return (
              <li key={a.id}>
                <button type="button" className={`ss-area${isOpen ? " is-open" : ""}${isNow ? " is-now" : ""}${shut ? " is-locked" : ""}`} data-area={a.id} data-state={shut ? "locked" : isNow ? "now" : "open"}
                  disabled={shut} onClick={() => { setOpenId(a.id); setPick(isNow ? p.stage : Math.max(a.stageFrom, Math.min(a.stageTo, farm))); }}>
                  <span className="ss-thumb" style={{ backgroundImage: `url(${thumbOf(a)})` }} aria-hidden="true" />
                  <span className="ss-text">
                    <em>{i + 1}지역{isNow ? " · 지금" : ""}</em>
                    <b>{a.name}</b>
                    <small>{shut ? lock!.line : `STAGE ${rangeText(a)}`}</small>
                  </span>
                  {shut && <span className="ss-lock" aria-hidden="true">잠김</span>}
                </button>
              </li>
            );
          })}
        </ul>
        <div className="ss-detail" data-area={open.id}>
          <p className="ss-detail-title"><b>{open.name}</b><span>대장 {open.bossName}</span></p>
          {canPick ? (
            <>
              <div className="ss-chips" role="group" aria-label="깬 스테이지">
                {chips.length > 14
                  ? <input className="ss-range" type="range" min={lo} max={hi} step={1} value={clamped} aria-label="스테이지" onChange={(e) => setPick(Number(e.target.value))} />
                  : chips.map((s) => (
                    <button key={s} type="button" className={`ss-chip${s === clamped ? " is-on" : ""}${s === p.stage ? " is-here" : ""}`} data-stage={s} onClick={() => setPick(s)}>{s}</button>
                  ))}
              </div>
              <div className="ss-pickline"><span>STAGE <b>{clamped}</b></span>{chips.length > 14 && <small>{lo}~{hi}</small>}</div>
              <p className="ss-note">깬 스테이지는 자동 사냥으로 돌며, 고른 스테이지를 되풀이해 골드를 모읍니다.</p>
              <button type="button" className="ss-go" data-act="pick" disabled={!!p.busy || clamped === p.stage} onClick={() => p.onPick(clamped)}>
                {clamped === p.stage ? "지금 이 스테이지입니다" : `STAGE ${clamped}로 이동`}
              </button>
            </>
          ) : (
            <p className="ss-note">이 지역에는 아직 깬 스테이지가 없습니다.</p>
          )}
          {frontierHere && (
            frontierBlocked
              ? <button type="button" className="ss-go is-challenge" data-act="nadam" onClick={p.onNadam}>나담 활쏘기로 길 열기</button>
              : STAGE_CHALLENGE_ON
                ? <button type="button" className="ss-go is-challenge" data-act="challenge" disabled={!!p.busy} onClick={p.onChallenge}><b>도전</b> STAGE {p.reached}</button>
                : <button type="button" className="ss-go is-challenge" data-act="climb" disabled={!!p.busy || p.stage === p.reached} onClick={p.onChallenge}>{p.stage === p.reached ? "지금 가장 높은 스테이지입니다" : <><b>이어 오르기</b> STAGE {p.reached}</>}</button>
          )}
          {p.busy && <p className="ss-busy">{p.busy}</p>}
        </div>
      </section>
    </div>
  );
}
