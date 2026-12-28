/**
 * 스테이지 NPC 다섯 명의 도트 그림 (2026-12-28 — 사용자: "상단장 테무르 … icon 조금 더 이쁘게 다시 그려서")
 *   node scripts/gen-npc-icons.mjs  → public/ui/npc/{batu,temur,altan,orhon,sor}.png (28x36, 투명 바탕)
 * 예전 그림은 CSS 상자 셋(모자 · 머리 · 몸)이라 누가 누군지 모자 색밖에 달랐다. 이제 사람마다 얼굴 · 모자 · 손에 든 것이 다르다.
 * 기준: 앞을 보는 아기자기한 2등신, 위쪽 왼쪽에서 빛이 오는 3단 명암(밝음 · 기본 · 어둠), 바깥 1칸 진남색 테두리.
 * 화면에서는 정수 배율(2배)로 image-rendering: pixelated — 비율이 깨지지 않게 28x36 그대로 둔다.
 */
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";

const W = 28, H = 36, OUT = path.resolve(import.meta.dirname, "../public/ui/npc");
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const toHex = (a) => "#" + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
const mix = (c, t, f) => toHex(hex(c).map((v, i) => v + (hex(t)[i] - v) * f));
const dark = (c, f = 0.28) => mix(c, "#1a1030", f), light = (c, f = 0.3) => mix(c, "#ffffff", f);
const OUTLINE = "#1f1633";

function canvas() {
  const buf = new Uint8ClampedArray(W * H * 4);
  const put = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= H) return; buf.set([...hex(c), 255], (y * W + x) * 4); };
  const has = (x, y) => x >= 0 && y >= 0 && x < W && y < H && buf[(y * W + x) * 4 + 3] > 0;
  const rect = (x0, y0, x1, y1, c) => { for (let y = y0; y <= y1; y += 1) for (let x = x0; x <= x1; x += 1) put(x, y, c); };
  // 명암 있는 타원 — 오른쪽 · 아래는 어둡게, 왼쪽 위는 밝게
  const ell = (cx, cy, rx, ry, c, flat = false) => {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y += 1) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x += 1) {
      const nx = (x - cx) / rx, ny = (y - cy) / ry; if (nx * nx + ny * ny > 1) continue;
      put(x, y, flat ? c : nx > 0.38 || ny > 0.7 ? dark(c) : nx < -0.4 && ny < -0.2 ? light(c) : c);
    }
  };
  // 행마다 반폭을 주는 모양(옷 · 수염)
  const rows = (y0, y1, cx, hw, c) => { for (let y = y0; y <= y1; y += 1) { const h = hw(y); for (let x = Math.ceil(cx - h); x <= Math.floor(cx + h); x += 1) { const nx = (x - cx) / Math.max(1, h); put(x, y, nx > 0.4 ? dark(c) : nx < -0.65 ? light(c, 0.2) : c); } } };
  const outline = () => {
    const mark = [];
    for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) if (!has(x, y) && (has(x - 1, y) || has(x + 1, y) || has(x, y - 1) || has(x, y + 1))) mark.push([x, y]);
    for (const [x, y] of mark) put(x, y, OUTLINE);
  };
  return { buf, put, rect, ell, rows, outline };
}

const SKIN = "#f3cfa6", TAN = "#e2b183";
function body(g, { robe, trim, skin = SKIN, apron = null, sleeve = robe }) {
  const { rect, ell, rows, put } = g;
  // 신발
  ell(11, 33, 3, 1.7, "#5a3a22"); ell(17, 33, 3, 1.7, "#5a3a22");
  // 도포
  rows(18, 32, 14, (y) => 5 + (y - 18) * 0.42, robe);
  rect(8, 31, 20, 32, trim);                     // 밑단 띠
  for (let x = 8; x <= 20; x += 2) put(x, 31, light(trim, 0.35));
  rect(9, 24, 19, 25, "#4a2e1b"); rect(13, 24, 14, 25, "#facc15");   // 허리띠 + 쇠
  if (apron) { rows(21, 30, 14, (y) => 4.4 + (y - 21) * 0.1, apron); rect(11, 23, 17, 23, dark(apron, 0.4)); }
  // 소매 · 손
  ell(7.5, 22, 2.2, 3.6, sleeve); ell(20.5, 22, 2.2, 3.6, sleeve);
  ell(7, 26.4, 1.7, 1.7, skin); ell(21, 26.4, 1.7, 1.7, skin);
  // 목 · 옷깃
  rect(12, 17, 16, 18, dark(skin, 0.18)); rect(11, 18, 17, 18, trim); put(13, 19, trim); put(14, 19, trim); put(15, 19, trim);
}
function head(g, { skin = SKIN, brow = "#3a2412", cheek = "#f4a58c", eye = "#2b1b12", brows = true, mouth = true }) {
  const { rect, ell, put } = g;
  ell(14, 11, 7, 6.4, skin);
  ell(7.2, 12, 1.4, 1.8, dark(skin, 0.1), true); ell(20.8, 12, 1.4, 1.8, dark(skin, 0.1), true);   // 귀
  for (const ex of [11, 17]) { rect(ex, 11, ex + 1, 13, eye); put(ex, 11, "#ffffff"); }              // 눈 + 하이라이트
  if (brows) for (const bx of [10, 17]) rect(bx, 9, bx + 2, 9, brow);
  rect(8, 14, 9, 14, cheek); rect(19, 14, 20, 14, cheek);
  if (mouth) { put(13, 15, "#b3523f"); put(14, 15, "#b3523f"); }
}
function staff(g, x, y0, y1, wood = "#7a4a21") { g.rect(x, y0, x, y1, wood); g.rect(x + 1, y0, x + 1, y1, dark(wood, 0.35)); }

