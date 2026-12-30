import { useEffect, useMemo, useRef, useState } from "react";
import { assetUrl } from "../asset";
import "./studioSplash.css";

/**
 * 시작 스플래시 · 리소스 로딩
 * - 최초 로그인(studio-splash-seen 미기록): 움직이는 오락기 조이스틱 + CCOMMIT GAMES 회사명 애니메이션 후 기록.
 * - 2회차 이후 재접속: 초원기사키우기 풍 픽셀 일러스트 5종 중 랜덤 1장(직전과 중복 회피)으로 로딩 화면 표시.
 * - 자동 브라우저(navigator.webdriver)는 건너뛴다. ?splash=1 / ?splash=logo / ?splash=steppe 로 강제 확인 가능.
 */
const LOGO_MIN_MS = 2400;
const STEPPE_MIN_MS = 1300;
const MAX_MS = 9000;
const SEEN_KEY = "dodgebullets:studio-splash-seen:v1";
const LAST_KEY = "dodgebullets:studio-splash-last:v1";

const BRAND_WHITE = ["C", "C", "O", "M", "M", "I", "T"];
const BRAND_GOLD = ["G", "A", "M", "E", "S"];

type SteppeSplashScene = {
  art: string;
  mode: "full" | "card";
  title: string;
  tip: string;
  /** 가운데 목동 무리를 세운다 — 그림 가운데가 비어 있는 장면만(표지 · 목장은 그림에 기사 · 양이 이미 있다) */
  herd?: boolean;
};

/** index.html 의 부팅 스크립트 arts 배열과 동일한 순서 유지 */
export const STEPPE_SPLASH_SCENES: readonly SteppeSplashScene[] = [
  { art: "ui/title/bg.webp", mode: "full", title: "황금 초원의 출정", tip: "바람을 가르는 초원기사가 양 떼를 몰고 나섭니다" },
  { art: "ui/camp/ranch.webp", mode: "full", title: "목장", tip: "양 떼와 목양견이 목동을 기다리고 있습니다" },
  { art: "ui/camp/map.webp", mode: "full", title: "알타이 원정로", tip: "초원과 고비 사막을 넘어 천탑의 정상에 도전하세요", herd: true },
  { art: "ui/prologue/p4.webp", mode: "card", title: "황혼의 결의", tip: "검을 쥔 초원기사가 폭풍 너머 성채를 바라봅니다" },
  { art: "ui/events/banner-journal.webp", mode: "card", title: "초원의 모험 일지", tip: "오늘도 새로운 토벌 기록을 채워 보석을 모으세요" },
];

declare global {
  interface Window {
    __baramSplashIdx?: number;
  }
}

export function studioSplashSeen(): boolean {
  try {
    return typeof localStorage !== "undefined" && localStorage.getItem(SEEN_KEY) === "1";
  } catch {
    return false;
  }
}

function markStudioSplashSeen(): void {
  try {
    if (typeof localStorage !== "undefined") localStorage.setItem(SEEN_KEY, "1");
  } catch {
    // ignore storage errors in private mode
  }
}

function pickSteppeScene(): SteppeSplashScene {
  if (typeof window !== "undefined" && typeof window.__baramSplashIdx === "number") {
    const preset = STEPPE_SPLASH_SCENES[window.__baramSplashIdx];
    if (preset) return preset;
  }
  const len = STEPPE_SPLASH_SCENES.length;
  let last = -1;
  try {
    last = Number(localStorage.getItem(LAST_KEY));
  } catch {
    last = -1;
  }
  let idx = Math.floor(Math.random() * len);
  if (len > 1 && idx === last) idx = (idx + 1 + Math.floor(Math.random() * (len - 1))) % len;
  try {
    localStorage.setItem(LAST_KEY, String(idx));
  } catch {
    // ignore
  }
  return STEPPE_SPLASH_SCENES[idx];
}

export function studioSplashWanted(): boolean {
  if (typeof window === "undefined") return false;
  const q = new URLSearchParams(window.location.search).get("splash");
  if (q === "1" || q === "logo" || q === "steppe") return true;
  if (q === "0") return false;
  return !(typeof navigator !== "undefined" && navigator.webdriver);
}

/** 그림 한 장 — 실패해도 끝난 것으로 센다(막대가 멈추지 않게) */
export function preloadImage(path: string): Promise<void> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = img.onerror = () => resolve();
    img.src = assetUrl(path);
  });
}

function CcommitArcadeLogo() {
  return (
    <div className="ccommit-anim" aria-label="CCOMMIT GAMES">
      <div className="ccommit-stage" aria-hidden="true">
        <span className="ccommit-halo" />
        <span className="ccommit-ring" />
        <div className="ccommit-rig">
          <span className="ccommit-spark is-left" />
          <span className="ccommit-spark is-right" />
          <img className="ccommit-layer is-back" src={assetUrl("brand/ccommit-cube-back.png")} alt="" />
          <img className="ccommit-layer is-stick" src={assetUrl("brand/ccommit-joystick.png")} alt="" />
          <img className="ccommit-layer is-front" src={assetUrl("brand/ccommit-cube-front.png")} alt="" />
        </div>
      </div>
      <div className="ccommit-wordmark" aria-hidden="true">
        <span className="ccommit-word is-white">
          {BRAND_WHITE.map((ch, i) => (
            <i key={`w-${i}`} style={{ ["--ci" as string]: i }}>{ch}</i>
          ))}
        </span>
        <span className="ccommit-word is-gold">
          {BRAND_GOLD.map((ch, i) => (
            <i key={`g-${i}`} style={{ ["--ci" as string]: BRAND_WHITE.length + i }}>{ch}</i>
          ))}
        </span>
        <span className="ccommit-sheen" />
      </div>
      <span className="ccommit-underline" aria-hidden="true" />
    </div>
  );
}

