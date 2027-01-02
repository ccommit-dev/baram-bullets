import { emptyHuntMods, normalizeHuntMods, type HuntMods } from "./huntPerks";
import { ALLIES_ON } from "../progression/contentCut";
import { NEW_ALLIES, newAllyBaseCost, newAllyBaseDps, preRebalanceBaseCost, preRebalanceBaseDps, type NewAllyId } from "./allyRoster";
import { emptyAcorns, normalizeAcorns, type AcornState } from "./acorns";
import { emptyQuests, normalizeQuests, type QuestState } from "./quests";
import { emptyUrgent, normalizeUrgent, type UrgentState } from "./urgent";
import { assetUrl } from "../asset";
import { skinTable, skinText } from "../skin/skinPack";
import { GEM_UNIT } from "../economy/units";
import { huntBossVariant, huntMonsterVariant } from "./bestiary";

export type TitanHeroId =
  | "mia"
  | "leon"
  | "sera"
  | "garen"
  | "ari"
  | "nox"
  | "luna"
  | "volt"
  // 얼터너티브 동료 (CRUMBLE_GAP §9) — 기존 동료의 재해석 버전, 상점 전용
  | "mia_dark"
  | "sera_light"
  | "pyro" | "marina" | "terra" | "zephyr" | "bronn"
  | "iris" | "cain" | "sylph" | "orion" | "ember"
  // 동료 3배 (2026-10-27) — 새 40명은 titans/allyRoster.ts
  | NewAllyId;

export type TitanSkillId =
  | "strike" | "crit" | "clone" | "warcry" | "steel"
  | "pierce" | "frostEdge" | "emberCut"
  | "waterStep" | "stoneGuard" | "galeChain"
  | "thunderLink" | "bloodMoon" | "dragonBreath"
  | "meteor" | "tidalBurst" | "voidFinish"
  | "focus" | "guardianSoul" | "elementalMastery";
export type TitanSkillSlot = "starter" | "linkA" | "linkB" | "finisher" | "passive";

export type TitanMonsterKind = "slime" | "goblin" | "wolf" | "ogre" | "dragon" | "boss";

export type HuntingAreaDef = {
  id: string;
  name: string;
  stageFrom: number;
  stageTo: number;
  normalKinds: Exclude<TitanMonsterKind, "boss">[];
  bossName: string;
  rewardMultiplier: number;
  sky: string;
  ground: string;
  accent: string;
  background: string;
  /** 바닥 그림(2026-11-19 리소스 피드백 ②) — art-gen/blender/hunt_ground.py → scripts/assemble-hunt-ground.mjs */
  groundArt: string;
};

// 60일(두 달) 플레이타임 기준 10지역 · 120스테이지(일반 + 어려움 240단) 확장 (2026-12-31)
// 1~5지역 경계(1~5, 6~10, 11~15, 16~23, 24~35)를 유지해 초반 해금/튜토리얼/CI 곡선을 보존하고 6~10지역을 확장한다.
export const HUNTING_AREAS: HuntingAreaDef[] = skinTable<HuntingAreaDef[]>([
  { id: "meadow", name: "새벽 초원", stageFrom: 1, stageTo: 5, normalKinds: ["slime", "goblin"], bossName: "이끼 골렘", rewardMultiplier: 1, sky: "#155e75", ground: "#166534", accent: "#67e8f9", background: assetUrl("titans/backgrounds/meadow.webp"), groundArt: assetUrl("titans/backgrounds/ground-meadow.webp") },
  { id: "forest", name: "고비 사막", stageFrom: 6, stageTo: 10, normalKinds: ["goblin", "wolf"], bossName: "사막 전갈왕", rewardMultiplier: 1.45, sky: "#1e3a5f", ground: "#14532d", accent: "#a7f3d0", background: assetUrl("titans/backgrounds/forest.webp"), groundArt: assetUrl("titans/backgrounds/ground-forest.webp") },
  { id: "ruins", name: "알타이 설산", stageFrom: 11, stageTo: 15, normalKinds: ["wolf", "ogre"], bossName: "설산 늑대왕", rewardMultiplier: 2.05, sky: "#7f1d1d", ground: "#451a03", accent: "#fdba74", background: assetUrl("titans/backgrounds/ruins.webp"), groundArt: assetUrl("titans/backgrounds/ground-ruins.webp") },
  { id: "volcano", name: "카라코룸 성채", stageFrom: 16, stageTo: 23, normalKinds: ["ogre", "dragon"], bossName: "강철 투구왕", rewardMultiplier: 3.1, sky: "#7c2d12", ground: "#3f1d16", accent: "#fb7185", background: assetUrl("titans/backgrounds/volcano.webp"), groundArt: assetUrl("titans/backgrounds/ground-volcano.webp") },
  { id: "abyss", name: "하늘 진영", stageFrom: 24, stageTo: 35, normalKinds: ["dragon", "wolf", "ogre"], bossName: "먹구름 카라부란", rewardMultiplier: 5, sky: "#312e81", ground: "#1e1b4b", accent: "#c4b5fd", background: assetUrl("titans/backgrounds/abyss.webp"), groundArt: assetUrl("titans/backgrounds/ground-abyss.webp") },
  { id: "steppe2", name: "황혼의 대초원", stageFrom: 36, stageTo: 48, normalKinds: ["wolf", "goblin", "ogre"], bossName: "황혼 기병대장", rewardMultiplier: 7.4, sky: "#4c1d95", ground: "#1e3a2f", accent: "#f59e0b", background: assetUrl("titans/backgrounds/meadow.webp"), groundArt: assetUrl("titans/backgrounds/ground-meadow.webp") },
  { id: "desert2", name: "붉은 모래 협곡", stageFrom: 49, stageTo: 62, normalKinds: ["ogre", "wolf", "dragon"], bossName: "적사 폭군", rewardMultiplier: 11, sky: "#7c2d12", ground: "#431407", accent: "#fb923c", background: assetUrl("titans/backgrounds/forest.webp"), groundArt: assetUrl("titans/backgrounds/ground-forest.webp") },
  { id: "tundra", name: "혹한의 빙하령", stageFrom: 63, stageTo: 78, normalKinds: ["wolf", "ogre", "dragon"], bossName: "서리 거인왕", rewardMultiplier: 16.5, sky: "#0f172a", ground: "#1e293b", accent: "#38bdf8", background: assetUrl("titans/backgrounds/ruins.webp"), groundArt: assetUrl("titans/backgrounds/ground-ruins.webp") },
  { id: "citadel", name: "검은 칸의 성채", stageFrom: 79, stageTo: 98, normalKinds: ["ogre", "dragon"], bossName: "흑철 대칸", rewardMultiplier: 24, sky: "#450a0a", ground: "#271414", accent: "#f43f5e", background: assetUrl("titans/backgrounds/volcano.webp"), groundArt: assetUrl("titans/backgrounds/ground-volcano.webp") },
  { id: "sky", name: "영원한 천공왕좌", stageFrom: 99, stageTo: 9999, normalKinds: ["dragon", "ogre", "wolf"], bossName: "태초의 폭풍룡", rewardMultiplier: 36, sky: "#1e1b4b", ground: "#0f172a", accent: "#e879f9", background: assetUrl("titans/backgrounds/abyss.webp"), groundArt: assetUrl("titans/backgrounds/ground-abyss.webp") },
]);

export function huntingArea(stage: number): HuntingAreaDef {
  return HUNTING_AREAS.find((area) => stage >= area.stageFrom && stage <= area.stageTo) ?? HUNTING_AREAS[HUNTING_AREAS.length - 1];
}

export type TitanHeroDef = {
  id: TitanHeroId;
  name: string;
  role: string;
  unlockStage: number;
  baseCost: number;
  baseDps: number;
  hue: number;
  feature: string;
  attackType: string;
  attackInterval: number;
};

export type TitanSkillDef = {
  id: TitanSkillId;
  name: string;
  desc: string;
  slot: TitanSkillSlot;
  element: "blade" | "wind" | "fire" | "earth" | "light";
  learnSpCost: number;
  learnCoreCost: number;
  maxLevel: number;
  cooldownSec: number;
  durationSec: number;
};

/** 사냥 이어 하기 (2026-12-30) — TitansSave.huntResume */
export type HuntResume = { stage: number; wave: number; awk: number; focus: number };
function normalizeHuntResume(v: unknown): HuntResume | null {
  if (!v || typeof v !== "object") return null;
  const r = v as Record<string, unknown>;
  const num = (x: unknown) => (typeof x === "number" && Number.isFinite(x) ? x : NaN);
  const stage = Math.floor(num(r.stage)), wave = Math.floor(num(r.wave));
  if (!(stage >= 1) || !(wave >= 1)) return null;
  const frac = (x: unknown) => { const n = num(x); return n > 0 ? Math.min(1, Math.round(n * 1000) / 1000) : 0; };
  return { stage, wave: Math.min(99, wave), awk: frac(r.awk), focus: frac(r.focus) };
}

