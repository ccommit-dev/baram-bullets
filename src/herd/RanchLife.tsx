/**
 * 목장 첫 화면에 사는 동물들 (2026-12-31, 사용자: "내가 가지고있는 펫, 탈것들이 뛰어놀고있는 상황의 양우리 상황을 메인으로" · "양도 추가")
 *   목장 그림(ui/camp/ranch.webp)은 동물을 뺀 판이고, 이 캔버스가 그 위에 가진 펫 · 가진 탈것 · 목장 양만 돌아다니게 그린다.
 *   양 = 양 우리 안(목장 양 20마리마다 한 마리 더, 3 ~ 8), 펫 = 게르 옆 · 게시판 아래 풀밭에서 통통 뛰어다니고, 탈것 = 오른쪽 풀밭에서 걷다 풀을 뜯는다.
 *   자리는 그림 퍼센트(GerCamp SPOTS 와 같은 좌표). 누르는 자리는 GerCamp 단추가 맡아 이 캔버스는 손가락을 받지 않는다.
 *   펫 = 위에서 보기 사냥터 옆 보기 시트(skinpacks/retro/topdown/m-pet-<id>.png, 4칸 · 왼쪽을 봄), 탈것 = 달리기 띠(ui/mounts/mount-<id>.png, 312 칸 4개 · 오른쪽을 봄), 양 = ui/herd/sheep-side.png
 *   움직임 줄이기 설정이면 한 번만 그리고 멈춘다. 탭이 숨으면 쉰다.
 * 성장 보기(2026-12-31, 사용자: "펫 탈것들이 잘 크고있는지 볼게") — 펫 · 탈것 머리 위에 레벨 표. 지난번 목장에서 본 뒤로 레벨이 올랐거나
 *   보는 동안 오르면 "Lv UP!" 이 반짝이며 떠오른다(본 레벨은 이 기기에 남긴다). 다 키우면 MAX
 *   펫이 지난번 본 뒤로 진화했으면(petStages 단계가 올랐으면) "진화!" 가 더 길게 · 보랏빛으로 떠오른다
 */
import { useEffect, useRef } from "react";
import { assetUrl } from "../asset";
import { PET_IDS, petLevelCap, petStageOf, type PetId } from "../titans/pets";
import { MOUNT_IDS, MOUNT_MAX_LEVEL, type MountId } from "../titans/mounts";
import { MOUNT_FOOT, mountStripUrl, petSheetUrl } from "./ranchSprites";
import "./ranchLife.css";


/** 발 자리 범위 [x0, y0, x1, y1] 그림 퍼센트 — 울타리 · 게르 · 수레 · 모닥불을 피했다 */
type Zone = readonly [number, number, number, number];
const PEN: Zone[] = [[5, 43.5, 29, 48.5], [29, 45.5, 41, 48.5]];
// 2026-12-31 균열 문(왼쪽 위 y 13~31%) · 특별 상인 야영지(오른쪽 x 65~100% · y 66~82%)가 그림에 들어와 그 자리 구역을 옮겼다(ui/GerCamp camp-layer)
const PET_ZONES: Zone[] = [[4, 32, 27, 35], [4, 76, 25, 85], [40, 50, 56, 60]];
const MOUNT_ZONES: Zone[] = [[66, 33, 93, 39.5], [58, 85.5, 80, 92], [34, 89, 52, 95]];
const MAX_PETS = 8, MAX_MOUNTS = 5;
/** 크기 — 캔버스 폭에 대한 몫. 펫 칸 높이 · 탈것 칸 폭 · 양 폭(펫은 탈것의 0.6배쯤) */
const PET_H = 0.085, MOUNT_CELL = 0.17, SHEEP_W = 0.066;

type Kind = "sheep" | "pet" | "mount";
type Mob = { kind: Kind; id: string; lv: number; up: number; evo: number; stage: number; src: string; zones: Zone[]; x: number; y: number; tx: number; ty: number; face: 1 | -1; wait: number; ph: number; speed: number; hop: number };

