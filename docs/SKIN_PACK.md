# 스킨 팩

게임 내용은 그대로 두고 **그림만** 바꾸는 묶음입니다. 설정 → 더 보기 → **스킨 팩** 줄을 누르면 `index.json` 순서로 다음 팩 → … → 끔 → 첫 팩으로 바뀌고, 바꾸면 게임을 다시 불러옵니다.

**기본값은 산골 도트 팩(`retro`)입니다.** 저장된 값이 없는 첫 실행은 레트로로 켜고, 이 기본값이 생기기 전 판에서 열어 본 기기(값 없음 · 끔)도 한 번만 레트로로 옮깁니다(`dodgebullets:skin-pack-default` 버전 키). 그 뒤 설정에서 고른 값(끔 `"off"` · 다른 팩)은 그대로 지킵니다. 기본 팩의 manifest 는 번들에 들어 있어 첫 실행도 다시 불러오기 없이 처음부터 팩 그림입니다. 기본 팩을 바꾸려면 `src/skin/skinPack.ts` 의 `DEFAULT_SKIN_PACK` 과 manifest import 를 함께 바꾸고, 모든 기기를 다시 옮기려면 `DEFAULT_VERSION` 을 올립니다.

검사 스크립트(`scripts/verify-*.mjs`)가 localStorage 를 비우고 심으면 이제 레트로 팩이 켜진 채로 돕니다. 기본 그림으로 보려면 `"dodgebullets:skin-pack": "off"` 와 `"dodgebullets:skin-pack-default": "1"` 을 함께 심습니다.

- 팩이 대주는 그림만 바뀝니다. 대응표에 없는 id · 분류는 **기본 그림**을 그대로 씁니다.
- 스킨 팩이 켜져 있으면 팩 그림이 그림체(셀 · 도트)보다 앞섭니다. 팩이 대주지 않는 그림은 고른 그림체를 따릅니다.
- 팩이 꺼져 있으면 팩 파일을 하나도 받지 않습니다. 게임은 원래 그림으로 똑같이 돕니다.
- 팩에 넣는 그림은 **쓸 권리가 있는 것만** 넣습니다. 이 저장소에는 우리 그림으로 만든 팩 둘이 있습니다: 예제 팩(`sample`, 색만 바꿈) · 산골 도트(`retro`, 아래).

코드: `src/skin/` (manifest 읽기 `manifest.ts` · 켬/끔과 경로 바꾸기 `skinPack.ts` · 칸 배치 맞추기 `repack.ts` `targets.ts` · CSS url 바꾸기 `skinCss.ts`), 그림 경로는 `src/asset.ts` 의 `assetUrl` 한 곳에서 바뀝니다.

## 폴더

```
public/skinpacks/
  index.json            ← 고를 수 있는 팩 목록
  <id>/
    manifest.json       ← 이 문서의 형식
    ...그림 파일(webp · png)
```

`index.json`:

```json
{ "packs": [ { "id": "sample", "name": "예제 팩" } ] }
```

`<id>` 는 영문 소문자 · 숫자 · `-` · `_` 이고, 폴더 이름 · `index.json` 의 id · `manifest.json` 의 `id` 가 같아야 합니다. 팩을 넣거나 뺀 뒤에는 `index.json` 도 고칩니다(검사 스크립트가 둘이 다르면 실패시킵니다).

## manifest.json

