/**
 * Phase 2 + 무과금 수동 컨트롤 돌파 엔진 (Canvas 2D Pixel Arena)
 *
 * - 논리 픽셀 해상도(360 × 210) → imageSmoothingEnabled = false 업스케일
 * - 외부 리소스(public/mongol-px/...) 자동 우선 로드 + 내장 징기즈칸·몽골 천사 프로시저럴 픽셀 아트
 * - 무과금 손컨 3대 기믹:
 *   1) 보스 붉은 픽셀 장판 예고(직선 돌진 / 원형 내려찍기 / 광역 브레스) + 수동 대시(무적 0.38s)
 *   2) 저스트 회피(Perfect Dash) → 「질풍 반격! 치명 100% + 스킬 쿨 −1.5s」
 *   3) 보스 HP 60% / 25% 기 모으기 → 기창/스킬 적중 시 「BREAK! 4초간 피해 ×2.0」
 */

import {
  drawSpriteSheetFrame,
  MONGOL_AREA_FOLDER,
  requestParallaxLayers,
  requestSpriteSheet,
} from "../pixel/spriteManifest";
import type { WeaponKind } from "../titans/weapons";
import { PixelHeroRenderer } from "./PixelHeroRenderer";

export type ArenaSnapshot = {
  stage: number;
  areaId: string;
  wave: number;
  mobsPerStage: number;
  boss: boolean;
  hp: number;
  maxHp: number;
  weaponKind: WeaponKind;
  battleSpeed: number;
  allyCount: number;
  awakeningTier: number; // 0~5
  autoMode: boolean;
  skillSeq: number;
  skillId: string | null;
  damageHint: number;
  hitSeq: number;
  critHit: boolean;
};

export type ArenaCallbacks = {
  onPerfectDash?: () => void;
  onBossBreak?: () => void;
  onHeroStagger?: () => void;
};

export type ArenaControlState = {
  dashCdLeft: number;
  dashCdMax: number;
  telegraphActive: boolean;
  breakWindowActive: boolean;
  breakProgress: number;
  groggyLeft: number;
  staggerLeft: number;
};

type MobEntity = {
  id: number;
  x: number;
  y: number;
  vx: number;
  hp: number;
  maxHp: number;
  kind: "wolf" | "raider" | "boar" | "ogre" | "drake" | "boss";
  hitFlash: number;
  animT: number;
  scale: number;
  alive: boolean;
  dieTimer: number;
};

type TelegraphZone = {
  kind: "charge" | "slam" | "breath";
  x: number;
  y: number;
  w: number;
  h: number;
  elapsed: number;
  duration: number;
  resolved: boolean;
  label: string;
};

type Projectile = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  kind: "arrow" | "bolt" | "feather" | "spearWave";
  life: number;
  color: string;
};

type SlashArc = {
  x: number;
  y: number;
  radius: number;
  angle: number;
  life: number;
  maxLife: number;
  color: string;
  kind: "slash" | "pillar" | "ring" | "thrust";
};

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  kind: "spark" | "coin" | "feather" | "dust";
};

type DamagePopup = {
  x: number;
  y: number;
  vy: number;
  text: string;
  life: number;
  maxLife: number;
  color: string;
  big: boolean;
};

type Afterimage = {
  x: number;
  y: number;
  life: number;
  color: string;
};

const W = 360;
const H = 210;
const GROUND_TOP = 128;
const GROUND_BOT = 186;
const DASH_CD_SEC = 3.4;
const DASH_IFRAME_SEC = 0.38;

const AREA_PALETTE: Record<string, { skyTop: string; skyBot: string; mtnFar: string; mtnNear: string; groundTop: string; groundBot: string; accent: string }> = {
  meadow: { skyTop: "#0e223d", skyBot: "#2a5d7c", mtnFar: "#1a3652", mtnNear: "#234a3c", groundTop: "#335c2e", groundBot: "#1f381c", accent: "#ffd466" },
  forest: { skyTop: "#2f1712", skyBot: "#854321", mtnFar: "#522818", mtnNear: "#6e3b1f", groundTop: "#8a5a2b", groundBot: "#4d3017", accent: "#ffb74d" },
  ruins: { skyTop: "#111b33", skyBot: "#36547a", mtnFar: "#243b5c", mtnNear: "#476285", groundTop: "#4f6278", groundBot: "#2a3545", accent: "#7dd3fc" },
  volcano: { skyTop: "#210c12", skyBot: "#6b1d1c", mtnFar: "#3d1216", mtnNear: "#4f1a19", groundTop: "#3d211d", groundBot: "#1f1110", accent: "#ff7043" },
  abyss: { skyTop: "#0d1229", skyBot: "#2a2b63", mtnFar: "#1c224d", mtnNear: "#323675", groundTop: "#2b325c", groundBot: "#141833", accent: "#fde68a" },
};

function fmtCompact(n: number): string {
  if (n >= 1e9) return `${(n / 1e9).toFixed(1)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)}K`;
  return String(Math.max(1, Math.round(n)));
}

export class PixelArenaEngine {
  private time = 0;
  private scrollX = 0;
  private heroX = 88;
  private heroY = 158;
  private heroFacing: 1 | -1 = 1;
  private heroState: "idle" | "run" | "attack" | "skill" = "run";
  private heroStateT = 0;
  private readonly heroRenderer = new PixelHeroRenderer();
  private attackCd = 0;
  private shakeT = 0;
  private shakeMag = 0;
  private hitStopT = 0;
  private nextMobId = 1;

  // ── 수동 컨트롤 & 보스 전술 상태 ──
  private dashCd = 0;
  private dashIFrame = 0;
  private dashVx = 0;
  private staggerLeft = 0;
  private telegraph: TelegraphZone | null = null;
  private telegraphTimer = 3.2;
  private breakWindowLeft = 0;
  private breakProgress = 0; // 0~100
  private groggyLeft = 0;
  private breakTriggered60 = false;
  private breakTriggered25 = false;
  private bannerText = "";
  private bannerColor = "#ffd466";
  private bannerLife = 0;

  private mobs: MobEntity[] = [];
  private projectiles: Projectile[] = [];
  private arcs: SlashArc[] = [];
  private particles: Particle[] = [];
  private popups: DamagePopup[] = [];
  private afterimages: Afterimage[] = [];

  private lastSkillSeq = -1;
  private lastHitSeq = -1;
  private lastBossState = false;
  private lastStage = -1;

