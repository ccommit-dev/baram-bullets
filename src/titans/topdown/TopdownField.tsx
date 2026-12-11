// 위에서 보는 사냥터 캔버스 (2026-12-11, 사용자: "사냥터 기준으로 반영 시작" — A안: 탑뷰 난전 · 닿은 자리에 생기는 스틱 · 사방에서 오는 적 · 상하좌우 걷기)
//   전투 계산은 TitansGame 그대로 — 여기는 그 상태(만남 · 남은 체력 · 동료 공격 · 맞은 숫자)를 받아 그린다(sim.ts).
//   프레임마다 React 상태를 바꾸지 않는다: 자기 rAF 로 돌고, 명패 · 대상 표시는 DOM 앵커를 transform 으로만 옮긴다.
//   전장이 화면에 없거나 탭이 숨으면 멈춘다. 저사양(lowFx)이면 무리 · 숫자 · 불꽃을 줄인다.
import { forwardRef, useEffect, useImperativeHandle, useRef, type ReactNode, type RefObject } from "react";
import { formatGold } from "../model";
import { DIR_INDEX, FOCUS_MAX, EL_RGB, STICK_R, allyAttack, allyHurt, autoLeft, heroAttack, hit, killAll, makeSim, setAllies, setHpFrac, setRect, spawnEncounter, step, stickDown, stickMove, stickUp, target, type HitIn, type Mon, type Role, type Sim } from "./sim";
import { fxImage, loadTopdownIndex, tdImage, type TdEntry, type TdIndex } from "./sprites";
import "./topdown.css";

export type TopdownHandle = {
  /** 주인공 한 방(탭 · 자동 공격) */
  heroAttack(): void;
  /** 맞은 숫자 · 이펙트 — delayMs 뒤(날아가는 탄이 꽂히는 순간) */
  hit(h: HitIn, delayMs?: number): void;
  /** 수동 집중 피해 배율(1 ~ 1 + FOCUS_MAX) */
  focusMul(): number;
};

type AllyIn = { id: string; key: string; role: Role; el: string };
type Props = {
  fieldRef: RefObject<HTMLElement | null>;
  heroKey: string;
  allies: AllyIn[];
  /** 새 몬스터마다 바뀌는 값(pack.seq · 대장) */
  encounterKey: string;
  monsterKeys: string[];
  boss: boolean;
  combat: boolean;
  hpFrac: number;
  allyPulse: Record<string, number>;
  partyHit: { id: string; text: string; key: number } | null;
  /** 몬스터 공격 예고 · 공격(TitansGame monsterAction) */
  warn: string;
  ground: string;
  accent: string;
  lowFx: boolean;
  /** 주인공 머리 위(명패 · 시전 이름표 · 강화 칩) — 옆 보기에서 주인공 상자 안에 있던 것 */
  heroInfo?: ReactNode;
  /** 맞는 몬스터 위(이름 · 약점 · 상태) */
  targetInfo?: ReactNode;
};

const OL = "#33190c";
/** 도트 1칸 = 3 CSS px — 18 칸 시트가 54px(동료 크기) */
const DOT = 3;

