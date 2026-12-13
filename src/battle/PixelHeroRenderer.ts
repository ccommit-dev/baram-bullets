/**
 * PixelHeroRenderer — 말가이 대장군(#1) + 천사 각성(#8) 전용 스프라이트 렌더러 및 타격 프레임 동기화기
 *
 * 기능:
 * - public/mongol-px/hero/khan-base/manifest.json + 가로형 PNG 시트를 자동 로드해 픽셀 선명하게 재생
 * - 공격/스킬 애니메이션의 정확한 타격 프레임(impactFrame)에 도달하는 순간 콜백(onImpact)을 1회 발동하여
 *   SpriteVFXManager 이펙트 소환 및 실제 히트박스 판정을 완벽 동기화
 * - 외부 시트가 없거나 로딩 중일 때도 첨부 시트(말가이: 갈색 뾰족머리·붉은 머리띠·2도트 눈·찰갑·군마·천사 날개)와
 *   동일한 프로포션의 프로시저럴 16/32-bit 픽셀 폴백을 렌더링
 */

import {
  drawSpriteSheetFrame,
  requestSpriteSheet,
  type NormalizedSpriteSheet,
} from "../pixel/spriteManifest";
import type { WeaponKind } from "../titans/weapons";

export type HeroAnimState = "idle" | "run" | "attack" | "skill";

export type HeroImpactEvent = {
  state: "attack" | "skill";
  weaponKind: WeaponKind;
  x: number;
  y: number;
  facing: 1 | -1;
};

const ACTION_CONFIG: Record<HeroAnimState, { fps: number; frames: number; impactFrame: number; loop: boolean }> = {
  idle: { fps: 6, frames: 4, impactFrame: -1, loop: true },
  run: { fps: 12, frames: 4, impactFrame: -1, loop: true },
  attack: { fps: 14, frames: 4, impactFrame: 2, loop: false },
  skill: { fps: 12, frames: 4, impactFrame: 2, loop: false },
};

export class PixelHeroRenderer {
  private state: HeroAnimState = "run";
  private stateTime = 0;
  private totalTime = 0;
  private currentFrame = 0;
  private impactFired = false;
  private activeWeapon: WeaponKind = "sword";
  private onImpact?: (ev: HeroImpactEvent) => void;

  public setOnImpact(cb: (ev: HeroImpactEvent) => void): void {
    this.onImpact = cb;
  }

  public getState(): HeroAnimState {
    return this.state;
  }

  public getCurrentFrame(): number {
    return this.currentFrame;
  }

  /** 이동/대기 상태 전환 (공격·스킬 재생 중에는 덮어쓰지 않음) */
  public setLocomotion(next: "idle" | "run"): void {
    if (this.state === "attack" || this.state === "skill") return;
    if (this.state === next) return;
    this.state = next;
    this.stateTime = 0;
    this.currentFrame = 0;
    this.impactFired = false;
  }

  /** 무기 공격 또는 시그니처 스킬 시작 (impactFrame에 VFX + 히트박스 자동 발동) */
  public playAction(action: "attack" | "skill", weaponKind: WeaponKind): void {
    this.state = action;
    this.activeWeapon = weaponKind;
    this.stateTime = 0;
    this.currentFrame = 0;
    this.impactFired = false;
  }

  public update(dt: number, x: number, y: number, facing: 1 | -1): void {
    this.totalTime += dt;
    this.stateTime += dt;

    const sheet = requestSpriteSheet("hero/khan-base");
    const actionKey = this.resolveActionKey(sheet);
    const sheetAction = sheet?.actions[actionKey];
    const cfg = ACTION_CONFIG[this.state];
    const fps = sheetAction?.fps ?? cfg.fps;
    const frames = sheetAction?.frames ?? cfg.frames;
    const loop = sheetAction?.loop ?? cfg.loop;

    const rawFrame = Math.floor(this.stateTime * fps);
    this.currentFrame = loop ? rawFrame % frames : Math.min(frames - 1, rawFrame);

    // 정확한 타격 프레임 도달 시 1회 onImpact 콜백 발동!
    if ((this.state === "attack" || this.state === "skill") && !this.impactFired) {
      const impactIdx = Math.min(frames - 1, cfg.impactFrame);
      if (rawFrame >= impactIdx) {
        this.impactFired = true;
        this.onImpact?.({
          state: this.state,
          weaponKind: this.activeWeapon,
          x,
          y,
          facing,
        });
      }
    }

    // 비루프 동작(attack/skill) 종료 시 자동 대기 복귀
    if (!loop && rawFrame >= frames) {
      this.state = "idle";
      this.stateTime = 0;
      this.currentFrame = 0;
      this.impactFired = false;
    }
  }

