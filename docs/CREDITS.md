# 외부 그림 크레딧

게임 안에서는 설정 → 더 보기 → **외부 그림 크레딧**에서 볼 수 있다(`src/ui/credits.ts` — 이 문서와 같이 고친다).

## 나노바나나 — 직접 생성한 그림 (2026-12-11)

받은 그림이 아니라 이 저장소가 Google Gemini 이미지 모델(나노바나나)로 그린 것이다. 원본 시트는 `scripts/retro/vendor/nanobanana/`.

| 쓰는 곳 | 원본 | 변환 |
|---|---|---|
| 사냥터 스킬 아이콘 20 (`icons/titans-*.png`) | `skills.webp` · `skills2.webp` | `scripts/retro/icons-nb.mjs` — 42점 · 팔레트 · 외곽선(icon-style) |
| 부드러운 유물 28 · 사냥터 스킬 20 · 성문 방어 스킬 16 (`icons/relics-*` · `titans-*` · `skills-*`, 2026-12-18, 나노바나나 3 (Google Gemini)) — 위 두 줄과 유물 도트 판을 갈음 | `soft-icons/<id>.webp` (시트 5장에서 자름) | `scripts/retro/nb-soft-icons.mjs` — 바탕 알파 · lanczos · 스킬 타일은 원소 색 테 |
| 사냥터 스킬 12종 4판 (`icons/titans-*` · `titans-tile-*`, 2026-12-28, 나노바나나 3 (Google Gemini)) — 칼날 · 불 · 둥근 방패로 겹치던 3판을 스킬마다 다른 모티프로 갈음 | `soft-icons/t-<id>.webp` (시트 `skills-v4` 한 장에서 자름) | `scripts/retro/nb-soft-icons.mjs` — 같은 굽기, 테두리는 역할 색 |
| 변신 구슬 (`ui/awaken/orb-full.png` · `orb-empty.png`, 2026-12-28, 나노바나나 3 (Google Gemini)) — 금 테 유리 구슬 한 장, 빈 구슬은 같은 그림에서 유리 안만 어둡게 | `awaken-orb.webp` (초록 바탕 1024) | `scripts/retro/nb-awaken-orb.mjs` — 초록 빼기 · 유리 원 (512, 519) r236 |
| 버튼 아이콘 6 (`ui/buttons/*`: 무기 강화 넷 · 시간 추가 · 골드, 2026-12-18, 나노바나나 3 (Google Gemini)) | `soft-icons/b-<id>.webp` (시트 1장에서 자름) | `scripts/retro/nb-soft-icons.mjs` buttons — 바탕 알파 · lanczos 96px |
| 버튼 아이콘 2 (`ui/buttons/finger.png` 강화 가리키는 손가락 · `lock.png` 잠긴 칸 자물쇠, 2026-12-21, 나노바나나 3 (Google Gemini)) | `soft-icons/b-finger.webp` · `b-lock.webp` (시트 1장에서 자름) | `scripts/retro/nb-soft-icons.mjs` buttons2 — 바탕 알파 · lanczos 96px |
| 전장 단추 도트 아이콘 4 (`ui/buttons/awaken-khan.png` 칸 각성 · `awaken-baekho.png` 백호 각성 · `roll.png` 구르기 · `goal.png` 접힌 다음 목표, 2026-12-22, 나노바나나 3 (Google Gemini)) | `ui1218/combat.png` (2 × 2 판 1장) | `scripts/retro/nb-ui-icons.mjs` combat — 자홍 바탕 빼기 · k-centroid 32점 · 1점 외곽선 · 3배 |
| 사냥터 들판 아이템 3 (`ui/items/gold.png` 금화 주머니 · `shield.png` 매듭 방패 · `bomb.png` 불씨 단지, 2026-12-21, 나노바나나 3 (Google Gemini)) | `soft-icons/b-gold.webp` · `r-glacier-shield.webp` · `d-meteor.webp` | sharp 96px contain |
| 재화 아이콘 5 (금화 · 은화 · 보석 · 강화석 · 원정 인장) | `currency.webp` | 같은 모듈 — 32점 |
| 위에서 보는 사냥터 지역 배경 5 (`topdown/bg/*.png`) | `bg-<지역>.webp` | `scripts/retro/topdown-world.mjs` — 폭 412점 · 64색 |
| 사냥터 전투 표현 — 도트 숫자(금 · 은) · CRITICAL! · STUN · BUFF! 글자 그림 · 검기 · 마법구 · 폭발 · 장막 · 상태 아이콘 (`topdown/hunter/*`) | `hunter/` (2026-12-14 사용자가 나노바나나 2 로 그린 시안 26장에서 잘라 냄) | `scripts/retro/nb-hunter.mjs` — 원본 2.4px = 1점 k-centroid. 쉼표 · 점 · K · M · B · T 는 숫자 색 결로 직접 그림 |
| 위에서 보는 사냥터 활 · 지팡이 주인공 시트 (`src/ui/malgai-bow-v1.png` · `malgai-staff-v1.png`) | `hunter/hero/` (같은 시안의 활 · 지팡이 공격 칸, 달리기 칸) | `scripts/retro/nb-hunter-hero.mjs` — 검 시트(malgai-combat-v2)와 같은 4×4 칸 · 머리띠~발 키 · 발 자리로 엮음 |
| 위에서 보는 사냥터 창 · 활 · 지팡이 주인공 시트 2판 (`src/ui/malgai-spear-v1.png` · `malgai-bow-v2.png` · `malgai-staff-v2.png`, 2026-12-14) | `hunter/hero/{spear,bow,staff}-sheet.png` — 나노바나나 2 에 검 시트를 참조로 붙여 4×4 통째로 그린 것(대기 · 무기 든 달리기 · 옆 공격 · 앞 공격) | `scripts/retro/nb-hunter-sheet.mjs` — 바탕을 알파로, 덩어리를 가까운 몸에, 검 시트 칸(312) · 발 자리로 |
| 위에서 보는 사냥터 탈것 15종 달리기 줄 (`src/ui/mounts/mount-*.png` · `src/titans/topdown/mountAnchors.json`, 2026-12-14) | `hunter/mounts/mounts-{1..4}.png` — 나노바나나 2 에 게임 탈것 아이콘을 참조로 붙여 한 장에 네 마리씩(달리기 4칸 · 빈 안장 · 자홍 바탕) 그린 것 | `scripts/retro/nb-hunter-sheet.mjs --key flood`(가장자리에서 채워 바탕을 찾고 자홍 번짐을 뺀다) → `scripts/retro/nb-mount-strips.mjs`(탈것마다 한 줄 · 칸마다 안장 자리) |
| 위에서 보는 사냥터 초원 전사 11종 × 무기 4종 동작 시트 (`src/ui/heroes/<id>-<무기>.png` 44장 — 무기 = sword · spear · bow · staff, 2026-12-14) | `hunter/heroes/<id>-<무기>.png` — 나노바나나 2 에 기본 주인공의 같은 무기 시트와 그 캐릭터 옆 보기 그림을 참조로 붙여 4×4(대기 · 무기 든 달리기 · 옆 공격 · 앞 공격)로 그린 원본(앱 화면 1:1 캡처를 이어 붙임) | `scripts/retro/nb-hunter-sheet.mjs --key flood` — 지팡이 시트 마지막 칸에 활이 섞이면 `--copy` 로 같은 줄 칸을 다시 씀 |
| 몬스터 · 대장 49종 걷기 4칸 (`scripts/retro/vendor/own/<id>/move-0..3.png` → 팩 `monsters/` · `bosses/` · `topdown/m-<id>.png`, 2026-12-14) | `monsters-walk/walk-01~14.png` — 나노바나나 2 에 대기 칸 네 마리를 한 장으로 붙여 한 줄에 한 마리씩 실제 걸음 4칸을 그린 원본(14 는 뿔 모양 · 몸 크기를 다시 받은 두 마리) | `scripts/retro/nb-monster-walk.mjs` ref · apply — 대기 칸 키에 맞춰 k-centroid 로 줄임, 방향이 반대면 `--flip`. 한 장에서 파생하던 다리 흔들기를 대신한다 |
| 보물 상자 아이콘 — 상점 상자 카드 · 성문 방어 보상 상자 (`flat/ui/shop/chest-closed.png` · `flat/ui/attendance/event-chest.png`) | `hunter/ui/chest.png` (같은 시안 36 의 황금 상자) | `scripts/retro/nb-hunter-chest.mjs` — 원본 4.7px = 1점 k-centroid 로 줄여 둔 것에 아이콘 그림 문법(icon-style) |
| 초원 전사 캐릭터 11종 (2026-12-14, 나노바나나 2 (Google Gemini)) — 위 보기 `chars3/khan-<id>.png` · 옆 보기 `hero/*-<id>.webp` | `heroes-steppe-1~3.webp` → `khan/<id>/` | `scripts/retro/chars-khan.mjs` · `scripts/retro/hero-steppe.mjs` — 무기는 칸 무기 넷을 손에 쥐여 그린다 |
| 동료 77명 (2026-12-14, 나노바나나 2 (Google Gemini)) — `allies/<id>.webp` · `allies/portrait/<id>.webp` | 몸 21종 = 초원 전사 열하나(`khan/<id>/side3.png`, 동료마다 옷 색을 바꿈) · 사용자 시안에서 오린 여섯(`hunter/reels/` 소년 사수 · 지룡 기사 · 매 · 아기 늑대 · 텡그리 정령 · 텡그리 빛) | `scripts/retro/ally-vendor.mjs` — 주인공 칸(hero-steppe.mjs cell)을 그대로 쓰거나 한 장에서 동작을 파생, `build-allies.mjs` 로 굽는다 |
| 몬스터 · 대장 원화 (2026-12-14, 나노바나나 2 (Google Gemini)) | `creatures-steppe-3.webp` · `-4.webp` | `scripts/retro/vendor-monsters.mjs` OWN · `own-rebake.mjs` |
| 모험 카드 6장 `cards/*.webp` (2026-12-14, 나노바나나 2 (Google Gemini)) | `cards-steppe.webp` | `scripts/retro/cards-steppe.mjs` — 2:1 창 · 160 × 80 점 · 48색 |
| 모험 일일 퀘스트 · 시즌 패스 아이콘 `flat/ui/idle/hub-*.png` (2026-12-14, 나노바나나 2 (Google Gemini)) | `hub-icons-steppe.webp` | 흰 배경 떼고 k-centroid 로 64 칸 |
| 위에서 보는 사냥터 효과 7종 (2026-12-17, 나노바나나 3 (Google Gemini)) — 이동 먼지 · 질주 속도선 · 초원 질주 불꽃 고리 · 공격 예고 표 · 모으기 빛 · 받아치기 번쩍임 · 몬스터 쓰러짐 연기 (`topdown/hunter/fx/*.png`) | `hunter/fx2/sheet-glow.webp`(검은 바탕) · `sheet-dust.webp`(자홍 바탕) | `scripts/retro/nb-fx2.mjs` — 줄마다 4칸, 1/3 로 줄임 → `nb-hunter.mjs` 가 팩으로 |
| 사냥터 일반 몬스터 25종 공격 4칸 (2026-12-18, 나노바나나 3 (Google Gemini)) — 예비 · 돌진 · 박힘 · 거두기 (`scripts/retro/vendor/own/<id>/nbatk-0..3.png` → 팩 `topdown/m-<id>-atk.png`) | `monsters-attack/atk-01~07.webp` — 대기 칸 네 마리를 한 장으로 붙인 참조(`nb-monster-walk.mjs ref`, 보라 몸은 `--bg green`)로 받은 4 × 4 시트, 07 은 한 마리를 네 줄로 받아 첫 줄만 씀 | `nb-hunter-sheet.mjs --key flood` → `nb-monster-walk.mjs apply --name nbatk --fit 3` → `topdown-sprites.mjs --monsters <id>` |
| 펫 10종 공격 4칸 (2026-12-18, 나노바나나 3 (Google Gemini)) — 레트로 팩 펫(등불 해파리 · 버섯 고슴도치 · 방울 코기 · 아기 판다 · 보석 아기용 · 흰 올빼미 · 천사 고양이 · 당근 토끼 · 목도리 여우 · 털모자 펭귄)의 웅크림 · 덤빔 · 타격 불꽃 · 서기 (`scripts/retro/vendor/own/pet-<id>/nbatk-0..3.png` → 팩 `topdown/m-pet-<id>-atk.png`) | `pets-attack/shop-pets-atk.webp` · `hatch-pets-atk-a.webp`(초록 바탕 — 분홍 토끼 · 해파리가 자홍 키에 먹히지 않게) · `hatch-pets-atk-b.webp`(자홍 바탕 — 판다 대나무 · 용 보석이 초록 키에 먹히지 않게, 판다 · 용 두 줄씩 받아 위 두 줄만 씀) — 대기 칸을 붙인 참조(`nb-monster-walk.mjs ref`)로 받은 4 × 4 시트 | `nb-hunter-sheet.mjs --key flood` → `nb-monster-walk.mjs apply --name nbatk --fit 3` → `topdown-sprites.mjs --monsters pet-<id> ...` |
| 기본 주인공(말가이) 대기 · 걷기 · 공격 시트 (2026-12-18, 나노바나나 3 (Google Gemini)) — 칼을 세워 들고 망토를 내린 좁은 자세로 다시 그린 4 × 4 (`scripts/retro/vendor/nanobanana/hunter/hero/malgai-fit.png` → 팩 `hero/{idle,walk,attack}.webp` · 앉힌 `hero/ride-*.webp`) | `hunter/hero/malgai-fit-nb3.webp` — 예전 시트(`src/ui/malgai-combat-v2.png`)는 칼끝 · 망토가 팩 칸(76 · 94)을 10~25점 넘어 잘렸다 | `nb-hunter-sheet.mjs --key flood` → `hero-malgai.mjs` |
| 기본 주인공(말가이) 말 탄 4칸 (2026-12-22, 나노바나나 3 (Google Gemini)): 대기, 달리기, 활 당기기, 쏘기. 말은 순초록 한 덩어리로 그려 빼고 사람만 남겨 어느 탈것에도 앉힌다. 다리와 장화가 말 옆으로 보인다 | `scripts/retro/vendor/nanobanana/generals/default/ride.png` | `node scripts/retro/generals.mjs ride default` → 팩 `hero/ride-{idle,walk,attack,guard}[-무기].webp` 와 `src/ui/riders/default.png` |
| 첫 화면 배경 · 날개 금 제목판 (2026-12-22, 나노바나나 3 (Google Gemini)): 해 질 녘 초원을 말 타고 달리는 기사 한 장(글자 없음)과 빈 제목판. 제목과 단추 글은 코드로 얹는다 | `scripts/retro/vendor/nanobanana/title/{title-bg,plate}.png` → `public/ui/title/{bg,plate}.webp` | 배경은 캡처 두 장을 이어 붙여 webp, 제목판은 마젠타 바탕을 빼고 webp (sharp) |
| 사냥터 HUD 네모 칸 · 무기 강화 단추 · 변신 반원 게이지 틀 (2026-12-31, 나노바나나 3 (Google Gemini)): 남색 칸 금 테, 초록 단추 금 테, 금 반원 테. 속은 비워 두고 글자 · 그림 · 물은 코드로 얹는다 | `scripts/retro/vendor/nanobanana/hud1231/{square,green,dome}.png` → `public/ui/hud/{tile,btn-green,awk-dome}.png` · 받침을 뺀 `awk-arch.png` · 속 빈칸 마스크 `awk-arch-mask.png` | 마젠타 바탕을 빼고 nearest 로 절반 크기, 아치는 위 94줄만 자르고 마스크는 테 속 투명 칸을 채워 3px 넓힘 (sharp) |
| 사냥터 베기 · 돌진 효과 17종 (2026-12-18, 나노바나나 3 (Google Gemini)) — 큰 초승달 베기 · X 베기 · 대각 베기 · 회전 고리 · 돌진 불꽃 길을 원소 색(칼날 · 핏빛 · 공허 · 빛 · 불 · 얼음 · 풀)으로 칠해 옛 Ninja Adventure 도트 이름(`big-*` · `cutx-*` · `cut-*` · `circ*` · `flam`)을 덮는다 (`topdown/hunter/fx/*.png`) | `hunter/fx2/sheet-slash.webp`(검은 바탕, 흰 빛으로 받음) | `scripts/retro/nb-fx2.mjs` — 줄마다 4칸 · 원소 색은 알파로 칠함 · 대각 베기는 -45° 돌림 → `nb-hunter.mjs` 가 팩으로 |
| 사냥터 캐릭터 고유 스킬 · 원소 스킬 효과 16종 (2026-12-18, 나노바나나 3 (Google Gemini)) — 번개 · 금빛 기운 · 혼불 · 얼음 꽃 · 강화 반짝임 · 충격 고리 · 타격 반짝임 · 발톱 · 물보라 · 돌가시 · 바위 · 물기둥 · 잎 회오리 · 쿠나이 · 탄 베기(칼날 · 잎). 옛 Ninja Adventure 도트 이름을 덮고, 먼지 · 연기는 step-dust · smoke-poof 를 가리킨다 (`topdown/hunter/fx/*.png`) | `hunter/fx2/sheet-magic.webp` · `sheet-hit.webp`(검은 바탕) · `sheet-earth.webp`(자홍 바탕) | `scripts/retro/nb-fx2.mjs`(자홍 번짐 despill) → `nb-hunter.mjs` |
| 사냥터 각성(변신) 효과 6종 (2026-12-18, 나노바나나 3 (Google Gemini)) — 변신 폭발 · 칸 각성 금빛 불꽃 오라 · 백호 빙의 흰 얼음 오라 · 마무리 일격 빛기둥(`awk-*`), 각성 평타 쓸기용 금빛 고리 · 얼음 발톱(`circ-light` · `claw-ice`, 기존 띠에 색만 입힘) (`topdown/hunter/fx/*.png`) | `hunter/fx2/sheet-awaken.webp`(검은 바탕) · `sheet-slash.webp` · `sheet-hit.webp` | `scripts/retro/nb-fx2.mjs` → `nb-hunter.mjs` |
| 사냥터 탈것 8종 달리기 줄 다시 그림 (2026-12-18, 나노바나나 3 (Google Gemini)) — 거북 · 염소 · 곰 · 판다 · 야크 · 낙타 · 백마 · 일각수. 예전 줄은 네 칸 다리가 거의 같아 미끄러져 보였다 (`src/ui/mounts/mount-*.png` · `mountAnchors.json`) | `hunter/mounts/mounts-{5,6}.png` — 예전 줄 첫 칸을 네 번 붙인 참조로 받은 4 × 4 시트(야크는 같은 채팅에서 안장만 다시) | `nb-hunter-sheet.mjs --key flood` → `nb-mount-strips.mjs`(염소만 `:0.89` 로 줄임) |
| 탈것 6종 교체 (2026-12-21, 나노바나나 3 (Google Gemini Enterprise)) — 점 몇 개로 찍던 밤색 말 · 뿔 산양 · 대나무 판다 · 털북숭이 야크 · 사막 낙타와 무지개 유니콘 자리에 몽골 야생마 · 초원 들소 · 눈표범 · 털코뿔소 · 털매머드 · 하늘 천마. 옆 보기 대기 · 걷기 · 공격 · 방어 시트와 아이콘, 사냥터 달리기 줄 (`monsters/mount-*.webp` · `icons/mount-*.webp` · `src/ui/mounts/mount-*.png`) | `mounts-anim/<id>.webp` — 한 마리를 한 장에 6 × 4 로 받은 시트 | `scripts/retro/nb-mount-anim.mjs` — 초록 알파 · 칸마다 무게중심 · 발끝 맞춤 · 안장 조각 맞춰 탄 사람 자리 → `mount-pixel.mjs` |
| 탈것 2종 추가 (2026-12-28, 나노바나나 3 (Google Gemini Enterprise)) — 등급표 시안의 R 초원 당나귀 · UR 황금 갑옷 말. 옆 보기 대기 · 걷기 · 공격 · 방어 시트와 아이콘, 사냥터 달리기 줄 (`monsters/mount-{donkey,goldhorse}.webp` · `icons/mount-*.webp` · `src/ui/mounts/mount-*.png`) | `mounts-anim/{donkey,goldhorse}.webp` — 한 마리를 한 장에 6 × 4 로 받은 시트 | `scripts/retro/nb-mount-anim.mjs` → `mount-pixel.mjs` |
| 펫 2종 추가 (2026-12-28, 나노바나나 3 (Google Gemini Enterprise)) — 등급표 시안의 UR 금빛 독수리 새끼 · UUR 천상 늑대. 옆 보기 대기 · 걷기 · 공격 칸과 사냥터 공격 4칸 (`monsters/pet-{eaglechick,skywolf}.webp` · `topdown/m-pet-*-atk.png`) | `pets-tier.webp`(자홍 바탕 2×1) · `pets-attack/tier-pets-atk.webp`(초록 바탕 4×4) | `scripts/retro/pets-tier.mjs` → own-derive · nb-monster-walk apply --name nbatk · topdown-sprites |
| 목장 펫 3종 · 목장 양 (2026-12-31, 나노바나나 3 (Google Gemini Enterprise)) — R 아기 양 · SR 아기 염소 · SSR 방카르 강아지 옆 보기 대기 · 걷기 · 공격 칸과 사냥터 공격 4칸(`monsters/pet-{lamb,goatkid,bankhar}.webp` · `topdown/m-pet-*.png` · `topdown/m-pet-*-atk.png`)과 목장을 돌아다니는 양(`ui/herd/sheep-side.png`), 동물을 뺀 목장 그림(`ui/camp/ranch.webp`) | `pets-ranch.webp`(자홍 바탕 4×1) · `pets-attack/ranch-pets-atk.webp`(초록 바탕 4×4) · `camp/ranch.jpg` | `scripts/retro/pets-ranch.mjs` → own-derive · nb-monster-walk apply --name nbatk · topdown-sprites |
| 무기 칸 아이콘 등급별 그림 (2026-12-21, 나노바나나 3 (Google Gemini Enterprise)) — 등급 여섯 단이 모두 같은 그림이던 검 · 창 · 활 · 지팡이 칸 아이콘 24장. 나무 · 쇠, 강철 · 파란 천, 은 · 청록, 보라 룬, 금 · 붉은 보석, 흰 금 · 날개 · 후광 (`gear/icon-*-g*.png`) | `weapons-tier.webp` — 6 × 4 한 장 | `scripts/retro/nb-weapon-badges.mjs` — 초록 알파 · 칸 자르기 · 45° 돌림 · 64 칸 맞춤 |
| 장비 등급 R ~ UUR 초원풍 다시 그림 (2026-12-22 · 2026-12-28 다시 받음, 나노바나나 3 (Google Gemini Enterprise)) — 유럽 기사 면갑 · 날개 · 후광이던 세트 파츠 120칸(4세트 × 5부위 × 6등급)과 무기 칸 아이콘 24장을 몽골 초원 장비로. 모양은 등급마다 같고 재료만 가죽 · 무쇠 → 청동 → 은 → 금 → 금 · 터키석 → 백금 · 하늘색 칠보 (`titans/gear/set-*.png` · `flat/titans/gear/set-*.png` · `gear/icon-*-g*.png`) | `parts-steppe/sheet-<세트>.png` — 5 × 6 · `weapons-steppe.png` — 6 × 4 | `scripts/retro/nb-gear-plus.mjs` · `nb-weapon-badges.mjs` — 자홍 알파 · 번짐 빼기 · 칸 경계 찾기 · 32점 k-centroid + 1점 외곽선(파츠) · 45° 돌림(무기) |
| 12-31 피드백 그림 (2026-12-31, 나노바나나 3 (Google Gemini Enterprise)) — 제목 로고 한 장, 지역 문장 5 × 2 한 장, 지역 도착 전경 다섯 장(한 장에 두 지역), 부족 행군 한 장, 캐릭터별 변신 수호 형상 4 × 3 석 장(34칸), 활터 아이콘 3 × 3 한 장 | `ui/title/logo.webp` · `ui/area/emblem-*.webp` · `ui/area/arrive-*.webp` · `ui/area/journey.webp` · `titans/awaken/*.webp` · `nadam/ui-*.webp` | `scripts/retro/nb-fb1231.mjs` — 자홍 바탕 빼기 · 칸마다 자르기, 변신 형상은 검은 바탕의 밝기를 알파로 |
| 나담 활쏘기 3D 활터 (2026-12-30, 나노바나나 3 (Google Gemini Enterprise)) — 낮 초원 활터 파노라마 한 장(하늘 판 · 바닥 결)과 소품 3 × 3 한 장(과녁 앞면 · 건초 · 울타리 · 바람 깃발 · 기마병 · 바위 · 방패판 · 화살 · 양) (`public/nadam/*.webp`) | `nadam/sky.webp` · `nadam/props.webp` | `scripts/retro/nb-nadam.mjs` — 초록 바탕 빼기 · 칸마다 자르기, 과녁 고리 경계를 점수 반지름에 맞춤 |
| 상점 물건 · 칭호 아이콘 27장 (2026-12-31, 나노바나나 3 (Google Gemini Enterprise)) — 반짝이 캐주얼 · 64px 도트이던 상점 재화 · 패키지 · 칭호 칸을 VIP 투구 · 뿔나팔과 같은 칠한 초원 살림으로: 보석 셋 · 금화 보급 상자 · 강화석 상자 · 모래시계 · 돈주머니 · 말굽 · 계약 두루마리 · 인장, 모루 · 대장간 패 · 망루 · 일지 · 돌기둥 문 · 칭호 셋 · 정령 구슬 · 견갑 조각, 전쟁 꾸러미 · 해 원반 · 상자 둘 · 안장 가방 (`ui/shop/*.png` · `ui/idle/*` 다섯 · `ui/rewards/{boost,forge-ticket}` · `ui/attendance/{expedition-seal,skill-orb,shoulder-shards}` · `titans/titles/title-*.png`) | `shop/goods-a.png` · `goods-b.png` — 5 × 2, `goods-c.png` — 5 × 1 (자홍 바탕) | `scripts/retro/nb-shop-goods.mjs` — keyCell 바탕 빼기 · 칸마다 그림 상자 · lanczos 원래 크기 |
| 나담 활쏘기 3D 활터 2판 (2026-12-31, 나노바나나 3 (Google Gemini Enterprise)) — 이전 화면을 참조로 붙여 받은 나담 잔치 마당 파노라마(게르 · 차양 · 깃대 · 심판 단 · 구경꾼 · 말), 잔치 소품 4 × 2(구경꾼 · 깃대 · 게르 · 북 · 차양 · 깃발 줄 · 말 · 점수판), 위에서 본 바닥 결 둘(풀밭 · 흙 활터 길) (`public/nadam/*.webp`) | `nadam/sky.webp` · `nadam/festival.png` · `nadam/tiles.png` | `scripts/retro/nb-nadam.mjs` — 자홍 바탕 빼기 · 칸마다 자르기, 바닥 결 가장자리 버리고 512 정사각 |
| 게르 캠프 로비 그림 2장 (2026-12-18, 나노바나나 3 (Google Gemini Enterprise)) — 캠프 한 장(게르 · 대장간 · 상인 수레 · 게시판과 전령 · 출정 깃대)과 정복 지도 한 장(초원 · 사막 · 설산 · 성 · 하늘) (`public/ui/camp/{lobby,map}.webp`) | `camp/lobby.jpg` · `camp/map.jpg` — 756 × 1344 원본 그대로 | `scripts/retro/camp-lobby.mjs` — 긴 변 448점 · 96색 · ×3 |
| 목장 그림 층 2장 (2026-12-31, 나노바나나 3 (Google Gemini)) — 목장 그림에 더한 차원 균열 문(왼쪽 위 룬 돌 둘 사이 보라 균열)과 비단길 특별 상인 야영지(낙타 · 보라 천막 · 상인) (`public/ui/camp/{ranch-rift,ranch-special}.webp`) | `camp/ranch-props.jpg` — 목장 원본에 두 곳만 더해 그린 756 × 1344 한 장 | `scripts/retro/camp-ranch-props.mjs` — 원본과 견줘 달라진 점만 떼어 낸 투명 층 · 긴 변 448점 · ×3 |