const hexRgb = (h: string): [number, number, number] => {
  const m = /^#?([0-9a-f]{6})$/i.exec(h.trim());
  const n = m ? parseInt(m[1], 16) : 0x2f5a3a;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

/** 바닥 — 지역 땅색을 중간 밝기로 올린 돌바닥(진갈색 외곽선이 읽히게) + 풀 · 금. 한 칸 = 도트 하나 */
function makeFloor(wd: number, hd: number, ground: string, accent: string): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = wd; c.height = hd;
  const g = c.getContext("2d")!;
  const img = g.createImageData(wd, hd), d = img.data;
  const [r0, g0, b0] = hexRgb(ground), [ra, ga, ba] = hexRgb(accent);
  const base = [r0 * 0.5 + 86 * 0.5, g0 * 0.5 + 82 * 0.5, b0 * 0.5 + 96 * 0.5].map((v) => Math.min(255, v * 1.12));
  let s = 7;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const put = (i: number, k: number) => { d[i] = Math.min(255, base[0] * k); d[i + 1] = Math.min(255, base[1] * k); d[i + 2] = Math.min(255, base[2] * k); d[i + 3] = 255; };
  for (let y = 0; y < hd; y += 1) for (let x = 0; x < wd; x += 1) {
    const ox = x + (Math.floor(y / 10) % 2) * 5, tx = Math.floor(ox / 10), ty = Math.floor(y / 10), lx = ox % 10, ly = y % 10;
    let k = 0.94 + (((tx * 7 + ty * 13) % 5) - 2) * 0.025;
    if (lx === 0 || ly === 0) k = 0.74; else if (ly === 1) k = 1.08;
    if (rnd() < 0.035) k *= 0.9;
    put((y * wd + x) * 4, k);
  }
  // 풀 · 이끼(지역 강조색을 땅에 섞어)
  const tuft = [ra * 0.35 + base[0] * 0.65, ga * 0.35 + base[1] * 0.65, ba * 0.35 + base[2] * 0.65];
  for (let i = 0; i < (wd * hd) / 600; i += 1) {
    const x = Math.floor(rnd() * wd), y = Math.floor(rnd() * hd);
    for (let j = 0; j < 5; j += 1) { const px = x + Math.floor(rnd() * 3), py = y + Math.floor(rnd() * 2); if (px < wd && py < hd) { const o = (py * wd + px) * 4; d[o] = tuft[0]; d[o + 1] = tuft[1]; d[o + 2] = tuft[2]; } }
  }
  // 금
  for (let i = 0; i < (wd * hd) / 1500; i += 1) {
    let x = Math.floor(rnd() * wd), y = Math.floor(rnd() * hd);
    for (let j = 0; j < 7 && x < wd && y < hd; j += 1) { const o = (y * wd + x) * 4; d[o] = base[0] * 0.66; d[o + 1] = base[1] * 0.66; d[o + 2] = base[2] * 0.66; x += rnd() < 0.6 ? 1 : 0; y += rnd() < 0.5 ? 1 : 0; }
  }
  g.putImageData(img, 0, 0);
  return c;
}

/** 시트 한 칸의 도트 배율 — 보통 몸은 54px 안팎, 대장은 110px 안팎 */
function dotsFor(e: TdEntry, boss: boolean): number {
  if (boss) return Math.max(2, Math.min(5, Math.round(110 / e.ch)));
  return e.ch <= 20 ? DOT : Math.max(1, Math.min(DOT, Math.round(62 / e.ch)));
}

function drawCell(g: CanvasRenderingContext2D, im: HTMLImageElement, e: TdEntry, col: number, row: number, x: number, y: number, D: number, flip: boolean) {
  const w = e.cw * D, h = e.ch * D, dx = Math.round(x - w / 2), dy = Math.round(y - h + D * 2);
  if (flip) { g.save(); g.translate(dx + w, dy); g.scale(-1, 1); g.drawImage(im, col * e.cw, row * e.ch, e.cw, e.ch, 0, 0, w, h); g.restore(); }
  else g.drawImage(im, col * e.cw, row * e.ch, e.cw, e.ch, dx, dy, w, h);
}

function pixShadow(g: CanvasRenderingContext2D, x: number, y: number, s: number) {
  g.fillStyle = "rgba(14,8,24,.42)";
  for (const [dy, w] of [[-4, 8], [-1, 14], [2, 8]] as const) g.fillRect(Math.round(x - w * 1.5 * s), Math.round(y + dy * s), Math.round(w * 3 * s), Math.max(2, Math.round(3 * s)));
}

function drawFx(g: CanvasRenderingContext2D, name: string, x: number, y: number, w: number, k: number) {
  const im = fxImage(name) ?? fxImage(name.replace(/-[a-z]+$/, "-light"));
  if (!im) return;
  const n = Math.max(1, Math.round(im.width / im.height)), fr = Math.min(n - 1, Math.floor(k * n));
  g.drawImage(im, fr * im.height, 0, im.height, im.height, Math.round(x - w / 2), Math.round(y - w / 2), w, w);
}

