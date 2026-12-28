// 탈것 15종 = 도트 (2026-12-09, 사용자: 탈것 시안 6판 "개구리 16,17 빼고 다넣어줘").
//   받은 주인공 기사(Classic Knight, 15 × 19 점)와 같은 원본 점 크기로 직접 찍는다 — 굵은 외곽선 2D 를 줄이거나(4판) 받은 말을 쓰면(1~3판) 점 크기 · 비율이 어긋나 "어색".
//   몸 계획 셋: quad(네 발, 목 · 머리 · 주둥이 · 귀 · 꾸밈을 값으로) · bird(타조새) · raptor(랩터). 짧은 다리 · 큰 머리 · 1점 외곽선 · 3~4단 평면 음영.
//   칸 = 38점 정사각(탈것 상자 = 주인공 상자 폭의 2배 = 기사 칸 19점 × 2) → 8배로 키워 304(예전 팩 시트와 같은 1824 × 1216). 왼쪽을 본다(게임이 뒤집는다).
//   줄 = 대기 4 · 걷기 6 · 덤비기 6 · 버티기 4(anim-layout mount). 몸은 칸마다 정수 점만 오르내리고(기울이지 않음 — 도트가 깨진다), 탄 사람도 같은 값으로 움직인다(MOUNT_RIDE).
//   node scripts/retro/mount-pixel.mjs [--seat <calib.json>]
//     → public/skinpacks/retro/monsters/mount-*.webp · icons/mount-*.webp · manifest(탈것 항목) · public/titans/anim/monsters/mount-*.webp · public/titans/mounts/*.webp · src/titans/mountRide.ts
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { Dots, INK, ramp } from "./dots.mjs";

