// 탈것 3판 — 동료 · 주인공과 같은 굵은 외곽선 2D (2026-12-07, 사용자: "탈것, 무기 등등").
//   시트 형식은 mounts.mjs 와 같다: 6칸 × 4줄(대기 4 · 걷기 6 · 덤비기 6 · 버티기 4), 왼쪽을 본다, 발 = 칸 아래 94.5%.
//   탄 사람은 게임(titans/mountRide.ts)이 안장 자리(MOUNT_SEAT) + 칸마다 [dx, dy, 기울기]로 옮기니, 몸통도 같은 값으로 움직여 안장이 늘 사람 밑에 온다.
import { readFileSync } from "node:fs";
import sharp from "sharp";

const L = 76, FEET = 0.945 * L, Z = 4, OL = "#2a1b22", SW = 1.05;   // 76 단위로 그리고 4배(304)로 굽는다
const src = readFileSync(new URL("../../src/titans/mountRide.ts", import.meta.url), "utf8");
const RIDE = JSON.parse(src.match(/MOUNT_RIDE[^=]*= (\{.*\});/)[1]), SEAT = JSON.parse(src.match(/MOUNT_SEAT[^=]*= (\{.*\});/)[1]);
const K = {
  "mount-boar": { fur: ["#5a5a6a", "#8c8c9e", "#bcbccc"], belly: "#e4e0ea", mane: "#3a3844", blanket: ["#b42c34", "#e85a4c"], ears: "donkey", tail: "tuft", body: [14, 8.5], head: [-17, -6], headR: [7.2, 6.4], snout: "#d8d4e0" },
  "mount-deer": { fur: ["#8c4a20", "#c8763a", "#eaa262"], belly: "#fbe2bc", mane: "#5c2c14", blanket: ["#4a9c48", "#86cc5c"], ears: "deer", tail: "flag", body: [13, 8], head: [-15, -13], headR: [6.4, 5.8], snout: "#f4caa0", spots: true },
  "mount-wolf": { fur: ["#4c5670", "#7e8ca4", "#b8c4d6"], belly: "#e8eef6", mane: "#2c3244", blanket: ["#2f86b8", "#5cc4ec"], ears: "wolf", tail: "bush", body: [14, 8.2], head: [-17, -4], headR: [7.2, 6.4], snout: "#dce4f0" },
  "mount-drake": { fur: ["#a8b0c8", "#dfe5f2", "#ffffff"], belly: "#ffffff", mane: "#f4c84c", blanket: ["#b42c34", "#e85a4c"], ears: "horse", tail: "plume", body: [14.5, 8.2], head: [-17, -11], headR: [6.6, 6], snout: "#eef0f8", wings: true },
};
export const MOUNT_CHIBI = Object.keys(K);
const ACT = [["idle", 4], ["walk", 6], ["attack", 6], ["guard", 4]];
const e = (cx, cy, rx, ry, f, x = "") => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${f}" stroke="${OL}" ${/stroke-width/.test(x) ? "" : `stroke-width="${SW}"`} ${x}/>`;
const P = (d, f, x = "") => `<path d="${d}" fill="${f}" stroke="${OL}" ${/stroke-width/.test(x) ? "" : `stroke-width="${SW}"`} stroke-linejoin="round" ${x}/>`;