const cache = new Map<string, HTMLImageElement>();
function img(src: string): HTMLImageElement {
  let im = cache.get(src);
  if (!im) { im = new Image(); im.src = src; cache.set(src, im); }
  return im;
}
const ok = (im: HTMLImageElement) => im.complete && im.naturalWidth > 0;
/** 서 있는 탈것 칸 — 발밑 띠가 가장 좁은 칸(TopdownField mountPose 와 같은 생각). 처음 그릴 때 한 번 잰다 */
const standCol = new Map<HTMLImageElement, number>();
function standOf(im: HTMLImageElement): number {
  const got = standCol.get(im);
  if (got !== undefined) return got;
  let best = 0;
  try {
    const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = 24;
    const g = c.getContext("2d", { willReadFrequently: true });
    if (g) {
      const cell = im.naturalWidth / 4, top = im.naturalHeight - 40;
      g.drawImage(im, 0, top, im.naturalWidth, 24, 0, 0, im.naturalWidth, 24);
      const d = g.getImageData(0, 0, c.width, 24).data;
      let bestW = Infinity;
      for (let k = 0; k < 4; k += 1) {
        let x0 = cell, x1 = 0;
        for (let y = 0; y < 24; y += 1) for (let x = 0; x < cell; x += 1) if (d[(y * c.width + Math.floor(k * cell) + x) * 4 + 3] > 128) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
        const w = x1 - x0;
        if (w > 0 && w < bestW) { bestW = w; best = k; }
      }
    }
  } catch { /* 그림을 못 읽으면 첫 칸 */ }
  standCol.set(im, best);
  return best;
}

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
function pickIn(zones: Zone[]): [number, number] {
  const z = zones[Math.floor(Math.random() * zones.length)];
  return [rnd(z[0], z[2]), rnd(z[1], z[3])];
}
/** 가진 것 — 레벨 1 이상. 데리고 다니는 것이 맨 앞(자리가 모자라면 그것부터 남긴다) */
function owned<T extends string>(ids: readonly T[], levels: Partial<Record<T, number>>, active: string, cap: number): T[] {
  const have = ids.filter((id) => (levels[id] ?? 0) > 0);
  have.sort((a, b) => (a === active ? -1 : b === active ? 1 : 0));
  return have.slice(0, cap);
}
function ranchSheepShown(ranchSheep: number): number { return 3 + Math.min(5, Math.floor(Math.max(0, ranchSheep) / 20)); }
/** 지난번 목장에서 본 레벨("pet:wolf" → 3) — 이보다 오른 것이 Lv UP */
const SEEN_KEY = "dodgebullets:ranch-seen-lv";
function readSeen(): Record<string, number> { try { return JSON.parse(localStorage.getItem(SEEN_KEY) ?? "{}") as Record<string, number>; } catch { return {}; } }
function writeSeen(v: Record<string, number>): void { try { localStorage.setItem(SEEN_KEY, JSON.stringify(v)); } catch { /* 저장 불가 */ } }
/** Lv UP 이 떠 있는 시간(초) */
const UP_SEC = 3.2;
/** 진화! 가 떠 있는 시간(초) — 레벨보다 드문 일이라 더 오래 */
const EVO_SEC = 4.5;

