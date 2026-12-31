// 지역 지도(bg)의 물 · 허공 마스크를 굽는다 (2026-12-14, 사용자: "물이나 돌무더기 같은 장애물은 못가게 몬스터도 못가는게 맞는거같은데")
//   public/skinpacks/retro/topdown/bg/<지역>.png 에서 파란 물빛 점(파랑이 빨강보다 45 이상 · 초록 이상 · 채도 45 이상)을 골라
//   4연결 덩어리 중 13000점 이상만 남긴다(설원 천막 · 눈 그늘 · 하늘 지역 파란 나무는 작은 덩어리라 빠진다).
//   4 × 4 점을 한 칸으로 줄여(반 이상 물이면 물) src/titans/topdown/waterMasks.json 에 줄 단위 길이 부호로 적는다.
//   bg 그림을 다시 구우면 이 스크립트도 다시 돌린다. 실행: node scripts/retro/topdown-water.mjs
import sharp from "sharp";
import { readdirSync, writeFileSync } from "node:fs";
const DIR = "public/skinpacks/retro/topdown/bg/", OUT = "src/titans/topdown/waterMasks.json", K = 4, MIN = 13000;
// 하늘 지역(abyss)은 짙은 파란 구멍만 허공이다 — 옅은 하늘색은 구름 그늘이라 막으면 안 보이는 벽이 된다
const isVoid = (r, g, b) => r < 60 && b >= 150 && b - g >= 60;
const isWater = (r, g, b) => b >= 120 && b - r >= 45 && b >= g && Math.max(r, g, b) - Math.min(r, g, b) >= 45;
// 6~10지역(2026-12-31, 60일 확장)은 지도마다 막을 땅이 달라 규칙이 따로다
//   steppe2 어두운 남색 연못 · tundra 깊은 푸른 물(옅은 하늘빛 얼음 호수는 걷는 땅이라 뺀다) · citadel 용암 · sky 별빛 허공(구름은 걷는 땅) · desert2 는 막을 물이 없다
const RULES = {
  steppe2: { hit: () => false, min: 1 },   // 연못은 땅 그늘과 같은 색이라 bgObstacles 의 r 칸으로 막는다
  desert2: { hit: () => false, min: 1 },
  tundra: { hit: (r, g, b) => r < 105 && b >= 120 && b - r >= 55 && g < b - 25, min: 3000 },
  citadel: { hit: (r, g, b) => r >= 190 && g <= 175 && b <= 80 && r - g >= 55, min: 800 },
  sky: { hit: (r, g, b) => r < 58 && g < 52 && b < 110 && b >= r, min: 6000 },
};
const out = {};
for (const f of readdirSync(DIR).filter((x) => x.endsWith(".png")).sort()) {
  const area = f.replace(/\.png$/, "");
  const rule = RULES[area];
  const hit = rule ? rule.hit : area === "abyss" ? isVoid : isWater, min = rule ? rule.min : area === "abyss" ? 1500 : MIN;
  const { data, info } = await sharp(DIR + f).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, m = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i += 1) m[i] = hit(data[i * 3], data[i * 3 + 1], data[i * 3 + 2]) ? 1 : 0;
  const lab = new Int32Array(W * H).fill(-1), sizes = [];
  for (let s = 0; s < W * H; s += 1) {
    if (!m[s] || lab[s] >= 0) continue;
    const id = sizes.length, st = [s]; let n = 0; lab[s] = id;
    while (st.length) {
      const i = st.pop(), x = i % W, y = (i / W) | 0; n += 1;
      for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1]) if (j >= 0 && m[j] && lab[j] < 0) { lab[j] = id; st.push(j); }
    }
    sizes.push(n);
  }
  const w = Math.ceil(W / K), h = Math.ceil(H / K), cells = new Uint8Array(w * h);
  for (let cy = 0; cy < h; cy += 1) for (let cx = 0; cx < w; cx += 1) {
    let n = 0, t = 0;
    for (let y = cy * K; y < Math.min(H, cy * K + K); y += 1) for (let x = cx * K; x < Math.min(W, cx * K + K); x += 1) { t += 1; const i = y * W + x; if (m[i] && sizes[lab[i]] >= min) n += 1; }
    cells[cy * w + cx] = n * 2 >= t ? 1 : 0;
  }
  // 줄마다 "빈칸,물칸,빈칸,물칸…" 길이(36진수) — 물 칸이 없으면 빈 줄
  const rows = [];
  for (let y = 0; y < h; y += 1) {
    const runs = []; let v = 0, n = 0;
    for (let x = 0; x < w; x += 1) { if (cells[y * w + x] === v) n += 1; else { runs.push(n); v = 1 - v; n = 1; } }
    if (v === 1) runs.push(n);
    rows.push(runs.length > 1 || v === 1 ? runs.map((r) => r.toString(36)).join(",") : "");
  }
  const water = cells.reduce((a, b) => a + b, 0);
  out[area] = { w, h, k: K, iw: W, ih: H, rows };
  console.log(area, `${w}x${h}`, `물 ${(water / (w * h) * 100).toFixed(1)}%`);
}
writeFileSync(OUT, JSON.stringify(out) + "\n");