export function StudioSplash({ ready, tasks, onDone }: { ready: boolean; tasks: () => Promise<unknown>[]; onDone: () => void }) {
  const showLogo = useMemo(() => {
    if (typeof window !== "undefined") {
      const q = new URLSearchParams(window.location.search).get("splash");
      if (q === "logo") return true;
      if (q === "steppe") return false;
    }
    return !studioSplashSeen();
  }, []);
  const scene = useMemo(() => (showLogo ? null : pickSteppeScene()), [showLogo]);

  const [done, setDone] = useState(0);
  const [total, setTotal] = useState(1);
  const [shown, setShown] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const started = useRef(performance.now());
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  // 최초 로그인 로고가 한 번 노출되면 즉시 기록해 다음 로그인부터는 초원 랜덤 리소스가 나오도록 한다
  useEffect(() => {
    if (showLogo) markStudioSplashSeen();
  }, [showLogo]);

  useEffect(() => {
    const list = tasks();
    if (scene) {
      list.unshift(preloadImage(scene.art));
    } else {
      list.unshift(
        preloadImage("brand/ccommit-cube-back.png"),
        preloadImage("brand/ccommit-joystick.png"),
        preloadImage("brand/ccommit-cube-front.png"),
      );
    }
    setTotal(list.length + 1);
    let alive = true;
    for (const t of list) t.catch(() => undefined).then(() => { if (alive) setDone((n) => n + 1); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const count = done + (ready ? 1 : 0);
  const target = Math.min(100, Math.round((count / total) * 100));

  // 숫자는 목표를 따라 부드럽게 오른다(한 번에 건너뛰지 않게)
  useEffect(() => {
    if (shown >= target) return;
    const id = requestAnimationFrame(() => setShown((v) => Math.min(target, v + Math.max(1, Math.ceil((target - v) / 6)))));
    return () => cancelAnimationFrame(id);
  }, [shown, target]);

  const minMs = showLogo ? LOGO_MIN_MS : STEPPE_MIN_MS;
  useEffect(() => {
    if (leaving) return;
    const finish = () => { setLeaving(true); window.setTimeout(() => doneRef.current(), 350); };
    if (shown >= 100) {
      const wait = Math.max(0, minMs - (performance.now() - started.current));
      const id = window.setTimeout(finish, wait + 150);
      return () => window.clearTimeout(id);
    }
    const id = window.setTimeout(finish, Math.max(0, MAX_MS - (performance.now() - started.current)));
    return () => window.clearTimeout(id);
  }, [shown, leaving, minMs]);

  if (!showLogo && scene) {
    const artSrc = assetUrl(scene.art);
    return (
      <div
        className={`studio-splash is-steppe mode-${scene.mode} ${leaving ? "is-leaving" : ""}`}
        role="status"
        aria-live="polite"
        aria-label={`불러오는 중 ${shown}%`}
        data-splash-mode="steppe"
        data-splash-art={scene.art}
      >
        <div className="steppe-splash-bg" style={{ backgroundImage: `url(${artSrc})` }} aria-hidden="true" />
        <div className="steppe-splash-head">
          <span className="steppe-splash-badge">초원기사키우기</span>
        </div>
        {scene.mode === "card" && (
          <figure className="steppe-splash-frame">
            <img src={artSrc} alt={scene.title} />
          </figure>
        )}
        {/* 가운데가 비어 보였다(2026-12-30 라이브 테스트 14번: 큰 배경이 늦게 뜨는 동안 제목 배지와 아래 글만 보였다) —
            이미 있는 작은 도트(주인공 대기 10KB · 양 3KB · 목양견 4KB)로 목동 무리를 세운다. 새 그림 없음 · 문자열 경로라 번들에 안 들어간다 */}
        {scene.herd && (
          <div className="steppe-splash-herd" aria-hidden="true">
            <i className="herd-dog" style={{ backgroundImage: `url(${assetUrl("ui/herd/dog-run.png")})` }} />
            <i className="herd-hero" style={{ backgroundImage: `url(${assetUrl("skinpacks/retro/hero/idle-bow.webp")})` }} />
            <i className="herd-sheep" style={{ backgroundImage: `url(${assetUrl("ui/sheep/sheep.png")})` }} />
            <i className="herd-sheep is-b" style={{ backgroundImage: `url(${assetUrl("ui/sheep/sheep.png")})` }} />
          </div>
        )}
        <div className="steppe-splash-bottom">
          <b className="steppe-splash-title">{scene.title}</b>
          <p className="steppe-splash-tip">{scene.tip}</p>
          <div className="studio-splash-load">
            <span className="studio-splash-bar" aria-hidden="true"><i style={{ width: `${shown}%` }} /></span>
            <span className="studio-splash-text"><small>{shown >= 100 ? "준비 완료" : "초원 리소스 불러오는 중"}</small><b>{shown}%</b></span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`studio-splash is-logo-anim ${leaving ? "is-leaving" : ""}`} role="status" aria-live="polite" aria-label={`불러오는 중 ${shown}%`} data-splash-mode="logo">
      <CcommitArcadeLogo />
      <div className="studio-splash-load">
        <span className="studio-splash-bar" aria-hidden="true"><i style={{ width: `${shown}%` }} /></span>
        <span className="studio-splash-text"><small>{shown >= 100 ? "준비 완료" : "리소스 불러오는 중"}</small><b>{shown}%</b></span>
      </div>
    </div>
  );
}