효과음은 새로 받은 파일 없이 이미 쓰던 plinkfx(소리 CC0 · 코드 MIT) 정의를 겹쳐 만든다(`src/ui/sfx.ts` sfxSkillCast · sfxGearStrike).

## 산골 도트 팩 몬스터 · 대장 (2026-12-08 받음)

`public/skinpacks/retro` 의 몬스터 · 대장 시트. 받은 도트를 게임 시트(대기 · 예비 · 공격 · 피격)로 다시 엮고, 적이 왼쪽을 보게 뒤집고, 정수배로 키웠다. 원본은 `scripts/retro/vendor/` (라이선스 같이).

2판(같은 날): 사용자가 고른 12종(슬라임 · 버섯 둘 · 말랑이 · 물방울 · 불씨 · 유령 · 아기 비룡 · 오우거 · 돌 거인 · 큰 정령 · 큰불꽃)만 쓰고 색을 돌려 늘렸다. 대장은 같은 작가의 둥근 대장(큰 슬라임 · 개구리 · 외눈 도깨비)과 고른 것을 크게. 이름표도 그림에 맞췄다.

3판(같은 날, 사용자: "받은 몬스터 전부 서로 다르게"): 색 돌리기를 걷고 50칸 모두 서로 다른 받은 그림으로 — 일반 35 = 고른 열둘 + Ninja 몬스터, 대장 15 = Ninja 대장 띠 열다섯(대나무 거인 · 텐구 · 문어 · 너구리 · 무사 포함).

