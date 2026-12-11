import { useEffect, useLayoutEffect, useState } from "react";
import "./firstRun.css";

/**
 * 홈 화면 버튼 안내 (2026-12-11, 사용자: "홈화면에 버튼 일일이 설명해주는 가이드") — 진행법(GameGuide)을 닫으면
 * 사냥터 화면의 버튼을 하나씩 밝히고 그 옆에 한 줄 설명을 띄운다. 누르면 다음, "건너뛰기"로 끝.
 * 한 번 끝나면 다시 뜨지 않는다(COACH_KEY). 설정 → 게임 가이드로 다시 보면 진행법 뒤에 또 이어진다.
 * 화면에 없는 버튼(잠겨 숨은 칸 · 다른 화면)은 건너뛴다.
 */
const COACH_KEY = "dodgebullets:home-coach:v1";
function markCoachSeen(): void { try { localStorage.setItem(COACH_KEY, "1"); } catch { /* 저장 불가 — 이번만 */ } }

type Step = { sel: string; title: string; text: string };
const STEPS: Step[] = [
  { sel: ".titans-bottom-nav button:nth-child(1)", title: "사냥터", text: "기사가 자동으로 싸우는 곳이에요. 다른 화면에 있다가도 여기로 돌아와요" },
  { sel: ".hud-best-upgrade", title: "추천 강화", text: "지금 가장 이득인 성장 하나 — 누르면 바로 올려요" },
  { sel: ".qol-btn", title: "AUTO · ×2", text: "AUTO 는 스킬을 알아서 쓰고, ×2 는 싸움을 빠르게 돌려요" },
  { sel: ".titans-tabs", title: "성장 탭", text: "퀘스트 · 장비 성장 · 스킬 · 유물. 자물쇠 칸은 STAGE 가 오르면 열려요" },
  { sel: ".titans-bottom-nav button:nth-child(2)", title: "모험", text: "성문 방어 · 비트 수련 · 대장간 같은 다른 콘텐츠 — 모두 사냥터를 강하게 해 줘요" },
  { sel: ".titans-bottom-nav button:nth-child(3)", title: "캐릭터", text: "기사 외형 · 칭호 · 도감(몬스터 · 동료 · 유물 · 펫)" },
  { sel: ".titans-bottom-nav button:nth-child(4)", title: "동료", text: "함께 싸울 동료를 편성하고 키워요" },
  { sel: ".titans-bottom-nav button:nth-child(5)", title: "상점", text: "뽑기 · 패키지 · 꾸미기" },
  { sel: ".titans-bottom-nav button:nth-child(6), .settings-toggle", title: "설정", text: "소리 · 저장 · 이 안내 다시 보기" },
];

const visible = (el: Element | null): el is HTMLElement => { if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 4 && r.height > 4 && r.bottom > 0 && r.top < window.innerHeight; };

export function HomeCoach({ onDone }: { onDone: () => void }) {
  const steps = STEPS;
  const [i, setI] = useState(0);
  const [box, setBox] = useState<DOMRect | null>(null);
  // 지금 칸의 버튼 자리 — 없으면 다음 칸으로
  useLayoutEffect(() => {
    if (i >= steps.length) return;
    const el = document.querySelector(steps[i].sel);
    if (!visible(el)) { setI((v) => v + 1); return; }
    setBox(el.getBoundingClientRect());
  }, [i, steps]);
  useEffect(() => {
    if (i < steps.length) return;
    markCoachSeen(); onDone();
  }, [i, steps.length, onDone]);
  useEffect(() => {
    const re = () => { const el = i < steps.length ? document.querySelector(steps[i].sel) : null; if (visible(el)) setBox(el.getBoundingClientRect()); };
    window.addEventListener("resize", re);
    return () => window.removeEventListener("resize", re);
  }, [i, steps]);
  if (i >= steps.length || !box) return null;
  const s = steps[i], pad = 6;
  const below = box.top + box.height / 2 < window.innerHeight / 2;
  const tipTop = below ? box.bottom + pad + 10 : undefined, tipBottom = below ? undefined : window.innerHeight - box.top + pad + 10;
  const tipLeft = Math.max(10, Math.min(window.innerWidth - 270, box.left + box.width / 2 - 130));
  return (
    <div className="home-coach" role="dialog" aria-modal="true" aria-label={`버튼 안내 ${i + 1}/${steps.length}`} onClick={() => setI((v) => v + 1)}>
      <i className="home-coach-hole" style={{ left: box.left - pad, top: box.top - pad, width: box.width + pad * 2, height: box.height + pad * 2 }} aria-hidden="true" />
      <div className={`home-coach-tip ${below ? "is-below" : "is-above"}`} style={{ left: tipLeft, top: tipTop, bottom: tipBottom }}>
        <small>{i + 1} / {steps.length}</small>
        <b>{s.title}</b>
        <span>{s.text}</span>
        <em>눌러서 다음</em>
      </div>
      <button type="button" className="home-coach-skip" onClick={(e) => { e.stopPropagation(); setI(steps.length); }}>건너뛰기</button>
    </div>
  );
}
