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
import { MONSTER_ANIM_SET } from "./animLayout";

/** 상점 펫 (2026-11-24, 사용자: "sketchfab … 동료 · 캐릭터" → "펫 4종 추가") — 몬스터의 아기가 아니라 도감 처치로는 안 나오고 상점(보석)에서만 데려온다.
 * Sketchfab CC BY 모델을 셀 그림체로 다시 렌더(art-gen/blender/sketchfab_monsters.py · 크레딧 src/ui/credits.ts).
 * 효과 · 값 · 가격은 같은 축의 기존 펫과 똑같다(장착은 1마리라 밸런스 불변) — 모습만 고르는 셈. 도감 전투력(부화 +30, 레벨·진화 비례는 progression/collection)은 몬스터 펫만 센다 */
export type ShopPetId = "cat" | "fox" | "penguin" | "frog" | "eaglechick" | "skywolf" | "lamb" | "goatkid" | "bankhar";
export type PetId = TitanMonsterKind | ShopPetId;

export const PET_HATCH_KILLS = 1000;
/** 진화(2026-12-31, 사용자: "펫도 성장을해서 진화를 하는건어떄? … 벨런스도 신경써서") — 아기 → 청년 → 어른 세 단계.
 *  단계마다 레벨 상한이 오른다(10 · 15 · 20). 상한에 닿으면 강화석을 내고 진화하는데, 청년은 카라코룸 성채 대장(23층) · 어른은 혹한의 빙하령 대장(78층)을 넘어야 한다.
 *  옛 저장은 모두 아기(상한 10 그대로)라 값이 바뀌지 않는다. 진화 단계는 레벨과 따로 저장한다(progression petStages) */
export const PET_MAX_LEVEL = 20;
export type PetStage = 0 | 1 | 2;
export const PET_STAGE_CAP: readonly number[] = [10, 15, 20];
export const PET_STAGE_LABEL: readonly string[] = ["아기", "청년", "어른"];
/** 단계 배율 — 효과값에 곱한다. Lv11 부터는 레벨당 오름이 절반이라 어른 Lv20 = 아기 Lv10 의 1.6배쯤(골드 +14% → +23%, 대장 시간 +7.5초 → +12초) */
export const PET_STAGE_MUL: readonly number[] = [1, 1.1, 1.2];
/** 다음 단계로 — 강화석 · 넘어야 하는 층(그 지역 대장을 잡은 다음 층) */
export const PET_EVOLVE: readonly { stones: number; stage: number; area: string }[] = [
  { stones: 300, stage: 24, area: "카라코룸 성채" },
  { stones: 900, stage: 79, area: "혹한의 빙하령" },
];
export function petStageOf(stages: Partial<Record<string, number>> | undefined, id: string): PetStage {
  const v = Math.floor(Number(stages?.[id] ?? 0));
  return (v >= 2 ? 2 : v >= 1 ? 1 : 0) as PetStage;
}
const stageIdx = (stage: number) => Math.max(0, Math.min(2, Math.floor(stage)));
export function petLevelCap(stage: number): number { return PET_STAGE_CAP[stageIdx(stage)]; }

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
 *  개구리는 보석 30에 빈 효과를 팔았다(2026-12-21 점검 2/7-3) — 꺼져 있는 동안은 슬라임과 같은 골드 축으로 돌린다. 동료가 돌아오면 원래 값.
 *  2027-01-01: 이 셋은 공식 SR 등급(PET_TIER)인데 컷 중엔 R 등급 슬라임(base 0.05 · perLevel 0.01)과 수치가 완전히 같았다 — 유물 등급 배율(R→SR ×1.33)에
 *  맞춰 올려 Lv10 기준 R +14% vs SR +17.8%로 등급 차이를 둔다 */
const SHARD_PET = (id: "goblin" | "frog" | "goatkid", name: string): PetDef => ALLIES_ON
  ? { id, name, passive: "shard", desc: "방치 조각 드랍 가속", base: 0.25, perLevel: 0.05, unit: "%" }
  : { id, name, passive: "gold", desc: "사냥 골드 증가", base: 0.07, perLevel: 0.012, unit: "%" };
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
  return level <= 0 ? 0 : 0.8 + 0.08 * (Math.min(PET_MAX_LEVEL, level) - 1);   // 어른 Lv20 2.32 — 원정대 합에 비하면 여전히 작은 덤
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
/** 등급순 펫 목록(2027-01-01 사용자 "펫도 등급별로 정렬 다시해주고") — 부화 · 상점 묶음 순서 대신 R→UUR 한 줄로 */
const PET_TIER_ORDER: Record<PetTierLabel, number> = { R: 0, SR: 1, SSR: 2, SSSR: 3, UR: 4, UUR: 5 };
export const PET_IDS_BY_TIER: PetId[] = [...PET_IDS].sort((a, b) => PET_TIER_ORDER[PET_TIER[a]] - PET_TIER_ORDER[PET_TIER[b]]);

/** 펫 효과값 — 레벨 0 = 미부화 (효과 없음). Lv10 까지는 예전 그대로, Lv11 부터 레벨당 절반씩 · 단계 배율을 곱한다 */
export function petEffect(id: PetId, level: number, stage = 0): number {
  if (level <= 0) return 0;
  const def = PET_DEFS[id], lv = Math.min(petLevelCap(stage), level);
  return (def.base + def.perLevel * (Math.min(10, lv) - 1) + def.perLevel * 0.5 * Math.max(0, lv - 10)) * PET_STAGE_MUL[stageIdx(stage)];
}