export type TitansSave = {
  gold: number;
  stage: number;
  bestStage: number;
  swordLevel: number;
  /** 장비 숙련 — 무기·견갑 + 파츠 4종(투구·갑옷·장갑·신발, 2026-10-14 equipment/parts) */
  equipmentTraining: { weaponMastery: number; shoulderMastery: number; helmetMastery: number; armorMastery: number; glovesMastery: number; bootsMastery: number };
  skillInventory: {
    learned: TitanSkillId[];
    levels: Record<TitanSkillId, number>;
    equipped: Partial<Record<TitanSkillSlot, TitanSkillId>>;
    skillCores: number;
    /** 무기별 스킬 세트 (2026-10-27, "변하는 무기마다 스킬도 무기에 따라 설정할 수 있게") — 무기를 바꾸면 equipped 와 맞바꾼다 */
    loadouts?: Partial<Record<"sword" | "spear" | "bow" | "staff", Partial<Record<TitanSkillSlot, TitanSkillId>>>>;
    /** 지금 equipped 가 어느 무기의 세트인가 — 장착 무기와 다르면 사냥터가 맞바꾼다(대장간에서 무기를 바꿔도 따라온다) */
    loadoutKind?: "sword" | "spear" | "bow" | "staff";
    /** 스킬 카드 (2026-10-28 상점 스킬 뽑기 · titans/skillGacha.ts) — 안 배운 스킬은 1장으로 배우고, 배운 스킬은 소진해 Lv +1 */
    copies?: Partial<Record<TitanSkillId, number>>;
  };
  heroes: Record<TitanHeroId, number>;
  /** 은퇴한 동료·스킬의 환불 — 진행도(보석·SP)에 아직 안 얹은 것. TitansGame 부팅이 얹고 비운다 */
  pendingRefund: { gems: number; sp: number } | null;
  /** 동료 값 조정 다시 계산 표시 (2026-10-27) — 1 이면 끝. 없으면(옛 저장) normalizeTitansSave 가 한 번 다시 계산한다 */
  allyRebalance?: number;
  /** 골드 단위 판 (2026-11-10, GOLD_UNIT_VERSION) — 없거나 낮으면 옛 단위 골드 */
  goldUnit?: number;
  /** 보석 단위 판(economy/units GEM_UNIT) — 없으면 예전 단위: 남은 은퇴 환불(pendingRefund.gems)을 한 번 ÷10 */
  gemUnit?: number;
  /** 다시 계산 결과 안내 — TitansGame 부팅이 알리고 비운다 */
  rebalanceNotice?: { gold: number; changes: { id: TitanHeroId; from: number; to: number }[] } | null;
  totalKills: number;
  totalTaps: number;
  /** QoL — 스킬 자동 시전 (쿨타임 찬 액티브를 자동 사용) */
  autoSkill: boolean;
  /** QoL — 평타 자동 (2026-12-21, 사용자: "auto에 단순 물리, 스킬 auto를 분리"). 끄면 위에서 보기 공격 단추를 누르는 동안만 쳤다. 옛 저장은 켬.
   *  2026-12-30 라이브 점검 1번부터 평타는 늘 자동이라 읽지 않는다(값은 옛 판 호환으로 남긴다) */
  autoAttack: boolean;
  /** QoL — 전투 배속. 공격·보스 타이머·쿨타임에 대칭 적용이라 밸런스 중립 */
  battleSpeed: 1 | 2;
  /** 사냥 이어 하기 (2026-12-30 라이브 점검 2번: 새로 고침하면 층 안 진행 3/10 → 1/10 · 각성 · 집중 게이지가 0) — 마지막 일반 몬스터의 층 · 번째와
   *  각성 · 집중 게이지(0~1). 부팅 때 같은 층이면 그 몬스터부터, 게이지는 층과 상관없이 되살린다. 대장 · 특수 대결은 담지 않는다. 없으면 null(처음 · 환생 뒤) */
  huntResume: HuntResume | null;
  lastActiveAt: number;
  /** 사냥 강화 (2026-10-08, titans/huntPerks.ts) — 지역 안에서 쌓이는 런 효과. 새 지역·환생에 비워진다 */
  huntMods: HuntMods;
  /** 아직 안 고른 사냥 강화 선택권 — 보스 처치마다 +1, 최대 HUNT_PICK_CAP */
  huntPicks: number;
  /** 도토리 탄약 합성 (2026-10-22, titans/acorns.ts) */
  acorns: AcornState;
  /** 번개 강화를 없애며 돌려준 골드 — TitansGame 부팅이 한 번 알리고 비운다 (2026-10-28, 사용자: "번개장비는 뭔지모르겠어 삭제") */
  lightningRefund?: number;
  /** 지역 문에 막힌 채 지역 대장을 잡아 둔 층(2026-12-31 라이브 재테스트) — 나담으로 다음 지역이 열리면 TitansGame 부팅이 그다음 층에서 이어 가고 0 으로 비운다 */
  gateCleared?: number;
  /** 퀘스트 — 시간마다 골드 (titans/quests.ts, 2026-10-26) · 환생하면 첫 줄 Lv.1 로 */
  quests: QuestState;
  /** 마감형 긴급 의뢰 (titans/urgent.ts) — 하루 최대 3회(접속 · 방치 정산 · 대장 3회), 15분 마감 */
  urgent: UrgentState;
};

export const MOBS_PER_STAGE = 10;
export const BOSS_TIME_SEC = 30;
/** 대장전 최소 길이(2027-01-02, 사용자: "보스들이 너무빨리죽음 최소 15초는 걸리게") — BOSS_TIME_SEC 는 실패하는 상한뿐이라 하한이 없었다 */
export const MIN_BOSS_FIGHT_SEC = 15;

/**
 * 은퇴한 동료·스킬 (2026-10-01) — 역할·속성이 겹쳐 "무분별하게 많다"고 지적된 것들. 타입과 표(ALLY_ROLE 등)는 남겨
 * 예전 저장을 읽되, 로스터(HEROES)·뽑기·상점·도감·스킨에서는 뺀다. 보유분은 normalizeTitansSave 가 환불로 바꾼다.
 *   동료 13 남김: 근딜 미아·아리·녹스·파이로 / 원딜 레온·세라·볼트·오리온·엠버 / 탱커 가렌·브론 / 힐러 루나·마리나
 *   스킬 12 남김: 시동기 3 (기본·화상·빙결) · 연계 A 2 (치명·동료) · 연계 B 2 (분신·동료) · 마무리 2 (한 방·처형) · 패시브 3 (탭·보스 시간·동료)
 */
export const RETIRED_ALLY_IDS: readonly TitanHeroId[] = ["cain", "mia_dark", "zephyr", "iris", "terra", "sylph", "sera_light"];
export const RETIRED_SKILL_IDS: readonly TitanSkillId[] = ["pierce", "waterStep", "galeChain", "bloodMoon", "dragonBreath", "warcry", "tidalBurst", "focus"];
/** 은퇴 동료 보유분 환불(보석) — 등급별 + 상점 동료는 산 값 */
export const RETIRED_ALLY_REFUND_GEMS: Record<"R" | "SR" | "SSR", number> = { R: 10, SR: 20, SSR: 40 };   // 보석 ÷10 (2026-11-18, economy/units)
/** 은퇴 동료의 등급·상점가 — allies.ts 의 표와 같아야 한다 (verify-systems 대조). allies 가 이 파일을 타입으로만 쓰므로 순환을 피해 여기 둔다 */
export const RETIRED_ALLY_RARITY: Partial<Record<TitanHeroId, "R" | "SR" | "SSR">> = { cain: "SSR", mia_dark: "SR", zephyr: "SR", iris: "SSR", terra: "SR", sylph: "SSR", sera_light: "SSR" };
export const RETIRED_ALLY_SHOP_GEMS: Partial<Record<TitanHeroId, number>> = { mia_dark: 60, sera_light: 110 };

