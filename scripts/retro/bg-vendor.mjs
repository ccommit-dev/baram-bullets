// 배경 4판 — 받은 도트 맵(2026-12-09, 사용자가 맵 시안 6 · 8 · 9 · 11 을 고름: "캐릭터, 동료들이 움직이는 것과 경계선이 명확하게").
//   하늘 칸(.titans-background, 360 × 276)  = 맵 장면을 지평선(바닥이 시작하는 줄)에서 잘라 위쪽만.
//   바닥 칸(.titans-ground,     360 × 350)  = 지평선 아래 맵 바닥 + 캐릭터가 서는 길 띠(발 자리 43 ~ 77%)를 진한 외곽선으로 또렷하게.
//   두 칸 비율에 딱 맞게 잘라 cover 가 더 자르지 않는다. 맵 한 점 = 같은 크기(하늘 · 바닥 같은 배율), 최근접으로 키운다.
//   원본은 scripts/retro/vendor/maps/ (CC0) — 없으면 null 을 돌려 make-retro-pack 이 예전 그림(bg-chibi)을 쓴다.
import sharp from "sharp";
import { existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const DIR = join(dirname(fileURLToPath(import.meta.url)), "vendor", "maps");
const SKY_W = 360, SKY_H = 276, GR_W = 360, GR_H = 350;   // 사냥터 칸(CSS px, 390 폭 폰)
/** 길 띠 — 바닥 칸 높이 비율. 12초 동안 잰 상자 바닥: 동료 38 ~ 79% · 몬스터 56 ~ 74% · 주인공 59 ~ 62% (2026-12-09), 그림 발은 상자보다 조금 위 */
// 2026-12-15 (리포트 7번 "배경 초록 띠/갈색 땅 경계 어긋남"): 위 끝 0.28 → 0.03. 옆 보기 지평선이 44 → 30% 로 올라간 뒤(huntFocus.css) 길 위에 남은 띠가 숲에서는 흙 단면 · 용암처럼 보여 땅이 끊기고,
//   낮은 전장(PC)에서는 대열이 그 안에 섰다. 길이 지평선에 바로 닿게 하고 배경 쪽 풀 가장자리 한 줄만 남긴다
const LANE = [0.03, 0.87];

/**
 * 지역 → 맵. horizon = 바닥이 시작하는 맵 줄, cx = 보이는 창 가운데, w = 보이는 창 폭(맵 점), lane = 길 색(없으면 바닥 색에서),
 * grade = 색 돌리기(같은 맵을 다른 지역에 쓸 때)
 */
export const MAPS = {
  meadow: { file: "superpowers-11.png", horizon: 214, cx: 320, w: 300, lane: "#c9a465" },
  // 숲 · 유적 · 심연(2026-12-09 맵 시안 6 · 8 · 9 — OpenGameArt CC0: Forest Pass · Phantasy Dungeon Entrance(미리보기 3배 → 1배) · Gothicvania Town(background + middleground 겹침, 사람 없는 층))
  forest: { file: "forest-pass.png", horizon: 112, cx: 120, w: 240, lane: "#8a6440" },
  ruins: { file: "phantasy-dungeon-entrance.png", horizon: 113, cx: 184, w: 148, lane: "#8c8a62" },
  // 화산(2026-12-09, 사용자 "이어서 진행" — 고른 맵이 없어 같은 CC0 묶음의 밤 갈라진 땅을 용암빛으로 돌림)
  volcano: { file: "superpowers-1-night.png", horizon: 200, cx: 320, w: 300, lane: "#7a4a3a", grade: { mul: [1.45, 0.72, 0.45], add: [45, 10, 0] } },
  abyss: { file: "gothicvania-town.png", horizon: 230, cx: 192, w: 300, lane: "#6e5470" },
};

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
const mul = (c, k) => c.map((v) => clamp(v * k));
const mix = (a, b, t) => a.map((v, i) => clamp(v + (b[i] - v) * t));

async function load(spec) {
  const p = join(DIR, spec.file);
  if (!existsSync(p)) return null;
  const { data, info } = await sharp(p).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { d: data, W: info.width, H: info.height };
}
const px = (m, x, y) => { x = Math.max(0, Math.min(m.W - 1, x)); y = Math.max(0, Math.min(m.H - 1, y)); const i = (y * m.W + x) * 4; return [m.d[i], m.d[i + 1], m.d[i + 2]]; };
/** 맵 점 그림(w × h, RGB 배열) → 최근접으로 키운 webp */
async function out(w, h, get, scale) {
  const buf = Buffer.alloc(w * h * 3);
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) { const c = get(x, y); buf.set(c, (y * w + x) * 3); }
  return sharp(buf, { raw: { width: w, height: h, channels: 3 } }).resize(w * scale, h * scale, { kernel: "nearest" }).webp({ lossless: true }).toBuffer();
}
const geom = (spec, m) => {
  const w = Math.min(spec.w || m.W, m.W), x0 = Math.max(0, Math.min(m.W - w, Math.round(spec.cx - w / 2)));
  return { w, x0, hs: Math.round((w * SKY_H) / SKY_W), hg: Math.round((w * GR_H) / GR_W), scale: Math.max(1, Math.ceil(720 / w)) };
};

