// 나담 활쏘기 3D 그림(2026-12-30, 사용자: "활쏘는 콘텐츠 3D로 바꾸고 리소스 재생성 … 리소스는 나노바나나3 생성") — 나노바나나 3 (Google Gemini Enterprise) 두 장
//
//   node scripts/retro/nb-nadam.mjs [sky.jpg props.jpg]
//
// 캡처를 주면 vendor 원본(webp)을 갈아 끼우고 굽는다. 없으면 vendor 원본으로 다시 굽는다.
//   vendor/nanobanana/nadam/sky.webp   — 21:9 낮 초원 활터 파노라마(1493 × 640). 위 70%(하늘 · 산 · 먼 게르)를 3D 하늘 판으로, 아래 풀밭을 바닥 결로 쓴다
//     2026-12-31 2판(사용자: "첫번째 첨부 화면도 퀄업좀") — 빈 언덕 대신 나담 잔치 마당(게르 · 차양 · 깃대 · 심판 단 · 구경꾼 · 말)으로 다시 받았다. 마당 발치가 y 405 라 거기까지 하늘 판
//   vendor/nanobanana/nadam/tiles.png    — 2:1 위에서 본 바닥 결 둘(왼쪽 풀밭 · 오른쪽 흙 활터 길) → ground.webp · lane.webp(거울 반복)
//   vendor/nanobanana/nadam/festival.png — 자홍 바탕 4 × 2 잔치 소품(구경꾼 · 깃대 · 게르 · 북 · 차양 · 깃발 줄 · 말 · 점수판) → 활터 양옆 꾸밈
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
const SKY_H = 405;   // 2판 파노라마의 잔치 마당 발치
await sky.clone().extract({ left: 0, top: 0, width: 1493, height: SKY_H }).webp({ quality: 90 }).toFile(resolve(OUT, "sky.webp"));
// 바닥 결 — tiles.png 의 두 칸(가장자리 8px 은 경계 번짐이라 버린다). 반복할 때 거울로 이어 붙인다(NadamGame3D 의 MirroredRepeatWrapping)
const TILES = resolve(VEN, "tiles.png");
if (existsSync(TILES)) {
  const tm = await sharp(TILES).metadata(), half = Math.floor(tm.width / 2);
  for (const [i, name] of [[0, "ground"], [1, "lane"]]) await sharp(TILES).removeAlpha().extract({ left: i * half + 8, top: 8, width: half - 16, height: tm.height - 16 }).resize(512, 512).webp({ quality: 86 }).toFile(resolve(OUT, `${name}.webp`));
}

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

// 잔치 소품 — 자홍 바탕 4 × 2(keyCell 로 빼기), 칸마다 그림 상자로 잘라 긴 변 MAX_F
const FEST = resolve(VEN, "festival.png");
if (existsSync(FEST)) {
  const { keyCell } = await import("./nb-soft-icons.mjs");
  const { data: fd, info: fi } = await sharp(FEST).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const FW = fi.width, FH = fi.height, frgba = keyCell(fd, FW, FH);
  const FN = ["crowd", "flagpole", "ger", "drum", "awning", "bunting", "horse", "scoreboard"], MAX_F = 320;
  for (let k = 0; k < FN.length; k += 1) {
    const cx0 = Math.round((k % 4) * FW / 4), cx1 = Math.round(((k % 4) + 1) * FW / 4), cy0 = Math.round(Math.floor(k / 4) * FH / 2), cy1 = Math.round((Math.floor(k / 4) + 1) * FH / 2);
    let x0 = FW, y0 = FH, x1 = -1, y1 = -1;
    for (let y = cy0; y < cy1; y += 1) for (let x = cx0; x < cx1; x += 1) if (frgba[(y * FW + x) * 4 + 3] > 40) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    const box = { left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 }, k2 = Math.min(1, MAX_F / Math.max(box.width, box.height));
    await sharp(frgba, { raw: { width: FW, height: FH, channels: 4 } }).extract(box).resize(Math.round(box.width * k2), Math.round(box.height * k2), { kernel: "lanczos3" }).webp({ quality: 88, alphaQuality: 100 }).toFile(resolve(OUT, `${FN[k]}.webp`));
    console.log(FN[k], box.width, "x", box.height, "→", Math.round(box.width * k2), "x", Math.round(box.height * k2));
  }
}
