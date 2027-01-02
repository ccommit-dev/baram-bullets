/**
 * 대장간 허브 (2026-12-21, QA 테스트 "장비·대장간 UI를 대장간 단일 허브로") — 장비 일이 장비 탭 · 캠프 두 곳 · 마이페이지 · 대장간 화면에 흩어져 있었다.
 *   강화 = 무기 숙련 · 견갑 숙련 · 부위 숙련 · 낀 세트 파츠 강화(룬) · 일괄 · 자동
 * 2027-01-02 (사용자: "대장간은 강화만, 선택지를 너무 많이 주지 않게") — 합성 탭은 장비 탭 인벤토리로, 작업장(무기 단계·보호구·조합소, ForgeGame)은 없앴다.
 *   강화 하나만 남아 탭 고를 필요가 없어, 들어오면 바로 강화 화면이 보인다.
 * 화면 틀(재화 줄 · 출처 말풍선)만 여기 있고, 실제 단추와 저장은 TitansGame 이 넘긴 노드와 함수가 한다.
 */
import { useState, type ReactNode } from "react";
import "./smithy.css";

export type SmithyMaterial = { key: string; name: string; amount: string; icon: ReactNode; gets: string; uses: string; go: { label: string; run: () => void }[] };

export function Smithy(props: {
  materials: SmithyMaterial[];
  enhance: ReactNode;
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
      <div className="smithy-body smithy-enhance">{props.enhance}</div>
    </section>
  );
}
