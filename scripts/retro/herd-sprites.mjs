// 목동 런 스프라이트 (2026-12-30, 사용자: "평소 마을은 초원기사 답게 목동 · 필요한 리소스는 나노바나나3 로 모두 생성")
//   원본 = vendor/nanobanana/herd/*.png — 나노바나나 3 (Google Gemini)이 자홍(#FF00FF) 바탕 격자에 그린 시트를 확대 캡처로 옮긴 것.
//     runners.png 1152 × 864 = 4열 × 3줄(칸 288): 뒷모습 양 걷기 4 · 들늑대 달리기 4 · 파란 목도리 목양견 달리기 4
//     props.png   격자 4열 × 2줄: 파란 깃발 · 빨간 깃발 · 돌풍 · 황금 양 뒷모습 / 양털 뭉치 · 검독수리 · 진흙 웅덩이 · 늑대 얼굴
//     track.png   756 × 1344 위에서 내려다본 초원 길(양옆 울타리) — 위아래 B 줄을 섞어 세로로 이어 붙게 만들고 캠프 그림과 같은 도트(긴 변 448 · ×3)로 → track.webp
//   자홍을 빼고(번짐 1점 깎기) → 줄마다 네 칸의 합친 상자로 자르고(발 높이를 맞춘다) → 1/SCALE 로 줄여 알파를 두 단으로 → public/ui/herd/<이름>.png
//   줄(strip) 은 칸이 가로로 이어진 한 장 — HerdRun 캔버스가 칸 폭 = 높이 비율로 잘라 그린다.
//   실행: node scripts/retro/herd-sprites.mjs
import fs from "node:fs";
import sharp from "sharp";
import { dotImage } from "./dotify.mjs";

const SRC = "scripts/retro/vendor/nanobanana/herd/", OUT = "public/ui/herd/";
fs.mkdirSync(OUT, { recursive: true });

/** 자홍 바탕을 투명으로 — 자홍에 가까운 점 + 자홍과 섞인 가장자리 한 점 */
function keyMagenta(raw, w, h) {
  const mag = (i) => raw[i] > 170 && raw[i + 2] > 170 && raw[i + 1] < 110 && raw[i] - raw[i + 1] > 90 && raw[i + 2] - raw[i + 1] > 90;
  const clear = new Uint8Array(w * h);
  for (let p = 0; p < w * h; p++) if (mag(p * 4)) clear[p] = 1;
  // 섞인 가장자리 — 자홍 이웃이 있고 빨강 · 파랑이 초록보다 꽤 높으면
  const edge = new Uint8Array(w * h);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const p = y * w + x; if (clear[p]) continue;
    if (!(clear[p - 1] || clear[p + 1] || clear[p - w] || clear[p + w])) continue;
    const i = p * 4;
    if (raw[i] - raw[i + 1] > 45 && raw[i + 2] - raw[i + 1] > 45) edge[p] = 1;
  }
  for (let p = 0; p < w * h; p++) if (clear[p] || edge[p]) { raw[p * 4 + 3] = 0; }
  return raw;
}

async function keyed(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { raw: keyMagenta(data, info.width, info.height), w: info.width, h: info.height };
}

/** 칸 상자 안 칠한 점의 범위 */
function bbox(img, x0, y0, cw, ch) {
  let a = cw, b = ch, c = -1, d = -1;
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) if (img.raw[((y0 + y) * img.w + x0 + x) * 4 + 3] > 128) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }
  return c < 0 ? null : { x: a, y: b, x1: c, y1: d };
}

/**
 * 한 줄 칸들 → 줄 한 장. cells = [[col, row], …], 칸 크기 cw × ch(원본 좌표). 칸마다 합친 상자로 자르고 아래 가운데를 맞춘다
 */
