// 나담 활쏘기 3D 활터(2026-12-30, 사용자: "활쏘는 콘텐츠가 2D이던데 3D로 바꾸고 리소스 재생성하고 바람이나 장애물 조금 넣어서 스테이지별 보상과 같이해서" ·
//   "캐릭터 펫정도는 그대로 적용하되 3D였으면 더좋겠고"). three.js 장면 — 바닥 · 과녁 · 화살은 입체, 캐릭터 · 펫 · 기마병 · 방패판은 그림 판(늘 카메라를 본다).
//   그림은 나노바나나 3(public/nadam, scripts/retro/nb-nadam.mjs), 캐릭터는 사냥터 활 시트, 펫은 사냥터 펫 공격 4칸 띠를 그대로 쓴다.
//   점수 · 바람 · 장애물 · 보상 식은 모두 nadamRules.ts(노드 검사). 이 파일은 그리기와 손 입력만 한다.
//   조작: 누르면 과녁 쪽으로 당겨 보기(확대) → 끌어서 조준 → 떼면 쏜다. 스페이스 · 방향키도 된다.
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import "./nadam.css";
import {
  NADAM_SHOTS, NADAM_STAGES, TARGET_FACE_R, aimSway, shotStartAim, arrowX, flightTime, nadamGoal, nadamPayout, nadamStage, nadamStageRewards, nadamStarNeeds,
  obstacleX, resolveShot, scoreShots, shotWind, swayGrowthMul, targetX, windSpeed, type NadamHit, type NadamShot,
} from "./nadamRules";
import { HUNTING_AREAS } from "../titans/model";
import { archerUrl } from "./archerArt";
import { CloseX } from "../ui/CloseX";
import { ConfirmExitModal } from "../ui/ConfirmExitModal";
import { sfxAreaUnlock, sfxBossFail, sfxCtl, sfxUiTap, sfxWeapon } from "../ui/sfx";
import type { SafeInsets } from "../game/toss";
import { NadamGame2D } from "./NadamGame2D";

export type NadamProps = {
  /** 지금 관문 단계(= 개척도, 1~4) — 이 단계를 이기면 다음 지역이 열린다 */
  area: number;
  /** 진행의 개척도 그대로(5 = 다 열림) — 그보다 낮은 단계는 이미 넘은 단계 */
  pioneered: number;
  character: string;
  /** 캐릭터 레벨 — 오를수록 조준 손떨림이 준다(swayGrowthMul, 2027-01-01) */
  heroLevel: number;
  /** 데려온 펫 id(없으면 "") */
  pet: string;
  /** 받은 보상 표시(claimedRewards) — 단계 별 보상을 다시 주지 않으려고 */
  claimed: readonly string[];
  insets: SafeInsets;
  onWin: (score: number, stage: number) => void;
  onBack: () => void;
};

const BASE = import.meta.env.BASE_URL;
const ART = (f: string) => `${BASE}nadam/${f}`;
const TARGET_Y = 1.3;
const ICON_GEM = `${BASE}ui/npc/reward-gems.png`, ICON_MAT = `${BASE}ui/npc/reward-materials.png`;

type Pop = { id: number; text: string; tone: "gold" | "good" | "miss"; x: number; y: number };
type Flying = { t0: number; T: number; ax: number; ay: number; wind: number; hit: NadamHit; mesh: THREE.Group };
type Result = { win: boolean; total: number; stars: number; gems: number; materials: number };

/** 단계마다 지금까지 받은 별(표시용) */
function stageStars(stage: number, claimed: readonly string[], pioneered: number): number {
  if (claimed.includes(`nadam-${stage}-3`)) return 3;
  if (claimed.includes(`nadam-${stage}-2`)) return 2;
  return claimed.includes(`nadam-${stage}-1`) || pioneered > stage ? 1 : 0;
}

