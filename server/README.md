# 총피하기 온라인 서버

게임 사이트(GitHub Pages)에 **접속자 · 채팅 · 랭킹 · 기록 소식**을 붙이는 서버다. Cloudflare Workers + Durable Object 하나(`Lobby`).
게임 쪽 화면은 `src/online/`(오른쪽 가장자리 탭 → 랭킹 · 채팅 · 접속자 판), 주소가 없으면 꺼져 있다.

| 경로 | 내용 |
|---|---|
| `GET /healthz` | 살아 있음 |
| `GET /api/boards` | 랭킹 — 사냥터 최고 층 · 성문 방어 최고 점수 (CORS: 허용 주소만) |
| `GET /api/online` | 접속자 수 |
| `WS /ws` | `hello` → `welcome`, 이후 `chat` · `status` · `score` · `name` |
| `POST /iap/verify` | 구글 플레이 인앱 구매 토큰 검증 — 시크릿 `GOOGLE_PLAY_SA_JSON` 이 없으면 503 (설정: `docs/PAYMENTS.md` "플레이 구매 서버 검증") |
| `POST /api/events` | 운영 지표 — 익명 설치 id + 이벤트 몇 개(text/plain JSON, 16KB · 50건). 허용 주소에서만 |
| `GET /api/metrics` | 지표 요약 — `Authorization: Bearer <METRICS_KEY>`. 키가 없으면 404 (`?qa=1` 이면 테스트 모드 설치 포함) |

지키는 것: WebSocket 은 허용 주소(`wrangler.toml` `ALLOWED_ORIGINS` + localhost)만 · IP 하나에 연결 4개(IP 는 해시로만 쓰고 저장하지 않음) ·
채팅 100자 · 0.8초 간격 · 비속어 가림 · `CHAT_ENABLED = "false"` 로 채팅만 끄기 · 상한을 넘는 기록은 버림 · 닉네임 말고 개인정보 없음.
실시간 함께 플레이(협동 · 대전)는 없다 — 기록 · 대화만 나눈다.

## 처음 한 번 — Cloudflare 연결 (약 5분)

1. https://dash.cloudflare.com 에서 무료 계정을 만든다.
2. **Workers & Pages** 를 한 번 열어 `workers.dev` 하위 도메인을 정한다(안 정하면 첫 배포가 실패한다).
3. **My Profile → API Tokens → Create Token → "Edit Cloudflare Workers"** 템플릿으로 토큰을 만든다.
4. 대시보드 오른쪽(또는 Workers & Pages 개요)의 **Account ID** 를 복사한다.
5. GitHub 저장소 **Settings → Secrets and variables → Actions → New repository secret** 에 넣는다:
   `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`.
6. **Actions → Deploy online server (Cloudflare Workers) → Run workflow**. 요약에 나온 주소(`https://dodge-bullets-online.<하위도메인>.workers.dev`)를
   `server/PUBLIC_URL` 파일에 한 줄로 넣고 커밋 → `npm run pages:head` 로 사이트를 다시 빌드하면 게임에 온라인 판이 켜진다.

그다음부터는 `server/**` 를 고쳐 main 에 푸시하면 Actions 가 자동으로 다시 배포한다.

## 로컬

```bash
cd server
npm ci
npm run dev          # http://127.0.0.1:8787 (wrangler dev, 저장은 server/.wrangler/state)
```

개발 서버(5173)에서 보려면 브라우저 콘솔에서 `localStorage.setItem("dodgebullets:online-url", "http://127.0.0.1:8787")` 뒤 새로 고침.
검사: `node scripts/verify-online.mjs` (로컬 서버가 없으면 건너뜀).

## 운영 지표 (2026-12-08)

계획서 ⑤의 지표 7개(튜토리얼 완료율 · 첫 세션 시간 · 첫 강화 도달률 · D1/D7 · 방치 수령률 · 광고 완료율 · 결제 전환율)를 센다.
게임(`src/analytics/events.ts`)이 무작위 설치 id 와 이벤트 10종만 보낸다 — 이름 · 기기 · IP 는 받지도 저장하지도 않는다(처리방침 5-1).
저장은 Durable Object `Metrics`(SQLite, `src/metrics.js`) — 설치(첫날) · 접속한 날 · 이벤트별 첫 기록 · 날짜별 합계 네 표.

- 보내는 곳: 사이트 빌드는 `server/PUBLIC_URL`(온라인 판과 같은 주소). 스토어 빌드는 `VITE_ANALYTICS_URL` 을 넣어야만 보낸다(지금은 안 보냄 — 넣기 전에 처리방침 · 데이터 보안 양식 먼저).
  토스 미니앱 주소에서 보내려면 그 Origin 을 `ALLOWED_ORIGINS` 에 더한다.
- 요약 보기: 한 번 `npx wrangler secret put METRICS_KEY`(아무 긴 문자열) 뒤
  `curl -H "Authorization: Bearer <키>" https://<주소>/api/metrics`
- 테스트 모드(qaUnlock)에서 보낸 설치는 `qa` 로 표시돼 기본 요약에서 빠진다.
- 검사: `node scripts/verify-metrics.mjs` — 같은 SQL 을 node:sqlite 로 돌린다(서버 없이).
