/**
 * 릴스 화면용 도트 조각 (2026-12-15 사용자: "아이콘이나 릴스가 우와 포인트가 있게 리소스를 조금 더 수정") — 손으로 찍은 점 그림을 코드로 굽는다.
 *   금화 6칸 · 반짝이 별 3 · 손가락 · 소리 켬/끔 · 보상 액자 5색 · 숫자 글꼴에 없는 기호(, + G × % . ! -)
 * 숫자 0~9 는 게임이 쓰는 황금 · 은 숫자(vendor/nanobanana/hunter/font)를 그대로 쓰고, 기호만 그 숫자의 색 띠를 뽑아 같은 결로 만든다.
 * 예전에는 금화가 원, 손가락 · 소리가 이모지, 큰 숫자가 일반 글자라 도트 그림과 따로 놀았다.
 */
import sharp from "sharp";

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16), 255];
const mix = (a, b, t) => [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * t)).concat(255);
class Px {
  constructor(w, h) { this.w = w; this.h = h; this.d = Buffer.alloc(w * h * 4); }
  set(x, y, c) { if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const i = (y * this.w + x) * 4; for (let k = 0; k < 4; k += 1) this.d[i + k] = c[k]; }
  png() { return sharp(this.d, { raw: { width: this.w, height: this.h, channels: 4 } }).png().toBuffer(); }
}
/** 글자 그림 → 점 그림 */
function ascii(rows, pal) {
  const p = new Px(Math.max(...rows.map((r) => r.length)), rows.length);
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (pal[ch]) p.set(x, y, hex(pal[ch])); }));
  return p.png();
}

const COIN = { line: "#5a2e08", rim: "#f9d257", lit: "#fff4b0", face: "#e9a92a", deep: "#b5730f" };
/** 금화 한 칸 — 가로 반지름만 줄여 도는 모습. 가운데는 게임 골드 아이콘과 같은 네 갈래 별 */
function coin(rx) {
  const N = 18, c = (N - 1) / 2, p = new Px(N, N), ry = 8.4;
  for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) {
    const u = (x - c) / rx, v = (y - c) / ry, r = Math.hypot(u, v);
    if (r > 1) continue;
    const edge = Math.hypot((Math.abs(x - c) + 1) / rx, v) > 1 || Math.hypot(u, (Math.abs(y - c) + 1) / ry) > 1;
    let col = COIN.face;
    if (edge) col = COIN.line;
    else if (rx < 3) col = x < c ? COIN.lit : COIN.rim;
    else if (r > 0.66) col = u + v < -0.55 ? COIN.lit : u + v > 0.6 ? COIN.deep : COIN.rim;
    else { const a = Math.abs(x - c) * (8.4 / rx), b = Math.abs(y - c); if (a * b < 1.3 && a + b < 5) col = COIN.lit; else if (a + b < 4) col = COIN.rim; }
    p.set(x, y, hex(col));
  }
  return p.png();
}

/** 네 갈래 반짝이 — 가운데 흰색, 끝으로 갈수록 금빛 */
function star(n) {
  const N = n * 2 + 1, p = new Px(N, N);
  for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) {
    const a = Math.abs(x - n), b = Math.abs(y - n), long = Math.max(a, b), short = Math.min(a, b);
    if (short > Math.max(0, Math.round((1 - long / (n + 0.5)) * n * 0.34))) continue;
    p.set(x, y, hex(long + short * 2 < n * 0.55 ? "#ffffff" : long < n * 0.8 ? "#fff0a6" : "#f3bf45"));
  }
  return p.png();
}

