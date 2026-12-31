# 마케팅 실행판 (2026-12-31 개정)

12-31 사용자 메모로 순서를 바꿨다.
유료 광고는 맨 뒤다. 이번 주는 무료 채널 세 곳 실험과 기준 숫자 기록, 다음 주는 스토어 페이지 교체와 전환율 비교다.
그다음 리텐션을 보고 소액 광고를 시험한다.
게임의 얼굴은 "목동 방치형"이다. 목장과 목동 런 그림을 앞에 둔다.

목장과 목동 런은 12-30 에 들어와 Play 앱(0.1.6, versionCode 106)에는 없다.
웹 판에는 이미 있다. 그래서 0.1.7(107)이 프로덕션에 나가기 전에는 스토어 스크린샷을 목장으로 바꾸지 않는다.
커뮤니티 글과 쇼츠도 107 출시 뒤에 올린다. 웹 판의 "Google Play 에서 받기" 를 누른 사람이 목장 없는 106 을 받으면 실망하기 때문이다.

12-30 판의 웹 판 → Play 길(첫 화면 링크, 설정 "앱으로 받기", 기분 좋은 순간의 카드)과 utm 표는 그대로 쓴다(아래 "들어온 길 표").

## 기준 숫자 (바꾸기 전)

2026-12-31 Play Console 에서 읽었다. 콘솔 데이터는 이틀쯤 늦어 12-27 까지만 잡힌다.
스토어 등록정보는 아직 12-18 판이다. 12-30 에 새로 쓴 설명은 콘솔에 넣지 않았다.

| 읽은 날 | 기간 | 스토어 방문자 | 설치 클릭 | 전환율(클릭률) | 7일 유지율 | 화면 |
|---|---|---|---|---|---|---|
| 12-31 | 12-21 ~ 12-27 (7일) | 7 | 2 | 29% | 데이터 없음 | 스토어 등록정보 › 내 Play 실적 |
| 12-31 | 11-30 ~ 12-27 (28일) | 11 | 5 | 45% | 데이터 없음 | 스토어 등록정보 › 내 Play 실적 |
| 12-31 | 지난 28일 | 노출 24 | 획득 5 · 첫 실행 3 | 월간 활성 4 | 데이터 없음 | 사용자 늘리기(grow-overview) |
| | 바꾼 뒤 7일 | | | | | |

평균 평점은 5.00 이다(평가 수가 매우 적다).

표본이 너무 작아 메모의 문턱(전환율 20%, D1 25%)으로 아직 판단할 수 없다.
방문자 7명에서 1명이 바뀌면 전환율이 14%p 움직인다. 일주일 방문자가 100명을 넘을 때까지는 숫자를 적기만 하고 결정에 쓰지 않는다.

D1 은 Play Console 에 없다. 콘솔이 주는 유지 지표는 "7일 기기 유지율" 하나이고 지금은 데이터 없음이다.
D1 을 직접 재려면 게임이 분석 이벤트를 보내야 한다. 그러면 Play 데이터 보안 답과 개인정보처리방침을 같이 바꿔야 해서 이번에는 하지 않았다. 당분간 7일 유지율을 대신 본다.

## 이번 주: 무료 채널 세 곳 (107 출시 뒤)

글마다 웹 판 링크의 `utm_source` 를 다르게 단다. 게임은 처음 들어온 길을 기억했다가 Play 링크의 `utm_campaign` 에 실어 보낸다.

| 채널 | 걸 링크 |
|---|---|
| Reddit r/incremental_games | `https://ccommit-dev.github.io/baram-bullets/game/?utm_source=reddit_incremental` |
| 국내 인디게임 커뮤니티 한 곳 | `https://ccommit-dev.github.io/baram-bullets/game/?utm_source=kr_indie` |
| 디시 인디게임 갤러리 | `https://ccommit-dev.github.io/baram-bullets/game/?utm_source=dc_indie` |
| 예비: Reddit r/WebGames | `https://ccommit-dev.github.io/baram-bullets/game/?utm_source=reddit_webgames` |
| 쇼츠 설명란 | `https://ccommit-dev.github.io/baram-bullets/game/?utm_source=shorts` |

커뮤니티마다 자기 게임 홍보 규칙(요일, 말머리, 빈도)이 다르다. 올리기 전에 각 규칙을 읽는다. 규칙은 이 문서에 옮겨 적지 않았다(확인 필요).
영어권 글에는 화면이 한국어라는 점을 밝힌다.

### 초안: r/incremental_games