```json
{
  "format": 1,
  "id": "my-pack",
  "name": "내 팩",
  "author": "만든 사람",
  "layouts": {
    "ally":    { "cell": [256, 256], "cols": 6, "feet": [0.5, 0.92],
                 "actions": { "idle": { "row": 0, "frames": 4 }, "walk": { "row": 1, "frames": 6 },
                              "attack": { "row": 2, "frames": 6 }, "hit": { "row": 3, "frames": 2 } } },
    "monster": { "cell": [192, 192], "cols": 4, "feet": [0.5, 0.95], "actions": { "idle": { "row": 0, "frames": 4 } } }
  },
  "hero": {
    "idle":   { "src": "hero/idle.png",   "layout": { "cell": [128, 192], "frames": 4, "feet": [0.5, 0.97], "hand": [0.72, 0.55] } },
    "walk":   { "src": "hero/walk.png",   "layout": { "cell": [128, 192], "frames": 6, "feet": [0.5, 0.97], "hand": [0.72, 0.55] } },
    "attack": { "src": "hero/attack.png", "layout": { "cell": [160, 192], "frames": 5, "feet": [0.45, 0.97], "hand": [0.8, 0.5] } },
    "portrait": "hero/face.png"
  },
  "allies":   { "mia": "allies/mia.png" },
  "monsters": { "slime": "monsters/slime.png", "goblin": "monsters/goblin.png" },
  "bosses":   { "moss-golem-clean": { "src": "bosses/golem.png", "layout": { "cell": [320, 320], "cols": 4, "feet": [0.5, 0.95], "actions": { "idle": { "row": 0, "frames": 4 } } } } },
  "effects":  { "impact-fire": "fx/hit-fire.png" },
  "tiles":    { "ground-meadow": "tiles/grass.png", "meadow": "tiles/meadow-bg.png" },
  "files":    { "beat/bg/stage.webp": "misc/stage.png" },
  "hideHeroGear": true,
  "pixelated": false,
  "uiTheme": "dot",
  "jobs": { "sword": "둑지기" },
  "texts": { "새벽 초원": "물안골 어귀" }
}
```

| 필드 | 뜻 |
|---|---|
| `format` | 늘 `1` |
| `id` · `name` · `author` | 폴더 이름 · 설정에 보이는 이름 · 만든 사람(선택) |
| `layouts` | 분류마다 기본 칸 배치(`hero` · `ally` · `monster` · `boss` · `effect`). 항목에 `layout` 이 있으면 그게 앞섭니다. **둘 다 없으면 게임 기본 배치와 같다고 보고** 파일을 그대로 씁니다 |
| `hero` · `allies` · `monsters` · `bosses` · `effects` · `tiles` | id 대응표. 값은 팩 안 파일 경로 문자열, 또는 `{ "src": 경로, "layout": 칸 배치 }` |
| `files` | 게임 경로(`public/` 아래) → 팩 파일. 위 분류에 없는 그림(아이콘 · 성문 방어 배경 · 낱장 몬스터 그림 등)을 바꾸는 탈출구. 칸 배치는 맞추지 않습니다(게임 그림과 같은 모양이어야 합니다) |
| `pixelated` | `true` 면 낮은 해상도 도트 팩으로 보고, 키울 때 번지지 않게 최근접으로 그립니다(`html.skin-pixelated` · `src/ui/pixelMode.css`, 성문 방어 캔버스 smoothing 끔) |
| `uiTheme` | `"dot"` 이면 창 · 단추 · 막대도 도트로(`html.skin-ui-dot` · `src/ui/dotUi.css`) |
| `npcs` | 주민 id(`badger` `otter` `hog` `crane` `mole` `frog`) → 160 × 40 시트(4칸: 서기 · 숨 · 눈 감기 · 여분). 있으면 사냥터에 누를 수 있는 NPC 로 선다(`src/skin/VillageNpcs.tsx`) |
| `jobs` | 무기(`sword` `spear` `bow` `staff`) → 주인공 명패의 직업 이름(칭호 · 승급 이름이 있으면 그것이 앞) |
| `texts` | 게임 안 이름 → 팩 이름. 사냥터 · 몬스터 · 펫 · 성문 방어 장의 이름표에만 쓰고 저장값은 바꾸지 않습니다 |
| `hideHeroGear` | `true` 면 주인공을 바꿀 때 몸에 입히는 장비 겹 그림(`titans/anim/hero-gear/`)을 숨깁니다. 그 그림은 기본 주인공 몸에 맞춘 것이라 다른 몸 위에서는 어긋납니다. 손에 든 무기는 그대로 그립니다 |

경로는 모두 **팩 폴더 안 상대 경로**입니다(`/` 로 시작 · `..` · `http:` 는 받지 않습니다). 틀린 항목은 콘솔에 경고하고 그 항목만 빼고(기본 그림) 나머지를 씁니다.

## id 대응표 — 어떤 id 를 쓰나

