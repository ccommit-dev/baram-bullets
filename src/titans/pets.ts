/**
 * 펫 「도감의 아이들」 (CRUMBLE_GAP §1)
 *
 * 몬스터 도감이 펫의 알이다 — 종별 1,000마리 처치(도감 최종 마일스톤) 시
 * 그 몬스터의 아기 버전이 부화한다. 신규 파밍 루프 없이 기존 킬 카운터에
 * 목적을 부여하고, 아트도 몬스터 이미지의 축소·순화(CSS)로 파생한다.
 *
 * 크럼블 참조점: 펫은 "도감 등록만으로 영구 능력치"(더뷰어스) — 부화 자체가
 * 영구 보너스(§7 도감 전투력)이고, 장착 펫 1마리가 액티브 패시브를 더한다.
 */
import { skinTable } from "../skin/skinPack";
import type { TitanMonsterKind } from "./model";
import { ALLIES_ON } from "../progression/contentCut";

/** 상점 펫 (2026-11-24, 사용자: "sketchfab … 동료 · 캐릭터" → "펫 4종 추가") — 몬스터의 아기가 아니라 도감 처치로는 안 나오고 상점(보석)에서만 데려온다.
 * Sketchfab CC BY 모델을 셀 그림체로 다시 렌더(art-gen/blender/sketchfab_monsters.py · 크레딧 src/ui/credits.ts).
 * 효과 · 값 · 가격은 같은 축의 기존 펫과 똑같다(장착은 1마리라 밸런스 불변) — 모습만 고르는 셈. 도감 전투력(+30)은 몬스터 펫만 센다 */
export type ShopPetId = "cat" | "fox" | "penguin" | "frog" | "eaglechick" | "skywolf" | "lamb" | "goatkid" | "bankhar";
export type PetId = TitanMonsterKind | ShopPetId;

export const PET_HATCH_KILLS = 1000;
export const PET_MAX_LEVEL = 10;

export type PetDef = {
  id: PetId;
  name: string;
  /** 어느 축을 미는지 — 효과 적용처가 다르다 */
  passive: "gold" | "shard" | "bossTime" | "materials" | "capHours" | "multiplier";
  desc: string;
  /** 레벨 1 기본값 */
  base: number;
  /** 레벨당 증가 */
  perLevel: number;
  /** 표기 단위 */
  unit: string;
};

/** 조각 축(고블린 · 개구리)은 동료 조각을 빨리 모으는 효과다. 동료 콘텐츠 제외 중엔 조각이 보이지 않게 쌓이기만 해 장착해도 달라지는 게 없었고,
 *  개구리는 보석 30에 빈 효과를 팔았다(2026-12-21 점검 2/7-3) — 꺼져 있는 동안은 슬라임과 같은 골드 축으로 돌린다. 동료가 돌아오면 원래 값 */
const SHARD_PET = (id: "goblin" | "frog" | "goatkid", name: string): PetDef => ALLIES_ON
  ? { id, name, passive: "shard", desc: "방치 조각 드랍 가속", base: 0.25, perLevel: 0.05, unit: "%" }
  : { id, name, passive: "gold", desc: "사냥 골드 증가", base: 0.05, perLevel: 0.01, unit: "%" };
