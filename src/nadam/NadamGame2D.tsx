// 나담 활쏘기 2D 판(2026-12-28 — 12-30 부터 WebGL 없는 기기에서만 연다, 보통은 NadamGame3D) — 지역 대장을 넘은 뒤 다음 땅을 여는 관문. 움직이는 과녁에 화살 10발, 8점 이상이 이어지면 콤보, 마지막 발은 두 배.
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

export function NadamGame2D({ area: areaProp, character, insets, onWin, onBack }: Props) {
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
      const horizonY = H * 0.44;
      // 1. 3D 대기 하늘 + 황금빛 원경 구름
      const sky = g.createLinearGradient(0, 0, 0, horizonY + 24);
      sky.addColorStop(0, "#2563a6"); sky.addColorStop(0.55, "#67b0e8"); sky.addColorStop(1, "#f7e7be");
      g.fillStyle = sky; g.fillRect(0, 0, W, horizonY + 26);
      // 햇살 후광
      const sun = g.createRadialGradient(W * 0.78, H * 0.16, 4, W * 0.78, H * 0.16, 110);
      sun.addColorStop(0, "rgba(255,248,210,.9)"); sun.addColorStop(0.4, "rgba(255,232,160,.32)"); sun.addColorStop(1, "rgba(255,232,160,0)");
      g.fillStyle = sun; g.fillRect(0, 0, W, horizonY + 20);
      // 3겹 원근 산맥 (안개 깊이감)
      const mountain = (baseY: number, amp: number, seed: number, col1: string, col2: string) => {
        const mg = g.createLinearGradient(0, baseY - amp, 0, baseY + 12);
        mg.addColorStop(0, col1); mg.addColorStop(1, col2);
        g.fillStyle = mg; g.beginPath(); g.moveTo(0, baseY + 20);
        for (let i = 0; i <= 14; i++) {
          const px = (W * i) / 14;
          const py = baseY - Math.abs(Math.sin(i * 0.85 + seed) * amp + Math.cos(i * 1.7 + seed) * amp * 0.38);
          g.lineTo(px, py);
        }
        g.lineTo(W, baseY + 20); g.closePath(); g.fill();
      };
      mountain(horizonY + 4, 54, 0.7, "#6488b0", "#9cb8d4");
      mountain(horizonY + 10, 34, 2.3, "#4f7768", "#7da07e");
      // 2. 3D 원근 초원 활터 바닥 (멀수록 좁아지는 사다리꼴 줄무늬 + 깊이 그라데이션)
      const ground = g.createLinearGradient(0, horizonY, 0, H);
      ground.addColorStop(0, "#83b854"); ground.addColorStop(0.35, "#609a3c"); ground.addColorStop(1, "#396923");
      g.fillStyle = ground; g.fillRect(0, horizonY, W, H - horizonY);
      // 원근 잔디 줄무늬 (지수 간격으로 3D 깊이감)
      for (let i = 0; i < 8; i++) {
        const z0 = i / 8, z1 = (i + 0.5) / 8;
        const y0 = horizonY + Math.pow(z0, 1.75) * (H - horizonY);
        const y1 = horizonY + Math.pow(z1, 1.75) * (H - horizonY);
        g.fillStyle = "rgba(255, 250, 210, 0.065)";
        g.fillRect(0, y0, W, Math.max(1, y1 - y0));
      }
      // 원근 사격 레인(모래/흙길 사다리꼴)
      const topHalf = W * 0.24, botHalf = W * 0.44;
      const laneGrad = g.createLinearGradient(0, horizonY, 0, H);
      laneGrad.addColorStop(0, "rgba(218, 194, 134, 0.48)"); laneGrad.addColorStop(1, "rgba(164, 132, 82, 0.62)");
      g.fillStyle = laneGrad;
      g.beginPath(); g.moveTo(W / 2 - topHalf, horizonY); g.lineTo(W / 2 + topHalf, horizonY);
      g.lineTo(W / 2 + botHalf, H); g.lineTo(W / 2 - botHalf, H); g.closePath(); g.fill();
      // 양쪽 3D 나무 울타리 & 나담 축제 깃발 (원근 축소)
      for (let i = 0; i < 6; i++) {
        const z = 0.08 + (i / 5.4);
        const py = horizonY + Math.pow(z, 1.65) * (H - horizonY) * 0.88;
        const sc = 0.35 + z * 0.85;
        const half = topHalf + (botHalf - topHalf) * ((py - horizonY) / (H - horizonY));
        for (const side of [-1, 1]) {
          const px = W / 2 + side * (half + 10 * sc);
          g.fillStyle = "rgba(0,0,0,0.22)";
          g.beginPath(); g.ellipse(px + side * 4 * sc, py + 2, 7 * sc, 2.5 * sc, 0, 0, Math.PI * 2); g.fill();
          g.fillStyle = "#5c381c"; g.fillRect(px - 2.5 * sc, py - 34 * sc, 5 * sc, 36 * sc);
          // 펄럭이는 나담 깃발
          const wave = Math.sin(now * 5 + i + side) * 4 * sc;
          g.fillStyle = (i + (side > 0 ? 1 : 0)) % 2 ? "#d93829" : "#2563eb";
          g.beginPath(); g.moveTo(px, py - 34 * sc); g.lineTo(px + side * 18 * sc, py - 28 * sc + wave); g.lineTo(px, py - 20 * sc); g.closePath(); g.fill();
        }
      }
      // 3. 3D 입체 몽골 게르 둘 (원통 그라데이션 + 원뿔 지붕 + 문 + 그림자 + 연기)
      const drawGer3D = (cx: number, by: number, sc: number) => {
        const rw = 36 * sc, rh = 24 * sc, roofH = 22 * sc;
        // 바닥 그림자
        g.fillStyle = "rgba(18, 34, 12, 0.32)";
        g.beginPath(); g.ellipse(cx + 8 * sc, by + 2 * sc, rw * 1.15, 7 * sc, 0, 0, Math.PI * 2); g.fill();
        // 원통 벽면 (입체 3D 셰이딩)
        const wall = g.createLinearGradient(cx - rw, by, cx + rw, by);
        wall.addColorStop(0, "#d7cbb4"); wall.addColorStop(0.38, "#fbf5e6"); wall.addColorStop(0.8, "#e5dac3"); wall.addColorStop(1, "#b4a386");
        g.fillStyle = wall;
        g.beginPath(); g.ellipse(cx, by, rw, 6 * sc, 0, 0, Math.PI); g.lineTo(cx - rw, by - rh); g.lineTo(cx + rw, by - rh); g.closePath(); g.fill();
        g.strokeStyle = "#6c5234"; g.lineWidth = 1.5; g.stroke();
        // 붉은 장식 띠
        g.fillStyle = "#b83626"; g.fillRect(cx - rw + 1, by - rh + 2 * sc, (rw - 1) * 2, 3.5 * sc);
        // 3D 원뿔 지붕
        const roof = g.createLinearGradient(cx - rw, by - rh, cx + rw, by - rh);
        roof.addColorStop(0, "#d9cfbc"); roof.addColorStop(0.4, "#fffaf0"); roof.addColorStop(1, "#b3a186");
        g.fillStyle = roof;
        g.beginPath(); g.moveTo(cx - rw - 3 * sc, by - rh); g.quadraticCurveTo(cx, by - rh - roofH * 1.25, cx + rw + 3 * sc, by - rh); g.closePath(); g.fill();
        g.strokeStyle = "#7a4420"; g.lineWidth = 1.5; g.stroke();
        // 지붕 토노(천창) + 연기
        g.fillStyle = "#c8402f"; g.beginPath(); g.ellipse(cx, by - rh - roofH * 0.65, 8 * sc, 3.5 * sc, 0, 0, Math.PI * 2); g.fill();
        const sm = (now * 0.6) % 1;
        g.fillStyle = `rgba(255,255,255,${(0.45 * (1 - sm)).toFixed(2)})`;
        g.beginPath(); g.arc(cx + sm * 10 * sc, by - rh - roofH * 0.8 - sm * 18 * sc, (3 + sm * 5) * sc, 0, Math.PI * 2); g.fill();
        // 나무 문
        g.fillStyle = "#9c3520"; g.fillRect(cx - 7 * sc, by - 16 * sc, 14 * sc, 16 * sc);
        g.strokeStyle = "#f2c14e"; g.lineWidth = 1.2; g.strokeRect(cx - 6 * sc, by - 15 * sc, 12 * sc, 14 * sc);
      };
      drawGer3D(W * 0.13, horizonY + 14, 0.92);
      drawGer3D(W * 0.87, horizonY + 10, 0.78);
      // 4. 3D 입체 과녁 + 삼각대 지지대 + 원근 그림자
      const ly = laneY(), r = R(), tx = targetX(now), footY = ly + H * 0.17;
      // 바닥 그림자
      g.fillStyle = "rgba(18, 36, 12, 0.34)";
      g.beginPath(); g.ellipse(tx + 6, footY + 2, r * 0.88, 9, 0, 0, Math.PI * 2); g.fill();
      // 3D 삼각대 다리 3개
      g.strokeStyle = "#5c3416"; g.lineWidth = 6; g.lineCap = "round";
      g.beginPath(); g.moveTo(tx - r * 0.35, ly + r * 0.5); g.lineTo(tx - r * 0.58, footY);
      g.moveTo(tx + r * 0.35, ly + r * 0.5); g.lineTo(tx + r * 0.58, footY);
      g.moveTo(tx, ly + r * 0.2); g.lineTo(tx + 8, footY - 12); g.stroke();
      // 입체 과녁 짚단 원통 두께 (3D 림)
      g.fillStyle = "#9c7438";
      g.beginPath(); g.ellipse(tx + 5, ly + 3, r + 3, r + 2, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = "#4d3214"; g.lineWidth = 2.5; g.stroke();
      // 과녁 정면 5개 고리 + 입체 광택
      for (let i = 0; i < 5; i++) { g.fillStyle = RING_COLORS[i]; g.beginPath(); g.arc(tx, ly, r * (1 - i * 0.2), 0, Math.PI * 2); g.fill(); }
      const sheen = g.createRadialGradient(tx - r * 0.35, ly - r * 0.35, r * 0.1, tx, ly, r);
      sheen.addColorStop(0, "rgba(255,255,255,0.22)"); sheen.addColorStop(0.65, "rgba(255,255,255,0)"); sheen.addColorStop(1, "rgba(0,0,0,0.24)");
      g.fillStyle = sheen; g.beginPath(); g.arc(tx, ly, r, 0, Math.PI * 2); g.fill();
      g.strokeStyle = "#3b2414"; g.lineWidth = 3; g.beginPath(); g.arc(tx, ly, r, 0, Math.PI * 2); g.stroke();
      // 꽂힌 3D 화살 (약간 비스듬한 입체 각도 + 깃털)
      for (const a of s.stuck) {
        const x = tx - a.off * r, y = ly + a.dy;
        g.strokeStyle = "#4d2f14"; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 4, y + 24); g.stroke();
        g.fillStyle = "#f4efe0"; g.beginPath(); g.moveTo(x + 3, y + 18); g.lineTo(x + 9, y + 24); g.lineTo(x + 1, y + 26); g.closePath(); g.fill();
      }
      // 쏘는 조준선 (원근 점선)
      g.setLineDash([6, 8]); g.strokeStyle = "rgba(255,248,210,.55)"; g.lineWidth = 2;
      g.beginPath(); g.moveTo(W / 2, archerY() - 90); g.lineTo(W / 2, ly + r + 6); g.stroke(); g.setLineDash([]);
      // 5. 3D 포물선 비행 화살 (원근 축소 + 지면 그림자)
      if (s.flying) {
        const k = Math.min(1, (now - s.flying.t0) / ARROW_FLIGHT);
        const y0 = archerY() - 80;
        const groundY = y0 + (footY - y0) * k;
        const arcLift = Math.sin(k * Math.PI) * 52;
        const y = y0 + (ly - y0) * k - arcLift;
        const sc = 1.15 - k * 0.55;
        // 땅 위 날아가는 그림자
        g.fillStyle = "rgba(18, 36, 12, 0.28)";
        g.beginPath(); g.ellipse(W / 2 + 6 * sc, groundY, 4 * sc, 12 * sc, 0, 0, Math.PI * 2); g.fill();
        // 화살 몸체 + 촉 + 깃털
        g.strokeStyle = "#4d2e12"; g.lineWidth = Math.max(2, 3.6 * sc);
        g.beginPath(); g.moveTo(W / 2, y); g.lineTo(W / 2, y + 36 * sc); g.stroke();
        g.fillStyle = "#e2e8f0"; g.beginPath(); g.moveTo(W / 2, y - 9 * sc); g.lineTo(W / 2 - 5 * sc, y + 3 * sc); g.lineTo(W / 2 + 5 * sc, y + 3 * sc); g.closePath(); g.fill();
        g.fillStyle = "#ef4444"; g.fillRect(W / 2 - 4.5 * sc, y + 28 * sc, 9 * sc, 6 * sc);
        if (k >= 1) {
          const off = (W / 2 - tx) / r;
          s.offs.push(off);
          s.flying = null;
          const scOut = scoreShots(s.offs), last = scOut.shots[scOut.shots.length - 1];
          if (Math.abs(off) <= 1) s.stuck.push({ off, dy: -6 + ((s.offs.length * 7) % 12) });
          s.pops.push({ text: last.ring === 10 ? `정중앙! +${last.points}` : last.ring === 0 ? "빗나감" : `+${last.points}`, t0: now, tone: last.ring >= 8 ? "gold" : last.ring > 0 ? "good" : "miss" });
          if (last.ring >= 8) sfxCtl(last.ring === 10 ? "perfect" : "good");
          setHud(scOut);
          if (s.offs.length >= NADAM_SHOTS && !s.done) {
            s.done = true;
            window.setTimeout(() => {
              const win = scOut.total >= goal;
              if (win && !G.current.reported) { G.current.reported = true; sfxAreaUnlock(); onWin(scOut.total); }
              if (!win) sfxBossFail();
              setResult({ win, total: scOut.total });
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
