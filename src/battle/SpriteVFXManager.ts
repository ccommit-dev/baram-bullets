/**
 * SpriteVFXManager — 몽골 4대 무기 시그니처 스킬 이펙트 매니저
 *
 * 4대 무기별 시그니처 스킬 VFX:
 *   1) sword → steppe_slash     (곡도 참격: 황금 초승달 이중 참격 + 불티 파편)
 *   2) bow   → arrow_storm      (각궁 화살비: 하늘에서 쏟아지는 청옥·황금 화살 세례 + 지면 충격)
 *   3) spear → sky_lance_pierce (기창 관통: 고속 청옥 돌파 빔 + 음속 충격파 링)
 *   4) staff → tengri_thunder   (텡그리 낙뢰: 천궁 벼락 기둥 + 지그재그 전격 + 천사 깃털 폭풍)
 *
 * 외부 `public/mongol-px/fx/<vfxId>/manifest.json` 스프라이트 시트가 있으면 자동 재생하고,
 * 없으면 다중 프레임 픽셀 아트 VFX로 즉시 렌더링한다.
 */

import { drawSpriteSheetFrame, requestSpriteSheet } from "../pixel/spriteManifest";
import type { WeaponKind } from "../titans/weapons";

export type SkillVfxId =
  | "steppe_slash"
  | "arrow_storm"
  | "sky_lance_pierce"
  | "tengri_thunder";

export const WEAPON_VFX_MAP: Record<WeaponKind, SkillVfxId> = {
  sword: "steppe_slash",
  bow: "arrow_storm",
  spear: "sky_lance_pierce",
  staff: "tengri_thunder",
};

type ActiveVfx = {
  id: SkillVfxId;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  facing: 1 | -1;
  elapsed: number;
  duration: number;
  ultimate: boolean;
  seed: number;
};

type FeatherSpark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
};

export class SpriteVFXManager {
  private active: ActiveVfx[] = [];
  private sparks: FeatherSpark[] = [];
  private seedSeq = 1;

  /** 무기 종류에 맞는 시그니처 스킬 VFX 소환 */
  public spawnForWeapon(
    weaponKind: WeaponKind,
    originX: number,
    originY: number,
    targetX: number,
    targetY: number,
    facing: 1 | -1,
    ultimate = false,
  ): SkillVfxId {
    const id = WEAPON_VFX_MAP[weaponKind];
    this.spawn(id, originX, originY, targetX, targetY, facing, ultimate);
    return id;
  }

  public spawn(
    id: SkillVfxId,
    x: number,
    y: number,
    targetX: number,
    targetY: number,
    facing: 1 | -1,
    ultimate = false,
  ): void {
    const duration =
      id === "arrow_storm"
        ? ultimate ? 0.65 : 0.42
        : id === "tengri_thunder"
          ? ultimate ? 0.56 : 0.36
          : ultimate ? 0.46 : 0.28;

    this.active.push({
      id,
      x,
      y,
      targetX,
      targetY,
      facing,
      elapsed: 0,
      duration,
      ultimate,
      seed: this.seedSeq++,
    });

    // 시그니처 스파크/깃털 파편 추가
    const sparkCount = ultimate ? 16 : 6;
    for (let i = 0; i < sparkCount; i += 1) {
      const isFeather = id === "tengri_thunder" || ultimate;
      this.sparks.push({
        x: (id === "steppe_slash" ? x + facing * 22 : targetX) + (Math.random() - 0.5) * 38,
        y: (id === "arrow_storm" ? targetY - 12 : y - 16) + (Math.random() - 0.5) * 20,
        vx: (Math.random() - 0.35) * 90 * facing,
        vy: -35 - Math.random() * 65,
        life: 0.38 + Math.random() * 0.35,
        maxLife: 0.72,
        color: isFeather && i % 2 === 0 ? "#fff8d6" : id === "steppe_slash" ? "#ffd466" : "#4ce3d4",
        size: ultimate ? 3 : 2,
      });
    }
  }

