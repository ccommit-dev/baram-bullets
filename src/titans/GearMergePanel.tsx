/**
 * 장비 합성 줄 — [파츠] + [여분] + [여분] = [한 등급 위] (equipment/gearSets mergeGear).
 * 2026-12-21 사용자: "합성 업그레이드 복잡한거 대장간으로 통일" — 장비창 가방 위 '합성' 단추에 있던 화면을 떼어 대장간 합성 탭으로 옮겼다.
 */
import { useEffect, useState } from "react";
import type { GearTier as Tier } from "./allyRoster";
import { TIER_LABEL } from "./summonLevel";
import "./equipWindow.css";

export type GearMergeRow = { key: string; icon: string; tier?: Tier; copies?: number; mergeable?: boolean; nextTier?: Tier | null; nextIcon?: string };

export function GearMergePanel({ rows, mergeNeed, onMerge }: { rows: GearMergeRow[]; mergeNeed: number; onMerge: (key?: string) => void }) {
  // 합성 성공 — 결과 파츠를 빛살 앞에 크게(1.7초). 눌러서 바로 닫는다
  const [merged, setMerged] = useState<{ icon: string; tier: Tier; seq: number } | null>(null);
  useEffect(() => { if (!merged) return; const t = window.setTimeout(() => setMerged(null), 1700); return () => window.clearTimeout(t); }, [merged]);
  const showMerged = (it: GearMergeRow | undefined) => { if (it?.mergeable && it.nextTier) setMerged({ icon: it.nextIcon ?? it.icon, tier: it.nextTier, seq: Date.now() }); };
  const anyMergeable = rows.some((r) => r.mergeable);
  return (
    <div className="equip-merge" role="group" aria-label="합성 — 같은 파츠 3개를 합치면 한 등급 위">
      {merged && <button key={merged.seq} type="button" className="merge-reveal" data-tier={merged.tier} onClick={() => setMerged(null)} aria-label="합성 결과 닫기"><i aria-hidden="true" /><img src={merged.icon} alt="" /><b>합성 성공!</b><small>{TIER_LABEL[merged.tier]}</small></button>}
      <div className="equip-merge-head"><span>같은 파츠 <b>3개</b>를 합치면 한 등급 올라요. 강화와 룬은 그대로예요.</span>
        <button type="button" className="equip-merge-all" disabled={!anyMergeable} onClick={() => { showMerged(rows.find((r) => r.mergeable)); onMerge(); }}>모두 합성</button></div>
      {rows.length === 0 && <p className="equip-empty">여분 파츠가 없어요. 상점에서 가진 파츠를 다시 사면 여분이 돼요</p>}
      {rows.map((it) => {
        const have = it.copies ?? 0;
        return (
          <div key={it.key} className={`equip-merge-row ${it.mergeable ? "ready" : ""}`} data-merge={it.key}>
            <span className="equip-merge-tile" data-tier={it.tier}><img src={it.icon} alt="" /></span><i aria-hidden="true">+</i>
            {Array.from({ length: mergeNeed }, (_, k) => <span key={k} className={`equip-merge-tile ${k < have ? "" : "missing"}`} data-tier={it.tier}><img src={it.icon} alt="" />{k === mergeNeed - 1 && <small>{have}/{mergeNeed}</small>}</span>)}
            <i aria-hidden="true">=</i>
            {it.nextTier ? <span className="equip-merge-tile result" data-tier={it.nextTier}><img src={it.nextIcon ?? it.icon} alt="" /><small>{TIER_LABEL[it.nextTier]}</small></span> : <span className="equip-merge-tile result max"><small>최고</small></span>}
            <button type="button" className="equip-merge-go" disabled={!it.mergeable} onClick={() => { showMerged(it); onMerge(it.key); }}>합성</button>
          </div>
        );
      })}
    </div>
  );
}