| 분류 | 바꾸는 게임 그림 | id 를 찾는 곳 |
|---|---|---|
| `hero` | `titans/anim/hero/hero-<id>.webp` | 동작 `idle` · `walk` · `attack` · `guard`, 탈것 위 `ride-idle` · `ride-walk` · `ride-attack` · `ride-guard`, 무기별 `attack-bow` · `attack-spear` · `attack-staff`(검은 `attack`), 스킨별 `idle-frost` 같은 꼴, 초상 `portrait`. 공격이 아닌 동작도 `idle-bow` `walk-spear` 처럼 무기를 붙이면 그 무기를 들었을 때 씁니다(직업 옷) |
| `allies` | `titans/anim/allies/<id>.webp` | `src/titans/animLayout.ts` 의 `ALLY_ANIM_SET` (예: `mia` `leon` `toto`) |
| `monsters` | `titans/anim/monsters/<id>.webp` | 같은 폴더의 파일 이름 (예: `slime` `goblin` `wolf`). 탈것(`mount-*`) · 펫(`pet-*`) 시트도 여기 있습니다 |
| `bosses` | `titans/anim/monsters-hd/<id>.webp` (대장 큰 칸 시트) | 같은 폴더의 파일 이름. 큰 칸 시트가 없는 대장은 `monsters` 의 같은 id 를 씁니다 |
| `effects` | `titans/fx/<id>.webp` (6칸 띠) | 같은 폴더의 파일 이름 (예: `impact-fire` `burst-water` `slash-default`) |
| `tiles` | `titans/backgrounds/<id>.webp` | 사냥터 바닥 `ground-meadow` `ground-forest` `ground-ruins` `ground-volcano` `ground-abyss`, 하늘 배경 `meadow` `forest` … `-sm`(작은 판) |

**주인공 키 고르기** — 게임이 `hero-ride-attack-bow-frost.webp` 를 찾으면 팩에서 `ride-attack-bow-frost` → `ride-attack-bow` → `ride-attack` 순서로 찾고, 하나도 없으면 기본 그림입니다. 그래서 `idle` · `walk` · `attack` 만 넣으면 모든 무기 · 스킨의 대기 · 걷기 · 공격이 팩 그림이 됩니다. 탈것 위 자세(`ride-*`)는 서 있는 자세로 대신하지 않습니다(넣지 않으면 기본 그림).

## 칸 배치(layout)

시트는 **줄 = 동작, 칸 = 프레임**입니다(왼쪽 위부터).

| 필드 | 뜻 |
|---|---|
| `cell` | 한 칸의 픽셀 크기 `[가로, 세로]` |
| `actions` | 여러 줄 시트(동료 · 몬스터 · 대장): 동작 이름 → `{ "row": 줄 번호(0부터), "frames": 칸 수 }` |
| `frames` | 한 줄 시트(주인공 동작 한 장 · 이펙트 띠)의 칸 수 |
| `cols` | 한 줄에 칸이 몇 개 놓였는지(선택) |
| `feet` | 발 앵커 — 칸 안 비율 `[x, y]` (0~1, 왼쪽 위가 `[0, 0]`). 캐릭터가 땅을 딛는 점. 이펙트는 중심 |
| `hand` | 손 앵커(주인공만, 선택) — 무기를 쥐는 점. 있으면 크기를 발 ~ 손 세로 거리로 맞춥니다 |
| `scale` | 추가 배율(선택, 기본 1) |

팩 배치가 게임 배치와 **다르면** 부팅 때 한 번 게임 배치로 다시 짭니다(`src/skin/repack.ts`).

- 목표 동작의 i 번째 칸 ← 팩 같은 동작의 ⌊i × 팩 칸 수 ÷ 게임 칸 수⌋ 번째 칸. 팩에 없는 동작은 `idle` 줄을 씁니다.
- 크기: 칸 세로를 게임 칸 세로에 맞춥니다(× `scale`). 주인공에 `hand` 가 있으면 대신 발 ~ 손 세로 거리를 게임 주인공과 맞춥니다. 그래서 게임이 그리는 무기가 팩 주인공 손 근처에 옵니다.
- 자리: 팩 발 앵커를 게임 발 앵커 위에 놓습니다. 칸 밖으로 나간 부분은 잘립니다.
- 게임 그리기 코드는 늘 기본 배치를 받습니다. 그래서 팩이 꺼져 있을 때와 같은 코드로 돌아갑니다.

게임 기본 배치(팩 시트를 이대로 만들면 다시 짜지 않고 그대로 씁니다). **해상도는 달라도 됩니다** — 게임은 시트 크기를 비율로만 읽으므로 줄 · 칸 수와 칸 가로세로 비율이 같으면 작은 시트도 그대로 씁니다(`layout` 을 적지 않습니다). 산골 도트 팩이 이렇게 동료 칸 52 × 40 처럼 작은 시트를 씁니다:

