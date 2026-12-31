/**
 * 앱인토스 번들(.ait) 빌드 (2026-12-31) — npm run build.
 *   npm run build            → ait build (아래 --web 을 granite.config 의 web.commands.build 로 부른다) → dodgebullets.ait
 *   node scripts/toss-build.mjs --web → VITE_TOSS_BUILD=true 로 vite build(dist) 뒤 scripts/toss-slim.mjs 로 100MB 아래로.
 *     ait 는 빌드 전에 dist 를 지우고 이 명령을 부른 뒤 dist/* 를 dist/web 으로 옮겨 묶는다(@apps-in-toss/cli WebBuildStrategy)
 * 결과 dodgebullets.ait 는 콘솔 › 앱 출시 › 등록하기에 올린다
 */
import fs from "node:fs";
import { execSync } from "node:child_process";

const run = (cmd, env = {}) => execSync(cmd, { stdio: "inherit", env: { ...process.env, ...env } });
if (process.argv.includes("--web")) {
  run("npx vite build --outDir dist --emptyOutDir", { VITE_TOSS_BUILD: "true" });
  run("node scripts/toss-slim.mjs dist");
} else {
  run("npx ait build");
  console.log(`dodgebullets.ait ${(fs.statSync("dodgebullets.ait").size / 1e6).toFixed(1)}MB`);
}
