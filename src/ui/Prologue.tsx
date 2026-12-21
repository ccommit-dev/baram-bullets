import { useState } from "react";
import { assetUrl } from "../asset";
import "./firstRun.css";

/**
 * 시작 이야기 (2026-12-18, 사용자: "초반에 징기즈칸처럼 몽골 초원에 양떼를 몰던 목동이 부모님이 적군 장수에게 잡혀가서
 * 부모님을 구하는 시나리오 및 내용을 게임시작 맨앞에 놔주고") — 첫 화면 다음, 진행법(GameGuide) 앞에 네 장면.
 * 그림은 나노바나나 3(Google Gemini 이미지 모델) 한 장(2×2)을 장면마다 잘랐다(public/ui/prologue/p2 · p4.webp만 남김).
 * 적장 카라부란은 이 게임에서 지은 이름이다. 지역 개척 연출(AreaUnlockBanner)의 한 줄 이야기가 이 뒤를 잇는다.
 * 누르면 다음 장면, "건너뛰기"로 바로 끝. 한 번 본 뒤에는 설정 → 게임 가이드로 다시 본다.
 * 2026-12-21 자체평가("줄거리 4쪽 · 건너뛰기가 작다") — 두 장면으로 줄이고(p2 · p4), 건너뛰기는 아래 "다음" 옆 큰 단추로.
 */
export const PROLOGUE_KEY = "dodgebullets:prologue-seen:v1";
export function prologueSeen(): boolean { try { return localStorage.getItem(PROLOGUE_KEY) === "1"; } catch { return true; } }
export function markPrologueSeen(): void { try { localStorage.setItem(PROLOGUE_KEY, "1"); } catch { /* 저장 불가 — 이번만 */ } }

const SCENES: { img: string; title: string; text: string }[] = [
  { img: "ui/prologue/p2.webp", title: "검은 폭풍의 밤", text: "적장 카라부란이 게르를 불태우고 목동의 부모님을 끌고 갔습니다." },
  { img: "ui/prologue/p4.webp", title: "초원의 기사가 되어", text: "다섯 땅을 지나 카라부란의 진영에서 부모님을 구하세요." },
];

/** onDone(skipped) — 건너뛰기면 true: 진행법도 넘기고 바로 사냥터(2026-12-21 자체평가 "건너뛰기 한 번으로 사냥터") */
export function Prologue({ onDone }: { onDone: (skipped: boolean) => void }) {
  const [i, setI] = useState(0);
  const finish = (skipped = false) => { markPrologueSeen(); onDone(skipped); };
  const next = () => (i + 1 < SCENES.length ? setI(i + 1) : finish());
  const s = SCENES[i];
  return (
    <div className="prologue" role="dialog" aria-modal="true" aria-label="시작 이야기" onClick={next}>
      <figure className="prologue-scene" key={i}>
        <img src={assetUrl(s.img)} alt="" aria-hidden="true" />
        <figcaption>
          <b>{s.title}</b>
          <p>{s.text}</p>
        </figcaption>
      </figure>
      <div className="prologue-dots" aria-hidden="true">{SCENES.map((_, k) => <i key={k} className={k === i ? "on" : ""} />)}</div>
      <div className="prologue-actions">
        <button type="button" className="prologue-skip" onClick={(e) => { e.stopPropagation(); finish(true); }}>건너뛰기</button>
        <button type="button" className="prologue-next" onClick={(e) => { e.stopPropagation(); next(); }}>{i + 1 < SCENES.length ? "다음" : "부모님을 구하러"}</button>
      </div>
    </div>
  );
}