/** 전체 정의(은퇴 포함) — 저장 이관·환불이 읽는다 */
export const ALL_HEROES: TitanHeroDef[] = [
  {
    id: "mia",
    name: "스카우트 미아",
    role: "기본 동료 DPS",
    unlockStage: 1,
    baseCost: 50,
    baseDps: 1.2,
    hue: 195,
    feature: "빠른 단검 연타 · 일반 몬스터 특화", attackType: "근접 2연격", attackInterval: .72,
  },
  {
    id: "leon",
    name: "궁수 레온",
    role: "원거리 지속딜",
    unlockStage: 3,
    baseCost: 230,
    baseDps: 6,
    hue: 145,
    feature: "약점 표식: 보스 약점 창 +2초", attackType: "원거리 화살", attackInterval: 1.05,
  },
  {
    id: "sera",
    name: "마법사 세라",
    role: "마법 광역딜",
    unlockStage: 6,
    baseCost: 950,
    baseDps: 28,
    hue: 280,
    feature: "마력탄 폭발로 범위 피해", attackType: "범위 마법", attackInterval: 1.3,
  },
  {
    id: "garen",
    name: "기사 가렌",
    role: "전열 탱커형 딜",
    unlockStage: 10,
    baseCost: 3_600,
    baseDps: 120,
    hue: 42,
    feature: "느리지만 묵직한 대검 내려찍기", attackType: "중량 근접", attackInterval: 1.55,
  },
  {
    id: "ari",
    name: "용기사 아리",
    role: "화염 돌진",
    unlockStage: 16,
    baseCost: 15_500,
    baseDps: 620,
    hue: 12,
    feature: "화염 창으로 지속 피해 부여", attackType: "화염 돌진", attackInterval: 1.15,
  },
  {
    id: "nox",
    name: "암살자 녹스",
    role: "치명 특화",
    unlockStage: 24,
    baseCost: 65_000,
    baseDps: 3_200,
    hue: 310,
    feature: "치명 연계: 치명 스킬 명중 뒤 +30% 추가 타", attackType: "치명 연격", attackInterval: .62,
  },
  // luna·volt는 상점 전용 동료 — unlockStage 대신 보석 구매로 해금된다 (allies.ts 참조).
  // unlockStage 9999는 "스테이지로는 열리지 않음"의 표기.
  {
    id: "luna",
    name: "성기사 루나",
    role: "광역 성광 · 실드",
    unlockStage: 9999,
    baseCost: 18_500,
    baseDps: 1_100,
    hue: 48,
    feature: "성광 결박: 빙결 지속 +30%", attackType: "광역 성광", attackInterval: 1.4,
  },
  {
    id: "volt",
    name: "기계공 볼트",
    role: "포탑 지속딜",
    unlockStage: 9999,
    baseCost: 4_700,
    baseDps: 210,
    hue: 200,
    feature: "자동 포탑을 설치해 지속 사격", attackType: "포탑 사격", attackInterval: .9,
  },
  // 얼터너티브 동료 (§9) — 기존 로스터의 팔레트 재해석. 별도 성급을 갖는 독립 동료다.
  {
    id: "mia_dark",
    name: "흑화 미아",
    role: "심연 연격 딜러",
    unlockStage: 9999,
    baseCost: 8_500,
    baseDps: 380,
    hue: 265,
    feature: "어둠에 물든 단검 — 연격이 그림자 잔상을 남긴다", attackType: "근접 2연격", attackInterval: .68,
  },
  {
    id: "sera_light",
    name: "성광 세라",
    role: "광역 성광 폭발",
    unlockStage: 9999,
    baseCost: 21_000,
    baseDps: 1_250,
    hue: 50,
    feature: "빛으로 재해석된 마력탄 — 광역 성광 폭발", attackType: "범위 성광", attackInterval: 1.25,
  },
  { id:"pyro", name:"화염검 파이로", role:"화염 근접 딜러", unlockStage:8, baseCost:1_750, baseDps:55, hue:12, feature:"화상 중첩: 화상 틱 피해 ×1.5", attackType:"화염 쌍검", attackInterval:.78 },
  // 마리나 · 오리온 (2026-10-27 난이도 감사): 마리나는 12층 동료 중 가장 약해 아무도 안 쓰고(95 — 10층 가렌의 0.8배), 오리온은 30층에 34층 실프의 2.7배라
  // 30~40층을 혼자 건너뛰게 했다 → 마리나 ×2 · 오리온 ×0.4. 값도 같은 배율이라 골드 효율(EFF_PTS 기준점)은 그대로
  { id:"marina", name:"파도사제 마리나", role:"회복 지원", unlockStage:12, baseCost:5_300, baseDps:190, hue:195, feature:"아군 회복과 물 보호막", attackType:"수류 마법", attackInterval:1.45 },
  { id:"terra", name:"대지방패 테라", role:"전열 탱커", unlockStage:14, baseCost:4_700, baseDps:180, hue:82, feature:"공격을 막고 지진 반격", attackType:"방패 강타", attackInterval:1.6 },
  { id:"zephyr", name:"바람궁수 제피르", role:"고속 원거리", unlockStage:18, baseCost:17_000, baseDps:720, hue:155, feature:"관통 화살 연속 사격", attackType:"질풍 화살", attackInterval:.68 },
  { id:"bronn", name:"용암기사 브론", role:"중갑 근접", unlockStage:22, baseCost:35_000, baseDps:1_650, hue:25, feature:"피격 시 용암 반격", attackType:"용암 대검", attackInterval:1.35 },
  { id:"iris", name:"빙결술사 아이리스", role:"제어 원거리", unlockStage:26, baseCost:84_000, baseDps:4_300, hue:205, feature:"적 공격 속도를 낮추는 빙결", attackType:"빙결 창", attackInterval:1.18 },
  { id:"cain", name:"뇌광검 카인", role:"치명 근접", unlockStage:30, baseCost:210_000, baseDps:11_500, hue:55, feature:"치명타마다 연쇄 번개", attackType:"뇌광 발도", attackInterval:.58 },
  { id:"sylph", name:"정령왕 실프", role:"바람 지원", unlockStage:34, baseCost:470_000, baseDps:28_000, hue:135, feature:"파티 공격 속도 강화", attackType:"정령 탄환", attackInterval:.82 },
  { id:"orion", name:"성창 오리온", role:"보스 전문", unlockStage:30, baseCost:460_000, baseDps:30_000, hue:225, feature:"성창: 보스에게 피해 +15%", attackType:"성창 투척", attackInterval:1.05 },
  { id:"ember", name:"불사조 엠버", role:"전설 광역 딜러", unlockStage:48, baseCost:2_800_000, baseDps:210_000, hue:350, feature:"전장을 태우는 불사조 폭발", attackType:"불사조 강하", attackInterval:1.3 },
];

// 동료 3배 (2026-10-27) — 새 40명. 열리는 층 · 힘은 allyRoster(기존 동료의 층별 곡선 × 등급 배율)
ALL_HEROES.push(...NEW_ALLIES.map((d): TitanHeroDef => ({
  id: d.id, name: d.name, role: d.feature, unlockStage: d.shop ? 9999 : d.stage, baseCost: newAllyBaseCost(d), baseDps: newAllyBaseDps(d),
  hue: d.hue, feature: d.feature, attackType: d.attackType, attackInterval: d.attackInterval,
})));

/** 로스터 — 은퇴 동료를 뺀 것 */
export const HEROES: TitanHeroDef[] = ALL_HEROES.filter((h) => !RETIRED_ALLY_IDS.includes(h.id));

export const ALL_SKILLS: TitanSkillDef[] = skinTable<TitanSkillDef[]>([
  // 설명은 titans/skills.ts SKILL_EFFECTS의 실제 효과와 1:1로 맞춘다 — 숫자는 카드가 skillEffectLabel로 보여준다.
  // 2026-10-07 비버 키우기: 이름만 북·도토리·댐 테마로 (id · 효과 · 수치 불변 — 저장 호환)
  // 2026-10-28 (사용자: "스킬에 북 내용 모두 바뀐 장비 버전으로") — 무기가 북에서 검 · 창 · 활 · 지팡이로 바뀌어 북 · 박자 · 합주 이름을 걷었다(id 그대로)
  // ── 시동기 4종: 탭 배율 단발 + 서로 다른 부가 효과 ──
  { id: "strike", name: "도토리 일격", desc: "장착 무기로 한 방 치는 기본 시동기", slot: "starter", element: "blade", learnSpCost: 2, learnCoreCost: 0, maxLevel: 20, cooldownSec: 8, durationSec: 0 },
  { id: "pierce", name: "통나무 관통", desc: "가장 강한 단발 시동기 — 무기로 꿰뚫는다", slot: "starter", element: "blade", learnSpCost: 3, learnCoreCost: 1, maxLevel: 20, cooldownSec: 10, durationSec: 0 },
  { id: "emberCut", name: "불꽃 장작 타", desc: "타격 후 화상으로 초당 탭 피해. 얼음 물방울과 함께 쓰면 열충격(탭 ×6)", slot: "starter", element: "fire", learnSpCost: 4, learnCoreCost: 1, maxLevel: 20, cooldownSec: 9, durationSec: 5 },
  { id: "frostEdge", name: "얼음 물방울", desc: "타격 후 빙결로 보스 제한시간 정지. 불꽃 장작 타와 함께 쓰면 열충격(탭 ×6)", slot: "linkA", element: "wind", learnSpCost: 4, learnCoreCost: 1, maxLevel: 20, cooldownSec: 11, durationSec: 4 },
  // ── 연계 A 4종: 치명 · 짧은 치명 · 동료 강화 · 영웅 가속 ──
  { id: "crit", name: "급소 노리기", desc: "치명 확률 대폭 상승", slot: "linkA", element: "wind", learnSpCost: 4, learnCoreCost: 1, maxLevel: 20, cooldownSec: 22, durationSec: 8 },
  { id: "waterStep", name: "물수제비 스텝", desc: "짧고 자주 — 치명 확률 상승", slot: "linkA", element: "wind", learnSpCost: 5, learnCoreCost: 1, maxLevel: 20, cooldownSec: 18, durationSec: 7 },
  { id: "stoneGuard", name: "댐 방벽 함성", desc: "동료 전원의 공격력 강화", slot: "linkA", element: "earth", learnSpCost: 6, learnCoreCost: 2, maxLevel: 20, cooldownSec: 21, durationSec: 9 },
  { id: "galeChain", name: "급류 연타", desc: "영웅 자동 공격 속도 2배", slot: "linkA", element: "wind", learnSpCost: 7, learnCoreCost: 2, maxLevel: 20, cooldownSec: 16, durationSec: 6 },
  // ── 연계 B 4종: 분신 · 동료 번개 · 강한 분신 · 보스 화상 ──
  { id: "clone", name: "불씨 분신 공격", desc: "분신이 같은 무기로 함께 쳐 탭 피해 2배", slot: "linkB", element: "fire", learnSpCost: 6, learnCoreCost: 2, maxLevel: 20, cooldownSec: 30, durationSec: 10 },
  { id: "thunderLink", name: "번개 결속", desc: "동료 공격에 번개를 실어 피해 상승", slot: "linkB", element: "light", learnSpCost: 8, learnCoreCost: 2, maxLevel: 20, cooldownSec: 25, durationSec: 9 },
  { id: "bloodMoon", name: "붉은 달 연격", desc: "짧고 강한 분신 — 탭 피해 2.4배", slot: "linkB", element: "blade", learnSpCost: 9, learnCoreCost: 3, maxLevel: 20, cooldownSec: 28, durationSec: 8 },
  { id: "dragonBreath", name: "용암 숨결", desc: "보스 전용 화상 — 초당 탭 피해 ×10", slot: "linkB", element: "fire", learnSpCost: 10, learnCoreCost: 3, maxLevel: 20, cooldownSec: 30, durationSec: 10 },
  // ── 마무리 4종: 파티 고무 · 최대 단발 · 빙결 · 처형 ──
  { id: "warcry", name: "별빛 함성 일격", desc: "마무리 타격 후 동료를 고무한다", slot: "finisher", element: "light", learnSpCost: 9, learnCoreCost: 3, maxLevel: 20, cooldownSec: 40, durationSec: 12 },
  { id: "meteor", name: "도토리 유성우", desc: "가장 강한 단발 마무리", slot: "finisher", element: "fire", learnSpCost: 12, learnCoreCost: 4, maxLevel: 20, cooldownSec: 38, durationSec: 0 },
  { id: "tidalBurst", name: "댐 수문 개방", desc: "타격 후 빙결 — 보스 제한시간 정지", slot: "finisher", element: "wind", learnSpCost: 12, learnCoreCost: 4, maxLevel: 20, cooldownSec: 36, durationSec: 4 },
  { id: "voidFinish", name: "가시덤불 처형", desc: "보스 HP 30% 미만이면 처형 배율", slot: "finisher", element: "blade", learnSpCost: 15, learnCoreCost: 5, maxLevel: 20, cooldownSec: 42, durationSec: 0 },
  // ── 패시브 4종: 탭 · 치명 · 보스 시간 · 동료 ──
  { id: "steel", name: "단단한 앞니", desc: "탭 피해 상시 증가", slot: "passive", element: "earth", learnSpCost: 5, learnCoreCost: 1, maxLevel: 20, cooldownSec: 0, durationSec: 0 },
  { id: "focus", name: "무기 집중", desc: "치명 확률 상시 증가", slot: "passive", element: "blade", learnSpCost: 7, learnCoreCost: 2, maxLevel: 20, cooldownSec: 0, durationSec: 0 },
  { id: "guardianSoul", name: "댐지기의 혼", desc: "보스 제한시간 상시 연장", slot: "passive", element: "earth", learnSpCost: 8, learnCoreCost: 2, maxLevel: 20, cooldownSec: 0, durationSec: 0 },
  { id: "elementalMastery", name: "숲의 공명", desc: ALLIES_ON ? "동료 피해 상시 증가" : "탭 피해 상시 증가", slot: "passive", element: "light", learnSpCost: 10, learnCoreCost: 3, maxLevel: 20, cooldownSec: 0, durationSec: 0 },
]);

