/**
 * 양 우리 3D 섬 (2026-12-31, 사용자 "이 컨셉을 살려서 펫, 탈것, 양 등을 기르는 화면과 양떼목장 런 콘텐츠에
 * 나노바나나3로 어색한 애니메이션 없게 모두 생성 이팩트 추가해서 콘텐츠 제작 시작 A~E 모두")
 *
 * 하늘에 뜬 섬 한 장(public/ui/ranch/island.webp) 위로 양 · 아기 양 · 목양견 · 목동 · 내 탈것 · 내 펫이 돌아다닌다.
 * 그림은 모두 나노바나나 3 — 동물마다 자세 한 장만 쓰고(걷기 띠 없음) 움직임은 코드로 준다:
 *   걸을 때 통통 튀기 + 살짝 눌리기 + 좌우 기울기, 서 있을 땐 숨쉬기, 풀 뜯을 땐 고개 숙인 그림으로 바꾸기, 기쁠 땐 깡총.
 *   그래서 칸마다 모양이 바뀌며 생기던 어색한 움직임이 없다.
 *
 * 장면 셋(mode)
 *   home  A. 목장 홈 — 섬 전체. 동물을 짧게 누르면 깡총 + 하트, 길게 누르면 교감. 오물을 누르면 치운다. 일감 자리 단추는 위에 얹는다.
 *         C. 풀 베기도 여기서 한다(2026-12-31 피드백 "별도 판 대신 섬 안에서"): 목동을 끌거나 풀밭을 누르면 목동이 걸어가고,
 *            지나간 자리의 자란 풀이 베이고 가까운 양은 비켜선다. 벤 풀은 ranchCare.grassCutAt 에 적혀 다시 들어와도 그대로고 8분에 걸쳐 다시 자란다.
 *   shear B. 털 깎기 — 털 깎는 의자 위 양을 손가락으로 문지르면 지나간 자리의 털 뭉치가 떨어져 바구니로 날아간다.
 *   bond  D. 교감 — 카메라가 그 동물 눈높이로 다가간다. 누르고 있으면 털이 폭 눌리고 하트가 오른다.
 * 섬의 양 수는 목장 양(herd.ranchSheep)과 같다 — 열둘까지 그리고 넘는 수는 글로 적는다.
 * 보상 · 쿨타임은 모두 ranchCare 의 기존 동작(털갈이 · 먹이 · 오물 · 쓰다듬기)을 그대로 부른다 — 새 숫자 없음.
 */
import { useEffect, useRef, useState } from "react";
import { assetUrl } from "../asset";
import { GRASS_PATCHES, grassGrowth, type RanchPoop } from "./ranchCare";
import "./ranchPen.css";

export type PenMode = "home" | "shear" | "bond";
export type PenStation = "shear" | "mow" | "milk" | "wood";

/* ── 그림 ── */
const imgCache = new Map<string, HTMLImageElement>();
function img(name: string): HTMLImageElement {
  let im = imgCache.get(name);
  if (!im) { im = new Image(); im.decoding = "async"; im.src = assetUrl(`ui/ranch/${name}.webp`); imgCache.set(name, im); }
  return im;
}
const ok = (im: HTMLImageElement) => im.complete && im.naturalWidth > 0;

const MOUNT_ART = new Set(["boar", "donkey", "horse", "capy", "bactrian", "ram", "deer", "bear", "panda", "yak", "camel", "ostrich", "argali", "wolf", "lion", "raptor", "drake", "goldhorse", "unicorn"]);
const PET_ART = new Set(["slime", "goblin", "wolf", "ogre", "dragon", "boss", "cat", "frog", "fox", "penguin", "eaglechick", "skywolf", "lamb", "goatkid", "bankhar"]);
/** 탈것 id → 그림. 모르는 id 는 몽골말로 */
export const mountArt = (id: string) => `m-${MOUNT_ART.has(id) ? id : "horse"}`;
/** 펫 id → 그림. 모르는 id 는 목양견으로. stage = 진화 단계(titans/pets petStageOf, 0 아기 · 1 청년 · 2 어른) — 청년 p-<id>-2 · 어른 p-<id>-3(scripts/ranch/vendor/pen-evo-*) */
export const petArt = (id: string, stage = 0) => (!PET_ART.has(id) ? "dog" : stage >= 1 ? `p-${id}-${stage >= 2 ? 3 : 2}` : `p-${id}`);
/** 펫 키 — 진화하면 섬에서도 자란다(아기 0.058 · 청년 0.068 · 어른 0.08) */
const petH = (stage = 0) => (stage >= 2 ? 0.08 : stage >= 1 ? 0.068 : 0.058);

/* ── 섬 위 자리(섬 그림 정사각 기준 0~1) ── */
/** 동물이 걸어 다닐 수 있는 풀밭(섬 윗면 안쪽) — 윗변은 젖 짜기 · 장작 패기 자리 앞에서 끊어 일꾼을 가리지 않는다 */
const WALK: [number, number][] = [[0.3, 0.47], [0.43, 0.425], [0.62, 0.405], [0.78, 0.45], [0.79, 0.53], [0.7, 0.62], [0.55, 0.73], [0.4, 0.7], [0.28, 0.62], [0.23, 0.55]];
/** 일감 자리 — 단추를 얹을 곳 */
export const STATIONS: { id: PenStation; x: number; y: number; label: string }[] = [
  { id: "shear", x: 0.22, y: 0.4, label: "털 깎기" },
  { id: "mow", x: 0.84, y: 0.53, label: "풀 베기" },
  { id: "milk", x: 0.31, y: 0.32, label: "양젖 짜기" },
  { id: "wood", x: 0.77, y: 0.33, label: "장작 패기" },
];
const SMOKE = { x: 0.518, y: 0.165 };
/** 일감 자리 일꾼(E, 2026-12-31 사용자 "시안 E처럼 일감 자리마다 동물이 실제로 일하는 모습") — 자세 한 장씩, 움직임은 코드.
 *  양젖: 게르 옆 통 앞에서 젖소 야크와 쪼그려 앉은 아이 · 장작: 그루터기 앞에서 도끼를 내리치는 목동 · 낙타가 장작 짐을 지고 장작더미와 게르 사이를 오간다 */
const CHORE = {
  yak: { x: 0.43, y: 0.376, h: 0.1 }, pail: { x: 0.457, y: 0.389, h: 0.026 }, milker: { x: 0.44, y: 0.397, h: 0.07 }, pile: { x: 0.725, y: 0.372, h: 0.034 },
  chopper: { x: 0.664, y: 0.384, h: 0.1 }, stump: { x: 0.701, y: 0.388, h: 0.047 }, axe: 0.058,
  camelA: [0.84, 0.43] as [number, number], camelB: [0.67, 0.335] as [number, number], camelH: 0.13,
};

function inPoly(x: number, y: number, poly: [number, number][]) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
/** 풀밭 밖을 누르거나 끌면 풀밭 가장자리 안쪽으로 당긴다 */
function clampWalk(x: number, y: number): [number, number] {
  for (let k = 0; k < 24 && !inPoly(x, y, WALK); k++) { x += (0.52 - x) * 0.12; y += (0.56 - y) * 0.12; }
  return [x, y];
}
function randWalk(r = Math.random): [number, number] {
  for (let k = 0; k < 60; k++) { const x = 0.22 + r() * 0.58, y = 0.36 + r() * 0.38; if (inPoly(x, y, WALK)) return [x, y]; }
  return [0.5, 0.55];
}

/* ── 섬 위 동물 ── */
/** 섬 풀 포기 자리 — 풀밭 안 엇갈린 격자에서 고르게 서른여섯 */
const GRASS_POS: [number, number][] = (() => {
  const all: [number, number][] = [];
  for (let j = 0; j < 9; j++) for (let i = 0; i < 12; i++) {
    const x = 0.25 + i * 0.047 + (j % 2) * 0.023, y = 0.435 + j * 0.034;
    if (inPoly(x, y, WALK) && inPoly(x + 0.02, y + 0.012, WALK) && inPoly(x - 0.02, y - 0.012, WALK)) all.push([x, y]);
  }
  const step = all.length / GRASS_PATCHES;
  return Array.from({ length: GRASS_PATCHES }, (_, k) => all[Math.min(all.length - 1, Math.floor(k * step))]);
})();
/** 섬에 그리는 양은 열둘까지 */
const SHEEP_DRAW_CAP = 12;
/** 자란 풀을 이만큼 베면 곳간이 한 번 찬다(예전 풀 베기 판 한 판의 보상) */
const HAY_PER_FEED = 12;

