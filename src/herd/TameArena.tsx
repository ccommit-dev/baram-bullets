/**
 * 길들이기 3차원 초원 평원 전투 씬 (2026-12-31)
 * - 목장(RanchPen)과 통일된 입체 초원 평원(하늘 · 설산 · 구릉 · 게르 · 바람에 흔들리는 풀밭 · 원근 전장)
 * - 우측 기마 주인공(+목양견) vs 좌측 야생 아기 동물 실시간 턴 연출(돌진 참격 · 수비 방패 · 먹이 투척 · 밧줄 포획 · 넉백/반동/카메라 흔들림)
 */
import { useEffect, useRef } from "react";
import { assetUrl } from "../asset";
import { skinPackDir } from "../skin/skinPack";
import type { TdEntry } from "../titans/topdown/sprites";
import horseSheetUrl from "../ui/malgai-horse-v2.png";
import type { TameState } from "./herdRules";
import * as H from "./herdRules";

export type TameFxEvent = {
  kind: "attack" | "guard" | "feed" | "catch-ok" | "catch-miss" | "leave" | "fled";
  key: number;
  dmgWild?: number;
  dmgMe?: number;
  loyalGain?: number;
};

type Props = {
  tame: TameState;
  wildStrip: TdEntry | null;
  helperStrip: TdEntry | null;
  fx: TameFxEvent | null;
};

const imgCache = new Map<string, HTMLImageElement>();
function loadImg(url: string | null | undefined): HTMLImageElement | null {
  if (!url) return null;
  let im = imgCache.get(url);
  if (!im) {
    im = new Image();
    im.decoding = "async";
    im.src = url;
    imgCache.set(url, im);
  }
  return im.complete && im.naturalWidth > 0 ? im : null;
}