/** 스킬 목록 — 은퇴 스킬을 뺀 것 */
export const SKILLS: TitanSkillDef[] = ALL_SKILLS.filter((s) => !RETIRED_SKILL_IDS.includes(s.id));

export function emptySkillLevels(): Record<TitanSkillId, number> { return Object.fromEntries(SKILLS.map((skill) => [skill.id, 0])) as Record<TitanSkillId, number>; }
export function defaultSkillInventory(): TitansSave["skillInventory"] { return { learned: ["strike"], levels: { ...emptySkillLevels(), strike: 1 }, equipped: { starter: "strike" }, skillCores: 0 }; }

export function emptyHeroLevels(): Record<TitanHeroId, number> {
  return Object.fromEntries(HEROES.map((hero) => [hero.id, 0])) as Record<TitanHeroId, number>;
}

export function defaultTitansSave(): TitansSave {
  return {
    gold: 0,
    stage: 1,
    bestStage: 1,
    swordLevel: 1,
    equipmentTraining: { weaponMastery: 1, shoulderMastery: 0, helmetMastery: 0, armorMastery: 0, glovesMastery: 0, bootsMastery: 0 },
    skillInventory: defaultSkillInventory(),
    heroes: emptyHeroLevels(),
    pendingRefund: null,
    allyRebalance: ALLY_REBALANCE_VERSION,
    goldUnit: GOLD_UNIT_VERSION,
    gemUnit: 1,
    rebalanceNotice: null,
    totalKills: 0,
    totalTaps: 0,
    autoSkill: false,
    autoAttack: true,
    battleSpeed: 1,
    huntResume: null,
    lastActiveAt: Date.now(),
    huntMods: emptyHuntMods(),
    huntPicks: 0,
    acorns: emptyAcorns(),
    lightningRefund: 0,
    gateCleared: 0,
    quests: emptyQuests(),
    urgent: emptyUrgent(),
  };
}

