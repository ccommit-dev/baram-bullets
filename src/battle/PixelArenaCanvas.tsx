/**
 * Canvas 2D Pixel Hunter 핵앤슬래시 아레나 React 래퍼 + 한 손 수동 컨트롤 HUD
 * - [대시/회피] 버튼 (Space 단축키, 보스 장판 예고 시 황금 펄스 강조)
 * - 실시간 전투 버프 배지 (질풍 반격 / 병기 전환 / BREAK ×2.0)
 * - 보스 실패 시 원인 진단 1줄 피드백 & 무한 무료 재도전 배너
 */
import { useEffect, useRef, useState } from "react";
import {
  PIXEL_ARENA_LOGICAL,
  PixelArenaEngine,
  type ArenaControlState,
  type ArenaSnapshot,
} from "./PixelArenaEngine";
import { WEAPON_KINDS, WEAPON_LABEL, type WeaponKind } from "../titans/weapons";
import { mongolIconUrl } from "../pixel/spriteManifest";

const WEAPON_ICON_REL: Record<WeaponKind, string> = {
  sword: "weapons/sword.png",
  bow: "weapons/bow.png",
  spear: "weapons/spear.png",
  staff: "weapons/staff.png",
};

export type BossFailTip = {
  reason: string;
  tip: string;
};

export type PixelArenaCanvasProps = {
  snapshot: ArenaSnapshot;
  areaName: string;
  awakeningName: string;
  bossReady: boolean;
  bossLeftSec: number;
  swapBuffLeftSec?: number;
  justCritLeftSec?: number;
  breakLeftSec?: number;
  bossFailTip?: BossFailTip | null;
  onDismissBossTip?: () => void;
  onTapField: (clientX: number, clientY: number) => void;
  onSelectWeapon: (kind: WeaponKind) => void;
  onToggleAuto: () => void;
  onToggleSpeed: () => void;
  onChallengeBoss: () => void;
  onPerfectDash?: () => void;
  onBossBreak?: () => void;
  onHeroStagger?: () => void;
};