| 묶음 | 작가 | 라이선스 | 주소 |
|---|---|---|---|
| Ninja Adventure | pixel-boy · AAA | CC0 | https://pixel-boy.itch.io/ninja-adventure-asset-pack |
| 16x16 DungeonTileset II | 0x72 | CC0 | https://0x72.itch.io/dungeontileset-ii |
| Monsters: Slime, Skeleton and Goblin | CookieEfedu | CC BY 4.0 | https://opengameart.org/content/monsters-slime-skeleton-and-goblin |
| Classic Knight Animated | Disthron | CC0 | https://opengameart.org/content/classic-knight-animated |
| Viking Shieldmaiden Animated (주인공 · 동료 힐다 — 동료는 망토 · 머리 색 바꿈) | DezrasDragons | CC0 | https://opengameart.org/content/viking-shieldmaiden-animated |
| Samurai Animated | DezrasDragons | CC0 | https://opengameart.org/content/samurai-animated |
| Esquire [Animated] - Classic Hero Edit | Umz | CC0 | https://opengameart.org/content/esquire-animated-classic-hero-edit |
| Ninja [Animated] | DezrasDragons | CC0 | https://opengameart.org/content/ninja-animated |
| Ranger [Animated] | DezrasDragons | CC0 | https://opengameart.org/content/ranger-animated |
| Mr. Necromancer Man [Animated] (동료 강령술사 몸) | Disthron | CC0 | https://opengameart.org/content/mr-necromancer-man-animated |
| Musketeer Officer & Caonnon [Animated] (동료 총사 대장 몸) | Disthron | CC0 | https://opengameart.org/content/musketeer-officer-caonnon-animated |
| Classic Pirate Captain [Animated] (동료 해적 선장 몸) | DezrasDragons | CC0 | https://opengameart.org/content/classic-pirate-captain-animated |
| Mr Knife Guy [Animated] (동료 단검 도적 몸) | Disthron | CC0 | https://opengameart.org/content/mr-knife-guy-animated |
| Ye Oldy Armored Knife Guy [Animated] (동료 갑옷 단검수 몸) | Disthron | CC0 | https://opengameart.org/content/ye-oldy-armored-knife-guy-animated |
| Ye Oldy Musket Guy [Animated] (동료 머스킷 병사 몸) | Disthron | CC0 | https://opengameart.org/content/ye-oldy-musket-guy-animated |
| Ye Oldy Spike Guy [Animated] (동료 가시 전사 몸) | Disthron | CC0 | https://opengameart.org/content/ye-oldy-spike-guy-animated |
| Troll [Animated] - Classic Hero Edit (동료 오우거 몸) | Umz | CC0 | https://opengameart.org/content/troll-animated-classic-hero-edit |
| Rabbit - Surge [Animated] (동료 토끼 몸) | DezrasDragons | CC BY 3.0 | https://opengameart.org/content/rabbit-surge-animated |
| Frog [Classic Hero] (동료 개구리 몸) | xxgicoxx | CC0 | https://opengameart.org/content/frog-classic-hero |
| Aki [Animated] - Classic Hero Edit (마을 주민 떠돌이 대장장이) | Umz | CC0 | https://opengameart.org/content/aki-animated-classic-hero-edit |
| Chef [Animated] - Classic Hero Edit (마을 주민 주막 요리사) | Umz | CC0 | https://opengameart.org/content/chef-animated-classic-hero-edit |
| Green Cap Character (Classic Hero Edit) (마을 주민 심부름꾼 소년) | isaiah658 | CC0 | https://opengameart.org/content/green-cap-character-classic-hero-edit |
| Mrs. Man (마을 주민 이야기꾼 소녀) | knekko | CC0 | https://opengameart.org/content/mrs-man |
| Gentleman Spy [Animated] (마을 주민 유물 감정사) | DezrasDragons | CC0 | https://opengameart.org/content/gentleman-spy-animated |
| Soldier [Animated] - Classic Hero Edit (마을 주민 성문 파수병) | Umz | CC0 | https://opengameart.org/content/soldier-animated-classic-hero-edit |
| Gremlin [Animated] - Classic Hero Edit (원정 비밀 상인) | Umz | CC0 | https://opengameart.org/content/gremlin-animated-classic-hero-edit |
| Mechanic [Animated] (동료 정비공 몸) | DezrasDragons | CC0 | https://opengameart.org/content/mechanic-animated |
| Guy In Yellow [Animated] - Classic Hero Edit (동료 노란 옷 모험가 몸) | Umz | CC0 | https://opengameart.org/content/guy-in-yellow-animated-classic-hero-edit |
| Plucky Girl Adventuror [Animated] (동료 모험가 소녀 몸) | Disthron | CC0 | https://opengameart.org/content/plucky-girl-adventuror-animated |
| Musketeer Officer & Caonnon [Animated] (Cannon Guy) (동료 대포수 몸) | Disthron | CC0 | https://opengameart.org/content/musketeer-officer-caonnon-animated |
| Skeleton Guy [Animated] (동료 해골 검사 몸) | Disthron | CC0 | https://opengameart.org/content/skeleton-guy-animated |
| Burning Man [Animated] (동료 불타는 자 몸) | Disthron | CC0 | https://opengameart.org/content/burning-man-animated |
| Red Demons [Animated] - Classic Hero Edit (동료 꼬마 악마 · 삼지창 도깨비 몸) | Umz | CC0 | https://opengameart.org/content/red-demons-animated-classic-hero-edit |
| Ninja [Animated] (black, 32x32) (동료 붉은 띠 닌자 몸) | morgan3d | CC0 | https://opengameart.org/content/ninja-animated-0 |
| Dwarf Man (동료 드워프 몸) | bleddyuffles | CC BY 3.0 | https://opengameart.org/content/dwarf-man |