const CW = 48, CH = 40, GROUND = 37, N = 38, UP = 8;
const hx_ = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const R = (...h) => ramp(...h);
const BL = { red: R("#7a1c24", "#b42c34", "#e85a4c"), green: R("#2c6a2c", "#4a9c48", "#86cc5c"), blue: R("#1c5a84", "#2f86b8", "#5cc4ec"), purple: R("#4a2470", "#7a3cb0", "#b47ae8"), gold: R("#8a5a14", "#d49a2c", "#f4d064"), teal: R("#145a54", "#22968a", "#5cd4c0"), pink: R("#8a2a5a", "#c84a8a", "#f08ab8") };
// 몸 계획: neck(긴 목) · head 반지름 · snout 모양 · ears · 꾸밈(extra)
const A = {
  horse:   { name: "밤색 말", fur: R("#4a2412", "#7c4220", "#a8622e", "#c88448"), mane: R("#1e1210", "#3a2418"), light: "#e8c8a0", bl: "red", neck: 1, snout: "horse", ears: "horse", tail: "plume", maneNeck: 1 },
  donkey:  { name: "초원 당나귀", fur: R("#4a2412", "#7c4220", "#a8622e", "#c88448"), mane: R("#1e1210", "#3a2418"), light: "#e8c8a0", bl: "red", neck: 1, snout: "horse", ears: "horse", tail: "plume", maneNeck: 1 },
  bactrian: { name: "쌍봉낙타", fur: R("#4a2412", "#7c4220", "#a8622e", "#c88448"), mane: R("#1e1210", "#3a2418"), light: "#e8c8a0", bl: "red", neck: 1, snout: "horse", ears: "horse", tail: "plume", maneNeck: 1 },
  argali: { name: "큰뿔 아르갈리", fur: R("#4a2412", "#7c4220", "#a8622e", "#c88448"), mane: R("#1e1210", "#3a2418"), light: "#e8c8a0", bl: "red", neck: 1, snout: "horse", ears: "horse", tail: "plume", maneNeck: 1 },
  goldhorse: { name: "황금 갑옷 말", fur: R("#4a2412", "#7c4220", "#a8622e", "#c88448"), mane: R("#1e1210", "#3a2418"), light: "#e8c8a0", bl: "red", neck: 1, snout: "horse", ears: "horse", tail: "plume", maneNeck: 1 },
  unicorn: { name: "유니콘", fur: R("#c0b0d8", "#e4dcf2", "#f6f2fc", "#ffffff"), mane: R("#b04aa0", "#e87ac8", "#ffb4e4"), light: "#ffffff", bl: "purple", neck: 1, snout: "horse", ears: "horse", tail: "plume", maneNeck: 1, horn: 1 },
  drake: { name: "천상의 백마", fur: R("#8a92aa", "#c4cadc", "#e6eaf4", "#ffffff"), mane: R("#b8862c", "#f4c84c", "#ffe58a"), light: "#ffffff", bl: "red", neck: 1, snout: "horse", ears: "horse", tail: "plume", maneNeck: 1, wings: 1 },
  deer:    { name: "숲 사슴", fur: R("#5c2c14", "#8c4a20", "#c8763a", "#eaa262"), mane: R("#3c1c0c", "#5c2c14"), light: "#fbe2bc", bl: "green", neck: 1, snout: "horse", ears: "deer", tail: "flag", spots: 1, antlers: 1, slim: 1 },
  boar:    { name: "도토리 멧돼지", fur: R("#3a2216", "#6a4028", "#8e5a38", "#b07a50"), mane: R("#20140c", "#3a2216"), light: "#e8b8a0", bl: "gold", snout: "pig", ears: "cat", tail: "thin", bristle: 1, body: [10, 6.2], short: 1 },
  wolf:   { name: "줄무늬 호랑이", fur: R("#8a3a0c", "#d0661c", "#f08c34", "#ffb460"), mane: R("#1d1426", "#2a1a14"), light: "#fff4e4", bl: "blue", snout: "cat", ears: "cat", tail: "stripe", stripes: 1 },
  lion:    { name: "황금 사자", fur: R("#8a5a14", "#c88a2c", "#e8b44c", "#ffd88a"), mane: R("#6a2e0c", "#a8501c", "#d4762c"), light: "#fff0cc", bl: "red", snout: "cat", ears: "round", tail: "tuft", lionMane: 1 },
  bear:    { name: "갈색 곰", fur: R("#3a2014", "#5e3620", "#84502e", "#a8704a"), mane: R("#20120a", "#3a2014"), light: "#d8b48c", bl: "green", snout: "bear", ears: "round", tail: "stub", body: [10.5, 6.6], short: 1, big: 1 },
  panda:   { name: "대나무 판다", fur: R("#9aa0b0", "#d8dce6", "#f2f4f8", "#ffffff"), mane: R("#16121c", "#2a2630"), light: "#ffffff", bl: "teal", snout: "bear", ears: "roundBlack", tail: "stub", body: [10.5, 6.6], short: 1, big: 1, panda: 1 },
  capy:    { name: "느긋한 카피바라", fur: R("#4a2e1a", "#7a5232", "#9c6e44", "#bc8e60"), mane: R("#2a1a10", "#4a2e1a"), light: "#c89c70", bl: "teal", snout: "capy", ears: "tiny", tail: "none", body: [10.5, 6.4], short: 1 },
  yak:     { name: "털북숭이 야크", fur: R("#1e1a1c", "#3a3236", "#5a5054", "#7a6e70"), mane: R("#141012", "#2a2426"), light: "#c8bcb4", bl: "gold", snout: "ox", ears: "ox", tail: "tuft", body: [10.5, 6.4], cowHorn: 1, shaggy: 1 },
  camel:   { name: "사막 낙타", fur: R("#8a5a2c", "#c08a4c", "#dcae6c", "#f0cc8c"), mane: R("#6a4020", "#8a5a2c"), light: "#f4dcb0", bl: "red", neck: 1, longNeck: 1, snout: "horse", ears: "tiny", tail: "thin", hump: 1, slim: 1 },
  ram:     { name: "뿔 산양", fur: R("#a8a094", "#d4ccbc", "#ece6d8", "#fcf8f0"), mane: R("#5a4c40", "#7a6a5a"), light: "#fcf8f0", bl: "purple", snout: "goat", ears: "horse", tail: "stub", curlHorn: 1, wool: 1 },
  ostrich:    { name: "타조새", plan: "bird", fur: R("#1e1a24", "#3a3444", "#5a5268", "#7a7290"), mane: R("#e8e4f0", "#ffffff"), light: "#f4c4a0", bl: "pink" },
  raptor:  { name: "초록 랩터", plan: "raptor", fur: R("#1c4a24", "#2e7a36", "#4ea84c", "#7cd06a"), mane: R("#c84a2c", "#f07a3c"), light: "#e8f0b8", bl: "red" },
};
function quad(id, pose) {
  const k = A[id], d = new Dots(CW, CH), f = k.fur, LI = hx_(k.light);
  const { bob, step, hb, lift } = pose;
  const [rx, ry] = k.body ?? [9.5, 5.6];
  const bx = 20, by = (k.short ? 28 : k.slim ? 26 : 27) + bob;
  const legC = (near) => (k.panda ? [k.mane[near ? 1 : 0], k.mane[0]] : [near ? f[2] : f[1], near ? f[1] : f[0]]);
  const leg = (x, sw, near, up = 0) => { const top = by + 3, [c1, c2] = legC(near), w = k.big ? 3 : 2, end = GROUND - up; for (let y = top; y < end; y += 1) { const t = (y - top) / (end - top), xx = x + Math.round(sw * t); d.px(xx, y, c1); for (let q = 1; q < w; q += 1) d.px(xx + q, y, c2); } d.rect(x + sw, end - 1, w, 1, k.mane[0]); };
  leg(bx - 6, -step, false); leg(bx + 6, step, false, lift);
  // 꼬리
  const tx = bx - rx;
  if (k.tail === "plume") d.ell(tx - 1.5, by, 2.6, 3.6, k.mane.length > 2 ? k.mane : R(...[k.mane[0], k.mane[1], k.mane[1]].map((c) => "#" + c.map((v) => v.toString(16).padStart(2, "0")).join(""))));
  if (k.tail === "flag") d.ell(tx + 1, by - 3, 2, 2.4, R("#e8d8c0", "#fff8ee", "#ffffff"));
  if (k.tail === "thin") { d.line(tx, by - 2, tx - 2, by + 3, f[1]); d.px(tx - 2, by + 4, k.mane[0]); }
  if (k.tail === "tuft") { d.line(tx, by - 2, tx - 2, by + 3, f[1]); d.rect(tx - 3, by + 3, 2, 2, k.mane[k.mane.length - 1]); }
  if (k.tail === "stripe") { for (let q = 0; q < 6; q += 1) d.px(tx - q * 0.7, by - 2 - q, q % 2 ? INK : f[2]); }
  if (k.tail === "stub") d.ell(tx, by - 2, 1.6, 1.6, f);
  if (k.wings) d.poly([[bx - 7, by - 4], [bx - 13, by - 12], [bx - 6, by - 11], [bx - 2, by - 5]], R("#b8c0d4", "#e6eaf4", "#ffffff"));
  if (k.hump) d.ell(bx - 5, by - ry - 0.5, 4, 3, f);
  // 몸통
  d.ell(bx, by, rx, ry, f);
  d.rect(bx - 4, by + Math.round(ry) - 2, 9, 1, LI);
  if (k.spots) for (const [sx, sy] of [[-5, -2], [-2, -1], [-6, 1], [3, -2]]) d.px(bx + sx, by + sy, hx_("#fff8ee"));
  if (k.stripes) for (const sx of [-7, -4, -1, 2, 5]) { d.px(bx + sx, by - 4, INK); d.px(bx + sx, by - 3, INK); d.px(bx + sx + 1, by - 2, INK); }
  if (k.panda) { d.ell(bx + 4, by - 1, 3.6, ry - 0.4, k.mane, { edge: false }); }
  if (k.bristle) for (let q = -6; q <= 4; q += 2) d.px(bx + q, by - ry, k.mane[1]);
  if (k.shaggy) for (let q = -8; q <= 7; q += 1) { d.px(bx + q, by + ry - 1, k.mane[q % 2 ? 0 : 1]); if (q % 3 === 0) d.px(bx + q, by + ry, k.mane[0]); }
  if (k.wool) for (const [sx, sy] of [[-6, -3], [-3, -4], [0, -4], [-7, 0], [-4, -1], [2, -2]]) d.ell(bx + sx, by + sy, 1.6, 1.4, R("#c8c0b0", "#fcf8f0", "#ffffff"), { edge: false });
  leg(bx - 4, step, true); leg(bx + 8, -step, true, lift);
  // 머리 — 기사(x 12~26) 앞으로
  let hx, hy;
  if (k.neck) { hx = bx + (k.longNeck ? 15 : 13); hy = by - (k.longNeck ? 12 : 9) + hb; d.poly([[bx + 5, by - 3], [hx - 4, hy + 1], [hx, hy + 3], [bx + 9, by + 1]], f); if (k.maneNeck) d.line(bx + 6, by - 5, hx - 4, hy - 2, k.mane[1], 2); }
  else { hx = bx + rx + (k.big ? 3 : 2); hy = by - (k.big ? 4 : 3) + hb; }
  if (k.lionMane) d.ell(hx - 1, hy, 6.4, 6, k.mane);
  const ear = (x, y, c) => d.ell(x, y, 1.6, 1.6, c, { edge: true });
  if (k.ears === "horse") d.poly([[hx - 2, hy - 3], [hx - 1, hy - 7], [hx + 1, hy - 3]], f);
  if (k.ears === "cat") { d.poly([[hx - 4, hy - 2], [hx - 3, hy - 7], [hx - 1, hy - 3]], f); d.poly([[hx, hy - 3], [hx + 2, hy - 7], [hx + 3, hy - 2]], f); }
  if (k.ears === "round") { ear(hx - 3, hy - 4, f); ear(hx + 2, hy - 4.5, f); }
  if (k.ears === "roundBlack") { ear(hx - 3, hy - 4, k.mane); ear(hx + 2, hy - 4.5, k.mane); }
  if (k.ears === "tiny") { d.rect(hx - 2, hy - 5, 2, 2, f[1]); }
  if (k.ears === "ox") { d.rect(hx - 6, hy - 2, 3, 2, f[2]); }
  if (k.ears === "deer") { d.rect(hx - 5, hy - 4, 3, 2, f[2]); }
  if (k.antlers) { const c = hx_("#d8a468"); d.line(hx - 3, hy - 4, hx - 5, hy - 10, c); d.line(hx - 5, hy - 8, hx - 7, hy - 9, c); d.line(hx + 1, hy - 4, hx + 2, hy - 10, c); d.line(hx + 2, hy - 8, hx + 4, hy - 9, c); }
  if (k.cowHorn) { const c = hx_("#f0e8d0"); d.line(hx - 3, hy - 3, hx - 6, hy - 5, c); d.px(hx - 6, hy - 6, c); d.line(hx + 1, hy - 4, hx + 3, hy - 7, c); d.px(hx + 4, hy - 8, c); }
  // 머리 + 주둥이
  if (k.snout === "capy") d.ell(hx + 1, hy, 6, 3.8, f); else d.ell(hx, hy, k.big ? 5 : 4.6, k.big ? 4.6 : 4.2, f);
  if (k.panda) { d.rect(hx, hy - 2, 3, 3, k.mane[0]); d.px(hx + 1, hy - 1, hx_("#ffffff")); }
  if (k.curlHorn) { d.ell(hx - 2, hy - 1, 2.6, 2.8, R("#6a5a40", "#a8946a", "#d8c49a")); d.px(hx - 2, hy - 1, hx_("#6a5a40")); }
  const S = k.snout;
  if (S === "horse") { d.ell(hx + 4, hy + 2, 2.6, 2, R(k.light, k.light, k.light)); d.px(hx + 6, hy + 1, INK); }
  if (S === "goat") { d.ell(hx + 4, hy + 2, 2.2, 1.8, R(k.light, k.light, k.light)); d.px(hx + 5, hy + 1, INK); d.rect(hx + 2, hy + 4, 1, 2, hx_("#d4ccbc")); }
  if (S === "cat") { d.ell(hx + 3, hy + 2, 2.2, 1.6, R(k.light, k.light, k.light)); d.px(hx + 5, hy + 1, hx_("#c84a5a")); }
  if (S === "bear") { d.ell(hx + 4, hy + 2, 2.4, 1.8, R(k.light, k.light, k.light)); d.px(hx + 6, hy + 1, INK); }
  if (S === "pig") { d.ell(hx + 5, hy + 1, 1.8, 2, R("#c87a7a", "#e8a0a0", "#f8c4c4")); d.px(hx + 5, hy + 1, INK); d.px(hx + 3, hy + 3, hx_("#fff8ee")); d.px(hx + 3, hy + 2, hx_("#fff8ee")); }
  if (S === "ox") { d.ell(hx + 4, hy + 2, 2.6, 2.2, R("#8a7a70", "#b8a89c", "#d8c8bc")); d.px(hx + 6, hy + 2, INK); }
  if (S === "capy") { d.px(hx + 6, hy - 1, INK); d.px(hx + 6, hy, INK); }
  // 눈
  if (!k.panda) d.rect(hx + 1, hy - 1, 1, 2, INK); if (!k.panda) d.px(hx + 1, hy - 2, hx_("#ffffff"));
  if (k.horn) { d.line(hx + 1, hy - 4, hx + 4, hy - 9, hx_("#f4d064")); d.px(hx + 2, hy - 6, hx_("#fff4b0")); }
  if (k.maneNeck) d.ell(hx - 3, hy - 2, 1.6, 2.4, k.mane);
  return { d, seat: [bx - 1, Math.round(by - ry + 0.6)] };
}
function bird(id, pose) {   // 두 발 큰 새 — 둥근 몸 · 긴 목 · 부리
  const k = A[id], d = new Dots(CW, CH), f = k.fur;
  const { bob, hb } = pose, step = pose.step * 1.5;
  const bx = 20, by = 24 + bob, legC = hx_("#e08a5c");
  const leg = (x, sw, c) => { for (let y = by + 4; y < GROUND; y += 1) { const t = (y - by - 4) / (GROUND - by - 4); d.px(x + Math.round(sw * t), y, c); } d.rect(x + sw - 1, GROUND - 1, 3, 1, hx_("#a85a34")); };
  leg(bx + 1, -step, hx_("#b86a44"));
  d.ell(bx - 10, by - 3, 3.4, 3, k.mane);      // 꼬리 깃
  d.ell(bx, by, 9, 6, f);
  d.ell(bx - 2, by - 1, 5, 3, R("#3a3444", "#6a6280", "#8a82a0"), { edge: false });   // 날개
  leg(bx + 4, step, legC);
  const hx = bx + 12, hy = by - 13 + hb;
  d.line(bx + 6, by - 3, hx - 1, hy + 2, hx_("#f4c4a0"), 2);
  d.ell(hx, hy, 3.4, 3.2, R("#c89878", "#f4c4a0", "#ffe0c8"));
  d.poly([[hx + 2, hy - 1], [hx + 7, hy + 1], [hx + 2, hy + 2]], R("#a85a14", "#f4a43c", "#ffd07a"));
  d.rect(hx, hy - 1, 1, 2, INK); d.px(hx, hy - 2, hx_("#ffffff"));
  return { d, seat: [bx - 1, by - 5] };
}
function raptor(id, pose) {   // 두 발 공룡 — 앞으로 누운 몸 · 굵은 뒷다리 · 긴 꼬리
  const k = A[id], d = new Dots(CW, CH), f = k.fur;
  const { bob, hb } = pose, step = pose.step * 1.5;
  const bx = 20, by = 25 + bob;
  const leg = (x, sw, near) => { d.ell(x, by + 3, 3, 3.4, f); for (let y = by + 5; y < GROUND; y += 1) { const t = (y - by - 5) / (GROUND - by - 5); d.rect(x + Math.round(sw * t), y, 2, 1, near ? f[2] : f[1]); } d.rect(x + sw - 1, GROUND - 1, 4, 1, f[0]); };
  leg(bx + 1, -step, false);
  d.poly([[bx - 6, by - 3], [bx - 16, by - 1], [bx - 6, by + 3]], f);   // 꼬리
  d.ell(bx, by, 9, 5.4, f);
  d.rect(bx - 4, by + 3, 10, 1, hx_(k.light));
  for (const sx of [-6, -3, 0, 3]) d.px(bx + sx, by - 5, k.mane[1]);    // 등 가시
  leg(bx - 2, step, true);
  const hx = bx + 12, hy = by - 8 + hb;
  d.poly([[bx + 5, by - 3], [hx - 3, hy], [hx, hy + 3], [bx + 8, by + 2]], f);
  d.ell(hx + 1, hy, 5, 3.6, f);
  d.rect(hx + 1, hy + 2, 5, 1, hx_(k.light)); d.px(hx + 4, hy + 2, hx_("#ffffff"));
  d.rect(hx, hy - 1, 1, 2, INK); d.px(hx, hy - 2, hx_("#ffe058"));
  d.px(bx + 7, by + 2, f[3]); d.px(bx + 8, by + 3, f[3]);   // 앞발
  return { d, seat: [bx - 1, by - 5] };
}
const blanket = (d, sx, sy, b) => { d.poly([[sx - 6, sy], [sx + 5, sy], [sx + 4, sy + 5], [sx - 5, sy + 5]], b); d.rect(sx - 5, sy + 4, 10, 1, b[2]); };
/** 동작 자세 — 칸마다 몸 오르내림(bob, 아래 +) · 다리 흔들기(step) · 머리(hb) · 앞다리 들기(lift) · 앞으로 내딛기(dx, 화면 오른쪽 +) */
const POSES = {
  idle: [0, 0, 1, 0].map((bob) => ({ bob, step: 0, hb: 0, lift: 0, dx: 0 })),
  walk: [0, 1, 2, 3, 4, 5].map((i) => ({ bob: [0, 1, 1, 0, 1, 1][i], step: [0, 1, 2, 0, -1, -2][i], hb: [0, 1, 0, 0, 1, 0][i], lift: 0, dx: 0 })),
  attack: [0, 1, 2, 3, 4, 5].map((i) => ({ bob: [0, -1, -1, 0, 0, 0][i], step: 0, hb: [0, -1, -1, 0, 0, 0][i], lift: [0, 1, 2, 1, 0, 0][i], dx: [0, 0, 1, 2, 1, 0][i] })),
  guard: [0, 1, 1, 0].map((bob, i) => ({ bob, step: 0, hb: bob, lift: 0, dx: [0, -1, -1, 0][i] })),
};
const ACTS = ["idle", "walk", "attack", "guard"];
/** 탈것(오른쪽을 보는 48 × 40 그림) + 안장 자리 */
function draw(id, pose) {
  const k = A[id], r = (k.plan === "bird" ? bird : k.plan === "raptor" ? raptor : quad)(id, pose);
  blanket(r.d, r.seat[0], r.seat[1], BL[k.bl]);
  r.d.outline(INK);
  return r;
}
export const MOUNT_PIXEL = Object.keys(A).map((id) => "mount-" + id);
/** 칸 자리 — 모든 칸을 겹친 그림 상자를 38 칸 가운데에. 발은 GROUND-1 → 칸 아래 94.5% 줄 */
function placeOf(id) {
  let x0 = CW, x1 = 0, y0 = CH;
  for (const a of ACTS) for (const p of POSES[a]) { const b = draw(id, p).d.bbox(); x0 = Math.min(x0, b.x0 + p.dx); x1 = Math.max(x1, b.x1 + p.dx); y0 = Math.min(y0, b.y0); }
  const ox = Math.round((N - (x1 - x0 + 1)) / 2) - x0, oy = Math.round(0.945 * N) - GROUND;
  if (x1 - x0 + 1 > N || y0 + oy < 0) console.warn("칸 밖으로 나감", id, { w: x1 - x0 + 1, top: y0 + oy });
  return { ox, oy };
}
/** 시트(원본 1배, 왼쪽을 봄) + 칸마다 탄 사람 값 · 안장 자리 */
export function mountPixel(id) {
  const { ox, oy } = placeOf(id), sheet = new Dots(N * 6, N * 4), ride = {};
  let seat = null;
  ACTS.forEach((a, row) => {
    ride["mount-" + id] ??= {};
    ride["mount-" + id][a] = POSES[a].map((p, col) => {
      const { d, seat: s } = draw(id, p);
      seat ??= s;
      for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) {
        const sx = N - 1 - x - ox - p.dx, sy = y - oy;   // 뒤집어 왼쪽을 보게
        if (sx < 0 || sy < 0 || sx >= CW || sy >= CH) continue;
        const q = (sy * CW + sx) * 4; if (d.d[q + 3]) sheet.px(col * N + x, row * N + y, [d.d[q], d.d[q + 1], d.d[q + 2]]);
      }
      return [+(-p.dx / N).toFixed(4), +(p.bob / N).toFixed(4), 0];
    });
  });
  // 안장 = 담요 윗변 가운데(화면 쪽 좌표, 칸 비율). 탄 기사 그림은 안장에 엉덩이를 붙인다
  return { sheet, ride: ride["mount-" + id], seat: [(seat[0] + ox) / N, (seat[1] + oy) / N] };
}
/** 5판(2026-12-11, 사용자: "모두 게임에 적용 애니메이션 어색하지 않게 스프라이트 젠으로") — 이 저장소 원화 탈것 열.
 *  vendor/own/mount-<id>/ 의 칸(한 장에서 파생, 왼쪽을 봄: idle = sprite-gen breathe · walk · atk · guard = 다리 흔들기 · 젖힘 · 버티기)을 칸 304 에 앉힌다.
 *  탄 사람 값(MOUNT_RIDE)은 칸을 만든 같은 자세 값(pose.json)으로 안장 점을 옮겨 계산한다 — 따로 재면 기사가 뜨거나 묻힌다. 숨쉬기만 안장 줄을 잰다 */
