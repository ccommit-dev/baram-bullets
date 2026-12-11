// 탑뷰 시트 목록(public/skinpacks/retro/topdown/index.json)과 그림 캐시 — 그리기 전에 다 받아 두지 않고, 처음 그릴 때 받기 시작한다
import { skinPackDir } from "../../skin/skinPack";
import { huntBossVariant, huntMonsterVariant } from "../bestiary";
import type { HuntingAreaDef, TitanMonsterKind } from "../model";

export type TdEntry = { file: string; cw: number; ch: number; mode: "char" | "4dir" | "side" | "front"; n?: number };
export type TdIndex = { heroes: Record<string, TdEntry>; allies: Record<string, TdEntry>; monsters: Record<string, TdEntry> };

let index: Promise<TdIndex | null> | null = null;
export function loadTopdownIndex(): Promise<TdIndex | null> {
  if (!index) index = fetch(skinPackDir("retro") + "topdown/index.json").then((r) => (r.ok ? r.json() as Promise<TdIndex> : null)).catch(() => null);
  return index;
}

/** 2판 재료 — 도트 이펙트 띠 · 손 무기 · 지형지물(scripts/retro/topdown-world.mjs 가 굽는 world.json) */
export type WorldFx = { file: string; cw: number; ch: number; n: number };
export type WorldIndex = { fx: Record<string, WorldFx>; weapons: Record<string, { file: string; w: number; h: number }>; props: Record<string, { file: string; w: number; h: number }> };
let world: Promise<WorldIndex | null> | null = null;
export function loadWorldIndex(): Promise<WorldIndex | null> {
  if (!world) world = fetch(skinPackDir("retro") + "topdown/world.json").then((r) => (r.ok ? r.json() as Promise<WorldIndex> : null)).catch(() => null);
  return world;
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