function cellSvg(id, act, i, size = L * Z) {
  const k = K[id], [dxF, dyF, rot] = RIDE[id]?.[act]?.[i] ?? [0, 0, 0];
  const SX = SEAT[id][0] * L, SY = SEAT[id][1] * L, DX = dxF * L, DY = dyF * L;
  const [rx, ry] = k.body, bx = SX + 2, by = SY + ry - 1.6;
  const t = act === "walk" ? (i / 6) * Math.PI * 2 : 0;
  const hm = act === "walk" ? [0, Math.sin(t * 2) * 0.8] : act === "attack" ? [[0, 0], [1.5, -1.5], [-2, 0], [-4, 1.5], [-3, 1], [-1, 0]][i] : act === "guard" ? [[1, 1], [2, 3], [2, 2.5], [1, 1]][i] : [0, i === 2 ? 0.6 : 0];
  const hx = bx + k.head[0] + hm[0], hy = SY + k.head[1] + hm[1];
  const rad = (rot * Math.PI) / 180, T = (x, y) => [SX + DX + (x - SX) * Math.cos(rad) - (y - SY) * Math.sin(rad), SY + DY + (x - SX) * Math.sin(rad) + (y - SY) * Math.cos(rad)];
  // 다리 — 몸 아래(움직인 자리)에서 땅(FEET)까지. 걷기는 앞뒤로, 덤비기는 앞다리를 든다
  const legs = [[-9, 0], [-5, Math.PI], [7, Math.PI], [11, 0]].map(([lx, ph], j) => {
    const [tx, ty] = T(bx + lx, by + ry * 0.55), sw = act === "walk" ? Math.sin(t + ph) * 3 : act === "attack" && j < 2 ? [0, -2, -4, -3, -1, 0][i] : act === "guard" ? 1 : 0;
    const fy = act === "attack" && j < 2 ? FEET - [0, 3, 6, 5, 2, 0][i] : FEET - 1.2;
    const col = j === 1 || j === 2 ? k.fur[0] : k.fur[1];
    return `<path d="M${tx},${ty} L${tx + sw},${fy - 1.5}" stroke="${OL}" stroke-width="5.6" stroke-linecap="round"/><path d="M${tx},${ty} L${tx + sw},${fy - 1.5}" stroke="${col}" stroke-width="3.4" stroke-linecap="round"/>` + e(tx + sw - 0.4, fy - 0.6, 2.4, 1.5, OL);
  });
  const back = legs[1] + legs[2], front = legs[0] + legs[3];
  // 몸통 묶음 — 안장을 축으로 기울이고 옮긴다
  let g = "";
  if (k.tail === "plume") g += P(`M${bx + rx - 1},${by - 3} Q${bx + rx + 10},${by - 8} ${bx + rx + 9},${by + 6} Q${bx + rx + 3},${by + 2} ${bx + rx - 1},${by + 2} Z`, k.mane);
  else if (k.tail === "bush") g += P(`M${bx + rx - 1},${by - 2} Q${bx + rx + 11},${by - 9} ${bx + rx + 10},${by + 3} Q${bx + rx + 4},${by + 4} ${bx + rx - 1},${by + 2} Z`, k.fur[1]);
  else if (k.tail === "flag") g += e(bx + rx + 1, by - 4, 2.6, 3.4, "#fff8ee");
  else g += `<path d="M${bx + rx - 1},${by - 2} Q${bx + rx + 5},${by + 2} ${bx + rx + 4},${by + 7}" stroke="${OL}" stroke-width="2.4" fill="none"/>` + e(bx + rx + 4, by + 7.5, 1.8, 2.2, k.mane);
  if (k.wings) g += P(`M${bx + 2},${by - 5} Q${bx + 10},${by - 20} ${bx + 18},${by - 16} Q${bx + 14},${by - 12} ${bx + 16},${by - 9} Q${bx + 10},${by - 8} ${bx + 8},${by - 4} Z`, "#ffffff");
  g += e(bx, by, rx, ry, k.fur[1]) + `<clipPath id="c${id}${act}${i}"><ellipse cx="${bx}" cy="${by}" rx="${rx}" ry="${ry}"/></clipPath><ellipse cx="${bx + 3}" cy="${by + 4}" rx="${rx}" ry="${ry}" fill="${k.fur[0]}" opacity=".45" clip-path="url(#c${id}${act}${i})"/>` + e(bx - 1, by + ry * 0.45, rx * 0.6, ry * 0.4, k.belly, `clip-path="url(#c${id}${act}${i})" stroke-width="0"`);
  if (k.spots) for (const [sx, sy] of [[4, -3], [8, -1], [1, -1], [10, -4]]) g += `<circle cx="${bx + sx}" cy="${by + sy}" r="1" fill="#fff8ee"/>`;
  // 안장 담요 — 안장 자리 바로 밑
  g += P(`M${SX - 6},${SY - 0.6} Q${SX},${SY - 2.4} ${SX + 7},${SY - 0.6} L${SX + 6},${SY + 6} Q${SX},${SY + 7.4} ${SX - 5},${SY + 6} Z`, k.blanket[0]) + `<path d="M${SX - 5},${SY + 4.6} Q${SX},${SY + 6} ${SX + 6},${SY + 4.6}" stroke="${k.blanket[1]}" stroke-width="1.1" fill="none"/>`;
  // 목 · 머리
  g += `<path d="M${bx - rx + 5},${by - 1} L${hx + 2},${hy + 2}" stroke="${OL}" stroke-width="7.6" stroke-linecap="round"/><path d="M${bx - rx + 5},${by - 1} L${hx + 2},${hy + 2}" stroke="${k.fur[1]}" stroke-width="5.4" stroke-linecap="round"/>`;
  if (k.ears === "donkey") g += e(hx + 3, hy - k.headR[1] - 4, 1.8, 5, k.fur[1], `transform="rotate(18 ${hx + 3} ${hy - k.headR[1] - 4})"`) + e(hx + 6, hy - k.headR[1] - 3, 1.8, 5, k.fur[0], `transform="rotate(30 ${hx + 6} ${hy - k.headR[1] - 3})"`);
  if (k.ears === "deer") g += `<path d="M${hx + 2},${hy - 5} L${hx},${hy - 12} M${hx},${hy - 9} L${hx - 3},${hy - 11} M${hx + 5},${hy - 5} L${hx + 7},${hy - 12} M${hx + 7},${hy - 9} L${hx + 10},${hy - 11}" stroke="${OL}" stroke-width="2.6" stroke-linecap="round"/><path d="M${hx + 2},${hy - 5} L${hx},${hy - 12} M${hx},${hy - 9} L${hx - 3},${hy - 11} M${hx + 5},${hy - 5} L${hx + 7},${hy - 12} M${hx + 7},${hy - 9} L${hx + 10},${hy - 11}" stroke="#d8a468" stroke-width="1.2" stroke-linecap="round"/>`;
  if (k.ears === "wolf") g += P(`M${hx},${hy - 4} L${hx + 1},${hy - 11} L${hx + 4.5},${hy - 5} Z`, k.fur[1]) + P(`M${hx + 4},${hy - 5} L${hx + 7},${hy - 11} L${hx + 8},${hy - 3.5} Z`, k.fur[0]);
  if (k.ears === "horse") g += P(`M${hx + 2},${hy - 4} L${hx + 3},${hy - 9} L${hx + 5},${hy - 4} Z`, k.fur[1]) + P(`M${hx + 1},${hy - 5} Q${hx + 9},${hy - 9} ${hx + 11},${hy - 1} Q${hx + 7},${hy - 3} ${hx + 4},${hy - 2} Z`, k.mane);
  g += e(hx, hy, k.headR[0], k.headR[1], k.fur[1]) + e(hx - k.headR[0] + 1, hy + 2, 4.2, 3.2, k.snout, 'stroke-width="0.8"') + `<ellipse cx="${hx - k.headR[0] - 1.6}" cy="${hy + 1.2}" rx="1" ry=".8" fill="${OL}"/>`;
  const blink = act === "idle" && i === 2;
  g += blink ? `<path d="M${hx - 3},${hy - 1} Q${hx - 1.6},${hy + 0.3} ${hx - 0.2},${hy - 1}" stroke="${OL}" stroke-width=".9" fill="none"/>` : `<ellipse cx="${hx - 1.8}" cy="${hy - 1.2}" rx="1.3" ry="1.7" fill="${OL}"/><circle cx="${hx - 2.2}" cy="${hy - 1.9}" r=".55" fill="white"/>`;
  g += `<ellipse cx="${hx + 1.5}" cy="${hy + 1.6}" rx="1.4" ry=".8" fill="#ff8f8a" opacity=".55"/>`;
  if (k.ears === "wolf" || k.ears === "donkey") g += P(`M${bx - rx + 5},${by - ry + 2} Q${bx - rx + 8},${by - ry - 2} ${bx - rx + 11},${by - ry + 1.5}`, "none", 'stroke-width="0"');
  const body = `<g transform="translate(${SX + DX},${SY + DY}) rotate(${rot}) translate(${-SX},${-SY})">${g}</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${L} ${L}"><ellipse cx="${bx}" cy="${FEET - 0.2}" rx="${rx + 4}" ry="1.6" fill="black" opacity=".2"/>${back}${body}${front}</svg>`;
}

export async function mountChibiSheet(id) {
  const C = L * Z, comps = [];
  for (const [r, [act, n]] of ACT.entries()) for (let i = 0; i < n; i += 1) comps.push({ input: await sharp(Buffer.from(cellSvg(id, act, i))).png().toBuffer(), left: i * C, top: r * C });
  return sharp({ create: { width: C * 6, height: C * 4, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(comps);
}
/** 장비창 · 상점 아이콘 — 대기 첫 칸을 몸에 맞춰 자른다 */
export async function mountChibiIcon(id, size = 109) {
  return sharp(await sharp(Buffer.from(cellSvg(id, "idle", 0, 304))).png().toBuffer()).trim().resize(size, size, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } });
}
