/**
 * 장비 합성 줄 — [파츠] [여분] [여분] = [한 등급 위] (equipment/gearSets mergeGear).
 * 2026-12-21 사용자: "합성 업그레이드 복잡한거 대장간으로 통일" — 장비창 가방 위 '합성' 단추에 있던 화면을 떼어 대장간으로 옮겼다.
 */
import { useEffect, useState } from "react";
import type { GearTier as Tier } from "./allyRoster";
import { TIER_LABEL } from "./summonLevel";
import "./equipWindow.css";

export type GearMergeRow = { key: string; icon: string; tier?: Tier; copies?: number; mergeable?: boolean; nextTier?: Tier | null; nextIcon?: string; need?: number };

/**
 * 대장간 허브(ui/Smithy) 합성 탭이 쓴다 — 장비창 · 대장간 화면에 따로 있던 합성을 여기 하나로(2026-12-21).
 * QA 테스트: 부위별 보유 수 · 합성 뒤 등급 · 수치 미리보기 · 모자랄 때 어디서 얻는지가 없었다 → 줄마다 "보유 n/3" · 지금 → 합성 뒤 효과 · 여분 사기
 */
export function GearMergePanel({ rows: items, info, mergeNeed = 2, tierLabel = (t) => TIER_LABEL[t], onMerge, onShop }: {
  /** 세트 파츠 줄(copies 가 있는 것만 합성 재료 · 한정은 copies 없음) */
  rows: GearMergeRow[];
  /** 파츠 이름 · 지금 효과 · 합성 뒤 효과(끝 등급이면 없음) */
  info: (key: string) => { name: string; nowText: string; nextText?: string };
  /** 한 등급 올리는 데 드는 여분 수(원본 하나 + 여분 mergeNeed 개) */
  mergeNeed?: number;
  /** 등급 이름 — 장비는 gearSets gearTierLabel(R ~ UUR) */
  tierLabel?: (t: Tier) => string;
  /** 아이템 key, 없으면 모두 합성 */
  onMerge: (key?: string) => void;
  /** 여분을 사러 — 상점 세트 파츠 칸 */
  onShop: () => void;
}) {
  const [merged, setMerged] = useState<{ icon: string; tier: Tier; seq: number } | null>(null);
  useEffect(() => { if (!merged) return; const t = window.setTimeout(() => setMerged(null), 1700); return () => window.clearTimeout(t); }, [merged]);
  const showMerged = (it: GearMergeRow | undefined) => { if (it?.mergeable && it.nextTier) setMerged({ icon: it.nextIcon ?? it.icon, tier: it.nextTier, seq: Date.now() }); };
  // 합성할 수 있는 것 먼저, 그다음 여분 많은 순 · 끝 등급은 맨 뒤
  const rows = items.filter((b) => b.copies !== undefined)
    .map((b, i) => ({ b, i }))
    .sort((x, y) => Number(!!y.b.mergeable) - Number(!!x.b.mergeable) || Number(!!y.b.nextTier) - Number(!!x.b.nextTier) || (y.b.copies ?? 0) - (x.b.copies ?? 0) || x.i - y.i)
    .map((x) => x.b);
  const anyMergeable = rows.some((b) => b.mergeable);
  return (
    <div className="equip-merge" role="group" aria-label="합성 — 같은 파츠를 모아 합치면 한 등급 위">
      {merged && <button key={merged.seq} type="button" className="merge-reveal" data-tier={merged.tier} onClick={() => setMerged(null)} aria-label="합성 결과 닫기"><i aria-hidden="true" /><img src={merged.icon} alt="" /><b>합성 성공!</b><small>{tierLabel(merged.tier)}</small></button>}
      <div className="equip-merge-head"><span>같은 장비 조합 → 등급(티어) UP · 강화/룬 유지</span>
        <button type="button" className="equip-merge-all" disabled={!anyMergeable} onClick={() => { showMerged(rows.find((r) => r.mergeable)); onMerge(); }}>모두 합성</button></div>
      {/* 빈 화면(2026-12-30 슬롭 피드백 "합성 패널 60%가 비어 있다") — 한 줄 안내만 있던 자리에 합성 규칙 예시 줄과 상인 가는 단추를 둔다 */}
      {rows.length === 0 && (
        <div className="equip-merge-empty">
          <div className="equip-merge-row is-demo" aria-hidden="true">
            <div className="equip-merge-tiles">
              {Array.from({ length: mergeNeed + 1 }, (_, k) => <span key={k} className="equip-merge-tile missing" data-tier="N"><small>{k === mergeNeed ? `0/${mergeNeed + 1}` : tierLabel("N")}</small></span>)}
              <i>=</i>
              <span className="equip-merge-tile result" data-tier="R"><small>{tierLabel("R")}</small></span>
            </div>
          </div>
          <p className="equip-empty">같은 세트 파츠 {mergeNeed + 1}개를 모으면 한 등급 위 파츠 하나가 됩니다. 강화 단계는 그대로 남습니다.</p>
          <button type="button" className="equip-merge-shop is-empty-go" onClick={onShop}>세트 파츠 구하러 가기<small>캠프 상인 ›</small></button>
        </div>
      )}
      {rows.map((it) => {
        const total = (it.need ?? mergeNeed) + 1, have = Math.min(total, (it.copies ?? 0) + 1), d = info(it.key);
        return (
          <div key={it.key} className={`equip-merge-row ${it.mergeable ? "ready" : ""} ${it.nextTier ? "" : "is-max"}`} data-merge={it.key}>
            <div className="equip-merge-tiles">
              {Array.from({ length: total }, (_, k) => <span key={k} className={`equip-merge-tile ${k < have ? "" : "missing"}`} data-tier={it.tier}><img src={it.icon} alt="" />{k === total - 1 && <small>{have}/{total}</small>}</span>)}
              <i aria-hidden="true">=</i>
              {it.nextTier ? <span className="equip-merge-tile result" data-tier={it.nextTier}><img src={it.nextIcon ?? it.icon} alt="" /><small>{tierLabel(it.nextTier)}</small></span> : <span className="equip-merge-tile result max"><small>최고</small></span>}
            </div>
            <div className="equip-merge-text">
              <b>{d.name} <em>보유 {have}/{total}</em></b>
              <small>{it.tier ? `${tierLabel(it.tier)} ` : ""}{d.nowText}</small>
              {it.nextTier && d.nextText && <small className="equip-merge-next">합성 뒤 {tierLabel(it.nextTier)} {d.nextText}</small>}
            </div>
            {it.mergeable ? <button type="button" className="equip-merge-go" onClick={() => { showMerged(it); onMerge(it.key); }}>합성</button>
              : it.nextTier ? <button type="button" className="equip-merge-shop" onClick={onShop}>여분 {total - have}개 더<small>캠프 상인 ›</small></button>
              : null}
          </div>
        );
      })}
    </div>
  );
}
