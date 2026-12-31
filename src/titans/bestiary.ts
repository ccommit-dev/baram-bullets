/**
 * 몬스터 목록 (2026-10-06, 사용자: "리소스랑 몬스터 종류가 너무 적음 -> 성벽원정, 자동사냥 던전에 몬스터나 보스 몬스터 리소스 x3 배 신규 추가").
 *
 * 예전 렌더되던 원화 11장(일반 5 · 지역 보스 5 · 황금 사자) 위에 새 원화 20장(일반 변종 10 · 대장 10)을 얹어 31장.
 * 일반 몬스터는 **종류(kind)는 그대로** 지역 변종 그림만 바뀐다 — 체력·속도·판정·보상은 종류가 정하므로 밸런스가 그대로다.
 * 사냥터: 지역 × 종류마다 변종을 스테이지 번호로 돌려 고르고, 지역 보스는 셋을 돌린다(첫 스테이지는 대표 보스).
 * 성문 방어: draw.ts MONSTER_VARIANTS(장 × 종류) · 중간 보스 · 비밀 대장(stages.ts bossArt).
 */
import { skinTable } from "../skin/skinPack";
import type { HuntingAreaDef, TitanMonsterKind } from "./model";
import { KARABURAN_FACE, isKaraburanStage } from "./karaburan";

export type MonsterArtDef = { art: string; name: string };
type NormalKind = Exclude<TitanMonsterKind, "boss">;

