// 탈것 6종 애니메이션 (2026-12-21, 사용자: "탈것에 이거 네모친거 제외하고 다른걸로 생성해서 실제 나노바나3 로 애니메이션 모두 생성해서 반영") —
//   점 몇 개로 찍던 밤색 말 · 뿔 산양 · 대나무 판다 · 털북숭이 야크 · 사막 낙타와 무지개 유니콘을 몽골 야생마 · 초원 들소 · 눈표범 · 털코뿔소 · 털매머드 · 하늘 천마로 바꾼다(id 는 그대로).
//   원본 = vendor/nanobanana/mounts-anim/<id>.webp — 나노바나나 3 (Google Gemini Enterprise) 가 한 마리를 한 장에 6 × 4 로 그린 시트(초록 바탕, 왼쪽을 봄, 빈 안장).
//   줄 = 대기 · 걷기 · 공격 · 방어. 칸마다 따로 그리면 몸이 튀어서 한 장에 다 그리게 했다.
//   node scripts/retro/nb-mount-anim.mjs [id ...]
//     → vendor/own/mount-<id>/{idle-0..3, walk-0..5, atk-0..5, guard-0..3}.png + pose.json (mount-pixel.mjs 가 읽는다)
//     → src/ui/mounts/mount-<id>.png + mountAnchors.json (걷기 1 · 2 · 4 · 5 칸을 뒤집어 nb-mount-strips.mjs 로)
//   그다음 node scripts/retro/mount-pixel.mjs 로 팩 시트 · 아이콘 · MOUNT_RIDE 를 다시 굽는다.
//   칸 맞추기: 바탕 초록을 알파로 풀고(초록 번짐은 걷어 냄), 이어진 덩어리를 무게중심이 든 칸에 준다. 칸마다 무게중심 x · 발끝을 같은 자리에 둔다.
//   안장: seat = 대기 첫 칸에서 눈으로 고른 안장 가운데 윗면(날개 · 혹 · 갈기가 안장보다 높아 맨 위 점으로는 못 찾는다).
//   칸마다 안장이 움직인 만큼(dx · dy)은 안장 둘레 조각을 맞춰 찾는다 — 탄 사람이 그만큼 따라간다(MOUNT_RIDE).
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "../.."), SRC = path.join(ROOT, "scripts/retro/vendor/nanobanana/mounts-anim"), OWN = path.join(ROOT, "scripts/retro/vendor/own");
// seat = 안장 [x, y](원화 칸 점) · td = 사냥터 줄에서 몸 폭(312 칸) · saddle = 사냥터 줄 안장 x(nb-mount-strips) · anchorY = 사냥터 안장 y 를 손으로(천마는 날개가 안장 위에 있다)
const CFG = {
  horse: { seat: [65, 47], td: 275, saddle: 135 },
  ram: { seat: [73, 22], td: 255, saddle: 114 },
  panda: { seat: [63, 27], td: 275, saddle: 136 },
  yak: { seat: [70, 19], td: 270, saddle: 120 },
  camel: { seat: [75, 35], td: 270, saddle: 115 },
  // 2026-12-28 하늘 천마(날개 · 후광) → 대칸의 흑마(사용자: "날개같은 너무 비현실적인건 수정") — 날개가 없어 anchorY 도 뺐다
  unicorn: { seat: [64, 50], td: 285, saddle: 141 },
  // 2026-12-28 새 둘(사용자: "등급별 리소스 추가") — R 초원 당나귀 · UR 황금 갑옷 말
  donkey: { seat: [72, 55], td: 250, saddle: 124 },
  goldhorse: { seat: [64, 48], td: 280, saddle: 131 },
  // 2026-12-28 비현실 탈것 교체(사용자: "날개같은 너무 비현실적인건 수정") — 흑 그리폰 → 타이가 순록, 초록 랩터 → 마랄 사슴, 등불 거북 → 초원 야크 (id 그대로)
  ostrich: { seat: [82, 58], td: 280, saddle: 128 },
  raptor: { seat: [84, 59], td: 255, saddle: 133 },
  capy: { seat: [66, 18], td: 270, saddle: 138 },
  // 2026-12-28 새 둘(사용자: "카테고리별 종류 조금더 추가해줘") — SR 쌍봉낙타 · SSR 큰뿔 아르갈리
  bactrian: { seat: [72, 29], td: 270, saddle: 131 },
  argali: { seat: [77, 49], td: 260, saddle: 121 },
};
const COLS = 6, ROWS = 4, PT = 6, PS = 4, BODY = 100, RUN = [0, 1, 3, 4];

