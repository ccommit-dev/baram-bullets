// 굵은 외곽선 2D 를 도트로 (2026-12-08, 사용자 시안 B "도트 1/3" 선택).
//   같은 SVG(눈은 o.pixel 로 네모 블록)를 1/3 크기로 계단 없이(crispEdges) 굽고 → 알파 문턱 → 바깥 1점 외곽선 → 시트 한 장에 한 팔레트.
//   게임은 manifest pixelated 로 가장 가까운 점 확대를 하니 점이 그대로 커진다.
import sharp from "sharp";

const OLC = [42, 27, 34];
/** SVG 한 칸 → w × h 도트 RGBA(외곽선까지) */
export async function pixelCell(svg, w, h) {
  const s = svg.replace(/<svg ([^>]*?)width="[^"]*" height="[^"]*"/, `<svg shape-rendering="crispEdges" $1width="${w}" height="${h}"`);
  const raw = await sharp(Buffer.from(s)).resize(w, h, { fit: "fill", kernel: "nearest" }).ensureAlpha().raw().toBuffer();
  for (let i = 3; i < raw.length; i += 4) { raw[i] = raw[i] > 120 ? 255 : 0; if (!raw[i]) raw[i - 3] = raw[i - 2] = raw[i - 1] = 0; }
  const src = Buffer.from(raw), op = (x, y) => x >= 0 && y >= 0 && x < w && y < h && src[(y * w + x) * 4 + 3] > 0;
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    if (op(x, y)) continue;
    if (op(x - 1, y) || op(x + 1, y) || op(x, y - 1) || op(x, y + 1)) { const i = (y * w + x) * 4; raw[i] = OLC[0]; raw[i + 1] = OLC[1]; raw[i + 2] = OLC[2]; raw[i + 3] = 255; }
  }
  return raw;
}
/** 칸 목록 [{ svg, col, row }] → 시트(한 팔레트) sharp */
export async function pixelSheet(cells, w, h, cols, rows, colours = 32) {
  const W = w * cols, H = h * rows, sheet = Buffer.alloc(W * H * 4);
  for (const { svg, col, row } of cells) {
    const raw = await pixelCell(svg, w, h);
    for (let y = 0; y < h; y += 1) raw.copy(sheet, ((row * h + y) * W + col * w) * 4, y * w * 4, (y + 1) * w * 4);
  }
  const q = await sharp(sheet, { raw: { width: W, height: H, channels: 4 } }).png({ palette: true, colors: colours, dither: 0 }).toBuffer();
  return sharp(q);
}
