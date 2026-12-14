// 보물 상자 아이콘 = 사용자 나노바나나 2 시안 36 의 황금 상자 — 상점 상자 카드 · 성문 방어 보상 상자 두 자리(64², 경로 그대로)
// vendor/nanobanana/hunter/ui/chest.png 는 원본을 4.7px = 1점 k-centroid 로 줄여 둔 것. 여기선 아이콘 그림 문법(icon-style: 팔레트 · 잉크 외곽선 · 그림자)만 입힌다.
//   node scripts/retro/nb-hunter-chest.mjs
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { styleRaw } from "./icon-style.mjs";
const sharp = createRequire(import.meta.url)("sharp");
const HERE = dirname(fileURLToPath(import.meta.url)), OUT = join(resolve(HERE, "../.."), "public/skinpacks/retro/flat/ui"), N = 64;
const { data: t, info: ti } = await sharp(join(HERE, "vendor/nanobanana/hunter/ui/chest.png")).ensureAlpha().trim({ threshold: 1 }).raw().toBuffer({ resolveWithObject: true });
const px = Buffer.alloc(N * N * 4), left = Math.round((N - ti.width) / 2), top = N - 3 - ti.height;   // 둘레 2점은 외곽선 · 그림자 자리
for (let y = 0; y < ti.height; y += 1) t.copy(px, ((top + y) * N + left) * 4, y * ti.width * 4, (y + 1) * ti.width * 4);
styleRaw(px, N, N, { minSpeck: 3 });
for (const to of ["shop/chest-closed.png", "attendance/event-chest.png"]) await sharp(px, { raw: { width: N, height: N, channels: 4 } }).png().toFile(join(OUT, to));
console.log("chest", ti.width + "x" + ti.height, "→", N + "²");
