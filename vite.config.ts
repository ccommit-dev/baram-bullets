import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { webFrameCss } from "./web-frame-css";
import { createHash } from "node:crypto";
import { execSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, resolve, relative, isAbsolute } from "node:path";

// 빌드 표기(2026-12-30 라이브 점검 6번: 설정에 "2026.10" 이 박혀 있었다) — package.json 판 번호(안드로이드 versionName 과 같은 값) · 그 커밋 날짜.
//   벽시계 대신 커밋 날짜라 같은 커밋을 다시 빌드해도 번들이 같다. git 이 없는 곳에선 오늘 날짜
const PKG_VERSION = (JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8")) as { version: string }).version;
const BUILD_DATE = (() => { try { return execSync("git log -1 --format=%cs", { encoding: "utf8", cwd: fileURLToPath(new URL(".", import.meta.url)) }).trim(); } catch { return new Date().toISOString().slice(0, 10); } })();

// Only alias byte-identical pixel monster sheets. Source assets stay intact;
// the same list drives runtime URL resolution and output-only deduplication.
const ROOT = fileURLToPath(new URL(".", import.meta.url));
const pixelDir = join(ROOT, "public/titans/anim-px/monsters");
const celDir = join(ROOT, "public/titans/anim/monsters");
const samePixelMonsters = readdirSync(pixelDir, { withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name.endsWith(".webp"))
  .map((entry) => entry.name)
  .filter((name) => existsSync(join(celDir, name)) && readFileSync(join(pixelDir, name)).equals(readFileSync(join(celDir, name))))
  .sort();
const pub = join(ROOT, "public");
const pixelFallbacks: string[] = [];
for (const dir of ["anim", "mounts", "gear", "backgrounds"]) {
  for (const file of readdirSync(join(pub, "titans", dir), { recursive: true, encoding: "utf8" })) {
    if (/\.(png|webp)$/.test(file) && !existsSync(join(pub, "titans", dir + "-px", file)))
      pixelFallbacks.push(`titans/${dir}/${file.replaceAll("\\", "/")}`);
  }
}
const aliases: Record<string, string> = {};
const heroDir = "skinpacks/retro/hero";
const sheets = new Map<string, string>();
for (const name of readdirSync(join(pub, heroDir)).filter(n => n.endsWith(".webp")).sort()) {
  const path = heroDir + "/" + name;
  const hash = createHash("sha256").update(readFileSync(join(pub, path))).digest("hex");
  const first = sheets.get(hash);
  if (first) aliases[path] = first;
  else sheets.set(hash, path);
}
const monDir = "titans/generated/monsters";
for (const name of readdirSync(join(pub, monDir)).filter(n => n.endsWith("-defeat.png"))) {
  const path = monDir + "/" + name, hit = path.replace(/-defeat\.png$/, "-hit.png");
  if (existsSync(join(pub, hit)) && readFileSync(join(pub, path)).equals(readFileSync(join(pub, hit)))) aliases[path] = hit;
}
function dedupeAssets() {
  let outDir = "";
  return {
    name: "dedupe-game-assets",
    apply: "build" as const,
    configResolved(config: { root: string; build: { outDir: string } }) { outDir = resolve(config.root, config.build.outDir); },
    writeBundle() {
      const rel = relative(pub, outDir);
      if (!rel || (!isAbsolute(rel) && !rel.startsWith(".."))) throw new Error("Refusing to prune public source files");
      const files = { ...aliases };
      for (const name of samePixelMonsters) files["titans/anim-px/monsters/" + name] = "titans/anim/monsters/" + name;
      const manifest = join(outDir, "skinpacks/retro/manifest.json");
      if (existsSync(manifest)) {
        const raw = readFileSync(manifest, "utf8");
        writeFileSync(manifest, raw.replace(/"hero\/[^"]+\.webp"/g, value => {
          const canonical = aliases["skinpacks/retro/" + JSON.parse(value)];
          return canonical ? JSON.stringify(canonical.slice("skinpacks/retro/".length)) : value;
        }));
      }
      for (const [path, to] of Object.entries(files)) {
        const duplicate = join(outDir, path), canonical = join(outDir, to);
        if (!existsSync(duplicate)) continue;
        if (!existsSync(canonical) || !readFileSync(duplicate).equals(readFileSync(canonical))) throw new Error("Invalid asset alias: " + path);
        unlinkSync(duplicate);
      }
    },
  };
}

export default defineConfig({
  // Pages 는 둘(2026-12-22): 공개판 docs/game(/game/) · 테스트판 docs/qa(PAGES_DIR=qa → /qa/). scripts/build-pages-head.mjs 가 둘 다 만든다
  base: process.env.GITHUB_PAGES === "true" ? `/baram-bullets/${process.env.PAGES_DIR ?? "game"}/` : "/",
  plugins: [react(), dedupeAssets()],
  define: {
    __IDENTICAL_PIXEL_MONSTERS__: JSON.stringify(samePixelMonsters),
    __PIXEL_FALLBACKS__: JSON.stringify(pixelFallbacks),
    __ASSET_ALIASES__: JSON.stringify(aliases),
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
