import { useEffect, useState } from "react";
import { assetUrl } from "../asset";
import "./firstRun.css";
import "./titleScreen.css";
import { playStoreUrl, showStoreLinks } from "../marketing/storeLink";
import "../marketing/storeCta.css";
import { APP_VERSION, checkStoreUpdate, type StoreUpdate } from "../game/appUpdate";
import { nativePlatformName } from "../game/native";
import { cloudStatus, connectPlayCloud, onCloudStatus, playCloudAvailable, type CloudStatus } from "../save/playCloud";

/** 개발 서버에서만 — 앱 전용 단추를 웹에서 보려고 ?titledemo=android|ios (출시 번들에서는 import.meta.env.DEV 가 false 라 빠진다) */
const DEMO = import.meta.env.DEV ? (new URLSearchParams(location.search).get("titledemo") ?? "") : "";

/** Google 로그인 단추의 네 색 G (Google 로그인 단추 안내의 표준 표시) */
function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

/** Game Center 단추 표시 — 애플 로고 대신 게임 패드 */
function PadMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M7 6h10a5 5 0 0 1 4.9 6l-1 5.2a2.6 2.6 0 0 1-4.5 1.2L14 16h-4l-2.4 2.4a2.6 2.6 0 0 1-4.5-1.2l-1-5.2A5 5 0 0 1 7 6zm1 3v2H6v2h2v2h2v-2h2v-2h-2V9H8zm8.5 0a1.25 1.25 0 1 0 0 2.5 1.25 1.25 0 0 0 0-2.5zm-2 3a1.25 1.25 0 1 0 0 2.5 1.25 1.25 0 0 0 0-2.5z" />
    </svg>
  );
}

/**
 * 첫 화면 — 초원기사키우기.
 * 2026-12-22 사용자 "이화면도 시안 나노바나나3로 이쁘게" → 시안 A(낮 초원 · 말 탄 기사 · 날개 금 제목판).
 * 그림 둘은 나노바나나 3 (Google Gemini): ui/title/bg.webp(배경, 글자 없음) · ui/title/plate.webp(빈 제목판).
 * 제목은 로고 그림 ui/title/logo.webp(2026-12-31 · scripts/retro/nb-fb1231.mjs). 글자(.title-logo b)는 화면 낭독과 store-feature-graphic 이 글꼴을 읽는 자리라 남기고 그림이 있는 동안만 가린다 · .title-start 는 검사가 누르는 단추.
 * 2026-12-31 사용자: 오른쪽 아래 판 번호 + 스토어에 새 판이 있으면 받으러 가는 단추(game/appUpdate),
 *   시작 단추 아래 계정 연동 — 안드로이드는 Google(Play 게임즈), iOS 는 Game Center(save/playCloud). 앱은 켤 때마다 이 화면을 지난다.
 */
export function TitleScreen({ onStart, userHash }: { onStart: () => void; userHash: string }) {
  const platform = DEMO || nativePlatformName();
  const [cloud, setCloud] = useState<CloudStatus>(cloudStatus());
  useEffect(() => onCloudStatus(setCloud), []);
  const cloudOn = DEMO ? true : playCloudAvailable();
  const [update, setUpdate] = useState<StoreUpdate | null>(DEMO ? { version: "9.9.9", open: async () => {} } : null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (DEMO) return;
    let alive = true;
    void checkStoreUpdate().then((u) => { if (alive) setUpdate(u); });
    return () => { alive = false; };
  }, []);

  // 제목 로고 그림(2026-12-31, 사용자: "로고 조금 초원기사키우기랑 어울리게 수정안") — 활 · 군기 · 말 · 양을 엮은 도트 글자. 못 받으면 예전 금 제목판 + 글자로 돌아간다
  const [logoArt, setLogoArt] = useState(true);
  const linked = cloud.kind === "synced" || cloud.kind === "conflict" ? cloud.playerName : "";
  const ios = platform === "ios";
  const login = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (busy || DEMO) return;
    setBusy(true);
    void connectPlayCloud(userHash, true).finally(() => setBusy(false));
  };

  return (
    <div className="title-screen title-a" role="dialog" aria-modal="true" aria-label="초원기사키우기 시작 화면" onClick={onStart}
      style={{ ["--title-bg" as string]: `url(${assetUrl("ui/title/bg.webp")})`, ["--title-plate" as string]: `url(${assetUrl("ui/title/plate.webp")})` }}>
      <div className={`title-logo${logoArt ? " has-art" : ""}`}>
        {logoArt && <img className="title-logo-art" src={assetUrl("ui/title/logo.webp")} alt="" aria-hidden="true" onError={() => setLogoArt(false)} />}
        <b>초원기사키우기</b>
        <small>Meadow Knight Idle</small>
      </div>
      <div className="title-foot">
        <button type="button" className="title-start" onClick={(e) => { e.stopPropagation(); onStart(); }}>화면을 눌러 시작</button>
        {cloudOn && (linked ? (
          <span className={`title-linked${ios ? " is-ios" : ""}`} onClick={(e) => e.stopPropagation()}>
            {ios ? <PadMark /> : <GoogleMark />}<b>{linked}</b> 연동됨
          </span>
        ) : (
          <button type="button" className={`title-login${ios ? " is-ios" : ""}`} disabled={busy} onClick={login}>
            {ios ? <PadMark /> : <GoogleMark />}{ios ? "Game Center 로그인" : "Google 로그인"}
          </button>
        ))}
        {showStoreLinks() && (
          <a className="title-play" href={playStoreUrl("title")} target="_blank" rel="noopener" onClick={(e) => e.stopPropagation()}>Google Play 에서 받기</a>
        )}
        <small className="title-note">{cloudOn ? "로그인하면 기기를 바꿔도 이어서 합니다" : "로그인 없이 바로 시작해요 · 기록은 이 기기에 저장돼요"}</small>
        <span className="studio-mark"><img src={assetUrl("brand/ccommit-games-icon.png")} alt="CCOMMIT GAMES" />CCOMMIT GAMES</span>
      </div>
      <div className="title-version" onClick={(e) => e.stopPropagation()}>
        {update && (
          <button type="button" className="title-update" aria-label={`새 버전 ${update.version}, ${ios ? "App Store" : "Google Play"}에서 업데이트`} onClick={() => void update.open()}>
            새 버전 {update.version}<br /><b>업데이트</b>
          </button>
        )}
        <span>v{APP_VERSION}</span>
      </div>
    </div>
  );
}
