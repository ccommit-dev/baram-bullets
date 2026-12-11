// 상점 캐릭터 · 코스튬 상품 그림 (2026-12-11, 사용자: "상점 패키지 쪽에 코스튬 최신회 리소스로 수정").
//   옛 그림은 비버 옷(flat/ui/shop/char-<id>.png)이었다. 지금 팩의 주인공 외형 시트(hero/idle-<시트>.webp, 6칸)의 대기 첫 칸을
//   점 1배로 되돌려 22 × 22 칸 가운데 아래에 놓고 3배로 키운다 — 게임에서 입는 바로 그 모습.
//   결과는 icons/shop-char-<id>.png, manifest 의 ui/shop/char-<id>.png 줄만 그쪽으로 돌린다(build-flat-ui 는 flat/ 줄만 다시 구워 덮지 않는다).
//   node scripts/retro/shop-costumes.mjs
import sharp from "sharp";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../.."), PACK = join(ROOT, "public", "skinpacks", "retro");
const FRAMES = 6, DOT = 4, N = 22, UP = 3;   // 칸 22 점 × 3 = 66px
const m = JSON.parse(readFileSync(join(PACK, "manifest.json"), "utf8"));
const raw = readFileSync(join(PACK, "manifest.json"), "utf8");
let text = raw;
for (const id of ["obsidian", "dawn", "ember", "frost"]) {
  const sheet = join(PACK, m.hero["idle-" + id]);   // idle-frost → hero/idle-sword-frost.webp 처럼 팩이 고른 시트
  const meta = await sharp(sheet).metadata(), fw = Math.floor(meta.width / FRAMES);
  // 시트 점은 4픽셀 — 칸을 점 하나 = 1픽셀로 되돌린 뒤 잘라 낸다(점 격자가 어긋나지 않게 자르기 전에 줄인다)
  const H4 = Math.floor(meta.height / DOT) * DOT;
  const cell = await sharp(sheet).extract({ left: 0, top: 0, width: Math.floor(fw / DOT) * DOT, height: H4 }).resize(Math.floor(fw / DOT), H4 / DOT, { kernel: "nearest" }).png().toBuffer();
  const t = await sharp(cell).trim({ threshold: 1 }).png().toBuffer({ resolveWithObject: true });
  const w = t.info.width, h = t.info.height;
  if (w > N - 2 || h > N - 2) throw new Error(id + " 그림이 칸보다 크다 " + w + "×" + h);
  const out = await sharp({ create: { width: N, height: N, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: t.data, left: Math.floor((N - w) / 2), top: N - 1 - h }])
    .png().toBuffer();
  const file = "icons/shop-char-" + id + ".png";
  await sharp(out).resize(N * UP, N * UP, { kernel: "nearest" }).png().toFile(join(PACK, file));
  const key = `"ui/shop/char-${id}.png": `;
  const at = text.indexOf(key);
  if (at < 0) throw new Error("manifest 에 " + key + " 없음");
  const end = text.indexOf(",", at);
  text = text.slice(0, at) + key + JSON.stringify(file) + text.slice(end);
  console.log(id, "←", m.hero["idle-" + id], w + "×" + h);
}
if (text !== raw) writeFileSync(join(PACK, "manifest.json"), text);