/** 하늘 칸 — 지평선 위 장면(모자라면 맨 윗줄을 늘린다) */
export async function skyVendor(id) {
  const spec = MAPS[id]; if (!spec) return null;
  const m = await load(spec); if (!m) return null;
  const g = geom(spec, m), top = spec.horizon - g.hs;
  return out(g.w, g.hs, (x, y) => grade(spec, px(m, g.x0 + x, Math.max(0, top + y))), g.scale);
}

/** 바닥 칸 — 지평선 아래 맵 바닥(모자라면 마지막 띠를 되풀이) + 길 띠 */
export async function groundVendor(id) {
  const spec = MAPS[id]; if (!spec) return null;
  const m = await load(spec); if (!m) return null;
  const g = geom(spec, m), avail = m.H - spec.horizon, rep = Math.max(4, Math.min(24, Math.floor(avail / 3)));
  const floor = (x, y) => px(m, g.x0 + x, spec.horizon + (y < avail ? y : avail - rep + ((y - avail) % rep)));
  // 길 색 — 바닥 가운데 색과 흙색을 섞거나 지정 색. 외곽선은 바닥보다 훨씬 진하게
  let base = [0, 0, 0]; for (let k = 0; k < 64; k += 1) base = base.map((v, i) => v + floor((k * 37) % g.w, Math.round(g.hg * 0.6) + (k % 8))[i] / 64);
  const lane = spec.lane ? hex(spec.lane) : mix(base, [176, 138, 90], 0.55);
  const L = { ink: mul(base, 0.32), rim: mul(lane, 1.18), body: lane, dot: mul(lane, 0.86), low: mul(lane, 0.8), shade: mul(base, 0.7) };
  const y0 = Math.round(g.hg * LANE[0]), y1 = Math.round(g.hg * LANE[1]);
  // 가장자리 들쭉날쭉 1점 — 계단 물결(직선보다 길 같다)
  const bump = (x, s) => (Math.sin(x * 0.21 + s) + Math.sin(x * 0.073 + s * 2) > 0.9 ? 1 : 0);
  const sp = Math.max(1, Math.round(g.w / 180));   // 외곽선 굵기 — 화면에서 2px 남짓
  return out(g.w, g.hg, (x, y) => {
    const a = y0 - bump(x, 1) * sp, b = y1 + bump(x, 4) * sp;
    if (y < a - sp) return grade(spec, y >= a - 3 * sp ? mix(floor(x, y), L.shade, 0.35) : floor(x, y));   // 길 위 가장자리 그늘
    if (y < a) return L.ink;
    if (y < a + sp) return L.rim;
    if (y < a + 3 * sp) return L.low;   // 위 가장자리 아래 한 단 그늘 — 길이 바닥보다 한 칸 꺼져 보인다
    if (y < b - 2 * sp) {
      // 자갈: sp × sp 점 둘(밝은 위 · 진한 아래), 얼룩: 큰 물결 두 개가 겹치는 곳만 한 단 진하게
      const cx = Math.floor(x / (3 * sp)), cy = Math.floor((y - a) / (3 * sp)), hsh = (cx * 92821 + cy * 68917) % 211;
      if (hsh < 9) { const ix = x - cx * 3 * sp, iy = y - a - cy * 3 * sp; if (ix < 2 * sp && iy < 2 * sp) return iy < sp ? L.rim : L.dot; }
      const blot = Math.sin(x * 0.045 + y * 0.02) + Math.sin(y * 0.09 - x * 0.013);
      return blot > 1.25 ? L.dot : (x * 73 + y * 151) % 97 < 3 ? L.dot : L.body;
    }
    if (y < b - sp) return L.low;
    if (y < b) return L.ink;
    return grade(spec, y < b + 2 * sp ? mix(floor(x, y), L.shade, 0.5) : floor(x, y));
  }, g.scale);
}

function grade(spec, c) {
  if (!spec.grade) return c;
  const { mul: k = [1, 1, 1], add = [0, 0, 0] } = spec.grade;
  return c.map((v, i) => clamp(v * k[i] + add[i]));
}

/**
 * 성문 방어 배경(2026-12-09, 사용자: "배경은 캐릭터랑 동료 위치 신경써서 콘텐츠에 넣어주고") — 사냥터와 같은 받은 맵 장면 + 같은 점 크기로 줄인 성문 · 주민.
 *   틀은 옛 성문 그림과 같다(세로 180 × 263 · 가로 띠 180 × 123, 땅줄 gy = 아래에서 52 · 16) — draw.ts 가 그림 아래 가장자리를 바닥선 + 40 에 앉히므로
 *   주인공은 문 앞 땅(gy 아래)을 다니고, 문 양옆 주민 자리 · 바위가 떨어지는 하늘(gy 위)은 그대로다.
 *   하늘 = 맵의 지평선 위(성벽 꼭대기에 지평선을 맞춘다), 땅 = 지평선 아래 맵 바닥, 성문 · 주민 = gateChibiSvg(gateOnly) 를 맵 점 크기로 줄여 24색 · 1점 외곽선.
 */
