/**
 * 도트 아이템 아이콘 마무리 (2026-12-01, 사용자: 장비 아이콘이 "중국 느낌이 아니라 던파 픽셀 아티스트가 만든 느낌으로").
 * 3D 렌더(외곽선 없이)를 손으로 찍은 도트 아이콘처럼 — 우리 그림을 그 결로 만든다(남의 아이콘을 옮기지 않는다):
 *   ① 32 칸 격자로 줄이고 반투명을 없앤다  ② 색을 16 개 안팎으로(번짐 없이)  ③ 외톨이 점 정리
 *   ④ 바깥 1px 짙은 외곽선(옆 색을 어둡게 — 검정 한 색보다 부드럽다)  ⑤ 왼쪽 위 가장자리 한 단 밝게 · 오른쪽 아래 한 단 어둡게
 *   ⑥ 등급 — 영웅(2) 십자 반짝임 하나, 신화(3) 반짝임 둘 + 외곽선 밖 계열색 빛 한 줄  ⑦ 최근접으로 키운다
 *   import { pixelIcon } from "./lib/pixel-icon.mjs"
 */
import sharp from "sharp";

const FAM_RGB = { fire: [255, 120, 60], water: [90, 190, 255], wind: [120, 240, 130], star: [210, 150, 255], gold: [255, 214, 90] };

