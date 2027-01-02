// 위에서 보는 사냥터 캔버스 (2026-12-11, 사용자: "사냥터 기준으로 반영 시작" — A안: 탑뷰 난전 · 닿은 자리에 생기는 스틱 · 사방에서 오는 적 · 상하좌우 걷기)
//   전투 계산은 TitansGame 그대로 — 여기는 그 상태(만남 · 남은 체력 · 동료 공격 · 맞은 숫자)를 받아 그린다(sim.ts).
//   프레임마다 React 상태를 바꾸지 않는다: 자기 rAF 로 돌고, 명패 · 대상 표시는 DOM 앵커를 transform 으로만 옮긴다.
//   전장이 화면에 없거나 탭이 숨으면 멈춘다. 저사양(lowFx)이면 무리 · 숫자 · 불꽃을 줄인다.
// 2판 (2026-12-11, 사용자: "맵 크기 10배로 키우고 동료 제거하고 장비 파츠랑 스킬 이펙트에 몰방" · "준카소 게임개발 모드를 참고")
//   · 맵(화면 놀이 칸의 10배 넓이)을 카메라가 따라 비춘다. 지형지물(worldProps) · 맵 테두리 · 오른쪽 위 작은 지도
//   · 동료는 그리지 않는다 — 동료 공격 신호는 주인공 장비 파츠 타격(skillFx gearStrike), 동료가 맞던 숫자는 주인공 위
//   · 주인공 = 낀 파츠를 도트에 입힌 시트(gearDress) + 손에 든 무기(휘두름) + 높은 등급 발밑 빛
//   · 스킬 = cast() 가 스킬마다 순서표(skillFx)대로. 흔들림 · 번쩍임 · 배율 튀김 · 히트스톱 · 번개는 sim 이 감쇠시킨다
import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { assetUrl } from "../../asset";
import { AWAKEN_LOOKS, awakenLookOf, awakenTint } from "../awakenLooks";
import horseSheetUrl from "../../ui/malgai-horse-v2.png";
import { characterWeapon } from "../weapons";
// 창 · 활 · 지팡이 — 나노바나나 2 통째 시트(scripts/retro/nb-hunter-sheet.mjs, 2026-12-14). 창은 예전엔 khan-base 옛 도트(철퇴 · 금 갑옷 칸)로 떨어졌고,
//   활 · 지팡이 1판(nb-hunter-hero.mjs)은 달리기 칸에 무기가 없고 아래 공격 줄이 옆 공격을 그대로 썼다
//   시트 url · 받기 캐시는 heroArt.ts(앱 부팅 때 미리 받는다)
import { AREA_ART, FIT_BY_URL, bowSheetUrl, combatSheetUrl, generatedFailed, generatedImage, heroSheetFor, mongolImage, spearSheetUrl, staffSheetUrl } from "./heroArt";
// 탈것 15종 달리기 줄 + 칸마다 안장 자리(scripts/retro/nb-mount-strips.mjs, 2026-12-14)
import mountAnchors from "./mountAnchors.json";
import { formatGold } from "../model";
import { PET_SAY_MS } from "../petAdvice";
import { npcArtPath, stageNpcFor } from "../stageNpcs";
import { AWAKEN_ATK, AWAKEN_SEC, AWAKEN_SPD, awaken, awakened, awakenShowOf, canHeroSkill, GER_CD, GIANT_SCALE, HERO_DASH_RANGE, ITEM_LIFE, ITEM_RGB, MSHOT_R, ALLY_ATK_DUR, ALLY_ATK_IMPACT, PET_HIT, ATK_DUR, ATK_IMPACT, DIR_INDEX, EL_RGB, FOCUS_MAX, RUSH_ATK, STICK_R, allyAttack, allyFlinch, canAllyAutoAttack, canHeroAutoAttack, comboMul, heroAttack, heroRoll, invulnerable, juice, monsterInReach, pickStriker, rollLeft, rollStock, strikerOf, ROLL_CD, heroBlock, heroHurt, heroTag, heroText, hit, inLaneMons, meleeInReach, killTarget, later, lockAt, makeSim, numLife, petPounce, rushing, setAllies, setPet, setRoom, setView, setWalk, spawnEncounter, step, stickDown, stickMove, stickUp, target, visible, type AllyRole, type BossAtk, type Dir, type FieldEvent, type HitIn, type Mon, type RoomKind, type Sim, type WeaponKind } from "./sim";
import { SKILL_EFFECTS, type SkillEffect } from "../skills";
import { castSkill, gearStrike, laneCount, type CastOpt } from "./skillFx";
import { ALLIES_ON } from "../../progression/contentCut";
import { AIM_HALF, AIM_LEN, CHARGE_FULL, DASH_LEN, chargeAt, type CtlKind } from "./skillControl";
import { sfxCtl, sfxGearStrike, sfxRoll, sfxRush, sfxSkillCast } from "../../ui/sfx";
import { haptic } from "../../ui/haptics";
import { applyLowFx, frameMonitor, setLowFx } from "../../ui/perfMode";
import { dressKey, dressSheet, gearGlow, type Dress, type DressZones } from "./gearDress";
import { scatterProps, type Prop } from "./worldProps";
import { drawMapEdge } from "./mapEdge";
import { placeBlocks, tilingFor } from "./bgObstacles";
import { buildWalk, flowFrom, openNear, reachableNear, type Bridge, type WaterMask } from "./walkGrid";
import waterMasks from "./waterMasks.json";

/** 다리(2026-12-14) — 걷기 칸(walkGrid)이 강으로 끊긴 땅을 잇는 자리. 판자를 가로로 깔고 양쪽에 밧줄 난간 · 끝 말뚝 */
function drawBridge(g: CanvasRenderingContext2D, b: Bridge) {
  const len = Math.hypot(b.x1 - b.x0, b.y1 - b.y0), w = 22;
  g.save();
  g.translate(b.x0, b.y0); g.rotate(Math.atan2(b.y1 - b.y0, b.x1 - b.x0));
  g.fillStyle = "rgba(20,30,40,.28)"; g.fillRect(2, -w / 2 + 4, len, w);
  g.fillStyle = "#3a2414"; g.fillRect(0, -w / 2 - 1, len, w + 2);
  for (let x = 1, k = 0; x < len - 1; x += 5, k += 1) { g.fillStyle = k % 3 === 1 ? "#a8743f" : k % 3 === 2 ? "#8c5d31" : "#9b6837"; g.fillRect(x, -w / 2, Math.min(4, len - 1 - x), w); g.fillStyle = "rgba(255,230,180,.25)"; g.fillRect(x, -w / 2, Math.min(4, len - 1 - x), 1); }
  g.fillStyle = "#5c3a1d"; g.fillRect(0, -w / 2 - 3, len, 2); g.fillRect(0, w / 2 + 1, len, 2);
  g.fillStyle = "#2e1c0e"; for (const x of [0, len - 4]) { g.fillRect(x, -w / 2 - 5, 4, 5); g.fillRect(x, w / 2 + 1, 4, 5); }
  g.restore();
}
import { skinPackDir } from "../../skin/skinPack";
import { fxImage, loadChars3Index, loadHunterIndex, loadTopdownIndex, loadWorldIndex, tdImage, type C3Entry, type HunterIndex, type TdEntry, type TdIndex, type WeaponArt, type WorldFx, type WorldIndex } from "./sprites";
import "./topdown.css";
import { huntBlocked } from "../huntPause";
import { MOUNT_DEFS, isMountId } from "../mounts";

export type TopdownHandle = {
  canAutoAttack(): boolean;
  /** 근접 · 탱커 동료가 실제로 닿는 거리에 있나(원거리 · 힐러는 늘 true) — 주인공 canAutoAttack 과 같은 잣대 */
  canAllyAutoAttack(id: string): boolean;
  defeatTarget(): void;
  /** 0.13초 뒤 한 번 더 휘두른다 — 돌려주는 값 = 그 한 방이 닿는 때(ms) */
  comboAttack(): number;
  /** 공격 스킬을 지금 쓸 수 있나 — 검 · 창은 대상이 가까워야 한다(sim canHeroSkill). say = 못 쓸 때 주인공 위에 까닭을 띄운다(손으로 누른 때만) */
  canSkill(say?: boolean, dash?: { x: number; y: number } | null): boolean;
  /** 주인공 한 방(자동 공격 · 무기 기술 · 직접 공격 즉각 연계) */
  heroAttack(maxDur?: number, immediate?: boolean): number;
  /** 맞은 숫자 · 이펙트 — delayMs 뒤(날아가는 탄이 꽂히는 순간) */
  hit(h: HitIn, delayMs?: number): void;
  /** 스킬 시전 연출 — 스킬 id(캐릭터 고유 스킬은 u:<캐릭터>) · 원소 · 손맛 조작 결과(sfx = 소리 갈래를 고를 스킬 id, text = 판정 글자) */
  cast(skill: string, el: string, opt?: Omit<CastOpt, "el"> & { sfx?: string; text?: string }): void;
  /** 단추를 누르는 동안의 조작 미리보기(null = 끝). aim = 화면에서 끈 방향(단위) */
  ctl(kind: CtlKind | null, aim?: { x: number; y: number } | null): void;
  /** 조준 띠 · 돌진 길에 걸린 마릿수 */
  laneCount(dir: { x: number; y: number } | null, kind: "aim" | "dash" | "counter"): number;
  /** 지금 대장 예고가 떠 있나(반격 완벽 판정) */
  threatened(): boolean;
  /** 주인공이 사냥터 캔버스(td-canvas) 위 어디에 있나(CSS 점) — 목장의 실시간 사냥 창(herd/CampHuntLive)이 그 둘레를 잘라 비춘다(2026-12-31) */
  heroOnScreen(): { x: number; y: number };
  /** 받아치기 — 몬스터의 이번 공격을 막았다 */
  block(): void;
  /** 수동 집중 피해 배율(1 ~ 1 + FOCUS_MAX) */
  focusMul(): number;
  /** 각성 중 주인공 공격 · 스킬 피해 배율(평소 1) */
  awakenMul(): number;
  /** 각성 중 주인공 공격 간격 나눗수(평소 1) */
  awakenSpeed(): number;
  /** 초원 질주 중 주인공 공격 간격 나눗수(평소 1) */
  rushMul(): number;
  /** 방금 한 방의 연계 배율(1타 · 2타 · 3타 — sim COMBO_MUL, 한 바퀴 평균 1) */
  comboMul(): number;
  /** 구르기(짧은 무적) — 굴렀으면 true */
  roll(dir?: { x: number; y: number } | null): boolean;
  /** 구르는 중(무적)인가 */
  dodging(): boolean;
  /** 피했다 — 글자 · 반짝임 */
  evade(): void;
  /** 대장(boss) · 일반 몬스터의 공격이 닿는 거리인가(일반은 pickStriker 로 고른 그 한 마리) */
  inReach(boss: boolean): boolean;
  /** 덤빌 일반 몬스터를 고른다 — 닿는 거리 안에 없으면 false(웅크리지도 않는다) */
  pickStriker(): boolean;
  /** 이어 하기 게이지(2026-12-30 라이브 점검 2번) — 각성 · 집중(0~1). 각성 · 질주 중이면 이미 쓴 것이라 0 */
  gauges(): { awk: number; focus: number };
  /** 저장해 둔 게이지를 되살린다(부팅 때 한 번) — 지금 값보다 큰 쪽. 집중은 되살린 때부터 다시 기다렸다 식는다 */
  restoreGauges(g: { awk: number; focus: number }): void;
};

type AllyIn = { id: string; key: string; role: AllyRole; el: string };
type Props = {
  fieldRef: RefObject<HTMLElement | null>;
  heroKey: string;
  /** 출전 동료 — 주인공 곁에서 같이 싸운다(2026-12-15 되살림) */
  allies: AllyIn[];
  /** 새 몬스터마다 바뀌는 값(pack.seq · 대장) */
  encounterKey: string;
  monsterKeys: string[];
  boss: boolean;
  combat: boolean;
  hpFrac: number;
  allyPulse: Record<string, number>;
  /** 장착 펫의 사냥터 시트 이름(그 몬스터의 공격 4칸 띠를 아기 크기로) — 들판에 그릴 그림이 없는 펫(상점 펫)이나 미장착이면 null */
  pet?: string | null;
  /** 펫 덤빔 번호 — 바뀔 때마다 펫이 대상에게 뛰어든다(TitansGame petAtk) */
  petPulse?: number;
  /** 펫 훈수 말풍선(2026-12-22, titans/petAdvice) — at = performance.now() 에 한 말. PET_SAY_MS 동안 펫 머리 위에 뜬다 */
  petSay?: { text: string; at: number } | null;
  /** 스테이지 NPC 퀘스트 수령 가능 여부 & NPC 클릭 콜백 */
  npcHasClaimable?: boolean;
  onNpcClick?: () => void;
  /** 맵 NPC 에게 말 걸기 — 말 걸기 퀘스트가 열려 있으면 pending(머리 위 느낌표 · 가장자리 화살표) */
  npcTalkPending?: boolean;
  onNpcTalk?: () => void;
  /** 각성 100% 도달 여부를 펫 훈수 등에 알린다 */
  onAwakenState?: (ready: boolean) => void;
  partyHit: { id: string; text: string; key: number; boss?: boolean } | null;
  /** 몬스터 공격 예고 · 공격(TitansGame monsterAction) */
  warn: string;
  ground: string;
  accent: string;
  lowFx: boolean;
  /** 손 무기(평타 모양) */
  weaponKind?: WeaponKind;
  activeMount?: string;
  /** 낀 장비 파츠(부위 → 세트 · 등급) */
  gear?: Dress;
  /** 사냥터 지역 id(지형지물 묶음) */
  area?: string;
  /** 지금 층 — 짝수 층은 위에서 그린 지역 지도(topdown/bg), 홀수 층은 몽골 배경 시트 */
  stage?: number;
  /** 주인공 머리 위(명패 · 시전 이름표 · 강화 칩) — 옆 보기에서 주인공 상자 안에 있던 것 */
  heroInfo?: ReactNode;
  /** 맞는 몬스터 위(이름 · 약점 · 상태) */
  targetInfo?: ReactNode;
  /** 끌지 않고 몬스터를 누르면(그 몬스터를 노리게 된 뒤) — 탭 한 방(TitansGame tapMonster) */
  onTapMonster?: () => void;
  /** 주인공 체력 0~1(원정대 체력 — 대장전에서만 줄어든다) — 머리 위 막대 */
  heroHp?: number;
  /** 손으로 깨는 새 층(progression/stageChallenge) — 자동 걸음 · 자동 구르기 끔 */
  challenge?: boolean;
  /** 방 전투(2026-12-30, sim ROOM_RULE) — 멈추면 평타, 움직이면 탄막 피하기. 도전 첫 층 · 차원 균열 */
  room?: RoomKind | null;
  /** 어려움 모드(2026-12-31) — 어두운 초원 배경 톤 + 몬스터 붉은 오라 */
  hardMode?: boolean;
  /** 대장 예고 공격 — 예고 · 맞음 · 피함(TitansGame 이 원정대 체력을 깎는다) */
  onField?: (e: FieldEvent) => void;
  /** 전투 배속(1 · 2, TitansGame save.battleSpeed) — 2027-01-02 라이브 피드백 "x2도 빠르다기보다 x1이 멈춘 것 같다":
   *  이 탑뷰 루프는 실제 경과 시간(rawDtMs)만으로 돌아 배속이 전혀 안 먹었다. sim 의 step() 에 넘기는 dt 에만 곱한다(그리기 자체의 시계는 그대로). */
  speed?: number;
};

