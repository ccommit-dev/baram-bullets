# 결제 연동 — 토스 · 안드로이드 · 웹 (2026-10-02, 서버 없는 최소안)

세 환경이 **같은 상품 목록 · 같은 지급 규칙 · 같은 중복 방지**를 쓰고, 결제 연결만 환경마다 다르다. 환경은 부팅 때 한 번 정한다(`payments/environment`).

| 환경 | 결제 | 지급 전에 죽은 구매 복구 | 재설치 복원 · 환불 회수 | 가격 | 광고 |
|---|---|---|---|---|---|
| 토스 미니앱 | 토스 인앱결제 `IAP.createOneTimePurchaseOrder` | `getPendingOrders` → 지급 → `completeProductGrant` | `getCompletedOrRefundedOrders` (페이지 끝까지) | `getProductItemList` | 토스 AdMob (`VITE_TOSS_AD_GROUP_ID`) |
| 안드로이드 | Play Billing `@capgo/native-purchases` | 소유 구매 조회 → 지급 → 소비·승인 | 소유 구매 조회 (환불되면 목록에서 사라짐) | `getProducts` | 없음 (AdMob 미설치) |
| 웹 | 판매 없음 — 출시 빌드에서 유료 상품 숨김 | — | — | — | 없음 |

## 지급 순서 — 돈은 나갔는데 상품이 없는 일을 막는다

- **저장이 확인된 뒤에만 스토어에 "완료"를 알린다.** `grantDurably` 가 지급하고 저장을 다시 읽어 지급 기록이 있는지 본다.
  - 토스: `processProductGrant` 가 그 결과를 돌려준다. false 면 주문이 대기로 남고 다음 실행의 복구가 다시 지급한다.
  - 플레이: `autoAcknowledgePurchases:false · isConsumable:false` 로 사고, 저장 확인 뒤 소모성은 `consumePurchase`(승인 포함), 영구 상품은 `acknowledgePurchase`. **3일 안에 승인하지 않으면 구글이 자동 환불**한다 — 그 전에 복구가 다시 한다.
  - 토스 Storage 쓰기가 타임아웃으로 localStorage 에 떨어지면 다음 읽기는 토스 Storage 를 본다. 그래서 읽어서 확인하고, 없으면 완료로 알리지 않는다.
- **같은 구매는 한 번만.** 지급 기록 키는 `purchase:<상품>:<주문 번호>` — 토스는 orderId, 플레이는 transactionId(GPA.…). 실시간 결제와 복구가 같은 값을 쓴다.
- **진행도 갱신은 한 줄로**(`updateCharacterProgress` 큐) — 부팅 복구와 실시간 결제가 겹쳐도 서로 지우지 않는다.
- **대기 중 결제**(플레이 purchaseState ≠ 1, 토스 PAYMENT_PENDING)는 지급하지 않는다. 화면은 "결제 확인 중 — 다시 열면 지급".

## 부팅 정산 (`payments/reconcile`) — 부팅을 막지 않고 뒤에서

1. 가격 — 스토어 목록의 가격을 표시하고(`priceLabel`), **목록에 없는 상품은 팔지 않는다**(`productOnSale`). 목록을 못 받으면 카탈로그 ₩ 를 자리값으로.
2. 복구 — 지급 전에 죽은 구매.
3. 복원 — **영구 상품만**: 광고 제거 · 캐릭터 4종. 소모성은 복원하지 않는다(재설치마다 보석이 생기면 안 된다).
4. 회수 — 환불된 영구 상품: 광고 제거 해제, 캐릭터 제거(쓰던 중이면 기본 캐릭터로). 회수한 주문(`revoked:`)은 다시 지급하지 않는다.
   - 조회가 실패 · 타임아웃 · 구버전(undefined) · 페이지 일부 실패면 **아무것도 회수하지 않는다**. QA 지급(`qa-…`)은 건드리지 않는다.
   - 플레이는 환불을 직접 알려 주지 않는다 — 성공한 소유 목록에서 사라진 영구 상품을 환불로 본다.

