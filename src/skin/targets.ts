/**
 * 게임이 그리는 칸 배치(다시 짜기의 목표) — 팩 시트의 칸 배치가 이것과 다르면 skinPack 이 부팅 때 이 배치로 다시 짠다.
 * 값은 animLayout.ts(ANIM_LAYOUT) · 실제 시트 크기에서 온다. 게임 그리기 코드는 이 배치를 가정하므로 손대지 않는다.
 */
import { attackAnchorsFor, idleAnchorsFor, rideAnchorsFor, walkAnchorsFor } from "../equipment/anchors";
import { ANIM_LAYOUT } from "../titans/animLayout";
import { heroSheetOf, type SkinCategory, type SkinLayout } from "./manifest";

export type TargetLayout = {
  cell: [number, number];
  cols: number;
  /** 줄 순서대로 동작 이름 · 칸 수 */
  rows: { action: string; frames: number }[];
  feet: [number, number];
  /** 발 ~ 손 세로 거리(칸 세로 비율) — 주인공만 */
  handDrop?: number;
};

const multi = (cell: readonly number[], cols: number, feet: [number, number], actions: Record<string, { row: number; frames: number }>): TargetLayout => ({
  cell: [cell[0], cell[1]], cols, feet,
  rows: Object.entries(actions).sort((a, b) => a[1].row - b[1].row).map(([action, a]) => ({ action, frames: a.frames })),
});

const meanHandY = (frames: { hand: { y: number } }[]) => frames.reduce((s, f) => s + f.hand.y, 0) / Math.max(1, frames.length) / 100;

function heroTarget(id: string): TargetLayout {
  const H = ANIM_LAYOUT.hero;
  const { sheet, ride } = heroSheetOf(id);
  const mode = (sheet in H.sheets ? sheet : "idle") as keyof typeof H.sheets;
  const s = H.sheets[mode];
  const kind = id.split("-").find((p) => p === "bow" || p === "spear" || p === "staff");
  const feetY = ride ? H.ride.feetY : H.feet[1];
  const anchors = ride ? rideAnchorsFor(mode, kind) : mode === "attack" ? attackAnchorsFor(kind) : mode === "walk" ? walkAnchorsFor() : idleAnchorsFor();
  return { cell: [s.width, H.cellHeight], cols: s.frames, rows: [{ action: mode, frames: s.frames }], feet: [H.feet[0], feetY], handDrop: feetY - meanHandY(anchors) };
}

/** 이 항목을 게임이 어떤 배치로 그리는가. null = 낱장 그림(배경 · 초상 · files) — 다시 짜지 않는다 */
export function targetOf(category: SkinCategory | "files", id: string): TargetLayout | null {
  const A = ANIM_LAYOUT;
  switch (category) {
    case "allies": return multi(A.ally.cell, A.ally.cols, [0.5, A.ally.feet], A.ally.actions);
    case "monsters":
      // 탈것 시트는 몬스터 폴더에 있지만 배치가 다르다(spriteAnim mountAnimStyle)
      if (id.startsWith("mount-")) return multi(A.mount.cell, A.mount.cols, [A.mount.pivotX, A.mount.feet], A.mount.actions);
      return multi(A.monster.cell, A.monster.cols, [0.5, A.monster.feet], A.monster.actions);
    case "bosses": return multi([576, 576], A.monster.cols, [0.5, A.monster.feet], A.monster.actions);   // 큰 칸 대장 시트 — 배치는 몬스터와 같고 칸만 크다
    case "effects": return { cell: [256, 256], cols: 6, rows: [{ action: "play", frames: 6 }], feet: [0.5, 0.5] };   // 이펙트 띠 6칸(fx-sprites.css)
    case "hero": return id === "portrait" ? null : heroTarget(id);
    default: return null;
  }
}

/** 팩 layout 이 게임 배치와 똑같으면 다시 짜지 않고 파일을 그대로 쓴다 */
export function sameLayout(src: SkinLayout, t: TargetLayout): boolean {
  if (src.cell[0] !== t.cell[0] || src.cell[1] !== t.cell[1]) return false;
  if (src.feet[0] !== t.feet[0] || src.feet[1] !== t.feet[1]) return false;
  if (src.hand || (src.scale !== undefined && src.scale !== 1)) return false;
  if ((src.cols ?? t.cols) !== t.cols) return false;
  if (src.frames !== undefined) return t.rows.length === 1 && t.rows[0].frames === src.frames;
  const acts = src.actions ?? {};
  return t.rows.every((r, i) => acts[r.action]?.row === i && acts[r.action]?.frames === r.frames);
}
