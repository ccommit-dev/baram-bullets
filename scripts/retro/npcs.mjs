// 마을 주민 여섯 — 우리 디자인. 원점 = 두 발 사이 바닥, 키 약 24점. 배경(scenery)과 성문(gates)에 선다
import { HK, INK, Dots, fine, hex, ramp } from "./dots.mjs";
const W = hex("#fffdf4"), P = hex("#ff9d8f");
const C = {
  otter: ramp("#5a3524", "#8a5636", "#b57a4c", "#d9a470"), badger: ramp("#3a3d4a", "#5a5f70", "#848a9a", "#b4b9c4"), mole: ramp("#43304a", "#644a6c", "#8b6c92", "#b596b8"),
  hog: ramp("#6a4426", "#976638", "#c08c50", "#e6bb7c"), crane: ramp("#8fa0b4", "#c2cfdc", "#e6edf4", "#ffffff"), frog: ramp("#2f6a3a", "#4a9650", "#78c266", "#b2e48c"),
  cream: ramp("#c9a77c", "#ecd2a6", "#fbeccb", "#fffaf0"), red: ramp("#8a2632", "#cf4148", "#f27468", "#ffb39c"), blue: ramp("#234a80", "#3877b8", "#62a8e0", "#a8dcf8"), green: ramp("#2c6236", "#469a4c", "#78c860", "#c0ec90"),
  gold: ramp("#a05a1e", "#e89a2c", "#ffcf4c", "#fff2a8"), wood: ramp("#4a2c1c", "#784a2c", "#a87040", "#d09c60"), purple: ramp("#4a3480", "#7454b4", "#a284dc", "#d4c0f8"), steel: ramp("#4c5870", "#7c8ca4", "#b0c0d0", "#e8f0f8"),
};
/** 몸 · 옷 · 큰 머리 — 얼굴은 부르는 쪽이 */
function folk(d, x, y, skin, coat) { d.ell(x - 3, y - 1, 2.6, 1.8, skin); d.ell(x + 3, y - 1, 2.6, 1.8, skin); d.ell(x, y - 6, 5.6, 5.6, coat); d.rect(x - 4, y - 5, 9, 1, coat[0]); d.ell(x - 6, y - 7, 2, 3, coat); d.ell(x + 6, y - 7, 2, 3, coat); d.ell(x, y - 16, 7.4, 6.8, skin); }
function face(d, x, y, nose = INK) { for (const s of [-3, 3]) { d.rect(x + s - 1, y - 17, 2, 3, INK); d.px(x + s - 1, y - 17, W); d.px(x + s + (s < 0 ? -2 : 2), y - 13, P); } d.px(x, y - 14, nose); d.px(x - 1, y - 12, INK); d.px(x, y - 12, INK); d.px(x + 1, y - 12, INK); }
const DRAW = {
  // 수달 뱃사공 — 밀짚모자와 노
  otter(d, x, y) { d.line(x + 9, y, x + 9, y - 24, C.wood[2], 2); d.ell(x + 9, y - 25, 2.4, 4.4, C.wood); folk(d, x, y, C.otter, C.blue); d.ell(x, y - 13, 4.4, 3, C.cream, { edge: false }); face(d, x, y); d.ell(x, y - 21, 10, 2.4, C.gold); d.ell(x, y - 23, 5, 3, C.gold); d.rect(x - 4, y - 22, 9, 1, C.red[1]); },
  // 오소리 대장장이 — 이마 줄무늬, 가죽 앞치마, 망치
  badger(d, x, y) { folk(d, x, y, C.badger, C.red); d.rect(x - 3, y - 9, 7, 7, C.wood[2]); d.rect(x - 3, y - 9, 7, 1, C.wood[3]); d.rect(x - 1, y - 22, 3, 8, W); d.ell(x, y - 13, 4, 2.8, C.cream, { edge: false }); d.ell(x - 6, y - 21, 2, 2, C.badger); d.ell(x + 6, y - 21, 2, 2, C.badger); face(d, x, y); d.line(x + 8, y - 4, x + 9, y - 15, C.wood[2], 2); d.rect(x + 6, y - 18, 7, 4, C.steel[1]); d.rect(x + 6, y - 18, 7, 1, C.steel[3]); d.rect(x + 12, y - 18, 1, 4, C.steel[0]); d.px(x + 7, y - 17, C.steel[3]); },
  // 두더지 등지기 — 동그란 안경과 손등
  mole(d, x, y) { folk(d, x, y, C.mole, C.purple); d.rect(x - 2, y - 14, 5, 2, P); face(d, x, y, hex("#e0607c")); for (const s of [-3, 3]) { for (let a = 0; a < 6.28; a += 0.3) d.px(x + s + Math.cos(a) * 2.7, y - 16 + Math.sin(a) * 2.7, C.gold[2]); } d.line(x + 7, y - 8, x + 10, y - 10, C.wood[1]); d.rect(x + 8, y - 9, 5, 6, C.gold[2]); d.rect(x + 9, y - 8, 3, 4, C.gold[3]); d.rect(x + 8, y - 10, 5, 1, C.wood[0]); },
  // 고슴도치 약초꾼 — 가시 등과 약초 바구니
  hog(d, x, y) { for (let a = 2.6; a < 6.9; a += 0.36) d.poly([[x + Math.cos(a) * 6, y - 15 + Math.sin(a) * 6], [x + Math.cos(a + 0.14) * 12, y - 15 + Math.sin(a + 0.14) * 11], [x + Math.cos(a + 0.36) * 6, y - 15 + Math.sin(a + 0.36) * 6]], C.wood); folk(d, x, y, C.hog, C.green); d.ell(x, y - 14, 5.6, 4.6, C.cream, { edge: false }); face(d, x, y); d.rect(x - 12, y - 7, 8, 6, C.gold[1]); d.rect(x - 12, y - 7, 8, 1, C.gold[3]); d.ell(x - 10, y - 9, 2, 2, C.green); d.ell(x - 7, y - 9.5, 2, 2, C.green); d.px(x - 8, y - 11, P); },
  // 두루미 이야기꾼 — 긴 목과 두루마리
  crane(d, x, y) { d.line(x - 2, y, x - 2, y - 6, C.gold[1]); d.line(x + 2, y, x + 2, y - 6, C.gold[1]); d.ell(x, y - 10, 6.6, 5.4, C.crane); d.ell(x + 6, y - 9, 3.4, 2.6, [INK, hex("#3a4056"), hex("#555c74")]); d.rect(x - 4, y - 21, 3, 9, C.crane[2]); d.ell(x - 3, y - 22, 4.4, 4, C.crane); d.ell(x - 2, y - 25, 2.6, 1.4, C.red, { edge: false }); d.poly([[x - 7, y - 23], [x - 13, y - 21], [x - 7, y - 20]], C.gold); d.rect(x - 4, y - 23, 2, 2, INK); d.px(x - 4, y - 23, W); d.rect(x - 9, y - 13, 5, 8, C.cream[2]); d.rect(x - 10, y - 14, 7, 1, C.wood[1]); d.rect(x - 10, y - 5, 7, 1, C.wood[1]); d.rect(x - 8, y - 11, 3, 1, C.blue[1]); d.rect(x - 8, y - 9, 3, 1, C.blue[1]); },
  // 개구리 문지기 — 냄비 투구와 나무 창
  frog(d, x, y) { d.line(x + 9, y, x + 9, y - 22, C.wood[2], 2); d.poly([[x + 6, y - 21], [x + 9, y - 29], [x + 12, y - 21]], C.steel); folk(d, x, y, C.frog, C.gold); for (const s of [-4, 4]) { d.ell(x + s, y - 21, 3.2, 3.2, C.frog); d.rect(x + s - 1, y - 22, 2, 3, INK); d.px(x + s - 1, y - 22, W); d.px(x + s, y - 13, P); } d.line(x - 4, y - 14, x + 4, y - 14, C.frog[0]); d.ell(x, y - 24, 5, 2.6, C.steel); d.rect(x - 7, y - 23, 15, 1, C.steel[0]); },
};
export const NPCS = Object.keys(DRAW);
/** 외곽선까지 두른 주민을 (x, y) 바닥에 */
export function npc(d, kind, x, y, flip = false) { const t = new Dots(40, 40); DRAW[kind](t, 20, 36); t.outline(); d.blit(t, Math.round(x) - 20, Math.round(y) - 36, flip); }
/** NPC 시트 320 × 80 — 서기 · 숨(윗몸 한 점 위로) · 눈 감기 · 여분. 배경 속 주민(npc)과 같은 그림을 두 배 촘촘한 점에 */
export function npcSheet(kind) {
  const N = 40 * HK, f = fine(40, 40), out = new Dots(N * 4, N); DRAW[kind](f, 20, 36); const base = f.o;
  const up = new Dots(N, N); for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) { const sy = y < 28 * HK ? y + 1 : y, k = (Math.min(N - 1, sy) * N + x) * 4; if (base.d[k + 3]) up.px(x, y, [base.d[k], base.d[k + 1], base.d[k + 2]]); }
  const shut = new Dots(N, N); shut.blit(base, 0, 0); if (kind !== "crane" && kind !== "frog") for (const s of [-3, 3]) for (let y = 19 * HK; y < 21 * HK; y += 1) for (let x = (20 + s - 1) * HK; x < (20 + s + 1) * HK; x += 1) { const k = (18 * HK * N + x) * 4; shut.px(x, y, [base.d[k], base.d[k + 1], base.d[k + 2]]); }
  [base, up, shut, base].forEach((g, j) => { const c = new Dots(N, N); c.blit(g, 0, 0); c.outline(); out.blit(c, j * N, 0); }); return out;
}
/** 굵은 외곽선 2D 판(npc-chibi.mjs)이 같은 그림을 쓴다 */
export { DRAW, INK as NPC_INK };