export function NadamGame3D({ area: areaProp, pioneered: pioneeredProp, character, heroLevel, pet, claimed, insets, onWin, onBack }: NadamProps) {
  // 연 순간 값으로 고정 — 이기면 App 이 개척도를 올리는데, 결과 카드 · 단계 목록이 그 판 기준이어야 한다
  const [maxStage] = useState(areaProp);
  const [pioneered] = useState(pioneeredProp);
  const [stageNo, setStageNo] = useState(areaProp);
  const [phase, setPhase] = useState<"pick" | "play" | "result">("pick");
  const [practice, setPractice] = useState(false);
  // 활 쏘는 중 닫기 취소 경고(2027-01-02, 사용자: "콘텐츠 중간에 취소버튼 클릭시 ... 경고 얼럿") — 확인 없이 바로 나가 이번 판이 날아갔다
  const [confirmBack, setConfirmBack] = useState(false);
  const [hud, setHud] = useState<{ shots: NadamShot[]; total: number; wind: number; ready: boolean }>({ shots: [], total: 0, wind: 0, ready: true });
  const [result, setResult] = useState<Result | null>(null);
  const [pops, setPops] = useState<Pop[]>([]);
  const [glFail, setGlFail] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const stage = nadamStage(stageNo);
  const goal = nadamGoal(stageNo);
  const growthMul = swayGrowthMul(heroLevel);
  const here = HUNTING_AREAS[Math.max(0, Math.min(HUNTING_AREAS.length - 1, stageNo - 1))];
  const next = HUNTING_AREAS[Math.min(HUNTING_AREAS.length - 1, stageNo)];
  // 사수 그림(2026-12-31, 사용자: "모든 캐릭터 기준으로 · 3차원 느낌 · 활 쏠 때 자연스럽게") — 캐릭터마다 뒤에서 본 활쏘기 4칸(나노바나나 3, public/nadam/archer).
  //   예전엔 사냥터 활 시트(옆모습)를 썼고 활 시트가 없는 17명은 기본 주인공으로 나왔다.
  const sheetUrl = archerUrl(character);
  const petUrl = pet ? `${BASE}skinpacks/retro/topdown/m-pet-${pet}-atk.png` : "";
  // 그리기 상태는 ref(프레임마다 React 를 다시 그리지 않는다)
  const S = useRef({
    t: 0, offs: [] as number[], aim: { x: 0, y: 0 }, holding: false, held: 0, flying: null as Flying | null, cool: 0, done: false, reported: false,
    shotAnim: -9, playing: false, popId: 0, claimed, phase: "pick" as string,
  });
  S.current.claimed = claimed;
  S.current.phase = phase;
  const api = useRef<{ clear: () => void; fire: () => void; hold: () => void; drag: (dx: number, dy: number) => void; project: (x: number, y: number, z: number) => { x: number; y: number } } | null>(null);

  const resetRound = () => {
    const s = S.current;
    api.current?.clear();
    s.t = 0; s.offs = []; s.aim = shotStartAim(stage, 0); s.holding = false; s.held = 0; s.flying = null; s.cool = 0; s.done = false; s.reported = false; s.shotAnim = -9;
    setHud({ shots: [], total: 0, wind: shotWind(stage, 0), ready: true });
    setResult(null);
    setPops([]);
  };
  const start = (asPractice = false) => { sfxUiTap(); setPractice(asPractice); resetRound(); S.current.playing = true; setPhase("play"); };
  const toPick = () => { S.current.playing = false; setResult(null); setPhase("pick"); };

  const pop = (text: string, tone: Pop["tone"], x: number, y: number) => {
    const id = ++S.current.popId;
    setPops((p) => [...p.slice(-3), { id, text, tone, x, y }]);
    window.setTimeout(() => setPops((p) => p.filter((q) => q.id !== id)), 950);
  };

  // ── three.js 장면 — 단계가 바뀌면(거리 · 장애물이 다르다) 새로 짓는다 ──
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: "low-power" });
    } catch {
      setGlFail(true);
      return;
    }
    // 2026-12-31 퀄업("첫번째 첨부 화면도 퀄업좀") — 1.5 로 묶어 폰(dpr 3)에서 그림이 뭉개졌다. 2.5 까지 올린다
    renderer.setPixelRatio(Math.min(2.5, window.devicePixelRatio || 1));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    wrap.appendChild(renderer.domElement);
    renderer.domElement.className = "nadam-canvas";

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#57b0ea");   // 하늘 판 맨 위 빛 — 판 위로 잇는다
    scene.fog = new THREE.Fog("#a9ab5a", 45, 165);   // 먼 바닥이 하늘 판 아래 풀빛(#a9ab5a)으로 이어진다
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 400);
    const loader = new THREE.TextureLoader();
    const disposables: { dispose: () => void }[] = [];
    const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const tex = (url: string, pixel = true) => {
      const t = loader.load(url);
      t.colorSpace = THREE.SRGBColorSpace;
      if (pixel) t.magFilter = THREE.NearestFilter;
      else t.anisotropy = aniso;   // 하늘 · 바닥 — 비스듬히 누운 결이 번지지 않게
      disposables.push(t);
      return t;
    };
    const basic = (o: THREE.MeshBasicMaterialParameters) => { const m = new THREE.MeshBasicMaterial(o); disposables.push(m); return m; };
    const geo = <G extends THREE.BufferGeometry>(g: G) => { disposables.push(g); return g; };
    const dist = stage.dist;

    // 하늘 · 먼 산 · 나담 잔치 마당(파노라마 판, 1493 × 405) — 안개를 받지 않는다
    const skyTex = tex(ART("sky.webp"), false);
    // 판 높이 66m — 잔치 마당(그림 아래 40%)이 멀리 작게 보이고, 그 위는 같은 하늘빛 배경이 잇는다
    //   가로 화면에서 판 끝이 보이지 않게 양옆에 거울 그림을 한 장씩 더 잇는다(가운데가 원본)
    const SKY_W = 244, SKY_H = 66;
    skyTex.wrapS = THREE.MirroredRepeatWrapping;
    skyTex.repeat.x = 3; skyTex.offset.x = -1;
    const sky = new THREE.Mesh(geo(new THREE.PlaneGeometry(SKY_W * 3, SKY_H)), basic({ map: skyTex, fog: false }));
    sky.position.set(6, SKY_H / 2 - 4, -170);
    scene.add(sky);
    // 바닥 — 풀밭 결(한 장 4m)을 거울로 이어 붙인다
    const gTex = tex(ART("ground.webp"), false);
    gTex.wrapS = gTex.wrapT = THREE.MirroredRepeatWrapping;
    gTex.repeat.set(60, 100);
    const ground = new THREE.Mesh(geo(new THREE.PlaneGeometry(240, 400)), basic({ map: gTex }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, 0, -150);
    scene.add(ground);
    // 활터 길(흙 결) — 사수에서 과녁까지. 양 가장자리는 풀밭으로 스미게 투명도 띠(alphaMap)를 건다
    const LANE_W = 3;
    const lTex = tex(ART("lane.webp"), false);
    lTex.wrapS = lTex.wrapT = THREE.MirroredRepeatWrapping;
    lTex.repeat.set(1, (dist + 4) / LANE_W);
    const edgeCv = document.createElement("canvas");
    edgeCv.width = 64; edgeCv.height = 4;
    const eg = edgeCv.getContext("2d")!, eGrad = eg.createLinearGradient(0, 0, 64, 0);
    eGrad.addColorStop(0, "#000"); eGrad.addColorStop(0.2, "#fff"); eGrad.addColorStop(0.8, "#fff"); eGrad.addColorStop(1, "#000");
    eg.fillStyle = eGrad; eg.fillRect(0, 0, 64, 4);
    const edgeTex = new THREE.CanvasTexture(edgeCv);
    disposables.push(edgeTex);
    const lane = new THREE.Mesh(geo(new THREE.PlaneGeometry(LANE_W, dist + 4)), basic({ map: lTex, alphaMap: edgeTex, transparent: true, depthWrite: false }));
    lane.rotation.x = -Math.PI / 2;
    lane.position.set(0, 0.01, -dist / 2 + 1);
    scene.add(lane);

    // 둥근 그림자(그림 판 · 과녁 발밑)
    const shCv = document.createElement("canvas");
    shCv.width = shCv.height = 64;
    const shG = shCv.getContext("2d")!;
    const grd = shG.createRadialGradient(32, 32, 4, 32, 32, 31);
    grd.addColorStop(0, "rgba(0,0,0,.38)"); grd.addColorStop(1, "rgba(0,0,0,0)");
    shG.fillStyle = grd; shG.fillRect(0, 0, 64, 64);
    const shTex = new THREE.CanvasTexture(shCv);
    disposables.push(shTex);
    const shMat = basic({ map: shTex, transparent: true, depthWrite: false });
    const shGeo = geo(new THREE.CircleGeometry(0.5, 20));
    const shadow = (w: number, d: number) => { const m = new THREE.Mesh(shGeo, shMat); m.rotation.x = -Math.PI / 2; m.scale.set(w, d, 1); m.position.y = 0.02; return m; };

    // 그림 판 — 바닥에 선 그림(발이 y = 0)
    const billboard = (t: THREE.Texture, w: number, h: number) => {
      const mat = new THREE.SpriteMaterial({ map: t, transparent: true, alphaTest: 0.35 });
      disposables.push(mat);
      const sp = new THREE.Sprite(mat);
      sp.center.set(0.5, 0);
      sp.scale.set(w, h, 1);
      return sp;
    };

    // 거울 그림(왼쪽을 보는 판) — 그림 판은 음수 크기로 뒤집히지 않아 결을 거울로 한 재질을 따로 둔다
    const mirrored = (t: THREE.Texture) => { const m = t.clone(); m.wrapS = THREE.RepeatWrapping; m.repeat.x = -1; m.offset.x = 1; disposables.push(m); return m; };
    const flipper = (sp: THREE.Sprite) => {
      const right = sp.material, left = right.clone();
      left.map = mirrored(right.map!);
      disposables.push(left);
      return (dir: number) => { const want = dir < 0 ? left : right; if (sp.material !== want) sp.material = want; };
    };

    // 과녁 — 둥근 나무판(입체) + 앞면 그림 + 두 다리
    const target = new THREE.Group();
    target.position.set(0, TARGET_Y, -dist);
    const faceTex = tex(ART("target.webp"));
    const face = new THREE.Mesh(geo(new THREE.CircleGeometry(TARGET_FACE_R, 48)), basic({ map: faceTex, transparent: true, alphaTest: 0.3 }));
    face.position.z = 0.09;
    const body = new THREE.Mesh(geo(new THREE.CylinderGeometry(TARGET_FACE_R * 0.98, TARGET_FACE_R * 0.98, 0.16, 32, 1, true)), basic({ color: "#6b4426" }));
    body.rotation.x = Math.PI / 2;
    const back = new THREE.Mesh(geo(new THREE.CircleGeometry(TARGET_FACE_R * 0.98, 32)), basic({ color: "#4f311b" }));
    back.position.z = -0.08; back.rotation.y = Math.PI;
    target.add(face, body, back);
    const legMat = basic({ color: "#5a3a1f" }), legGeo = geo(new THREE.BoxGeometry(0.09, 1.9, 0.09));
    for (const sx of [-0.55, 0.55]) { const leg = new THREE.Mesh(legGeo, legMat); leg.position.set(sx, -0.55, -0.22); leg.rotation.x = -0.18; leg.rotation.z = sx * -0.12; target.add(leg); }
    const tShadow = shadow(2.4, 0.9);
    scene.add(target, tShadow);

    // 화살 — 입체(대 · 촉 · 깃). +z 가 촉
    const shaftGeo = geo(new THREE.CylinderGeometry(0.018, 0.018, 0.9, 6)), tipGeo = geo(new THREE.ConeGeometry(0.04, 0.12, 6)), fletchGeo = geo(new THREE.PlaneGeometry(0.16, 0.26));
    const shaftMat = basic({ color: "#8a5a2b" }), tipMat = basic({ color: "#cfd6dc" }), fletchMat = basic({ color: "#c8402f", side: THREE.DoubleSide });
    const makeArrow = () => {
      const g = new THREE.Group();
      const shaft = new THREE.Mesh(shaftGeo, shaftMat); shaft.rotation.x = Math.PI / 2;
      const tip = new THREE.Mesh(tipGeo, tipMat); tip.rotation.x = Math.PI / 2; tip.position.z = 0.5;
      const f1 = new THREE.Mesh(fletchGeo, fletchMat); f1.rotation.x = Math.PI / 2; f1.position.z = -0.38;
      const f2 = f1.clone(); f2.rotation.y = Math.PI / 2;
      g.add(shaft, tip, f1, f2);
      return g;
    };

    // 사수(뒤에서 본 활쏘기 4칸 띠 — 과녁 쪽을 보고 선다) · 펫(공격 4칸 띠, 왼쪽을 봐서 뒤집는다)
    const HERO_S = 3.3;   // 2027-01-02(사용자: "활쏠때 캐릭터사이즈 넘작은거 마저수정") — 2.5 는 과녁·장애물(2.6 전후)보다도 작아 사수가 왜소해 보였다
    const heroTex = tex(sheetUrl, false);
    heroTex.repeat.set(1 / 4, 1);
    const hero = billboard(heroTex, HERO_S, HERO_S);
    hero.position.set(-0.45, -0.12, 0.05);
    scene.add(hero, shadow(1.2, 0.5));
    let petSp: THREE.Sprite | null = null, petTex: THREE.Texture | null = null;
    if (petUrl) {
      petTex = tex(petUrl);
      petTex.repeat.set(-1 / 4, 1);
      petSp = billboard(petTex, 1.15, 1.05);
      petSp.position.set(1.05, 0, -0.5);
      const ps = shadow(0.8, 0.35); ps.position.set(1.05, 0.02, -0.5);
      scene.add(petSp, ps);
    }

    // 장애물 — 단계 표(nadamRules)대로. 그림 크기 = 막는 폭(반폭 w)에 맞춘다
    const riderTex = tex(ART("rider.webp")), shieldTex = tex(ART("shield.webp")), railMat = basic({ color: "#7a5230" });
    const obstacles = stage.obstacles.map((o) => {
      const g = new THREE.Group();
      g.position.z = -dist * o.at;
      const sp = o.kind === "rider" ? billboard(riderTex, 2.6, 2.16) : billboard(shieldTex, 1.47, 2.1);
      g.add(sp, shadow(o.kind === "rider" ? 2.2 : 1.1, 0.5));
      if (o.kind === "shield") {   // 방패판이 오가는 나무 길
        const rail = new THREE.Mesh(geo(new THREE.BoxGeometry(o.amp * 2 + 1.6, 0.06, 0.16)), railMat);
        rail.position.set(o.cx, 0.03, g.position.z);
        scene.add(rail);
      }
      scene.add(g);
      return { o, g, sp, face: flipper(sp), lastX: obstacleX(o, 0) };
    });

    // 꾸밈 — 양 · 건초 · 바위 · 울타리 · 바람 깃발(장애물 아님)
    const deco = (file: string, w: number, h: number, x: number, z: number, flip = false) => {
      const sp = billboard(tex(ART(file)), w, h);
      if (flip) flipper(sp)(-1);
      sp.position.set(x, 0, z);
      const s = shadow(w * 0.85, 0.45); s.position.set(x, 0.02, z);
      scene.add(sp, s);
      return sp;
    };
    deco("sheep.webp", 1.2, 0.95, -5.5, -6);
    deco("sheep.webp", 1.0, 0.8, 6.2, -dist * 0.6, true);
    deco("sheep.webp", 1.1, 0.87, -7.5, -dist * 0.85);
    deco("bale.webp", 1.4, 1.1, 3.6, -3.5);
    deco("bale.webp", 1.3, 1.02, -3.8, -dist - 2.5);
    deco("rock.webp", 1.6, 1.3, 5.5, -dist - 4);
    deco("rock.webp", 1.1, 0.9, -6, -dist * 0.35);
    for (let z = -9; z > -dist - 4; z -= 12) { deco("fence.webp", 2, 1.17, -5, z); deco("fence.webp", 2, 1.17, 5.2, z - 6); }
    // 나담 잔치 소품(2026-12-31 퀄업) — 활터 길 양옆 깃발 줄, 울타리 밖 구경꾼 · 차양 · 말, 과녁 뒤 게르 · 깃대 · 점수판, 사수 옆 북
    for (let z = -3.5; z > -dist + 1.5; z -= 4.6) { deco("bunting.webp", 2.9, 0.91, -2.35, z); deco("bunting.webp", 2.9, 0.91, 2.35, z - 2.3); }
    deco("drum.webp", 1.15, 1.28, -2.9, -1.2);
    deco("crowd.webp", 3.3, 1.98, -6.6, -dist * 0.3);
    deco("crowd.webp", 3.3, 1.98, 6.9, -dist * 0.55, true);
    deco("crowd.webp", 3.3, 1.98, -6.4, -dist * 0.8, true);
    deco("awning.webp", 3.0, 2.67, 7.6, -dist * 0.22);
    deco("awning.webp", 3.0, 2.67, -8.2, -dist * 0.58, true);
    deco("horse.webp", 2.3, 1.78, 8.6, -dist * 0.82);
    deco("scoreboard.webp", 2.1, 1.63, 4.9, -dist - 1.2);
    deco("flagpole.webp", 2.0, 3.68, -4.6, -dist - 3);
    deco("flagpole.webp", 2.0, 3.68, 6.2, -dist - 5);
    deco("ger.webp", 4.4, 4.17, -10.5, -dist - 12);
    deco("ger.webp", 4.0, 3.8, 11.5, -dist - 16, true);
    deco("ger.webp", 3.6, 3.42, 1.5, -dist - 22);
    const bannerTex = tex(ART("banner.webp"));
    const banners = [[3.3, -6], [-2.8, -dist * 0.55], [2.7, -dist + 1]].map(([x, z]) => {
      const sp = billboard(bannerTex, 1.6, 1.8);
      sp.position.set(x, 0, z);
      scene.add(sp);
      return { sp, face: flipper(sp) };
    });
    // 바람 가루 — 바람 방향으로 흐르는 흰 점
    const N = 70, dust = new Float32Array(N * 3);
    for (let i = 0; i < N; i += 1) { dust[i * 3] = (Math.random() - 0.5) * 16; dust[i * 3 + 1] = 0.3 + Math.random() * 3; dust[i * 3 + 2] = -Math.random() * (dist + 6); }
    const dustGeo = geo(new THREE.BufferGeometry());
    dustGeo.setAttribute("position", new THREE.BufferAttribute(dust, 3));
    const dustMat = new THREE.PointsMaterial({ color: "#ffffff", size: 0.07, transparent: true, opacity: 0.75 });
    disposables.push(dustMat);
    const dustPts = new THREE.Points(dustGeo, dustMat);
    scene.add(dustPts);

    // 조준점 — 과녁 판 위(깊이 무시, 늘 보인다)
    const retCv = document.createElement("canvas");
    retCv.width = retCv.height = 64;
    const rg = retCv.getContext("2d")!;
    rg.strokeStyle = "#2a1a08"; rg.lineWidth = 7; rg.beginPath(); rg.arc(32, 32, 20, 0, Math.PI * 2); rg.stroke();
    rg.strokeStyle = "#fff6d0"; rg.lineWidth = 3.5; rg.beginPath(); rg.arc(32, 32, 20, 0, Math.PI * 2); rg.stroke();
    rg.fillStyle = "#fff6d0"; rg.fillRect(30, 4, 4, 14); rg.fillRect(30, 46, 4, 14); rg.fillRect(4, 30, 14, 4); rg.fillRect(46, 30, 14, 4);
    const retTex = new THREE.CanvasTexture(retCv);
    disposables.push(retTex);
    const retMat = new THREE.SpriteMaterial({ map: retTex, depthTest: false, transparent: true });
    disposables.push(retMat);
    const reticle = new THREE.Sprite(retMat);
    reticle.scale.set(0.52, 0.52, 1);
    reticle.renderOrder = 10;
    scene.add(reticle);

    // 궤적선(2027-01-03) — 당기는 동안 활에서 바람에 휘어 날아갈 예상 지점까지 점선으로 보여 준다
    const TRAJ_N = 18;
    const trajPos = new Float32Array(TRAJ_N * 3);
    const trajGeo = new THREE.BufferGeometry();
    trajGeo.setAttribute("position", new THREE.BufferAttribute(trajPos, 3));
    const trajMat = new THREE.PointsMaterial({ color: 0xffe58a, size: 0.09, transparent: true, opacity: 0.85, depthTest: false });
    disposables.push(trajGeo, trajMat);
    const trajDots = new THREE.Points(trajGeo, trajMat);
    trajDots.renderOrder = 9;
    trajDots.visible = false;
    scene.add(trajDots);

    // 카메라 — 평소: 사수 왼쪽 뒤 위에서 활터를 내려다본다. 누르는 동안: 사수 오른쪽 어깨에서 과녁을 당겨 본다
    const P0 = new THREE.Vector3(2.1, 3.2, 6.6), L0 = new THREE.Vector3(-1.05, 1.1, -dist * 0.36);
    const P1 = new THREE.Vector3(0.6, 1.72, 1.6), L1 = new THREE.Vector3(0, TARGET_Y, -dist);
    const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), aimAt = new THREE.Vector3();
    const AIM_D = 2;   // 당겨 볼 때 사수를 세우는 자리 — 카메라 앞 2m
    let zoom = 0, W = 1, H = 1;
    const fovAim = () => (2 * Math.atan(4.6 / (dist + 1.6)) * 180) / Math.PI;   // 과녁 높이에서 화면 세로 9.2m
    const fit = () => {
      const r = wrap.getBoundingClientRect();
      W = Math.max(1, r.width); H = Math.max(1, r.height);
      renderer.setSize(W, H, false);
      camera.aspect = W / H;
      camera.updateProjectionMatrix();
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(wrap);
    const tmp = new THREE.Vector3();
    const project = (x: number, y: number, z: number) => {
      tmp.set(x, y, z).project(camera);
      return { x: (tmp.x * 0.5 + 0.5) * W, y: (-tmp.y * 0.5 + 0.5) * H };
    };
    // 과녁 거리에서 화면 1px = 몇 m — 끌기를 조준 이동으로 바꾼다
    const metersPerPx = () => (2 * Math.tan(((camera.fov * Math.PI) / 180) / 2) * camera.position.distanceTo(L1)) / H;

    const s = S.current;
    let wind = shotWind(stage, s.offs.length);
    const arrows: THREE.Group[] = [];
    const fire = () => {
      if (!s.playing || s.done || s.flying || s.cool > 0 || s.offs.length >= NADAM_SHOTS) { s.holding = false; return; }
      const sw = aimSway(stage, s.t, s.held, growthMul), ax = s.aim.x + sw.x, ay = s.aim.y + sw.y;
      const hit = resolveShot(stage, ax, ay, wind, s.t);
      const mesh = makeArrow();
      scene.add(mesh);
      arrows.push(mesh);
      s.flying = { t0: s.t, T: flightTime(stage), ax, ay, wind, hit, mesh };
      s.holding = false;
      s.shotAnim = s.t;
      sfxWeapon("bow");
    };
    api.current = {
      clear: () => { for (const a of arrows) a.removeFromParent(); arrows.length = 0; wind = shotWind(stage, 0); },
      fire,
      hold: () => { if (s.playing && !s.done && !s.flying && s.cool <= 0) s.holding = true; },
      drag: (dx, dy) => {
        if (!s.holding) return;
        const k = metersPerPx();
        s.aim.x = Math.max(-3, Math.min(3, s.aim.x + dx * k));
        s.aim.y = Math.max(-2, Math.min(2, s.aim.y - dy * k));
      },
      project,
    };
    if (import.meta.env.DEV) {
      // 검사 훅 — 조준(과녁 단위) · 쏘기 · 상태 · 시간 건너뛰기 · 바람 반영 정답 조준
      (window as unknown as { __nadam?: unknown }).__nadam = {
        aim: (x: number, y: number) => { s.aim = { x, y }; },
        fire: () => { s.holding = true; fire(); },
        perfect: () => { const T = flightTime(stage), sw = aimSway(stage, s.t, s.held, growthMul); s.aim = { x: targetX(stage, s.t + T) - wind - sw.x, y: -sw.y }; },
        state: () => ({ stage: stage.area, offs: [...s.offs], done: s.done, flying: !!s.flying, cool: s.cool, wind, t: s.t, goal: nadamGoal(stage.area), playing: s.playing }),
        blockedNow: () => { const sw = aimSway(stage, s.t, s.held, growthMul); return resolveShot(stage, s.aim.x + sw.x, s.aim.y + sw.y, wind, s.t).blocked; },
      };
    }

    const clock = new THREE.Clock();
    let raf = 0, visible = !document.hidden, alive = true;
    const onVis = () => { visible = !document.hidden; cancelAnimationFrame(raf); if (visible && alive) { clock.getDelta(); raf = requestAnimationFrame(loop); } };   // 숨기기 전에 걸린 프레임과 겹쳐 두 고리가 되지 않게
    document.addEventListener("visibilitychange", onVis);
    let holdT0 = -9, wasHolding = false, landT = -9, wasFlying = false;

    function land(f: Flying) {
      const hit = f.hit;
      s.offs.push(hit.off);
      const sc = scoreShots(s.offs), last = sc.shots[sc.shots.length - 1];
      const at = project(f.mesh.position.x, f.mesh.position.y + 0.4, f.mesh.position.z);
      if (hit.blocked) {
        const ob = obstacles.find((o) => o.o.at === hit.at) ?? obstacles[0];
        ob?.g.attach(f.mesh);
        pop(hit.blocked === "rider" ? "기마병에 막힘!" : "방패에 막힘!", "miss", at.x, at.y);
        sfxCtl("block");
      } else if (hit.off <= TARGET_FACE_R) {
        target.attach(f.mesh);
        pop(last.ring === 10 ? `정중앙! +${last.points}` : last.ring === 0 ? "테두리" : `+${last.points}`, last.ring >= 8 ? "gold" : last.ring > 0 ? "good" : "miss", at.x, at.y);
        if (last.ring >= 8) sfxCtl(last.ring === 10 ? "perfect" : "good");
      } else {
        pop("빗나감", "miss", at.x, at.y);
        scene.remove(f.mesh);
      }
      s.flying = null;
      s.cool = 0.75;
      s.held = 0;
      if (s.offs.length < NADAM_SHOTS) s.aim = shotStartAim(stage, s.offs.length);   // 다음 화살을 메기면 조준이 흐트러진다 — 발마다 다시 겨눈다
      wind = shotWind(stage, s.offs.length);
      setHud({ shots: sc.shots, total: sc.total, wind, ready: false });
      if (s.offs.length >= NADAM_SHOTS && !s.done) {
        s.done = true;
        window.setTimeout(() => {
          const win = sc.total >= nadamGoal(stage.area);
          const pay = nadamPayout(stage.area, sc.total, S.current.claimed, pioneered > stage.area);
          if (win && !practice && !S.current.reported) { S.current.reported = true; sfxAreaUnlock(); onWin(sc.total, stage.area); }
          if (!win || practice) sfxBossFail();
          S.current.playing = false;
          setResult({ win: win && !practice, total: sc.total, stars: pay.stars, gems: win && !practice ? pay.gems : 0, materials: win && !practice ? pay.materials : 0 });
          setPhase("result");
        }, 900);
      }
    }

    function loop() {
      if (!visible || !alive) return;
      const dt = Math.min(0.05, clock.getDelta());
      s.t += dt;
      const t = s.t;
      if (!s.flying) wind = shotWind(stage, s.offs.length);
      if (s.holding) s.held += dt;   // 오래 당기면 손이 떨린다(holdFatigue)
      if (s.cool > 0) { s.cool -= dt; if (s.cool <= 0 && !s.done) setHud((h) => ({ ...h, ready: true })); }
      // 과녁 · 장애물 움직임
      const tx = targetX(stage, t);
      target.position.x = tx; tShadow.position.set(tx, 0.02, -dist + 0.2);
      for (const ob of obstacles) {
        const x = obstacleX(ob.o, t);
        ob.g.position.x = x;
        const dir = Math.sign(x - ob.lastX);
        if (dir && ob.o.kind === "rider") ob.face(dir);
        ob.lastX = x;
        if (ob.o.kind === "rider") ob.sp.position.y = Math.abs(Math.sin(t * 9)) * 0.08;   // 말이 뛴다
      }
      // 바람 — 깃발 방향 · 길이, 가루 흐름
      const wdir = wind === 0 ? 1 : Math.sign(wind), wk = Math.min(1, Math.abs(wind) / 0.75);
      for (const b of banners) { b.face(wdir); b.sp.scale.set(1.6 * (0.55 + 0.45 * wk) * (1 + Math.sin(t * 7 + b.sp.position.z) * 0.04 * (0.3 + wk)), 1.8, 1); }
      dustMat.opacity = wind === 0 ? 0 : 0.35 + 0.5 * wk;
      if (wind !== 0) {
        for (let i = 0; i < N; i += 1) {
          let x = dust[i * 3] + wind * 9 * dt * (0.6 + (i % 5) * 0.12);
          if (x > 8) x -= 16; if (x < -8) x += 16;
          dust[i * 3] = x;
          dust[i * 3 + 1] += Math.sin(t * 2 + i) * 0.004;
        }
        dustGeo.attributes.position.needsUpdate = true;
      }
      // 사수 그림 칸 — 누르면 반 당김(0.2초)을 거쳐 다 당김에 머물고, 놓으면 놓은 자세(0.42초) 뒤 다시 화살을 메긴다.
      //   그림 네 장 사이는 몸짓으로 잇는다: 당기는 동안 뒤로 기대며 살짝 떨고, 놓는 순간 앞으로 튕겼다 돌아온다.
      const since = t - s.shotAnim;
      if (s.holding && !wasHolding) holdT0 = t;
      wasHolding = s.holding;
      const held = t - holdT0;
      // 쏜 뒤 자세(4번째 칸)는 화살이 나는 동안과 떨어진 뒤 0.5초까지 이어 간다 — 당겨 본 화면이 돌아올 때 활을 놓은 모습이 보이고, 그 뒤에 활을 내린다
      if (wasFlying && !s.flying) landT = t;
      wasFlying = !!s.flying;
      const col = s.holding ? (held < 0.2 ? 1 : 2) : s.flying || t - landT < 0.5 || since < 0.42 ? 3 : 0;
      heroTex.offset.set(col / 4, 0);
      const kick = since < 0.42 ? Math.sin(Math.min(1, since / 0.18) * Math.PI) * (1 - since / 0.42) : 0;   // 놓는 순간의 반동
      const draw = s.holding ? Math.min(1, held / 0.3) : 0;
      const breath = Math.sin(t * 2.2) * 0.008;
      hero.scale.set(HERO_S * (1 + kick * 0.035 - draw * 0.012), HERO_S * (1 + breath - kick * 0.03 + draw * 0.012), 1);
      const sway = kick * 0.05 - draw * 0.03 + (s.holding && held > 0.5 ? Math.sin(t * 38) * 0.004 : 0);
      hero.position.set(-0.45 + sway, -0.12, 0.05);
      if (petTex && petSp) {
        const happy = s.offs.length > 0 && since < 1.2 && ringOfLast() >= 8;
        const c = happy ? Math.floor(t * 8) % 4 : Math.floor(t * 2) % 2 === 0 ? 2 : 3;
        petTex.offset.set((c + 1) / 4, 0);
        petSp.position.y = happy ? Math.abs(Math.sin(t * 10)) * 0.25 : 0;
      }
      // 날아가는 화살 — 옆은 바람이 쌓이는 곡선(arrowX), 위아래는 얕은 포물선
      const f = s.flying;
      if (f) {
        const stopAt = f.hit.blocked ? f.hit.at : f.hit.off <= TARGET_FACE_R ? 1 : 1.25;
        const k = Math.min(stopAt, (t - f.t0) / f.T);
        const pos = (q: number) => tmp.set(arrowX(f.ax, f.wind, q), 1.48 + (TARGET_Y + f.ay - 1.48) * q + Math.sin(Math.PI * Math.min(1, q)) * 0.16 - Math.max(0, q - 1) * 3, -0.3 + (-dist + 0.12 + 0.3) * q);
        f.mesh.position.copy(pos(k));
        f.mesh.lookAt(pos(Math.min(stopAt + 0.02, k + 0.02)));
        if (k >= stopAt) land(f);
      }
      // 카메라 — 누르거나 화살이 나는 동안 당겨 보기
      const want = s.holding || !!s.flying ? 1 : 0;
      // 누른 첫 0.2초는 천천히 당겨 본다 — 활을 당기는 모습이 화면에 남는다
      zoom += (want - zoom) * Math.min(1, dt * (want ? (s.holding && t - holdT0 < 0.2 ? 2.2 : 7) : 3.5));
      const e = zoom * zoom * (3 - 2 * zoom);
      camPos.lerpVectors(P0, P1, e); camLook.lerpVectors(L0, L1, e);
      camera.position.copy(camPos);
      camera.fov = 50 + (fovAim() - 50) * e;
      camera.updateProjectionMatrix();
      camera.lookAt(camLook);
      // 당겨 보는 동안에도 사수가 화면 왼쪽 아래에 남는다(2026-12-31, 사용자: "활 쏠 때 특히 자연스럽게") — 당겨 본 화면은 시야가 좁아 제자리 사수가 화면 밖이었고,
      //   캐릭터마다 그린 당김 · 놓음 칸이 보이지 않았다. 카메라 앞 AIM_D 에 평소와 비슷한 화면 크기(세로의 42% 칸)로 옮겨 세운다. 당겨 보는 정도(e)만큼 제자리에서 그 자리로 옮겨 간다.
      if (e > 0.001) {
        camera.updateMatrixWorld();
        const hV = 2 * AIM_D * Math.tan((camera.fov * Math.PI) / 360), k = (hV * 0.42) / HERO_S;
        aimAt.set(-0.56 * hV * camera.aspect * 0.5 + sway * k, -1.04 * hV * 0.5, -AIM_D).applyMatrix4(camera.matrixWorld);
        hero.position.lerp(aimAt, e);
        hero.scale.multiplyScalar(1 + (k - 1) * e);
      }
      // 조준점 + 궤적선 — 당겨 볼 때만
      const sw = aimSway(stage, t, s.held, growthMul);
      const axNow = s.aim.x + sw.x, ayNow = s.aim.y + sw.y;
      reticle.position.set(axNow, TARGET_Y + ayNow, -dist + 0.2);
      retMat.opacity = Math.max(0, e * 1.6 - 0.2);
      reticle.visible = s.playing && retMat.opacity > 0.02;
      trajDots.visible = s.playing && s.holding && retMat.opacity > 0.05;
      if (trajDots.visible) {
        for (let i = 0; i < TRAJ_N; i += 1) {
          const q = (i + 1) / TRAJ_N;
          trajPos[i * 3] = arrowX(axNow, wind, q);
          trajPos[i * 3 + 1] = 1.48 + (TARGET_Y + ayNow - 1.48) * q + Math.sin(Math.PI * q) * 0.16;
          trajPos[i * 3 + 2] = -0.3 + (-dist + 0.12 + 0.3) * q;
        }
        trajGeo.attributes.position.needsUpdate = true;
        trajMat.opacity = Math.min(0.88, retMat.opacity);
      }
      renderer.render(scene, camera);
      raf = requestAnimationFrame(loop);
    }
    const ringOfLast = () => { const n = s.offs.length; return n ? scoreShots(s.offs).shots[n - 1].ring : 0; };
    raf = requestAnimationFrame(loop);
    setHud((h) => ({ ...h, wind }));

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      api.current = null;
      for (const d of disposables) d.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stageNo, sheetUrl, petUrl]);

  // 키보드 — 스페이스 누름 = 당기기, 뗌 = 쏘기. 방향키 = 조준
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (S.current.phase !== "play") return;
      if (e.code === "Space" || e.code === "Enter") { e.preventDefault(); if (!e.repeat) api.current?.hold(); }
      const d = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }[e.code];
      if (d) { e.preventDefault(); if (!S.current.holding) api.current?.hold(); api.current?.drag(d[0], d[1]); }
    };
    const up = (e: KeyboardEvent) => { if (S.current.phase === "play" && (e.code === "Space" || e.code === "Enter")) { e.preventDefault(); api.current?.fire(); } };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); };
  }, []);

  const last = useRef<{ x: number; y: number; id: number } | null>(null);
  const onDown = (e: React.PointerEvent) => {
    if (phase !== "play" || (e.pointerType === "mouse" && e.button !== 0)) return;
    last.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    api.current?.hold();
  };
  const onMove = (e: React.PointerEvent) => {
    const l = last.current;
    if (!l || l.id !== e.pointerId) return;
    api.current?.drag(e.clientX - l.x, e.clientY - l.y);
    last.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
  };
  const onUp = (e: React.PointerEvent) => {
    if (!last.current || last.current.id !== e.pointerId) return;
    last.current = null;
    api.current?.fire();
  };
  const onCancel = () => { last.current = null; S.current.holding = false; };

  if (glFail) return <NadamGame2D area={maxStage} character={character} insets={insets} onWin={(score) => onWin(score, maxStage)} onBack={onBack} />;
  const left = NADAM_SHOTS - hud.shots.length;
  const combo = hud.shots.length ? hud.shots[hud.shots.length - 1].combo : 0;
  const needs = nadamStarNeeds(stageNo), table = nadamStageRewards(stageNo);
  const have = stageStars(stageNo, claimed, pioneered);
  const windArrow = hud.wind > 0 ? "→" : hud.wind < 0 ? "←" : "";
  return (
    <div className="nadam-screen nadam-3d" style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}>
      <div className="nadam-field" ref={wrapRef} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onCancel} />
      <header className="nadam-hud" style={{ top: insets.top + 8 }}>
        <CloseX onClose={phase === "play" ? () => setConfirmBack(true) : onBack} />
        <p className="nadam-title"><img src={ART("ui-crest.webp")} alt="" /><span><small>{practice ? "연습 모드" : "나담 활쏘기"}</small><b>{stageNo}단계 · {stage.name}</b></span></p>
        {phase !== "pick" && (
          <>
            <div className={`nadam-board${hud.total >= goal ? " is-clear" : ""}`}>
              <img className="nadam-board-icon" src={ART("ui-bullseye.webp")} alt="" />
              <div className="nadam-score"><b>{hud.total}</b><small> / 목표 {goal}점</small></div>
              <img className="nadam-board-icon" src={ART("ui-goal.webp")} alt="" />
              {/* 목표 막대 — 끝이 ★3, 눈금 셋이 ★1(목표) · ★2 · ★3 */}
              <div className="nadam-bar" aria-hidden="true">
                <i style={{ width: `${Math.min(100, (hud.total / needs[2]) * 100)}%` }} />
                {needs.map((n, k) => <span key={k} className={hud.total >= n ? "on" : ""} style={{ left: `${(n / needs[2]) * 100}%` }} />)}
              </div>
            </div>
            <div className="nadam-arrows" aria-label={`남은 화살 ${left}발`}>
              {Array.from({ length: NADAM_SHOTS }, (_, i) => <i key={i} className={i < hud.shots.length ? "used" : i === NADAM_SHOTS - 1 ? "last" : ""} />)}
            </div>
            <p className={`nadam-wind${hud.wind === 0 ? " is-calm" : ""}`}>
              <img src={ART("ui-wind.webp")} alt="" style={hud.wind < 0 ? { transform: "scaleX(-1)" } : undefined} />
              {hud.wind === 0 ? "바람 없음" : <>바람 {windArrow} {windSpeed(hud.wind).toFixed(1)}m/s</>}
            </p>
            {combo >= 2 && <p className="nadam-combo" key={combo}><img src={ART("ui-combo.webp")} alt="" />콤보 <b>{combo}</b></p>}
          </>
        )}
      </header>
      {pops.map((p) => <span key={p.id} className={`nadam-pop is-${p.tone}`} style={{ left: p.x, top: p.y }}>{p.text}</span>)}
      {phase === "play" && hud.shots.length === 0 && (
        <p className="nadam-hint" style={{ bottom: insets.bottom + 18 }}>
          누르고 있으면 과녁을 당겨 봅니다. 끌어서 조준하고 떼면 쏩니다. 쏠 때마다 다시 겨누고, 오래 당기면 손이 떨립니다{stage.windMax > 0 ? ". 바람만큼 반대로 겨누세요" : ""}{stage.obstacles.length ? ". 지나가는 기마병 · 방패에 막히면 0점" : ""}
        </p>
      )}
      {phase === "pick" && (
        <div className="nadam-result is-pick" role="dialog" aria-modal="true">
          <div className="nadam-result-card nadam-pick">
            <img className="nadam-card-crest" src={ART("ui-crest.webp")} alt="" />
            <p className="nadam-result-head">나담 활쏘기</p>
            {maxStage > 1 && (
              <div className="nadam-stages" role="tablist">
                {NADAM_STAGES.slice(0, maxStage).map((st) => (
                  <button key={st.area} type="button" role="tab" aria-selected={st.area === stageNo} className={`nadam-stage${st.area === stageNo ? " is-on" : ""}`} onClick={() => { sfxUiTap(); setStageNo(st.area); }}>
                    <b>{st.area}단계</b>
                    <span className="nadam-stars">{[1, 2, 3].map((k) => <i key={k} className={k <= stageStars(st.area, claimed, pioneered) ? "on" : ""}>★</i>)}</span>
                  </button>
                ))}
              </div>
            )}
            <p className="nadam-result-text">
              {stage.name} · 과녁 {stage.dist}m. {stage.windMax > 0 ? `바람은 최대 ${windSpeed(stage.windMax).toFixed(1)}m/s입니다.` : "바람이 없습니다."}
              {stage.move > 0 ? " 과녁이 움직입니다." : ""}{stage.obstacles.length ? ` 장애물이 ${stage.obstacles.length}개 있습니다.` : ""}
              {growthMul > 0.5 && " 레벨이 오르면 조준이 안정됩니다."}
            </p>
            <ul className="nadam-rewards">
              {table.map((r, i) => (
                <li key={i} className={i < have ? "is-got" : ""}>
                  <span className="nadam-stars">{Array.from({ length: i + 1 }, (_, k) => <i key={k} className="on">★</i>)}</span>
                  <small>{needs[i]}점{i === 0 ? (stageNo === maxStage && pioneered <= stageNo ? ` · ${next.name} 열림` : " · 우승") : ""}</small>
                  <span className="nadam-rw">
                    {r.gems > 0 && <><img src={ICON_GEM} alt="보석" />{r.gems}</>}
                    {r.materials > 0 && <><img src={ICON_MAT} alt="강화석" />{r.materials}</>}
                  </span>
                  {i < have && <em>받음</em>}
                </li>
              ))}
            </ul>
            <div style={{ display: "flex", gap: "8px", width: "100%" }}>
              <button type="button" className="nadam-btn" style={{ flex: 1 }} onClick={() => start(true)}>연습 모드</button>
              <button type="button" className="nadam-btn is-main" style={{ flex: 2 }} onClick={() => start(false)}>도전!</button>
            </div>
          </div>
        </div>
      )}
      {phase === "result" && result && (
        <div className="nadam-result" role="dialog" aria-modal="true">
          <div className={`nadam-result-card ${result.win ? "is-win" : "is-lose"}`}>
            <img className="nadam-card-crest" src={ART(result.win ? "ui-medal.webp" : "ui-bullseye.webp")} alt="" />
            <p className="nadam-result-head">{practice ? "연습 완료" : result.win ? "나담 우승" : "아쉽게 졌습니다"}</p>
            <p className="nadam-stars is-big">{[1, 2, 3].map((k) => <i key={k} className={k <= result.stars ? "on" : ""}>★</i>)}</p>
            <p className="nadam-result-score">{result.total}점 <small>/ 목표 {goal}점</small></p>
            {result.win ? (
              <>
                {stageNo === maxStage && pioneered <= stageNo && <p className="nadam-result-text">{here.name} 부족이 따릅니다. {next.name} 길이 열렸습니다</p>}
                {result.gems + result.materials > 0
                  ? <p className="nadam-result-reward"><img src={ICON_GEM} alt="" />보석 +{result.gems}{result.materials > 0 && <> <img src={ICON_MAT} alt="" />강화석 +{result.materials}</>}</p>
                  : <p className="nadam-result-text">이 별 보상은 이미 받았습니다{result.stars < 3 ? `. ★${result.stars + 1} 은 ${needs[result.stars]}점` : ""}</p>}
                {stageNo === maxStage && pioneered <= stageNo
                  ? <button type="button" className="nadam-btn is-main" onClick={onBack}>다음 지역으로</button>
                  : <button type="button" className="nadam-btn is-main" onClick={() => start(practice)}>다시 쏘기</button>}
                <button type="button" className="nadam-btn" onClick={toPick}>단계 고르기</button>
              </>
            ) : (
              <>
                <p className="nadam-result-text">{goal - result.total}점 모자랍니다. 몇 번이든 다시 쏠 수 있습니다</p>
                <button type="button" className="nadam-btn is-main" onClick={() => start(practice)}>다시 쏘기</button>
                <button type="button" className="nadam-btn" onClick={onBack}>사냥터로</button>
              </>
            )}
          </div>
        </div>
      )}
      {confirmBack && <ConfirmExitModal onStay={() => setConfirmBack(false)} onLeave={() => { setConfirmBack(false); onBack(); }} />}
    </div>
  );
}
