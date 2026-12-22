import { assetUrl } from "../asset";
import { mongolIconUrl } from "../pixel/spriteManifest";
import "./firstRun.css";

/**
 * 첫 화면 — 초원기사키우기 (말가이 천사 각성 키비주얼)
 */
export function TitleScreen({ onStart }: { onStart: () => void }) {
  return (
    <div className="title-screen" role="dialog" aria-modal="true" aria-label="초원기사키우기 시작 화면" onClick={onStart}>
      <i className="title-stars" aria-hidden="true" />
      <div className="title-logo">
        <b>초원기사키우기</b>
        <small>Meadow Knight Idle</small>
      </div>
      <div className="title-heroes" aria-hidden="true">
        <img
          src={mongolIconUrl("app-icon.png")}
          alt=""
          style={{ width: 152, height: 152, borderRadius: 12, border: "3px solid #ffd466", boxShadow: "0 0 24px rgba(76, 227, 212, 0.45)", imageRendering: "pixelated" }}
        />
      </div>
      <button type="button" className="title-start" onClick={(e) => { e.stopPropagation(); onStart(); }}>화면을 눌러 시작</button>
      <small className="title-note">로그인 없이 바로 시작해요 · 기록은 이 기기에 저장돼요</small>
      <span className="studio-mark"><img src={assetUrl("brand/ccommit-games-icon.png")} alt="CCOMMIT GAMES" />CCOMMIT GAMES</span>
    </div>
  );
}
