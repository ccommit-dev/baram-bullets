/**
 * 목동 런 화면 (2026-12-30, 사용자: "초원기사 답게 목동 · 목동 테이밍 콘텐츠가 준메인") — 규칙은 herdRules.ts, 여기선 그리기 · 손가락 · 결과 · 길들이기만.
 *   출발 카드 → 달리기(캔버스: 길 배경이 아래로 흐르고 양 떼는 화면 아래 74% 줄에 머문다) → 결과(보상 · 따라온 동물) → 길들이기(차례 싸움)
 *   손가락은 끌기(상대 이동) — 누른 자리로 순간 이동하지 않아 엄지가 양 떼를 가리지 않는다. 키보드 ←/→ 도 된다.
 *   보상은 판이 끝나는 순간 commit 으로 한 번 적는다(결과 창을 닫지 않고 나가도 남는다). 저장 쓰기는 부르는 쪽(TitansGame)이 진행도 함수형 갱신으로.
 *   그림은 나노바나나 3 (Google Gemini) 원본을 scripts/retro/herd-sprites.mjs 로 구운 public/ui/herd/*.
 * 전면 창(role="dialog" aria-modal)이라 떠 있는 동안 사냥터는 멈춘다(titans/huntPause).
 */
import { useEffect, useRef, useState } from "react";
import { assetUrl } from "../asset";
import { CloseX } from "../ui/CloseX";
import { sfxCoinIn, sfxCtl, sfxUiDenied } from "../ui/sfx";
import * as H from "./herdRules";
import { josa } from "../ui/josa";
import "./herd.css";

export type HerdCommit = (fn: (h: H.HerdSave) => H.HerdSave, extra?: { gold?: number; gems?: number }) => void;

const SPRITES = ["track.webp", "sheep-back.png", "sheep-gold-back.png", "wolf-run.png", "dog-run.png", "eagle.png", "flag-blue.png", "flag-red.png", "wind.png", "mud.png"] as const;
type SpriteName = (typeof SPRITES)[number];
const cache = new Map<SpriteName, HTMLImageElement>();
function sprite(name: SpriteName): HTMLImageElement {
  let im = cache.get(name);
  if (!im) { im = new Image(); im.src = assetUrl(`ui/herd/${name}`); cache.set(name, im); }
  return im;
}
const ready = (im: HTMLImageElement) => im.complete && im.naturalWidth > 0;

type Float = { text: string; x: number; y: number; t0: number; tone: "good" | "bad" | "gold" };
type Phase = "intro" | "run" | "result" | "tame";