| 분류 | 칸 | 줄(동작: 칸 수) | 발 앵커 |
|---|---|---|---|
| 동료 `ally` | 360 × 274, 한 줄 8칸 | idle 6 · walk 6 · attack 8 · hit 4 | [0.5, 0.87] |
| 몬스터 `monster` | 384 × 384, 한 줄 4칸 | idle 4 · prepare 2 · attack 4 · hit 2 | [0.5, 0.955] |
| 탈것(`monsters` 의 `mount-*`) | 480 × 480, 한 줄 6칸 | idle 4 · walk 6 · attack 6 · guard 4 | [0.53, 0.945] |
| 대장 `boss` | 576 × 576, 한 줄 4칸 | 몬스터와 같음 | [0.5, 0.955] |
| 주인공 `hero` | 세로 754. idle · walk · guard 는 가로 377, attack 은 470 | 한 장에 한 동작: idle 6 · walk 6 · attack 8 · guard 4 | [0.4795, 0.999] (탈것 위는 y 0.87) |
| 이펙트 `effect` | 256 × 256 | 한 줄 6칸 | [0.5, 0.5] (중심) |
| 바닥 · 배경 `tiles`, 초상, `files` | 낱장 | — | 다시 짜지 않음 |

## 확인하기

```powershell
node scripts/verify-skin-pack.mjs --static
```

정적 검사만 합니다: `index.json` ↔ 폴더, manifest 형식, 적힌 파일이 다 있는지, 대응표 id 가 게임에 있는 id 인지.

```powershell
node scripts/verify-skin-pack.mjs
```

개발 서버(`http://localhost:5180`, `npx vite --port 5180`)에서 끔 · 기본(값 없는 첫 실행 → 레트로) 두 번 돌고, 기본 쪽은 마지막에 설정에서 끔으로 바꿔 다시 불러와도 끔이 남는지 봅니다. `--pack <id>` 를 주면 기본 대신 그 팩을 켠 상태로 돕니다. 사냥터 → 성문 방어 전투 → 비트 수련 곡 시작까지 가면서 404 와 페이지 오류가 없는지 봅니다. 켬에서는 팩 그림을 실제로 받았는지, CSS 이펙트가 팩 그림으로 바뀌었는지, 칸 배치를 다시 짰는지도 봅니다. `--pages` 를 붙이면 Pages 빌드(`/baram-bullets/game/`)를 저장소 밖 임시 폴더에 만들어 같은 검사를 합니다. `SHOTS=<폴더>` 를 주면 화면 사진을 남깁니다.

예제 팩은 `node scripts/make-sample-skinpack.mjs` 로 다시 만듭니다(기본 그림의 색을 돌린 복사본, 몬스터 `slime` 은 반 크기 칸이라 다시 짜기 경로도 돕니다).

## 산골 도트 팩 (`retro`, 기본값)

`node scripts/make-retro-pack.mjs`(sharp 만, 몇 분)로 만듭니다. 그림 도구와 디자인은 `scripts/retro/` 에 있습니다. 다른 게임의 그림 · 이름 · 모양은 쓰지 않습니다.