export async function pixelIcon(buf, { grid = 32, out = 256, colors = 16, step = 1, fam = "gold", smooth = +(process.env.PIXEL_SMOOTH ?? 0), punch = +(process.env.PIXEL_PUNCH ?? 0) } = {}) {
  // 받은 실사 모델(텍스처 잔결)은 줄이기 전에 잔결을 누른다 — 중앙값 필터로 얼룩을 지우고(smooth), 대비 · 채도를 올린다(punch)
  if (smooth) buf = await sharp(buf).median(smooth).png().toBuffer();
  if (punch) buf = await sharp(buf).modulate({ saturation: 1 + punch * 0.5, brightness: 1 + punch * 0.06 }).linear(1 + punch * 0.25, -punch * 14).png().toBuffer();
  // ① 격자로(물건은 바깥 1px 외곽선 자리를 남기려고 테두리 1칸 비운다) — 반투명은 문턱으로 끊는다
  const small = await sharp(buf).resize(grid - 2, grid - 2, { kernel: "lanczos3", fit: "fill" }).extend({ top: 1, bottom: 1, left: 1, right: 1, background: { r: 0, g: 0, b: 0, alpha: 0 } }).ensureAlpha().raw().toBuffer();
  for (let i = 0; i < small.length; i += 4) {
    if (small[i + 3] < 110) { small[i] = small[i + 1] = small[i + 2] = small[i + 3] = 0; continue; }
    const a = small[i + 3] / 255;   // 가장자리 반투명 색이 어둡게 섞였다 — 알파로 나눠 원래 색으로
    for (let c = 0; c < 3; c += 1) small[i + c] = Math.min(255, Math.round(small[i + c] / Math.max(a, 0.5)));
    small[i + 3] = 255;
  }
  // ② 색 줄이기 — 번짐(dither) 없이
  const q = await sharp(small, { raw: { width: grid, height: grid, channels: 4 } }).png({ palette: true, colors, dither: 0, effort: 10 }).toBuffer();
  const px = Buffer.from(await sharp(q).ensureAlpha().raw().toBuffer());
  const W = grid, H = grid;
  const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? -1 : (y * W + x) * 4);
  const op = (x, y) => { const i = at(x, y); return i >= 0 && px[i + 3] > 0; };
  const same = (i, j) => px[i] === px[j] && px[i + 1] === px[j + 1] && px[i + 2] === px[j + 2];
  // ③ 외톨이 점 — 네 이웃이 모두 다른 색이면 가장 많은 이웃 색으로
  for (let pass = 0; pass < 2; pass += 1) for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
    const i = at(x, y); if (!px[i + 3]) continue;
    const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => at(x + dx, y + dy)).filter((j) => j >= 0 && px[j + 3]);
    if (nb.length < 3 || nb.some((j) => same(i, j))) continue;
    const cnt = new Map(); for (const j of nb) { const k = `${px[j]},${px[j + 1]},${px[j + 2]}`; cnt.set(k, (cnt.get(k) ?? 0) + 1); }
    const [best, n] = [...cnt.entries()].sort((a, b) => b[1] - a[1])[0];
    if (n >= 2) { const [r, g, b] = best.split(",").map(Number); px[i] = r; px[i + 1] = g; px[i + 2] = b; }
  }
  const outp = Buffer.from(px);
  const shade = (i, k) => { for (let c = 0; c < 3; c += 1) outp[i + c] = Math.max(0, Math.min(255, Math.round(k > 1 ? px[i + c] + (255 - px[i + c]) * (k - 1) : px[i + c] * k))); };
  // ⑤ 가장자리 밝음 · 어둠(빛은 왼쪽 위) — 외곽선 그리기 전, 원래 모양 기준
  for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
    const i = at(x, y); if (!px[i + 3]) continue;
    if (!op(x - 1, y) || !op(x, y - 1)) shade(i, 1.22);
    else if (!op(x + 1, y) || !op(x, y + 1)) shade(i, 0.72);
  }
  // ④ 바깥 외곽선 — 투명 칸 중 네 이웃에 물건이 있는 칸 = 이웃 색을 아주 어둡게(남보랏빛 잉크 쪽으로)
  const ink = [26, 16, 36];
  const edge = [];
  for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
    const i = at(x, y); if (px[i + 3]) continue;
    const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => at(x + dx, y + dy)).filter((j) => j >= 0 && px[j + 3]);
    if (!nb.length) continue;
    const j = nb[0];
    for (let c = 0; c < 3; c += 1) outp[i + c] = Math.round(px[j + c] * 0.14 + ink[c] * 0.86);
    outp[i + 3] = 255;
    edge.push([x, y]);
  }
  // ⑥ 신화 — 외곽선 밖 한 줄 계열색 빛(반투명)
  if (step >= 3) {
    const col = FAM_RGB[fam] ?? FAM_RGB.gold;
    const isOut = (x, y) => { const i = at(x, y); return i >= 0 && outp[i + 3] === 255; };
    for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
      const i = at(x, y); if (outp[i + 3]) continue;
      if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => isOut(x + dx, y + dy))) { outp[i] = col[0]; outp[i + 1] = col[1]; outp[i + 2] = col[2]; outp[i + 3] = 150; }
    }
  }
  // ⑥ 반짝임 — 가장 밝은 칸(위 · 오른쪽 가중)에 1칸 흰 점 + 십자 팔
  const glints = step >= 3 ? 2 : step >= 2 ? 1 : 0;
  if (glints) {
    const cand = [];
    for (let y = 2; y < H - 2; y += 1) for (let x = 2; x < W - 2; x += 1) {
      const i = at(x, y); if (!px[i + 3]) continue;
      const l = (0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]) / 255;
      cand.push([l + 0.15 * (x / W) - 0.15 * (y / H), x, y]);
    }
    cand.sort((a, b) => b[0] - a[0]);
    const spots = [];
    for (const [, x, y] of cand) { if (spots.every(([sx, sy]) => Math.abs(sx - x) + Math.abs(sy - y) > W * 0.35)) spots.push([x, y]); if (spots.length >= glints) break; }
    for (const [x, y] of spots) {
      const set = (xx, yy, c) => { const i = at(xx, yy); if (i >= 0 && outp[i + 3]) { outp[i] = c[0]; outp[i + 1] = c[1]; outp[i + 2] = c[2]; } };
      set(x, y, [255, 255, 255]);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) set(x + dx, y + dy, [255, 246, 200]);
    }
  }
  // ⑦ 최근접으로 키운다
  return sharp(outp, { raw: { width: W, height: H, channels: 4 } }).resize(out, out, { kernel: "nearest" }).png({ compressionLevel: 9 }).toBuffer();
}
