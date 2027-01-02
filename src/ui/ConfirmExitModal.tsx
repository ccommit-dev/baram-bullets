/**
 * 콘텐츠 중간 취소 경고 (2027-01-02, 사용자: "콘텐츠 중간에 취소버튼 클릭시 정말 취소하시겠습니까? ...
 * 취소시 진행사항은 저장되지 않습니다 경고 얼럿" — 목동 런 · 나담 · 초원 수비전이 확인 없이 바로 취소됐다).
 * 한 군데(App.css)의 .game-overlay · .overlay-content · .cta 를 그대로 써 파일마다 새 스타일을 만들지 않는다.
 */
export function ConfirmExitModal({ onStay, onLeave }: { onStay: () => void; onLeave: () => void }) {
  return (
    <div className="game-overlay confirm-exit-overlay" role="alertdialog" aria-modal="true" aria-label="정말 취소하시겠습니까?">
      <div className="overlay-content confirm-exit-box">
        <i className="confirm-exit-warn" aria-hidden="true">!</i>
        <h1 className="title">정말 취소하시겠습니까?</h1>
        <p className="subtitle">취소하면 지금까지 진행사항은 저장되지 않습니다.</p>
        <button type="button" className="cta" onClick={onStay}>계속하기</button>
        <button type="button" className="cta cta-ghost" onClick={onLeave}>취소하기</button>
      </div>
    </div>
  );
}