  private snap: ArenaSnapshot;
  private callbacks: ArenaCallbacks;

  constructor(initial: ArenaSnapshot, callbacks: ArenaCallbacks = {}) {
    this.snap = initial;
    this.callbacks = callbacks;
    this.spawnWave(initial.boss);
  }

  public setCallbacks(cb: ArenaCallbacks): void {
    this.callbacks = cb;
  }

  public getControlState(): ArenaControlState {
    return {
      dashCdLeft: this.dashCd,
      dashCdMax: DASH_CD_SEC,
      telegraphActive: this.telegraph !== null && !this.telegraph.resolved,
      breakWindowActive: this.breakWindowLeft > 0,
      breakProgress: this.breakProgress,
      groggyLeft: this.groggyLeft,
      staggerLeft: this.staggerLeft,
    };
  }

  public sync(next: ArenaSnapshot): void {
    const bossChanged = next.boss !== this.lastBossState || next.stage !== this.lastStage;
    this.snap = next;

    if (bossChanged) {
      this.lastBossState = next.boss;
      this.lastStage = next.stage;
      this.telegraph = null;
      this.telegraphTimer = 2.6;
      this.breakWindowLeft = 0;
      this.breakProgress = 0;
      this.groggyLeft = 0;
      this.breakTriggered60 = false;
      this.breakTriggered25 = false;
      this.staggerLeft = 0;
      this.spawnWave(next.boss);
    }

    // 보스 HP 60% / 25% 구간에서 기 모으기(브레이크 찬스) 진입!
    if (next.boss && next.maxHp > 0 && this.groggyLeft <= 0 && this.breakWindowLeft <= 0) {
      const ratio = next.hp / next.maxHp;
      if (!this.breakTriggered60 && ratio <= 0.62 && ratio > 0.28) {
        this.breakTriggered60 = true;
        this.startBreakWindow();
      } else if (!this.breakTriggered25 && ratio <= 0.28 && ratio > 0.04) {
        this.breakTriggered25 = true;
        this.startBreakWindow();
      }
    }

    if (next.skillSeq !== this.lastSkillSeq && next.skillSeq > 0) {
      this.lastSkillSeq = next.skillSeq;
      this.triggerSkillBurst(next.weaponKind, next.damageHint * 4.5);
      if (this.breakWindowLeft > 0) {
        this.addBreakDamage(52);
      }
    }

    if (next.hitSeq !== this.lastHitSeq && next.hitSeq > 0) {
      this.lastHitSeq = next.hitSeq;
      this.triggerHeroStrike(next.critHit, next.damageHint);
    }
  }

  private showBanner(text: string, color: string, sec = 1.4): void {
    this.bannerText = text;
    this.bannerColor = color;
    this.bannerLife = sec;
  }

  private startBreakWindow(): void {
    this.breakWindowLeft = 3.5;
    this.breakProgress = 0;
    this.telegraph = null;
    this.showBanner("보스 기 모으기! 기창·스킬로 파훼!", "#ffd466", 1.8);
    this.addShake(3, 0.16);
  }

  private addBreakDamage(amount: number): void {
    if (this.breakWindowLeft <= 0) return;
    this.breakProgress = Math.min(100, this.breakProgress + amount);
    if (this.breakProgress >= 100) {
      this.breakWindowLeft = 0;
      this.breakProgress = 0;
      this.groggyLeft = 4.0;
      this.telegraph = null;
      this.hitStopT = 0.06;
      this.addShake(7, 0.35);
      this.showBanner("BREAK! 4초간 보스 피해 ×2.0!", "#4ce3d4", 2.0);
      this.arcs.push({
        x: W - 76,
        y: 158,
        radius: 95,
        angle: 0,
        life: 0.5,
        maxLife: 0.5,
        color: "#4ce3d4",
        kind: "ring",
      });
      this.callbacks.onBossBreak?.();
    }
  }

  /** 수동 대시/회피 (Space 또는 대시 버튼) — 장판 직전 회피 시 「질풍 반격」 발동! */
  public triggerDash(): boolean {
    if (this.dashCd > 0) return false;
    this.dashCd = DASH_CD_SEC;
    this.dashIFrame = DASH_IFRAME_SEC;
    this.staggerLeft = 0;

    // 보스 방향 반대(또는 뒤쪽 안전지대)로 빠르게 미끄러짐
    const dir = this.heroX > 110 ? -1 : 1;
    this.dashVx = dir * 240;

    for (let i = 0; i < 8; i += 1) {
      this.particles.push({
        x: this.heroX,
        y: this.heroY - 14 + (Math.random() - 0.5) * 16,
        vx: -dir * (30 + Math.random() * 60),
        vy: -20 - Math.random() * 35,
        life: 0.45,
        maxLife: 0.45,
        color: i % 2 === 0 ? "#4ce3d4" : "#fff7d6",
        size: 3,
        kind: "feather",
      });
    }

    // 저스트 회피(Perfect Dash) 판정: 붉은 장판 예고 종료까지 0.52초 이내
    if (this.telegraph && !this.telegraph.resolved) {
      const rem = this.telegraph.duration - this.telegraph.elapsed;
      if (rem <= 0.55) {
        this.telegraph.resolved = true;
        this.telegraph = null;
        this.hitStopT = 0.055;
        this.addShake(4.5, 0.2);
        this.showBanner("질풍 반격! 치명 100% · 쿨 −1.5초", "#4ce3d4", 1.8);
        this.arcs.push({
          x: this.heroX,
          y: this.heroY - 14,
          radius: 56,
          angle: 0,
          life: 0.36,
          maxLife: 0.36,
          color: "#4ce3d4",
          kind: "ring",
        });
        this.callbacks.onPerfectDash?.();
        return true;
      }
      this.showBanner("회피 성공!", "#ffd466", 0.9);
    }

    return true;
  }

  /** 화면 탭/클릭 시 즉시 핵앤슬래시 타격 피드백 + 브레이크 기여 */
  public triggerManualBurst(normX: number, normY: number): void {
    if (this.staggerLeft > 0) return;
    const px = Math.max(40, Math.min(W - 20, normX * W));
    const py = Math.max(GROUND_TOP - 10, Math.min(GROUND_BOT + 4, normY * H));
    this.triggerHeroStrike(Math.random() < 0.35, this.snap.damageHint, px, py);
    if (this.breakWindowLeft > 0) {
      const breakAmt = this.snap.weaponKind === "spear" ? 24 : this.snap.weaponKind === "staff" ? 18 : 12;
      this.addBreakDamage(breakAmt);
    }
  }

