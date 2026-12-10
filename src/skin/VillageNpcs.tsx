/**
 * 마을 주민 NPC — 스킨 팩이 주민 그림(manifest npcs)을 줄 때만 사냥터 배경에 선다. 숨 쉬고 · 눈을 깜박이고 · 조금 서성이고,
 * 누르면 말풍선과 바로 가기 단추가 뜬다. 자리는 배경 그림(높이 120점)의 점 좌표 — 배경이 높이에 맞춰 가운데로 깔리므로 cqh 로 환산한다(ui/villageNpcs.css).
 * 대장전에는 숨는다(제한 시간 중에 잘못 눌러 화면이 넘어가지 않게).
 */
import { useEffect, useState, type CSSProperties } from "react";
import { skinNpcUrl } from "./skinPack";
import "./villageNpcs.css";

export type NpcGo = "forge" | "shop" | "quest" | "skills" | "relic" | "dodge";
type NpcId = "badger" | "otter" | "hog" | "crane" | "mole" | "frog";
/** 2026-12-10 4판: 생김새 = 동료와 같은 Classic Hero 계열 받은 도트(scripts/retro/npc-vendor.mjs). id 는 팩 manifest 호환으로 3판 이름 그대로 */
const NPC: Record<NpcId, { name: string; go: NpcGo; label: string; lines: string[] }> = {
  // 2026-12-10 동전 마을 오락실 컨셉 — 이름 · 대사만 오락실 마을 주민으로(그림 · 자리 · 가는 곳 그대로)
  badger: { name: "기계 수리공", go: "forge", label: "대장간 가기", lines: ["납땜 불이 딱 좋아! 무기 좀 보여 줘.", "한 번 더 두드리면 다음 단계야."] },
  otter: { name: "매점 요리사", go: "shop", label: "상점 가기", lines: ["떡볶이 데우는 동안 물건 좀 보고 가.", "동전 남았지? 빈손으로 가긴 아쉽잖아."] },
  hog: { name: "동전 교환소 소년", go: "quest", label: "퀘스트 보기", lines: ["동전 바꿔 줄게요! 대신 심부름 하나만요.", "심부름도 모이면 보너스래요."] },
  crane: { name: "공략집 소녀", go: "skills", label: "스킬 보기", lines: ["이 기계 숨은 기술 알려 줄까?", "공략 하나에 기술 하나, 어때?"] },
  mole: { name: "경품 감정사", go: "relic", label: "유물 보기", lines: ["흠, 기계 속에서 나온 경품이군요.", "제대로 닦으면 값이 달라집니다."] },
  frog: { name: "슈팅 기계 지기", go: "dodge", label: "성문 방어 가기", lines: ["슈팅 기계에서 버그가 쏟아진다!", "같이 성문을 지켜 주면 든든하겠어."] },
};
/** 지역마다 셋 — [주민, 배경 점 x(가운데 88), 발 y, 왼쪽을 보나] */
const PLACES: Record<string, [NpcId, number, number, boolean][]> = {
  meadow: [["badger", 40, 110, false], ["otter", 78, 106, false], ["hog", 138, 111, true]],
  forest: [["hog", 46, 111, false], ["frog", 84, 108, false], ["otter", 138, 112, true]],
  ruins: [["crane", 44, 112, true], ["badger", 80, 109, false], ["otter", 136, 112, true]],
  volcano: [["badger", 50, 112, false], ["mole", 92, 110, false], ["hog", 138, 113, true]],
  abyss: [["mole", 48, 113, false], ["crane", 84, 112, true], ["badger", 138, 113, true]],
};

export function VillageNpcs({ area, hidden, onGo }: { area: string; hidden: boolean; onGo: (go: NpcGo) => void }) {
  const [talk, setTalk] = useState<{ id: NpcId; line: number } | null>(null);
  useEffect(() => { setTalk(null); }, [area, hidden]);
  useEffect(() => { if (!talk) return; const t = window.setTimeout(() => setTalk(null), 7000); return () => window.clearTimeout(t); }, [talk]);
  const list = (PLACES[area] ?? []).filter(([id]) => skinNpcUrl(id));
  if (hidden || list.length === 0) return null;
  return (
    <div className="village-npcs">
      {list.map(([id, x, y, left], i) => {
        const n = NPC[id], open = talk?.id === id;
        return (
          <div key={`${area}-${id}`} className={`village-npc ${open ? "is-talking" : ""} ${x < 66 ? "at-left" : x > 110 ? "at-right" : ""}`} data-npc={id} style={{ "--nx": x - 88, "--ny": 120 - y, "--ni": i } as CSSProperties} onPointerDown={(e) => e.stopPropagation()}>
            <button type="button" className="npc-body" aria-label={`${n.name}에게 말 걸기`} aria-expanded={open} onClick={() => setTalk((t) => (t?.id === id ? null : { id, line: Math.floor(Math.random() * n.lines.length) }))}>
              <i style={{ backgroundImage: `url(${skinNpcUrl(id)})`, transform: left ? "scaleX(-1)" : undefined }} aria-hidden="true" />
            </button>
            {!open && <span className="npc-mark" aria-hidden="true">…</span>}
            {open && (
              <div className="npc-bubble" role="dialog" aria-label={n.name}>
                <b>{n.name}</b><p>{n.lines[talk.line]}</p>
                <button type="button" onClick={() => { setTalk(null); onGo(n.go); }}>{n.label} ›</button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
