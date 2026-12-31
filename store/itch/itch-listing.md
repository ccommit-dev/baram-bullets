# itch.io 등록 (2026-12-31)

웹판을 itch.io에서 바로 하게 올린다. 업로드는 `index.html` 한 개짜리 zip이다.
웹 빌드는 파일이 5,000개가 넘어(skinpacks 2,654개, titans 1,419개) itch.io HTML 업로드 한도 1,000개를 넘는다. 그래서 이 파일이 GitHub Pages 공개판(https://ccommit-dev.github.io/baram-bullets/game/)을 화면 가득 띄운다. Pages에 배포하면 itch.io도 따라서 최신이 되고, 다시 올릴 일이 없다.
웹판은 결제가 꺼져 있어(`paymentEnvironment` web) 유료 상품이 보이지 않는다. itch.io에서는 무료 게임이고, 원하면 후원만 받는다.

zip 만들기: `store/itch/index.html` 하나를 압축한다. 표지 다시 만들기: `npm run build:web && node scripts/itch-cover.mjs`.

## 프로젝트 설정 (Create new project)

| 항목 | 값 |
|---|---|
| Title | 초원기사키우기 (Meadow Knight Idle) |
| Project URL | meadow-knight-idle |
| Short description or tagline | 양 떼를 모는 목동 방치형 RPG · A pixel idle RPG of a mounted knight herding sheep on the steppe |
| Classification | Games |
| Kind of project | HTML |
| Release status | Released |
| Pricing | No payments (후원을 받으려면 Donate) |
| Uploads | `meadow-knight-itch.zip` 올리고 "This file will be played in the browser" 체크 |
| Embed options › Viewport dimensions | 450 × 800 |
| Embed options › Frame options | Mobile friendly 켬, Orientation: Portrait, Fullscreen button 켬, Automatically start on page load 끔 |
| Genre | Role Playing |
| Tags | idle, pixel-art, rpg, singleplayer, casual, korean, mobile, auto-battler |
| AI generation disclosure | Yes. 그림 일부를 생성형 AI로 만들었다(아이콘 · 대표 그래픽 · 일부 일러스트). 글과 코드, 소리는 해당 없음으로 고른다 |
| Languages | Korean |
| Inputs | Mouse, Touchscreen |
| Cover image | `store/itch/cover.png` (630 × 500) |
| Screenshots | `store/screenshots-v2/` 중 01-herd-gates, 02-ranch, 05-nadam, 06-hunt, 08-characters |
| Visibility | 처음엔 Draft로 저장해 미리 보고, 괜찮으면 Public |

## 설명 (Description)

> 말 탄 초원기사가 양 떼를 모는 목동 방치형 RPG입니다. 사냥은 기사가 알아서 하고, 목장과 목동 런은 직접 손으로 즐깁니다.
>
> 목장에서 양에게 먹이를 주고 털을 깎아 양털을 모으세요. 목동 런에서는 초원 길을 따라 양 떼를 좌우로 몰며 부족 깃발 관문을 골라 양을 늘립니다. 돌풍과 늑대를 피해 게르까지 데려온 양은 양털과 골드가 됩니다.
>
> 런이 끝나면 아기 동물을 길들여 펫으로 데려올 수 있습니다. 사냥터에서는 기사가 스스로 싸우고, 새 층은 직접 깨는 도전 전투입니다. 나담 활쏘기에서 우승하면 고비 사막, 알타이 설원, 카라코룸 성, 텡그리 하늘이 차례로 열립니다.
>
> - 회원가입 없이 바로 시작합니다. 진행은 브라우저에 저장됩니다.
> - 게임 글은 지금 한국어만 있습니다.
> - 웹판에는 결제와 광고가 없습니다.
> - 안드로이드 앱: https://play.google.com/store/apps/details?id=com.ccommit.barambullets
> - 확률 정보: https://ccommit-dev.github.io/baram-bullets/rates.html
>
> ---
>
> A pixel idle RPG where a mounted steppe knight herds sheep. The knight hunts on his own; the ranch and herding runs are yours to play by hand.
>
> Feed and shear sheep at your ranch to gather wool. In herding runs, steer your flock left and right down the steppe road and pick one of two tribal banner gates to grow it. Dodge gusts and wolves, and every sheep you bring home to the ger turns into wool and gold.
>
> After a run, baby animals may follow you. Tame them in a turn-based encounter and they join you as pets. On the hunting grounds the knight fights by himself, and each new floor is a challenge battle you clear yourself. Win the Naadam archery contest to unlock the Gobi Desert, the Altai snowfields, Karakorum and the Tengri sky.
>
> - No sign-up. Progress is saved in your browser.
> - The game text is Korean only for now.
> - No payments or ads in the web version.
> - Android app: https://play.google.com/store/apps/details?id=com.ccommit.barambullets