  private spawnWave(isBoss: boolean): void {
    this.mobs = [];
    const kindsByArea: Record<string, MobEntity["kind"][]> = {
      meadow: ["wolf", "raider"],
      forest: ["raider", "boar"],
      ruins: ["wolf", "ogre"],
      volcano: ["ogre", "drake"],
      abyss: ["drake", "ogre", "wolf"],
    };
    const pool = kindsByArea[this.snap.areaId] ?? ["wolf", "raider"];

    if (isBoss) {
      this.mobs.push({
        id: this.nextMobId++,
        x: W - 68,
        y: 158,
        vx: 0,
        hp: Math.max(100, this.snap.maxHp),
        maxHp: Math.max(100, this.snap.maxHp),
        kind: "boss",
        hitFlash: 0,
        animT: 0,
        scale: 1.55,
        alive: true,
        dieTimer: 0,
      });
      for (let i = 0; i < 3; i += 1) {
        this.mobs.push({
          id: this.nextMobId++,
          x: W - 26 + i * 16,
          y: GROUND_TOP + 12 + i * 20,
          vx: 0,
          hp: Math.max(20, this.snap.maxHp * 0.14),
          maxHp: Math.max(20, this.snap.maxHp * 0.14),
          kind: pool[i % pool.length],
          hitFlash: 0,
          animT: i * 0.4,
          scale: 0.95,
          alive: true,
          dieTimer: 0,
        });
      }
      this.addShake(4, 0.22);
      return;
    }

    const count = 8;
    for (let i = 0; i < count; i += 1) {
      const kind = pool[i % pool.length];
      this.mobs.push({
        id: this.nextMobId++,
        x: W + 10 + (i % 4) * 26 + Math.floor(i / 4) * 34 + Math.random() * 14,
        y: GROUND_TOP + 8 + ((i * 19) % (GROUND_BOT - GROUND_TOP - 14)),
        vx: 0,
        hp: Math.max(10, this.snap.maxHp * 0.35),
        maxHp: Math.max(10, this.snap.maxHp * 0.35),
        kind,
        hitFlash: 0,
        animT: Math.random() * 2,
        scale: kind === "ogre" || kind === "drake" ? 1.15 : 1,
        alive: true,
        dieTimer: 0,
      });
    }
  }

  private spawnBossTelegraph(): void {
    const patterns: Array<TelegraphZone["kind"]> = ["charge", "slam", "breath"];
    const pick = patterns[(this.snap.stage + Math.floor(this.time)) % patterns.length];
    if (pick === "charge") {
      this.telegraph = {
        kind: "charge",
        x: 20,
        y: Math.max(GROUND_TOP + 4, this.heroY - 14),
        w: W - 90,
        h: 28,
        elapsed: 0,
        duration: 1.35,
        resolved: false,
        label: "보스 돌진! [대시 회피]",
      };
    } else if (pick === "slam") {
      this.telegraph = {
        kind: "slam",
        x: Math.max(26, this.heroX - 38),
        y: Math.max(GROUND_TOP, this.heroY - 22),
        w: 76,
        h: 44,
        elapsed: 0,
        duration: 1.35,
        resolved: false,
        label: "대지 강타! [대시 회피]",
      };
    } else {
      this.telegraph = {
        kind: "breath",
        x: 78,
        y: GROUND_TOP,
        w: 190,
        h: GROUND_BOT - GROUND_TOP + 4,
        elapsed: 0,
        duration: 1.45,
        resolved: false,
        label: "화염 브레스! [대시 회피]",
      };
    }
  }

  private addShake(mag: number, sec: number): void {
    this.shakeMag = Math.max(this.shakeMag, mag);
    this.shakeT = Math.max(this.shakeT, sec);
  }

  private triggerHeroStrike(crit: boolean, baseDmg: number, targetX?: number, targetY?: number): void {
    if (this.staggerLeft > 0) return;
    const alive = this.mobs.filter((m) => m.alive);
    if (!alive.length) return;
    const wk = this.snap.weaponKind;
    this.heroState = "attack";
    this.heroStateT = 0;
    this.heroRenderer.playAction("attack", wk);

    alive.sort((a, b) => Math.hypot(a.x - this.heroX, a.y - this.heroY) - Math.hypot(b.x - this.heroX, b.y - this.heroY));
    const lead = alive[0];
    const tx = targetX ?? lead.x;
    const ty = targetY ?? lead.y;
    this.heroFacing = tx >= this.heroX ? 1 : -1;

    if (wk === "sword") {
      this.arcs.push({
        x: this.heroX + this.heroFacing * 24,
        y: this.heroY - 14,
        radius: 34,
        angle: this.heroFacing > 0 ? -0.9 : Math.PI - 0.9,
        life: 0.22,
        maxLife: 0.22,
        color: crit ? "#ffd466" : "#f8fafc",
        kind: "slash",
      });
      this.hitMobsInRadius(this.heroX + this.heroFacing * 26, this.heroY, 54, baseDmg, crit, 5);
    } else if (wk === "spear") {
      this.arcs.push({
        x: this.heroX + this.heroFacing * 18,
        y: this.heroY - 14,
        radius: 68,
        angle: this.heroFacing > 0 ? 0 : Math.PI,
        life: 0.24,
        maxLife: 0.24,
        color: "#4ce3d4",
        kind: "thrust",
      });
      this.hitMobsInRadius(this.heroX + this.heroFacing * 46, this.heroY, 62, baseDmg * 1.15, crit, 6);
    } else if (wk === "bow") {
      for (let i = -1; i <= 1; i += 1) {
        const angle = Math.atan2(ty - this.heroY + i * 14, tx - this.heroX);
        this.projectiles.push({
          x: this.heroX + this.heroFacing * 10,
          y: this.heroY - 16,
          vx: Math.cos(angle) * 290,
          vy: Math.sin(angle) * 290,
          kind: "arrow",
          life: 0.9,
          color: crit ? "#ffd466" : "#99f6e4",
        });
      }
      this.hitMobsInRadius(tx, ty, 44, baseDmg * 0.95, crit, 4);
    } else {
      this.arcs.push({
        x: tx,
        y: ty,
        radius: 26,
        angle: 0,
        life: 0.32,
        maxLife: 0.32,
        color: "#4ce3d4",
        kind: "pillar",
      });
      this.hitMobsInRadius(tx, ty, 58, baseDmg * 1.1, crit, 7);
    }

    if (crit) {
      this.addShake(2.6, 0.12);
      this.hitStopT = 0.02;
    }
  }

