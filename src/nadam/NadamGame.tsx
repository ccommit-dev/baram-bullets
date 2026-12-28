// 나담 활쏘기(2026-12-28) — 지역 대장을 넘은 뒤 다음 땅을 여는 관문. 움직이는 과녁에 화살 10발, 8점 이상이 이어지면 콤보, 마지막 발은 두 배.
//   점수 식은 nadamRules.ts. 보상 · 개척은 App 이 진행 필드로 준다(onWin). 지연 로드(첫 화면 번들 밖).
import { useEffect, useRef, useState } from "react";
import "./nadam.css";
import { ARROW_FLIGHT, NADAM_SHOTS, nadamGoal, nadamReward, scoreShots, targetOffset, type NadamShot } from "./nadamRules";
import { HUNTING_AREAS } from "../titans/model";
import { bowSheetUrl, generatedImage, heroSheetUrl } from "../titans/topdown/heroArt";
import { CloseX } from "../ui/CloseX";
import { sfxAreaUnlock, sfxBossFail, sfxCtl, sfxWeapon } from "../ui/sfx";
import type { SafeInsets } from "../game/toss";

type Props = {
  /** 지금 개척도(1~4) — 이기면 area + 1 이 열린다 */
  area: number;
  character: string;
  insets: SafeInsets;
  onWin: (score: number) => void;
  onBack: () => void;
};

type Stuck = { off: number; dy: number };
type Pop = { text: string; t0: number; tone: "gold" | "good" | "miss" };
const RING_COLORS = ["#f6efe0", "#3a6fb0", "#24477a", "#c8402f", "#f2c14e"];

