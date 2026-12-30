// 나노바나나 3 효과 시트 → 4칸 띠(2026-12-17 손맛 리뷰: 이동 · 질주 · 예고 · 모으기 · 받아치기 · 쓰러짐이 몸으로 안 보였다)
//   원본 = vendor/nanobanana/hunter/fx2/sheet-*.webp(줄마다 한 효과 · 4칸). 결과 = 같은 폴더 <이름>.png → nb-hunter.mjs 가 팩으로 옮긴다.
//   glow = 검은 바탕(밝기가 곧 알파, 더해 그리는 빛) · key = 자홍 바탕(먼 색은 불투명, 가까운 색은 초록 채널로 알파를 재고 바탕 색을 빼 낸다)
//   격자 경계는 예상 자리(k/n) ±12% 안에서 알파 합이 가장 작은 줄 · 열 — 빛 번짐이 칸 사이를 이어 빈 줄로는 나뉘지 않는다
import fs from "node:fs";
import sharp from "sharp";

const SRC = "scripts/retro/vendor/nanobanana/hunter/fx2";
const SHEETS = [
  { file: "sheet-glow.webp", mode: "glow", rows: ["speed-lines", "rush-aura", "warn-mark", "charge-aura", "parry-flash"] },
  { file: "sheet-dust.webp", mode: "key", rows: ["step-dust", "smoke-poof"] },
  // 베기 · 돌진 효과(2026-12-18, 사용자: "대시나 공격 스킬 이펙트가 부자연스럽지 않게") — 흰 빛으로 받아 아래 VARIANTS 가 원소 색을 입힌다
  { file: "sheet-slash.webp", mode: "glow", rows: ["slash-arc", "slash-x", "slash-cut", "slash-ring", "flame-trail"] },
  // 캐릭터 고유 스킬 · 원소 스킬에 남은 옛 Ninja Adventure 도트(20~54점을 70~200점으로 키워 굵은 점 덩어리로 보였다, 2026-12-18 사용자: "캐릭터 변경시에도 전체다 애니메이션 자연스러워야")
  //   — 옛 이름 그대로 덮는다. 빛은 검은 바탕(glow), 물 · 돌 · 잎 · 쿠나이는 자홍 바탕(key)
  { file: "sheet-magic.webp", mode: "glow", rows: ["thunder", "aura", "spirit", "ice", "boost"] },
  { file: "sheet-hit.webp", mode: "glow", rows: ["ring", "spark", "claw"] },
  { file: "sheet-earth.webp", mode: "key", despill: true, rows: ["water", "rockspike", "rock", "pillar", "plant", "kunai"] },
  // 각성(2026-12-18, 12-18 설계 메모 "변신") — 변신 폭발 · 칸 각성 금빛 불꽃 오라 · 백호 빙의 흰 얼음 오라 · 마무리 일격 빛기둥
  { file: "sheet-awaken.webp", mode: "glow", rows: ["awk-burst", "awk-khan", "awk-baekho", "awk-finish"] },
  // 초원 이펙트 6판(2026-12-30 사용자: "스킬 이펙트 리소스가 난해 · 몽골 초원 리소스 풍에 어색하지 않게") — 뒤에 둔 시트가 같은 이름을 덮는다.
  //   스킬 아이콘(nb-soft-icons skills-steppe-a)과 같은 모티프로: 먹구름 번개 · 하닥 비단 바람 기운 · 호박빛 말 혼령 · 풀잎 회오리 · 늑대 발톱(보랏빛)
  { file: "sheet-steppe-glow.webp", mode: "glow", rows: ["thunder", "aura", "spirit", "boost", "claw"] },
  //   화살 관통 탄(옛 쿠나이 자리 · 오른쪽을 보는 그림 그대로) · 흙더미 돌가시 · 불붙은 바위(유성우) · 얼음 강 물기둥
  //   불 · 돌 · 먼지 폭발과 금빛 바람 돔(끝없는 매듭 ulzii) — nb-hunter 가 옛 boom · barrier 띠 대신 이 둘을 explosion · shield 로 쓴다
  { file: "sheet-steppe-glow2.webp", mode: "glow", rows: ["explosion", "shield"] },
  { file: "sheet-steppe-key1.webp", mode: "key", despill: true, tone: { kunai: "warm", rockspike: "warm", pillar: "cool" }, shaft: ["kunai"], rows: ["kunai", "rockspike", "rock", "pillar"] },
  //   물보라 · 말굽 흙먼지(step-dust = dust) · 흙먼지 뭉게구름(smoke-poof = smoke · 몬스터 쓰러짐) · 풀잎 회오리
  { file: "sheet-steppe-key2.webp", mode: "key", despill: true, tone: { water: "cool", "step-dust": "warm", "smoke-poof": "warm", plant: "cool" }, rows: ["water", "step-dust", "smoke-poof", "plant"] },
];
const FACTOR = 3, T = 0.16, KEY = [255, 0, 255];