async function strip(img, name, cells, cw, ch, scale) {
  const boxes = cells.map(([c, r]) => bbox(img, c * cw, r * ch, cw, ch)).filter(Boolean);
  const u = { x: Math.min(...boxes.map((b) => b.x)), y: Math.min(...boxes.map((b) => b.y)), x1: Math.max(...boxes.map((b) => b.x1)), y1: Math.max(...boxes.map((b) => b.y1)) };
  const pad = 4, fw = u.x1 - u.x + 1 + pad * 2, fh = u.y1 - u.y + 1 + pad * 2;
  const ow = Math.round(fw / scale), oh = Math.round(fh / scale);
  const frames = [];
  for (const [c, r] of cells) {
    const buf = Buffer.alloc(fw * fh * 4);
    for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) {
      const sx = c * cw + u.x - pad + x, sy = r * ch + u.y - pad + y;
      if (sx < c * cw || sy < r * ch || sx >= (c + 1) * cw || sy >= (r + 1) * ch) continue;
      img.raw.copy(buf, (y * fw + x) * 4, (sy * img.w + sx) * 4, (sy * img.w + sx) * 4 + 4);
    }
    const small = await sharp(buf, { raw: { width: fw, height: fh, channels: 4 } }).resize(ow, oh, { kernel: "mitchell" }).raw().toBuffer();
    for (let i = 3; i < small.length; i += 4) small[i] = small[i] < 120 ? 0 : 255;
    frames.push({ input: await sharp(small, { raw: { width: ow, height: oh, channels: 4 } }).png().toBuffer(), left: frames.length * ow, top: 0 });
  }
  await sharp({ create: { width: ow * frames.length, height: oh, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(frames).png({ palette: true, colours: 64, dither: 0, compressionLevel: 9 }).toFile(OUT + name + ".png");
  console.log(name, `${frames.length} × ${ow}×${oh}`);
}

if (fs.existsSync(SRC + "runners.png")) {
  const img = await keyed(SRC + "runners.png");
  await strip(img, "sheep-back", [[0, 0], [1, 0], [2, 0], [3, 0]], 288, 288, 3);
  await strip(img, "wolf-run", [[0, 1], [1, 1], [2, 1], [3, 1]], 288, 288, 3);
  await strip(img, "dog-run", [[0, 2], [1, 2], [2, 2], [3, 2]], 288, 288, 3);
}
if (fs.existsSync(SRC + "props.png")) {
  const img = await keyed(SRC + "props.png");
  const cw = Math.floor(img.w / 4), ch = Math.floor(img.h / 2);
  const one = (name, c, r) => strip(img, name, [[c, r]], cw, ch, 3);
  await one("flag-blue", 0, 0); await one("flag-red", 1, 0); await one("wind", 2, 0); await one("sheep-gold-back", 3, 0);
  await one("wool", 0, 1); await one("eagle", 1, 1); await one("mud", 2, 1); await one("wolf-face", 3, 1);
}
if (fs.existsSync(SRC + "track.png")) {
  // 세로 이음매 — 아래 B 줄을 위 B 줄에 섞어 넣고 그만큼 잘라 낸다: 잘린 끝(원본 H-B-1 줄) 다음이 새 첫 줄(원본 H-B 줄)이라 이어진다
  const { data, info } = await sharp(SRC + "track.png").removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info, B = 96, out = Buffer.alloc(W * (H - B) * 3);
  for (let y = 0; y < H - B; y++) for (let x = 0; x < W * 3; x++) {
    const v = data[y * W * 3 + x];
    out[y * W * 3 + x] = y < B ? Math.round(data[(H - B + y) * W * 3 + x] * (1 - y / B) + v * (y / B)) : v;
  }
  const tmp = OUT + "_track.png";
  await sharp(out, { raw: { width: W, height: H - B, channels: 3 } }).png().toFile(tmp);
  const dot = await dotImage(tmp, 448, { K: 3, colours: 48 });
  await dot.webp({ lossless: true }).toFile(OUT + "track.webp");
  fs.rmSync(tmp);
  console.log("track", W, H - B);
}
