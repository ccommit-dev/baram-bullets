// 수비전 주인공 시트 받는 곳(2026-12-28) — defenseHero 가 사냥터 캐릭터 시트(titans/topdown/heroArt)를 쓰되 직접 들이지 않는다.
//   heroArt 는 Vite 전용 import.meta.glob · png 를 들여 노드 검사(verify-systems esbuild 묶음)가 깨진다. heroArt 가 불러질 때 여기에 자기를 건다(App 부팅 때).
export type HeroSheet = { im: HTMLImageElement; fit: Record<string, [number, number, number?]>; url: string };
export type HeroSheetSource = (key: string, kind: string) => HeroSheet | null;
let source: HeroSheetSource | null = null;
export function setHeroSheetSource(s: HeroSheetSource): void { source = s; }
export function heroSheet(key: string, kind: string): HeroSheet | null { return source ? source(key, kind) : null; }
