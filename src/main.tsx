import "./ui/storageScope";   // 맨 먼저 — Pages 사이트에서 원본 게임과 세이브가 섞이지 않게(ui/storageScope)
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import { installErrorLog } from "./game/errlog";
import { installTapHaptics } from "./ui/haptics";
import { installUiSfx } from "./ui/sfx";
import { installWebFrame } from "./ui/webFrame";
import { applyArtStyleClass } from "./ui/artStyle";
import { bootGuard } from "./ui/perfGovernor";
import { applySkinClass, prepareSkinPack } from "./skin/skinPack";
import { onlineUrl } from "./online/config";
import { startAnalyticsSession } from "./analytics/events";
import { rememberFirstTouch } from "./marketing/storeLink";

// 렌더보다 먼저 — 부팅 중 오류도 잡히도록
installErrorLog();
// 버튼 손맛 — 모든 버튼의 pointerdown 에 짧은 진동 (안드로이드)
installTapHaptics();
installUiSfx();
// PC 웹이면 폰 폭 기둥으로 — 첫 렌더 전에 클래스를 달아야 캔버스 · 레이아웃이 처음부터 맞는다
installWebFrame();
// 웹 판에 처음 들어온 길(?utm_source=) — Play 설치 링크의 utm_campaign 으로 넘긴다(marketing/storeLink)
rememberFirstTouch();

applySkinClass();   // 낮은 해상도 도트 스킨 팩이면 html.skin-pixelated (skin/skinPack)
applyArtStyleClass();   // 그림체(셀 · 도트) — 첫 그리기 전에 html.art-pixel (ui/artStyle)
bootGuard();   // 앞 실행이 켜자마자 죽었으면 이번엔 낮은 단계에서 시작 (ui/perfGovernor ③)
const render = () => createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
// 스킨 팩(skin/skinPack) — 꺼져 있으면 null 이라 예전처럼 바로 그린다. 켜져 있으면 시트 준비(칸 배치 맞추기 · CSS url) 뒤에
const skinReady = prepareSkinPack();
if (skinReady) void skinReady.then(render, (e) => { console.error("[skin-pack] 준비 실패 — 기본 그림으로 그립니다", e); render(); });
else render();
// 온라인(접속자 · 채팅 · 랭킹, src/online) — 서버 주소가 있을 때만 받아 띄운다(사이트 빌드만 · 개발은 localStorage 덮어쓰기). 없으면 받지도 않는다
const online = onlineUrl();
// 운영 지표(analytics/events) — 보낼 주소가 있을 때만 익명 설치 id 와 이벤트 몇 개를 보낸다. 없으면 로컬에만
startAnalyticsSession();
if (online) void import("./online/mount").then((m) => m.mountOnline(online)).catch(() => undefined);
