/**
 * 앱인토스 전용 안내 둘 (2026-12-31, 토스 출시 준비 · 앱인토스 서비스 오픈 정책).
 *   · 생성형 AI 고지: 처음 실행할 때 한 번 창으로 알리고, 첫 화면에는 늘 작은 표시를 단다(정책 2-4 사전 고지 · 결과물 표시).
 *   · 과몰입 방지: 화면을 보고 있는 시간이 1시간 쌓일 때마다 이용 시간 안내 창을 띄운다(게임 검토 항목).
 * 토스 번들(TOSS_BUILD)이거나 토스 앱 안일 때만 그린다. 토스 밖(웹 · 카톡 · 안드로이드 · iOS 앱)에서는 아무것도 그리지 않는다. 창은 aria-modal 이라 떠 있는 동안 사냥이 멈춘다(huntBlocked).
 */
import { useEffect, useRef, useState } from "react";
import { closeMiniApp, isAppsInToss, storageGet, storageSet } from "../game/toss";
import { CloseX } from "./CloseX";
import { TOSS_BUILD } from "../game/tossBuild";

const AI_SEEN_KEY = "toss-ai-notice-seen";
const HOUR_MS = 60 * 60 * 1000;

export function TossNotices({ onTitle }: { onTitle: boolean }) {
  const [inToss, setInToss] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [hours, setHours] = useState(0);
  const playedRef = useRef(0);

  useEffect(() => {
    let alive = true;
    void (TOSS_BUILD ? Promise.resolve(true) : isAppsInToss()).then(async (yes) => {
      if (!alive || !yes) return;
      setInToss(true);
      const seen = await storageGet(AI_SEEN_KEY).catch(() => null);
      if (alive && seen !== "1") setAiOpen(true);
    });
    return () => { alive = false; };
  }, []);

  // 보이는 동안만 센다 — 토스를 내려 두거나 화면이 꺼진 시간은 이용 시간이 아니다
  useEffect(() => {
    if (!inToss) return;
    const STEP = 10_000;
    const id = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      playedRef.current += STEP;
      const h = Math.floor(playedRef.current / HOUR_MS);
      setHours((prev) => (h > prev ? h : prev));
    }, STEP);
    return () => window.clearInterval(id);
  }, [inToss]);
  const [shownHours, setShownHours] = useState(0);
  const playOpen = hours > shownHours;

  if (!inToss) return null;
  const closeAi = () => { setAiOpen(false); void storageSet(AI_SEEN_KEY, "1").catch(() => undefined); };
  return (
    <>
      {onTitle && !aiOpen && <div className="toss-ai-mark">그림과 배경 음악 일부는 생성형 AI로 만들었습니다</div>}
      {aiOpen && (
        <div className="exit-modal toss-notice" role="dialog" aria-modal="true" aria-labelledby="toss-ai-title" onClick={(e) => e.stopPropagation()}>
          <div className="exit-card">
            <CloseX onClose={closeAi} />
            <h2 id="toss-ai-title" className="exit-title">생성형 AI 사용 안내</h2>
            <p className="exit-desc">이 게임의 캐릭터, 몬스터, 배경 그림과 배경 음악 일부는 생성형 AI로 만들었습니다.</p>
            <button type="button" className="cta" onClick={closeAi}>확인</button>
          </div>
        </div>
      )}
      {!aiOpen && playOpen && (
        <div className="exit-modal toss-notice" role="dialog" aria-modal="true" aria-labelledby="toss-play-title" onClick={(e) => e.stopPropagation()}>
          <div className="exit-card">
            <CloseX onClose={() => setShownHours(hours)} />
            <h2 id="toss-play-title" className="exit-title">이용 시간 안내</h2>
            <p className="exit-desc">게임을 시작한 지 {hours}시간이 지났습니다. 과도한 게임 이용은 정상적인 일상생활에 지장을 줄 수 있습니다.</p>
            <button type="button" className="cta" onClick={() => setShownHours(hours)}>계속하기</button>
            <button type="button" className="cta cta-ghost" onClick={() => { setShownHours(hours); void closeMiniApp(); }}>그만하기</button>
          </div>
        </div>
      )}
    </>
  );
}