> **Meadow Knight Idle: a shepherd idle RPG. Herd your flock through number gates, tame the animals that follow you home**
>
> Hi! Solo dev here. Your mounted knight hunts on his own, and between hunts you run a 45-second shepherd run: steer the whole flock left or right through tribe banner gates (+N, ×N, −N, ÷N), dodge gusts, wolves and mud, and bring the sheep back to the yurt.
>
> Sheep you bring home fill your ranch and give wool. Baby animals sometimes follow the flock back, and you can tame them in a short turn-based fight (attack, throw food, capture, run). Tamed animals join your next run as sheepdogs and helpers.
>
> New regions open when you win the Naadam archery contest. Free, no ads, offline progress. There are in-app purchases and gacha (rates shown in game). Korean UI only for now.
>
> Play in browser: https://ccommit-dev.github.io/baram-bullets/game/?utm_source=reddit_incremental
>
> I'd love feedback on the shepherd run gates and the first 10 floors.

### 초안: 국내 인디게임 커뮤니티

> **양 떼를 몰아 관문을 고르는 목동 방치형 RPG, 초원기사키우기를 만들었습니다**
>
> 말 탄 초원기사가 알아서 사냥하는 사이에, 45초짜리 목동 런으로 양 떼를 몰아 게르로 데려오는 게임입니다. 양 떼를 좌우로 몰아 부족 깃발 관문(+N, ×N, −N, ÷N) 중 하나를 고르고, 돌풍과 늑대와 진흙을 피합니다.
>
> 데려온 양은 목장에 쌓이고 양털이 됩니다. 가끔 양 떼를 따라온 아기 동물은 차례 싸움으로 길들일 수 있고, 길들인 아이는 다음 런에 목양견으로 같이 달립니다.
>
> 설치 없이 브라우저에서 바로 할 수 있고, 마음에 들면 Google Play 앱으로 진행을 옮길 수 있습니다(설정의 세이브 백업 코드). 광고는 없고 인앱 구매와 뽑기가 있습니다.
>
> 관문 고르는 손맛과 초반 10층 속도에 대한 의견을 듣고 싶습니다.
>
> 웹으로 하기: https://ccommit-dev.github.io/baram-bullets/game/?utm_source=kr_indie

### 초안: 디시 인디게임 갤러리

> **[자작] 양 떼 몰아서 ×2 관문 고르는 목동 방치형 만들어 봄**
>
> 혼자 만드는 방치형인데 사냥은 기사가 알아서 하고, 사이사이 목동 런으로 양 떼를 몰아서 관문(+N, ×N, −N, ÷N) 골라 게르까지 데려가는 구조임. 늑대 나오면 피하고, 따라온 아기 동물은 길들여서 목양견으로 씀.
>
> 설치 없이 브라우저로 바로 됨. 광고 없음, 인앱 결제랑 뽑기는 있음.
>
> https://ccommit-dev.github.io/baram-bullets/game/?utm_source=dc_indie
>
> 관문 판단이 너무 쉽거나 어려운지, 초반이 늘어지는지 말해 주면 고침.

## 이번 주: 쇼츠 주 2~3개

15초 안에 판단이 보이는 장면만 쓴다. 원본 클립은 웹 공개판(`/game/`)에서 찍는다. 테스트판(`/qa/`)은 재화 무제한 표시가 보여 쓰지 않는다.

| 순서 | 장면 | 첫 2초 자막 후보 |
|---|---|---|
| 1 | 목동 런 관문 고르기, ×2 를 지나 양 떼가 불어나는 순간 | "+20 이냐 ×2 냐" |
| 2 | 늑대가 양 떼를 끊고 들어오는 장면, 피하거나 잃거나 | "늑대 오면 몇 마리 남을까" |
| 3 | 목장에서 양과 펫이 풀 뜯는 장면 | "데려온 양은 여기 쌓인다" |

설명란에 위 쇼츠용 링크를 단다. 캡컷으로 자막을 붙인다.

## 이번 주: 개발 과정 콘텐츠

"AI 에이전트로 혼자 만든 게임" 이야기는 지금 게임 자체보다 클릭을 끈다. 글감은 저장소에 실제로 남은 일에서 고른다.

- 기획 대화를 나노바나나 3 시안 15장으로 바꾼 과정(12-30, 목장 로비 · 목동 런 관문 · 길들이기 · 던전 변신)
- 사업자 등록부터 Play 출시까지 혼자 밟은 순서(조직 계정, 게임제작업 등록, 인앱 상품, 결제 프로필)
- 같은 게임을 웹 판과 앱으로 같이 내고, 웹 진행을 백업 코드로 앱에 옮기게 한 구조

## 다음 주: 스토어 페이지 교체