5. 복귀 정산 — 앱이 다시 앞으로 오면 30초에 한 번 같은 정산을 돈다(결제 시트가 떠 있는 동안은 쉰다). 플레이의 **대기 중 결제가 승인되면 다음 실행까지 기다리지 않고** 지급된다. 설정의 **"구매 복원"**(토스·안드로이드에서만 보임)도 같은 정산이다.
6. **토스 소모성 환불** — 지급할 때 그 주문이 실제로 준 보석(첫 구매 2배·순간 보너스 포함)을 장부(`ledger:<상품>:<주문>:<보석>`)에 남기고, 토스 내역이 REFUNDED 면 그만큼만 거둔다(0 아래로 내리지 않음). 장부가 없는 옛 지급은 건드리지 않는다. 보석 외 구성품(골드·재료·조각)은 거두지 않는다.

**최소안의 한계** (서버가 생기면 풀린다): **플레이** 소모성 환불은 기기에서 알 수 없다(소비된 구매는 목록에서 사라지고 환불 신호가 없다 — Voided Purchases API 는 서버 전용). 영수증은 스토어 SDK 결과를 믿는다 — 플레이는 `VITE_IAP_VERIFY_URL` 을 넣은 빌드부터 서버 검증을 한다(아래 "플레이 구매 서버 검증"), 토스는 서버 검증 없음. 저장은 기기 로컬이라 재설치하면 소모성 재화는 사라진다 — 세이브 백업이 유일한 이전 수단. 진행도 저장(Capacitor Preferences)에는 타임아웃이 없다 — 네이티브 저장소가 멈추면 그 세션의 저장이 줄을 선 채 기다린다(로컬 저장소라 드묾).

**버그 리뷰 반영 (2026-10-02)**: ① 토스 Storage 가 응답하지 않으면 읽은 값을 "믿을 수 없음"으로 표시하고, 그 값으로 덮어쓰지 않는다(빈 진행도를 새 유저로 착각해 저장하던 경로) · 지급 확인도 믿을 수 있는 읽기로만. ② 플레이 플러그인은 transactionId 에 **구매 토큰**을 넣는다(주문 번호가 아님) — 지급 기록은 `play:<토큰>`, 회수도 그 접두로 찾는다(예전 GPA 패턴은 영원히 안 맞았다). ③ 결제로 받은 스킬 코어는 진행도의 `pendingSkillCores` 에 쌓고 사냥터가 준비되면 옮긴다(사냥터 첫 로드와 경합해 사라질 수 있었다). ④ 결제된 트리거 팩 재주문은 지급한다(1회 규칙은 판매 화면 규칙, QA 지급만 막음). ⑤ 플레이 대기 결제는 플러그인이 거부로 돌려줘 "취소"로 보였다 → "결제 확인 중".

## 플레이 구매 서버 검증 (2026-12-21, 선택)

안드로이드 앱은 지급하기 전에 구매 토큰을 Worker 의 `POST /iap/verify` 에 물을 수 있다. Worker 는 구글 Android Publisher API(`purchases.products.get`, 패키지 `com.ccommit.barambullets`)에 그 토큰이 실제로 있는지 확인한다. 루팅 기기에서 결제 결과를 꾸며 내도 구글 서버에 없는 토큰이면 지급하지 않는다.

켜고 끄는 스위치는 클라이언트 빌드 변수 `VITE_IAP_VERIFY_URL` 하나다. 비어 있으면 검증하지 않고 예전과 똑같이 플러그인 결과를 믿는다. iOS 는 주소가 있어도 묻지 않는다(Worker 는 구글 플레이만 안다).

| Worker 답 | 앱이 하는 일 |
|---|---|
| `200 valid` | 지급하고 저장을 확인한 뒤 소비 또는 승인한다(지금과 같다) |
| `200 invalid` (또는 `400`) | 지급하지 않고 승인도 하지 않는다. 화면은 "취소". 승인하지 않은 구매는 3일 뒤 구글이 환불한다 |
| `503 unavailable`, 네트워크 오류, 8초 시간 초과 | 지급하지 않고 승인하지 않은 채 둔다. 화면은 "결제 확인 중" |