const NPCS = {
  // 장로 바투 — 푸른 도포 · 금띠 둥근 모자 · 흰 수염 · 금 손잡이 지팡이
  batu(g) {
    const { rect, ell, rows, put } = g;
    staff(g, 24, 12, 34); ell(24.5, 10, 2.4, 2.4, "#facc15");
    body(g, { robe: "#3b6ea5", trim: "#facc15" }); head(g, { brow: "#f1f5f9" });
    rows(14, 22, 14, (y) => 5.2 - (y - 14) * 0.5, "#f1f5f9");                      // 수염
    rect(10, 14, 18, 14, "#f8fafc"); put(13, 16, "#b3523f"); put(14, 16, "#b3523f");
    ell(14, 5.8, 7.6, 4.2, "#d8b25c"); rect(7, 8, 21, 9, "#facc15"); rect(7, 9, 21, 9, dark("#facc15", 0.22));   // 모자 + 금띠
    ell(14, 2.2, 1.6, 1.4, "#facc15");
    rect(6, 10, 7, 12, "#f1f5f9"); rect(21, 10, 22, 12, "#f1f5f9");               // 옆머리
  },
  // 상단장 테무르 — 주황 도포 · 크림 터번에 붉은 보석 · 콧수염 · 금화 쥔 손 · 허리 전대
  temur(g) {
    const { rect, ell, put } = g;
    ell(5.5, 28, 3.4, 3.8, "#8a5a2b"); rect(4, 24, 7, 25, "#c9a24a"); put(5, 23, "#c9a24a"); put(6, 23, "#c9a24a");   // 전대 + 끈
    put(4, 28, "#fcd34d"); put(6, 29, "#fcd34d");
    body(g, { robe: "#b45309", trim: "#fcd34d", skin: TAN }); head(g, { skin: TAN, brow: "#3a2412" });
    rect(10, 14, 13, 14, "#3a2412"); rect(15, 14, 18, 14, "#3a2412"); put(9, 15, "#3a2412"); put(19, 15, "#3a2412"); put(14, 14, "#3a2412");   // 콧수염
    ell(14, 5.4, 7.8, 4.8, "#fef3c7");                                               // 터번
    for (let i = 0; i < 5; i += 1) { put(8 + i * 2, 4 + (i % 2), "#e6cf94"); put(9 + i * 2, 6, "#e6cf94"); put(8 + i * 2, 8, "#e6cf94"); }
    rect(7, 8, 21, 8, "#fb923c");                                                      // 터번 띠
    rect(13, 5, 14, 6, "#ef4444"); put(13, 5, "#fecaca"); rect(12, 4, 15, 4, "#fcd34d"); // 보석
    ell(22, 24.5, 2.1, 2.1, "#fcd34d"); put(21, 23, "#fff7c2");                        // 금화
  },
  // 정찰병 알탄 — 청록 겉옷 · 흰 털모자와 귀덮개 · 하늘색 목도리 · 붉은 깃 창
  altan(g) {
    const { rect, ell, put } = g;
    staff(g, 24, 5, 34, "#a5865a"); rect(23, 1, 25, 4, "#cbd5e1"); put(24, 0, "#e2e8f0"); rect(25, 6, 27, 8, "#ef4444"); put(27, 7, dark("#ef4444", 0.3));
    body(g, { robe: "#0f766e", trim: "#67e8f9" }); head(g, { brow: "#4b3425", cheek: "#f48a7a" });
    rect(9, 17, 19, 19, "#67e8f9"); rect(9, 19, 11, 19, dark("#67e8f9", 0.25)); rect(8, 19, 9, 25, "#67e8f9"); rect(8, 24, 9, 25, dark("#67e8f9", 0.3));   // 목도리
    ell(14, 5.6, 8.2, 5, "#f1f5f9"); ell(6, 11.5, 2.2, 4, "#e2e8f0"); ell(22, 11.5, 2.2, 4, "#e2e8f0");               // 털모자 + 귀덮개
    rect(8, 8, 20, 8, "#cbd5e1"); put(10, 3, "#ffffff"); put(17, 4, "#ffffff"); put(13, 2, "#ffffff");
  },
  // 대장장이 오르혼 — 붉은 소매 · 가죽 앞치마 · 주황 두건 · 검은 턱수염 · 어깨에 대형 망치
  orhon(g) {
    const { rect, ell, rows, put } = g;
    staff(g, 24, 9, 31, "#7a4a21"); rect(21, 4, 27, 9, "#9ca3af"); rect(21, 8, 27, 9, "#6b7280"); rect(22, 4, 25, 4, "#e5e7eb");   // 망치
    body(g, { robe: "#991b1b", trim: "#f59e0b", apron: "#6b4423" }); head(g, { brow: "#1f1410", cheek: "#e0866a" });
    rect(8, 12, 9, 12, "#6b7280"); put(9, 13, "#6b7280");                              // 검댕
    rows(14, 21, 14, (y) => 6 - (y - 14) * 0.55, "#3b2a22"); rect(10, 13, 18, 14, "#3b2a22"); put(13, 15, "#b3523f"); put(14, 15, "#b3523f");   // 턱수염
    ell(14, 6.6, 7.2, 3.9, "#f59e0b"); rect(7, 8, 21, 9, "#d97706"); ell(6, 8.5, 1.8, 1.8, "#f59e0b"); put(4, 10, "#d97706"); put(5, 11, "#d97706");   // 두건 + 매듭
    for (let x = 9; x <= 20; x += 3) put(x, 12 - 4, light("#f59e0b", 0.5));
    for (let y = 22; y <= 29; y += 2) { put(9, y, dark("#6b4423", 0.4)); put(19, y, dark("#6b4423", 0.4)); }                              // 앞치마 바느질
  },
  // 수호자 소르 — 보라 도포 · 후드 · 금 이마띠와 별 · 긴 흰 눈썹 · 보주 지팡이
  sor(g) {
    const { rect, ell, rows, put } = g;
    staff(g, 24, 9, 34, "#5a4630"); ell(24.5, 6, 3.4, 3.4, "#a78bfa"); ell(24.5, 6, 2.4, 2.4, "#c4b5fd"); put(23, 5, "#ffffff"); put(24, 5, "#f5f3ff");
    body(g, { robe: "#5b21b6", trim: "#fde68a" });
    for (const [x, y] of [[10, 21], [17, 22], [12, 28], [18, 27], [9, 27]]) put(x, y, "#c4b5fd");   // 도포 별 무늬
    ell(14, 9.5, 8.8, 8.8, "#5b21b6");                                                  // 후드
    rect(6, 12, 8, 17, "#4c1d95"); rect(20, 12, 22, 17, "#4c1d95");
    ell(14, 11.5, 5.8, 5.3, SKIN);                                                      // 얼굴 (후드 앞)
    for (const ex of [11, 17]) { rect(ex, 11, ex + 1, 13, "#2b1b12"); put(ex, 11, "#ffffff"); }
    rect(9, 9, 12, 9, "#f8fafc"); rect(16, 9, 19, 9, "#f8fafc"); put(9, 10, "#f8fafc"); put(19, 10, "#f8fafc");   // 긴 눈썹
    rect(8, 14, 9, 14, "#f4a58c"); rect(19, 14, 20, 14, "#f4a58c"); put(13, 15, "#b3523f"); put(14, 15, "#b3523f");
    rows(16, 20, 14, (y) => 3.4 - (y - 16) * 0.7, "#f1f5f9");                           // 짧은 흰 수염
    rect(9, 6, 19, 6, "#fde68a"); rect(9, 7, 19, 7, dark("#fde68a", 0.25));             // 이마띠
    rect(13, 4, 15, 5, "#fff7c2"); put(14, 3, "#fff7c2"); put(14, 6, "#facc15");        // 별
  },
};

fs.mkdirSync(OUT, { recursive: true });
for (const [id, draw] of Object.entries(NPCS)) {
  const g = canvas();
  draw(g);
  g.outline();
  await sharp(Buffer.from(g.buf), { raw: { width: W, height: H, channels: 4 } }).png().toFile(path.join(OUT, `${id}.png`));
  console.log("wrote", `public/ui/npc/${id}.png`);
}
