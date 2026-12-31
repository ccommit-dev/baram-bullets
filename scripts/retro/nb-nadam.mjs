// 나담 활쏘기 3D 그림(2026-12-30, 사용자: "활쏘는 콘텐츠 3D로 바꾸고 리소스 재생성 … 리소스는 나노바나나3 생성") — 나노바나나 3 (Google Gemini Enterprise) 두 장
//
//   node scripts/retro/nb-nadam.mjs [sky.jpg props.jpg]
//
// 캡처를 주면 vendor 원본(webp)을 갈아 끼우고 굽는다. 없으면 vendor 원본으로 다시 굽는다.
//   vendor/nanobanana/nadam/sky.webp   — 21:9 낮 초원 활터 파노라마(1493 × 640). 위 70%(하늘 · 산 · 먼 게르)를 3D 하늘 판으로, 아래 풀밭을 바닥 결로 쓴다
//   vendor/nanobanana/nadam/props.webp — 초록(#00FF00) 바탕 1024 정사각 3 × 3: 과녁 · 건초 · 울타리 · 깃발 · 기마병 · 바위 · 방패판 · 화살 · 양
// 과녁 앞면은 가운데 (169.5, 174) 반지름 117.5px, 고리 경계 23 · 46 · 67 · 88 · 106px(테 106 ~ 117). 점수 반지름 1 = 110px 로 두면 경계가 0.21 · 0.42 · 0.61 · 0.80 · 0.96 이라
// nadamRules.ringScore(0.2 간격)와 맞는다. 그래서 과녁 판 반지름은 117.5 / 110 = TARGET_FACE_R(nadamRules)이다.
import sharp from "sharp";
import { mkdirSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const VEN = resolve("scripts/retro/vendor/nanobanana/nadam"), OUT = resolve("public/nadam");
mkdirSync(VEN, { recursive: true }); mkdirSync(OUT, { recursive: true });
const [skyCap, propsCap] = process.argv.slice(2);
if (skyCap) await sharp(skyCap).removeAlpha().webp({ quality: 94 }).toFile(resolve(VEN, "sky.webp"));
if (propsCap) await sharp(propsCap).removeAlpha().webp({ quality: 94 }).toFile(resolve(VEN, "props.webp"));
for (const f of ["sky.webp", "props.webp"]) if (!existsSync(resolve(VEN, f))) throw new Error(`원본이 없다: ${f}`);

// 하늘 판 — 위 0 ~ 445px(먼 풀 언덕까지). 아래 가장자리는 바닥과 이어지게 그대로 둔다
const sky = sharp(resolve(VEN, "sky.webp"));
await sky.clone().extract({ left: 0, top: 0, width: 1493, height: 445 }).resize(1280, null).webp({ quality: 84 }).toFile(resolve(OUT, "sky.webp"));
// 바닥 결 — 가운데 풀밭 띠(흙길 위). 반복할 때 거울로 이어 붙인다(NadamGame3D 의 MirroredRepeatWrapping)
await sky.clone().extract({ left: 120, top: 445, width: 512, height: 110 }).resize(512, 256).webp({ quality: 82 }).toFile(resolve(OUT, "ground.webp"));

// 소품 — 초록 빼기(초록이 빨강 · 파랑보다 얼마나 센가로 투명도, 가장자리 번짐은 누른다) → 칸마다 내용 상자로 자르기
const { data, info } = await sharp(resolve(VEN, "props.webp")).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width, H = info.height, rgba = Buffer.alloc(W * H * 4);
for (let p = 0; p < W * H; p += 1) {
  let r = data[p * 3], g = data[p * 3 + 1], b = data[p * 3 + 2];
  const spill = g - Math.max(r, b);
  const a = spill >= 90 ? 0 : spill <= 25 ? 255 : Math.round(255 * (90 - spill) / 65);
  if (spill > 0) g = Math.max(r, b);
  rgba[p * 4] = r; rgba[p * 4 + 1] = g; rgba[p * 4 + 2] = b; rgba[p * 4 + 3] = a;
}
const NAMES = ["target", "bale", "fence", "banner", "rider", "rock", "shield", "arrow", "sheep"];
const CELL = W / 3, MAX = 256;
for (let k = 0; k < 9; k += 1) {
  const cx0 = Math.round((k % 3) * CELL), cy0 = Math.round(Math.floor(k / 3) * CELL), cw = Math.round(CELL);
  let x0 = cw, y0 = cw, x1 = -1, y1 = -1;
  for (let y = 0; y < cw; y += 1) for (let x = 0; x < cw; x += 1) if (rgba[((cy0 + y) * W + cx0 + x) * 4 + 3] > 40) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  let box = { left: cx0 + x0, top: cy0 + y0, width: x1 - x0 + 1, height: y1 - y0 + 1 };
  if (NAMES[k] === "target") box = { left: 52, top: 56, width: 236, height: 236 };   // 원을 정사각 가운데에 — 중심 (170, 174)
  const img = sharp(rgba, { raw: { width: W, height: H, channels: 4 } }).extract(box);
  const s = Math.min(1, MAX / Math.max(box.width, box.height));
  await img.resize(Math.round(box.width * s), Math.round(box.height * s), { kernel: "lanczos3" }).webp({ quality: 88, alphaQuality: 100 }).toFile(resolve(OUT, `${NAMES[k]}.webp`));
  console.log(NAMES[k], box.width, "x", box.height, "→", Math.round(box.width * s), "x", Math.round(box.height * s));
}