export function NadamGame({ area: areaProp, character, insets, onWin, onBack }: Props) {
  // 연 순간의 지역으로 고정 — 이기면 App 이 개척도를 올려 prop 이 바뀌는데, 결과 카드 · 목표가 다음 지역으로 밀리면 안 된다
  const [area] = useState(areaProp);
  const wrapRef = useRef<HTMLDivElement>(null);
  const cvRef = useRef<HTMLCanvasElement>(null);
  const goal = nadamGoal(area);
  const reward = nadamReward(area);
  const here = HUNTING_AREAS[Math.max(0, Math.min(HUNTING_AREAS.length - 1, area - 1))];
  const next = HUNTING_AREAS[Math.min(HUNTING_AREAS.length - 1, area)];
  // 그리기 상태는 ref(프레임마다 React 를 다시 그리지 않는다), 머리 숫자 · 결과만 state
  const G = useRef({ t0: performance.now() / 1000, offs: [] as number[], flying: null as null | { t0: number }, stuck: [] as Stuck[], pops: [] as Pop[], shotAt: -9, done: false, reported: false });
  const [hud, setHud] = useState<{ shots: NadamShot[]; total: number }>({ shots: [], total: 0 });
  const [result, setResult] = useState<null | { win: boolean; total: number }>(null);
  const sheetUrl = heroSheetUrl(character, "bow") ?? bowSheetUrl;

  const restart = () => {
    G.current = { t0: performance.now() / 1000, offs: [], flying: null, stuck: [], pops: [], shotAt: -9, done: false, reported: false };
    setHud({ shots: [], total: 0 });
    setResult(null);
  };
  const fire = () => {
    const s = G.current;
    if (s.done || s.flying || s.offs.length >= NADAM_SHOTS) return;
    const now = performance.now() / 1000;
    s.flying = { t0: now };
    s.shotAt = now;
    sfxWeapon("bow");
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.code === "Space" || e.code === "Enter") { e.preventDefault(); fire(); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  useEffect(() => {
    const cv = cvRef.current, wrap = wrapRef.current;
    if (!cv || !wrap) return;
    const g = cv.getContext("2d");
    if (!g) return;
    let raf = 0, W = 0, H = 0;
    const fit = () => {
      const r = wrap.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
      W = r.width; H = r.height;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(wrap);
    const laneY = () => H * 0.3, R = () => Math.min(W * 0.12, 56), archerY = () => H * 0.84;
    const targetX = (t: number) => W / 2 + targetOffset(t - G.current.t0, area) * W * 0.36;
    if (import.meta.env.DEV) {
      // 검사 훅 — dt 초 뒤 과녁이 가운데 줄에서 얼마나 벗어나는지(과녁 반지름 단위) · 쏘기 · 상태
      (window as unknown as { __nadam?: unknown }).__nadam = {
        offAt: (dt: number) => (W / 2 - targetX(performance.now() / 1000 + dt)) / R(),
        fire,
        state: () => ({ offs: [...G.current.offs], done: G.current.done, goal, flying: !!G.current.flying }),
      };
    }
    const draw = () => {
      const now = performance.now() / 1000, s = G.current;
      // 하늘 · 먼 산 · 풀밭
      const sky = g.createLinearGradient(0, 0, 0, H * 0.62);
      sky.addColorStop(0, "#6fb6ec"); sky.addColorStop(1, "#d9f0ff");
      g.fillStyle = sky; g.fillRect(0, 0, W, H);
      g.fillStyle = "#8aa7c4";
      g.beginPath(); g.moveTo(0, H * 0.5);
      for (let i = 0; i <= 8; i++) g.lineTo((W * i) / 8, H * (0.42 + ((i * 37) % 7) * 0.012));
      g.lineTo(W, H * 0.5); g.closePath(); g.fill();
      g.fillStyle = "#79b34f"; g.fillRect(0, H * 0.48, W, H);
      g.fillStyle = "#6aa244";
      for (let i = 0; i < 26; i++) { const x = (i * 97) % W, y = H * 0.5 + ((i * 53) % Math.max(1, H * 0.5)); g.fillRect(x, y, 3, 7); g.fillRect(x + 4, y + 2, 3, 5); }
      // 게르 둘 — 나담 마당
      for (const [gx, gs] of [[0.12, 1], [0.86, 0.8]] as const) {
        const x = W * gx, y = H * 0.49, w = 46 * gs, h = 26 * gs;
        g.fillStyle = "#f4ecd8"; g.fillRect(x - w / 2, y - h, w, h);
        g.fillStyle = "#c8402f"; g.beginPath(); g.moveTo(x - w / 2 - 4, y - h); g.lineTo(x, y - h - 18 * gs); g.lineTo(x + w / 2 + 4, y - h); g.closePath(); g.fill();
        g.fillStyle = "#3a6fb0"; g.fillRect(x - 6 * gs, y - 14 * gs, 12 * gs, 14 * gs);
      }
      // 과녁 기둥 · 과녁(가운데 줄에서 좌우로 움직인다)
      const ly = laneY(), r = R(), tx = targetX(now);
      g.fillStyle = "#7a4a26"; g.fillRect(tx - 4, ly, 8, H * 0.16);
      g.fillStyle = "rgba(0,0,0,.18)"; g.beginPath(); g.ellipse(tx, ly + H * 0.16, 22, 6, 0, 0, Math.PI * 2); g.fill();
      for (let i = 0; i < 5; i++) { g.fillStyle = RING_COLORS[i]; g.beginPath(); g.arc(tx, ly, r * (1 - i * 0.2), 0, Math.PI * 2); g.fill(); }
      g.strokeStyle = "#3b2414"; g.lineWidth = 3; g.beginPath(); g.arc(tx, ly, r, 0, Math.PI * 2); g.stroke();
      // 꽂힌 화살 — 과녁을 따라 움직인다
      for (const a of s.stuck) {
        const x = tx - a.off * r, y = ly + a.dy;
        g.strokeStyle = "#5a3a1a"; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 26); g.stroke();
        g.fillStyle = "#e8e2d0"; g.fillRect(x - 4, y + 22, 8, 6);
      }
      // 쏘는 줄(가운데) — 과녁이 이 줄에 올 때를 내다보고 쏜다
      g.setLineDash([6, 8]); g.strokeStyle = "rgba(255,255,255,.65)"; g.lineWidth = 2;
      g.beginPath(); g.moveTo(W / 2, archerY() - 90); g.lineTo(W / 2, ly + r + 6); g.stroke(); g.setLineDash([]);
      // 날아가는 화살
      if (s.flying) {
        const k = (now - s.flying.t0) / ARROW_FLIGHT, y0 = archerY() - 80, y = y0 + (ly - y0) * Math.min(1, k);
        g.strokeStyle = "#5a3a1a"; g.lineWidth = 3; g.beginPath(); g.moveTo(W / 2, y); g.lineTo(W / 2, y + 34); g.stroke();
        g.fillStyle = "#cfd6dc"; g.beginPath(); g.moveTo(W / 2, y - 8); g.lineTo(W / 2 - 5, y + 2); g.lineTo(W / 2 + 5, y + 2); g.closePath(); g.fill();
        if (k >= 1) {
          const off = (W / 2 - tx) / r;
          s.offs.push(off);
          s.flying = null;
          const sc = scoreShots(s.offs), last = sc.shots[sc.shots.length - 1];
          if (Math.abs(off) <= 1) s.stuck.push({ off, dy: -6 + ((s.offs.length * 7) % 12) });
          s.pops.push({ text: last.ring === 10 ? `정중앙! +${last.points}` : last.ring === 0 ? "빗나감" : `+${last.points}`, t0: now, tone: last.ring >= 8 ? "gold" : last.ring > 0 ? "good" : "miss" });
          if (last.ring >= 8) sfxCtl(last.ring === 10 ? "perfect" : "good");
          setHud(sc);
          if (s.offs.length >= NADAM_SHOTS && !s.done) {
            s.done = true;
            window.setTimeout(() => {
              const win = sc.total >= goal;
              if (win && !G.current.reported) { G.current.reported = true; sfxAreaUnlock(); onWin(sc.total); }
              if (!win) sfxBossFail();
              setResult({ win, total: sc.total });
            }, 700);
          }
        }
      }
      // 활 쏘는 사람(사냥터와 같은 캐릭터 시트, 옆모습). 쏜 뒤 0.3초는 공격 줄
      const im = generatedImage(sheetUrl);
      if (im) {
        const sw = im.naturalWidth / 4, sh = im.naturalHeight / 4, size = 150, ay = archerY();
        const shooting = now - s.shotAt < 0.32;
        const row = shooting ? 2 : 0, col = shooting ? Math.min(3, Math.floor(((now - s.shotAt) / 0.32) * 4)) : Math.floor(now * 4) % 4;
        g.fillStyle = "rgba(0,0,0,.2)"; g.beginPath(); g.ellipse(W / 2, ay + 4, 34, 9, 0, 0, Math.PI * 2); g.fill();
        g.drawImage(im, col * sw, row * sh, sw, sh, W / 2 - size / 2, ay - size * 0.93, size, size);
      }
      // 점수 꽃
      s.pops = s.pops.filter((p) => now - p.t0 < 0.9);
      for (const p of s.pops) {
        const k = (now - p.t0) / 0.9;
        g.globalAlpha = 1 - k;
        g.font = "900 24px system-ui, sans-serif"; g.textAlign = "center";
        g.lineWidth = 5; g.strokeStyle = "#2a1a08"; g.fillStyle = p.tone === "gold" ? "#ffd75a" : p.tone === "good" ? "#ffffff" : "#c9c9c9";
        g.strokeText(p.text, W / 2, ly - r - 14 - k * 26); g.fillText(p.text, W / 2, ly - r - 14 - k * 26);
        g.globalAlpha = 1;
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [area, sheetUrl]);

  const left = NADAM_SHOTS - hud.shots.length;
  const combo = hud.shots.length ? hud.shots[hud.shots.length - 1].combo : 0;
  return (
    <div className="nadam-screen" style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}>
      <div className="nadam-field" ref={wrapRef} onPointerDown={(e) => { if (e.button === 0 || e.pointerType !== "mouse") fire(); }}>
        <canvas ref={cvRef} className="nadam-canvas" />
      </div>
      <header className="nadam-hud" style={{ top: insets.top + 8 }}>
        <CloseX onClose={onBack} />
        <p className="nadam-title">{here.name} 나담 활쏘기</p>
        <div className="nadam-score">
          <b>{hud.total}</b><small> / 목표 {goal}점</small>
        </div>
        <div className="nadam-arrows" aria-label={`남은 화살 ${left}발`}>
          {Array.from({ length: NADAM_SHOTS }, (_, i) => <i key={i} className={i < hud.shots.length ? "used" : i === NADAM_SHOTS - 1 ? "last" : ""} />)}
        </div>
        {combo >= 2 && <p className="nadam-combo">콤보 {combo}</p>}
      </header>
      {hud.shots.length === 0 && !result && <p className="nadam-hint" style={{ bottom: insets.bottom + 18 }}>과녁이 점선에 올 때를 내다보고 화면을 누릅니다. 마지막 발은 점수가 두 배입니다</p>}
      {result && (
        <div className="nadam-result" role="dialog" aria-modal="true">
          <div className={`nadam-result-card ${result.win ? "is-win" : "is-lose"}`}>
            <p className="nadam-result-head">{result.win ? "나담 우승" : "아쉽게 졌습니다"}</p>
            <p className="nadam-result-score">{result.total}점 <small>/ 목표 {goal}점</small></p>
            {result.win ? (
              <>
                <p className="nadam-result-text">{here.name} 부족이 따릅니다. {next.name} 길이 열렸습니다</p>
                <p className="nadam-result-reward">보석 +{reward.gems} / 강화석 +{reward.materials}</p>
                <button type="button" className="nadam-btn is-main" onClick={onBack}>다음 지역으로</button>
              </>
            ) : (
              <>
                <p className="nadam-result-text">{goal - result.total}점 모자랍니다. 몇 번이든 다시 쏠 수 있습니다</p>
                <button type="button" className="nadam-btn is-main" onClick={restart}>다시 쏘기</button>
                <button type="button" className="nadam-btn" onClick={onBack}>사냥터로</button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