const OWN = join(dirname(fileURLToPath(import.meta.url)), "vendor/own");
const C304 = N * UP;
export const ownMountHas = (id) => existsSync(join(OWN, "mount-" + id.replace("mount-", ""), "pose.json"));
const ownCache = new Map();
async function ownMount(id) {
  id = id.replace("mount-", ""); if (ownCache.has(id)) return ownCache.get(id);
  const dir = join(OWN, "mount-" + id), P = JSON.parse(readFileSync(join(dir, "pose.json"), "utf8"));
  const ROWS = [["idle", 4], ["walk", 6], ["atk", 6], ["guard", 4]];
  const raw = async (k, i) => { const { data, info } = await sharp(join(dir, `${k}-${i}.png`)).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { w: info.width, h: info.height, d: data }; };
  const F = {}; for (const [k, n] of ROWS) { F[k] = []; for (let i = 0; i < n; i += 1) F[k].push(await raw(k, i)); }
  const W = F.idle[0].w, H = F.idle[0].h, op = (f, x, y) => f.d[(y * f.w + x) * 4 + 3] > 0;
  let ux0 = W, ux1 = -1, uy0 = H, uy1 = -1;
  for (const list of Object.values(F)) for (const f of list) for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) if (op(f, x, y)) { ux0 = Math.min(ux0, x); ux1 = Math.max(ux1, x); uy0 = Math.min(uy0, y); uy1 = Math.max(uy1, y); }
  const sc = Math.min(3, (C304 * 0.95) / (ux1 - ux0 + 1), (C304 * 0.86) / (uy1 - uy0 + 1));   // 모든 칸 같은 비율(몸이 안 튄다)
  const Ws = Math.round(W * sc), Hs = Math.round(H * sc);
  const scale = async (f) => { if (sc === 3) return sharp(f.d, { raw: { width: W, height: H, channels: 4 } }).resize(Ws, Hs, { kernel: "nearest" }).raw().toBuffer(); const up = await sharp(f.d, { raw: { width: W, height: H, channels: 4 } }).resize(W * 3, H * 3, { kernel: "nearest" }).raw().toBuffer(); const d = await sharp(up, { raw: { width: W * 3, height: H * 3, channels: 4 } }).resize(Ws, Hs, { kernel: "lanczos3" }).raw().toBuffer(); for (let q = 3; q < d.length; q += 4) d[q] = d[q] >= 128 ? 255 : 0; return d; };
  const left = Math.round((C304 - (ux1 - ux0 + 1) * sc) / 2 - ux0 * sc), top = Math.round(0.945 * C304) - Math.round((uy1 + 1) * sc);
  // 안장 = 다리 위 몸통 띠(다리 윗줄 위 8줄)의 가운데 열, 그 열의 맨 위 점
  const still = F.idle[0]; let bx0 = W, bx1 = -1; for (let y = Math.max(0, P.legTop - 8); y < P.legTop; y += 1) for (let x = 0; x < W; x += 1) if (op(still, x, y)) { bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); }
  // pose.json seat = [x, y] · idle = [dy × 4] — 날개 · 갈기가 안장 위로 솟은 탈것(2026-12-21 나노바나나 3 칸)은 맨 위 점이 안장이 아니라 직접 적는다
  const seatX = P.seat ? P.seat[0] : Math.round((bx0 + bx1) / 2), topAt = (f) => { for (let y = 0; y < H; y += 1) if (op(f, seatX, y)) return y; return H; }, seatY = P.seat ? P.seat[1] : topAt(still);
  const PT = 6, PS = 4, h = H - PT, legTop = P.legTop - PT, cx = P.cx - PS, sxu = seatX - PS, syu = seatY - PT, t = Math.max(0, (legTop - syu) / legTop);
  const r4 = (v) => +((v * sc) / C304).toFixed(4);
  const move = (p) => [r4(p.dx + p.lean * t + (sxu - cx) * (p.sx - 1)), r4((syu - h) * (p.sy - 1) + p.dy), 0];
  const ride = { idle: P.idle ? P.idle.map((dy) => [0, r4(dy), 0]) : F.idle.map((f) => [0, r4(topAt(f) - seatY), 0]), walk: P.poses.walk.map(move), attack: P.poses.atk.map(move), guard: P.poses.guard.map(move) };
  const sheet = Buffer.alloc(C304 * 6 * C304 * 4 * 4), SW = C304 * 6;
  for (const [row, [k]] of ROWS.entries()) for (const [col, f] of F[k].entries()) {
    const d = await scale(f);
    for (let y = 0; y < Hs; y += 1) for (let x = 0; x < Ws; x += 1) { const q = (y * Ws + x) * 4; if (!d[q + 3]) continue; const X = left + x, Y = top + y; if (X < 0 || Y < 0 || X >= C304 || Y >= C304) throw new Error(`탈것 칸 밖 ${id} ${k}${col}`); d.copy(sheet, ((row * C304 + Y) * SW + col * C304 + X) * 4, q, q + 4); }
  }
  const out = { sheet: { w: SW, h: C304 * 4, d: sheet }, ride, seat: [+(1 - (left + (seatX + 0.5) * sc) / C304 + 0.04).toFixed(4), +((top + seatY * sc) / C304 + 0.03).toFixed(4)] };   // +[0.04, 0.03]: 원화 안장은 몸 위에 얹혀 기사가 높고 뒤로 앉아 보였다(사냥터 캡처로 맞춤)
  ownCache.set(id, out); return out;
}
const big = (o) => sharp(o.d, { raw: { width: o.w, height: o.h, channels: 4 } }).resize(o.w * UP, o.h * UP, { kernel: "nearest" });
export async function mountPixelSheet(id) { if (ownMountHas(id)) { const o = (await ownMount(id)).sheet; return sharp(o.d, { raw: { width: o.w, height: o.h, channels: 4 } }); } return big(mountPixel(id.replace("mount-", "")).sheet); }
/** 장비창 · 상점 아이콘 — 대기 첫 칸을 몸에 맞춰 잘라 정수배로 109 칸에 */
export async function mountPixelIcon(id, size = 109) {
  if (ownMountHas(id)) {   // 원화: 대기 첫 칸을 몸에 맞춰 잘라 109 칸에(부드럽게 줄인다)
    const o = (await ownMount(id)).sheet, cell = await sharp(o.d, { raw: { width: o.w, height: o.h, channels: 4 } }).extract({ left: 0, top: 0, width: C304, height: C304 }).png().toBuffer();
    return sharp(await sharp(cell).trim({ threshold: 0 }).png().toBuffer()).resize(size, size, { fit: "contain", kernel: "lanczos3", background: { r: 0, g: 0, b: 0, alpha: 0 } });
  }
  const { sheet } = mountPixel(id.replace("mount-", "")), c = new Dots(N, N);
  for (let y = 0; y < N; y += 1) sheet.d.copy(c.d, y * N * 4, y * sheet.w * 4, y * sheet.w * 4 + N * 4);
  const b = c.bbox(), w = b.x1 - b.x0 + 1, h = b.y1 - b.y0 + 1, z = Math.max(1, Math.floor(size / Math.max(w, h)));
  const crop = await sharp(c.d, { raw: { width: N, height: N, channels: 4 } }).extract({ left: b.x0, top: b.y0, width: w, height: h }).resize(w * z, h * z, { kernel: "nearest" }).png().toBuffer();
  return sharp(crop).resize(size, size, { fit: "contain", kernel: "nearest", background: { r: 0, g: 0, b: 0, alpha: 0 } });
}

