/**
 * 목록 접기(2026-12-28 UI 리팩토링 6) — 펫 · 탈것 · 캐릭터 목록이 아직 못 가진 칸으로 길게 늘어졌다.
 * 가진 것(keep)은 다 보이고, 못 가진 것은 목록 순서대로 앞의 셋만 보인다. 나머지 수는 "+N종" 칸 하나로 접는다
 */
export const ROSTER_PEEK = 3;

export function foldRoster<T>(ids: readonly T[], keep: (id: T) => boolean, open: boolean): { shown: T[]; more: number } {
  if (open) return { shown: [...ids], more: 0 };
  let peek = 0;
  const shown = ids.filter((id) => keep(id) || peek++ < ROSTER_PEEK);
  return { shown, more: ids.length - shown.length };
}
