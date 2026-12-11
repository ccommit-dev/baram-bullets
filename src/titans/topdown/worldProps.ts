// 넓어진 맵의 지형지물 (2026-12-11, 사용자: "맵 크기 10배") — 맵이 화면보다 넓어도 바닥만 있으면 움직이는지 모른다.
//   지역마다 나무 · 바위 · 수정 · 꽃을 씨앗 고정으로 흩어 둔다(같은 지역이면 늘 같은 자리). 그림은 Ninja Adventure TilesetNature(CC0).
//   큰 것(나무 · 바위)은 몸과 함께 y 순으로 그려 주인공이 뒤로 지나가고, 작은 것(꽃 · 풀)은 바닥에 깐다. 부딪힘은 없다(그림 전용).
import type { Rect } from "./sim";

export type Prop = { key: string; x: number; y: number; flat: boolean };

const SETS: Record<string, { big: string[]; flat: string[] }> = {
  meadow: { big: ["tree-round", "tree-green", "tree-lime", "oak-green", "grove-green", "grove-lime", "rock-brown", "rocks-brown", "stump", "tree-small"], flat: ["flower-sun", "flower-sun2", "flower-red", "flower-white", "grass", "grass2", "bush", "bush2", "fern"] },
  forest: { big: ["tree-pine", "grove-pine", "tree-bonsai", "oak-green", "stump-big", "stump", "rock-gray", "rocks-gray", "tree-round", "pond"], flat: ["fern", "grass", "grass2", "bush", "bush2", "flower-white"] },
  ruins: { big: ["tree-dead", "grove-dead", "rocks-gray", "boulder-gray", "cliff-gray", "rock-gray", "stump", "crystal-teal"], flat: ["grass2", "fern", "bush2"] },
  volcano: { big: ["boulder-brown", "cliff-brown", "rocks-brown", "rock-brown", "tree-dead", "crystal-rust", "oak-orange", "stump-big"], flat: ["grass2", "flower-red"] },
  abyss: { big: ["crystal-blue", "crystal-teal", "boulder-gray", "cliff-gray", "rocks-gray", "tree-dead", "pond-snow"], flat: ["fern", "grass2"] },
};

function rng(seed: number) { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const hash = (t: string) => [...t].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

/** 지역 · 맵 크기 → 흩어 둔 지형지물. 주인공이 서는 가운데는 비운다 */
export function scatterProps(area: string, r: Rect): Prop[] {
  const set = SETS[area] ?? SETS.meadow, rnd = rng(hash(area) + Math.round(r.x1) * 7 + Math.round(r.y1));
  const w = r.x1 - r.x0, h = r.y1 - r.y0, cx = (r.x0 + r.x1) / 2, cy = (r.y0 + r.y1) / 2;
  const out: Prop[] = [];
  // 화면 한 장(맵의 1/10)에 큰 것 1~2개 · 작은 무더기 3~4개 — 더 많으면 주인공 · 몬스터가 묻힌다(2026-12-11 캡처)
  const nBig = Math.round((w * h) / 70000), nGroups = Math.round((w * h) / 30000);
  const ok = (x: number, y: number, gap: number) => Math.hypot(x - cx, y - cy) > 110 && out.every((p) => p.flat || Math.hypot(p.x - x, (p.y - y) * 1.4) > gap);
  for (let i = 0, tries = 0; i < nBig && tries < nBig * 8; tries += 1) {
    const x = r.x0 + 30 + rnd() * (w - 60), y = r.y0 + 60 + rnd() * (h - 80);
    if (!ok(x, y, 180)) continue;
    out.push({ key: set.big[Math.floor(rnd() * set.big.length)], x, y, flat: false }); i += 1;
  }
  // 작은 것은 무리 지어 — 한 자리에 2~4개
  for (let i = 0; i < nGroups; i += 1) {
    const x = r.x0 + 20 + rnd() * (w - 40), y = r.y0 + 20 + rnd() * (h - 40), k = set.flat[Math.floor(rnd() * set.flat.length)];
    for (let j = 0, n = 2 + Math.floor(rnd() * 3); j < n; j += 1) out.push({ key: k, x: x + (rnd() - 0.5) * 50, y: y + (rnd() - 0.5) * 30, flat: true });
  }
  return out;
}