107 이 프로덕션에 나간 뒤에 한다.
짧은 설명 첫머리에 "목동 방치형" 을 넣고, 첫 스크린샷을 목장으로 바꾼다.
올릴 스크린샷은 `store/screenshots-v2/` 01~08 이다. 01 목장과 02 목동 런은 12-31 출시 빌드로 새로 찍었고, 03~08 은 12-30 판을 순서만 바꿔 옮겼다.
12-31 기준 `scripts/store-screenshots.mjs` 의 나담 · 황금 양 장면은 그 화면까지 가지 못한다(사냥터가 찍힌다). 다시 찍으려면 그 두 장면부터 고친다.

짧은 설명 후보(80자 이내):

> 양 떼를 몰아 관문을 고르는 목동 방치형 RPG. 말 탄 초원기사가 알아서 사냥합니다.

바꾼 날짜를 위 기준 숫자 표에 적고, 7일 뒤 같은 칸을 다시 적는다.

## 그다음: 소액 광고 (조건이 맞을 때만)

스토어 전환율이 20% 미만이면 광고 전에 스토어 페이지부터 고친다.
D1(지금은 7일 유지율로 대신)이 25% 미만이면 광고로 데려와도 빠져나간다.
둘 다 넘고 일주일 방문자가 100명을 넘으면 구글 앱 캠페인을 하루 1~2만 원으로 3일 돌려 설치당 비용을 본다.

쓸 만한 유료 서비스는 ASO 도구(무료 티어부터), 인디게임 전문 소형 채널 협찬(키 제공과 소액 협찬), 영어판이 생긴 뒤의 프레스킷 배포 대행이다.
다운로드 수 보장 업체와 리뷰 구매는 쓰지 않는다. 스토어 정책 위반이고 지표만 오염된다.

## 실험 기록장

실험 하나에 한 줄을 적는다. 강의 소재로도 그대로 쓴다.

| 날짜 | 채널 | 무엇을 올렸나 | utm_source | 7일 방문(채널 숫자) | 7일 캠페인 설치(Play) | 다음 수 |
|---|---|---|---|---|---|---|
| | | | | | | |

## 들어온 길 표 (utm)

Play 링크는 `https://play.google.com/store/apps/details?id=com.ccommit.barambullets&referrer=<인코딩한 utm>` 꼴이다.
만드는 곳은 `src/marketing/storeLink.ts` 의 `playStoreUrl()` 과 `docs/app.js` 다.

| 자리 | utm_source | utm_medium | utm_campaign |
|---|---|---|---|
| 게임 첫 화면 링크 | `title` | `web_game` | 처음 들어온 길 |
| 설정 메뉴 "앱으로 받기" | `settings` | `web_game` | 처음 들어온 길 |
| 첫 나담 우승 카드 | `cta-pioneer` | `web_game` | 처음 들어온 길 |
| 첫 +15 강화 카드 | `cta-plus15` | `web_game` | 처음 들어온 길 |
| 홍보 페이지 단추 | `landing` | `site` | 홍보 페이지에 들어온 길 |

처음 들어온 길은 웹 판 주소의 `?utm_source=` 값이고, 없으면 `direct` 다.
기기 하나에 한 번만 적고 덮지 않는다(`dodgebullets:store-cta:v1:src`).
우리 서버로는 아무것도 보내지 않는다. 데이터 보안 답은 그대로다.

## 정하는 법

스토어 페이지를 바꾼 뒤 7일 전환율이 바꾸기 전 28일 전환율보다 낮으면 첫 스크린샷부터 되돌려 본다.
커뮤니티 글은 올린 뒤 7일 동안 캠페인별 설치를 센다.
설치가 난 곳에는 다음 업데이트 소식을 다시 올리고, 설치가 0인 곳은 접는다.

## 메모 항목 중 이번에 하지 않은 것

리뷰 요청 타이밍은 이미 메모와 맞는다. 앱은 첫 나담 우승(첫 대장 돌파 뒤)과 첫 +15 강화에서 한 번만 리뷰를 묻는다(`requestReviewOnce`). 그대로 뒀다.

"첫 10분 안의 첫 상품" 은 손대지 않았다. 기능 동결(2026-11-13) 중이고, 상품 자리를 옮기는 것은 밸런스와 결제 흐름을 같이 건드린다. 한다면 따로 정한다.

웹 판 방문자, 첫 화면 이탈 같은 숫자를 우리 쪽에서 직접 세는 일도 하지 않았다. 서버로 이벤트를 보내면 Play 데이터 보안 답과 개인정보처리방침을 같이 바꿔야 한다. 지금은 Play Console 숫자와 utm 만으로 본다.
