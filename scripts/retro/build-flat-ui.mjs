// 부분 굽기: 기본 팩(retro)의 ui/ 낱장 아이콘만 다시 도트화한다(전체 make-retro-pack 은 900여 파일을 다시 쓴다).
// manifest 가 flat/ui/… 로 가리키는 파일만 — 받은 도트(icons/)로 덮인 칸은 건드리지 않는다.  node scripts/retro/build-flat-ui.mjs
import sharp from "sharp";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { flatImage, isUiIcon, UI_ICON_COLOURS, UI_ICON_DOTS } from "./flat.mjs";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../.."), PUB = join(ROOT, "public"), OUT = join(PUB, "skinpacks", "retro");
const m = JSON.parse(readFileSync(join(OUT, "manifest.json"), "utf8"));
let n = 0;
for (const [path, to] of Object.entries(m.files)) {
  if (to !== "flat/" + path || !isUiIcon(path)) continue;
  const { width: W, height: H } = await sharp(join(PUB, path)).metadata(), k = Math.min(1, UI_ICON_DOTS / Math.max(W, H));
  await flatImage(PUB, OUT, path, to, Math.max(1, Math.round(W * k)), Math.max(1, Math.round(H * k)), UI_ICON_COLOURS, true);
  n += 1;
}
console.log("build-flat-ui: " + n + " icons · " + UI_ICON_DOTS + " dots");