위 표의 "동료 … 몸" 줄(2026-12-09 ~ 12-10 받은 도트 동료)은 2026-12-14 초원 동료로 바뀌어 게임에 들어가지 않는다. 원본은 `scripts/retro/vendor/allies/` 에 남아 있다.
| 496 pixel art icons for medieval/fantasy RPG | Henrique Lazarini (7Soul1) | CC0 | https://opengameart.org/content/496-pixel-art-icons-for-medievalfantasy-rpg |
| Resurrect 64 palette (유물 · 아이콘 색 맞춤, 색 목록만) | Kerrie Lake | 공개 팔레트 | https://lospec.com/palette-list/resurrect-64 |
| Superpowers Asset Packs (RPG battle backgrounds 11 · 1-night — 초원 · 화산) | Pixel-boy (Sparklin Labs) | CC0 | https://github.com/sparklinlabs/superpowers-asset-packs |
| Forest Pass (숲) | Blackwolfdave | CC0 | https://opengameart.org/content/forest-pass |
| Phantasy Dungeon Entrance (폐허) | ansimuz | CC0 | https://opengameart.org/content/phantasy-dungeon-entrance |
| Gothicvania Town (심연 — 하늘 · 마을 층) | ansimuz | CC0 | https://opengameart.org/content/gothicvania-town |
| plinkfx (효과음) | Maxi (maximilianfeix) | 소리 CC0 · 코드 MIT | https://github.com/maximilianfeix/plinkfx |
| three.js (나담 활쏘기 3D 활터 그리기, 2026-12-30) | three.js authors | MIT | https://github.com/mrdoob/three.js |