export const PET_DEFS: Record<PetId, PetDef> = skinTable<Record<PetId, PetDef>>({
  slime: { id: "slime", name: "아기 슬라임", passive: "gold", desc: "사냥 골드 증가", base: 0.05, perLevel: 0.01, unit: "%" },
  goblin: SHARD_PET("goblin", "꼬마 고블린"),
  wolf: { id: "wolf", name: "아기 늑대", passive: "bossTime", desc: "보스 제한시간 연장", base: 3, perLevel: 0.5, unit: "초" },
  ogre: { id: "ogre", name: "꼬마 설인", passive: "materials", desc: "방치 강화석 증가", base: 0.2, perLevel: 0.04, unit: "%" },
  dragon: { id: "dragon", name: "새끼 용", passive: "capHours", desc: "방치 시간 캡 연장", base: 1, perLevel: 0.1, unit: "시간" },
  boss: { id: "boss", name: "타이탄의 그림자", passive: "multiplier", desc: "방치 배율 증가", base: 0.05, perLevel: 0.01, unit: "" },
  // 상점 펫 — 값은 같은 축 기존 펫 그대로(고양이 = 슬라임 · 개구리 = 고블린 · 여우 = 늑대 · 펭귄 = 오우거)
  cat: { id: "cat", name: "아기 고양이", passive: "gold", desc: "사냥 골드 증가", base: 0.05, perLevel: 0.01, unit: "%" },
  frog: SHARD_PET("frog", "노랑 개구리"),
  fox: { id: "fox", name: "꼬마 병아리", passive: "bossTime", desc: "보스 제한시간 연장", base: 3, perLevel: 0.5, unit: "초" },
  penguin: { id: "penguin", name: "통통 새", passive: "materials", desc: "방치 강화석 증가", base: 0.2, perLevel: 0.04, unit: "%" },
  // 2026-12-28 사용자 "등급별 리소스 추가" — 등급표 시안의 UR 금빛 독수리 새끼 · UUR 천상 늑대(나노바나나 3, scripts/retro/pets-tier.mjs). 값은 같은 등급 펫 그대로(독수리 새끼 = 쌍봉낙타 · 천상 늑대 = 검독수리)
  eaglechick: { id: "eaglechick", name: "금빛 독수리 새끼", passive: "capHours", desc: "방치 시간 캡 연장", base: 1, perLevel: 0.1, unit: "시간" },
  // 2026-12-28 사용자 "날개같은 너무 비현실적인건 수정해주고" — 천상 늑대(날개 · 후광) → 아기 고비곰, 독수리 새끼도 후광을 뺐다(id 그대로, 나노바나나 3)
  skywolf: { id: "skywolf", name: "아기 고비곰", passive: "multiplier", desc: "방치 배율 증가", base: 0.05, perLevel: 0.01, unit: "" },
  // 2026-12-31 사용자 "우리 목장에 맞게 알맞게 더추가" — 목장 펫 셋(나노바나나 3, scripts/retro/pets-ranch.mjs). 값은 같은 등급 펫 그대로(아기 양 = 마멋 · 아기 염소 = 마눌 고양이 · 방카르 강아지 = 하닥 늑대)
  lamb: { id: "lamb", name: "아기 양", passive: "gold", desc: "사냥 골드 증가", base: 0.05, perLevel: 0.01, unit: "%" },
  goatkid: SHARD_PET("goatkid", "아기 염소"),
  bankhar: { id: "bankhar", name: "방카르 강아지", passive: "bossTime", desc: "보스 제한시간 연장", base: 3, perLevel: 0.5, unit: "초" },
});

/** 몬스터 펫 — 도감 1,000 처치로 부화 · 도감 전투력 */
export const HATCH_PET_IDS: TitanMonsterKind[] = ["slime", "goblin", "wolf", "ogre", "dragon", "boss"];
export const SHOP_PET_IDS: ShopPetId[] = ["cat", "frog", "fox", "penguin", "eaglechick", "skywolf", "lamb", "goatkid", "bankhar"];
export const PET_IDS: PetId[] = [...HATCH_PET_IDS, ...SHOP_PET_IDS];
export function isShopPet(id: string): id is ShopPetId { return (SHOP_PET_IDS as string[]).includes(id); }

/**
 * 사냥 돕기 (2026-10-28, 사용자: "동료 근처에서 사냥을 도와주는 펫 애니메이션") — 장착 펫이 주인공 곁에서 같이 걷고 PET_ATTACK_SEC 마다 몬스터에 덤빈다.
 * 한 번 = 주인공 자동 공격 한 방(playerIdleDps) × petAttackMul(레벨). 레벨 1 0.8 → 10 1.52. 2.6초마다라 주인공 탭 피해의 약 0.3~0.6배/초 — 원정대(동료) 합에 비하면 작은 덤
 */
export const PET_ATTACK_SEC = 2.6;
export function petAttackMul(level: number): number {
  return level <= 0 ? 0 : 0.8 + 0.08 * (Math.min(PET_MAX_LEVEL, level) - 1);
}
/** 상점 바로 부화 값(붉은 보석, 2026-10-28) — 도감 1,000 처치 대신. 효과가 큰 펫일수록 비싸다. 이미 부화했으면 팔지 않는다 */
/** 종 특징 (2026-12-11, 사용자 피드백 8 "펫 · 탈것 특징별 등급 및 특색") — 상점 카드 칩. 탈것의 MOUNT_TRAITS 와 같은 자리 · 둘째 칩은 효과 축 */
export const PET_TRAITS: Record<PetId, readonly string[]> = skinTable<Record<PetId, readonly string[]>>({
  slime: ["말랑 점프", "골드 냄새"], goblin: ["풀잎 몸", ALLIES_ON ? "조각 줍기" : "골드 냄새"], wolf: ["그림자 발톱", "대장 붙잡기"], ogre: ["큰 주먹", "강화석 캐기"], dragon: ["작은 날개", "긴 낮잠"], boss: ["폭풍 꼬리", "방치 배율"],
  cat: ["살금 걸음", "골드 냄새"], frog: ["혀 낚시", ALLIES_ON ? "조각 줍기" : "골드 냄새"], fox: ["삐약 경보", "대장 붙잡기"], penguin: ["통통 배", "강화석 캐기"],
  eaglechick: ["솜털 깃", "긴 낮잠"], skywolf: ["푸른 하닥", "방치 배율"],
  lamb: ["방울 소리", "골드 냄새"], goatkid: ["바위 타기", ALLIES_ON ? "조각 줍기" : "골드 냄새"], bankhar: ["게르 파수", "대장 붙잡기"],
});
export const PET_GEM_PRICE: Record<PetId, number> = { slime: 30, goblin: 30, wolf: 42, ogre: 42, dragon: 60, boss: 80, cat: 30, frog: 30, fox: 42, penguin: 42, eaglechick: 60, skywolf: 80, lamb: 30, goatkid: 30, bankhar: 42 };   // 보석 ÷10 (2026-11-18)
/** 펫 등급 체계(R ~ UUR) — 장비 · 캐릭터 · 탈것과 통일 (2026-12-23) */
export type PetTierLabel = "R" | "SR" | "SSR" | "SSSR" | "UR" | "UUR";
export const PET_TIER: Record<PetId, PetTierLabel> = {
  slime: "R", cat: "R", lamb: "R",
  goblin: "SR", frog: "SR", goatkid: "SR",
  wolf: "SSR", fox: "SSR", bankhar: "SSR",
  ogre: "SSSR", penguin: "SSSR",
  dragon: "UR", eaglechick: "UR",
  boss: "UUR", skywolf: "UUR",
};

