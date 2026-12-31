import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { webFrameCss } from "./web-frame-css";
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

// 빌드 표기(2026-12-30 라이브 점검 6번: 설정에 "2026.10" 이 박혀 있었다) — package.json 판 번호(안드로이드 versionName 과 같은 값) · 그 커밋 날짜.
//   벽시계 대신 커밋 날짜라 같은 커밋을 다시 빌드해도 번들이 같다. git 이 없는 곳에선 오늘 날짜
const PKG_VERSION = (JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8")) as { version: string }).version;
const BUILD_DATE = (() => { try { return execSync("git log -1 --format=%cs", { encoding: "utf8", cwd: fileURLToPath(new URL(".", import.meta.url)) }).trim(); } catch { return new Date().toISOString().slice(0, 10); } })();

export default defineConfig({
  // Pages 는 둘(2026-12-22): 공개판 docs/game(/game/) · 테스트판 docs/qa(PAGES_DIR=qa → /qa/). scripts/build-pages-head.mjs 가 둘 다 만든다
  base: process.env.GITHUB_PAGES === "true" ? `/baram-bullets/${process.env.PAGES_DIR ?? "game"}/` : "/",
  plugins: [react()],
  define: {
    "import.meta.env.VITE_BUILD_LABEL": JSON.stringify(`${PKG_VERSION} · ${BUILD_DATE.replace(/-/g, ".")}`),
    // 첫 화면 오른쪽 아래 판 번호 · 스토어 새 판 비교(game/appUpdate) — 앱 바이너리 판(versionName · CFBundleShortVersionString)과 같은 값
    "import.meta.env.VITE_APP_VERSION": JSON.stringify(PKG_VERSION),
  },
  // PC 웹 세로 기둥 (2026-10-20) — 폭 @media · vw 를 기둥 폭 기준으로 (web-frame-css.ts · src/ui/webFrame.ts)
  css: { postcss: { plugins: [webFrameCss()] } },
  resolve: {
    // @apps-in-toss/plugin-compat ships its own react@18, which would load a
    // second React copy and break hooks.
    dedupe: ["react", "react-dom"],
  },
  optimizeDeps: {
    include: ["react", "react-dom", "react-dom/client"],
    exclude: ["@apps-in-toss/web-framework"],
  },
});
