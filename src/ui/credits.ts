/**
 * 외부 3D 모델 크레딧 (2026-11-23, 사용자: "sketchfab 에서 다운되는 거 찾아다가 게임에 적용").
 * 모두 Sketchfab 의 CC BY 4.0(작가 표기 · 상업 이용 허용). 원본 모델을 그대로 쓰지 않고 우리 셀 그림체로 다시 렌더했다(변경 표시 — CC BY 요건).
 * 설정 → 더 보기 → 외부 그림 크레딧 이 이 표를 보여 준다. 문서 사본은 docs/CREDITS.md(같이 고친다)
 */
export type ModelCredit = { title: string; author: string; url: string; use: string };

export const SKETCHFAB_CREDITS: readonly ModelCredit[] = [
  // 몬스터 · 대장 · 펫 전부(2026-11-25, 사용자: "새로운 리소스들로 풍 균일하게") — 한 작가 50종 묶음(CC0, 표기는 의무 아님 · 감사 표기). 렌더 art-gen/blender/qt_monsters.py
  { title: "Ultimate Monsters", author: "Quaternius", url: "https://quaternius.com/packs/ultimatemonsters.html", use: "몬스터 · 대장 · 펫 그림 전부 (CC0)" },
  // 동료 58명 · 동료 스킨(2026-11-30, 사용자: "동료리소스 실제 조금더 좋은걸로" → KayKit, "사람이 아닌 비버로") — 몸 · 옷 · 무기 · 동작은 KayKit, 머리는 주인공과 같은 비버(CC0, 감사 표기). 렌더 art-gen/blender/kaykit_allies.py
  { title: "Character Pack: Adventurers", author: "Kay Lousberg (KayKit)", url: "https://kaylousberg.itch.io/kaykit-adventurers", use: "동료 몸 · 옷 · 갑옷 · 무기 (CC0)" },
  { title: "Character Animations", author: "Kay Lousberg (KayKit)", url: "https://kaylousberg.itch.io/kaykit-character-animations", use: "동료 대기 · 걷기 · 공격 · 피격 동작 (CC0)" },
  // 동료 머리 · 귀 · 꼬리 = 리트리버(2026-12-01, 사용자: "동료 리트리버 리소스 다운로드 수정") — 털색 · 흰자 눈 · 주둥이 · 혀는 우리가 바꿔 그렸다. 같은 날 "동료를 조금더 다양하게" → 귀 · 주둥이 · 꼬리 · 무늬를 바꿔 견종 6 · 동물 7 갈래. 렌더 art-gen/blender/lib/retriever_head.py
  { title: "Dog Cartoon", author: "Miguexx24", url: "https://sketchfab.com/3d-models/dog-cartoon-2140e86988ea47d9b2958eef50de4e81", use: "동료 머리 바탕 — 리트리버 · 시바 · 허스키 · 코기 · 비글 · 달마시안과 고양이 · 여우 · 곰 · 판다 · 너구리 · 사자 · 호랑이 갈래로 고쳐 씀" },
  // 동전 마을 오락실 팩(public/skinpacks/retro) 몬스터 · 대장 4판(2026-12-08, 사용자: "쓸만한 몬스터 4개 골랐어 리소스 수정" → 2판 고른 12종 + 색 돌림) — 받은 도트를 게임 시트(대기 · 예비 · 공격 · 피격)로 다시 엮고 왼쪽을 보게 뒤집었다. 원본 scripts/retro/vendor/
  { title: "Ninja Adventure", author: "pixel-boy · AAA", url: "https://pixel-boy.itch.io/ninja-adventure-asset-pack", use: "동전 마을 오락실 팩 몬스터 · 대장 대부분 · 성문 방어 스킬 아이콘 · 위에서 보는 사냥터의 주인공 · 동료(상하좌우 걷기) (CC0)" },
  { title: "16x16 DungeonTileset II", author: "0x72", url: "https://0x72.itch.io/dungeontileset-ii", use: "동전 마을 오락실 팩 오우거 · 돌 거인 (CC0)" },
  { title: "Monsters: Slime, Skeleton and Goblin", author: "CookieEfedu", url: "https://opengameart.org/content/monsters-slime-skeleton-and-goblin", use: "동전 마을 오락실 팩 슬라임 (CC BY 4.0)" },
  { title: "Classic Knight Animated", author: "Disthron", url: "https://opengameart.org/content/classic-knight-animated", use: "동전 마을 오락실 팩 주인공 — 은빛 기사 (CC0)" },
  { title: "Viking Shieldmaiden Animated", author: "DezrasDragons", url: "https://opengameart.org/content/viking-shieldmaiden-animated", use: "동전 마을 오락실 팩 주인공 — 뿔투구 방패수 · 동료 힐다(망토 · 머리 색 바꿈) (CC0)" },
  { title: "Samurai Animated", author: "DezrasDragons", url: "https://opengameart.org/content/samurai-animated", use: "동전 마을 오락실 팩 주인공 — 삿갓 무사 (CC0)" },
  { title: "Esquire [Animated] - Classic Hero Edit", author: "Umz", url: "https://opengameart.org/content/esquire-animated-classic-hero-edit", use: "동전 마을 오락실 팩 주인공 — 황금 기사(갑옷을 금빛으로 칠함) (CC0)" },
  { title: "Ninja [Animated]", author: "DezrasDragons", url: "https://opengameart.org/content/ninja-animated", use: "동전 마을 오락실 팩 주인공 — 흑영 닌자 (CC0)" },
  { title: "Ranger [Animated]", author: "DezrasDragons", url: "https://opengameart.org/content/ranger-animated", use: "동전 마을 오락실 팩 주인공 — 여우 궁수 (CC0)" },
  { title: "Mr. Necromancer Man [Animated]", author: "Disthron", url: "https://opengameart.org/content/mr-necromancer-man-animated", use: "동전 마을 오락실 팩 동료 강령술사 몸 — 세라 · 도도 · 시시 · 타이드 · 어비스 · 엠버, 같은 몸은 옷 색으로 나눔 (CC0)" },
  { title: "Musketeer Officer & Caonnon [Animated]", author: "Disthron", url: "https://opengameart.org/content/musketeer-officer-caonnon-animated", use: "동전 마을 오락실 팩 동료 총사 대장 몸 — 루나 · 솔라 · 렉스 · 오리온, 같은 몸은 옷 색으로 나눔 (CC0)" },
  { title: "Classic Pirate Captain [Animated]", author: "DezrasDragons", url: "https://opengameart.org/content/classic-pirate-captain-animated", use: "동전 마을 오락실 팩 동료 해적 선장 몸 — 녹스 · 코랄, 같은 몸은 옷 색으로 나눔 (CC0)" },
  { title: "Mr Knife Guy [Animated]", author: "Disthron", url: "https://opengameart.org/content/mr-knife-guy-animated", use: "동전 마을 오락실 팩 동료 단검 도적 몸 — 미아 · 토토 · 키키 · 레드, 같은 몸은 옷 색으로 나눔 (CC0)" },
  { title: "Ye Oldy Armored Knife Guy [Animated]", author: "Disthron", url: "https://opengameart.org/content/ye-oldy-armored-knife-guy-animated", use: "동전 마을 오락실 팩 동료 갑옷 단검수 몸 — 가렌 · 하하 · 라라 · 덕 · 코코, 같은 몸은 옷 색으로 나눔 (CC0)" },
  { title: "Ye Oldy Musket Guy [Animated]", author: "Disthron", url: "https://opengameart.org/content/ye-oldy-musket-guy-animated", use: "동전 마을 오락실 팩 동료 머스킷 병사 몸 — 레온 · 루루 · 리드, 같은 몸은 옷 색으로 나눔 (CC0)" },
  { title: "Ye Oldy Spike Guy [Animated]", author: "Disthron", url: "https://opengameart.org/content/ye-oldy-spike-guy-animated", use: "동전 마을 오락실 팩 동료 가시 전사 몸 — 아리 · 스톰 · 피닉스, 같은 몸은 옷 색으로 나눔 (CC0)" },
  { title: "Troll [Animated] - Classic Hero Edit", author: "Umz", url: "https://opengameart.org/content/troll-animated-classic-hero-edit", use: "동전 마을 오락실 팩 동료 오우거 몸 — 보보 · 블레이즈 · 타이탄 · 브론, 같은 몸은 옷 색으로 나눔 (CC0)" },
  { title: "Rabbit - Surge [Animated]", author: "DezrasDragons", url: "https://opengameart.org/content/rabbit-surge-animated", use: "동전 마을 오락실 팩 동료 토끼 몸 — 보니 · 도트 · 바오(털색 바꿈), 같은 몸은 옷 색으로 나눔 (CC BY 3.0)" },
  { title: "Frog [Classic Hero]", author: "xxgicoxx", url: "https://opengameart.org/content/frog-classic-hero", use: "동전 마을 오락실 팩 동료 개구리 몸 — 마리나 · 브룩 · 윌로, 같은 몸은 옷 색으로 나눔 (CC0)" },
  { title: "Mechanic [Animated]", author: "DezrasDragons", url: "https://opengameart.org/content/mechanic-animated", use: "동전 마을 오락실 팩 동료 정비공 몸 — 볼트 · 피피 · 애시 · 구구, 같은 몸은 옷 색으로 나눔 (CC0)" },
  { title: "Guy In Yellow [Animated] - Classic Hero Edit", author: "Umz", url: "https://opengameart.org/content/guy-in-yellow-animated-classic-hero-edit", use: "동전 마을 오락실 팩 동료 노란 옷 모험가 몸 — 셀레스 · 세이지 · 가이아, 같은 몸은 옷 색으로 나눔 (CC0)" },
  { title: "Plucky Girl Adventuror [Animated]", author: "Disthron", url: "https://opengameart.org/content/plucky-girl-adventuror-animated", use: "동전 마을 오락실 팩 동료 모험가 소녀 몸 — 모모 · 오로라 · 루비, 같은 몸은 색으로 나눔 (CC0)" },
  { title: "Musketeer Officer & Caonnon [Animated] (Cannon Guy)", author: "Disthron", url: "https://opengameart.org/content/musketeer-officer-caonnon-animated", use: "동전 마을 오락실 팩 동료 대포수 몸 — 로키 · 템페스트 · 오텀, 같은 몸은 색으로 나눔 (CC0)" },
  { title: "Skeleton Guy [Animated]", author: "Disthron", url: "https://opengameart.org/content/skeleton-guy-animated", use: "동전 마을 오락실 팩 동료 해골 검사 몸 — 프로스트 · 콩 · 오닉스, 같은 몸은 색으로 나눔 (CC0)" },
  { title: "Burning Man [Animated]", author: "Disthron", url: "https://opengameart.org/content/burning-man-animated", use: "동전 마을 오락실 팩 동료 불타는 자 몸 — 파이로 · 인페르노 · 신더, 같은 몸은 색으로 나눔 (CC0)" },
  { title: "Red Demons [Animated] - Classic Hero Edit", author: "Umz", url: "https://opengameart.org/content/red-demons-animated-classic-hero-edit", use: "동전 마을 오락실 팩 동료 꼬마 악마 · 삼지창 도깨비 몸 — 감자 · 플린트 · 리바이어선 · 나나 · 페블, 같은 몸은 색으로 나눔 (CC0)" },
  { title: "Ninja [Animated] (black, 32x32)", author: "morgan3d", url: "https://opengameart.org/content/ninja-animated-0", use: "동전 마을 오락실 팩 동료 붉은 띠 닌자 몸 — 호크 · 게일, 같은 몸은 색으로 나눔 (CC0)" },
  { title: "Dwarf Man", author: "bleddyuffles", url: "https://opengameart.org/content/dwarf-man", use: "동전 마을 오락실 팩 동료 드워프 몸 — 앤빌 · 버치 · 모스(수염 · 옷 색 바꿈), 같은 몸은 색으로 나눔 (CC BY 3.0)" },
  { title: "Aki [Animated] - Classic Hero Edit", author: "Umz", url: "https://opengameart.org/content/aki-animated-classic-hero-edit", use: "동전 마을 오락실 팩 마을 주민 — 떠돌이 대장장이 (CC0)" },
  { title: "Chef [Animated] - Classic Hero Edit", author: "Umz", url: "https://opengameart.org/content/chef-animated-classic-hero-edit", use: "동전 마을 오락실 팩 마을 주민 — 주막 요리사 (CC0)" },
  { title: "Green Cap Character (Classic Hero Edit)", author: "isaiah658", url: "https://opengameart.org/content/green-cap-character-classic-hero-edit", use: "동전 마을 오락실 팩 마을 주민 — 심부름꾼 소년 (CC0)" },
  { title: "Mrs. Man", author: "knekko", url: "https://opengameart.org/content/mrs-man", use: "동전 마을 오락실 팩 마을 주민 — 이야기꾼 소녀 (CC0)" },
  { title: "Gentleman Spy [Animated]", author: "DezrasDragons", url: "https://opengameart.org/content/gentleman-spy-animated", use: "동전 마을 오락실 팩 마을 주민 — 유물 감정사 (CC0)" },
  { title: "Soldier [Animated] - Classic Hero Edit", author: "Umz", url: "https://opengameart.org/content/soldier-animated-classic-hero-edit", use: "동전 마을 오락실 팩 마을 주민 — 성문 파수병 (CC0)" },
  { title: "Gremlin [Animated] - Classic Hero Edit", author: "Umz", url: "https://opengameart.org/content/gremlin-animated-classic-hero-edit", use: "동전 마을 오락실 팩 원정 비밀 상인 (CC0)" },
  // 동전 마을 오락실 팩 유물 아이콘(2026-12-09, 사용자: "유물도 픽셀내용으로 수정") — 39종은 받은 도트, 나머지는 우리 그림을 같은 40칸 도트로. scripts/retro/relics-pixel.mjs
  { title: "496 pixel art icons for medieval/fantasy RPG", author: "Henrique Lazarini (7Soul1)", url: "https://opengameart.org/content/496-pixel-art-icons-for-medievalfantasy-rpg", use: "동전 마을 오락실 팩 유물 아이콘 37종 · 메뉴 아이콘 (CC0)" },
  { title: "Resurrect 64 palette", author: "Kerrie Lake", url: "https://lospec.com/palette-list/resurrect-64", use: "동전 마을 오락실 팩 유물 · 아이콘 색 맞춤 팔레트(scripts/retro/icon-style.mjs) — 색 64개 목록만 씀" },
  // 동전 마을 오락실 팩 사냥터 배경(2026-12-09, 사용자: 맵 시안 6 · 8 · 9 · 11 "캐릭터, 동료들이 움직이는 것과 경계선이 명확하게") — scripts/retro/bg-vendor.mjs
  { title: "Superpowers Asset Packs — RPG battle backgrounds", author: "Pixel-boy (Sparklin Labs)", url: "https://github.com/sparklinlabs/superpowers-asset-packs", use: "동전 마을 오락실 팩 초원 · 화산 사냥터 · 성문 방어 배경(화산 = 밤 장면을 용암빛으로) (CC0)" },
  { title: "Forest Pass", author: "Blackwolfdave", url: "https://opengameart.org/content/forest-pass", use: "동전 마을 오락실 팩 숲 사냥터 · 성문 방어 배경 (CC0)" },
  { title: "Phantasy Dungeon Entrance", author: "ansimuz", url: "https://opengameart.org/content/phantasy-dungeon-entrance", use: "동전 마을 오락실 팩 폐허 사냥터 · 성문 방어 배경 (CC0)" },
  { title: "Gothicvania Town", author: "ansimuz", url: "https://opengameart.org/content/gothicvania-town", use: "동전 마을 오락실 팩 심연 사냥터 · 성문 방어 배경 — 하늘 · 마을 층만, 사람 없음 (CC0)" },
  // 효과음(2026-12-09, 사용자: 영상 속 무료 오픈소스 "제공하는 사운드를 우리 게임에 맞게 수정") — 소리 정의 CC0 · 재생 코드 MIT. src/ui/plink.ts · sfx.ts · game/sound.ts
  { title: "plinkfx", author: "Maxi (maximilianfeix)", url: "https://github.com/maximilianfeix/plinkfx", use: "효과음 — 사냥터 · 스킬 · 유물 · 상점 · 성문 방어 (소리 CC0 · 코드 MIT)" },
  // 2026-12-11 사용자: "나노바나나 · sprite gen 으로 만든 리소스 ICON/배경원화/사운드 적용" — 받은 그림이 아니라 직접 생성(원본 scripts/retro/vendor/nanobanana)
  { title: "나노바나나 (Google Gemini 이미지 모델)", author: "이 게임이 직접 생성", url: "https://gemini.google.com", use: "사냥터 스킬 아이콘 20 · 재화 아이콘 5 · 위에서 보는 사냥터 지역 배경 5 · 사냥터 피해 숫자와 CRITICAL! 같은 전투 글자 그림 · 활 · 지팡이 주인공 — 도트로 줄여 씀" },
  // 2026-12-14 사용자: "캐릭터도 초원전사 관련 칼/창/활/지팡이 관련 캐릭터 리소스" — 캐릭터 열하나와 몬스터 · 대장 그림도 같은 모델로 직접 생성
  { title: "나노바나나 2 (Google Gemini)", author: "이 게임이 직접 생성", url: "https://gemini.google.com", use: "초원 전사 캐릭터 11종(옆 · 위 보기 시트) · 몬스터 · 대장 원화 · 모험 카드 6장 · 일일 퀘스트 · 시즌 패스 아이콘 — 도트로 줄여 씀" },
  // 사냥터 바닥 소품(art-gen/blender/hunt_ground.py SF_PROPS)
  { title: "Low poly Stylized Nature Pack", author: "Satendra Saraswat", url: "https://sketchfab.com/3d-models/low-poly-stylized-nature-pack-9c773e846c6e4448b26b2cdecb2b91bf", use: "사냥터 바닥 덤불 · 꽃 · 버섯 · 결정 · 바위" },
  { title: "[FREE] Lowpoly Volcanic Rocks [Asset Pack]", author: "SimplePolygon", url: "https://sketchfab.com/3d-models/free-lowpoly-volcanic-rocks-asset-pack-4fe6a72f8afa4bafbd03cf384add10f0", use: "사냥터 바닥 바위 · 광석 · 성문 방어 낙석 바위" },
  { title: "Stylized mushrooms", author: "QumoDone", url: "https://sketchfab.com/3d-models/stylized-mushrooms-9d22e02ce2a548959b1c4c4c1d546842", use: "사냥터 바닥 빛나는 버섯(숲 · 심연)" },
  { title: "Cartoon fallen tree", author: "neon_dust", url: "https://sketchfab.com/3d-models/cartoon-fallen-tree-85be5e12759d460cb5f1f0d7a4c109b6", use: "사냥터 바닥 쓰러진 통나무(숲)" },
  { title: "Tree Stump stylized", author: "makcutka250", url: "https://sketchfab.com/3d-models/tree-stump-stylized-adb24e49311b48e69a95c3a5324817ec", use: "사냥터 바닥 그루터기(초원 · 숲)" },
  { title: "Cactus | Pack", author: "YadroGames", url: "https://sketchfab.com/3d-models/cactus-pack-588596f1601d48e6ad4cb24b31c3f33c", use: "사냥터 바닥 선인장(폐허)" },
  // 보석 주인공 캐릭터(2026-11-25, art-gen/blender/lib/sf_rig.py · render_anim2 char@fox — 비버 자세 값을 여우 뼈에 옮겨 렌더)
  { title: "Cartoon Character", author: "MartinDL", url: "https://sketchfab.com/3d-models/cartoon-character-c951392387944060966ac6e8e5cfd2e3", use: "주인공 캐릭터 '여우 모험가'" },
  // 세트 장비 아이콘(2026-12-01, 사용자: "리소스 자체가 퀄이 높아져야해" → 받은 모델 고해상도) — 부위로 떼어 계열색 · 등급 재질로 다시 칠했다. 렌더 art-gen/blender/gear_sf.py
  { title: "Modular Medieval Armor", author: "Jhon Panesso", url: "https://sketchfab.com/3d-models/modular-medieval-armor-f4156f249ea34c19afb57519f6b032af", use: "기사 세트 투구 · 흉갑 · 견갑 · 건틀릿 · 장화" },
  { title: "Fantasy scaled armor", author: "nordwar", url: "https://sketchfab.com/3d-models/fantasy-scaled-armor-c592ef6e41b346bca2e7de9109388276", use: "창기병 세트 비늘 투구 · 갑옷 · 견갑 · 팔토시 · 장화" },
  { title: "Golden Dragon Barbute 1.0", author: "Joan LP", url: "https://sketchfab.com/3d-models/golden-dragon-barbute-10-2447991caa0c456ead38917216189252", use: "창기병 세트 신화 투구" },
  { title: "4 Piece Leather Armor - MetaHuman (rigged)", author: "DevonLux", url: "https://sketchfab.com/3d-models/4-piece-leather-armor-metahuman-rigged-4c10a03dbf3a440c943d383d664248c1", use: "숲 사수 세트 가죽 갑옷 · 견갑 · 장화" },
  { title: "Leather Arm Guard with Support", author: "Multipainkiller Studio", url: "https://sketchfab.com/3d-models/leather-arm-guard-with-support-2ceaf152c27243c99b2c79da3c5115cb", use: "숲 사수 세트 장갑(팔 보호대)" },
  { title: "Wizard Robe and Hood", author: "K3DDesign", url: "https://sketchfab.com/3d-models/wizard-robe-and-hood-54823215e293428d8797086bf0cc4b9c", use: "현자 세트 로브 · 견갑, 숲 사수 세트 두건" },
  { title: "Wizard's Hat", author: "Incg5764", url: "https://sketchfab.com/3d-models/wizards-hat-8a9905ccc8a441cb8de17615812ceb50", use: "현자 세트 모자" },
  { title: "Arcane bracer", author: "Hobu", url: "https://sketchfab.com/3d-models/arcane-bracer-cc440a49df3c498287c70a8020e3225a", use: "현자 세트 장갑" },
  { title: "Lowpoly PBR Knight Armour", author: "soidev", url: "https://sketchfab.com/3d-models/lowpoly-pbr-knight-armour-7e8485a272784e6cb3b5bda68ff319fa", use: "현자 세트 신발" },
];

export const CREDIT_LICENSE = "CC BY 4.0(Quaternius · KayKit 는 CC0) — 우리 그림체(셀 음영 · 외곽선)로 다시 렌더해 바꿨다";
