/**
 * 대장간 허브 (2026-12-21, QA 테스트 "장비·대장간 UI를 대장간 단일 허브로") — 장비 일이 장비 탭 · 캠프 두 곳 · 마이페이지 · 대장간 화면에 흩어져 있었다.
 * 장비 탭은 끼고 빼기 · 세트 · 전투력만 보고, 올리는 일은 모두 여기로 모은다.
 *   강화 = 무기 숙련 · 견갑 숙련 · 부위 숙련 · 낀 세트 파츠 강화(룬) · 일괄 · 자동
 *   합성 = 같은 파츠 셋 → 한 등급 위
 *   작업장 = 대장간 화면(ForgeGame)의 무기 단계 · 부위 +N · 보호구 · 조합소. STAGE 14 전에는 무엇을 하는 곳인지 보여 주고 여는 단추만 잠근다
 * 화면 틀(탭 · 재화 줄 · 출처 말풍선)만 여기 있고, 실제 단추와 저장은 TitansGame 이 넘긴 노드와 함수가 한다.
 */
import { useState, type ReactNode } from "react";
import "./smithy.css";

export type SmithyTab = "enhance" | "merge" | "work";
export type ForgeWorkView = "forge" | "gear" | "armor" | "exchange";
export type SmithyMaterial = { key: string; name: string; amount: string; icon: ReactNode; gets: string; uses: string; go: { label: string; run: () => void }[] };
export type SmithyWork = { view: ForgeWorkView; name: string; desc: string; level?: string; icon: ReactNode };

const TABS: { id: SmithyTab; label: string; sub: string }[] = [
  { id: "enhance", label: "강화", sub: "레벨 UP" },
  { id: "merge", label: "합성", sub: "티어 UP" },
  { id: "work", label: "작업장", sub: "승급·교환" },
];
const TAB_SUMMARY: Record<SmithyTab, { badge: string; text: string }> = {
  enhance: { badge: "레벨 UP", text: "골드·강화석으로 장비 레벨과 능력치를 올립니다" },
  merge: { badge: "티어 UP", text: "같은 장비 조합으로 등급(R→UUR)을 올립니다 · 강화 유지" },
  work: { badge: "작업장", text: "무기 승급 · 방어구 강화 · 재료 교환" },
};

export function Smithy(props: {
  tab: SmithyTab;
  onTab: (tab: SmithyTab) => void;
  materials: SmithyMaterial[];
  enhance: ReactNode;
  merge: ReactNode;
  /** 합성할 수 있는 파츠가 있으면 탭에 점 */
  mergeReady: boolean;
  work: SmithyWork[];
  /** 작업장이 잠겼으면 열리는 조건(예: "STAGE 14에 열려요"), 열렸으면 null */
  workLock: string | null;
  onWork: (view: ForgeWorkView) => void;
}) {
  const [info, setInfo] = useState<string | null>(null);
  const mat = props.materials.find((m) => m.key === info) ?? null;
  return (
    <section className="smithy" aria-label="대장간">
      <div className="smithy-wallet" role="group" aria-label="가진 재료 · 눌러서 얻는 곳">
        {props.materials.map((m) => (
          <button key={m.key} type="button" className={`smithy-mat ${info === m.key ? "on" : ""}`} data-mat={m.key} aria-expanded={info === m.key} onClick={() => setInfo((v) => (v === m.key ? null : m.key))}>
            {m.icon}<b>{m.amount}</b><small>{m.name}</small>
          </button>
        ))}
      </div>
      {mat && (
        <div className="smithy-mat-info" role="note" data-mat-info={mat.key}>
          <p><b>{mat.name}</b> {mat.amount}개 보유</p>
          <p><em>얻는 곳</em> {mat.gets}</p>
          <p><em>쓰는 곳</em> {mat.uses}</p>
          {mat.go.length > 0 && <div className="smithy-mat-go">{mat.go.map((g) => <button key={g.label} type="button" onClick={() => { setInfo(null); g.run(); }}>{g.label} ›</button>)}</div>}
        </div>
      )}
      <nav className="smithy-tabs" role="tablist" aria-label="대장간 메뉴">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={props.tab === t.id} className={`smithy-tab-${t.id} ${props.tab === t.id ? "on" : ""}`} onClick={() => props.onTab(t.id)}>
            <span>{t.label}</span>
            <small className="smithy-tab-sub">{t.sub}</small>
            {t.id === "merge" && props.mergeReady && <i className="tab-dot" aria-label="합성할 수 있는 파츠" data-dot="합성" />}
            {t.id === "work" && props.workLock && <small className="smithy-lock">잠김</small>}
          </button>
        ))}
      </nav>
      <div className="smithy-summary-bar" data-tab={props.tab}>
        <b>{TAB_SUMMARY[props.tab].badge}</b>
        <span>{TAB_SUMMARY[props.tab].text}</span>
      </div>
      {props.tab === "enhance" && <div className="smithy-body smithy-enhance">{props.enhance}</div>}
      {props.tab === "merge" && <div className="smithy-body smithy-merge">{props.merge}</div>}
      {props.tab === "work" && (
        <div className="smithy-body smithy-work">
          {props.workLock && <p className="smithy-work-lock">{props.workLock} · 미리 볼 수 있고 여는 단추만 잠겨 있어요. 숙련 강화와 합성은 지금도 할 수 있어요.</p>}
          {props.work.map((w) => (
            <article key={w.view} className={`smithy-work-card work-${w.view} ${props.workLock ? "is-locked" : ""}`} data-work={w.view}>
              <span className="smithy-work-icon" aria-hidden="true">{w.icon}</span>
              <span className="smithy-work-copy"><b>{w.name}{w.level ? <em>{w.level}</em> : null}</b><small>{w.desc}</small></span>
              <button type="button" disabled={!!props.workLock} onClick={() => props.onWork(w.view)}>{props.workLock ? "잠김" : "열기 ›"}</button>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
