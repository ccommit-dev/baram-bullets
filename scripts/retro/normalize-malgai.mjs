// 말가이 시트 칸 맞추기 (2026-12-14) — 생성 시트는 칸마다 그림 위치가 달라 대기 → 공격에서 발이 6px(96px 기준) 뛰고 몸이 좌우로 흔들렸다.
//   칸을 정수 크기로 다시 나누고, 칸마다 그림을 잘라 발(맨 아래 불투명 줄)은 한 바닥선에, 가로는 무게 중심을 칸 가운데에 맞춘다. 크기는 그대로.
//   node scripts/retro/normalize-malgai.mjs — 원본(vendor/nanobanana/hunter/hero/malgai-*-orig.png, 9a57d4ac 의 생성 시트)에서 src/ui/malgai-combat-v2.png(4x4) · malgai-horse-v2.png(4x2)를 만든다
//   2026-12-18 — 베기 칸(2줄 2칸)의 궤적 끝이 잘리고 거두기 칸(2줄 3칸)에 조각이 떴다. 원본에서 궤적이 옆 칸으로 10px 넘어가 있었는데 칸 사각형대로 잘라
//   끝은 베기 칸에서 잃고 조각은 거두기 칸 그림에 섞였다. 이어진 덩어리(알파 > 40)는 가장 많이 걸친 칸에 주고(nb-hunter-sheet 와 같은 규칙), 칸 오른쪽 끝도 막는다.
//   제자리에서 다시 돌리면 조각이 이미 옆 칸 그림에 섞여 있으니 원본에서 만든다.
//   칸 안으로 당긴 만큼은 <시트>.shift.json({"줄.칸": [ex, ey]}, 그림이 움직인 양 · nb-hunter-sheet 와 같은 뜻) 에 적는다 — 사냥터 캔버스가 그만큼 되돌려 그려 몸 자리는 예전 그대로다(베기 칸 앞 내딛기 7px 가 지워지지 않게)
import fs from "node:fs";
import sharp from "sharp";
const JOBS = [
  { src: "scripts/retro/vendor/nanobanana/hunter/hero/malgai-combat-orig.png", file: "src/ui/malgai-combat-v2.png", cols: 4, rows: 4, cell: 312, foot: 0.905 },
  { src: "scripts/retro/vendor/nanobanana/hunter/hero/malgai-horse-orig.png", file: "src/ui/malgai-horse-v2.png", cols: 4, rows: 2, cell: 440, foot: 0.86 },
];
for (const J of JOBS) {
  const { data, info } = await sharp(J.src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, sw = W / J.cols, sh = H / J.rows, comps = [], M = 24, shift = {};
  const cellOf = (x, y) => Math.min(J.rows - 1, Math.floor(y / sh)) * J.cols + Math.min(J.cols - 1, Math.floor(x / sw));
  // 덩어리마다 가장 많이 걸친 칸 — 옆 칸으로 넘어간 궤적 끝은 제 칸으로, 옆 칸에서 넘어온 조각은 빼서
  const lab = new Int32Array(W * H).fill(-1), home = [];
  for (let p0 = 0; p0 < W * H; p0++) {
    if (lab[p0] >= 0 || data[p0 * 4 + 3] <= 40) continue;
    const id = home.length, stack = [p0], cnt = new Map(); lab[p0] = id;
    while (stack.length) {
      const p = stack.pop(), x = p % W, y = (p - x) / W, cc = cellOf(x, y); cnt.set(cc, (cnt.get(cc) ?? 0) + 1);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const q = Y * W + X; if (lab[q] < 0 && data[q * 4 + 3] > 40) { lab[q] = id; stack.push(q); } }
    }
    home.push([...cnt.entries()].sort((a, b) => b[1] - a[1])[0][0]);
  }
  // 칸 사각형 + 여유 M 안에서 이 칸 몫 — 덩어리에 든 점은 덩어리 칸을, 옅은 가장자리(알파 ≤ 40)는 사각형을 따른다
  const mine = (x, y, x0, y0, x1, y1, cell) => { const p = y * W + x; return lab[p] >= 0 ? home[lab[p]] === cell : x >= x0 && x < x1 && y >= y0 && y < y1; };
  for (let r = 0; r < J.rows; r++) for (let c = 0; c < J.cols; c++) {
    const x0 = Math.floor(c * sw), y0 = Math.floor(r * sh), x1 = Math.floor((c + 1) * sw), y1 = Math.floor((r + 1) * sh);
    const cell = r * J.cols + c, X0 = Math.max(0, x0 - M), Y0 = Math.max(0, y0 - M), X1 = Math.min(W, x1 + M), Y1 = Math.min(H, y1 + M);
    const buf = Buffer.alloc(W * H * 4);
    let mnx = 1e9, mny = 1e9, mxx = -1, mxy = -1, sx = 0, n = 0;
    for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) {
      const i = (y * W + x) * 4;
      // 가로 자리(무게 중심)는 예전처럼 칸 사각형 안 점으로 — 덩어리 규칙으로 바꿔도 몸 자리는 그대로(캔버스는 옮긴 양만 되돌린다)
      if (data[i + 3] > 128 && x >= x0 && x < x1 && y >= y0 && y < y1) { sx += x; n++; }
      if (!mine(x, y, x0, y0, x1, y1, cell)) continue;
      data.copy(buf, i, i, i + 4);
      if (data[i + 3] > 128) { mnx = Math.min(mnx, x); mxx = Math.max(mxx, x); mny = Math.min(mny, y); mxy = Math.max(mxy, y); }
    }
    // 반투명 가장자리까지 함께 자르게 2px 여유
    const L = Math.max(X0, mnx - 2), T = Math.max(Y0, mny - 2), R = Math.min(X1 - 1, mxx + 2), B = Math.min(Y1 - 1, mxy + 2);
    const piece = await sharp(buf, { raw: { width: W, height: H, channels: 4 } }).extract({ left: L, top: T, width: R - L + 1, height: B - T + 1 }).png().toBuffer();
    const cx = sx / n - L, left = Math.round(c * J.cell + J.cell / 2 - cx), top = Math.round(r * J.cell + J.cell * J.foot - (mxy - T));
    const pw = R - L + 1, lo = c * J.cell, hi = (c + 1) * J.cell - pw;   // 칸 안에 들어가는 그림이면 오른쪽 끝도 칸 안으로
    comps.push({ input: piece, left: Math.max(lo, hi >= lo ? Math.min(hi, left) : left), top: Math.max(r * J.cell, top) });
    if (hi >= lo && left > hi) { shift[`${r}.${c}`] = [hi - left, 0]; console.log(`  ${r}.${c} 오른쪽 ${left - hi}px 넘쳐 안으로`); }
  }
  const out = await sharp({ create: { width: J.cols * J.cell, height: J.rows * J.cell, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(comps)
    // 창 · 활 · 지팡이 시트(nb-hunter-sheet.mjs)와 같은 256색 팔레트로 — 색을 안 줄인 채 구워 검 시트만 1,553KB(다른 셋은 310~324KB)였고,
    //   2026-12-31 기본 주인공이 칼을 들면서 새 계정이 켜자마자 받는 그림이 됐다
    .png({ palette: true, colours: 256, dither: 0.5, compressionLevel: 9 }).toBuffer();
  await sharp(out).toFile(J.file);
  const sj = J.file.replace(/\.png$/, ".shift.json");   // 당긴 칸이 없으면 파일도 없다
  if (Object.keys(shift).length) fs.writeFileSync(sj, JSON.stringify(shift) + "\n"); else fs.rmSync(sj, { force: true });
  console.log(J.file, `${J.cols * J.cell}x${J.rows * J.cell}`);
}
