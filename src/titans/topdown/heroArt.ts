// 사냥터 주인공 · 바닥 그림 받기(2026-12-28, 사용자: "캐릭터 애니메이션 안 나오거나 예전 리소스 나오는 현상").
//   원인: 캐릭터 시트(300~450KB) · 지역 바닥(450~580KB)을 사냥터 캔버스가 처음 그릴 때에야 받기 시작했고,
//   받는 동안 옛 작은 도트(chars3 → world.json 주인공) · 옛 벽돌 바닥을 그렸다. 4Mbps 에서 5초, 1.5Mbps 에서 14초 동안 옛 그림이 보였다.
//   그래서 받기 캐시를 이 작은 모듈로 빼 앱이 켜질 때(App 부팅) 지금 캐릭터 · 지역 그림부터 받게 하고, TopdownField 는 같은 캐시를 쓴다.
import { assetUrl } from "../../asset";
import { characterWeapon } from "../weapons";
import { setHeroSheetSource } from "../../game/heroSheetSource";
import combatSheetUrl from "../../ui/malgai-combat-v2.png";
import bowSheetUrl from "../../ui/malgai-bow-v2.png";
import staffSheetUrl from "../../ui/malgai-staff-v2.png";
import spearSheetUrl from "../../ui/malgai-spear-v1.png";

export { bowSheetUrl, combatSheetUrl, spearSheetUrl, staffSheetUrl };

// 캐릭터 11종 × 무기 4종 시트(나노바나나 2 — 검 · 창 · 활 · 지팡이 기본 시트를 참조로 같은 칸 · 같은 동작을 그 캐릭터로 다시 그린 것)
const HERO_SHEETS = import.meta.glob("../../ui/heroes/*.png", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
export const HERO_SHEET_ENTRIES = Object.entries(HERO_SHEETS);
export const heroSheetUrl = (hero: string, wk: string): string | undefined => HERO_SHEETS[`../../ui/heroes/${hero}-${wk}.png`];
/** 탄 사람 시트 — 캐릭터마다 나노바나나 3 으로 말에 앉은 옆모습 4칸(scripts/retro/generals.mjs ride) */
const RIDER_SHEETS = import.meta.glob("../../ui/riders/*.png", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
export const riderSheetUrl = (hero: string): string | undefined => RIDER_SHEETS[`../../ui/riders/${hero}.png`];
/** 기본 주인공 무기 시트 */
export const defaultSheetUrl = (wk: string): string | null => (wk === "sword" ? combatSheetUrl : wk === "spear" ? spearSheetUrl : wk === "bow" ? bowSheetUrl : wk === "staff" ? staffSheetUrl : null);
/** 이 캐릭터가 이 무기로 쓸 시트 — 없는 조합이면 그 캐릭터 고정 무기 시트 */
export function heroSheetFor(hero: string, wk: string): string | null {
  if (hero === "default") return defaultSheetUrl(wk);
  return heroSheetUrl(hero, wk) ?? heroSheetUrl(hero, characterWeapon(hero) ?? wk) ?? null;
}

const generatedImages = new Map<string, HTMLImageElement>();
/** 번들 그림(url) — 다 받았으면 그림, 아니면 null */
export function generatedImage(url: string): HTMLImageElement | null {
  let img = generatedImages.get(url);
  if (!img) { img = new Image(); img.decoding = "async"; img.src = url; generatedImages.set(url, img); }
  return img.complete && img.naturalWidth > 0 ? img : null;
}
/** 받다가 실패했나(그때만 옛 도트로 대신 그린다) */
export function generatedFailed(url: string): boolean {
  const img = generatedImages.get(url);
  return !!img && img.complete && img.naturalWidth === 0;
}
const mongolImages = new Map<string, HTMLImageElement>();
/** public/mongol-px 그림 */
export function mongolImage(path: string): HTMLImageElement | null {
  let img = mongolImages.get(path);
  if (!img) { img = new Image(); img.decoding = "async"; img.src = assetUrl(`mongol-px/${path}`); mongolImages.set(path, img); }
  return img.complete && img.naturalWidth > 0 ? img : null;
}
/** 지역 → 바닥 그림 폴더 */
export const AREA_ART: Record<string, string> = {
  meadow: "area1-steppe",
  forest: "area2-gobi",
  ruins: "area3-altai",
  volcano: "area4-karakoram",
  abyss: "area5-tengri",
  steppe2: "area1-steppe",
  desert2: "area2-gobi",
  tundra: "area3-altai",
  citadel: "area4-karakoram",
  sky: "area5-tengri",
};
export const areaFloorPath = (area?: string) => `backgrounds/${AREA_ART[area ?? "meadow"] ?? "area1-steppe"}/seamless.png`;

/** 앱이 켜질 때 — 지금 캐릭터 시트 · 탈 때 시트 · 지금 지역 바닥을 먼저 받는다 */
export function preloadHuntArt(hero: string, mounted: boolean, area: string): void {
  if (typeof Image === "undefined") return;
  const wk = characterWeapon(hero) ?? "sword";
  const sheet = heroSheetFor(hero, wk);
  if (sheet) generatedImage(sheet);
  if (mounted) { const r = riderSheetUrl(hero); if (r) generatedImage(r); }
  mongolImage(areaFloorPath(area));
}

/** 칸마다 인물 자리 보정(scripts 가 구운 *.shift.json) — [x, y, 배율] */
export type CellFit = Record<string, [number, number, number?]>;
const SHEET_FITS = import.meta.glob(["../../ui/malgai-*.shift.json", "../../ui/heroes/*.shift.json"], { eager: true, import: "default" }) as Record<string, CellFit>;
const fitOf = (png: string): CellFit => SHEET_FITS[png.replace(/\.png$/, ".shift.json")] ?? {};
export const FIT_BY_URL = new Map<string, CellFit>([
  [combatSheetUrl, fitOf("../../ui/malgai-combat-v2.png")], [spearSheetUrl, fitOf("../../ui/malgai-spear-v1.png")],
  [bowSheetUrl, fitOf("../../ui/malgai-bow-v2.png")], [staffSheetUrl, fitOf("../../ui/malgai-staff-v2.png")],
  ...HERO_SHEET_ENTRIES.map(([p, u]) => [u, fitOf(p)] as [string, CellFit]),
]);

// 수비전 주인공(game/defenseHero)이 같은 시트를 쓰게 건다 — 노드 검사 묶음이 이 파일(png · glob)을 들이지 않게 game/heroSheetSource 를 거친다
setHeroSheetSource((key, kind) => {
  const url = heroSheetFor(key, kind);
  const im = url ? generatedImage(url) : null;
  return url && im ? { im, url, fit: FIT_BY_URL.get(url) ?? {} } : null;
});
