/**
 * 양 우리 · 생동감 있는 초원 들판 60fps 픽셀 캔버스 (2026-12-31)
 * - 진짜 초원 들판(알타이 산맥 · 게르 · 흔들리는 풀숲 · 야생화 · 나무 울타리 · 건초통)
 * - 양 떼가 풀숲으로 걸어가 고개를 숙여 풀을 뜯어먹는 애니메이션(풀잎 튐 · 씹기 동작 · 털갈이 보송보송)
 * - 목동이 막대기(우르가)를 흔들고 채찍질(휘익— 탁! 궤적)을 하며 양 떼를 좌우로 몰고 다님
 * - 장착 펫(목양견)과 탈것이 함께 뛰어다니고, 터치로 쓰다듬기 · 오물 치우기 · 채찍 몰이 가능
 */
import { useEffect, useRef } from "react";
import { assetUrl } from "../asset";
import type { RanchPoop } from "./ranchCare";

type PastureAction = { kind: "feed" | "shear" | "clean" | "pet"; seq: number } | null;

type SheepEnt = {
  id: number;
  x: number;
  y: number;
  tx: number;
  ty: number;
  face: 1 | -1;
  state: "walk" | "graze" | "happy" | "herd";
  timer: number;
  ph: number;
  hop: number;
};

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  kind: "grass" | "heart" | "wool" | "spark" | "dust" | "hay";
  color: string;
};

const imgCache = new Map<string, HTMLImageElement>();
function loadImg(src: string): HTMLImageElement {
  let im = imgCache.get(src);
  if (!im) {
    im = new Image();
    im.src = src;
    imgCache.set(src, im);
  }
  return im;
}