/** 사냥터 지역 × 종류 → 변종 (첫째가 그 지역의 대표) */
export const HUNT_VARIANTS: Record<string, Partial<Record<NormalKind, MonsterArtDef[]>>> = skinTable<Record<string, Partial<Record<NormalKind, MonsterArtDef[]>>>>({
  meadow: {
    slime: [{ art: "slime", name: "슬라임" }, { art: "sf-mushy", name: "버섯 방울이" }, { art: "sf-cyclops", name: "더듬이 말랑이" }],
    goblin: [{ art: "goblin", name: "고블린" }, { art: "goblin-shaman", name: "고블린 주술사" }, { art: "sf-eyeplant", name: "더듬이 외계인" }],
  },
  forest: {
    // 지역 이름에 맞춘다(2026-12-31, 두 달치 개편으로 숲 → 고비 사막 · 폐허 → 알타이 설산 · 화산 → 카라코룸 성채): 사막에 서리 늑대, 설산에 모래 전갈이 나왔다. 그림만 고르는 표라 수치는 그대로
    goblin: [{ art: "sf-sandgolem", name: "모래 도마뱀" }, { art: "goblin", name: "고블린" }, { art: "sf-plant", name: "꼬마 선인장" }],
    wolf: [{ art: "skeleton-goblin", name: "해골 고블린" }, { art: "shadow-wolf-clean", name: "그림자 늑대" }, { art: "sf-bat", name: "보라 박쥐" }],
  },
  ruins: {
    wolf: [{ art: "frost-wolf", name: "서리 설인" }, { art: "shadow-wolf-clean", name: "그림자 늑대" }, { art: "sf-tentacle", name: "꼬마 오징어" }],
    ogre: [{ art: "stone-troll", name: "돌 꼬마" }, { art: "sf-icegolem", name: "아기 매머드" }, { art: "ogre", name: "오우거" }],
  },
  volcano: {
    ogre: [{ art: "armored-ogre", name: "선인장 무사" }, { art: "ogre", name: "오우거" }, { art: "magma-imp", name: "용암 임프" }],
    dragon: [{ art: "lava-drake", name: "보라 회오리" }, { art: "hellhound", name: "불꽃 공룡" }, { art: "sf-dragon-red", name: "불꽃 꼬마 악마" }],
  },
  abyss: {
    dragon: [{ art: "storm-drake", name: "폭풍 물방울" }, { art: "dragon", name: "아기 비룡" }],
    wolf: [{ art: "hellhound", name: "불꽃 공룡" }, { art: "void-imp", name: "공허 임프" }, { art: "sf-ghost", name: "꼬마 유령" }],
    ogre: [{ art: "armored-ogre", name: "선인장 무사" }, { art: "ogre", name: "오우거" }],
  },
  // 두 달치 지역 6~10(2026-12-31, 사용자: "2달 stage 에 맞춰 … 더 필요하면 더 추가해서") — 표가 없어 종류 기본 그림(우는토끼 · 약탈병 · 그림자 늑대 · 불곰 · 아기 용)만 65층 넘게 되풀이됐다.
  //   종류마다 첫째는 새 원화(나노바나나 3, scripts/retro/creatures-steppe6.mjs 8~10번 장), 둘째는 성문 방어에만 나오던 같은 그림결 원화. 그림만 고른다 — 체력 · 보상은 종류와 층이 정한다
  steppe2: {
    wolf: [{ art: "dusk-wolf", name: "황혼 늑대" }, { art: "sf-werewolf", name: "뿔 늑대" }],
    goblin: [{ art: "dusk-raider", name: "황혼 창병" }, { art: "goblin", name: "고블린" }],
    ogre: [{ art: "steppe-bison", name: "초원 들소" }, { art: "armored-ogre", name: "선인장 무사" }],
  },
  desert2: {
    ogre: [{ art: "canyon-brute", name: "협곡 거한" }, { art: "sf-sandgolem", name: "모래 도마뱀" }],
    wolf: [{ art: "sand-hyena", name: "모래 하이에나" }, { art: "skeleton-goblin", name: "해골 고블린" }],
    dragon: [{ art: "death-worm", name: "올고이 호르호이" }, { art: "sf-lavagolem", name: "용암 거북" }],
  },
  tundra: {
    wolf: [{ art: "snow-lynx", name: "설원 스라소니" }, { art: "frost-wolf", name: "서리 설인" }],
    ogre: [{ art: "woolly-rhino", name: "털코뿔소" }, { art: "sf-icegolem", name: "아기 매머드" }],
    dragon: [{ art: "snow-owl", name: "흰올빼미" }, { art: "sf-iceelemental", name: "얼음 결정 정령" }],
  },
  citadel: {
    ogre: [{ art: "iron-guard", name: "흑철 근위병" }, { art: "sf-magicgolem", name: "무당 북 정령" }],
    dragon: [{ art: "fire-archer", name: "불화살 궁수" }, { art: "sf-magmahound", name: "불꽃 망아지" }],
  },
  sky: {
    dragon: [{ art: "sky-luu", name: "구름 용" }, { art: "storm-drake", name: "폭풍 물방울" }, { art: "dragon", name: "아기 비룡" }],
    ogre: [{ art: "sky-guard", name: "천공 수호병" }],
    wolf: [{ art: "star-deer", name: "별빛 사슴" }],
  },
});

