/**
 * 나담 사수 그림(2026-12-31, 사용자: "모든 캐릭터 기준으로 · 3차원 느낌 · 활 쏠 때 자연스럽게") — 캐릭터마다 뒤에서 본 활쏘기 4칸 띠(나노바나나 3).
 *   public/nadam/archer/<캐릭터>.webp · 칸 200 정사각 · 발은 아래 가운데. 0 화살 메기고 대기 · 1 반쯤 당김 · 2 다 당김 · 3 놓은 직후
 *   굽는 법: scripts/retro/nb-sheet-strips.mjs (4 × 4 초록 시트 한 장에 두 캐릭터의 목동 달리기 · 활쏘기 줄).
 */
export const archerUrl = (character: string) => `${import.meta.env.BASE_URL}nadam/archer/${character || "default"}.webp`;