export function HerdRun({ herd, day, killGold, commit, onClose }: { herd: H.HerdSave; day: string; killGold: number; commit: HerdCommit; onClose: () => void }) {
  const [phase, setPhase] = useState<Phase>("intro");
  const [local, setLocal] = useState(herd);          // 보상 · 먹이를 바로 보여 주려고 쥔 사본(저장은 commit)
  const [hud, setHud] = useState({ n: 0, golden: 0, p: 0 });
  const [result, setResult] = useState<{ r: H.RunReward; enc: H.AnimalKind | null; lostWolves: number; lostWind: number } | null>(null);
  const [tame, setTame] = useState<H.TameState | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const runRef = useRef<H.RunState | null>(null);
  const floats = useRef<Float[]>([]);
  const drag = useRef<{ x: number; tx: number } | null>(null);
  const keys = useRef({ l: false, r: false });
  const course = H.COURSES[0];
  const dog = local.tamed.find((a) => a.id === local.dog), hawk = local.tamed.find((a) => a.id === local.hawk);
  const left = H.runsLeft(local, day);

  useEffect(() => { SPRITES.forEach(sprite); }, []);
  if (import.meta.env.DEV) (window as unknown as { __herdRun?: unknown }).__herdRun = {
    state: () => { const R = runRef.current; return { phase, n: R?.n ?? 0, y: R?.y ?? 0, golden: R?.golden ?? 0, gates: R?.gates.length ?? 0, wolves: R?.lostToWolves ?? 0, wool: local.wool }; },
    steer: (x: number) => { if (runRef.current) runRef.current.targetX = x; },
    skip: () => { if (runRef.current) runRef.current.y = course.len - 5; },
  };

  const start = () => {
    runRef.current = H.newRun(H.startFlock(local.ranchLevel), { dog: !!dog, hawk: !!hawk });
    floats.current = [];
    setResult(null); setTame(null);
    setPhase("run");
  };

  // 달리기 고리
  useEffect(() => {
    if (phase !== "run") return;
    const cv = canvasRef.current; if (!cv) return;
    const ctx = cv.getContext("2d"); if (!ctx) return;
    let raf = 0, last = performance.now(), acc = 0, hudAt = 0;
    const seen = { gates: 0, wolves: 0, golden: 0, n: runRef.current?.n ?? 0, picked: 0 };
    const frame = (now: number) => {
      const R = runRef.current; if (!R) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const W = cv.clientWidth, Hh = cv.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
      if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(Hh * dpr); }
      const k = (W * 0.86) / H.TRACK_W, innerL = W * 0.07, flockY = Hh * 0.74;
      // 키보드
      if (keys.current.l || keys.current.r) R.targetX = Math.max(0, Math.min(H.TRACK_W, R.targetX + (keys.current.r ? 1 : -1) * 320 * dt));
      acc += dt;
      while (acc >= 1 / 60) { H.stepRun(R, 1 / 60, course.events, course.len); acc -= 1 / 60; }
      const fx = innerL + R.x * k;
      // 바뀐 것 → 떠오르는 글자
      if (R.gates.length > seen.gates) { const g = R.gates[R.gates.length - 1]; const d = g.after - g.before; floats.current.push({ text: d >= 0 ? `+${d}` : `${d}`, x: fx, y: flockY - 60, t0: now, tone: d >= 0 ? "good" : "bad" }); seen.gates = R.gates.length; if (d >= 0) sfxCoinIn(0); else sfxUiDenied(); }
      if (R.lostToWolves > seen.wolves) { floats.current.push({ text: `늑대 −${R.lostToWolves - seen.wolves}`, x: fx, y: flockY - 40, t0: now, tone: "bad" }); seen.wolves = R.lostToWolves; sfxUiDenied(); }
      if (R.golden > seen.golden) { floats.current.push({ text: "황금 양!", x: fx, y: flockY - 70, t0: now, tone: "gold" }); sfxCtl("perfect"); }
      seen.golden = R.golden;
      if (R.picked.size > seen.picked) { if (R.n > seen.n) floats.current.push({ text: `+${R.n - seen.n}`, x: fx, y: flockY - 50, t0: now, tone: "good" }); else if (R.n < seen.n) floats.current.push({ text: `진흙 −${seen.n - R.n}`, x: fx, y: flockY - 40, t0: now, tone: "bad" }); seen.picked = R.picked.size; }
      seen.n = R.n;
      draw(ctx, R, W, Hh, dpr, k, innerL, flockY, now / 1000, floats.current, now);
      if (now - hudAt > 100) { hudAt = now; setHud({ n: R.n, golden: R.golden, p: R.y / course.len }); }
      if (R.done) { finish(R); return; }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    const kd = (e: KeyboardEvent) => { if (e.key === "ArrowLeft") keys.current.l = true; if (e.key === "ArrowRight") keys.current.r = true; };
    const ku = (e: KeyboardEvent) => { if (e.key === "ArrowLeft") keys.current.l = false; if (e.key === "ArrowRight") keys.current.r = false; };
    window.addEventListener("keydown", kd); window.addEventListener("keyup", ku);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("keydown", kd); window.removeEventListener("keyup", ku); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const finish = (R: H.RunState) => {
    const r = H.runReward(local, R.n, R.golden, killGold, day);
    const next = H.applyRunReward(local, r, day);
    setLocal(next);
    commit((h) => H.applyRunReward(h, r, day), { gold: r.gold, gems: r.gems });
    const enc = r.rewarded && R.n > 0 ? H.rollEncounter(next, R.lostToWolves > 0) : null;
    setResult({ r, enc, lostWolves: R.lostToWolves, lostWind: R.windLoss });
    setPhase("result");
  };

  const pointer = {
    onPointerDown: (e: React.PointerEvent) => { const R = runRef.current; if (!R) return; (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId); drag.current = { x: e.clientX, tx: R.targetX }; },
    onPointerMove: (e: React.PointerEvent) => {
      const R = runRef.current, d = drag.current, cv = canvasRef.current; if (!R || !d || !cv) return;
      const k = (cv.clientWidth * 0.86) / H.TRACK_W;
      R.targetX = Math.max(0, Math.min(H.TRACK_W, d.tx + (e.clientX - d.x) / k));
    },
    onPointerUp: () => { drag.current = null; },
    onPointerCancel: () => { drag.current = null; },
  };

  // 길들이기
  const act = (a: H.TameAct) => {
    if (!tame || tame.over) return;
    if (a === "feed") {
      if (local.wool < H.FEED_WOOL) return;
      setLocal((h) => ({ ...h, wool: h.wool - H.FEED_WOOL }));
      commit((h) => ({ ...h, wool: Math.max(0, h.wool - H.FEED_WOOL) }));
    }
    const s = H.tameTurn(tame, a);
    setTame(s);
    if (s.over === "caught") {
      const now = Date.now();
      setLocal((h) => H.addTamed(h, s.kind, now));
      commit((h) => H.addTamed(h, s.kind, now));
    }
  };

  const animal = tame ? H.ANIMAL[tame.kind] : result?.enc ? H.ANIMAL[result.enc] : null;
  return (
    <section className={`herd-run is-${phase}`} role="dialog" aria-modal="true" aria-label="목동 런">
      {phase === "run" && (
        <div className="herd-stage td-ignore" {...pointer}>
          <canvas ref={canvasRef} className="herd-canvas" aria-label={`양 ${hud.n}마리`} />
          <div className="herd-hud">
            <span className="herd-count"><img src={assetUrl("ui/herd/sheep-back.png")} alt="" aria-hidden="true" />{hud.n}</span>
            {hud.golden > 0 && <span className="herd-golden">황금 양 {hud.golden}</span>}
            <i className="herd-progress" aria-hidden="true"><em style={{ width: `${Math.round(hud.p * 100)}%` }} /></i>
          </div>
          <p className="herd-hint">끌어서 양 떼를 모세요</p>
        </div>
      )}
      {phase === "intro" && (
        <div className="herd-card">
          <b>목동 런 · {course.name}</b>
          <p>양 {H.startFlock(local.ranchLevel)}마리로 출발합니다. 부족 깃발 관문을 골라 양을 불리고 늑대와 돌풍, 진흙을 피해 게르까지 데려오세요.</p>
          <ul className="herd-facts">
            <li>오늘 보상 <b>{left}/{H.HERD_RUNS_PER_DAY}</b></li>
            <li>양털 <b>{local.wool.toLocaleString()}</b></li>
            <li>최고 양 떼 <b>{local.bestFlock}</b></li>
          </ul>
          <div className="herd-helpers">
            <span className={dog ? "on" : ""}>{dog ? `목양견 ${dog.name}` : "목양견 없음"}</span>
            <span className={hawk ? "on" : ""}>{hawk ? `사냥 매 ${hawk.name}` : "사냥 매 없음"}</span>
          </div>
          {left <= 0 && <p className="herd-note">오늘 보상은 다 받았습니다. 지금 달리면 연습입니다.</p>}
          <button type="button" className="herd-go is-main" onClick={start}>출발</button>
        </div>
      )}
      {phase === "result" && result && (
        <div className="herd-card">
          <b>{result.r.sheep > 0 ? `양 ${result.r.sheep}마리를 게르로 데려왔습니다` : "양 떼를 모두 잃었습니다"}</b>
          {result.r.rewarded ? (
            <ul className="herd-rewards">
              <li><img src={assetUrl("ui/herd/wool.png")} alt="" aria-hidden="true" />양털 +{result.r.wool.toLocaleString()}</li>
              <li>골드 +{result.r.gold.toLocaleString()}</li>
              {result.r.gems > 0 && <li>보석 +{result.r.gems} (황금 양 {result.r.golden})</li>}
              {result.r.ranchAdd > 0 && <li>목장 양 +{result.r.ranchAdd}</li>}
            </ul>
          ) : <p className="herd-note">오늘 보상은 다 받아 연습으로 끝났습니다.</p>}
          {(result.lostWolves > 0 || result.lostWind > 0) && <p className="herd-note">늑대에게 {result.lostWolves}마리, 돌풍에 {result.lostWind}마리를 잃었습니다.</p>}
          {result.enc && animal && local.tamed.length < H.TAMED_CAP && (
            <div className="herd-encounter">
              <img src={assetUrl(result.enc === "wolf" ? "ui/herd/wolf-face.png" : "ui/herd/eagle.png")} alt="" aria-hidden="true" />
              <p>{animal.name} 한 마리가 양 떼를 따라왔습니다. 길들이면 {josa(animal.role, "이/가")} 됩니다.</p>
              <button type="button" className="is-main" onClick={() => { setTame(H.newTame(result.enc!)); setPhase("tame"); }}>길들이기</button>
            </div>
          )}
          <div className="herd-row">
            <button type="button" className={result.enc ? "" : "is-main"} onClick={start}>다시 달리기</button>
            <button type="button" onClick={onClose}>목장으로</button>
          </div>
        </div>
      )}
      {phase === "tame" && tame && animal && (
        <div className="herd-card herd-tame">
          <b>{animal.name} 길들이기</b>
          <img className="herd-tame-face" src={assetUrl(tame.kind === "wolf" ? "ui/herd/wolf-face.png" : "ui/herd/eagle.png")} alt={animal.name} />
          <div className="herd-bars">
            <label>기운<i><em style={{ width: `${tame.hp}%` }} /></i></label>
            <label className="is-love">마음<i><em style={{ width: `${tame.loyalty}%` }} /></i></label>
            <label className="is-me">내 기운<i><em style={{ width: `${tame.me}%` }} /></i></label>
          </div>
          <ol className="herd-log">{tame.log.slice(-3).map((l, i) => <li key={`${tame.turn}-${i}`}>{l}</li>)}</ol>
          {!tame.over ? (
            <div className="herd-acts">
              <button type="button" onClick={() => act("attack")}>지치게 하기</button>
              <button type="button" disabled={local.wool < H.FEED_WOOL} onClick={() => act("feed")}>먹이 주기<small>양털 {H.FEED_WOOL}</small></button>
              <button type="button" className="is-main" onClick={() => act("catch")}>붙잡기<small>{Math.round(H.catchChance(tame) * 100)}%</small></button>
              <button type="button" onClick={() => act("leave")}>물러나기</button>
            </div>
          ) : (
            <>
              <p className="herd-note">{tame.over === "caught" ? `${josa(animal.role, "이/가")} 생겼습니다. 개집에서 데려갈 동물을 고릅니다.` : tame.over === "left" ? "다음에 다시 만날 수 있습니다." : "놓쳤습니다. 다음 런에서 다시 따라올 수 있습니다."}</p>
              <div className="herd-row">
                <button type="button" className="is-main" onClick={start}>다시 달리기</button>
                <button type="button" onClick={onClose}>목장으로</button>
              </div>
            </>
          )}
        </div>
      )}
      <CloseX className="herd-x" label={phase === "run" ? "그만두기" : "닫기"} onClose={onClose} />
    </section>
  );
}

/* ── 그리기 ── */
function draw(ctx: CanvasRenderingContext2D, R: H.RunState, W: number, Hh: number, dpr: number, k: number, innerL: number, flockY: number, t: number, floats: Float[], now: number) {
  const course = H.COURSES[0];
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, W, Hh);
  const sy = (ty: number) => flockY - (ty - R.y) * k;
  const sx = (tx: number) => innerL + tx * k;
  // 길 배경(세로로 이어 붙는다)
  const bg = sprite("track.webp");
  if (ready(bg)) {
    const bh = W * (bg.naturalHeight / bg.naturalWidth), off = (R.y * k) % bh;
    for (let y = off - bh; y < Hh; y += bh) ctx.drawImage(bg, 0, y, W, bh + 1);
  } else { ctx.fillStyle = "#6f9a3f"; ctx.fillRect(0, 0, W, Hh); }
  const img = (name: SpriteName, x: number, y: number, h: number, flip = false, frame = -1, frames = 1, alpha = 1) => {
    const im = sprite(name); if (!ready(im)) return;
    const fw = im.naturalWidth / frames, w = h * (fw / im.naturalHeight), f = frame < 0 ? 0 : frame % frames;
    ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y);
    if (flip) ctx.scale(-1, 1);
    ctx.drawImage(im, f * fw, 0, fw, im.naturalHeight, -w / 2, -h, w, h);
    ctx.restore();
  };
  const text = (s: string, x: number, y: number, size: number, fill: string, stroke = "#2a1a10") => {
    ctx.font = `900 ${size}px "Galmuri11", "Pretendard", system-ui, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.lineWidth = Math.max(3, size / 5); ctx.strokeStyle = stroke; ctx.strokeText(s, x, y); ctx.fillStyle = fill; ctx.fillText(s, x, y);
  };
  // 결승 — 게르 앞 깃발 줄
  const fy = sy(course.len);
  if (fy > -80 && fy < Hh + 80) {
    ctx.fillStyle = "rgba(255, 236, 170, .55)"; ctx.fillRect(innerL, fy - 10, W * 0.86, 20);
    for (let i = 0; i <= 4; i++) img(i % 2 ? "flag-red.png" : "flag-blue.png", innerL + (W * 0.86) * (i / 4), fy + 8, 64 * k);
    text("게르", W / 2, fy - 40, 22, "#fff3c4");
  }
  course.events.forEach((e, i) => {
    if (e.t === "wind") {
      const y0 = sy(e.y1), y1 = sy(e.y);
      if (y1 < -40 || y0 > Hh + 40) return;
      ctx.fillStyle = "rgba(230, 245, 255, .18)"; ctx.fillRect(innerL, y0, W * 0.86, y1 - y0);
      ctx.strokeStyle = "rgba(255,255,255,.7)"; ctx.lineWidth = 2;
      for (let j = 0; j < 9; j++) {
        const yy = y0 + ((j * 53 + t * 40) % Math.max(1, y1 - y0)), xx = innerL + ((j * 97 + t * 260 * e.dir) % (W * 0.86) + W * 0.86) % (W * 0.86);
        ctx.beginPath(); ctx.moveTo(xx, yy); ctx.lineTo(xx + 28 * e.dir, yy); ctx.stroke();
      }
      img("wind.png", e.dir > 0 ? innerL + 40 * k : innerL + W * 0.86 - 40 * k, (y0 + y1) / 2 + 30 * k, 70 * k, e.dir < 0, -1, 1, 0.85);
      text(e.dir > 0 ? "돌풍 →" : "← 돌풍", W / 2, Math.min(Hh - 30, Math.max(30, y1 - 18)), 16, "#ffffff", "#24506e");
      return;
    }
    const y = sy(e.y);
    if (y < -120 || y > Hh + 60) return;
    if (e.t === "gate") {
      const passed = R.gates.find((g) => g.y === e.y);
      const a = passed ? Math.max(0, 1 - (R.y - e.y) / 300) : 1;
      if (a <= 0) return;
      ctx.save(); ctx.globalAlpha = a;
      const half = (W * 0.86) / 2;
      ([[e.left, innerL], [e.right, innerL + half]] as [H.GateOp, number][]).forEach(([op, x0], side) => {
        const good = H.gateGood(op), chosen = passed && (passed.side < 0 ? 0 : 1) === side;
        ctx.fillStyle = good ? (chosen ? "rgba(70, 150, 255, .75)" : "rgba(36, 104, 214, .58)") : (chosen ? "rgba(240, 70, 50, .75)" : "rgba(196, 44, 32, .58)");
        ctx.fillRect(x0 + 3, y - 22 * k, half - 6, 44 * k);
        text(H.gateLabel(op), x0 + half / 2, y, Math.round(30 * Math.min(1.3, k)), "#ffffff", good ? "#0f2a5e" : "#5a120b");
      });
      img(H.gateGood(e.left) ? "flag-blue.png" : "flag-red.png", innerL + 6 * k, y + 20 * k, 70 * k);
      img("flag-blue.png", innerL + half, y + 20 * k, 76 * k);
      img(H.gateGood(e.right) ? "flag-blue.png" : "flag-red.png", innerL + W * 0.86 - 6 * k, y + 20 * k, 70 * k);
      ctx.restore();
    } else if (e.t === "mud" && !R.picked.has(i)) {
      img("mud.png", sx(e.x), y + 22 * k, 52 * k);
    } else if (e.t === "stray" && !R.picked.has(i)) {
      for (let j = 0; j < e.n; j++) img("sheep-back.png", sx(e.x) + (j - (e.n - 1) / 2) * 16 * k, y + 14 * k + (j % 2) * 8 * k, 30 * k, false, Math.floor(t * 6 + j), 4);
      text(`+${e.n}`, sx(e.x), y - 30 * k, 16, "#eaffd8");
    } else if (e.t === "golden" && !R.picked.has(i)) {
      const bob = Math.sin(t * 6) * 3;
      ctx.save(); ctx.fillStyle = "rgba(255, 214, 80, .35)"; ctx.beginPath(); ctx.arc(sx(e.x), y - 10 * k, 26 * k, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      img("sheep-gold-back.png", sx(e.x), y + 12 * k + bob, 40 * k);
    }
  });
  // 늑대
  for (const w of R.wolves) {
    if (w.done) continue;
    const y = sy(w.y); if (y < -80 || y > Hh + 80) continue;
    const goingRight = (-w.from * (w.scared ? -1 : 1)) > 0;
    img("wolf-run.png", sx(w.x), y + 16 * k, 40 * k, !goingRight, Math.floor(t * 12), 4, w.hit ? 0.75 : 1);
  }
  // 양 떼 — 해바라기 배열, 위쪽부터 그려 앞(아래) 양이 덮는다
  const rad = H.flockRadius(R.n) * k, fx = sx(R.x), show = Math.min(R.n, 90), sh = 38 * k;
  const pts: [number, number, number][] = [];
  for (let i = 0; i < show; i++) { const r = rad * Math.sqrt((i + 0.5) / Math.max(1, show)), a = i * 2.39996; pts.push([fx + Math.cos(a) * r, flockY + Math.sin(a) * r * 0.7, i]); }
  pts.sort((p, q) => p[1] - q[1]);
  ctx.fillStyle = "rgba(20, 40, 10, .18)"; ctx.beginPath(); ctx.ellipse(fx, flockY + 8 * k, rad + 10 * k, (rad + 10 * k) * 0.55, 0, 0, Math.PI * 2); ctx.fill();
  for (const [x, y, i] of pts) img("sheep-back.png", x, y + sh * 0.5 + Math.sin(t * 9 + i) * 1.2, sh, false, Math.floor(t * 8 + i), 4);
  for (let g = 0; g < R.golden; g++) img("sheep-gold-back.png", fx + (g - (R.golden - 1) / 2) * 18 * k, flockY + rad * 0.55 + sh * 0.6, sh * 1.1, false);
  if (R.mods.dog) { const dx = fx - rad - 22 * k, run = R.targetX >= R.x; img("dog-run.png", Math.max(innerL + 10, dx), flockY + 20 * k, 34 * k, !run, Math.floor(t * 12), 4); }
  if (R.mods.hawk) img("eagle.png", fx + Math.cos(t * 1.3) * 70 * k, flockY - rad - 70 * k + Math.sin(t * 2.1) * 10, 30 * k);
  // 마릿수 말풍선
  const by = flockY - rad * 0.7 - 34;
  ctx.fillStyle = R.n > 0 ? "#fff7e0" : "#ffd6cc"; ctx.strokeStyle = "#2a1a10"; ctx.lineWidth = 3;
  const bw = 20 + String(R.n).length * 14;
  ctx.beginPath(); ctx.roundRect?.(fx - bw / 2, by - 15, bw, 30, 9); ctx.fill(); ctx.stroke();
  text(String(R.n), fx, by + 1, 20, "#2a1a10", "#fff7e0");
  // 떠오르는 글자
  for (let i = floats.length - 1; i >= 0; i--) {
    const f = floats[i], age = (now - f.t0) / 1000;
    if (age > 1.1) { floats.splice(i, 1); continue; }
    ctx.save(); ctx.globalAlpha = Math.max(0, 1 - age / 1.1);
    text(f.text, f.x, f.y - age * 50, 24, f.tone === "good" ? "#d8ffbf" : f.tone === "gold" ? "#ffe066" : "#ffcfc4", f.tone === "bad" ? "#6e1a12" : "#203a10");
    ctx.restore();
  }
}