  private triggerSkillBurst(wk: WeaponKind, dmg: number): void {
    this.heroState = "skill";
    this.heroStateT = 0;
    this.heroRenderer.playAction("skill", wk);
    this.addShake(5.5, 0.28);
    this.hitStopT = 0.04;

    const cx = Math.min(W - 70, this.heroX + 86);
    const cy = 156;

    this.arcs.push({
      x: cx,
      y: cy,
      radius: 86,
      angle: 0,
      life: 0.45,
      maxLife: 0.45,
      color: wk === "staff" || this.snap.awakeningTier >= 2 ? "#4ce3d4" : "#ffd466",
      kind: "ring",
    });

    for (let i = 0; i < 4; i += 1) {
      const px = this.heroX + 42 + i * 54;
      this.arcs.push({
        x: Math.min(W - 24, px),
        y: GROUND_TOP + 16 + (i % 2) * 28,
        radius: 24,
        angle: 0,
        life: 0.38,
        maxLife: 0.38,
        color: i % 2 === 0 ? "#ffd466" : "#4ce3d4",
        kind: "pillar",
      });
    }

    for (let i = 0; i < 14; i += 1) {
      this.particles.push({
        x: this.heroX + (Math.random() - 0.5) * 32,
        y: this.heroY - 22 + (Math.random() - 0.5) * 18,
        vx: 30 + Math.random() * 110,
        vy: -45 - Math.random() * 40,
        life: 0.8 + Math.random() * 0.4,
        maxLife: 1.1,
        color: i % 3 === 0 ? "#4ce3d4" : "#fff7d6",
        size: 3,
        kind: "feather",
      });
    }

    this.hitMobsInRadius(cx, cy, 130, dmg, true, 12);
  }

  private hitMobsInRadius(cx: number, cy: number, r: number, dmg: number, crit: boolean, maxTargets: number): void {
    let hitCount = 0;
    const groggyMul = this.groggyLeft > 0 ? 2.0 : 1;
    for (const m of this.mobs) {
      if (!m.alive) continue;
      const dist = Math.hypot(m.x - cx, (m.y - cy) * 1.35);
      if (dist > r + (m.kind === "boss" ? 28 : 10)) continue;
      hitCount += 1;
      m.hitFlash = 0.14;
      if (m.kind !== "boss") m.vx += (m.x >= this.heroX ? 1 : -1) * (crit ? 62 : 34);
      const dealt = Math.max(1, dmg * groggyMul * (0.9 + Math.random() * 0.2));
      m.hp -= dealt;

      if (m.kind === "boss") {
        m.hp = Math.max(1, this.snap.hp);
      } else if (m.hp <= 0) {
        m.alive = false;
        m.dieTimer = 0.35;
        this.spawnLootBurst(m.x, m.y - 10);
      }

      if (this.popups.length < 28) {
        this.popups.push({
          x: m.x + (Math.random() - 0.5) * 14,
          y: m.y - (m.kind === "boss" ? 44 : 24),
          vy: crit ? -46 : -32,
          text: crit ? `${fmtCompact(dealt)}!` : fmtCompact(dealt),
          life: crit ? 0.72 : 0.55,
          maxLife: crit ? 0.72 : 0.55,
          color: this.groggyLeft > 0 && m.kind === "boss" ? "#4ce3d4" : crit ? "#ffd466" : "#f8fafc",
          big: crit || this.groggyLeft > 0,
        });
      }

      for (let p = 0; p < (crit ? 5 : 2); p += 1) {
        this.particles.push({
          x: m.x,
          y: m.y - 14,
          vx: (Math.random() - 0.35) * 95,
          vy: -25 - Math.random() * 65,
          life: 0.32,
          maxLife: 0.32,
          color: crit ? "#ffd466" : "#4ce3d4",
          size: crit ? 3 : 2,
          kind: "spark",
        });
      }
      if (hitCount >= maxTargets) break;
    }
  }