유물 아이콘 결 맞춤(2026-12-10, 사용자 "모두진행"): 모든 유물을 40칸(그림 긴 변 32점 = 80%)에 놓고 같은 후처리 — Resurrect 64 + 잉크 1색으로 색 줄이기, 진갈색(25,14,14) 1px 바깥 외곽선, 오른쪽 아래 1px 그림자(`scripts/retro/icon-style.mjs`). 받은 7Soul1 칸은 제 크기 그대로(정수 배가 아니면 점이 깨진다), 우리 그림만 32점으로 줄인다. 구리 동전 · 은 단추는 팔레트에서 회색으로 바래 우리 그림으로, 받은 칸은 37종. 동료 목록 · 도감 칸은 대기 첫 칸에서 머리 · 윗몸을 자른 초상(`scripts/retro/ally-portrait.mjs`, 16점 정사각).

유물 아이콘(2026-12-09, 사용자: "유물도 픽셀내용으로 수정"): 56종 중 39종은 7Soul1 도트에서 한 칸씩(`scripts/retro/relics-pixel.mjs` RELIC_VENDOR), 나머지 유물 · 결정 트리 · 재화 칸은 우리 그림을 같은 40칸 도트로 줄였다. 시트 원본 `scripts/retro/vendor/7soul1/` (OpenGameArt 미리보기 시트 — 받던 날 사이트가 막혀 인터넷 아카이브 사본, 바이트 크기 같음).

