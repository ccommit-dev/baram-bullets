# 세이브 마이그레이션

업데이트가 옛 저장을 꼬지 않게, 저장을 바꾸는 일은 `src/save/` 한 곳에서만 한다.
부팅 때 저장을 읽는 어떤 코드보다 먼저 `prepareSave`가 저장 판을 지금 판까지 올리고, `node scripts/verify-save-migration.mjs`가 옛 저장 표본으로 그 결과를 확인한다(CI `check.yml` · `verify-all` 노드 묶음).

## 운영 방침 (2026-12-18 사용자 결정)

무료 다운로드, 저장은 기기 로컬, 기기 이전은 플랫폼 백업으로 한다.
수익은 선택형 광고 보상과 외형 · 편의 상품으로 연다. 서버는 두지 않는다.
서버가 없으니 저장 조작은 본인 게임에만 영향이 있다. 대신 업데이트가 옛 저장과 꼬이는 것이 제일 큰 위험이라 아래 다섯 규칙을 둔다.

## 파일

| 파일 | 하는 일 |
|---|---|
| `src/save/keys.ts` | 유저 저장 키 등록부. 백업 내보내기 · 가져오기와 마이그레이션이 이 목록 하나를 본다 |
| `src/save/migrations.ts` | 판 번호(`SAVE_SCHEMA`)와 단계표(`MIGRATIONS`). 단계는 순수 함수 |
| `src/save/runner.ts` | 부팅 때 한 번 도는 실행기 `prepareSave` |
| `src/save/retiredIds.ts` | 은퇴한 ID와 대체 ID |
| `src/save/mirror.ts` | localStorage 를 바로 쓰는 키(칸 성장)의 진짜 사본 쓰기 |
| `scripts/save-fixtures/` | 옛 저장 표본(백업 형식)과 출시 ID 목록 `shipped-ids.json` |

## 다섯 규칙

1. **판 번호.** 저장마다 `dodgebullets:save-meta:<hash>`에 판을 적는다. 판 1은 2026-12-18 origin/main 저장 그대로다. 그 전의 이전(`unitRev` 단위 낮추기, `RETIRED_ALLY_IDS` 환급, 옛 스킬 키)은 각 normalize 가 지금처럼 처리한다.
2. **ID 는 고정.** 동료 · 펫 · 탈것 · 장비 · 유물 · 재능 · 칩 · 스킬 · 상품 · 스킨 ID 는 바꾸지도 다시 쓰지도 않는다. 빼야 하면 `retiredIds.ts`에 적고 단계를 붙인다. 검사가 `shipped-ids.json`과 견줘 매핑 없이 사라진 ID 를 실패로 본다.
3. **없는 값은 기본값.** 각 저장의 normalize 가 빠진 필드를 기본값으로 채운다. 단계는 이미 새 모양인 데이터를 받아도 망가뜨리지 않게 쓴다.
4. **이전 직전 사본.** 실행기는 쓰기 전에 `dodgebullets:save-snapshot:<hash>`에 원래 데이터를 남긴다. 판 번호는 데이터를 다 쓰고 다시 읽어 확인한 뒤 마지막에 올린다. `storageSet`은 토스 Storage 가 시간 초과되면 던지지 않고 localStorage 로 빠지기 때문에, 쓰기 성공은 다시 읽어서만 믿는다. 중간에 앱이 죽거나 쓰기가 빠지면 "이전 중" 표시가 남고, 다음 부팅이 사본으로 되돌린 뒤 다시 하므로 단계가 두 번 적용되지 않는다.
5. **옛 저장 표본.** 판마다 표본을 남기고, 검사가 표본마다 가져오기 · 부팅 이전 · 로더를 거쳐 NaN · 지갑 · 보석 · 결제 기록 · 칸 성장 · ID 를 확인한다.

실행기는 저장소가 믿을 수 없는 값을 주면(토스 Storage 무응답) 그 부팅에는 아무것도 쓰지 않는다. 단계가 던져도 아무것도 쓰지 않고 옛 판으로 연다. 저장이 하나도 없는 새 유저는 이전 없이 지금 판으로 찍는다. 앱보다 새 판의 저장은 건드리지 않는다.

## 단계를 붙이는 순서