/** 펫 효과 표기(+5% · +3.0초 · +1.0h · +0.05) */
export function petEffectLabel(id: PetId, level: number, stage = 0): string {
  const v = petEffect(id, level, stage), u = PET_DEFS[id].unit;
  return u === "%" ? `+${Math.round(v * 100)}%` : u === "초" ? `+${v.toFixed(1)}초` : u === "시간" ? `+${v.toFixed(1)}h` : `+${v.toFixed(2)}`;
}

/** 장착 펫의 특정 패시브 값 — 장착 펫이 그 패시브가 아니면 0 */
export function activePetEffect(
  pets: Record<PetId, number>,
  activePet: string,
  passive: PetDef["passive"],
  stages?: Partial<Record<string, number>>,
): number {
  const id = activePet as PetId;
  if (!PET_IDS.includes(id)) return 0;
  if (PET_DEFS[id].passive !== passive) return 0;
  return petEffect(id, pets[id] ?? 0, petStageOf(stages, id));
}

/** 간식(강화석) 비용 — 다음 레벨로 */
export function petFeedCost(level: number, stage = 0): number | null {
  if (level >= petLevelCap(stage)) return null;
  return level * 20;
}
/** 간식 한 번 — 강화석을 내고 1레벨. 미부화 · 최대 · 강화석 모자람이면 그대로 돌려준다(도감 · 펫 시트가 같이 쓴다) */
export function feedPet<T extends PetOwner>(c: T, id: PetId): T {
  const cur = c.pets[id] ?? 0, need = petFeedCost(cur, petStageOf(c.petStages, id));
  if (cur <= 0 || need === null || c.enhancementMaterials < need) return c;
  return { ...c, enhancementMaterials: c.enhancementMaterials - need, pets: { ...c.pets, [id]: cur + 1 } };
}

/** 위에서 보기 사냥터에 그리는 펫 → 사냥터 시트 이름 pet-<id> (2026-12-18 설계 메모 "펫 기능 추가"). 공격 4칸 띠(나노바나나 3)만 쓴다.
 *  레트로 팩 펫 그림(2026-12-21 초원 아기 동물 열 — 마멋 · 마눌 고양이 · 하닥 늑대 …)을 참조로 나노바나나 3 에 같은 4칸을 받아 m-pet-<id>-atk 로 구웠다
 *  (scripts/retro/vendor/nanobanana/pets-attack). 팩 이름표와 그림이 같은 아이다 — 예전처럼 짝 몬스터(그림자 늑대 …)를 그리지 않는다 */
export function petFieldArt(id: string, level: number, stage = 0): string | null {
  return level > 0 && (PET_IDS as string[]).includes(id) ? petArt(id, stage) : null;
}
/** 단계별 이름 — 진화하면 "아기 · 꼬마 · 새끼 · 강아지 · 송아지" 같은 어린 말을 뗀다(아기 마멋 → 마멋, 방카르 강아지 → 방카르). 단계는 칩으로 따로 보인다 */
export function petName(id: PetId, stage = 0): string {
  const n = PET_DEFS[id].name;
  if (stage < 1) return n;
  const grown = n.replace(/^(아기|꼬마|새끼|통통)\s+/, "").replace(/\s+(새끼|강아지|송아지|병아리)$/, "");
  return grown || n;
}
/** 단계별 그림 이름 — 청년 pet-<id>-2 · 어른 pet-<id>-3(scripts/retro/creatures-steppe8.mjs). 그림이 아직 없으면 아기 그림 */
export function petArt(id: string, stage = 0): string {
  const evo = `pet-${id}-${stageIdx(stage) + 1}`;
  return stage >= 1 && MONSTER_ANIM_SET.includes(evo) ? evo : "pet-" + id;
}

type PetOwner = { pets: Record<PetId, number>; enhancementMaterials: number; petStages?: Partial<Record<PetId, number>> };
/** 진화 조건 — 그 단계 상한 레벨 · 넘은 층 · 강화석. reason 은 단추 안내에 그대로 쓴다 */
export function petEvolveCheck(c: PetOwner, id: PetId, bestStage: number): { ok: boolean; reason: string; next: (typeof PET_EVOLVE)[number] | null } {
  const stage = petStageOf(c.petStages, id), lv = c.pets[id] ?? 0, next = PET_EVOLVE[stage] ?? null;
  if (!next || lv <= 0) return { ok: false, reason: "다 자랐어요", next: null };
  if (lv < petLevelCap(stage)) return { ok: false, reason: `Lv.${petLevelCap(stage)} 이 되면 진화할 수 있어요`, next };
  if (bestStage < next.stage) return { ok: false, reason: `${next.area} 대장을 넘어야(${next.stage}층) 진화할 수 있어요`, next };
  if (c.enhancementMaterials < next.stones) return { ok: false, reason: `강화석 ${next.stones}개가 필요해요`, next };
  return { ok: true, reason: "", next };
}
/** 진화 한 번 — 조건이 안 되면 그대로 돌려준다 */
export function evolvePet<T extends PetOwner>(c: T, id: PetId, bestStage: number): T {
  const chk = petEvolveCheck(c, id, bestStage);
  if (!chk.ok || !chk.next) return c;
  return { ...c, enhancementMaterials: c.enhancementMaterials - chk.next.stones, petStages: { ...(c.petStages ?? {}), [id]: petStageOf(c.petStages, id) + 1 } };
}

/** 킬 수 기준으로 새로 부화해야 하는 펫 목록 */
export function pendingHatches(
  monsterKills: Record<TitanMonsterKind, number>,
  pets: Record<PetId, number>,
): PetId[] {
  return HATCH_PET_IDS.filter((id) => (pets[id] ?? 0) <= 0 && (monsterKills[id] ?? 0) >= PET_HATCH_KILLS);
}
