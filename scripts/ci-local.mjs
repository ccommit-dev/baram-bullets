#!/usr/bin/env node
// 푸시 전 CI 미리 돌리기 (2026-10-28, 사용자: "배포오류 꾸준히 나던데 안나게 방지좀 해주라")
//
// CI 가 깨진 원인은 둘이었다 — ① 로컬에서 eslint 를 안 돌려 같은 lint 오류가 푸시 4번 내내 남음(632e9a4 까지),
// ② 공유 작업 트리에서 hunk 만 골라 커밋하다 줄이 엉뚱한 자리에 들어가 "작업 트리는 멀쩡 · 커밋은 문법 오류"(b67344f).
// 그래서 작업 트리가 아니라 **푸시할 커밋의 트리**를 저장소 밖 임시 폴더에 꺼내 .github/workflows/check.yml 의
// run 단계를 그대로 돌린다(워크플로가 바뀌면 이 검사도 따라 바뀐다). docs/ 가 바뀐 커밋은 Pages 산출물의
// index.html 이 가리키는 파일이 트리에 다 있는지도 본다(빠진 lazy 조각 = 빈 화면).
//
// Android Build(android.yml)의 Gradle 단계 (2026-10-29): 웹 번들은 위 웹 빌드가 이미 잡는다. Gradle 만 깨질 수 있는 건
// 네이티브 쪽이 바뀔 때뿐이라 — 푸시할 커밋들이 android/ · capacitor.config.ts · package(-lock).json · android.yml 을
// 건드렸으면 같은 임시 폴더에서 QA 웹 빌드 → cap sync android → gradlew assembleDebug 까지 돈다(1 ~ 3분).
// 작업 트리에서 sync 하지 않으니 sync 가 고쳐 쓰는 android/*.gradle · ios Package.swift 회귀(메모리)도 생기지 않는다.
// JDK · Android SDK 가 없는 PC 에서는 건너뛴다고 알리고 웹 검사만으로 판단한다(CI 가 대신 잡는다).
// 이어서 출시 번들(플래그 없는 웹 빌드 → sync → 서명 없이 bundleRelease)도 — 출시 빌드만 R8 축소를 돌린다.
//
// main 으로 푸시하면 사이트(docs/game)가 게임 소스보다 뒤처졌는지도 알린다(막지 않음) — node scripts/build-pages-head.mjs 로 맞춘다.
// 훅은 package.json "prepare" 가 npm install · npm ci 때 깐다(CI · 이미 깔림이면 건너뜀) — 새로 클론한 PC 도 자동.
//
//   node scripts/ci-local.mjs [커밋|트리 ...]      기본 HEAD (Gradle 은 origin/main 대비 네이티브 변경이 있을 때)
//   node scripts/ci-local.mjs --android [커밋]     Gradle 단계도 강제로
//   node scripts/ci-local.mjs --pre-push          .git/hooks/pre-push 가 부른다(stdin 으로 푸시할 ref)
//   node scripts/ci-local.mjs --install           .git/hooks/pre-push 설치 (--quiet: npm prepare 용, 실패해도 0)
//
// 한 번 통과한 트리는 기억해 두어 같은 커밋을 main · feat 로 두 번 밀어도 한 번만 돈다.
// Gradle 통과는 트리가 아니라 네이티브 입력(ANDROID_PATHS 파일들)의 해시로 기억한다(2026-12-31) — 남의 웹 커밋 위로 리베이스만 해도
// 트리가 바뀌어 Gradle(7 ~ 10분)을 처음부터 다시 돌았고, 그 사이 main 이 또 앞서 나가 푸시가 다섯 번 거절됐다. 웹 쪽은 웹 검사가 트리마다 본다.
// 정말 급할 때만 git push --no-verify (CI 가 대신 잡는다).
//
// main 푸시 줄 세우기(2026-12-31) — 여러 세션이 이 PC 에서 main 에 바로 올려, 한 세션의 검사(2 ~ 10분) 사이에 다른 세션이 main 을 움직이면
// 검사를 다 돌고도 푸시가 거절됐다(나담 배포가 여섯 번째, 후속이 세 번째에야 들어갔다). 검사는 줄이지 않고 순서만 세운다:
// main 으로 가는 푸시는 이 PC 의 잠금(임시 폴더 main-push.lock)을 잡고 검사하며, 다른 세션은 그동안 기다린다.
// 잠금을 잡은 뒤 원격 main 이 이미 움직였으면 어차피 거절될 검사를 돌지 않고 바로 "리베이스 후 다시"로 끝낸다.
//
// 주의(메모리): 임시 폴더는 저장소 밖(저장소 안 tsconfig 는 vite deps 캐시를 비워 504) ·
// node_modules 는 정션 — 지울 때 정션을 먼저 떼고(unlink) 원본 .bin 이 남았는지 확인한 뒤 폴더를 지운다.
import { spawn, spawnSync } from "node:child_process";
import { existsSync, lstatSync, mkdirSync, readFileSync, rmSync, symlinkSync, unlinkSync, writeFileSync, chmodSync } from "node:fs";
import { tmpdir } from "node:os";
import { createHash } from "node:crypto";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const WORK = join(tmpdir(), "baram-ci-local");
const PASSED = join(WORK, "passed");
// CI 단계가 쓰지 않는 무거운 폴더 — 꺼내지 않는다(eslint 도 android · ios · docs/game 은 무시한다).
// 안드로이드 매니페스트 · games-ids.xml 은 늘 꺼낸다 — verify-play-cloud 가 Play 게임즈 ID 자리를 둘 다 읽어, 네이티브를 안 건드린 커밋이 모두 이 단계에서 깨졌다(2026-12-21)
// art-gen 은 단언이 읽는 작은 설정(anim-layout.json 등)만 — 256KB 넘는 원화 · 모델은 뺀다. android/ 는 Gradle 단계 때만
// 사이트 · 문서 중 단언이 읽는 것만 꺼낸다: docs/rates.html(verify-payments 가 export-rates-page --check 로 견준다)
const PLAY_IDS_FILES = new Set(["android/app/src/main/AndroidManifest.xml", "android/app/src/main/res/values/games-ids.xml"]);
const skipFile = (path, size, android) =>
  (path.startsWith("docs/") && path !== "docs/rates.html") || path.startsWith("ios/") || (!android && path.startsWith("android/") && !PLAY_IDS_FILES.has(path)) || (path.startsWith("art-gen/") && size > 262_144);