1. 새 저장 키를 만들었으면 `keys.ts`의 `SAVE_KEYS`에 넣는다(기기에만 남는 화면 기억이면 `DEVICE_KEY_PREFIXES`). 검사가 src 의 `` `dodgebullets:…${…}` `` 키 틀을 모두 찾아 등록 여부를 본다.
2. ID 를 빼면 `retiredIds.ts`에 `옛 ID: 대체 ID`(대체가 없으면 `null` = 환급)를 적는다.
3. `migrations.ts`의 `MIGRATIONS` 끝에 `{ to: 지금 판 + 1, note, run }`을 붙인다. `editJson`으로 JSON 키 하나씩 고친다. 한 번 출시한 단계는 고치지 않고, 틀렸으면 다음 단계를 붙인다.
4. `node scripts/verify-save-migration.mjs --capture`로 새 판의 표본을 남긴다. 검사는 지금 판 표본이 없으면 실패한다.
5. 출시할 때 `node scripts/verify-save-migration.mjs --update-ids`로 새 ID 를 `shipped-ids.json`에 더한다(지우지는 않는다).

## 기기 이전 · 백업

| 환경 | 지금 | 근거 |
|---|---|---|
| 안드로이드 | 구글 자동 백업이 켜져 있다. 세이브가 있는 Capacitor Preferences 도 대상이다 | `AndroidManifest.xml` `android:allowBackup="true"`, 백업 규칙 파일 없음 |
| 토스 미니앱 | 기기 로컬. 기기를 바꾸면 백업 코드로만 옮긴다 | `@apps-in-toss/native-modules` `Storage` 주석 "모바일 앱의 로컬 저장소" |
| 웹 | 브라우저 localStorage. 백업 코드로만 옮긴다 | `src/game/toss.ts` `storageSet` |

백업 코드(설정의 세이브 백업, `src/game/backup.ts`)는 판 번호를 함께 담는다. 옛 판 백업을 가져오면 다음 부팅의 `prepareSave`가 지금 판까지 바꾼다. 앱보다 새 판 백업은 거절한다.
안드로이드 자동 백업은 앱 데이터가 25MB 를 넘으면 그날 백업을 건너뛴다. 실제 크기는 아직 재 보지 않았다.

## Play 게임즈 저장 (2026-12-21)

안드로이드 앱은 Google Play 게임즈 저장(Saved Games)으로 기기를 바꿔도 이어 한다. 코드는 `src/save/playCloud.ts`, 화면은 `src/ui/PlayCloudPanel.tsx`(세이브 백업 창 안의 칸과 고르기 창), 검사는 `scripts/verify-play-cloud.mjs`다.
플러그인은 `@idleflowgames/capacitor-play-games`(0.4.0, MIT)이다. 이 플러그인이 `@capacitor/core` 8.5.1 이상을 요구해서 Capacitor 네 묶음을 8.5.0 에서 8.5.3 으로 같이 올렸다.

**켜는 조건.** 안드로이드 앱이고 `PLAY_GAMES_PROJECT_ID`(playCloud.ts)가 비어 있지 않을 때만 플러그인을 부른다. 웹과 토스판은 플러그인을 불러오지 않는다. 같은 ID 를 `android/app/src/main/res/values/games-ids.xml`의 `game_services_project_id`와 매니페스트의 `com.google.android.gms.games.APP_ID` 메타데이터에 넣어야 하고, 검사가 셋이 같이 움직이는지 본다.
ID 가 없을 때도 플러그인은 앱 시작 때 Play 게임즈를 초기화한다. 에뮬레이터(Android 16 Play 이미지)에서 ID 없이 띄우면 자동 로그인이 "unresolvable error"로 조용히 실패하고 앱은 그대로 돈다(2026-12-21 확인).

**덮어쓰기 규칙.** Play 게임즈는 마지막에 쓴 쪽이 이긴다. 그래서 새 기기가 빈 저장을 먼저 올리면 클라우드 진행이 사라진다. 이 기기는 클라우드 칸이 자기가 마지막으로 쓰거나 받은 그 판일 때만 올린다.
- 처음 연결한 기기에 클라우드 칸이 있거나, 다른 기기가 그사이 썼거나, 다른 계정으로 로그인했으면 올리지 않고 고르기 창을 띄운다. "클라우드 진행 불러오기" 또는 "이 기기 진행으로 저장" 중 하나를 고를 때까지 올리지 않는다.
- 판을 가리는 값은 칸의 `modifiedAt`이다. 막 쓴 뒤 칸 목록이 늦게 따라오는 경우를 위해 백업 글의 시각과 체크섬을 함께 남겨, 내가 쓴 판인지 한 번 더 가린다.
- 이 연결 기록(`dodgebullets:play-cloud:<hash>`)은 기기에만 남고 백업 글에 들어가지 않는다. 들어가면 다른 기기가 남의 칸을 자기 것으로 여긴다.
- 칸에는 백업 코드와 같은 글을 넣고 `importSave`로 되살린다. 판 번호, 앱보다 새 판 거절, 체크섬, 지갑 미러 처리가 백업 코드와 똑같다.
- 올리는 때는 앱이 뒤로 갈 때(1분에 한 번까지)와 "지금 저장" 단추다. 모든 읽기와 쓰기에 `expectedPlayerId`를 넘긴다.