const OL = "#33190c";
/** 도트 1칸 = 3 CSS px — 18 칸 시트가 54px */
const DOT = 3;
// 탈것 — 칸 312 · 달리기 4칸(오른쪽 보기). MOUNT_SIZE = 칸을 그리는 크기(검 + 말 시트와 같은 116), RIDE_F = 탄 사람 배율(평소 주인공의 0.82배)
const MOUNT_STRIPS = import.meta.glob("../../ui/mounts/mount-*.png", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
type MountAnchor = { x: number; y: number; foot: number };
const MOUNT_ANCHORS = mountAnchors as Record<string, MountAnchor[]>;
/** 동료 시트 배율 — 몸 71~94점 → 57~75px(주인공 86px 보다 작게) */
const ALLY_K = 0.8;
const MOUNT_SIZE = 116, RIDE_F = 0.82;
/** 동료 없이 주인공 평타에 붙는 장비 파츠 타격 간격(초) */
const HERO_GEAR_GAP = 0.9;
/** 탄 채로 쓰는 달리기 줄(1) 칸 — 몸을 앞으로 숙이고 무기를 앞으로 든 칸(창은 겨눈 자세). 줄을 돌리면 팔이 뛰듯 흔들려 한 칸에 둔다 */
const RIDE_COL = 0;
/** 멈춰 선 탈것 칸 — 달리기 4칸 중 발밑 24점 띠가 가장 좁은(다리가 몸 아래로 모인) 칸. 늘 첫 칸(다리를 쭉 뻗은 칸)을 써서
 *  서 있어도 달리는 자세였다(2026-12-18, 사용자: "탈것 애니메이션 다리가 어색함"). 그림을 다시 그려도 맞게 처음 그릴 때 한 번 잰다.
 *  lunge = 띠가 가장 넓은(앞뒤 다리를 쭉 뻗은) 칸 — 탄 채로 베기 · 돌진 · 도약 스킬을 쓰면 탈것도 이 칸으로 덮친다 */
const mountPose = new Map<HTMLImageElement, { stand: number; lunge: number }>();
function mountPoseFrames(im: HTMLImageElement): { stand: number; lunge: number } {
  const had = mountPose.get(im);
  if (had) return had;
  let fr = 0, wide = 0;
  try {
    const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight;
    const g = c.getContext("2d", { willReadFrequently: true });
    if (g) {
      g.drawImage(im, 0, 0);
      const cw = Math.floor(c.width / 4), d = g.getImageData(0, 0, c.width, c.height).data;
      let best = Infinity, most = -1;
      for (let k = 0; k < 4; k++) {
        let bot = 0;
        for (let y = 0; y < c.height; y++) for (let x = 0; x < cw; x++) if (d[(y * c.width + k * cw + x) * 4 + 3] > 128) bot = y;
        let x0 = cw, x1 = -1;
        for (let y = Math.max(0, bot - 24); y <= bot; y++) for (let x = 0; x < cw; x++) if (d[(y * c.width + k * cw + x) * 4 + 3] > 128) { if (x < x0) x0 = x; if (x > x1) x1 = x; }
        if (x1 - x0 < best) { best = x1 - x0; fr = k; }
        if (x1 - x0 > most) { most = x1 - x0; wide = k; }
      }
    }
  } catch { /* 읽을 수 없는 그림 — 첫 칸 */ }
  const pose = { stand: fr, lunge: wide };
  mountPose.set(im, pose);
  return pose;
}
/** 탄 사람 칸 재기(2026-12-18, 사용자: "탈것 탑승시 캐릭터랑 하반신 다리부분 너무어색해" · 첨부 = 안장에 걸터앉아 다리를 옆구리로 늘어뜨린 그림) —
 *  캐릭터 시트엔 앉은 칸이 없어 서 있는 칸을 허리에서 자르고 앞다리를 네모로 남겼더니 탈것 등 위에 서 있는 것처럼 보였다.
 *  옆을 보는 칸에서 몸 위 · 아래 끝, 다리 줄기 가운데, 바지 · 신발 · 외곽선 색을 한 번 잰다(칸 좌표). 그리는 쪽이 허리 아래를 지우고 이 색으로 앉은 다리를 그린다 */
type RiderCell = { top: number; bottom: number; legX: number; pants: string; boot: string; ink: string };
const riderCells = new Map<string, RiderCell>();
const RIDE_HIP = 0.27;
/** 캐릭터 3판(작은 도트 — 시트가 없는 캐릭터)의 앉은 다리 색 */
const RIDER_C3: RiderCell = { top: 0, bottom: 0, legX: 0, pants: "92,70,52", boot: "58,40,30", ink: "34,22,16" };   // 허리 줄 = 발끝에서 몸 키의 27% 위(머리가 큰 2.5등신 — 다리가 몸 키의 약 1/4)
function riderCell(im: HTMLImageElement, sx: number, sy: number, sw: number, sh: number): RiderCell {
  const key = `${im.src}|${sx}|${sy}`;
  const had = riderCells.get(key);
  if (had) return had;
  const r: RiderCell = { top: 0, bottom: sh, legX: sw / 2, pants: "92,70,52", boot: "58,40,30", ink: "34,22,16" };
  let measured = false;
  try {
    const W = Math.round(sw), H = Math.round(sh);
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const g = c.getContext("2d", { willReadFrequently: true });
    if (g) {
      g.drawImage(im, sx, sy, sw, sh, 0, 0, W, H);
      const d = g.getImageData(0, 0, W, H).data, A = (x: number, y: number) => d[(y * W + x) * 4 + 3] > 128;
      let top = H, bot = -1;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (A(x, y)) { if (y < top) top = y; bot = y; }
      if (bot > top) {
        const h = bot - top, xs: number[] = [];
        for (let y = Math.round(bot - h * 0.12); y <= bot; y++) for (let x = 0; x < W; x++) if (A(x, y)) xs.push(x);
        xs.sort((p, q) => p - q);
        // 띠에서 가장 흔한 색 — 16 단계로 묶어 센다. 밝기 lo~hi 밖(외곽선 · 흰 치맛자락 · 발밑 불꽃)은 뺀다
        const common = (y0: number, y1: number, lo: number, hi: number) => {
          const n = new Map<number, [number, number, number, number]>();
          for (let y = Math.max(0, Math.round(y0)); y <= Math.min(H - 1, Math.round(y1)); y++) for (let x = 0; x < W; x++) {
            const i = (y * W + x) * 4; if (d[i + 3] < 200) continue;
            const R = d[i], G = d[i + 1], B = d[i + 2], lum = 0.3 * R + 0.59 * G + 0.11 * B;
            if (lum < lo || lum > hi) continue;
            const k = ((R >> 4) << 8) | ((G >> 4) << 4) | (B >> 4), e = n.get(k) ?? [0, 0, 0, 0];
            e[0]++; e[1] += R; e[2] += G; e[3] += B; n.set(k, e);
          }
          let best: [number, number, number, number] | null = null;
          for (const e of n.values()) if (!best || e[0] > best[0]) best = e;
          return best ? `${Math.round(best[1] / best[0])},${Math.round(best[2] / best[0])},${Math.round(best[3] / best[0])}` : null;
        };
        measured = true;
        r.top = top; r.bottom = bot; r.legX = xs.length ? xs[xs.length >> 1] : W / 2;
        r.pants = common(bot - h * RIDE_HIP, bot - h * 0.1, 45, 200) ?? r.pants;
        r.boot = common(bot - h * 0.07, bot, 30, 150) ?? r.boot;
        // 외곽선 = 바지색을 어둡게(칸의 외곽선은 신발 · 그림자와 섞여 잘못 잡혔다)
        r.ink = r.pants.split(",").map((v) => Math.round(+v * 0.32)).join(",");
      }
    }
  } catch { /* 읽을 수 없는 그림 — 기본값 */ }
  // 아직 안 풀린 그림(빈 칸)은 기억하지 않는다 — 다음 프레임에 다시 잰다
  if (measured) riderCells.set(key, r);
  return r;
}
/** 탈것 변신(2026-12-18, 12-18 설계 메모 — 주인공 각성에 자동 연동, 따로 게이지 없음). id 는 옛 이름이라 MOUNT_DEFS 이름으로 맞춘다:
 *  말(밤색 말 horse · 백마 drake) 황금 마갑 · 늑대(푸른 늑대 deer) 마젠타 문양 · 호랑이(백호 wolf) 흰 발광 · 낙타 황금 안장 · 보호막 · 곰 강철 갑옷 빛 · 날짐승(흑 그리폰 ostrich) 보랏빛 날개.
 *  나머지는 금빛. 탈것 그림 위에 그 색으로 실루엣을 덮는다(새 그림 없이 — 나노바나나 3 탈것 줄 그대로)
 *  2027-01-02(사용자: "전부 뭉뚱그려 같은 금빛 덧칠이라 심심해 보일 거예요 … 12종에 각자 어울리는 색 추가") — 남은 12종도 저마다 색을 준다.
 *  멧돼지 불빛 돌진 · 당나귀 붉은 안장 그대로 · 야크(옛 capy) 초원 풀빛 · 쌍봉낙타 사막 모래빛 · 들소(옛 ram) 흙빛 뿔 ·
 *  눈표범(옛 panda) 연한 하늘빛 · 코뿔소(옛 yak) 바위 이끼빛 · 아르갈리 닳은 뿔빛 · 설원 사자 붉은빛 · 마랄 사슴(옛 raptor) 에메랄드 ·
 *  황금 갑옷 말 더 하얗게 빛나는 금빛. 대칸의 흑마(unicorn, UUR)만 무지개 — rgb 한 칸으로는 못 담아 아래 mountAt 에서 시간 따라 색을 돌린다 */
const MOUNT_AWAKEN: Record<string, { rgb: string; shield?: boolean }> = {
  horse: { rgb: "255,196,64" }, drake: { rgb: "255,210,90" }, deer: { rgb: "255,70,210" }, wolf: { rgb: "226,244,255" },
  camel: { rgb: "255,214,110", shield: true }, bear: { rgb: "196,214,240" }, ostrich: { rgb: "196,150,255" },
  boar: { rgb: "255,120,60" }, donkey: { rgb: "230,110,90" }, capy: { rgb: "170,220,120" }, bactrian: { rgb: "255,222,170" },
  ram: { rgb: "200,140,90" }, panda: { rgb: "150,230,255" }, yak: { rgb: "170,200,170" }, argali: { rgb: "225,195,140" },
  lion: { rgb: "255,90,70" }, raptor: { rgb: "110,230,160" }, goldhorse: { rgb: "255,248,210" },
};
const MOUNT_AWAKEN_GOLD = { rgb: "255,214,90" };
/** 대칸의 흑마(unicorn)만 무지개 — t(초)로 색상환을 돌린다(4초에 한 바퀴) */
const hueRgb = (deg: number): string => {
  const h = (((deg % 360) + 360) % 360) / 60, x = 1 - Math.abs((h % 2) - 1);
  const [r, gg, b] = h < 1 ? [1, x, 0] : h < 2 ? [x, 1, 0] : h < 3 ? [0, 1, x] : h < 4 ? [0, x, 1] : h < 5 ? [x, 0, 1] : [1, 0, x];
  return `${Math.round(r * 255)},${Math.round(gg * 255)},${Math.round(b * 255)}`;
};
/** 각성 중 주인공(탄 탈것 포함) 크기 — 발 기준 */
const AWAKEN_LOOK = 1.14;
const mountStripUrl = (id: string): string | undefined => MOUNT_STRIPS[`../../ui/mounts/mount-${id}.png`];
// 캐릭터 11종 × 무기 4종 시트(나노바나나 2 — 검 · 창 · 활 · 지팡이 기본 시트를 참조로 같은 칸 · 같은 동작을 그 캐릭터로 다시 그린 것)
// 탄 채 탑승(말가이 horseHero 제외)은 procedural 다리 그리기(riderAt, 아래 riding 분기)만 쓴다(2027-01-02) — riders/*.png(나노바나나 3 "앉은 모습")
//   전신 시트는 실제로는 선 자세(칼 들고 달리는 포즈)라, 그대로 올리면 말가이 칙셀이 탈것 위에 붕 뜬 것처럼 깨져 보였다. 그림은 남겨 두되(다른 쓰임 대비) 쓰지 않는다
// 칸 안으로 옮기거나 줄여 넣은 칸(<시트>.shift.json — normalize-malgai · nb-hunter-sheet). 칸 그림 점 (x, y) 가 (s·x + ex, s·y + ey) 로 갔다.
// 거꾸로 그려 몸 자리 · 크기는 예전 그대로 — 칸째 그려 칼 궤적 · 망토 · 창끝 · 시전 효과가 칸 끝에서 잘리던 것(2026-12-18)
/** 위 · 아래로 갈 때도 탈것은 옆모습 — 마지막으로 본 옆쪽을 쓴다 */
let rideSide: "left" | "right" = "right";
/** 이번 프레임 주인공 그림 키(px, 발에서 머리까지) — 명패 앵커를 머리 위에 둔다(2026-12-15: 96px 말가이 시트인데 54 로 재 명패가 얼굴 위에 떴다) */
let heroTall = 54;

const hexRgb = (h: string): [number, number, number] => {
  const m = /^#?([0-9a-f]{6})$/i.exec(h.trim());
  const n = m ? parseInt(m[1], 16) : 0x2f5a3a;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

/** 바닥 — 지역 땅색을 중간 밝기로 올린 돌바닥(진갈색 외곽선이 읽히게) + 풀 · 금. 한 칸 = 도트 하나, 맵 전체 크기로 한 번 굽는다 */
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
  // 풀 · 이끼(지역 강조색을 땅에 섞어) — 넓은 맵이 한 무늬로 보이지 않게 풀밭 덩어리를 듬성듬성
  const tuft = [ra * 0.35 + base[0] * 0.65, ga * 0.35 + base[1] * 0.65, ba * 0.35 + base[2] * 0.65];
  for (let i = 0; i < (wd * hd) / 600; i += 1) {
    const x = Math.floor(rnd() * wd), y = Math.floor(rnd() * hd);
    for (let j = 0; j < 5; j += 1) { const px = x + Math.floor(rnd() * 3), py = y + Math.floor(rnd() * 2); if (px < wd && py < hd) { const o = (py * wd + px) * 4; d[o] = tuft[0]; d[o + 1] = tuft[1]; d[o + 2] = tuft[2]; } }
  }
  for (let i = 0; i < (wd * hd) / 9000; i += 1) {
    const cx = rnd() * wd, cy = rnd() * hd, rr = 6 + rnd() * 10;
    for (let y = Math.max(0, Math.floor(cy - rr)); y < Math.min(hd, cy + rr); y += 1) for (let x = Math.max(0, Math.floor(cx - rr * 1.4)); x < Math.min(wd, cx + rr * 1.4); x += 1) {
      if (((x - cx) / 1.4) ** 2 + (y - cy) ** 2 > rr * rr * (0.7 + rnd() * 0.3)) continue;
      const o = (y * wd + x) * 4; d[o] = (d[o] + tuft[0]) / 2; d[o + 1] = (d[o + 1] + tuft[1]) / 2; d[o + 2] = (d[o + 2] + tuft[2]) / 2;
    }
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
/** 펫 = 그 몬스터의 아기 — 사냥터 몬스터 크기의 이만큼 */
const PET_K = 0.6;
/** 졸개 크기 덧배율(시트 파일별) — 2026-12-28 리소스 피드백: 슬라임이 영웅의 절반도 안 돼 풀밭에 묻혔다 → 25% 키운다 */
const MON_SIZE_K: Record<string, number> = { "topdown/m-slime.png": 1.25 };
function dotsFor(e: TdEntry, boss: boolean): number {
  // 보스는 졸개보다 확연히 크게(~50% 이상, 135~155px 안팎), 졸개는 54~68px 안팎으로 유지
  if (boss) return Math.max(1.35, Math.min(3.5, 138 / e.ch));
  return (e.ch <= 20 ? DOT : Math.max(1, Math.min(DOT, Math.round(62 / e.ch)))) * (MON_SIZE_K[e.file] ?? 1);
}


type Src = HTMLImageElement | HTMLCanvasElement;
function drawCell(g: CanvasRenderingContext2D, im: Src, e: TdEntry & { foot?: number }, col: number, row: number, x: number, y: number, D: number, flip: boolean) {
  const w = e.cw * D, h = e.ch * D, dx = Math.round(x - w / 2), dy = Math.round(e.foot ? y - e.foot * D : y - h + D * 2);   // 3판 시트는 발 줄(foot)이 적혀 있다
  if (flip) { g.save(); g.translate(dx + w, dy); g.scale(-1, 1); g.drawImage(im, col * e.cw, row * e.ch, e.cw, e.ch, 0, 0, w, h); g.restore(); }
  else g.drawImage(im, col * e.cw, row * e.ch, e.cw, e.ch, dx, dy, w, h);
}

/** 스킬 조작 미리보기 — 맵 좌표(카메라 변환 안). 시각은 실제 시계(S.wall) */
/** 대장 예고 판(2026-12-18) — 땅에 붉은 원(내려찍기 · 불덩이) · 띠(돌진). 안쪽이 예고 시간만큼 차오르고, 다 차면 친다 */
/** 원거리 몬스터 조준(2026-12-21) — 쏜 몸에서 떨어질 자리까지 붉은 점선, 떨어질 자리에 차오르는 원. 날아가는 동안엔 원만 남는다 */
function drawMonShots(g: CanvasRenderingContext2D, S: Sim, t: number) {
  if (!S.mshots.length) return;
  g.save();
  for (const A of S.mshots) {
    const k = Math.max(0, Math.min(1, (t - A.t0) / (A.at - A.t0))), blink = 0.5 + 0.5 * Math.sin(t * (12 + 16 * k)), rx = MSHOT_R, ry = MSHOT_R * 0.55;
    if (A.land == null) {
      // 밝은 땅에서도 보이게 어두운 테 위에 붉은 점선 · 쏠 몸 손끝에 차오르는 붉은 빛
      g.lineCap = "round"; g.setLineDash([9, 7]); g.lineDashOffset = -t * 60;
      g.strokeStyle = "rgba(60,10,0,.55)"; g.lineWidth = 5; g.beginPath(); g.moveTo(A.fx, A.fy); g.lineTo(A.x, A.y); g.stroke();
      g.strokeStyle = `rgba(255,80,50,${0.7 + 0.3 * blink})`; g.lineWidth = 2.5; g.beginPath(); g.moveTo(A.fx, A.fy); g.lineTo(A.x, A.y); g.stroke(); g.setLineDash([]);
      g.fillStyle = `rgba(255,90,40,${0.55 + 0.35 * blink})`; g.beginPath(); g.arc(A.fx, A.fy, 5 + 7 * k, 0, Math.PI * 2); g.fill();
      g.fillStyle = "rgba(255,240,200,.9)"; g.beginPath(); g.arc(A.fx, A.fy, 2 + 3 * k, 0, Math.PI * 2); g.fill();
    }
    g.lineWidth = 2; g.strokeStyle = `rgba(255,60,40,${0.7 + 0.3 * blink})`; g.fillStyle = `rgba(255,40,20,${0.14 + 0.1 * blink})`;
    g.beginPath(); g.ellipse(A.x, A.y, rx, ry, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = `rgba(255,70,30,${0.4 + 0.2 * blink})`; g.beginPath(); g.ellipse(A.x, A.y, rx * k, ry * k, 0, 0, Math.PI * 2); g.fill();
  }
  g.restore();
}
function drawBossTele(g: CanvasRenderingContext2D, A: BossAtk, t: number) {
  if (A.done && A.kind !== "shot" && A.kind !== "volley") return;
  const k = Math.max(0, Math.min(1, (t - A.t0) / (A.at - A.t0))), blink = 0.5 + 0.5 * Math.sin(t * (12 + 18 * k));
  g.save();
  /* 2027-01-02(사용자: "보스쪽 이펙트 알파값 덜반영됨") — 예고 칠(0.16·0.35)이 바탕 위에서 거의 안 보였다. 밑칠·진행칠 모두 올린다 */
  g.lineWidth = 2.5; g.strokeStyle = `rgba(255,60,40,${0.75 + 0.25 * blink})`; g.fillStyle = `rgba(255,40,20,${0.28 + 0.14 * blink})`;
  if (A.kind === "charge") {
    const lx = A.x - A.fx, ly = A.y - A.fy, len = Math.hypot(lx, ly) || 1, an = Math.atan2(ly, lx), hw = A.r;
    g.translate(A.fx, A.fy); g.rotate(an);
    g.beginPath(); g.rect(0, -hw, len, hw * 2); g.fill(); g.stroke();
    g.fillStyle = `rgba(255,70,30,${0.5 + 0.25 * blink})`; g.fillRect(0, -hw, len * k, hw * 2);
    // 가는 쪽 화살촉
    g.fillStyle = "rgba(255,230,200,.85)";
    for (let q = 1; q <= 3; q += 1) { const x = (len * q) / 4; g.beginPath(); g.moveTo(x + 10, 0); g.lineTo(x - 6, -10); g.lineTo(x - 6, 10); g.closePath(); g.fill(); }
  } else {
    // 원이 여럿이면(세 갈래 · 화살비, 2026-12-21) 원마다 같은 판 · 땅울림은 대장 둘레 큰 원에 바깥으로 퍼지는 물결
    const rx = A.r, ry = A.r * 0.55;
    for (const p of [{ x: A.x, y: A.y }, ...(A.pts ?? [])]) {
      g.save(); g.setLineDash([]); g.lineWidth = 2.5; g.strokeStyle = `rgba(255,60,40,${0.75 + 0.25 * blink})`; g.fillStyle = `rgba(255,40,20,${0.28 + 0.14 * blink})`;
      g.beginPath(); g.ellipse(p.x, p.y, rx, ry, 0, 0, Math.PI * 2); g.fill(); g.stroke();
      if (!A.done) { g.fillStyle = `rgba(255,70,30,${0.55 + 0.25 * blink})`; g.beginPath(); g.ellipse(p.x, p.y, rx * k, ry * k, 0, 0, Math.PI * 2); g.fill(); }
      if (A.kind === "nova" && !A.done) for (let q = 0; q < 3; q += 1) { const w = ((t * 1.6 + q / 3) % 1); g.strokeStyle = `rgba(255,200,140,${0.6 * (1 - w)})`; g.lineWidth = 2; g.beginPath(); g.ellipse(p.x, p.y, rx * w, ry * w, 0, 0, Math.PI * 2); g.stroke(); }
      g.strokeStyle = "rgba(255,230,200,.8)"; g.lineWidth = 1.5; g.setLineDash([4, 4]);
      g.beginPath(); g.moveTo(p.x - rx * 0.3, p.y); g.lineTo(p.x + rx * 0.3, p.y); g.moveTo(p.x, p.y - ry * 0.3); g.lineTo(p.x, p.y + ry * 0.3); g.stroke();
      g.restore();
    }
  }
  g.restore();
}
function drawCtl(g: CanvasRenderingContext2D, S: Sim, warn: string) {
  const H = S.hero, c = S.ctl, now = S.wall;
  g.save(); g.lineCap = "round"; g.lineJoin = "round";
  if (c && c.kind === "charge") {
    const ch = chargeAt(now - c.t0), col = ch.perfect ? "255,214,80" : ch.over ? "255,140,90" : "255,255,255", R0 = 30;
    // 바닥 고리 — 차오르는 호 · 꽉 차면 금빛으로 맥박
    g.save(); g.translate(H.x, H.y - 2); g.scale(1, 0.45);
    g.strokeStyle = "rgba(10,6,20,.55)"; g.lineWidth = 7; g.beginPath(); g.arc(0, 0, R0, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = `rgba(${col},${ch.perfect ? 0.75 + 0.25 * Math.sin(now * 30) : 0.95})`; g.lineWidth = ch.perfect ? 6 : 4;
    g.beginPath(); g.arc(0, 0, R0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ch.k); g.stroke();
    if (ch.perfect) { g.strokeStyle = `rgba(255,236,160,${0.5 * (1 - ((now - c.t0 - CHARGE_FULL) / 0.3))})`; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, R0 + 10 + (now - c.t0 - CHARGE_FULL) * 60, 0, Math.PI * 2); g.stroke(); }
    g.restore();
    // 몸 둘레로 빨려 드는 빛 알갱이(모으는 중)
    if (!ch.over && Math.floor(now * 30) !== Math.floor((now - 1 / 60) * 30)) { const a = Math.random() * Math.PI * 2, r = 46 + Math.random() * 20; S.parts.push({ x: H.x + Math.cos(a) * r, y: H.y - 34 + Math.sin(a) * r * 0.6, vx: -Math.cos(a) * r * 3, vy: -Math.sin(a) * r * 1.8, t0: S.t, life: 0.3, rgb: ch.perfect ? "255,226,120" : "255,255,255", size: 3, g: 0, twinkle: true }); }
  }
  if (c && (c.kind === "aim" || c.kind === "dash" || c.kind === "counter")) {
    // 반격은 쏘는 줄(조준과 같은 길이) — 둘을 꿰면 완벽, 띠 색은 불화살 주황
    const dash = c.kind === "dash", counter = c.kind === "counter", d = c.aim, len = dash ? DASH_LEN : AIM_LEN, half = dash ? 30 : AIM_HALF;
    if (d) {
      const lane = inLaneMons(S, d, len + (dash ? 30 : 0), half), ok = lane.length >= (dash || counter ? 2 : 3), rgb = ok ? "255,214,80" : dash ? "140,210,255" : counter ? "255,170,110" : "255,255,255";
      g.save(); g.translate(H.x, H.y - 18); g.rotate(Math.atan2(d.y, d.x));
      const lg = g.createLinearGradient(0, 0, len, 0); lg.addColorStop(0, `rgba(${rgb},.32)`); lg.addColorStop(1, `rgba(${rgb},.06)`);
      g.fillStyle = lg; g.fillRect(8, -half, len - 8, half * 2);
      g.strokeStyle = `rgba(${rgb},.9)`; g.lineWidth = 2; g.setLineDash([8, 6]); g.lineDashOffset = -now * 60;
      g.beginPath(); g.moveTo(8, -half); g.lineTo(len, -half); g.moveTo(8, half); g.lineTo(len, half); g.stroke(); g.setLineDash([]);
      g.fillStyle = `rgba(${rgb},.95)`; g.beginPath(); g.moveTo(len + 18, 0); g.lineTo(len - 4, -half * 0.7); g.lineTo(len - 4, half * 0.7); g.closePath(); g.fill();
      g.restore();
      for (const m of lane) { g.strokeStyle = `rgba(${rgb},.95)`; g.lineWidth = 2.5; g.beginPath(); g.ellipse(m.x, m.y, (m.rad ?? 20) + 6, ((m.rad ?? 20) + 6) * 0.4, 0, 0, Math.PI * 2); g.stroke(); }
      if (lane.length) { const ex = H.x + d.x * (len + 30), ey = H.y - 18 + d.y * (len + 30); g.font = "900 20px sans-serif"; g.textAlign = "center"; g.strokeStyle = OL; g.lineWidth = 5; g.strokeText(`×${lane.length}`, ex, ey); g.fillStyle = ok ? "#ffd650" : "#ffffff"; g.fillText(`×${lane.length}`, ex, ey); }
    } else {
      // 아직 끌지 않았다 — 끌라는 표시(주인공 둘레 네 방향 화살)
      for (let i = 0; i < 4; i += 1) { const an = (i * Math.PI) / 2 + now * 0.8, r = 38 + Math.sin(now * 8) * 3; g.save(); g.translate(H.x + Math.cos(an) * r, H.y - 20 + Math.sin(an) * r * 0.6); g.rotate(an); g.fillStyle = "rgba(255,255,255,.8)"; g.beginPath(); g.moveTo(8, 0); g.lineTo(-4, -6); g.lineTo(-4, 6); g.closePath(); g.fill(); g.restore(); }
    }
  }
  if (c && c.kind === "parry") {
    // 받아치기 — 웅크린(예고) 몬스터가 있으면 금빛, 아니면 흰 방패 고리
    const now2 = warn === "prepare", rgb = now2 ? "255,214,80" : "255,255,255";
    g.save(); g.translate(H.x, H.y - 30); g.strokeStyle = `rgba(${rgb},${now2 ? 0.7 + 0.3 * Math.sin(now * 30) : 0.6})`; g.lineWidth = now2 ? 4 : 2.5;
    g.beginPath(); g.arc(0, 0, 36, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); g.beginPath(); g.arc(0, 0, 36, Math.PI * 0.1, Math.PI * 0.9); g.stroke(); g.restore();
  }
  g.restore();
}

/** 실루엣 판 하나를 돌려 쓴다(작으면 키운다) */
let tintCv: HTMLCanvasElement | null = null;
function tintCanvas(w: number, h: number): HTMLCanvasElement {
  if (!tintCv) tintCv = document.createElement("canvas");
  if (tintCv.width < w) tintCv.width = Math.ceil(w / 64) * 64;
  if (tintCv.height < h) tintCv.height = Math.ceil(h / 64) * 64;
  return tintCv;
}

function pixShadow(g: CanvasRenderingContext2D, x: number, y: number, s: number) {
  g.fillStyle = "rgba(14,8,24,.42)";
  if (s > 1.8) {
    g.beginPath();
    g.ellipse(Math.round(x), Math.round(y), Math.round(21 * Math.min(s, 2.8)), Math.round(7 * Math.min(s, 2.4)), 0, 0, Math.PI * 2);
    g.fill();
    return;
  }
  for (const [dy, w] of [[-4, 8], [-1, 14], [2, 8]] as const) g.fillRect(Math.round(x - w * 1.5 * s), Math.round(y + dy * s), Math.round(w * 3 * s), Math.max(2, Math.round(3 * s)));
}

/** 탈것의 발이 닿는 지점에 고정된 도트 그림자. 배경(망루·야자수)과 같은 계단식 픽셀 타원으로 지면 접지감을 맞춘다. */
function mountShadow(g: CanvasRenderingContext2D, x: number, y: number, scale: number) {
  const s = scale * 1.05;
  const cx = Math.round(x), cy = Math.round(y);
  const px = Math.max(2, Math.round(2.5 * s));
  g.save();
  g.fillStyle = "rgba(68,40,20,.40)";
  for (const [dy, hw] of [[-2, 18], [-1, 25], [0, 29], [1, 25], [2, 17]] as const) {
    const w = Math.round(hw * s) * 2;
    g.fillRect(Math.round(cx - w / 2), cy + dy * px - Math.floor(px / 2), w, px);
  }
  g.fillStyle = "rgba(52,29,14,.22)";
  for (const [dy, hw] of [[-1, 16], [0, 21], [1, 15]] as const) {
    const w = Math.round(hw * s) * 2;
    g.fillRect(Math.round(cx - w / 2), cy + dy * px - Math.floor(px / 2), w, px);
  }
  g.restore();
}

/** 한 번 터지는 이펙트가 뿅 나타났다 뚝 끊기지 않게 — 시작 8%는 밝아지고 끝 35%는 옅어진다
 *  (2027-01-02, 사용자: "빙결이나 불길 이팩트 알파값이 없고 너무 겉도는") — 덧그림(additive) 이라 알파 없이 풀 밝기로 켜졌다 꺼지면 유독 튄다 */
const fxFade = (k: number) => (k < 0.08 ? k / 0.08 : k > 0.65 ? Math.max(0, 1 - (k - 0.65) / 0.35) : 1);

/** 원소 이펙트(world.json 도트, drawPx) 뒤에 까는 은은한 번짐 색 · 세기 — 그림 자체가 칼로 오린 듯 알파가 0 · 255 뿐이라
 *  (2027-01-02, 사용자: "빙결이나 불길 이팩트 알파값이 없고 너무 겉도는 … 조금 투명하게 어색하지않게 … 스킬 이펙트들 모두") 배경과 겉돈다.
 *  그림은 그대로 두고 그 뒤에만 원소 색 방사 그라디언트를 옅게 깔아 번지는 느낌을 더한다 — 물리 타격(칼날 · 화살 · 방어구 등)은 원소가 아니라 건드리지 않는다 */
const FX_GLOW: Record<string, readonly [string, number]> = {
  ice: ["170,225,255", 0.5], "circ-ice": ["170,225,255", 0.42], "cut-ice": ["170,225,255", 0.5],
  flam: ["255,150,60", 0.6], "cut-fire": ["255,150,60", 0.6], "curve-fire": ["255,150,60", 0.58], "cutx-fire": ["255,150,60", 0.6], fireball: ["255,150,60", 0.65],
  crimson: ["255,80,70", 0.55], "circ-crimson": ["255,80,70", 0.48], "cutx-crimson": ["255,80,70", 0.55], "big-crimson": ["255,80,70", 0.58],
  thunder: ["255,245,160", 0.65], spark: ["255,245,160", 0.55], "circ-light": ["255,245,160", 0.5], "cut-light": ["255,245,160", 0.55], "cutx-light": ["255,245,160", 0.55],
  "cut-earth": ["205,160,95", 0.35], "whirl-earth": ["205,160,95", 0.35], "circ-earth": ["205,160,95", 0.35], rockspike: ["205,160,95", 0.35],
  "cut-leaf": ["150,225,130", 0.4], "whirl-leaf": ["150,225,130", 0.4], "thin-leaf": ["150,225,130", 0.35], "circ-leaf": ["150,225,130", 0.4],
  void: ["185,125,255", 0.5], "cutx-void": ["185,125,255", 0.5], "cut-void": ["185,125,255", 0.5], "big-void": ["185,125,255", 0.55],
  water: ["120,205,255", 0.4],
};
/** FX_GLOW 에 있는 이름이면 (x,y) 중심에 반경 w*0.62 방사 그라디언트를 더해 그린다(lighter) — 없으면 아무 일도 안 한다 */
function drawFxGlow(g: CanvasRenderingContext2D, name: string, x: number, y: number, w: number, k: number, alpha: number): void {
  const hit = FX_GLOW[name];
  if (!hit) return;
  const [rgb, peak] = hit, a = peak * fxFade(k) * alpha;
  if (a <= 0.01) return;
  const r = w * 0.62;
  const grad = g.createRadialGradient(x, y, 0, x, y, r);
  grad.addColorStop(0, `rgba(${rgb},${a})`);
  grad.addColorStop(1, `rgba(${rgb},0)`);
  g.save();
  g.globalCompositeOperation = "lighter";
  g.fillStyle = grad;
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  g.restore();
}

/** 빛 띠(옛 fx/*.webp, 칸 = 높이) — 더해 그린다 */
function drawGlow(g: CanvasRenderingContext2D, name: string, x: number, y: number, w: number, k: number) {
  const im = fxImage(name) ?? fxImage(name.replace(/-[a-z]+$/, "-light"));
  if (!im) return;
  const n = Math.max(1, Math.round(im.width / im.height)), fr = Math.min(n - 1, Math.floor(k * n));
  // 치명 흰 빛은 폭발처럼 옅게(60%) · 끝 40% 동안 사라진다(2026-12-28 리소스 피드백 — 흰 구름이 영웅 · 보스 윤곽을 지웠다)
  const soft = name === "impact-crit", a0 = g.globalAlpha;
  g.globalAlpha = soft ? a0 * 0.6 * (k > 0.6 ? Math.max(0, 1 - (k - 0.6) / 0.4) : 1) : a0 * fxFade(k);
  g.drawImage(im, fr * im.height, 0, im.height, im.height, Math.round(x - w / 2), Math.round(y - w / 2), w, w);
  g.globalAlpha = a0;
}
/** 도트 띠(world.json) — 칸 폭 · 칸 수가 따로 적혀 있다. 원본 색 그대로 덮어 그린다 */
function drawPx(g: CanvasRenderingContext2D, W: WorldIndex, name: string, x: number, y: number, w: number, k: number, rot = 0, flip = false, A?: Record<string, WorldFx>) {
  const e = A?.[name] ?? W.fx[name] ?? W.fx[name.replace(/-[a-z]+$/, "")];
  const im = e ? tdImage(e.file) : null;
  if (!e || !im) return;
  const fr = Math.min(e.n - 1, Math.floor(k * e.n)), h = (w * e.ch) / e.cw;
  g.save(); g.translate(Math.round(x), Math.round(y)); if (rot) g.rotate(rot); if (flip) g.scale(-1, 1);
  const a0 = g.globalAlpha;
  drawFxGlow(g, name, 0, 0, w, k, a0);
  // 폭발은 뒤 몸이 비치게 옅게(56%), 끝 40% 동안 사라진다(2026-12-23 준카소 리소스 피드백 — 폭발 중에도 보스·영웅 윤곽 가시성 확보)
  if (name === "explosion") g.globalAlpha = a0 * 0.56 * (k > 0.6 ? Math.max(0, 1 - (k - 0.6) / 0.4) : 1);
  // 각성 오라(awk-khan · awk-baekho)는 계속 도는 띠라 12초 내내 너무 밝으면 실루엣을 덮는다 — 일격·폭발(awk-burst · awk-finish)은 그대로 두고 상시 오라만 옅게
  else if (name.startsWith("awk-") && name !== "awk-burst" && name !== "awk-finish") g.globalAlpha = a0 * 0.65;
  else g.globalAlpha = a0 * fxFade(k);
  g.drawImage(im, fr * e.cw, 0, e.cw, e.ch, -w / 2, -h / 2, w, h);
  g.restore();
}

function monsterEntry(idx: TdIndex | null, m: Mon): TdEntry | null {
  return idx ? idx.monsters[m.key] ?? idx.monsters.slime ?? null : null;
}

/** 변신한 몸 시트(2026-12-31, 사용자: "변신시에 리소스가 조금 변하면 … 캐릭터별로 각각") — 시트의 옷 · 갑옷 · 머리카락을 그 캐릭터 변신 색으로 다시 칠한 사본(시트 · 캐릭터마다 한 번).
 *  살빛과 외곽선은 그대로(awakenLooks.awakenTint). 1248 × 1248 한 장에 수십 ms 라 게이지가 거의 찼을 때 미리 굽는다. 캔버스 filter 는 쓰지 않는다(각성 12초 내내 걸면 프레임이 무너진다) */
const awkSheets = new WeakMap<object, Map<string, HTMLCanvasElement>>();
function awakenSheet(im: HTMLImageElement | HTMLCanvasElement, heroKey: string): HTMLCanvasElement | null {
  let by = awkSheets.get(im);
  if (!by) { by = new Map(); awkSheets.set(im, by); }
  let c = by.get(heroKey);
  if (c) return c;
  const w = im instanceof HTMLImageElement ? im.naturalWidth : im.width, h = im instanceof HTMLImageElement ? im.naturalHeight : im.height;
  if (!w || !h) return null;
  c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.drawImage(im, 0, 0);
  try {
    const id = g.getImageData(0, 0, w, h), d = id.data, look = awakenLookOf(heroKey), memo = new Map<number, number>();
    for (let p = 0; p < d.length; p += 4) {
      if (d[p + 3] < 8) continue;
      const key = (d[p] << 16) | (d[p + 1] << 8) | d[p + 2];
      let v = memo.get(key);
      if (v === undefined) { const [r, gg, b] = awakenTint(d[p], d[p + 1], d[p + 2], look); v = (r << 16) | (gg << 8) | b; memo.set(key, v); }
      d[p] = v >> 16; d[p + 1] = (v >> 8) & 255; d[p + 2] = v & 255;
    }
    g.putImageData(id, 0, 0);
  } catch { /* 읽기가 막힌 그림이면 원본 그대로 */ }
  by.set(heroKey, c);
  return c;
}

/** 주인공 외곽선용 시트 — 불투명한 칸을 모두 밝은 크림색으로 칠한 사본(시트마다 한 번). 2026-12-28 리소스 피드백: 흙길 위 갈색 주인공이 몬스터 무리에 묻혔다 */
const rims = new WeakMap<object, HTMLCanvasElement>();
const RIM_OFF: [number, number][] = [[-1.5, 0], [1.5, 0], [0, -1.5], [0, 1.5]];
function rimSheet(im: HTMLImageElement | HTMLCanvasElement): HTMLCanvasElement | null {
  let c = rims.get(im);
  if (c) return c;
  const w = im instanceof HTMLImageElement ? im.naturalWidth : im.width, h = im instanceof HTMLImageElement ? im.naturalHeight : im.height;
  if (!w || !h) return null;
  c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d")!;
  g.drawImage(im, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = "#fff6d8"; g.fillRect(0, 0, w, h);
  rims.set(im, c);
  return c;
}

/** 몬스터 외곽선용 시트 — 불투명한 점을 모두 짙은 밤색으로 칠한 사본(시트마다 한 번).
 *  2026-12-28 리소스 피드백 "초록 몬스터가 초록 풀밭에 묻힘": 몬스터에 어두운 1px 외곽선. 두건 몬스터는 어두운 몸이라 외곽선 대신 등불을 밝혔다(scripts/retro/td-readability.mjs) */
const darks = new WeakMap<object, HTMLCanvasElement>();
const NO_OUTLINE = new Set(["topdown/m-goblin.png"]);
function darkSheet(im: Src): HTMLCanvasElement | null {
  let c = darks.get(im);
  if (c) return c;
  const w = im instanceof HTMLImageElement ? im.naturalWidth : im.width, h = im instanceof HTMLImageElement ? im.naturalHeight : im.height;
  if (!w || !h) return null;
  c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d")!;
  g.drawImage(im, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = "#1e140c"; g.fillRect(0, 0, w, h);
  darks.set(im, c);
  return c;
}

/** 낀 파츠를 입힌 주인공 시트 — 같은 주인공 · 같은 장비면 다시 칠하지 않는다 */
const dressed = new Map<string, HTMLCanvasElement>();
function dressedHero(im: HTMLImageElement, e: TdEntry, hero: string, dress: Dress, zones?: DressZones): Src {
  if (!Object.keys(dress).length) return im;
  const key = e.file + "|" + dressKey(hero, dress);
  let c = dressed.get(key);
  if (!c) {
    c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight;
    const g = c.getContext("2d", { willReadFrequently: true })!;
    g.drawImage(im, 0, 0);
    const src = g.getImageData(0, 0, c.width, c.height);
    const out = dressSheet({ d: src.data, w: c.width, h: c.height }, e.cw, e.ch, dress, zones);
    g.putImageData(new ImageData(out.d, out.w, out.h), 0, 0);
    if (dressed.size > 24) dressed.clear();
    dressed.set(key, c);
  }
  return c;
}

/** 손 — 방향마다 손 자리(발 기준 px) · 쉴 때 무기 각도. 위를 볼 때는 몸 뒤 */
const HAND: Record<Dir, { x: number; y: number; ang: number; behind: boolean }> = {
  down: { x: 13, y: -18, ang: Math.PI / 2 - 0.35, behind: false },
  up: { x: -13, y: -20, ang: -Math.PI / 2 + 0.35, behind: true },
  left: { x: -8, y: -17, ang: Math.PI + 0.55, behind: false },
  right: { x: 8, y: -17, ang: -0.55, behind: false },
};
const FACE: Record<Dir, number> = { down: Math.PI / 2, up: -Math.PI / 2, left: Math.PI, right: 0 };
/** 손 무기 — 그림은 손잡이가 위 · 날이 아래(+y). 칼 · 창은 휘두르고/찌르고, 활은 겨누고, 지팡이는 내민다 */
/** (hx, hy) = 손 자리(화면 맵 좌표) */
/** own = 주인공 시트가 가진 무기 그림(몸과 같은 도트 배율 dot 로) */
function drawWeapon(g: CanvasRenderingContext2D, W: WorldIndex, kind: WeaponKind, hx: number, hy: number, dir: Dir, atkK: number, own?: WeaponArt, dot = DOT) {
  const e = own ?? W.weapons[kind];
  const im = e ? tdImage(e.file) : null;
  if (!e || !im) return;
  const hand = HAND[dir], f = FACE[dir], w = e.w * dot, h = e.h * dot;
  let ang = hand.ang, push = 0;
  const swinging = atkK >= 0 && atkK < 1;
  if (kind === "bow") ang = swinging ? f : hand.ang + 0.4;
  else if (swinging) {
    if (kind === "sword") ang = f - 1.3 + 2.6 * (1 - (1 - atkK) ** 2);   // 크게 한 번 베기
    else { ang = f; push = Math.sin(atkK * Math.PI) * (kind === "spear" ? 16 : 8); }   // 창 = 찌르기 · 지팡이 = 내밀기
  }
  g.save();
  g.translate(Math.round(hx + Math.cos(f) * push), Math.round(hy + Math.sin(f) * push));
  if (kind === "bow") { g.rotate(ang - Math.PI / 2); g.drawImage(im, -w / 2, -h / 2, w, h); }
  else { g.rotate(ang - Math.PI / 2); g.drawImage(im, -w / 2, -(e.grip ?? 2) * dot, w, h); }
  g.restore();
}

type FloorCache = { c: HTMLCanvasElement; key: string };
type DrawCtx = { idx: TdIndex | null; c3: Record<string, C3Entry> | null; W: WorldIndex | null; HX: HunterIndex | null; P: Props; props: Prop[]; size: { w: number; h: number; dpr: number; font: string; zoom: number }; floor: { current: FloorCache | null } };

/** 스킬이 거는 상태 → 숫자 위 글자 그림(빙결로 멈춘다 = STUN) */
function skillTag(id?: string): string | undefined {
  const e = id ? (SKILL_EFFECTS as Record<string, SkillEffect | undefined>)[id] : undefined;
  return e?.kind === "hit" && e.buff === "freeze" ? "stun" : undefined;
}

/** 도트 숫자 띠로 글자를 그린다(아래 가운데 = x, y). 띠에 없는 글자가 있으면 false — 부른 쪽이 글꼴로 그린다 */
function drawNumText(g: CanvasRenderingContext2D, HX: HunterIndex, tone: "gold" | "silver", text: string, x: number, y: number, s: number): boolean {
  const f = HX.num[tone], im = f ? tdImage(f.file) : null;
  if (!f || !im || !text) return false;
  let w = 0;
  for (const ch of text) { const gl = f.glyphs[ch]; if (!gl) return false; w += gl[1] - 1; }
  let cx = Math.round(x - (w * s) / 2);
  const top = Math.round(y - f.h * s);
  for (const ch of text) {
    const [gx, gw] = f.glyphs[ch];
    g.drawImage(im, gx, 0, gw, f.h, cx, top, Math.round(gw * s), Math.round(f.h * s));
    cx += Math.round((gw - 1) * s);   // 외곽선 1점 겹치기 — 시안처럼 붙은 숫자
  }
  return true;
}

/** 피해 숫자 비켜 그리는 자리 후보(맵 점, 앞부터 먼저) — 제자리 · 위 · 왼쪽 위 · 오른쪽 위 · 더 위(2026-12-30 라이브 점검 9번) */
const NUM_SPOTS: readonly (readonly [number, number])[] = [[0, 0], [0, -16], [-26, -8], [26, -8], [0, -32]];
/** 숫자마다 처음 고른 자리 — 매 프레임 다시 고르면 몬스터가 움직일 때 숫자가 떨린다 */
const numPlace = new WeakMap<object, readonly [number, number]>();

/** 도트 숫자 띠 한 줄의 폭(배율 1) — drawNumText 와 같은 셈(외곽선 1점 겹치기). 글리프가 없으면 0 */
function numTextW(HX: HunterIndex, tone: "gold" | "silver", text: string): number {
  const f = HX.num[tone]; if (!f) return 0;
  let w = 0;
  for (const ch of text) { const gl = f.glyphs[ch]; if (!gl) return 0; w += gl[1] - 1; }
  return w;
}

function draw(cv: HTMLCanvasElement, S: Sim, { idx, c3, W: WI, HX, P, props, size, floor: floorRef }: DrawCtx) {
  const g0 = cv.getContext("2d");
  if (!g0) return;
  // 저사양 모드(ui/perfMode) — 초원 수비전 · 비트 수련은 이미 연결돼 있었는데 사냥터(가장 오래 보는 화면)만 빠져 있었다(2027-01-02).
  //   켜져 있으면 이 캔버스의 shadowBlur 도 0 으로 고정한다(WeakSet 가드라 매 프레임 불러도 싸다)
  applyLowFx(g0);
  // let — tint() 가 몸 그리기를 잠깐 작은 판(tintCanvas)으로 돌려 실루엣을 뜬다(그리는 함수들이 g 를 그대로 쓰게)
  let g: CanvasRenderingContext2D = g0;
  /** 실루엣 색칠(2026-12-15, 사용자: "피격 애니메이션 이펙트") — box(맵 좌표) 안에 body 로 그린 몸 모양만 rgb 로 칠해 a 만큼 덮는다.
   *  맞은 몬스터 = 흰 번쩍임, 맞은 주인공 = 붉은 깜빡임, 시전 = 원소 색. lighter 로 다시 그리면 어두운 그림은 거의 안 밝아졌다 */
  // 물들이기 사본을 그리는 중 — 주인공 외곽선(rimSheet)은 빼야 물든 실루엣이 외곽선만큼 부풀어 몸 둘레에 색 띠로 번지지 않는다
  let inTint = false;
  /** CSS 1px 이 캔버스 몇 점인가(고해상도 화면은 2~3) */
  const devPx = cv.width / (cv.clientWidth || cv.width);
  const tint = (bx: number, by: number, bw: number, bh: number, rgb: string, a: number, body: () => void) => {
    if (a <= 0.01) return;
    const m = g.getTransform();
    const cs = [m.transformPoint({ x: bx, y: by }), m.transformPoint({ x: bx + bw, y: by }), m.transformPoint({ x: bx, y: by + bh }), m.transformPoint({ x: bx + bw, y: by + bh })];
    const x0 = Math.floor(Math.min(...cs.map((p) => p.x))), y0 = Math.floor(Math.min(...cs.map((p) => p.y)));
    const w = Math.ceil(Math.max(...cs.map((p) => p.x))) - x0 + 2, h = Math.ceil(Math.max(...cs.map((p) => p.y))) - y0 + 2;
    if (w <= 2 || h <= 2 || w > 1400 || h > 1400) return;
    const tc = tintCanvas(w, h), c = tc.getContext("2d")!;
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "source-over"; c.globalAlpha = 1; c.clearRect(0, 0, w, h);
    c.setTransform(m.a, m.b, m.c, m.d, m.e - x0, m.f - y0); c.imageSmoothingEnabled = false;
    const keep = g; g = c;
    inTint = true;
    try { body(); } finally { g = keep; inTint = false; }
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = "source-in"; c.fillStyle = `rgb(${rgb})`; c.fillRect(0, 0, w, h);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = Math.min(1, a); g.drawImage(tc, 0, 0, w, h, x0, y0, w, h); g.restore();
  };
  const { w: Wd, h: H0, dpr, font, zoom } = size, t = S.t, Hh = S.hero, R = S.rect;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.imageSmoothingEnabled = false;
  g.fillStyle = P.ground || "#26361f"; g.fillRect(0, 0, Wd, H0);
  // 카메라 — 흔들림 · 맞은 순간 배율(주인공 화면 자리를 축으로)
  const shx = S.shake ? (S.rnd() - 0.5) * 2 * S.shake : 0, shy = S.shake ? (S.rnd() - 0.5) * 2 * S.shake : 0;
  const cx = Math.round(S.cam.x - shx), cy = Math.round(S.cam.y - shy), z = 1 + S.punch;
  const ax = Hh.x - S.cam.x, ay = Hh.y - S.cam.y - 30;
  g.save();
  g.scale(zoom, zoom);
  g.translate(ax, ay); g.scale(z, z); g.translate(-ax - cx, -ay - cy);
  const v = visible(S), M = 140;
  const inView = (x: number, y: number, m = M) => x > v.x0 - m && x < v.x1 + m && y > v.y0 - m * 2.2 && y < v.y1 + m;
  // 바닥(맵 전체를 한 장으로) + 맵 테두리
  const fw = Math.ceil((R.x1 - R.x0) / DOT), fh = Math.ceil((R.y1 - R.y0 + 220) / DOT);
  const fk = `${fw}x${fh}:${P.ground}:${P.accent}`;
  // 지역 배경 원화(나노바나나, 2026-12-11)가 있으면 맵 전체를 그 한 장으로 — 점 격자 그대로 DOT 배, 맵 비율에 맞춰 가운데를 잘라 덮는다
  const areaArt = AREA_ART;
  // 6~10지역은 자기 지도가 있으면 그것을(2026-12-31), 없는 빌드에서만 옛 지역 그림으로 대신한다 — 장애물 · 물 마스크는 늘 P.area 로 읽으니 그림과 어긋나지 않게 같은 키를 쓴다
  const areaKey = WI?.bg?.[P.area ?? "meadow"] ? (P.area ?? "meadow") : ({ steppe2: "meadow", desert2: "forest", tundra: "ruins", citadel: "volcano", sky: "abyss" } as Record<string, string>)[P.area ?? "meadow"] ?? (P.area ?? "meadow");
  const mongolBg = mongolImage(`backgrounds/${areaArt[P.area ?? "meadow"] ?? areaArt[areaKey] ?? "area1-steppe"}/seamless.png`);
  cv.dataset.mongolBackground = mongolBg ? "loaded" : "loading";
  const bgE = WI?.bg?.[areaKey], bgIm = bgE ? tdImage(bgE.file) : null;
  // 2026-12-14: 위에서 내려다본 지역 지도(bg)가 먼저 — 시안 판(274px 옆모습 풍경)을 맵 전체로 늘리면 큰 덩어리로 번지고 지평선이 탑뷰와 어긋났다
  //   한 장을 맵 전체로 늘리면 원화 1px 이 화면 7px 덩어리가 되고 나무 하나가 화면 1/3 을 덮었다 — 가로 2장 거울 이음으로 깔아 배율을 절반으로(이웃 칸은 좌우 · 상하 뒤집어 이음매가 맞는다)
  if (bgE && bgIm) {
    const tw = (fw * DOT) / 2, th = (tw * bgE.h) / bgE.w, top = R.y0 - 220, ny = Math.ceil((fh * DOT) / th);
    // 맵 밖도 한 칸씩 더 깐다(왼쪽 · 오른쪽 · 위 · 아래) — 거울 이음이라 경계에서 끊기지 않고, 담 너머가 빈 남색으로 보이지 않는다(2026-12-18)
    for (let j = -1; j <= ny; j += 1) for (let i = -1; i <= 2; i += 1) {
      const x = R.x0 + i * tw, y = top + j * th;
      if (!inView(x + tw / 2, y + th / 2, Math.max(tw, th))) continue;
      g.save(); g.translate(x + (i % 2 ? tw : 0), y + (j % 2 ? th : 0)); g.scale(i % 2 ? -1 : 1, j % 2 ? -1 : 1);
      g.drawImage(bgIm, 0, 0, bgE.w, bgE.h, 0, 0, Math.ceil(tw) + 1, Math.ceil(th) + 1);
      g.restore();
    }
    for (const b of S.walk?.bridges ?? []) if (inView((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, Math.hypot(b.x1 - b.x0, b.y1 - b.y0))) drawBridge(g, b);
  } else if (mongolBg) {
    // 지역 지도를 받는 동안은 앱이 켜질 때 받아 둔 바닥(heroArt preloadHuntArt, 106KB). 예전엔 그 앞에 시안 판(mongol-reference-sheet 1.5MB)을 먼저 받아 그렸는데,
    //   지도(69~208KB)보다 12배 커 지도가 늘 먼저 왔고, 첫 접속마다 1.5MB 를 받기만 하고 버렸다(2026-12-31 첫 로딩 측정)
    const k = Math.max(fw / mongolBg.naturalWidth, fh / mongolBg.naturalHeight), sw = fw / k, sh = fh / k;
    g.drawImage(mongolBg, (mongolBg.naturalWidth - sw) / 2, (mongolBg.naturalHeight - sh) / 2, sw, sh, R.x0, R.y0 - 220, fw * DOT, fh * DOT);
  } else {
    if (!floorRef.current || floorRef.current.key !== fk) floorRef.current = { c: makeFloor(fw, fh, P.ground, P.accent), key: fk };
    g.drawImage(floorRef.current.c, R.x0, R.y0 - 220, fw * DOT, fh * DOT);
  }
  // 어려움 모드: 어두운 초원/황혼 톤 필터 + 붉은 전장 기운 (2026-12-31)
  if (P.hardMode) {
    g.save();
    g.fillStyle = "rgba(18, 10, 32, 0.34)";
    g.fillRect(R.x0 - 400, R.y0 - 600, fw * DOT + 800, fh * DOT + 1200);
    g.restore();
  }
  drawMapEdge(g, R, R.y0 - 220, areaKey, v);
  if (!idx) { g.restore(); return; }
  // 바닥에 깐 작은 지형지물(꽃 · 풀)
  if (WI) for (const p of props) {
    if (!p.flat || !inView(p.x, p.y)) continue;
    const e = WI.props[p.key], im = e ? tdImage(e.file) : null;
    if (e && im) g.drawImage(im, Math.round(p.x - (e.w * DOT) / 2), Math.round(p.y - e.h * DOT), e.w * DOT, e.h * DOT);
  }
  // 바닥 빛(캐릭터 아래 — 빛이 도트 외곽선을 덮지 않게) · 높은 등급 장비면 맥박 치는 빛
  const gearLv = gearGlow(P.gear ?? {});
  g.save();
  g.globalCompositeOperation = "lighter";
  const pulse = gearLv >= 3 ? 0.75 + 0.25 * Math.sin(t * 4) : 1, rr = gearLv >= 3 ? 92 : 70;
  const au = g.createRadialGradient(Hh.x, Hh.y - 6, 4, Hh.x, Hh.y - 6, rr);
  const auc = gearLv >= 4 ? "255,120,220" : gearLv >= 3 ? "255,215,90" : "255,200,90";
  au.addColorStop(0, `rgba(${auc},${(gearLv >= 3 ? 0.42 : 0.26) * pulse})`); au.addColorStop(1, `rgba(${auc},0)`);
  g.fillStyle = au; g.fillRect(Hh.x - rr, Hh.y - rr - 10, rr * 2, rr * 2 + 10);
  for (const rg of S.rings) {
    // 2027-01-02 사용자 "화면 번쩍거려서 안바뀌는현상" — 각성 폭발처럼 고리를 t0 를 살짝 미래로 잡아 예약해 두면(예: S.t + 0.22)
    // 그 프레임엔 아직 t < rg.t0 라 k 가 음수로 크게 내려가 반지름이 음수가 되어 ellipse() 가 IndexSizeError 로 멎었다 —
    // 그러면 그 프레임의 남은 그리기(바닥 · 몬스터 · UI)가 전부 건너뛰어져 화면이 번쩍이듯 보였다. 아직 시작 전이면 그냥 건너뛴다
    if (t < rg.t0) continue;
    if (rg.sigil) {
      // 시전 마법진 — 바깥 고리 · 도는 점선 안 고리 · 여섯 눈금. 빠르게 펼쳐졌다 돌며 옅어진다(도트 원을 늘린 계단 덩어리 대신)
      const k = (t - rg.t0) / 0.5, open = 1 - Math.pow(1 - Math.min(1, k * 3.2), 3), R0 = (rg.big ? 62 : 44) * (0.55 + 0.45 * open), a = k < 0.6 ? 1 : Math.max(0, (1 - k) / 0.4), rot = k * 1.6;
      g.save(); g.translate(rg.x, rg.y); g.scale(1, 0.42); g.lineCap = "round";
      g.strokeStyle = `rgba(${rg.rgb},${0.28 * a})`; g.lineWidth = 9; g.beginPath(); g.arc(0, 0, R0, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = `rgba(255,255,255,${0.85 * a})`; g.lineWidth = 2.2; g.beginPath(); g.arc(0, 0, R0, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = `rgba(${rg.rgb},${0.95 * a})`; g.lineWidth = 2; g.setLineDash([7, 6]); g.lineDashOffset = -rot * 40;
      g.beginPath(); g.arc(0, 0, R0 * 0.72, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
      for (let i = 0; i < 6; i += 1) { const an = rot + (i / 6) * Math.PI * 2; g.beginPath(); g.moveTo(Math.cos(an) * R0 * 0.76, Math.sin(an) * R0 * 0.76); g.lineTo(Math.cos(an) * R0 * 0.96, Math.sin(an) * R0 * 0.96); g.stroke(); }
      g.restore();
      continue;
    }
    const k = (t - rg.t0) / 0.5, rad = (rg.big ? 30 : 16) + k * (rg.big ? 90 : 50);
    g.strokeStyle = `rgba(${rg.rgb},${(1 - k) * 0.9})`; g.lineWidth = 3;
    g.beginPath(); g.ellipse(rg.x, rg.y, rad, rad * 0.7, 0, 0, Math.PI * 2); g.stroke();
  }
  g.restore();
  // 발밑 이펙트(시전 원 · 먼지)
  if (WI) for (const f of S.fx) if (f.under && f.kind === "px" && t >= f.t0) drawPx(g, WI, f.f, f.x, f.y, f.w, (t - f.t0) / f.dur, f.rot, f.flip, HX?.fxa);
  // 초원 질주 기운 · 모으기 빛 — 몸 뒤에서 도는 고리(나노바나나 3 띠, 2026-12-17 리뷰). 띠가 없으면 drawPx 가 그냥 건너뛴다
  if (WI && rushing(S)) drawPx(g, WI, "rush-aura", Hh.x, Hh.y - 10, 66, (t * 1.8) % 1, 0, false, HX?.fxa);
  // 각성 오라(2026-12-18) — 몸 뒤에서 타오르는 기운(나노바나나 3 띠 awk-khan 금빛 불꽃 · awk-baekho 흰 얼음, 가운데가 빈 고리 모양)과 발밑에서 도는 빛 고리. 탈것을 타면 더 크게
  if (awakened(S)) {
    const F = awakenShowOf(S.awkForm, P.heroKey), big = P.activeMount ? 1.35 : 1;
    const aw = 100 * big, ah = (aw * 81) / 57;   // 띠 칸 57x81 — 밑동을 발에 맞춘다
    if (WI) drawPx(g, WI, F.aura, Hh.x, Hh.y - ah / 2 + 8, aw, (t * 1.5) % 1, 0, false, HX?.fxa);
    // 수호 형상(2026-12-31) — 캐릭터마다 다른 빛나는 형상이 몸 뒤 · 머리 위에 선다(titans/awakenLooks, 불꽃 오라보다 앞). 켜질 때 크게 덮쳤다 자리를 잡고, 마무리 일격 때 앞으로 쏠리고, 끝나기 전 깜빡인다. 백호 빙의는 신수가 형상이라 그리지 않는다
    const sp = S.awkForm === "khan" ? generatedImage(assetUrl(`titans/awaken/${P.heroKey in AWAKEN_LOOKS ? P.heroKey : "default"}.webp`)) : null;
    if (sp) {
      const age = t - S.awkT0, left = S.awkUntil - t, inK = Math.min(1, age / 0.45), sz = 156 * big * (1 + (1 - inK) * (1 - inK) * 0.9) * (1 + 0.03 * Math.sin(t * 3.2));
      // 변신 중 내내 0.78~0.94 로 떠 있어 너무 반짝인다는 피드백(2027-01-01) — 실루엣은 그대로 두고 밝기만 0.56~0.66 으로 낮춘다
      const a = Math.min(1, age / 0.25) * (left < 1.5 ? 0.45 + 0.4 * Math.abs(Math.sin(t * 10)) : 0.61 + 0.05 * Math.sin(t * 2.4));
      const lean = S.awkFin ? Math.min(1, (0.7 - left) / 0.3) * 14 : 0, sx = (Hh.dir === "left" || Hh.dir === "right" ? Hh.dir : Hh.face ?? "right") === "left" ? -1 : 1;
      g.save(); g.globalAlpha = a; g.translate(Hh.x + sx * lean, Hh.y - 84 * big - Math.sin(t * 2.1) * 4); g.scale(sx, 1); g.drawImage(sp, -sz / 2, -sz / 2, sz, sz); g.restore();
    }
    g.save(); g.strokeStyle = `rgba(${F.rgb},${0.55 + 0.25 * Math.sin(t * 9)})`; g.lineWidth = 3; g.setLineDash([10, 7]); g.lineDashOffset = -t * 60;
    g.beginPath(); g.ellipse(Hh.x, Hh.y - 1, 40 * big, 14 * big, 0, 0, Math.PI * 2); g.stroke(); g.restore();
  }
  if (WI && S.ctl?.kind === "charge") drawPx(g, WI, "charge-aura", Hh.x, Hh.y - 30, 74, Math.min(0.999, (S.wall - S.ctl.t0) / 0.9), 0, false, HX?.fxa);
  // 공격 예고 — 맞는 몬스터 발밑 붉은 고리
  //  고리 · 웅크림 · 경고 표 · 덤벼 듦은 덤빌 몬스터(pickStriker) 하나에만 — 예전엔 주인공이 겨눈 몬스터(target)라 멀리 선 몬스터가 웅크렸다(2026-12-18)
  const tg = target(S), sk = P.boss ? null : strikerOf(S);
  if (sk && P.warn === "prepare") {
    const e = monsterEntry(idx, sk), rw = e ? (e.cw * dotsFor(e, sk.boss)) / 2 + 6 : 30;
    g.save(); g.strokeStyle = `rgba(255,90,90,${0.55 + 0.35 * Math.sin(t * 18)})`; g.lineWidth = 2.5; g.setLineDash([5, 4]);
    g.beginPath(); g.ellipse(sk.x, sk.y, rw, rw * 0.38, 0, 0, Math.PI * 2); g.stroke(); g.restore();
  }
  // 탭으로 고른 대상 — 발밑 붉은 겨눔 고리(잠금이 남은 동안)
  const lk = S.lockId !== null && t < S.lockUntil ? S.mons.find((m) => m.id === S.lockId && m.dead === null) : undefined;
  if (lk) {
    const e = monsterEntry(idx, lk), rw = e ? (e.cw * dotsFor(e, lk.boss)) / 2 + 8 : 32, a = Math.min(1, (S.lockUntil - t) / 0.6);
    g.save(); g.globalAlpha = a; g.strokeStyle = "#ff5a5a"; g.lineWidth = 3;
    g.beginPath(); g.ellipse(lk.x, lk.y, rw, rw * 0.38, 0, 0, Math.PI * 2); g.stroke();
    for (let q = 0; q < 4; q += 1) { const an = q * Math.PI / 2 + t * 2; g.beginPath(); g.moveTo(lk.x + Math.cos(an) * rw * 0.75, lk.y + Math.sin(an) * rw * 0.29); g.lineTo(lk.x + Math.cos(an) * rw * 1.2, lk.y + Math.sin(an) * rw * 0.46); g.stroke(); }
    g.restore();
  }
  // 다음에 칠 대상(2026-12-21, 사용자: "대시 예상 대상 아이콘 확실하게 명시 추가") — 자동일 때 주인공이 달려들(검 · 창) · 쏠(활 · 지팡이) 몬스터 발밑에 도는 점선 고리,
  //   머리 위(이름표 위)에는 아래를 가리키는 표. 검 · 창이 돌진 거리 안이면 붉게 "돌진", 그 밖은 금빛. 탭 잠금 중엔 잠금 고리가 대신한다
  const pin = tg && tg.dead === null && !lk && !S.manual ? tg : null;
  const pinDash = !!pin && (S.weapon === "sword" || S.weapon === "spear") && !canHeroAutoAttack(S) && Math.hypot(pin.x - Hh.x, pin.y - Hh.y) <= HERO_DASH_RANGE;   // 아직 닿지 않아 달려들 거리일 때만
  const pinCol = pinDash ? "#ff5a3c" : "#ffd34d";
  if (pin) {
    const e = monsterEntry(idx, pin), rw = e ? (e.cw * dotsFor(e, pin.boss)) / 2 + 6 : 30;
    g.save(); g.strokeStyle = pinCol; g.lineWidth = 2.5; g.globalAlpha = 0.9; g.setLineDash([7, 5]); g.lineDashOffset = -t * 40;
    g.beginPath(); g.ellipse(pin.x, pin.y, rw, rw * 0.38, 0, 0, Math.PI * 2); g.stroke(); g.restore();
  }
  // 스킬 손맛 조작 미리보기(skillControl, 2026-12-15) — 단추를 누르는 동안: 모으기 고리 · 조준 띠 · 돌진 길
  // 대장전 땅거미(2026-12-18) — 대장이 서면 1.2초에 걸쳐 바닥만 푸른 저녁빛으로 누른다. 경고 띠 · 몸 · 효과 빛은 그 위에 그려 도드라진다
  //   multiply 합성은 화면 크기 사각형을 보스전 내내(죽을 때까지) 매 프레임 덮어 안드로이드에서 프레임 드랍을 냈다(2027-01-02) —
  //   곱하기 대신 hardMode 톤과 같은 반투명 덧칠(source-over)로 바꿔 같은 느낌을 훨씬 싼 값에 낸다
  { const B = S.mons.find((m) => m.boss && m.dead === null), k = B ? Math.min(1, (t - (B.born ?? t)) / 1.2) : 0;
    if (k > 0) { g.save(); g.fillStyle = `rgba(14,16,42,${0.26 * k})`; g.fillRect(v.x0 - 200, v.y0 - 300, v.x1 - v.x0 + 400, v.y1 - v.y0 + 500); g.restore(); } }
  drawCtl(g, S, P.warn);
  if (S.bossAtk) drawBossTele(g, S.bossAtk, t);
  drawMonShots(g, S, t);
  // 그림자 · 몸 · 큰 지형지물(y 순)
  type Ent = { y: number; draw: () => void; shadow?: () => void; hero?: true };
  const ents: Ent[] = [];
  // 게르 휴식 자리(2026-12-21) — 쉴 수 있는 게르 문 앞에 초록 고리와 + 표시. 쉬고 나면 GER_CD 초 동안 지운다
  for (const k of S.blocks) {
    if (!k.ger || (k.gerT !== undefined && t - k.gerT < GER_CD)) continue;
    const dy = k.b + (k.flipY ? -(k.d + 10) : k.d + 10);
    if (!inView(k.a, dy, 80)) continue;
    const pulse = 0.5 + 0.5 * Math.sin(t * 3 + k.a);
    g.save(); g.strokeStyle = `rgba(140,255,160,${0.45 + 0.35 * pulse})`; g.lineWidth = 3; g.beginPath(); g.ellipse(k.a, dy, 26 + 4 * pulse, 9 + 1.5 * pulse, 0, 0, Math.PI * 2); g.stroke();
    g.fillStyle = "rgba(60,200,100,0.92)"; const cy = dy - 34 - 3 * pulse; g.fillRect(k.a - 3, cy - 9, 6, 18); g.fillRect(k.a - 9, cy - 3, 18, 6); g.restore();
  }
  // 들판 아이템(2026-12-18) — 발밑 빛 고리 위에서 둥실 · 사라지기 2초 전부터 깜빡인다. 그림은 public/ui/items/<kind>.png(나노바나나 3)
  for (const it of S.items) {
    const im = generatedImage(assetUrl(`ui/items/${it.kind}.png`)), age = t - it.t0, bob = Math.sin(t * 4 + it.id) * 3, sz = 34;
    if (age > ITEM_LIFE - 2 && Math.floor(t * 8) % 2) continue;
    const rgb = ITEM_RGB[it.kind];
    ents.push({ y: it.y, shadow: () => { g.save(); g.fillStyle = `rgba(${rgb},${0.22 + 0.12 * Math.sin(t * 6)})`; g.beginPath(); g.ellipse(it.x, it.y, 20, 7, 0, 0, Math.PI * 2); g.fill(); g.restore(); },
      draw: () => { const y = it.y - sz - 4 + bob; if (im) g.drawImage(im, it.x - sz / 2, y, sz, sz); else { g.fillStyle = `rgb(${rgb})`; g.fillRect(it.x - 8, y + 9, 16, 16); } } });
  }
  if (WI) for (const p of props) {
    if (p.flat || !inView(p.x, p.y, 200)) continue;
    const e = WI.props[p.key], im = e ? tdImage(e.file) : null;
    if (!e || !im) continue;
    const pw = e.w * DOT, ph = e.h * DOT, px0 = Math.round(p.x - pw / 2), py0 = Math.round(p.y - ph);
    // 주인공이 뒤로 지나가면 비친다 — 나무 · 바위에 묻히지 않게
    const behind = Hh.y < p.y && Hh.y > py0 && Math.abs(Hh.x - p.x) < pw / 2 + 10;
    ents.push({ y: p.y, draw: () => { if (behind) { g.save(); g.globalAlpha = 0.45; } g.drawImage(im, px0, py0, pw, ph); if (behind) g.restore(); } });
  }
  // 지역 지도에 그려진 장애물(게르 · 나무 · 건물) — 누가 그 뒤(발보다 위)로 들어가면 그 자리 그림을 0.45 로 한 번 더 그려 비치게 한다.
  //   아무도 뒤에 없으면 바닥 그림이 이미 그 모습이라 그리지 않는다. 위아래 뒤집혀 깔린 칸은 그림이 거꾸로라 앞뒤가 없어 하지 않는다.
  if (bgE && bgIm && S.blocks.length) {
    const T = tilingFor(R, DOT, bgE.w, bgE.h), kx = (Math.ceil(T.tw) + 1) / T.iw, ky = (Math.ceil(T.th) + 1) / T.ih;
    const actors = [{ x: Hh.x, y: Hh.y }, ...S.mons.filter((m) => m.dead === null)];
    for (const b of S.blocks) {
      if (b.flipY || !inView((b.box.x0 + b.box.x1) / 2, b.box.y1, 200)) continue;
      if (!actors.some((a) => a.y < b.sy && a.y > b.box.y0 && a.x > b.box.x0 - 10 && a.x < b.box.x1 + 10)) continue;
      ents.push({
        y: b.sy,
        draw: () => {
          const [u0, v0, u1, v1] = b.src;
          g.save();
          g.translate(T.x0 + b.i * T.tw + (b.i % 2 ? T.tw : 0), T.top + b.j * T.th); g.scale(b.i % 2 ? -1 : 1, 1);
          g.beginPath();
          if (b.round) g.ellipse(((u0 + u1) / 2) * kx, ((v0 + v1) / 2) * ky, ((u1 - u0) / 2) * kx, ((v1 - v0) / 2) * ky, 0, 0, Math.PI * 2);
          else g.rect(u0 * kx, v0 * ky, (u1 - u0) * kx, (v1 - v0) * ky);
          g.clip();
          g.globalAlpha = 0.45;
          g.drawImage(bgIm, u0, v0, u1 - u0, v1 - v0, u0 * kx, v0 * ky, (u1 - u0) * kx, (v1 - v0) * ky);
          g.restore();
        },
      });
    }
  }
  for (const m of S.mons) {
    const e = monsterEntry(idx, m); if (!e || !inView(m.x, m.y)) continue;
    const im = tdImage(e.file); const D = dotsFor(e, m.boss);
    m.w = e.cw * D; m.rad = m.w * 0.36; m.top = e.ch * D;
    ents.push({
      // 앞뒤 순서는 눈에 보이는 발끝으로(2026-12-18, 사용자: "몬스터 z방향이 계속 반대") — drawCell 이 발을 m.y 보다 2D 아래에 그린다
      y: m.y + 2 * D,
      shadow: () => pixShadow(g, m.x, m.y, (e.cw * D) / 54),
      draw: () => {
        if (!im) return;
        const k = m.dead === null ? 0 : (t - m.dead) / 0.45;
        // 원화는 왼쪽을 본다 — 오른쪽을 볼 때 뒤집는다. 보는 쪽은 sim 이 정한다(가는 쪽 · 주인공 쪽, 2026-12-21)
        const flip = e.mode === "side" ? (m.face ? m.face === "right" : Hh.x > m.x) : false;
        const col = e.mode === "4dir" ? DIR_INDEX[m.dir] : Math.floor(m.ph) % Math.max(1, e.n ?? 4);
        const row = e.mode === "4dir" ? Math.floor(m.ph) % 4 : 0;
        // 몬스터 몸짓(2026-12-14) — 걷기 4칸만 돌아 주인공 곁에 서 있기만 하던 것을: 교전 고리에서 주기적으로 달려들고(예비 동작 → 돌진 → 복귀),
        //   맞으면 주인공 반대쪽으로 밀리며 찌그러지고, 쓰러질 때는 납작해지며 사라진다. 그림만 — 피해 · 판정은 그대로
        const hx = Hh.x - m.x, hy = Hh.y - m.y, hd = Math.hypot(hx, hy) || 1, ux = hx / hd, uy = hy / hd;
        let ox = 0, oy = 0, sx = 1, sy = 1, af = -1;
        if (m.dead === null) {
          // 걸을 때는 걸음마다 살짝 뛰고, 서 있을 때는 숨 쉬듯 부푼다(마리마다 박자를 어긋나게)
          if (m.mv) oy -= Math.abs(Math.sin(m.ph * Math.PI)) * (m.boss ? 4 : 3);
          else { const b = Math.sin(t * 3.2 + m.id * 1.7); sx += b * 0.035; sy -= b * 0.05; }
          if (hd < (m.boss ? 110 : 74)) {
            const P = 1.5 + (m.id % 5) * 0.17, u = ((t + m.id * 0.37) % P) / P;
            if (u < 0.2) { const s2 = Math.sin((Math.PI * u) / 0.2); ox += ux * s2 * (m.boss ? 16 : 11); oy += uy * s2 * (m.boss ? 16 : 11) - s2 * 4; sx += s2 * 0.08; sy -= s2 * 0.06; af = u < 0.09 || !m.boss ? 1 : 2; }   // 일반 몬스터 박힘 칸은 타격 불꽃이 그려져 있어 진짜로 칠 때(atkT)만 — 몸짓만으로 번쩍이면 가짜 타격(2026-12-18)
            else if (u > 0.84) { const s2 = (u - 0.84) / 0.16; ox -= ux * s2 * 3; oy -= uy * s2 * 3; sx -= s2 * 0.06; sy += s2 * 0.08; af = 0; }
            else if (u < 0.32) af = 3;
          }
          // 공격 예고(웅크림) — 이 몬스터가 칠 차례면 뒤로 몸을 당기며 낮춘다. 받아치기 타이밍이 몸으로 읽히게(2026-12-15)
          const prep = P.warn === "prepare" && m === sk;
          if (prep) af = 0;
          if (prep) { const q = 0.7 + 0.3 * Math.sin(t * 22); ox -= ux * 5 * q; oy -= uy * 5 * q; sx += 0.1 * q; sy -= 0.1 * q; }
          // 덤벼 듦(주인공을 친 순간 heroHurt 가 atkT 를 찍는다) — 짧고 세게 들이받았다 돌아온다
          const ak = (t - (m.atkT ?? -9)) / 0.26;
          if (ak >= 0 && ak < 1) af = ak < 0.35 ? 1 : ak < 0.7 ? 2 : 3;
          if (ak >= 0 && ak < 1) { const s2 = Math.sin(Math.PI * Math.min(1, ak * 1.6)) * (ak < 0.62 ? 1 : 1 - (ak - 0.62) / 0.38); ox += ux * s2 * (m.boss ? 22 : 16); oy += uy * s2 * (m.boss ? 22 : 16); sx -= 0.06 * s2; sy += 0.1 * s2; }
          // 히트스톱(세상이 멈춘 사이) 동안 맞은 몸이 바르르 떤다 — 멈춘 칸이 '박혔다'로 읽히게(2026-12-14)
          if (S.freeze > 0 && t - m.hitT < 0.06) ox += Math.sin(S.wall * 90) * 2.5;
          // 밀림 — 세기(hitP)만큼 멀리 · 길게. 맞은 자리에서 잠깐 버틴(¼) 뒤 돌아온다. 대장은 반만
          const hp = m.hitP ?? 0.45, hk = (t - m.hitT) / (0.12 + 0.12 * hp), kb = (4 + 11 * hp) * (m.boss ? 0.5 : 1);
          if (hk >= 0 && hk < 1) { const s2 = hk < 0.25 ? 1 : Math.pow(1 - (hk - 0.25) / 0.75, 2); ox -= ux * s2 * kb; oy -= uy * s2 * kb * 0.7; sx += s2 * (0.12 + 0.14 * hp); sy -= s2 * (0.1 + 0.12 * hp); }
        }
        // 들어오기(2026-12-15 리포트: 스폰 연출이 없어 이미 서 있었다) — 0.3초(대장 0.6) 동안 위에서 떨어지듯 내려오며 짙어지고 닿을 때 살짝 눌린다
        const bk = m.born != null ? (t - m.born) / (m.boss ? 0.6 : 0.3) : 1;
        if (bk < 0) return;
        // 대장 도약(내려찍기) — 포물선으로 떠서 원에 내려앉는다 · 돌진은 숙인 채 미끄러진다
        if (m.leap) { const lk = Math.min(1, (t - m.leap.t0) / m.leap.dur); if (m.leap.h) { oy -= Math.sin(Math.PI * lk) * m.leap.h; sy += 0.08 * Math.sin(Math.PI * lk); sx -= 0.06 * Math.sin(Math.PI * lk); } else { sx += 0.1; sy -= 0.08; af = 2; } }
        // 예고 중 — 힘을 모아 웅크리고(공격 0칸) 붉게 달아오른다
        const tele = m.boss && S.bossAtk && S.bossAtk.id === m.id && !S.bossAtk.done ? Math.min(1, (t - S.bossAtk.t0) / (S.bossAtk.at - S.bossAtk.t0)) : -1;
        if (tele >= 0) { af = 0; sx += 0.1 * tele; sy -= 0.1 * tele; ox += Math.sin(t * 50) * 1.5 * tele; }
        if (bk < 1) { oy -= (1 - bk) * (1 - bk) * (m.boss ? 60 : 22); if (bk > 0.75) { const q = (bk - 0.75) / 0.25; sx += Math.sin(Math.PI * q) * 0.12; sy -= Math.sin(Math.PI * q) * 0.12; } }
        // 쓰러짐(2026-12-15 리포트 10번: 쓰러지지 않고 사라졌다) — 주인공 반대쪽으로 발을 축 삼아 넘어진 뒤(앞 55%) 흐려진다
        const fall = k > 0 ? (ux > 0 ? -1 : 1) * 1.35 * Math.pow(Math.min(1, k / 0.55), 0.6) : 0;
        g.save();
        if (k > 0) g.globalAlpha = Math.max(0, k < 0.55 ? 1 : 1 - (k - 0.55) / 0.45);
        else if (bk < 1) g.globalAlpha = Math.max(0, Math.min(1, bk * 1.6));
        g.translate(m.x + ox, m.y + oy); if (fall) g.rotate(fall); g.scale(sx, sy); g.translate(-m.x, -m.y);
        // 공격 칸(2026-12-15 리포트 8번: 공격 자세 없이 걷기 그림으로만 덤볐다 — 대장 먼저, 12-18 일반 몬스터 25종도) — 달려들기 주기에 예비 · 돌진 · 박힘 · 거두기 칸을 그린다
        const ai = af >= 0 && e.atk && e.acw && e.ach ? tdImage(e.atk) : null, src = ai ?? im, e2 = ai ? { ...e, cw: e.acw!, ch: e.ach! } : e, c2 = ai ? af : col, r2 = ai ? 0 : row;
        const body = () => drawCell(g, src, e2, c2, r2, m.x, m.y, D, flip);
        // 어두운 외곽선 — 화면에서 약 1.3px 가 되게 지금 변환의 배율로 나눈다(맵 1점은 화면 0.7px 안팎이라 시트 1점으로는 뭉개진다). 물들이기 사본에선 뺀다
        const ol = !inTint && !NO_OUTLINE.has(e.file) ? darkSheet(src) : null;
        if (ol) {
          const T = g.getTransform(), o = (1.3 * devPx) / (Math.hypot(T.a, T.b) || 1);
          for (const [ox, oy] of [[-o, 0], [o, 0], [0, -o], [0, o]]) { g.translate(ox, oy); drawCell(g, ol, e2, c2, r2, m.x, m.y, D, flip); g.translate(-ox, -oy); }
        }
        body();
        // 흰 실루엣 번쩍임(맞음 · 쓰러짐) · 붉은 기운(공격 예고)
        const fl = m.dead === null ? (t - m.hitT) / (0.05 + 0.08 * (m.hitP ?? 0.45)) : k / 0.25;
        const bw = e2.cw * D, bh = e2.ch * D, bx = m.x - bw / 2 - 4, by = m.y - bh - 4;
        // 2026-12-28 리소스 피드백 "흰 구름이 보스를 덮는다": 공속 3배 뒤로 번쩍임(0.05~0.13초)이 꺼지기 전에 다음 방이 들어와 보스가 늘 하얗게 덮였다.
        //   살아 있는 몸은 옅게(일반 0.6 · 대장 0.4) 물들여 무늬가 비치게 한다. 쓰러짐 번쩍임은 그대로
        const flA = m.dead !== null ? 0.92 : m.boss ? 0.4 : 0.6;
        if (fl >= 0 && fl < 1) tint(bx, by, bw + 8, bh + 12, "255,255,255", flA * (1 - fl * fl), body);
        else if (m.dead === null && tele >= 0) tint(bx, by, bw + 8, bh + 12, "255,70,40", 0.32 + 0.35 * tele + 0.1 * Math.sin(t * 26), body);
        else if (m.dead === null && P.warn === "prepare" && m === sk) tint(bx, by, bw + 8, bh + 12, "255,70,60", 0.28 + 0.18 * Math.sin(t * 22), body);
        g.restore();
      },
    });
  }
  // 캐릭터 3판(칸 48 · 몸 32 · 손 점 · 부위 구간) — 낀 파츠는 부위 구간대로 다시 칠하고, 무기는 시트의 손 점에 든다
  // 주인공 몸짓(2026-12-14, 사용자: "기존 액션 애니메이션 모두 확장적으로") — 세 그림 길이 같이 쓴다.
  // 공격 = 치는 쪽으로 반 박자 내딛기 · 시전 = 0.42초 살짝 떠오르며 빛남 · 맞음 = 뒤로 밀리며 0.14초 깜빡
  const STEP: Record<string, [number, number]> = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
  // 손맛(2026-12-14, 사용자: "공격 타이밍 · 대시 타이밍 · 스킬 타이밍 손맛") — 평타는 들기(물러섬 · 웅크림) → 치는 칸(앞으로 튀어 나가며 늘어남) → 거두기,
  //   시전은 웅크려 모았다가(CI) 솟으며 터뜨리고, 돌진은 가는 쪽으로 숙였다가 멈출 때 반대로 버틴다
  const KI = ATK_IMPACT / ATK_DUR, CI = 0.22;
  // 지팡이 치는 칸(2)엔 얼음 폭발이 그려져 있어 스킬 시전에선 원소와 상관없이 거두기 칸(3)으로 — 불꽃 돌진 내내 얼음 빛이 지팡이 끝에 붙어 있었다(2026-12-18)
  const castCol = (k: number) => { const c = castCol0(k); return c === 2 && (P.weaponKind ?? "sword") === "staff" ? 3 : c; };
  const castCol0 = (k: number) => {
    switch (Hh.castKind) {
      case "slash": return k < 0.25 ? 1 : k < 0.62 ? 2 : 3;   // heroMotion 의 웅크림(0.25) 뒤 튀어 나가며 벤다
      case "throw": return k < 0.4 ? 1 : k < 0.72 ? 2 : 3;
      case "dash": return k < 0.7 ? 2 : 3;   // 미끄러지는 동안 치는 칸 — 지나가며 벤다
      case "vanish": return k >= 0.24 && k < 0.5 ? 2 : k >= 0.5 && k < 0.72 ? 3 : 1;   // 대상 곁에 나타난 동안만 벤다
      case "spin": return 2;
      default: return 1;
    }
  };
  const heroMotion = () => {
    const ak = (t - Hh.atkT) / (Hh.atkDur ?? ATK_DUR), cdur = Hh.castDur ?? 0.42, ck = (t - (Hh.castT ?? -9)) / cdur, hk = (t - Hh.hurtT) / (Hh.hurtBig ? 0.32 : 0.22);
    let dx = 0, dy = 0, sx = 1, sy = 1, lean = 0, alpha = 1, spin: Dir | null = null;
    if (ak >= 0 && ak < 1) {
      const w = P.weaponKind ?? "sword", d = STEP[Hh.atkDir];
      const pre = ak < KI ? ak / KI : 0, post = ak >= KI ? Math.pow(1 - (ak - KI) / (1 - KI), 2) : 0;
      // 활은 쏘는 순간 뒤로 밀리고(반동), 지팡이는 짧게 밀어 낸다
      const st = w === "bow" ? -1 * pre - 3 * post : w === "staff" ? -1.5 * pre + 3 * post : -2.5 * pre + 7 * post;
      dx += d[0] * st; dy += d[1] * st * 0.6;
      if (ak < KI) { sx += 0.04 * pre; sy -= 0.05 * pre; } else { sx -= 0.04 * post; sy += 0.05 * post; }
    }
    const cast = ck >= 0 && ck < 1 ? ck : -1;
    // 시전 몸짓 — 스킬마다 다르게(skillFx pose → castKind, 2026-12-15, 사용자: "스킬에 따른 애니메이션 개별로 다르게")
    const cd = Hh.castDir ?? { x: STEP[Hh.dir][0], y: STEP[Hh.dir][1] }, sgn = cd.x < -0.2 ? -1 : cd.x > 0.2 ? 1 : 0;
    if (cast >= 0) switch (Hh.castKind ?? "raise") {
      case "slash": {   // 웅크렸다가 앞으로 튀어 나가며 기울여 벤다
        if (cast < 0.25) { const q = cast / 0.25; dx -= cd.x * 4 * q; dy -= cd.y * 3 * q; sx += 0.06 * q; sy -= 0.08 * q; }
        else { const q = Math.sin(Math.PI * Math.min(1, (cast - 0.25) / 0.6)); dx += cd.x * 13 * q; dy += cd.y * 9 * q; lean = sgn * 0.2 * q; sx += 0.05 * q; sy -= 0.03 * q; }
        break;
      }
      case "throw": {   // 뒤로 젖혔다(모음) 앞으로 내던진다
        if (cast < 0.4) { const q = cast / 0.4; dx -= cd.x * 6 * q; dy -= cd.y * 4 * q; lean = -sgn * 0.14 * q; }
        else { const q = Math.pow(1 - (cast - 0.4) / 0.6, 2); dx += cd.x * 7 * q; dy += cd.y * 5 * q; lean = sgn * 0.12 * q; }
        break;
      }
      case "spin": {   // 제자리에서 팽이처럼 — 네 방향 칸을 빠르게 돌리고 살짝 뜬다
        spin = (["down", "left", "up", "right"] as Dir[])[Math.floor(cast * 14) % 4];
        dy -= Math.sin(Math.PI * cast) * 5; sx += 0.04 * Math.sin(Math.PI * cast);
        break;
      }
      case "leap": {   // 웅크림 → 높이 뛰어 → 내려찍으며 납작
        if (cast < 0.16) { const q = cast / 0.16; dy += 3 * q; sx += 0.08 * q; sy -= 0.12 * q; }
        else if (cast < 0.55) { const q = (cast - 0.16) / 0.39; dy -= Math.sin(Math.PI * q) * 30; sy += 0.08 * Math.sin(Math.PI * q); sx -= 0.05 * Math.sin(Math.PI * q); }
        else if (cast < 0.75) { const q = 1 - (cast - 0.55) / 0.2; sx += 0.2 * q; sy -= 0.18 * q; }
        break;
      }
      case "dash": {   // 가는 쪽으로 깊이 숙이고 늘어난다(자리는 sim warp 가 옮긴다)
        const q = cast < 0.7 ? 1 : 1 - (cast - 0.7) / 0.3; lean = sgn * 0.24 * q; sx += 0.12 * q; sy -= 0.07 * q;
        break;
      }
      case "guard": {   // 낮게 버티고 넓게 — 버티는 동안 바르르
        const q = cast < 0.2 ? cast / 0.2 : cast > 0.85 ? (1 - cast) / 0.15 : 1; dy += 4 * q; sx += 0.12 * q; sy -= 0.1 * q; dx += Math.sin(t * 70) * 0.9 * q;
        break;
      }
      case "channel": {   // 떠올라 맴돌며 모은다
        const q = cast < 0.25 ? cast / 0.25 : cast > 0.85 ? (1 - cast) / 0.15 : 1; dy -= 11 * q + Math.sin(t * 12) * 1.5 * q; sy += 0.05 * q; sx -= 0.03 * q;
        break;
      }
      case "vanish": {   // 사라졌다(대상 곁으로 순간이동) 나타나 베고, 다시 사라져 제자리로
        alpha = cast < 0.12 ? 1 - cast / 0.12 * 0.85 : cast < 0.24 ? 0.15 + (cast - 0.12) / 0.12 * 0.85 : cast > 0.72 && cast < 0.84 ? 1 - (cast - 0.72) / 0.12 * 0.85 : cast >= 0.84 ? 0.15 + (cast - 0.84) / 0.16 * 0.85 : 1;
        if (cast >= 0.24 && cast < 0.5) { const q = Math.sin(Math.PI * (cast - 0.24) / 0.26); lean = sgn * 0.18 * q; dx += cd.x * 8 * q; }
        break;
      }
      default: {   // raise — 웅크려 모았다가 솟으며 터뜨린다
        if (cast < CI) { const q = cast / CI; dy += 3 * q; sx += 0.05 * q; sy -= 0.07 * q; }
        else { const q = Math.sin(Math.PI * (cast - CI) / (1 - CI)); dy -= q * 7; sy += 0.06 * q; sx -= 0.03 * q; }
      }
    }
    // 맞음 — 친 몬스터 반대쪽으로 밀리며(대장이면 크게) 뒤로 젖혀진다. 맞은 자리에서 잠깐 버틴 뒤 돌아온다
    if (hk >= 0 && hk < 1) {
      const f = Hh.hurtFrom ?? { x: -STEP[Hh.dir][0], y: -STEP[Hh.dir][1] }, s2 = hk < 0.18 ? hk / 0.18 : Math.pow(1 - (hk - 0.18) / 0.82, 2), kb = Hh.hurtBig ? 13 : 8;
      dx += f.x * kb * s2; dy += f.y * kb * 0.7 * s2; lean += (f.x < -0.2 ? -1 : f.x > 0.2 ? 1 : 0) * 0.12 * s2; sx -= 0.05 * s2; sy += 0.04 * s2;
    }
    if (Hh.dashing && (Hh.castKind !== "dash" || cast < 0)) lean = Hh.dir === "left" ? -0.14 : Hh.dir === "right" ? 0.14 : 0;
    else if (!Hh.dashing) { const bk = (t - (Hh.brakeT ?? -9)) / 0.14; if (bk >= 0 && bk < 1) lean += (Hh.dir === "left" ? 0.08 : Hh.dir === "right" ? -0.08 : 0) * (1 - bk); }
    // 손으로 움직이는 동안 가는 쪽으로 살짝 숙인다(질주면 더) — 배경만 흐르던 이동을 몸으로 보인다(2026-12-17 리뷰). 치거나 시전 중엔 그 몸짓이 이긴다
    if (S.manual && Hh.moving && !Hh.dashing && cast < 0 && !(ak >= 0 && ak < 1)) lean += (Hh.dir === "left" ? -1 : Hh.dir === "right" ? 1 : 0) * (rushing(S) ? 0.11 : 0.06);
    return { dx, dy, sx, sy, lean, cast, alpha, spin, hurt: hk >= 0 && hk < 0.85 };
  };
  /** 팽이 시전 중이면 돌아가는 방향(평타 · 탈것 중엔 쓰지 않는다) */
  const heroSpin = () => {
    const ck = (t - (Hh.castT ?? -9)) / (Hh.castDur ?? 0.42);
    return Hh.castKind === "spin" && ck >= 0 && ck < 1 ? (["down", "left", "up", "right"] as Dir[])[Math.floor(ck * 14) % 4] : null;
  };
  /** 공격 줄 네 칸 — 0 · 1 = 들기(치는 칸 전), 2 = 치는 칸(베기 띠 · 시위 놓기), 3 = 거두기 */
  const atkCol4 = (k: number) => (k < KI * 0.55 ? 0 : k < KI ? 1 : k < 0.62 ? 2 : 3);
  /** 몸 변형(발밑 기준 숙임 · 찌그러짐) 안에서 그린다 */
  const heroXf = (x: number, y: number, mo: ReturnType<typeof heroMotion>, f: () => void) => {
    g.save(); g.translate(x, y); if (mo.lean) g.rotate(mo.lean); g.scale(mo.sx, mo.sy); g.translate(-x, -y); if (mo.alpha < 1) g.globalAlpha *= mo.alpha; f(); g.restore();
  };
  /** 돌진 잔상 — 지난 자리 셋을 옅게 더해 그린다 */
  const ghosts = (draw: (p: { x: number; y: number; dir: Dir }) => void) => {
    const tr = Hh.trail; if (!tr?.length) return;
    g.save(); g.globalCompositeOperation = "lighter";
    tr.forEach((p, i) => { g.globalAlpha = 0.26 * (1 - i / tr.length); draw(p); });
    g.restore();
  };
  /** 시전 빛(발밑 고리 + 몸 둘레 빛) · 맞음 번쩍임 — 몸을 그린 뒤 같은 칸을 lighter 로 한 번 더 */
  const heroGlow = (mo: ReturnType<typeof heroMotion>, redraw: () => void) => {
    // 실루엣 상자 — 탈것 · 손에 든 무기까지 넉넉히
    const box = (rgb: string, a: number) => tint(Hh.x - 100, Hh.y - 190, 200, 214, rgb, a, redraw);
    if (mo.cast >= 0) {
      const a = Math.sin(Math.PI * mo.cast), rgb = EL_RGB[Hh.castEl ?? ""] ?? "255,226,120";
      g.save(); g.globalAlpha = 0.55 * a; g.strokeStyle = `rgba(${rgb},1)`; g.lineWidth = 2;
      g.beginPath(); g.ellipse(Hh.x, Hh.y - 2, 14 + mo.cast * 22, 5 + mo.cast * 8, 0, 0, Math.PI * 2); g.stroke(); g.restore();
      box(rgb, 0.42 * a * mo.alpha);   // 시전 = 원소 색으로 몸이 물든다
    }
    // 모으는 중 — 차오를수록 금빛으로 물든다
    if (S.ctl?.kind === "charge") { const ch = chargeAt(S.wall - S.ctl.t0); box(ch.perfect ? "255,226,120" : "255,255,255", ch.perfect ? 0.35 + 0.15 * Math.sin(S.wall * 30) : 0.22 * ch.k); }
    // 각성 — 형태 색(칸 금빛 · 백호 흰빛)으로 몸이 맥박 치며 물든다
    if (awakened(S)) box(awakenShowOf(S.awkForm, P.heroKey).rgb, 0.38 + 0.12 * Math.sin(t * 8));
    // 맞음 — 붉게 깜빡(앞 0.3 은 짙게)
    if (mo.hurt) { const hk = (t - Hh.hurtT) / (Hh.hurtBig ? 0.32 : 0.22); box("255,52,52", (hk < 0.3 ? 0.75 : 0.45) * (Math.floor(t * 28) % 2 === 0 ? 1 : 0.35)); }
  };
  // 탈것(2026-12-14, 사용자: "캐릭터 모든 종류 + 무기 4종별 + 탑승 탈것 애니메이션") — 탈것 줄(나노바나나 2)을 발밑에 달리기 4칸으로 그리고,
  //   주인공은 평소 그림 그대로 엉덩이 점(hip)을 안장 자리로 옮겨 RIDE_F 배로 그린다. 안장 자리는 칸마다 잰 값이라 걸음 따라 오르내린다.
  //   허리 아래는 잘라 내고(뒤쪽 망토는 비스듬히 조금 더) 앞다리만 안장 옆에 남긴다. 검 + 밤색 말은 따로 그린 말 탄 시트(malgai-horse-v2)를 쓴다
  const mountSrc = P.activeMount && MOUNT_ANCHORS[P.activeMount] ? mountStripUrl(P.activeMount) : undefined;
  // 말가이의 기마 실루엣을 망루·울타리·늑대 펫 비율에 맞춰 함께 줄인다. 안장과 탑승자도 같은 비율로 움직인다.
  const rideScale = P.heroKey === "default" ? 0.78 : 1;
  const mountIm = mountSrc ? generatedImage(mountSrc) : null;
  const sideOf = (d: Dir): "left" | "right" => (d === "left" || d === "right" ? d : Hh.face ?? rideSide);
  /** 옆모습 시트를 왼쪽으로 뒤집나 — 위 · 아래로 갈 때도 마지막으로 본 옆쪽(2026-12-15 리포트: 위아래로 가면 늘 오른쪽을 봤다) */
  const faceL = (d: Dir) => sideOf(d) === "left";
  /** 탄 채로 쓰는 몸짓은 탈것과 탄 사람이 한 덩어리로 — 예전엔 탄 사람만 웅크리고 · 뛰고 · 기울어(발이 안장 아래라 발 기준 변형이 몸을 들어 올렸다)
   *  탈것 등 위에 서 있는 것처럼 보였다(2026-12-18, 사용자: "탑승후에 캐릭터랑 같이 모션 스킬 애니메이션이 어색한점"). 발밑(x, y)을 축으로 덩어리째 옮기고 기울인다.
   *  도약만 높이 뛰고, 떠오르기(모으기 · 들어 올리기)는 탈것이 뜨면 이상해 앞발을 드는 정도(뒤로 젖힘)로 바꾼다 */
  const rideGroup = (x: number, y: number, mo: ReturnType<typeof heroMotion>, f: () => void) => {
    const kind = mo.cast >= 0 ? Hh.castKind ?? "raise" : null, sgn = (Hh.castDir?.x ?? 0) < -0.2 ? -1 : (Hh.castDir?.x ?? 0) > 0.2 ? 1 : 0;
    let dy = mo.dy, lean = mo.lean * 0.7;
    if (kind !== "leap" && dy < 0) { if (kind === "channel" || kind === "raise") lean -= sgn * 0.12 * Math.min(1, -dy / 7); dy = Math.max(dy, -3); }
    g.save(); g.translate(x + mo.dx, y + dy); if (lean) g.rotate(lean); g.scale(rideScale * (1 + (mo.sx - 1) * 0.6), rideScale * (1 + (mo.sy - 1) * 0.6)); g.translate(-x, -y); f(); g.restore();
  };
  /** 탈것이 덮치는 칸을 쓸 때 — 베기 · 돌진 · 도약 시전의 앞쪽 절반, 평타 치는 칸 */
  const rideLunge = () => {
    const ak = (t - Hh.atkT) / (Hh.atkDur ?? ATK_DUR), ck = (t - (Hh.castT ?? -9)) / (Hh.castDur ?? 0.42);
    const k = Hh.castKind;
    return (ck >= 0.15 && ck < 0.7 && (k === "slash" || k === "dash" || k === "leap")) || (ak >= KI * 0.55 && ak < 0.62);
  };
  /** 탄 사람 몸에는 몸짓을 따로 주지 않는다(덩어리가 받는다) — 사라지기(vanish) 투명도만 */
  const still = (mo: ReturnType<typeof heroMotion>): ReturnType<typeof heroMotion> => ({ ...mo, dx: 0, dy: 0, sx: 1, sy: 1, lean: 0 });
  let mountTinting = false;
  /** 탈것을 그리고(paint) 안장 자리(세상 좌표)를 돌려준다 */
  const mountAt = (x: number, y: number, side: "left" | "right", paint = true) => {
    const pose = mountIm ? mountPoseFrames(mountIm) : null;
    const A = MOUNT_ANCHORS[P.activeMount!], fr = pose && rideLunge() ? pose.lunge : Hh.moving ? Math.floor(Hh.ph) % 4 : pose ? pose.stand : 0, a = A[fr] ?? A[0], m = MOUNT_SIZE / 312, sg = side === "left" ? -1 : 1;
    const foot = Math.max(...A.map((q) => q.foot));
    if (paint && mountIm) { g.save(); g.translate(Math.round(x), Math.round(y)); g.scale(sg, 1); g.drawImage(mountIm, fr * 312, 0, 312, 312, -MOUNT_SIZE / 2, -foot * m, MOUNT_SIZE, MOUNT_SIZE); g.restore(); }
    // 탈것 변신(각성 연동) — 탈것마다 다른 빛으로 물들고, 낙타는 보호막을 두른다(잔상 · 실루엣 판에서는 건너뛴다)
    if (paint && mountIm && awakened(S) && !mountTinting && g === g0 && g.globalCompositeOperation === "source-over") {
      const M = P.activeMount === "unicorn" ? { rgb: hueRgb(t * 90) } : MOUNT_AWAKEN[P.activeMount!] ?? MOUNT_AWAKEN_GOLD;
      mountTinting = true;
      tint(x - MOUNT_SIZE / 2 - 8, y - MOUNT_SIZE - 8, MOUNT_SIZE + 16, MOUNT_SIZE + 24, M.rgb, 0.42 + 0.12 * Math.sin(t * 8), () => mountAt(x, y, side, true));
      mountTinting = false;
      if (M.shield) { g.save(); g.strokeStyle = `rgba(${M.rgb},${0.5 + 0.2 * Math.sin(t * 6)})`; g.fillStyle = `rgba(${M.rgb},.1)`; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y - MOUNT_SIZE * 0.42, MOUNT_SIZE * 0.6, MOUNT_SIZE * 0.55, 0, 0, Math.PI * 2); g.fill(); g.stroke(); g.restore(); }
    }
    return { x: x + sg * (a.x - 156) * m, y: y + (a.y + 6 - foot) * m };
  };
  /** 탄 사람 — hip(평소 그림에서 엉덩이 점)을 seat 로 옮긴다. body 는 허리 위 + 앞다리만, behind · front(손에 든 무기)는 자르지 않는다. u = 몸 키 / 말가이 몸 키 */
  //   2026-12-18(사용자: "하반신 다리부분 너무어색해" · 첨부 = 안장에 걸터앉은 그림): 허리 아래를 지우고 앉은 다리를 그린다 — 넓적다리는 앞으로 뉘고,
  //   정강이는 옆구리로 늘어뜨리고, 신발코는 앞으로. 색은 그 캐릭터 칸의 바지 · 신발 · 외곽선(riderCell). 뒤쪽 다리는 탈것 몸에 가린다.
  //   h = 몸 키(px, RIDE_F 전), swing = 정강이 흔들림(라디안, 달리면 걸음 따라)
  const riderAt = (seat: { x: number; y: number }, side: "left" | "right", hip: { x: number; y: number }, h: number, R: RiderCell, swing: number, body: () => void, behind?: () => void, front?: () => void) => {
    const sg = side === "left" ? -1 : 1, B = 200;
    const xf = () => { g.translate(seat.x, seat.y); g.scale(RIDE_F, RIDE_F); g.translate(-hip.x, -hip.y); };
    if (behind) { g.save(); xf(); behind(); g.restore(); }
    g.save(); xf(); g.beginPath(); g.rect(hip.x - B, hip.y - B, 2 * B, B + h * 0.03); g.clip(); body(); g.restore();
    g.save(); xf(); g.translate(hip.x, hip.y); g.scale(sg, 1);
    const kx = h * 0.16, ky = h * 0.05, sl = h * 0.15, an = 0.2 + swing, ax = kx - Math.sin(an) * sl, ay = ky + Math.cos(an) * sl;
    const tw = h * 0.1, sw = h * 0.078, ol = 2;
    const seg = (pts: number[][], w: number, rgb: string) => { g.strokeStyle = `rgb(${rgb})`; g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
    const thigh = [[-h * 0.03, -h * 0.01], [kx, ky]], shin = [[kx, ky], [ax, ay]];
    const boot = (grow: number, rgb: string) => { g.fillStyle = `rgb(${rgb})`; g.beginPath(); g.roundRect(ax - h * 0.045 - grow, ay - h * 0.035 - grow, h * 0.13 + grow * 2, h * 0.06 + grow * 2, h * 0.025); g.fill(); };
    g.lineCap = "round"; g.lineJoin = "round";
    seg(thigh, tw + ol, R.ink); seg(shin, sw + ol, R.ink); boot(ol / 2, R.ink);
    seg(thigh, tw, R.pants); seg(shin, sw, R.pants);
    // 넓적다리 윗면 밝은 줄 — 둥근 다리로 보이게
    const [pr, pg, pb] = R.pants.split(",").map(Number);
    seg([[0, -h * 0.03], [kx * 0.9, ky - h * 0.035]], h * 0.022, `${Math.min(255, pr + 38)},${Math.min(255, pg + 34)},${Math.min(255, pb + 30)}`);
    boot(0, R.boot);
    g.restore();
    if (front) { g.save(); xf(); front(); g.restore(); }
  };
  // 창 · 활 · 지팡이도 검과 같은 4×4 말가이 시트(nb-hunter-sheet.mjs). 말은 검 시트만 있다
  const wkind = P.weaponKind ?? "sword";
  // 다른 캐릭터도 같은 4×4 시트(ui/heroes/<캐릭터>-<무기>.png). 없는 무기 조합이면 그 캐릭터 고정 무기 시트(heroSheetFor)
  const combatUrl = heroSheetFor(P.heroKey, wkind);
  // 무기를 바꿔 든 첫 프레임에 빈 칸이 없게 네 시트를 미리 받는다 — 무기가 정해진 캐릭터(weapons.ts CHARACTER_WEAPON)는 바꿔 들 일이 없으니 받지 않는다.
  //   2026-12-31 기본 주인공이 칼로 정해진 뒤에도 창 · 활 · 지팡이 시트 952KB 를 첫 접속마다 받고 있었다
  if (P.heroKey === "default" && !characterWeapon("default")) for (const u of [combatSheetUrl, spearSheetUrl, bowSheetUrl, staffSheetUrl]) generatedImage(u);
  const combatHero = combatUrl ? generatedImage(combatUrl) : null;
  // 받는 중이면 옛 그림(khan-base · chars3 · world.json 주인공)을 그리지 않는다(2026-12-28 — 느린 망에서 5~14초 옛 그림이 보였다). 받다 실패했을 때만 옛 그림으로
  const heroWaiting = !!combatUrl && !combatHero && !generatedFailed(combatUrl);
  const mongolHero = P.heroKey === "default" && !combatHero && !heroWaiting ? mongolImage("hero/khan-base/sprite-sheet-alpha.png") : null;
  const cellFit = (combatUrl && FIT_BY_URL.get(combatUrl)) || {};
  // 검 + 밤색 말 시트는 기본 주인공 그림이다
  const horseHero = combatHero && P.heroKey === "default" && wkind === "sword" && P.activeMount === "horse" ? generatedImage(horseSheetUrl) : null;
  cv.dataset.mongolHero = mongolHero ? "loaded" : P.heroKey === "default" ? "loading" : "other-character";
  const ridingMalgai = !!combatHero && !horseHero && !!mountIm;
  if (mongolHero || combatHero) ents.push({
    // 말가이 시트는 칸 아래 29/312(96px 에서 9px)가 비어 발이 Hh.y 보다 9px 위에 선다 — 그 발끝으로 줄 세운다. 예전엔 Hh.y 라 바로 옆 · 조금 아래 선 몬스터가 주인공 뒤로 숨었다
    y: (combatHero && !horseHero && !ridingMalgai ? Hh.y - 9 : Hh.y) + 0.5, hero: true,
    shadow: () => (horseHero || ridingMalgai ? mountShadow(g, Hh.x, Hh.y, rideScale) : pixShadow(g, Hh.x, Hh.y - (combatHero ? 9 : 0), 1)),
    draw: () => {
      const atkK = (t - Hh.atkT) / (Hh.atkDur ?? ATK_DUR), atk = atkK >= 0 && atkK < 1;
      const dir = atk ? Hh.atkDir : heroSpin() ?? Hh.dir;
      const mounted = !!horseHero;
      // 검 장착 시 대기(idle) 포함 전 방향에서 동일한 말가이 시트를 유지 — 위/아래를 볼 때 다른 크기 시트로 튀던 문제 방지
      const useNew = mounted || !!combatHero;
      // 변신한 동안은 그 캐릭터 변신 색으로 다시 칠한 시트(awakenSheet). 게이지가 거의 차면 미리 구워 켜는 순간 멈칫하지 않게 한다
      const base = mounted ? horseHero : combatHero, awkOn = awakened(S) && S.awkForm === "khan";
      if (base && !awkOn && S.awk >= 0.9 && S.mount !== "wolf") awakenSheet(base, P.heroKey);
      const im = base && awkOn ? awakenSheet(base, P.heroKey) ?? base : base;
      if (useNew && im) {
        const mo = heroMotion(), casting = mo.cast >= 0 && !atk;
        // 탄 채로는 옆모습만 — 공격 · 시전은 옆 공격 줄, 나머지는 대기 줄(달리는 다리 칸은 안장 위에서 어색하다)
        const riding = ridingMalgai, side = sideOf(dir);
        if (riding) rideSide = side;
        // 시전 = 공격 줄. 베기 · 던지기 · 돌진은 들기(1) → 치기(2) → 거두기(3)로 넘기고, 나머지는 칼을 들어 올린 칸(1)에 멈춘다
        //   (2026-12-18, 사용자: "대시나 공격 스킬 이펙트가 부자연스럽지 않게" — 돌진 내내 칼을 머리 위로 든 채 미끄러졌다)
        const row = mounted ? (atk || casting ? 1 : 0) : riding ? (atk || casting ? 2 : 0) : atk ? (dir === "down" ? 3 : 2) : casting ? 2 : Hh.moving ? 1 : 0;
        const col = atk ? atkCol4(atkK) : casting ? castCol(mo.cast) : riding ? Math.floor(t * 5) % 4 : Hh.moving ? Math.floor(Hh.ph) % 4 : mounted ? 0 : Math.floor(t * 5) % 4;
        const sw = base!.naturalWidth / 4, sh = base!.naturalHeight / (mounted ? 2 : 4);
        // 2026-12-23 준카소 리소스 피드백: 영웅 스프라이트 ~25% 확대(96→118 / 116→136) + 밝은 외곽 빛으로 몬스터 무리 속 1초 식별
        // 2026-12-31 말가이 기마 탑다운 도트 시트(224×112, 56×56 셀, 발밑 접지 y=52/56) 기준으로 크기·체력바·발끝 지면 위치 정합
        const size = mounted ? Math.round(134 * rideScale) : 118;
        heroTall = mounted ? Math.round(size * 0.8) : riding ? 124 * rideScale : size * 0.9;
        const [fx, fy, fs = 1] = (!mounted && cellFit[`${row}.${col}`]) || [0, 0], dw = size / fs, dx0 = -size / 2 - (fx * dw) / sw, dy0 = -size - (fy * dw) / sh + (mounted ? (size * 4) / 56 : 0);
        const one1 = (x: number, y: number, d: Dir, m = mo) => heroXf(x, y, m, () => { g.save(); g.imageSmoothingEnabled = false; g.translate(Math.round(x), Math.round(y)); if (faceL(d)) g.scale(-1, 1); const rim = inTint || mounted ? null : rimSheet(im as HTMLImageElement | HTMLCanvasElement); if (rim) for (const [ox, oy] of RIM_OFF) g.drawImage(rim, col * sw, row * sh, sw, sh, dx0 + ox, dy0 + oy, dw, dw); g.shadowColor = "rgba(255, 245, 200, 0.85)"; g.shadowBlur = mounted ? 0 : 3; g.drawImage(im, col * sw, row * sh, sw, sh, dx0, dy0, dw, dw); g.restore(); });
        if (riding) {
          // 탄 채로는 옆을 보는 칸 — 공격 · 시전은 옆 공격 줄(2), 나머지는 달리기 줄(1)의 한 칸(몸을 앞으로 숙이고 무기를 든 칸). 예전엔 정면 대기 줄(0)이라
          //   탈것은 옆을 보는데 탄 사람만 화면을 봤다. 허리 줄 · 다리 줄기는 칸마다 잰다(riderCell) — 캐릭터마다 키 · 칸 안 자리가 달라 말가이 값 하나로는 떠 보였다
          const rr = atk || casting ? row : 1, rc = atk || casting ? col : RIDE_COL;
          const [rfx, rfy, rfs = 1] = cellFit[`${rr}.${rc}`] || [0, 0], rdw = size / rfs, rdx = -size / 2 - (rfx * rdw) / sw, rdy = -size - (rfy * rdw) / sh;
          // 다리 색은 늘 달리기 칸에서(공격 칸은 치맛자락 · 칼빛이 아래로 내려와 색이 튄다), 허리 · 몸 키는 그리는 칸에서
          const Rc = riderCell(base as HTMLImageElement, RIDE_COL * sw, sh, sw, sh), Rg = rr === 1 ? Rc : riderCell(base as HTMLImageElement, rc * sw, rr * sh, sw, sh);
          const R = Rg === Rc ? Rc : { ...Rg, pants: Rc.pants, boot: Rc.boot, ink: Rc.ink }, bodyH = ((R.bottom - R.top) * rdw) / sh;
          const hipOf = (x: number, y: number, s: "left" | "right") => ({ x: x + (s === "left" ? -1 : 1) * (rdx + (R.legX * rdw) / sw), y: y + rdy + ((R.bottom - (R.bottom - R.top) * RIDE_HIP) * rdw) / sh });
          // 정강이 흔들림 — 달리면 걸음(Hh.ph 4칸 한 바퀴) 따라 앞뒤로, 서 있으면 숨 쉬듯 조금
          const swing = atk || casting ? -0.05 : Hh.moving ? 0.2 * Math.sin((Hh.ph * Math.PI) / 2) : 0.04 * Math.sin(t * 2.4);
          const sm = still(mo);
          const oneR = (x: number, y: number, d: Dir) => heroXf(x, y, sm, () => { g.save(); g.translate(x, y); if (faceL(d)) g.scale(-1, 1); g.drawImage(im, rc * sw, rr * sh, sw, sh, rdx, rdy, rdw, rdw); g.restore(); });
          const rideAt = (x: number, y: number, s: "left" | "right", mountToo = true) => rideGroup(x, y, mo, () => {
            riderAt(mountAt(x, y, s, mountToo), s, hipOf(x, y, s), bodyH, R, swing, () => oneR(x, y, s));
          });
          ghosts((p) => rideAt(p.x, p.y, sideOf(p.dir)));
          rideAt(Hh.x, Hh.y, side);
          heroGlow(mo, () => rideAt(Hh.x, Hh.y, side, false));
          return;
        }
        ghosts((p) => one1(p.x, p.y, p.dir));
        const body = () => one1(Hh.x + mo.dx, Hh.y + mo.dy, dir);
        body(); heroGlow(mo, body);
        return;
      }
      const mo = heroMotion(), casting = mo.cast >= 0 && !atk;
      // 지팡이 평타 · 모든 시전 = 4줄(skill, 두 손 들어 올리기) — 예전엔 지팡이도 칼 휘두르는 2줄이었다
      const row = atk ? (P.weaponKind === "bow" ? 3 : P.weaponKind === "staff" ? 4 : 2) : casting ? 4 : Hh.moving ? 1 : 0;
      // 2줄 3칸은 금 갑옷(다른 차림) — 공격 끝에 옷이 바뀌어 보이니 2칸에서 멈춘다(2026-12-14)
      // 4줄 1칸도 금 갑옷(다른 차림)이라 건너뛴다 — 0 · 3칸 = 손에 마력 불꽃, 2칸 = 지팡이를 든 칸
      const SKILL_COLS = [0, 2, 3, 3];
      const col = row === 4 ? SKILL_COLS[Math.min(3, Math.floor((atk ? atkK : mo.cast) * 4))] : atk ? Math.min(row === 2 ? 2 : 3, atkCol4(atkK)) : Hh.moving ? (dir === "up" ? 2 : dir === "down" ? 0 : 1) : Math.floor(t * 5) % 4;
      if (!mongolHero) return;
      heroTall = 68;
      const body = () => { g.save(); g.translate(Hh.x + mo.dx, Hh.y + mo.dy); if (faceL(dir)) g.scale(-1, 1); g.drawImage(mongolHero, col * 64, row * 64, 64, 64, -36, -72, 72, 72); g.restore(); };
      body(); heroGlow(mo, body);
    },
  });
  const c3e = mongolHero || combatHero || heroWaiting ? undefined : c3?.[P.heroKey], c3Im = c3e ? tdImage(c3e.file) : null;
  if (c3e && c3Im) ents.push({
    y: Hh.y + 0.5, hero: true,
    shadow: () => (mountIm ? mountShadow(g, Hh.x, Hh.y, rideScale) : pixShadow(g, Hh.x, Hh.y, 1.15)),
    draw: () => {
      const R3 = c3e.rows, D3 = c3e.d, atkK = (t - Hh.atkT) / (Hh.atkDur ?? ATK_DUR), atk = atkK >= 0 && atkK < 1;
      // 탄 채로는 옆모습만(위 · 아래로 가도 마지막으로 본 옆쪽)
      const riding = !!mountIm, dir: Dir = riding ? sideOf(atk ? Hh.atkDir : Hh.dir) : atk ? Hh.atkDir : heroSpin() ?? Hh.dir;
      if (riding) rideSide = dir === "left" ? "left" : "right";
      // 공격 0.2초 = 공격 줄 세 칸(들기 → 내려치기 → 거두기) · 맞으면 맞음 줄 · 서 있으면 대기 두 칸을 번갈아
      const mo = heroMotion(), casting = mo.cast >= 0 && !atk;
      // 시전 = 공격 줄 첫 칸(무기를 들어 올린 칸)에 멈춰 떠오르며 빛난다
      // 공격 줄 셋 = 들기 · 치기(치는 칸) · 거두기. 탄 채로 달릴 땐 걷기 줄 대신 대기 줄(안장 위에서 다리가 걷지 않게)
      const row = atk ? R3.attack[0] + (R3.attack[1] >= 3 ? (atkK < KI ? 0 : atkK < 0.62 ? 1 : 2) : Math.min(R3.attack[1] - 1, Math.floor(atkK * R3.attack[1])))
        : casting ? R3.attack[0]
        : t - Hh.hurtT < 0.2 ? R3.hurt[0]
        : Hh.moving && !riding ? R3.walk[0] + (Math.floor(Hh.ph) % R3.walk[1]) : R3.idle[0] + (Math.floor(t * 2.2) % R3.idle[1]);
      const sheet = dressedHero(c3Im, c3e, P.heroKey, P.gear ?? {}, c3e.zones);
      const hp = c3e.hand[dir]?.[row] ?? [c3e.cw / 2, c3e.ch * 0.8];
      const foot = c3e.zones.boots[1];
      const bx = Hh.x + mo.dx, by = Hh.y + mo.dy;
      const hx = bx - (c3e.cw * D3) / 2 + hp[0] * D3, hy = by - foot * D3 + hp[1] * D3;
      const wk = P.weaponKind ?? "sword", own = c3e.weapons?.[wk], wd = own ? D3 : DOT;
      heroTall = riding ? 120 * rideScale : (foot - c3e.zones.head[0]) * D3 + 4;
      if (riding) {
        // 엉덩이 = 허리띠 바로 아래(발 줄 위 15칸) · 손에 든 무기는 자르지 않는다
        const side = dir === "left" ? "left" : "right", u = ((foot - c3e.zones.head[0]) * D3) / 62;
        const sm = still(mo);
        const rideAt = (x: number, y: number, paint = true) => rideGroup(x, y, mo, () => {
          const ox = x, oy = y;
          const wx = ox - (c3e.cw * D3) / 2 + hp[0] * D3, wy = oy - foot * D3 + hp[1] * D3;
          const weapon = (behind: boolean) => () => heroXf(ox, oy, sm, () => { if (WI && !!HAND[side].behind === behind) drawWeapon(g, WI, wk, wx, wy, side, atk ? atkK : -1, own, wd); });
          riderAt(mountAt(x, y, side, paint), side, { x, y: y - 15 * D3 }, u * 62, RIDER_C3, Hh.moving ? 0.2 * Math.sin((Hh.ph * Math.PI) / 2) : 0,
            () => heroXf(ox, oy, sm, () => drawCell(g, sheet, { ...c3e, foot }, DIR_INDEX[side], row, ox, oy, D3, false)), weapon(true), weapon(false));
        });
        ghosts((p) => rideAt(p.x, p.y));
        rideAt(Hh.x, Hh.y);
        heroGlow(mo, () => rideAt(Hh.x, Hh.y, false));
        return;
      }
      ghosts((p) => drawCell(g, sheet, { ...c3e, foot }, DIR_INDEX[p.dir], row, p.x, p.y, D3, false));
      const body = () => heroXf(bx, by, mo, () => drawCell(g, sheet, { ...c3e, foot }, DIR_INDEX[dir], row, bx, by, D3, false));
      heroXf(bx, by, mo, () => { if (WI && HAND[dir].behind) drawWeapon(g, WI, wk, hx, hy, dir, atk ? atkK : -1, own, wd); });
      body();
      heroXf(bx, by, mo, () => { if (WI && !HAND[dir].behind) drawWeapon(g, WI, wk, hx, hy, dir, atk ? atkK : -1, own, wd); });
      heroGlow(mo, body);
    },
  });
  const heroE = mongolHero || combatHero || heroWaiting || (c3e && c3Im) ? undefined : idx.heroes[P.heroKey] ?? idx.heroes.default;
  // 어느 그림으로 그렸나(검사용) — nb = 나노바나나 캐릭터 시트, chars3 · old = 옛 작은 도트(2026-12-28 캐릭터 바꾼 직후 옛 도트로 떨어진 버그)
  cv.dataset.heroArt = combatHero ? "nb" : heroWaiting ? "waiting" : mongolHero ? "khan-base" : c3e && c3Im ? "chars3" : "old";
  const heroIm = heroE ? tdImage(heroE.file) : null;
  // 그림을 받는 동안(느린 망에서 4초쯤) 빈칸이 되지 않게 — 발 그림자와 흐린 자리 표시만. 옛 도트는 그리지 않는다
  if (heroWaiting) ents.push({
    y: Hh.y + 0.5, hero: true,
    shadow: () => pixShadow(g, Hh.x, Hh.y, 1),
    draw: () => {
      g.save();
      g.globalAlpha = 0.35 + 0.15 * Math.sin(t * 5);
      g.fillStyle = "#2a1a08";
      g.beginPath(); g.ellipse(Hh.x, Hh.y - 14, 9, 13, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(Hh.x, Hh.y - 32, 7, 0, Math.PI * 2); g.fill();
      g.restore();
    },
  });
  if (heroE) ents.push({
    y: Hh.y + 0.5, hero: true,
    shadow: () => pixShadow(g, Hh.x, Hh.y, 1),
    draw: () => {
      if (!heroIm) return;
      heroTall = 54;
      const sheet = dressedHero(heroIm, heroE, P.heroKey, P.gear ?? {});
      const atkK = (t - Hh.atkT) / (Hh.atkDur ?? ATK_DUR), atk = atkK >= 0 && atkK < 1, dir = atk ? Hh.atkDir : Hh.dir;
      const wk = P.weaponKind ?? "sword";
      if (WI && HAND[dir].behind) drawWeapon(g, WI, wk, Hh.x + HAND[dir].x, Hh.y + HAND[dir].y, dir, atk ? atkK : -1);
      drawCell(g, sheet, heroE, DIR_INDEX[dir], atk ? 4 : Hh.moving ? Math.floor(Hh.ph) % 4 : 0, Hh.x, Hh.y, DOT, false);
      if (WI && !HAND[dir].behind) drawWeapon(g, WI, wk, Hh.x + HAND[dir].x, Hh.y + HAND[dir].y, dir, atk ? atkK : -1);
      if (t - Hh.hurtT < 0.12) { g.save(); g.globalCompositeOperation = "lighter"; g.globalAlpha = 0.5; drawCell(g, sheet, heroE, DIR_INDEX[Hh.dir], 0, Hh.x, Hh.y, DOT, false); g.restore(); }
    },
  });
  // 동료(2026-12-15 되살림) — 옆 보기 · 초상과 같은 초원 전사 시트(allies/<이름>.webp, 8 × 4 칸 168 × 128: 대기 6 · 걷기 6 · 공격 8 · 맞음 4, 오른쪽 보기)를 좌우로 뒤집어 쓴다
  for (const a of S.allies) {
    const im = tdImage(`allies/${a.key}.webp`);
    if (!im || !inView(a.x, a.y)) continue;
    ents.push({
      y: a.y,
      shadow: () => pixShadow(g, a.x, a.y, 0.9),
      draw: () => {
        const at = t - a.atkT, atk = at >= 0 && at < ALLY_ATK_DUR, ht = (t - a.hurtT) / 0.3, hurt = !atk && ht >= 0 && ht < 1;
        // 공격 8칸 — 치는 순간(근접 숫자 0.11초)에 넷째 칸이 오게 앞 세 칸을 빠르게
        const row = atk ? 2 : hurt ? 3 : a.moving ? 1 : 0;
        const col = atk ? (at < ALLY_ATK_IMPACT ? Math.floor((at / ALLY_ATK_IMPACT) * 3) : Math.min(7, 3 + Math.floor(((at - ALLY_ATK_IMPACT) / (ALLY_ATK_DUR - ALLY_ATK_IMPACT)) * 5))) : hurt ? Math.floor(ht * 4) : a.moving ? Math.floor(a.ph) % 6 : Math.floor(t * 5 + a.slot * 2.3) % 6;
        const cx = row === 2 ? 67 : 84;
        g.save(); g.translate(Math.round(a.x), Math.round(a.y)); if (a.face === "left") g.scale(-1, 1);
        if (a.joinT !== undefined) g.globalAlpha = Math.min(1, 0.35 + (t - a.joinT) * 2);
        g.drawImage(im, col * 168, row * 128, 168, 128, -cx * ALLY_K, -122 * ALLY_K, 168 * ALLY_K, 128 * ALLY_K);
        g.restore();
      },
    });
  }
  // 펫(2026-12-18, 설계 메모 "펫 기능 추가") — 그 몬스터의 사냥터 공격 4칸 띠(나노바나나 3)만 쓴다. 걷기 칸(나노바나나 2)은 쓰지 않는다.
  //   3칸(거두기)이 선 자세라 서 있을 땐 3, 걸을 땐 3 · 0 을 번갈아 통통 뛰고, 뛰어들 땐 0 웅크림 → 1 날기 → 2 닿음(불꽃) → 3. 몬스터보다 작게(아기)
  const Pt = S.pet, pe = Pt && idx ? idx.monsters[Pt.key] : undefined;
  if (Pt && pe?.atk && pe.acw && pe.ach && inView(Pt.x, Pt.y)) {
    const im = tdImage(pe.atk), D = dotsFor(pe, false) * PET_K, e2 = { ...pe, cw: pe.acw, ch: pe.ach };
    ents.push({
      y: Pt.y + 2 * D,
      shadow: () => pixShadow(g, Pt.x, Pt.y, (pe.cw * D) / 54),
      draw: () => {
        if (!im) return;
        const k = t - Pt.atkT, hop = !!Pt.hop && k >= 0;
        const col = hop ? (k < PET_HIT * 0.3 ? 0 : k < PET_HIT ? 1 : k < PET_HIT + 0.1 ? 2 : 3) : Pt.moving ? (Math.floor(Pt.ph) % 2 ? 0 : 3) : 3;
        let oy = 0, sx = 1, sy = 1;
        if (hop && k < PET_HIT) oy -= Math.sin(Math.PI * Math.min(1, k / PET_HIT)) * 16;
        else if (Pt.moving) oy -= Math.abs(Math.sin(Pt.ph * Math.PI)) * 3;
        else { const b = Math.sin(t * 3.4); sx += b * 0.03; sy -= b * 0.045; }
        g.save(); g.translate(Pt.x, Pt.y + oy); g.scale(sx, sy); g.translate(-Pt.x, -Pt.y);
        drawCell(g, im, e2, col, 0, Pt.x, Pt.y, D, Pt.face === "right");   // 원화가 왼쪽을 본다
        g.restore();
      },
    });
  }
  ents.sort((p, q) => p.y - q.y);
  for (const e of ents) e.shadow?.();
  if (P.hardMode) {
    for (const m of S.mons) {
      if (m.dead !== null || !inView(m.x, m.y)) continue;
      g.save();
      g.fillStyle = m.boss ? "rgba(220,38,68,0.34)" : "rgba(185,28,58,0.24)";
      g.beginPath(); g.ellipse(m.x, m.y - 2, m.boss ? 42 : 24, m.boss ? 16 : 9, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = "rgba(248,113,113,0.55)"; g.lineWidth = 1.6; g.stroke();
      g.restore();
    }
  }
  // 발밑 고리 = 내 주인공 표시 + 집중 게이지(2026-12-15, 플레이 소감: "몸이 가려져 뭘 조종하는지 안 보인다" · "게이지는 좌상단 배지가 아니라 발밑 링으로")
  //   옅은 점선 바탕 위에 집중만큼 금빛 호 — 초원 질주 중엔 고리 전체가 주황으로 맥박 친다
  {
    const fx0 = Math.round(Hh.x), fy0 = Math.round(Hh.y - 1);
    g.save(); g.fillStyle = "rgba(150,235,255,.2)"; g.beginPath(); g.ellipse(fx0, fy0, 24, 9, 0, 0, Math.PI * 2); g.fill();
    g.restore();
  }
  // 구르는 동안(무적) 주인공이 깜빡인다
  const iframe = invulnerable(S);
  // 아이템 효과(2026-12-18) — 거대화는 발을 기준으로 GIANT_SCALE 배 · 주황 빛, 변신은 푸른 늑대 빛. 끝나기 1.5초 전부터 깜빡여 곧 풀림을 알린다
  const giant = t < (Hh.giantUntil ?? 0), wolf = t < (Hh.wolfUntil ?? 0);
  const ending = (u?: number) => u != null && u - t < 1.5 && Math.floor(t * 10) % 2 === 0;
  // 각성(2026-12-18) — 발 기준 AWAKEN_LOOK 배(형태 색은 heroGlow). 끝나기 1.5초 전부터 깜빡여 곧 풀림을 알린다
  const awk = awakened(S);
  for (const e of ents) {
    if (!e.hero || (!iframe && !giant && !wolf && !awk)) { e.draw(); continue; }
    g.save();
    if (iframe) g.globalAlpha = 0.45 + 0.35 * Math.abs(Math.sin(S.wall * 40));
    const sc = giant && !ending(Hh.giantUntil) ? GIANT_SCALE : awk && !ending(S.awkUntil) ? AWAKEN_LOOK : 1;
    if (sc !== 1) { g.translate(Hh.x, Hh.y); g.scale(sc, sc); g.translate(-Hh.x, -Hh.y); }
    // 각성은 캔버스 filter(drop-shadow)를 쓰지 않는다 — 12초 내내 걸면 자동 브라우저에서 23 → 4fps 로 떨어졌다. 빛은 heroGlow 의 형태 색 실루엣 · 뒤 오라가 맡는다
    if (awk) { /* 크기만 — 아이템 빛 테두리도 각성 동안은 쉰다 */ }
    else if (wolf && !ending(Hh.wolfUntil)) g.filter = "drop-shadow(0 0 4px rgba(90,170,255,1)) drop-shadow(0 0 10px rgba(60,120,255,.8))";
    else if (giant) g.filter = "drop-shadow(0 0 6px rgba(255,160,60,.95))";
    e.draw(); g.restore();
  }
  // 무리 뒤에 묻힌 주인공(2026-12-15 리포트 13번) — 앞(아래)에 선 몬스터 그림이 주인공 몸을 덮으면 주인공을 옅게 한 번 더 그려 실루엣이 비치게
  {
    const he = ents.find((e) => e.hero);
    const hidden = he && (S.mons.some((m) => m.dead === null && m.y > Hh.y - 10 && m.y - (m.top ?? 56) < Hh.y - 24 && Math.abs(m.x - Hh.x) < (m.rad ?? 20) + 14) || S.allies.some((a) => a.y > Hh.y + 2 && a.y - 64 < Hh.y - 24 && Math.abs(a.x - Hh.x) < 26));
    if (he && hidden) { g.save(); g.globalAlpha = 0.42; he.draw(); g.restore(); }
  }
  // 주인공 표시는 몸들 위에(2026-12-18 리뷰: "몬스터 무리에 묻혀 망토 일부만 보이고, 이름표는 몬스터에 붙어 주인공 위치를 오인") —
  //   발밑 점선 고리를 어두운 테두리와 함께 맨 위에 다시 긋는다("나" 표는 아래, 체력 막대 다음)
  {
    const fx0 = Math.round(Hh.x), fy0 = Math.round(Hh.y - 1);
    g.save();
    g.beginPath(); g.ellipse(fx0, fy0, 24, 9, 0, 0, Math.PI * 2);
    // 2026-12-22 준카소 리소스 피드백("영웅이 몬스터 사이에 묻혀 찾기 어렵다") — 다음 칠 몬스터 고리(금빛 점선)와 같은 모양이라 둘이 헷갈렸다.
    //   주인공은 밝은 하늘색 실선 + 어두운 테로 따로 읽히게 한다(캔버스 filter 는 쓰지 않는다 — 각성 주석 참고)
    g.strokeStyle = "rgba(20,12,6,.7)"; g.lineWidth = 5; g.stroke();
    g.strokeStyle = "rgba(170,240,255,.95)"; g.lineWidth = 2.5; g.stroke();
    g.restore();
  }
  // 집중 호는 몸들 위에 — 앞에 선 무리에 가려지지 않게
  if (rushing(S) || S.focus > 0.01) {
    const rush = rushing(S);
    g.save(); g.strokeStyle = rush ? `rgba(255,140,50,${0.75 + 0.25 * Math.sin(t * 18)})` : "#ffe14d"; g.lineWidth = rush ? 4 : 3;
    g.beginPath(); g.ellipse(Math.round(Hh.x), Math.round(Hh.y - 1), 24, 9, 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (rush ? 1 : S.focus)); g.stroke(); g.restore();
  }
  // 도트 이펙트 · 탄(덮어 그림)
  if (WI) {
    const A = HX?.fxa;   // 나노바나나 시안 검기 · 폭발 · 장막 · 마법구가 같은 이름을 덮는다(nb-hunter.mjs)
    for (const f of S.fx) if (!f.under && f.kind === "px" && t >= f.t0) drawPx(g, WI, f.f, f.x, f.y, f.w, (t - f.t0) / f.dur, f.rot, f.flip, A);
    for (const p of S.projs) {
      if (p.img === "arrow" || p.img === "orb") continue;
      const e = A?.[p.img] ?? WI.fx[p.img]; if (!e) continue;
      const ang = Math.atan2(p.ty - p.y, p.tx - p.x);
      // 옆으로 긴 그림(화살 · 쿠나이)은 오른쪽을 보고, 나머지(불덩이)는 위를 본다(-y). 구슬은 돌려도 같다
      //   (2026-12-18) 전엔 모두 위를 본다고 보고 90° 더 돌려, 화살 · 쿠나이가 나는 쪽과 직각으로 옆으로 날았다
      drawPx(g, WI, p.img, p.x, p.y, p.w, e.n > 1 ? ((t - p.t0) * 8) % 1 : 0, e.cw > e.ch * 1.5 ? ang : ang + Math.PI / 2, false, A);
    }
    // 공격 예고 표 — 덤빌 몸 머리 오른쪽 위에 깜빡이는 경고(나노바나나 3 warn-mark). 머리 위 바로는 이름표 자리라 옆으로 비킨다
    if (sk && P.warn === "prepare") drawPx(g, WI, "warn-mark", sk.x + 24, sk.y - (sk.top ?? 56) + 6, 30, (t * 2.4) % 1, 0, false, A);
  }
  // 빛 띠 · 알갱이 · 번개(더해 그림)
  g.save();
  g.globalCompositeOperation = "lighter";
  for (const f of S.fx) if (f.kind === "glow" && t >= f.t0) drawGlow(g, f.f, f.x, f.y, f.w, (t - f.t0) / f.dur);
  for (const p of S.parts) {
    const k = (t - p.t0) / p.life, a = p.twinkle ? (0.5 + 0.5 * Math.sin((t - p.t0) * 40)) * (1 - k) : 1 - k;
    g.fillStyle = `rgba(${p.rgb},${Math.max(0, a)})`; g.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
  }
  for (const zp of S.zaps) {
    const k = (t - zp.t0) / 0.24;
    g.lineJoin = "round";
    for (const [lw, col] of [[zp.w * 4, `rgba(${zp.rgb},${0.35 * (1 - k)})`], [zp.w, `rgba(255,255,255,${1 - k})`]] as const) {
      g.strokeStyle = col; g.lineWidth = lw; g.beginPath();
      zp.pts.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.stroke();
    }
  }
  if (P.warn === "attack" && sk) {
    g.strokeStyle = `rgba(255,80,80,${0.5 + 0.3 * Math.sin(t * 30)})`; g.lineWidth = 3;
    g.beginPath(); g.ellipse(Hh.x, Hh.y - 20, 34, 40, 0, 0, Math.PI * 2); g.stroke();
  }
  g.restore();
  // 캐릭터별 원거리 탄(화살 · 마법 구체) 색조 팔레트
  const projTone = (() => {
    const TABLE: Record<string, [string, string, string]> = {
      ember: ["255, 130, 60", "#ffedd5", "#fb923c"],
      frost: ["103, 232, 249", "#ecfeff", "#38bdf8"],
      dawn: ["253, 224, 71", "#fefce8", "#f59e0b"],
      obsidian: ["168, 85, 247", "#f3e8ff", "#9333ea"],
      fox: ["244, 114, 182", "#fdf2f8", "#ec4899"],
      crimson: ["248, 113, 113", "#fef2f2", "#ef4444"],
      storm: ["96, 165, 250", "#eff6ff", "#6366f1"],
      windmage: ["110, 231, 183", "#ecfdf5", "#34d399"],
      goldarrow: ["250, 204, 21", "#fefce8", "#eab308"],
      moonarcher: ["196, 181, 253", "#f5f3ff", "#8b5cf6"],
      zhugeliang: ["56, 189, 248", "#f0f9ff", "#0ea5e9"],
      skygeneral: ["251, 191, 36", "#fffbeb", "#d97706"],
      skyshaman: ["45, 212, 191", "#f0fdfa", "#14b8a6"],
    };
    const k = P.heroKey ?? "default";
    if (TABLE[k]) return TABLE[k];
    const PAL: [string, string, string][] = [
      ["125, 211, 252", "#f0f9ff", "#38bdf8"],
      ["192, 132, 252", "#faf5ff", "#a855f7"],
      ["251, 191, 36", "#fffbeb", "#f59e0b"],
      ["110, 231, 183", "#ecfdf5", "#10b981"],
      ["244, 114, 182", "#fdf2f8", "#ec4899"],
    ];
    let h = 0; for (let i = 0; i < k.length; i += 1) h = (h * 31 + k.charCodeAt(i)) | 0;
    return PAL[Math.abs(h) % PAL.length];
  })();
  // 활 화살: 실제 도트 화살 리소스(WI.fx.arrow / arrow.png) + 캐릭터별 꼬리 오라
  const A_FX = HX?.fxa;
  const arrowEntry = A_FX?.["arrow"] ?? WI?.fx["arrow"];
  const arrowImgFallback = !arrowEntry ? tdImage("skinpacks/retro/topdown/fx/arrow.png") : null;
  for (const p of S.projs) if (p.img === "arrow") {
    const ang = Math.atan2(p.ty - p.y, p.tx - p.x), len = Math.max(40, p.w * 1.2);
    g.save(); g.translate(p.x, p.y); g.rotate(ang); g.lineCap = "round";
    g.strokeStyle = `rgba(${projTone[0]}, 0.55)`; g.lineWidth = 6;
    g.beginPath(); g.moveTo(-len * 1.15, 0); g.lineTo(-len * 0.15, 0); g.stroke();
    g.strokeStyle = projTone[1]; g.lineWidth = 2.2; g.stroke();
    g.restore();
    if (WI && arrowEntry) {
      drawPx(g, WI, "arrow", p.x, p.y, len, arrowEntry.n > 1 ? ((t - p.t0) * 8) % 1 : 0, arrowEntry.cw > arrowEntry.ch * 1.5 ? ang : ang + Math.PI / 2, false, A_FX);
    } else if (arrowImgFallback) {
      g.save(); g.translate(p.x, p.y); g.rotate(ang);
      g.drawImage(arrowImgFallback, -len * 0.5, -len * 0.28, len, len * 0.56);
      g.restore();
    }
  }
  // 지팡이 원격 마법 구체: 캐릭터별 색조 구체 + 도트 orb 리소스 합성
  const orbEntry = A_FX?.["orb"] ?? WI?.fx["orb"];
  for (const p of S.projs) if (p.img === "orb") {
    const ang = Math.atan2(p.ty - p.y, p.tx - p.x), r = Math.max(10, p.w * 0.28);
    g.save(); g.translate(p.x, p.y); g.rotate(ang);
    const aura = g.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 2.0);
    aura.addColorStop(0, `rgba(${projTone[0]}, 0.9)`);
    aura.addColorStop(0.55, `rgba(${projTone[0]}, 0.4)`);
    aura.addColorStop(1, `rgba(${projTone[0]}, 0)`);
    g.fillStyle = aura; g.beginPath(); g.arc(0, 0, r * 2.0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = `rgba(${projTone[0]}, 0.65)`; g.lineWidth = r * 0.55; g.lineCap = "round";
    g.beginPath(); g.moveTo(-r * 2.1, 0); g.lineTo(-r * 0.35, 0); g.stroke();
    g.fillStyle = projTone[2]; g.strokeStyle = "#241727"; g.lineWidth = 2.4;
    g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = projTone[1]; g.beginPath(); g.arc(-r * 0.18, -r * 0.18, r * 0.48, 0, Math.PI * 2); g.fill();
    g.restore();
    if (WI && orbEntry) {
      drawPx(g, WI, "orb", p.x, p.y, p.w * 0.9, orbEntry.n > 1 ? ((t - p.t0) * 8) % 1 : 0, 0, false, A_FX);
    }
  }
  // 사방 등장 표시
  for (const mk of S.marks) {
    const k = (t - mk.t0) / 0.7; if (k < 0) continue;
    g.save(); g.globalAlpha = Math.max(0, 1 - k); g.translate(mk.x, mk.y); g.rotate([Math.PI / 2, Math.PI, -Math.PI / 2, 0][mk.side]);
    g.fillStyle = "#ff6a4d"; g.strokeStyle = OL; g.lineWidth = 2;
    g.beginPath(); g.moveTo(12, 0); g.lineTo(-7, -11); g.lineTo(-7, 11); g.closePath(); g.stroke(); g.fill(); g.restore();
  }
  // 주인공 머리 위 체력 막대(2026-12-18, 사용자: "캐릭터 위에 직업명 말고 hp바 추가") — 원정대 체력, 초록 → 노랑 → 빨강
  if (P.heroHp != null) {
    const hpK = Math.max(0, Math.min(1, P.heroHp)), bw = 44, bh = 6, bx = Math.round(Hh.x - bw / 2), by = Math.round(Hh.y - heroTall - 10);
    const hue = Math.round(120 * hpK), hurtFlash = t - Hh.hurtT < 0.2;
    g.save();
    g.fillStyle = OL; g.fillRect(bx - 2, by - 2, bw + 4, bh + 4);
    g.fillStyle = "#3a1a16"; g.fillRect(bx, by, bw, bh);
    g.fillStyle = hurtFlash ? "#ffffff" : `hsl(${hue},85%,50%)`; g.fillRect(bx, by, Math.max(hpK > 0 ? 1 : 0, Math.round(bw * hpK)), bh);
    g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(bx, by, Math.round(bw * hpK), 2);
    g.restore();
  }
  // 지금 치는 몬스터 머리 위 체력 막대(2027-01-01, 사용자: "몬스터 에너지바는 몬스터 각각 위로") — 대장은 이름표에 이미 있는 막대(.td-boss-hp)로
  //   충분해 겹치지 않게 뺀다. hpFrac 은 전부터 넘어오던 값인데 쓰는 자리가 없었다
  if (!P.boss) {
    const tgM = target(S);
    if (tgM && tgM.dead === null) {
      const hpK = Math.max(0, Math.min(1, P.hpFrac)), bw = 40, bh = 5, bx = Math.round(tgM.x - bw / 2), by = Math.round(tgM.y - (tgM.top ?? 40) - 9);
      g.save();
      g.fillStyle = OL; g.fillRect(bx - 2, by - 2, bw + 4, bh + 4);
      g.fillStyle = "#3a1a16"; g.fillRect(bx, by, bw, bh);
      g.fillStyle = "#ef4444"; g.fillRect(bx, by, Math.max(hpK > 0 ? 1 : 0, Math.round(bw * hpK)), bh);
      g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(bx, by, Math.round(bw * hpK), 1.5);
      g.restore();
    }
  }
  // "나" 표(2026-12-18 리뷰: 무리 속에서 주인공 위치를 오인) — 몸 · 효과보다 위, 발밑 고리 바로 아래.
  //   머리 위는 옆에 붙은 몬스터 이름표(DOM, 캔버스보다 위)와 같은 높이라 가려졌다
  {
    const tx = Math.round(Hh.x) - 11, ty = Math.round(Hh.y) + 10;
    g.save(); g.fillStyle = "#ffd34d"; g.strokeStyle = "#3b2415"; g.lineWidth = 2;
    g.beginPath(); g.roundRect(tx, ty, 22, 14, 4); g.fill(); g.stroke();
    g.fillStyle = "#3b2415"; g.font = `900 11px ${font}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("나", tx + 11, ty + 7.5);
    g.restore();
  }
  // 다음에 칠 대상 표 — 몸 위에 그려 가려지지 않게 머리 바로 위에
  if (pin) {
    const hx = pin.x, hy = pin.y - (pin.top ?? 56) * 0.78 - 4 + Math.sin(t * 6) * 3;   // 칸 높이(top)엔 머리 위 빈칸이 있어 0.78
    g.save(); g.lineJoin = "round"; g.fillStyle = pinCol; g.strokeStyle = "#3b2415"; g.lineWidth = 3;
    g.beginPath(); g.moveTo(hx - 10, hy - 13); g.lineTo(hx + 10, hy - 13); g.lineTo(hx, hy); g.closePath(); g.stroke(); g.fill();
    if (pinDash) { g.font = `900 11px ${font}`; g.textAlign = "center"; g.textBaseline = "bottom"; g.strokeText("돌진", hx, hy - 15); g.fillStyle = "#fff4e0"; g.fillText("돌진", hx, hy - 15); }
    g.restore();
  }
  // 펫 훈수 말풍선(2026-12-23 강화 — 네이비·골드 테두리 + 펫 훈수 꼬리표로 전투 중 한눈에 읽힘)
  //   보스전엔 상단 보스 바 바로 아래 가운데에 1.5초만 — 주인공 쪽 타격 글자와 겹쳤다(2026-12-30 봇 피드백 1번)
  const sayMs = P.boss ? 1500 : PET_SAY_MS;
  const say = P.petSay, sayK = say ? (performance.now() - say.at) / sayMs : 1;
  if (say && (S.pet || S.hero) && sayK >= 0 && sayK < 1) {
    const atTop = P.boss;
    g.save(); g.font = `900 16px ${font}`;   /* 12 → 16(+30%, 2026-12-31 봇 피드백 3번) */ g.textAlign = "center"; g.textBaseline = "middle";
    const full = `💬 ${say.text}`;
    const tw = g.measureText(full).width, bw = tw + 22, bh = 31;
    //   화면(캔버스) 좌표 = (맵 좌표 - 카메라) × zoom. v.y0 는 위 HUD 를 뺀 놀이 칸이라 쓰지 않는다 — 캔버스 위 70px(보스 바 아래)에 윗변,
    //   가로는 왼쪽 목표 칸(~155px) 오른쪽 · 오른쪽 아이콘 줄(~345px) 왼쪽 사이
    const topX = Math.max(S.cam.x + 160 / zoom + bw / 2, Math.min(S.cam.x + 340 / zoom - bw / 2, (v.x0 + v.x1) / 2));
    const px = atTop ? topX : S.pet ? S.pet.x : S.hero.x - 28, py = atTop ? S.cam.y + 70 / zoom + bh : S.pet ? S.pet.y - 44 : S.hero.y - 62;
    const bx = atTop ? Math.round(topX) : Math.round(Math.max(v.x0 + 4 + bw / 2, Math.min(v.x1 - 62 / zoom - bw / 2, px)));
    // 2026-12-28 412×915 다시 찍기: 펫이 주인공 곁에 서면 말풍선(폭 ~200)이 주인공 머리를 덮어 주인공이 또 묻혔다. 가로로 주인공 몸과 겹치면 체력 막대 위로 올린다
    const overHero = !atTop && Math.abs(bx - Hh.x) < bw / 2 + 26 && py + bh / 2 > Hh.y - heroTall - 14;
    const by = Math.round((overHero ? Hh.y - heroTall - 14 - bh / 2 - 6 : py) - bh / 2 - (sayK < 0.08 ? (0.08 - sayK) * 60 : 0));
    g.globalAlpha = sayK > 0.86 ? Math.max(0, (1 - sayK) / 0.14) : 1;
    g.fillStyle = "rgba(18, 28, 54, 0.94)"; g.strokeStyle = "#f5cb52"; g.lineWidth = 2;
    g.beginPath(); g.roundRect(bx - bw / 2, by - bh / 2, bw, bh, 8); g.fill(); g.stroke();
    const tx = Math.max(bx - bw / 2 + 8, Math.min(bx + bw / 2 - 8, px));
    g.beginPath(); g.moveTo(tx - 5, by + bh / 2 - 1); g.lineTo(tx, by + bh / 2 + 6); g.lineTo(tx + 5, by + bh / 2 - 1); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(tx - 5, by + bh / 2); g.lineTo(tx, by + bh / 2 + 6); g.lineTo(tx + 5, by + bh / 2); g.stroke();
    g.fillStyle = "#fff5d6"; g.fillText(full, bx, by + 0.5);
    g.restore();
  }
  // 피해 숫자 (2026-12-23 준카소 리소스 피드백: CRITICAL!/태그 동시 최대 2개로 상한해 3겹 겹침 방지)
  g.save(); g.textAlign = "center"; g.lineJoin = "round";
  // 피해 숫자는 기본 크기의 1.9배까지(튀는 순간 포함) — 표시만 바꾼다, 피해 값 · 시간은 그대로.
  //   2026-12-30 슬롭 피드백("숫자가 캐릭터를 가릴 만큼 큰데 처치는 느려 이펙트만 화려하다") — 2.2 → 1.9, 띠 배율 큰 한 방 1.8 → 1.5 · 치명 1.6 → 1.4 · 주인공 1.35 → 1.2
  const NUM_MAX_SCALE = 1.9;
  // 2026-12-28 다시 잰 화면: 상한을 넘긴 치명은 숫자째 사라지고, 상한 안의 둘은 같은 몬스터 위에 포개져 CRITICAL! 이 겹쳐 보였다.
  //   새것부터 보며 이미 그린 태그와 70px 안이면 태그 그림만 뺀다(숫자는 남김). 숫자 없는 tag 글자만 상한에 걸려 통째로 빠진다
  //   태그를 단 숫자는 맨 나중(맨 위)에 그리고, 그 태그 그림 자리(가로 ±50 · 위 70px)에 든 다른 숫자는 옅게(35%) — 남의 숫자가 CRITICAL! 위에 찍혀 "CR3CAL!" 로 읽혔다
  const tagAt: { x: number; y: number; n: Sim["nums"][number] }[] = [];
  for (let ni = S.nums.length - 1; ni >= 0; ni -= 1) {
    const n = S.nums[ni];
    if (!(n.tag || n.kind === "tag")) continue;
    if (tagAt.length >= 2 || tagAt.some((p) => Math.hypot(p.x - n.x, p.y - n.y) < 70)) continue;
    tagAt.push({ x: n.x, y: n.y, n });
  }
  const tagged = new Set(tagAt.map((p) => p.n));
  // 큰 숫자(치명 · 주인공 · 스킬)는 동시에 셋까지, 새것부터(2026-12-28 손맛 피드백 3: 큰 24 위로 작은 숫자가 겹쳐 안 읽혔다).
  //   태그를 단 숫자는 늘 남기고, 남은 큰 숫자 자리(가로 ±40 · 위 30 · 아래 16)에 든 작은 숫자(평타 · 동료)는 그리지 않는다
  const BIG_MAX = 3;
  const bigKept = new Set<Sim["nums"][number]>(tagAt.map((p) => p.n));
  for (let ni = S.nums.length - 1; ni >= 0 && bigKept.size < BIG_MAX; ni -= 1) {
    const n = S.nums[ni];
    if (n.kind === "c" || n.kind === "h" || n.kind === "big") bigKept.add(n);
  }
  const bigAt = [...bigKept];
  const order = [...S.nums.filter((n) => !tagged.has(n)).reverse(), ...tagAt.map((p) => p.n).reverse()];
  // 개발 탐침(2026-12-30 라이브 점검 9번) — 그린 숫자 · 글자 그림 상자와 주인공 · 몬스터 몸 상자를 화면 CSS 점으로 남긴다(window.__tdNumLogOn 일 때만)
  const numProbe = import.meta.env.DEV && (window as unknown as { __tdNumLogOn?: boolean }).__tdNumLogOn ? { T: g.getTransform(), boxes: [] as [number, number, number, number, string][] } : null;
  // 2026-12-30 라이브 점검 9번 — 숫자 · CRITICAL! · N연격이 주인공과 몬스터를 자주 가렸다(잰 값: 숫자가 주인공 몸 상자에 닿은 프레임 54~70% · 치명 글자 그림 높이 89px · 동시 최대 5개).
  //   ① 한 숫자(글자 그림 · 이름표 포함) 높이는 화면 NUM_MAX_PX 까지 ② 동시에 NUM_MAX 개까지(태그 단 것 먼저, 그다음 새것) ③ 처음 그릴 때 주인공 · 몬스터 몸에 덜 닿는 자리를 골라 두고(떨리지 않게 숫자마다 한 번),
  //   그 뒤 움직인 주인공 몸에 닿으면 그 프레임엔 머리 위로 올린다. 표시만 바꾼다 — S.nums(검사가 읽는 값) · 피해 · 시간은 그대로
  const NUM_MAX_PX = 56, NUM_MAX = S.lowFx ? 4 : 5;
  const hwB = Math.max(16, heroTall * 0.3), heroBox = [Hh.x - hwB, Hh.y - heroTall - 14, Hh.x + hwB, Hh.y];
  const monBoxes = S.mons.filter((m) => m.dead === null && inView(m.x, m.y, 0)).map((m) => { const tp = m.top ?? (m.boss ? 150 : 56); return [m.x - tp * 0.4, m.y - tp * 0.85, m.x + tp * 0.4, m.y]; });
  const ovA = (a: number[], b: number[]) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  let looseLeft = NUM_MAX - tagAt.length;
  // 연격 글자는 가장 새것 하나만(2026-12-31 라이브 재테스트 P2-7: CRITICAL · 연격 · BUFF · 골드가 겹치면 번잡) — order 는 태그 없는 것을 새것부터 돈다
  let comboShown = false;
  for (const n of order) {
    if (n.kind === "combo") { if (comboShown) continue; comboShown = true; }
    const hasTag = !!(n.tag || n.kind === "tag"), showTag = tagged.has(n);
    if (hasTag && !showTag && n.kind === "tag") continue;
    if ((n.kind === "c" || n.kind === "h" || n.kind === "big") && !bigKept.has(n)) continue;
    if ((n.kind === "n" || n.kind === "s") && bigAt.some((b) => Math.abs(b.x - n.x) < 40 && n.y - b.y > -30 && n.y - b.y < 16)) continue;
    if (!showTag) { if (looseLeft <= 0) continue; looseLeft -= 1; }   // order 는 태그 없는 숫자를 새것부터 돈다 — 새것이 남는다
    const under = !showTag && tagAt.some((p) => Math.abs(p.x - n.x) < 50 && n.y - p.y > -70 && n.y - p.y < 10);
    const k = (t - n.t0) / numLife(n);
    // 2027-01-02 라이브 피드백 "크리티컬은 색과 크기로 확실히 구분해라" — 평타 치명(kind "h"·"n")은 보통 타격과 크기가 똑같았다(스킬·big 만
    // 이미 크게 나왔다). critical tag 가 붙은 숫자는 크기만큼은 big 급으로 올린다(가진 bitmap 숫자 띠 자체는 금색 그대로 — 위 CRITICAL! 그림이 색을 구분한다)
    const isCrit = n.tag === "critical";
    // h = 주인공 자신의 한 방 — 동료 · 펫 숫자보다 크게 금빛으로(2026-12-15 "숫자 작고 짧게 뜨는 게 손맛을 제일 깎는다")
    const sz = n.kind === "big" || isCrit ? 22 : n.kind === "c" || n.kind === "h" ? 19 : n.kind === "hurt" ? 13 : n.kind === "s" ? 13 : n.kind === "tag" ? 18 : n.kind === "combo" ? (n.total === 3 ? 18 : 15) : 15;   // tag 글자 = 손맛 판정("완벽 모으기!")
    g.font = `800 ${sz}px ${font}`;
    g.globalAlpha = (k > 0.7 ? Math.max(0, (1 - k) / 0.3) : 1) * (under ? 0.35 : 1);
    // 큰 숫자 · 치명은 처음에 크게 튀었다가 줄어든다(2026-12-21, 사용자: "이펙트 차용" — 방치형 RPG 의 터지는 피해 숫자). 0.12 → 0.16초 · 튀는 폭 ×3 → ×5
    const pop0 = (n.kind === "big" || n.kind === "c" || n.kind === "h" || isCrit) && k < 0.16 ? 1 + (0.16 - k) * 5 : (n.kind === "tag" || n.kind === "combo") && k < 0.12 ? 1 + (0.12 - k) * 3 : 1;
    // 최대 크기 상한(2026-12-28 UI 리팩토링 5) — 숫자 띠 배율(큰 한 방 1.8) × 튀는 배율(1.8)이 3.2배까지 커져 주인공을 덮었다. 둘을 곱한 크기가 기본 숫자의 NUM_MAX_SCALE 배를 넘지 않게 튀는 폭만 줄인다
    const ns = n.kind === "big" || isCrit ? 1.5 : n.kind === "c" ? 1.4 : n.kind === "h" ? 1.2 : n.kind === "s" ? 0.8 : 1;
    const unit = HX && n.kind !== "hurt" && n.kind !== "tag" && n.kind !== "combo" ? ns : sz / 15;
    const pop = Math.min(pop0, Math.max(1, NUM_MAX_SCALE / unit));
    // 글자 그림(CRITICAL! 등)은 숫자보다 넓다 — 화면 끝 여백을 그 반폭(튀는 1.36배 포함)으로 잡는다. 숫자 폭(6)만 보면 맵 끝에서 "ICAL!" 로 잘렸다(2026-12-17 리뷰)
    const ta = n.tag && showTag ? HX?.type[n.tag] : undefined, ts = n.tag === "critical" ? 0.9 : n.kind === "tag" ? 0.85 : 0.75;
    // 그림 없는 판정 글자("완벽 모으기! +60%", 2026-12-30 보상 몫을 붙여 길어졌다)도 그 반폭만큼 — 한 글자 평균 0.7 · 글자 크기로 어림
    const edge = ta ? Math.ceil((ta.w * ts * 1.36) / 2) + 4 : n.kind === "tag" && n.text ? Math.ceil(n.text.length * sz * 0.35) + 4 : 6;
    // 보스 머리 위 큰 이름표 · 체력 막대와 겹치지 않도록 숫자를 그 위로 띄운다(일반 몬스터는 이름표 없음)
    const lift = tg && n.mon === tg.id ? (tg.boss ? 62 : 10) / zoom : 0;
    // 오른쪽은 아이콘 줄(.rail-*, 화면 끝 56px)이 캔버스를 덮는다 — 그 안쪽까지만
    const x0 = Math.round(Math.max(v.x0 + edge, Math.min(v.x1 - edge - 58 / zoom, n.x))), y0 = Math.round(n.y - lift - 14 * Math.min(1, k * 3));
    // 그리기 전에 상자를 잰다(배율 1 · 기준점 0,0) — 띠 숫자 · 글꼴 숫자 · 글자 그림 · 이름표. 아래 그리는 식과 같은 크기
    const tone = n.kind === "c" || n.kind === "big" || n.kind === "h" ? "gold" : "silver";
    const bandW = HX && n.text && n.kind !== "hurt" && n.kind !== "tag" && n.kind !== "combo" ? numTextW(HX, tone, n.text) * ns : 0;
    const textW = bandW || (n.text ? g.measureText(n.text).width : 0), textH = n.text ? (bandW ? HX!.num.gold.h * ns : sz) + 1 : 0;
    const tagW = ta ? Math.round(ta.w * ts) : 0, tagH = ta ? Math.round(ta.h * ts) : 0;
    const labelW = n.label ? (g.font = `800 11px ${font}`, g.measureText(n.label).width) : 0;
    g.font = `800 ${sz}px ${font}`;
    const tagMid = n.kind === "tag" && !!ta, bTop = tagMid ? -tagH / 2 : -(textH + (ta ? tagH + 2 : 0) + (n.label ? 14 : 0)), bBot = tagMid ? tagH / 2 : 2, bHalf = Math.max(textW, tagW, labelW) / 2;
    const sc = Math.min(pop, NUM_MAX_PX / zoom / Math.max(1, bBot - bTop));
    const boxAt = (px: number, py: number) => [px - bHalf * sc, py + bTop * sc, px + bHalf * sc, py + bBot * sc];
    let pl = numPlace.get(n);
    if (!pl) {
      let best = NUM_SPOTS[0], bestS = Infinity;
      for (const sp of NUM_SPOTS) {
        const b = boxAt(x0 + sp[0], y0 + sp[1]), s = ovA(b, heroBox) * 4 + monBoxes.reduce((a, m) => a + ovA(b, m), 0);
        if (s < bestS - 1) { bestS = s; best = sp; }
        if (s <= 0) break;
      }
      pl = best; numPlace.set(n, pl);
    }
    const x = Math.round(Math.max(v.x0 + edge, Math.min(v.x1 - edge - 58 / zoom, x0 + pl[0])));
    let y = y0 + pl[1];
    const hb = boxAt(x, y);
    if (Math.min(hb[2], heroBox[2]) - Math.max(hb[0], heroBox[0]) > 2 && hb[3] > heroBox[1] + 2 && hb[1] < heroBox[3]) y -= hb[3] - (heroBox[1] - 2);
    y = Math.round(y);
    g.save(); g.translate(x, y); g.scale(sc, sc);
    // 도트 숫자 띠(나노바나나 시안 — 치명 · 스킬 = 금색, 평타 · 동료 = 은색). 맞는 숫자(hurt)는 빨간 글꼴 그대로. 띠 배율 ns 는 위(상한 계산)에서 정한다
    const drew = !!HX && n.kind !== "hurt" && n.kind !== "tag" && n.kind !== "combo" && drawNumText(g, HX, n.kind === "c" || n.kind === "big" || n.kind === "h" ? "gold" : "silver", n.text, 0, 0, ns);
    if (!drew && n.text) {
      g.strokeStyle = OL; g.lineWidth = 4.5; g.strokeText(n.text, 0, 0);
      g.fillStyle = n.kind === "combo" ? (n.total === 3 ? "#ffd34d" : "#9fe8ff") : n.kind === "c" ? "#ff8a3d" : n.kind === "s" ? "#e8ddff" : n.kind === "big" ? "#fff1a8" : n.kind === "hurt" ? "#ff6b6b" : n.kind === "h" ? "#ffe14d" : "#f4d9a0";
      g.fillText(n.text, 0, 0);
    }
    let top = n.text ? -(drew ? HX!.num.gold.h * ns : sz) - 1 : 0;
    // 글자 그림(CRITICAL! · STUN · BUFF!) — 숫자 바로 위, 숫자 없는 tag 는 그 자리 가운데
    const tim = ta ? tdImage(ta.file) : null;
    if (ta && tim) {
      const tw = Math.round(ta.w * ts), th = Math.round(ta.h * ts);
      const ty = n.kind === "tag" ? -Math.round(th / 2) : top - th - 2;   // 숫자와 6px 겹쳐 "1" 이 CRITICAL! 아래를 깎았다 → 2px 띄움
      g.drawImage(tim, -Math.round(tw / 2), ty, tw, th);
      top = ty;
    }
    if (n.label) { g.font = `800 11px ${font}`; g.strokeStyle = OL; g.lineWidth = 4.5; g.strokeText(n.label, 0, top - 2); g.fillStyle = "#ffffff"; g.fillText(n.label, 0, top - 2); }
    g.restore();
    if (numProbe) { const b = boxAt(x, y); numProbe.boxes.push([b[0], b[1], b[2], b[3], `${n.kind}${ta ? ":tag" : ""}`]); }
  }
  if (numProbe) {
    const T = numProbe.T, css = (bx: readonly (number | string)[]) => { const a = T.transformPoint({ x: +bx[0], y: +bx[1] }), b = T.transformPoint({ x: +bx[2], y: +bx[3] }); return [a.x / devPx, a.y / devPx, b.x / devPx, b.y / devPx].map((q) => Math.round(q)); };
    const log = ((window as unknown as { __tdNumLog?: unknown[] }).__tdNumLog ??= []);
    if (log.length > 4000) log.splice(0, 1000);
    log.push({ t: S.t, nums: numProbe.boxes.map((b) => [...css(b), b[4]]), hero: css(heroBox), mons: monBoxes.map(css) });
  }
  g.restore();
  g.restore();
  // ── 화면 좌표 ──
  // 위 HUD 띠 어둡게 · 가장자리 어둡게
  const vg = g.createRadialGradient(Wd / 2, H0 * 0.62, Math.min(Wd, H0) * 0.3, Wd / 2, H0 * 0.62, Math.max(Wd, H0) * 0.8);
  vg.addColorStop(0, "rgba(10,6,20,0)"); vg.addColorStop(1, "rgba(10,6,20,.5)");
  g.fillStyle = vg; g.fillRect(0, 0, Wd, H0);
  const top = g.createLinearGradient(0, 0, 0, S.view.y0 * zoom);
  top.addColorStop(0, "rgba(8,5,16,.5)"); top.addColorStop(1, "rgba(8,5,16,0)");
  g.fillStyle = top; g.fillRect(0, 0, Wd, S.view.y0 * zoom);
  // 번쩍임(큰 사건마다 — 준카소 엔진: 10초 넘게 번쩍임이 없지 않게)
  if (S.flash.a > 0) { g.fillStyle = `rgba(${S.flash.rgb},${S.flash.a})`; g.fillRect(0, 0, Wd, H0); }
  // 캐릭터별 화려한 궁극기 컷인 배너(2026-12-31) — 각성 발동(1.15초) 및 궁극 일격(0.95초) 시 수호 형상 + 전용 색 빛줄기 + 타이틀
  if (awakened(S)) {
    const startAge = t - S.awkT0;
    const finAge = S.awkFin ? 0.95 - Math.max(0, S.awkUntil - t) : -1;
    const showStart = startAge >= 0 && startAge < 1.15;
    const showFin = !showStart && finAge >= 0 && finAge < 0.95;
    if (showStart || showFin) {
      const F = awakenShowOf(S.awkForm, P.heroKey);
      const dur = showStart ? 1.15 : 0.95;
      const age = showStart ? startAge : finAge;
      const k = age / dur;
      const env = k < 0.14 ? k / 0.14 : k > 0.78 ? Math.max(0, (1 - k) / 0.22) : 1;
      const cy = H0 * 0.27;
      const bandH = showFin ? 92 : 82;
      g.save();
      g.globalAlpha = env * 0.96;
      // 비스듬한 궁극기 컷인 띠
      g.translate(Wd / 2, cy);
      g.rotate(-0.045);
      const bgGrad = g.createLinearGradient(-Wd * 0.6, 0, Wd * 0.6, 0);
      bgGrad.addColorStop(0, "rgba(10, 6, 18, 0.92)");
      bgGrad.addColorStop(0.5, `rgba(${F.rgb}, 0.34)`);
      bgGrad.addColorStop(1, "rgba(10, 6, 18, 0.92)");
      g.fillStyle = bgGrad;
      g.fillRect(-Wd * 0.65, -bandH / 2, Wd * 1.3, bandH);
      // 위아래 발광 테두리
      g.fillStyle = `rgba(${F.rgb}, 0.95)`;
      g.fillRect(-Wd * 0.65, -bandH / 2, Wd * 1.3, 3);
      g.fillRect(-Wd * 0.65, bandH / 2 - 3, Wd * 1.3, 3);
      // 속도선
      g.strokeStyle = `rgba(255, 255, 255, 0.42)`;
      g.lineWidth = 2;
      for (let i = 0; i < 6; i += 1) {
        const lx = (((t * 720 + i * 117) % (Wd * 1.2)) - Wd * 0.6);
        const ly = -bandH * 0.38 + (i % 4) * (bandH * 0.24);
        g.beginPath(); g.moveTo(lx, ly); g.lineTo(lx + 64, ly); g.stroke();
      }
      // 캐릭터 전용 수호 형상 아트워크 슬라이드
      const sp = S.awkForm === "khan" ? generatedImage(assetUrl(`titans/awaken/${P.heroKey in AWAKEN_LOOKS ? P.heroKey : "default"}.webp`)) : null;
      const slideX = -Wd * 0.32 + (1 - Math.pow(1 - Math.min(1, k * 3), 3)) * 28;
      if (sp) {
        const iconSz = bandH * 1.48;
        g.save();
        g.shadowColor = `rgb(${F.rgb})`;
        g.shadowBlur = 18;
        g.drawImage(sp, slideX - iconSz * 0.5, -iconSz * 0.52, iconSz, iconSz);
        g.restore();
      }
      // 궁극기 타이틀
      g.textAlign = "center";
      g.textBaseline = "middle";
      const tx = sp ? 26 : 0;
      g.font = `900 11px ${font}`;
      g.fillStyle = `rgb(${F.rgb})`;
      g.fillText(showFin ? "★ 궁극 일격 ★" : "⚡ 궁극 각성 ⚡", tx, -19);
      g.font = `900 ${showFin ? 26 : 24}px ${font}`;
      g.lineJoin = "round";
      g.lineWidth = 6;
      g.strokeStyle = "#180d06";
      const title = showFin ? `${F.finishName}!` : `${F.name}!`;
      g.strokeText(title, tx, 10);
      g.fillStyle = "#fff8dc";
      g.fillText(title, tx, 10);
      g.restore();
    }
  }
  // 스틱 — 닿은 자리 물결 · 따라온 자취 · 받침 · 방향 · 손잡이
  const st = S.stick;
  if (st && st.dragged) {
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

/** 작은 지도 — 맵 · 큰 지형지물 · 몬스터 · 주인공 · 지금 비추는 칸 */
/** 이 지역 NPC 가 설 맵 자리 — 맵 비율(pos)에서 주인공이 길로 닿는 가장 가까운 걸을 칸. 지도가 없으면 비율 그대로.
 *  길 거리는 보통 1000px 까지만 재므로(몬스터용) 여기서만 맵 끝까지 재서 닿는 칸을 고르고 되돌린다 */
function npcSpot(S: Sim, pos: [number, number]): { x: number; y: number; reach: boolean } {
  const R = S.rect, x = R.x0 + (R.x1 - R.x0) * pos[0], y = R.y0 + (R.y1 - R.y0) * pos[1], W = S.walk;
  if (!W) return { x, y, reach: true };
  const far = W.far; W.far = true; flowFrom(W, S.hero.x, S.hero.y, S.t, true);
  const q = reachableNear(W, x, y, 14) ?? reachableNear(W, x, y, 60);
  W.far = far; flowFrom(W, S.hero.x, S.hero.y, S.t, true);
  if (q) return { ...q, reach: true };
  return { ...(openNear(W, x, y, 40) ?? { x, y }), reach: false };
}
/** 말을 걸 수 있는 거리(맵 점) — 주인공이 NPC 발치에 서야 한다. 세로는 가깝게 쳐서 위아래로 비껴도 닿게 */
export const NPC_TALK_R = 84;

function drawMini(cv: HTMLCanvasElement, S: Sim, props: Prop[], npcPending = false) {
  const g = cv.getContext("2d"); if (!g) return;
  const R = S.rect, w = cv.width, h = cv.height, sx = w / (R.x1 - R.x0), sy = h / (R.y1 - R.y0);
  g.clearRect(0, 0, w, h);
  g.fillStyle = "rgba(20,14,34,.78)"; g.fillRect(0, 0, w, h);
  g.fillStyle = "rgba(150,190,120,.45)";
  for (const p of props) if (!p.flat) g.fillRect(Math.round((p.x - R.x0) * sx) - 1, Math.round((p.y - R.y0) * sy) - 1, 2, 2);
  g.fillStyle = "#ff5a4a";
  for (const m of S.mons) if (m.dead === null) { const s = m.boss ? 5 : 3; g.fillRect(Math.round((m.x - R.x0) * sx - s / 2), Math.round((m.y - R.y0) * sy - s / 2), s, s); }
  const v = visible(S);
  g.strokeStyle = "rgba(255,255,255,.75)"; g.lineWidth = 1;
  g.strokeRect(Math.round((v.x0 - R.x0) * sx) + 0.5, Math.round((v.y0 - R.y0) * sy) + 0.5, Math.round((v.x1 - v.x0) * sx), Math.round((v.y1 - v.y0) * sy));
  if (S.npc) {   // 맵 NPC — 말 걸기 퀘스트가 열려 있으면 크게 · 밝게(지도에서 찾아가라고)
    const nx = Math.round((S.npc.x - R.x0) * sx), ny = Math.round((S.npc.y - R.y0) * sy), r = npcPending ? 4 : 2;
    g.fillStyle = npcPending ? "#67e8f9" : "rgba(103,232,249,.6)"; g.fillRect(nx - r, ny - r, r * 2, r * 2);
    if (npcPending) { g.strokeStyle = "#0b1120"; g.lineWidth = 1; g.strokeRect(nx - r + 0.5, ny - r + 0.5, r * 2 - 1, r * 2 - 1); }
  }
  g.fillStyle = "#ffd34d"; g.fillRect(Math.round((S.hero.x - R.x0) * sx) - 2, Math.round((S.hero.y - R.y0) * sy) - 2, 4, 4);
}

/** 사냥터 펫과 같은 그림(그 몬스터의 공격 띠 3칸 — 선 자세) — 펫 시트 · 아이콘 줄 펫 단추(2026-12-18). 시트 목록을 받기 전엔 빈 칸 */
export function PetFieldPortrait({ art }: { art: string }) {
  const [e, setE] = useState<TdEntry | null>(null);
  useEffect(() => { let on = true; void loadTopdownIndex().then((ix) => { if (on) setE(ix?.monsters[art] ?? null); }); return () => { on = false; }; }, [art]);
  if (!e?.atk || !e.acw || !e.ach) return <i className="pet-field-portrait" aria-hidden="true" />;
  return <i className="pet-field-portrait" aria-hidden="true" style={{ aspectRatio: `${e.acw} / ${e.ach}`, backgroundImage: `url(${skinPackDir("retro")}${e.atk})` }} />;
}

export const TopdownField = forwardRef<TopdownHandle, Props>(function TopdownField(props, ref) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const miniRef = useRef<HTMLCanvasElement>(null);
  const heroAnchor = useRef<HTMLDivElement>(null);
  const targetAnchor = useRef<HTMLDivElement>(null);
  const modeRef = useRef<HTMLElement>(null);
  const focusBar = useRef<HTMLElement>(null);
  const focusText = useRef<HTMLElement>(null);
  const rollRef = useRef<HTMLButtonElement>(null);
  const awkRef = useRef<HTMLButtonElement>(null);
  // 변신 고리는 하단 메뉴 안에 그린다(2026-12-28 UI 리팩토링 2) — 전장 안에 두면 고정 위치여도 메뉴 판 뒤로 깔렸다. 메뉴가 없으면 예전 자리(전장 안)
  const [navHost, setNavHost] = useState<HTMLElement | null>(null);
  useEffect(() => { setNavHost(document.querySelector<HTMLElement>(".titans-bottom-nav")); }, []);
  const simRef = useRef<Sim>(makeSim({ x0: 24, x1: 336, y0: 160, y1: 560 }));
  const tapMonRef = useRef(props.onTapMonster);
  useEffect(() => { tapMonRef.current = props.onTapMonster; }, [props.onTapMonster]);
  const idxRef = useRef<TdIndex | null>(null);
  const c3Ref = useRef<Record<string, C3Entry> | null>(null);
  const worldRef = useRef<WorldIndex | null>(null);
  const hunterRef = useRef<HunterIndex | null>(null);
  const propsRef = useRef(props);
  propsRef.current = props;
  const floorRef = useRef<FloorCache | null>(null);
  const sceneRef = useRef<{ key: string; props: Prop[] }>({ key: "", props: [] });
  const sizeRef = useRef({ w: 360, h: 600, dpr: 1, font: "sans-serif", zoom: 0.68 });
  /** 전장 크기 다시 재기 — 창에 덮여 미뤄 둔 첫 맵 크기를 창이 걷히면 잰다 */
  const measureRef = useRef<() => void>(() => {});
  const lastEnc = useRef("");
  const lastPulse = useRef<Record<string, number>>({});
  const lastStrike = useRef(0);
  const farSaidAt = useRef(-9);
  const npcEl = useRef<HTMLButtonElement>(null), npcArrow = useRef<HTMLDivElement>(null);

  useImperativeHandle(ref, () => ({
    canAutoAttack: () => canHeroAutoAttack(simRef.current),
    canAllyAutoAttack: (id) => canAllyAutoAttack(simRef.current, id),
    heroOnScreen: () => { const S = simRef.current, z = sizeRef.current.zoom; return { x: (S.hero.x - S.cam.x) * z, y: (S.hero.y - S.cam.y) * z }; },
    canSkill: (say, dash) => {
      const S = simRef.current, ok = canHeroSkill(S, dash);
      if (!ok && say && S.t - farSaidAt.current > 1.2) { farSaidAt.current = S.t; heroText(S, dash ? "적을 향해 돌진하세요" : "멈추고 가까이 붙어야 씁니다"); }
      return ok;
    },
    defeatTarget: () => killTarget(simRef.current),
    comboAttack: () => {
      // 두 번째 칼은 첫 칼이 다 돈 뒤에(2026-12-18: 0.13초에 다시 휘둘러 첫 동작이 잘렸다) — 연계 칸은 넘기지 않는다
      const s = simRef.current, encounter = s.enc, go = Math.max(0.13, s.hero.atkT + (s.hero.atkDur ?? ATK_DUR) - s.t), at = go + ATK_IMPACT;
      // 이 한 방으로 쓰러질 몬스터는 두 번째 칼이 닿을 때까지 서 있는다(killTarget 이 impactAt 을 본다)
      s.hero.impactAt = Math.max(s.hero.impactAt ?? -9, s.t + at);
      const original = target(s);
      s.queue.push({ at: s.t + go, run: () => { if (original && s.enc === encounter && original.dead === null && target(s) === original) heroAttack(s, true); } });
      return Math.round(at * 1000);
    },
    heroAttack: (maxDur?: number, immediate?: boolean) => {
      const S = simRef.current, at = heroAttack(S, false, maxDur, !!immediate), dress = propsRef.current.gear ?? {};
      // 동료 제외(2026-12-17, contentCut) 동안은 동료 공격 신호가 없어 장비 파츠 타격이 한 번도 안 나왔다 — 낀 부위가 있으면 주인공 평타 사이사이에 친다(그림 · 소리만, 피해는 그대로)
      if (at > 0 && !ALLIES_ON && S.t - lastStrike.current > HERO_GEAR_GAP && Object.values(dress).some(Boolean)) { lastStrike.current = S.t; const slot = gearStrike(S, dress); if (slot) sfxGearStrike(slot); }
      return at;
    },
    hit: (h0, delayMs) => {
      const h = { ...h0, tag: h0.tag ?? skillTag(h0.skillId) };
      // 늦춘 명중은 캔버스 시계(later)로 — 베기 띠 · 탄과 같은 시계라야 히트스톱 · 느려짐 동안에도 숫자가 칼보다 먼저 뜨지 않는다(2026-12-14)
      // 손으로 싸우는 중(스틱 · 탭 잠금) 주인공 치명 · 큰 한 방은 짧게 떨린다(햅틱 tap 8ms)
      const S = simRef.current, original = target(S), encounter = S.enc;
      const melee = h.hero && (S.weapon === "sword" || S.weapon === "spear");
      const run = () => {
        if (S !== simRef.current || S.enc !== encounter || !original || original.dead !== null || !S.mons.includes(original)) return;
        if (melee && !meleeInReach(S, original)) return;
        hit(S, h, formatGold, original);
        if (h.hero && (h.crit || h.big) && (S.manual || (S.lockId !== null && S.t < S.lockUntil))) haptic("tap");
      };
      if (delayMs && delayMs > 0) later(simRef.current, delayMs / 1000, run); else run();
    },
    cast: (skill, el, opt) => {
      const S = simRef.current, { sfx, text, ...ctl } = opt ?? {};
      castSkill(S, skill, el, ctl); sfxSkillCast(sfx ?? skill, el);
      if (ctl.grade === "perfect" || ctl.grade === "good") sfxCtl(ctl.grade);
      // 완벽 판정은 잠깐 정지 프레임으로 강조(2027-01-02, 사용자: "퍼펙트 타이밍 때 화면에 잠깐 정지 프레임") — 보스 큰 한 방보다는 짧게
      if (ctl.grade === "perfect") juice(S, { freeze: 0.06, punch: 0.04 });
      if (text) later(S, 0.12, () => heroText(S, text));
      const e = (SKILL_EFFECTS as Record<string, SkillEffect | undefined>)[sfx ?? skill], b = e?.kind === "buff" ? e.buff : e?.kind === "hit" ? e.buff : undefined;
      if (b && b !== "freeze" && b !== "burn" && !text) heroTag(S, "buff");
    },
    ctl: (kind, aim) => {
      const S = simRef.current;
      if (!kind) { S.ctl = null; return; }
      if (S.ctl?.kind === kind) S.ctl.aim = aim ?? null;
      else S.ctl = { kind, t0: performance.now() / 1000, aim: aim ?? null };
    },
    laneCount: (dir, kind) => laneCount(simRef.current, dir, kind),
    threatened: () => { const B = simRef.current.bossAtk; return !!B && !B.done; },
    block: () => { heroBlock(simRef.current); sfxCtl("block"); },
    focusMul: () => 1 + FOCUS_MAX * (rushing(simRef.current) ? 1 : simRef.current.focus),
    rushMul: () => (rushing(simRef.current) ? RUSH_ATK : 1),
    awakenMul: () => (awakened(simRef.current) ? AWAKEN_ATK : 1),
    awakenSpeed: () => (awakened(simRef.current) ? AWAKEN_SPD : 1),
    comboMul: () => comboMul(simRef.current),
    roll: (dir) => heroRoll(simRef.current, dir),
    dodging: () => invulnerable(simRef.current),
    evade: () => { const S = simRef.current; heroText(S, "회피!"); },
    inReach: (boss) => monsterInReach(simRef.current, boss),
    pickStriker: () => !!pickStriker(simRef.current),
    gauges: () => { const S = simRef.current; return { awk: awakened(S) ? 0 : S.awk, focus: rushing(S) ? 0 : S.focus }; },
    restoreGauges: (g) => { const S = simRef.current; S.awk = Math.max(S.awk, Math.min(1, g.awk)); if (g.focus > S.focus) { S.focus = Math.min(1, g.focus); S.focusT = S.t; } },
  }), []);

  useEffect(() => { void loadTopdownIndex().then((x) => { idxRef.current = x; }); void loadWorldIndex().then((x) => { worldRef.current = x; }); void loadChars3Index().then((x) => { c3Ref.current = x?.heroes ?? null; }); void loadHunterIndex().then((x) => { hunterRef.current = x; }); }, []);
  // DEV 검사 훅 — scripts/verify-hunt-topdown.mjs 가 무리 · 스틱 · 자동 복귀 · 카메라를 읽는다
  useEffect(() => { if (import.meta.env.DEV) (window as unknown as { __topdown?: Sim }).__topdown = simRef.current; }, []);
  useEffect(() => { simRef.current.lowFx = props.lowFx; }, [props.lowFx]);
  useEffect(() => { simRef.current.weapon = props.weaponKind ?? "sword"; }, [props.weaponKind]);
  // 새 만남 — 동시에 보이는 일반 몬스터는 최대 5마리, 하나 잡을 때마다 1마리씩 채운다(보스는 진입 즉시 단독 등장)
  useEffect(() => {
    if ((!props.combat && !props.boss) || props.encounterKey === lastEnc.current) return;
    lastEnc.current = props.encounterKey;
    const keys = propsRef.current.monsterKeys;
    const n = props.boss ? 1 : 5;
    spawnEncounter(simRef.current, keys, n, props.boss);
  }, [props.combat, props.encounterKey, props.boss, props.lowFx]);
  const allyKey = props.allies.map((a) => `${a.id}:${a.key}:${a.role}:${a.el}`).join(",");
  useEffect(() => { setAllies(simRef.current, propsRef.current.allies); }, [allyKey]);
  useEffect(() => { setPet(simRef.current, props.pet ?? null); }, [props.pet]);
  // 펫 덤빔 신호 → 대상에게 뛰어든다(처음 값은 건너뛴다 — 화면이 열리자마자 뛰지 않게)
  const lastPetPulse = useRef(props.petPulse ?? 0);
  useEffect(() => { const n = props.petPulse ?? 0; if (n > lastPetPulse.current) petPounce(simRef.current); lastPetPulse.current = n; }, [props.petPulse]);
  // 동료 공격 신호 → 그 동료가 친다. 장비 파츠 타격(2판)은 사이사이 0.45초에 한 번 — 동료가 다시 서서 예전 0.12초면 이펙트가 동료를 덮는다
  useEffect(() => {
    const prev = lastPulse.current;
    let fired = false;
    const S = simRef.current;
    for (const [id, n] of Object.entries(props.allyPulse)) if ((prev[id] ?? 0) < n && prev[id] !== undefined) { fired = true; allyAttack(S, id); }
    lastPulse.current = { ...props.allyPulse };
    if (fired && S.t - lastStrike.current > 0.45) { lastStrike.current = S.t; const slot = gearStrike(S, propsRef.current.gear ?? {}); if (slot) sfxGearStrike(slot); }
  }, [props.allyPulse]);
  // 덤빔(2026-12-18) — 고른 몬스터가 아직 닿으면 그 몸이 주인공에게 들이받는다(맞는 숫자 · 할큄은 partyHit 이 낸다)
  useEffect(() => { if (props.warn === "attack") { const S = simRef.current, m = strikerOf(S); if (m && monsterInReach(S, false)) m.atkT = S.t; } }, [props.warn]);
  useEffect(() => { if (props.partyHit) { heroHurt(simRef.current, props.partyHit.text, props.partyHit.boss); allyFlinch(simRef.current, props.partyHit.id); } }, [props.partyHit?.key]);   // eslint-disable-line react-hooks/exhaustive-deps

  // 크기 — 캔버스 = 전장 전체. 놀이 칸은 위 HUD(스테이지 줄 · 체력 막대) 아래부터 스킬 칸 위까지
  useEffect(() => {
    const cv = canvasRef.current!;
    const measure = () => {
      const r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
      const zoom = r.width > r.height ? 0.8 : 0.68;
      sizeRef.current = { w: r.width, h: r.height, dpr, font: getComputedStyle(cv).fontFamily || "sans-serif", zoom };
      // 맵 크기는 처음 잰 놀이 칸으로 정해진다 — 목장 같은 창이 전장을 덮어 줄여 둔 동안에는 재지 않고, 창이 걷힌 뒤 잰다
      //   (2026-12-30 켜면 목장에서 시작: 목장 아래 432px 전장으로 재서 맵이 놀이 칸의 5.9배로 좁아졌다 · 원래 10배)
      if (simRef.current.sized || !huntBlocked()) setView(simRef.current, { x0: 24 / zoom, x1: (r.width - 24) / zoom, y0: Math.round(r.height * 0.22) / zoom, y1: (r.height - 72) / zoom });
    };
    measureRef.current = measure;
    const ro = new ResizeObserver(measure);
    ro.observe(cv);
    return () => ro.disconnect();
  }, []);

  // 손가락 — 전장 어디든 닿은 자리에 스틱(단추 · 메뉴 위는 빼고). 끌면 스틱, 끌지 않고 몬스터를 떼면 탭 한 방(2026-12-15 되살림) · 빈 땅 탭은 아무 일 없음
  useEffect(() => {
    const el = props.fieldRef.current;
    if (!el) return;
    let pid: number | null = null;
    // 튕기기(빠르게 긋고 떼기) = 구르기 — 마지막 0.12초에 FLICK_PX 넘게 그었으면 그 쪽으로
    const FLICK_PX = 44, FLICK_MS = 120;
    let trail: { x: number; y: number; at: number }[] = [];
    const pos = (e: PointerEvent) => { const r = canvasRef.current!.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const down = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      const t = e.target as Element | null;
      if (pid !== null || t?.closest("button, a, input, select, textarea, [role=button], [role=menuitem], [role=dialog], .td-ignore")) return;
      pid = e.pointerId;
      const p = pos(e);
      simRef.current.wall = performance.now() / 1000;
      trail = [{ ...p, at: e.timeStamp }];
      stickDown(simRef.current, p.x, p.y);
      try { el.setPointerCapture(e.pointerId); } catch { /* 이미 끝난 손가락 */ }
    };
    const move = (e: PointerEvent) => { if (e.pointerId !== pid) return; const p = pos(e); simRef.current.wall = performance.now() / 1000; trail.push({ ...p, at: e.timeStamp }); if (trail.length > 24) trail.shift(); stickMove(simRef.current, p.x, p.y); };
    const reset = () => { pid = null; simRef.current.wall = performance.now() / 1000; stickUp(simRef.current, true); };
    const cancel = (e: PointerEvent) => { if (e.pointerId === pid) reset(); };
    // 끌지 않고 뗀 손가락 = 탭 — 그 자리 몬스터를 먼저 노리고 한 방. 빈 땅이면 아무 일도 없다
    const up = (e: PointerEvent) => {
      if (e.pointerId !== pid) return;
      move(e);
      const S = simRef.current;
      if (S.stick && !S.stick.dragged) { const p = pos(e), z = sizeRef.current.zoom; if (lockAt(S, S.cam.x + p.x / z, S.cam.y + p.y / z) !== null) { haptic("tap"); tapMonRef.current?.(); } }
      else if (S.stick?.dragged) {
        const p = pos(e), from = trail.find((q) => e.timeStamp - q.at <= FLICK_MS) ?? trail[trail.length - 1];
        if (from && Math.hypot(p.x - from.x, p.y - from.y) > FLICK_PX && heroRoll(S, { x: p.x - from.x, y: p.y - from.y })) haptic("tap");
      }
      pid = null;
      stickUp(S);
    };
    window.addEventListener("blur", reset);
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", cancel);
    el.addEventListener("lostpointercapture", cancel);
    return () => {
      window.removeEventListener("blur", reset);
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", cancel);
      el.removeEventListener("lostpointercapture", cancel);
    };
  }, [props.fieldRef]);

  // 그리기 루프 — 화면에 있을 때만
  useEffect(() => {
    const cv = canvasRef.current!;
    let raf = 0, last = performance.now(), shown = true, modeTxt = "", focusTxt = "", rushWas = false, fno = 0, blockN = 0, blocked = false;
    const io = new IntersectionObserver(([en]) => { shown = en.isIntersecting; });
    io.observe(cv);
    // 저사양 자동 감지(ui/perfMode) — 초원 수비전 · 비트 수련에서만 느린 기기를 재고 있었는데, 정작 가장 오래 보는
    //   사냥터 화면에선 느려도 한 번도 안 잰다. 여기서도 같은 방식으로 재서 켠다(2027-01-02)
    const watchHuntFrames = frameMonitor();
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const rawDtMs = now - last;
      // 늦은 프레임도 10fps 까지는 제 시간대로. 0 아래로도 자른다 — 첫 rAF 시각이 시작 때 잰 performance.now() 보다 이를 수 있어 dt 가 음수가 되면
      //   걸음(ph)이 음수가 되고 탈것 칸 번호(ph % 4)가 -1 이 되어 그리기가 멈췄다(창을 열고 닫으면 다시 생긴다)
      const dt = Math.max(0, Math.min(0.1, rawDtMs / 1000));
      last = now;
      if (!shown || document.visibilityState === "hidden") return;
      // 전면 창 · 패널이 덮으면 사냥터도 멈춘다 — 자동 공격 · 보스 시간과 같은 판단(titans/huntPause). 여섯 프레임에 한 번만 DOM 을 본다
      // 사냥이 이어지는 아래 서랍(퀘스트, data-hunt-pause 없음)이 열려 있으면 카메라를 올린다 — 2026-12-22 라이브 점검: 서랍이 전장 아래 절반을 덮어
      //   주인공 · 몬스터가 안 보이는데 처치 수만 올랐다
      if (++blockN % 6 === 0) { const was = blocked; blocked = huntBlocked(); simRef.current.camHigh = !!document.querySelector(".titans-layer > .hub-inline:not([hidden])"); if (was && !blocked && !simRef.current.sized) measureRef.current(); }
      if (blocked) return;
      if (watchHuntFrames(rawDtMs)) setLowFx(true);
      const S = simRef.current, P = propsRef.current;
      S.wall = now / 1000;
      S.mount = P.activeMount ?? ""; S.heroKey = P.heroKey;
      S.heroMove = isMountId(S.mount) ? 1 + MOUNT_DEFS[S.mount].move : 1;   // 탈것 등급 이동 속도(activeMount 는 가진 탈것만 온다)
      S.challenge = !!P.challenge;
      setRoom(S, P.room ?? null);
      step(S, dt * Math.max(1, P.speed ?? 1));
      // 대장 예고 · 맞음 · 피함 — TitansGame 이 원정대 체력 · 받아치기를 맡는다
      if (S.events.length) { const evs = S.events.splice(0); for (const e of evs) P.onField?.(e); }
      // 구르기 단추 — 남은 대기를 둘레 그늘로(0 = 다 참)
      // 각성 단추 — 게이지(둘레 금빛)가 다 차면 켜지고, 각성 중엔 남은 시간이 둘레에서 줄어든다
      if (awkRef.current) {
        const B = awkRef.current, on = awakened(S), k = on ? Math.max(0, (S.awkUntil - S.t) / AWAKEN_SEC) : S.awk, ks = k.toFixed(2);
        if (B.dataset.k !== ks) { B.dataset.k = ks; B.style.setProperty("--fill", ks); }
        const rd = !on && S.awk >= 1 ? "1" : "0", os = on ? "1" : "0";
        if (B.dataset.ready !== rd) { B.dataset.ready = rd; P.onAwakenState?.(rd === "1"); if (rd === "1") haptic("tap"); }
        if (B.dataset.on !== os) B.dataset.on = os;
        // 변신(각성) 하단 보석 5칸 채움 단계 (0~5)
        const gemsFilled = on ? 5 : Math.min(5, Math.floor(S.awk * 5 + 0.001));
        if (B.dataset.gems !== String(gemsFilled)) B.dataset.gems = String(gemsFilled);
        // 2026-12-22 통합 피드백(P2 각성) — 덜 찼을 때 눌러도 반응이 없어 고장처럼 보였다. 덜 차면 몇 % 인지 글자로, 비활성으로 알린다
        const lab = on ? "각성 중" : rd === "1" ? "변신" : `${Math.floor(Math.min(0.99, S.awk) * 100)}%`, sm = B.querySelector("small");
        if (sm && sm.textContent !== lab) sm.textContent = lab;
        const dis = rd === "0" && !on ? "true" : "false";
        if (B.getAttribute("aria-disabled") !== dis) B.setAttribute("aria-disabled", dis);
        const form = on ? S.awkForm : S.mount === "wolf" ? "baekho" : "khan";
        const show = awakenShowOf(form, P.heroKey);
        if (B.dataset.form !== form || B.dataset.hero !== P.heroKey || B.dataset.look !== show.name) {
          B.dataset.form = form; B.dataset.hero = P.heroKey; B.dataset.look = show.name; B.setAttribute("aria-label", show.name);
          const look = awakenLookOf(P.heroKey);
          const targetHue = form === "baekho" ? 204 : look.hue;
          const rot = Math.round(((targetHue - 282 + 540) % 360) - 180);
          const warm = targetHue >= 24 && targetHue <= 64;
          const pale = form === "baekho" || P.heroKey === "khanguard" || P.heroKey === "skygeneral" || P.heroKey === "herder" || P.heroKey === "zhugeliang";
          B.style.setProperty("--orb-rgb", show.rgb);
          B.style.setProperty("--orb-hue", `${rot}deg`);
          B.style.setProperty("--orb-sat", pale ? "0.85" : warm ? "1.22" : "1.1");
          B.style.setProperty("--orb-lit", pale ? "1.18" : warm ? "1.12" : "1.05");
        }
        // 하단 메뉴 "캐릭터" 칸 가운데에 맞춘다(유물 칸이 숨으면 칸 자리가 옮겨 간다)
        if (fno % 20 === 0 && B.parentElement?.classList.contains("titans-bottom-nav")) {
          const ch = B.parentElement.querySelector<HTMLElement>(".nav-character");
          const x = ch && ch.offsetWidth > 0 ? String(Math.round(ch.offsetLeft + ch.offsetWidth / 2)) : "";
          if (B.dataset.x !== x) { B.dataset.x = x; B.style.left = x ? `${x}px` : ""; }
        }
      }
      if (rollRef.current) {
        const k = rollLeft(S) / ROLL_CD, ks = k.toFixed(2);
        if (rollRef.current.dataset.k !== ks) { rollRef.current.dataset.k = ks; rollRef.current.style.setProperty("--cd", ks); rollRef.current.dataset.ready = k <= 0 ? "1" : "0"; }
        const n = String(Math.floor(rollStock(S)));
        if (rollRef.current.dataset.stock !== n) rollRef.current.dataset.stock = n;
        // 2026-12-23 준카소 손맛 피드백: 몬스터 3마리 이상 기사 주위에 몰리면 구르기 테두리 강조
        const nearMobs = S.mons.filter((m) => !m.dead && !m.dying && Math.hypot(m.x - S.hero.x, m.y - S.hero.y) < 120).length;
        const danger = nearMobs >= 3 && k <= 0 ? "1" : "0";
        if (rollRef.current.dataset.danger !== danger) rollRef.current.dataset.danger = danger;
      }
      // 모으기가 꽉 찬 순간 한 번 '딩'(완벽 창이 열렸다)
      if (S.ctl?.kind === "charge" && !S.ctl.pinged && chargeAt(S.wall - S.ctl.t0).perfect) { S.ctl.pinged = true; sfxCtl("full"); }
      const area = P.area ?? "meadow", hasBg = !!worldRef.current?.bg?.[area], sk = `${area}:${S.rect.x1}x${S.rect.y1}:${hasBg}`;
      // 배경 원화에 나무 · 바위가 그려져 있으면 따로 흩뿌리지 않는다
      if (sceneRef.current.key !== sk) {
        sceneRef.current = { key: sk, props: hasBg ? [] : scatterProps(area, S.rect) };
        // 지도에 그려진 장애물의 발 — 이동을 막는다(sim). 지도가 없으면(흩뿌린 지형지물만) 막힘 없음
        const bgE = worldRef.current?.bg?.[area];
        const T = bgE ? tilingFor(S.rect, DOT, bgE.w, bgE.h) : null;
        S.blocks = bgE && T ? placeBlocks(area, S.rect, T) : [];
        // 물(강 · 허공)과 장애물 발을 칸으로 — 강이 끊은 땅은 다리로 잇고, 주인공 · 몬스터가 길로 돌아간다(2026-12-14)
        setWalk(S, bgE && T ? buildWalk(area, (waterMasks as Record<string, WaterMask>)[area], S.rect, T, S.blocks) : null);
        S.npc = npcSpot(S, stageNpcFor(P.stage ?? 1).pos);   // 이 지역 NPC — 지도(걷기 칸)가 깔린 뒤에 자리를 잡는다
      }
      draw(cv, S, { idx: idxRef.current, c3: c3Ref.current, W: worldRef.current, HX: hunterRef.current, P, props: sceneRef.current.props, size: sizeRef.current, floor: floorRef });
      if (miniRef.current && (fno++ % 6 === 0)) drawMini(miniRef.current, S, sceneRef.current.props, !!P.npcTalkPending);
      // 앵커 · 모드 칩 — 맵 좌표에서 카메라를 뺀다
      const H = S.hero, tg = target(S), cx = S.cam.x, cy = S.cam.y, zoom = sizeRef.current.zoom;
      const hx = Math.round((H.x - cx) * zoom), hy = Math.round((H.y - cy - heroTall) * zoom);
      if (heroAnchor.current) heroAnchor.current.style.transform = `translate3d(${hx - 27}px, ${hy}px, 0)`;
      let near = false;
      if (targetAnchor.current) {
        const e = tg ? monsterEntry(idxRef.current, tg) : null;
        if (tg && e) {
          const D = dotsFor(e, tg.boss), w = e.cw * D, h = e.ch * D;
          // 대장 이름표 · 체력 막대가 위 HUD 나 오른쪽 아이콘 줄 뒤에 가리지 않도록 캔버스 안 안전 영역으로 붙든다
          const rawTx = Math.round((tg.x - cx) * zoom);
          const tx = tg.boss ? Math.max(92, Math.min(sizeRef.current.w - 144, rawTx)) : rawTx;
          const ty = Math.max(Math.round(S.view.y0 * zoom) + (tg.boss ? 34 : 18), Math.round((tg.y - cy - h + D * 2) * zoom));
          targetAnchor.current.style.cssText = `transform:translate3d(${Math.round(tx - (w * zoom) / 2)}px,${ty}px,0);width:${w * zoom}px;height:${h * zoom}px;opacity:1`;
          // 주인공 명패와 대상 이름표가 겹치면(붙어 싸울 때) 명패를 접는다 — 이름표 둘이 포개져 읽히지 않았다(2026-12-15 리포트 5번)
          near = Math.abs(tx - hx) < 84 && Math.abs(ty - hy) < 30;
        }
        else targetAnchor.current.style.opacity = "0";
      }
      if (heroAnchor.current && (heroAnchor.current.dataset.near === "1") !== near) heroAnchor.current.dataset.near = near ? "1" : "0";
      // 맵 NPC — 맵 좌표에서 카메라를 빼 화면으로(주인공 명패와 같은 식). 화면 밖이면 숨기고, 말 걸기 퀘스트 중이면 주인공 둘레 화살표가 방향을 알려 준다
      const N = S.npc, ne = npcEl.current, na = npcArrow.current;
      if (N && ne) {
        const sw = sizeRef.current.w, sh = sizeRef.current.h, nx = Math.round((N.x - cx) * zoom), ny = Math.round((N.y - cy) * zoom);
        const onScreen = nx > -30 && nx < sw + 30 && ny > Math.round(S.view.y0 * zoom) - 10 && ny < sh + 70;
        const reach = Math.hypot(H.x - N.x, (H.y - N.y) * 1.25) < NPC_TALK_R;
        if (onScreen) ne.style.transform = `translate3d(${nx - 21}px, ${ny - 49}px, 0)`;
        const on = onScreen ? "1" : "0", nr = reach ? "1" : "0";
        if (ne.dataset.on !== on) ne.dataset.on = on;
        if (ne.dataset.near !== nr) ne.dataset.near = nr;
        // "말 걸기"는 주인공 반대쪽 옆에(2026-12-30 라이브 점검 9번 — 머리 위에 띄우면 닿으러 온 주인공을 덮었다, 잰 값 45프레임 중 35)
        const nside = H.x >= N.x ? "l" : "r";
        if (ne.dataset.side !== nside) ne.dataset.side = nside;
        if (na) {
          const dx = N.x - H.x, dy = N.y - H.y, d = Math.hypot(dx, dy) || 1, show = !!P.npcTalkPending && d > NPC_TALK_R * 1.6;
          if (show) { na.style.transform = `translate3d(${hx + (dx / d) * 78 - 14}px, ${hy + heroTall * zoom * 0.5 + (dy / d) * 78 - 14}px, 0) rotate(${Math.atan2(dy, dx)}rad)`; }
          const so = show ? "1" : "0"; if (na.dataset.on !== so) na.dataset.on = so;
          // 펫 말풍선이 떠 있는 동안엔 화살표를 흐리게 — 화살표(HTML)가 캔버스 말풍선 글자를 가렸다(2026-12-31 봇 피드백 3번)
          const sayOn = !!P.petSay && performance.now() - P.petSay.at < (P.boss ? 1500 : PET_SAY_MS) ? "1" : "0";
          if (na.dataset.dim !== sayOn) na.dataset.dim = sayOn;
        }
      }
      // 집중 칩(2026-12-28 UI 리팩토링 1) — 이름은 "집중" 하나("자동 집중"은 설명의 "수동 집중"과 어긋났다). 평소엔 숨기고 차면 주인공 옆에 작게.
      //   2026-12-30 라이브 점검 1번(손으로 할 이유가 안 보인다) — 반(+15%)이 아니라 손으로 두어 번 치면(+2%) 바로 보인다. 집중은 손으로만 차니 자동 사냥 중엔 그대로 숨는다
      // 초원 질주가 막 시작된 프레임 — 소리 한 번(시뮬은 순수 함수라 여기서 바뀐 순간을 본다)
      const rushNow = rushing(S);
      if (rushNow && !rushWas) sfxRush();
      rushWas = rushNow;
      const mt = S.manual ? "manual" : "auto", fshow = S.focus > 0.05 ? "1" : "0";
      if (modeRef.current) { const box = modeRef.current.parentElement!; if (mt !== modeTxt) { modeTxt = mt; box.dataset.mode = mt; } if (box.dataset.show !== fshow) box.dataset.show = fshow; }
      const ft = `+${Math.round(S.focus * FOCUS_MAX * 100)}%`;
      if (ft !== focusTxt && focusText.current) { focusTxt = ft; focusText.current.textContent = ft; focusText.current.parentElement!.dataset.zero = ft === "+0%" ? "1" : "0"; }   // 0% 는 흐리게(2026-12-28 기믹 피드백 3번)
      if (focusBar.current) focusBar.current.style.transform = `scaleX(${S.focus.toFixed(3)})`;
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, []);

  return (
    <>
      <canvas ref={canvasRef} className="td-canvas" aria-hidden="true" data-topdown="1" />
      <canvas ref={miniRef} className="td-mini" width={72} height={84} aria-hidden="true" />
      <div ref={heroAnchor} className="td-anchor td-hero-anchor">
        {props.heroInfo}
      </div>
      <div ref={targetAnchor} className="td-anchor td-target-anchor">{props.targetInfo}</div>
      {/* 집중 칩 — 전엔 주인공 옆에 붙어 따라다녀 캐릭터 · 적 위에 얹혔다(2027-01-02 QA: "집중 +n%가 캐릭터와 적 위에 얹혀요").
          각성 구슬(.td-awaken)과 같이 하단 메뉴에 portal 로 꽂아 늘 같은 자리(구슬 바로 위 8px)에 고정한다 */}
      {(() => {
        const modeBox = (
          <div className="td-mode td-ignore" data-mode="auto" data-show="0" data-zero="1" aria-live="off" title="집중: 직접 움직이거나 몬스터를 치면 차요(최대 +30%). 다 차면 초원 질주">
            <b ref={modeRef}>집중</b>
            <span className="td-focus" aria-hidden="true"><i ref={focusBar} /></span>
            <small ref={focusText}>+0%</small>
          </div>
        );
        return navHost ? createPortal(modeBox, navHost) : modeBox;
      })()}
      {/* 구르기(2026-12-18) — 누르면 스틱 쪽(없으면 대장 예고 밖 · 보는 쪽)으로 몸을 날린다. 화면을 빠르게 그어도 같다 */}
      {/* 2026-12-28 12/23 손맛 피드백 2 — 누른 순간 30ms 진동 · 휙 소리. 모든 단추에 거는 8ms 진동(installTapHaptics)과 겹치지 않게 data-no-haptic */}
      <button ref={rollRef} type="button" className="td-roll td-ignore" data-ready="1" data-no-haptic="" aria-label="구르기"
        onPointerDown={(e) => { e.stopPropagation(); if (heroRoll(simRef.current)) { haptic("press"); sfxRoll(); } }}>
        <span aria-hidden="true">»</span><small>구르기</small>
      </button>
      {/* 각성(변신, 2026-12-23 하단 보석 5칸 게이지 + 100% 펄스) — 2026-12-28 UI 리팩토링 2: 하단 메뉴 "캐릭터" 아이콘 위 둥근 고리로 옮겼다(ui/battleSlim1228.css, --fill).
          덜 찬 동안엔 손가락이 통과해 캐릭터 탭이 눌리고, 다 차면 빛나며 "변신" 글자 */}
      {(() => {
        const awkBtn = (
        <button ref={awkRef} type="button" className="td-awaken td-ignore" data-ready="0" data-on="0" data-gems="0" data-form="khan" data-no-haptic="" aria-label="칸 각성"
          onPointerDown={(e) => { e.stopPropagation(); if (e.currentTarget.dataset.on === "1") return; if (awaken(simRef.current)) haptic("heavy"); else { haptic("press"); const b = e.currentTarget; b.classList.remove("td-deny"); void b.offsetWidth; b.classList.add("td-deny"); } }}>
          <span aria-hidden="true">✦</span>
          <small>각성</small>
          <i className="td-awk-gems" aria-hidden="true"><b /><b /><b /><b /><b /></i>
        </button>
        );
        return navHost ? createPortal(awkBtn, navHost) : awkBtn;
      })()}
      {/* 스테이지별 NPC (2026-12-23) — 맵 좌측 안전 자리에 상주, 누르면 지역 NPC 퀘스트 오픈 */}
      {props.onNpcClick && (() => {
        const npc = stageNpcFor(props.stage ?? 1), art = assetUrl(npcArtPath(npc.id));
        return (
          <>
            {/* 돌발 퀘스트 단추 — 퀘스트(보상 · 알림) 창과 따로, 이 지역 NPC 가 주는 퀘스트만 연다 */}
            <button
              type="button"
              className={`td-stage-npc td-ignore ${props.npcHasClaimable ? "is-claimable" : ""}`}
              data-npc={npc.id}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => { e.stopPropagation(); props.onNpcClick?.(); }}
              aria-label={`돌발 퀘스트 · ${npc.name} (${npc.role})`}
              title={`${npc.name} · ${npc.greeting}`}
            >
              {/* 눌러야 할 때(받을 보상이 있을 때)만 "!" — 늘 붙어 있으면 안내가 하나 더 느는 셈이다(2026-12-28 자체평가 2번) */}
              {props.npcHasClaimable && <i className="td-npc-mark" aria-hidden="true">!</i>}
              <span className="td-npc-portrait" aria-hidden="true"><img src={art} alt="" draggable={false} /></span>
              <small>돌발 퀘스트</small>
            </button>
            {/* 맵 위 NPC — 걸어가 닿으면 "말 걸기"가 뜬다. 멀리서 누르면 돌발 퀘스트 창이 열린다 */}
            <button
              ref={npcEl}
              type="button"
              className="td-world-npc td-ignore"
              data-npc={npc.id}
              data-on="0"
              data-near="0"
              data-pending={props.npcTalkPending ? "1" : "0"}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => { e.stopPropagation(); if (npcEl.current?.dataset.near === "1") props.onNpcTalk?.(); else props.onNpcClick?.(); }}
              aria-label={`${npc.name} 에게 말 걸기`}
            >
              {props.npcTalkPending && <i className="td-wn-mark" aria-hidden="true">!</i>}
              <b className="td-wn-talk">말 걸기</b>
              <img className="td-wn-art" src={art} alt="" draggable={false} />
              <small className="td-wn-name">{npc.name}</small>
            </button>
            <div ref={npcArrow} className="td-npc-arrow td-ignore" data-on="0" aria-hidden="true"><i /></div>
          </>
        );
      })()}
    </>
  );
});
