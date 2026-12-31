# SNS 게시 문구 (2026-12-31)

소재는 `node scripts/make-social-cards.mjs` 로 다시 만들 수 있다.
그림은 게임이 쓰는 지도 그대로이고, 글의 이름 · 범위 · 대장은 지역 표(`src/titans/model.ts`)와 같다.

## 올리기 전에

- 107(0.1.7)이 프로덕션에 나간 뒤에 올린다. 106 앱에는 목장과 새 지도가 없어 링크를 누른 사람이 실망한다(`store/MARKETING.md` 와 같은 이유).
- 웹 공개판(`/game/`)에서 6지역 이후가 열린 것을 한 번 눌러 보고 올린다. 이 소재는 지도 그림이 주인공이라 게임에서 안 보이면 글이 거짓이 된다.
- 그림은 AI 도구(나노바나나 3)로 만들었다. AI 표기를 요구하는 커뮤니티가 있으니 글에 한 줄 밝힌다.
- 커뮤니티마다 홍보 규칙(요일, 말머리, 빈도)이 다르다. 올리기 전에 규칙을 읽는다.
- 링크의 `utm_source` 는 글마다 다르게 단다. 아래 표의 X 와 인스타는 이번에 새로 더한 이름이다. `store/MARKETING.md` 의 "들어온 길 표"에도 한 줄씩 옮겨 적는다.

| 채널 | 링크 |
|---|---|
| Reddit r/incremental_games | `https://ccommit-dev.github.io/baram-bullets/game/?utm_source=reddit_incremental` |
| 국내 인디게임 커뮤니티 | `https://ccommit-dev.github.io/baram-bullets/game/?utm_source=kr_indie` |
| 디시 인디게임 갤러리 | `https://ccommit-dev.github.io/baram-bullets/game/?utm_source=dc_indie` |
| X (새로 더함) | `https://ccommit-dev.github.io/baram-bullets/game/?utm_source=x` |
| 인스타그램 프로필 링크 (새로 더함) | `https://ccommit-dev.github.io/baram-bullets/game/?utm_source=insta` |

## 쓸 그림

| 파일 | 쓰는 곳 |
|---|---|
| `00-compare-1600x900.png` | X, 커뮤니티 글 첫 그림(가로) |
| `01-cover-1080x1350.png` ~ `07-end-1080x1350.png` | 인스타 캐러셀 7장, X 4장 묶음(01 · 02 · 04 · 06), 커뮤니티 세로 그림 |

## X

> 5지역에서 10지역으로, 두 달치 지도를 그렸습니다.
> 말 탄 초원기사가 알아서 사냥하는 목동 방치형 RPG, 초원기사키우기입니다.
> 새로 열리는 땅은 황혼의 대초원, 붉은 모래 협곡, 혹한의 빙하령, 검은 칸의 성채, 영원한 천공왕좌입니다.
> 브라우저에서 바로 해 볼 수 있습니다. https://ccommit-dev.github.io/baram-bullets/game/?utm_source=x
> 그림은 AI 도구로 만들었습니다.
> #인디게임 #픽셀아트 #방치형RPG #indiedev #pixelart

## 인스타그램

캐러셀 순서는 01 표지, 02~06 새 5지역, 07 마무리다.
링크는 글에 달 수 없으니 프로필 링크(`utm_source=insta`)에 건다.

> 5지역에서 10지역으로, 두 달치 지도입니다.
> 황혼의 대초원부터 영원한 천공왕좌까지 새 땅 다섯 곳을 그렸습니다.
> 지도를 깰수록 다음 땅이 열리는 목동 방치형 RPG, 초원기사키우기입니다.
> 설치 없이 브라우저로 바로 해 볼 수 있고, 프로필 링크에서 열립니다.
> 그림은 AI 도구로 만들었습니다.
> #인디게임 #픽셀아트 #방치형RPG #모바일게임 #초원기사키우기

## Reddit r/incremental_games (영어)

화면은 한국어다. 글에 밝힌다.

> **I drew five new regions for my shepherd idle RPG (Korean UI): 5 regions became 10**
>
> Hi! Solo dev here. Meadow Knight Idle is an idle RPG where a mounted knight hunts on his own and you herd sheep in short runs between hunts.
> The map now has ten regions instead of five.
> The new ones are Twilight Steppe, Red Sand Canyon, Frostbound Glacier, the Black Khan's Citadel and the Eternal Sky Throne, with their own bosses.
> You clear stages to go further, and each new region opens when you win the Naadam archery contest.
> Free, no ads, offline progress. There are in-app purchases and gacha (rates are shown in game). The UI is Korean only for now.
> The maps were made with an AI image tool.
>
> Play in browser: https://ccommit-dev.github.io/baram-bullets/game/?utm_source=reddit_incremental
>
> I'd like feedback on the first 10 stages and on whether the new regions feel different enough from each other.

## 국내 인디게임 커뮤니티

> **초원기사키우기에 새 지역 다섯 곳을 더했습니다. 5지역에서 10지역으로 늘었습니다**
>
> 말 탄 초원기사가 알아서 사냥하는 목동 방치형 RPG입니다.
> 새 지역은 황혼의 대초원, 붉은 모래 협곡, 혹한의 빙하령, 검은 칸의 성채, 영원한 천공왕좌이고 지역마다 대장이 있습니다.
> 스테이지 줄을 누르면 지역 카드가 열리고, 깬 스테이지를 골라 그 층에서 다시 사냥할 수 있습니다.
> 설치 없이 브라우저에서 바로 할 수 있습니다. 광고는 없고 인앱 구매와 뽑기가 있습니다.
> 지도 그림은 AI 도구로 만들었습니다.
>
> 웹으로 하기: https://ccommit-dev.github.io/baram-bullets/game/?utm_source=kr_indie
>
> 새 지역 분위기가 서로 다르게 느껴지는지, 초반 10층 속도가 어떤지 의견을 듣고 싶습니다.

## 디시 인디게임 갤러리

> **[자작] 방치형 RPG 지도 5지역에서 10지역으로 늘림**
>
> 혼자 만드는 목동 방치형인데 이번에 새 지역 다섯 곳 추가함.
> 황혼 초원, 붉은 협곡, 빙하령, 검은 성채, 천공왕좌고 지역마다 대장 있음.
> 설치 없이 브라우저로 바로 됨. 광고 없음, 인앱 결제랑 뽑기는 있음.
> 지도 그림은 AI로 뽑음.
>
> https://ccommit-dev.github.io/baram-bullets/game/?utm_source=dc_indie
>
> 지역 분위기 구분되는지, 초반이 늘어지는지 말해 주면 고침.

## 쇼츠 (아직 안 만들었다)

15~30초, 스테이지 줄을 눌러 선택 창을 열고 성채나 천공왕좌에서 싸우는 장면을 가상 시계로 찍는다(`store/MARKETING.md` 의 쇼츠 규칙).
첫 2초 자막 후보는 "지도가 두 배가 됐습니다"다.
107 출시 일정이 정해지면 만든다.
