/**
 * aldegad/sprite-gen + 나노바나나 3 외부 제작 픽셀 에셋 드롭인 로더
 *
 * 외부에서 제작한 리소스를 `public/mongol-px/<category>/<id>/` 아래에 넣기만 하면
 * 코드 수정 없이 자동으로 감지·로드하고, 아직 파일이 없으면 프로시저럴 픽셀 폴백으로 렌더링한다.
 *
 * 지원 포맷:
 *   1) aldegad/sprite-gen 출력: manifest.json + sprite-sheet-alpha.png (또는 sheet.png)
 *   2) 정적 3레이어 패럴랙스 배경: backgrounds/<areaId>/{sky,mid,ground}.png
 */

export type SpriteActionSpec = {
  row: number;
  frames: number;
  fps: number;
  loop: boolean;
};

export type NormalizedSpriteSheet = {
  image: HTMLImageElement;
  frameWidth: number;
  frameHeight: number;
  cols: number;
  rows: number;
  actions: Record<string, SpriteActionSpec>;
};

export type ParallaxLayers = {
  sky: HTMLImageElement | null;
  mid: HTMLImageElement | null;
  ground: HTMLImageElement | null;
  seamless: HTMLImageElement | null;
  backdrop: HTMLImageElement | null;
};

/** `public/mongol-px/icons/<rel>` URL 반환 */
export function mongolIconUrl(rel: string): string {
  return baseUrl(`mongol-px/icons/${rel.replace(/^\/+/, "")}`);
}

type RawSpriteGenManifest = {
  image?: string;
  sheet?: string;
  frameWidth?: number;
  frameHeight?: number;
  cell?: [number, number];
  cellWidth?: number;
  cellHeight?: number;
  cols?: number;
  fps?: number;
  rows?: Record<string, { row?: number; frames?: number; count?: number; fps?: number; ms?: number; loop?: boolean }>;
  actions?: Record<string, { row?: number; frames?: number; count?: number; fps?: number; ms?: number; loop?: boolean }>;
  animations?: Array<{ name: string; row?: number; frames?: number; fps?: number; loop?: boolean }>;
};

const sheetCache = new Map<string, NormalizedSpriteSheet | null>();
const sheetInflight = new Map<string, Promise<NormalizedSpriteSheet | null>>();
const parallaxCache = new Map<string, ParallaxLayers>();
const parallaxInflight = new Set<string>();

function baseUrl(relPath: string): string {
  const base = import.meta.env.BASE_URL || "/";
  return `${base}${relPath.replace(/^\/+/, "")}`;
}

function loadImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      if (img.naturalWidth > 0 && img.naturalHeight > 0) resolve(img);
      else resolve(null);
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function normalizeActions(raw: RawSpriteGenManifest): Record<string, SpriteActionSpec> {
  const out: Record<string, SpriteActionSpec> = {};
  const defaultFps = raw.fps ?? 10;
  const mapSource = raw.rows ?? raw.actions;
  if (mapSource) {
    let idx = 0;
    for (const [name, cfg] of Object.entries(mapSource)) {
      const frames = Math.max(1, cfg.frames ?? cfg.count ?? 4);
      const fps = cfg.fps ?? (cfg.ms ? Math.max(1, Math.round((frames * 1000) / cfg.ms)) : defaultFps);
      out[name] = {
        row: cfg.row ?? idx,
        frames,
        fps,
        loop: cfg.loop ?? (name === "idle" || name === "run" || name === "walk"),
      };
      idx += 1;
    }
  } else if (Array.isArray(raw.animations)) {
    raw.animations.forEach((a, idx) => {
      out[a.name] = {
        row: a.row ?? idx,
        frames: Math.max(1, a.frames ?? 4),
        fps: a.fps ?? defaultFps,
        loop: a.loop ?? (a.name === "idle" || a.name === "run" || a.name === "walk"),
      };
    });
  }
  if (!out.idle) {
    out.idle = { row: 0, frames: 4, fps: 6, loop: true };
  }
  return out;
}

/**
 * `public/mongol-px/<key>/manifest.json` 로드 (예: key = "hero/khan-base", "monsters/steppe-wolf")
 * 결과는 캐시되며, 아직 외부 에셋이 배치되지 않았으면 null을 반환해 폴백 렌더러가 그린다.
 */