function monsterEntry(idx: TdIndex | null, m: Mon): TdEntry | null {
  return idx ? idx.monsters[m.key] ?? idx.monsters.slime ?? null : null;
}

type DrawCtx = { idx: TdIndex | null; P: Props; size: { w: number; h: number; dpr: number; font: string }; floor: { current: { c: HTMLCanvasElement; key: string } | null } };
function draw(cv: HTMLCanvasElement, S: Sim, { idx, P, size, floor: floorRef }: DrawCtx) {
  const g = cv.getContext("2d");
  if (!g) return;
  const { w: W, h: H0, dpr, font } = size, t = S.t, Hh = S.hero;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.imageSmoothingEnabled = false;
  // 바닥
  const fk = `${Math.ceil(W / DOT)}x${Math.ceil(H0 / DOT)}:${P.ground}:${P.accent}`;
  if (!floorRef.current || floorRef.current.key !== fk) floorRef.current = { c: makeFloor(Math.ceil(W / DOT), Math.ceil(H0 / DOT), P.ground, P.accent), key: fk };
  g.drawImage(floorRef.current.c, 0, 0, Math.ceil(W / DOT) * DOT, Math.ceil(H0 / DOT) * DOT);
  const vg = g.createRadialGradient(W / 2, H0 * 0.62, Math.min(W, H0) * 0.25, W / 2, H0 * 0.62, Math.max(W, H0) * 0.78);
  vg.addColorStop(0, "rgba(10,6,20,0)"); vg.addColorStop(1, "rgba(10,6,20,.55)");
  g.fillStyle = vg; g.fillRect(0, 0, W, H0);
  const top = g.createLinearGradient(0, 0, 0, S.rect.y0);
  top.addColorStop(0, "rgba(8,5,16,.5)"); top.addColorStop(1, "rgba(8,5,16,0)");
  g.fillStyle = top; g.fillRect(0, 0, W, S.rect.y0);
  if (!idx) return;
  // 바닥 빛(캐릭터 아래 — 빛이 도트 외곽선을 덮지 않게)
  g.save();
  g.globalCompositeOperation = "lighter";
  const au = g.createRadialGradient(Hh.x, Hh.y - 6, 4, Hh.x, Hh.y - 6, 70);
  au.addColorStop(0, "rgba(255,200,90,.26)"); au.addColorStop(1, "rgba(255,160,40,0)");
  g.fillStyle = au; g.fillRect(Hh.x - 72, Hh.y - 80, 144, 150);
  for (const rg of S.rings) {
    const k = (t - rg.t0) / 0.5, rad = (rg.big ? 30 : 16) + k * (rg.big ? 90 : 50);
    g.strokeStyle = `rgba(${rg.rgb},${(1 - k) * 0.9})`; g.lineWidth = 3;
    g.beginPath(); g.ellipse(rg.x, rg.y, rad, rad * 0.7, 0, 0, Math.PI * 2); g.stroke();
  }
  g.restore();
  // 공격 예고 — 맞는 몬스터 발밑 붉은 고리
  const tg = target(S);
  if (tg && P.warn === "prepare") {
    const e = monsterEntry(idx, tg), rw = e ? (e.cw * dotsFor(e, tg.boss)) / 2 + 6 : 30;
    g.save(); g.strokeStyle = `rgba(255,90,90,${0.55 + 0.35 * Math.sin(t * 18)})`; g.lineWidth = 2.5; g.setLineDash([5, 4]);
    g.beginPath(); g.ellipse(tg.x, tg.y, rw, rw * 0.38, 0, 0, Math.PI * 2); g.stroke(); g.restore();
  }
  // 그림자 · 몸(y 순)
  type Ent = { y: number; draw: () => void; shadow: () => void };
  const ents: Ent[] = [];
  const heroE = idx.heroes[P.heroKey] ?? idx.heroes.default;
  for (const m of S.mons) {
    const e = monsterEntry(idx, m); if (!e) continue;
    const im = tdImage(e.file); const D = dotsFor(e, m.boss);
    ents.push({
      y: m.y,
      shadow: () => pixShadow(g, m.x, m.y, (e.cw * D) / 54),
      draw: () => {
        if (!im) return;
        const k = m.dead === null ? 0 : (t - m.dead) / 0.45;
        const flip = e.mode === "side" ? Hh.x > m.x : false;
        const col = e.mode === "4dir" ? DIR_INDEX[m.dir] : Math.floor(m.ph) % Math.max(1, e.n ?? 4);
        const row = e.mode === "4dir" ? Math.floor(m.ph) % 4 : 0;
        g.save();
        if (k > 0) g.globalAlpha = Math.max(0, 1 - k);
        drawCell(g, im, e, col, row, m.x, m.y - k * 10, D, flip);
        if (t - m.hitT < 0.08 && m.dead === null) { g.globalCompositeOperation = "lighter"; g.globalAlpha = 0.6; drawCell(g, im, e, col, row, m.x, m.y, D, flip); }
        g.restore();
      },
    });
  }
  const charEnt = (o: typeof Hh, e: TdEntry | undefined) => {
    if (!e) return;
    const im = tdImage(e.file);
    ents.push({
      y: o.y + (o === Hh ? 0.5 : 0),
      shadow: () => pixShadow(g, o.x, o.y, 1),
      draw: () => {
        if (!im) return;
        const atk = t - o.atkT < 0.18;
        drawCell(g, im, e, DIR_INDEX[atk ? o.atkDir : o.dir], atk ? 4 : o.moving ? Math.floor(o.ph) % 4 : 0, o.x, o.y, DOT, false);
        if (t - o.hurtT < 0.12) { g.save(); g.globalCompositeOperation = "lighter"; g.globalAlpha = 0.5; drawCell(g, im, e, DIR_INDEX[o.dir], 0, o.x, o.y, DOT, false); g.restore(); }
      },
    });
  };
  for (const a of S.allies) charEnt(a, idx.allies[a.key] ?? idx.allies[a.id] ?? idx.heroes.default);
  charEnt(Hh, heroE);
  ents.sort((p, q) => p.y - q.y);
  for (const e of ents) e.shadow();
  g.save(); g.strokeStyle = "rgba(255,211,77,.85)"; g.lineWidth = 2; g.setLineDash([5, 4]);
  g.beginPath(); g.ellipse(Math.round(Hh.x), Math.round(Hh.y - 1), 22, 8, 0, 0, Math.PI * 2); g.stroke(); g.restore();
  for (const e of ents) e.draw();
  // 이펙트 · 탄 · 불티
  g.save();
  g.globalCompositeOperation = "lighter";
  for (const f of S.fx) drawFx(g, f.f, f.x, f.y, f.w, (t - f.t0) / f.dur);
  for (const p of S.projs) {
    const c = EL_RGB[p.el] ?? "255,230,160";
    const b = g.createRadialGradient(p.x, p.y, 1, p.x, p.y, 13);
    b.addColorStop(0, "rgba(255,255,255,1)"); b.addColorStop(0.35, `rgba(${c},.95)`); b.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = b; g.fillRect(p.x - 14, p.y - 14, 28, 28);
  }
  for (const s of S.sparks) { const k = t - s.t0; g.fillStyle = `rgba(${s.rgb},${Math.max(0, 1 - k * 2)})`; g.fillRect(Math.round(s.x + s.vx * k), Math.round(s.y + s.vy * k + 160 * k * k), 3, 3); }
  if (P.warn === "attack") {
    g.strokeStyle = `rgba(255,80,80,${0.5 + 0.3 * Math.sin(t * 30)})`; g.lineWidth = 3;
    g.beginPath(); g.ellipse(Hh.x, Hh.y - 20, 34, 40, 0, 0, Math.PI * 2); g.stroke();
  }
  g.restore();
  // 사방 등장 표시
  for (const mk of S.marks) {
    const k = (t - mk.t0) / 0.7; if (k < 0) continue;
    g.save(); g.globalAlpha = Math.max(0, 1 - k); g.translate(mk.x, mk.y); g.rotate([Math.PI / 2, Math.PI, -Math.PI / 2, 0][mk.side]);
    g.fillStyle = "#ff6a4d"; g.strokeStyle = OL; g.lineWidth = 2;
    g.beginPath(); g.moveTo(12, 0); g.lineTo(-7, -11); g.lineTo(-7, 11); g.closePath(); g.stroke(); g.fill(); g.restore();
  }
  // 피해 숫자
  g.save(); g.textAlign = "center"; g.lineJoin = "round";
  for (const n of S.nums) {
    const life = n.kind === "big" ? 1.3 : n.kind === "c" ? 0.95 : 0.75, k = (t - n.t0) / life;
    const size = n.kind === "big" ? 22 : n.kind === "c" ? 19 : n.kind === "hurt" ? 13 : n.kind === "s" ? 13 : 15;
    g.font = `800 ${size}px ${font}`;
    g.globalAlpha = k > 0.7 ? Math.max(0, (1 - k) / 0.3) : 1;
    const x = Math.round(Math.max(30, Math.min(W - 30, n.x))), y = Math.round(n.y - 14 * Math.min(1, k * 3));
    g.strokeStyle = OL; g.lineWidth = 4.5; g.strokeText(n.text, x, y);
    g.fillStyle = n.kind === "c" ? "#ff8a3d" : n.kind === "s" ? "#e8ddff" : n.kind === "big" ? "#fff1a8" : n.kind === "hurt" ? "#ff6b6b" : "#ffd34d";
    g.fillText(n.text, x, y);
    if (n.label) { g.font = `800 11px ${font}`; g.strokeText(n.label, x, y - size); g.fillStyle = "#ffffff"; g.fillText(n.label, x, y - size); }
  }
  g.restore();
  // 스틱 — 닿은 자리 물결 · 따라온 자취 · 받침 · 방향 · 손잡이
  const st = S.stick;
  if (st) {
    const alpha = st.active ? 1 : Math.max(0, 1 - (t - st.upT) / 0.25);
    g.save(); g.globalAlpha = alpha;
    const rp = (t - st.t0) / 0.4;
    if (rp < 1) { g.strokeStyle = `rgba(255,226,122,${1 - rp})`; g.lineWidth = 3; g.beginPath(); g.arc(st.p0.x, st.p0.y, 10 + rp * 62, 0, Math.PI * 2); g.stroke(); }
    if (Math.hypot(st.base.x - st.p0.x, st.base.y - st.p0.y) > 4) {
      g.strokeStyle = "rgba(255,255,255,.4)"; g.lineWidth = 2; g.setLineDash([3, 5]);
      g.beginPath(); g.moveTo(st.p0.x, st.p0.y); g.lineTo(st.base.x, st.base.y); g.stroke(); g.setLineDash([]);
    }
    g.fillStyle = "rgba(12,8,24,.38)"; g.strokeStyle = "rgba(255,255,255,.7)"; g.lineWidth = 3;
    g.beginPath(); g.arc(st.base.x, st.base.y, STICK_R, 0, Math.PI * 2); g.fill(); g.stroke();
    const dx = st.knob.x - st.base.x, dy = st.knob.y - st.base.y, dd = Math.hypot(dx, dy);
    if (dd > 6) { const an = Math.atan2(dy, dx); g.strokeStyle = "#ffe27a"; g.lineWidth = 5; g.beginPath(); g.arc(st.base.x, st.base.y, STICK_R, an - 0.5, an + 0.5); g.stroke(); }
    const kx = dd > STICK_R ? st.base.x + (dx / dd) * STICK_R : st.knob.x, ky = dd > STICK_R ? st.base.y + (dy / dd) * STICK_R : st.knob.y;
    const kg = g.createRadialGradient(kx - 6, ky - 7, 2, kx, ky, 22);
    kg.addColorStop(0, "#fff"); kg.addColorStop(0.6, "#ded6ff"); kg.addColorStop(1, "#9a8cd8");
    g.fillStyle = kg; g.beginPath(); g.arc(kx, ky, 20, 0, Math.PI * 2); g.fill();
    g.restore();
  }
}


