import { assetUrl } from "../asset";
import "./firstRun.css";
import "./titleScreen.css";
import { playStoreUrl, showStoreLinks } from "../marketing/storeLink";
import "../marketing/storeCta.css";

/**
 * 첫 화면 — 초원기사키우기.
 * 2026-12-22 사용자 "이화면도 시안 나노바나나3로 이쁘게" → 시안 A(낮 초원 · 말 탄 기사 · 날개 금 제목판).
 * 그림 둘은 나노바나나 3 (Google Gemini): ui/title/bg.webp(배경, 글자 없음) · ui/title/plate.webp(빈 제목판).
 * 글자는 모두 코드로 얹는다(.title-logo b 는 store-feature-graphic 이 글꼴을 읽는 자리 · .title-start 는 검사가 누르는 단추).
 */
export function TitleScreen({ onStart }: { onStart: () => void }) {
  return (
    <div className="title-screen title-a" role="dialog" aria-modal="true" aria-label="초원기사키우기 시작 화면" onClick={onStart}
      style={{ ["--title-bg" as string]: `url(${assetUrl("ui/title/bg.webp")})`, ["--title-plate" as string]: `url(${assetUrl("ui/title/plate.webp")})` }}>
      <div className="title-logo">
        <b>초원기사키우기</b>
        <small>Meadow Knight Idle</small>
      </div>
      <div className="title-foot">
        <button type="button" className="title-start" onClick={(e) => { e.stopPropagation(); onStart(); }}>화면을 눌러 시작</button>
        {showStoreLinks() && (
          <a className="title-play" href={playStoreUrl("title")} target="_blank" rel="noopener" onClick={(e) => e.stopPropagation()}>Google Play 에서 받기</a>
        )}
        <small className="title-note">로그인 없이 바로 시작해요 · 기록은 이 기기에 저장돼요</small>
        <span className="studio-mark"><img src={assetUrl("brand/ccommit-games-icon.png")} alt="CCOMMIT GAMES" />CCOMMIT GAMES</span>
      </div>
    </div>
  );
}