export function normalizeTitansSave(value: Partial<TitansSave> | null): TitansSave {
  const base = defaultTitansSave();
  if (!value) return base;
  const n = (v: unknown, fallback: number, max = 1e15) =>
    typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : fallback;
  const heroes = emptyHeroLevels();
  for (const h of HEROES) {
    heroes[h.id] = n(value.heroes?.[h.id], 0, 9999);
  }
  // 동료 값 조정 (2026-10-27 난이도 감사: 오리온 ×0.4 · 새 40명 두 층 아래 곡선) — 값이 내려간 동료는 다시 레벨을 맞춘다.
  // 판 2 (같은 날 아쉬운 점 "다시 계산해도 완전히 회복되진 않아요"): 쓴 골드로 오를 레벨과 예전 힘 이상이 되는 레벨 중 큰 쪽.
  // 골드 쪽이 크면 남는 골드도 돌려준다. 판 1 로 이미 다시 계산된 저장(골드 기준)은 원래 레벨을 거꾸로 찾아 힘 기준까지 올린다(골드는 그대로)
  let rebalanceGold = 0;
  const rebalanceChanges: { id: TitanHeroId; from: number; to: number }[] = [];
  const doneVersion = value.allyRebalance ?? 0;
  if (doneVersion < ALLY_REBALANCE_VERSION) {
    for (const h of HEROES) {
      const old = PRE_REBALANCE_BASE_COST[h.id], oldDps = PRE_REBALANCE_BASE_DPS[h.id];
      if (old === undefined || oldDps === undefined || old <= h.baseCost || heroes[h.id] <= 1) continue;
      const from = heroes[h.id];
      // 판 2 저장(예전 힘 '이상'으로 이미 올림)은 그대로 — 레벨을 깎지 않는다
      if (doneVersion === 2) continue;
      // 판 1 저장: 지금 레벨 = 골드 기준 레벨 → 그 레벨이 나오는 원래 레벨 중 가장 높은 것
      // 판 3 저장: 지금 레벨 = 예전 힘에 '가장 가까운' 레벨 → 같은 방법으로 원래 레벨을 찾는다(가장 높은 쪽 — 플레이어에게 유리하게)
      let orig = from;
      if (doneVersion === 1 || doneVersion === 3) { orig = 1; for (let l = 2; l <= from; l += 1) if (relevelAlly(old, h.baseCost, l, oldDps, h.baseDps, doneVersion === 3, true).level <= from) orig = l; else break; }
      const r = relevelAlly(old, h.baseCost, orig, oldDps, h.baseDps);
      const to = Math.max(from, r.level);
      // 판 1 은 남는 골드를 이미 돌려줬다 — 그 골드는 그대로 가진다(판 4, 2026-10-28 사용자: "예전 힘 이상 + 골드 유지").
      // 판 3 은 판 1 저장의 환급 골드를 거뒀다 — 거뒀을 수 있는 경우(가까운 레벨 > 골드 레벨)엔 그 골드를 다시 돌려준다.
      //   판 3 안내는 한 번 보여 주고 지워져 판 0 · 판 1 출신을 가를 수 없다 — 판 0 출신도 같은 액수를 받는다(유리한 쪽)
      const goldOnly = relevelAlly(old, h.baseCost, orig, oldDps, h.baseDps, false);
      const gold = doneVersion === 0 ? r.gold : doneVersion === 3 && relevelAlly(old, h.baseCost, orig, oldDps, h.baseDps, true, true).level > goldOnly.level ? goldOnly.gold : 0;
      if (to === from && gold <= 0) continue;
      rebalanceChanges.push({ id: h.id, from, to });
      heroes[h.id] = to;
      rebalanceGold += gold;
    }
  }
  // 골드 단위 낮추기 (GOLD_UNIT_VERSION) — 옛 단위 저장의 가진 골드는 지금 층의 낮춤 배수로 한 번 바꾼다(같은 시간 사냥 몫). 새 단위 저장(goldUnit ≥ 판)은 그대로.
  // 동료 값 조정 환급(relevelAlly) · 번개 환급은 옛 곡선으로 센 옛 단위라 늘 지금 층 배수를 곱한다
  const stageMul = goldDeflator(Math.max(1, n(value.stage, 1, 99999)));
  // 1판(goldUnit 1) 저장은 이미 1판 곡선으로 줄인 골드 — 2판 배수 ÷ 1판 배수만 더 곱한다. 남은 번개 환급도 같은 단위라 같이
  const curStage = Math.max(1, n(value.stage, 1, 99999));
  const unitIn = value.goldUnit ?? 0;
  const v1To2 = goldDeflator(curStage) / goldDeflator(curStage, GOLD_CURVE_V1);
  const heldMul = unitIn >= GOLD_UNIT_VERSION ? 1 : unitIn === 1 ? v1To2 : stageMul;
  const heldGold = n(value.gold, 0) * heldMul;
  const goldAfterRebalance = Math.max(0, heldGold + rebalanceGold * stageMul);
  const oldLightning = n((value as { lightningLevel?: unknown }).lightningLevel, 0, 500);
  let oldLightningRefund = 0;
  for (let l = 0; l < oldLightning; l += 1) oldLightningRefund += Math.floor(150 * Math.pow(1.24, l));   // 옛 lightningCost (옛 단위)
  const lightningGold = Math.floor(oldLightningRefund * stageMul);
  const legacySword = Math.max(1, n(value.swordLevel, 1, 9999));
  // 은퇴 환불 — 보유하던 은퇴 동료는 등급별 보석(+상점가), 배운 은퇴 스킬은 SP·코어를 돌려준다. 한 번만: 이 함수가 지운 뒤에는 원본에 없다
  const refund = { gems: Math.ceil((value.pendingRefund?.gems ?? 0) / ((value.gemUnit ?? 0) >= 1 ? 1 : GEM_UNIT)), sp: value.pendingRefund?.sp ?? 0, cores: 0 };
  for (const h of ALL_HEROES) {
    if (!RETIRED_ALLY_IDS.includes(h.id) || n(value.heroes?.[h.id], 0, 9999) <= 0) continue;
    refund.gems += RETIRED_ALLY_REFUND_GEMS[RETIRED_ALLY_RARITY[h.id] ?? "R"] + (RETIRED_ALLY_SHOP_GEMS[h.id] ?? 0);
  }
  const rawLearned = Array.isArray(value.skillInventory?.learned) ? value.skillInventory.learned : [];
  for (const sk of ALL_SKILLS) {
    if (!RETIRED_SKILL_IDS.includes(sk.id) || !rawLearned.includes(sk.id)) continue;
    refund.sp += sk.learnSpCost; refund.cores += sk.learnCoreCost;
  }
  const learned = Array.isArray(value.skillInventory?.learned)
    ? value.skillInventory.learned.filter((id): id is TitanSkillId => SKILLS.some((skill) => skill.id === id))
    : (["strike", "crit", "clone", "meteor", "steel"] as TitanSkillId[]).filter((_id, index) => legacySword >= [1, 8, 15, 25, 30][index]);
  const levels = emptySkillLevels();
  for (const skill of SKILLS) levels[skill.id] = n(value.skillInventory?.levels?.[skill.id], learned.includes(skill.id) ? 1 : 0, skill.maxLevel);
  const equipped: Partial<Record<TitanSkillSlot, TitanSkillId>> = {};
  // 장착 맵이 있는 세이브는 그대로 존중한다(학습한 스킬만 통과). 빈 슬롯을 자동으로 채우면
  // 프리셋·수동 해제가 저장 시점에 되돌아간다. 장착 맵이 아예 없는 레거시 세이브만 자동 장착.
  const storedEquipped = value.skillInventory?.equipped;
  if (storedEquipped) {
    for (const skill of SKILLS) if (learned.includes(skill.id) && storedEquipped[skill.slot] === skill.id) equipped[skill.slot] = skill.id;
    // 얼음 물방울은 2026-12-07 시동기 → 연계 A 로 옮겼다(열충격 조합). 옛 저장의 시동기 칸에 있던 것은 연계 A 가 비었으면 그리로 옮긴다
    if (learned.includes("frostEdge") && storedEquipped.starter === "frostEdge" && !equipped.linkA) equipped.linkA = "frostEdge";
  } else {
    for (const skill of SKILLS) if (learned.includes(skill.id)) equipped[skill.slot] = equipped[skill.slot] ?? skill.id;
  }
  const prevNotice = value.rebalanceNotice && Array.isArray(value.rebalanceNotice.changes) ? value.rebalanceNotice : null;
  return {
    gold: Math.floor(goldAfterRebalance) + lightningGold,
    goldUnit: GOLD_UNIT_VERSION,
    gemUnit: 1,
    stage: Math.max(1, n(value.stage, 1, 9999)),
    bestStage: Math.max(1, n(value.bestStage, 1, 9999)),
    swordLevel: legacySword,
    equipmentTraining: {
      weaponMastery: Math.max(1, n(value.equipmentTraining?.weaponMastery, legacySword, 9999)),
      shoulderMastery: n(value.equipmentTraining?.shoulderMastery, 0, 9999),
      helmetMastery: n(value.equipmentTraining?.helmetMastery, 0, 9999),
      armorMastery: n(value.equipmentTraining?.armorMastery, 0, 9999),
      glovesMastery: n(value.equipmentTraining?.glovesMastery, 0, 9999),
      bootsMastery: n(value.equipmentTraining?.bootsMastery, 0, 9999),
    },
    skillInventory: {
      learned: [...new Set(learned)], levels, equipped, skillCores: n(value.skillInventory?.skillCores, 0, 9999) + refund.cores,
      // 무기별 스킬 세트 — 배운 스킬 · 맞는 칸만 남긴다
      loadouts: Object.fromEntries(Object.entries((value.skillInventory as { loadouts?: Record<string, Partial<Record<TitanSkillSlot, TitanSkillId>>> } | undefined)?.loadouts ?? {})
        .filter(([k]) => k === "sword" || k === "spear" || k === "bow" || k === "staff")
        // 얼음 물방울 시동기 → 연계 A (2026-12-07) — 무기별 세트에서도 연계 A 가 비었으면 옮긴다
        .map(([k, eq]) => [k, Object.fromEntries(Object.entries(eq?.starter === "frostEdge" && !eq.linkA ? { ...eq, starter: undefined, linkA: "frostEdge" } : eq ?? {}).filter(([slot, id]) => !!id && learned.includes(id as TitanSkillId) && SKILLS.find((sk) => sk.id === id)?.slot === slot))])),
      loadoutKind: ((k) => (k === "spear" || k === "bow" || k === "staff" || k === "sword" ? k : undefined))((value.skillInventory as { loadoutKind?: unknown } | undefined)?.loadoutKind),
      // 스킬 카드 — 있는 스킬 id · 양수만 (최대 레벨 수까지)
      copies: Object.fromEntries(SKILLS.map((sk) => [sk.id, n((value.skillInventory as { copies?: Record<string, unknown> } | undefined)?.copies?.[sk.id], 0, sk.maxLevel)] as const).filter(([, c]) => c > 0)) as Partial<Record<TitanSkillId, number>>,
    },
    heroes,
    pendingRefund: refund.gems > 0 || refund.sp > 0 ? { gems: refund.gems, sp: refund.sp } : null,
    allyRebalance: ALLY_REBALANCE_VERSION,
    // 안내의 골드 = 실제로 오간 골드(거둘 때는 가진 골드까지만)
    rebalanceNotice: rebalanceChanges.length > 0 ? { gold: Math.floor(goldAfterRebalance - heldGold), changes: rebalanceChanges } : prevNotice,
    totalKills: n(value.totalKills, 0),
    totalTaps: n(value.totalTaps, 0),
    autoSkill: value.autoSkill === true,
    autoAttack: value.autoAttack !== false,
    battleSpeed: value.battleSpeed === 2 ? 2 : 1,
    huntResume: normalizeHuntResume((value as { huntResume?: unknown }).huntResume),
    lastActiveAt: n(value.lastActiveAt, Date.now(), Date.now()),
    // 사냥 강화 3택은 뺐다(2026-10-21, 사용자: "사냥터에서도 3개중 하나 선택하는 내용은 제거") → 2026-12-07 성장 검토 P1(사용자 승인)로 대장 도전 앞에서만 1장.
    // 고른 강화는 이 지역 동안 이어지므로 저장한다(지역이 바뀌면 TitansGame 이 비운다)
    huntMods: normalizeHuntMods((value as { huntMods?: unknown }).huntMods),
    huntPicks: 0,
    acorns: normalizeAcorns((value as { acorns?: unknown }).acorns),
    // 번개 강화 삭제 (2026-10-28) — 옛 저장의 단계는 이번 판에 쓴 골드로 돌려준다(환생하면 어차피 0 이던 런 강화)
    lightningRefund: Math.floor(n((value as { lightningRefund?: unknown }).lightningRefund, 0) * (unitIn === 1 ? v1To2 : 1)) + lightningGold,
    gateCleared: Math.floor(n((value as { gateCleared?: unknown }).gateCleared, 0)),
    quests: normalizeQuests((value as { quests?: unknown }).quests),
    urgent: normalizeUrgent((value as { urgent?: unknown }).urgent),
  };
}

/** 평타 빠르기(2026-12-18, 사용자: "기본 공격속도 … 액션 RPG 로그라이크 처럼") — 자동 공격 간격 × 이 배(1.08초 → 0.49초, 숙련을 다 올리면 0.22초. 2026-12-21 사용자 "공격속도 … 차용" 으로 0.6 → 0.45).
 *  한 방 피해는 같은 비율로 줄어 초당 피해는 그대로다(TitansGame swingShare). 무기 기술 · 아이템 · 질주를 겹쳐도 AUTO_SWING_MIN 초보다 잦지 않다 */
