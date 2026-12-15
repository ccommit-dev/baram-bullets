// 몬스터 걷기 4칸을 나노바나나 2(Google Gemini 이미지 모델) 걷기 그림으로 (2026-12-14, 사용자: "몬스터, 보스몬스터 애니메이션 어색한거 모두 … 다시 생성해서 동작하게")
//   own-derive 의 move-0..3 은 한 장을 늘이고 띄운 것뿐이라 다리가 안 움직여 사냥터에서 미끄러지듯 걸었다.
//   한 장(4×4)에 네 종을 한 줄씩 — 줄 안 네 칸은 한 번에 그려 몸 · 색이 튀지 않는다. 대기 · 공격 칸(idle · atk)은 그대로 둔다.
//   node scripts/retro/nb-monster-walk.mjs ref <참조 출력 png> <id,id,id,id>
//     → 칸마다 대기 0 칸을 정수배로 키워 네 번 놓은 자홍(--bg green 이면 초록) 바탕 참조(나노바나나 2에 같이 준다)
//   node scripts/retro/nb-monster-walk.mjs apply <nb-hunter-sheet --key flood 결과 png> <id,id,id,id> [--flip id ...]  (--flip id:칸 은 그 칸만 한 번 더 뒤집는다 — 한 줄 안에서 보는 방향이 섞여 온 공격 칸)
//     → 줄마다 네 칸을 k-centroid 로 대기 칸과 같은 키로 줄여 vendor/own/<id>/move-0..3.png 에 쓴다(발 · 가운데는 대기 칸에 맞춤)
//   뒤에 node scripts/retro/own-rebake.mjs <id ...> (옆 보기 팩) · node scripts/retro/topdown-sprites.mjs (사냥터)
import sharp from "sharp";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const OWN = join(dirname(fileURLToPath(import.meta.url)), "vendor", "own");
const argv = process.argv.slice(2), FLIP = new Set();
// --name nbatk — 걷기 대신 다른 동작 4칸(대장 공격 등)으로 쓸 때 파일 이름 앞부분(기본 move). 옆 보기 팩이 읽는 atk-* 는 덮지 않게 다른 이름으로
let NAME = "move"; { const i = argv.indexOf("--name"); if (i >= 0) { NAME = argv[i + 1]; argv.splice(i, 2); } }
// --fit 3 — 키를 그 칸(서 있는 칸) 하나에 맞춘다. 공격 칸은 팔 · 칼을 치켜든 칸이 키를 늘려 가운데 값으로 맞추면 몸이 걷기보다 작아졌다.
//   이때 출력 칸은 대기 칸보다 좌우 30% · 위 60% 넓다(치켜든 칼 · 내지른 앞발이 들어가게). 가운데 · 발 줄은 대기 칸과 같다
let FIT = -1; { const i = argv.indexOf("--fit"); if (i >= 0) { FIT = +argv[i + 1]; argv.splice(i, 2); } }
for (let i = argv.indexOf("--flip"); i >= 0; i = argv.indexOf("--flip")) { FLIP.add(argv[i + 1]); argv.splice(i, 2); }
// --bg green — 자홍 · 보라가 든 몸(수정 딱정벌레)은 초록 바탕으로 그리게 한다
let BGC = { r: 255, g: 0, b: 255, alpha: 1 }; { const i = argv.indexOf("--bg"); if (i >= 0) { if (argv[i + 1] === "green") BGC = { r: 0, g: 255, b: 0, alpha: 1 }; argv.splice(i, 2); } }
const [mode, file, list] = argv;
const ids = (list ?? "").split(",");
if (!["ref", "apply"].includes(mode) || !file || ids.length !== 4) { console.error("usage: nb-monster-walk.mjs ref|apply <png> <id,id,id,id>"); process.exit(1); }

const load = async (f) => { const { data, info } = await sharp(f).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { d: data, w: info.width, h: info.height }; };
const bbox = (f, x0 = 0, y0 = 0, w = f.w, h = f.h) => {
  let a = w, b = h, c = -1, e = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (f.d[((y0 + y) * f.w + x0 + x) * 4 + 3] > 40) { if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > e) e = y; }
  return c < 0 ? null : { x0: a, y0: b, x1: c, y1: e };
};

