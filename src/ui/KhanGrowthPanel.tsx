/**
 * Phase 3 & 4 UI: 칸의 성장 패널
 * - 스탯 연타 강화 (×1/×10/×100/MAX + 꾹 눌러 연속 강화)
 * - 3갈래 특성 트리 + 무료 프리셋 3종(파밍/보스극딜/생존카이팅)
 * - 천사 각성 6단계 (골드 + 각성 깃털)
 * - 4대 던전 통합 허브 (일일 열쇠 3장 + 즉시 소탕)
 */
import { useEffect, useRef, useState } from "react";
import {
  AWAKENING_TIERS,
  awakeningDef,
  KHAN_STATS,
  KHAN_TRAITS,
  planStatPurchase,
  spentTraitPoints,
  totalTraitPoints,
  type DungeonId,
  type KhanBuyMode,
  type KhanGrowthSave,
  type KhanStatId,
  type KhanTraitId,
} from "../progression/khanGrowth";
import { WEAPON_LABEL } from "../titans/weapons";
import { formatGold } from "../titans/model";
import { DungeonHubPanel } from "./DungeonHubPanel";
import { mongolIconUrl } from "../pixel/spriteManifest";
import { assetUrl } from "../asset";

/** 깃털 글자(🪶) 대신 도트 깃털 — ui/pixelIcons.css (2026-12-18) */
const Feather = () => <i className="khan-feather" aria-label="깃털" />;

const STAT_ICON_REL: Record<KhanStatId, string> = {
  atk: "weapons/sword.png",
  critChance: "skills/slash.png",
  critDmg: "skills/lightning.png",
  atkSpeed: "skills/arrow-rain.png",
  bossDmg: "gear/helmet.png",
  goldGain: "currencies/gold.png",
};

type SubTab = "stats" | "traits" | "awaken" | "dungeons";

export type KhanGrowthPanelProps = {
  growth: KhanGrowthSave;
  gold: number;
  bestStage: number;
  onUpgradeStat: (id: KhanStatId, mode: KhanBuyMode) => void;
  onUpgradeTrait: (id: KhanTraitId) => void;
  onResetTraits: () => void;
  onApplyPreset?: (index: number) => void;
  onSavePreset?: (index: number) => void;
  onAwaken: () => void;
  onChallengeDungeon?: (id: DungeonId) => void;
  onSweepDungeon?: (id: DungeonId) => void;
  /** 오른쪽 위 닫기(2026-12-18 사용자: "우측 상단 x 버튼 추가") */
  onClose?: () => void;
};

const BUY_MODES: Array<{ mode: KhanBuyMode; label: string }> = [
  { mode: 1, label: "×1" },
  { mode: 10, label: "×10" },
  { mode: 100, label: "×100" },
  { mode: "max", label: "MAX" },
];

