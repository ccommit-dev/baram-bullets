import { canonicalAsset, pixelPath } from "./ui/artStyle";
import { skinUrl } from "./skin/skinPack";

/** Resolves public assets for local Vite and the GitHub Pages demo subpath.
 * 스킨 팩이 켜져 있고 그 그림을 대주면 팩 그림(skin/skinPack — 그림체보다 앞), 아니면 도트 그림체면 도트 경로(ui/artStyle) */
export function assetUrl(path: string): string {
  const clean = path.replace(/^\/+/, "");
  return skinUrl(clean) ?? `${import.meta.env.BASE_URL}${canonicalAsset(pixelPath(clean))}`;
}
