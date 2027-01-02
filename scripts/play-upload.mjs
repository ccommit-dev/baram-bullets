/**
 * 서명 AAB 를 플레이 콘솔 트랙에 임시(draft) 버전으로 올린다 (2026-12-17).
 * 첫 AAB(217MB)는 콘솔에서 손으로 올렸다 — 브라우저 도구로는 큰 파일을 못 넣는다. 그 뒤 버전은 CI(android.yml, 수동 실행)가 이 스크립트로 올린다.
 * 임시 버전이라 바로 나가지 않는다 — 콘솔 › 게시 개요에서 "검토를 위해 전송"을 눌러야 심사로 간다.
 * (단, 관리형 게시가 꺼져 있으면 커밋 즉시 검토로 들어간다 — 2027-01-02 확인, 아래 commit 재시도 참고)
 *
 *   PLAY_SERVICE_ACCOUNT_JSON='{...}' node scripts/play-upload.mjs <aab> <track> [출시 노트]
 *     track: internal · alpha(비공개 테스트 - Alpha) · beta · production
 *
 * 외부 라이브러리 없이 node 내장 crypto · fetch 만 쓴다 — 서비스 계정 키를 남의 액션에 넘기지 않는다.
 * 같은 versionCode 는 두 번 못 올린다 — 올리기 전에 package.json 버전을 올린다(RELEASE.md §2).
 */
import { createSign } from "node:crypto";
import { readFileSync } from "node:fs";

const PACKAGE = "com.ccommit.barambullets";
const API = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PACKAGE}`;
const UPLOAD = `https://androidpublisher.googleapis.com/upload/androidpublisher/v3/applications/${PACKAGE}`;

const [aabPath, track, notes = ""] = process.argv.slice(2);
if (!aabPath || !track) {
  console.error("사용법: node scripts/play-upload.mjs <aab> <track> [출시 노트]");
  process.exit(2);
}
const keyJson = process.env.PLAY_SERVICE_ACCOUNT_JSON;
if (!keyJson) {
  console.error("PLAY_SERVICE_ACCOUNT_JSON 이 비어 있다");
  process.exit(2);
}
const key = JSON.parse(keyJson);

const b64url = (buf) => Buffer.from(buf).toString("base64").replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");

/** 서비스 계정 JWT 로 액세스 토큰을 받는다 (OAuth 2.0 서버 간 흐름) */
async function accessToken() {
  const now = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = b64url(JSON.stringify({ iss: key.client_email, scope: "https://www.googleapis.com/auth/androidpublisher", aud: key.token_uri || "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 }));
  const signature = b64url(createSign("RSA-SHA256").update(`${head}.${claims}`).sign(key.private_key));
  const res = await fetch(key.token_uri || "https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${head}.${claims}.${signature}` }),
  });
  if (!res.ok) throw new Error(`토큰 발급 실패 ${res.status}: ${await res.text()}`);
  return (await res.json()).access_token;
}

async function call(token, method, url, body, contentType = "application/json") {
  const res = await fetch(url, { method, headers: { Authorization: `Bearer ${token}`, "Content-Type": contentType }, body: contentType === "application/json" && body !== undefined ? JSON.stringify(body) : body });
  if (!res.ok) throw new Error(`${method} ${url.replace(/\?.*/, "")} 실패 ${res.status}: ${await res.text()}`);
  return res.json();
}

const token = await accessToken();
const edit = await call(token, "POST", `${API}/edits`, {});
console.log(`edit ${edit.id}`);
const bundle = await call(token, "POST", `${UPLOAD}/edits/${edit.id}/bundles?uploadType=media`, readFileSync(aabPath), "application/octet-stream");
console.log(`올림: versionCode ${bundle.versionCode} (sha256 ${bundle.sha256})`);
const release = { versionCodes: [String(bundle.versionCode)], status: "draft" };
if (notes) release.releaseNotes = [{ language: "ko-KR", text: notes }];
await call(token, "PUT", `${API}/edits/${edit.id}/tracks/${track}`, { track, releases: [release] });
// 검토 전송은 콘솔에서 사람이 한다 — 이 값이 없으면 "자동으로 검토에 보낼 수 없다"며 commit 이 거절될 수 있었는데(관리형 게시 on),
// 이 계정은 관리형 게시가 꺼져 있어 거꾸로 이 값을 주면 "자동으로 검토에 보낸다, changesNotSentForReview=true 는 안 된다"며 400 이 난다(2027-01-02 확인).
// 그 경우 값 없이 다시 커밋 — 커밋되는 즉시 검토로 들어간다(여기선 비공개 테스트 트랙이라 콘솔의 수동 전송 없이 바로 진행된다)
try {
  await call(token, "POST", `${API}/edits/${edit.id}:commit?changesNotSentForReview=true`);
  console.log(`${track} 트랙에 임시 버전 ${bundle.versionCode} 저장 — 콘솔 › 게시 개요에서 검토 전송`);
} catch (e) {
  if (!String(e.message).includes("changesNotSentForReview")) throw e;
  console.log("관리형 게시가 꺼져 있어 changesNotSentForReview 거부됨 — 값 없이 재커밋(즉시 검토로 들어간다)");
  await call(token, "POST", `${API}/edits/${edit.id}:commit`);
  console.log(`${track} 트랙에 버전 ${bundle.versionCode} 올리고 검토로 전송 완료`);
}
