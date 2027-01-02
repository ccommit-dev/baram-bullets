/**
 * 목동 런 화면 (2026-12-30, 사용자: "초원기사 답게 목동 · 목동 테이밍 콘텐츠가 준메인") — 규칙은 herdRules.ts, 여기선 그리기 · 손가락 · 결과 · 길들이기만.
 *   목동 편성 → 달리기(캔버스: 길 배경이 아래로 흐르고 양 떼는 화면 아래 74% 줄에 머문다) → 귀환 결과(별 · 보상 · 따라온 아기 동물) → 길들이기(차례 싸움)
 *   손가락은 끌기(상대 이동) — 누른 자리로 순간 이동하지 않아 엄지가 양 떼를 가리지 않는다. 키보드 ←/→ 도 된다.
 *   보상은 판이 끝나는 순간 commit 으로 한 번 적는다(결과 창을 닫지 않고 나가도 남는다). 저장 쓰기는 부르는 쪽(TitansGame)이 진행도 함수형 갱신으로.
 *   그림은 나노바나나 3 (Google Gemini) 원본을 scripts/retro/herd-sprites.mjs 로 구운 public/ui/herd/*.
 * 내 펫과 잇기(2026-12-30, 사용자: "목동 런과 실제 내 펫과 연관이 없어 보인다" + 시안 7장) — 편성 칸(목양견 · 보조)에 내 펫을 끼우면 양 떼 곁을 같이 달리고
 *   펫마다 목동 역할로 돕는다. 주인공은 말을 타고 양 떼 앞에서 이끈다(사냥터 말 탄 시트 ui/malgai-horse-v2 를 그대로). 따라온 아기 동물을 붙잡으면 그 펫이 된다.
 * 코스(2026-12-30) — 연 지역(areaIndex 1~5)까지의 코스를 목동 편성 창에서 고른다(기본은 가장 높은 코스). 길 그림은 같고 코스마다 색을 덧칠한다(COURSE_LOOK).
 * 전면 창(role="dialog" aria-modal)이라 떠 있는 동안 사냥터는 멈춘다(titans/huntPause).
 */
import { useEffect, useRef, useState } from "react";
import { assetUrl } from "../asset";
import { CloseX } from "../ui/CloseX";
import { ConfirmExitModal } from "../ui/ConfirmExitModal";
import { sfxCoinIn, sfxCtl, sfxTameAct, sfxUiDenied } from "../ui/sfx";
import { setHuntBgm } from "../ui/bgm";
import { TameArena } from "./TameArena";
import * as H from "./herdRules";
import { josa } from "../ui/josa";
import { PET_DEFS, PET_IDS, PET_IDS_BY_TIER, PET_TIER, isShopPet, petEffectLabel, petLevelCap, petStageOf, type PetId } from "../titans/pets";
import { MOUNT_DEFS, isMountId } from "../titans/mounts";
import { loadTopdownIndex, type TdEntry } from "../titans/topdown/sprites";
import { skinPackDir } from "../skin/skinPack";
import horseSheetUrl from "../ui/malgai-horse-v2.png";
import mountSeats from "./mountSeats.json";
import "./herd.css";
import { STAGE_CHALLENGE_ON } from "../progression/stageChallenge";

/** 목장 가호가 듣는 곳 — 도전 규칙이 꺼진 동안은 차원 균열 판만 남는다(TitansGame 의 ranchBlessing 두 곳) */
const BLESS_WHERE = STAGE_CHALLENGE_ON ? "새 층 도전" : "차원 균열";

/** flock = 이번 판에 데려온 양 수(평생 최고치 bestFlock 이 아니라 이번 판 것 — 지역 게이트가 이걸로 판정한다, progression/idle gateHerdGoal) */
export type HerdCommit = (fn: (h: H.HerdSave) => H.HerdSave, extra?: { gold?: number; gems?: number; pet?: PetId; flock?: number }) => void;

const SPRITES = [
  "track.webp", "sheep-back.png", "sheep-gold-back.png", "wolf-run.png", "dog-run.png", "eagle.png",
  "flag-blue.png", "flag-red.png", "wind.png", "mud.png",
  "rider-back.png", "dog-back.png", "cat-back.png", "bird-back.png",
] as const;
type SpriteName = (typeof SPRITES)[number];

/** 펫 ID → 목동런 전방 뒷모습(rear-view) 시트 선택 — 양 떼와 동일한 위쪽 질주 방향! */
function petBackSprite(id: string, legacyKind?: "wolf" | "eagle"): SpriteName {
  if (legacyKind === "eagle" || id === "eagle" || id.includes("bird") || id.includes("hawk") || id.includes("owl")) return "bird-back.png";
  if (legacyKind === "wolf" || id === "wolf" || id === "fox" || id === "hound" || id === "dog" || id === "bankhar" || id.includes("wolf")) return "dog-back.png";
  if (id === "lamb") return "sheep-back.png";
  return "cat-back.png";
}
const cache = new Map<string, HTMLImageElement>();
function image(src: string): HTMLImageElement {
  let im = cache.get(src);
  if (!im) { im = new Image(); im.src = src; cache.set(src, im); }
  return im;
}
/**
 * 3D 한 자세 그림 (2026-12-31, 사용자 "나노바나나3로 어색한 애니메이션 없게 모두 생성 이팩트 추가") — 목장 섬과 같은 화풍.
 * 옛 4칸 걷기 띠(칸마다 모양이 흔들려 어색했다) 대신 뒷모습 한 장을 쓰고, 달리는 움직임은 코드로 준다(통통 · 눌림 · 좌우 기울기 · 날갯짓).
 */
const POSE: Partial<Record<SpriteName, string>> = {
  "sheep-back.png": "run-sheep", "sheep-gold-back.png": "run-sheep-gold", "rider-back.png": "run-rider",
  "dog-back.png": "run-dog", "cat-back.png": "run-cat", "bird-back.png": "run-bird", "wolf-run.png": "run-wolf", "mud.png": "run-mud", "track.webp": "run-track",
};
const sprite = (name: SpriteName) => image(assetUrl(POSE[name] ? `ui/ranch/${POSE[name]}.webp` : `ui/herd/${name}`));
/** 목장 3D 그림 한 장(public/ui/ranch/<art>.webp) */
const ranchArt = (art: string) => image(assetUrl(`ui/ranch/${art}.webp`));
/**
 * 목동 = 탈것(목동 없이 안장만) 위에 지금 캐릭터를 앉힌다(2026-12-31, 사용자: "탈것을 탄 채로도 지금 캐릭터가 보이게") — 나노바나나 3.
 *   전에는 run-rider-<탈것> 한 장에 회색 옷 목동이 같이 그려져 있어 누구를 골라도 같은 사람이 탔다.
 *   ui/ranch/run-mount-<탈것>.webp = 뒤에서 본 탈것 / ui/herd/rider/<캐릭터>.webp = 안장에 앉아 오르가를 든 뒷모습(칸 256×304 · 장화 바닥 가운데가 anchor).
 *   mountSeats.json 의 탈것마다 [cx, foot, size, h, 가로÷세로] — 안장 자리 · 캐릭터 크기 · 예전 그림 대비 높이. 굽는 법 scripts/ranch/cut-mount-riders.mjs
 *   탈것이 없거나 그림이 없는 탈것은 갈색 말.
 */
type Seat = [cx: number, foot: number, size: number, h: number, aspect: number];
const SEATS = mountSeats.seats as unknown as Record<string, Seat>;
export const runMountId = (mountId?: string | null) => (mountId && SEATS[mountId] ? mountId : "horse");
const herdRiderUrl = (character: string) => assetUrl(`ui/herd/rider/${character || "default"}.webp`);
/** 그림마다 높이 220 으로 맞춰 잘랐으니, 시트 안 원래 키(같은 시트의 말 = 1)로 되돌려 목동 크기를 같게 한다 — scripts/ranch/vendor/riders1~3 실측 */
const RIDER_SCALE: Record<string, number> = { boar: 0.92, donkey: 1.03, capy: 0.97, bactrian: 1.06, ram: 1.02, bear: 0.98, panda: 0.98, ostrich: 1.06, argali: 0.95, raptor: 1.12, yak: 1.02, camel: 1.02, wolf: 0.95, lion: 0.95 };
const riderScale = (mountId: string) => RIDER_SCALE[mountId] ?? 1;
/** 펫마다 그 아이의 뒷모습(마멋 · 마눌 고양이 · 야크 송아지 …) — 도감 펫과 같은 동물. 하늘을 나는 아이(검독수리 · 독수리 새끼)는 날갯짓
 *  아기 양 · 방카르 강아지와 예전에 길들인 늑대 · 독수리(tamed)도 같은 결의 뒷모습이 있다(2026-12-31, 예전엔 도트 뒷모습이 섞여 3D 목동 옆에서 어색했다 · vendor/petback2.png) */
const RUN_PET = new Set<string>(["slime", "goblin", "wolf", "ogre", "dragon", "boss", "cat", "frog", "fox", "penguin", "eaglechick", "skywolf", "lamb", "bankhar"]);
const RUN_PET_FLY = new Set<string>(["run-pet-boss", "run-pet-eaglechick", "run-pet-tamedeagle"]);
export const runPetArt = (id: string, legacyKind?: "wolf" | "eagle"): string | null => (legacyKind ? `run-pet-tamed${legacyKind}` : RUN_PET.has(id) ? `run-pet-${id}` : null);
/** 효과 알갱이 — 판(RunState)마다 따로 */
type RunFx = { x: number; y: number; vx: number; vy: number; life: number; max: number; kind: "wool" | "spark" | "dust"; size: number };
const runFx = new WeakMap<H.RunState, { parts: RunFx[]; lastN: number; lastGolden: number; lastT: number }>();
const ready = (im: HTMLImageElement) => im.complete && im.naturalWidth > 0;
const MOUNT_STRIPS = import.meta.glob("../ui/mounts/mount-*.png", { eager: true, query: "?url", import: "default" }) as Record<string, string>;

