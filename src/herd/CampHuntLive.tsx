/**
 * 목장(게르 캠프) 안의 실시간 사냥 창 (2026-12-31)
 * - 사냥터 캔버스(td-canvas)를 주인공 둘레만 잘라 고해상도(30fps, dpr<=3)로 실시간 미러링
 * - 손가락/마우스로 드래그해 목장 안 원하는 위치로 자유롭게 이동 가능(화면 경계 자동 클램프 + 위치 저장)
 * - 드래그 없이 가볍게 탭/클릭하면 실제 사냥터 화면으로 이동
 */
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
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
  /** 이 창만 접는다 — 사냥은 그대로 뒤에서 계속 돈다(2027-01-02, 사용자: "목장에 인앱 게임 움직이는 화면도 삭제버튼 추가 하되 게임은 계속 진행되게") */
  onClose: () => void;
};

const FPS = 30;
const CROP_W = 240, CROP_H = 180;
const PAD = 6;
const DRAG_THRESHOLD = 6;
const POS_KEY = "dodgebullets:camp-hunt-pos:v1";

type SavedRatio = { rx: number; ry: number };

function loadRatio(): SavedRatio | null {
  try {
    const raw = localStorage.getItem(POS_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as Partial<SavedRatio>;
    if (typeof p.rx === "number" && typeof p.ry === "number" && Number.isFinite(p.rx) && Number.isFinite(p.ry)) {
      return { rx: Math.max(0, Math.min(1, p.rx)), ry: Math.max(0, Math.min(1, p.ry)) };
    }
  } catch { /* 저장소 접근 불가 시 기본 자리 */ }
  return null;
}

function saveRatio(r: SavedRatio) {
  try { localStorage.setItem(POS_KEY, JSON.stringify(r)); } catch { /* ignore */ }
}

export function CampHuntLive({ heroAt, title, area, goldGain, boss, onOpen, onClose }: Props) {
  const btnRef = useRef<HTMLButtonElement>(null);
  const cvRef = useRef<HTMLCanvasElement>(null);
  const heroRef = useRef(heroAt);
  heroRef.current = heroAt;

  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const [dragging, setDragging] = useState(false);

  const ratioRef = useRef<SavedRatio | null>(null);
  const dragRef = useRef<{
    pid: number;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    maxX: number;
    maxY: number;
    moved: boolean;
    curX: number;
    curY: number;
  } | null>(null);
  const suppressClickRef = useRef(false);

  /** 부모(.camp-scene) 크기에 맞춰 저장된 비율 위치를 픽셀 좌표로 복원/클램프 */
  useEffect(() => {
    const saved = loadRatio();
    if (!saved) return;
    ratioRef.current = saved;
    const apply = () => {
      const btn = btnRef.current, parent = btn?.offsetParent as HTMLElement | null;
      if (!btn || !parent) return;
      const pw = parent.clientWidth, ph = parent.clientHeight;
      const bw = btn.offsetWidth, bh = btn.offsetHeight;
      if (pw < 20 || bw < 20) return;
      const maxX = Math.max(PAD, pw - bw - PAD), maxY = Math.max(PAD, ph - bh - PAD);
      const r = ratioRef.current;
      if (!r) return;
      setPos({
        x: Math.round(PAD + r.rx * Math.max(0, maxX - PAD)),
        y: Math.round(PAD + r.ry * Math.max(0, maxY - PAD)),
      });
    };
    const raf = requestAnimationFrame(apply);
    window.addEventListener("resize", apply);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", apply); };
  }, []);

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
      const k = src.width / Math.max(1, src.clientWidth || src.width);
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

  const onPointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.stopPropagation();
    const btn = btnRef.current, parent = btn?.offsetParent as HTMLElement | null;
    if (!btn || !parent) return;
    const pr = parent.getBoundingClientRect(), br = btn.getBoundingClientRect();
    const origX = br.left - pr.left, origY = br.top - pr.top;
    const maxX = Math.max(PAD, parent.clientWidth - btn.offsetWidth - PAD);
    const maxY = Math.max(PAD, parent.clientHeight - btn.offsetHeight - PAD);
    dragRef.current = {
      pid: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origX,
      origY,
      maxX,
      maxY,
      moved: false,
      curX: origX,
      curY: origY,
    };
    suppressClickRef.current = false;
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ignore */ }
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const d = dragRef.current;
    if (!d || d.pid !== e.pointerId) return;
    const dx = e.clientX - d.startX, dy = e.clientY - d.startY;
    if (!d.moved) {
      if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
      d.moved = true;
      setDragging(true);
    }
    e.stopPropagation();
    const nx = Math.round(Math.max(PAD, Math.min(d.maxX, d.origX + dx)));
    const ny = Math.round(Math.max(PAD, Math.min(d.maxY, d.origY + dy)));
    d.curX = nx;
    d.curY = ny;
    setPos({ x: nx, y: ny });
  };

  const finishDrag = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const d = dragRef.current;
    if (!d || d.pid !== e.pointerId) return;
    dragRef.current = null;
    try { if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
    if (d.moved) {
      e.stopPropagation();
      suppressClickRef.current = true;
      setDragging(false);
      const rx = d.maxX > PAD ? (d.curX - PAD) / (d.maxX - PAD) : 0;
      const ry = d.maxY > PAD ? (d.curY - PAD) / (d.maxY - PAD) : 0;
      ratioRef.current = { rx, ry };
      saveRatio(ratioRef.current);
      window.setTimeout(() => { suppressClickRef.current = false; }, 120);
    }
  };

  const style: CSSProperties | undefined = pos
    ? ({ "--pip-x": `${pos.x}px`, "--pip-y": `${pos.y}px` } as CSSProperties)
    : undefined;

  return (
    <button
      ref={btnRef}
      type="button"
      className={`camp-hunt-live${boss ? " is-boss" : ""}${pos ? " is-moved" : ""}${dragging ? " is-dragging" : ""}`}
      style={style}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      onClick={(e) => {
        e.stopPropagation();
        if (suppressClickRef.current) return;
        onOpen();
      }}
      aria-label={`자동 사냥 중 · ${title} · 드래그로 위치 이동, 누르면 사냥터 입장`}
    >
      <canvas ref={cvRef} aria-hidden="true" />
      <span
        className="chl-close"
        role="button"
        aria-label="실시간 사냥 창 닫기 · 사냥은 계속됩니다"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => { e.stopPropagation(); onClose(); }}
      >✕</span>
      {/* 2027-01-02 UI 과밀 정리 — "자동" 표기를 화면마다 다르게(자동/검·자동/자동사냥) 쓰던 것을 "자동" 하나로 */}
      <span className="chl-badge"><em className="chl-grip" aria-hidden="true">⋮⋮</em><i aria-hidden="true" />자동</span>
      <span className="chl-info">
        <span><b>{title}</b><small>{area}</small></span>
        <em className="chl-go">이동 ›</em>
      </span>
      {goldGain > 0 && <span className="chl-gold">+{goldGain.toLocaleString()}G</span>}
    </button>
  );
}