export const AUTO_SWING_SCALE = 0.24, AUTO_SWING_MIN = 0.084;   // 2027-01-02 사용자 "기본공속 20프로만 줄여줘" — 0.2 → 0.24(간격 1.2배, 공속 20% 감소), 상한도 같은 비율로 0.07 → 0.084
/** 2027-01-02 2차(사용자: "캐릭터 공속이 너무빨라서 게임이 쉬움 1/3정도로 느리게, 이펙트·화살 퀄은 높게") — 위 AUTO_SWING_SCALE 은 휘두름 '연출' 빈도만 바꾸고
 *  초당 실제 피해(playerIdleDps / slowInterval)는 그대로였다(스윙마다 몫을 줄여 상쇄). 실제 공속 — 곧 초당 피해 — 를 줄이려면 slowInterval 자체를 늘려야 한다 */
export const ATTACK_PACE_MUL = 3;
export function playerIdleDps(swordLevel: number): number {
  return Math.max(1, tapDamage(swordLevel) * 0.45);
}

/**
 * 1000T 넘는 값의 표기 — 예전엔 글자 단위(aa · ab · … )를 더 붙였는데 "'af' 같은 알파벳 2자리 단위"가 숫자처럼 안 읽혔다
 * (2027-01-02 라이브 피드백) — K/M/B/T 까지만 쓰고 그 이상은 "999.99T+" 로 표기를 고정한다. 실제 보유량(세이브)은 그대로 둔다 — 화면 표기만 캡
 */
export function bigUnit(): string {
  return "999.99T+";
}

export function formatGold(value: number): string {
  // 반올림 경계 (2026-10-12, 사용자: "금액 잘림"): 999,950 은 "1000.0K" 가 아니라 "1.00M" — 자릿수가 한 칸 늘어 지갑 칩에서 잘렸다
  // 1000T 부터는 표기를 고정 캡(2027-01-02) — toFixed 는 1e21 넘으면 "2.35e+24" 를 돌려 "2.350838…e+24T" 로 깨졌었다(2026-12-15 캡처)
  if (value >= 999.995e12) return bigUnit();
  if (value >= 999.5e9) return `${(value / 1e12).toFixed(2)}T`;
  if (value >= 999.5e6) return `${(value / 1e9).toFixed(2)}B`;
  if (value >= 999.95e3) return `${(value / 1e6).toFixed(2)}M`;
  if (value >= 9999.5) return `${(value / 1e3).toFixed(1)}K`;
  return Math.floor(value).toLocaleString();
}

/** 골드 + G — 단위 글자(K · M · T · aa)가 붙은 수에는 G 를 안 붙인다(2026-12-22 라이브 점검: 같은 강화 비용이 한 곳은 56.10T, 다른 곳은 56.10TG) */
export function goldG(value: number): string {
  const s = formatGold(value);
  return /[A-Za-z]$/.test(s) ? s : `${s}G`;
}

export function monsterHp(stage: number, boss: boolean): number {
  const base = 14 * Math.pow(1.38, stage - 1);
  // 첫 세션 곡선 (RETENTION E): Stage 1~4는 HP를 감쇠해 신규가 5분 안에 Stage 5(원정 개방)에
  // 닿게 한다. scripts/first-session-probe.mjs로 측정 — 감쇠 없이는 547초가 걸렸다.
  // 2026-12-21 초반 난이도(라이브 점검: 4층 23 → 5층 50 으로 한 층에 2.2배 뛰어 5층 대장에서 막혔다) — 감쇠를 9층까지 늘려 층마다 1.5배 남짓으로 오르게 한다
  const earlyRelief = stage < 9 ? 0.4 + 0.075 * (stage - 1) : 1;
  // 바닥값은 층마다 +2(2026-12-23 봇 피드백: 바닥 8 고정이라 1층 8 → 2층 9 로 +12% 뿐, 층이 올라도 안 강해진다) — 1층 8 · 2층 10 · 3층부터는 곡선이 바닥보다 크다
  return Math.max(6 + 2 * stage, Math.floor(base * earlyRelief * (boss ? bossHpMul(stage) : 1)));
}
/** 대장 체력 배율 — 5층까지 8배, 6~9층에 11배로 오른다(2026-12-21 초반 난이도: 11배 고정이면 5층 대장이 30초에 558 을 깎아야 했다) */
export function bossHpMul(stage: number): number {
  return stage <= 5 ? 8 : stage < 10 ? 8 + (stage - 5) * 0.6 : 11;
}
/**
 * 일반 몬스터 한 방 상한(2027-01-01, 사용자 피드백 "체력 35에 데미지 af 단위 — 모든 조작이 무의미") — monsterHp 곡선 자체는 그대로다
 * (평타만으로 실측하면 오히려 층이 오를수록 타수가 기하급수로 늘어 적절히 세다 · scripts/first-session-probe.mjs 식 측정으로 확인).
 * 진짜 원인은 결정 트리 · 유물 · 세트 등 환생으로 쌓이는 영구 배율이 스테이지 체력과 무관하게 계속 불어나는 것 — 그 배율을 전부 예측해 체력을
 * 올리는 대신, 한 방이 그 몬스터 최대 체력의 1/3을 못 넘게 묶어 몇 번을 투자하든 일반 몬스터는 최소 3타를 보장한다. 보스 · 특수 대결은 그대로(별도 설계)
 */
export function capNormalHit(dealt: number, hpMax: number): number {
  return Math.min(dealt, Math.max(1, Math.ceil(hpMax / 3)));
}
/**
 * 초반 처치 타수 줄이기(2026-12-30 라이브 점검 19번: "체력 35 몬스터에 데미지 2, 6 이 쌓인다").
 * 평타는 공속 3배(AUTO_SWING_SCALE) 몫으로 한 방이 1/5 이라 초반 한 방이 1~2 에 묶여 5층 몬스터를 20번 넘게 쳤다.
 * 주인공 평타 · 무기 기술 한 방을 일반 몬스터에게만 1층 ×EARLY_HIT_MUL 에서 6층 ×1 까지 곧게 줄여 곱한다.
 * 6층부터는 예전 그대로다 — 처음 9층까지 늘였더니 6층 사냥터를 쓰는 조작 검사(verify-hunt-topdown 방향 · 몬스터 누르기)가 무리가 너무 빨리 쓰러져 깨졌다(2026-12-30).
 * 대장 · 특수 대결은 ×1 — 5층 대장 벽(12-28 결정)과 대장 체력은 그대로다. 공속 · 몬스터 체력 · 2층 바닥 10 도 그대로다.
 * 전투력 · 방치 · 오프라인 계산은 이 길을 지나지 않는다(집중 · 각성과 같은 사냥 화면 배율)
 */
export const EARLY_HIT_MUL = 3, EARLY_HIT_END = 6;
export function earlyHitMul(stage: number, boss: boolean): number {
  if (boss || stage >= EARLY_HIT_END) return 1;
  const s = Math.max(1, Math.floor(stage));
  return 1 + (EARLY_HIT_MUL - 1) * (EARLY_HIT_END - s) / (EARLY_HIT_END - 1);
}

/**
 * 골드 단위 낮추기 (2026-11-10, 사용자: "골드 · 강화석 · 경험치 단위가 너무 커서 집중도가 떨어져 — 탕탕에이스처럼 확 낮춰").
 * 처치 골드가 층마다 ×1.26(+ 지역 배율 1 → 5), 강화비가 단계마다 ×1.17~1.19 로 불어 처치 한 마리가 30층 2.4만 · 60층 6,052만 · 100층 2조 골드였다(지금 372 · 8,513 · 55만).
 * - 들어오는 골드: 그 층의 낮춤 배수(goldDeflator)를 곱한다 — anchorStage 까지 1, 그 뒤로는 원래 처치 골드 곡선이 늘어난 만큼을 (incomeK − 1) 제곱.
 *   같은 층 안의 비(처치 : 대장 : 클리어 보너스 : 황금 ×10)는 그대로다.
 * - 나가는 골드(강화비): costAnchor 위의 값만 (값 / 기준)^costK 로 누른다 — 같은 옛 값은 같은 새 값이라 무엇이 더 싼지는 그대로.
 * 두 지수는 같게 둔다. 값이 층과 무관하게 고정이면 예전 속도를 그대로 지키는 곡선은 없다(전체를 같은 배로 줄이는 것뿐 — 숫자가 안 줄어든다).
 * costK 를 incomeK 보다 크게 잡아 균형 시뮬(바깥 성장 배수 1 인 새 계정)에만 맞추면, 별 · 유물 · 결정 트리로 힘이 X 배인 계정은 같은 강화에 드는 사냥 시간이
 * X 가 클수록 늘어난다(0.3 / 0.5 로는 X 10~10000 에서 2~35배 느렸다). 같은 지수면 강화 하나에 드는 처치 수 r 이 r^k × N0^(1−k) 로만 바뀐다 —
 * N0 = costAnchor ÷ anchorStage 층 처치 골드 ≈ 2.2마리, X 와 무관. 2.2마리보다 비싼 강화(벽)는 싸지고 그보다 싼 강화(환생 직후 달리기)는 비싸진다.
 * 실측(scripts/gold-pace.mjs — 처치 사이 1.5초 포함, X 1~10000 × 20분~10시간): 새 계정은 20분 같고 2시간 +3 · 10시간 +9층,
 * X ≥ 100 계정은 환생 뒤 20분~2시간에 4~19층 늦고 5시간에 5층쯤 늦다가 10시간에 따라잡는다. k 를 올리면(0.5) 어긋남이 줄고 숫자가 커진다(60층 처치 3.7만),
 * 내리면(0.3) 숫자가 더 줄고 어긋남이 커진다. costAnchor 는 50 근처가 어느 k 에서나 가장 덜 어긋난다
 */
