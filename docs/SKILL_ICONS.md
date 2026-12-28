# 스킬 아이콘 매핑

2026-12-28 UI 리팩토링 7. 스킬 카드 아이콘이 칼날 · 불 계열로 몰려 서로 구분이 안 된다는 지적에 따라, 어떤 스킬이 어떤 그림을 쓰는지 한 곳에 적는다.

## 경로 규칙

스킬 그림은 id 하나로 정해진다. 코드에서 경로를 만드는 곳은 `src/ui/SkillIcon.tsx` 한 파일이다.

| 쓰는 곳 | 함수 | 기본 경로 | retro 팩 경로 |
|---|---|---|---|
| 스킬 창 · 전장 단추 · 상점 · 버프 칸 | `skillTileUrl(id)` | `public/ui/skills/titans-tile/<id>.png` | `public/skinpacks/retro/icons/titans-tile-<id>.png` |
| 전장 명중 팝 · 등급 컷인 | `skillIconUrl(id)` | `public/ui/skills/titans/<id>.png` | `public/skinpacks/retro/icons/titans-<id>.png` |

공개판은 retro 팩이 켜져 있어 팩 경로가 이긴다(`src/skin/skinPack.ts` `skinUrl`, 매핑은 `public/skinpacks/retro/manifest.json`).
그림이 없으면 같은 파일의 `GLYPH` 선 그림으로 떨어진다.
원본은 나노바나나 3 시트이고 `scripts/retro/nb-soft-icons.mjs` 의 `SHEETS` 가 시트 칸과 id 를 잇는다.
테두리 색은 역할 색이다(시동 마젠타, 연계 보라, 마무리 금, 패시브 회색, `src/ui/skillRoles.css` 와 같은 값).

## 쓰는 스킬 12종

| id | 화면 이름 | 역할 | 그림 모티프 | 비슷해 보이는 짝 |
|---|---|---|---|---|
| `strike` | 초원 일격 | 시동 | 바람이 감긴 창끝 | 칼날: emberCut, clone, voidFinish |
| `emberCut` | 불꽃 베기 | 시동 | 불붙은 창끝 | 칼날 · 불: strike, meteor |
| `frostEdge` | 서리 칼날 | 연계 | 얼음 결정과 푸른 바람 | |
| `crit` | 급소 노리기 | 연계 | 별빛 반짝임과 보라 궤적 | |
| `stoneGuard` | 칸의 함성 | 연계 | 해를 등진 깃발 쥔 손 | 해: voidFinish |
| `clone` | 잔상 분신 공격 | 연계 | 겹친 곡도 둘과 보라 잔상 | 칼날: strike, voidFinish |
| `thunderLink` | 번개 결속 | 연계 | 번개 감긴 사슬 | |
| `meteor` | 텡그리 유성우 | 마무리 | 떨어지는 불덩이 셋 | 불: emberCut |
| `voidFinish` | 칸의 처형 | 마무리 | 해를 등진 곡도 | 칼날 · 해: clone, stoneGuard |
| `steel` | 단련된 팔 | 패시브 | 팔 문양 둥근 방패 | 둥근 방패: guardianSoul, elementalMastery |
| `guardianSoul` | 수호 전사의 혼 | 패시브 | 청록 불꽃 두른 둥근 방패 | 둥근 방패 |
| `elementalMastery` | 초원의 공명 | 패시브 | 동심원 둥근 방패와 술 | 둥근 방패 |

## 그림을 빌려 쓰는 곳

캐릭터 고유 스킬과 탈것 스킬은 따로 그림이 없다.
`src/titans/characterKit.ts` 의 `look` 이 위 12종 가운데 하나를 가리키고, 전장 오른쪽 아래 고유 칸(`SkillIcon id={u.look}`)이 그 그림을 쓴다.

| 빌리는 그림 | 고유 스킬(캐릭터) |
|---|---|
| `crit` | 여우비 화살(fox), 비취 관통(jade), 검독수리 사냥(eaglehunter), 회오리 부름(windmage), 달빛 저격(moonarcher) |
| `thunderLink` | 여명의 축복(dawn), 뇌우 표창(storm), 학익진(yisunsin), 텡그리의 부름(skyshaman) |
| `stoneGuard` | 청금 수호(azure), 인내의 진(tokugawa), 근위 방진(khanguard) |
| `voidFinish` | 흑요 연참(obsidian), 그림자 처형(shadow), 천군 강림(skygeneral) |
| `emberCut` | 잔영 일섬(ember), 카툰의 칼춤(khatun) |
| `meteor` | 진홍 돌격(crimson), 만인대 돌격(hordegen) |
| `strike` | 용기의 일격(default) |
| `frostEdge` | 서리 방패(frost) |
| `clone` | 장미 맹세(rose) |

기본 캐릭터(default)는 고유 스킬 `용기의 일격` 과 장착 스킬 `초원 일격` 이 같은 `strike` 그림이라 전장에 같은 아이콘이 두 번 보인다.

## 전장 조작 단추

| 단추 | 그림 |
|---|---|
| 기본 공격(AUTO 를 끈 수동 모드) | `public/ui/buttons/attack-<sword\|spear\|bow\|staff>.png`, 장착 무기 종류를 따른다 |
| 구르기 | `TopdownField` 의 `.td-roll` 그림 |
| 변신(칸 각성) | 그림 파일 없음. 하단 메뉴 캐릭터 아이콘 위 구슬은 CSS(`src/ui/battleSlim1228.css`)가 그린다 |

## 은퇴한 스킬 8종

`RETIRED_SKILL_IDS`(`src/titans/model.ts`) 에 든 8종은 스킬 목록에서 빠졌지만 옛 저장을 읽으려고 id 와 그림 파일이 남아 있다.
`pierce`(화살 관통), `waterStep`(질풍 스텝), `galeChain`(질풍 연타), `bloodMoon`(붉은 달 연격), `dragonBreath`(용암 숨결), `warcry`(별빛 함성 일격), `tidalBurst`(멈춘 하늘), `focus`(무기 집중).