Worker 판정 기준(`server/src/iap.js`): 구글이 `400 · 404 · 410` 이면 invalid, 취소된 구매(`purchaseState` 1)와 이미 소비된 토큰(`consumptionState` 1, 재사용)도 invalid 다. 구글이 `401 · 403` 이면 우리 쪽 권한 문제라 사용자를 거절하지 않고 unavailable 로 답한다. 새 서비스 계정은 권한이 퍼질 때까지 몇 시간 403 을 받는다. 대기 중 결제(`purchaseState` 2), 구글 5xx, 시크릿이 없을 때(`503 "not configured"`)도 unavailable 이다. 라이선스 테스트 구매는 valid 로 친다. Worker 는 토큰, 키, 구글 오류 본문을 기록하지도 돌려주지도 않는다.

**다시 묻는 창은 3일이다.** unavailable 로 미룬 구매는 다음 부팅 정산과 앱이 앞으로 올 때마다 도는 복귀 정산(30초에 한 번)이 다시 묻는다. 3일 안에 valid 를 받으면 지급하고 승인한다. Worker 나 구글 권한이 3일 넘게 막혀 있으면 그동안의 구매는 승인되지 못하고 구글이 자동 환불한다. 사용자는 돈을 돌려받고 상품은 받지 못한다. 이미 지급 기록이 있는 구매(영구 상품 복원 등)는 다시 묻지 않는다. invalid 로 판정된 토큰은 그 실행 동안 기억해 다시 묻지 않는다.

남는 한계: 영구 상품(광고 제거 등)의 진짜 토큰을 다른 기기로 옮겨 쓰는 경우는 막지 못한다. Worker 는 어느 기기가 그 토큰을 썼는지 저장하지 않는다. 소모성 토큰의 재사용은 소비 상태로 막힌다.

### 켜는 순서 (사람이 한다)

순서를 지켜야 한다. 앱 빌드에 주소가 먼저 들어가고 Worker 가 503 을 내면 모든 판매가 "결제 확인 중"에 머물다 3일 뒤 환불된다.