// Gradle 만 깨뜨릴 수 있는 경로 — 이게 바뀐 푸시만 Gradle 단계를 돈다
const ANDROID_PATHS = /^(android\/|capacitor\.config\.ts$|package(-lock)?\.json$|\.github\/workflows\/android\.yml$)/;

const git = (args, opts = {}) => {
  const r = spawnSync("git", args, { cwd: ROOT, encoding: "utf8", maxBuffer: 256 << 20, ...opts });
  if (r.status !== 0) throw new Error(`git ${args.join(" ")}: ${r.stderr || r.stdout}`);
  return r.stdout;
};
const gitOk = (args) => spawnSync("git", args, { cwd: ROOT, encoding: "utf8" }).status === 0;
/** Gradle 통과 표 — 트리의 네이티브 입력(ANDROID_PATHS) 블롭만 해시한다. 웹 파일만 다른 트리는 같은 표를 쓴다 */
const androidMark = (tree) => join(PASSED, `native-${createHash("sha1").update(git(["ls-tree", "-r", tree, "--", "android", "capacitor.config.ts", "package.json", "package-lock.json", ".github/workflows/android.yml"])).digest("hex")}.android`);

// --install: 훅을 깐다. --quiet 는 package.json "prepare"(npm install · npm ci 때마다)에서 부르는 모드 —
// CI 러너 · git 저장소가 아닌 곳(패키지 압축본)은 조용히 건너뛰고, 어떤 경우에도 npm install 을 실패시키지 않는다.
// 그래서 새로 클론한 PC 도 npm install 한 번이면 훅이 깔린다(2026-10-29)
function install(quiet = false) {
  if (quiet && (process.env.CI || !gitOk(["rev-parse", "--git-dir"]))) return;
  const hooksDir = git(["rev-parse", "--git-path", "hooks"]).trim();
  const hook = resolve(ROOT, hooksDir, "pre-push");
  if (existsSync(hook) && !readFileSync(hook, "utf8").includes("ci-local.mjs")) {
    console.error(`${hook} 가 이미 있어 덮지 않았어요 — 내용을 보고 직접 합쳐 주세요`);
    if (quiet) return;
    process.exit(1);
  }
  if (quiet && existsSync(hook)) return;   // 이미 깔림
  writeFileSync(hook, `#!/bin/sh\n# scripts/ci-local.mjs --install 이 만든 훅 — 푸시할 커밋 트리로 CI(check.yml · Android Gradle) 단계를 먼저 돌린다\nexec node "$(git rev-parse --show-toplevel)/scripts/ci-local.mjs" --pre-push "$@"\n`);
  try { chmodSync(hook, 0o755); } catch { /* Windows */ }
  console.log(`설치: ${hook}`);
}