const valleys = (n, k, sum) => {
  const cuts = [0];
  for (let i = 1; i < k; i++) {
    const c = Math.round((n * i) / k), r = Math.round(n * 0.12);
    let best = c, bv = Infinity;
    for (let j = c - r; j <= c + r; j++) { const v = sum(j); if (v < bv) { bv = v; best = j; } }
    cuts.push(best);
  }
  cuts.push(n - 1);
  return cuts.slice(0, -1).map((c, i) => [c, cuts[i + 1]]);
};

for (const sh of SHEETS) {
  const { data: px, info } = await sharp(`${SRC}/${sh.file}`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height;
  const A = new Float32Array(W * H), P = new Float32Array(W * H * 3);   // 알파 · 알파를 곱한 색
  for (let i = 0; i < W * H; i++) {
    const r = px[i * 4], g = px[i * 4 + 1], b = px[i * 4 + 2];
    let a;
    if (sh.mode === "glow") { a = Math.max(r, g, b) / 255; if (a < 0.07) a = 0; P[i * 3] = r / 255; P[i * 3 + 1] = g / 255; P[i * 3 + 2] = b / 255; }
    else {
      const d = Math.hypot(r - KEY[0], g - KEY[1], b - KEY[2]);
      a = d >= 150 ? 1 : Math.min(1, g / 170); if (a < 0.12) a = 0;
      const un = (c, k) => Math.max(0, Math.min(255, (c - (1 - a) * k) / Math.max(a, 1e-3)));
      let R = un(r, KEY[0]), G = un(g, KEY[1]), B = un(b, KEY[2]);
      // despill — 자홍이 번진 가장자리(빨강 · 파랑이 둘 다 초록보다 큼)를 회색 쪽으로. 쿠나이 손잡이 · 잎 · 물 테두리가 보랏빛이었다
      if (sh.despill) { const m = Math.min(R, B); if (m > G) { R -= m - G; B -= m - G; } }
      P[i * 3] = (R / 255) * a; P[i * 3 + 1] = (G / 255) * a; P[i * 3 + 2] = (B / 255) * a;
    }
    if (a === 0) P[i * 3] = P[i * 3 + 1] = P[i * 3 + 2] = 0;
    A[i] = a;
  }
  const bands = valleys(H, sh.rows.length, (y) => { let v = 0; for (let x = 0; x < W; x++) v += A[y * W + x]; return v; });
  for (const [ri, [y0, y1]] of bands.entries()) {
    const name = sh.rows[ri];
    const cols = valleys(W, 4, (x) => { let v = 0; for (let y = y0; y <= y1; y++) v += A[y * W + x]; return v; });
    // 칸마다 그림이 있는 상자 → 가장 큰 상자에 맞춰 가운데 정렬
    const boxes = cols.map(([c0, c1]) => {
      let t = y1, bt = y0, l = c1, r = c0;
      for (let y = y0; y <= y1; y++) for (let x = c0; x <= c1; x++) if (A[y * W + x] > T) { if (y < t) t = y; if (y > bt) bt = y; if (x < l) l = x; if (x > r) r = x; }
      return { x0: l, x1: r, t, b: bt, c0, c1, y0, y1 };
    });
    const pad = 6, cw = Math.max(...boxes.map((b) => b.x1 - b.x0 + 1)) + pad * 2, ch = Math.max(...boxes.map((b) => b.b - b.t + 1)) + pad * 2;
    const fw = Math.ceil(cw / FACTOR), fh = Math.ceil(ch / FACTOR), out = Buffer.alloc(fw * 4 * fh * 4);
    for (const [fi, bx] of boxes.entries()) {
      // shaft: 탄처럼 칸을 돌려 그리는 띠는 화살대(가장 많이 찬 가로줄)를 칸 가운데에 — 상자 가운데로 맞추면 꼬리 바람이 큰 칸에서 화살이 11px 처져 날며 출렁였다
      let cy = (bx.t + bx.b) / 2;
      if (sh.shaft?.includes(name)) { let best = -1; for (let y = bx.t; y <= bx.b; y++) { let n = 0; for (let x = bx.x0; x <= bx.x1; x++) if (A[y * W + x] > 0.8) n++; if (n > best) { best = n; cy = y; } } }
      const ox = Math.round((bx.x0 + bx.x1) / 2 - cw / 2), oy = Math.round(cy - ch / 2);
      for (let Y = 0; Y < fh; Y++) for (let X = 0; X < fw; X++) {
        let sa = 0, sr = 0, sg = 0, sb = 0, n = 0;
        for (let dy = 0; dy < FACTOR; dy++) for (let dx = 0; dx < FACTOR; dx++) {
          const x = ox + X * FACTOR + dx, y = oy + Y * FACTOR + dy; n++;
          if (x < bx.c0 || x > bx.c1 || y < bx.y0 || y > bx.y1 || x < 0 || x >= W) continue;   // 이웃 칸 빛이 새지 않게 제 칸 안만
          const i = y * W + x; sa += A[i]; sr += P[i * 3]; sg += P[i * 3 + 1]; sb += P[i * 3 + 2];
        }
        const a = sa / n; if (a < 0.05) continue;
        const o = (Y * fw * 4 + fi * fw + X) * 4;
        out[o] = Math.min(255, Math.round((sr / n / a) * 255)); out[o + 1] = Math.min(255, Math.round((sg / n / a) * 255)); out[o + 2] = Math.min(255, Math.round((sb / n / a) * 255)); out[o + 3] = Math.round(Math.min(1, a) * 255);
      }
    }
    // 자홍이 밴 옅은 빛(화살 꼬리 · 흙먼지가 분홍, 물기둥 끝이 보라)을 그 줄의 제 색으로 — warm = 크림 · 흙빛, cool = 얼음빛. 밝기는 그대로
    const tone = sh.tone?.[name];
    if (tone) for (let o = 0; o < out.length; o += 4) {
      if (!out[o + 3]) continue;
      const r = out[o], g = out[o + 1], b = out[o + 2], L = (r + g + b) / 3;
      const k = tone === "warm" ? (r > g + 8 && Math.abs(g - b) < 14 ? [1.08, 1, 0.84] : null) : (b > g + 30 ? [0.82, 0.97, 1.12] : null);   // despill 뒤라 분홍은 붉은 회색(g≈b), 보라는 남보라(b≫g)로 남는다
      if (k) for (let c = 0; c < 3; c++) out[o + c] = Math.min(255, Math.round(L * k[c]));
    }
    await sharp(out, { raw: { width: fw * 4, height: fh, channels: 4 } }).png({ compressionLevel: 9 }).toFile(`${SRC}/${name}.png`);
    console.log(`${name}: ${fw}x${fh} × 4`);
  }
}

// 원소 색 · 방향 — 옛 도트(world.json big · cutx · cut · circ · flam, Ninja Adventure)를 같은 이름으로 덮는다. 부르는 쪽 각도 약속을 그대로 지키게
//   big = 볼록한 쪽이 오른쪽(옛 도트는 아래) — 사냥터가 휘두르는 쪽 각도로 돌린다(skillFx arc). cut = 왼쪽 아래 → 오른쪽 위 대각(시안 가로 줄 → -45°)
//   색은 알파로 — 빛 띠는 색이 거의 흰색이고 밝기가 알파에 있다. 옅은 가장자리는 원소 색, 진한 심은 흰색.
//   밝은 풀밭 위에서 옅은 빛이 묻혀(첫 캡처) 베기 · 고리는 알파를 a^0.65 × 1.1 로 올린다. 불꽃은 그대로
const EL = { blade: [110, 170, 255], crimson: [255, 60, 90], void: [175, 100, 255], light: [255, 215, 90], fire: [255, 130, 40], ice: [120, 210, 255], leaf: [120, 230, 110] };
//   thin = 탄이 맞은 자리 베기(옛 thin-blade · thin-leaf) — 큰 초승달과 같은 그림, 칼날 · 잎 색
const VARIANTS = [["slash-arc", "big", 0, ["blade", "crimson", "void"]], ["slash-arc", "thin", 0, ["blade", "leaf"]], ["slash-x", "cutx", 0, ["blade", "void", "light", "crimson"]], ["slash-cut", "cut", -45, ["blade", "fire", "ice", "void", "leaf"]], ["slash-ring", "circ", 0, [null, "ice", "leaf", "crimson", "light"]], ["flame-trail", "flam", 0, [null]],
  // 각성(2026-12-18) — 칸 각성 평타 쓸어 치기 = 금빛 고리(circ-light), 백호 빙의 = 흰푸른 발톱(claw-ice, 붉은 발톱 띠에 얼음 색)
  ["claw", "claw", 0, ["ice"]]];
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
for (const [src, base, deg, els] of VARIANTS) {
  const m = await sharp(`${SRC}/${src}.png`).metadata(), cw = m.width / 4, ch = m.height;
  const frames = [];
  for (let i = 0; i < 4; i++) {
    let im = sharp(`${SRC}/${src}.png`).extract({ left: i * cw, top: 0, width: cw, height: ch });
    if (deg) im = sharp(await im.png().toBuffer()).rotate(deg, { background: { r: 0, g: 0, b: 0, alpha: 0 } });
    frames.push(await im.ensureAlpha().raw().toBuffer({ resolveWithObject: true }));
  }
  // 돌린 칸은 커지니 네 칸을 합친 그림 상자로 자른다(여백 2)
  const fw = frames[0].info.width, fh = frames[0].info.height;
  let x0 = fw, x1 = 0, y0 = fh, y1 = 0;
  for (const { data } of frames) for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) if (data[(y * fw + x) * 4 + 3] > 12) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  x0 = Math.max(0, x0 - 2); y0 = Math.max(0, y0 - 2); x1 = Math.min(fw - 1, x1 + 2); y1 = Math.min(fh - 1, y1 + 2);
  const ow = x1 - x0 + 1, oh = y1 - y0 + 1;
  for (const el of els) {
    const out = Buffer.alloc(ow * 4 * oh * 4), c = el && EL[el];
    for (const [fi, { data }] of frames.entries()) for (let y = 0; y < oh; y++) for (let x = 0; x < ow; x++) {
      const i = ((y + y0) * fw + x + x0) * 4, o = (y * ow * 4 + fi * ow + x) * 4, a0 = data[i + 3] / 255, a = base === "flam" ? a0 : Math.min(1, Math.pow(a0, 0.65) * 1.1);
      if (!a0) continue;
      const w = c ? smooth(0.55, 0.95, a) : 1;
      for (let k = 0; k < 3; k++) out[o + k] = c ? Math.round(c[k] + (255 - c[k]) * w) : data[i + k];
      out[o + 3] = Math.round(a * 255);
    }
    const name = el ? `${base}-${el}` : base;
    await sharp(out, { raw: { width: ow * 4, height: oh, channels: 4 } }).png({ compressionLevel: 9 }).toFile(`${SRC}/${name}.png`);
    console.log(`${name}: ${ow}x${oh} × 4`);
  }
}
