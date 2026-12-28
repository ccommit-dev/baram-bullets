/**
 * 성문 방어 주인공 = 고른 캐릭터의 도트 뒷모습 (2026-12-21, 사용자: "초원 수비전 캐릭터가 변경된거로 진행되게 수정" · "애니메이션도 위를 바라보며 쏘게").
 * 예전 그림(player.ts drawStickman)은 기본 주인공의 옆모습 시트를 캔버스로 기울여 위를 겨누는 척했고, 캐릭터를 바꿔도 붉은 머리띠 주인공 그대로였다.
 * 사냥터 위에서 보기와 같은 캐릭터 3판 시트(public/skinpacks/retro/chars3, 4방향 × 10줄)를 쓴다 — 쏘는 동안은 위(등)를 보고 조준 쪽으로 무기를 든다.
 * 끌어서 옮기는 동안(쏘지 않을 때)만 가는 쪽 옆모습. 시트를 받기 전에는 false 를 돌려 예전 그림으로 그린다.
 */
import type { GameWorld } from "./types";
import { loadChars3Index, loadWorldIndex, tdImage, type C3Entry, type WeaponArt, type WorldIndex } from "../titans/topdown/sprites";
import { characterWeapon } from "../titans/weapons";
import { FIT_BY_URL, generatedImage, heroSheetFor } from "../titans/topdown/heroArt";

/** 시트 방향 칸 — titans/topdown/sim DIR_INDEX 와 같다 */
const COL = { down: 0, up: 1, left: 2, right: 3 } as const;
/** 쏘는 동작 길이(ms) — player.ts SHOOT_MS 와 같다 */
const SHOOT_MS = 300;
/** 인물 키(머리 위 ~ 발) — 예전 옆모습 주인공과 비슷하게(반지름 ≈ 15 → 약 80px) */
const FIG_RADII = 5.3;

let heroes: Record<string, C3Entry> | null = null;
let W: WorldIndex | null = null;
let asked = false;
function ensure(): void {
  if (asked) return;
  asked = true;
  void loadChars3Index().then((j) => { heroes = j?.heroes ?? null; });
  void loadWorldIndex().then((j) => { W = j; });
}

/** 손 무기 — 그림은 손잡이가 위 · 날이 아래(+y). ang = 날이 향할 화면 각도 */
function drawWeapon(g: CanvasRenderingContext2D, art: WeaponArt, im: HTMLImageElement, kind: string, hx: number, hy: number, ang: number, dot: number): void {
  const w = art.w * dot, h = art.h * dot;
  g.save();
  g.translate(hx, hy);
  g.rotate(ang - Math.PI / 2);
  if (kind === "bow") g.drawImage(im, -w / 2, -h / 2, w, h);
  else g.drawImage(im, -w / 2, -(art.grip ?? 2) * dot, w, h);
  g.restore();
}

/** 칸 높이 중 인물 키 비율(말가이 시트: 머리 위 · 발 아래 여백) */
const NB_FIG = 0.8;
/** 말가이 시트는 칸 아래 29/312 가 비어 있다 — 발을 판정 원 아래끝에 맞춘다 */
const NB_FOOT = 29 / 312;
/**
 * 2026-12-28 사용자: 수비전 주인공이 옛 도트 뒷모습(chars3)이었다. 사냥터와 같은 나노바나나 캐릭터 시트(4×4: 대기 · 달리기 · 옆 공격 · 아래 공격)로 그린다.
 * 등 모습 시트는 없어 3/4 옆모습으로 조준 쪽을 보고 옆 공격 줄을 쓴다. 시트를 받기 전에만 false(chars3 로 그린다).
 */