// check.yml 의 run 단계(npm ci 제외)를 순서대로
function checkSteps(dir) {
  const yml = readFileSync(join(dir, ".github/workflows/check.yml"), "utf8");
  const steps = [];
  let name = "";
  for (const line of yml.split(/\r?\n/)) {
    const n = line.match(/^\s*-\s*name:\s*(.+)$/);
    if (n) { name = n[1].trim(); continue; }
    const r = line.match(/^\s*run:\s*(.+)$/);
    if (r && !/^npm (ci|install)\b/.test(r[1].trim())) steps.push({ name, cmd: r[1].trim() });
  }
  if (steps.length === 0) throw new Error("check.yml 에서 run 단계를 못 찾았어요");
  return steps;
}

// Pages 산출물 — index.html 이 가리키는 assets/ 가 트리에 다 있는가 (docs 가 바뀐 커밋만). 공개판 docs/game · 테스트판 docs/qa(2026-12-22)
function checkPagesTree(tree, files) {
  return ["game", "qa"].filter((site) => files.has(`docs/${site}/index.html`)).flatMap((site) => {
    const html = git(["show", `${tree}:docs/${site}/index.html`]);
    const refs = [...html.matchAll(new RegExp(`(?:src|href)="(?:\\./|/baram-bullets/${site}/)?(assets/[^"?#]+)"`, "g"))].map((m) => `docs/${site}/${m[1]}`);
    // 나눠 받는 조각(lazy import · 미리 받기 목록)은 index.html 이 아니라 진입 JS 안에 이름만 있다 — .js 를 따라가며 그 안의 "assets/…" · "./…" 도 견준다.
    //   index.html 만 보면 조각 하나가 hunk 커밋에서 빠져도 통과하고, 그 화면만 빈 채로 사이트에 올라갔다(2026-12-30 준카소 피드백 7/7-1)
    const from = new Map(refs.map((r) => [r, "index.html"])), queue = refs.filter((r) => r.endsWith(".js") && files.has(r));
    while (queue.length) {
      const js = queue.shift();
      for (const m of git(["show", `${tree}:${js}`]).matchAll(/["'`](?:\.\/|assets\/)([\w.-]+\.(?:js|css))["'`]/g)) {
        const p = `docs/${site}/assets/${m[1]}`;
        if (from.has(p)) continue;
        from.set(p, js.split("/").pop());
        if (p.endsWith(".js") && files.has(p)) queue.push(p);
      }
    }
    return [...from].filter(([p]) => !files.has(p)).map(([p, by]) => `Pages: ${site}/${by} 이 가리키는 ${p} 가 커밋에 없어요`);
  });
}

/** base..rev 에서 바뀐 파일 중 Gradle 만 깨뜨릴 수 있는 것. base 를 모르면 origin/main 과의 갈림점 */
function nativeChanges(rev, base) {
  let from = base && !/^0+$/.test(base) && gitOk(["cat-file", "-e", `${base}^{commit}`]) ? base : null;
  if (!from && gitOk(["rev-parse", "--verify", "-q", "origin/main"])) from = git(["merge-base", rev, "origin/main"]).trim();
  if (!from) return [];
  return git(["diff", "--name-only", from, rev]).split(/\r?\n/).filter((f) => ANDROID_PATHS.test(f));
}

// 사이트 시차 — main 에 올라가는 커밋에서 마지막 docs/game 빌드 뒤에 게임 소스가 바뀌었으면 알린다(막지는 않는다:
// 코드를 먼저 올려 CI 를 보고 사이트를 뒤에 올리는 순서도 쓰기 때문). 맞추는 법: node scripts/build-pages-head.mjs
const SITE_SOURCES = ["src", "public", "index.html", "vite.config.ts", "web-frame-css.ts", "package.json", "package-lock.json"];
function warnSiteLag(rev) {
  const lastBuild = git(["log", "-1", "--format=%H", rev, "--", "docs/game"]).trim();
  if (!lastBuild) return;
  const behind = git(["log", "--format=%h %s", `${lastBuild}..${rev}`, "--", ...SITE_SOURCES]).trim().split(/\r?\n/).filter(Boolean);
  if (behind.length === 0) return;
  console.log(`ci-local: ⚠ 사이트(docs/game)가 게임 소스보다 커밋 ${behind.length}개 뒤예요 — 배포된 게임엔 아직 안 보여요`);
  for (const l of behind.slice(0, 3)) console.log(`          · ${l.slice(0, 90)}`);
  console.log("          맞추기: node scripts/build-pages-head.mjs 후 다시 푸시");
}

const run = (cmd, cwd, extraEnv = {}) => new Promise((done) => {
  const t0 = Date.now();
  const p = spawn(cmd, { cwd, shell: true, env: { ...process.env, CI: "true", FORCE_COLOR: "0", ...extraEnv } });
  let out = "";
  p.stdout.on("data", (d) => { out += d; });
  p.stderr.on("data", (d) => { out += d; });
  p.on("close", (code) => done({ code, out, sec: ((Date.now() - t0) / 1000).toFixed(0) }));
});

/** 이 PC 의 Android SDK — 없으면 null (Gradle 단계를 건너뛴다) */
function androidSdk() {
  const cands = [process.env.ANDROID_HOME, process.env.ANDROID_SDK_ROOT, process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA, "Android", "Sdk")].filter(Boolean);
  try {
    const m = readFileSync(join(ROOT, "android", "local.properties"), "utf8").match(/^sdk\.dir=(.+)$/m);
    if (m) cands.unshift(m[1].trim().replace(/\\:/g, ":").replace(/\\\\/g, "\\"));
  } catch { /* 없음 */ }
  return cands.find((d) => existsSync(join(d, "platforms"))) ?? null;
}

const gradlew = (dir) => (process.platform === "win32" ? `"${join(dir, "android", "gradlew.bat")}"` : "./gradlew");   // Windows cmd 는 cwd 의 gradlew.bat 을 못 찾는다

// android.yml debug-apk 잡: native:sync:qa(QA 웹 빌드 + cap sync) → gradlew assembleDebug
async function gradleSteps(dir) {
  const sdk = androidSdk();
  const java = spawnSync(process.platform === "win32" ? "java.exe" : "java", ["-version"], { encoding: "utf8" });
  if (!sdk || java.status !== 0) {
    console.log(`  --   Android Gradle (이 PC 에 ${!sdk ? "Android SDK" : "JDK"} 가 없어 건너뜀 — CI 가 잡는다)`);
    return [];
  }
  const steps = [
    { name: "Android: QA 웹 빌드", cmd: "node node_modules/vite/bin/vite.js build", cwd: dir, env: { VITE_QA_BUILD: "true" } },
    { name: "Android: cap sync android", cmd: "node node_modules/@capacitor/cli/bin/capacitor sync android", cwd: dir },
    { name: "Android: gradlew assembleDebug", cmd: `${gradlew(dir)} assembleDebug --no-daemon -q`, cwd: join(dir, "android"), expect: "app/build/outputs/apk/debug/app-debug.apk" },
    // release-aab 잡(키가 있을 때만 CI 에서 돈다): 플래그 없는 웹 빌드 → sync → bundleRelease.
    // 출시 빌드만 R8(minifyEnabled · shrinkResources)을 돌려 디버그가 통과해도 깨질 수 있다 — 키 없이 서명 안 한 번들로 컴파일 · 축소까지 본다
    { name: "Android: 출시 웹 빌드", cmd: "node node_modules/vite/bin/vite.js build", cwd: dir },
    { name: "Android: cap sync android (출시)", cmd: "node node_modules/@capacitor/cli/bin/capacitor sync android", cwd: dir },
    { name: "Android: gradlew bundleRelease (R8 · 서명 없이)", cmd: `${gradlew(dir)} bundleRelease --no-daemon -q`, cwd: join(dir, "android"), expect: "app/build/outputs/bundle/release/app-release.aab" },
  ];
  const results = [];
  for (const s of steps) {
    if (s.cwd.endsWith("android")) writeFileSync(join(s.cwd, "local.properties"), `sdk.dir=${sdk.replace(/\\/g, "/")}\n`);
    const r = await run(s.cmd, s.cwd, s.env);
    if (r.code === 0 && s.expect && !existsSync(join(s.cwd, s.expect))) {
      r.code = 1; r.out += `\n${s.expect} 가 안 나왔어요`;
    }
    results.push({ s, r });
    if (r.code !== 0) break;
  }
  return results;
}

const MAIN_LOCK = join(WORK, "main-push.lock");
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === "EPERM"; } };
/** main 푸시 잠금을 잡는다 — 다른 세션이 잡고 있으면 기다린다. 놓은 뒤 20초는 그 세션의 푸시(팩 보내기)가 끝나도록 더 기다린다. 죽은 세션 · 30분 넘은 잠금은 걷는다 */
async function lockMainPush() {
  mkdirSync(WORK, { recursive: true });
  let told = false;
  for (;;) {
    try { writeFileSync(MAIN_LOCK, JSON.stringify({ pid: process.pid, at: Date.now() }), { flag: "wx" }); return; }
    catch (e) { if (e.code !== "EEXIST") throw e; }
    let text = "", held = null;
    try { text = readFileSync(MAIN_LOCK, "utf8"); held = JSON.parse(text); } catch { held = null; }
    const stale = !held || (held.released ? Date.now() - held.released > 20_000 : !alive(held.pid) || Date.now() - held.at > 30 * 60_000);
    if (stale) {
      try { if (readFileSync(MAIN_LOCK, "utf8") === text) rmSync(MAIN_LOCK, { force: true }); } catch { /* 이미 걷힘 */ }
      continue;
    }
    if (!told) { console.log(`ci-local: 다른 세션이 main 에 올리는 중이에요(pid ${held.pid}) — 끝날 때까지 기다립니다`); told = true; }
    await sleep(3000);
  }
}
/** 놓는다 — pushed = 이 검사 뒤에 푸시가 이어진다(다음 세션은 20초 더 기다린다) */
function unlockMainPush(pushed) {
  try {
    const held = JSON.parse(readFileSync(MAIN_LOCK, "utf8"));
    if (held.pid !== process.pid) return;
    if (pushed) writeFileSync(MAIN_LOCK, JSON.stringify({ ...held, released: Date.now() }));
    else rmSync(MAIN_LOCK, { force: true });
  } catch { /* 없음 */ }
}
/** 원격 main 이 푸시가 기대한 자리(expected)에서 움직였으면 지금 끝 해시. 모르면(네트워크) null — 그냥 검사한다 */
function remoteMainMoved(remote, expected) {
  if (!remote || !expected || /^0+$/.test(expected)) return null;
  const r = spawnSync("git", ["ls-remote", remote, "refs/heads/main"], { cwd: ROOT, encoding: "utf8", timeout: 30_000 });
  const tip = r.status === 0 ? r.stdout.trim().split(/\s+/)[0] : "";
  return tip && tip !== expected ? tip : null;
}