type Float = { text: string; x: number; y: number; t0: number; tone: "good" | "bad" | "gold" };
/**
 * 코스 색 — 초원 길 그림(track.webp) 위에 덧칠한다. ctx.filter 는 WebKit 에서 고르지 않아 합성 모드(color · screen · multiply)만 쓴다.
 *   tint = [색, 합성 모드, 진하기][] · ground = 그림을 못 읽었을 때 바탕 · wind = 돌풍 이름과 띠 · 줄 색
 */
/** track = 코스마다 나노바나나 3 로 따로 그린 길(public/ui/ranch/run-track-<코스>.webp, 2026-12-31) — 받기 전 · 없으면 풀밭 길에 tint 를 덧칠한다 */
type CourseLook = { tint: [string, GlobalCompositeOperation, number][]; track?: string; ground: string; windName: string; windFill: string; windLine: string; windStroke: string };
const COURSE_LOOK: Record<string, CourseLook> = {
  meadow: { tint: [], ground: "#6f9a3f", windName: "돌풍", windFill: "rgba(230, 245, 255, .18)", windLine: "rgba(255,255,255,.7)", windStroke: "#24506e" },
  gobi: { track: "run-track-gobi", tint: [["#d8a659", "color", 0.6], ["#f3d9a4", "soft-light", 0.3]], ground: "#c9a062", windName: "모래폭풍", windFill: "rgba(214, 160, 90, .30)", windLine: "rgba(255, 232, 190, .85)", windStroke: "#6e4a1c" },
  altai: { track: "run-track-altai", tint: [["#dbe7f3", "color", 0.6], ["#ffffff", "screen", 0.2], ["#9fb4cc", "multiply", 0.18]], ground: "#e3ecf4", windName: "눈보라", windFill: "rgba(120, 160, 200, .22)", windLine: "rgba(70, 110, 160, .7)", windStroke: "#24506e" },
  karakorum: { track: "run-track-karakorum", tint: [["#9c8a74", "color", 0.55], ["#d8cbb8", "multiply", 0.3]], ground: "#8b7a64", windName: "돌풍", windFill: "rgba(230, 230, 230, .18)", windLine: "rgba(255,255,255,.7)", windStroke: "#3a3026" },
  tengri: { track: "run-track-tengri", tint: [["#b9a2ee", "color", 0.5], ["#ffe9c8", "screen", 0.15]], ground: "#b3a6dc", windName: "하늘 바람", windFill: "rgba(255, 255, 255, .22)", windLine: "rgba(255,255,255,.8)", windStroke: "#3b3f7a" },
};
const lookOf = (id: string) => COURSE_LOOK[id] ?? COURSE_LOOK.meadow;
type Phase = "party" | "run" | "result" | "tame";
type Pets = Partial<Record<PetId, number>>;
/** 편성 칸 하나 — 그릴 때 쓰는 이름 · 걷기 띠 */
type Runner = { m: H.PartyMember; name: string; strip: TdEntry | null };

const petName = (id: string) => (id in PET_DEFS ? PET_DEFS[id as PetId].name : id);
const memberName = (m: H.PartyMember) => m.legacy?.name ?? petName(m.id);

/** 펫 얼굴 — 사냥터 걷기 띠의 첫 칸(그림이 사냥터와 같은 아이) */
function PetFace({ strip, legacy, className = "" }: { strip: TdEntry | null | undefined; legacy?: H.AnimalKind; className?: string }) {
  if (legacy) return <i className={`herd-face ${className}`} aria-hidden="true" style={{ backgroundImage: `url(${assetUrl(legacy === "wolf" ? "ui/herd/dog-run.png" : "ui/herd/eagle.png")})`, backgroundSize: legacy === "wolf" ? "400% 100%" : "contain" }} />;
  if (!strip) return <i className={`herd-face ${className}`} aria-hidden="true" />;
  return <i className={`herd-face ${className}`} aria-hidden="true" style={{ backgroundImage: `url(${skinPackDir("retro")}${strip.file})`, backgroundSize: `${strip.n ?? 4}00% 100%`, aspectRatio: `${strip.cw} / ${strip.ch}` }} />;
}