export function requestSpriteSheet(key: string): NormalizedSpriteSheet | null {
  if (sheetCache.has(key)) return sheetCache.get(key) ?? null;
  if (!sheetInflight.has(key)) {
    const promise = (async (): Promise<NormalizedSpriteSheet | null> => {
      try {
        const res = await fetch(baseUrl(`mongol-px/${key}/manifest.json`), { cache: "no-cache" });
        if (!res.ok) {
          sheetCache.set(key, null);
          return null;
        }
        const ct = res.headers.get("content-type") ?? "";
        if (!ct.includes("json") && !ct.includes("text/plain")) {
          sheetCache.set(key, null);
          return null;
        }
        const raw = (await res.json()) as RawSpriteGenManifest;
        const candidates = [
          raw.image,
          raw.sheet,
          "sprite-sheet-alpha.png",
          "sheet.png",
        ].filter((v): v is string => Boolean(v));

        let image: HTMLImageElement | null = null;
        for (const file of candidates) {
          image = await loadImage(baseUrl(`mongol-px/${key}/${file}`));
          if (image) break;
        }
        if (!image) {
          sheetCache.set(key, null);
          return null;
        }
        const actions = normalizeActions(raw);
        const maxFrames = Math.max(1, ...Object.values(actions).map((a) => a.frames));
        const maxRow = Math.max(0, ...Object.values(actions).map((a) => a.row));
        const rows = maxRow + 1;
        const cols = raw.cols ?? maxFrames;
        const frameWidth = raw.frameWidth ?? raw.cellWidth ?? raw.cell?.[0] ?? Math.floor(image.naturalWidth / cols);
        const frameHeight = raw.frameHeight ?? raw.cellHeight ?? raw.cell?.[1] ?? Math.floor(image.naturalHeight / rows);

        const normalized: NormalizedSpriteSheet = {
          image,
          frameWidth,
          frameHeight,
          cols,
          rows,
          actions,
        };
        sheetCache.set(key, normalized);
        return normalized;
      } catch {
        sheetCache.set(key, null);
        return null;
      } finally {
        sheetInflight.delete(key);
      }
    })();
    sheetInflight.set(key, promise);
  }
  return null;
}

/**
 * 3레이어 패럴랙스 배경 비동기 로드 (`public/mongol-px/backgrounds/<areaKey>/{sky,mid,ground}.png`)
 */
export function requestParallaxLayers(areaKey: string): ParallaxLayers {
  const existing = parallaxCache.get(areaKey);
  if (existing) return existing;
  const empty: ParallaxLayers = { sky: null, mid: null, ground: null, seamless: null, backdrop: null };
  parallaxCache.set(areaKey, empty);
  if (!parallaxInflight.has(areaKey)) {
    parallaxInflight.add(areaKey);
    void Promise.all([
      loadImage(baseUrl(`mongol-px/backgrounds/${areaKey}/sky.png`)),
      loadImage(baseUrl(`mongol-px/backgrounds/${areaKey}/mid.png`)),
      loadImage(baseUrl(`mongol-px/backgrounds/${areaKey}/ground.png`)),
      loadImage(baseUrl(`mongol-px/backgrounds/${areaKey}/seamless.png`)),
      loadImage(baseUrl(`mongol-px/backgrounds/${areaKey}/backdrop.png`)),
    ]).then(([sky, mid, ground, seamless, backdrop]) => {
      parallaxCache.set(areaKey, { sky, mid, ground, seamless, backdrop });
      parallaxInflight.delete(areaKey);
    });
  }
  return empty;
}

/**
 * Canvas 2D에 정규화된 스프라이트 시트의 한 프레임을 픽셀 선명하게 그린다.
 */
export function drawSpriteSheetFrame(
  ctx: CanvasRenderingContext2D,
  sheet: NormalizedSpriteSheet,
  actionName: string,
  elapsedSec: number,
  cx: number,
  footY: number,
  scale: number,
  flipX: boolean,
): boolean {
  const action = sheet.actions[actionName] ?? sheet.actions.idle;
  if (!action) return false;
  const rawIndex = Math.floor(elapsedSec * action.fps);
  const frameIndex = action.loop
    ? ((rawIndex % action.frames) + action.frames) % action.frames
    : Math.min(action.frames - 1, Math.max(0, rawIndex));

  const sx = frameIndex * sheet.frameWidth;
  const sy = action.row * sheet.frameHeight;
  const dw = Math.round(sheet.frameWidth * scale);
  const dh = Math.round(sheet.frameHeight * scale);

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(Math.round(cx), Math.round(footY));
  if (flipX) ctx.scale(-1, 1);
  ctx.drawImage(
    sheet.image,
    sx,
    sy,
    sheet.frameWidth,
    sheet.frameHeight,
    -Math.round(dw / 2),
    -dh,
    dw,
    dh,
  );
  ctx.restore();
  return true;
}

/** 지역 ID → 외부 패럴랙스 폴더 이름 매핑 */
export const MONGOL_AREA_FOLDER: Record<string, string> = {
  meadow: "area1-steppe",
  forest: "area2-gobi",
  ruins: "area3-altai",
  volcano: "area4-karakoram",
  abyss: "area5-tengri",
};
