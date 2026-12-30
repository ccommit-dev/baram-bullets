# 마케팅 실행판 (2026-12-30)

사용자 마케팅 메모(노출 → 스토어 전환 → 리뷰 타이밍 → 첫 상품)를 이 게임에 맞춰 옮긴 실행판이다.
이번 주 할 일은 기준 숫자를 적고 스토어 페이지를 바꾸는 것이다.
다음 주에는 커뮤니티 세 곳에 웹 플레이 링크를 걸고, 들어온 길별 숫자를 보고 다음 수를 정한다.

코드로 할 수 있는 것은 이 커밋에서 끝냈다.
Play Console 업로드, 커뮤니티 글 게시, 숫자 읽기는 사용자 몫이다.

## 이번에 바뀐 것

웹 판(GitHub Pages `game/`)에서 Google Play 로 가는 길을 셋 만들었다.
첫 화면의 "Google Play 에서 받기" 링크, 설정 메뉴의 "앱으로 받기", 기분 좋은 순간에 한 번만 뜨는 카드다.
카드는 앱의 리뷰 요청과 같은 자리(첫 나담 우승, 첫 +15 강화)에서 뜨고, 설치 한 번에 한 번만 뜬다.
앱, 토스 미니앱, 아이폰 브라우저에서는 셋 다 보이지 않는다.
자동 브라우저(봇 평가, 검사 스크립트)에서도 숨는다. 검사할 때는 주소에 `?storelink=1` 을 붙인다.

홍보 페이지(`docs/index.html`)의 "출시 알림", "COMING SOON" 은 실제 Play 링크로 바꿨다.
번호를 모으는 척만 하던 출시 알림 폼(서버로 보내지 않는 화면 시험용)은 뺐다.
초원 수비전 카드 문구도 지금 진행에 맞췄다. 다음 땅은 나담 활쏘기 우승으로 열린다.

스토어 설명(`store/listing.md`)은 짧은 설명과 전체 설명을 새로 썼다.
스크린샷은 다시 찍어 첫 장을 게르 캠프, 둘째 장을 황금 양 잡기, 셋째 장을 나담 활쏘기로 바꿨다.
메모의 "목장 로비" 자리에는 양과 말이 있는 게르 캠프 화면을 뒀다. "테이밍" 은 이 게임에 없어 가장 가까운 황금 양 잡기를 둘째 장에 뒀다.

웹 진행은 설정의 세이브 백업 코드로 앱에 옮겨진다.
공개 웹 판에서 23층 세이브를 내보내 저장 접두가 없는 빌드(앱과 같은 저장)로 가져와 보니 최고 층 23과 골드가 그대로 이어졌다. 보석은 개발 서버의 재화 무제한 설정 때문에 견주지 못했다.

## 이번 주 할 일

1. 스토어 페이지를 바꾸기 전에 Play Console 숫자를 아래 표에 적는다. 지난 7일과 지난 28일 두 줄.
2. Play Console 기본 스토어 등록정보에 `store/listing.md` 의 짧은 설명과 전체 설명을 붙여 넣는다.
3. 휴대전화 스크린샷을 `store/screenshots/` 01~08 순서로 다시 올린다.
4. 바꾼 날짜를 표에 적는다. 7일 뒤 같은 숫자를 다시 적어 견준다.

| 날짜 | 기간 | 스토어 방문자 | 설치(획득) | 전환율 | 1일 유지 | 메모 |
|---|---|---|---|---|---|---|
| | 지난 7일 | | | | | 바꾸기 전 |
| | 지난 28일 | | | | | 바꾸기 전 |
| | 바꾼 뒤 7일 | | | | | |

숫자는 Play Console 의 스토어 실적(스토어 분석) 화면과 사용자 획득 보고서에 있다.
메뉴 이름은 콘솔 개편 때마다 바뀌니 위치는 콘솔에서 확인한다.
설치가 아직 한 자릿수라 전환율 차이는 크게 흔들린다. 일주일씩 묶어서 본다.

## 다음 주: 커뮤니티 세 곳

글마다 웹 판 링크에 `utm_source` 를 다르게 단다.
게임은 처음 들어온 길을 기억했다가 Play 링크의 `utm_campaign` 에 실어 보낸다.
그래서 Play Console 의 캠페인 보고서에서 어느 커뮤니티가 설치로 이어졌는지 나눠 볼 수 있다.

| 커뮤니티 | 걸 링크 |
|---|---|
| Reddit r/incremental_games | `https://ccommit-dev.github.io/baram-bullets/game/?utm_source=reddit_incremental` |
| Reddit r/WebGames | `https://ccommit-dev.github.io/baram-bullets/game/?utm_source=reddit_webgames` |
| 국내 인디게임 커뮤니티 한 곳 | `https://ccommit-dev.github.io/baram-bullets/game/?utm_source=kr_indie` |
| 홍보 페이지로 보낼 때 | `https://ccommit-dev.github.io/baram-bullets/?utm_source=<이름>` |

Reddit 은 커뮤니티마다 자기 게임 홍보 규칙(요일, 말머리, 빈도)이 다르다. 올리기 전에 각 사이드바 규칙을 읽는다. 규칙은 이 문서에 옮겨 적지 않았다(확인 필요).
영어권 두 곳에는 화면이 한국어라는 점을 글에 밝혀 둔다. 초안에도 적어 두었다.

### 초안: r/incremental_games

> **Meadow Knight Idle: a pixel steppe idle RPG you can play in the browser**
>
> Hi! I'm a small dev and this is my idle RPG. A mounted steppe knight hunts on his own while you upgrade the weapon, fill five skill slots and seven gear slots.
>
> To open the next region you win an archery contest (Nadam): ten shots at a moving target. There's also a 30-second golden sheep chase once a day per region, and NPCs give side quests when you walk up and talk to them.
>
> Free, no ads, offline progress. There are in-app purchases and gacha (rates are shown in game). It's in Korean only for now.
>
> Play in browser: https://ccommit-dev.github.io/baram-bullets/game/?utm_source=reddit_incremental
>
> I'd love feedback on the early pacing (first 10 floors) and the archery contest.

### 초안: r/WebGames

> **[Idle RPG] Meadow Knight Idle: mounted knight, steppe archery contest, golden sheep chase**
>
> Browser idle RPG, no install, no login. Your knight fights automatically; you win archery contests to unlock new regions. Korean UI.
>
> https://ccommit-dev.github.io/baram-bullets/game/?utm_source=reddit_webgames

### 초안: 국내 인디게임 커뮤니티

> **초원기사키우기, 브라우저에서 바로 하는 픽셀 방치형 RPG를 만들었습니다**
>
> 말 탄 초원기사가 알아서 사냥하는 방치형 RPG입니다. 지역 대장을 넘으면 나담 활쏘기에서 열 발을 쏘아 우승해야 다음 땅이 열립니다. 지역마다 하루 한 번 황금 양 잡기도 열립니다.
>
> 설치 없이 브라우저에서 바로 할 수 있고, 마음에 들면 Google Play 앱으로 옮겨 이어 할 수 있습니다(설정의 세이브 백업 코드).
>
> 광고는 없고 인앱 구매와 뽑기가 있습니다. 초반 10층까지의 속도와 나담 활쏘기 손맛에 대한 의견을 듣고 싶습니다.
>
> 웹으로 하기: https://ccommit-dev.github.io/baram-bullets/game/?utm_source=kr_indie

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
