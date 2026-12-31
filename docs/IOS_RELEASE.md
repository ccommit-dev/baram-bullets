# iOS 출시 준비

2026-12-21 기준으로 코드와 CI는 iOS 출시를 받을 준비가 됐다.
남은 일은 Apple 계정을 만드는 것과 App Store Connect 등록이다.
둘 다 계정 주인(사용자)만 할 수 있다.

## 저장소에서 끝낸 것

- 결제: `src/payments/environment.ts`가 iOS를 `ios` 환경으로 따로 잡는다. 같은 플러그인(`@capgo/native-purchases`)이 StoreKit 2로 결제한다.
- 구매 마무리: iOS는 소모성과 영구 상품 모두 `acknowledgePurchase`(StoreKit의 `transaction.finish()`) 하나로 끝낸다. 지급 기록은 `ios:<transactionId>`다. 자세한 이유는 `src/payments/playBilling.ts` 머리 주석에 있다.
- 검사: `node scripts/verify-payments.mjs`에 iOS 항목 10개가 있다(지급 뒤 마무리, 저장 실패 시 보류, 재설치 복원, 환불 회수, 실행 때 알림 지급).
- 프로젝트 설정:
  - 표시 이름은 초원기사키우기, 버전은 0.1.1이다.
  - iPhone 전용(`TARGETED_DEVICE_FAMILY = 1`), `arm64`로 설정했다.
  - 수출 규정 항목 `ITSAppUsesNonExemptEncryption = false`와 개인정보 매니페스트 `ios/App/App/PrivacyInfo.xcprivacy`를 넣었다.
- 플러그인 목록: `ios/App/CapApp-SPM/Package.swift`에 결제와 화면 방향 플러그인이 빠져 있어서 다시 만들었다. Windows에서 `cap update ios`를 돌리면 경로가 망가질 수 있으니 커밋 전에 `../../../node_modules` 경로인지 본다.
- 아이콘과 스플래시: 말 탄 초원전사(`assets/icon.png`)로 바꿨다. 스플래시는 진남색 바탕(`#0b1220`) 가운데에 아이콘을 둔다.
- CI: `.github/workflows/ios.yml`. 푸시마다 macOS 러너(`xcode-27` 이미지, Xcode 27 + iOS 27 SDK)에서 서명 없이 컴파일을 검사한다. 수동 실행에서 `testflight`를 켜면 서명해서 TestFlight에 올린다.
- 개인정보처리방침(`docs/privacy.html`)에 Apple App Store와 iOS 앱을 넣었다.
- 스토어 등록 글: `store/app-store-listing.md`(이름, 부제, 설명, 키워드, 연령 등급 답, 개인정보 라벨, 심사 메모). 스크린샷은 `store/screenshots-ios/`(6.9인치 1320×2868).
- 앱 내 구입 등록: `scripts/asc-iap.mjs`가 `store/app-store-in-app-products.json`대로 16개를 만든다(현지화 ko와 en-US, 가격, 판매 국가, 심사 스크린샷). Actions에서 `register_iap`를 켜고 돌린다. 가짜 서버로 두 번 돌려 15개 생성, 두 번째는 0건 추가를 확인했다.
- 다른 플랫폼 이름: iOS 화면에 Google Play, 안드로이드가 나오면 반려 사유(지침 2.3.10)라 환불 안내와 결제 불가 문구에서 뺐다.

## 사용자가 할 일

순서대로 한다. 1번이 가장 오래 걸린다.

1. Apple Developer Program에 가입한다(연 99달러). 조직(씨커밋)으로 하면 D-U-N-S 번호가 필요하고 확인에 며칠 걸린다.
2. App Store Connect에서 유료 앱 계약, 은행 계좌, 세금 양식을 끝낸다. 이게 없으면 인앱 결제가 안 된다.
3. App Store Small Business Program(수수료 15%)을 신청한다.
4. App Store Connect에서 앱을 만든다. 번들 ID는 `com.ccommit.barambullets`다.
5. 사용자 및 액세스 › 통합에서 **관리자** 역할 API 키를 만든다. 인증서와 프로필을 CI가 알아서 만들려면 관리자 역할이어야 한다.
6. GitHub 저장소 Secrets에 네 개를 넣는다: `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8_BASE64`(`.p8` 파일을 base64 한 값), `APPLE_TEAM_ID`.
   저장소 Settings › Secrets and variables › Actions › New repository secret 에서 하나씩 만든다. `ASC_KEY_ID`는 키 화면의 키 ID, `ASC_ISSUER_ID`는 같은 화면 위쪽의 Issuer ID, `APPLE_TEAM_ID`는 developer.apple.com 멤버십 화면의 팀 ID(10자리)다.
   `.p8`은 한 번만 내려받을 수 있으니 안드로이드 업로드 키와 같은 곳에 백업한다. `ASC_KEY_P8_BASE64` 값은 CMD에서 아래 한 줄로 클립보드에 복사한 뒤 붙여 넣는다(경로는 내려받은 파일로 바꾼다).

   ```
   powershell -NoProfile -Command "[Convert]::ToBase64String([IO.File]::ReadAllBytes('%USERPROFILE%\Downloads\AuthKey_키ID.p8'))" | clip
   ```

