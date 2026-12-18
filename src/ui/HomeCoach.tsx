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
// 2026-12-18: 하단 메뉴 순서가 바뀌어(칸성장 · 모험 · 장비 · 캐릭터 · 스킬 · 동료 · 상점) nth-child 가 엉뚱한 단추를 밝혔다 → 단추마다 붙은 클래스로 찾는다.
//   설정은 마이페이지(왼쪽 위 얼굴) 안으로 옮겼다. 비트 수련은 뺐다(feat/beat-cut)
const STEPS: Step[] = [
  { sel: ".titans-field .hud-best-upgrade", title: "추천 강화", text: "지금 가장 이득인 성장 하나예요. 누르면 바로 올려요" },
  { sel: ".qol-btn", title: "AUTO · ×2", text: "AUTO 는 스킬을 알아서 쓰고, ×2 는 싸움을 빠르게 돌려요" },
  { sel: ".td-roll", title: "구르기", text: "누르거나 화면을 휙 튕기면 굴러서 대장의 공격을 피해요. 붉은 예고 자리를 벗어나세요" },
  { sel: ".titans-bottom-nav .nav-khan", title: "칸 성장", text: "칸의 시련 · 던전 열쇠 · 각성을 모은 곳이에요" },
  { sel: ".titans-bottom-nav .nav-adventure", title: "모험", text: "초원 수비전 · 대장간 같은 다른 싸움이에요. 모두 사냥터를 강하게 해 줘요" },
  { sel: ".titans-bottom-nav .nav-gear", title: "장비", text: "무기와 방어구를 끼우고 강화해요" },
  { sel: ".titans-bottom-nav .nav-character", title: "캐릭터", text: "캐릭터마다 무기 · 패시브 · 고유 스킬이 달라요" },
  { sel: ".titans-bottom-nav .nav-skills", title: "스킬", text: "스킬을 끼워요. 캐릭터 무기에 따라 같은 스킬도 다르게 터져요" },
  { sel: ".titans-bottom-nav .nav-allies", title: "동료", text: "함께 싸울 동료를 편성하고 키워요" },
  { sel: ".titans-bottom-nav .nav-shop", title: "상점", text: "뽑기 · 재화 · 꾸미기" },
  { sel: ".titans-header .titans-back, .settings-toggle", title: "마이페이지", text: "얼굴을 누르면 설정 · 저장 · 이 안내 다시 보기가 있어요" },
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
