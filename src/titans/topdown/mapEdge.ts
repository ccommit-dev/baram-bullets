// 맵 테두리 (2026-12-18, 사용자: "맵 끝이 아직도 비어보임 어색하지 않게 담이나 비어보이지 않게")
//   전에는 맵 밖을 남색 반투명으로 덮고 굵은 갈색 선을 둘렀다 — 왼쪽 · 아래에 빈 띠와 액자 선이 보였다.
//   이제 바닥 그림은 맵 밖까지 거울 이음으로 이어 깔고(TopdownField), 경계에는 초원 · 고비 · 알타이는 나무 울타리,
//   유적 · 화산 · 심연은 낮은 돌담을 세운다. 맵 밖은 옅게만 어둡게 해서 "못 가는 곳"인 것만 읽힌다. 그림은 캔버스 사각형으로 직접 찍는다.
import type { Rect } from "./sim";

const D = 3; // 원화 1px = 맵 3px (TopdownField DOT 와 같다)
const SP = 12 * D; // 기둥 간격
type Pal = { post: string; lit: string; rail: string; ol: string; stone: boolean };
const WOOD: Pal = { post: "#7a5432", lit: "#b08552", rail: "#8f6539", ol: "#33190c", stone: false };
const STONE: Pal = { post: "#77706a", lit: "#a59e94", rail: "#625b55", ol: "#2a2420", stone: true };
const STONE_AREAS = new Set(["ruins", "volcano", "abyss", "tundra", "citadel", "sky"]);

/** top = 바닥 그림이 시작하는 y(R.y0 - 220). v = 지금 보이는 범위 — 그 밖의 기둥은 찍지 않는다 */
export function drawMapEdge(g: CanvasRenderingContext2D, R: Rect, top: number, area: string | undefined, v: Rect) {
  const far = 700;
  g.fillStyle = "rgba(28,16,8,.32)";
  g.fillRect(R.x0 - far, top - far, far, R.y1 - top + far * 2);
  g.fillRect(R.x1, top - far, far, R.y1 - top + far * 2);
  g.fillRect(R.x0, R.y1, R.x1 - R.x0, far);
  g.fillRect(R.x0, top - far, R.x1 - R.x0, far);

  const c = STONE_AREAS.has(area ?? "") ? STONE : WOOD;
  const lx = R.x0 - 2 * D, rx = R.x1 + 2 * D, by = R.y1 + 4 * D, ty = top + 3 * D, m = 60;
  const seeX = (x: number) => x > v.x0 - m && x < v.x1 + m, seeY = (y: number) => y > v.y0 - m && y < v.y1 + m * 2;
  const snap = (n: number) => Math.round(n / D) * D;

  // 가로 담(위 · 아래) — 난간 두 줄 위에 기둥, 아래에 그림자
  const hRun = (y: number) => {
    if (!seeY(y)) return;
    const x0 = snap(Math.max(lx, v.x0 - m)), x1 = snap(Math.min(rx, v.x1 + m));
    if (x1 <= x0) return;
    g.fillStyle = "rgba(0,0,0,.2)"; g.fillRect(x0, y, x1 - x0, 2 * D);
    if (c.stone) {
      g.fillStyle = c.ol; g.fillRect(x0, y - 6 * D, x1 - x0, 6 * D);
      g.fillStyle = c.post; g.fillRect(x0, y - 5 * D, x1 - x0, 4 * D);
      g.fillStyle = c.lit; g.fillRect(x0, y - 5 * D, x1 - x0, D);
      g.fillStyle = c.ol;
      for (let x = snap(lx) + 4 * D * Math.ceil((x0 - lx) / (4 * D)); x < x1; x += 4 * D) {
        g.fillRect(x, y - 4 * D, D, 2 * D);
        g.fillRect(x + 2 * D, y - 2 * D, D, D);
      }
    } else {
      for (const h of [6 * D, 3 * D]) { g.fillStyle = c.ol; g.fillRect(x0, y - h - D, x1 - x0, 3 * D); g.fillStyle = c.rail; g.fillRect(x0, y - h, x1 - x0, D); }
    }
    const k0 = Math.ceil((x0 - lx) / SP), k1 = Math.floor((x1 - lx) / SP);
    for (let k = k0; k <= k1; k += 1) post(snap(lx + k * SP), y);
  };
  // 세로 담(왼쪽 · 오른쪽) — 위에서 내려다보면 기둥이 줄지어 서고 난간은 기둥 머리를 잇는 한 줄
  const vRun = (x: number) => {
    if (!seeX(x)) return;
    const y0 = snap(Math.max(ty, v.y0 - m)), y1 = snap(Math.min(by, v.y1 + m * 2));
    if (y1 <= y0) return;
    g.fillStyle = "rgba(0,0,0,.2)"; g.fillRect(x + 2 * D, y0, 2 * D, y1 - y0);
    const w = c.stone ? 4 * D : 2 * D;
    g.fillStyle = c.ol; g.fillRect(x - w / 2 - D, y0 - 6 * D, w + 2 * D, y1 - y0);
    g.fillStyle = c.stone ? c.post : c.rail; g.fillRect(x - w / 2, y0 - 6 * D, w, y1 - y0);
    if (c.stone) { g.fillStyle = c.lit; g.fillRect(x - w / 2, y0 - 6 * D, D, y1 - y0); }
    const k0 = Math.ceil((y0 - ty) / SP), k1 = Math.floor((y1 - ty) / SP);
    for (let k = k0; k <= k1; k += 1) post(x, snap(ty + k * SP));
  };
  const post = (x: number, y: number) => {
    const w = c.stone ? 3 : 2;
    g.fillStyle = c.ol; g.fillRect(x - (w / 2 + 1) * D, y - 9 * D, (w + 2) * D, 9 * D);
    g.fillStyle = c.post; g.fillRect(x - (w / 2) * D, y - 8 * D, w * D, 7 * D);
    g.fillStyle = c.lit; g.fillRect(x - (w / 2) * D, y - 8 * D, w * D, D);
  };

  hRun(ty);
  vRun(snap(lx)); vRun(snap(rx));
  hRun(snap(by));
}