export function KhanGrowthPanel({
  growth,
  gold,
  bestStage,
  onUpgradeStat,
  onUpgradeTrait,
  onResetTraits,
  onApplyPreset = () => {},
  onSavePreset = () => {},
  onAwaken,
  onChallengeDungeon = () => {},
  onSweepDungeon = () => {},
  onClose,
}: KhanGrowthPanelProps) {
  const [sub, setSub] = useState<SubTab>("stats");
  const [buyMode, setBuyMode] = useState<KhanBuyMode>(1);
  const holdTimerRef = useRef<number | null>(null);
  const upgradeFnRef = useRef(onUpgradeStat);
  upgradeFnRef.current = onUpgradeStat;

  const stopHold = () => {
    if (holdTimerRef.current !== null) {
      window.clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  useEffect(() => stopHold, []);

  const startHold = (id: KhanStatId) => {
    stopHold();
    upgradeFnRef.current(id, buyMode);
    holdTimerRef.current = window.setInterval(() => {
      upgradeFnRef.current(id, buyMode);
    }, 110);
  };

  const totalPts = totalTraitPoints(bestStage, growth.awakening);
  const availPts = Math.max(0, totalPts - spentTraitPoints(growth.traits));
  const curAw = awakeningDef(growth.awakening);
  const nextAw = AWAKENING_TIERS[growth.awakening + 1] ?? null;
  const totalKeys =
    (growth.dungeonKeys.caravan ?? 0) +
    (growth.dungeonKeys.defense ?? 0) +
    (growth.dungeonKeys.trial ?? 0) +
    (growth.dungeonKeys.tower ?? 0);

  return (
    <div className="khan-growth-panel">
      {onClose && <button type="button" className="khan-close" aria-label="닫기" onClick={onClose}>×</button>}
      <div className="khan-subtabs four" role="tablist">
        <button type="button" className={sub === "stats" ? "on" : ""} onClick={() => setSub("stats")}>
          스탯 강화
        </button>
        <button type="button" className={sub === "traits" ? "on" : ""} onClick={() => setSub("traits")}>
          특성 ({availPts})
        </button>
        <button type="button" className={sub === "awaken" ? "on" : ""} onClick={() => setSub("awaken")}>
          각성 Lv.{growth.awakening}
        </button>
        <button type="button" className={sub === "dungeons" ? "on" : ""} onClick={() => setSub("dungeons")}>
          던전 ({totalKeys})
        </button>
      </div>

      {sub === "stats" && (
        <>
          <div className="khan-mult-bar">
            <span>꾹 누르면 연속 강화 · <Feather /> 깃털 {growth.feathers}</span>
            <div className="khan-mult-btns">
              {BUY_MODES.map((m) => (
                <button
                  key={String(m.mode)}
                  type="button"
                  className={buyMode === m.mode ? "on" : ""}
                  onClick={() => setBuyMode(m.mode)}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="khan-stat-list">
            {KHAN_STATS.map((def) => {
              const lv = growth.stats[def.id] ?? 0;
              const plan = planStatPurchase(def, lv, gold, buyMode);
              const maxed = lv >= def.maxLevel;
              const canBuy = !maxed && plan.count > 0 && gold >= plan.totalCost;
              return (
                <div key={def.id} className="khan-stat-row">
                  <span className="khan-stat-icon" aria-hidden="true">
                    <img src={mongolIconUrl(STAT_ICON_REL[def.id])} alt="" />
                  </span>
                  <div className="khan-stat-info">
                    <strong>{def.name} Lv.{lv}</strong>
                    <small>현재 {def.formatValue(lv)} → 다음 {def.formatValue(lv + Math.max(1, plan.count))}</small>
                  </div>
                  <button
                    type="button"
                    className="khan-up-btn"
                    disabled={!canBuy}
                    onPointerDown={() => { if (canBuy) startHold(def.id); }}
                    onPointerUp={stopHold}
                    onPointerLeave={stopHold}
                    onPointerCancel={stopHold}
                  >
                    <span>{maxed ? "MAX" : `+${Math.max(1, plan.count)}`}</span>
                    <span>{maxed ? "완료" : `${formatGold(plan.totalCost)}G`}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </>
      )}

      {sub === "traits" && (
        <>
          {/* 무료 3종 빌드 프리셋: 파밍덱 / 보스극딜덱 / 수동카이팅덱 */}
          <div className="khan-preset-bar">
            {growth.presets.map((p, idx) => (
              <div key={p.id} className={`khan-preset-chip ${growth.activePreset === idx ? "active" : ""}`}>
                <button type="button" className="khan-preset-apply" onClick={() => onApplyPreset(idx)}>
                  <strong>{p.name}</strong>
                  <small>{WEAPON_LABEL[p.weaponKind]} · {p.desc}</small>
                </button>
                <button type="button" className="khan-preset-save" title="현재 무기+특성을 이 프리셋에 저장" onClick={() => onSavePreset(idx)}>
                  저장
                </button>
              </div>
            ))}
          </div>

          <div className="khan-trait-head">
            <span>보유 특성 포인트: <strong>{availPts}</strong> / {totalPts}</span>
            <button type="button" className="khan-trait-reset" onClick={onResetTraits}>무료 초기화</button>
          </div>
          <div className="khan-trait-grid">
            {KHAN_TRAITS.map((t) => {
              const lv = growth.traits[t.id] ?? 0;
              const maxed = lv >= t.maxLevel;
              return (
                <div key={t.id} className={`khan-trait-card branch-${t.branch}`}>
                  <img className="khan-trait-icon" src={assetUrl(`ui/khan/trait-${t.id}.png`)} alt="" aria-hidden="true" />
                  <div className="khan-stat-info">
                    <strong>[{t.branchLabel}] {t.name} ({lv}/{t.maxLevel})</strong>
                    <small>{t.desc}</small>
                  </div>
                  <button
                    type="button"
                    className="khan-up-btn"
                    disabled={maxed || availPts <= 0}
                    onClick={() => onUpgradeTrait(t.id)}
                  >
                    <span>{maxed ? "MAX" : "+1"}</span>
                    <span>{maxed ? "완료" : "1 PT"}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </>
      )}

      {sub === "awaken" && (
        <div className="khan-awake-card">
          <div className="khan-stat-info">
            <strong>현재 계급: {curAw.name} · 보유 <Feather /> {growth.feathers}</strong>
            <small>외형: {curAw.wingLabel} · 공격력 +{Math.round(curAw.atkBonus * 100)}% · 골드 +{Math.round(curAw.goldBonus * 100)}%</small>
          </div>

          <div className="khan-awake-tiers">
            {AWAKENING_TIERS.map((tier) => (
              <div
                key={tier.tier}
                className={`khan-awake-tier ${tier.tier <= growth.awakening ? "unlocked" : ""} ${tier.tier === growth.awakening ? "current" : ""}`}
              >
                <img className="khan-awake-icon" src={assetUrl(`ui/khan/awake-${tier.tier}.png`)} alt="" aria-hidden="true" />
                <strong>Lv.{tier.tier} {tier.name}</strong>
                <div>{tier.wingLabel}</div>
                <small>STAGE {tier.reqStage}+ · <Feather /> {tier.featherCost} · 공+{Math.round(tier.atkBonus * 100)}%</small>
              </div>
            ))}
          </div>

          {nextAw ? (
            <button
              type="button"
              className="khan-up-btn"
              style={{ width: "100%" }}
              disabled={bestStage < nextAw.reqStage || gold < nextAw.goldCost || growth.feathers < nextAw.featherCost}
              onClick={onAwaken}
            >
              <span>{nextAw.name} 각성 ({nextAw.wingLabel})</span>
              <span>
                {bestStage < nextAw.reqStage
                  ? `STAGE ${nextAw.reqStage} 도달 필요 (현재 ${bestStage})`
                  : growth.feathers < nextAw.featherCost
                    ? `각성 깃털 부족 ${growth.feathers}/${nextAw.featherCost} (칸의 시련, 5단위 보스에서 획득)`
                    : <>{formatGold(nextAw.goldCost)}G + <Feather /> {nextAw.featherCost}</>}
              </span>
            </button>
          ) : (
            <div className="khan-trait-head">최고 계급 [천상의 칸 · 세라핌] 달성 완료!</div>
          )}
        </div>
      )}

      {sub === "dungeons" && (
        <DungeonHubPanel
          growth={growth}
          bestStage={bestStage}
          onChallengeDungeon={onChallengeDungeon}
          onSweepDungeon={onSweepDungeon}
        />
      )}
    </div>
  );
}
