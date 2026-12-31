import { defineConfig } from "@apps-in-toss/web-framework/config";

export default defineConfig({
  // 콘솔 appName과 동일해야 해요.
  appName: "dodgebullets",
  brand: {
    displayName: "초원기사키우기",
    primaryColor: "#e4b657",
    icon: "https://ccommit-dev.github.io/baram-bullets/toss/icon-192.png", // docs/toss/icon-192.png (GitHub Pages) — 콘솔 앱 로고는 store/toss/logo-600.png
  },
  web: {
    host: "localhost",
    port: 5173,
    commands: {
      dev: "vite dev",
      build: "node scripts/toss-build.mjs --web",   // 토스판 빌드 + 번들 줄이기(scripts/toss-build.mjs)
    },
  },
  permissions: [],
  outdir: "dist",
});