**AGP 8 맞춤.** 이 플러그인은 AGP 9 의 내장 Kotlin 을 전제로 `kotlin {}` 블록을 쓴다. 이 프로젝트는 AGP 8.13 이라 `android/build.gradle`이 그 모듈에만 Kotlin 플러그인을 건다. 버전은 로컬 알림 플러그인이 원래 쓰던 2.0.21 이다. 루트에 2.4.21 을 걸면 로컬 알림까지 2.4.21 로 바뀌고, 윈도에서 ci-local 임시 폴더(C:)와 node_modules(D:)의 드라이브가 달라 증분 캐시를 닫지 못해 빌드가 깨졌다. AGP 9 로 올리면 이 줄을 지운다.

**콘솔 설정 (2026-12-21 완료 · 게시함).** 플레이 콘솔 소유 계정으로만 할 수 있다.
- Play 게임즈 서비스 프로젝트 ID(앱 ID)는 `1041926729595`다. Cloud 프로젝트 `meadow-knight-idle`(Meadow Knight Idle)에 연결돼 있고, 위 세 곳에 이 ID 가 들어 있다.
- 사용자 인증 정보(Android, 패키지 `com.ccommit.barambullets`)는 셋이다. **앱 서명 키** SHA-1 `53:CB:45:…:EC:7E`(불법 복제 방지 켬, 기본), **업로드 키** `68:CB:2C:…:3F:BF`, **디버그 키** `A4:EA:1C:…:69:F7`(이 PC 의 `~/.android/debug.keystore`)다. 뒤의 둘은 Play 밖에서 설치하는 빌드라 불법 복제 방지를 껐다. SHA-1 이 틀리면 로그인이 조용히 실패한다. 다른 PC 의 디버그 키는 따로 넣어야 한다.
- 앱 서명 화면의 양자 내성 키(베타) SHA-1 은 넣지 않았다. Play 가 그 키로 서명하기 시작하면 사용자 인증 정보를 하나 더 만든다.
- 속성에서 저장된 게임을 켰다. 게시한 뒤에는 끌 수 없다.
- 테스터는 콘솔 소유 계정과 출시 트랙 alpha 다.
- 2026-12-21 Play 게임즈 구성을 게시했다. 표시 이름 · 게임 아이콘(512×512) · 그래픽 이미지(1024×500)는 스토어 것(`store/icon-512.png`, `store/feature-graphic.png`)과 같다.
- 같은 날 Cloud OAuth 앱을 프로덕션(외부)으로 옮겼다. 그러려면 브랜딩에 홈페이지 · 개인정보처리방침 링크와 승인된 도메인 `ccommit-dev.github.io`가 있어야 했다. 로고는 넣지 않았다. 로고를 넣거나 민감한 범위를 쓰면 Google 인증 심사를 받아야 한다.
- 데이터 보안 양식을 "수집함"으로 바꿔 검토에 보냈다. 수집 항목은 사용자 ID(앱 기능 · 계정 관리), 앱 상호작용과 진단(애널리틱스), 기타 작업(저장 진행, 앱 기능)이다. 모두 사용자가 고를 수 있고, 공유하지 않으며, 전송 중 암호화된다. 로그인은 앱 밖(Play 게임즈)에서 만든 계정으로만 한다.

## 2026-12-18 같이 고친 것

- 칸 성장(`khan-growth`)은 localStorage 만 썼다. 그래서 백업 목록에 없었고, 네이티브에서는 OS 가 지울 수 있는 곳에만 남았다. 지금은 진짜 사본을 storageSet 쪽에도 쓴다. 화면이 localStorage 에 먼저 쓰고 진짜 사본은 뒤따라 비동기로 쓰므로, 부팅과 백업 내보내기는 localStorage 를 먼저 믿고 비었을 때만 진짜 사본에서 되살린다.
- 백업 목록에 지금 지갑 미러 `coins:u3`가 없었다. 그래서 예전 백업을 다른 기기에 가져오면 그 기기에 남은 `u3`가 지갑의 하한이 되어 지갑이 부풀었다(검사에서 9억으로 재현). 가져올 때 백업에 없는 `u3`는 0으로 둔다.