const HAND = [
  "....OO..........", "...OWWO.........", "...OWWO.........", "...OWWO.........", "...OWWO.........", "...OWWOOO.......", "...OWWOWWOOO....", "...OWWOWWOWWOO..",
  ".OOOWWOWWOWWOWO.", "OWWOWWWWWWWWWWWO", "OWWWWWWWWWWWWWWO", ".OWWWWWWWWWWWWSO", "..OWWWWWWWWWWSSO", "..OWWWWWWWWWSSO.", "...OWWWWWWWSSSO.", "...OSWWWWWSSSO..",
  "....OOOOOOOOOO..", "....OLGGGGGGDO..", "....OGGGGGGDDO..", "....OOOOOOOOOO..",
];
const SPK = ["......OO", ".....OLO", "....OLGO", ".OOOLGGO", "OLLLGGGO", "OLGGGGGO", "OLGGGGGO", "OGGGGDDO", ".OOOGDDO", "....OGDO", ".....ODO", "......OO"];
const WAVE = [".....L..", "......L.", "..L...L.", "...L...L", "...L...L", "...L...L", "...L...L", "...L...L", "...L...L", "..L...L.", "......L.", ".....L.."];
const CROSS = ["........", "........", "........", ".RR..RR.", ".RRRRRR.", "..RRRR..", "..RRRR..", ".RRRRRR.", ".RR..RR.", "........", "........", "........"];
const UIPAL = { O: "#1a1233", W: "#fffaf0", S: "#d9c7b8", L: "#fff0a6", G: "#e9b949", D: "#a8701c", R: "#ff6b6b" };

/** 보상 액자 72점 — 게임 아이콘 테(금테 · 강철 안테 · 모서리 덧쇠)와 같은 구성. 안쪽은 등급 색 빛이 가운데에서 다섯 띠로 퍼진다 */
function frame(glow, deep) {
  const N = 72, p = new Px(N, N), lit = hex("#fff0a6"), gold = hex("#e9b949"), dark = hex("#8f5a14"), line = hex("#120c22"), st1 = hex("#6f7f9e"), st2 = hex("#3a4763");
  const g = hex(glow), dp = hex(deep), CUT = 5;
  for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) {
    const ex = Math.min(x, N - 1 - x), ey = Math.min(y, N - 1 - y), corner = CUT - (ex + ey);   // 모서리 깎기
    if (corner > 0) continue;
    const e = Math.min(ex, ey, ex + ey - CUT), tl = x + y < N;
    let c;
    if (e < 1) c = line; else if (e < 2) c = tl ? lit : gold; else if (e < 4) c = tl ? gold : dark; else if (e < 5) c = line; else if (e < 6) c = st1; else if (e < 8) c = st2; else if (e < 9) c = line;
    else {
      const r = Math.hypot(x - (N - 1) / 2, y - (N - 1) / 2) / 36, b = Math.min(5, Math.floor(r * 6 + ((x + y) % 2) * 0.28));
      c = mix(g, dp, b / 5);
    }
    const brace = ex + ey;   // 덧쇠 — 모서리 세모
    if (e >= 4 && brace < 24) c = brace >= 22 ? line : brace >= 21 ? lit : brace >= 19 ? gold : st2;
    if (e >= 4 && Math.abs(ex - 9) < 1.5 && Math.abs(ey - 9) < 1.5) c = ex + ey < 18 ? lit : gold;
    p.set(x, y, c);
  }
  return p.png();
}