  public update(dt: number): void {
    for (let i = this.active.length - 1; i >= 0; i -= 1) {
      this.active[i].elapsed += dt;
      if (this.active[i].elapsed >= this.active[i].duration) {
        this.active.splice(i, 1);
      }
    }

    for (let i = this.sparks.length - 1; i >= 0; i -= 1) {
      const s = this.sparks[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 120 * dt;
      s.life -= dt;
      if (s.life <= 0) this.sparks.splice(i, 1);
    }
  }

  public render(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.imageSmoothingEnabled = false;

    for (const vfx of this.active) {
      // 외부 시트(`public/mongol-px/fx/<vfxId>/manifest.json`) 우선 렌더
      const sheet = requestSpriteSheet(`fx/${vfx.id}`);
      if (sheet) {
        const cx = vfx.id === "steppe_slash" ? vfx.x + vfx.facing * 26 : vfx.targetX;
        const cy = vfx.id === "steppe_slash" ? vfx.y + 8 : vfx.targetY + 6;
        const scale = vfx.ultimate ? 1.35 : 0.95;
        if (drawSpriteSheetFrame(ctx, sheet, "play", vfx.elapsed, cx, cy, scale, vfx.facing < 0)) {
          continue;
        }
      }

      const progress = Math.min(1, vfx.elapsed / Math.max(0.01, vfx.duration));
      if (vfx.id === "steppe_slash") this.drawSteppeSlash(ctx, vfx, progress);
      else if (vfx.id === "arrow_storm") this.drawArrowStorm(ctx, vfx, progress);
      else if (vfx.id === "sky_lance_pierce") this.drawSkyLancePierce(ctx, vfx, progress);
      else this.drawTengriThunder(ctx, vfx, progress);
    }

    // 파편 / 천사 깃털
    for (const s of this.sparks) {
      ctx.globalAlpha = Math.max(0, Math.min(1, s.life / s.maxLife));
      ctx.fillStyle = s.color;
      ctx.fillRect(Math.round(s.x), Math.round(s.y), s.size, s.size);
    }

    ctx.restore();
  }

  /** 1) 곡도 참격 (Steppe Slash) */
  private drawSteppeSlash(ctx: CanvasRenderingContext2D, v: ActiveVfx, t: number): void {
    const cx = Math.round(v.x + v.facing * (24 + t * 18));
    const cy = Math.round(v.y - 16);
    const radius = (v.ultimate ? 48 : 30) + t * 14;
    const alpha = Math.max(0, 1 - t * 0.9);

    ctx.save();
    ctx.globalAlpha = alpha;
    const startA = v.facing > 0 ? -1.15 : Math.PI - 0.7;
    const endA = startA + 1.95;

    // 바깥 황금 화염 궤적
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = v.ultimate ? 8 : 5;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, startA, endA);
    ctx.stroke();

    // 안쪽 백금 초승달 코어
    ctx.strokeStyle = "#fff8d6";
    ctx.lineWidth = v.ultimate ? 4 : 2;
    ctx.beginPath();
    ctx.arc(cx, cy, radius - 3, startA + 0.15, endA - 0.15);
    ctx.stroke();

    // 궁극기 2단 교차 참격
    if (v.ultimate) {
      ctx.strokeStyle = "#4ce3d4";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx + v.facing * 12, cy + 4, radius * 0.85, startA - 0.25, endA - 0.35);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** 2) 각궁 화살비 (Arrow Storm) */
  private drawArrowStorm(ctx: CanvasRenderingContext2D, v: ActiveVfx, t: number): void {
    const count = v.ultimate ? 11 : 5;
    ctx.save();
    for (let i = 0; i < count; i += 1) {
      const stagger = (i * 0.08) % 0.45;
      const localT = Math.min(1, Math.max(0, (t - stagger * 0.5) / 0.65));
      if (localT <= 0) continue;

      const spreadX = ((i - (count - 1) / 2) * (v.ultimate ? 14 : 11));
      const spreadY = ((i * 17) % 26) - 13;
      const endX = v.targetX + spreadX;
      const endY = v.targetY + spreadY;
      const startX = endX - v.facing * 68;
      const startY = endY - 115;

      const ax = Math.round(startX + (endX - startX) * localT);
      const ay = Math.round(startY + (endY - startY) * localT);

      if (localT < 0.92) {
        ctx.globalAlpha = 0.95;
        ctx.strokeStyle = i % 2 === 0 ? "#4ce3d4" : "#ffd466";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(ax - v.facing * 11, ay - 17);
        ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(ax - 1, ay - 1, 3, 3);
      } else {
        // 지면 착탄 링
        const ringAlpha = Math.max(0, (1 - localT) * 10);
        ctx.globalAlpha = ringAlpha;
        ctx.strokeStyle = "#4ce3d4";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(endX, endY, 10, 4, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  /** 3) 기창 관통 (Sky Lance Pierce) */
  private drawSkyLancePierce(ctx: CanvasRenderingContext2D, v: ActiveVfx, t: number): void {
    const len = (v.ultimate ? 155 : 88) * Math.min(1, t * 2.6);
    const sx = Math.round(v.x + v.facing * 12);
    const sy = Math.round(v.y - 16);
    const ex = Math.round(sx + v.facing * len);
    const alpha = Math.max(0, 1 - Math.max(0, t - 0.3) * 1.45);

    ctx.save();
    ctx.globalAlpha = alpha;

    // 바깥 청옥 관통 창기
    const thickness = v.ultimate ? 12 : 7;
    ctx.fillStyle = "#4ce3d4";
    ctx.fillRect(Math.min(sx, ex), sy - Math.round(thickness / 2), Math.abs(ex - sx), thickness);
    // 중앙 순백 레이저 코어
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(Math.min(sx, ex), sy - 2, Math.abs(ex - sx), 4);

    // 음속 충격파 링 3개
    const ringCount = v.ultimate ? 3 : 2;
    ctx.strokeStyle = "#ffd466";
    ctx.lineWidth = 2;
    for (let i = 0; i < ringCount; i += 1) {
      const rx = Math.round(sx + v.facing * (len * (0.3 + i * 0.3)));
      ctx.beginPath();
      ctx.ellipse(rx, sy, 4, (v.ultimate ? 18 : 11) * (1 - t * 0.3), 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** 4) 텡그리 낙뢰 (Tengri Thunder) */
  private drawTengriThunder(ctx: CanvasRenderingContext2D, v: ActiveVfx, t: number): void {
    const bolts = v.ultimate ? 3 : 1;
    const alpha = Math.max(0, 1 - t * 1.05);

    ctx.save();
    ctx.globalAlpha = alpha;

    for (let b = 0; b < bolts; b += 1) {
      const bx = Math.round(v.targetX + (b - (bolts - 1) / 2) * 42);
      const by = Math.round(v.targetY);
      const pillarW = Math.max(2, Math.round((v.ultimate ? 22 : 14) * (1 - t * 0.55)));

      // 하늘에서 떨어지는 청옥 빛기둥
      ctx.fillStyle = "rgba(76, 227, 212, 0.5)";
      ctx.fillRect(bx - Math.round(pillarW / 2), 0, pillarW, by);

      // 지그재그 황금·순백 번개 줄기
      ctx.strokeStyle = b % 2 === 0 ? "#ffd466" : "#ffffff";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(bx, 0);
      for (let step = 1; step <= 6; step += 1) {
        const py = Math.round((by * step) / 6);
        const jitter = step === 6 ? 0 : (((v.seed + step * 13 + b * 7) % 15) - 7) * 2;
        ctx.lineTo(bx + jitter, py);
      }
      ctx.stroke();

      // 지면 성광 충격파
      ctx.strokeStyle = "#ffd466";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(bx, by, 14 + t * 24, 6 + t * 9, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}