if (process.argv[1]?.replace(/\\/g, "/").endsWith("scripts/retro/mount-pixel.mjs")) {
  const ROOT = new URL("../../", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"), PUB = join(ROOT, "public"), PACK = join(PUB, "skinpacks/retro");
  const fix = process.argv.includes("--seat") ? JSON.parse(readFileSync(process.argv[process.argv.indexOf("--seat") + 1], "utf8")) : {};
  // 매니페스트 순서는 그대로 — 있던 열쇠는 제자리에서 값만, 새 열쇠는 같은 무리(탈것) 마지막 뒤에 끼운다(정렬하면 다른 세션 diff 가 1000줄로 번진다)
  const put = (o, k, v, re) => { if (k in o) { o[k] = v; return o; } const e = Object.entries(o); let at = -1; e.forEach(([x], i) => { if (re.test(x)) at = i; }); e.splice(at < 0 ? e.length : at + 1, 0, [k, v]); return Object.fromEntries(e); };
  const man = JSON.parse(readFileSync(join(PACK, "manifest.json"), "utf8")), RIDE = {}, SEAT = {};
  for (const art of MOUNT_PIXEL) {
    const id = art.replace("mount-", ""), r = ownMountHas(id) ? await ownMount(id) : mountPixel(id), f = fix[art] ?? [-2 / N, -5 / N];   // 기사 엉덩이 보정 — 2026-12-09 굽기에 공통으로 준 [-2, -5] 점을 기본값으로
    RIDE[art] = r.ride; SEAT[art] = [+(r.seat[0] + f[0]).toFixed(4), +(r.seat[1] + f[1]).toFixed(4)];
    const sheet = await (await mountPixelSheet(art)).webp({ lossless: true, effort: 4 }).toBuffer(), icon = await (await mountPixelIcon(art)).webp({ lossless: true }).toBuffer();
    writeFileSync(join(PACK, "monsters/" + art + ".webp"), sheet); writeFileSync(join(PACK, "icons/" + art + ".webp"), icon);
    writeFileSync(join(PUB, "titans/anim/monsters/" + art + ".webp"), sheet); writeFileSync(join(PUB, "titans/mounts/" + id + ".webp"), icon);   // 팩을 끈 화면도 같은 그림
    man.monsters = put(man.monsters, art, "monsters/" + art + ".webp", /^mount-/); man.files = put(man.files, "titans/mounts/" + id + ".webp", "icons/" + art + ".webp", /^titans\/mounts\//);
  }
  writeFileSync(join(PACK, "manifest.json"), JSON.stringify(man, null, 1) + "\n");
  const ts = join(ROOT, "src/titans/mountRide.ts"), old = readFileSync(ts, "utf8");
  writeFileSync(ts, old.replace(/(export const MOUNT_RIDE[^=]*= )\{.*\};/, `$1${JSON.stringify(RIDE)};`).replace(/(export const MOUNT_SEAT[^=]*= )\{.*\};/, `$1${JSON.stringify(SEAT)};`));
  console.log("탈것", MOUNT_PIXEL.length, JSON.stringify(SEAT));
}
