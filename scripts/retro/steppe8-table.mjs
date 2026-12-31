// 8판 몬스터 · 대장 · 펫 표 (2026-12-31 사용자: "몬스터랑 펫이 아직도 ai 이질감 … 보스몬스터까지 캐릭터랑 탈것에 맞춰" → 시안 확정 "모두 진행" + "펫도 성장해서 진화")
//   원본 = 나노바나나 3 시트(vendor/nanobanana/steppe8/*.webp, 자홍 바탕, 왼쪽을 봄). 시트 하나 = 칸 cols × rows, 칸 순서는 윗줄 왼쪽부터.
//   ref = 키를 맞출 기준 칸, refH = 그 칸의 줄인 키(점). 같은 시트의 다른 칸은 원본 키 비율 그대로 줄여 크기 차이(우는토끼 < 불곰)를 지킨다 — min · max 로 끝만 자른다.
//   fixH = 칸마다 같은 키(펫 — 초원 펫과 같은 키 74, 진화 2단 · 3단은 더 크게). 칸 값 null 은 쓰지 않는 칸.
//   [id, 이름, 키?] — 셋째 값이 있으면 그 칸만 그 키로(생성 원화 QA 가 작다고 본 칸). id 가 pet- 로 시작하면 이미 있는 펫 자리를 다시 굽는다(이름은 OWN 줄에서), 아니면 새 id(m8- 일반 · b8- 대장).
//   creatures-steppe8.mjs 가 이 표로 굽고, vendor-monsters.mjs 가 OWN 에 이름을 싣는다. 게임 배치는 src/titans/bestiary.ts(지역 × 종류).
export const STEPPE8 = [
  { sheet: "mon-meadow", cols: 3, rows: 2, ref: 3, refH: 58, min: 38, max: 70, cells: [["m8-marmot", "볼 빵빵 마멋"], ["m8-pika", "찍찍 우는토끼"], ["m8-dungbeetle", "똥 굴리는 쇠똥구리"], ["m8-cheesethief", "복면 치즈 도둑"], ["m8-grassspirit", "풀다발 정령"], ["m8-sheepbandit", "양가죽 도적"]] },
  { sheet: "mon-gobi", cols: 3, rows: 2, ref: 0, refH: 58, min: 38, max: 70, cells: [["m8-sandbandit", "모래 도적"], ["m8-skullshaman", "낙타 머리뼈 무당"], ["m8-ambusharcher", "바위 뒤 매복 궁수"], ["m8-gobiwolf", "마른 고비 늑대"], ["m8-scorpion", "고비 전갈"], ["m8-agama", "두꺼비머리 도마뱀"]] },
  { sheet: "mon-altai", cols: 3, rows: 2, ref: 3, refH: 62, min: 40, max: 72, cells: [["m8-frostwolf", "서리 늑대"], ["m8-lynx", "설산 스라소니"], ["m8-goldeneagle", "알타이 검독수리"], ["m8-almas", "알마스"], ["m8-brownbear", "포효하는 불곰"], ["m8-balbal", "걷는 발발 석상"]] },
  { sheet: "mon-karakorum", cols: 3, rows: 2, ref: 3, refH: 60, min: 40, max: 72, cells: [["m8-shieldguard", "큰 방패 수비병"], ["m8-rambrute", "통나무 공성꾼"], ["m8-engineer", "망치 공병"], ["m8-crossbow", "성채 쇠뇌병"], ["m8-firepot", "겁먹은 불항아리병"], ["m8-warcrow", "투구 쓴 전령 까마귀"]] },
  { sheet: "mon-sky", cols: 3, rows: 2, ref: 3, refH: 60, min: 40, max: 72, cells: [null, ["m8-stormarcher", "먹구름 궁수"], ["m8-smokewolf", "연기 두른 검은 늑대"], ["m8-scout", "쌍단검 척후"], ["m8-glaiveguard", "흑금 언월도 정예병"], ["m8-drummer", "먹구름 북잡이"]] },
  // 폭풍 무당 · 하늘 무당 넋은 깃털 머리장식을 몽골 무당 차림(술 가리개 · 사슴뿔 쇠관 · 청동 거울)으로 고친 칸을 쓴다. 나머지 넷은 어려움 난도 보기 그림
  { sheet: "hard-shamanfix", cols: 3, rows: 2, ref: 0, refH: 60, min: 40, max: 72, cells: [["m8-stormshaman", "폭풍 무당"], ["m8-shamanghost", "하늘 무당 넋"], null, null, null, null] },
  { sheet: "mon-dusk", cols: 3, rows: 2, ref: 3, refH: 60, min: 40, max: 76, cells: [["m8-duskwolf", "황혼 늑대 우두머리"], ["m8-saiga", "코가 웃긴 사이가"], ["m8-horsearcher", "노련한 기마 궁수"], ["m8-lassoman", "우르가 올가미꾼"], ["m8-wrestler", "배불뚝이 씨름꾼"], ["m8-warbull", "짐 진 무장 황소"]] },
  { sheet: "mon-redcanyon", cols: 3, rows: 2, ref: 4, refH: 60, min: 40, max: 76, cells: [["m8-claybrute", "붉은 흙 망치 장정"], ["m8-protofossil", "프로토케라톱스 화석", 46], ["m8-dhole", "붉은 승냥이"], ["m8-raptorfossil", "랩터 화석"], ["m8-slinger", "투석 도적"], ["m8-vulture", "뼈 문 수염수리"]] },
  { sheet: "mon-glacier", cols: 3, rows: 2, ref: 4, refH: 62, min: 40, max: 76, cells: [["m8-wolverine", "울버린"], ["m8-snowleopard", "눈표범"], ["m8-snowyowl", "흰올빼미"], ["m8-almaselder", "알마스 장로"], ["m8-iceaxe", "얼음도끼 부족 전사"], ["m8-snowballer", "뼈 가면 눈뭉치꾼"]] },
  { sheet: "mon-blackcitadel", cols: 3, rows: 2, ref: 3, refH: 62, min: 40, max: 78, cells: [["m8-ironknight", "뿔 투구 철퇴 기사"], ["m8-executioner", "두건 처형인"], ["m8-gatekeeper", "졸린 문지기", 66], ["m8-firelance", "화창 사수"], ["m8-arrowcart", "겁먹은 화전 수레병"], ["m8-falconer", "매사냥꾼"]] },
  { sheet: "mon-skythrone", cols: 3, rows: 2, ref: 3, refH: 62, min: 42, max: 78, cells: [["m8-borte", "푸른 늑대 뵈르테 치노"], ["m8-maral", "흰 사슴 고아 마랄"], ["m8-skyeagle", "흰 하늘독수리"], ["m8-skyguard", "천공 근위병"], ["m8-cloudyak", "구름 털 야크"], null] },
  // 대장 — 사람 꼴 대장을 104 로 두고 같은 비율. 하늘 진영 첫 칸(작은 카라부란)은 24층 결전 그림(karaburan)이 따로 있어 안 쓴다
  { sheet: "boss-meadow", cols: 3, rows: 1, ref: 2, refH: 104, min: 84, max: 118, boss: true, cells: [["b8-cairn", "돌무지 수호령"], ["b8-marmotkhan", "마멋 칸"], ["b8-banditchief", "애꾸 도적 두목"]] },
  { sheet: "boss-gobi", cols: 3, rows: 1, ref: 2, refH: 110, min: 84, max: 118, boss: true, cells: [["b8-scorpionking", "청동 왕관 전갈왕"], ["b8-sandworm", "올고이코르코이"], ["b8-camelbandit", "쌍봉낙타 도적왕"]] },
  { sheet: "boss-altai", cols: 3, rows: 1, ref: 1, refH: 106, min: 84, max: 118, boss: true, cells: [["b8-whitewolfking", "흰 늑대왕"], ["b8-almaschief", "알마스 족장"], ["b8-icecolossus", "얼음 발발 거상"]] },
  { sheet: "boss-karakorum", cols: 3, rows: 1, ref: 0, refH: 106, min: 84, max: 118, boss: true, cells: [["b8-ironhelm", "강철 투구왕"], ["b8-siegecart", "공성 쇠뇌 수레"], ["b8-stonelion", "돌사자 수호상"]] },
  { sheet: "boss-sky", cols: 3, rows: 1, ref: 1, refH: 108, min: 84, max: 118, boss: true, cells: [null, ["b8-greatshaman", "큰 폭풍 무당"], ["b8-thunderyak", "천둥 야크"]] },
  { sheet: "boss-dusk", cols: 3, rows: 1, ref: 1, refH: 104, min: 84, max: 118, boss: true, cells: [["b8-duskcaptain", "황혼 기병대장"], ["b8-wrestlerkhan", "씨름 챔피언 칸"], ["b8-shewolf", "늙은 어미 늑대"]] },
  { sheet: "boss-redcanyon", cols: 3, rows: 1, ref: 1, refH: 104, min: 84, max: 118, boss: true, cells: [["b8-tarbofossil", "적사 폭군"], ["b8-banditqueen", "협곡 도적 여왕"], ["b8-motherscorpion", "어미 붉은 전갈"]] },
  { sheet: "boss-glacier", cols: 3, rows: 1, ref: 2, refH: 106, min: 84, max: 118, boss: true, cells: [["b8-frostgiant", "서리 거인왕"], ["b8-cavebear", "고대 동굴곰"], ["b8-blizzardshaman", "눈보라 무녀"]] },
  { sheet: "boss-blackcitadel", cols: 3, rows: 1, ref: 0, refH: 106, min: 84, max: 118, boss: true, cells: [["b8-blackkhan", "흑철 대칸"], ["b8-ironwarhorse", "흑철 군마"], ["b8-mastersmith", "성채 대장장이"]] },
  { sheet: "boss-skythrone", cols: 3, rows: 1, ref: 1, refH: 114, min: 84, max: 120, boss: true, cells: [["b8-stormdragon", "태초의 폭풍룡"], ["b8-khanspirit", "옛 대칸의 넋"], ["b8-skywolfking", "하늘 늑대왕"]] },
  // 펫 — 아기(1단)는 이미 있는 자리 다시 굽기. 목장 펫 셋(양 · 염소 · 방카르)은 목장 세션 그림(pets-ranch.mjs)을 그대로 두어 상점 시트 끝 세 칸은 안 쓴다
  { sheet: "pet-hatch", cols: 3, rows: 2, fixH: 74, pet: true, cells: [["pet-slime"], ["pet-goblin"], ["pet-wolf"], ["pet-ogre"], ["pet-dragon"], ["pet-boss"]] },
  { sheet: "pet-shop", cols: 3, rows: 3, fixH: 74, pet: true, cells: [["pet-cat"], ["pet-frog"], ["pet-fox"], ["pet-penguin"], ["pet-eaglechick"], ["pet-skywolf"], null, null, null] },
  // 진화 — 윗줄 2단(청년, 키 82), 아랫줄 3단(어른, 키 92). id = pet-<종>-2 · pet-<종>-3
  { sheet: "evo-1", cols: 3, rows: 2, fixH: [82, 82, 82, 92, 92, 92], pet: true, cells: [["pet-slime-2"], ["pet-goblin-2"], ["pet-wolf-2"], ["pet-slime-3"], ["pet-goblin-3"], ["pet-wolf-3"]] },
  { sheet: "evo-2", cols: 3, rows: 2, fixH: [82, 82, 82, 92, 92, 92], pet: true, cells: [["pet-ogre-2"], ["pet-dragon-2"], ["pet-boss-2"], ["pet-ogre-3"], ["pet-dragon-3"], ["pet-boss-3"]] },
  // 날쥐는 다 커도 작은 짐승이라 2단 70 · 3단 76
  { sheet: "evo-3", cols: 3, rows: 2, fixH: [82, 82, 82, 92, 92, 92], pet: true, cells: [["pet-cat-2"], ["pet-frog-2", null, 70], ["pet-fox-2"], ["pet-cat-3"], ["pet-frog-3", null, 76], ["pet-fox-3"]] },
  { sheet: "evo-4", cols: 3, rows: 2, fixH: [82, 82, 82, 92, 92, 92], pet: true, cells: [["pet-penguin-2"], ["pet-eaglechick-2"], ["pet-skywolf-2"], ["pet-penguin-3"], ["pet-eaglechick-3"], ["pet-skywolf-3"]] },
  { sheet: "evo-5", cols: 3, rows: 2, fixH: [82, 82, 82, 92, 92, 92], pet: true, cells: [["pet-lamb-2"], ["pet-goatkid-2"], ["pet-bankhar-2"], ["pet-lamb-3"], ["pet-goatkid-3"], ["pet-bankhar-3"]] },
];