/** 사냥터 지역 보스 — 대표 · 중간 보스 · 숨은 대장 (원정 장과 같은 얼굴들) */
export const HUNT_BOSSES: Record<string, MonsterArtDef[]> = skinTable<Record<string, MonsterArtDef[]>>({
  // Sketchfab 대장(2026-11-24, 사용자: "대장(보스) … 새로 받아서") — 지역마다 돌림 끝에 붙였다. 대장 체력 · 보상은 층이 정해 그림만 늘어난다 → 2026-11-25 "셀 그림으로 통일"로 일곱 모두 뺐다(사진 같은 질감이 셀 대장과 따로 놀았다)
  meadow: [{ art: "moss-golem-clean", name: "이끼 골렘" }, { art: "thorn-boar-king", name: "가시 덩이 왕" }, { art: "goblin-warlord", name: "고블린 대족장" }],
  // 지역 2~4(2026-12-31): 첫째 = 바뀐 지역 대장 이름(model.ts bossName — 사막 전갈왕 · 설산 늑대왕 · 강철 투구왕)의 새 얼굴(13번 장). 예전엔 고비 사막 첫 대장이 서리 예티였다.
  //   뒤 셋은 예전 아홉을 땅에 맞게 다시 나눴다(낙타 왕 → 사막 · 예티 → 설산 · 그리폰 → 성채). 넷이라 다섯 층 지역은 마지막 층에 첫 대장이 돌아온다. 균열 계단 · 긴급 의뢰는 앞의 셋만 쓴다
  forest: [{ art: "desert-scorpion-king", name: "사막 전갈왕" }, { art: "spider-queen", name: "여왕벌" }, { art: "magma-golem", name: "용암 해파리" }, { art: "ancient-treant", name: "버섯 대왕" }],
  ruins: [{ art: "snow-wolf-king", name: "설산 늑대왕" }, { art: "moon-wolf-king-clean", name: "월광 원숭이왕" }, { art: "minotaur", name: "광폭 토끼" }, { art: "wolf-king-clean", name: "고대 오우거" }],
  volcano: [{ art: "steel-helm-king", name: "강철 투구왕" }, { art: "ruin-sentinel", name: "폐허의 가면 정령" }, { art: "flame-wyvern-clean", name: "화염 비룡" }, { art: "fire-demon", name: "화염 마신" }],
  abyss: [{ art: "abyss-titan", name: "심연의 타이탄" }, { art: "void-lich", name: "공허의 물고기" }, { art: "bone-dragon", name: "심해 어인" }],
  // 두 달치 지역 6~10(2026-12-31) — 표가 없어 다섯 지역 모두 심연 대장 셋을 돌려 썼고, 균열 계단(climbFace)은 16단부터 빈 그림이었다.
  //   첫째 = 그 지역 대장(model.ts bossName 과 같은 이름) · 둘째 = 새 중간 대장(11 · 12번 장) · 셋째 = 앞 지역에서 돌아온 대장. 셋씩이어야 한다(climbFace 가 지역마다 셋을 센다)
  steppe2: [{ art: "dusk-captain", name: "황혼 기병대장" }, { art: "dusk-eagle-king", name: "황혼 수리 왕" }, { art: "goblin-warlord", name: "고블린 대족장" }],
  desert2: [{ art: "redsand-tyrant", name: "적사 폭군" }, { art: "death-worm-king", name: "올고이 호르호이 왕" }, { art: "spider-queen", name: "여왕벌" }],
  tundra: [{ art: "frost-giant-king", name: "서리 거인왕" }, { art: "mammoth-chief", name: "매머드 족장" }, { art: "moon-wolf-king-clean", name: "월광 원숭이왕" }],
  citadel: [{ art: "iron-khan", name: "흑철 대칸" }, { art: "siege-yak", name: "공성 야크" }, { art: "void-lich", name: "공허의 물고기" }],
  sky: [{ art: "storm-luu", name: "태초의 폭풍룡" }, { art: "khan-garid", name: "칸 가리드" }, { art: "ruin-sentinel", name: "폐허의 가면 정령" }],
});

/** Sketchfab 몬스터 다섯(2026-11-23, 사용자: "sketchfab 에서 받아 적용" — CC BY, 작가 · 원본은 docs/CREDITS.md).
 * 받은 3D 모델을 우리 셀 그림체로 다시 렌더(art-gen/blender/sketchfab_monsters.py)해 지역 변종 끝에 붙였다 — 종류(체력 · 속도 · 보상)는 그대로라 밸런스 무관 */
export const SKETCHFAB_MONSTER_ARTS = ["sf-mushy", "sf-eyeplant", "sf-plant", "sf-bat", "sf-tentacle",
  // 2차 일곱(2026-11-24, 사용자: "sketchfab 에서 바꿀 수 있는 거 다") — 화산 · 심연 · 폐허 · 초원 변종
  "sf-cyclops", "sf-dragon-red", "sf-ghost",
  // 2026-11-25 "셀 그림으로 통일" — 사실적인 질감이 남은 골렘 셋 · 아기 청룡 · 대장 일곱은 뺐다(셀 몬스터로 되돌림)
] as const;
export const SKETCHFAB_BOSS_ARTS: readonly string[] = [];

