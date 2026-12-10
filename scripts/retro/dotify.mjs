// 굵은 외곽선 2D(SVG) 그림을 받은 도트와 같은 결로 다시 굽는 도우미 (2026-12-10, 사용자: "아트풍 균일하지 않은건 없는지 전반적으로 수정 검토")
//   12-08 오후부터 팩은 받은 도트(주인공 · 동료 · 몬스터 · 탈것 · 유물 · 아이콘)로 바뀌었는데, 그 전 3판(굵은 외곽선 2D, 칸 160 매끈한 벡터)이
//   이펙트 · 마을 주민 · 무기 아이콘 · 대장간 검 · 모험 카드에 남아 있었다. 같은 디자인을 작은 칸에 계단 없이 굽고(crispEdges) →
//   알파 3단(페이드는 남긴다) → 바깥 1점 외곽선 → 시트 한 장에 한 팔레트 → 가장 가까운 점으로 K 배. 게임 CSS 는 % 배경 크기를 쓰니 칸 픽셀 크기가 바뀌어도 그대로다.
//   칸 점 개수는 "화면에 그려지는 크기 ÷ 주인공 한 점(4 CSS px)" 으로 고른다 — 주인공 · 탈것과 점 크기를 맞춘다.
import sharp from "sharp";

const OL = [42, 27, 34];

/** SVG 한 칸 → w × h 도트 RGBA(Buffer). svg 의 첫 width · height 를 w · h 로 바꿔 굽는다 */
export async function dotCell(svg, w, h, { outline = true, round = false } = {}) {
  const s = svg.replace(/<svg /, '<svg shape-rendering="crispEdges" ').replace(/width="[^"]*" height="[^"]*"/, `width="${w}" height="${h}"`);
  const raw = await sharp(Buffer.from(s)).resize(w, h, { fit: "fill", kernel: "nearest" }).ensureAlpha().raw().toBuffer();
  for (let i = 3; i < raw.length; i += 4) {
    const a = raw[i];
    raw[i] = a < 110 ? 0 : a < 190 ? 160 : 255;   // 반투명은 한 단만 — 사라지는 칸(페이드)은 살리고 번짐은 없앤다
    if (!raw[i]) raw[i - 3] = raw[i - 2] = raw[i - 1] = 0;
  }
  if (round) for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) if ((x + 0.5 - w / 2) ** 2 + (y + 0.5 - h / 2) ** 2 > (Math.min(w, h) / 2 - 1) ** 2) raw.fill(0, (y * w + x) * 4, (y * w + x) * 4 + 4);   // 둥근 칸(퍼지는 구름이 네모 칸 모서리까지 차지 않게) — 바깥 1점은 외곽선 자리
  if (outline) {
    const src = Buffer.from(raw), solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && src[(y * w + x) * 4 + 3] === 255;
    for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
      const i = (y * w + x) * 4; if (src[i + 3]) continue;
      if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)) { raw[i] = OL[0]; raw[i + 1] = OL[1]; raw[i + 2] = OL[2]; raw[i + 3] = 255; }
    }
  }
  return raw;
}

/** 칸 목록 [{ svg, col, row }] → 시트 sharp(칸 w × h 점, K 배 확대, 한 팔레트) */
export async function dotSheet(cells, w, h, cols, rows, { K = 4, colours = 24, outline = true, round = false } = {}) {
  const W = w * cols, H = h * rows, sheet = Buffer.alloc(W * H * 4);
  for (const { svg, col, row } of cells) {
    const raw = await dotCell(svg, w, h, { outline, round });
    for (let y = 0; y < h; y += 1) raw.copy(sheet, ((row * h + y) * W + col * w) * 4, y * w * 4, (y + 1) * w * 4);
  }
  const q = await sharp(sheet, { raw: { width: W, height: H, channels: 4 } }).png({ palette: true, colours, dither: 0, effort: 10 }).toBuffer();
  return sharp(await sharp(q).resize(W * K, H * K, { kernel: "nearest" }).png().toBuffer());
}

/** 그림 파일(래스터) → 도트: 긴 변 n 점으로 줄여(면적 평균) 알파를 끊고 팔레트로, K 배 확대. 원화(곡 표지 · 초상)처럼 SVG 가 없는 그림용 */
export async function dotImage(file, n, { K = 4, colours = 32, background } = {}) {
  const m = await sharp(file).metadata(), s = n / Math.max(m.width, m.height), w = Math.max(1, Math.round(m.width * s)), h = Math.max(1, Math.round(m.height * s));
  let img = sharp(file).resize(w, h, { fit: "fill", kernel: "lanczos3" }).ensureAlpha();
  if (background) img = img.flatten({ background }).ensureAlpha();
  const raw = await img.raw().toBuffer();
  for (let i = 3; i < raw.length; i += 4) { raw[i] = raw[i] >= 110 ? 255 : 0; if (!raw[i]) raw[i - 3] = raw[i - 2] = raw[i - 1] = 0; }
  const q = await sharp(raw, { raw: { width: w, height: h, channels: 4 } }).png({ palette: true, colours, dither: 0, effort: 10 }).toBuffer();
  return sharp(await sharp(q).resize(w * K, h * K, { kernel: "nearest" }).png().toBuffer());
}