// 숫자 글꼴에 없는 기호 — 안쪽 획만 적고 테두리는 두 점 부풀린다. [위치(위에서 몇 줄), 획]
const GLYPH = {
  ",": [13, ["###", "###", "###", ".##", "##."]],
  ".": [14, ["###", "###", "###"]],
  "-": [8, ["########", "########", "########"]],
  "+": [5, ["...###...", "...###...", "...###...", "#########", "#########", "#########", "...###...", "...###...", "...###..."]],
  "×": [6, ["##....##", "###..###", ".######.", "..####..", "..####..", ".######.", "###..###", "##....##"]],
  "!": [2, ["###", "###", "###", "###", "###", "###", "###", "###", "###", "###", "...", "...", "###", "###", "###", "###"]],
  "%": [2, [".##.....##", "####....##", "#..#...##.", "#..#...##.", "####..##..", ".##...##..", ".....##...", ".....##...", "....##....", "....##....", "...##..##.", "...##.####", "..##..#..#", "..##..#..#", ".##...####", ".##....##."]],
  G: [2, ["..#######.", ".#########", "####...###", "###.....##", "###.......", "###.......", "###.......", "###..#####", "###..#####", "###..#####", "###....###", "###....###", "###....###", "####...###", ".#########", "..#######."]],
};
async function glyphs(one) {
  const { data, info } = await sharp(one).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const at = (x, y) => [...data.subarray((y * info.width + x) * 4, (y * info.width + x) * 4 + 4)];
  const lum = (c) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
  // 줄마다 가장 밝은 점 = 그 높이의 획 색, 가장 어두운 점 = 테두리
  const ramp = [], rows = info.height; let ink = [255, 255, 255, 255];
  for (let y = 0; y < rows; y += 1) { let best = null; for (let x = 0; x < info.width; x += 1) { const c = at(x, y); if (c[3] < 200) continue; if (!best || lum(c) > lum(best)) best = c; if (lum(c) < lum(ink)) ink = c; } ramp.push(best ?? ramp.at(-1) ?? ink); }
  const body = ramp.map((c, y) => ramp[Math.max(3, Math.min(rows - 4, y))]);
  ink[3] = 255;
  const out = {};
  for (const [ch, [top, m]] of Object.entries(GLYPH)) {
    const w = m[0].length + 4, h = rows, p = new Px(w, h), on = (x, y) => m[y - top]?.[x - 2] === "#";
    for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
      if (on(x, y)) { p.set(x, y, on(x - 1, y) ? body[y].slice(0, 3).concat(255) : mix(body[y], [255, 255, 255], 0.3)); continue; }
      let near = false;
      for (let a = -2; a <= 2 && !near; a += 1) for (let b = -2; b <= 2; b += 1) if (Math.abs(a) + Math.abs(b) < 4 && on(x + a, y + b)) { near = true; break; }
      if (near) p.set(x, y, ink);
    }
    out[ch] = await p.png();
  }
  return out;
}

/** 이름 → { png, h(화면 높이) }. font(색, 숫자) 는 게임 숫자 그림을 읽어 주는 함수 */
export async function pixelUi(font) {
  const out = {};
  for (const [i, rx] of [8.6, 7, 4.6, 1.9, 4.6, 7].entries()) out[`coin:${i}`] = { png: await coin(rx), h: 18 };
  for (const [i, n] of [3, 6, 9].entries()) out[`ui:star${i}`] = { png: await star(n), h: n * 2 + 1 };
  out["ui:hand"] = { png: await ascii(HAND, UIPAL), h: 40 };
  out["ui:snd-on"] = { png: await ascii(SPK.map((r, i) => r + WAVE[i]), UIPAL), h: 16 };
  out["ui:snd-off"] = { png: await ascii(SPK.map((r, i) => r + CROSS[i]), UIPAL), h: 16 };
  for (const [k, g, d] of [["gold", "#f4b63a", "#2a1532"], ["red", "#ff6a2b", "#2a0f28"], ["blue", "#4fb8ff", "#0f1a45"], ["green", "#5fe08a", "#0c2a38"], ["purple", "#c07bff", "#1c1046"]]) out[`ui:frame-${k}`] = { png: await frame(g, d), h: 150 };
  for (const set of ["gold", "silver"]) {
    for (let n = 0; n < 10; n += 1) out[`num:${set[0]}:${n}`] = { png: await font(set, n), h: 20, keep: true };
    const extra = await glyphs(await font(set, 1));
    for (const [ch, png] of Object.entries(extra)) out[`num:${set[0]}:${ch}`] = { png, h: 20, keep: true };
  }
  return out;
}
