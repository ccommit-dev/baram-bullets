/**
 * 목장(게르 캠프) 안의 실시간 사냥 창 (2026-12-31, 사용자: "메인을 유저가 재밌고 생동감있게 게르에서 자동사냥도 보고 펫 탈것들이 잘 크고있는지 볼게")
 *   목장이 떠 있어도 사냥은 계속 돈다(TitansGame 목장 판 data-hunt-live). 그 밑에서 그려지는 사냥터 캔버스(td-canvas)를
 *   주인공 둘레만 잘라 고해상도로 옮겨 그린다 — 따로 시뮬레이션을 돌리지 않으니 사냥터와 똑같은 장면이다.
 *   누르면 실제 사냥터(던전 플레이 화면)로 바로 이동한다. 움직임 줄이기 · 숨은 탭에선 멈춘 한 장만 둔다.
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

const FPS = 30;
/** 잘라 올 사냥터 넓이(CSS 점) — 주인공과 주변 몬스터가 선명하게 보이도록 4:3 밀착 크롭 */
const CROP_W = 240, CROP_H = 180;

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
      const dpr = Math.min(3, window.devicePixelRatio || 1), w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      const k = src.width / Math.max(1, src.clientWidth || src.width);   // 사냥터 캔버스 실제 점 / CSS 점
      const at = heroRef.current() ?? { x: src.clientWidth / 2, y: src.clientHeight / 2 };
      const cw = Math.min(src.clientWidth || CROP_W, Math.max(CROP_W, r.width)), sw = cw * k, sh = cw * (CROP_H / CROP_W) * k;
      const sx = Math.max(0, Math.min(src.width - sw, at.x * k - sw / 2)), sy = Math.max(0, Math.min(src.height - sh, (at.y - 16) * k - sh * 0.54));
      g.imageSmoothingEnabled = true;
      g.imageSmoothingQuality = "high";
      g.drawImage(src, sx, sy, sw, sh, 0, 0, w, h);
      if (still) cancelAnimationFrame(raf);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <button
      type="button"
      className={`camp-hunt-live${boss ? " is-boss" : ""}`}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => { e.stopPropagation(); onOpen(); }}
      aria-label={`자동 사냥 중 · ${title} · 눌러서 사냥터로 이동`}
    >
      <canvas ref={cvRef} aria-hidden="true" />
      <span className="chl-badge"><i aria-hidden="true" />자동 사냥</span>
      <span className="chl-info">
        <span><b>{title}</b><small>{area}</small></span>
        <em className="chl-go">이동 ›</em>
      </span>
      {goldGain > 0 && <span className="chl-gold">+{goldGain.toLocaleString()}G</span>}
    </button>
  );
}