export const TopdownField = forwardRef<TopdownHandle, Props>(function TopdownField(props, ref) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const heroAnchor = useRef<HTMLDivElement>(null);
  const targetAnchor = useRef<HTMLDivElement>(null);
  const modeRef = useRef<HTMLElement>(null);
  const focusBar = useRef<HTMLElement>(null);
  const focusText = useRef<HTMLElement>(null);
  const simRef = useRef<Sim>(makeSim({ x0: 24, x1: 336, y0: 160, y1: 560 }));
  const idxRef = useRef<TdIndex | null>(null);
  const propsRef = useRef(props);
  propsRef.current = props;
  const floorRef = useRef<{ c: HTMLCanvasElement; key: string } | null>(null);
  const sizeRef = useRef({ w: 360, h: 600, dpr: 1, font: "sans-serif" });
  const lastEnc = useRef("");
  const lastPulse = useRef<Record<string, number>>({});

  useImperativeHandle(ref, () => ({
    heroAttack: () => heroAttack(simRef.current),
    hit: (h, delayMs) => { if (delayMs && delayMs > 0) window.setTimeout(() => hit(simRef.current, h, formatGold), delayMs); else hit(simRef.current, h, formatGold); },
    focusMul: () => 1 + FOCUS_MAX * simRef.current.focus,
  }), []);

  useEffect(() => { void loadTopdownIndex().then((x) => { idxRef.current = x; }); }, []);
  // DEV 검사 훅 — scripts/verify-hunt-topdown.mjs 가 무리 · 스틱 · 자동 복귀를 읽는다
  useEffect(() => { if (import.meta.env.DEV) (window as unknown as { __topdown?: Sim }).__topdown = simRef.current; }, []);
  useEffect(() => { simRef.current.lowFx = props.lowFx; }, [props.lowFx]);
  const allyKey = props.allies.map((a) => `${a.id}:${a.key}:${a.role}:${a.el}`).join(",");
  useEffect(() => { setAllies(simRef.current, propsRef.current.allies); }, [allyKey]);
  // 새 만남 — 무리 마릿수: 앞 몬스터 + 무리 종류마다 2마리 더(대장은 혼자)
  useEffect(() => {
    if (!props.combat || props.encounterKey === lastEnc.current) return;
    lastEnc.current = props.encounterKey;
    const keys = propsRef.current.monsterKeys;
    const n = props.boss ? 1 : Math.min(props.lowFx ? 7 : 12, 4 + keys.length * 2);
    spawnEncounter(simRef.current, keys, n, props.boss);
  }, [props.combat, props.encounterKey, props.boss, props.lowFx]);
  useEffect(() => { if (!props.combat) killAll(simRef.current); }, [props.combat]);
  useEffect(() => { if (props.combat) setHpFrac(simRef.current, props.hpFrac); }, [props.combat, props.hpFrac]);
  useEffect(() => {
    const prev = lastPulse.current;
    for (const [id, n] of Object.entries(props.allyPulse)) if ((prev[id] ?? 0) < n && prev[id] !== undefined) allyAttack(simRef.current, id);
    lastPulse.current = { ...props.allyPulse };
  }, [props.allyPulse]);
  useEffect(() => { if (props.partyHit) allyHurt(simRef.current, props.partyHit.id, props.partyHit.text); }, [props.partyHit?.key]);   // eslint-disable-line react-hooks/exhaustive-deps

  // 크기 — 캔버스 = 전장 전체. 놀이 칸은 위 HUD(스테이지 줄 · 체력 막대 · 주민) 아래부터 스킬 칸 위까지
  useEffect(() => {
    const cv = canvasRef.current!;
    const ro = new ResizeObserver(() => {
      const r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
      sizeRef.current = { w: r.width, h: r.height, dpr, font: getComputedStyle(cv).fontFamily || "sans-serif" };
      setRect(simRef.current, { x0: 24, x1: r.width - 24, y0: Math.round(r.height * 0.3), y1: r.height - 72 });   // 아래 72px = 스킬 칸 · AUTO 단추
      floorRef.current = null;
    });
    ro.observe(cv);
    return () => ro.disconnect();
  }, []);

  // 손가락 — 전장 어디든 닿은 자리에 스틱(단추 · 메뉴 위는 빼고). 탭 공격은 TitansGame 의 onPointerDown 이 그대로 낸다
  useEffect(() => {
    const el = props.fieldRef.current;
    if (!el) return;
    let pid: number | null = null;
    const pos = (e: PointerEvent) => { const r = canvasRef.current!.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const down = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      const t = e.target as Element | null;
      if (pid !== null || t?.closest("button, a, input, select, textarea, [role=button], [role=menuitem], [role=dialog], .td-ignore")) return;
      pid = e.pointerId;
      const p = pos(e);
      simRef.current.wall = performance.now() / 1000;
      stickDown(simRef.current, p.x, p.y);
      try { el.setPointerCapture(e.pointerId); } catch { /* 이미 끝난 손가락 */ }
    };
    const move = (e: PointerEvent) => { if (e.pointerId !== pid) return; const p = pos(e); simRef.current.wall = performance.now() / 1000; stickMove(simRef.current, p.x, p.y); };
    const up = (e: PointerEvent) => { if (e.pointerId !== pid) return; pid = null; simRef.current.wall = performance.now() / 1000; stickUp(simRef.current); };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("lostpointercapture", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("lostpointercapture", up);
    };
  }, [props.fieldRef]);

  // 그리기 루프 — 화면에 있을 때만
  useEffect(() => {
    const cv = canvasRef.current!;
    let raf = 0, last = performance.now(), shown = true, modeTxt = "", focusTxt = "";
    const io = new IntersectionObserver(([en]) => { shown = en.isIntersecting; });
    io.observe(cv);
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.1, (now - last) / 1000);   // 늦은 프레임도 10fps 까지는 제 시간대로
      last = now;
      if (!shown || document.visibilityState === "hidden") return;
      const S = simRef.current;
      S.wall = now / 1000;
      step(S, dt);
      draw(cv, S, { idx: idxRef.current, P: propsRef.current, size: sizeRef.current, floor: floorRef });
      // 앵커 · 모드 칩
      const H = S.hero, tg = target(S);
      if (heroAnchor.current) heroAnchor.current.style.transform = `translate3d(${Math.round(H.x - 27)}px, ${Math.round(H.y - 54)}px, 0)`;
      if (targetAnchor.current) {
        const e = tg ? monsterEntry(idxRef.current, tg) : null;
        if (tg && e) { const D = dotsFor(e, tg.boss), w = e.cw * D, h = e.ch * D; targetAnchor.current.style.cssText = `transform:translate3d(${Math.round(tg.x - w / 2)}px,${Math.round(tg.y - h + D * 2)}px,0);width:${w}px;height:${h}px;opacity:1`; }
        else targetAnchor.current.style.opacity = "0";
      }
      const left = autoLeft(S);
      const mt = S.manual ? (left > 0 ? `수동 ${Math.ceil(left)}` : "수동") : "자동";   // 손 떼면 남은 초(5초 뒤 자동)
      if (mt !== modeTxt && modeRef.current) { modeTxt = mt; modeRef.current.textContent = mt; modeRef.current.parentElement!.dataset.mode = S.manual ? "manual" : "auto"; }
      const ft = `+${Math.round(S.focus * FOCUS_MAX * 100)}%`;
      if (ft !== focusTxt && focusText.current) { focusTxt = ft; focusText.current.textContent = ft; }
      if (focusBar.current) focusBar.current.style.transform = `scaleX(${S.focus.toFixed(3)})`;
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, []);

  return (
    <>
      <canvas ref={canvasRef} className="td-canvas" aria-hidden="true" data-topdown="1" />
      <div ref={heroAnchor} className="td-anchor td-hero-anchor">{props.heroInfo}</div>
      <div ref={targetAnchor} className="td-anchor td-target-anchor">{props.targetInfo}</div>
      <div className="td-mode td-ignore" data-mode="auto" aria-live="off" title="수동 집중: 스틱으로 움직인 만큼 피해가 늘어요(최대 +30%)">
        <b ref={modeRef}>자동</b>
        <span className="td-focus" aria-hidden="true"><i ref={focusBar} /></span>
        <small ref={focusText}>+0%</small>
      </div>
    </>
  );
});