/** 사냥터 일반 몬스터 변종 — 같은 종류가 다음에 나올 때 다음 변종 */
export function huntMonsterVariant(kind: NormalKind, area: HuntingAreaDef, stage: number): MonsterArtDef | null {
  const list = HUNT_VARIANTS[area.id]?.[kind];
  if (!list || list.length === 0) return null;
  // 지역 안에서 센다(2026-12-07) — 예전엔 절대 층 번호로 세어 숲 첫 늑대가 대표(서리 설인)가 아니라 셋째 변종(보라 박쥐)으로 나왔다
  const turn = Math.floor(Math.max(0, stage - area.stageFrom) / Math.max(1, area.normalKinds.length));
  return list[turn % list.length];
}

/** 사냥터 지역 보스 — 지역 첫 스테이지는 대표, 이후 셋을 돌린다 */
export function huntBossVariant(area: HuntingAreaDef, stage: number): MonsterArtDef {
  if (isKaraburanStage(stage)) return KARABURAN_FACE;   // 24층 결전(titans/karaburan.ts) — 그 층이 아직 도전 층일 때만
  const list = HUNT_BOSSES[area.id] ?? HUNT_BOSSES.abyss;
  return list[Math.max(0, stage - area.stageFrom) % list.length];
}

/** 도감에 싣는 모든 얼굴 (중복 그림은 한 번) — 사냥터 · 성문 방어 공용 */
export function bestiaryEntries(): Array<MonsterArtDef & { boss: boolean; area: string }> {
  const seen = new Set<string>();
  const out: Array<MonsterArtDef & { boss: boolean; area: string }> = [];
  for (const [area, kinds] of Object.entries(HUNT_VARIANTS)) {
    for (const list of Object.values(kinds)) for (const m of list ?? []) if (!seen.has(m.art)) { seen.add(m.art); out.push({ ...m, boss: false, area }); }
  }
  for (const [area, list] of Object.entries(HUNT_BOSSES)) for (const m of list) if (!seen.has(m.art)) { seen.add(m.art); out.push({ ...m, boss: true, area }); }
  return out;
}

/** 새로 더한 원화 20장 (2026-10-06) — 검증이 '그리는 곳이 있는지'를 본다 */
export const NEW_MONSTER_ARTS = [
  "magma-imp", "void-imp", "goblin-shaman", "skeleton-goblin", "frost-wolf", "hellhound", "stone-troll", "armored-ogre", "lava-drake", "storm-drake",
  "thorn-boar-king", "ancient-treant", "ruin-sentinel", "magma-golem", "void-lich", "goblin-warlord", "spider-queen", "minotaur", "fire-demon", "bone-dragon",
];

/**
 * 발견 기록 이전 (2026-10-06, 사용자: "미발견 몬스터는 그림자만 보이게") — 예전 저장에는 '본 몬스터' 기록이 없다.
 * 처치 기록이 있는 종류의 **원래 그림**과, 보스를 잡아 본 계정이면 열린 지역의 원래 대장을 본 것으로 친다. 새 원화 20장은 새로 만나야 보인다
 */
const LEGACY_KIND_ART: Record<string, string> = { slime: "slime", goblin: "goblin", wolf: "shadow-wolf-clean", ogre: "ogre", dragon: "dragon" };
const LEGACY_AREA_BOSS = ["moss-golem-clean", "moon-wolf-king-clean", "wolf-king-clean", "flame-wyvern-clean", "abyss-titan"];
export function legacySeenMonsters(kills: Partial<Record<string, number>>, pioneeredArea: number): string[] {
  const out = Object.entries(LEGACY_KIND_ART).filter(([k]) => (kills[k] ?? 0) > 0).map(([, art]) => art);
  if ((kills.boss ?? 0) > 0) out.push(...LEGACY_AREA_BOSS.slice(0, Math.max(1, pioneeredArea)));
  return out;
}

/** 원화 경로 → 도감 키(basename) */
export function monsterArtKey(path: string): string {
  return path.split("/").pop()?.replace(/(-hit|-defeat)?\.png$/, "") ?? "";
}

/** 도감 썸네일(128px) — 대장 원화는 1024px 라 도감 30칸이 휴대폰 회선에서 늦게 떴다 */
export function bestiaryThumb(art: string): string {
  return `titans/generated/monsters/thumbs/${art}.webp`;
}
