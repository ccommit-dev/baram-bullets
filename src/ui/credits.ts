/**
 * 외부 3D 모델 크레딧 (2026-11-23, 사용자: "sketchfab 에서 다운되는 거 찾아다가 게임에 적용").
 * 모두 Sketchfab 의 CC BY 4.0(작가 표기 · 상업 이용 허용). 원본 모델을 그대로 쓰지 않고 우리 셀 그림체로 다시 렌더했다(변경 표시 — CC BY 요건).
 * 설정 → 더 보기 → 외부 그림 크레딧 이 이 표를 보여 준다. 문서 사본은 docs/CREDITS.md(같이 고친다)
 */
export type ModelCredit = { title: string; author: string; url: string; use: string };

export const SKETCHFAB_CREDITS: readonly ModelCredit[] = [
  // 몬스터 · 대장 · 펫 전부(2026-11-25, 사용자: "새로운 리소스들로 풍 균일하게") — 한 작가 50종 묶음(CC0, 표기는 의무 아님 · 감사 표기). 렌더 art-gen/blender/qt_monsters.py
  { title: "Ultimate Monsters", author: "Quaternius", url: "https://quaternius.com/packs/ultimatemonsters.html", use: "몬스터 · 대장 · 펫 그림 전부 (CC0)" },
  { title: "Ultimate Animated Animals", author: "Quaternius", url: "https://quaternius.com/packs/ultimateanimatedanimals.html", use: "탈것 넷 — 당나귀 · 사슴 · 늑대 · 백마 (CC0)" },
  // 동료 58명 · 동료 스킨(2026-11-30, 사용자: "동료리소스 실제 조금더 좋은걸로" → KayKit, "사람이 아닌 비버로") — 몸 · 옷 · 무기 · 동작은 KayKit, 머리는 주인공과 같은 비버(CC0, 감사 표기). 렌더 art-gen/blender/kaykit_allies.py
  { title: "Character Pack: Adventurers", author: "Kay Lousberg (KayKit)", url: "https://kaylousberg.itch.io/kaykit-adventurers", use: "동료 몸 · 옷 · 갑옷 · 무기 (CC0)" },
  { title: "Character Animations", author: "Kay Lousberg (KayKit)", url: "https://kaylousberg.itch.io/kaykit-character-animations", use: "동료 대기 · 걷기 · 공격 · 피격 동작 (CC0)" },
  // 동료 머리 · 귀 · 꼬리 = 리트리버(2026-12-01, 사용자: "동료 리트리버 리소스 다운로드 수정") — 털색 · 흰자 눈 · 주둥이 · 혀는 우리가 바꿔 그렸다. 같은 날 "동료를 조금더 다양하게" → 귀 · 주둥이 · 꼬리 · 무늬를 바꿔 견종 6 · 동물 7 갈래. 렌더 art-gen/blender/lib/retriever_head.py
  { title: "Dog Cartoon", author: "Miguexx24", url: "https://sketchfab.com/3d-models/dog-cartoon-2140e86988ea47d9b2958eef50de4e81", use: "동료 머리 바탕 — 리트리버 · 시바 · 허스키 · 코기 · 비글 · 달마시안과 고양이 · 여우 · 곰 · 판다 · 너구리 · 사자 · 호랑이 갈래로 고쳐 씀" },
  // 사냥터 바닥 소품(art-gen/blender/hunt_ground.py SF_PROPS)
  { title: "Low poly Stylized Nature Pack", author: "Satendra Saraswat", url: "https://sketchfab.com/3d-models/low-poly-stylized-nature-pack-9c773e846c6e4448b26b2cdecb2b91bf", use: "사냥터 바닥 덤불 · 꽃 · 버섯 · 결정 · 바위" },
  { title: "[FREE] Lowpoly Volcanic Rocks [Asset Pack]", author: "SimplePolygon", url: "https://sketchfab.com/3d-models/free-lowpoly-volcanic-rocks-asset-pack-4fe6a72f8afa4bafbd03cf384add10f0", use: "사냥터 바닥 바위 · 광석 · 성문 방어 낙석 바위" },
  { title: "Stylized mushrooms", author: "QumoDone", url: "https://sketchfab.com/3d-models/stylized-mushrooms-9d22e02ce2a548959b1c4c4c1d546842", use: "사냥터 바닥 빛나는 버섯(숲 · 심연)" },
  { title: "Cartoon fallen tree", author: "neon_dust", url: "https://sketchfab.com/3d-models/cartoon-fallen-tree-85be5e12759d460cb5f1f0d7a4c109b6", use: "사냥터 바닥 쓰러진 통나무(숲)" },
  { title: "Tree Stump stylized", author: "makcutka250", url: "https://sketchfab.com/3d-models/tree-stump-stylized-adb24e49311b48e69a95c3a5324817ec", use: "사냥터 바닥 그루터기(초원 · 숲)" },
  { title: "Cactus | Pack", author: "YadroGames", url: "https://sketchfab.com/3d-models/cactus-pack-588596f1601d48e6ad4cb24b31c3f33c", use: "사냥터 바닥 선인장(폐허)" },
  // 보석 주인공 캐릭터(2026-11-25, art-gen/blender/lib/sf_rig.py · render_anim2 char@fox — 비버 자세 값을 여우 뼈에 옮겨 렌더)
  { title: "Cartoon Character", author: "MartinDL", url: "https://sketchfab.com/3d-models/cartoon-character-c951392387944060966ac6e8e5cfd2e3", use: "주인공 캐릭터 '여우 모험가'" },
];

export const CREDIT_LICENSE = "CC BY 4.0(Quaternius · KayKit 는 CC0) — 우리 그림체(셀 음영 · 외곽선)로 다시 렌더해 바꿨다";
