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

2026-12-28 4판(나노바나나 3, 시트 `skills-v4`)으로 다시 그렸다.
3판은 칼날 넷(strike, emberCut, clone, voidFinish), 불 · 해 넷(emberCut, meteor, voidFinish, stoneGuard), 둥근 방패 셋(steel, guardianSoul, elementalMastery)이 겹쳐 카드끼리 구분이 안 됐다.
4판은 스킬 효과마다 모티프 하나이고 같은 모티프가 두 번 나오지 않는다.

| id | 화면 이름 | 역할 | 그림 모티프(4판) |
|---|---|---|---|
| `strike` | 초원 일격 | 시동 | 흰 금빛 베기 궤적 |
| `emberCut` | 불꽃 베기 | 시동 | 불씨 불꽃 |
| `frostEdge` | 서리 칼날 | 연계 | 여섯 갈래 눈송이 |
| `crit` | 급소 노리기 | 연계 | 화살 꽂힌 과녁 |
| `stoneGuard` | 칸의 함성 | 연계 | 소리 내는 뿔나팔 |
| `clone` | 잔상 분신 공격 | 연계 | 전사 그림자와 보라 잔상 |
| `thunderLink` | 번개 결속 | 연계 | 두 구슬을 잇는 번개 |
| `meteor` | 텡그리 유성우 | 마무리 | 푸른 혜성 |
| `voidFinish` | 칸의 처형 | 마무리 | 깨진 왕관을 쓴 해골 |
| `steel` | 단련된 팔 | 패시브 | 쇠 장갑 주먹 |
| `guardianSoul` | 수호 전사의 혼 | 패시브 | 초록 혼이 감긴 모래시계 |
| `elementalMastery` | 초원의 공명 | 패시브 | 고리를 도는 세 구슬 |

다시 구울 때는 시트를 자르고(`node scripts/retro/nb-soft-icons.mjs cut <시트.png> skills-v4`) 12종만 굽는다(`node scripts/retro/nb-soft-icons.mjs bake strike emberCut …`).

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