/** areaIndex = 연 사냥터 지역(1~10, 진행도 pioneeredArea) — 그 지역까지의 코스를 고를 수 있다. mode = "pen"(양우리 출발) | "kennel"(개집 편성) */
export function HerdRun({ herd, day, killGold, pets, petStages, activePet, activeMount, commit, onClose, areaIndex = 1, mode = "pen", character = "default" }: {
  herd: H.HerdSave; day: string; killGold: number; pets: Pets; petStages?: Partial<Record<PetId, number>>; activePet: string; activeMount: string; commit: HerdCommit; onClose: () => void; areaIndex?: number; mode?: "pen" | "kennel"; character?: string;
}) {
  const [phase, setPhase] = useState<Phase>("party");
  // 달리는 중 "그만두기" 취소 경고(2027-01-02, 사용자: "콘텐츠 중간에 취소버튼 클릭시 ... 경고 얼럿") — 확인 없이 바로 나가 이번 판이 날아갔다
  const [confirmQuit, setConfirmQuit] = useState(false);
  const unlocked = H.coursesFor(areaIndex);
  const [courseId, setCourseId] = useState(() => unlocked[unlocked.length - 1].id);   // 처음엔 가장 높은 코스 · 다시 달리기도 같은 코스
  const [local, setLocal] = useState(herd);          // 보상 · 먹이 · 편성을 바로 보여 주려고 쥔 사본(저장은 commit)
  const [myPets, setMyPets] = useState<Pets>(pets);
  const [slot, setSlot] = useState<"dog" | "aux">("dog");
  // lasso = 길들이기 가능 늑대(시안 10): 0 없음 · 1 아직 멀다 · 2 밧줄이 닿는다
  const [hud, setHud] = useState({ n: 0, golden: 0, p: 0, left: 0, lasso: 0 });
  const [ambush, setAmbush] = useState(0);         // "늑대 습격!" 띠 — 늑대가 달려들 때마다 다시 튼다
  const [result, setResult] = useState<{ r: H.RunReward; enc: PetId | null; lostWolves: number; lostWind: number; lostFence: number; lassoed: boolean } | null>(null);
  const [tame, setTame] = useState<H.TameState | null>(null);
  const [tameGot, setTameGot] = useState<"new" | "level" | "max" | null>(null);
  const [tamedShow, setTamedShow] = useState(false);   // 포획 연출(0.7초) 뒤 성공 화면으로 바꾼다
  // 스톤에이지 스타일 턴제 애니메이션 상태 (공격 · 수비 · 먹이 · 포획 · 반격 · 도망)
  const [tameFx, setTameFx] = useState<{ kind: "attack" | "guard" | "feed" | "catch-ok" | "catch-miss" | "leave" | "fled"; key: number; dmgWild?: number; dmgMe?: number; loyalGain?: number } | null>(null);
  const tameFxTimer = useRef<number | null>(null);
  const [tdx, setTdx] = useState<Record<string, TdEntry>>({});
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const runRef = useRef<H.RunState | null>(null);
  const runnersRef = useRef<Runner[]>([]);
  const floats = useRef<Float[]>([]);
  const drag = useRef<{ x: number; tx: number } | null>(null);
  const keys = useRef({ l: false, r: false });
  // 길들이기 주사위 — 검사(DEV __herdRun.tame)가 씨앗을 넣어 한 판을 똑같이 되풀이한다
  const tameRnd = useRef<() => number>(Math.random);
  const course = unlocked.find((c) => c.id === courseId) ?? unlocked[0];
  const party = H.resolveParty(local, myPets, activePet);
  const mount = isMountId(activeMount) ? MOUNT_DEFS[activeMount] : null;
  const mods = H.herdMods(party, mount?.move ?? 0);
  const left = H.runsLeft(local, day);
  const stripOf = (id: string): TdEntry | null => tdx[`pet-${id}`] ?? null;

  useEffect(() => { SPRITES.forEach(sprite); image(horseSheetUrl); image(herdRiderUrl(character)); image(herdRiderUrl("default")); ranchArt(`run-mount-${runMountId(mount?.id)}`); }, [character, mount?.id]);
  useEffect(() => { let on = true; void loadTopdownIndex().then((ix) => { if (on && ix) setTdx(ix.monsters); }); return () => { on = false; }; }, []);
  if (import.meta.env.DEV) (window as unknown as { __herdRun?: unknown }).__herdRun = {
    state: () => { const R = runRef.current; return { phase, course: course.id, n: R?.n ?? 0, y: R?.y ?? 0, golden: R?.golden ?? 0, gates: R?.gates.length ?? 0, wolves: R?.lostToWolves ?? 0, wool: local.wool, party: { dog: party.dog?.id ?? "", aux: party.aux?.id ?? "" }, mods, mark: R?.mark ?? -1, lassoed: R?.lassoed ?? false, reach: R ? H.lassoReach(R) : false, tameHp: tame?.hp ?? 0 }; },
    lasso: () => doLasso(),
    steer: (x: number) => { if (runRef.current) runRef.current.targetX = x; },
    skip: () => { if (runRef.current) runRef.current.y = course.len - 5; },
    tame: (pet: PetId, seed: number) => { beginTame(pet); tameRnd.current = seeded(seed); },
  };

  /** 편성 칸 바꾸기 — 저장에 바로 적는다(다음에 열어도 그대로) */
  const setParty = (which: "dog" | "aux", id: string) => {
    const key = which === "dog" ? "partyDog" : "partyAux";
    setLocal((h) => ({ ...h, [key]: id }));
    commit((h) => ({ ...h, [key]: id }));
  };
  const pick = (id: string, role: H.HerdRole) => {
    const which = slot === "dog" && H.DOG_ROLES.includes(role) ? "dog" : "aux";
    if (which === "aux" && party.dog?.id === id) setParty("dog", "none");
    if (which === "dog" && party.aux?.id === id) setParty("aux", "none");
    setParty(which, id);
  };

  const start = () => {
    runRef.current = H.newRun(H.startFlock(local.ranchLevel), mods);
    runRef.current.lassoOk = left > 0;   // 보상 런만 길들이기 가능 늑대가 뜬다(결과의 길들이기도 보상 런만)
    runnersRef.current = [party.dog, party.aux].filter((m): m is H.PartyMember => !!m).map((m) => ({ m, name: memberName(m), strip: m.legacy ? null : stripOf(m.id) }));
    floats.current = [];
    setResult(null); setTame(null); setTameGot(null); setAmbush(0);
    setPhase("run");
  };

  // 달리기 고리
  useEffect(() => {
    if (phase !== "run") return;
    const cv = canvasRef.current; if (!cv) return;
    const ctx = cv.getContext("2d"); if (!ctx) return;
    let raf = 0, last = performance.now(), acc = 0, hudAt = 0;
    const seen = { gates: 0, wolves: 0, golden: 0, n: runRef.current?.n ?? 0, picked: 0, spawned: 0, ambushAt: -9e9, wind: 0, windAt: 0, fence: 0, fenceAt: 0 };
    const diff = H.herdDifficulty(areaIndex, course.area);
    const frame = (now: number) => {
      const R = runRef.current; if (!R) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const W = cv.clientWidth, Hh = cv.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
      if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(Hh * dpr); }
      const k = (W * 0.86) / H.TRACK_W, innerL = W * 0.07, flockY = Hh * 0.74;
      // 키보드
      if (keys.current.l || keys.current.r) R.targetX = Math.max(0, Math.min(H.TRACK_W, R.targetX + (keys.current.r ? 1 : -1) * 320 * dt));
      acc += dt;
      while (acc >= 1 / 60) { H.stepRun(R, 1 / 60, course.events, course.len, diff); acc -= 1 / 60; }
      const fx = innerL + R.x * k;
      // 바뀐 것 → 떠오르는 글자
      if (R.gates.length > seen.gates) { const g = R.gates[R.gates.length - 1]; const d = g.after - g.before; floats.current.push({ text: d >= 0 ? `+${d}` : `관문 ${d}`, x: fx, y: flockY - 60, t0: now, tone: d >= 0 ? "good" : "bad" }); seen.gates = R.gates.length; if (d >= 0) sfxCoinIn(0); else sfxUiDenied(); }
      // 돌풍에 잃은 양도 원인과 함께(2026-12-31 평가: 양이 줄 때 까닭이 안 보였다) — 0.6초마다 모아서 한 번
      if (R.windLoss > seen.wind && now - seen.windAt > 600) { floats.current.push({ text: `돌풍 −${R.windLoss - seen.wind}`, x: fx, y: flockY - 50, t0: now, tone: "bad" }); seen.wind = R.windLoss; seen.windAt = now; }
      if (R.fenceLoss > seen.fence && now - seen.fenceAt > 600) { floats.current.push({ text: `울타리 −${R.fenceLoss - seen.fence}`, x: fx, y: flockY - 50, t0: now, tone: "bad" }); seen.fence = R.fenceLoss; seen.fenceAt = now; }
      if (R.lostToWolves > seen.wolves) { floats.current.push({ text: `늑대 −${R.lostToWolves - seen.wolves}`, x: fx, y: flockY - 40, t0: now, tone: "bad" }); seen.wolves = R.lostToWolves; sfxUiDenied(); }
      if (R.golden > seen.golden) { floats.current.push({ text: "황금 양!", x: fx, y: flockY - 70, t0: now, tone: "gold" }); sfxCtl("perfect"); }
      seen.golden = R.golden;
      if (R.picked.size > seen.picked) { if (R.n > seen.n) floats.current.push({ text: `+${R.n - seen.n}`, x: fx, y: flockY - 50, t0: now, tone: "good" }); else if (R.n < seen.n) floats.current.push({ text: `진흙 −${seen.n - R.n}`, x: fx, y: flockY - 40, t0: now, tone: "bad" }); seen.picked = R.picked.size; }
      seen.n = R.n;
      // 늑대가 달려든다 — 띠는 1.6초에 한 번만(늑대 둘이 연달아 나와도 한 번)
      if (R.wolves.length > seen.spawned) { seen.spawned = R.wolves.length; if (now - seen.ambushAt > 1600) { seen.ambushAt = now; setAmbush((a) => a + 1); } }
      draw(ctx, R, course, runnersRef.current, W, Hh, dpr, k, innerL, flockY, now / 1000, floats.current, now, runMountId(mount?.id), herdRiderUrl(character));
      if (now - hudAt > 100) { hudAt = now; setHud({ n: R.n, golden: R.golden, p: R.y / course.len, left: Math.max(0, Math.ceil((course.len - R.y) / H.RUN_SPEED)), lasso: H.markedWolf(R) ? (H.lassoReach(R) ? 2 : 1) : 0 }); }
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
    const r = H.runReward(local, R.n, R.golden, killGold, day, H.gateBonusWool(R, course.events));   // 보상 관문 양털(먹이)도 판 끝에 더한다
    // 편성으로 데려간 아이는 보상 받은 런마다 충성도가 오른다(2026-12-30 라이브 점검 17번)
    const went = r.rewarded ? [party.dog?.id, party.aux?.id].filter((id): id is string => !!id) : [];
    const next = H.gainLoyalty(H.applyRunReward(local, r, day), went);
    setLocal(next);
    commit((h) => H.gainLoyalty(H.applyRunReward(h, r, day), went), { gold: r.gold, gems: r.gems, flock: R.n });
    // 달리며 포획한 늑대는 양을 다 잃어도 따라온다 — 아니면 예전 확률대로
    const enc = !r.rewarded ? null : R.lassoed ? "wolf" : R.n > 0 ? H.rollEncounter(R.lostToWolves > 0, Math.random, local.tameCount === 0) : null;
    setResult({ r, enc, lostWolves: R.lostToWolves, lostWind: R.windLoss, lostFence: R.fenceLoss, lassoed: R.lassoed });
    setPhase("result");
  };

  /** 포획 단추(시안 10) — 밧줄이 닿으면 붙잡고, 멀면 "더 가까이" */
  const doLasso = () => {
    const R = runRef.current, cv = canvasRef.current; if (!R) return "none";
    const got = H.lassoWolf(R);
    const x = cv ? cv.clientWidth * 0.07 + R.x * ((cv.clientWidth * 0.86) / H.TRACK_W) : 180, y = cv ? cv.clientHeight * 0.74 - 90 : 300;
    if (got === "caught") { floats.current.push({ text: "포획!", x, y, t0: performance.now(), tone: "gold" }); sfxCtl("perfect"); setHud((h) => ({ ...h, lasso: 0 })); }
    else if (got === "far") { floats.current.push({ text: "더 가까이", x, y, t0: performance.now(), tone: "bad" }); sfxUiDenied(); }
    return got;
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
  const beginTame = (id: PetId, worn = 0) => {
    const helper = party.dog ? { name: memberName(party.dog), level: party.dog.level } : null;
    tameRnd.current = Math.random;
    setTame(H.newTame(id, petName(id), helper, worn)); setTameGot(null); setTamedShow(false); setPhase("tame");
  };
  /** 길들이기 성공 화면(시안 11) — 붙잡은 펫을 역할에 맞는 칸(몰이 · 늑대 쫓기 = 목양견, 나머지 = 보조)에 넣고 편성 화면으로 */
  const assignCaught = (id: PetId) => {
    const which = H.DOG_ROLES.includes(H.PET_HERD_ROLE[id]) ? "dog" : "aux";
    if ((which === "dog" ? party.aux : party.dog)?.id === id) setParty(which === "dog" ? "aux" : "dog", "none");
    setParty(which, id);
    setPhase("party");
  };
  const kennelTame = () => {
    const next = H.spendKennelTame(local, day);
    const pet = next ? H.rollEncounter(false, Math.random, true) : null;
    if (!next || !pet) return;
    setLocal(next);
    commit((h) => H.spendKennelTame(h, day) ?? h);
    beginTame(pet);
  };
  const act = (a: H.TameAct) => {
    if (!tame || tame.over) return;
    // 포획 조건 일치(2026-12-31): 기운 30% 이하에서만 포획 시도 가능
    if (a === "catch" && !H.captureMarked(tame)) { sfxUiDenied(); return; }
    if (a === "feed") {
      if (local.wool < H.FEED_WOOL) return;
      setLocal((h) => ({ ...h, wool: h.wool - H.FEED_WOOL }));
      commit((h) => ({ ...h, wool: Math.max(0, h.wool - H.FEED_WOOL) }));
    }
    const prevHp = tame.hp, prevMe = tame.me, prevLoyal = tame.loyalty;
    const s = H.tameTurn(tame, a, tameRnd.current);
    setTame(s);
    if (s.over === "caught") sfxTameAct("caught");
    else if (a === "attack" || a === "guard" || a === "feed" || a === "catch") sfxTameAct(a);
    const dmgWild = Math.max(0, prevHp - s.hp);
    const dmgMe = Math.max(0, prevMe - s.me);
    const loyalGain = Math.max(0, s.loyalty - prevLoyal);
    const fxKind: "attack" | "guard" | "feed" | "catch-ok" | "catch-miss" | "leave" | "fled" =
      a === "leave" ? "leave"
      : s.over === "fled" ? "fled"
      : a === "catch" ? (s.over === "caught" ? "catch-ok" : "catch-miss")
      : a === "guard" ? "guard"
      : a === "feed" ? "feed"
      : "attack";
    setTameFx({ kind: fxKind, key: Date.now(), dmgWild, dmgMe, loyalGain });
    if (tameFxTimer.current) window.clearTimeout(tameFxTimer.current);
    if (!s.over) {
      tameFxTimer.current = window.setTimeout(() => setTameFx(null), 920);
    }
    if (s.over === "caught") {
      const got = H.tamePet(myPets, s.pet, petLevelCap(petStageOf(petStages, s.pet))), isNew = got.result === "new";
      setMyPets(got.pets); setTameGot(got.result);
      window.setTimeout(() => setTamedShow(true), 700);
      setLocal((h) => H.catchLoyalty(H.countTame(got.result === "max" ? { ...h, wool: h.wool + H.TAME_MAX_WOOL } : h), s.pet, s.loyalty, isNew));
      commit((h) => H.catchLoyalty(H.countTame(h), s.pet, s.loyalty, isNew), { pet: s.pet });
    }
  };

  useEffect(() => {
    if (phase === "tame") setHuntBgm("boss");
    else setHuntBgm("field");
    return () => setHuntBgm("field");
  }, [phase]);

  const encName = result?.enc ? petName(result.enc) : "";
  const encLv = result?.enc ? myPets[result.enc] ?? 0 : 0;
  const stars = result ? H.runStars(result.r.sheep) : 0;
  const bless = Math.round(H.ranchBlessing(local.ranchSheep) * 100);
  const cards: { id: string; role: H.HerdRole; level: number; legacy?: H.TamedAnimal }[] = [
    ...PET_IDS_BY_TIER.map((id) => ({ id, role: H.PET_HERD_ROLE[id], level: myPets[id] ?? 0 })),
    ...local.tamed.map((a) => ({ id: a.id, role: a.kind === "wolf" ? ("drive" as const) : ("guard" as const), level: 1, legacy: a })),
  ];
  const mountStrip = mount ? MOUNT_STRIPS[`../ui/mounts/${mount.art}.png`] : undefined;
  const slotCard = (which: "dog" | "aux", label: string) => {
    const m = which === "dog" ? party.dog : party.aux;
    return (
      <button type="button" className={`herd-slot${slot === which ? " is-on" : ""}${m ? "" : " is-empty"}`} aria-pressed={slot === which}
        onClick={() => { if (slot === which && m) setParty(which, "none"); else setSlot(which); }}>
        <span className="herd-slot-tag">{label}</span>
        {m ? <PetFace strip={m.legacy ? null : stripOf(m.id)} legacy={m.legacy?.kind} /> : <i className="herd-face" aria-hidden="true" />}
        <small>{m ? `${memberName(m)} Lv.${m.level}` : which === "dog" ? "몰이 · 늑대 쫓기" : "아무 펫"}</small>
        {m && <em>{H.HERD_ROLE[m.role].name}</em>}
        {m && <small className="herd-slot-loyal">충성도 {H.loyaltyOf(local, m.id)}</small>}
      </button>
    );
  };

  return (
    <section className={`herd-run is-${phase} is-course-${course.id}`} role="dialog" aria-modal="true" aria-label="목동 런">
      {phase === "run" && (
        <div className="herd-stage td-ignore" {...pointer}>
          <canvas ref={canvasRef} className="herd-canvas" aria-label={`양 ${hud.n}마리`} />
          <div className="herd-hud">
            <span className="herd-count"><img src={assetUrl("ui/herd/sheep-back.png")} alt="" aria-hidden="true" />양 {hud.n}</span>
            {hud.golden > 0 && <span className="herd-golden">황금 양 {hud.golden}</span>}
            <span className="herd-course"><small>코스 {course.area} · {course.name}</small><i className="herd-progress" aria-hidden="true"><em style={{ width: `${Math.round(hud.p * 100)}%` }} /></i></span>
            <span className="herd-timer">{Math.floor(hud.left / 60)}:{String(hud.left % 60).padStart(2, "0")}</span>
          </div>
          <p className="herd-hint">좌우로 끌어 몹니다</p>
          {ambush > 0 && <b key={ambush} className="herd-ambush" role="status">늑대 습격!</b>}
          {hud.lasso > 0 && <p className="herd-hint is-lasso">{hud.lasso === 2 ? "밧줄이 닿습니다. 지금 포획!" : "길들이기 가능 늑대가 가까이 오면 포획합니다"}</p>}
          {hud.lasso > 0 && (
            <button type="button" className={`herd-lasso${hud.lasso === 2 ? " is-near" : ""}`} aria-label="늑대 포획" data-herd="lasso"
              onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); doLasso(); }}>
              <i aria-hidden="true" />포획
            </button>
          )}
        </div>
      )}
      {phase === "party" && (
        <div className={`herd-card herd-party is-mode-${mode}`}>
          <b>{mode === "kennel" ? "개집 · 목양견 편성" : "양 우리 · 목동 출정"}</b>
          <div className={`herd-scene is-backview is-3d-track${lookOf(course.id).track ? " is-own-track" : ""}`} aria-hidden="true" style={{ backgroundImage: `url(${assetUrl(`ui/ranch/${lookOf(course.id).track ?? "run-track"}.webp`)})` }}>
            {party.dog && (
              <i
                className={`herd-pet-back is-dog${runPetArt(party.dog.id, party.dog.legacy?.kind) ? " is-3d" : ""}`}
                style={{ backgroundImage: `url(${runPetArt(party.dog.id, party.dog.legacy?.kind) ? assetUrl(`ui/ranch/${runPetArt(party.dog.id, party.dog.legacy?.kind)}.webp`) : assetUrl(`ui/herd/${petBackSprite(party.dog.id, party.dog.legacy?.kind)}`)})` }}
              />
            )}
            {(() => {
              const id = runMountId(mount?.id), [cx, foot, size, h, aspect] = SEATS[id], mh = 80 * h * riderScale(id);   // 캐릭터의 오르가 · 날개가 틀 위로 잘리지 않게 92 → 80
              return (
                <i className="herd-rider is-back is-3d is-mount" style={{ width: mh * aspect, height: mh, backgroundImage: `url(${assetUrl(`ui/ranch/run-mount-${id}.webp`)})` }}>
                  <b className="herd-rider-char" style={{ left: `${cx * 100}%`, top: `${foot * 100}%`, height: `${size * 100}%`, backgroundImage: `url(${herdRiderUrl(character)}), url(${herdRiderUrl("default")})` }} />
                </i>
              );
            })()}
            {party.aux && (
              <i
                className={`herd-pet-back is-aux${runPetArt(party.aux.id, party.aux.legacy?.kind) ? " is-3d" : ""}`}
                style={{ backgroundImage: `url(${runPetArt(party.aux.id, party.aux.legacy?.kind) ? assetUrl(`ui/ranch/${runPetArt(party.aux.id, party.aux.legacy?.kind)}.webp`) : assetUrl(`ui/herd/${petBackSprite(party.aux.id, party.aux.legacy?.kind)}`)})` }}
              />
            )}
          </div>
          {mode === "kennel" ? (
            <>
              <div className="herd-slots">
                <div className={`herd-slot is-mount${mount ? "" : " is-empty"}`}>
                  <span className="herd-slot-tag">탈것</span>
                  <i className="herd-face" aria-hidden="true" style={mountStrip ? { backgroundImage: `url(${mountStrip})`, backgroundSize: "400% 100%" } : { backgroundImage: `url(${horseSheetUrl})`, backgroundSize: "400% 200%" }} />
                  <small>{mount ? mount.name : "기본 말"}</small>
                </div>
                {slotCard("dog", "목양견")}
                {slotCard("aux", "보조")}
              </div>
              <ul className="herd-stats">{H.herdStatLines(mods).map((s) => <li key={s.k} data-stat={s.k}>{s.label} <b>{s.value}</b></li>)}</ul>
              {/* 개집 길들이기(2026-12-31 평가: 길들이기를 목동 런 도착 뒤에만 만났다) — 하루 한 번 양털 30 */}
              <div className="herd-kennel-tame">
                <button type="button" data-kennel-tame disabled={!H.kennelTameLeft(local, day) || local.wool < H.KENNEL_TAME_WOOL} onClick={kennelTame}><img className="steppe-act-ico" src={assetUrl("ui/steppe-icons/catch.png")} alt="" aria-hidden="true" /> 길들이기 나가기<small>양털 {H.KENNEL_TAME_WOOL}</small></button>
                <small>{!H.kennelTameLeft(local, day) ? "오늘은 이미 다녀왔습니다. 내일 다시 나갑니다." : local.wool < H.KENNEL_TAME_WOOL ? `양털이 ${(H.KENNEL_TAME_WOOL - local.wool).toLocaleString()} 모자랍니다. 목동 런에서 모읍니다.` : "하루 한 번 아기 동물을 만나 길들입니다."}</small>
              </div>
              <p className="herd-note">{slot === "dog" ? "목양견 칸에 넣을 펫을 고릅니다." : "보조 칸에 넣을 펫을 고릅니다."} 편성한 펫은 목동 런에서 충성도가 오릅니다.</p>
              <div className="herd-pets">
                {cards.map((c) => {
                  const have = c.level > 0, on = party.dog?.id === c.id || party.aux?.id === c.id;
                  const shop = !c.legacy && isShopPet(c.id);
                  return (
                    <button key={c.id} type="button" className={`herd-pet${have ? "" : " is-locked"}${on ? " is-on" : ""}`} data-tier={c.legacy ? undefined : PET_TIER[c.id as PetId]} disabled={!have}
                      aria-label={have ? `${c.legacy?.name ?? petName(c.id)} Lv.${c.level} ${H.HERD_ROLE[c.role].name}` : `${petName(c.id)} 없음`}
                      onClick={() => pick(c.id, c.role)}>
                      <PetFace strip={c.legacy ? null : stripOf(c.id)} legacy={c.legacy?.kind} />
                      {have ? <><em>Lv.{c.level}</em><small>{H.HERD_ROLE[c.role].name}</small></> : <small>{shop ? "상점" : "길들이기"}</small>}
                    </button>
                  );
                })}
              </div>
              <div className="herd-row">
                <button type="button" className="is-main" onClick={onClose}>편성 저장 완료</button>
                <button type="button" onClick={start}>바로 시험 달리기</button>
              </div>
            </>
          ) : (
            <>
              <div className="herd-course-pick">
                {unlocked.length > 1 && (
                  <div className="herd-courses" role="radiogroup" aria-label="코스">
                    {unlocked.map((c) => (
                      <button key={c.id} type="button" role="radio" aria-checked={c.id === course.id} aria-label={`코스 ${c.area} ${c.name}`} className={c.id === course.id ? "on" : ""} onClick={() => setCourseId(c.id)}>{c.area}</button>
                    ))}
                  </div>
                )}
                <p><b>코스 {course.area} · {course.name}</b> {course.desc}</p>
              </div>
              <ul className="herd-stats">{H.herdStatLines(mods).map((s) => <li key={s.k} data-stat={s.k}>{s.label} <b>{s.value}</b></li>)}</ul>
              <ul className="herd-facts">
                <li>오늘 보상 <b>{left}/{H.HERD_RUNS_PER_DAY}</b></li>
                <li>목장 양 <b>{local.ranchSheep}마리</b></li>
                <li>양털 <b>{local.wool.toLocaleString()}</b></li>
                <li>최고 양 떼 <b>{local.bestFlock}</b></li>
              </ul>
              {left <= 0 && <p className="herd-note">오늘 보상은 다 받았습니다. 지금 달리면 연습입니다.</p>}
              <button type="button" className="herd-go is-main" onClick={start}>목동 출발 (양 {H.startFlock(local.ranchLevel) + mods.start}마리)</button>
            </>
          )}
        </div>
      )}
      {phase === "result" && result && (
        <div className="herd-card herd-result">
          <b className="herd-banner">{result.r.sheep > 0 ? "귀환 성공!" : "양 떼를 모두 잃었습니다"}</b>
          {result.r.sheep > 0 && <div className="herd-stars" aria-label={`별 ${stars}개`}>{[0, 1, 2].map((i) => <i key={i} className={i < stars ? "on" : ""} aria-hidden="true" />)}</div>}
          <p className="herd-big"><img src={assetUrl("ui/herd/sheep-back.png")} alt="" aria-hidden="true" />양 <b>{result.r.sheep}</b>마리</p>
          {result.r.rewarded ? (
            <ul className="herd-rewards">
              <li><img src={assetUrl("ui/herd/wool.png")} alt="" aria-hidden="true" />양털 +{result.r.wool.toLocaleString()}<small className="herd-feed-note">길들이기 먹이</small></li>
              <li>골드 +{result.r.gold.toLocaleString()}</li>
              {result.r.gems > 0 && <li>보석 +{result.r.gems} (황금 양 {result.r.golden})</li>}
              {result.r.ranchAdd > 0 && <li>목장 양 +{result.r.ranchAdd}</li>}
            </ul>
          ) : <p className="herd-note">오늘 보상은 다 받아 연습으로 끝났습니다.</p>}
          {/* 가호는 새 층 도전과 차원 균열 판에서 받는 피해를 줄인다 — 도전 규칙이 꺼진 동안(stageChallenge)은 균열만 남아 글을 균열로 적는다 */}
          <p className="herd-bless">{bless > 0 ? `목장 가호: ${BLESS_WHERE}에서 받는 피해 −${bless}%` : `목장 양 50마리마다 ${BLESS_WHERE}에서 받는 피해가 1% 줄어듭니다`}</p>
          {(result.lostWolves > 0 || result.lostWind > 0 || result.lostFence > 0) && (
            <p className="herd-note">
              늑대에게 {result.lostWolves}마리, {lookOf(course.id).windName}에 {result.lostWind}마리{result.lostFence > 0 ? `, 울타리에 ${result.lostFence}마리` : ""}를 잃었습니다.
            </p>
          )}
          {result.enc && (
            <div className="herd-encounter">
              <PetFace strip={stripOf(result.enc)} />
              <p>{result.lassoed ? `밧줄에 걸린 ${encName}의 기운이 ${H.LASSO_WORN} 깎였습니다.` : `${josa(encName, "이/가")} 양 떼를 따라왔습니다.`} {encLv <= 0 ? "붙잡으면 펫이 됩니다." : encLv >= petLevelCap(petStageOf(petStages, result?.enc ?? "")) ? `다 키운 펫이라 붙잡으면 대신 양털을 받습니다(+${H.TAME_MAX_WOOL}).` : `붙잡으면 내 ${encName}의 레벨이 오릅니다.`}</p>
              <button type="button" className="is-main" onClick={() => beginTame(result.enc!, result.lassoed ? H.LASSO_WORN : 0)}>길들이기</button>
            </div>
          )}
          <div className="herd-row">
            <button type="button" className={result.enc ? "" : "is-main"} onClick={() => setPhase("party")}>다시 달리기</button>
            <button type="button" onClick={onClose}>목장으로</button>
          </div>
        </div>
      )}
      {phase === "tame" && tame && (
        <div className={`herd-card herd-tame${H.captureMarked(tame) ? " is-marked" : ""}${tame.over === "caught" && tamedShow ? " is-tamed-show" : ""}`} data-tame-over={tame.over ?? ""}>
          <b>길들이기 <small>{tame.turn + 1}번째 차례</small></b>
          <TameArena
            tame={tame}
            wildStrip={stripOf(tame.pet)}
            helperStrip={party.dog && !party.dog.legacy ? stripOf(party.dog.id) : null}
            fx={tameFx}
          />
          <label className="herd-hp is-me">내 기운<i><em style={{ width: `${tame.me}%` }} /></i><span>{tame.me}/100</span></label>
          <ol className="herd-log">{(tame.log.length ? tame.log.slice(-3) : [tame.helper ? `${josa(tame.name, "이/가")} 경계합니다. ${josa(tame.helper.name, "이/가")} 곁을 지킵니다.` : `${josa(tame.name, "이/가")} 경계합니다.`]).map((l, i) => <li key={`${tame.turn}-${i}`}>{l}</li>)}</ol>
          {tame.over === "caught" && tamedShow && (() => {
            const lv = myPets[tame.pet] ?? 0, role = H.PET_HERD_ROLE[tame.pet], dog = H.DOG_ROLES.includes(role);
            const inParty = party.dog?.id === tame.pet || party.aux?.id === tame.pet;
            const lines = H.herdStatLines(H.herdMods({ dog: { id: tame.pet, role, level: Math.max(1, lv) }, aux: null }, 0)).filter((l) => l.value !== "+0%");
            const owned = PET_IDS.filter((id) => (myPets[id] ?? 0) > 0).length;
            return (
              <div className="herd-tamed" data-got={tameGot ?? ""}>
                <b className="herd-banner is-tamed">{tameGot === "max" ? "다 키운 펫입니다" : tameGot === "level" ? "레벨이 올랐습니다!" : "길들이기 성공!"}</b>
                <span className="herd-hearts is-big" aria-label={`충성도 ${H.loyaltyOf(local, tame.pet)}`}>{[0, 1, 2, 3, 4].map((i) => <i key={i} className={H.loyaltyOf(local, tame.pet) >= (i + 1) * 20 ? "on" : H.loyaltyOf(local, tame.pet) > i * 20 ? "half" : ""} aria-hidden="true" />)}</span>
                <PetFace strip={stripOf(tame.pet)} className="is-hero" />
                <div className="herd-tamed-card" data-tier={PET_TIER[tame.pet]}>
                  <PetFace strip={stripOf(tame.pet)} />
                  <strong>{tame.name}<small>Lv.{lv}</small></strong>
                  <em>{PET_TIER[tame.pet]}</em>
                  <ul>
                    <li className="is-role">목동 {H.HERD_ROLE[role].name}: {lines.map((l) => `${l.label} ${l.value}`).join(", ")}</li>
                    <li>사냥: {PET_DEFS[tame.pet].desc} {petEffectLabel(tame.pet, Math.max(1, lv))}</li>
                    {tameGot === "max" && <li>양털 +{H.TAME_MAX_WOOL}</li>}
                    {tameGot !== "max" && inParty && <li className="is-party">편성: {party.dog?.id === tame.pet ? "목양견" : "보조"} 칸에 들어갔습니다</li>}
                  </ul>
                </div>
                <div className="herd-row">
                  {tameGot !== "max" && !inParty
                    ? <button type="button" className="is-main" data-herd="assign" onClick={() => assignCaught(tame.pet)}>{dog ? "목양견으로 편성" : "보조로 편성"}</button>
                    : <button type="button" className="is-main" onClick={() => setPhase("party")}>다시 달리기</button>}
                  <button type="button" onClick={onClose}>목장으로 보내기</button>
                </div>
                <p className="herd-note">{tameGot === "new" ? `${josa(tame.name, "이/가")} 내 펫이 되었습니다. 충성도는 ${H.loyaltyOf(local, tame.pet)}입니다.` : tameGot === "level" ? `내 ${tame.name}의 레벨이 올랐습니다. 충성도는 ${H.loyaltyOf(local, tame.pet)}입니다.` : `다 키운 펫이라 대신 양털을 받았습니다(+${H.TAME_MAX_WOOL}).`}</p>
                <small className="herd-tamed-count">내 펫 {owned}/{PET_IDS.length}</small>
              </div>
            );
          })()}
          {tame.over === "caught" ? null : !tame.over ? (
            <div className="herd-acts is-stoneage">
              <button type="button" className="is-attack" data-tame="attack" onClick={() => act("attack")}>
                <span className="tame-btn-row"><img className="steppe-act-ico" src={assetUrl("ui/steppe-icons/attack.png")} alt="" aria-hidden="true" /><b>공격</b></span>
              </button>
              <button type="button" className="is-guard" data-tame="guard" onClick={() => act("guard")}>
                <span className="tame-btn-row"><img className="steppe-act-ico" src={assetUrl("ui/steppe-icons/guard.png")} alt="" aria-hidden="true" /><b>수비</b></span>
                <small>피해 -70% · 기운 +10</small>
              </button>
              <button type="button" className="is-feed" data-tame="feed" disabled={local.wool < H.FEED_WOOL} onClick={() => act("feed")}>
                <span className="tame-btn-row"><img className="steppe-act-ico" src={assetUrl("ui/steppe-icons/feed.png")} alt="" aria-hidden="true" /><b>먹이</b></span>
                <small>양털 {H.FEED_WOOL}/{local.wool.toLocaleString()}</small>
              </button>
              <button
                type="button"
                className={`is-main is-catch${H.captureMarked(tame) ? " is-ready" : " is-locked"}`}
                data-tame="catch"
                disabled={!H.captureMarked(tame)}
                onClick={() => act("catch")}
              >
                <span className="tame-btn-row"><img className="steppe-act-ico" src={assetUrl("ui/steppe-icons/catch.png")} alt="" aria-hidden="true" /><b>포획</b></span>
                <small>{H.captureMarked(tame) ? `성공 ${Math.round(H.catchChance(tame) * 100)}%` : `기운 ${H.CAPTURE_MARK_HP}% 이하 필요`}</small>
              </button>
              <button type="button" className="is-leave" data-tame="leave" onClick={() => act("leave")}>
                <span className="tame-btn-row"><img className="steppe-act-ico" src={assetUrl("ui/steppe-icons/flee.png")} alt="" aria-hidden="true" /><b>도망가기</b></span>
              </button>
              <p className="herd-note">기운이 {H.CAPTURE_MARK_HP}% 이하면 포획 기회가 뜹니다. 수비로 피해를 막거나 먹이로 충성도를 30 이상 올리세요.</p>
            </div>
          ) : (
            <>
              <p className="herd-note">{tame.over === "left" ? "다음에 다시 만날 수 있습니다." : "놓쳤습니다. 다음 런에서 다시 따라올 수 있습니다."}</p>
              <div className="herd-row">
                <button type="button" className="is-main" onClick={() => setPhase("party")}>다시 달리기</button>
                <button type="button" onClick={onClose}>목장으로</button>
              </div>
            </>
          )}
        </div>
      )}
      <CloseX className="herd-x" label={phase === "run" ? "그만두기" : "닫기"} onClose={phase === "run" ? () => setConfirmQuit(true) : onClose} />
      {confirmQuit && <ConfirmExitModal onStay={() => setConfirmQuit(false)} onLeave={() => { setConfirmQuit(false); onClose(); }} />}
    </section>
  );
}