  private spawnLootBurst(x: number, y: number): void {
    for (let i = 0; i < 5; i += 1) {
      this.particles.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 70,
        vy: -55 - Math.random() * 45,
        life: 0.85,
        maxLife: 0.85,
        color: i === 0 ? "#4ce3d4" : "#ffd466",
        size: 3,
        kind: "coin",
      });
    }
  }

  public update(rawDt: number): void {
    const speed = Math.max(1, Math.min(2.5, this.snap.battleSpeed || 1));
    const dt = Math.min(0.05, rawDt) * speed;

    if (this.hitStopT > 0) {
      this.hitStopT = Math.max(0, this.hitStopT - rawDt);
      return;
    }

    this.time += dt;
    this.heroStateT += dt;
    if (this.shakeT > 0) this.shakeT = Math.max(0, this.shakeT - rawDt);
    if (this.dashCd > 0) this.dashCd = Math.max(0, this.dashCd - rawDt);
    if (this.dashIFrame > 0) {
      this.dashIFrame = Math.max(0, this.dashIFrame - rawDt);
      this.afterimages.push({ x: this.heroX, y: this.heroY, life: 0.22, color: "#4ce3d4" });
    }
    if (this.staggerLeft > 0) this.staggerLeft = Math.max(0, this.staggerLeft - rawDt);
    if (this.groggyLeft > 0) this.groggyLeft = Math.max(0, this.groggyLeft - rawDt);
    if (this.breakWindowLeft > 0) this.breakWindowLeft = Math.max(0, this.breakWindowLeft - rawDt);
    if (this.bannerLife > 0) this.bannerLife = Math.max(0, this.bannerLife - rawDt);

    // 대시 슬라이드 물리
    if (Math.abs(this.dashVx) > 2) {
      this.heroX = Math.max(32, Math.min(188, this.heroX + this.dashVx * rawDt));
      this.dashVx *= Math.pow(0.008, rawDt);
    }

    for (let i = this.afterimages.length - 1; i >= 0; i -= 1) {
      this.afterimages[i].life -= rawDt;
      if (this.afterimages[i].life <= 0) this.afterimages.splice(i, 1);
    }

    // ── 보스 붉은 픽셀 장판 패턴 루프 ──
    if (this.snap.boss && this.groggyLeft <= 0 && this.breakWindowLeft <= 0) {
      if (!this.telegraph) {
        this.telegraphTimer -= rawDt;
        if (this.telegraphTimer <= 0) {
          this.spawnBossTelegraph();
          this.telegraphTimer = 4.6;
        }
      } else {
        this.telegraph.elapsed += rawDt;
        if (this.telegraph.elapsed >= this.telegraph.duration && !this.telegraph.resolved) {
          this.telegraph.resolved = true;
          const tz = this.telegraph;
          const inside =
            this.heroX >= tz.x - 6 &&
            this.heroX <= tz.x + tz.w + 6 &&
            this.heroY >= tz.y - 8 &&
            this.heroY <= tz.y + tz.h + 8;
          this.addShake(5.5, 0.25);
          this.arcs.push({
            x: tz.x + tz.w * 0.5,
            y: tz.y + tz.h * 0.5,
            radius: Math.max(36, tz.w * 0.4),
            angle: 0,
            life: 0.35,
            maxLife: 0.35,
            color: "#ef4444",
            kind: "ring",
          });
          if (inside && this.dashIFrame <= 0) {
            // 피격 시 1.0초 경직(AUTO 맞딜 패널티 → 수동 대시의 가치!)
            this.staggerLeft = 1.0;
            this.heroX = Math.max(36, this.heroX - 24);
            this.showBanner("보스 강타 피격! (대시로 회피하세요)", "#f87171", 1.3);
            this.callbacks.onHeroStagger?.();
          } else {
            this.showBanner("장판 회피!", "#ffd466", 0.9);
          }
          this.telegraph = null;
        }
      }
    } else if (!this.snap.boss) {
      this.telegraph = null;
    }

    const alive = this.mobs.filter((m) => m.alive);
    if (!alive.length) {
      this.heroState = "run";
      this.heroRenderer.setLocomotion("run");
      this.scrollX += 78 * dt;
      if (this.mobs.every((m) => m.dieTimer <= 0)) {
        this.spawnWave(this.snap.boss);
      }
    } else {
      alive.sort((a, b) => Math.hypot(a.x - this.heroX, a.y - this.heroY) - Math.hypot(b.x - this.heroX, b.y - this.heroY));
      const target = alive[0];
      const desiredDist = this.snap.weaponKind === "bow" || this.snap.weaponKind === "staff" ? 115 : 42;
      const dx = target.x - this.heroX;
      const dy = target.y - this.heroY;
      const dist = Math.hypot(dx, dy);

      if (this.snap.autoMode && this.staggerLeft <= 0 && this.dashIFrame <= 0) {
        if (dist > desiredDist + 6) {
          const moveSpd = 66;
          this.heroX = Math.max(46, Math.min(182, this.heroX + (dx / Math.max(1, dist)) * moveSpd * dt));
          this.heroY = Math.max(GROUND_TOP + 8, Math.min(GROUND_BOT - 4, this.heroY + (dy / Math.max(1, dist)) * moveSpd * 0.7 * dt));
          this.scrollX += 46 * dt;
          if (this.heroStateT > 0.24) { this.heroState = "run"; this.heroRenderer.setLocomotion("run"); }
        } else {
          this.attackCd -= dt;
          if (this.attackCd <= 0) {
            this.attackCd = this.snap.weaponKind === "bow" ? 0.36 : 0.46;
            const crit = Math.random() < 0.28;
            this.triggerHeroStrike(crit, this.snap.damageHint);
            if (this.breakWindowLeft > 0) {
              this.addBreakDamage(this.snap.weaponKind === "spear" ? 14 : 6);
            }
          }
          if (this.heroStateT > 0.28 && this.heroState !== "idle") {
            this.heroState = "idle";
            this.heroRenderer.setLocomotion("idle");
          }
        }
      }

      for (const m of this.mobs) {
        if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - dt);
        if (!m.alive) {
          m.dieTimer = Math.max(0, m.dieTimer - dt);
          continue;
        }
        m.animT += dt;
        if (m.kind === "boss" && this.groggyLeft > 0) continue; // 그로기 중 보스 정지
        const mdx = this.heroX + (m.kind === "boss" ? 56 : 30) - m.x;
        const mdy = this.heroY - m.y;
        const mdist = Math.hypot(mdx, mdy);
        const mobSpd = m.kind === "boss" ? 26 : m.kind === "wolf" ? 54 : 38;
        if (mdist > 8) {
          m.x += (mdx / mdist) * mobSpd * dt;
          m.y += (mdy / mdist) * mobSpd * 0.55 * dt;
        }
        m.x += m.vx * dt;
        m.vx *= Math.pow(0.03, dt);
        m.x = Math.max(76, Math.min(W + 120, m.x));
        m.y = Math.max(GROUND_TOP + 6, Math.min(GROUND_BOT - 2, m.y));
      }
    }

    for (let i = this.projectiles.length - 1; i >= 0; i -= 1) {
      const p = this.projectiles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0 || p.x < -20 || p.x > W + 30) this.projectiles.splice(i, 1);
    }

    for (let i = this.arcs.length - 1; i >= 0; i -= 1) {
      this.arcs[i].life -= dt;
      if (this.arcs[i].life <= 0) this.arcs.splice(i, 1);
    }

    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.kind === "coin" && p.life < p.maxLife * 0.65) {
        p.x += (this.heroX - p.x) * 7.5 * dt;
        p.y += (this.heroY - 14 - p.y) * 7.5 * dt;
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.kind === "coin" || p.kind === "spark") p.vy += 170 * dt;
        else if (p.kind === "feather") p.vy += 28 * dt;
      }
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.popups.length - 1; i >= 0; i -= 1) {
      const d = this.popups[i];
      d.y += d.vy * dt;
      d.vy += 65 * dt;
      d.life -= dt;
      if (d.life <= 0) this.popups.splice(i, 1);
    }

    if (this.heroState === "run" && Math.random() < 0.35) {
      this.particles.push({
        x: this.heroX - 6,
        y: this.heroY,
        vx: -25 - Math.random() * 15,
        vy: -8 - Math.random() * 10,
        life: 0.28,
        maxLife: 0.28,
        color: "rgba(220, 210, 180, 0.55)",
        size: 2,
        kind: "dust",
      });
    }

    this.heroRenderer.update(dt, this.heroX, this.heroY, this.heroFacing);
  }

  public render(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.imageSmoothingEnabled = false;

    if (this.shakeT > 0) {
      const ox = Math.round((Math.random() - 0.5) * 2 * this.shakeMag);
      const oy = Math.round((Math.random() - 0.5) * 2 * this.shakeMag);
      ctx.translate(ox, oy);
    }

    this.drawBackground(ctx);
    this.drawTelegraph(ctx);

    // 대시 잔상
    for (const af of this.afterimages) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, af.life * 2.2);
      ctx.fillStyle = af.color;
      ctx.fillRect(Math.round(af.x - 6), Math.round(af.y - 30), 12, 28);
      ctx.restore();
    }

    const drawables: Array<{ y: number; draw: () => void }> = [];
    const allyVis = Math.min(3, Math.max(0, this.snap.allyCount));
    for (let i = 0; i < allyVis; i += 1) {
      const ax = this.heroX - 30 - i * 16;
      const ay = this.heroY - 14 + i * 14;
      drawables.push({ y: ay, draw: () => this.drawAlly(ctx, ax, ay, i) });
    }

    drawables.push({ y: this.heroY, draw: () => this.drawHero(ctx) });

    for (const m of this.mobs) {
      if (!m.alive && m.dieTimer <= 0) continue;
      drawables.push({ y: m.y, draw: () => this.drawMob(ctx, m) });
    }

    drawables.sort((a, b) => a.y - b.y);
    for (const item of drawables) item.draw();

    this.drawArcs(ctx);
    this.drawProjectiles(ctx);
    this.drawParticles(ctx);
    this.drawPopups(ctx);
    this.drawTacticalBanner(ctx);

    ctx.restore();
  }

  private drawTelegraph(ctx: CanvasRenderingContext2D): void {
    if (!this.telegraph) return;
    const tz = this.telegraph;
    const prog = Math.max(0, Math.min(1, tz.elapsed / tz.duration));
    const nearJust = tz.duration - tz.elapsed <= 0.52;

    ctx.save();
    ctx.fillStyle = nearJust ? "rgba(255, 212, 102, 0.28)" : "rgba(239, 68, 68, 0.25)";
    ctx.fillRect(Math.round(tz.x), Math.round(tz.y), Math.round(tz.w), Math.round(tz.h));

    // 내부 차오르는 경고 게이지
    const fillW = Math.round(tz.w * prog);
    ctx.fillStyle = nearJust ? "rgba(255, 212, 102, 0.45)" : "rgba(239, 68, 68, 0.42)";
    ctx.fillRect(Math.round(tz.x), Math.round(tz.y), fillW, Math.round(tz.h));

    ctx.strokeStyle = nearJust ? "#ffd466" : "#f87171";
    ctx.lineWidth = 2;
    ctx.strokeRect(Math.round(tz.x), Math.round(tz.y), Math.round(tz.w), Math.round(tz.h));

    // 경고 텍스트
    ctx.font = "900 9px monospace";
    ctx.textAlign = "center";
    const lx = Math.round(tz.x + tz.w / 2);
    const ly = Math.round(tz.y - 4);
    ctx.fillStyle = "#080b12";
    ctx.fillText(nearJust ? "지금 대시!! (저스트 반격)" : tz.label, lx + 1, ly + 1);
    ctx.fillStyle = nearJust ? "#ffd466" : "#fecaca";
    ctx.fillText(nearJust ? "지금 대시!! (저스트 반격)" : tz.label, lx, ly);
    ctx.restore();
  }

  private drawTacticalBanner(ctx: CanvasRenderingContext2D): void {
    if (this.bannerLife <= 0 || !this.bannerText) return;
    ctx.save();
    ctx.globalAlpha = Math.min(1, this.bannerLife * 2);
    ctx.fillStyle = "rgba(8, 12, 20, 0.82)";
    ctx.fillRect(62, 50, W - 124, 18);
    ctx.strokeStyle = this.bannerColor;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(62, 50, W - 124, 18);
    ctx.font = "900 10px monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = this.bannerColor;
    ctx.fillText(this.bannerText, W / 2, 62);
    ctx.restore();
  }

  private drawBackground(ctx: CanvasRenderingContext2D): void {
    const folder = MONGOL_AREA_FOLDER[this.snap.areaId] ?? "area1-steppe";
    const layers = requestParallaxLayers(folder);
    const pal = AREA_PALETTE[this.snap.areaId] ?? AREA_PALETTE.meadow;

    // 나노바나나 5지역 심리스 맵(seamless.png) 또는 단일 백드롭(backdrop.png) 우선 렌더
    if (layers.seamless && !layers.sky) {
      const tileW = W * 2;
      const ox = -(Math.floor(this.scrollX * 0.45) % tileW);
      ctx.drawImage(layers.seamless, ox, 0, tileW, H);
      ctx.drawImage(layers.seamless, ox + tileW, 0, tileW, H);
      ctx.fillStyle = "rgba(8, 12, 20, 0.16)";
      ctx.fillRect(0, GROUND_TOP - 4, W, H - GROUND_TOP + 4);
      return;
    }
    if (layers.backdrop && !layers.sky) {
      ctx.drawImage(layers.backdrop, 0, 0, W, H);
      ctx.fillStyle = "rgba(8, 12, 20, 0.16)";
      ctx.fillRect(0, GROUND_TOP - 4, W, H - GROUND_TOP + 4);
      return;
    }

    if (layers.sky) {
      ctx.drawImage(layers.sky, 0, 0, W, GROUND_TOP + 6);
    } else {
      const grad = ctx.createLinearGradient(0, 0, 0, GROUND_TOP);
      grad.addColorStop(0, pal.skyTop);
      grad.addColorStop(1, pal.skyBot);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, GROUND_TOP + 4);

      ctx.fillStyle = "rgba(255, 240, 195, 0.75)";
      for (let i = 0; i < 16; i += 1) {
        const sx = (i * 53 + 17) % W;
        const sy = 10 + ((i * 29) % 58);
        ctx.fillRect(sx, sy, i % 3 === 0 ? 2 : 1, 1);
      }
      ctx.fillStyle = "rgba(255, 212, 102, 0.22)";
      ctx.fillRect(262, 22, 34, 34);
      ctx.fillStyle = pal.accent;
      ctx.fillRect(268, 28, 22, 22);
    }

    if (layers.mid) {
      const ox = -(Math.floor(this.scrollX * 0.28) % W);
      ctx.drawImage(layers.mid, ox, 44, W, GROUND_TOP - 40);
      ctx.drawImage(layers.mid, ox + W, 44, W, GROUND_TOP - 40);
    } else {
      const farOff = -(Math.floor(this.scrollX * 0.18) % 120);
      ctx.fillStyle = pal.mtnFar;
      for (let x = farOff - 120; x < W + 120; x += 120) {
        ctx.beginPath();
        ctx.moveTo(x, GROUND_TOP);
        ctx.lineTo(x + 48, 74);
        ctx.lineTo(x + 96, GROUND_TOP);
        ctx.closePath();
        ctx.fill();
      }
      const nearOff = -(Math.floor(this.scrollX * 0.36) % 160);
      ctx.fillStyle = pal.mtnNear;
      for (let x = nearOff - 160; x < W + 160; x += 160) {
        ctx.fillRect(x, 108, 160, 22);
        const gx = x + 42;
        ctx.fillStyle = "#dfd7c2";
        ctx.fillRect(gx, 104, 24, 14);
        ctx.fillStyle = "#9b3428";
        ctx.fillRect(gx - 2, 101, 28, 4);
        ctx.fillRect(gx + 5, 98, 14, 3);
        ctx.fillStyle = "#4d2f1a";
        ctx.fillRect(gx + 9, 110, 6, 8);
        ctx.fillStyle = "#d99b26";
        ctx.fillRect(gx + 32, 92, 2, 26);
        ctx.fillStyle = "#ef5350";
        ctx.fillRect(gx + 34, 93, 9, 5);
        ctx.fillStyle = pal.mtnNear;
      }
    }

    if (layers.ground) {
      const gox = -(Math.floor(this.scrollX) % W);
      ctx.drawImage(layers.ground, gox, GROUND_TOP - 2, W, H - GROUND_TOP + 4);
      ctx.drawImage(layers.ground, gox + W, GROUND_TOP - 2, W, H - GROUND_TOP + 4);
    } else {
      const ggrad = ctx.createLinearGradient(0, GROUND_TOP, 0, H);
      ggrad.addColorStop(0, pal.groundTop);
      ggrad.addColorStop(1, pal.groundBot);
      ctx.fillStyle = ggrad;
      ctx.fillRect(0, GROUND_TOP, W, H - GROUND_TOP);

      ctx.fillStyle = "rgba(255, 224, 125, 0.28)";
      ctx.fillRect(0, GROUND_TOP, W, 2);

      const tileOff = -(Math.floor(this.scrollX) % 48);
      ctx.fillStyle = "rgba(0, 0, 0, 0.18)";
      for (let x = tileOff - 48; x < W + 48; x += 48) {
        ctx.fillRect(x + 8, GROUND_TOP + 12, 10, 2);
        ctx.fillRect(x + 28, GROUND_TOP + 34, 12, 2);
        ctx.fillRect(x + 16, GROUND_TOP + 52, 8, 2);
      }
    }
  }

  private drawHero(ctx: CanvasRenderingContext2D): void {
    const x = Math.round(this.heroX);
    const y = Math.round(this.heroY);
    ctx.save();
    if (this.dashIFrame > 0) ctx.globalAlpha = 0.82;
    this.heroRenderer.render(
      ctx,
      this.heroX,
      this.heroY,
      this.heroFacing,
      this.snap.weaponKind,
      this.snap.awakeningTier,
    );
    if (this.staggerLeft > 0) {
      ctx.fillStyle = "#f87171";
      ctx.fillRect(x - 8, y - 48, 16, 3);
    }
    ctx.restore();
  }

  private drawAlly(ctx: CanvasRenderingContext2D, x: number, y: number, idx: number): void {
    const bob = Math.round(Math.sin(this.time * 10 + idx * 2) * 2);
    const allySheet = requestSpriteSheet("allies/hawk-archer");
    if (allySheet) {
      drawSpriteSheetFrame(ctx, allySheet, "idle", this.time + idx * 0.3, x, y + bob, 0.85, false);
      return;
    }

    ctx.save();
    ctx.translate(Math.round(x), Math.round(y + bob - 16));
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.fillRect(-5, 15, 10, 3);
    const wingY = Math.round(Math.sin(this.time * 14 + idx) * 3);
    ctx.fillStyle = idx % 2 === 0 ? "#ffd466" : "#4ce3d4";
    ctx.fillRect(-9, -4 + wingY, 7, 3);
    ctx.fillRect(2, -4 + wingY, 7, 3);
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(-4, -5, 8, 7);
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(2, -3, 2, 2);
    ctx.restore();
  }

  private drawMob(ctx: CanvasRenderingContext2D, m: MobEntity): void {
    const x = Math.round(m.x);
    const y = Math.round(m.y);
    const alpha = m.alive ? 1 : Math.max(0, m.dieTimer / 0.35);

    ctx.save();
    ctx.globalAlpha = alpha;

    const sw = m.kind === "boss" ? 36 : 16;
    ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
    ctx.fillRect(x - Math.round(sw / 2), y - 2, sw, 5);

    const mobSheet = requestSpriteSheet(`monsters/${m.kind}`);
    if (mobSheet) {
      drawSpriteSheetFrame(ctx, mobSheet, m.hitFlash > 0 ? "hit" : "walk", m.animT, x, y, m.scale, false);
      this.drawMobHp(ctx, m, x, y - Math.round(mobSheet.frameHeight * m.scale) - 4);
      ctx.restore();
      return;
    }

    const hop = m.kind === "boss" && this.groggyLeft > 0 ? 0 : Math.round(Math.abs(Math.sin(m.animT * 8)) * (m.kind === "boss" ? 3 : 2));
    ctx.translate(x, y - hop);
    const s = m.scale;
    ctx.scale(s, s);

    if (m.kind === "boss") {
      ctx.fillStyle = m.hitFlash > 0 ? "#ffffff" : this.groggyLeft > 0 ? "#164e63" : "#7f1d1d";
      ctx.fillRect(-16, -34, 32, 32);
      ctx.fillStyle = m.hitFlash > 0 ? "#fef08a" : this.groggyLeft > 0 ? "#0891b2" : "#dc2626";
      ctx.fillRect(-13, -31, 26, 24);
      ctx.fillStyle = "#ffd466";
      ctx.fillRect(-14, -40, 5, 7);
      ctx.fillRect(9, -40, 5, 7);
      ctx.fillRect(-5, -38, 10, 4);
      ctx.fillStyle = "#fef08a";
      ctx.fillRect(-9, -24, 4, 3);
      ctx.fillRect(1, -24, 4, 3);
    } else if (m.kind === "wolf") {
      ctx.fillStyle = "#111827";
      ctx.fillRect(-13, -19, 24, 16);
      ctx.fillStyle = m.hitFlash > 0 ? "#ffffff" : "#475569";
      ctx.fillRect(-10, -14, 20, 10);
      ctx.fillStyle = m.hitFlash > 0 ? "#fef08a" : "#94a3b8";
      ctx.fillRect(-12, -18, 9, 8);
      ctx.fillStyle = "#f87171";
      ctx.fillRect(-10, -15, 2, 2);
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(-8, -4, 3, 4);
      ctx.fillRect(5, -4, 3, 4);
    } else if (m.kind === "raider") {
      ctx.fillStyle = "#111827";
      ctx.fillRect(-8, -27, 16, 23);
      ctx.fillStyle = m.hitFlash > 0 ? "#ffffff" : "#57534e";
      ctx.fillRect(-7, -20, 14, 15);
      ctx.fillStyle = m.hitFlash > 0 ? "#fef08a" : "#a8a29e";
      ctx.fillRect(-6, -26, 12, 6);
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(-5, -24, 2, 2);
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(-13, -18, 6, 2);
    } else if (m.kind === "boar") {
      ctx.fillStyle = "#111827";
      ctx.fillRect(-12, -16, 24, 14);
      ctx.fillStyle = m.hitFlash > 0 ? "#ffffff" : "#78350f";
      ctx.fillRect(-11, -15, 22, 12);
      ctx.fillStyle = "#fef3c7";
      ctx.fillRect(-14, -10, 4, 3);
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(-9, -12, 2, 2);
    } else {
      ctx.fillStyle = "#111827";
      ctx.fillRect(-12, -25, 24, 22);
      ctx.fillStyle = m.hitFlash > 0 ? "#ffffff" : m.kind === "drake" ? "#991b1b" : "#3f6212";
      ctx.fillRect(-11, -24, 22, 20);
      ctx.fillStyle = "#facc15";
      ctx.fillRect(-7, -18, 3, 3);
      ctx.fillRect(1, -18, 3, 3);
    }

    ctx.restore();

    if (m.alive) {
      this.drawMobHp(ctx, m, x, y - (m.kind === "boss" ? 64 : 28));
      // 보스 브레이크(파훼) 게이지 또는 그로기 별 표시
      if (m.kind === "boss" && this.breakWindowLeft > 0) {
        const bw = 56;
        const bx = x - Math.round(bw / 2);
        const by = y - 73;
        ctx.fillStyle = "#090d16";
        ctx.fillRect(bx - 1, by - 1, bw + 2, 6);
        ctx.fillStyle = "#ffd466";
        ctx.fillRect(bx, by, Math.round(bw * (this.breakProgress / 100)), 4);
      } else if (m.kind === "boss" && this.groggyLeft > 0) {
        ctx.font = "900 9px monospace";
        ctx.textAlign = "center";
        ctx.fillStyle = "#4ce3d4";
        ctx.fillText(`BREAK ${this.groggyLeft.toFixed(1)}s`, x, y - 70);
      }
    }
  }

  private drawMobHp(ctx: CanvasRenderingContext2D, m: MobEntity, x: number, y: number): void {
    const bw = m.kind === "boss" ? 56 : 22;
    const ratio = m.kind === "boss"
      ? Math.max(0, Math.min(1, this.snap.hp / Math.max(1, this.snap.maxHp)))
      : Math.max(0, Math.min(1, m.hp / Math.max(1, m.maxHp)));
    ctx.fillStyle = "#090d16";
    ctx.fillRect(x - Math.round(bw / 2) - 1, y - 1, bw + 2, 5);
    ctx.fillStyle = m.kind === "boss" ? "#ef4444" : "#f59e0b";
    ctx.fillRect(x - Math.round(bw / 2), y, Math.round(bw * ratio), 3);
  }

  private drawArcs(ctx: CanvasRenderingContext2D): void {
    for (const a of this.arcs) {
      const t = a.life / a.maxLife;
      ctx.save();
      ctx.globalAlpha = Math.min(1, t * 1.4);
      if (a.kind === "slash") {
        ctx.strokeStyle = a.color;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(a.x, a.y, a.radius * (1.15 - t * 0.25), a.angle, a.angle + 1.85);
        ctx.stroke();
      } else if (a.kind === "thrust") {
        ctx.fillStyle = a.color;
        const dir = Math.cos(a.angle) >= 0 ? 1 : -1;
        ctx.fillRect(dir > 0 ? a.x : a.x - a.radius, a.y - 3, a.radius, 6);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(dir > 0 ? a.x + 8 : a.x - a.radius + 8, a.y - 1, a.radius - 16, 2);
      } else if (a.kind === "pillar") {
        const w = Math.round(a.radius * t);
        ctx.fillStyle = a.color;
        ctx.fillRect(Math.round(a.x - w / 2), 0, w, Math.round(a.y));
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(Math.round(a.x - w / 4), 0, Math.max(2, Math.round(w / 2)), Math.round(a.y));
      } else {
        ctx.strokeStyle = a.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(a.x, a.y, a.radius * (1.2 - t * 0.5), a.radius * 0.42 * (1.2 - t * 0.5), 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private drawProjectiles(ctx: CanvasRenderingContext2D): void {
    for (const p of this.projectiles) {
      ctx.save();
      ctx.translate(Math.round(p.x), Math.round(p.y));
      ctx.rotate(Math.atan2(p.vy, p.vx));
      ctx.fillStyle = p.color;
      ctx.fillRect(-7, -1, 14, 2);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(5, -2, 3, 4);
      ctx.restore();
    }
  }

  private drawParticles(ctx: CanvasRenderingContext2D): void {
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      ctx.restore();
    }
  }

  private drawPopups(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.textAlign = "center";
    for (const d of this.popups) {
      const alpha = Math.max(0, Math.min(1, d.life / (d.maxLife * 0.55)));
      ctx.globalAlpha = alpha;
      ctx.font = d.big ? "900 13px monospace" : "800 10px monospace";
      const x = Math.round(d.x);
      const y = Math.round(d.y);
      ctx.fillStyle = "#080b12";
      ctx.fillText(d.text, x + 1, y + 1);
      ctx.fillText(d.text, x - 1, y);
      ctx.fillStyle = d.color;
      ctx.fillText(d.text, x, y);
    }
    ctx.restore();
  }
}

export const PIXEL_ARENA_LOGICAL = { width: W, height: H } as const;
