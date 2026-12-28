import { useEffect, useRef } from "react";
import { assetUrl } from "../asset";

/**
 * 뽑기 빛·폭죽 (2026-10-16, 사용자: "가챠 이펙트 원복하고 원래 내용에 조금 더 화려하게 — 폭죽이라던지 조명 연산 이펙트").
 * 원래 마법진·빛줄기(App.css .gacha-summon-circle · .gacha-burst · .gacha-rays) 뒤에 캔버스 한 장을 덧댄다.
 * 가산 합성('lighter') — 빛이 겹칠수록 밝아지고, 터질 때마다 그 둘레를 밝히는 "조명"(큰 방사형 빛)이 퍼졌다 사라진다.
 *   summon : 테두리에서 빛 알갱이가 소용돌이치며 가운데로 모이고, 가운데 빛이 맥박치다 끝에 번쩍
 *   reveal : 번쩍(화면 꽃빛) → 충격파 고리 → 폭죽(아래에서 쏘아 올려 터지고 · 중력 · 꼬리 · 반짝임). SSR 은 금빛 버들 폭죽·무지개
 * 등급색 R 하늘 · SR 보라·분홍 · SSR 금+무지개, 폭죽 수 R 3 · SR 6 · SSR 11. 정해진 시간 뒤 멈춘다(배터리). 움직임 줄이기면 빛 한 번만.
 */
// 6등급 (2026-10-27, "레벨에 따라 리소스 · 스킬 애니메이션도 현질 유도하게 화려하게") — 신화 진홍+금 · 초월 무지개+청록, 폭죽 16 · 22
type Tier = "N" | "R" | "SR" | "SSR" | "SSSR" | "UR" | "UUR" | "LR";
const PALETTE: Record<Tier, string[]> = {
  N: ["#e2e8f0", "#cbd5e1", "#f8fafc"],
  R: ["#7dd3fc", "#38bdf8", "#e0f2fe", "#a5f3fc"],
  SR: ["#c084fc", "#f0abfc", "#a78bfa", "#fbcfe8", "#e9d5ff"],
  SSR: ["#fde047", "#facc15", "#fb923c", "#f472b6", "#60a5fa", "#4ade80", "#fff7ae"],
  SSSR: ["#fb7185", "#f97316", "#fde047", "#f59e0b", "#fff1f2", "#fed7aa"],
  UR: ["#fb7185", "#f43f5e", "#fde047", "#fbbf24", "#fff1f2", "#fecdd3"],
  UUR: ["#fde047", "#5eead4", "#f0abfc", "#38bdf8", "#fb7185", "#ffffff", "#4ade80"],
  LR: ["#5eead4", "#22d3ee", "#a78bfa", "#f0abfc", "#fde047", "#4ade80", "#ffffff", "#60a5fa", "#fb7185"],
};
const CORE: Record<Tier, string> = { N: "#94a3b8", R: "#38bdf8", SR: "#a855f7", SSR: "#fbbf24", SSSR: "#f97316", UR: "#f43f5e", UUR: "#fde047", LR: "#2dd4bf" };
const ROCKETS: Record<Tier, number> = { N: 2, R: 3, SR: 6, SSR: 11, SSSR: 15, UR: 16, UUR: 24, LR: 22 };
// 초원풍 (2026-12-21 사용자: "뽑기 이펙트도 다시 그려줘 초원 몽고풍에서 멋있게") — 하늘빛 하닥(비단 띠) · 흰 비단 · 금실.
// 소환: 빛 알갱이 절반이 하닥 띠가 되어 소용돌이친다. 공개: 하늘(텡그리) 햇살이 천천히 돌고 하닥 띠가 바람에 흔들리며 내려온다.
const KHADAG = ["#8ecdf5", "#bfe3fa", "#ffffff", "#f5d77a", "#6fb8ec"];
const RIBBONS: Record<Tier, number> = { N: 6, R: 10, SR: 16, SSR: 24, SSSR: 28, UR: 30, UUR: 38, LR: 36 };

type Spark = { x: number; y: number; vx: number; vy: number; life: number; max: number; c: string; s: number; drag: number; g: number; tw: number; px: number; py: number };
type Rocket = { x: number; y: number; vx: number; vy: number; ty: number; c: string; at: number; big: boolean; willow: boolean };
type Light = { x: number; y: number; r: number; life: number; max: number; c: string; a: number };
type Ring = { x: number; y: number; life: number; max: number; c: string; r: number };
type Ribbon = { x: number; y: number; vy: number; ph: number; f: number; amp: number; len: number; w: number; c: string };

