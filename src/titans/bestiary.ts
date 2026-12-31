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

/** 사냥터 지역 × 종류 → 변종 (첫째가 그 지역의 대표)
 * 2026-12-31 8판(사용자: "몬스터랑 펫이 아직도 ai 이질감 … 캐릭터랑 탈것에 맞춰") — 지역 열 곳 모두 나노바나나 3 새 그림(m8-, scripts/retro/creatures-steppe8.mjs).
 * 종류(체력 · 속도 · 보상)는 그대로라 밸런스 무관. 같은 날 다른 세션이 지역 6~10 에 먼저 넣은 새 원화(064822e4, creatures-steppe6) 중 8판과 겹치지 않는 아홉은 셋째 변종으로 남겼다
 * (황혼 늑대 · 흰올빼미 · 천공 수호병은 8판 그림과 같은 짐승이라 뺐다). 대장은 지역마다 셋(균열 계단 climbFace 가 셋을 센다) · 첫 대장 이름 = 지역 bossName */
export const HUNT_VARIANTS: Record<string, Partial<Record<NormalKind, MonsterArtDef[]>>> = skinTable<Record<string, Partial<Record<NormalKind, MonsterArtDef[]>>>>({
  meadow: {
    slime: [{ art: "m8-marmot", name: "볼 빵빵 마멋" }, { art: "m8-pika", name: "찍찍 우는토끼" }, { art: "m8-dungbeetle", name: "똥 굴리는 쇠똥구리" }],
    goblin: [{ art: "m8-cheesethief", name: "복면 치즈 도둑" }, { art: "m8-grassspirit", name: "풀다발 정령" }, { art: "m8-sheepbandit", name: "양가죽 도적" }],
  },
  forest: {
    goblin: [{ art: "m8-sandbandit", name: "모래 도적" }, { art: "m8-skullshaman", name: "낙타 머리뼈 무당" }, { art: "m8-ambusharcher", name: "바위 뒤 매복 궁수" }],
    wolf: [{ art: "m8-gobiwolf", name: "마른 고비 늑대" }, { art: "m8-scorpion", name: "고비 전갈" }, { art: "m8-agama", name: "두꺼비머리 도마뱀" }],
  },
  ruins: {
    wolf: [{ art: "m8-frostwolf", name: "서리 늑대" }, { art: "m8-lynx", name: "설산 스라소니" }, { art: "m8-goldeneagle", name: "알타이 검독수리" }],
    ogre: [{ art: "m8-almas", name: "알마스" }, { art: "m8-brownbear", name: "포효하는 불곰" }, { art: "m8-balbal", name: "걷는 발발 석상" }],
  },
  volcano: {
    ogre: [{ art: "m8-shieldguard", name: "큰 방패 수비병" }, { art: "m8-rambrute", name: "통나무 공성꾼" }, { art: "m8-engineer", name: "망치 공병" }],
    dragon: [{ art: "m8-crossbow", name: "성채 쇠뇌병" }, { art: "m8-firepot", name: "겁먹은 불항아리병" }, { art: "m8-warcrow", name: "투구 쓴 전령 까마귀" }],
  },
  abyss: {
    dragon: [{ art: "m8-stormshaman", name: "폭풍 무당" }, { art: "m8-stormarcher", name: "먹구름 궁수" }],
    wolf: [{ art: "m8-smokewolf", name: "연기 두른 검은 늑대" }, { art: "m8-scout", name: "쌍단검 척후" }],
    ogre: [{ art: "m8-glaiveguard", name: "흑금 언월도 정예병" }, { art: "m8-drummer", name: "먹구름 북잡이" }],
  },
  steppe2: {
    wolf: [{ art: "m8-duskwolf", name: "황혼 늑대 우두머리" }, { art: "m8-saiga", name: "코가 웃긴 사이가" }],
    goblin: [{ art: "m8-horsearcher", name: "노련한 기마 궁수" }, { art: "m8-lassoman", name: "우르가 올가미꾼" }, { art: "dusk-raider", name: "황혼 창병" }],
    ogre: [{ art: "m8-wrestler", name: "배불뚝이 씨름꾼" }, { art: "m8-warbull", name: "짐 진 무장 황소" }, { art: "steppe-bison", name: "초원 들소" }],
  },
  desert2: {
    ogre: [{ art: "m8-claybrute", name: "붉은 흙 망치 장정" }, { art: "m8-protofossil", name: "프로토케라톱스 화석" }, { art: "canyon-brute", name: "협곡 거한" }],
    wolf: [{ art: "m8-dhole", name: "붉은 승냥이" }, { art: "m8-raptorfossil", name: "랩터 화석" }, { art: "sand-hyena", name: "모래 하이에나" }],
    dragon: [{ art: "m8-slinger", name: "투석 도적" }, { art: "m8-vulture", name: "뼈 문 수염수리" }, { art: "death-worm", name: "올고이 호르호이" }],
  },
  tundra: {
    wolf: [{ art: "m8-wolverine", name: "울버린" }, { art: "m8-snowleopard", name: "눈표범" }, { art: "snow-lynx", name: "설원 스라소니" }],
    ogre: [{ art: "m8-almaselder", name: "알마스 장로" }, { art: "m8-iceaxe", name: "얼음도끼 부족 전사" }, { art: "woolly-rhino", name: "털코뿔소" }],
    dragon: [{ art: "m8-snowyowl", name: "흰올빼미" }, { art: "m8-snowballer", name: "뼈 가면 눈뭉치꾼" }],
  },
  citadel: {
    // 얼굴 밀도(2026-12-31): 두 달치 계획은 층마다 반나절(60일 ÷ 120층)이다. 지역마다 얼굴이 아홉(일반 6 + 대장 3)이면 13~16층인 지역 6~8 은 얼굴 하나에 1.2~1.5층인데
    //   성채는 20층이라 2.2층, 천공왕좌는 22층이라 2.0층씩 이어졌다. 층이 많은 두 지역에 일반 몬스터를 더해 지역 6~10 모두 얼굴 하나에 1.6층(0.8일) 이하로 맞췄다
    //   새 그림 여섯(15번 장) + 앞 성채에서 돌아온 전령 까마귀. verify-systems 가 이 밀도를 지킨다
    ogre: [{ art: "m8-ironknight", name: "뿔 투구 철퇴 기사" }, { art: "m8-executioner", name: "두건 처형인" }, { art: "m8-gatekeeper", name: "졸린 문지기" }, { art: "siege-hammerer", name: "공성 망치병" }, { art: "war-mastiff", name: "흑철 군견" }],
    dragon: [{ art: "m8-firelance", name: "화창 사수" }, { art: "m8-arrowcart", name: "겁먹은 화전 수레병" }, { art: "m8-falconer", name: "매사냥꾼" }, { art: "fort-crossbow", name: "흑철 쇠뇌병" }, { art: "m8-warcrow", name: "투구 쓴 전령 까마귀" }],
  },
  sky: {
    dragon: [{ art: "m8-skyeagle", name: "흰 하늘독수리" }, { art: "m8-shamanghost", name: "하늘 무당 넋" }, { art: "sky-luu", name: "구름 용" }],
    ogre: [{ art: "m8-skyguard", name: "천공 근위병" }, { art: "m8-cloudyak", name: "구름 털 야크" }, { art: "storm-golem", name: "뇌운 거인" }],
    wolf: [{ art: "m8-borte", name: "푸른 늑대 뵈르테 치노" }, { art: "m8-maral", name: "흰 사슴 고아 마랄" }, { art: "star-deer", name: "별빛 사슴" }, { art: "wind-fox", name: "바람 여우" }, { art: "wind-foal", name: "바람말 히모리" }],
  },
});

