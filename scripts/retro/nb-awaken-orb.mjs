// 변신 구슬 그림(2026-12-28, 사용자: "조금더 이쁜 ICON을 캐릭터 위쪽에 추가해서 자연스럽게 채울순 없을까") — 나노바나나 3 (Google Gemini) 한 장
//
//   node scripts/retro/nb-awaken-orb.mjs [capture.png]
//
// capture 를 주면 vendor 원본(webp)을 갈아 끼우고 굽는다. 없으면 vendor 원본으로 다시 굽는다.
// 원본은 초록(#00FF00) 바탕 1024 정사각, 금 테 유리 구슬 하나. 유리 원은 가운데 (512, 519) 반지름 236.
// 결과 둘은 같은 그림이라 테가 똑같다:
//   public/ui/awaken/orb-full.png  — 보랏빛 기운이 가득 찬 구슬
//   public/ui/awaken/orb-empty.png — 유리 안만 어두운 빈 구슬
// battleSlim1228.css 가 empty 위에 full 을 아래부터 게이지만큼 잘라 얹어 유리 안이 차오른다(유리 위아래 16.85% · 83.15%).
import sharp from "sharp";
import { mkdirSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const SRC = resolve("scripts/retro/vendor/nanobanana/awaken-orb.webp");
const OUT = resolve("public/ui/awaken");
const GLASS = { cx: 512, cy: 519, r: 236 };
const HALF = 356;                  // 유리 가운데를 기준으로 자른 정사각(깃털 · 초승달까지 들어간다)
const SIZE = 168;                  // 화면 56px 의 3배

const capture = process.argv[2];
if (capture) {
  await sharp(capture).removeAlpha().webp({ quality: 94 }).toFile(SRC);
  console.log("vendor <-", capture);
}
if (!existsSync(SRC)) throw new Error(`원본이 없다: ${SRC}`);

const { data, info } = await sharp(SRC).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width, H = info.height;
const full = Buffer.alloc(W * H * 4), empty = Buffer.alloc(W * H * 4);
for (let y = 0; y < H; y += 1) {
  for (let x = 0; x < W; x += 1) {
    const i = (y * W + x) * 3, o = (y * W + x) * 4;
    let r = data[i], g = data[i + 1], b = data[i + 2];
    // 초록 바탕 빼기 — 초록이 빨강 · 파랑보다 얼마나 센가로 투명도, 가장자리 초록 번짐은 눌러 준다
    const spill = g - Math.max(r, b);
    const a = spill >= 90 ? 0 : spill <= 25 ? 255 : Math.round(255 * (90 - spill) / 65);
    if (spill > 0) g = Math.max(r, b);
    full[o] = r; full[o + 1] = g; full[o + 2] = b; full[o + 3] = a;
    // 빈 구슬 — 유리 안만 밝기를 남긴 어두운 남보라(소용돌이 결은 희미하게 보인다), 테두리 3px 은 섞는다
    const d = Math.hypot(x - GLASS.cx, y - GLASS.cy), k = Math.min(1, Math.max(0, (GLASS.r - d) / 3));
    const lum = 0.3 * r + 0.59 * g + 0.11 * b;
    const er = 20 + lum * 0.26, eg = 14 + lum * 0.2, eb = 36 + lum * 0.36;
    empty[o] = Math.round(r + (er - r) * k); empty[o + 1] = Math.round(g + (eg - g) * k); empty[o + 2] = Math.round(b + (eb - b) * k); empty[o + 3] = a;
  }
}
mkdirSync(OUT, { recursive: true });
const crop = { left: GLASS.cx - HALF, top: GLASS.cy - HALF, width: HALF * 2, height: HALF * 2 };
for (const [name, buf] of [["orb-full", full], ["orb-empty", empty]]) {
  await sharp(buf, { raw: { width: W, height: H, channels: 4 } }).extract(crop).resize(SIZE, SIZE, { kernel: "lanczos3" }).png({ compressionLevel: 9 }).toFile(resolve(OUT, `${name}.png`));
}
console.log("nb-awaken-orb:", OUT, `유리 위 ${((GLASS.cy - GLASS.r - crop.top) / crop.height * 100).toFixed(2)}% · 아래 ${((GLASS.cy + GLASS.r - crop.top) / crop.height * 100).toFixed(2)}%`);
