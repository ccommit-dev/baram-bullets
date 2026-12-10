/**
 * 동료 칸 그림 — 목록 · 도감용 초상 (2026-12-10 사용자 "모두진행": 동료 · 유물 아이콘을 한 결로).
 * 스킨 팩이 초상(titans/anim/allies/portrait/<id>.webp, scripts/retro/ally-portrait.mjs)을 대 주면 머리 · 윗몸 초상,
 * 없으면(팩 꺼짐) 예전처럼 전신(AllyArt). 전장 · 출전 무대 · 뽑기 공개 · 상세 · 컷인은 그대로 전신을 쓴다.
 * 등급 별(TierStars)은 칸 안 왼쪽 위 — 도트 UI(html.skin-ui-dot)에서만 보인다(ui/tierTiles.css).
 */
import { assetUrl } from "../asset";
import { skinHasFile } from "../skin/skinPack";
import { ALLY_SKINS } from "./skins";
import { AllyArt } from "./SpriteArt";
import type { TitanHeroId } from "./model";

const TIER_STARS: Record<string, number> = { N: 1, R: 2, SR: 3, SSR: 4, UR: 5, LR: 6 };

/** 등급 별 — 일반 1 … 초월 6 */
export function TierStars({ tier }: { tier: string }) {
  const n = TIER_STARS[tier] ?? 0;
  return <i className="tt-stars" data-n={n} aria-hidden="true">{"★".repeat(n)}</i>;
}

/** 초상 경로 — 장착 스킨 초상이 있으면 그것, 없으면 동료 초상, 둘 다 없으면 null */
export function allyPortraitPath(id: string, skin?: string): string | null {
  const sheetId = skin && ALLY_SKINS[skin]?.ally === id ? skin : id;
  for (const k of sheetId === id ? [id] : [sheetId, id]) { const p = `titans/anim/allies/portrait/${k}.webp`; if (skinHasFile(p)) return p; }
  return null;
}

export function AllyIcon({ id, skin }: { id: TitanHeroId; skin?: string }) {
  const p = allyPortraitPath(id, skin);
  if (!p) return <AllyArt id={id} skin={skin} />;
  return (
    <span className={`titan-ally-art ally-portrait-art ally-${id}`}>
      <img className="ally-portrait" src={assetUrl(p)} alt="" loading="lazy" draggable={false} />
    </span>
  );
}