  private resolveActionKey(sheet: NormalizedSpriteSheet | null): string {
    if (!sheet) return this.state;
    if (this.state === "skill") return sheet.actions.skill ? "skill" : "attack_sword";
    if (this.state === "attack") {
      const byWeapon = `attack_${this.activeWeapon}`;
      if (sheet.actions[byWeapon]) return byWeapon;
      if (sheet.actions.attack_sword) return "attack_sword";
      if (sheet.actions.attack) return "attack";
    }
    if (sheet.actions[this.state]) return this.state;
    return "idle";
  }

  public render(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    facing: 1 | -1,
    weaponKind: WeaponKind,
    awakeningTier: number,
  ): void {
    const rx = Math.round(x);
    const ry = Math.round(y);
    const bob =
      this.state === "run"
        ? Math.round(Math.sin(this.totalTime * 16) * 2)
        : Math.round(Math.sin(this.totalTime * 4) * 1);

    // 바닥 그림자
    ctx.fillStyle = "rgba(0, 0, 0, 0.44)";
    ctx.fillRect(rx - 14, ry - 2, 28, 5);

    // 천사 오라 (각성 2단계 이상 — 말가이 #8 시그니처 청옥·황금 오라)
    if (awakeningTier >= 2) {
      const pulse = 0.22 + Math.sin(this.totalTime * 8) * 0.08;
      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.fillStyle = awakeningTier >= 4 ? "#ffd466" : "#4ce3d4";
      ctx.beginPath();
      ctx.ellipse(rx, ry - 18, 22, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 1) 외부 aldegad/sprite-gen 또는 나노바나나 추출 시트(`public/mongol-px/hero/khan-base/`) 우선 렌더!
    const wingSheet = requestSpriteSheet("hero/khan-wings");
    if (wingSheet) {
      drawSpriteSheetFrame(ctx, wingSheet, "idle", this.totalTime, rx, ry + bob, 0.85, facing < 0);
    }

    const heroKey = awakeningTier >= 2 ? "hero/khan-angel" : "hero/khan-base";
    const heroSheet = requestSpriteSheet(heroKey) ?? requestSpriteSheet("hero/khan-base");
    if (heroSheet) {
      const actionKey = this.resolveActionKey(heroSheet);
      const targetHeight = heroKey === "hero/khan-angel" ? 72 : 52;
      const scale = targetHeight / Math.max(32, heroSheet.frameHeight);
      const drew = drawSpriteSheetFrame(
        ctx,
        heroSheet,
        actionKey,
        this.stateTime,
        rx,
        ry + bob,
        scale,
        facing < 0,
      );
      if (drew) {
        if (awakeningTier >= 1 && heroKey !== "hero/khan-angel") {
          this.drawHaloOverlay(ctx, rx, ry + bob - Math.round(heroSheet.frameHeight * scale) + 2);
        }
        return;
      }
    }

    // 2) 폴백 프로시저럴 2등신 픽셀 아트: 첨부 시트 기준 "말가이 대장군(#1) + 천사 각성(#8)"
    this.drawProceduralMalgai(ctx, rx, ry + bob, facing, weaponKind, awakeningTier);
  }

  private drawHaloOverlay(ctx: CanvasRenderingContext2D, cx: number, topY: number): void {
    const hover = Math.round(Math.sin(this.totalTime * 6) * 1.5);
    ctx.fillStyle = "#ffd466";
    ctx.fillRect(cx - 8, topY - 4 + hover, 16, 2);
    ctx.fillStyle = "#fff8d6";
    ctx.fillRect(cx - 5, topY - 5 + hover, 10, 1);
  }

  private drawProceduralMalgai(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    facing: 1 | -1,
    weaponKind: WeaponKind,
    awakeningTier: number,
  ): void {
    ctx.save();
    ctx.translate(x, y);
    if (facing < 0) ctx.scale(-1, 1);

    // 천사 날개 (기본 작은 깃털 → 각성 단계 1~5에 따라 말가이 #8 거대 순백·황금 세라핌 날개로 확장)
    const wingLevel = Math.max(1, Math.min(5, awakeningTier + 1));
    const flap = Math.round(Math.sin(this.totalTime * 10) * 3);
    const wSpan = 10 + wingLevel * 3;
    ctx.fillStyle = wingLevel >= 4 ? "#ffd466" : "#4ce3d4";
    ctx.fillRect(-10 - wSpan, -28 + flap, wSpan, 4);
    ctx.fillRect(-8 - wSpan + 2, -24 + flap, wSpan - 2, 4);
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(-9 - wSpan + 2, -27 + flap, wSpan - 3, 3);
    ctx.fillRect(-7 - wSpan + 4, -23 + flap, wSpan - 5, 3);
    ctx.fillRect(-5 - wSpan + 6, -19 + flap, wSpan - 7, 3);

    // 각성 1단계 이상 천사 후광
    if (awakeningTier >= 1) {
      this.drawHaloOverlay(ctx, 0, -37);
    }

    // 각성 3단계 이상: 기마 군마(#8) 픽셀 레이어 추가!
    const mounted = awakeningTier >= 3;
    if (mounted) {
      const gallop = this.state === "run" ? Math.round(Math.sin(this.totalTime * 18) * 3) : 0;
      ctx.fillStyle = "#111827";
      ctx.fillRect(-16, -14, 32, 11);
      ctx.fillStyle = "#b45309";
      ctx.fillRect(-15, -13, 30, 9);
      ctx.fillStyle = "#6d28d9"; // #8 보라/철갑 마갑
      ctx.fillRect(2, -14, 14, 10);
      ctx.fillStyle = "#111827";
      ctx.fillRect(-13 - gallop, -4, 4, 5);
      ctx.fillRect(9 + gallop, -4, 4, 5);
      ctx.translate(0, -10);
    }

    // 붉은 머리띠 꼬리
    const ribbonWave = Math.round(Math.sin(this.totalTime * 14) * 2);
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(-12, -28 + ribbonWave, 6, 2);
    ctx.fillRect(-14, -26 + ribbonWave, 5, 2);

    // 다리/장화
    const stride = this.state === "run" && !mounted ? Math.round(Math.sin(this.totalTime * 18) * 3) : 0;
    ctx.fillStyle = "#111827";
    ctx.fillRect(-5 - stride, -8, 5, 8);
    ctx.fillRect(1 + stride, -8, 5, 8);
    ctx.fillStyle = "#451a03";
    ctx.fillRect(-4 - stride, -7, 3, 6);
    ctx.fillRect(2 + stride, -7, 3, 6);

    // 몽골 찰갑 (#1 갈색 가죽 → #8 은청 천사 갑주)
    const armorMain = awakeningTier >= 3 ? "#cbd5e1" : awakeningTier >= 1 ? "#60a5fa" : "#92400e";
    const armorTrim = awakeningTier >= 3 ? "#ffd466" : "#d97706";
    ctx.fillStyle = "#111827";
    ctx.fillRect(-8, -21, 16, 14);
    ctx.fillStyle = armorMain;
    ctx.fillRect(-7, -20, 14, 12);
    ctx.fillStyle = armorTrim;
    ctx.fillRect(-7, -14, 14, 2);
    ctx.fillStyle = "#4ce3d4";
    ctx.fillRect(-1, -18, 3, 3);

    // 2등신 치비 얼굴 + 2도트 눈
    ctx.fillStyle = "#111827";
    ctx.fillRect(-7, -31, 14, 11);
    ctx.fillStyle = "#f5cfa8";
    ctx.fillRect(-6, -30, 12, 9);
    ctx.fillStyle = "#111827";
    ctx.fillRect(0, -27, 2, 3);
    ctx.fillRect(4, -27, 2, 3);

    // 붉은 머리띠 + 갈색 뾰족머리 (말가이 시그니처)
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(-6, -30, 12, 2);
    ctx.fillStyle = "#111827";
    ctx.fillRect(-7, -36, 14, 6);
    ctx.fillStyle = "#7c3f1d";
    ctx.fillRect(-6, -35, 12, 5);
    ctx.fillRect(-4, -37, 4, 3);
    ctx.fillRect(1, -37, 5, 3);
    ctx.fillStyle = "#a15427";
    ctx.fillRect(-3, -35, 6, 2);

    // 무기 4종 (타격 프레임에 맞춰 스윙/돌진 각도 연동)
    const attacking = this.state === "attack" || this.state === "skill";
    const strikeFrame = attacking && this.currentFrame >= 2;
    if (weaponKind === "sword") {
      ctx.fillStyle = "#ffd466";
      ctx.fillRect(6, -16, 4, 2);
      ctx.fillStyle = "#f8fafc";
      if (strikeFrame) {
        ctx.fillRect(10, -23, 15, 3);
        ctx.fillRect(22, -25, 4, 3);
      } else {
        ctx.fillRect(8, -28, 3, 13);
        ctx.fillRect(10, -31, 3, 4);
      }
    } else if (weaponKind === "spear") {
      const push = strikeFrame ? 12 : 0;
      ctx.fillStyle = "#92400e";
      ctx.fillRect(-6 + push, -16, 26, 2);
      ctx.fillStyle = "#4ce3d4";
      ctx.fillRect(20 + push, -18, 7, 5);
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(16 + push, -14, 4, 4);
    } else if (weaponKind === "bow") {
      ctx.fillStyle = "#d97706";
      ctx.fillRect(7, -26, 3, 18);
      ctx.fillRect(5, -28, 3, 3);
      ctx.fillRect(5, -9, 3, 3);
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(5, -25, 1, 16);
      if (attacking) {
        ctx.fillStyle = "#4ce3d4";
        ctx.fillRect(6, -18, 12, 2);
      }
    } else {
      ctx.fillStyle = "#b45309";
      ctx.fillRect(7, -28, 2, 22);
      ctx.fillStyle = "#4ce3d4";
      ctx.fillRect(5, -33, 6, 6);
      ctx.fillStyle = "#ffd466";
      ctx.fillRect(7, -31, 2, 2);
    }

    ctx.restore();
  }
}