- **바닥 · 마을**(`terrain.mjs` `scenery.mjs`): 사냥터 다섯 곳의 바닥(160 × 184)과 배경(176 × 120)을 처음부터 그립니다. 풀 · 흙길 · 물가 · 돌바닥이 한 장에 이어져 되풀이 무늬가 없고, 나무 · 바위 · 울타리 · 둥지집이 같은 도트입니다. 싸우는 줄은 늘 길입니다.
- **캐릭터**(`figures.mjs` `hero.mjs`): 우리 캐릭터 시트를 점마다 가장 많은 색으로 줄이고(평균이면 얼굴이 뭉개집니다) 잡티 지우기 → 부위 명암 → 눈 · 코 새로 찍기 → 1점 외곽선 순서로 손질합니다. 2026-12-03 부터 칸을 두 배로 촘촘하게 씁니다: 주인공 76 × 150(공격 94 × 150) · 변환 동료 104 × 80 · 새로 그린 동료 130 × 98 · 몬스터 96² · 대장 128² · 주민 80². 무기 · 장비 그림에도 1점 외곽선을 둘러 윤곽을 살립니다.
- **직업**: 기본 주인공은 무기마다 모자 · 목도리가 다릅니다 — 검 둑지기(갈대 머리띠) · 창 장대꾼 · 활 솔매 · 지팡이 안개등지기. 구매 외형은 제 옷 그대로입니다.
- **몬스터**(`creatures.mjs`): 일반 23 · 대장 15 를 새로 그렸습니다(박둥이 · 옹기게 · 등불나방 · 맷돌거북 …). 크기와 발 자리는 원래 그림 자리에 맞춥니다. 체력 · 공격 같은 수치는 바꾸지 않습니다.
- **UI**(`ui.mjs` · `src/ui/dotUi.css`): 9칸 테두리(나무 · 한지 · 놋쇠 · 쪽빛 · 풀빛), 눈금 체력 막대, 아이콘은 긴 변 36점.
- **주민 · 성문 · 아이콘**(`npcs.mjs` `gates.mjs` `icons.mjs`): 마을 주민 여섯(수달 뱃사공 · 오소리 대장장이 · 두더지 등지기 · 고슴도치 약초꾼 · 두루미 이야기꾼 · 개구리 문지기)이 사냥터에 NPC 로 서고(누르면 말풍선 · 바로 가기, 대장전에는 숨음) 성문 배경에도 있습니다. 성문 방어 배경 다섯 장(세로 · 가로)과 재화 · 메뉴 아이콘도 새로 그렸습니다.
- **무기 여섯 등급**(`weapons.mjs`): 강화 +0 · 3 · 6 · 9 · 12 · 14 마다 모습이 바뀝니다. `titans/gear/<무기>-g0~g5.png` 는 이 팩에만 있는 경로라 게임이 있는지 묻고 씁니다(`titans/weapons.ts`). 대장간에 다음 모습 줄과 새 모습 연출(1.9초), 합성에 결과 연출이 있습니다.
- **동료 74**(`party.mjs`): 한 명이 표 한 줄(`SPECS`) — 털 · 귀 · 얼굴 무늬 · 옷 · 모자 · 무기 · 뒷손 · 등을 고르면 같은 몸집 · 같은 발 자리로 그립니다. 처음 여덟(미아 · 레온 · 세라 · 가렌 · 아리 · 녹스 · 루나 · 볼트)에 2026-12-07 나머지 66명(겉모습 10 포함)을 더했습니다. 신화 · 초월은 몸 둘레에 빛 알갱이가 돕니다.
- **탈것 넷**(`mounts.mjs`): 도토리 당나귀 · 숲 사슴 · 은빛 늑대 · 천상의 백마를 원본보다 크게(통통한 몸 · 큰 머리) 새로 그렸습니다. 안장 자리(`MOUNT_SEAT`)와 칸마다 탄 사람의 움직임(`MOUNT_RIDE`)은 게임 값을 그대로 읽어 몸통을 같이 움직이므로, 안장이 늘 사람 밑에 옵니다. 장비창 · 상점 아이콘도 같은 그림입니다.
- **유물 67**(`relics.mjs`) · **타격 이펙트 29**(`hitfx.mjs`): 유물 아이콘은 40² 도트로 `titans/relics/<id>.png` 를 덮습니다. 타격 · 치명 · 베기 · 터짐 띠(40² × 6)는 흰 번쩍 → 속성 별 · 고리 → 조각이 퍼지며 성겨집니다. 날아가는 탄 · 등급 빛은 원래 그림을 줄여 씁니다. 피격 깜빡임은 CSS `filter` 라 그림이 없습니다. **스킬 아이콘 36 · 모험 카드 6**(`skills.mjs`).
- **색**: `Dots.vivid` 로 맵 · 캐릭터 · 몬스터의 채도와 밝기를 함께 올립니다.
- **이름**(`texts.mjs`): 물안골 어귀 · 안개솔숲 · 돌탑고개 · 숯가마재 · 달못 벼랑, 몬스터 · 펫 이름.

## 한계

- 칸 배치 다시 짜기는 부팅 때 합니다. 다시 짜야 하는 시트가 많으면 첫 화면이 그만큼 늦습니다. 게임 배치대로 만든 시트는 다시 짜지 않습니다.
- 주인공의 무기 · 장비 위치는 기본 주인공의 칸별 앵커를 따릅니다. 팩은 크기(발 ~ 손)와 발 자리만 맞춥니다. 칸마다 손이 크게 움직이는 그림이면 무기가 조금 어긋날 수 있습니다.
- 낱장 그림(도감 썸네일 `titans/generated/` · 아이콘 · UI)은 `files` 로 하나씩 바꿉니다.