위에서 보는 사냥터(2026-12-11, 사용자: "사냥터 기준으로 반영 시작"): 주인공 12 · 동료 몸 20종 = Ninja Adventure "Actor/Character" 33명의 4방향 걷기 · 공격 띠(`scripts/retro/topdown-sprites.mjs` HERO · BODY), 몬스터는 위 팩 그림 그대로. 칸마다 진갈색 1점 외곽선을 더해 `public/skinpacks/retro/topdown/` 에 굽는다.

위에서 보는 사냥터 2판(2026-12-11, 사용자: "맵 크기 10배로 키우고 동료 제거하고 장비 파츠랑 스킬 이펙트에 몰방"): 스킬 · 장비 파츠 타격 · 무기 평타 이펙트 = Ninja Adventure "FX"의 원소 · 마법 · 베기 · 탄 띠(베기 띠는 세트 색 사다리로 다시 칠함), 손 무기 = "Items/WeaponCharacter"의 손에 든 그림, 넓어진 맵의 나무 · 바위 · 수정 · 꽃 = "Backgrounds/Tilesets/TilesetNature"에서 잘라 낸 조각(`scripts/retro/topdown-world.mjs`). 모두 CC0. 낀 장비 파츠는 그림을 받지 않고 주인공 도트를 부위별로 다시 칠한다(`src/titans/topdown/gearDress.ts`).

아이콘 · 배경 4판(2026-12-09, 사용자: 아이콘 시안 2 · 5, 맵 시안 6 · 8 · 9 · 11): 스킬 아이콘 = Ninja Adventure "Ui/Skill Icon"(`scripts/retro/icons-vendor.mjs` SKILL_ICON_HUNT · SKILL_ICON_GATE), 재화 · 메뉴 · 콘텐츠 판 = 7Soul1 한 칸씩(ICON_VENDOR), 사냥터 하늘 · 바닥 = 받은 맵을 지평선에서 잘라 위는 장면 · 아래는 바닥 + 캐릭터가 서는 길 띠 외곽선(`scripts/retro/bg-vendor.mjs` MAPS). 지금은 초원(Superpowers 11)만, 나머지 지역은 맵을 받는 대로.

## KayKit — Adventurers · Character Animations (CC0, 2026-11-30 받음)

동료 58명과 동료 스킨의 몸 · 옷 · 갑옷 · 무기 · 동작을 Kay Lousberg 의 KayKit 두 묶음으로 바꿨다 — 사용자 "동료리소스 실제 조금더 좋은걸로" → KayKit, 이어서 "사람이 아닌 비버로 · 주인공 캐릭터 풍이랑 맞게".
사람 머리는 주인공과 같은 로우 폴리 비버 머리(art-gen/blender/lib/beaver.py)로 바꾸고, 살색은 동료 털색, 옷 색은 속성(스킨은 테마 — 옷과 쇠까지) 색, 모자는 동료 자기 모자(로스터)로 씌운다. 상점 동료 넷(토끼 · 오리 · 다람쥐 · 고양이)은 동물 옷 두건 · 꼬리 · 앞발 장갑(art-gen/blender/lib/suit_kit.py)을 씌운다.
받은 곳 https://kaylousberg.itch.io/kaykit-adventurers (Free 2.0) · https://kaylousberg.itch.io/kaykit-character-animations (Free 1.1) → `art-gen/out/kaykit/` (저장소 밖). 렌더 `art-gen/blender/kaykit_allies.py`, 동료 표 `node scripts/kaykit-ally-table.mjs`.

## Sketchfab — Dog Cartoon (CC BY 4.0, 2026-12-01 받음) · 동료 머리(리트리버 · 견종 · 동물 갈래)

동료 54명 · 동료 스킨 10종의 머리를 비버에서 리트리버로 바꿨다 — 사용자 "동료 리트리버 리소스 다운로드 수정". 몸 · 옷 · 무기 · 동작은 그대로 KayKit.
원본 Miguexx24(@josmiguelsp2406) "Dog Cartoon" https://sketchfab.com/3d-models/dog-cartoon-2140e86988ea47d9b2958eef50de4e81 → `art-gen/out/sketchfab/dog-cartoon-retriever.glb` (저장소 밖).
머리 · 늘어진 귀 · 코 · 꼬리 메시만 쓰고 몸 · 다리는 버렸다. 바꾼 것: 털색(동료 털 밝기 → 크림 · 금 · 붉은 금, 판타지 색 동료는 그대로), 귀 벌림 · 한 톤 짙게, 마름모 눈 → 주인공과 같은 흰자 눈, 크림 주둥이 · 혀 추가, 모자 · 투구는 개 머리 위로. 렌더 `art-gen/blender/lib/retriever_head.py`(kaykit_allies.py 가 부른다, `ALLY_HEAD=beaver` 면 11-30 비버 머리).
상점 동료 넷(토끼 · 오리 · 다람쥐 · 고양이)은 동물 옷 동료라 그대로다.
견준 뒤 뺀 후보: Poly Pizza "Golden Retriever"(Google Data Arts Team, CC BY) — 머리 · 몸이 한 덩어리 · 사실적 비율 · 눈 없음. Sketchfab 의 다른 리트리버는 사실적이거나 AI 생성 표기(Meshy 등)라 뺐다.
같은 날 2판(사용자 "동료를 조금더 다양하게 추가"): 새 모델을 받지 않고 이 머리 메시 하나에서 갈래를 갈랐다 — 견종 6(리트리버 · 시바 · 허스키 · 코기 · 비글 · 달마시안) · 동물 7(고양이 · 여우 · 곰 · 판다 · 너구리 · 사자 · 호랑이). 바꾼 것: 선 귀 · 둥근 귀(새로 지음) · 비글 긴 귀(원본 귀 늘임), 주둥이 길이(앞 꼭짓점 줄임), 꼬리(말린 · 깃털 · 몽당 · 고양이 · 고리 무늬 · 사자 술 — 새로 지음), 무늬(얼굴 가면 · 점 · 눈 둘레 · 눈띠 · 줄무늬 · 갈기). 동료 → 갈래 표는 retriever_head.KIND, 새 동료 여섯(바오 · 콩 · 로키 · 코코 · 도트 · 렉스)도 이 갈래로 그렸다.  면 1판(전원 리트리버).

