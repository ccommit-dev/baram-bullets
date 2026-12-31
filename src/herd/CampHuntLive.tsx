/**
 * 목장(게르 캠프) 안의 실시간 사냥 창 (2026-12-31, 사용자: "메인을 유저가 재밌고 생동감있게 게르에서 자동사냥도 보고 펫 탈것들이 잘 크고있는지 볼게")
 *   목장이 떠 있어도 사냥은 계속 돈다(TitansGame 목장 판 data-hunt-live). 그 밑에서 그려지는 사냥터 캔버스(td-canvas)를
 *   주인공 둘레만 잘라 작은 창에 옮겨 그린다 — 따로 시뮬레이션을 돌리지 않으니 사냥터와 똑같은 장면이다.
 *   누르면 사냥터로 간다. 움직임 줄이기 · 숨은 탭에선 멈춘 한 장만 둔다.
 */
import { useEffect, useRef } from "react";
import "./campHuntLive.css";

type Props = {
  /** 주인공 자리(td-canvas 위 CSS 점) — TopdownHandle.heroOnScreen */
  heroAt: () => { x: number; y: number } | null;
  /** 위 줄: "STAGE 12 · 3/10" · "STAGE 12 BOSS" */
  title: string;
  /** 아래 줄: 사냥터 이름 */
  area: string;
  /** 목장에 들어온 뒤 사냥으로 번 골드(0 이면 숨김) */
  goldGain: number;
  boss: boolean;
  onOpen: () => void;
};

const FPS = 12;
/** 잘라 올 사냥터 넓이(CSS 점) — 창 비율(4:3)에 맞춘다 */
const CROP_W = 300, CROP_H = 225;

export function CampHuntLive({ heroAt, title, area, goldGain, boss, onOpen }: Props) {
  const cvRef = useRef<HTMLCanvasElement>(null);
  const heroRef = useRef(heroAt);
  heroRef.current = heroAt;
  useEffect(() => {
    const cv = cvRef.current;
    if (!cv) return;
    const g = cv.getContext("2d");
    if (!g) return;
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    let raf = 0, last = 0;
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      if (document.visibilityState === "hidden" || now - last < 1000 / FPS) return;
      last = now;
      const src = document.querySelector<HTMLCanvasElement>("canvas.td-canvas");
      const r = cv.getBoundingClientRect();
      if (!src || !src.width || r.width < 8) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1), w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      const k = src.width / Math.max(1, src.clientWidth || src.width);   // 사냥터 캔버스 실제 점 / CSS 점
      const at = heroRef.current() ?? { x: src.clientWidth / 2, y: src.clientHeight / 2 };
      // 창이 커지면(목장 위 하늘 띠) 더 넓게 잘라 1:1 에 가깝게 — 사냥터 폭을 넘지 않는다
      const cw = Math.min(src.clientWidth || CROP_W, Math.max(CROP_W, r.width)), sw = cw * k, sh = cw * (CROP_H / CROP_W) * k;
      const sx = Math.max(0, Math.min(src.width - sw, at.x * k - sw / 2)), sy = Math.max(0, Math.min(src.height - sh, (at.y - 20) * k - sh * 0.55));
      g.imageSmoothingEnabled = false;
      g.drawImage(src, sx, sy, sw, sh, 0, 0, w, h);
      if (still) cancelAnimationFrame(raf);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <button type="button" className={`camp-hunt-live${boss ? " is-boss" : ""}`} onClick={(e) => { e.stopPropagation(); onOpen(); }} aria-label={`자동 사냥 중 · ${title} · 눌러서 사냥터 보기`}>
      <canvas ref={cvRef} aria-hidden="true" />
      <span className="chl-badge"><i aria-hidden="true" />자동 사냥</span>
      <span className="chl-info"><b>{title}</b><small>{area}</small></span>
      {goldGain > 0 && <span className="chl-gold">+{goldGain.toLocaleString()} 골드</span>}
    </button>
  );
}