async function one(id) {
  const cfg = CFG[id];
  const { data, info } = await sharp(path.join(SRC, id + ".webp")).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, A = new Uint8Array(W * H), RGB = Buffer.alloc(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    const r = data[i * 3], b = data[i * 3 + 2]; let g = data[i * 3 + 1];
    const d = g - Math.max(r, b), a = d > 70 ? 0 : d > 30 ? Math.round((255 * (70 - d)) / 40) : 255;
    if (g > Math.max(r, b)) g = Math.max(r, b);
    RGB[i * 4] = r; RGB[i * 4 + 1] = g; RGB[i * 4 + 2] = b; RGB[i * 4 + 3] = a; A[i] = a > 100 ? 1 : 0;
  }
  const lab = new Int32Array(W * H).fill(-1), comps = [];
  for (let s = 0; s < W * H; s++) {
    if (!A[s] || lab[s] >= 0) continue;
    const st = [s], c = { n: 0, sx: 0, sy: 0, px: [] }; lab[s] = comps.length;
    while (st.length) {
      const p = st.pop(), x = p % W, y = (p / W) | 0; c.n++; c.sx += x; c.sy += y; c.px.push(p);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const q = Y * W + X; if (A[q] && lab[q] < 0) { lab[q] = comps.length; st.push(q); } }
    }
    comps.push(c);
  }
  const cw = W / COLS, ch = H / ROWS, cells = Array.from({ length: ROWS * COLS }, () => []);
  for (const c of comps) if (c.n >= 40) cells[Math.min(ROWS - 1, Math.floor(c.sy / c.n / ch)) * COLS + Math.min(COLS - 1, Math.floor(c.sx / c.n / cw))].push(c);
  const frames = cells.map((cs, i) => {
    if (!cs.length) throw new Error(`${id}: 빈 칸 ${i}`);
    let x0 = W, x1 = 0, y0 = H, y1 = 0, n = 0, sx = 0; const set = new Set();
    for (const c of cs) for (const p of c.px) { const x = p % W, y = (p / W) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); n++; sx += x; set.add(p); }
    return { x0, x1, y0, y1, ax: sx / n, set };
  });
  const sc = BODY / (frames[0].x1 - frames[0].x0 + 1);
  let L = 0, R = 0, T = 0;
  for (const f of frames) { L = Math.max(L, f.ax - f.x0); R = Math.max(R, f.x1 - f.ax); T = Math.max(T, f.y1 - f.y0); }
  const FW = Math.ceil((L + R + 2) * sc) + 2 * PS, FH = Math.ceil((T + 2) * sc) + PT, AX = PS + Math.ceil(L * sc);
  const cut = async (f, s, flip) => {   // 그 칸 덩어리 + 한 점 둘레 반투명 테두리만
    const w = f.x1 - f.x0 + 3, h = f.y1 - f.y0 + 3, buf = Buffer.alloc(w * h * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const X = f.x0 - 1 + x, Y = f.y0 - 1 + y; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const p = Y * W + X;
      const own = f.set.has(p) || (RGB[p * 4 + 3] > 0 && (f.set.has(p - 1) || f.set.has(p + 1) || f.set.has(p - W) || f.set.has(p + W)));
      if (own) RGB.copy(buf, (y * w + x) * 4, p * 4, p * 4 + 4);
    }
    let img = sharp(buf, { raw: { width: w, height: h, channels: 4 } }); if (flip) img = img.flop();
    const ow = Math.max(1, Math.round(w * s)), oh = Math.max(1, Math.round(h * s));
    return { d: await sharp(await img.png().toBuffer()).resize(ow, oh, { kernel: "lanczos3" }).raw().toBuffer(), w: ow, h: oh };
  };
  const dir = path.join(OWN, "mount-" + id); fs.mkdirSync(dir, { recursive: true });
  const placed = {};
  for (const [r, [k, n]] of [["idle", 4], ["walk", 6], ["atk", 6], ["guard", 4]].entries()) for (let i = 0; i < n; i++) {
    const f = frames[r * COLS + i], c = await cut(f, sc, false), out = Buffer.alloc(FW * FH * 4);
    const left = Math.round(AX - (f.ax - f.x0 + 1) * sc), top = FH - c.h + Math.round(sc);
    for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) {
      const q = (y * c.w + x) * 4; if (c.d[q + 3] < 128) continue; const X = left + x, Y = top + y; if (X < 0 || Y < 0 || X >= FW || Y >= FH) continue;
      c.d.copy(out, (Y * FW + X) * 4, q, q + 3); out[(Y * FW + X) * 4 + 3] = 255;
    }
    placed[k + i] = out;
    await sharp(out, { raw: { width: FW, height: FH, channels: 4 } }).png().toFile(path.join(dir, `${k}-${i}.png`));
  }
  // legTop(다리 윗줄) = 아래에서 올라가며 칠한 폭이 가장 넓은 줄의 3/4 를 처음 넘는 줄 아래
  const op = (b, x, y) => b[(y * FW + x) * 4 + 3] > 0, still = placed.idle0, cnt = [];
  for (let y = 0; y < FH; y++) { let c = 0; for (let x = 0; x < FW; x++) if (op(still, x, y)) c++; cnt.push(c); }
  const mx = Math.max(...cnt); let legTop = FH - 1; while (legTop > 0 && cnt[legTop - 1] < 0.75 * mx) legTop--;
  const [seatX, seatY] = cfg.seat, PX = 10, PY0 = 3, PY1 = 10;
  const px = (b, x, y) => (x < 0 || y < 0 || x >= FW || y >= FH ? [0, 0, 0, 0] : [...b.subarray((y * FW + x) * 4, (y * FW + x) * 4 + 4)]);
  const track = (b) => {
    let best = [Infinity, 0, 0];
    for (let dy = -14; dy <= 14; dy++) for (let dx = -10; dx <= 10; dx++) {
      let s = (Math.abs(dx) + Math.abs(dy)) * 300;
      for (let y = seatY - PY0; y <= seatY + PY1; y++) for (let x = seatX - PX; x <= seatX + PX; x++) { const a = px(still, x, y), c = px(b, x + dx, y + dy); for (let q = 0; q < 4; q++) s += Math.abs(a[q] - c[q]); }
      if (s < best[0]) best = [s, dx, dy];
    }
    return best;
  };
  const pose = (k, n) => Array.from({ length: n }, (_, i) => { const [, dx, dy] = track(placed[k + i]); return { dx, dy, lean: 0, sy: 1, sx: 1, legs: 0 }; });
  const poseJson = { w: FW, h: FH, legTop, cx: AX, seat: [seatX, seatY], idle: [0, 1, 2, 3].map((i) => track(placed["idle" + i])[2]), poses: { walk: pose("walk", 6), atk: pose("atk", 6), guard: pose("guard", 4) } };
  fs.writeFileSync(path.join(dir, "pose.json"), JSON.stringify(poseJson));
  // 사냥터 줄 — 걷기 네 칸을 오른쪽 보게 뒤집어 312 칸 가운데(무게중심)에, 발은 칸 아래 30 점 위
  const C = 312, ts = cfg.td / (frames[COLS].x1 - frames[COLS].x0 + 1), comp = [];
  for (const [j, i] of RUN.entries()) {
    const f = frames[COLS + i], c = await cut(f, ts, true);
    const left = Math.max(j * C, Math.min(j * C + C - c.w, Math.round(j * C + C / 2 - (f.x1 - f.ax + 1) * ts)));
    comp.push({ input: await sharp(c.d, { raw: { width: c.w, height: c.h, channels: 4 } }).png().toBuffer(), left, top: Math.max(0, C - 30 - c.h) });
  }
  const row = path.join(os.tmpdir(), `nb-mount-anim-${id}.png`);
  await sharp({ create: { width: C * 4, height: C, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(comp).png().toFile(row);
  execFileSync(process.execPath, [path.join(ROOT, "scripts/retro/nb-mount-strips.mjs"), row, `${id}:${cfg.saddle}`], { cwd: ROOT, stdio: "inherit" });
  if (cfg.anchorY) {
    const p = path.join(ROOT, "src/titans/topdown/mountAnchors.json"), raw = fs.readFileSync(p, "utf8"), a = JSON.parse(raw);
    cfg.anchorY.forEach((y, i) => { a[id][i].y = y; });
    fs.writeFileSync(p, JSON.stringify(a, null, 1) + (raw.endsWith("\n") ? "\n" : ""));
  }
  console.log(id, { FW, FH, legTop, seat: cfg.seat, walk: poseJson.poses.walk.map((p) => `${p.dx}/${p.dy}`).join(" ") });
}

const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(CFG);
for (const id of ids) await one(id);
