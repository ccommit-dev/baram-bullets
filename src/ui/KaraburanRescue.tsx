import { useState } from "react";
import { assetUrl } from "../asset";
import { KARABURAN_GEMS } from "../titans/karaburan";
import "./firstRun.css";

/**
 * 부모님 구출 이야기 (2026-12-30, titans/karaburan.ts) — 24층 카라부란 결전을 처음 깨면 한 번. 시작 이야기(Prologue)와 같은 틀 · 같은 그림결.
 * 그림은 나노바나나 3 한 장(2×2)을 장면마다 잘랐다(public/ui/story/rescue-1..3.webp, 원본 scripts/retro/vendor/nanobanana/karaburan-rescue.webp).
 * 마지막 장이 천탑(끝없는 천탑)으로 잇는다: 카라부란이 하늘 위로 달아났다.
 */
const SCENES: { img: string; title: string; text: string }[] = [
  { img: "ui/story/rescue-1.webp", title: "카라부란을 꺾다", text: "구름 위 절벽에서 적장 카라부란이 무릎을 꿇었습니다." },
  { img: "ui/story/rescue-2.webp", title: "부모님을 구하다", text: `끌려갔던 부모님이 게르로 돌아왔습니다. 보석 +${KARABURAN_GEMS}` },
  { img: "ui/story/rescue-3.webp", title: "하늘 위로", text: "카라부란은 먹구름을 타고 하늘 위 천탑으로 달아났습니다. 천탑을 올라 그를 쫓습니다." },
];

export function KaraburanRescue({ onDone }: { onDone: () => void }) {
  const [i, setI] = useState(0);
  const next = () => (i + 1 < SCENES.length ? setI(i + 1) : onDone());
  const s = SCENES[i];
  return (
    <div className="prologue" role="dialog" aria-modal="true" aria-label="부모님 구출" onClick={next}>
      <figure className="prologue-scene" key={i}>
        <img src={assetUrl(s.img)} alt="" aria-hidden="true" />
        <figcaption>
          <b>{s.title}</b>
          <p>{s.text}</p>
        </figcaption>
      </figure>
      <div className="prologue-dots" aria-hidden="true">{SCENES.map((_, k) => <i key={k} className={k === i ? "on" : ""} />)}</div>
      <div className="prologue-actions">
        <button type="button" className="prologue-next" onClick={(e) => { e.stopPropagation(); next(); }}>{i + 1 < SCENES.length ? "다음" : "천탑을 향해"}</button>
      </div>
    </div>
  );
}