export function PenPastureCanvas(props: {
  sheepCount: number;
  shearReady: boolean;
  poops: RanchPoop[];
  petName: string;
  mountName: string;
  action: PastureAction;
  onCleanPoop: (id: number) => void;
  onPetTap: (label: string, xPct: number, yPct: number) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const propsRef = useRef(props);
  propsRef.current = props;

  // 시뮬레이션 상태 (React 리렌더 없이 60fps 유지)
  const simRef = useRef<{
    sheep: SheepEnt[];
    shepherd: { x: number; y: number; tx: number; ty: number; face: 1 | -1; whipT: number; whipDir: 1 | -1; stickPh: number; wait: number };
    dog: { x: number; y: number; tx: number; ty: number; face: 1 | -1; ph: number; barkT: number };
    mount: { x: number; y: number; tx: number; ty: number; face: 1 | -1; grazeT: number; ph: number };
    hayPile: { x: number; y: number; until: number } | null;
    parts: Particle[];
    lastActionSeq: number;
    tufts: { x: number; y: number; kind: number; phase: number }[];
  } | null>(null);

  if (!simRef.current) {
    const tufts = Array.from({ length: 28 }, (_, i) => ({
      x: 0.06 + (((i * 37) % 89) / 100),
      y: 0.34 + (((i * 53) % 58) / 100),
      kind: i % 4,
      phase: i * 0.9,
    }));
    const sheep: SheepEnt[] = Array.from({ length: Math.max(3, Math.min(7, props.sheepCount)) }, (_, i) => {
      const x = 0.2 + (i % 4) * 0.2 + (Math.random() - 0.5) * 0.08;
      const y = 0.44 + Math.floor(i / 4) * 0.22 + (Math.random() - 0.5) * 0.08;
      return { id: i, x, y, tx: x, ty: y, face: i % 2 === 0 ? 1 : -1, state: i % 2 === 0 ? "graze" : "walk", timer: 1.5 + Math.random() * 2.5, ph: i * 1.3, hop: 0 };
    });
    simRef.current = {
      sheep,
      shepherd: { x: 0.52, y: 0.66, tx: 0.64, ty: 0.64, face: 1, whipT: 0, whipDir: 1, stickPh: 0, wait: 1.2 },
      dog: { x: 0.28, y: 0.72, tx: 0.38, ty: 0.68, face: 1, ph: 0, barkT: 0 },
      mount: { x: 0.78, y: 0.48, tx: 0.72, ty: 0.52, face: -1, grazeT: 2.0, ph: 0 },
      hayPile: null,
      parts: [],
      lastActionSeq: 0,
      tufts,
    };
  }

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const dogIm = loadImg(assetUrl("ui/herd/dog-run.png"));
    const mountIm = loadImg(assetUrl("ui/buttons/nav-pet-horse.png"));

    let raf = 0;
    let prev = performance.now();

    const addPart = (p: Particle) => {
      const S = simRef.current;
      if (!S || S.parts.length > 65) return;
      S.parts.push(p);
    };

    const drawPixelSheep = (g: CanvasRenderingContext2D, x: number, y: number, sh: SheepEnt, fluffy: boolean, t: number) => {
      const grazing = sh.state === "graze";
      const walking = sh.state === "walk" || sh.state === "herd";
      const bounce = sh.hop > 0 ? -Math.sin(sh.hop * Math.PI) * 14 : walking ? -Math.abs(Math.sin(sh.ph * 8)) * 2.5 : 0;
      const chew = grazing ? Math.sin(t * 11 + sh.id * 2) : 0;

      g.save();
      g.translate(Math.round(x), Math.round(y));
      // 부드러운 풀밭 그림자
      g.fillStyle = "rgba(18, 42, 12, 0.28)";
      g.beginPath();
      g.ellipse(0, 3, 15, 5, 0, 0, Math.PI * 2);
      g.fill();

      g.translate(0, Math.round(bounce));
      g.scale(sh.face, 1);

      // 다리 4개 (걸을 때 교차 움직임)
      const legSwing = walking ? Math.sin(sh.ph * 9) * 3 : 0;
      g.fillStyle = "#3a2418";
      g.fillRect(-9 + legSwing, -5, 3, 8);
      g.fillRect(-4 - legSwing, -5, 3, 8);
      g.fillRect(4 + legSwing, -5, 3, 8);
      g.fillRect(8 - legSwing, -5, 3, 8);

      // 꼬리 (보송보송)
      g.fillStyle = "#2b1a10";
      g.beginPath(); g.arc(-13, -10, 4.2, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#f5efe0";
      g.beginPath(); g.arc(-13, -10, 3, 0, Math.PI * 2); g.fill();

      // 몸통 양털 구름 (털갈이 준비 시 더 풍성하고 반짝임!)
      const rScale = fluffy ? 1.12 : 1.0;
      g.fillStyle = "#2b1a10";
      g.beginPath();
      g.ellipse(0, -11, 13.5 * rScale, 9.5 * rScale, 0, 0, Math.PI * 2);
      g.fill();

      const woolColor = fluffy ? "#fffcf0" : "#f3ebd6";
      const woolShade = fluffy ? "#e9dec0" : "#d8ccb0";
      g.fillStyle = woolShade;
      g.beginPath(); g.ellipse(0, -10, 12 * rScale, 8 * rScale, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = woolColor;
      for (const [ox, oy, rr] of [[-7, -12, 5.2], [0, -14, 5.8], [7, -12, 5.2], [-3, -9, 5], [4, -9, 5]] as const) {
        g.beginPath(); g.arc(ox * rScale, oy, rr * rScale, 0, Math.PI * 2); g.fill();
      }
      if (fluffy && Math.sin(t * 5 + sh.id) > 0.35) {
        g.fillStyle = "#fde047";
        g.fillRect(-2, -22, 3, 3);
        g.fillRect(6, -18, 2, 2);
      }

      // 머리 — 풀을 뜯어먹을 땐 고개를 아래로 푹 숙이고 우물우물!
      const hx = grazing ? 14 : 12;
      const hy = grazing ? -3 + chew * 1.8 : -14 + Math.sin(t * 3 + sh.id) * 0.6;
      g.save();
      g.translate(hx, hy);
      if (grazing) g.rotate(0.55 + chew * 0.08);
      // 귀
      g.fillStyle = "#3a2418";
      g.fillRect(-5, -3, 4, 3);
      // 얼굴
      g.fillStyle = "#2b1a10";
      g.beginPath(); g.ellipse(0, 0, 6.2, 5.2, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#5c4333";
      g.beginPath(); g.ellipse(0.5, 0.2, 5, 4, 0, 0, Math.PI * 2); g.fill();
      // 정수리 털
      g.fillStyle = woolColor;
      g.beginPath(); g.arc(-1, -4, 3.6, 0, Math.PI * 2); g.fill();
      // 눈
      g.fillStyle = "#ffffff";
      g.fillRect(1.5, -1.5, 2, 2);
      g.fillStyle = "#18100c";
      g.fillRect(2.3, -1.2, 1.2, 1.2);
      // 풀 뜯을 때 입에 문 풀잎!
      if (grazing) {
        g.fillStyle = "#4ade80";
        g.fillRect(4, 2, 4, 1.5);
        g.fillRect(5, 3, 3, 1.5);
      }
      g.restore();
      g.restore();
    };

    const drawShepherd = (g: CanvasRenderingContext2D, x: number, y: number, sh: NonNullable<typeof simRef.current>["shepherd"], t: number) => {
      const moving = Math.hypot(sh.tx - sh.x, sh.ty - sh.y) > 0.015;
      const walkBob = moving ? -Math.abs(Math.sin(sh.stickPh * 7)) * 3 : Math.sin(t * 2.6) * 0.8;
      const whipping = sh.whipT > 0;

      g.save();
      g.translate(Math.round(x), Math.round(y));
      // 그림자
      g.fillStyle = "rgba(18, 36, 12, 0.3)";
      g.beginPath(); g.ellipse(0, 4, 14, 5, 0, 0, Math.PI * 2); g.fill();

      g.translate(0, Math.round(walkBob));
      g.scale(sh.face, 1);

      // 부츠 & 다리
      const step = moving ? Math.sin(sh.stickPh * 7) * 4 : 0;
      g.fillStyle = "#2b1a10";
      g.fillRect(-5 + step, -7, 4, 9);
      g.fillRect(2 - step, -7, 4, 9);

      // 붉은 몽골 망토 (바람에 나부낌)
      const capeSway = Math.sin(t * 6) * 2.5;
      g.fillStyle = "#7f1d1d";
      g.beginPath();
      g.moveTo(-4, -22);
      g.lineTo(-14 - capeSway, -6);
      g.lineTo(-4, -7);
      g.closePath();
      g.fill();
      g.fillStyle = "#b91c1c";
      g.beginPath();
      g.moveTo(-3, -21);
      g.lineTo(-11 - capeSway, -8);
      g.lineTo(-3, -9);
      g.closePath();
      g.fill();

      // 몽골 델(갑옷 코트) + 금 허리띠
      g.fillStyle = "#2b1a10";
      g.fillRect(-7, -23, 14, 17);
      g.fillStyle = "#8a5a32";
      g.fillRect(-6, -22, 12, 15);
      g.fillStyle = "#e2b23c";
      g.fillRect(-6, -13, 12, 2.5);

      // 머리 + 갈색 삐죽 머리 + 붉은 머리띠
      g.fillStyle = "#2b1a10";
      g.beginPath(); g.arc(0, -29, 7.2, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#f4c79c";
      g.beginPath(); g.arc(1, -28.5, 5.4, 0, Math.PI * 2); g.fill();
      // 머리카락
      g.fillStyle = "#6e3818";
      g.beginPath(); g.arc(-0.5, -31.5, 6.2, Math.PI, Math.PI * 2); g.fill();
      g.fillRect(-6.5, -32, 4, 6);
      // 붉은 머리띠 + 흩날리는 리본
      g.fillStyle = "#dc2626";
      g.fillRect(-6, -32.5, 12, 2.5);
      g.fillRect(-10 - capeSway * 0.5, -31.5, 5, 2);
      // 눈
      g.fillStyle = "#18100c";
      g.fillRect(2.5, -29, 1.8, 2);

      // 목동의 나무 막대기(우르가 지팡이) — 평소엔 양 떼 쪽으로 흔들고, 채찍질 시 크게 휘두름!
      const armAng = whipping ? -0.9 + (1 - sh.whipT / 0.55) * 1.9 : -0.2 + Math.sin(t * 4.2) * 0.28;
      g.save();
      g.translate(4, -18);
      g.rotate(armAng);
      // 나무 막대기
      g.strokeStyle = "#5c3416";
      g.lineWidth = 3;
      g.beginPath(); g.moveTo(0, 6); g.lineTo(14, -14); g.stroke();
      g.strokeStyle = "#a66c38";
      g.lineWidth = 1.4;
      g.beginPath(); g.moveTo(0, 6); g.lineTo(14, -14); g.stroke();
      // 막대기 끝 고리(우르가)
      g.strokeStyle = "#fde68a";
      g.lineWidth = 1.5;
      g.beginPath(); g.arc(15, -16, 3.2, 0, Math.PI * 2); g.stroke();

      // 채찍질 궤적 (휘익— 탁! 곡선 가죽 채찍 + 번쩍임!)
      if (whipping) {
        const p = 1 - sh.whipT / 0.55;
        g.strokeStyle = "#f59e0b";
        g.lineWidth = 2.2;
        g.beginPath();
        g.moveTo(14, -14);
        g.quadraticCurveTo(28, -22 + p * 26, 36 + p * 10, -4 + Math.sin(p * Math.PI * 2) * 12);
        g.stroke();
        if (p > 0.45 && p < 0.85) {
          g.fillStyle = "#fef08a";
          g.beginPath(); g.arc(40, -2, 5.5, 0, Math.PI * 2); g.fill();
          g.fillStyle = "#ffffff";
          g.beginPath(); g.arc(40, -2, 2.5, 0, Math.PI * 2); g.fill();
        }
      }
      g.restore();
      g.restore();
    };

    const drawPixelDung = (g: CanvasRenderingContext2D, x: number, y: number, t: number) => {
      g.save();
      g.translate(Math.round(x), Math.round(y));
      g.fillStyle = "rgba(20, 35, 10, 0.25)";
      g.beginPath(); g.ellipse(0, 4, 10, 3.5, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#2b190d";
      g.beginPath(); g.ellipse(0, 1, 8.5, 4.5, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(0, -3, 6, 3.5, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(0, -6, 3, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#6e4223";
      g.beginPath(); g.ellipse(0, 1, 7, 3.2, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(0, -3, 4.8, 2.4, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#915a32";
      g.fillRect(-3, -3, 3, 1.5);
      // 윙윙 날아다니는 작은 파리 2마리 + 노란 점선 안내 고리
      g.strokeStyle = "rgba(250, 204, 21, 0.65)";
      g.lineWidth = 1.2;
      g.setLineDash([3, 3]);
      g.beginPath(); g.ellipse(0, 0, 13, 9, 0, 0, Math.PI * 2); g.stroke();
      g.setLineDash([]);
      g.fillStyle = "#1f2937";
      g.fillRect(Math.cos(t * 7) * 8, -11 + Math.sin(t * 9) * 3, 2, 2);
      g.fillRect(Math.cos(t * 6 + 2.1) * 7, -13 + Math.sin(t * 8 + 1) * 2.5, 2, 2);
      g.restore();
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      const t = now / 1000;
      const P = propsRef.current;
      const S = simRef.current!;

      // 외부 액션(먹이 · 털갈이 · 오물 · 쓰다듬기) 트리거 처리
      if (P.action && P.action.seq !== S.lastActionSeq) {
        S.lastActionSeq = P.action.seq;
        if (P.action.kind === "feed") {
          S.hayPile = { x: 0.5, y: 0.6, until: t + 7.0 };
          S.sheep.forEach((sh, idx) => {
            const ang = (idx / Math.max(1, S.sheep.length)) * Math.PI * 2;
            sh.tx = 0.5 + Math.cos(ang) * 0.16;
            sh.ty = 0.6 + Math.sin(ang) * 0.12;
            sh.state = "walk";
            sh.timer = 4.2;
          });
          S.mount.tx = 0.68; S.mount.ty = 0.56;
          for (let k = 0; k < 12; k++) {
            addPart({ x: 0.5, y: 0.56, vx: (Math.random() - 0.5) * 0.25, vy: -0.18 - Math.random() * 0.15, life: 0.9, maxLife: 0.9, kind: "hay", color: "#facc15" });
          }
        } else if (P.action.kind === "shear") {
          S.sheep.forEach((sh) => {
            sh.hop = 1;
            for (let k = 0; k < 4; k++) {
              addPart({ x: sh.x, y: sh.y - 0.04, vx: (Math.random() - 0.5) * 0.22, vy: -0.15 - Math.random() * 0.15, life: 0.95, maxLife: 0.95, kind: "wool", color: "#fffdf5" });
            }
          });
        } else if (P.action.kind === "pet") {
          S.sheep.forEach((sh) => {
            sh.hop = 1;
            addPart({ x: sh.x, y: sh.y - 0.06, vx: (Math.random() - 0.5) * 0.06, vy: -0.12, life: 1.0, maxLife: 1.0, kind: "heart", color: "#fb7185" });
          });
          S.shepherd.whipT = 0.55;
        }
      }

      // 양 개체 수 동기화
      const wantSheep = Math.max(3, Math.min(7, P.sheepCount));
      while (S.sheep.length < wantSheep) {
        const i = S.sheep.length;
        S.sheep.push({ id: i, x: 0.2 + Math.random() * 0.6, y: 0.42 + Math.random() * 0.32, tx: 0.5, ty: 0.58, face: 1, state: "graze", timer: 2, ph: i, hop: 0 });
      }

      // 양 AI (걷기 ↔ 풀 뜯어먹기 ↔ 목동 채찍 몰이)
      for (const sh of S.sheep) {
        if (sh.hop > 0) sh.hop = Math.max(0, sh.hop - dt * 2.4);
        sh.timer -= dt;
        const dx = sh.tx - sh.x, dy = sh.ty - sh.y, d = Math.hypot(dx, dy);
        if (d > 0.015) {
          const sp = sh.state === "herd" ? 0.17 : 0.085;
          sh.x += (dx / d) * sp * dt;
          sh.y += (dy / d) * sp * dt;
          sh.face = dx < 0 ? -1 : 1;
          sh.ph += dt;
          if (sh.state === "graze") sh.state = "walk";
        } else {
          if (sh.state !== "graze") {
            sh.state = "graze";
            sh.timer = 2.4 + Math.random() * 3.0;
          }
          // 풀 뜯는 중 주기적으로 초록 풀잎 튐!
          if (Math.random() < dt * 2.4) {
            addPart({ x: sh.x + sh.face * 0.035, y: sh.y, vx: sh.face * (0.04 + Math.random() * 0.05), vy: -0.09 - Math.random() * 0.06, life: 0.55, maxLife: 0.55, kind: "grass", color: Math.random() > 0.4 ? "#4ade80" : "#a3e635" });
          }
          if (sh.timer <= 0) {
            if (S.hayPile && t < S.hayPile.until) {
              sh.tx = S.hayPile.x + (Math.random() - 0.5) * 0.22;
              sh.ty = S.hayPile.y + (Math.random() - 0.5) * 0.14;
            } else {
              // 가까운 풀숲으로 이동해서 풀 뜯기
              const tuft = S.tufts[Math.floor(Math.random() * S.tufts.length)];
              sh.tx = Math.max(0.1, Math.min(0.9, tuft.x + (Math.random() - 0.5) * 0.08));
              sh.ty = Math.max(0.38, Math.min(0.84, tuft.y + (Math.random() - 0.5) * 0.06));
            }
            sh.state = "walk";
            sh.timer = 2.0 + Math.random() * 2.5;
          }
        }
      }

      // 목동 AI — 양 떼 뒤를 돌아다니며 막대기로 몰고 주기적으로 채찍질(`휘익— 탁!`)
      const sp = S.shepherd;
      if (sp.whipT > 0) sp.whipT = Math.max(0, sp.whipT - dt);
      sp.wait -= dt;
      const sdx = sp.tx - sp.x, sdy = sp.ty - sp.y, sd = Math.hypot(sdx, sdy);
      if (sd > 0.015) {
        sp.x += (sdx / sd) * 0.12 * dt;
        sp.y += (sdy / sd) * 0.12 * dt;
        sp.face = sdx < 0 ? -1 : 1;
        sp.stickPh += dt;
      } else if (sp.wait <= 0) {
        // 채찍질 한 번 + 양 떼 좌우로 이동시키기!
        sp.whipT = 0.55;
        sp.whipDir = sp.x > 0.5 ? -1 : 1;
        sp.face = sp.whipDir;
        sp.wait = 2.8 + Math.random() * 2.0;
        const targetSide = sp.whipDir > 0 ? 0.68 : 0.32;
        S.sheep.forEach((sh) => {
          if (Math.random() < 0.72) {
            sh.tx = Math.max(0.12, Math.min(0.88, targetSide + (Math.random() - 0.5) * 0.34));
            sh.ty = Math.max(0.4, Math.min(0.82, 0.56 + (Math.random() - 0.5) * 0.24));
            sh.state = "herd";
          }
        });
        sp.tx = Math.max(0.16, Math.min(0.84, targetSide - sp.whipDir * 0.22 + (Math.random() - 0.5) * 0.12));
        sp.ty = Math.max(0.48, Math.min(0.82, 0.64 + (Math.random() - 0.5) * 0.14));
      }

      // 목양견 AI — 양 떼 주위를 신나게 뛰어다님
      const dg = S.dog;
      dg.ph += dt;
      if (dg.barkT > 0) dg.barkT = Math.max(0, dg.barkT - dt);
      const ddx = dg.tx - dg.x, ddy = dg.ty - dg.y, dd = Math.hypot(ddx, ddy);
      if (dd > 0.015) {
        dg.x += (ddx / dd) * 0.19 * dt;
        dg.y += (ddy / dd) * 0.19 * dt;
        dg.face = ddx < 0 ? -1 : 1;
      } else if (Math.random() < dt * 0.9) {
        const ref = S.sheep[Math.floor(Math.random() * S.sheep.length)];
        dg.tx = Math.max(0.1, Math.min(0.9, (ref?.x ?? 0.5) + (Math.random() - 0.5) * 0.28));
        dg.ty = Math.max(0.42, Math.min(0.84, (ref?.y ?? 0.6) + (Math.random() - 0.5) * 0.16));
        if (Math.random() < 0.35) dg.barkT = 0.7;
      }

      // 탈것 AI
      const mt = S.mount;
      mt.ph += dt;
      const mdx = mt.tx - mt.x, mdy = mt.ty - mt.y, md = Math.hypot(mdx, mdy);
      if (md > 0.015) {
        mt.x += (mdx / md) * 0.09 * dt;
        mt.y += (mdy / md) * 0.09 * dt;
        mt.face = mdx < 0 ? -1 : 1;
      } else {
        mt.grazeT -= dt;
        if (mt.grazeT <= 0) {
          mt.tx = 0.18 + Math.random() * 0.64;
          mt.ty = 0.40 + Math.random() * 0.26;
          mt.grazeT = 3.2 + Math.random() * 2.5;
        }
      }

      // 파티클 업데이트
      for (let i = S.parts.length - 1; i >= 0; i--) {
        const pt = S.parts[i];
        pt.life -= dt;
        if (pt.life <= 0) { S.parts.splice(i, 1); continue; }
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        if (pt.kind === "grass" || pt.kind === "hay") pt.vy += 0.45 * dt;
      }

      // ── 캔버스 렌더 ──
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const W = cv.clientWidth || 340, H = cv.clientHeight || 260;
      if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
        cv.width = Math.round(W * dpr);
        cv.height = Math.round(H * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = false;

      // 1) 황금빛 몽골 초원 하늘 + 뭉게구름 + 알타이 산맥
      const skyH = Math.round(H * 0.26);
      const skyGrad = ctx.createLinearGradient(0, 0, 0, skyH);
      skyGrad.addColorStop(0, "#5ba4cf");
      skyGrad.addColorStop(0.65, "#9fd5e8");
      skyGrad.addColorStop(1, "#f7e2a8");
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, W, skyH);

      // 떠가는 픽셀 구름
      ctx.fillStyle = "rgba(255, 253, 240, 0.85)";
      for (let c = 0; c < 3; c++) {
        const cx = ((t * (7 + c * 3) + c * 130) % (W + 80)) - 40;
        const cy = 12 + c * 12;
        ctx.fillRect(cx, cy, 34, 8);
        ctx.fillRect(cx + 6, cy - 4, 20, 6);
      }

      // 먼 알타이 산맥 실루엣
      ctx.fillStyle = "#5f8575";
      ctx.beginPath();
      ctx.moveTo(0, skyH);
      ctx.lineTo(W * 0.16, skyH - 22);
      ctx.lineTo(W * 0.34, skyH - 8);
      ctx.lineTo(W * 0.56, skyH - 28);
      ctx.lineTo(W * 0.78, skyH - 12);
      ctx.lineTo(W * 0.94, skyH - 20);
      ctx.lineTo(W, skyH - 10);
      ctx.lineTo(W, skyH);
      ctx.closePath();
      ctx.fill();

      // 멀리 보이는 작은 몽골 게르 & 모락모락 연기
      const gx = W * 0.16, gy = skyH + 3;
      ctx.fillStyle = "#e8dfc8";
      ctx.fillRect(gx - 12, gy - 8, 24, 9);
      ctx.fillStyle = "#f7f1e1";
      ctx.beginPath(); ctx.moveTo(gx - 14, gy - 8); ctx.lineTo(gx, gy - 16); ctx.lineTo(gx + 14, gy - 8); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#92400e";
      ctx.fillRect(gx - 3, gy - 6, 6, 7);
      // 굴뚝 연기
      ctx.fillStyle = "rgba(255,255,255,0.55)";
      for (let sm = 0; sm < 3; sm++) {
        const sp2 = (t * 0.6 + sm * 0.33) % 1;
        ctx.beginPath(); ctx.arc(gx + Math.sin(t * 2 + sm) * 3, gy - 17 - sp2 * 16, 2.5 + sp2 * 2, 0, Math.PI * 2); ctx.fill();
      }

      // 2) 풍성한 초원 들판 (언덕 그라데이션 + 흙길 패치)
      const grassGrad = ctx.createLinearGradient(0, skyH, 0, H);
      grassGrad.addColorStop(0, "#7ab849");
      grassGrad.addColorStop(0.35, "#6aa83c");
      grassGrad.addColorStop(0.78, "#589432");
      grassGrad.addColorStop(1, "#487c28");
      ctx.fillStyle = grassGrad;
      ctx.fillRect(0, skyH, W, H - skyH);

      // 초원 흙길 패치 & 작은 물웅덩이(반짝임)
      ctx.fillStyle = "rgba(181, 146, 94, 0.32)";
      ctx.beginPath(); ctx.ellipse(W * 0.5, H * 0.62, W * 0.24, H * 0.08, -0.08, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath(); ctx.ellipse(W * 0.84, H * 0.38, 22, 9, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#bae6fd";
      ctx.fillRect(W * 0.84 - 10 + Math.sin(t * 3) * 3, H * 0.38 - 2, 12, 2);

      // 상단 나무 울타리
      const fenceY = skyH + 8;
      ctx.fillStyle = "#7c4a21";
      ctx.fillRect(0, fenceY - 2, W, 3);
      ctx.fillRect(0, fenceY + 5, W, 3);
      for (let fx = 8; fx < W; fx += 26) {
        ctx.fillStyle = "#4d2c12";
        ctx.fillRect(fx, fenceY - 7, 6, 17);
        ctx.fillStyle = "#9a6030";
        ctx.fillRect(fx + 1, fenceY - 6, 4, 15);
      }

      // 3) 바람에 흔들리는 풀숲 & 초원 야생화
      for (const tf of S.tufts) {
        const tx = tf.x * W, ty = tf.y * H;
        const sway = Math.sin(t * 2.8 + tf.phase) * 2.2;
        ctx.strokeStyle = "#3d7a22";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(tx - 4, ty); ctx.lineTo(tx - 6 + sway, ty - 7);
        ctx.moveTo(tx, ty); ctx.lineTo(tx + sway, ty - 9);
        ctx.moveTo(tx + 4, ty); ctx.lineTo(tx + 6 + sway, ty - 6);
        ctx.stroke();
        if (tf.kind === 0 || tf.kind === 2) {
          ctx.fillStyle = tf.kind === 0 ? "#fde047" : "#f472b6";
          ctx.fillRect(tx + sway - 1, ty - 10, 3, 3);
        }
      }

      // 건초 먹이더미 (먹이 주기 시 등장)
      if (S.hayPile && t < S.hayPile.until) {
        const hx = S.hayPile.x * W, hy = S.hayPile.y * H;
        ctx.fillStyle = "#92400e";
        ctx.beginPath(); ctx.ellipse(hx, hy + 4, 20, 8, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#eab308";
        ctx.beginPath(); ctx.ellipse(hx, hy, 18, 9, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#fde047";
        for (let k = -12; k <= 12; k += 6) ctx.fillRect(hx + k, hy - 5, 3, 6);
      }

      // 4) Y-정렬 엔티티 렌더 (오물 · 양 · 펫 · 탈것 · 목동)
      const drawList: { y: number; fn: () => void }[] = [];

      for (const pp of P.poops) {
        const px = (pp.x / 100) * W, py = Math.max(skyH + 28, (pp.y / 100) * H);
        drawList.push({ y: py, fn: () => drawPixelDung(ctx, px, py, t) });
      }
      for (const sh of S.sheep) {
        drawList.push({ y: sh.y * H, fn: () => drawPixelSheep(ctx, sh.x * W, sh.y * H, sh, P.shearReady, t) });
      }
      // 목양견 (dog-run.png 4프레임)
      drawList.push({
        y: dg.y * H,
        fn: () => {
          const x = dg.x * W, y = dg.y * H;
          ctx.save();
          ctx.translate(Math.round(x), Math.round(y));
          ctx.fillStyle = "rgba(18, 36, 12, 0.25)";
          ctx.beginPath(); ctx.ellipse(0, 3, 14, 4.5, 0, 0, Math.PI * 2); ctx.fill();
          if (dogIm.complete && dogIm.naturalWidth > 0) {
            const fw = dogIm.naturalWidth / 4, fh = dogIm.naturalHeight;
            const fr = Math.floor(dg.ph * 10) % 4;
            ctx.scale(dg.face, 1);
            ctx.drawImage(dogIm, fr * fw, 0, fw, fh, -20, -24, 40, 28);
          }
          if (dg.barkT > 0) {
            ctx.scale(dg.face, 1);
            ctx.font = "900 10px sans-serif"; ctx.fillStyle = "#fffbeb"; ctx.strokeStyle = "#1d1426"; ctx.lineWidth = 2.5;
            ctx.strokeText("멍!", 0, -26); ctx.fillText("멍!", 0, -26);
          }
          ctx.restore();
        },
      });
      // 탈것 (초원마)
      drawList.push({
        y: mt.y * H,
        fn: () => {
          const x = mt.x * W, y = mt.y * H;
          const bob = Math.sin(mt.ph * 5) * 1.6;
          ctx.save();
          ctx.translate(Math.round(x), Math.round(y));
          ctx.fillStyle = "rgba(18, 36, 12, 0.28)";
          ctx.beginPath(); ctx.ellipse(0, 4, 18, 5.5, 0, 0, Math.PI * 2); ctx.fill();
          ctx.scale(mt.face, 1);
          if (mountIm.complete && mountIm.naturalWidth > 0) {
            ctx.drawImage(mountIm, -22, -38 + bob, 44, 42);
          }
          ctx.restore();
        },
      });
      // 목동
      drawList.push({ y: sp.y * H, fn: () => drawShepherd(ctx, sp.x * W, sp.y * H, sp, t) });

      drawList.sort((a, b) => a.y - b.y);
      for (const item of drawList) item.fn();

      // 5) 파티클 (풀잎 · 하트 · 양털 · 건초)
      for (const pt of S.parts) {
        const px = pt.x * W, py = pt.y * H, alpha = Math.min(1, pt.life / pt.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        if (pt.kind === "heart") {
          ctx.font = "900 13px sans-serif";
          ctx.fillStyle = pt.color;
          ctx.fillText("♥", px - 5, py);
        } else if (pt.kind === "wool") {
          ctx.fillStyle = "#fffdf5";
          ctx.beginPath(); ctx.arc(px, py, 4, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.fillStyle = pt.color;
          ctx.fillRect(px, py, 3.5, 3.5);
        }
        ctx.restore();
      }

      // 하단 나무 울타리
      ctx.fillStyle = "#7c4a21";
      ctx.fillRect(0, H - 10, W, 3);
      for (let fx = 10; fx < W; fx += 28) {
        ctx.fillStyle = "#4d2c12";
        ctx.fillRect(fx, H - 15, 6, 15);
        ctx.fillStyle = "#9a6030";
        ctx.fillRect(fx + 1, H - 14, 4, 13);
      }

      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  const handleTap = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const cv = canvasRef.current;
    const S = simRef.current;
    if (!cv || !S) return;
    const rect = cv.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width);
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height);

    // 1) 오물 클릭 체크
    for (const pp of props.poops) {
      if (Math.hypot(nx - pp.x / 100, ny - Math.max(0.32, pp.y / 100)) < 0.09) {
        props.onCleanPoop(pp.id);
        return;
      }
    }
    // 2) 양 클릭 → 쓰다듬기!
    for (const sh of S.sheep) {
      if (Math.hypot(nx - sh.x, ny - sh.y) < 0.1) {
        sh.hop = 1;
        S.parts.push({ x: sh.x, y: sh.y - 0.05, vx: 0, vy: -0.14, life: 0.9, maxLife: 0.9, kind: "heart", color: "#fb7185" });
        props.onPetTap("초원 양", Math.round(nx * 100), Math.round(ny * 100));
        return;
      }
    }
    // 3) 빈 들판 클릭 → 목동이 그쪽으로 채찍질 + 양 떼가 신나게 뛰어감!
    S.shepherd.whipT = 0.55;
    S.shepherd.face = nx >= S.shepherd.x ? 1 : -1;
    S.shepherd.tx = Math.max(0.14, Math.min(0.86, nx));
    S.shepherd.ty = Math.max(0.42, Math.min(0.82, ny));
    S.sheep.forEach((sh) => {
      sh.tx = Math.max(0.12, Math.min(0.88, nx + (Math.random() - 0.5) * 0.28));
      sh.ty = Math.max(0.38, Math.min(0.82, ny + (Math.random() - 0.5) * 0.18));
      sh.state = "herd";
    });
  };

  return (
    <canvas
      ref={canvasRef}
      className="pen-pasture-canvas"
      aria-label="초원 양 우리 들판"
      onClick={handleTap}
    />
  );
}
