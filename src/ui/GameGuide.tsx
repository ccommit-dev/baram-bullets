import { CloseX } from "./CloseX";
import { assetUrl } from "../asset";
import { CURRENCY_ICON_PATH } from "./CurrencyIcon";
import { freshProfileActive } from "../progression/storage";

/**
 * 첫 접속 게임 가이드 (2026-10-26, 사용자: "맨 처음 어떤 게임인지 가이드가 필요할 듯 — 맨 처음 접속 시에만 어떻게 진행하는지 가이드 alert").
 * 정말 처음 온 사람(첫 세션 · 온보딩 진행 중)에게만 뜬다 — 이미 해 본 사람은 업데이트 뒤에도 뜨지 않고 조용히 "본 것"으로 남긴다(isNewPlayer).
 * 한 번 닫으면 다시 뜨지 않는다(GUIDE_KEY). 설정 메뉴 "게임 가이드"로 언제든 다시 연다.
 */
export const GUIDE_KEY = "dodgebullets:guide-seen:v1";
/** 신규 유저로 보기(QA)는 따로 센다 — 빈 저장으로 들어가면 첫 화면 · 진행법부터 다시 본다(2026-12-17 리뷰: 켜도 온보딩이 처음부터 안 나왔다) */
function guideKey(): string { return freshProfileActive() ? `${GUIDE_KEY}:fresh` : GUIDE_KEY; }

export function guideSeen(): boolean {
  try { return localStorage.getItem(guideKey()) === "1"; } catch { return true; }
}

/** 첫 접속 — 사냥터 세션이 1번 이하이고 온보딩(첫 5분 대본)을 아직 끝내지 않았다 */
export function isNewPlayer(progress: { sessionCount: number; onboardingStep: number }): boolean {
  return progress.sessionCount <= 1 && progress.onboardingStep < 4;
}

export function markGuideSeen(): void {
  try { localStorage.setItem(guideKey(), "1"); } catch { /* 저장 불가 환경 — 이번 세션만 닫힌다 */ }
}

const STEPS: { icon: string; title: string; text: string }[] = [
  // 2026-11-16 정리(탕탕에이스 기준 "몇 번 해 보면 아는 것만"): 4칸 · 명사 12개 → 3칸 · 첫 5분에 쓰는 것만.
  // 모험 · 성문 방어 · 비트 · 대장간은 해금 계단이 열릴 때 하나씩 안내한다(progression/ladder.ts)
  // 2026-12-30 손으로 깨는 새 층(progression/stageChallenge) — 깬 층만 자동, 새 층은 도전 단추로 직접
  // 2026-12-30 목장에서 시작(사용자: "시작부터 던전이 아니라 목동") — 집은 목장, 사냥터는 출정해서 간다
  { icon: "ui/herd/wool.png", title: "목장에서 시작", text: "양 우리에서 양 떼를 몰아 양털과 골드를 모아요. 출정하면 사냥터로 가요" },
  // 2026-12-31 도전 규칙 끔(stageChallenge STAGE_CHALLENGE_ON) — 자동 사냥이 층을 올린다
  { icon: "ui/content-icons/ui-pointer.png", title: "자동 사냥", text: "알아서 싸우며 골드를 모으고 층을 올라가요. 직접 움직여 피할 수도 있어요" },
  { icon: CURRENCY_ICON_PATH.gold, title: "골드로 성장", text: "모은 골드로 장비를 올려요" },
  { icon: "ui/idle/tower.png", title: "대장 잡고 다음 땅으로", text: "대장을 넘을수록 부모님께 가까워져요. 꺼 둬도 보상이 쌓여요" },
];

export function GameGuide({ onClose }: { onClose: () => void }) {
  return (
    <div className="game-guide-modal" role="dialog" aria-modal="true" aria-label="게임 가이드">
      <div className="game-guide-card">
        <CloseX onClose={() => { markGuideSeen(); onClose(); }} />
        <small className="game-guide-kicker">처음 오셨나요?</small>
        <b className="game-guide-title">초원기사키우기 진행법</b>
        <ol className="game-guide-steps">
          {STEPS.map((s, i) => (
            <li key={s.title}>
              <span className="game-guide-num">{i + 1}</span>
              <img src={assetUrl(s.icon)} alt="" aria-hidden="true" onError={(e) => { (e.currentTarget as HTMLImageElement).style.visibility = "hidden"; }} />
              <span className="game-guide-text"><strong>{s.title}</strong><small>{s.text}</small></span>
            </li>
          ))}
        </ol>
        <button type="button" className="cta game-guide-start" onClick={() => { markGuideSeen(); onClose(); }}>시작하기</button>
      </div>
    </div>
  );
}