/** 씨앗 주사위(mulberry32) — 검사용 길들이기 한 판을 똑같이 되풀이한다 */
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/* ── 그리기 ── */
function draw(ctx: CanvasRenderingContext2D, R: H.RunState, course: H.CourseDef, runners: Runner[], W: number, Hh: number, dpr: number, k: number, innerL: number, flockY: number, t: number, floats: Float[], now: number, mountId = "horse", riderUrl = "") {
  const look = lookOf(course.id);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, W, Hh);
  const sy = (ty: number) => flockY - (ty - R.y) * k;
  const sx = (tx: number) => innerL + tx * k;
  // 길 배경(세로로 이어 붙는다)
  const own = look.track ? ranchArt(look.track) : null, ownReady = !!own && ready(own);
  const bg = ownReady ? own! : sprite("track.webp");
  if (ready(bg)) {
    ctx.imageSmoothingEnabled = true;   // 3D 길 그림 — 도트가 아니라 부드럽게
    const bh = W * (bg.naturalHeight / bg.naturalWidth), off = (R.y * k) % bh;
    for (let y = off - bh; y < Hh; y += bh) ctx.drawImage(bg, 0, y, W, bh + 1);
    // 코스 색 덧칠 — 아직 아무것도 안 그린 바탕 위라 길 그림에만 먹는다
    if (!ownReady) for (const [color, mode, alpha] of look.tint) {
      ctx.save(); ctx.globalCompositeOperation = mode; ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.fillRect(0, 0, W, Hh); ctx.restore();
    }
  } else { ctx.fillStyle = look.ground; ctx.fillRect(0, 0, W, Hh); }
  ctx.imageSmoothingEnabled = false;   // 깃발 · 돌풍은 도트 그대로
  /** 띠 그림 한 칸 — 발(아래 가운데)을 (x, y) 에. rows · row = 여러 줄 시트의 줄 */
  const strip = (im: HTMLImageElement, x: number, y: number, h: number, frame: number, frames: number, flip = false, alpha = 1, rows = 1, row = 0) => {
    if (!ready(im)) return;
    const fw = im.naturalWidth / frames, fh = im.naturalHeight / rows, w = h * (fw / fh), f = ((Math.floor(frame) % frames) + frames) % frames;
    ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y);
    if (flip) ctx.scale(-1, 1);
    ctx.drawImage(im, f * fw, row * fh, fw, fh, -w / 2, -h, w, h);
    ctx.restore();
  };
  /** 3D 한 자세 — frame 은 걸음 위상(4 = 한 걸음 두 번). 통통 뜨고 · 내려앉을 때 눌리고 · 좌우로 살짝 기운다. 새는 날갯짓 */
  const pose = (name: SpriteName, im: HTMLImageElement, x: number, y: number, h: number, phase: number, moving: boolean, flip: boolean, alpha: number) => {
    if (!ready(im)) return;
    const a = (phase * Math.PI) / 2, w = h * (im.naturalWidth / im.naturalHeight);
    const lift = moving ? Math.abs(Math.sin(a)) * h * 0.07 : 0, squash = moving ? 1 - Math.cos(2 * a) * 0.035 : 1, tilt = moving ? Math.sin(a) * 0.05 : 0;
    ctx.save(); ctx.globalAlpha = alpha; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
    ctx.translate(x, y - lift); ctx.rotate(tilt);
    if (name === "bird-back.png") ctx.scale((flip ? -1 : 1) * (0.78 + 0.22 * Math.abs(Math.cos(a))), 1);
    else ctx.scale((flip ? -1 : 1) * (2 - squash), squash);
    ctx.drawImage(im, -w / 2, -h, w, h);
    ctx.restore();
  };
  const img = (name: SpriteName, x: number, y: number, h: number, flip = false, frame = -1, frames = 1, alpha = 1) => {
    // 2027-01-02 "목동런에 늑대 애니메이션 없는거" — 늑대만은 한 자세 + 코드 통통임(pose) 대신 실제 네 칸 질주 띠(strip)를 쓴다(다리가 실제로 바뀐다)
    if (name === "wolf-run.png") { ctx.imageSmoothingEnabled = true; strip(sprite(name), x, y, h, Math.max(0, frame), frames, flip, alpha); ctx.imageSmoothingEnabled = false; return; }
    if (POSE[name]) { pose(name, sprite(name), x, y, h, Math.max(0, frame), frames > 1, flip, alpha); return; }
    strip(sprite(name), x, y, h, Math.max(0, frame), frames, flip, alpha);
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
      ctx.fillStyle = look.windFill; ctx.fillRect(innerL, y0, W * 0.86, y1 - y0);
      ctx.strokeStyle = look.windLine; ctx.lineWidth = 2;
      for (let j = 0; j < 9; j++) {
        const yy = y0 + ((j * 53 + t * 40) % Math.max(1, y1 - y0)), xx = innerL + ((j * 97 + t * 260 * e.dir) % (W * 0.86) + W * 0.86) % (W * 0.86);
        ctx.beginPath(); ctx.moveTo(xx, yy); ctx.lineTo(xx + 28 * e.dir, yy); ctx.stroke();
      }
      img("wind.png", e.dir > 0 ? innerL + 40 * k : innerL + W * 0.86 - 40 * k, (y0 + y1) / 2 + 30 * k, 70 * k, e.dir < 0, -1, 1, 0.85);
      text(e.dir > 0 ? `${look.windName} →` : `← ${look.windName}`, W / 2, Math.min(Hh - 30, Math.max(30, y1 - 18)), 16, "#ffffff", look.windStroke);
      return;
    }
    if (e.t === "ice") {
      // 빙판 — 옅은 하늘색 띠 · 비스듬한 반짝임. 미는 힘은 없고 양 떼가 굼떠진다
      const y0 = sy(e.y1), y1 = sy(e.y);
      if (y1 < -40 || y0 > Hh + 40) return;
      ctx.fillStyle = "rgba(190, 228, 255, .42)"; ctx.fillRect(innerL, y0, W * 0.86, y1 - y0);
      ctx.strokeStyle = "rgba(255, 255, 255, .85)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(innerL, y0); ctx.lineTo(innerL + W * 0.86, y0); ctx.moveTo(innerL, y1); ctx.lineTo(innerL + W * 0.86, y1); ctx.stroke();
      for (let j = 0; j < 12; j++) {
        const yy = y0 + ((j * 71) % Math.max(1, y1 - y0)), xx = innerL + ((j * 131) % (W * 0.86)), a = 0.35 + 0.35 * Math.sin(t * 3 + j);
        ctx.strokeStyle = `rgba(255, 255, 255, ${a.toFixed(2)})`; ctx.beginPath(); ctx.moveTo(xx, yy + 8); ctx.lineTo(xx + 14, yy - 6); ctx.stroke();
      }
      text("빙판", W / 2, Math.min(Hh - 30, Math.max(30, y1 - 18)), 16, "#ffffff", "#2a5a86");
      return;
    }
    const y = sy(e.y);
    if (y < -120 || y > Hh + 60) return;
    if (e.t === "gate") {
      // 부족 깃발 관문(시안 02) — 양쪽 나무 기둥 · 가로대에 천 깃발. 더하기 파랑 · 곱하기 초록 · 빼기 · 나누기 빨강
      const passed = R.gates.find((g) => g.y === e.y);
      const a = passed ? Math.max(0, 1 - (R.y - e.y) / 300) : 1;
      if (a <= 0) return;
      ctx.save(); ctx.globalAlpha = a;
      const half = (W * 0.86) / 2, post = Math.max(4, 6 * k), top = y - 34 * k, foot = y + 26 * k;
      ([[e.left, innerL], [e.right, innerL + half]] as [H.GateOp, number][]).forEach(([op, x0], side) => {
        const chosen = passed && (passed.side < 0 ? 0 : 1) === side;
        // 보상이 붙은 손해 관문은 호박색(2026-12-31) — 빨강 "함정"과 갈라 보인다
        const bonus = H.gateBonusLabel(op);
        const cloth = op.kind === "add" ? "#2f6fd0" : op.kind === "mul" ? "#3f9a3a" : bonus ? "#b9781c" : "#c8402f", edge = op.kind === "add" ? "#173a73" : op.kind === "mul" ? "#1d4d1b" : bonus ? "#5a3508" : "#5a120b";
        if (chosen) { ctx.fillStyle = "rgba(255, 240, 180, .28)"; ctx.fillRect(x0 + 4, top, half - 8, foot - top); }
        // 기둥 둘 · 가로대
        ctx.fillStyle = "#6b4423"; ctx.strokeStyle = "#2a1a10"; ctx.lineWidth = 2;
        for (const px of [x0 + 12 * k, x0 + half - 12 * k]) { ctx.fillRect(px - post / 2, top - 6 * k, post, foot - top + 6 * k); ctx.strokeRect(px - post / 2, top - 6 * k, post, foot - top + 6 * k); }
        ctx.fillRect(x0 + 6 * k, top - 4 * k, half - 12 * k, post * 0.9); ctx.strokeRect(x0 + 6 * k, top - 4 * k, half - 12 * k, post * 0.9);
        // 깃발 천(아래 끝은 두 갈래)
        const bx0 = x0 + 20 * k, bx1 = x0 + half - 20 * k, by0 = top + post * 0.9 - 2, by1 = y + 10 * k;
        ctx.fillStyle = cloth; ctx.strokeStyle = edge; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(bx0, by0); ctx.lineTo(bx1, by0); ctx.lineTo(bx1, by1); ctx.lineTo((bx0 + bx1) / 2 + 10 * k, by1 - 8 * k); ctx.lineTo((bx0 + bx1) / 2 - 10 * k, by1 - 8 * k); ctx.lineTo(bx0, by1); ctx.closePath(); ctx.fill(); ctx.stroke();
        text(H.gateLabel(op), x0 + half / 2, (by0 + by1) / 2 - (bonus ? 9 : 3) * k, Math.round((bonus ? 24 : 28) * Math.min(1.3, k)), "#ffffff", edge);
        if (bonus) text(bonus, x0 + half / 2, (by0 + by1) / 2 + 12 * k, Math.max(12, Math.round(13 * Math.min(1.3, k))), "#ffe7a6", edge);
      });
      ctx.restore();
    } else if (e.t === "mud" && !R.picked.has(i)) {
      img("mud.png", sx(e.x), y + 22 * k, 52 * k);
    } else if (e.t === "stray" && !R.picked.has(i)) {
      for (let j = 0; j < e.n; j++) img("sheep-back.png", sx(e.x) + (j - (e.n - 1) / 2) * 16 * k, y + 14 * k + (j % 2) * 8 * k, 36 * k, false, t * 6 + j, 4);
      text(`+${e.n + R.mods.stray}`, sx(e.x), y - 30 * k, 16, "#eaffd8");
    } else if (e.t === "golden" && !R.picked.has(i)) {
      const bob = Math.sin(t * 6) * 3;
      ctx.save(); ctx.fillStyle = "rgba(255, 214, 80, .35)"; ctx.beginPath(); ctx.arc(sx(e.x), y - 10 * k, 26 * k, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      img("sheep-gold-back.png", sx(e.x), y + 12 * k + bob, 40 * k);
    }
  });
  // 늑대 예고(2026-12-31 평가: 돌풍과 달리 늑대는 예고 없이 나와 양이 급감했다) — 뛰어나오기 약 3초 전부터 나올 쪽 길가에 붉은 "!"와 안쪽 화살표
  course.events.forEach((e, i) => {
    if (e.t !== "wolf" || R.wolves.some((w) => w.id === i)) return;
    const ahead = e.y - R.y;
    if (ahead <= 0 || ahead > H.WOLF_LEAD + 640) return;
    const ex = e.from < 0 ? innerL + 18 * k : innerL + W * 0.86 - 18 * k, ey = Math.max(150, Math.min(flockY - 140, sy(e.y)));   // 위 칸(양 수 · 코스 · 시간)에 가리지 않게 150 아래
    ctx.save(); ctx.globalAlpha = 0.7 + 0.3 * Math.sin(t * 12);
    ctx.fillStyle = "#c8402f"; ctx.strokeStyle = "#2a0d08"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(ex, ey, 15 * k + 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    const dir = -e.from, ax = ex + dir * (22 * k + 6);
    ctx.fillStyle = "#ffd9cf"; ctx.beginPath(); ctx.moveTo(ax + dir * 10, ey); ctx.lineTo(ax, ey - 8); ctx.lineTo(ax, ey + 8); ctx.closePath(); ctx.fill();
    ctx.restore();
    text("!", ex, ey + 1, Math.round(20 * Math.min(1.3, k)) + 2, "#ffffff", "#2a0d08");
    text("늑대", ex, ey + 15 * k + 16, 12, "#ffd9cf", "#2a0d08");
  });
  // 늑대 — 길들이기 가능 늑대(시안 10)는 발밑 금빛 고리 · 머리 위 말표. 밧줄이 닿으면 고리가 밝게 뛴다
  const marked = H.markedWolf(R), reach = marked ? H.lassoReach(R) : false;
  for (const w of R.wolves) {
    if (w.done) continue;
    const y = sy(w.y); if (y < -80 || y > Hh + 80) continue;
    const goingRight = (-w.from * (w.scared ? -1 : 1)) > 0;
    if (w === marked) {
      const pulse = reach ? 0.75 + 0.25 * Math.sin(t * 14) : 0.55;
      ctx.save(); ctx.globalAlpha = pulse; ctx.strokeStyle = "#ffd75a"; ctx.lineWidth = reach ? 4 : 3;
      ctx.beginPath(); ctx.ellipse(sx(w.x), y + 14 * k, 30 * k, 11 * k, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "rgba(255, 215, 90, .22)"; ctx.fill(); ctx.restore();
    }
    img("wolf-run.png", sx(w.x), y + 16 * k, 40 * k, !goingRight, t * 12, 4, w.hit ? 0.75 : 1);
    if (w === marked) {
      const lx = Math.max(innerL + 50, Math.min(innerL + W * 0.86 - 50, sx(w.x))), ly = y - 34 * k;
      ctx.fillStyle = "#fff2c2"; ctx.strokeStyle = "#7a4a12"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect?.(lx - 46, ly - 11, 92, 22, 7); ctx.fill(); ctx.stroke();
      text("길들이기 가능", lx, ly, 12, "#5a3208", "#fff2c2");
    }
  }
  const rad = H.flockRadius(R.n) * k, fx = sx(R.x), show = Math.min(R.n, 90), sh = 46 * k;   // 3D 뒷모습은 여백 없이 잘라 조금 키운다
  // 2026-12-31 목동런 방향 개선: 양 떼가 위쪽(전방) 관문으로 달리고, 목동은 양 떼 바로 뒤에서 좌우 조향 방향으로 몸을 기울여 몰아 올린다 + 하단 속도 먼지
  const steer = Math.max(-1, Math.min(1, (R.targetX - R.x) / 55));
  // 전방 질주 속도선 & 먼지(위→아래로 흘러 전진감을 또렷하게)
  ctx.save();
  ctx.strokeStyle = "rgba(255, 250, 230, .24)";
  ctx.lineWidth = 1.5;
  for (let s = 0; s < 6; s++) {
    const lx = innerL + ((s * 67 + 28) % Math.max(1, W * 0.86));
    const ly = ((t * 420 + s * 145) % (Hh + 80)) - 40;
    ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx, ly + 22); ctx.stroke();
  }
  ctx.restore();
  // 양 떼 — 해바라기 배열, 위쪽(앞)부터 그려 아래 양이 자연스럽게 덮는다
  const pts: [number, number, number][] = [];
  for (let i = 0; i < show; i++) { const r = rad * Math.sqrt((i + 0.5) / Math.max(1, show)), a = i * 2.39996; pts.push([fx + Math.cos(a) * r, flockY - 12 * k + Math.sin(a) * r * 0.68, i]); }
  pts.sort((p, q) => p[1] - q[1]);
  ctx.fillStyle = "rgba(20, 40, 10, .18)"; ctx.beginPath(); ctx.ellipse(fx, flockY - 4 * k, rad + 10 * k, (rad + 10 * k) * 0.55, 0, 0, Math.PI * 2); ctx.fill();
  for (const [x, y, i] of pts) img("sheep-back.png", x, y + sh * 0.5, sh, false, t * 8 + i * 0.37, 4);
  for (let g = 0; g < R.golden; g++) img("sheep-gold-back.png", fx + (g - (R.golden - 1) / 2) * 18 * k, flockY - 12 * k + rad * 0.5 + sh * 0.55, sh * 1.1, false, t * 8 + g, 4);
  // 편성 펫 — 양 떼와 똑같이 도로 위쪽(전방)으로 달리는 4프레임 뒷모습(rear-view)! (2026-12-31)
  runners.forEach((rn, idx) => {
    const side = idx === 0 ? -1 : 1;
    const x = Math.max(innerL + 18, Math.min(innerL + W * 0.86 - 18, fx + side * (rad + 24 * k)));
    const y = flockY + 12 * k + Math.sin(t * 9 + idx) * 2.2;
    const sp = petBackSprite(rn.m.id, rn.m.legacy?.kind), own = runPetArt(rn.m.id, rn.m.legacy?.kind);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(steer * 0.14);
    if (own && ready(ranchArt(own))) {
      if (RUN_PET_FLY.has(own)) pose("bird-back.png", ranchArt(own), Math.sin(t * 1.8) * 18 * k, -rad * 0.8 - 22 * k, 44 * k, t * 9 + idx, true, false, 1);
      else {
        ctx.fillStyle = "rgba(20, 36, 12, .22)";
        ctx.beginPath(); ctx.ellipse(0, -2 * k, 14 * k, 5 * k, 0, 0, Math.PI * 2); ctx.fill();
        pose("dog-back.png", ranchArt(own), 0, 0, 40 * k, t * 11 + idx, true, false, 1);
      }
    } else if (sp === "bird-back.png") {
      img("bird-back.png", Math.sin(t * 1.8) * 18 * k, -rad * 0.8 - 22 * k, 42 * k, false, t * 9 + idx, 4);
    } else {
      ctx.fillStyle = "rgba(20, 36, 12, .22)";
      ctx.beginPath(); ctx.ellipse(0, -2 * k, 14 * k, 5 * k, 0, 0, Math.PI * 2); ctx.fill();
      img(sp, 0, 0, 42 * k, false, t * 11 + idx, 4);
    }
    ctx.restore();
  });
  // 목동(주인공) — 양 떼 뒤쪽 중앙에서 전방(위쪽)으로 질주하는 4프레임 뒷모습(rider-back.png)! + 발굽 먼지
  if (R.n > 0) {
    const riderX = fx - steer * 12 * k;
    const riderY = flockY + rad * 0.72 + 56 * k;
    ctx.save();
    for (let d = 0; d < 3; d++) {
      const ph = (t * 4.8 + d * 0.33) % 1;
      ctx.fillStyle = `rgba(232, 218, 178, ${(0.55 * (1 - ph)).toFixed(2)})`;
      ctx.beginPath(); ctx.arc(riderX + (d - 1) * 9 * k, riderY - 3 * k + ph * 20 * k, (3.5 + ph * 4.5) * k, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = "rgba(20, 36, 12, .28)";
    ctx.beginPath(); ctx.ellipse(riderX, riderY - 3 * k, 22 * k, 7 * k, 0, 0, Math.PI * 2); ctx.fill();
    ctx.translate(riderX, riderY);
    ctx.rotate(steer * 0.16);
    const mountIm = ranchArt(`run-mount-${mountId}`), seat = SEATS[mountId];
    if (ready(mountIm)) {
      // 탈것과 캐릭터가 한 몸으로 통통 뛴다 — 탈것만 눌리고(캐릭터는 찌그러지지 않는다) 캐릭터는 안장에서 반 박자 늦게 들썩이며 오르가를 흔든다
      const h = 82 * k * riderScale(mountId) * seat[3], w = h * seat[4], a = (t * 10 * Math.PI) / 2;
      const lift = Math.abs(Math.sin(a)) * h * 0.07, squash = 1 - Math.cos(2 * a) * 0.035;
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
      ctx.translate(0, -lift); ctx.rotate(Math.sin(a) * 0.05);
      ctx.save(); ctx.scale(2 - squash, squash); ctx.drawImage(mountIm, -w / 2, -h, w, h); ctx.restore();
      const own = image(riderUrl), riderIm = ready(own) ? own : image(herdRiderUrl("default"));
      if (ready(riderIm)) {
        const rh = seat[2] * h, rw = rh * mountSeats.aspect;
        ctx.translate((seat[0] - 0.5) * w, (seat[1] - 1) * h * squash - Math.abs(Math.sin(a - 0.6)) * h * 0.02);
        ctx.rotate(Math.sin(a * 0.5) * 0.045 - steer * 0.1);
        ctx.drawImage(riderIm, -mountSeats.anchor[0] * rw, -mountSeats.anchor[1] * rh, rw, rh);
      }
    } else img("rider-back.png", 0, 0, 82 * k, false, t * 10, 4);
    ctx.restore();
  }
  // 마릿수 말풍선 — 양 떼 위쪽 깔끔하게
  const by = flockY - rad * 0.75 - 26 * k;
  ctx.fillStyle = R.n > 0 ? "#fff7e0" : "#ffd6cc"; ctx.strokeStyle = "#2a1a10"; ctx.lineWidth = 3;
  const bw = 20 + String(R.n).length * 14;
  ctx.beginPath(); ctx.roundRect?.(fx - bw / 2, by - 15, bw, 30, 9); ctx.fill(); ctx.stroke();
  text(String(R.n), fx, by + 1, 20, "#2a1a10", "#fff7e0");
  // 효과 — 양을 잃으면 털 뭉치가 흩날리고, 늘거나 황금 양을 얻으면 반짝인다 · 양 떼 발밑 흙먼지
  let fxs = runFx.get(R);
  if (!fxs) { fxs = { parts: [], lastN: R.n, lastGolden: R.golden, lastT: t }; runFx.set(R, fxs); }
  const fdt = Math.min(0.05, Math.max(0, t - fxs.lastT)); fxs.lastT = t;
  if (R.n < fxs.lastN) for (let i = 0; i < Math.min(14, (fxs.lastN - R.n) * 2); i++) { const a = Math.random() * Math.PI * 2; fxs.parts.push({ x: fx + Math.cos(a) * rad, y: flockY + Math.sin(a) * rad * 0.6, vx: Math.cos(a) * 90, vy: -60 - Math.random() * 80, life: 0, max: 0.9, kind: "wool", size: (5 + Math.random() * 4) * k }); }
  if (R.n > fxs.lastN || R.golden > fxs.lastGolden) for (let i = 0; i < 10; i++) { const a = Math.random() * Math.PI * 2; fxs.parts.push({ x: fx + Math.cos(a) * rad * 0.8, y: flockY - 10 * k + Math.sin(a) * rad * 0.5, vx: Math.cos(a) * 60, vy: -80 - Math.random() * 60, life: 0, max: 0.8, kind: "spark", size: (4 + Math.random() * 3) * k }); }
  fxs.lastN = R.n; fxs.lastGolden = R.golden;
  if (R.n > 0 && Math.random() < fdt * 14) fxs.parts.push({ x: fx + (Math.random() - 0.5) * rad * 1.6, y: flockY + rad * 0.5, vx: (Math.random() - 0.5) * 20, vy: 50 + Math.random() * 30, life: 0, max: 0.7, kind: "dust", size: (3 + Math.random() * 3) * k });
  for (let i = fxs.parts.length - 1; i >= 0; i--) {
    const p = fxs.parts[i]; p.life += fdt;
    if (p.life >= p.max) { fxs.parts.splice(i, 1); continue; }
    p.x += p.vx * fdt; p.y += p.vy * fdt; p.vy += (p.kind === "wool" ? 120 : p.kind === "spark" ? -30 : 0) * fdt;
    const a = 1 - p.life / p.max;
    ctx.save(); ctx.globalAlpha = p.kind === "dust" ? a * 0.5 : a; ctx.translate(p.x, p.y);
    if (p.kind === "wool") { const gr = ctx.createRadialGradient(-p.size * 0.3, -p.size * 0.3, 1, 0, 0, p.size); gr.addColorStop(0, "#fffdf6"); gr.addColorStop(1, "#ddcfb2"); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, p.size, 0, Math.PI * 2); ctx.fill(); }
    else if (p.kind === "spark") { ctx.fillStyle = "#fff2a8"; ctx.beginPath(); for (let q = 0; q < 8; q++) { const r = q % 2 ? p.size * 0.35 : p.size * 1.5, an = (q * Math.PI) / 4 + p.life * 4; ctx.lineTo(Math.cos(an) * r, Math.sin(an) * r); } ctx.closePath(); ctx.fill(); }
    else { ctx.fillStyle = "#e8dcbc"; ctx.beginPath(); ctx.arc(0, 0, p.size * (1 + p.life), 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
  // 떠오르는 글자
  for (let i = floats.length - 1; i >= 0; i--) {
    const f = floats[i], age = (now - f.t0) / 1000;
    if (age > 1.1) { floats.splice(i, 1); continue; }
    ctx.save(); ctx.globalAlpha = Math.max(0, 1 - age / 1.1);
    text(f.text, f.x, f.y - age * 50, 24, f.tone === "good" ? "#d8ffbf" : f.tone === "gold" ? "#ffe066" : "#ffcfc4", f.tone === "bad" ? "#6e1a12" : "#203a10");
    ctx.restore();
  }
}