const hexA = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${Math.max(0, Math.min(1, a)).toFixed(3)})`;
};

export function GachaFx({ tier, phase }: { tier: Tier; phase: "summon" | "reveal" }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let W = 0, H = 0;
    const fit = () => { const r = cv.getBoundingClientRect(); W = r.width; H = r.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    fit();
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const pal = PALETTE[tier], core = CORE[tier];
    const pick = () => pal[(Math.random() * pal.length) | 0];
    const sparks: Spark[] = [], rockets: Rocket[] = [], lights: Light[] = [], rings: Ring[] = [];
    const cx = () => W / 2, cy = () => H * (phase === "summon" ? 0.5 : 0.42);
    const top = tier === "SSR" || tier === "UR" || tier === "LR";
    const END = reduce ? 0.6 : phase === "summon" ? 1.35 : tier === "LR" ? 8 : tier === "UR" ? 7 : top ? 6 : 4.5;

    // 소환: 빛 알갱이 — 각도·반지름·각속도
    const motes = phase === "summon" ? Array.from({ length: tier === "LR" ? 200 : tier === "UR" ? 160 : tier === "SSR" ? 120 : tier === "SR" ? 90 : 64 }, () => ({ a: Math.random() * Math.PI * 2, r0: 0.45 + Math.random() * 0.35, w: 1.6 + Math.random() * 1.8, c: pick(), s: 1.2 + Math.random() * 2.2, d: Math.random() * 0.35, rib: Math.random() < 0.45, k: KHADAG[(Math.random() * KHADAG.length) | 0] })) : [];
    const ribbons: Ribbon[] = [];

    const burst = (x: number, y: number, c: string, big: boolean, willow: boolean) => {
      const n = (big ? 110 : 70) + ((Math.random() * 20) | 0);
      const sp = (big ? 260 : 190) * (0.85 + Math.random() * 0.3);
      for (let k = 0; k < n; k += 1) {
        const a = (k / n) * Math.PI * 2 + Math.random() * 0.12;
        const v = sp * (0.35 + Math.random() * 0.65);
        const col = Math.random() < 0.7 ? c : pick();
        sparks.push({ x, y, px: x, py: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: willow ? 1.9 + Math.random() * 0.6 : 0.9 + Math.random() * 0.6, c: willow ? "#fde68a" : col, s: willow ? 1.6 : 1.4 + Math.random() * 1.4, drag: willow ? 1.6 : 2.4, g: willow ? 150 : 95, tw: Math.random() < (top ? 0.45 : 0.25) ? 8 + Math.random() * 10 : 0 });
      }
      lights.push({ x, y, r: Math.min(W, H) * (big ? 0.85 : 0.6), life: 0, max: 0.75, c, a: big ? 0.5 : 0.36 });
      rings.push({ x, y, life: 0, max: 0.45, c, r: big ? 120 : 80 });
    };

    if (phase === "reveal") {
      // 번쩍 + 충격파 + 화면 꽃빛
      lights.push({ x: cx(), y: cy(), r: Math.max(W, H) * 1.1, life: 0, max: 0.55, c: "#ffffff", a: 0.85 });
      lights.push({ x: cx(), y: cy(), r: Math.max(W, H) * 0.9, life: 0, max: 1.1, c: core, a: 0.55 });
      rings.push({ x: cx(), y: cy(), life: 0, max: 0.7, c: core, r: Math.max(W, H) * 0.7 });
      if (!reduce) {
        for (let k = 0; k < RIBBONS[tier]; k += 1) ribbons.push({ x: W * (0.05 + Math.random() * 0.9), y: -20 - Math.random() * H * 0.8, vy: 70 + Math.random() * 70, ph: Math.random() * 6.3, f: 2 + Math.random() * 2.5, amp: 8 + Math.random() * 16, len: 30 + Math.random() * 34, w: 4 + Math.random() * 3, c: Math.random() < 0.6 ? KHADAG[(Math.random() * KHADAG.length) | 0] : pick() });
        const n = ROCKETS[tier];
        for (let k = 0; k < n; k += 1) {
          const x = W * (0.12 + ((k * 0.618) % 1) * 0.76);
          rockets.push({ x, y: H + 10, vx: (Math.random() - 0.5) * 40, vy: -(H * 0.95 + Math.random() * H * 0.25), ty: H * (0.1 + Math.random() * 0.32), c: pick(), at: 0.12 + k * (tier === "LR" ? 0.28 : tier === "UR" ? 0.34 : top ? 0.42 : 0.5) + Math.random() * 0.15, big: top ? k % 2 === 0 : k % 3 === 0, willow: top && k % 4 === 1 });
        }
      }
    }

    let t = 0, last = performance.now(), raf = 0, flashed = false;
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
      ctx.globalCompositeOperation = "source-over";
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = "lighter";

      if (phase === "summon") {
        const k = Math.min(1, t / 1.15), ease = k * k * (3 - 2 * k);
        // 가운데 빛 — 모일수록 커지고 맥박친다
        const pulse = 0.75 + 0.25 * Math.sin(t * 18);
        const cr = Math.min(W, H) * (0.08 + 0.22 * ease) * pulse;
        const g = ctx.createRadialGradient(cx(), cy(), 0, cx(), cy(), cr * 2.4);
        g.addColorStop(0, hexA("#ffffff", 0.75 * ease + 0.15)); g.addColorStop(0.25, hexA(core, 0.55 * ease + 0.1)); g.addColorStop(1, hexA(core, 0));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx(), cy(), cr * 2.4, 0, Math.PI * 2); ctx.fill();
        // 소용돌이 알갱이 + 꼬리
        for (const m of motes) {
          const mk = Math.max(0, Math.min(1, (t - m.d) / (1.15 - m.d)));
          const r = Math.min(W, H) * m.r0 * (1 - mk * mk);
          const a = m.a + m.w * t * (1 + mk * 2);
          const x = cx() + Math.cos(a) * r, y = cy() + Math.sin(a) * r * 0.82;
          const ta = a - 0.25, tr = r * 1.06;
          if (m.rib) {
            // 하닥 띠 — 지나온 길을 따라 휘는 넓은 비단 띠(가운데가 바깥으로 부푼다)
            const ra = a - 0.7, ma = a - 0.35, mr = r * 1.12;
            ctx.strokeStyle = hexA(m.k, 0.55 * (1 - mk * 0.4)); ctx.lineWidth = m.s * 1.9; ctx.lineCap = "round"; ctx.beginPath();
            ctx.moveTo(cx() + Math.cos(ra) * r, cy() + Math.sin(ra) * r * 0.82);
            ctx.quadraticCurveTo(cx() + Math.cos(ma) * mr, cy() + Math.sin(ma) * mr * 0.82, x, y); ctx.stroke();
            continue;
          }
          ctx.strokeStyle = hexA(m.c, 0.35 * (1 - mk * 0.5)); ctx.lineWidth = m.s * 0.8; ctx.beginPath(); ctx.moveTo(cx() + Math.cos(ta) * tr, cy() + Math.sin(ta) * tr * 0.82); ctx.lineTo(x, y); ctx.stroke();
          ctx.fillStyle = hexA(m.c, 0.9); ctx.beginPath(); ctx.arc(x, y, m.s, 0, Math.PI * 2); ctx.fill();
        }
        if (t > 1.1 && !flashed) { flashed = true; lights.push({ x: cx(), y: cy(), r: Math.max(W, H), life: 0, max: 0.3, c: "#ffffff", a: 0.7 }); }
      }

      // 폭죽 로켓
      for (const r of rockets) {
        if (t < r.at || r.y <= r.ty) continue;
        // 결과 화면에선 올라가는 꼬리 선 없이 그 높이에서 바로 터진다 — 카드 뒤로 가는 가는 선이 깨진 화면처럼 보였다(2026-10-23 아이폰 캡처)
        if (phase === "reveal") { burst(r.x, r.ty, r.c, r.big, r.willow); r.y = r.ty - 1; continue; }
        const pY = r.y, pX = r.x;
        r.x += r.vx * dt; r.y += r.vy * dt; r.vy *= 0.985;
        ctx.strokeStyle = hexA(r.c, 0.8); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(pX, pY + 16); ctx.lineTo(r.x, r.y); ctx.stroke();
        ctx.fillStyle = hexA("#ffffff", 0.95); ctx.beginPath(); ctx.arc(r.x, r.y, 2.2, 0, Math.PI * 2); ctx.fill();
        // 느려져 멈춘 로켓은 그 자리에서 터뜨리고 끝낸다 — 목표 높이에 못 닿으면 같은 자리에 꼬리 선이 계속 남았다(2026-10-23 아이폰 캡처)
        if (r.y <= r.ty || r.vy > -60) { burst(r.x, r.y, r.c, r.big, r.willow); r.y = r.ty - 1; }
      }
      // 조명 — 터진 자리 둘레를 밝혔다 사라지는 큰 방사형 빛
      for (let i = lights.length - 1; i >= 0; i -= 1) {
        const L = lights[i]; L.life += dt; const k = L.life / L.max;
        if (k >= 1) { lights.splice(i, 1); continue; }
        const a = L.a * (1 - k) * (1 - k);
        const g = ctx.createRadialGradient(L.x, L.y, 0, L.x, L.y, L.r * (0.6 + 0.4 * k));
        g.addColorStop(0, hexA(L.c, a)); g.addColorStop(0.35, hexA(L.c, a * 0.45)); g.addColorStop(1, hexA(L.c, 0));
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      }
      // 충격파 고리
      for (let i = rings.length - 1; i >= 0; i -= 1) {
        const R = rings[i]; R.life += dt; const k = R.life / R.max;
        if (k >= 1) { rings.splice(i, 1); continue; }
        ctx.strokeStyle = hexA(R.c, 0.7 * (1 - k)); ctx.lineWidth = 6 * (1 - k) + 1;
        ctx.beginPath(); ctx.arc(R.x, R.y, R.r * (0.15 + 0.85 * Math.sqrt(k)), 0, Math.PI * 2); ctx.stroke();
      }
      // 하늘 햇살 — 공개 첫 2.6초, 가운데에서 천천히 도는 금빛 살
      if (phase === "reveal" && t < 2.6 && !reduce) {
        const k = t / 2.6, a0 = t * 0.35, n = 16, R = Math.max(W, H) * 0.75, al = 0.2 * (1 - k) * Math.min(1, t * 4);
        for (let i = 0; i < n; i += 1) {
          const a = a0 + (i / n) * Math.PI * 2;
          ctx.fillStyle = hexA(i % 2 ? "#fde68a" : core, al); ctx.beginPath(); ctx.moveTo(cx(), cy()); ctx.arc(cx(), cy(), R, a - 0.07, a + 0.07); ctx.closePath(); ctx.fill();
        }
      }
      // 하닥 띠 — 바람에 흔들리며 내려온다. 끝나기 1.2초 전부터 옅어진다
      for (let i = ribbons.length - 1; i >= 0; i -= 1) {
        const b = ribbons[i]; b.y += b.vy * dt; b.ph += b.f * dt;
        if (b.y - b.len > H + 20 || t > END) { ribbons.splice(i, 1); continue; }
        if (b.y < -b.len) continue;
        ctx.strokeStyle = hexA(b.c, 0.8 * Math.min(1, (END - t) / 1.2)); ctx.lineWidth = b.w; ctx.lineCap = "round"; ctx.beginPath();
        for (let q = 0; q <= 6; q += 1) { const yy = b.y - (q / 6) * b.len, xx = b.x + Math.sin(b.ph + q * 0.9) * b.amp * (0.4 + q / 10); if (q === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy); }
        ctx.stroke();
      }
      // 불꽃 알갱이 — 공기 저항 · 중력 · 꼬리 · 반짝임
      for (let i = sparks.length - 1; i >= 0; i -= 1) {
        const s = sparks[i]; s.life += dt; const k = s.life / s.max;
        if (k >= 1) { sparks.splice(i, 1); continue; }
        s.px = s.x; s.py = s.y;
        const d = Math.exp(-s.drag * dt); s.vx *= d; s.vy = s.vy * d + s.g * dt;
        s.x += s.vx * dt; s.y += s.vy * dt;
        const tw = s.tw ? 0.45 + 0.55 * Math.abs(Math.sin(s.life * s.tw)) : 1;
        const a = (1 - k) * tw;
        ctx.strokeStyle = hexA(s.c, 0.55 * a); ctx.lineWidth = s.s; ctx.beginPath(); ctx.moveTo(s.px - s.vx * dt * 2, s.py - s.vy * dt * 2); ctx.lineTo(s.x, s.y); ctx.stroke();
        ctx.fillStyle = hexA(s.c, 0.22 * a); ctx.beginPath(); ctx.arc(s.x, s.y, s.s * 3.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = hexA("#ffffff", 0.85 * a); ctx.beginPath(); ctx.arc(s.x, s.y, s.s * 0.7, 0, Math.PI * 2); ctx.fill();
      }
      if (t < END || sparks.length || lights.length || ribbons.length) raf = requestAnimationFrame(frame);
      else { ctx.globalCompositeOperation = "source-over"; ctx.clearRect(0, 0, W, H); }
    };
    raf = requestAnimationFrame(frame);
    window.addEventListener("resize", fit);
    // 정리할 때 판도 지운다 — 멈춘 마지막 칸(날던 로켓 꼬리)이 결과 화면에 계속 남았다(2026-10-23 아이폰 캡처)
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", fit); ctx.globalCompositeOperation = "source-over"; ctx.clearRect(0, 0, cv.width, cv.height); };
  }, [tier, phase]);
  return <canvas ref={ref} className={`gacha-fx gacha-fx-${phase} tier-${tier.toLowerCase()}`} aria-hidden="true" />;
}

/** 소환진 가운데 문양(2026-12-21 사용자: "뽑기 이펙트 초원 몽고풍에서 멋있게") — 게르 천창(토오노) 바퀴 · 구름 무늬 금테 · 하닥 띠. 예전 별 꼴 선(svg)을 대신한다.
 *  원본 = 나노바나나 3(nb-soft-icons.mjs summon 시트 → public/ui/gacha/steppe-sigil.webp). 등급 색은 둘레 빛(--tier)으로 낸다 */
export function SteppeSigil() {
  return <img className="steppe-sigil" src={assetUrl("ui/gacha/steppe-sigil.webp")} alt="" aria-hidden="true" draggable={false} />;
}
