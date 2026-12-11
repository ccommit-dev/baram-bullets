import { assetUrl } from "../asset";
import "./firstRun.css";

/**
 * 첫 화면 (2026-12-11, 사용자: "11. 첫화면 만들기 · 로그인 없이 바로튜토리얼") — 게임 이름 · 기사 넷 · "눌러서 시작".
 * 로그인 단계는 없다 — 누르면 바로 진행법(GameGuide) → 버튼 안내(HomeCoach)로 이어진다.
 * 처음 온 사람(isNewPlayer)과 앱(네이티브) 첫 실행마다 뜬다. 웹으로 다시 온 사람은 바로 사냥터(빠른 재접속).
 */
const HEROES = ["obsidian", "dawn", "ember", "frost"];

export function TitleScreen({ onStart }: { onStart: () => void }) {
  return (
    <div className="title-screen" role="dialog" aria-modal="true" aria-label="픽셀 기사 키우기 시작 화면" onClick={onStart}>
      <i className="title-stars" aria-hidden="true" />
      <div className="title-logo">
        <b>픽셀 기사 키우기</b>
        <small>방치형 RPG</small>
      </div>
      <div className="title-heroes" aria-hidden="true">
        {HEROES.map((id, i) => <img key={id} src={assetUrl(`ui/shop/char-${id}.png`)} alt="" style={{ animationDelay: `${i * 0.18}s` }} />)}
      </div>
      <button type="button" className="title-start" onClick={(e) => { e.stopPropagation(); onStart(); }}>화면을 눌러 시작</button>
      <small className="title-note">로그인 없이 바로 시작해요 · 기록은 이 기기에 저장돼요</small>
    </div>
  );
}
