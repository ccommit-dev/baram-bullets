// 탑뷰 시트 목록(public/skinpacks/retro/topdown/index.json)과 그림 캐시 — 그리기 전에 다 받아 두지 않고, 처음 그릴 때 받기 시작한다
import { skinPackDir } from "../../skin/skinPack";
import { huntBossVariant, huntMonsterVariant } from "../bestiary";
import type { HuntingAreaDef, TitanMonsterKind } from "../model";

export type TdEntry = { file: string; cw: number; ch: number; mode: "char" | "4dir" | "side" | "front"; n?: number;
  /** 공격 4칸 띠 — 대장 14종(나노바나나 2) · 사냥터 일반 몬스터 25종(나노바나나 3, 2026-12-18). 0 예비 · 1 돌진 · 2 박힘 · 3 거두기. 칸(acw × ach)은 걷기 칸보다 좌우 · 위로 넓고 가운데 · 바닥이 같다 */
  atk?: string; acw?: number; ach?: number };
export type TdIndex = { heroes: Record<string, TdEntry>; allies: Record<string, TdEntry>; monsters: Record<string, TdEntry> };

let index: Promise<TdIndex | null> | null = null;
export function loadTopdownIndex(): Promise<TdIndex | null> {
  if (!index) index = fetch(skinPackDir("retro") + "topdown/index.json").then((r) => (r.ok ? r.json() as Promise<TdIndex> : null)).catch(() => null);
  return index;
}

/** 2판 재료 — 도트 이펙트 띠 · 손 무기 · 지형지물(scripts/retro/topdown-world.mjs 가 굽는 world.json) */
export type WeaponArt = { file: string; w: number; h: number; grip?: number };
export type WorldFx = { file: string; cw: number; ch: number; n: number };
export type WorldIndex = { fx: Record<string, WorldFx>; weapons: Record<string, WeaponArt>; props: Record<string, { file: string; w: number; h: number }>; bg?: Record<string, { file: string; w: number; h: number }> };
let world: Promise<WorldIndex | null> | null = null;
export function loadWorldIndex(): Promise<WorldIndex | null> {
  if (!world) world = fetch(skinPackDir("retro") + "topdown/world.json").then((r) => (r.ok ? r.json() as Promise<WorldIndex> : null)).catch(() => null);
  return world;
}

/** 전투 표현 리소스(scripts/retro/nb-hunter.mjs 가 굽는 hunter.json) — 숫자 띠 · CRITICAL! 같은 글자 그림 · 검기 · 상태 아이콘 */
export type HunterArt = { file: string; w: number; h: number };
export type HunterFont = { file: string; h: number; glyphs: Record<string, [number, number]> };
/** fxa = world.json fx 이름을 덮는 움직임 띠(검기 · 폭발 · 장막 · 마법구) */
export type HunterIndex = { num: Record<"gold" | "silver", HunterFont>; type: Record<string, HunterArt>; fx: Record<string, HunterArt>; status: Record<string, HunterArt>; fxa?: Record<string, WorldFx> };
/** 상태 아이콘(st-burn · st-freeze …) 주소 — 사냥터 대상 몬스터 옆 배지 */
export const hunterStatusSrc = (id: string) => `${skinPackDir("retro")}topdown/hunter/status/${id}.png`;
let hunter: Promise<HunterIndex | null> | null = null;
export function loadHunterIndex(): Promise<HunterIndex | null> {
  if (!hunter) hunter = fetch(skinPackDir("retro") + "topdown/hunter.json").then((r) => (r.ok ? r.json() as Promise<HunterIndex> : null)).catch(() => null);
  return hunter;
}

/** 캐릭터 3판(scripts/retro/chars-v3.mjs) — 칸 48 · 몸 32, 무기 없이 손 점만. d = 배율, rows = [시작 줄, 칸 수](걷기 4 · 공격 3 · 대기 2 · 맞음 1),
 *  zones = 부위 구간(투구 · 갑옷 · 신발, gearDress), hand = 방향 × 줄마다 손 점(칸 px). 없는 주인공(obsidian · ember)은 옛 topdown 시트로 */
export type C3Entry = TdEntry & {
  d: number;
  rows: { walk: [number, number]; attack: [number, number]; idle: [number, number]; hurt: [number, number] };
  zones: { head: [number, number]; armor: [number, number]; boots: [number, number] };
  hand: Record<"down" | "up" | "left" | "right", [number, number][]>;
  /** 이 주인공 몸 도트에 맞춘 손 무기(칭기즈칸 시트 — scripts/retro/chars-khan.mjs). 없으면 world.json 무기를 3배로. grip = 손 자리(그림 위에서 px) */
  weapons?: Partial<Record<"sword" | "spear" | "bow" | "staff", WeaponArt>>;
};
let chars3: Promise<{ heroes: Record<string, C3Entry> } | null> | null = null;
export function loadChars3Index() {
  if (!chars3) chars3 = fetch(skinPackDir("retro") + "chars3/index.json").then((r) => (r.ok ? r.json() as Promise<{ heroes: Record<string, C3Entry> }> : null)).catch(() => null);
  return chars3;
}

const imgs = new Map<string, HTMLImageElement>();
/** 다 받은 그림만 돌려준다(받는 중이면 null — 그 칸은 건너뛴다) */
export function tdImage(file: string): HTMLImageElement | null {
  let im = imgs.get(file);
  if (!im) { im = new Image(); im.decoding = "async"; im.src = skinPackDir("retro") + file; imgs.set(file, im); }
  return im.complete && im.naturalWidth > 0 ? im : null;
}

/** 이펙트 띠(public/skinpacks/retro/fx/*.webp, 가로 칸 = 높이) */
export function fxImage(name: string): HTMLImageElement | null { return tdImage(`fx/${name}.webp`); }

/** 사냥터 몬스터 → 시트 이름. SpriteArt monsterAssetFor 와 같은 분기(그쪽은 URL 을 돌려주는데, 스킨 팩이 다시 짠 시트는 blob URL 이라 이름을 못 뽑는다) */
const MON: Record<string, string> = { slime: "slime", goblin: "goblin", wolf: "shadow-wolf-clean", ogre: "ogre", dragon: "dragon" };
const BOSS: Record<string, string> = { meadow: "moss-golem-clean", forest: "moon-wolf-king-clean", ruins: "wolf-king-clean", volcano: "flame-wyvern-clean", abyss: "abyss-titan" };
export function monsterArtName(kind: TitanMonsterKind, area: HuntingAreaDef, boss: boolean, golden: boolean, stage?: number): string {
  if (stage !== undefined && !golden) {
    const v = boss ? huntBossVariant(area, stage) : kind !== "boss" ? huntMonsterVariant(kind, area, stage) : null;
    if (v) return v.art;
  }
  if (golden) return "golden-lion-clean";
  if (boss || kind === "boss") return (boss ? BOSS[area.id] : undefined) ?? BOSS.abyss;
  return MON[kind] ?? "slime";
}