function drawSheetHero(ctx: CanvasRenderingContext2D, world: GameWorld, key: string, kind: string): boolean {
  const url = heroSheetFor(key, kind);
  const im = url ? generatedImage(url) : null;
  if (!url || !im) return false;
  const p = world.player;
  const shooting = p.shootMs > 0 && p.anim !== "dead" && p.anim !== "hit" && p.anim !== "dash";
  const shootK = shooting ? 1 - p.shootMs / SHOOT_MS : -1;
  const row = shooting || p.anim === "skill" ? 2 : p.anim === "run" ? 1 : 0;
  const col = shooting ? Math.min(3, Math.floor(shootK * 4)) : p.anim === "skill" ? 1 : p.anim === "run" ? Math.floor(p.animTime * 9) % 4 : Math.floor(p.animTime * 5) % 4;
  const faceL = shooting || p.anim === "skill" ? Math.cos(world.aimAngle) < 0 : p.anim === "run" && Math.abs(p.vx) > 40 ? p.vx < 0 : p.facing < 0;
  if (import.meta.env.DEV && typeof window !== "undefined") { const w = window as unknown as { __dodgeHeroSheet?: string; __dodgeHeroArt?: string }; w.__dodgeHeroSheet = shooting ? `attack-${kind}:${col}` : p.anim; w.__dodgeHeroArt = "nb"; }
  const sw = im.naturalWidth / 4, sh = im.naturalHeight / 4;
  const size = (p.radius * FIG_RADII) / NB_FIG;
  const [fx0, fy0, fs = 1] = FIT_BY_URL.get(url)?.[`${row}.${col}`] ?? [0, 0];
  const dw = size / fs, dx = -size / 2 - (fx0 * dw) / sw, dy = -size - (fy0 * dw) / sh;
  ctx.save();
  ctx.translate(Math.round(p.x), Math.round(p.y + p.radius + size * NB_FOOT));
  if (p.anim === "hit") {
    const k = Math.max(0, 1 - p.animTime / 0.35);
    ctx.globalAlpha = 0.62 + 0.3 * (1 - k);
    if (k > 0.4) ctx.filter = "brightness(1.6) saturate(1.4)";
  }
  if (p.anim === "dead") {
    const k = Math.min(1, p.animTime / 0.5), ee = 1 - (1 - k) * (1 - k);
    ctx.rotate(-p.facing * 1.35 * ee);
    ctx.translate(-p.facing * 10 * ee, -size * 0.15 * ee);
    ctx.globalAlpha = 1 - 0.35 * ee;
    ctx.filter = "saturate(" + (1 - 0.6 * ee) + ")";
  }
  if (shooting) { const rel = shootK < 0.3 ? 0 : Math.sin(((shootK - 0.3) / 0.7) * Math.PI); ctx.translate(0, 1.5 * rel); ctx.scale(1 + 0.03 * rel, 1 - 0.04 * rel); }
  if (p.landingFxMs > 0 && p.onGround) { const s = p.landingFxMs / 180; ctx.scale(1 + 0.07 * s, 1 - 0.09 * s); }
  if (faceL) ctx.scale(-1, 1);
  if (p.dashActiveMs > 0) {
    for (let trail = 3; trail >= 1; trail--) {
      ctx.globalAlpha = 0.1 * (4 - trail);
      ctx.drawImage(im, col * sw, row * sh, sw, sh, dx - trail * 13, dy, dw, dw);
    }
    ctx.globalAlpha = 1;
  }
  ctx.drawImage(im, col * sw, row * sh, sw, sh, dx, dy, dw, dw);
  ctx.restore();
  return true;
}