if (mode === "ref") {
  const C = 256, comp = [];
  for (let r = 0; r < 4; r++) {
    if (ids[r] === "-") continue;
    const f = await load(join(OWN, ids[r], "idle-0.png")), b = bbox(f), bw = b.x1 - b.x0 + 1, bh = b.y1 - b.y0 + 1;
    const k = Math.max(1, Math.floor(Math.min(200 / bw, 200 / bh)));
    const one = await sharp(join(OWN, ids[r], "idle-0.png")).extract({ left: b.x0, top: b.y0, width: bw, height: bh }).resize(bw * k, bh * k, { kernel: "nearest" }).png().toBuffer();
    for (let c = 0; c < 4; c++) comp.push({ input: one, left: c * C + Math.round((C - bw * k) / 2), top: r * C + C - 24 - bh * k });
  }
  await sharp({ create: { width: 1024, height: 1024, channels: 4, background: BGC } }).composite(comp).flatten({ background: BGC }).png().toFile(file);
  console.log("ref", file, ids.join(","));
} else {
  // 칸마다 덩어리 안 불투명 점을 밝기로 두 무리로 나눠 큰 무리의 평균 색 — ally-vendor.mjs kcentroid 와 같은 셈(외곽선 · 면 색이 섞인 중간색이 덜 생긴다)
  const kcentroid = (S, scale) => {
    const W = Math.max(1, Math.round(S.w * scale)), H = Math.max(1, Math.round(S.h * scale)), d = Buffer.alloc(W * H * 4);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const x0 = Math.floor(i / scale), x1 = Math.max(x0 + 1, Math.floor((i + 1) / scale)), y0 = Math.floor(j / scale), y1 = Math.max(y0 + 1, Math.floor((j + 1) / scale));
      const pts = []; let n = 0;
      for (let y = y0; y < Math.min(y1, S.h); y++) for (let x = x0; x < Math.min(x1, S.w); x++) { n++; const k = (y * S.w + x) * 4; if (S.d[k + 3] >= 128) pts.push([S.d[k], S.d[k + 1], S.d[k + 2]]); }
      if (!pts.length || pts.length * 2 < n) continue;
      const lum = (p) => p[0] * 0.3 + p[1] * 0.59 + p[2] * 0.11;
      let c = [pts.reduce((a, p) => (lum(p) < lum(a) ? p : a)), pts.reduce((a, p) => (lum(p) > lum(a) ? p : a))], g = [];
      for (let it = 0; it < 4; it++) {
        g = [[], []];
        for (const p of pts) { const e = c.map((q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2); g[e[0] <= e[1] ? 0 : 1].push(p); }
        c = g.map((m, t) => (m.length ? [0, 1, 2].map((ch) => m.reduce((a, p) => a + p[ch], 0) / m.length) : c[t]));
      }
      const best = g[0].length >= g[1].length ? 0 : 1, o = (j * W + i) * 4;
      d[o] = Math.round(c[best][0]); d[o + 1] = Math.round(c[best][1]); d[o + 2] = Math.round(c[best][2]); d[o + 3] = 255;
    }
    return { d, w: W, h: H };
  };
  const sheet = await load(file), C = sheet.w / 4;
  for (let r = 0; r < 4; r++) {
    const id = ids[r]; if (id === "-") continue;
    const idle = await load(join(OWN, id, "idle-0.png")), PX = FIT >= 0 ? Math.round(idle.w * 0.3) : 0, PY = FIT >= 0 ? Math.round(idle.h * 0.6) : 0;
    const base = { w: idle.w + 2 * PX, h: idle.h + PY }, b0i = bbox(idle), b0 = { x0: b0i.x0 + PX, x1: b0i.x1 + PX, y0: b0i.y0 + PY, y1: b0i.y1 + PY }, bh0 = b0.y1 - b0.y0 + 1, cx0 = (b0.x0 + b0.x1) / 2;
    // 네 칸을 자른다(칸 안 덩어리 상자) — 왼쪽을 보게(--flip 이면 뒤집기)
    const cells = [];
    for (let c = 0; c < 4; c++) {
      const b = bbox(sheet, c * C, r * C, C, C); if (!b) throw new Error(`${id} ${c} 칸이 비었다`);
      const w = b.x1 - b.x0 + 1, h = b.y1 - b.y0 + 1, d = Buffer.alloc(w * h * 4);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const sx = FLIP.has(id) !== FLIP.has(`${id}:${c}`) ? b.x1 - x : b.x0 + x; sheet.d.copy(d, (y * w + x) * 4, ((r * C + b.y0 + y) * sheet.w + c * C + sx) * 4, ((r * C + b.y0 + y) * sheet.w + c * C + sx) * 4 + 4); }
      cells.push({ d, w, h });
    }
    // 키 = 대기 칸 키 / 네 칸 키의 가운데 값 — 칸끼리 키 차이(걸음마다 들썩임)는 그대로 남는다. 칸(캔버스)을 넘으면 줄인다
    const hs = cells.map((f) => f.h).sort((a, b) => a - b), mid = FIT >= 0 ? cells[FIT].h : (hs[1] + hs[2]) / 2;
    let s = bh0 / mid;
    for (const f of cells) s = Math.min(s, (base.h - 2) / f.h, FIT >= 0 ? (base.w - 2) / f.w : Infinity);
    // 네 칸을 서로 맞춘다 — 첫 칸과 알파가 가장 많이 겹치는 x 차이로(상자 가운데로 맞추면 날개 · 꼬리 · 빗자루가 상자 폭을 바꿀 때마다 몸이 옆으로 미끄러진다).
    // 맞춘 네 칸을 합친 폭이 칸(캔버스)을 넘으면 줄여서 다시 맞추고, 합친 덩어리는 첫 칸이 대기 칸 가운데 오게 놓되 칸 밖으로 나가면 안으로 민다
    let ks, dx, x0u, wu;
    for (let pass = 0; pass < 4; pass++) {
      ks = cells.map((f) => { const k = kcentroid(f, s); return { k, b: bbox(k) }; });
      const on = (q, x, y) => q.k.d[(y * q.k.w + x) * 4 + 3] >= 40;
      const A = ks[0], w0 = A.b.x1 - A.b.x0 + 1, h0 = A.b.y1 - A.b.y0 + 1, g0 = new Uint8Array(w0 * h0);
      for (let y = A.b.y0; y <= A.b.y1; y++) for (let x = A.b.x0; x <= A.b.x1; x++) if (on(A, x, y)) g0[(y - A.b.y0) * w0 + x - A.b.x0] = 1;
      const R = Math.round(base.w / 5);
      dx = ks.map((q, c) => {
        const wc = q.b.x1 - q.b.x0 + 1, mid0 = Math.round((w0 - wc) / 2); if (c === 0) return 0;
        let best = -1, bd = mid0;
        for (let d = mid0 - R; d <= mid0 + R; d++) {
          let v = 0;
          for (let y = q.b.y0; y <= q.b.y1; y++) { const gy = y - q.b.y1 + A.b.y1 - A.b.y0; if (gy < 0 || gy >= h0) continue; for (let x = q.b.x0; x <= q.b.x1; x++) { const gx = x - q.b.x0 + d; if (gx >= 0 && gx < w0 && on(q, x, y)) v += g0[gy * w0 + gx]; } }
          if (v > best || (v === best && Math.abs(d - mid0) < Math.abs(bd - mid0))) { best = v; bd = d; }
        }
        return bd;
      });
      x0u = Math.min(...dx); wu = Math.max(...ks.map((q, c) => dx[c] + q.b.x1 - q.b.x0 + 1)) - x0u;
      if (wu <= base.w - 2 || FIT >= 0) break;   // --fit 은 칸마다 칸 안에만 들면 된다(아래에서 칸 안으로 민다)
      s *= (base.w - 2) / wu - 0.005;
    }
    const w0 = ks[0].b.x1 - ks[0].b.x0 + 1, G = Math.max(0, Math.min(base.w - wu, Math.round(cx0 - w0 / 2) + x0u));
    for (let c = 0; c < 4; c++) {
      const { k, b: kb } = ks[c], out = Buffer.alloc(base.w * base.h * 4);
      const left = Math.max(-kb.x0, Math.min(base.w - 1 - kb.x1, G - x0u + dx[c] - kb.x0)), top = b0.y1 - kb.y1;
      for (let y = 0; y < k.h; y++) for (let x = 0; x < k.w; x++) {
        const si = (y * k.w + x) * 4; if (k.d[si + 3] < 40) continue;
        const X = x + left, Y = y + top; if (X < 0 || Y < 0 || X >= base.w || Y >= base.h) continue;
        k.d.copy(out, (Y * base.w + X) * 4, si, si + 4);
      }
      await sharp(out, { raw: { width: base.w, height: base.h, channels: 4 } }).png().toFile(join(OWN, id, `${NAME}-${c}.png`));
    }
    console.log(id, `${base.w}x${base.h}`, "키", bh0, "배", s.toFixed(3));
  }
}