1. **이 변경을 main 에 머지한다.** Cloudflare 시크릿이 있으면 `.github/workflows/server.yml` 이 Worker 를 바로 배포한다. 시크릿 `GOOGLE_PLAY_SA_JSON` 이 없는 동안 `/iap/verify` 는 503 만 내고, 주소가 든 앱 빌드가 없으니 판매에는 영향이 없다.
2. **Google Cloud 서비스 계정을 만든다.** [Google Cloud 콘솔](https://console.cloud.google.com/)에서 프로젝트를 고르거나 만든다. API 및 서비스 › 라이브러리에서 **Google Play Android Developer API** 를 사용 설정한다. IAM 및 관리자 › 서비스 계정 › 서비스 계정 만들기로 계정을 만든다(Cloud IAM 역할은 주지 않아도 된다). 그 계정의 키 탭 › 키 추가 › 새 키 만들기 › JSON 으로 키 파일을 받는다. 키 파일은 저장소에 넣지 않는다. 이미 있는 업로드용 계정(`PLAY_SERVICE_ACCOUNT_JSON`)을 써도 동작은 하지만, 인터넷에 열린 Worker 에 두는 키라 보기 권한만 가진 계정을 따로 만드는 편이 낫다.
3. **Play Console 에서 권한을 준다.** Play Console › 사용자 및 권한 › 새 사용자 초대에 서비스 계정 이메일(`…@….iam.gserviceaccount.com`)을 넣는다. 앱 권한에 초원기사키우기를 추가하고 **재무 데이터, 주문, 취소 설문조사 응답 보기**를 켠다. 이 검증에 필요한 것은 이 권한 하나다. **주문 및 구독 관리**는 나중에 서버에서 승인·환불까지 할 때만 필요하다. 권한이 퍼지기까지 최대 하루가 걸릴 수 있고, 그동안 Worker 는 `503 permission` 으로 답한다.
4. **Worker 에 시크릿을 넣는다.** 받은 JSON 키는 여러 줄이라 대화식 프롬프트에 붙여 넣으면 첫 줄만 들어간다. 파일을 파이프로 넘긴다. `server` 폴더에서 `Get-Content <키 파일 경로>.json -Raw | npx wrangler secret put GOOGLE_PLAY_SA_JSON`. 시크릿은 다음 배포를 기다리지 않고 바로 적용된다.
5. **Worker 를 확인한다.** 가짜 토큰으로 물었을 때 `{"status":"invalid","reason":"unknown token"}` 이 오면 인증과 권한이 통한 것이다. `503` 과 `"not configured"` 면 시크릿이 없거나 JSON 으로 읽히지 않는 것이다(4단계를 다시). `"permission"` 이나 `"auth"` 면 3단계 권한이 아직 퍼지지 않았거나 키가 틀린 것이다. 하루가 지나도 `"permission"` 이면 앱 권한에 **주문 및 구독 관리**도 켜 본다.

   ```powershell
   Invoke-RestMethod -Method Post -Uri "https://<워커 주소>.workers.dev/iap/verify" -ContentType "text/plain" -Body '{"productId":"remove_ads","purchaseToken":"fake-token-for-check"}'
   ```

   503 은 PowerShell 이 오류로 보여 주고, 그 안에 Worker 의 `reason` 이 찍힌다.
6. **앱 빌드에 주소를 넣는다.** GitHub 저장소 Settings › Secrets and variables › Actions › **Variables** 에 `IAP_VERIFY_URL` = `https://<워커 주소>.workers.dev/iap/verify` 를 만든다. `android.yml` 의 출시 잡(release-aab)이 이 값을 `VITE_IAP_VERIFY_URL` 로 넘긴다. 로컬에서 출시 번들을 만들 때는 저장소 루트의 `.env.production.local`(gitignore 됨)에 `VITE_IAP_VERIFY_URL=…` 한 줄을 둔다. 새 versionCode 로 빌드해 내부 테스트 트랙에서 라이선스 테스터로 한 건 사 보고, 지급되고 승인되는지 확인한 뒤 프로덕션에 올린다.
7. **끄려면** 변수를 지우고 새 빌드를 낸다. 이미 깔린 빌드는 주소를 품고 있으니, 검증을 켠 빌드가 나간 뒤에는 Worker 와 서비스 계정 권한을 유지해야 한다.

개인정보: 구매 토큰과 상품 ID 가 우리 Worker 로 간다. 플레이 데이터 보안 양식에는 "구매 내역(앱 기능)"이 이미 있다. 출시 전에 개인정보 처리방침에 결제 확인용으로 구매 정보를 서버에 보낸다는 문장이 있는지 확인한다.

## 상품 등록 — 플레이 콘솔 · 앱인토스 콘솔 · `PLAY_PRODUCT_IDS` 세 곳이 같은 ID

`scripts/verify-payments.mjs` 가 카탈로그와 `PLAY_PRODUCT_IDS` 가 양방향으로 같은지 확인한다. 콘솔 쪽은 사람이 맞춘다.

| 상품 ID | 이름 | 카탈로그 가격 | 유형 |
|---|---|---|---|
| gems-80 / gems-450 / gems-1200 | 붉은 보석 | ₩1,500 / ₩7,500 / ₩15,000 | 소모성 |
| daily-deal / weekend-pack | 오늘의 보급(하루 1회) / 주말 보급 상자(토·일 주 1회) | ₩1,000 / ₩5,000 | 소모성 — 한도는 앱이 `deal:` 키로 관리, 결제된 주문은 늘 지급 |
| adventurer-starter | 입문 모험가 세트 | ₩3,900 | 소모성 (1회 배지는 앱이 관리) — 중급·고급 세트는 2026-10-08 뺐다 |
| pack-wall / pack-rebirth | 순간 제안 패키지 | ₩5,900 / ₩12,000 | 소모성 (상품당 1회는 앱이 관리) — 개척 축하 세트는 뺐다 |
| patron-30d | 원정 후원 계약 30일 | ₩5,500 | 소모성 (30일 연장) |
| season-pass | 시즌 패스 | ₩7,900 | **소모성** — 시즌마다 다시 산다 |
| remove-ads | 광고 제거 | ₩4,900 | **비소모성 (영구)** |
| dodge-x3 | 성문 방어 ×3 배속 | ₩2,900 | **비소모성 (영구)** — dodgeSpeed3, 환불 시 회수 (2026-10-12) |
| gate-fund | 성문 원정 기금 (스테이지 1~4 · 별 6/12 · 1~5장 대장 달성마다 보석, 합계 300) | ₩9,900 | **비소모성 (영구)** — 환불 시 남은 단계만 회수 |
| char-obsidian / char-dawn / char-ember / char-frost | 캐릭터 · 코스튬 | ₩5,900 | **비소모성 (영구)** |

**2026-10-08 간결화** (브런치 "모바일 게임 BM/과금 기획 가이드" 송사리 모델: 하루 1천원 · 주말 5천원 · 월 패스 + 광고): 18 → 16 SKU. 콘솔에서 `adventurer-mid`, `adventurer-advanced`, `pack-pioneer`, `gate-supply` 를 비활성화하고 `daily-deal`(₩1,000), `weekend-pack`(₩5,000) 을 등록한다. 패키지 탭은 5묶음(매일·주말 / 보석 / 패스·영구 / 1회 한정 / 캐릭터·코스튬)으로 보인다.

**2026-12-18 되살림**: 재화 탭 현금 결제 칸에 `adventurer-mid`(₩12,000) · `adventurer-advanced`(₩29,000)를 다시 판다. 12-14 에 만든 새 플레이 앱(`com.ccommit.barambullets`)에는 12-18 현재 `remove_ads` 하나만 등록돼 있어, 이 둘을 포함한 18개를 `store/play-in-app-products.csv` 로 새로 만들어야 한다(사용자 승인 대기). 앱인토스 콘솔도 같은 SKU 로 등록해야 화면에 보인다 — 스토어 목록에 없으면 `productOnSale` 이 숨긴다.

화면 가격은 콘솔 가격을 따라간다. 카탈로그 ₩ 는 목록을 받기 전의 자리값이니, 콘솔 가격을 바꾸면 카탈로그도 맞춰 두면 깔끔하다.

## dodge-x3 등록 절차 (2026-10-12) — 코드는 끝났고 콘솔만 남았다

| 항목 | 값 |
|---|---|
| 상품 ID / SKU | `dodge-x3` (플레이 콘솔·앱인토스 콘솔 동일, 코드 `PLAY_PRODUCT_IDS`·`STORE_PRODUCTS` 등록 완료) |
| 유형 | **비소모성(영구)** — 플레이: 관리형 상품 · 앱인토스: 일회성(영구) |
| 이름 | 성문 방어 ×3 배속 |
| 설명 | 성문 방어 전투 속도 ×3 — 한 판이 1/3 시간. 밸런스·보상은 그대로 |
| 가격 | ₩2,900 (카탈로그 자리값, 콘솔 가격이 화면에 그대로 뜬다) |
| 지급 | `CharacterProgress.dodgeSpeed3 = true` → 성문 방어 배속 버튼 ×1→×2→×3. 환불 시 `revokePurchase` 가 false 로 되돌린다 |

1. **플레이 콘솔** › 수익 창출 › 인앱 상품 › **가져오기** → `store/play-in-app-products.csv` 업로드(17종 전부, `dodge-x3` 포함 · 관리형 상품 · ko_KR 이름/설명 · 가격 마이크로 단위). 손으로 만들 땐 ID `dodge-x3`, 이름·설명·가격 위 표, 상태 **활성**. 라이선스 테스터 계정으로 내부 테스트 트랙에서 구매 → 앱 성문 방어 배속 버튼 ×3 확인.
2. **앱인토스 콘솔** › 인앱결제 › 상품 등록 → `store/toss-in-app-products.json` 의 값을 옮겨 적는다(SKU `dodge-x3`, 일회성(영구), ₩2,900). 토스는 가져오기가 없다. 토스 앱에서 `getProductItemList` 에 떠야 상점에 보인다(콘솔에 없는 상품은 숨김).
   - 두 파일은 `node scripts/export-store-products.mjs` 가 카탈로그·`PLAY_PRODUCT_IDS` 에서 만들고, `verify-payments` 가 `--check` 로 카탈로그와 어긋나지 않았는지 본다 — 상품을 바꾸면 다시 내보내 커밋한다.
3. 등록 뒤 `node scripts/verify-payments.mjs` 는 코드 쪽 정합만 본다 — 실제 구매는 사람이 1건 해 보고 `claimedRewards` 에 `purchase:dodge-x3:<orderId>` 가 남는지 확인.

## 출시 빌드와 QA 빌드

- **QA 빌드** = `npm run dev` · CI 디버그 APK(`native:sync:qa`) · GitHub Pages 테스트판(`build:pages:qa`, `/baram-bullets/qa/`). 공개판 `/baram-bullets/game/` 은 2026-12-22부터 출시 빌드처럼 우회가 없다. 테스트 모드 · 무료 테스트 구매 · 보석 무제한이 열린다.
- **출시 빌드** = 플레이 AAB(CI release 잡) · `ait build`. `VITE_QA_BUILD` 가 없어 우회가 번들에서 빠진다. `scripts/check-release-build.mjs` 가 매 푸시(check.yml)와 출시 잡에서 확인한다.
- 실결제 검증은 **플레이 내부 테스트 트랙 + 라이선스 테스터**, **토스 샌드박스 앱**에서만 된다. 로직은 `node scripts/verify-payments.mjs` 가 가짜 스토어로 확인한다(복구 1회 · 재실행 0회 · 저장 뒤 소비 · 환불 회수 · 실패 시 회수 없음 · 페이지네이션).

## 사람이 해야 하는 것 (계정이 필요)

1. **플레이 콘솔**: 위 ID 로 인앱 상품 등록 · 라이선스 테스터 계정 · 내부 테스트 트랙. 데이터 보안 양식에 "구매 내역(앱 기능)" 기재.
2. **앱인토스 콘솔**: 같은 ID 로 인앱결제 상품 등록 · (광고를 켤 때) 광고 그룹 ID 발급 → `VITE_TOSS_AD_GROUP_ID`. 토스 앱 5.233.0 이상에서 동작.
3. **출시 서명**: 업로드 키스토어를 만들고 GitHub Secrets `KEYSTORE_BASE64 · KEYSTORE_PASSWORD · KEY_ALIAS · KEY_PASSWORD` 등록 → CI release 잡이 AAB 를 만든다. 플레이 앱 서명 등록. 출시마다 `npm version patch`(versionCode 는 package.json 버전에서 계산).
4. **안드로이드 광고**를 켤 때: `@capacitor-community/admob` 설치 · 매니페스트에 `com.google.android.gms.ads.APPLICATION_ID`(**없으면 실행 직후 종료**) · 실제 광고 단위 ID · 개인정보 처리방침과 데이터 보안 양식에 광고 ID 수집 기재.
5. **크래시 리포팅**: Firebase Crashlytics 나 Sentry 프로젝트가 필요하다. 붙이면 개인정보 처리방침을 함께 고친다.

## 확률형 고지

동료 소환은 확률형이므로 스토어 등록 시 확률형 아이템 고지 항목을 체크한다. 앱 내 "확률 정보" 화면(동료별 %·천장·보장)이 근거다.

## 순간 제안 (결제 타이밍, 2026-09-04)

상품은 그대로 두고 "사고 싶은 순간"에 카드를 띄운다. 창이 닫히면 상점 패키지 탭에 정가 구성으로 남는다. 창 안 구매는 보너스 보석이 붙는다(가격은 스토어 고정이라 구성으로만 차이). 정의는 `src/economy/momentOffers.ts`.

| 순간 | 상품 | 창 | 보너스 |
|---|---|---|---|
| 첫 보스 실패 | (무료) 다음 도전 +10초, 세션 1회 | 즉시 | — |
| 두 번째 보스 실패(벽 아님) | 초급 모험가 세트 ₩3,900 | 15분 | 보석 +20 |
| 지역 벽 최초 도달 | 벽 돌파 세트 ₩5,900 | 15분 | +30 |
| 환생 직후 | 환생 세트 ₩12,000 | 30분 | +60 |
| 픽업 회전 D-2 (뽑기 페이지) | 붉은 보석 1,200 ₩15,000 | 회전 종료까지 | +150 (첫 구매 2배 별도) |
| 8h+ 복귀 정산 모달 | 원정 후원 계약 30일 ₩5,500 미리보기 | 정산 모달 | 캡 +2h 가치를 골드로 표시 |

유료 제안은 상점 패키지 탭과 같은 게이트(출석 3일 또는 Lv 20)를 지나야 열린다. 그 전에는 무료 +10초 카드만 뜬다.
QA: DEV 빌드에서 `localStorage["dodgebullets:qa-pay"]="1"` 이면 스토어 없이 지급 경로로 검증한다 (`node scripts/verify-offers.mjs`).

로컬 알림(네이티브): 보스 실패 30분 후 재도전, 픽업 교체 24h 전(뽑기 페이지 열람 시), 주간 도전 마감 일요일 20시(미수령 시).
