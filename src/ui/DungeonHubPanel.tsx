/**
 * Phase 4: Pixel Hunter Idle 4대 던전 통합 허브
 * - 초원 보물 마차 (골드 대량)
 * - 초원 수비전 (강화석 · 은화 — 기존 dodge 모드 연동 + 즉시 소탕)
 * - 칸의 시련 (각성 깃털 · 보석 — 천사 날개 각성 재화)
 * - 끝없는 천탑 (보석 · 강화석 · 깃털 — 기존 tower 모드 연동 + 즉시 소탕)
 */
import {
  DAILY_DUNGEON_KEYS,
  DUNGEON_DEFS,
  dungeonRewardFor,
  type DungeonId,
  type KhanGrowthSave,
} from "../progression/khanGrowth";
import { formatGold } from "../titans/model";

export type DungeonHubPanelProps = {
  growth: KhanGrowthSave;
  bestStage: number;
  onChallengeDungeon: (id: DungeonId) => void;
  onSweepDungeon: (id: DungeonId) => void;
};

function rewardSummary(r: ReturnType<typeof dungeonRewardFor>): string {
  const parts: string[] = [];
  if (r.gold > 0) parts.push(`골드 +${formatGold(r.gold)}`);
  if (r.silver > 0) parts.push(`은화 +${formatGold(r.silver)}`);
  if (r.stones > 0) parts.push(`강화석 +${r.stones}`);
  if (r.feathers > 0) parts.push(`각성 깃털 +${r.feathers}`);
  if (r.gems > 0) parts.push(`보석 +${r.gems}`);
  return parts.join(" · ");
}

export function DungeonHubPanel({
  growth,
  bestStage,
  onChallengeDungeon,
  onSweepDungeon,
}: DungeonHubPanelProps) {
  return (
    <div className="khan-dungeon-list">
      <div className="khan-trait-head">
        <span>4대 던전 (매일 0시 열쇠 {DAILY_DUNGEON_KEYS}장 자동 충전)</span>
        <span>보유 각성 깃털: <strong>🪶 {growth.feathers}</strong></span>
      </div>

      {DUNGEON_DEFS.map((d) => {
        const locked = bestStage < d.unlockStage;
        const keys = growth.dungeonKeys[d.id] ?? 0;
        const tier = growth.dungeonBest[d.id] ?? 1;
        const reward = dungeonRewardFor(d.id, tier, bestStage);
        return (
          <div
            key={d.id}
            className={`khan-dungeon-card ${locked ? "is-locked" : ""}`}
            style={{ borderLeftColor: d.accent }}
          >
            <div className="khan-dungeon-info">
              <div className="khan-dungeon-title">
                <strong>{d.name}</strong>
                <span className="khan-dungeon-tier">Lv.{tier}</span>
                <span className="khan-dungeon-keys">열쇠 {keys}/{DAILY_DUNGEON_KEYS}</span>
              </div>
              <small>{d.subtitle}</small>
              <em className="khan-dungeon-reward">
                {locked ? `STAGE ${d.unlockStage} 도달 시 해금` : `예상 보상: ${rewardSummary(reward)}`}
              </em>
            </div>

            <div className="khan-dungeon-actions">
              <button
                type="button"
                className="khan-up-btn"
                disabled={locked || keys <= 0}
                onClick={() => onChallengeDungeon(d.id)}
              >
                <span>{d.actionMode === "instant" ? "도전 돌파" : "직접 입장"}</span>
                <span>열쇠 1</span>
              </button>
              <button
                type="button"
                className="khan-sweep-btn"
                disabled={locked || keys <= 0}
                onClick={() => onSweepDungeon(d.id)}
              >
                즉시 소탕
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