export const GOLD_CURVE = { anchorStage: 2, incomeK: 0.35, costAnchor: 15, costK: 0.35 };
/**
 * 2판 곡선(2026-11-18, 사용자 /goal "수치는 낮은게 핵심" → 고른 안 "더 낮춘다") — 기준 6층/50 · 0.4 → 2층/15 · 0.35.
 * 처치 골드 20층 113 → 40 · 40층 1,057 → 282 · 60층 8,513 → 1,750. N0 = 15 ÷ 2층 처치 골드(6) ≈ 2.5마리로 1판(2.2)과 비슷하게 둬서 어긋남이 덜 커진다.
 * 실측(gold-pace): 어긋남 평균 10.2% → 12.0% · 가장 느림 −24% → −28% · 가장 빠름 +28% 그대로. 새 계정 30일(verify-pace-lock)은 같다.
 * 1판 값은 GOLD_CURVE_V1 — 1판 저장의 가진 골드를 바꿀 때만 쓴다
 */
export const GOLD_CURVE_V1 = { anchorStage: 6, incomeK: 0.4, costAnchor: 50, costK: 0.4 };
/** 사냥터 골드 단위 판 — 이보다 낮은 저장은 가진 골드를 한 번 바꾼다(같은 시간 사냥 몫이 그대로). 0 → 지금 층 배수, 1 → 2판 배수 ÷ 1판 배수 */
export const GOLD_UNIT_VERSION = 2;
/** 원래 처치 골드 곡선(낮추기 전, 대장 · 황금 배율 없이) — 낮춤 배수의 기준 */
function rawKillBase(stage: number): number {
  const s = Math.max(1, stage);
  return 5 * Math.pow(1.26, s - 1) * huntingArea(s).rewardMultiplier * abyssGoldBoost(s);
}
export function goldDeflator(stage: number, c: typeof GOLD_CURVE = GOLD_CURVE): number {
  if (stage <= c.anchorStage || c.incomeK >= 1) return 1;
  return Math.pow(rawKillBase(stage) / rawKillBase(c.anchorStage), c.incomeK - 1);
}
export function deflateCost(value: number): number {
  const c = GOLD_CURVE;
  if (value <= c.costAnchor || c.costK >= 1) return value;
  return c.costAnchor * Math.pow(value / c.costAnchor, c.costK);
}

/**
 * 낮추기 전(옛 곡선) 처치 골드 — ① 대장간 지갑(sharedCoins)으로 가는 방치 정산 · 균열 · 이벤트 상점: 이 값 ÷ 100 (economy/units COIN_UNIT).
 * 대장간 값(FORGE_TIERS · 재련 · 무기 강화)을 같은 배로 줄였으므로 그쪽 수입도 곡선은 그대로 두고 같은 배로만 줄인다 — 사냥터처럼 지수로 누르면
 * 방치 몇 시간~며칠에 사는 값이 크게 빨라진다. ② 퀘스트 견줌(scripts/verify-quests): 퀘스트 규칙은 옛 단위로 돈다
 */
export function killGoldOldUnit(stage: number, boss: boolean, chesterson: boolean): number {
  let gold = rawKillBase(stage) * (boss ? 7.5 : 1);
  if (chesterson) gold *= 10;
  return Math.max(1, Math.floor(gold));
}

export function killGold(stage: number, boss: boolean, chesterson: boolean): number {
  let gold = rawKillBase(stage) * goldDeflator(stage) * (boss ? 7.5 : 1);
  if (chesterson) gold *= 10;
  return Math.max(1, Math.floor(gold));
}

/**
 * 심연 골드 보정 (2026-10-27 난이도 감사) — 24층 전엔 지역 보상 배율(1 → 5)이 층당 골드를 ×1.35 쯤으로 올려 체력 ×1.38 을 따라갔는데,
 * 24층 뒤(심연, 마지막 지역)엔 골드 ×1.26 대 체력 ×1.38 이라 층마다 머무는 시간이 계속 불었다(하루 20분 기준 60층 약 140일).
 * 24층부터 층마다 ×1.03 을 더해 층당 골드 ≈ ×1.30 — 감사 모델로 60층 누적 47.5h → 20.8h
 */
export function abyssGoldBoost(stage: number): number {
  return stage > 24 ? Math.pow(1.03, stage - 24) : 1;
}

export function stageClearBonus(stage: number): number {
  return Math.floor(28 * Math.pow(1.3, stage - 1) * abyssGoldBoost(stage) * goldDeflator(stage));
}

export function tapDamage(swordLevel: number): number {
  // 하한 2 — 첫 탭이 1이면 초반 몬스터(HP 7~14)를 10번 넘게 눌러야 해 첫 60초가 늘어진다
  // 단계마다 최소 +1 (2026-10-22, 아처 키우기 "효과가 안 보이는 강화" 피하기) — 예전 floor(1.2·1.145^n) 는 Lv1~6 이 전부 2 라 무기 숙련을 올려도 탭 피해가 그대로였다.
  // 지수 성장은 그대로 두고 단계만큼 더해 초반에도 숫자가 오른다(후반은 지수 항이 압도해 거의 같다)
  return Math.max(2, Math.floor(1 + swordLevel + 1.2 * (Math.pow(1.145, swordLevel - 1) - 1)));
}

/**
 * 대장 실패 안내(2026-12-21 라이브 점검 3번: "전투력 +10% 권장" 만으로는 무엇을 할지 몰랐다) — 이번 판에 넣은 피해로 "무기 강화 N번이면 잡는다" 를 센다.
 * 평타는 한 방 평균을 숙련 비율(playerIdleDps)로 키우되 한 방은 정수(1 이상)라 내림한다 — 초반 1짜리 평타는 몇 번 강화해도 1 이다. 무기 기술은 tapDamage 비율.
 * 나머지(스킬 · 펫 · 화상)는 그대로 둔다. 1.1배 여유(치명 · 걷는 시간 흔들림). 0 = 강화 없이 다시 하면 된다 · null = 무기만으로는 12번 안에 못 잡는다(스킬을 키울 때)
 */
export function upgradesToBeatBoss(d: { all: number; auto: number; autoN: number; tech: number }, bossHp: number, mastery: number): number | null {
  if (d.autoN <= 0 && d.tech <= 0) return null;
  const other = Math.max(0, d.all - d.auto - d.tech), need = bossHp * 1.1, hit = d.autoN > 0 ? d.auto / d.autoN : 0;
  for (let n = 0; n <= 12; n += 1) {
    const auto = d.autoN * Math.max(1, Math.floor(hit * playerIdleDps(mastery + n) / playerIdleDps(mastery)));
    const tech = d.tech * tapDamage(mastery + n) / tapDamage(mastery);
    if (other + auto + tech >= need) return n;
  }
  return null;
}

export function swordUpgradeCost(level: number): number {
  return Math.floor(deflateCost(20 * Math.pow(1.17, level - 1)));
}
/**
 * 옛 단위 골드 묶음을 "그 골드로 사던 강화를 새 값으로 다시 산 값"으로 (2026-11-10 골드 단위 낮추기) — 환생 직후처럼 싼 초반 강화(첫 동료 곡선 50 × 1.19^lv)를
 * 여럿 사는 묶음은 층 배수(goldDeflator)를 곱하면 거의 0 이 되고(60층 환생 18만 → 6), 값 하나로 deflateCost 하면 여러 개를 살 때보다 모자란다
 */
export function rebuyBudget(oldGold: number): number {
  let left = Math.max(0, oldGold), out = 0;
  for (let l = 1; l < 2000 && left > 0; l += 1) {
    const c = 50 * Math.pow(1.19, l);
    if (c > left) { out += deflateCost(c) * (left / c); break; }
    left -= c; out += deflateCost(c);
  }
  return out;
}
/** 환생 출발 골드 (2026-10-22 아처 키우기 7번 "환생 직후 체감 이득") — 환생 전 최고 스테이지에 비례.
 *  2026-12-18 사용자 "자원을 처음 시작보다 차등 지급해 성장에 유리하게": 예전 식(40층 1,237)은 40층까지 버는 골드(약 5.7만)의 2% 라 체감이 없었다.
 *  1층부터 그 층까지 걸어 오르며 벌었을 골드(처치 · 대장 · 클리어, 상자 제외)의 REBIRTH_GOLD_SHARE 를 준다 — 10층 약 520 · 40층 약 1.7만 · 60층 약 12만 */
export const REBIRTH_GOLD_SHARE = 0.3;
export function rebirthStartGold(bestStage: number): number {
  const s = Math.min(90, Math.max(1, Math.floor(bestStage)));
  let sum = 0;
  for (let k = 1; k < s; k++) sum += killGold(k, false, false) * MOBS_PER_STAGE + killGold(k, true, false) + stageClearBonus(k);
  return Math.floor(sum * REBIRTH_GOLD_SHARE);
}
/** 환생 결정 — CharacterStatus 와 미리 보기가 같은 식을 쓴다 */
export function rebirthCrystals(bestStage: number): number { return Math.max(3, Math.floor(Math.sqrt(Math.max(0, bestStage)) * 3)); }
/** 첫 접속 환영 선물 (2026-10-22 아처 키우기 5번) — 동료 10연차(보석 90, 예전 900) 한 번 + 여유 */
export const WELCOME_GIFT_GEMS = 100;   // 보석 ÷10 (2026-11-18) — 첫 10연(90)을 바로
/** 깜짝 선물 — 환영 선물을 받은 새 계정의 첫 대장 처치 때 한 번 */
export const SURPRISE_GIFT_GEMS = 50;
export function equipmentTrainingCost(slot: "weapon" | "shoulder", level: number): number { return Math.floor(deflateCost((slot === "weapon" ? 20 : 34) * Math.pow(slot === "weapon" ? 1.17 : 1.19, level))); }