export function drawDefenseHero(ctx: CanvasRenderingContext2D, world: GameWorld): boolean {
  ensure();
  const key = world.character ?? "default";
  const kind = world.rangedWeapon === "none" ? characterWeapon(key) ?? "bow" : world.rangedWeapon;
  if (drawSheetHero(ctx, world, key, kind)) return true;
  const e = heroes?.[key] ?? heroes?.default;
  const im = e ? tdImage(e.file) : null;
  if (!e || !im) return false;
  const p = world.player;
  const own = e.weapons?.[kind as "sword" | "spear" | "bow" | "staff"];
  const art = own ?? W?.weapons[kind];
  const wim = art ? tdImage(art.file) : null;

  const foot = e.zones.boots[1], top = e.zones.head[0];
  const D = (p.radius * FIG_RADII) / Math.max(1, foot - top);
  const wd = own ? D : D * 1.5;   // 기본 주인공은 공용 무기 그림(world.json, 몸보다 작은 도트) — 사냥터처럼 1.5배
  const shooting = p.shootMs > 0 && p.anim !== "dead" && p.anim !== "hit" && p.anim !== "dash";
  const shootK = shooting ? 1 - p.shootMs / SHOOT_MS : -1;
  // 쏘거나 서 있으면 위(등) · 끌어 옮길 때만 가는 쪽 옆모습
  const dir: keyof typeof COL = shooting || p.anim === "skill" ? "up" : p.anim === "run" && Math.abs(p.vx) > 40 ? (p.vx < 0 ? "left" : "right") : "up";
  const R = e.rows;
  const row = p.anim === "hit" ? R.hurt[0]
    : shooting ? R.attack[0] + Math.min(R.attack[1] - 1, Math.floor(shootK * R.attack[1]))
    : p.anim === "skill" ? R.attack[0]
    : p.anim === "run" ? R.walk[0] + (Math.floor(p.animTime * 9) % R.walk[1])
    : R.idle[0] + (Math.floor(p.animTime * 2.2) % R.idle[1]);
  // 검사용(DEV) — 실제로 고른 몸 칸. 예전 그림(player.ts)의 __dodgeHeroSheet 와 같은 꼴: 쏘는 중이면 attack-<무기>:<공격 줄 안 칸>, 아니면 anim(idle · run · hit · skill · dash)
  if (import.meta.env.DEV && typeof window !== "undefined") (window as unknown as { __dodgeHeroSheet?: string }).__dodgeHeroSheet = shooting ? `attack-${kind}:${row - R.attack[0]}` : p.anim;
  const col = COL[dir];
  const fx = Math.round(p.x), fy = Math.round(p.y + p.radius);   // 발 = 판정 원 아래끝(예전 그림과 같은 자리)
  const w = e.cw * D, h = e.ch * D, dx = -w / 2, dy = -foot * D;
  // 손 자리(칸 px, 발 기준) — 위를 볼 때 무기는 몸 뒤(등 너머로 보이는 활 · 칼끝)
  const hp = e.hand[dir]?.[row] ?? [e.cw / 2, e.ch * 0.7];
  const hx = dx + hp[0] * D, hy = dy + hp[1] * D;
  // 무기 각도 — 쏘는 동안 조준 쪽(world.aimAngle, 화면 각도 · 위 = −π/2). 칼은 크게 베고, 창 · 지팡이는 내민다
  const aim = world.aimAngle;
  let ang = dir === "up" ? -Math.PI / 2 + 0.35 : dir === "left" ? Math.PI + 0.55 : -0.55, push = 0;
  if (shooting || p.anim === "skill") {
    const k = Math.max(0, shootK);
    if (kind === "bow") ang = aim;
    else if (kind === "sword") ang = aim - 1.3 + 2.6 * (1 - (1 - k) ** 2);
    else { ang = aim; push = Math.sin(k * Math.PI) * (kind === "spear" ? 14 : 7); }
  } else if (kind === "bow") ang += 0.4;
  const behind = dir === "up" && !shooting;   // 쏠 때는 들어 올린 무기가 머리 위로 보여야 한다

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(fx, fy);
  if (p.anim === "hit") {
    const k = Math.max(0, 1 - p.animTime / 0.35);
    ctx.globalAlpha = 0.62 + 0.3 * (1 - k);
    if (k > 0.4) ctx.filter = "brightness(1.6) saturate(1.4)";
  }
  if (p.anim === "dead") {
    const k = Math.min(1, p.animTime / 0.5), ee = 1 - (1 - k) * (1 - k);
    ctx.rotate(-p.facing * 1.35 * ee);
    ctx.translate(-p.facing * 10 * ee, -w * 0.15 * ee);
    ctx.globalAlpha = 1 - 0.35 * ee;
    ctx.filter = "saturate(" + (1 - 0.6 * ee) + ")";
  }
  // 쏘는 반동 — 놓는 순간 몸이 살짝 눌렸다 편다
  if (shooting) { const rel = shootK < 0.3 ? 0 : Math.sin(((shootK - 0.3) / 0.7) * Math.PI); ctx.translate(0, 1.5 * rel); ctx.scale(1 + 0.03 * rel, 1 - 0.04 * rel); }
  if (p.landingFxMs > 0 && p.onGround) { const s = p.landingFxMs / 180; ctx.scale(1 + 0.07 * s, 1 - 0.09 * s); }
  const weapon = () => { if (art && wim && p.anim !== "dead") drawWeapon(ctx, art, wim, kind, hx + Math.cos(ang) * push, hy + Math.sin(ang) * push, ang, wd); };
  if (p.dashActiveMs > 0) {
    for (let trail = 3; trail >= 1; trail--) {
      ctx.globalAlpha = 0.1 * (4 - trail);
      ctx.drawImage(im, col * e.cw, row * e.ch, e.cw, e.ch, dx - Math.sign(p.vx || p.facing) * trail * 13, dy, w, h);
    }
    ctx.globalAlpha = 1;
  }
  if (behind) weapon();
  ctx.drawImage(im, col * e.cw, row * e.ch, e.cw, e.ch, Math.round(dx), Math.round(dy), w, h);
  if (!behind) weapon();
  ctx.restore();

  if (p.landingFxMs > 0) {
    const progress = 1 - p.landingFxMs / 180;
    ctx.strokeStyle = `rgba(148, 163, 184, ${Math.max(0, 0.55 * (1 - progress))})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(p.x, world.floorY - 2, 12 + progress * 28, 3 + progress * 5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  return true;
}
