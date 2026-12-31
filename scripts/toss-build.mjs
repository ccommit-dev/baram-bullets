/**
 * 앱인토스 번들(.ait) 빌드 (2026-12-31) — npm run build.
 *   VITE_TOSS_BUILD=true 로 vite build(dist) → scripts/toss-slim.mjs 로 100MB 아래로 → ait build 가 dist(apps-in-toss.config.ts 의 webBundleDir)를 묶는다 → dodgebullets.ait
 *   SDK 3.x 부터 ait build 는 빌드 명령을 부르지 않고 묶기만 한다(옛 granite.config 의 web.commands 가 없어졌다). 콘솔이 웹뷰 미니앱에 SDK 3.0.0 이상을 요구한다
 * 결과 dodgebullets.ait 는 콘솔 › 앱 출시 › 등록하기에 올린다
 */
import fs from "node:fs";
import { execSync } from "node:child_process";

const run = (cmd, env = {}) => execSync(cmd, { stdio: "inherit", env: { ...process.env, ...env } });
run("npx vite build --outDir dist --emptyOutDir", { VITE_TOSS_BUILD: "true" });
run("node scripts/toss-slim.mjs dist");
run("npx ait build");
console.log(`dodgebullets.ait ${(fs.statSync("dodgebullets.ait").size / 1e6).toFixed(1)}MB`);