## Quaternius — Ultimate Monsters (CC0, 2026-11-25 받음)

몬스터 · 대장 · 펫 그림 전부를 이 한 묶음(50종, 같은 팔레트 · 같은 비율 · 대기/공격/피격 동작 포함)으로 바꿨다 — 사용자 "새로운 리소스들로 풍 균일하게". 여러 작가 모델을 섞을 때 그림결이 갈렸다.
받은 곳 https://quaternius.com/packs/ultimatemonsters.html (구글 드라이브 glTF 폴더 셋) → `art-gen/out/quaternius/{flying,blob,big}/glTF/` (저장소 밖). 렌더 `art-gen/blender/qt_monsters.py`(MODELS 가 게임 그림 id → 모델 짝).
이전 Sketchfab 몬스터 여덟 · 상점 펫 넷은 이 묶음으로 바뀌어 아래 표에서 뺐다.

## Quaternius — Ultimate Animated Animals (CC0, 2026-11-30 받음)

탈것 넷(멧돼지 → 당나귀 · 사슴 · 늑대 · 비룡 → 백마)을 이 묶음으로 바꿨다 — 몬스터 · 펫(Ultimate Monsters)과 같은 작가 결. 받은 곳 https://quaternius.com/packs/ultimateanimatedanimals.html → art-gen/out/quaternius/animals/glTF (저장소 밖). 렌더 `art-gen/blender/qt_mounts.py`(안장 = 앞 · 뒤 어깨 가운데 등 꼭대기 · Torso 뼈, 높이는 ride_seat.SADDLE_POINT + 종 LIFT).

2026-12-09 부터 게임에 쓰지 않는다 — 탈것 15종은 기사 도트와 같은 점 크기로 직접 찍은 그림(`scripts/retro/mount-pixel.mjs`, 바깥 자산 없음)으로 바꿨다. 위 단락은 기록으로 남긴다.

## Sketchfab — 세트 장비 아이콘 (CC BY 4.0, 2026-12-01 받음)

사용자 "장비들이 특색이 없고 비슷비슷" → "계열별로 특화" → "리소스 자체가 퀄이 높아져야해" → 받은 모델을 반실사 고해상도 그대로(A). 세트 20부위 × 등급 3단(60장)을 이 모델들의 조각으로 그렸다.
부위로 떼어(메시 고르기 · 상자로 자르기) 계열색(창 푸른 강철 · 활 숲 초록 · 지팡이 보라)과 등급 재질(낡음 → 기본 → 전설 광택 · 밝은 금)로 다시 칠했고, 등급이 오를수록 같은 묶음의 조각을 더 붙여 실루엣이 커진다. 렌더 `art-gen/blender/gear_sf.py`, 원본 GLB 는 저장소 밖 `art-gen/out/sketchfab/g-*.glb`.

| 게임 안 | 원본 | 작가 | 주소 |
|---|---|---|---|
| 기사 세트 투구 · 흉갑 · 견갑 · 건틀릿 · 장화 | Modular Medieval Armor | Jhon Panesso | https://sketchfab.com/3d-models/modular-medieval-armor-f4156f249ea34c19afb57519f6b032af |
| 창기병 세트 비늘 투구 · 갑옷 · 견갑 · 팔토시 · 장화 | Fantasy scaled armor | nordwar | https://sketchfab.com/3d-models/fantasy-scaled-armor-c592ef6e41b346bca2e7de9109388276 |
| 창기병 세트 신화 투구 | Golden Dragon Barbute 1.0 | Joan LP | https://sketchfab.com/3d-models/golden-dragon-barbute-10-2447991caa0c456ead38917216189252 |
| 숲 사수 세트 가죽 갑옷 · 견갑 · 장화 | 4 Piece Leather Armor - MetaHuman (rigged) | DevonLux | https://sketchfab.com/3d-models/4-piece-leather-armor-metahuman-rigged-4c10a03dbf3a440c943d383d664248c1 |
| 숲 사수 세트 장갑 | Leather Arm Guard with Support | Multipainkiller Studio | https://sketchfab.com/3d-models/leather-arm-guard-with-support-2ceaf152c27243c99b2c79da3c5115cb |
| 현자 세트 로브 · 견갑, 숲 사수 세트 두건 | Wizard Robe and Hood | K3DDesign | https://sketchfab.com/3d-models/wizard-robe-and-hood-54823215e293428d8797086bf0cc4b9c |
| 현자 세트 모자 | Wizard's Hat | Incg5764 | https://sketchfab.com/3d-models/wizards-hat-8a9905ccc8a441cb8de17615812ceb50 |
| 현자 세트 장갑 | Arcane bracer | Hobu | https://sketchfab.com/3d-models/arcane-bracer-cc440a49df3c498287c70a8020e3225a |
| 현자 세트 신발 | Lowpoly PBR Knight Armour | soidev | https://sketchfab.com/3d-models/lowpoly-pbr-knight-armour-7e8485a272784e6cb3b5bda68ff319fa |

거른 후보: Mastercraft Mithril Armor(Beyond Skyrim 모드) · Dragon Mask Pack(Skyrim) · Dragvisor(가면라이더) · Falcon Leather Armor(Oblivion 모드)는 남의 작품을 따른 것이라, 면 수가 딱 50000 인 묶음은 AI 생성 의심이라 뺐다.

## Sketchfab 3D 모델 (2026-11-23 받음)

모두 **CC BY 4.0**(작가 표기 · 상업 이용 허용)이다. 원본을 그대로 쓰지 않고 우리 셀 그림체(평면 음영 · 잉크 외곽선 · 테두리빛)로 다시 렌더했다 — CC BY 의 "변경 표시" 요건.
원본 파일(GLB)은 저장소 밖 `art-gen/out/sketchfab/` 에 둔다(git 에 넣지 않는다). 렌더는 `art-gen/blender/sketchfab_monsters.py`.

| 게임 안 | 원본 | 작가 | 주소 | 파일 |
|---|---|---|---|---|
| 사냥터 바닥 덤불 · 꽃 · 버섯 · 결정 · 바위 | Low poly Stylized Nature Pack | Satendra Saraswat | https://sketchfab.com/3d-models/low-poly-stylized-nature-pack-9c773e846c6e4448b26b2cdecb2b91bf | p-nature.glb |
| 사냥터 바닥 바위 · 광석 · 성문 방어 낙석 바위(art-gen/blender/rocks.py — 모양만, 색은 장 재질) | [FREE] Lowpoly Volcanic Rocks [Asset Pack] | SimplePolygon | https://sketchfab.com/3d-models/free-lowpoly-volcanic-rocks-asset-pack-4fe6a72f8afa4bafbd03cf384add10f0 | p-rocks.glb |
| 사냥터 바닥 빛나는 버섯(숲 · 심연) | Stylized mushrooms | QumoDone | https://sketchfab.com/3d-models/stylized-mushrooms-9d22e02ce2a548959b1c4c4c1d546842 | p-mushrooms.glb |
| 사냥터 바닥 쓰러진 통나무(숲) | Cartoon fallen tree | neon_dust | https://sketchfab.com/3d-models/cartoon-fallen-tree-85be5e12759d460cb5f1f0d7a4c109b6 | p-fallentree.glb |
| 사냥터 바닥 그루터기(초원 · 숲) | Tree Stump stylized | makcutka250 | https://sketchfab.com/3d-models/tree-stump-stylized-adb24e49311b48e69a95c3a5324817ec | p-stump.glb |
| 사냥터 바닥 선인장(폐허) | Cactus \| Pack | YadroGames | https://sketchfab.com/3d-models/cactus-pack-588596f1601d48e6ad4cb24b31c3f33c | p-cactus.glb |
| 주인공 캐릭터 '여우 모험가' (보석 상품 — 비버 풍 처리 · 무기는 게임이 손에 얹음) | Cartoon Character | MartinDL | https://sketchfab.com/3d-models/cartoon-character-c951392387944060966ac6e8e5cfd2e3 | sfh-fox.glb |