/** 사냥터 지역 보스 — 대표 · 중간 보스 · 숨은 대장 (원정 장과 같은 얼굴들). 8판 새 그림(b8-) — 하늘 진영 셋째는 망가스(abyss-titan, 2026-12-31 다시 그림) */
export const HUNT_BOSSES: Record<string, MonsterArtDef[]> = skinTable<Record<string, MonsterArtDef[]>>({
  meadow: [{ art: "b8-cairn", name: "돌무지 수호령" }, { art: "b8-marmotkhan", name: "마멋 칸" }, { art: "b8-banditchief", name: "애꾸 도적 두목" }],
  forest: [{ art: "b8-scorpionking", name: "사막 전갈왕" }, { art: "b8-sandworm", name: "올고이코르코이" }, { art: "b8-camelbandit", name: "쌍봉낙타 도적왕" }],
  ruins: [{ art: "b8-whitewolfking", name: "설산 늑대왕" }, { art: "b8-almaschief", name: "알마스 족장" }, { art: "b8-icecolossus", name: "얼음 발발 거상" }],
  volcano: [{ art: "b8-ironhelm", name: "강철 투구왕" }, { art: "b8-siegecart", name: "공성 쇠뇌 수레" }, { art: "b8-stonelion", name: "돌사자 수호상" }],
  abyss: [{ art: "b8-greatshaman", name: "큰 폭풍 무당" }, { art: "b8-thunderyak", name: "천둥 야크" }, { art: "abyss-titan", name: "망가스" }],
  steppe2: [{ art: "b8-duskcaptain", name: "황혼 기병대장" }, { art: "b8-wrestlerkhan", name: "씨름 챔피언 칸" }, { art: "b8-shewolf", name: "늙은 어미 늑대" }],
  desert2: [{ art: "b8-tarbofossil", name: "적사 폭군" }, { art: "b8-banditqueen", name: "협곡 도적 여왕" }, { art: "b8-motherscorpion", name: "어미 붉은 전갈" }],
  tundra: [{ art: "b8-frostgiant", name: "서리 거인왕" }, { art: "b8-cavebear", name: "고대 동굴곰" }, { art: "b8-blizzardshaman", name: "눈보라 무녀" }],
  citadel: [{ art: "b8-blackkhan", name: "흑철 대칸" }, { art: "b8-ironwarhorse", name: "흑철 군마" }, { art: "b8-mastersmith", name: "성채 대장장이" }],
  sky: [{ art: "b8-stormdragon", name: "태초의 폭풍룡" }, { art: "b8-khanspirit", name: "옛 대칸의 넋" }, { art: "b8-skywolfking", name: "하늘 늑대왕" }],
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