export async function gateVendor(id, wide, npcSheetOf) {
  const spec = MAPS[id]; if (!spec) return null;
  const m = await load(spec); if (!m) return null;
  const { gateChibiSvg } = await import("./bg-chibi.mjs");
  const { Dots } = await import("./dots.mjs");
  const lw = 180, lh = wide ? 123 : 263, lgy = lh - (wide ? 16 : 52);
  const w = Math.min(spec.w || m.W, m.W), x0 = Math.max(0, Math.min(m.W - w, Math.round(spec.cx - w / 2)));
  const r = w / lw, H = Math.round(lh * r), gy = Math.round(lgy * r);
  const avail = m.H - spec.horizon, rep = Math.max(4, Math.min(24, Math.floor(avail / 3)));
  const sky0 = gy - Math.round((wide ? 31 : 50) * r);   // 성벽 높이 U(50) — 가로 띠는 × 0.62
  const back = Buffer.alloc(w * H * 4);
  for (let y = 0; y < H; y += 1) for (let x = 0; x < w; x += 1) {
    // 하늘: 맵 지평선을 성벽 꼭대기(sky0)에 맞춘다 — 문 그림이 폭을 거의 다 덮어 장면은 지붕 위로만 보인다. 맵 위가 모자라면 맨 윗줄을 늘린다(띠를 되풀이하면 나무 줄이 층층이 겹쳐 보였다)
    let my;
    if (y < sky0) { my = spec.horizon - (sky0 - y); if (my < 0) my = 0; }
    else if (y < gy) my = spec.horizon - 1;   // 성벽 뒤(가려짐)
    else my = spec.horizon + ((y - gy) < avail ? y - gy : avail - rep + ((y - gy - avail) % rep));
    const c = grade(spec, px(m, x0 + x, my)), i = (y * w + x) * 4;
    back[i] = c[0]; back[i + 1] = c[1]; back[i + 2] = c[2]; back[i + 3] = 255;
  }
  // 성문 · 주민 층 — 원래 크기로 그리고(주민은 npc 첫 칸) 맵 점 크기로 줄인다
  const { svg, npcAt, W, H: SH } = gateChibiSvg(id, wide, { gateOnly: true });
  const comps = [];
  if (npcSheetOf) {
    const who = { meadow: ["frog", "otter"], forest: ["frog", "hog"], ruins: ["frog", "crane"], volcano: ["frog", "badger"], abyss: ["frog", "mole"] }[id];
    for (const [k, [x, y, flip]] of npcAt.entries()) {
      const cell = await (await npcSheetOf(who[k])).png().toBuffer().then((b) => sharp(b).extract({ left: 0, top: 0, width: 160, height: 160 }).toBuffer());
      const size = Math.round(160 * (wide ? 0.62 : 1));
      let img = sharp(cell).resize(size, size); if (flip) img = img.flop();
      comps.push({ input: await img.png().toBuffer(), left: Math.round(x - size / 2), top: Math.round(y - size * 0.9) });
    }
  }
  const layer = await sharp(Buffer.from(svg)).png().toBuffer().then((b) => sharp(b).composite(comps).png().toBuffer());
  const small = await sharp(layer).resize(w, Math.round(SH * (w / W)), { kernel: "lanczos3" }).ensureAlpha().raw().toBuffer();
  const sh = Math.round(SH * (w / W));
  for (let i = 3; i < small.length; i += 4) small[i] = small[i] >= 120 ? 255 : 0;
  const q = await sharp(small, { raw: { width: w, height: sh, channels: 4 } }).png({ palette: true, colours: 24, dither: 0 }).toBuffer();
  const gd = new Dots(w, sh); gd.d = Buffer.from(await sharp(q).ensureAlpha().raw().toBuffer());
  // 맵과 같은 빛 — 지역 색 돌리기를 성문에는 반만(다 입히면 화산 성문이 주황 한 덩이), 그리고 1점 외곽선
  if (spec.grade) for (let i = 0; i < gd.d.length; i += 4) if (gd.d[i + 3]) { const o = [gd.d[i], gd.d[i + 1], gd.d[i + 2]], c = mix(o, grade(spec, o), 0.5); gd.d[i] = c[0]; gd.d[i + 1] = c[1]; gd.d[i + 2] = c[2]; }
  gd.outline([34, 22, 28]);
  for (let y = 0; y < Math.min(sh, H); y += 1) for (let x = 0; x < w; x += 1) {
    const i = (y * w + x) * 4; if (!gd.d[i + 3]) continue;
    back[i] = gd.d[i]; back[i + 1] = gd.d[i + 1]; back[i + 2] = gd.d[i + 2];
  }
  const scale = Math.max(1, Math.round((lw * K_GATE) / w));
  return sharp(back, { raw: { width: w, height: H, channels: 4 } }).resize(w * scale, H * scale, { kernel: "nearest" }).webp({ lossless: true }).toBuffer();
}
const K_GATE = 4;   // 옛 성문 그림 배율(bg-chibi K) — 비슷한 크기로 내보낸다(그리는 쪽은 naturalWidth 로 맞춘다)