/** 커밋의 package.json 이 부르는데 연결한 node_modules 에 없는 패키지 */
function missingDeps(dir) {
  const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
  return Object.keys({ ...pkg.dependencies, ...pkg.devDependencies }).filter((name) => !existsSync(join(ROOT, "node_modules", name, "package.json")));
}

function cleanup(dir) {
  if (!existsSync(dir)) return;
  const nm = join(dir, "node_modules");
  try { if (lstatSync(nm).isSymbolicLink()) unlinkSync(nm); } catch { /* 없음 */ }
  let stillLinked = false;
  try { lstatSync(nm); stillLinked = true; } catch { /* 떼어짐 */ }
  if (stillLinked) { console.error(`정션이 안 떨어져 ${dir} 를 남겨 둡니다(원본 node_modules 보호)`); return; }
  if (!existsSync(join(ROOT, "node_modules", ".bin"))) console.error("경고: 원본 node_modules/.bin 이 없어요 — npm rebuild --ignore-scripts");
  try { rmSync(dir, { recursive: true, force: true, maxRetries: 6, retryDelay: 500 }); }   // Gradle 이 막 놓은 파일 잠금
  catch (e) { console.error(`임시 폴더를 다 못 지웠어요(다음 실행이 덮어씀): ${dir} — ${e.code ?? e.message}`); }
}

