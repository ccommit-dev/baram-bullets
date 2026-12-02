/**
 * 칸 배치가 다른 팩 시트 → 게임 배치(targets.ts)로 다시 짜기. 부팅 때 한 번(팩이 켜져 있고 layout 이 다른 항목만).
 *   칸마다: 목표 동작의 i 번째 칸 ← 팩 같은 동작의 ⌊i × 팩칸수 ÷ 목표칸수⌋ 번째 칸(없는 동작은 idle).
 *   크기: 칸 세로 비율(× scale). 주인공에 hand 가 있으면 발 ~ 손 세로 거리를 게임과 맞춘다(무기가 손에 오게).
 *   자리: 팩 발 앵커를 게임 발 앵커에 놓는다. 칸 밖으로 나간 부분은 자른다.
 * 결과는 blob URL — 게임 그리기 코드는 기본 시트와 똑같은 배치를 받는다.
 */
import { SKIN_CATEGORIES, type SkinLayout, type SkinManifest } from "./manifest";
import { skinPackDir } from "./skinPack";
import { sameLayout, targetOf, type TargetLayout } from "./targets";

const MANIFEST_LAYOUT = { hero: "hero", allies: "ally", monsters: "monster", bosses: "boss", effects: "effect", tiles: null } as const;

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`그림을 못 받았어요: ${url}`));
    img.src = url;
  });
}

/** 팩 시트에서 동작 a 의 줄 · 칸 수 — 없으면 idle, 그것도 없으면 첫 줄 */
function srcAction(l: SkinLayout, action: string): { row: number; frames: number } {
  if (l.frames !== undefined && !l.actions) return { row: 0, frames: l.frames };
  const acts = l.actions ?? {};
  return acts[action] ?? acts.idle ?? Object.values(acts).sort((a, b) => a.row - b.row)[0] ?? { row: 0, frames: l.frames ?? 1 };
}

export function repackSheet(img: HTMLImageElement, src: SkinLayout, t: TargetLayout): HTMLCanvasElement {
  const [tw, th] = t.cell, [sw, sh] = src.cell;
  const canvas = document.createElement("canvas");
  canvas.width = t.cols * tw;
  canvas.height = t.rows.length * th;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas 2d 없음");
  let scale = (th / sh) * (src.scale ?? 1);
  if (src.hand && t.handDrop && t.handDrop > 0.05) {
    const drop = (src.feet[1] - src.hand[1]) * sh;
    if (drop > 1) scale = ((t.handDrop * th) / drop) * (src.scale ?? 1);
  }
  t.rows.forEach((row, r) => {
    const a = srcAction(src, row.action);
    for (let i = 0; i < row.frames; i += 1) {
      const j = Math.min(a.frames - 1, Math.floor((i * a.frames) / row.frames));
      const ox = i * tw, oy = r * th;
      const dx = ox + t.feet[0] * tw - src.feet[0] * sw * scale;
      const dy = oy + t.feet[1] * th - src.feet[1] * sh * scale;
      ctx.save();
      ctx.beginPath(); ctx.rect(ox, oy, tw, th); ctx.clip();
      ctx.drawImage(img, j * sw, a.row * sh, sw, sh, dx, dy, sw * scale, sh * scale);
      ctx.restore();
    }
  });
  return canvas;
}

const toBlobUrl = (c: HTMLCanvasElement) => new Promise<string>((resolve, reject) => {
  c.toBlob((b) => (b ? resolve(URL.createObjectURL(b)) : reject(new Error("toBlob 실패"))), "image/webp", 0.92);
});

/** 시트 항목을 모두 훑어: 게임 배치와 같으면 파일 그대로, 다르면 다시 짜서 blob URL, 실패면 null(기본 그림) */
export async function repackAll(s: { id: string; manifest: SkinManifest }, out: Map<string, string | null>): Promise<void> {
  const jobs: (() => Promise<void>)[] = [];
  for (const cat of SKIN_CATEGORIES) {
    for (const [id, e] of Object.entries(s.manifest[cat])) {
      const lk = MANIFEST_LAYOUT[cat];
      const layout = e.layout ?? (lk ? s.manifest.layouts[lk] : undefined);
      const t = targetOf(cat, id);
      if (!layout || !t) continue;
      const key = `${cat}:${id}`, url = skinPackDir(s.id) + e.src;
      if (sameLayout(layout, t)) { out.set(key, url); continue; }
      jobs.push(async () => {
        try {
          const img = await loadImage(url);
          out.set(key, await toBlobUrl(repackSheet(img, layout, t)));
        } catch (err) {
          console.warn(`[skin-pack] ${key}: 다시 짜기 실패 — 기본 그림`, err);
          out.set(key, null);
        }
      });
    }
  }
  // 4개씩 — 큰 시트를 한꺼번에 풀면 저사양 기기 메모리가 튄다
  for (let i = 0; i < jobs.length; i += 4) await Promise.all(jobs.slice(i, i + 4).map((j) => j()));
  if (jobs.length) console.info(`[skin-pack] ${s.id}: 시트 ${jobs.length}장을 게임 칸 배치로 다시 짰어요`);
}
