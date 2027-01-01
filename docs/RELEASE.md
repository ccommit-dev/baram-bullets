# 출시 체크리스트 (2026-10-02)

계정이 있어야 하는 일은 **[사람]**, 저장소가 이미 해 둔 일은 **[완료]**로 표시한다. 결제·광고 세부는 [PAYMENTS.md](PAYMENTS.md) · [ADS.md](ADS.md).

## 1. 빌드 종류

| 빌드 | 명령 | 테스트 우회 | 쓰는 곳 |
|---|---|---|---|
| 개발 서버 | `npm run dev` | 열림 (DEV) | 로컬 |
| 공개 웹 | `npm run build:pages` (docs/game, 보통은 `node scripts/build-pages-head.mjs` 가 테스트판과 같이 만든다) | **없음** (2026-12-22부터, 빌드 뒤 `check-release-build` 로 확인) | GitHub Pages `/baram-bullets/game/` |
| QA 웹 (테스트판) | `npm run build:pages:qa` (docs/qa, 같은 스크립트가 만든다) | 열림 (기본 켜짐: 전부 해금 + 재화 무제한, 주소 `?test=0` 이면 끔). 세이브는 공개판과 따로(`baram-bullets-qa/`), 온라인 랭킹 · 채팅 꺼짐 | GitHub Pages `/baram-bullets/qa/` |
| QA 앱 | CI 디버그 APK (`npm run native:sync:qa`) | 없음 (앱 안에서는 QA 빌드도 출시처럼 돈다, 2026-12-21) | 기기 설치 테스트 |
| **출시 앱** | CI `release-aab` 잡 (`npm run native:sync`) | **없음** | 플레이 스토어 |
| **출시 토스** | `npm run build` (`ait build`) | **없음** | 앱인토스 |

- **[완료]** 출시 빌드에는 무료 지급·보석 무제한·7탭 테스트 모드·무료 상점이 번들에 남지 않는다. `node scripts/check-release-build.mjs` 가 매 푸시와 출시 잡에서 확인한다.
- iOS · 안드로이드 앱 안(Capacitor 네이티브)에서는 `VITE_QA_BUILD=true` 로 만든 번들이어도 `QA_BUILD` 가 false 다(`src/progression/storage.ts`). 디버그 APK 와 iOS 도 재화 · 해금 우회와 무료 테스트 구매가 없다. 테스트 우회는 QA 웹과 개발 서버에서만 쓴다.

## 2. 서명 · 버전

1. **[사람]** `bash scripts/make-upload-keystore.sh` — 홈 폴더에 업로드 키스토어를 만들고, GitHub Secrets 네 개(`KEYSTORE_BASE64` · `KEYSTORE_PASSWORD` · `KEY_ALIAS` · `KEY_PASSWORD`)에 넣을 값을 알려 준다. 키스토어와 비밀번호는 별도로 백업한다.
2. **[사람]** 플레이 콘솔 → 앱 무결성 → **플레이 앱 서명** 사용(업로드 키는 위 키스토어).
3. 출시마다 `npm version patch` (또는 minor) — versionCode 는 package.json 버전에서 계산된다(`major*10000 + minor*100 + patch`). 같은 versionCode 는 다시 올릴 수 없다.
4. Secrets 를 넣은 뒤 main 에 푸시하면 Actions → Android Build → `release-aab` 아티팩트에 서명된 AAB 가 생긴다.
5. **플레이에 바로 올리기 (2026-12-17)** — 첫 AAB(100, 0.1.0)는 콘솔에서 손으로 올렸다. 그 뒤로는 Actions → Android Build → **Run workflow** 에서 `play_track`(비공개 테스트 = `alpha`)과 출시 노트를 고르면 서명 AAB 를 그 트랙에 **임시 버전**으로 올린다(`scripts/play-upload.mjs`). 심사로 보내는 것은 콘솔 › 게시 개요에서 사람이 한다. 버전을 올리지 않은 빌드는 versionCode 가 겹쳐 실패한다.
   - **[사람]** 한 번만: Google Cloud 프로젝트에서 *Google Play Android Developer API* 사용 설정 → 서비스 계정 만들기 → JSON 키 받기 → 플레이 콘솔 › 사용자 및 권한 › 그 서비스 계정 이메일 초대(이 앱의 "테스트 트랙에 출시" · "프로덕션에 출시" 권한) → JSON 전체를 GitHub Secret `PLAY_SERVICE_ACCOUNT_JSON` 에 넣는다. Secret 이 없으면 업로드 단계는 건너뛴다.

## 3. 플레이 콘솔 — 앱 콘텐츠

**[사람]** 앱 콘텐츠 답(개인정보처리방침 · 광고 · 접근 권한 · 타깃 연령 · 데이터 보안 · IARC)은 `store/listing.md` 의 "앱 콘텐츠 답변" 표를 따른다. 답을 두 문서에 따로 적어 데이터 수집과 확률형 아이템 답이 서로 달랐다(2026-12-21 점검 5/7-3).
인앱 상품은 `store/toss-in-app-products.json` 과 **같은 ID** 로 등록하고, 소모성 · 영구 구분은 그 파일의 type(코드 isPermanentProduct 에서 나온다)을 따른다. 라이선스 테스터를 등록하면 실제 과금 없이 구매 흐름을 확인할 수 있다.

**확률형 아이템 표시** — 게임산업법(2024-03-22 시행)에 따라 확률 정보를 게임 안과 광고·홈페이지에 표시해야 한다. 게임 안에는 스킬 · 유물 · 캐릭터 뽑기 화면의 "확률 정보"와 rates.html(https://ccommit-dev.github.io/baram-bullets/rates.html)이 있다. 스토어 설명에도 "확률형 아이템 포함 — 확률은 게임 내 확률 정보에서 확인"을 넣는다(store/listing.md 반영).

## 4. 앱인토스 (토스 미니앱)

1. **[사람]** 앱인토스 콘솔에 인앱결제 상품을 등록 — 콘솔은 ID를 코드가 고를 수 없고 내부 ID를 따로 매긴다(2027-01-01 확인). 대신 `store/toss-in-app-products.json`
   의 **상품명(name)을 콘솔 상품명에 토씨 하나 다르지 않게** 입력한다 — 코드(`payments/tossIap.ts` loadSkuMap)가 SDK `getProductItemList()` 가 돌려주는
   상품명으로 콘솔 내부 ID를 되찾는다. 소모성 · 영구 구분은 그 파일의 type. 공급가는 10원 단위로만 입력되니(콘솔이 반올림) `판매가 = floor(공급가×1.1)` 이
   카탈로그 가격을 넘지 않는 선에서 가장 가까운 값을 쓴다. 상품 이미지(1024×1024)는 공용 아이콘을 재사용해도 된다.
2. **[사람]** 광고를 켤 때만: 광고 그룹 ID 발급 → `VITE_TOSS_AD_GROUP_ID=<ID> npm run build`.
3. **[사람]** 토스 샌드박스 앱에서 결제 → 앱 종료 → 재실행(대기 주문 복구) → 설정의 "구매 복원" 순으로 확인. 토스 앱 5.233.0 이상 필요.

## 5. 올리기 직전 (저장소에서)

```bash
node scripts/verify-all.mjs
```

```bash
node scripts/check-release-build.mjs
```

- 로그 마지막 줄이 `ALL SUITES PASS` 인지 확인한다.
- 결제 로직은 `node scripts/verify-payments.mjs` (가짜 토스·플레이) 가 지급 순서 · 복구 · 복원 · 회수를 확인한다 — verify-all 에 포함.