export function TameArena({ tame, wildStrip, helperStrip, fx }: Props) {
  const cvRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef({ tame, wildStrip, helperStrip, fx, fxAt: 0 });
  const prevFxKey = useRef(0);

  useEffect(() => {
    const now = performance.now();
    if (fx && fx.key !== prevFxKey.current) {
      prevFxKey.current = fx.key;
      stateRef.current.fxAt = now;
    }
    stateRef.current.tame = tame;
    stateRef.current.wildStrip = wildStrip;
    stateRef.current.helperStrip = helperStrip;
    stateRef.current.fx = fx;
  }, [tame, wildStrip, helperStrip, fx]);

  useEffect(() => {
    const cv = cvRef.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    const t0 = performance.now();

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const { tame: st, wildStrip: wUrl, helperStrip: hUrl, fx: curFx, fxAt } = stateRef.current;
      const t = (now - t0) / 1000;
      const rect = cv.getBoundingClientRect();
      const W = Math.max(240, Math.round(rect.width || 320));
      const Hh = Math.max(180, Math.round(rect.height || 220));
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(Hh * dpr)) {
        cv.width = Math.round(W * dpr);
        cv.height = Math.round(Hh * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const fxAge = curFx ? Math.max(0, (now - fxAt) / 1000) : 99;
      const fxActive = !!curFx && fxAge < 0.9;
      const k = fxActive ? Math.min(1, fxAge / 0.85) : 0;

      // 타격 순간 카메라 흔들림
      let shakeX = 0, shakeY = 0;
      if (fxActive && curFx?.kind === "attack" && fxAge > 0.14 && fxAge < 0.42) {
        const amp = (1 - (fxAge - 0.14) / 0.28) * 6.5;
        shakeX = Math.sin(t * 95) * amp;
        shakeY = Math.cos(t * 82) * amp * 0.6;
      } else if (fxActive && curFx?.kind === "catch-ok" && fxAge > 0.25 && fxAge < 0.55) {
        const amp = (1 - (fxAge - 0.25) / 0.3) * 4;
        shakeX = Math.sin(t * 70) * amp;
      }

      ctx.save();
      ctx.translate(shakeX, shakeY);

      // 1. 입체 초원 하늘 (지평선 46%)
      const horizon = Hh * 0.44;
      const sky = ctx.createLinearGradient(0, 0, 0, horizon);
      sky.addColorStop(0, "#4ea3dc");
      sky.addColorStop(0.6, "#9ad4f5");
      sky.addColorStop(1, "#e7f5dc");
      ctx.fillStyle = sky;
      ctx.fillRect(-10, -10, W + 20, horizon + 18);

      // 따스한 초원 태양
      const sunGrad = ctx.createRadialGradient(W * 0.82, Hh * 0.16, 4, W * 0.82, Hh * 0.16, 48);
      sunGrad.addColorStop(0, "rgba(255, 250, 210, 0.95)");
      sunGrad.addColorStop(0.45, "rgba(255, 224, 130, 0.35)");
      sunGrad.addColorStop(1, "rgba(255, 224, 130, 0)");
      ctx.fillStyle = sunGrad;
      ctx.fillRect(W * 0.5, 0, W * 0.5, horizon);

      // 흐르는 구름
      ctx.fillStyle = "rgba(255, 255, 255, 0.78)";
      for (let i = 0; i < 4; i += 1) {
        const cx = ((i * 115 + t * (6 + i * 2)) % (W + 100)) - 50;
        const cy = 18 + (i % 2) * 20;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 28, 9, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + 16, cy - 3, 18, 8, 0, 0, Math.PI * 2);
        ctx.ellipse(cx - 14, cy + 1, 16, 7, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. 원경 설산 (알타이 산맥 실루엣)
      ctx.fillStyle = "#7da2c2";
      ctx.beginPath();
      ctx.moveTo(-10, horizon + 2);
      ctx.lineTo(W * 0.12, horizon - 32);
      ctx.lineTo(W * 0.28, horizon - 14);
      ctx.lineTo(W * 0.46, horizon - 42);
      ctx.lineTo(W * 0.64, horizon - 16);
      ctx.lineTo(W * 0.82, horizon - 34);
      ctx.lineTo(W + 10, horizon - 10);
      ctx.lineTo(W + 10, horizon + 4);
      ctx.closePath();
      ctx.fill();
      // 설산 만년설
      ctx.fillStyle = "rgba(244, 250, 255, 0.72)";
      ctx.beginPath();
      ctx.moveTo(W * 0.46, horizon - 42);
      ctx.lineTo(W * 0.41, horizon - 28);
      ctx.lineTo(W * 0.46, horizon - 31);
      ctx.lineTo(W * 0.51, horizon - 27);
      ctx.closePath();
      ctx.fill();

      // 3. 중경 구릉 & 멀리 보이는 몽골 게르
      ctx.fillStyle = "#6ca853";
      ctx.beginPath();
      ctx.moveTo(-10, horizon + 8);
      ctx.quadraticCurveTo(W * 0.25, horizon - 14, W * 0.52, horizon + 2);
      ctx.quadraticCurveTo(W * 0.78, horizon - 12, W + 10, horizon + 4);
      ctx.lineTo(W + 10, Hh);
      ctx.lineTo(-10, Hh);
      ctx.closePath();
      ctx.fill();

      // 작은 몽골 게르 (원근감)
      const gx = W * 0.52, gy = horizon - 1;
      ctx.fillStyle = "#f4ebd6";
      ctx.strokeStyle = "#5c4129";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(gx - 14, gy - 10, 28, 11, 2);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#e6d3ac";
      ctx.beginPath();
      ctx.moveTo(gx - 16, gy - 9);
      ctx.lineTo(gx, gy - 19);
      ctx.lineTo(gx + 16, gy - 9);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#993d20";
      ctx.fillRect(gx - 3, gy - 6, 6, 7);

      // 4. 3D 원근 초원 평원 바닥
      const ground = ctx.createLinearGradient(0, horizon, 0, Hh);
      ground.addColorStop(0, "#83bf54");
      ground.addColorStop(0.45, "#6aa844");
      ground.addColorStop(1, "#4e8332");
      ctx.fillStyle = ground;
      ctx.fillRect(-10, horizon, W + 20, Hh - horizon + 12);

      // 원근감 있는 초원 흙길 타원 (전투 무대)
      const stageGrad = ctx.createRadialGradient(W * 0.5, Hh * 0.74, 16, W * 0.5, Hh * 0.74, W * 0.48);
      stageGrad.addColorStop(0, "rgba(218, 188, 126, 0.78)");
      stageGrad.addColorStop(0.68, "rgba(182, 152, 92, 0.42)");
      stageGrad.addColorStop(1, "rgba(106, 168, 68, 0)");
      ctx.fillStyle = stageGrad;
      ctx.beginPath();
      ctx.ellipse(W * 0.5, Hh * 0.74, W * 0.46, Hh * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();

      // 바람에 흔들리는 초원 풀잎 (전경/중경)
      ctx.strokeStyle = "#3f7025";
      ctx.lineWidth = 1.6;
      ctx.lineCap = "round";
      for (let i = 0; i < 18; i += 1) {
        const bx = ((i * 53 + 17) % (W - 20)) + 10;
        const by = horizon + 14 + ((i * 37) % Math.max(20, Math.round(Hh - horizon - 22)));
        const sway = Math.sin(t * 2.8 + i * 0.9) * 3.5;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.quadraticCurveTo(bx + sway * 0.5, by - 5, bx + sway, by - 9);
        ctx.moveTo(bx + 3, by);
        ctx.quadraticCurveTo(bx + 3 + sway * 0.4, by - 4, bx + 5 + sway, by - 7);
        ctx.stroke();
      }

      // 5. 좌측 야생 아기 동물 (원근상 약간 뒤쪽 왼쪽)
      let wildX = W * 0.27;
      let wildY = Hh * 0.68;
      let wildScale = 1;
      let wildAlpha = 1;
      let wildFlash = false;
      if (st.over === "fled") {
        wildX -= Math.min(140, fxAge * 240);
        wildAlpha = Math.max(0, 1 - fxAge * 1.4);
      } else if (fxActive && curFx?.kind === "attack" && fxAge > 0.14 && fxAge < 0.48) {
        // 피격 반동/넉백!
        const hitK = (fxAge - 0.14) / 0.34;
        wildX -= Math.sin(hitK * Math.PI) * 22;
        wildY -= Math.sin(hitK * Math.PI) * 8;
        wildFlash = fxAge < 0.28;
      } else if (fxActive && curFx?.kind === "feed" && fxAge > 0.34) {
        wildY -= Math.abs(Math.sin((fxAge - 0.34) * 14)) * 12;
      } else if (st.over === "caught") {
        wildY -= Math.abs(Math.sin(t * 7)) * 7;
        wildScale = 1.06;
      }

      // 포획 기회(기운 30% 이하) 발밑 황금 포획 원
      const marked = H.captureMarked(st) && !st.over;
      if (marked) {
        ctx.save();
        ctx.strokeStyle = `rgba(255, 214, 72, ${0.65 + 0.3 * Math.sin(t * 8)})`;
        ctx.lineWidth = 3;
        ctx.setLineDash([7, 5]);
        ctx.lineDashOffset = -t * 32;
        ctx.beginPath();
        ctx.ellipse(wildX, wildY + 6, 36, 13, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 야생 동물 그림자
      ctx.save();
      ctx.globalAlpha = wildAlpha;
      ctx.fillStyle = "rgba(25, 36, 18, 0.36)";
      ctx.beginPath();
      ctx.ellipse(wildX, wildY + 6, 26, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      // 야생 동물 스프라이트
      const wildImg = loadImg(wUrl ? `${skinPackDir("retro")}${wUrl.file}` : null);
      const bob = Math.sin(t * 4.2) * 2.5;
      const wSize = 68 * wildScale;
      ctx.save();
      ctx.translate(wildX, wildY + bob);
      if (wildImg && wUrl) {
        const frames = Math.max(1, wUrl.n ?? 4);
        const fi = Math.floor(t * 4.5) % frames;
        const fw = wUrl.cw || wildImg.naturalWidth / frames;
        const fh = wUrl.ch || wildImg.naturalHeight;
        const aspect = fw / Math.max(1, fh);
        const dh = wSize, dw = dh * aspect;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(wildImg, fi * fw, 0, fw, fh, -dw / 2, -dh + 10, dw, dh);
        if (wildFlash) {
          ctx.globalCompositeOperation = "lighter";
          ctx.globalAlpha = 0.7;
          ctx.drawImage(wildImg, fi * fw, 0, fw, fh, -dw / 2, -dh + 10, dw, dh);
        }
      } else {
        ctx.fillStyle = "#8d7c6a";
        ctx.beginPath();
        ctx.arc(0, -24, 22, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      ctx.restore();

      // 6. 우측 기마 주인공 + 목양견 (원근상 전경 오른쪽)
      let heroX = W * 0.74;
      let heroY = Hh * 0.78;
      let swingFrame = 0;
      if (st.over === "left") {
        heroX += Math.min(140, fxAge * 240);
      } else if (fxActive && curFx?.kind === "attack") {
        // 돌진 후 베기 반동
        const dash = fxAge < 0.22 ? fxAge / 0.22 : Math.max(0, 1 - (fxAge - 0.22) / 0.32);
        heroX -= dash * (W * 0.32);
        heroY -= dash * 14;
        swingFrame = fxAge > 0.14 && fxAge < 0.38 ? 2 : 1;
      }

      // 주인공 그림자
      ctx.fillStyle = "rgba(25, 36, 18, 0.4)";
      ctx.beginPath();
      ctx.ellipse(heroX, heroY + 6, 30, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      // 주인공 기마 시트 (4x2 224x112, 좌향 반전)
      const riderImg = loadImg(horseSheetUrl);
      const rSize = 84;
      ctx.save();
      ctx.translate(heroX, heroY + Math.sin(t * 5.2) * 2);
      ctx.scale(-1, 1);
      if (riderImg) {
        const cw = riderImg.naturalWidth / 4;
        const ch = riderImg.naturalHeight / 2;
        const col = swingFrame || (Math.floor(t * 4) % 4);
        const row = swingFrame ? 1 : 0;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(riderImg, col * cw, row * ch, cw, ch, -rSize / 2, -rSize + 12, rSize, rSize);
      }
      ctx.restore();

      // 동행 목양견
      const helpImg = loadImg(hUrl ? `${skinPackDir("retro")}${hUrl.file}` : null);
      if (st.helper && helpImg && hUrl) {
        const hx = heroX + 34 - (fxActive && curFx?.kind === "attack" ? Math.sin(Math.min(1, fxAge / 0.45) * Math.PI) * 34 : 0);
        const hy = heroY + 8;
        ctx.fillStyle = "rgba(25, 36, 18, 0.32)";
        ctx.beginPath();
        ctx.ellipse(hx, hy + 4, 15, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        const frames = Math.max(1, hUrl.n ?? 4);
        const fi = Math.floor(t * 5) % frames;
        const fw = hUrl.cw || helpImg.naturalWidth / frames;
        const fh = hUrl.ch || helpImg.naturalHeight;
        const dh = 42, dw = dh * (fw / Math.max(1, fh));
        ctx.save();
        ctx.translate(hx, hy + Math.sin(t * 6.5) * 2);
        ctx.scale(-1, 1);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(helpImg, fi * fw, 0, fw, fh, -dw / 2, -dh + 4, dw, dh);
        ctx.restore();
      }

      // 7. 턴 연출 이펙트 (참격 · 수비 방패 · 먹이 포물선 · 밧줄 포획 · 뜬 숫자)
      if (fxActive && curFx) {
        if (curFx.kind === "attack" && fxAge > 0.14 && fxAge < 0.55) {
          const sk = (fxAge - 0.14) / 0.41;
          ctx.save();
          ctx.translate(wildX, wildY - 26);
          ctx.strokeStyle = "#fff5b8";
          ctx.shadowColor = "#f59e0b";
          ctx.shadowBlur = 14;
          ctx.lineWidth = (1 - sk) * 7 + 2;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.arc(0, 0, 32, -2.1 + sk * 0.5, 0.9 - sk * 0.3);
          ctx.stroke();
          ctx.restore();
          // 데미지 팝업
          if (curFx.dmgWild) {
            ctx.save();
            ctx.font = "900 18px Jua, sans-serif";
            ctx.textAlign = "center";
            ctx.lineWidth = 4;
            ctx.strokeStyle = "#2b1208";
            const ty = wildY - 58 - sk * 22;
            ctx.strokeText(`-${curFx.dmgWild}`, wildX, ty);
            ctx.fillStyle = "#fde047";
            ctx.fillText(`-${curFx.dmgWild}`, wildX, ty);
            ctx.restore();
          }
        }
        if (curFx.kind === "guard") {
          const gk = Math.sin(Math.min(1, fxAge / 0.7) * Math.PI);
          ctx.save();
          ctx.strokeStyle = `rgba(94, 234, 212, ${0.85 * gk})`;
          ctx.fillStyle = `rgba(56, 189, 248, ${0.22 * gk})`;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(heroX - 6, heroY - 26, 40, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
          ctx.font = "900 13px Jua, sans-serif";
          ctx.textAlign = "center";
          ctx.fillStyle = "#e0f2fe";
          ctx.fillText("🛡 수비 +10", heroX, heroY - 72 - k * 12);
          ctx.restore();
        }
        if (curFx.kind === "feed") {
          const fk = Math.min(1, fxAge / 0.45);
          if (fk < 1) {
            const px = heroX + (wildX - heroX) * fk;
            const py = heroY - 30 + (wildY - heroY) * fk - Math.sin(fk * Math.PI) * 58;
            ctx.font = "22px sans-serif";
            ctx.textAlign = "center";
            ctx.fillText("🍖", px, py);
          } else {
            ctx.save();
            ctx.font = "900 15px Jua, sans-serif";
            ctx.textAlign = "center";
            ctx.fillStyle = "#fb7185";
            ctx.strokeStyle = "#3b0a1a";
            ctx.lineWidth = 3;
            const ly = wildY - 58 - (fxAge - 0.45) * 32;
            const txt = `♥ 충성도 +${curFx.loyalGain ?? 20}`;
            ctx.strokeText(txt, wildX, ly);
            ctx.fillText(txt, wildX, ly);
            ctx.restore();
          }
        }
        if (curFx.kind === "catch-ok" || curFx.kind === "catch-miss") {
          const lk = Math.min(1, fxAge / 0.36);
          ctx.save();
          ctx.strokeStyle = "#d9a05b";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(heroX - 18, heroY - 34);
          const lx = heroX - 18 + (wildX - (heroX - 18)) * lk;
          const ly = heroY - 34 + (wildY - 22 - (heroY - 34)) * lk - Math.sin(lk * Math.PI) * 42;
          ctx.quadraticCurveTo((heroX + lx) * 0.5, Math.min(heroY, ly) - 36, lx, ly);
          ctx.stroke();
          // 회전 올가미 고리
          ctx.strokeStyle = curFx.kind === "catch-ok" ? "#fde047" : "#e6c18a";
          ctx.beginPath();
          ctx.ellipse(lx, ly, 24 * (1.2 - lk * 0.3), 10, t * 4, 0, Math.PI * 2);
          ctx.stroke();
          if (lk >= 1) {
            ctx.font = "900 16px Jua, sans-serif";
            ctx.textAlign = "center";
            ctx.lineWidth = 4;
            ctx.strokeStyle = "#2b1608";
            const msg = curFx.kind === "catch-ok" ? "★ 길들이기 성공!" : "💨 고삐 탈출!";
            ctx.strokeText(msg, wildX, wildY - 62);
            ctx.fillStyle = curFx.kind === "catch-ok" ? "#fde047" : "#fca5a5";
            ctx.fillText(msg, wildX, wildY - 62);
          }
          ctx.restore();
        }
        if ((curFx.dmgMe ?? 0) > 0 && fxAge > 0.36) {
          const mk = (fxAge - 0.36) / 0.5;
          ctx.save();
          ctx.font = "900 15px Jua, sans-serif";
          ctx.textAlign = "center";
          ctx.lineWidth = 3.5;
          ctx.strokeStyle = "#3b0a0a";
          ctx.strokeText(`-${curFx.dmgMe}`, heroX, heroY - 76 - mk * 18);
          ctx.fillStyle = "#fb7185";
          ctx.fillText(`-${curFx.dmgMe}`, heroX, heroY - 76 - mk * 18);
          ctx.restore();
        }
      }

      ctx.restore();
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  const marked = H.captureMarked(tame) && !tame.over;

  return (
    <div className={`tame-arena-3d${marked ? " is-marked" : ""}`}>
      <canvas ref={cvRef} className="tame-arena-canvas" aria-label="3차원 초원 길들이기 전장" />
      <div className="tame-arena-hud">
        <div className="tame-wild-pill">
          <strong>{tame.name}</strong>
          <div className="tame-hp-track" title={`포획 가능 기준: 기운 ${H.CAPTURE_MARK_HP}% 이하`}>
            <em style={{ width: `${tame.hp}%` }} className={marked ? "is-ready" : ""} />
            <i className="tame-hp-mark" style={{ left: `${H.CAPTURE_MARK_HP}%` }} aria-hidden="true" />
            <span>기운 {tame.hp}%</span>
          </div>
          <div className="tame-loyal-row">
            <span>충성도</span>
            <span className="herd-hearts" aria-label={`충성도 ${tame.loyalty}`}>
              {[0, 1, 2, 3, 4].map((i) => (
                <i key={i} className={tame.loyalty >= (i + 1) * 20 ? "on" : tame.loyalty > i * 20 ? "half" : ""} aria-hidden="true" />
              ))}
              <b>{tame.loyalty}</b>
            </span>
          </div>
        </div>
        {marked && <span className="tame-capture-badge">🪢 포획 가능!</span>}
      </div>
      {/* 포획 성공 시 배너용 이미지 미리 로드 힌트 */}
      <img src={assetUrl("ui/herd/sheep-back.png")} alt="" aria-hidden="true" style={{ display: "none" }} />
    </div>
  );
}