async function checkTree(rev, { android = false } = {}) {
  const tree = git(["rev-parse", `${rev}^{tree}`]).trim();
  const label = `${rev.slice(0, 12)} (트리 ${tree.slice(0, 8)})`;
  const webDone = existsSync(join(PASSED, tree));
  const mark = androidMark(tree);
  const androidDone = !android || existsSync(mark);
  if (webDone && androidDone) { console.log(`ci-local: ${label} 는 이미 통과${android ? " (Gradle 포함)" : ""}`); return true; }
  const entries = git(["ls-tree", "-r", "-l", "-z", tree]).split("\0").filter(Boolean).map((e) => {
    const tab = e.indexOf("\t");
    return { path: e.slice(tab + 1), size: Number(e.slice(0, tab).trim().split(/\s+/)[3]) || 0 };
  });
  const files = new Set(entries.map((e) => e.path));
  const dir = join(WORK, `run-${tree.slice(0, 12)}-${process.pid}`);
  cleanup(dir);
  mkdirSync(dir, { recursive: true });
  const t0 = Date.now();
  try {
    // 공유 인덱스를 건드리지 않게 임시 인덱스로 꺼낸다
    const idx = join(WORK, `index-${process.pid}`);
    const env = { ...process.env, GIT_INDEX_FILE: idx };
    git(["read-tree", tree], { env });
    const want = entries.filter((e) => !skipFile(e.path, e.size, android)).map((e) => e.path).join("\0");
    git(["checkout-index", "-f", "-z", "--stdin", `--prefix=${dir.replace(/\\/g, "/")}/`], { env, input: want });
    rmSync(idx, { force: true });

    const problems = [];
    // node_modules 는 작업 트리 것을 빌려 쓴다 — 커밋의 의존성 파일이 작업 트리와 다르면 로컬은 통과해도 CI 의 npm ci · 빌드가 깨진다(2026-12-22 점검 7/7-3)
    // 줄 끝(CRLF · LF)만 다른 건 같다고 본다 — npm 이 다시 쓴 파일과 autocrlf 로 꺼낸 파일이 줄 끝만 달라 매번 막히지 않게
    const depsText = (base, f) => (existsSync(join(base, f)) ? readFileSync(join(base, f), "utf8").replace(/\r\n/g, "\n") : null);
    const sameDeps = ["package.json", "package-lock.json"].every((f) => depsText(dir, f) === depsText(ROOT, f));
    if (!sameDeps) problems.push("커밋의 의존성이 작업 트리와 달라요. 두 파일을 커밋에 넣거나 npm ci 후 다시");
    // 깔린 패키지도 본다(2026-12-31) — 워크트리들이 원본 체크아웃의 node_modules 를 정션으로 같이 쓰는데, 예전 브랜치의 원본에서 npm install 하면
    // 새 의존성이 지워진다(12-30 three 가 그렇게 빠져 tsc 가 "Cannot find module 'three'" 로만 깨졌다). 이름과 고치는 법을 바로 보인다
    const missing = sameDeps ? missingDeps(dir) : [];
    if (missing.length) problems.push(`node_modules 에 ${missing.slice(0, 6).join(" · ")}${missing.length > 6 ? " …" : ""} 가 없어요 — 공용 node_modules 를 예전 package.json 으로 다시 깐 것 같아요. 이 작업 트리에서 npm install 후 다시`);
    symlinkSync(join(ROOT, "node_modules"), join(dir, "node_modules"), "junction");

    const results = [];
    if (!webDone && sameDeps && !missing.length) {
      problems.push(...checkPagesTree(tree, files));
      const steps = checkSteps(dir);
      // 타입 · 린트 · 단언은 서로 독립 — 같이 돌리고, 출시 번들 · 번들 크기 검사는 웹 빌드 뒤에(같이 돌면 빈 dist 를 본다)
      const after = steps.filter((s) => /check-release-build|check-bundle-size/.test(s.cmd));
      const first = steps.filter((s) => !after.includes(s));
      results.push(...await Promise.all(first.map(async (s) => ({ s, r: await run(s.cmd, dir) }))));
      const webBuild = results.find(({ s }) => /\bbuild\b/.test(s.cmd));
      const built = !webBuild || webBuild.r.code === 0;
      for (const s of after) {
        if (built) results.push({ s, r: await run(s.cmd, dir) });
        else console.log(`  --   ${s.name} (웹 빌드가 깨져 건너뜀)`);
      }
    }
    const webOk = sameDeps && !missing.length && (webDone || (problems.length === 0 && results.every(({ r }) => r.code === 0)));
    let gradleRan = false;
    if (android && !androidDone) {
      if (webOk) { const g = await gradleSteps(dir); gradleRan = g.length > 0; results.push(...g); }
      else console.log("  --   Android Gradle (웹 검사가 깨져 건너뜀)");
    }
    for (const { s, r } of results) {
      console.log(`  ${r.code === 0 ? "ok  " : "FAIL"} ${s.name} (${r.sec}s)`);
      if (r.code !== 0) problems.push(`${s.name} — ${s.cmd}\n${r.out.trim().split(/\r?\n/).slice(-25).join("\n")}`);
    }
    if (problems.length) {
      console.error(`\nci-local: ${label} — CI 에서 깨질 커밋이에요. 푸시를 멈춥니다\n`);
      for (const p of problems) console.error(`✗ ${p}\n`);
      console.error("작업 트리가 아니라 커밋 트리로 돌렸어요 — hunk 커밋이면 git show HEAD 로 줄 자리를 확인하세요");
      return false;
    }
    mkdirSync(PASSED, { recursive: true });
    if (!webDone) writeFileSync(join(PASSED, tree), `${new Date().toISOString()} ${rev}\n`);
    if (gradleRan) writeFileSync(mark, `${new Date().toISOString()} ${rev}\n`);
    console.log(`ci-local: ${label} 통과${gradleRan ? " (Gradle 포함)" : ""} (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
    return true;
  } finally {
    cleanup(dir);
  }
}

let mainLocked = false;
async function main() {
  const args = process.argv.slice(2);
  if (args.includes("--install")) {
    try { install(args.includes("--quiet")); } catch (e) { if (!args.includes("--quiet")) throw e; }
    return;
  }
  const force = args.includes("--android");
  // [rev, base] — base 는 원격에 이미 있는 커밋(Gradle 판단용)
  let pairs = args.filter((a) => !a.startsWith("--")).map((r) => [r, null]);
  if (args.includes("--pre-push")) {
    const input = readFileSync(0, "utf8");
    const lines = input.split(/\r?\n/).map((l) => l.trim().split(/\s+/)).filter((p) => p.length >= 4 && !/^0+$/.test(p[1]));
    pairs = lines.map((p) => [p[1], p[3]]);
    if (pairs.length === 0) return;
    for (const p of lines) if (p[2] === "refs/heads/main") warnSiteLag(p[1]);
    const toMain = lines.find((p) => p[2] === "refs/heads/main");
    if (toMain) {
      await lockMainPush();
      const moved = remoteMainMoved(args[args.indexOf("--pre-push") + 1], toMain[3]);
      if (moved) {
        unlockMainPush(false);
        console.error(`ci-local: 원격 main 이 그새 ${moved.slice(0, 12)} 로 움직였어요 — 검사해도 거절되니 git fetch · rebase origin/main 후 다시 푸시하세요`);
        process.exit(1);
      }
      mainLocked = true;
    }
  }
  if (pairs.length === 0) pairs = [["HEAD", null]];
  const trees = new Map();
  for (const [r, base] of pairs) {
    const tree = git(["rev-parse", `${r}^{tree}`]).trim();
    const native = force ? ["--android"] : nativeChanges(r, base);
    const prev = trees.get(tree);
    trees.set(tree, { rev: r, android: (prev?.android ?? false) || native.length > 0, why: prev?.why ?? native });
  }
  let ok = true;
  process.on("exit", () => { if (mainLocked) unlockMainPush(ok); });   // 검사가 깨져도 · 예외로 끝나도 놓는다
  for (const { rev, android, why } of trees.values()) {
    if (android) console.log(`ci-local: 네이티브 쪽 변경(${why.slice(0, 4).join(" · ")}${why.length > 4 ? " …" : ""}) — Android Gradle 단계도 돈다`);
    ok = (await checkTree(rev, { android })) && ok;
  }
  process.exit(ok ? 0 : 1);
}

main().catch((e) => { console.error(`ci-local: ${e.message}`); process.exit(1); });