7. Actions › iOS Build › Run workflow에서 `register_iap`를 켜고 돌려 앱 내 구입 16개를 만든다.
8. 같은 화면에서 `testflight`를 켜고 돌린다. 처리가 끝나면 TestFlight에서 Sandbox 테스터로 결제를 확인하고, 심사 스크린샷 `store/screenshots-ios/iap-review.png`는 2026-12-31에 미리 넣어 두어 7번에서 같이 올라간다. TestFlight 상점 화면이 많이 다르면 바꿔 넣고 App Store Connect에서 그 캡처를 지운 뒤 `register_iap`를 한 번 더 돌린다.
9. `store/app-store-listing.md`대로 앱 정보, 연령 등급, 개인정보 라벨을 채우고 첫 앱 내 구입을 골라 앱과 같이 심사에 낸다.

## App Store 인앱 상품

상품 ID는 플레이와 같다(밑줄). 앱이 같은 ID로 가격을 묻는다.
광고 제거(`remove_ads`)를 포함한 16개다. 처음(2026-12-21)에는 iOS 상점이 광고 제거를 숨겨서 뺐지만, 2026-12-31부터 사냥터 왼쪽 아래 단추와 상점 바로가기 띠가 플랫폼과 상관없이 이 상품을 사게 해서 넣었다. iOS엔 광고가 없으니 이 상품은 광고 보상 자리를 광고 없이 여는 혜택이고, App Store 글도 그렇게 썼다. 토스는 여전히 뺀다. 플레이에도 없는 `pack_wall`, `pack_rebirth`, `season_pass`는 게임에서 꺼져 있다.
목록은 `node scripts/export-store-products.mjs`가 카탈로그에서 만들고, `verify-payments`가 어긋나면 실패한다.

| 유형 | 상품 ID | 가격(원) |
|---|---|---|
| 비소모성 | char_obsidian | 5,900 |
| 비소모성 | char_dawn | 5,900 |
| 비소모성 | char_ember | 5,900 |
| 비소모성 | char_frost | 5,900 |
| 비소모성 | gate_fund | 9,900 |
| 비소모성 | dodge_x3 | 2,900 |
| 비소모성 | remove_ads | 4,900 |
| 소모성 | gems_80 | 1,500 |
| 소모성 | gems_450 | 7,500 |
| 소모성 | gems_1200 | 15,000 |
| 소모성 | adventurer_starter | 3,900 |
| 소모성 | adventurer_mid | 12,000 |
| 소모성 | adventurer_advanced | 29,000 |
| 소모성 | daily_deal | 1,000 |
| 소모성 | weekend_pack | 5,000 |
| 소모성 | patron_30d | 5,500 |

비소모성과 소모성 구분은 `src/payments/store.ts`의 `PERMANENT_PRODUCT_IDS`와 같다.
이 구분이 틀리면 재설치 복원이 어긋난다.
App Store 가격은 정해진 가격점에서만 고를 수 있다. 등록 스크립트는 같은 원화 가격점을 고르고, 없으면 가장 가까운 값을 고른 뒤 경고를 남긴다.
상품마다 심사용 스크린샷 한 장이 필요하다.
첫 상품들은 앱 버전 심사와 함께 제출한다.

## 남은 위험

- `patron_30d`는 30일짜리 혜택이라, 심사에서 기간제 구독(Non-Renewing Subscription)으로 등록하라고 할 수 있다. 그렇게 바꾸면 그 거래는 재설치 뒤에도 `getPurchases`에 남아서 후원 30일을 다시 받는다. 바꿀 때는 복구 코드도 같이 고친다.
- 결제는 됐는데 지급 전에 앱이 죽은 소모성은 플러그인이 다음 실행 때 스스로 끝내고 `transactionUpdated`로 알린다. 그 알림은 앱의 정산이 리스너를 건 뒤에 와야 받는다. 먼저 오면 그 한 건을 놓친다. 플레이처럼 끝내기를 미루려면 플러그인을 고쳐야 한다.
- 실제 기기와 TestFlight 결제는 아직 확인하지 못했다. Windows에서는 iOS 빌드를 돌릴 수 없고, 컴파일 검사는 CI에서만 돈다.
- 게임제작업 등록 같은 법적 의무는 안드로이드와 같다.