/** 동료 값 조정 판 (2026-10-27) — 올리면 옛 저장이 한 번 다시 계산된다. 2 = 예전 힘 이상 보장 · 3 = 예전 힘에 가장 가깝게 + 판 1 환급 골드 회수 ·
 * 4 = 다시 예전 힘 이상 + 판 1 골드 유지 (2026-10-28 사용자 확정 — 판 3 저장은 올리고 거둔 골드를 돌려준다) */
export const ALLY_REBALANCE_VERSION = 4;
/** 조정 전 값 — 값이 내려간 동료만(오리온 · 새 40명). 마리나는 값과 힘이 같이 올라 다시 계산하지 않는다 */
export const PRE_REBALANCE_BASE_COST: Partial<Record<TitanHeroId, number>> = {
  orion: 1_150_000,
  ...Object.fromEntries(NEW_ALLIES.map((d) => [d.id, preRebalanceBaseCost(d)])),
};
/** 조정 전 힘 */
export const PRE_REBALANCE_BASE_DPS: Partial<Record<TitanHeroId, number>> = {
  orion: 75_000,
  ...Object.fromEntries(NEW_ALLIES.map((d) => [d.id, preRebalanceBaseDps(d)])),
};
/**
 * 다시 맞춘 레벨 — ① 옛 값(oldBase)으로 Lv.1 → level 까지 쓴 골드를 새 값(newBase)으로 다시 써서 오를 레벨(남는 골드는 돌려준다)
 * ② 새 힘(newDps)으로 예전 힘(oldDps · level) 이상이 되는 가장 낮은 레벨. 둘 중 큰 쪽 — ②가 크면 골드는 돌려주지 않는다(이미 더 받았다).
 * Lv.1 은 뽑기로 공짜일 수 있어 세지 않는다(값 1.19 배 곡선 · heroUpgradeCost 와 같은 계산). powerFloor=false 면 ①만(판 1 거꾸로 찾기)
 */
export function relevelAlly(oldBase: number, newBase: number, level: number, oldDps = 0, newDps = 0, powerFloor = true, closest = false): { level: number; gold: number } {
  let spent = 0;
  for (let l = 1; l < level; l += 1) spent += Math.floor(oldBase * Math.pow(1.19, l));
  let lv = 1, used = 0;
  while (lv < 9999) {
    const c = Math.floor(newBase * Math.pow(1.19, lv));
    if (used + c > spent) break;
    used += c; lv += 1;
  }
  const goldLevel = Math.max(level, lv);
  if (!powerFloor || oldDps <= 0 || newDps <= 0) return { level: goldLevel, gold: Math.max(0, spent - used) };
  const want = heroDps({ baseDps: oldDps } as TitanHeroDef, level);
  let pl = level;
  while (pl < 9999 && heroDps({ baseDps: newDps } as TitanHeroDef, pl) < want) pl += 1;
  // closest — 판 3 이 쓰던 '예전 힘에 가장 가까운 레벨'. 지금은 판 3 저장의 원래 레벨을 거꾸로 찾을 때만 쓴다(판 4 는 다시 '이상')
  if (closest && pl > level && Math.abs(heroDps({ baseDps: newDps } as TitanHeroDef, pl - 1) / want - 1) < Math.abs(heroDps({ baseDps: newDps } as TitanHeroDef, pl) / want - 1)) pl -= 1;
  return pl > goldLevel ? { level: pl, gold: 0 } : { level: goldLevel, gold: Math.max(0, spent - used) };
}

export function heroUpgradeCost(def: TitanHeroDef, level: number): number {
  if (level <= 0) return Math.floor(deflateCost(def.baseCost));
  return Math.floor(deflateCost(def.baseCost * Math.pow(1.19, level)));
}

/**
 * 일괄 구매 견적 (QoL) — amount 레벨(0 = MAX)까지, 골드가 허용하는 만큼.
 * ×10도 부분 구매를 허용한다: 7레벨만 살 수 있으면 7을 산다. "10 못 사면 0"보다
 * 후반 연타 피로를 줄이는 목적에 충실하다.
 */
export function bulkUpgradeQuote(
  costOf: (level: number) => number,
  fromLevel: number,
  gold: number,
  amount: number,
): { count: number; cost: number } {
  const limit = amount <= 0 ? 999 : amount;
  let count = 0;
  let cost = 0;
  let level = fromLevel;
  while (count < limit) {
    const next = costOf(level);
    if (cost + next > gold) break;
    cost += next;
    level += 1;
    count += 1;
  }
  return { count, cost };
}

export function heroDps(def: TitanHeroDef, level: number): number {
  if (level <= 0) return 0;
  const milestone =
    (level >= 10 ? 1.5 : 1) *
    (level >= 25 ? 2 : 1) *
    (level >= 50 ? 2.5 : 1) *
    (level >= 100 ? 3 : 1);
  return def.baseDps * Math.pow(1.125, level - 1) * milestone;
}

/** starMultOf — 동료별 성급 배율 콜백 (allies.ts starMultiplier). 생략 시 ×1. */
export function totalHeroDps(
  heroes: Record<TitanHeroId, number>,
  starMultOf?: (id: TitanHeroId) => number,
): number {
  return HEROES.reduce((sum, def) => sum + heroDps(def, heroes[def.id]) * (starMultOf?.(def.id) ?? 1), 0);
}

/** 층의 대표 종류 — 예전 규칙 그대로(지역 종류를 층마다 돌린다). 도감 · 첫 등장 층이 이 값을 따른다 */
export function stageLeadKind(stage: number): Exclude<TitanMonsterKind, "boss"> {
  const pool = huntingArea(stage).normalKinds;
  return pool[(Math.max(1, stage) - 1) % pool.length];
}

/** 그 종류가 처음 대표로 나오는 층 — slime 1 · goblin 2 · wolf 6 · ogre 12 · dragon 16 */
export function kindDebutStage(kind: Exclude<TitanMonsterKind, "boss">): number {
  for (let s = 1; s <= 200; s += 1) if (stageLeadKind(s) === kind) return s;
  return Infinity;
}

/**
 * 한 층 10마리의 종류 (2026-12-07, 사용자: 판이 오를 때마다의 레벨 디자인 — 영상 "AI로 프로토타입까진 쉬웠습니다"의
 * "새 적은 처음엔 혼자 → 다음엔 짝 → 나중엔 여러 종류와 함께"). 예전엔 한 층 10마리가 모두 한 종류였다(섞이는 판이 없었다).
 *   - 처음 나오는 층: 10마리 모두 새 종류(혼자)
 *   - 바로 다음 층: 새 종류와 그 층 대표가 번갈아(짝)
 *   - 그 뒤: 앞 셋은 그 층 대표, 나머지는 지역 종류를 돌린다(섞임 — 걷는 빠르기 · 자리 · 공격 몸짓이 종류마다 달라 한 층 안에서도 리듬이 바뀐다)
 * 체력 · 골드 · 보스는 종류와 무관(monsterHp · killGold 는 층만 본다)이라 밸런스 수치는 그대로다. wave = 1~10(그 뒤 반복 사냥은 10)
 */
export function monsterKind(stage: number, boss: boolean, chesterson: boolean, wave = 1): TitanMonsterKind {
  if (boss) return "boss";
  if (chesterson) return "ogre";
  const pool = huntingArea(stage).normalKinds;
  const lead = stageLeadKind(stage);
  if (kindDebutStage(lead) === stage) return lead;
  const w = Math.max(1, Math.min(MOBS_PER_STAGE, wave));
  const prev = stage > 1 ? stageLeadKind(stage - 1) : null;
  if (prev && prev !== lead && kindDebutStage(prev) === stage - 1 && pool.includes(prev)) return w % 2 === 1 ? prev : lead;
  if (w <= 3) return lead;
  // 섞을 때는 이미 소개된 종류만 — 11층(폐허 첫 층)에 12층에서 처음 나올 오우거가 먼저 섞이지 않게
  const known = pool.filter((k) => kindDebutStage(k) <= stage);
  if (known.length < 2) return lead;
  return known[(known.indexOf(lead) + w - 3) % known.length];
}

export function monsterLabel(kind: TitanMonsterKind, chesterson: boolean, stage = 1): string {
  if (chesterson) return "황금사자";
  // 지역 변종 이름 (2026-10-06 bestiary) — 그림과 이름이 같이 바뀐다
  const area = huntingArea(stage);
  const variant = kind === "boss" ? huntBossVariant(area, stage) : huntMonsterVariant(kind, area, stage);
  if (variant) return variant.name;
  switch (kind) {
    case "slime":
      return skinText("슬라임");
    case "goblin":
      return skinText("고블린");
    case "wolf":
      return skinText("그림자 늑대");
    case "ogre":
      return skinText("오우거");
    case "dragon":
      return "아기 비룡";   // 2026-11-25 Quaternius 몬스터 묶음(작은 주황 비룡)으로 바꾸며 이름도
    case "boss":
      return huntingArea(stage).bossName;
  }
}
