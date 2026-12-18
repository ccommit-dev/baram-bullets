/**
 * 창마다 오른쪽 위 닫기 X (2026-12-18, 사용자: "아이콘 ui 창마다 우측 상단에 x icon 생성해서 닫기 버튼 명시적으로 모든 창마다 추가").
 * 창 상자(position 을 가진 판)의 오른쪽 위 구석에 붙는다 — 모양 · 자리는 ui/winX.css 한 곳. aria-label "닫기" 라 안드로이드 뒤로 단추(App)도 이것을 누른다.
 * 누름이 뒤 판(바깥 눌러 닫기 · 다음 장 넘기기)으로 번지지 않게 멈춘다
 */
export function CloseX({ onClose, className = "", label = "닫기" }: { onClose: () => void; className?: string; label?: string }) {
  return (
    <button type="button" className={`win-x ${className}`.trim()} aria-label={label} title={label}
      onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); onClose(); }}>
      <span aria-hidden="true">×</span>
    </button>
  );
}