type Kind = "sheep" | "lamb" | "dog" | "herder" | "mount" | "pet";
type Ent = {
  id: number; kind: Kind; art: string; label: string;
  x: number; y: number; tx: number; ty: number; face: 1 | -1;
  h: number; speed: number; state: "walk" | "idle" | "graze" | "bond";
  timer: number; ph: number; hop: number; squash: number; wiggle: number;
};
type Part = { x: number; y: number; vx: number; vy: number; g: number; life: number; max: number; kind: "heart" | "wool" | "grass" | "spark" | "dust" | "dirt" | "hay" | "smoke"; size: number; rot: number; vr: number; color: string; tx?: number; ty?: number };
type Puff = { x: number; y: number; r: number; gone: boolean; shade: number };

export function RanchPen(props: {
  mode: PenMode;
  onMode: (m: PenMode) => void;
  sheepCount: number;
  poops: RanchPoop[];
  petId: string; petName: string;
  /** 동행 펫의 진화 단계(0 아기 · 1 청년 · 2 어른) */
  petStage?: number;
  mountId: string; mountName: string;
  onCleanPoop: (id: number) => void;
  /** combo = 다 깎였을 때 쌓인 콤보 단계(1 · 2 · 3) — 2027-01-02 라이브 피드백: 끝까지 깎아야만 보상이 보이던 것을 콤보로도 체감되게 */
  onShearDone: (combo: number) => void;
  /** 깎은 비율이 50 · 80%를 처음 넘는 순간 한 번씩 — 끝까지 깎기 전에도 작은 양털을 준다(2027-01-02 라이브 피드백 "80% 전까진 보상이 안 보인다") */
  onShearMilestone?: (pct: 50 | 80) => void;
  /** 섬 풀 서른여섯 포기의 벤 시각(ranchCare.grassCutAt) */
  grassCutAt: number[];
  /** 목동이 풀을 벴다 — 섬이 아는 벤 시각 전부(저장할 쪽이 합친다) */
  onGrassCut: (cutAt: number[]) => void;
  /** 자란 풀을 HAY_PER_FEED 포기 벨 때마다 — 곳간 채우기 보상 */
  onMowDone: (hay: number) => void;
  /** 풀 베기 단추를 누를 때마다 바뀐다 — 목동 둘레에 고리를 띄우고 안내한다 */
  mowCue: number;
  onBond: (label: string, x: number, y: number) => void;
  onStation: (id: PenStation) => void;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const propsRef = useRef(props);
  propsRef.current = props;
  const [size, setSize] = useState({ w: 360, h: 380 });
  const [hud, setHud] = useState<{ prog: number; combo: number; comboAt: number; hint: string; bondName: string }>({ prog: 0, combo: 0, comboAt: 0, hint: "", bondName: "" });
  // 자란 풀 수 글자는 시간이 지나면 바뀌니 10초마다 다시 그린다
  const [, setTick] = useState(0);
  useEffect(() => { const id = window.setInterval(() => setTick((n) => n + 1), 10_000); return () => window.clearInterval(id); }, []);

  const sim = useRef<{
    ents: Ent[]; parts: Part[]; t: number; last: number; mode: PenMode;
    cam: { x: number; y: number; z: number };
    bondId: number; bondProg: number; bondCool: number; press: { x: number; y: number; at: number; ent: Ent | null; down: boolean; moved: boolean } | null;
    puffs: Puff[]; shearDone: number; tickle: number; stroke: number; lastPt: { x: number; y: number; t: number } | null; basket: number;
    /** 50 · 80% 중간 보상을 이미 줬나(이번 판) */
    shearM50: boolean; shearM80: boolean;
    grassCut: number[]; cutBuf: number[]; cutFlushAt: number; ripeCut: number; drag: { dy: number } | null; cmd: boolean; cueAt: number; hPrev: { x: number; y: number } | null;
    tool: { x: number; y: number; on: boolean; ang: number };
    hudAt: number; butterflies: { x: number; y: number; ph: number; vx: number }[];
    chopPrev: number; camel: { x: number; y: number; to: 0 | 1; wait: number; face: 1 | -1; ph: number };
  } | null>(null);

  if (!sim.current) {
    const ents: Ent[] = [];
    let id = 1;
    const add = (kind: Kind, art: string, label: string, h: number, speed: number) => {
      const [x, y] = randWalk();
      ents.push({ id: id++, kind, art, label, x, y, tx: x, ty: y, face: Math.random() < 0.5 ? 1 : -1, h, speed, state: "idle", timer: Math.random() * 2, ph: Math.random() * 6, hop: 0, squash: 0, wiggle: 0 });
    };
    const sheep = Math.max(0, Math.min(SHEEP_DRAW_CAP, props.sheepCount));
    for (let i = 0; i < sheep; i++) addSheep(add, i);
    add("dog", "dog", "목양견", 0.075, 0.11);
    add("herder", "herder", "목동", 0.11, 0.05);
    add("mount", mountArt(props.mountId), props.mountName, 0.13, 0.04);
    if (props.petId && petArt(props.petId) !== "dog") add("pet", petArt(props.petId, props.petStage), props.petName, petH(props.petStage), 0.07);
    sim.current = {
      ents, parts: [], t: 0, last: 0, mode: props.mode,
      cam: { x: 0.5, y: 0.5, z: 1 },
      bondId: 0, bondProg: 0, bondCool: 0, press: null,
      puffs: [], shearDone: 0, tickle: 0, stroke: 0, lastPt: null, basket: 0, shearM50: false, shearM80: false,
      grassCut: [...props.grassCutAt], cutBuf: [], cutFlushAt: 0, ripeCut: 0, drag: null, cmd: false, cueAt: -9, hPrev: null,
      tool: { x: 0, y: 0, on: false, ang: 0 },
      hudAt: 0,
      chopPrev: 0, camel: { x: CHORE.camelA[0], y: CHORE.camelA[1], to: 1, wait: 2, face: 1, ph: 0 },
      butterflies: Array.from({ length: 3 }, (_, i) => ({ x: 0.3 + i * 0.2, y: 0.45 + (i % 2) * 0.1, ph: i * 2, vx: (i % 2 ? -1 : 1) * 0.02 })),
    };
  }

  // 탈것 · 펫 그림이 바뀌면 따라 바꾼다
  useEffect(() => {
    const S = sim.current!;
    for (const e of S.ents) {
      if (e.kind === "mount") { e.art = mountArt(props.mountId); e.label = props.mountName; }
      if (e.kind === "pet") { e.art = petArt(props.petId, props.petStage); e.label = props.petName; e.h = petH(props.petStage); }
    }
  }, [props.mountId, props.petId, props.mountName, props.petName, props.petStage]);

  // 목장 양 수가 바뀌면(출정에서 데려옴 등) 섬의 양도 따라 늘고 준다
  useEffect(() => {
    const S = sim.current!, want = Math.max(0, Math.min(SHEEP_DRAW_CAP, props.sheepCount));
    const flock = () => S.ents.filter((e) => e.kind === "sheep" || e.kind === "lamb");
    let id = Math.max(0, ...S.ents.map((e) => e.id)) + 1;
    const add = (kind: Kind, art: string, label: string, h: number, speed: number) => {
      const [x, y] = randWalk();
      S.ents.push({ id: id++, kind, art, label, x, y, tx: x, ty: y, face: Math.random() < 0.5 ? 1 : -1, h, speed, state: "idle", timer: Math.random() * 2, ph: Math.random() * 6, hop: 1, squash: 0, wiggle: 0 });
    };
    while (flock().length < want) addSheep(add, flock().length);
    while (flock().length > want) { const last = flock().pop()!; S.ents.splice(S.ents.indexOf(last), 1); }
  }, [props.sheepCount]);

  // 저장된 벤 시각을 받는다 — 아직 저장 안 된 방금 벤 포기는 더 늦은 시각이 이긴다
  useEffect(() => {
    const S = sim.current!;
    S.grassCut = props.grassCutAt.map((v, i) => Math.max(v, S.grassCut[i] ?? 0));
  }, [props.grassCutAt]);

  useEffect(() => { if (props.mowCue > 0) sim.current!.cueAt = sim.current!.t; }, [props.mowCue]);

  // 장면이 바뀔 때 판을 새로 깐다
  useEffect(() => {
    const S = sim.current!;
    S.mode = props.mode;
    S.parts = [];
    if (props.mode === "shear") {
      // 털 뭉치 — 털 깎은 양 그림의 몸통(타원) 위에 엇갈린 격자로
      const puffs: Puff[] = [];
      for (let gy = 0; gy < 10; gy++) for (let gx = 0; gx < 13; gx++) {
        const x = 0.04 + gx * 0.058 + (gy % 2) * 0.029 + (Math.random() - 0.5) * 0.015, y = 0.1 + gy * 0.052 + (Math.random() - 0.5) * 0.015;
        const dx = (x - 0.38) / 0.35, dy = (y - 0.35) / 0.25;
        if (dx * dx + dy * dy <= 1) puffs.push({ x, y, r: 0.056 + Math.random() * 0.02, gone: false, shade: Math.random() });
      }
      puffs.sort((a, b) => a.y - b.y);
      S.puffs = puffs; S.shearDone = 0; S.tickle = 0; S.stroke = 0; S.basket = 0; S.shearM50 = false; S.shearM80 = false;
      setHud((h) => ({ ...h, prog: 0, combo: 0, hint: "양을 문지르면 지나간 자리만 털이 벗겨져요" }));
    }
    if (props.mode === "bond") {
      let target = S.ents.find((e) => e.id === S.bondId);
      if (!target) target = S.ents.find((e) => e.kind === "mount") ?? S.ents.find((e) => e.kind === "lamb")!;
      S.bondId = target.id; S.bondProg = 0;
      target.state = "bond"; target.timer = 0;
      setHud((h) => ({ ...h, bondName: target!.label, hint: "꾹 누르고 있으면 하트가 차올라요" }));
    } else {
      for (const e of S.ents) if (e.state === "bond") { e.state = "idle"; e.timer = 1; }
      if (props.mode === "home") S.bondId = 0;
    }
  }, [props.mode]);

  // 크기
  useEffect(() => {
    const el = wrapRef.current; if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    setSize({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);

  /* ── 좌표 ── */
  const geo = () => {
    const W = wrapRef.current?.clientWidth ?? size.w, H = wrapRef.current?.clientHeight ?? size.h;
    const S = Math.min(W * 1.06, H * 1.04);
    return { W, H, S };
  };
  /** 털 깎기 — 양 그림 자리 */
  const shearGeo = (W: number, H: number) => {
    const sh = img("sheep-shorn"), ar = ok(sh) ? sh.naturalWidth / sh.naturalHeight : 1.1;
    const w = Math.min(W * 0.66, H * 0.46 * ar), h = w / ar;
    return { x: W * 0.46 - w / 2, y: H * 0.6 - h, w, h };
  };

  /* ── 효과 ── */
  const burst = (kind: Part["kind"], x: number, y: number, n: number, opt: Partial<Part> = {}) => {
    const S = sim.current!;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = 40 + Math.random() * 120;
      const colors: Record<string, string[]> = { heart: ["#ff7aa2", "#ff9fbf", "#ffb3c8"], wool: ["#fffaf0", "#f4ead6"], grass: ["#7fc34a", "#9bd55c", "#5fa23a", "#c8e37a"], spark: ["#fff6b0", "#ffffff"], dust: ["#efe2c2"], dirt: ["#7a5230", "#9a6a3a", "#5d3c20"], hay: ["#e8c25a", "#d9a93a"], smoke: ["#ffffff"] };
      const cs = colors[kind];
      S.parts.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (kind === "heart" ? 60 : kind === "grass" || kind === "dirt" ? 120 : 20),
        g: kind === "heart" || kind === "spark" || kind === "smoke" ? -20 : kind === "wool" ? 60 : 380,
        life: 0, max: kind === "heart" ? 1.2 : kind === "smoke" ? 2.6 : 0.8 + Math.random() * 0.4,
        kind, size: kind === "heart" ? 9 + Math.random() * 5 : kind === "wool" ? 7 + Math.random() * 6 : 3 + Math.random() * 3,
        rot: Math.random() * 6, vr: (Math.random() - 0.5) * 12, color: cs[i % cs.length], ...opt,
      });
    }
  };

  /* ── 누르기 ── */
  useEffect(() => {
    const cv = canvasRef.current; if (!cv) return;
    const pt = (ev: PointerEvent) => { const r = cv.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; };
    const toScreen = (nx: number, ny: number) => { const S = sim.current!, g = geo(); return { x: g.W / 2 + (nx - S.cam.x) * g.S * S.cam.z, y: g.H / 2 + (ny - S.cam.y) * g.S * S.cam.z }; };
    const hitEnt = (x: number, y: number) => {
      const S = sim.current!, g = geo();
      let best: Ent | null = null, bd = 1e9;
      for (const e of S.ents) {
        const p = toScreen(e.x, e.y), hh = e.h * g.S * S.cam.z, ww = hh * 1.1;
        if (x > p.x - ww / 2 && x < p.x + ww / 2 && y > p.y - hh && y < p.y + 4) { const d = Math.abs(y - (p.y - hh / 2)); if (d < bd) { bd = d; best = e; } }
      }
      return best;
    };
    /** 화면 점 → 섬 좌표(발 자리) */
    const toIsland = (x: number, y: number) => { const S = sim.current!, g = geo(); return { x: S.cam.x + (x - g.W / 2) / (g.S * S.cam.z), y: S.cam.y + (y - g.H / 2) / (g.S * S.cam.z) }; };
    const herder = () => sim.current!.ents.find((e) => e.kind === "herder")!;
    const hitPoop = (x: number, y: number) => {
      const g = geo();
      for (const pp of propsRef.current.poops) {
        const p = toScreen(...poopPos(pp));
        if (Math.hypot(x - p.x, y - p.y) < Math.max(18, 0.03 * g.S)) return pp;
      }
      return null;
    };
    // 털 깎기 · 풀 베기 — 지나간 자리
    const shearAt = (x: number, y: number) => {
      const S = sim.current!, g = geo(), sg = shearGeo(g.W, g.H), now = S.t;
      if (S.tickle > now) return;
      const brush = sg.w * 0.075;
      let n = 0;
      for (const p of S.puffs) {
        if (p.gone) continue;
        const px = sg.x + p.x * sg.w, py = sg.y + p.y * sg.h;
        if (Math.hypot(px - x, py - y) < brush + p.r * sg.w * 0.4) {
          p.gone = true; n++;
          // 털 뭉치가 바구니로 날아간다
          S.parts.push({ x: px, y: py, vx: (Math.random() - 0.5) * 80, vy: -140 - Math.random() * 80, g: 0, life: 0, max: 0.9, kind: "wool", size: p.r * sg.w * 0.55, rot: 0, vr: (Math.random() - 0.5) * 4, color: "#fffaf0", tx: g.W * 0.82, ty: g.H * 0.8 });
        }
      }
      if (n) {
        S.stroke += n;
        burst("spark", x, y, 1);
        const left = S.puffs.filter((p) => !p.gone).length;
        const prog = 1 - left / Math.max(1, S.puffs.length);
        if (S.stroke >= 9 && S.stroke - n < 9) setHud((h) => ({ ...h, combo: 2, comboAt: Date.now() }));
        if (S.stroke >= 18 && S.stroke - n < 18) setHud((h) => ({ ...h, combo: 3, comboAt: Date.now() }));
        setHud((h) => ({ ...h, prog }));
        // 2027-01-02 라이브 피드백 "80% 전까진 보상이 안 보인다" — 다 깎기 전에도 50 · 80%를 처음 넘는 순간 작은 양털을 준다
        if (prog >= 0.5 && !S.shearM50) { S.shearM50 = true; propsRef.current.onShearMilestone?.(50); }
        if (prog >= 0.8 && !S.shearM80) { S.shearM80 = true; propsRef.current.onShearMilestone?.(80); }
        if (prog >= 0.94 && !S.shearDone) {
          S.shearDone = now;
          for (const p of S.puffs) if (!p.gone) { p.gone = true; burst("wool", sg.x + p.x * sg.w, sg.y + p.y * sg.h, 1); }
          burst("spark", sg.x + sg.w * 0.5, sg.y + sg.h * 0.3, 14);
          burst("heart", sg.x + sg.w * 0.8, sg.y + sg.h * 0.1, 5);
          setHud((h) => ({ ...h, prog: 1, hint: "다 깎았어요!" }));
          // 콤보(9 · 18번 이상 연속 적중 = 2 · 3단)를 끝 보상에도 반영 — 2027-01-02 "콤보 보너스가 완료 뒤에도 유지돼야"
          const combo = S.stroke >= 18 ? 3 : S.stroke >= 9 ? 2 : 1;
          window.setTimeout(() => propsRef.current.onShearDone(combo), 1100);
        }
      }
    };
    const down = (ev: PointerEvent) => {
      const S = sim.current!, p = pt(ev);
      try { cv.setPointerCapture(ev.pointerId); } catch { /* 합성 이벤트 */ }
      S.tool = { x: p.x, y: p.y, on: true, ang: 0 };
      S.lastPt = { ...p, t: performance.now() };
      S.stroke = 0;
      const mode = propsRef.current.mode;
      // 교감 중엔 어디를 눌러도 그 동물을 쓰다듬는다
      if (mode === "home" || mode === "bond") S.press = { ...p, at: performance.now(), ent: mode === "bond" ? S.ents.find((e) => e.id === S.bondId) ?? null : hitEnt(p.x, p.y), down: true, moved: false };
      if (mode === "shear") shearAt(p.x, p.y);
      // 풀밭 아무 곳이나 끌어도 목동이 따라가며 풀을 벤다(2026-12-31 풀 베기 속도/조작감 개편)
      if (mode === "home" && (!S.press?.ent || S.press.ent.kind === "herder")) {
        const h = herder(), q = toIsland(p.x, p.y);
        S.drag = { dy: S.press?.ent?.kind === "herder" ? h.y - q.y : 0 };
        S.cmd = false;
      }
    };
    const move = (ev: PointerEvent) => {
      const S = sim.current!, p = pt(ev), mode = propsRef.current.mode;
      const lp = S.lastPt, now = performance.now();
      if (S.tool.on) S.tool.ang = lp ? Math.atan2(p.y - lp.y, p.x - lp.x) : 0;
      S.tool.x = p.x; S.tool.y = p.y;
      if (!S.tool.on) return;
      if (S.press && Math.hypot(p.x - S.press.x, p.y - S.press.y) > 10) S.press.moved = true;
      if (S.drag && S.press?.moved) {
        const h = herder(), q = toIsland(p.x, p.y), [nx, ny] = clampWalk(q.x, q.y + S.drag.dy);
        if (Math.abs(nx - h.x) > 0.001) h.face = nx > h.x ? 1 : -1;
        h.x = nx; h.y = ny; h.tx = nx; h.ty = ny; h.state = "walk"; h.timer = 3;
      }
      if (lp) {
        const dist = Math.hypot(p.x - lp.x, p.y - lp.y), speed = dist / Math.max(1, now - lp.t) * 1000;
        // 지나간 길을 촘촘히 — 빠르게 그어도 빈칸이 안 생기게
        const steps = Math.max(1, Math.ceil(dist / 8));
        if (mode === "shear") {
          if (speed > 2600 && S.tickle < S.t) {
            S.tickle = S.t + 0.45; S.stroke = 0;
            setHud((h) => ({ ...h, hint: "너무 빠르면 간지러워해요. 천천히 문질러요" }));
          }
          for (let s = 1; s <= steps; s++) shearAt(lp.x + ((p.x - lp.x) * s) / steps, lp.y + ((p.y - lp.y) * s) / steps);
        }
      }
      S.lastPt = { ...p, t: now };
    };
    const up = (ev: PointerEvent) => {
      const S = sim.current!, p = pt(ev), mode = propsRef.current.mode;
      S.tool.on = false; S.lastPt = null;
      const pr = S.press; S.press = null;
      if (S.drag) {
        S.drag = null;
        if (pr?.moved) {
          const h = herder(); h.state = "idle"; h.timer = 4; return;
        }
      }
      if (!pr) return;
      const held = performance.now() - pr.at;
      if (mode === "home" && !pr.moved) {
        if (pr.ent && held < 380) {
          // 짧게 — 깡총 + 하트 두 개
          pr.ent.hop = 1; pr.ent.state = "idle"; pr.ent.timer = 1.2;
          const s = toScreen(pr.ent.x, pr.ent.y), g = geo();
          burst("heart", s.x, s.y - pr.ent.h * g.S, 2);
          return;
        }
        if (!pr.ent) {
          const pp = hitPoop(p.x, p.y);
          if (pp) { burst("spark", p.x, p.y, 8); burst("dust", p.x, p.y, 6); propsRef.current.onCleanPoop(pp.id); return; }
          // 빈 풀밭을 누르면 목동이 그리로 걸어간다(지나가며 풀을 벤다)
          const q = toIsland(p.x, p.y), [tx, ty] = clampWalk(q.x, q.y), h = herder();
          h.tx = tx; h.ty = ty; h.state = "walk"; S.cmd = true; burst("spark", p.x, p.y, 3);
        }
      }
    };
    cv.addEventListener("pointerdown", down);
    cv.addEventListener("pointermove", move);
    cv.addEventListener("pointerup", up);
    cv.addEventListener("pointercancel", up);
    return () => { cv.removeEventListener("pointerdown", down); cv.removeEventListener("pointermove", move); cv.removeEventListener("pointerup", up); cv.removeEventListener("pointercancel", up); };
  }, []);

  /* ── 그리기 ── */
  useEffect(() => {
    const cv = canvasRef.current; if (!cv) return;
    const ctx = cv.getContext("2d"); if (!ctx) return;
    let raf = 0;
    const reduce = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

    const frame = (ms: number) => {
      raf = requestAnimationFrame(frame);
      const S = sim.current!;
      const dt = Math.min(0.05, S.last ? (ms - S.last) / 1000 : 0.016);
      S.last = ms; S.t += dt;
      const t = S.t;
      const dpr = Math.min(3, window.devicePixelRatio || 1);
      const g = geo();
      const W = g.W, H = g.H;
      if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      const mode = S.mode;

      // 하늘
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, "#9fd3f0"); sky.addColorStop(0.65, "#d9f0fa"); sky.addColorStop(1, "#eef8e8");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
      drawClouds(ctx, W, H, t);

      if (mode === "home" || mode === "bond") drawIsland(ctx, S, g, t, dt, reduce);
      else drawShear(ctx, S, g, t);

      // 효과 알갱이
      for (let i = S.parts.length - 1; i >= 0; i--) {
        const p = S.parts[i];
        p.life += dt;
        if (p.life >= p.max) { S.parts.splice(i, 1); continue; }
        if (p.tx !== undefined && p.ty !== undefined) {
          // 바구니로 — 포물선
          const k = Math.min(1, dt * 4.5); p.x += (p.tx - p.x) * k; p.y += (p.ty - p.y) * k + p.vy * dt * (1 - p.life / p.max); p.vy += 220 * dt;
        } else { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - dt * 1.6; }
        p.rot += p.vr * dt;
        drawPart(ctx, p);
      }
      // 도구 — 가위가 손가락을 따라간다
      if (mode === "shear" && S.tool.on) {
        const tool = img("shears");
        if (ok(tool)) {
          const th = Math.min(W, H) * 0.2, tw = th * (tool.naturalWidth / tool.naturalHeight);
          ctx.save(); ctx.translate(S.tool.x, S.tool.y); ctx.rotate(Math.sin(t * 30) * 0.08 + 0.3);
          ctx.drawImage(tool, -tw * 0.3, -th * 0.85, tw, th); ctx.restore();
        }
      }
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  /* 섬 장면 (A · D) */
  function drawIsland(ctx: CanvasRenderingContext2D, S: NonNullable<typeof sim.current>, g: { W: number; H: number; S: number }, t: number, dt: number, reduce: boolean) {
    const { W, H } = g;
    // 카메라 — 교감은 그 동물 쪽으로 다가간다
    const tgt = S.mode === "bond" ? S.ents.find((e) => e.id === S.bondId) : null;
    const want = tgt ? { x: tgt.x + 0.02, y: tgt.y - tgt.h * 0.6, z: Math.min(3, 0.3 / Math.max(0.06, tgt.h)) } : { x: 0.5, y: 0.5, z: 1 };
    const k = 1 - Math.exp(-dt * 4);
    S.cam.x += (want.x - S.cam.x) * k; S.cam.y += (want.y - S.cam.y) * k; S.cam.z += (want.z - S.cam.z) * k;
    const z = S.cam.z, sc = g.S * z;
    const floatY = reduce ? 0 : Math.sin(t * 0.8) * 3;
    const sx = (nx: number) => W / 2 + (nx - S.cam.x) * sc, sy = (ny: number) => H / 2 + (ny - S.cam.y) * sc + floatY;
    const bg = img("island");
    if (ok(bg)) ctx.drawImage(bg, sx(0), sy(0), sc, sc);
    else { ctx.fillStyle = "#7cb257"; ctx.beginPath(); ctx.ellipse(W / 2, H * 0.55, W * 0.42, H * 0.22, 0, 0, Math.PI * 2); ctx.fill(); }
    // 게르 굴뚝 연기
    // 연기 알갱이는 화면 좌표라 카메라가 움직이는 교감 중엔 피우지 않는다
    if (!reduce && !tgt && Math.random() < dt * 1.6) S.parts.push({ x: sx(SMOKE.x), y: sy(SMOKE.y), vx: 6, vy: -18, g: -4, life: 0, max: 2.6, kind: "smoke", size: 5 * z, rot: 0, vr: 0, color: "#ffffff" });

    // 목동 — 끌거나(drag) 누른 곳으로 걸어가는(cmd) 동안 지나간 자리의 자란 풀을 베고 가까운 양을 비켜 세운다
    const hd = S.ents.find((e) => e.kind === "herder");
    const steering = !!hd && (!!S.drag || S.cmd);
    if (hd && steering && !tgt) {
      const now = Date.now();
      // 지난 프레임 자리에서 지금 자리까지 지나간 선 전체를 벤다(빠르게 끌어도 건너뛰지 않게)
      const a = S.hPrev ?? { x: hd.x, y: hd.y }, bx = hd.x - a.x, by = (hd.y - a.y) * 1.6, bl = bx * bx + by * by;
      for (let i = 0; i < GRASS_POS.length; i++) {
        const [gx, gy] = GRASS_POS[i], px = gx - a.x, py = (gy - a.y) * 1.6;
        const u = bl > 0 ? Math.max(0, Math.min(1, (px * bx + py * by) / bl)) : 0;
        if (Math.hypot(px - u * bx, py - u * by) > 0.115) continue;
        const grown = grassGrowth(S.grassCut[i], now);
        if (grown < 0.32) continue;
        S.grassCut[i] = now; S.cutBuf.push(i);
        burst("grass", sx(gx), sy(gy) - 0.012 * sc, 6);
        if (grown >= 0.32 && ++S.ripeCut % HAY_PER_FEED === 0) { burst("hay", sx(hd.x), sy(hd.y) - hd.h * sc, 10); propsRef.current.onMowDone(HAY_PER_FEED); }
      }
      for (const e of S.ents) {
        if (e === hd || (e.kind !== "sheep" && e.kind !== "lamb") || e.state === "bond") continue;
        const dx = e.x - hd.x, dy = (e.y - hd.y) * 1.6, d = Math.hypot(dx, dy);
        if (d > 0.075 || d < 1e-4) continue;
        const ux = dx / d, uy = dy / d / 1.6, nx = e.x + ux * 0.1, ny = e.y + uy * 0.1;
        const [tx, ty] = inPoly(nx, ny, WALK) ? [nx, ny] : randWalk();
        if (e.state !== "walk" || Math.hypot(e.tx - tx, e.ty - ty) > 0.03) { e.tx = tx; e.ty = ty; e.state = "walk"; e.wiggle = 1; if (Math.random() < 0.3) e.hop = 1; }
        e.x += ux * dt * 0.05; e.y += uy * dt * 0.05;   // 바로 밀려나기 시작
      }
    }
    S.hPrev = hd && steering ? { x: hd.x, y: hd.y } : null;
    if (S.cutBuf.length && S.t - S.cutFlushAt > 0.4) { propsRef.current.onGrassCut([...S.grassCut]); S.cutBuf = []; S.cutFlushAt = S.t; }

    // 동물 움직이기
    for (const e of S.ents) {
      e.ph += dt * (e.state === "walk" ? 9 : 2);
      if (e === hd && S.drag) continue;   // 끄는 동안은 손가락을 따른다
      e.hop = Math.max(0, e.hop - dt * 2.4);
      e.wiggle = Math.max(0, e.wiggle - dt * 3);
      if (e.state === "bond") {
        e.squash += ((S.press?.down && S.press.ent === e ? 1 : 0) - e.squash) * Math.min(1, dt * 12);
        continue;
      }
      e.timer -= dt;
      if (e.state === "walk") {
        const dx = e.tx - e.x, dy = e.ty - e.y, d = Math.hypot(dx, dy);
        if (d < 0.006) {
          e.state = e.kind === "sheep" && Math.random() < 0.6 ? "graze" : "idle";
          e.timer = 1.5 + Math.random() * 3.5;
          if (e === hd && S.cmd) { S.cmd = false; e.timer = 5; }
        } else {
          const v = (e === hd && S.cmd ? 0.28 : e.wiggle > 0 ? e.speed * 2.2 : e.speed) * dt;
          e.x += (dx / d) * Math.min(v, d); e.y += (dy / d) * Math.min(v, d);
          if (Math.abs(dx) > 0.002) e.face = dx > 0 ? 1 : -1;
          if (Math.random() < dt * 2) S.parts.push({ x: sx(e.x) - e.face * 6, y: sy(e.y), vx: -e.face * 10, vy: -6, g: -6, life: 0, max: 0.6, kind: "dust", size: 3 * z, rot: 0, vr: 0, color: "#efe2c2" });
        }
      } else if (e.timer <= 0) {
        // 다음 목적지 — 목양견은 양 곁으로, 아기 양은 엄마 양 곁으로
        let [x, y] = randWalk();
        if (e.kind === "dog" || e.kind === "lamb") {
          const sh = S.ents.filter((o) => o.kind === "sheep"); const o = sh[Math.floor(Math.random() * sh.length)];
          if (o) { x = Math.max(0.2, Math.min(0.8, o.x + (Math.random() - 0.5) * 0.1)); y = Math.max(0.4, Math.min(0.68, o.y + 0.02)); }
          if (!inPoly(x, y, WALK)) [x, y] = randWalk();
        }
        e.tx = x; e.ty = y; e.state = "walk";
      }
    }
    // 나비
    if (!reduce) for (const b of S.butterflies) {
      b.ph += dt * 14; b.x += b.vx * dt; b.y += Math.sin(t * 1.3 + b.ph * 0.1) * 0.01 * dt;
      if (b.x < 0.2 || b.x > 0.8) b.vx *= -1;
    }

    // 깊이 순서로 그리기 — 오물 · 동물 · 일꾼 · 나비
    const list: { y: number; fn: () => void }[] = [];
    // 교감 중엔 카메라가 움직이니 화면 좌표 알갱이(젖 방울 · 나뭇조각)를 피우지 않는다
    drawChores(ctx, S, list, sx, sy, sc, t, dt, reduce, !!tgt);
    // 풀 포기 — 자란 만큼 키가 크다. 벤 자리는 밝은 잔디 마름모가 깔리고 다시 자라며 옅어진다
    {
      const now = Date.now(), bw = 0.085 * sc, bh = 0.06 * sc, hw = 0.033 * sc, hh = 0.021 * sc;
      // 벤 자리는 바닥이라 동물 · 풀보다 먼저 깐다
      for (let i = 0; i < GRASS_POS.length; i++) {
        const k = grassGrowth(S.grassCut[i], now); if (k >= 1) continue;
        const x = sx(GRASS_POS[i][0]), y = sy(GRASS_POS[i][1]);
        ctx.save(); ctx.globalAlpha = (1 - k) * 0.85;
        ctx.beginPath(); ctx.moveTo(x, y - hh); ctx.lineTo(x + hw, y); ctx.lineTo(x, y + hh); ctx.lineTo(x - hw, y); ctx.closePath();
        ctx.fillStyle = "#cfe68a"; ctx.fill(); ctx.clip();
        ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 2;
        for (let d = -1; d <= 1; d++) { ctx.beginPath(); ctx.moveTo(x - hw + d * hw * 0.6, y - hh); ctx.lineTo(x + d * hw * 0.6, y + hh); ctx.stroke(); }
        ctx.restore();
      }
      for (let i = 0; i < GRASS_POS.length; i++) {
        const [gx, gy] = GRASS_POS[i], k = grassGrowth(S.grassCut[i], now);
        if (k < 0.12) continue;
        list.push({ y: gy - 0.004, fn: () => grassBlades(ctx, sx(gx), sy(gy), bw, bh, t, k, i * 7 + 3) });
      }
    }
    for (const pp of propsRef.current.poops) {
      const [px, py] = poopPos(pp);
      list.push({ y: py, fn: () => drawDung(ctx, sx(px), sy(py), 0.022 * sc, t) });
    }
    for (const e of S.ents) {
      // 교감 중 그 동물 앞을 가리는 아이는 옅게
      const hide = tgt && e !== tgt && e.y > tgt.y && Math.abs(e.x - tgt.x) < 0.1 && e.y - tgt.y < 0.12;
      list.push({ y: e.y, fn: () => { if (hide) ctx.globalAlpha = 0.3; drawEnt(ctx, e, sx(e.x), sy(e.y), e.h * sc, t, S); ctx.globalAlpha = 1; } });
    }
    list.sort((a, b) => a.y - b.y);
    for (const d of list) d.fn();
    if (!reduce) for (const b of S.butterflies) drawButterfly(ctx, sx(b.x), sy(b.y - 0.06), 5 * z, b.ph, b.vx > 0);
    // 풀 베기 단추 — 목동 발밑에 3초 동안 고리
    if (hd && !tgt && t - S.cueAt < 3) {
      const a = 1 - (t - S.cueAt) / 3, r = (0.05 + Math.sin(t * 6) * 0.006) * sc;
      ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = "#fff6b0"; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(sx(hd.x), sy(hd.y), r, r * 0.45, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }

    // 교감 — 누르고 있으면 차오르는 고리 · 하트
    if (tgt) {
      const px = sx(tgt.x), py = sy(tgt.y), hh = tgt.h * sc;
      const pressing = !!(S.press?.down && S.press.ent === tgt);
      S.bondCool = Math.max(0, S.bondCool - dt);
      if (pressing && S.bondCool <= 0) {
        S.bondProg = Math.min(1, S.bondProg + dt / 1.3);
        if (Math.random() < dt * 9) burst("heart", px + (Math.random() - 0.5) * hh * 0.6, py - hh * 0.8, 1);
        if (S.bondProg >= 1) {
          S.bondProg = 0; S.bondCool = 0.8; tgt.hop = 1;
          burst("heart", px, py - hh * 0.7, 10); burst("spark", px, py - hh * 0.9, 8);
          propsRef.current.onBond(tgt.label, (px / W) * 100, ((py - hh) / H) * 100);
        }
      } else if (!pressing) S.bondProg = Math.max(0, S.bondProg - dt * 0.8);
      if (S.bondProg > 0) {
        ctx.save(); ctx.lineWidth = 5; ctx.strokeStyle = "rgba(255,255,255,.55)";
        ctx.beginPath(); ctx.arc(px, py - hh * 1.12, 16, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = "#ff7aa2"; ctx.beginPath(); ctx.arc(px, py - hh * 1.12, 16, -Math.PI / 2, -Math.PI / 2 + S.bondProg * Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
    }
    // 길게 누르면 교감으로 — 목동은 끌어서 풀을 베는 아이라 빠진다
    const pr = S.press;
    if (S.mode === "home" && pr?.down && pr.ent && pr.ent.kind !== "herder" && !pr.moved && performance.now() - pr.at > 420) {
      S.bondId = pr.ent.id; S.press = { ...pr, down: true };
      propsRef.current.onMode("bond");
    }
  }

  /* 털 깎기 (B) */
  function drawShear(ctx: CanvasRenderingContext2D, S: NonNullable<typeof sim.current>, g: { W: number; H: number; S: number }, t: number) {
    const { W, H } = g;
    // 섬을 크게 깔고 밝게 눌러 뒤로 민다
    const bg = img("island"), z = 2.4, sc = g.S * z, st = STATIONS[0];
    if (ok(bg)) ctx.drawImage(bg, W / 2 - st.x * sc, H * 0.62 - st.y * sc, sc, sc);
    const fog = ctx.createLinearGradient(0, 0, 0, H);
    fog.addColorStop(0, "rgba(235,248,255,.55)"); fog.addColorStop(1, "rgba(235,248,220,.35)");
    ctx.fillStyle = fog; ctx.fillRect(0, 0, W, H);
    const sg = shearGeo(W, H);
    // 의자
    const bench = img("bench");
    // 의자 윗판(그림 위에서 28%)이 양 발 높이에 오게
    if (ok(bench)) { const bw = sg.w * 1.0, bh = bw * (bench.naturalHeight / bench.naturalWidth); ctx.drawImage(bench, sg.x + sg.w * 0.42 - bw / 2, sg.y + sg.h * 0.9 - bh * 0.22, bw, bh); }
    // 바구니 — 털이 찰수록 위로 수북이
    const basket = img("basket"), filled = S.puffs.filter((p) => p.gone).length / Math.max(1, S.puffs.length);
    if (ok(basket)) { const bw = W * 0.26, bh = bw * (basket.naturalHeight / basket.naturalWidth); ctx.drawImage(basket, W * 0.82 - bw / 2, H * 0.8 - bh * 0.55, bw, bh); }
    for (let i = 0; i < Math.round(filled * 9); i++) puff(ctx, W * 0.82 + ((i % 3) - 1) * W * 0.045, H * 0.8 - bh0(W) - Math.floor(i / 3) * W * 0.02, W * 0.03, 0.5);
    // 양 — 깎은 그림 위에 남은 털 뭉치
    const wig = S.tickle > t ? Math.sin(t * 60) * 0.03 : 0;
    const happy = S.shearDone ? Math.max(0, Math.sin((t - S.shearDone) * 9)) * 0.06 : 0;
    const breathe = 1 + Math.sin(t * 2.2) * 0.012;
    ctx.save();
    ctx.translate(sg.x + sg.w / 2, sg.y + sg.h);
    ctx.rotate(wig);
    ctx.scale(1, breathe);
    ctx.translate(0, -happy * sg.h);
    const sh = img("sheep-shorn");
    if (ok(sh)) {
      ctx.drawImage(sh, -sg.w / 2, -sg.h, sg.w, sg.h);
    } else {
      // 이미지 디코딩 전에도 양 몸통이 보이도록 폴백 실루엣(빈 하늘색 화면 방지)
      ctx.fillStyle = "#f2dec4";
      ctx.strokeStyle = "#5c4028";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, -sg.h * 0.45, sg.w * 0.34, sg.h * 0.26, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#4b3828";
      ctx.beginPath();
      ctx.ellipse(-sg.w * 0.3, -sg.h * 0.56, sg.w * 0.12, sg.h * 0.12, -0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const p of S.puffs) if (!p.gone) puff(ctx, -sg.w / 2 + p.x * sg.w, -sg.h + p.y * sg.h, p.r * sg.w, p.shade);
    ctx.restore();

    // 내 동행 펫도 곁에서 같이 — 2027-01-01 사용자 "털깎기가 양만 하는게 아니고 내가 실제 키우는 펫들도 같이하면"
    // 깎는 동안 옆에 앉아 구경하다가, 다 깎으면 양과 같이 깡총
    if (props.petId) {
      const pArt = petArt(props.petId, props.petStage);
      const ph = sg.h * 0.32;
      const px = sg.x + sg.w * 0.02, py = sg.y + sg.h * 1.03;
      const pHop = S.shearDone ? Math.max(0, Math.sin((t - S.shearDone) * 7)) * ph * 0.18 : 0;
      const pBreathe = Math.sin(t * 2.4 + 1) * 0.015;
      drawSprite(ctx, pArt, px, py, ph, -1, pHop, pBreathe, Math.sin(t * 1.6) * 0.02);
    }
  }

  /* 일감 자리 일꾼 (E) */
  function drawChores(ctx: CanvasRenderingContext2D, S: NonNullable<typeof sim.current>, list: { y: number; fn: () => void }[], sx: (n: number) => number, sy: (n: number) => number, sc: number, t: number, dt: number, reduce: boolean, noParts: boolean) {
    const C = CHORE;
    // 양젖 짜기 — 야크는 숨 쉬고 가끔 무게를 옮긴다 · 아이는 두 손을 번갈아 당기듯 들썩 · 젖 방울이 통으로
    const milkPh = reduce ? 0 : t * 3.6;
    list.push({ y: C.yak.y, fn: () => drawSprite(ctx, "w-yak", sx(C.yak.x), sy(C.yak.y), C.yak.h * sc, 1, 0, Math.sin(t * 1.7) * 0.012, reduce ? 0 : Math.sin(t * 0.37) * 0.012) });
    list.push({ y: C.pail.y, fn: () => drawSprite(ctx, "w-pail", sx(C.pail.x), sy(C.pail.y), C.pail.h * sc, 1, 0, 0, 0) });
    list.push({ y: C.milker.y, fn: () => drawSprite(ctx, "w-milker", sx(C.milker.x), sy(C.milker.y), C.milker.h * sc, 1, 0, Math.max(0, Math.sin(milkPh)) * -0.035, Math.sin(milkPh) * 0.03) });
    if (!reduce && !noParts && Math.random() < dt * 2.4) S.parts.push({ x: sx(C.pail.x) + (Math.random() - 0.5) * 3, y: sy(C.pail.y) - C.yak.h * sc * 0.42, vx: 0, vy: 10, g: 260, life: 0, max: 0.22, kind: "dust", size: 1.6 * (sc / 600) + 1, rot: 0, vr: 0, color: "#ffffff" });
    // 장작 패기 — 1.8초에 한 번: 천천히 들어 올렸다가 빠르게 내리친다 · 내리치는 순간 나뭇조각이 튀고 그루터기가 움찔
    const T = 1.8, p = reduce ? 0.9 : (t % T) / T;
    const ease = (x: number) => x * x * (3 - 2 * x);
    const ang = p < 0.55 ? 0.85 - ease(p / 0.55) * 2.95 : p < 0.7 ? -2.1 : p < 0.78 ? -2.1 + ((p - 0.7) / 0.08) * 2.95 : 0.85;
    const lean = p < 0.55 ? -0.05 * ease(p / 0.55) : p < 0.7 ? -0.05 : p < 0.78 ? -0.05 + ((p - 0.7) / 0.08) * 0.12 : 0.07 * (1 - (p - 0.78) / 0.22);
    const hit = p >= 0.78 && S.chopPrev < 0.78;
    S.chopPrev = p;
    const stumpBump = p >= 0.78 && p < 0.86 ? (0.86 - p) / 0.08 : 0;
    if (hit && !noParts) {
      const bx = sx(C.stump.x), by = sy(C.stump.y) - C.stump.h * sc * 0.9;
      for (let i = 0; i < 5; i++) S.parts.push({ x: bx, y: by, vx: (Math.random() - 0.3) * 120, vy: -90 - Math.random() * 90, g: 380, life: 0, max: 0.7, kind: "hay", size: 2 + Math.random() * 2, rot: Math.random() * 3, vr: (Math.random() - 0.5) * 12, color: Math.random() < 0.5 ? "#d9b27a" : "#b8864e" });
      S.parts.push({ x: bx, y: by + 4, vx: 0, vy: -10, g: 0, life: 0, max: 0.4, kind: "dust", size: 6, rot: 0, vr: 0, color: "#efe2c2" });
    }
    list.push({ y: C.pile.y, fn: () => drawSprite(ctx, "w-woodpile", sx(C.pile.x), sy(C.pile.y), C.pile.h * sc, 1, 0, 0, 0) });
    list.push({ y: C.stump.y, fn: () => drawSprite(ctx, "w-stump", sx(C.stump.x), sy(C.stump.y), C.stump.h * sc, 1, 0, -stumpBump * 0.06, 0, stumpBump * 0.04) });
    list.push({ y: C.chopper.y, fn: () => {
      const x = sx(C.chopper.x), y = sy(C.chopper.y), h = C.chopper.h * sc;
      drawSprite(ctx, "w-chopper", x, y, h, 1, 0, 0, lean);
      // 도끼 — 두 손(몸 왼쪽 가슴 높이)을 축으로 돈다
      const ax = img("w-axe"); if (!ok(ax)) return;
      const len = C.axe * sc, aw = len, ah = len * (ax.naturalHeight / ax.naturalWidth);
      // 그림 속 도끼는 오른쪽 위로 약 24° 기울어 있다(0.42 rad) — 그만큼 되돌려 자루 끝(왼쪽 아래)을 손에 쥔다
      ctx.save(); ctx.translate(x - h * 0.18 + Math.sin(lean) * h * 0.59, y - h * 0.59); ctx.rotate(ang + 0.42); ctx.drawImage(ax, -aw * 0.04, -ah * 0.86, aw, ah); ctx.restore();
    } });
    // 낙타 — 장작더미와 게르 사이를 천천히 오간다
    const cm = S.camel, [ax0, ay0] = cm.to ? C.camelB : C.camelA;
    if (!reduce) {
      if (cm.wait > 0) cm.wait -= dt;
      else {
        const dx = ax0 - cm.x, dy = ay0 - cm.y, d = Math.hypot(dx, dy);
        if (d < 0.004) { cm.to = cm.to ? 0 : 1; cm.wait = 2.5 + Math.random() * 2; }
        else { const v = 0.022 * dt; cm.x += (dx / d) * Math.min(v, d); cm.y += (dy / d) * Math.min(v, d); cm.face = dx < 0 ? 1 : -1; cm.ph += dt * 6; }
      }
    }
    const walking = !reduce && cm.wait <= 0;
    list.push({ y: cm.y, fn: () => drawSprite(ctx, "w-camel", sx(cm.x), sy(cm.y), C.camelH * sc, cm.face, walking ? Math.abs(Math.sin(cm.ph)) * C.camelH * sc * 0.03 : 0, walking ? Math.sin(cm.ph * 2) * 0.02 : Math.sin(t * 1.3) * 0.01, walking ? Math.sin(cm.ph) * 0.03 : 0) });
  }

  /* 동물 한 마리 */
  function drawEnt(ctx: CanvasRenderingContext2D, e: Ent, x: number, y: number, h: number, t: number, S: NonNullable<typeof sim.current>) {
    const walking = e.state === "walk";
    const art = e.state === "graze" && e.art === "sheep" ? "sheep-graze" : e.art;
    const bob = walking ? Math.abs(Math.sin(e.ph)) * h * (e.kind === "pet" || e.kind === "lamb" ? 0.1 : 0.05) : 0;
    const hop = Math.sin(e.hop * Math.PI) * h * 0.35;
    const squashY = walking ? Math.sin(e.ph * 2) * 0.03 : Math.sin(t * 2.1 + e.id) * 0.015 - e.squash * 0.1;
    const tilt = walking ? Math.sin(e.ph) * 0.045 : 0;
    drawSprite(ctx, art, x, y, h, e.face, bob + hop, squashY, tilt, e.squash * 0.06);
    void S;
  }

  /* 화면에 얹는 글 · 단추 */
  const g0 = { W: size.w, H: size.h, S: Math.min(size.w * 1.06, size.h * 1.04) };
  const stationPos = (nx: number, ny: number) => {
    const px = ((g0.W / 2 + (nx - 0.5) * g0.S) / Math.max(1, g0.W)) * 100;
    const py = ((g0.H / 2 + (ny - 0.5) * g0.S) / Math.max(1, g0.H)) * 100;
    return { left: `${Math.max(13, Math.min(87, px))}%`, top: `${Math.max(10, Math.min(90, py))}%` };
  };
  const comboOn = hud.combo > 0 && Date.now() - hud.comboAt < 1400;
  const ripe = props.grassCutAt.filter((v) => grassGrowth(v) >= 0.5).length;

  return (
    <div ref={wrapRef} className={`ranch-pen is-${props.mode}`}>
      <canvas ref={canvasRef} className="ranch-pen-canvas" aria-label={props.mode === "shear" ? "털 깎기 판 · 양을 문질러요" : "목장 섬"} />
      {props.mode === "home" && (
        <>
          {STATIONS.map((s) => (
            <button key={s.id} type="button" className={`ranch-station is-${s.id}`} style={stationPos(s.x, s.y)} onClick={() => props.onStation(s.id)}>
              {s.label}
            </button>
          ))}
          <span className="ranch-pen-tip">{props.mowCue > 0 && sim.current!.t - sim.current!.cueAt < 6 ? "목동을 끌거나 풀밭을 누르면 걸어가며 풀을 베요" : `목동을 끌어 풀을 베요 / 자란 풀 ${ripe}/${GRASS_PATCHES}`}{props.poops.length > 0 ? ` / 오물 ${props.poops.length}개` : ""}</span>
          {props.sheepCount === 0 && <span className="ranch-pen-empty">아직 양이 없어요. 양 떼 출정에서 데려와요</span>}
          {props.sheepCount > SHEEP_DRAW_CAP && <span className="ranch-pen-more">양 {props.sheepCount}마리 중 {SHEEP_DRAW_CAP}마리가 섬에 나와 있어요</span>}
        </>
      )}
      {props.mode !== "home" && (
        <div className="ranch-pen-hud">
          <button type="button" className="ranch-pen-back" onClick={() => props.onMode("home")} aria-label="목장으로">‹</button>
          <div className="ranch-pen-bar">
            <span className="ranch-pen-bar-row">
              <b>{props.mode === "shear" ? "양털 깎기" : `${hud.bondName} · 교감`}</b>
              <span>{props.mode === "shear" ? `깎은 털 ${Math.round(hud.prog * 100)}%` : "꾹 누르기"}</span>
            </span>
            {props.mode !== "bond" && <span className="ranch-pen-meter"><i style={{ width: `${Math.round(hud.prog * 100)}%` }} /></span>}
          </div>
        </div>
      )}
      {props.mode !== "home" && hud.hint && <span className="ranch-pen-hint">{props.mode === "bond" ? "꾹 누르고 있으면 하트가 차올라요" : hud.hint}</span>}
      {comboOn && props.mode === "shear" && <span key={hud.comboAt} className="ranch-pen-combo">한 줄 깔끔! ×{hud.combo}</span>}
    </div>
  );
}

/** 양 한 마리 — 다섯째마다 아기 양, 넷째마다 쉬는 양 그림 */
function addSheep(add: (kind: Kind, art: string, label: string, h: number, speed: number) => void, i: number) {
  if (i % 5 === 4) add("lamb", "lamb", "아기 양", 0.058, 0.06);
  else add("sheep", i % 5 === 3 ? "sheep-rest" : "sheep", "양", 0.085, 0.045);
}

/* ── 그리기 도구 ── */
const poopPos = (pp: RanchPoop): [number, number] => {
  // 예전 % 자리(무대 기준)를 섬 풀밭 안으로 옮긴다
  const x = 0.25 + (pp.x / 100) * 0.5, y = 0.45 + (pp.y / 100) * 0.2;
  return inPoly(x, y, WALK) ? [x, y] : [0.5, 0.56];
};
const bh0 = (W: number) => W * 0.04;

function drawSprite(ctx: CanvasRenderingContext2D, name: string, x: number, y: number, h: number, face: 1 | -1, lift: number, squashY: number, tilt: number, widen = 0) {
  const im = img(name);
  // 그림자 — 뜰수록 작고 옅게
  const sw = h * 0.42 * (1 - Math.min(0.4, lift / h));
  ctx.fillStyle = `rgba(30,50,20,${(0.22 * (1 - Math.min(0.5, lift / h))).toFixed(3)})`;
  ctx.beginPath(); ctx.ellipse(x, y, sw, sw * 0.32, 0, 0, Math.PI * 2); ctx.fill();
  if (!ok(im)) return;
  const w = h * (im.naturalWidth / im.naturalHeight);
  ctx.save();
  ctx.translate(x, y - lift);
  ctx.rotate(tilt * face);
  ctx.scale(face * (1 + widen), 1 + squashY);
  ctx.drawImage(im, -w / 2, -h, w, h);
  ctx.restore();
}

function puff(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, shade: number) {
  // 털 뭉치 — 아래 그림자 고리 + 밝은 가운데 + 곱슬 두 줄
  // 털 뭉치 — 몽글몽글한 공 셋을 겹쳐 꽃양배추처럼, 아래는 살짝 어둡게
  const blob = (bx: number, by: number, br: number) => {
    const gr = ctx.createRadialGradient(bx - br * 0.35, by - br * 0.4, br * 0.15, bx, by, br);
    gr.addColorStop(0, "#fdf9ef"); gr.addColorStop(0.6, shade > 0.5 ? "#f5eddc" : "#f1e7d3"); gr.addColorStop(1, "#e3d5ba");
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
  };
  blob(x - r * 0.35, y + r * 0.15, r * 0.7);
  blob(x + r * 0.38, y + r * 0.1, r * 0.66);
  blob(x, y - r * 0.2, r * 0.78);
}

function grassBlades(ctx: CanvasRenderingContext2D, x: number, y: number, tw: number, th: number, t: number, k: number, seed: number) {
  // 타일 하나에 풀잎 열넷 — 뒤에서 앞으로, 바람에 흔들린다
  const n = 22;
  for (let b = 0; b < n; b++) {
    const r1 = ((seed * 31 + b * 17) % 97) / 97, r2 = ((seed * 13 + b * 29) % 89) / 89;
    const u = r1 - 0.5, v = r2 - 0.5;
    const bx = x + (u - v) * tw * 0.42, by = y + (u + v) * th * 0.42;
    const hgt = th * (0.42 + r1 * 0.38) * k, sway = Math.sin(t * 2.2 + b + seed) * th * 0.12;
    ctx.strokeStyle = b % 3 === 0 ? "#8ccf52" : b % 3 === 1 ? "#6db43e" : "#4f8f2c";
    ctx.lineWidth = Math.max(1, tw * 0.026);
    ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx + sway * 0.4, by - hgt * 0.6, bx + sway, by - hgt); ctx.stroke();
  }
  if (k > 0.9 && seed % 5 === 0) { ctx.fillStyle = "#ffd84a"; ctx.beginPath(); ctx.arc(x + tw * 0.1, y - th * 0.45, Math.max(2, tw * 0.03), 0, Math.PI * 2); ctx.fill(); }
}

function drawDung(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, t: number) {
  ctx.fillStyle = "rgba(30,40,10,.2)"; ctx.beginPath(); ctx.ellipse(x, y, r * 1.2, r * 0.4, 0, 0, Math.PI * 2); ctx.fill();
  const c = ["#6b4423", "#7d5230", "#8e6038"];
  for (let i = 0; i < 3; i++) { ctx.fillStyle = c[i]; ctx.beginPath(); ctx.ellipse(x, y - r * 0.3 - i * r * 0.45, r * (1 - i * 0.25), r * 0.45, 0, 0, Math.PI * 2); ctx.fill(); }
  // 파리 한 마리가 맴돈다
  ctx.fillStyle = "#333"; ctx.beginPath(); ctx.arc(x + Math.cos(t * 6) * r * 1.6, y - r * 2 + Math.sin(t * 9) * r * 0.5, Math.max(1, r * 0.14), 0, Math.PI * 2); ctx.fill();
}

function drawButterfly(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, ph: number, right: boolean) {
  const f = Math.abs(Math.sin(ph));
  ctx.save(); ctx.translate(x, y); if (!right) ctx.scale(-1, 1);
  ctx.fillStyle = "#fff3a8"; ctx.strokeStyle = "rgba(120,90,20,.5)"; ctx.lineWidth = 0.8;
  ctx.beginPath(); ctx.ellipse(-s * 0.5, 0, s * 0.6 * f + 0.5, s * 0.8, -0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(s * 0.5, 0, s * 0.6 * f + 0.5, s * 0.8, 0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();
}

function drawClouds(ctx: CanvasRenderingContext2D, W: number, H: number, t: number) {
  ctx.fillStyle = "rgba(255,255,255,.85)";
  for (let i = 0; i < 4; i++) {
    const x = ((i * 0.31 + t * 0.006 * (1 + i * 0.3)) % 1.3) * W - W * 0.15, y = H * (0.08 + (i % 2) * 0.1 + (i === 3 ? 0.7 : 0)), s = W * (0.06 + (i % 3) * 0.02);
    ctx.beginPath(); ctx.ellipse(x, y, s * 1.6, s * 0.55, 0, 0, Math.PI * 2); ctx.ellipse(x - s * 0.7, y + s * 0.1, s * 0.8, s * 0.45, 0, 0, Math.PI * 2); ctx.ellipse(x + s * 0.6, y - s * 0.2, s * 0.9, s * 0.6, 0, 0, Math.PI * 2); ctx.fill();
  }
}

function drawPart(ctx: CanvasRenderingContext2D, p: Part) {
  const a = Math.max(0, 1 - p.life / p.max);
  ctx.save(); ctx.globalAlpha = p.kind === "smoke" ? a * 0.45 : a; ctx.translate(p.x, p.y); ctx.rotate(p.kind === "heart" ? Math.sin(p.rot) * 0.3 : p.rot);
  const s = p.kind === "smoke" ? p.size * (1 + p.life) : p.size;
  ctx.fillStyle = p.color;
  if (p.kind === "heart") {
    ctx.beginPath(); ctx.moveTo(0, s * 0.35); ctx.bezierCurveTo(-s, -s * 0.3, -s * 0.45, -s, 0, -s * 0.45); ctx.bezierCurveTo(s * 0.45, -s, s, -s * 0.3, 0, s * 0.35); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.6)"; ctx.beginPath(); ctx.arc(-s * 0.35, -s * 0.45, s * 0.15, 0, Math.PI * 2); ctx.fill();
  } else if (p.kind === "grass" || p.kind === "hay") {
    ctx.fillRect(-s * 1.4, -s * 0.25, s * 2.8, s * 0.5);
  } else if (p.kind === "spark") {
    ctx.beginPath(); for (let k = 0; k < 8; k++) { const r = k % 2 ? s * 0.35 : s * 1.6, an = (k * Math.PI) / 4; ctx.lineTo(Math.cos(an) * r, Math.sin(an) * r); } ctx.closePath(); ctx.fill();
  } else if (p.kind === "wool") {
    puff(ctx, 0, 0, s, 0.3);
  } else {
    ctx.beginPath(); ctx.arc(0, 0, s, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export default RanchPen;