/** 펫 효과값 — 레벨 0 = 미부화 (효과 없음) */
export function petEffect(id: PetId, level: number): number {
  if (level <= 0) return 0;
  const def = PET_DEFS[id];
  return def.base + def.perLevel * (Math.min(PET_MAX_LEVEL, level) - 1);
}

/** 펫 효과 표기(+5% · +3.0초 · +1.0h · +0.05) */
export function petEffectLabel(id: PetId, level: number): string {
  const v = petEffect(id, level), u = PET_DEFS[id].unit;
  return u === "%" ? `+${Math.round(v * 100)}%` : u === "초" ? `+${v.toFixed(1)}초` : u === "시간" ? `+${v.toFixed(1)}h` : `+${v.toFixed(2)}`;
}

/** 장착 펫의 특정 패시브 값 — 장착 펫이 그 패시브가 아니면 0 */
export function activePetEffect(
  pets: Record<PetId, number>,
  activePet: string,
  passive: PetDef["passive"],
): number {
  const id = activePet as PetId;
  if (!PET_IDS.includes(id)) return 0;
  if (PET_DEFS[id].passive !== passive) return 0;
  return petEffect(id, pets[id] ?? 0);
}

/** 간식(강화석) 비용 — 다음 레벨로 */
export function petFeedCost(level: number): number | null {
  if (level >= PET_MAX_LEVEL) return null;
  return level * 20;
}
/** 간식 한 번 — 강화석을 내고 1레벨. 미부화 · 최대 · 강화석 모자람이면 그대로 돌려준다(도감 · 펫 시트가 같이 쓴다) */
export function feedPet<T extends { pets: Record<PetId, number>; enhancementMaterials: number }>(c: T, id: PetId): T {
  const cur = c.pets[id] ?? 0, need = petFeedCost(cur);
  if (cur <= 0 || need === null || c.enhancementMaterials < need) return c;
  return { ...c, enhancementMaterials: c.enhancementMaterials - need, pets: { ...c.pets, [id]: cur + 1 } };
}

/** 위에서 보기 사냥터에 그리는 펫 → 사냥터 시트 이름 pet-<id> (2026-12-18 설계 메모 "펫 기능 추가"). 공격 4칸 띠(나노바나나 3)만 쓴다.
 *  레트로 팩 펫 그림(2026-12-21 초원 아기 동물 열 — 마멋 · 마눌 고양이 · 하닥 늑대 …)을 참조로 나노바나나 3 에 같은 4칸을 받아 m-pet-<id>-atk 로 구웠다
 *  (scripts/retro/vendor/nanobanana/pets-attack). 팩 이름표와 그림이 같은 아이다 — 예전처럼 짝 몬스터(그림자 늑대 …)를 그리지 않는다 */
export function petFieldArt(id: string, level: number): string | null {
  return level > 0 && (PET_IDS as string[]).includes(id) ? "pet-" + id : null;
}

/** 킬 수 기준으로 새로 부화해야 하는 펫 목록 */
export function pendingHatches(
  monsterKills: Record<TitanMonsterKind, number>,
  pets: Record<PetId, number>,
): PetId[] {
  return HATCH_PET_IDS.filter((id) => (pets[id] ?? 0) <= 0 && (monsterKills[id] ?? 0) >= PET_HATCH_KILLS);
}