export function PixelArenaCanvas({
  snapshot,
  areaName,
  awakeningName,
  bossReady,
  bossLeftSec,
  swapBuffLeftSec = 0,
  justCritLeftSec = 0,
  breakLeftSec = 0,
  bossFailTip = null,
  onDismissBossTip = () => {},
  onTapField,
  onSelectWeapon,
  onToggleAuto,
  onToggleSpeed,
  onChallengeBoss,
  onPerfectDash = () => {},
  onBossBreak = () => {},
  onHeroStagger = () => {},
}: PixelArenaCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<PixelArenaEngine | null>(null);
  const [ctrl, setCtrl] = useState<ArenaControlState>({
    dashCdLeft: 0,
    dashCdMax: 3.4,
    telegraphActive: false,
    breakWindowActive: false,
    breakProgress: 0,
    groggyLeft: 0,
    staggerLeft: 0,
  });

  if (!engineRef.current) {
    engineRef.current = new PixelArenaEngine(snapshot, {
      onPerfectDash,
      onBossBreak,
      onHeroStagger,
    });
  }

  useEffect(() => {
    engineRef.current?.setCallbacks({ onPerfectDash, onBossBreak, onHeroStagger });
  }, [onPerfectDash, onBossBreak, onHeroStagger]);

  useEffect(() => {
    engineRef.current?.sync(snapshot);
  }, [snapshot]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space" && !(e.target instanceof HTMLInputElement) && !(e.target instanceof HTMLTextAreaElement)) {
        e.preventDefault();
        engineRef.current?.triggerDash();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let last = performance.now();
    let uiSyncAcc = 0;
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      if (document.visibilityState !== "hidden") {
        engineRef.current?.update(dt);
        engineRef.current?.render(ctx);
        uiSyncAcc += dt;
        if (uiSyncAcc >= 0.1 && engineRef.current) {
          uiSyncAcc = 0;
          setCtrl(engineRef.current.getControlState());
        }
      }
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const wavePct = snapshot.boss
    ? Math.max(0, Math.min(100, (snapshot.hp / Math.max(1, snapshot.maxHp)) * 100))
    : Math.max(0, Math.min(100, ((snapshot.wave - 1) / Math.max(1, snapshot.mobsPerStage)) * 100));

  const dashReady = ctrl.dashCdLeft <= 0.05;

  return (
    <div
      className="pixel-arena-wrap"
      onPointerDown={(e) => {
        if ((e.target as HTMLElement).closest("button")) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / Math.max(1, rect.width);
        const ny = (e.clientY - rect.top) / Math.max(1, rect.height);
        engineRef.current?.triggerManualBurst(nx, ny);
        onTapField(e.clientX, e.clientY);
      }}
    >
      <canvas
        ref={canvasRef}
        className="pixel-arena-canvas"
        width={PIXEL_ARENA_LOGICAL.width}
        height={PIXEL_ARENA_LOGICAL.height}
      />

      {/* 상단 픽셀 HUD: 스테이지 · 웨이브/보스 게이지 · 계급 · 보스 도전 */}
      <div className="mph-hud-top">
        <div className="mph-stage-pill">
          <div className="mph-stage-row">
            <span className="mph-stage-num">STAGE {snapshot.stage}</span>
            <span className="mph-area-tag">{areaName}</span>
          </div>
          <div className="mph-wave-bar">
            <div
              className={`mph-wave-fill ${snapshot.boss ? "is-boss" : ""}`}
              style={{ width: `${wavePct}%` }}
            />
            <span className="mph-wave-label">
              {snapshot.boss
                ? `BOSS ${Math.max(0, Math.ceil(bossLeftSec))}s`
                : bossReady
                  ? "보스 출현 준비!"
                  : `WAVE ${snapshot.wave}/${snapshot.mobsPerStage}`}
            </span>
          </div>
        </div>

        <div className="mph-hud-right">
          <span className="mph-rank-badge">{awakeningName}</span>
          {(bossReady || snapshot.boss) && (
            <button
              type="button"
              className={`mph-boss-btn ${snapshot.boss ? "is-fighting" : ""}`}
              onClick={(e) => {
                e.stopPropagation();
                if (!snapshot.boss) onChallengeBoss();
              }}
            >
              {snapshot.boss ? "보스 전투중" : "BOSS 도전"}
            </button>
          )}
        </div>
      </div>

      {/* 실시간 손컨 버프 칩 */}
      {(justCritLeftSec > 0 || swapBuffLeftSec > 0 || breakLeftSec > 0) && (
        <div className="mph-tactical-buffs">
          {justCritLeftSec > 0 && <span className="mph-chip is-just">질풍 반격 치명100% ({justCritLeftSec.toFixed(1)}s)</span>}
          {swapBuffLeftSec > 0 && <span className="mph-chip is-swap">병기 전환 공+25% ({swapBuffLeftSec.toFixed(1)}s)</span>}
          {breakLeftSec > 0 && <span className="mph-chip is-break">BREAK 피해×2 ({breakLeftSec.toFixed(1)}s)</span>}
        </div>
      )}

      {/* 보스 실패 시 원인 진단 1줄 피드백 (재화 소모 0 무한 재도전) */}
      {bossFailTip && !snapshot.boss && (
        <div className="mph-fail-tip" role="status">
          <div className="mph-fail-copy">
            <strong>{bossFailTip.reason}</strong>
            <small>{bossFailTip.tip}</small>
          </div>
          <div className="mph-fail-actions">
            {bossReady && (
              <button
                type="button"
                className="mph-fail-retry"
                onClick={(e) => {
                  e.stopPropagation();
                  onDismissBossTip();
                  onChallengeBoss();
                }}
              >
                재도전
              </button>
            )}
            <button
              type="button"
              className="mph-fail-close"
              onClick={(e) => {
                e.stopPropagation();
                onDismissBossTip();
              }}
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* 하단 빠른 조작 바: 4무기 즉시 스위칭 + [대시/회피] + AUTO + 배속 */}
      <div className="mph-hud-bottom">
        <div className="mph-weapon-switch" role="group" aria-label="무기 스위칭">
          {WEAPON_KINDS.map((kind) => (
            <button
              key={kind}
              type="button"
              className={`mph-weapon-btn ${snapshot.weaponKind === kind ? "active" : ""}`}
              title={WEAPON_LABEL[kind]}
              onClick={(e) => {
                e.stopPropagation();
                onSelectWeapon(kind);
              }}
            >
              <img className="mph-btn-icon" src={mongolIconUrl(WEAPON_ICON_REL[kind])} alt="" aria-hidden="true" />
              <span>{WEAPON_LABEL[kind]}</span>
            </button>
          ))}
        </div>

        <div className="mph-auto-group">
          <button
            type="button"
            className={`mph-dash-btn ${dashReady ? "ready" : ""} ${ctrl.telegraphActive && dashReady ? "urgent" : ""}`}
            disabled={!dashReady}
            title="대시 회피 (단축키 Space) — 장판 직전 회피 시 질풍 반격 발동!"
            onClick={(e) => {
              e.stopPropagation();
              engineRef.current?.triggerDash();
            }}
          >
            {dashReady ? (ctrl.telegraphActive ? "회피!" : "대시") : `${ctrl.dashCdLeft.toFixed(1)}s`}
          </button>
          <button
            type="button"
            className={`mph-toggle-btn ${snapshot.autoMode ? "on" : ""}`}
            onClick={(e) => {
              e.stopPropagation();
              onToggleAuto();
            }}
          >
            AUTO
          </button>
          <button
            type="button"
            className={`mph-toggle-btn ${snapshot.battleSpeed > 1 ? "on" : ""}`}
            onClick={(e) => {
              e.stopPropagation();
              onToggleSpeed();
            }}
          >
            ×{snapshot.battleSpeed}
          </button>
        </div>
      </div>
    </div>
  );
}