/** 머리 위 레벨 표 · Lv UP 반짝임 */
function drawTag(g: CanvasRenderingContext2D, m: Mob, x: number, top: number, W: number): void {
  const max = m.lv >= (m.kind === "pet" ? petLevelCap(m.stage) : MOUNT_MAX_LEVEL);   // 펫은 진화 단계의 상한(10 · 15 · 20)
  const fs = Math.max(8, Math.round(W * 0.024)), txt = max ? "MAX" : `Lv${m.lv}`;
  g.font = `900 ${fs}px sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
  const tw = g.measureText(txt).width + fs * 0.7, th = fs * 1.25, ty = Math.round(top - th * 0.9);
  g.fillStyle = max ? "rgba(146,64,14,.92)" : "rgba(15,23,42,.72)";
  g.beginPath(); g.roundRect?.(Math.round(x - tw / 2), ty - th / 2, tw, th, th / 2); g.fill();
  g.fillStyle = max ? "#fde68a" : "#f8fafc"; g.fillText(txt, Math.round(x), ty + 0.5);
  // 진화가 레벨 오름보다 먼저 — 둘이 같이 오면 진화만 보인다
  const pop = m.evo > 0 ? { left: m.evo, sec: EVO_SEC, text: "진화!", fill: "#e9d5ff", edge: "#3b0764", spark: "#f5d0fe" } : m.up > 0 ? { left: m.up, sec: UP_SEC, text: "Lv UP!", fill: "#facc15", edge: "#3b1d0a", spark: "#fff7c2" } : null;
  if (pop) {
    // 떠오르며 흐려진다 · 둘레에 반짝이 넷
    const k = 1 - pop.left / pop.sec, a = Math.min(1, pop.left / 0.8), uy = ty - th - k * fs * 2.2;
    g.globalAlpha = a;
    g.font = `900 ${Math.round(fs * 1.15)}px sans-serif`;
    const pw = g.measureText(pop.text).width / 2 + 3, px = Math.min(W - pw, Math.max(pw, x));   // 가장자리 펫이면 글자를 그림 안으로
    g.lineWidth = 3; g.strokeStyle = pop.edge; g.strokeText(pop.text, px, uy); g.fillStyle = pop.fill; g.fillText(pop.text, px, uy);
    g.fillStyle = pop.spark;
    for (let i = 0; i < 4; i += 1) { const t = k * 6 + i * 1.57, r = fs * (1.6 + 0.4 * Math.sin(t * 2)); const sx = x + Math.cos(t) * r * 1.4, sy = uy + fs + Math.sin(t) * r * 0.7, z = fs * 0.22; g.fillRect(sx - z, sy - z / 3, z * 2, z / 1.5); g.fillRect(sx - z / 3, sy - z, z / 1.5, z * 2); }
    g.globalAlpha = 1;
  }
}

export function RanchLife(props: { pets: Partial<Record<PetId, number>>; petStages?: Partial<Record<PetId, number>>; activePet: string; mounts: Partial<Record<MountId, number>>; activeMount: string; ranchSheep: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  // 나간 펫(활성 펫)은 여기 풀밭이 아니라 양 우리 안에서 함께 있다(herd/RanchPen) — 같은 펫이 두 군데 다 보여 어지럽다는
  // 의견(2027-01-02)에 따라 뺀다. 탈것은 그대로(의견에 없었고, 탈것은 수가 적어 덜 번잡하다)
  const petIds = owned(PET_IDS, props.pets, props.activePet, MAX_PETS + 1).filter((id) => id !== props.activePet).slice(0, MAX_PETS);
  const mountIds = owned(MOUNT_IDS, props.mounts, props.activeMount, MAX_MOUNTS).filter((id) => !!mountStripUrl(id));
  const sheepN = ranchSheepShown(props.ranchSheep);
  // 진화(2026-12-31) — 단계가 바뀌면 다시 만든다. 청년은 1.1배 · 어른은 1.2배 크게 그린다
  const stages = Object.fromEntries(petIds.map((id) => [id, petStageOf(props.petStages, id)])) as Record<string, number>;
  const key = `${petIds.map((id) => `${id}.${stages[id]}`).join(",")}|${mountIds.join(",")}|${sheepN}`;
  // 레벨은 보는 동안에도 오른다 — 다시 만들지 않고 그릴 때 이 값과 견준다
  const lvRef = useRef<Record<string, number>>({});
  // Lv UP 이 끝나는 때(performance.now ms) — 펫마다 처음 볼 때 한 번만 정한다. 효과가 다시 돌아도(개발 StrictMode · 양 수 변화) 남은 만큼만 반짝인다
  const upUntilRef = useRef<Record<string, number>>({});
  lvRef.current = Object.fromEntries([...petIds.map((id) => [`pet:${id}`, props.pets[id] ?? 0]), ...mountIds.map((id) => [`mount:${id}`, props.mounts[id] ?? 0])]);

  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const g = cv.getContext("2d"); if (!g) return;
    const seen = readSeen(), t0 = performance.now(), upUntil = upUntilRef.current;
    for (const [k, lv] of Object.entries(lvRef.current)) if (!(k in upUntil)) upUntil[k] = seen[k] !== undefined && lv > seen[k] ? t0 + (UP_SEC + rnd(0, 1.2)) * 1000 : 0;
    // 진화 — 단계는 키("evo:pet:<id>")로 따로 남기고, 반짝임은 단계까지 붙인 키로 한 번만 정한다(단계가 오르면 장면이 다시 만들어진다)
    const stageNow: Record<string, number> = Object.fromEntries(petIds.map((id) => [`evo:pet:${id}`, stages[id] ?? 0]));
    for (const [k, st] of Object.entries(stageNow)) { const uk = `${k}:${st}`; if (!(uk in upUntil)) upUntil[uk] = seen[k] !== undefined && st > seen[k] ? t0 + (EVO_SEC + rnd(0, 1)) * 1000 : 0; }
    writeSeen({ ...seen, ...lvRef.current, ...stageNow });
    const mob = (kind: Kind, src: string, zones: Zone[], speed: number, id = ""): Mob => {
      const [x, y] = pickIn(zones);
      const k = `${kind}:${id}`, lv = id ? lvRef.current[k] ?? 0 : 0;
      return { kind, id, lv, stage: kind === "pet" ? stages[id] ?? 0 : 0, up: id ? Math.max(0, ((upUntil[k] ?? 0) - t0) / 1000) : 0, evo: kind === "pet" ? Math.max(0, ((upUntil[`evo:pet:${id}:${stages[id] ?? 0}`] ?? 0) - t0) / 1000) : 0, src, zones, x, y, tx: x, ty: y, face: Math.random() < 0.5 ? 1 : -1, wait: rnd(0, 2.5), ph: rnd(0, 6), speed, hop: 0 };
    };
    const mobs: Mob[] = [
      ...Array.from({ length: sheepN }, () => mob("sheep", assetUrl("ui/herd/sheep-side.png"), PEN, 2.2)),
      ...petIds.map((id) => mob("pet", petSheetUrl(id, stages[id]), PET_ZONES, 5.5, id)),
      ...mountIds.map((id) => mob("mount", mountStripUrl(id)!, MOUNT_ZONES, 3.2, id)),
    ];
    // 펫은 한 풀밭에 몰리게 — 둘씩 짝지어 같은 풀밭에서 쫓아다닌다
    mobs.filter((m) => m.kind === "pet").forEach((m, i) => { const z = PET_ZONES[Math.floor(i / 2) % PET_ZONES.length]; m.zones = [z]; [m.x, m.y] = pickIn(m.zones); m.tx = m.x; m.ty = m.y; });
    mobs.filter((m) => m.kind === "mount").forEach((m, i) => { const z = MOUNT_ZONES[i % MOUNT_ZONES.length]; m.zones = [z]; [m.x, m.y] = pickIn(m.zones); m.tx = m.x; m.ty = m.y; });
    mobs.forEach((m) => img(m.src));
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    let raf = 0, last = performance.now(), acc = 0;

    const step = (dt: number) => {
      let grew = false;
      for (const m of mobs) {
        if (m.id) { const k = `${m.kind}:${m.id}`, lv = lvRef.current[k] ?? m.lv; if (lv > m.lv) { m.up = UP_SEC; upUntil[k] = performance.now() + UP_SEC * 1000; grew = true; } m.lv = lv; }
        if (m.up > 0) m.up = Math.max(0, m.up - dt);
        if (m.evo > 0) m.evo = Math.max(0, m.evo - dt);
        if (m.wait > 0) { m.wait -= dt; m.ph += dt * (m.kind === "pet" ? 2 : 1); continue; }
        const dx = m.tx - m.x, dy = (m.ty - m.y) * 1.78, d = Math.hypot(dx, dy);   // 세로 퍼센트는 그림이 길어 1.78배 짧다
        if (d < 0.4) {
          m.wait = m.kind === "sheep" ? rnd(1.5, 4.5) : m.kind === "mount" ? rnd(2, 5) : rnd(0.3, 1.8);
          [m.tx, m.ty] = pickIn(m.zones);
          continue;
        }
        const v = Math.min(d, m.speed * dt);
        m.x += (dx / d) * v; m.y += (dy / d) * v / 1.78;
        if (Math.abs(dx) > 0.2) m.face = dx > 0 ? 1 : -1;
        m.ph += dt * (m.kind === "pet" ? 9 : 6);
      }
      if (grew) writeSeen({ ...readSeen(), ...lvRef.current });
    };
    const draw = () => {
      const W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      g.imageSmoothingEnabled = false;
      for (const m of [...mobs].sort((a, b) => a.y - b.y)) {
        const im = img(m.src); if (!ok(im)) continue;
        const fx = (m.x / 100) * W, fy = (m.y / 100) * H, moving = m.wait <= 0;
        let top = fy;
        // 그림자
        const sw = (m.kind === "mount" ? 0.1 : m.kind === "pet" ? 0.05 : 0.045) * W;
        g.fillStyle = "rgba(30,20,10,.22)"; g.beginPath(); g.ellipse(fx, fy, sw / 2, sw / 6, 0, 0, Math.PI * 2); g.fill();
        g.save(); g.translate(Math.round(fx), Math.round(fy));
        if (m.kind === "mount") {
          // 띠는 오른쪽을 본다 — 왼쪽으로 가면 뒤집는다. 서 있으면 다리가 모인 칸, 걸으면 4칸
          const cell = im.naturalWidth / 4, col = moving ? Math.floor(m.ph) % 4 : standOf(im), s = (MOUNT_CELL * W) / cell;
          if (m.face < 0) g.scale(-1, 1);
          const graze = !moving && Math.sin(m.ph * 0.7) > 0.6 ? 1 : 0;   // 가끔 고개를 숙여 풀 뜯기(살짝 앞으로 기운다)
          if (graze) g.rotate(0.05);
          g.drawImage(im, col * cell, 0, cell, im.naturalHeight, -cell * s / 2, -im.naturalHeight * s * MOUNT_FOOT, cell * s, im.naturalHeight * s);
          top = fy - im.naturalHeight * s * MOUNT_FOOT * 0.78;   // 띠 칸 위쪽은 비어 있다 — 머리쯤
        } else if (m.kind === "pet") {
          // 시트는 왼쪽을 본다 — 오른쪽으로 가면 뒤집는다. 걸으면 통통 뛰고, 서 있어도 가끔 제자리 뛰기
          const cell = im.naturalWidth / 4, col = Math.floor(m.ph) % 4, s = (PET_H * (1 + 0.1 * m.stage) * W) / im.naturalHeight;
          const hop = moving ? Math.abs(Math.sin(m.ph * 1.6)) * 0.012 * W : Math.max(0, Math.sin(m.ph * 2.2) - 0.85) * 0.06 * W;
          if (m.face > 0) g.scale(-1, 1);
          g.drawImage(im, col * cell, 0, cell, im.naturalHeight, -cell * s / 2, -im.naturalHeight * s - hop, cell * s, im.naturalHeight * s);
          top = fy - im.naturalHeight * s - hop;
        } else {
          // 양 — 한 장. 걸으면 살짝 위아래, 풀을 뜯을 땐 앞으로 숙인다
          const s = (SHEEP_W * W) / im.naturalWidth, bob = moving ? Math.abs(Math.sin(m.ph * 1.5)) * 0.004 * W : 0;
          if (m.face > 0) g.scale(-1, 1);
          if (!moving && Math.sin(m.ph * 0.9) > 0.3) g.rotate(-0.08);
          g.drawImage(im, -im.naturalWidth * s / 2, -im.naturalHeight * s - bob, im.naturalWidth * s, im.naturalHeight * s);
        }
        g.restore();
        if (m.id) drawTag(g, m, fx, top, W);
      }
    };
    const frame = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      acc += dt;
      if (acc >= 1 / 30) { step(acc); acc = 0; draw(); }   // 30fps 면 충분하다
      raf = requestAnimationFrame(frame);
    };
    const start = () => { if (still || raf) return; last = performance.now(); raf = requestAnimationFrame(frame); };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };
    const vis = () => (document.hidden ? stop() : start());
    // 그림이 다 오면 한 번 그린다(움직임 줄이기면 이것으로 끝)
    let loaded = 0;
    const onLoad = () => { loaded += 1; draw(); };
    const ims = [...new Set(mobs.map((m) => img(m.src)))];
    ims.forEach((im) => { if (ok(im)) loaded += 1; else im.addEventListener("load", onLoad, { once: true }); });
    draw();
    start();
    document.addEventListener("visibilitychange", vis);
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => draw()) : null;
    ro?.observe(cv);
    if (import.meta.env.DEV) (window as unknown as { __ranchLife?: unknown }).__ranchLife = { mobs: () => mobs.map((m) => ({ kind: m.kind, id: m.id, lv: m.lv, stage: m.stage, up: +m.up.toFixed(1), evo: +m.evo.toFixed(1), src: m.src.split("/").pop(), x: +m.x.toFixed(1), y: +m.y.toFixed(1) })), loaded: () => loaded };
    return () => { stop(); document.removeEventListener("visibilitychange", vis); ro?.disconnect(); ims.forEach((im) => im.removeEventListener("load", onLoad)); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return (
    <>
      <canvas ref={ref} className="ranch-life" aria-hidden="true" data-pets={petIds.length} data-mounts={mountIds.length} data-sheep={sheepN} />
      {petIds.length + mountIds.length === 0 && <p className="ranch-life-empty">펫과 탈것을 얻으면 목장에서 뛰어놉니다</p>}
    </>
  );
}
