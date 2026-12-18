// 탈것 줄 · 안장 자리 — nb-hunter-sheet.mjs 로 옮긴 탈것 시트(4×4, 한 줄 = 한 탈것 달리기 4칸)를 탈것마다 한 줄(1248×312)로 자르고,
// 칸마다 안장 윗면(태울 자리)을 잰다. 위에서 보는 사냥터가 이 자리에 탄 주인공(malgai-ride-*)의 엉덩이를 맞춘다(2026-12-14).
//   node scripts/retro/nb-mount-strips.mjs <변환된 시트 png> <id:안장x,id:안장x,...>   (안장 x = 칸 좌표 0~312, 줄을 비우려면 -)
//   id:안장x:배율 — 다시 그린 탈것이 예전 몸 크기보다 크면 칸 아래 가운데를 축으로 줄인다(2026-12-18 염소 0.89). 안장 x 는 줄인 뒤 좌표
// 안장 x 는 눈으로 고른다(격자 위 안장 가운데) — 몸통 두께로 찾으면 목 · 뿔 쪽에 걸렸다. 안장 y = 그 x ±6 에서 가장 위의 칠한 점의 중앙값.
// 달리기 칸마다 y 를 따로 재서 걸음에 따라 탄 사람이 오르내린다.
import fs from "node:fs";
import sharp from "sharp";

const [SHEET, IDS] = process.argv.slice(2);
const ids = (IDS ?? "").split(",").filter(Boolean).map((t) => { const [id, x, s] = t.split(":"); return { id, sx: +x, s: s ? +s : 1 }; });
const C = 312, OUTDIR = "src/ui/mounts", JSON_OUT = "src/titans/topdown/mountAnchors.json";
fs.mkdirSync(OUTDIR, { recursive: true });
const A = fs.existsSync(JSON_OUT) ? JSON.parse(fs.readFileSync(JSON_OUT, "utf8")) : {};
for (const [r, { id, sx, s }] of ids.entries()) {
  if (id === "-") continue;
  let row = sharp(SHEET).extract({ left: 0, top: r * C, width: C * 4, height: C });
  if (s !== 1) {
    const S2 = Math.round(C * s), cells = [];
    for (let c = 0; c < 4; c++) cells.push({ input: await sharp(SHEET).extract({ left: c * C, top: r * C, width: C, height: C }).resize(S2, S2, { kernel: "lanczos3" }).png().toBuffer(), left: c * C + Math.round((C - S2) / 2), top: C - S2 });
    row = sharp({ create: { width: C * 4, height: C, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(cells);
  }
  const rowPng = await row.png().toBuffer(), data = await sharp(rowPng).ensureAlpha().raw().toBuffer(), W = C * 4;
  const frames = [];
  for (let c = 0; c < 4; c++) {
    const ox = c * C, oy = 0, al = (x, y) => data[((oy + y) * W + ox + x) * 4 + 3];
    const col = new Array(C).fill(0); let x0 = C, x1 = -1, foot = 0;
    for (let x = 0; x < C; x++) for (let y = 0; y < C; y++) if (al(x, y) > 128) { col[x]++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); foot = Math.max(foot, y); }
    const cx = sx;
    const tops = [];
    for (let x = cx - 6; x <= cx + 6; x++) for (let y = 0; y < C; y++) if (al(x, y) > 128) { tops.push(y); break; }
    tops.sort((a, b) => a - b);
    frames.push({ x: cx, y: tops[tops.length >> 1], x0, x1, foot });
  }
  A[id] = frames;
  await sharp(rowPng).png({ palette: true, colours: 256, dither: 0.5, compressionLevel: 9 }).toFile(`${OUTDIR}/mount-${id}.png`);
  console.log(id, JSON.stringify(frames.map((f) => [f.x, f.y, f.foot])));
}
fs.writeFileSync(JSON_OUT, JSON.stringify(A, null, 1) + "\n");