유물 · 상점 묶음 그림(보석 팩 · 재화 탭 상자 · 물약 · 비버 상자 · 성문 방어 보상 상자)은 2026-11-25 사용자 "아트 풍 일정" → "셀 그림으로 통일"로 원래 셀 그림으로 되돌렸다. 받은 모델(r-*.glb · i-*.glb)과 `art-gen/blender/sketchfab_icons.py` 는 남겨 두었지만 게임에는 쓰지 않는다 — 작가 목록은 git 이력(320ca5a2 · 1f89f798 · 5a2de5a3)에 있다.
바닥 소품 렌더는 `art-gen/blender/hunt_ground.py`(SF_PROPS — 지역마다 뒤 가장자리 · 아래 모서리, 발 자리는 비움)이다. 작가가 넣은 검은 외곽선 껍질 메시는 걸러 낸다.

받았지만 쓰지 않은 것

| 원본 | 작가 | 주소 | 파일 | 까닭 |
|---|---|---|---|---|
| Slime 1 | 3DHaupt | https://sketchfab.com/3d-models/slime-1-8b44e345b4a94818837e953a06e571bf | m-slime.glb | 눈 없는 초록 상자라 셀로 그리면 몬스터로 안 읽혔다 |
| Fire Elemental | Mateus Schwaab | https://sketchfab.com/3d-models/fire-elemental-237d96a17e5d47659667e74026a1ae2a | m-fireelemental.glb | 웅크린 몸이라 셀로 그리면 얼굴이 안 보였다(뒤로 젖혀도) — 대신 Lava Golem |
| Big Guy | romasharf | https://sketchfab.com/3d-models/big-guy-ddcb274982ba4d7c94c6948ffcb1d3ec | b-bigguy.glb | 셀로 그리면 머리 없이 검게 나왔다 |
| Mouse Warrior | Emily Blane | https://sketchfab.com/3d-models/mouse-warrior-f5843cae2392474181f7ffb25bfdaa17 | (받지 않음) | 설명에 "Concept made by Alex Beard" — 남의 캐릭터 디자인이라 뺐다 |
| Mouse warrior | Allen Tseng | https://sketchfab.com/3d-models/mouse-warrior-53d5c94af4094720b50fc39a1317aca6 | (받지 않음) | 설명에 "concept art from Ray Teja" — 같은 까닭 |
| Cartoon Cat | Baydinman | https://sketchfab.com/3d-models/cartoon-cat-4a738eaed9d34547a3f5a705a0e37c6a | (받지 않음) | 태그 cryptokitties — 다른 IP 모양일 수 있어 뺐다 |
| Three-headed Beast | Chenchanchong | https://sketchfab.com/3d-models/three-headed-beast-739953b21079401ca3ef56f2b014c7a0 | (지움) | 재질 이름이 Hades_Kerberos — 남의 게임 캐릭터 팬아트일 수 있어 뺐다 |
| Low-Poly Acorn | Ovenproofmeteor | https://sketchfab.com/3d-models/low-poly-acorn-abf32903cae743b6a5c46e5d3ae96138 | r-acorn.glb | '황금 열매'로 금빛을 입히면 모자가 묻혀 덩어리로 보였다 |
| Stylized Gold Coin | Keyotine | https://sketchfab.com/3d-models/stylized-gold-coin-dc0b9491f7ea40ffaca034f0a4036d93 | r-coin-gold.glb | 달러($) 문양 — 게임 세계와 안 맞는다 |
| Pirate Gold Coins - Hand-Painted | Efthalía Estasmalteadas | https://sketchfab.com/3d-models/pirate-gold-coins-hand-painted-60c38b94e08342aca0e419a43f2676c8 | r-coin-pirate.glb | 해골 문양 — '구리 동전'에 안 맞는다 |
| Harp | GRVKiN | https://sketchfab.com/3d-models/harp-5ac529c229ed4f4fafd156f6a819b89e | r-harp.glb | 어둡고 가는 선이 많아 유물 칸 크기에서 안 읽혔다 |
| Stylized Old Fishing Rod Low Poly | alexi.smnd | https://sketchfab.com/3d-models/stylized-old-fishing-rod-low-poly-82973c905293422b8c47e0bf82170757 | r-rod.glb | 가늘어 작게 줄면 안 읽혔다 |
| Arrow 2 | web_beast | https://sketchfab.com/3d-models/arrow-2-b71242cd60584efdaaff5180c174f51a | r-arrow.glb | 가늘어 작게 줄면 안 읽혔다 |
| High Poly Stylized Feather - Free Download | Laurie Annis | https://sketchfab.com/3d-models/high-poly-stylized-feather-free-download-1ed3b855d5e74e6489b9e9805ce9c2c5 | r-feather.glb | 깃 부분이 외곽선 껍질과 한 메시라 셀로 그리면 검은 덩어리였다 |
| Royal Crown | Incg5764 | https://sketchfab.com/3d-models/royal-crown-2d7c97ee437e42f2a93b85bb64bffa2b | r-crown-royal.glb | 얼음빛으로 칠하니 지금 '겨울 왕관'(얼음 가시)보다 뜻이 약했다 |
| Free Low Poly Crown | warcool | https://sketchfab.com/3d-models/free-low-poly-crown-fe698c2b67d54695bfa49b890a9c7250 | r-crown-low.glb | 산호색으로 칠해도 지금 '산호 왕관'(산호 가지)보다 뜻이 약했다 |
| Simple Stylized Lantern (HandPainted) | mojoGameDev | https://sketchfab.com/3d-models/simple-stylized-lantern-handpainted-7d6c859014ca42e5af0c093c2ecafa33 | r-lantern.glb | 흰 상자처럼 보여 지금 '얼음 등불'보다 못했다 |
| Cute Bronze Bell | Incg5764 | https://sketchfab.com/3d-models/cute-bronze-bell-9bece9fd423f4704b7460b85fad0634c | r-bell.glb | 지금 '폭풍 종'(번개)보다 뜻이 약했다 |

## 음악

배경 음악과 비트 곡은 모두 ElevenLabs 의 공개 음악 페이지에서 받은 곡이다(목록 public/audio/bgm/LICENSE.md).
ElevenLabs Music 약관(2026-10-09) 무료 칸은 배포할 때 "Created in collaboration with ElevenLabs" 표기를 요구해서 게임 안 크레딧(설정 → 외부 그림 · 음악 크레딧)에 넣었다.

## 고르는 규칙

- 라이선스는 CC0 · CC BY 만 쓴다. 상점에서 돈을 받는 게임이라 비상업(NC) · 구매 전용(Standard/Editorial)은 뺀다.
- 남의 작품 캐릭터 팬아트(포켓몬 · 유희왕 · Cuphead · 소닉 등)는 라이선스와 상관없이 뺀다.
- 받은 모델은 그대로 넣지 않고 우리 그림체로 다시 렌더한다(그림결이 작가마다 달라 화면이 섞인다).
