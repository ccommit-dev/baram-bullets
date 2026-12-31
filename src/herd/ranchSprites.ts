/**
 * 목장에 그리는 펫 · 탈것 그림 주소 (2026-12-31) — 목장 첫 화면(herd/RanchLife)이 쓴다.
 *   펫 = 위에서 보기 사냥터 옆 보기 시트(4칸 · 왼쪽을 봄), 탈것 = 달리기 띠(312 칸 4개 · 오른쪽을 봄 · 발은 칸 위에서 280점)
 */
import { assetUrl } from "../asset";
import { petArt } from "../titans/pets";

const MOUNT_STRIPS = import.meta.glob("../ui/mounts/mount-*.png", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
export const MOUNT_FOOT = 280 / 312;
/** stage = 진화 단계(0 아기 · 1 청년 · 2 어른, progression petStages) — 청년 m-pet-<id>-2 · 어른 m-pet-<id>-3, 그림이 없으면 아기 시트 */
export function petSheetUrl(id: string, stage = 0): string { return assetUrl(`skinpacks/retro/topdown/m-${petArt(id, stage)}.png`); }
export function mountStripUrl(id: string): string | undefined { return MOUNT_STRIPS[`../ui/mounts/mount-${id}.png`]; }
