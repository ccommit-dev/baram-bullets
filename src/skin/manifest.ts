/**
 * 스킨 팩 manifest — 형식은 docs/SKIN_PACK.md. 팩 폴더는 public/skinpacks/<id>/, 목록은 public/skinpacks/index.json.
 * 이 파일은 순수 함수만(브라우저 · DOM 없음): 읽은 JSON 을 고르고, 게임 경로 → 팩 그림 대응을 푼다.
 */

/** 시트 칸 배치. 여러 줄(동료 · 몬스터 · 대장)은 actions, 한 줄(주인공 · 이펙트)은 frames */
export type SkinLayout = {
  /** 한 칸의 픽셀 크기 [가로, 세로] */
  cell: [number, number];
  /** 한 줄의 칸 수(여러 줄 시트). 없으면 actions 의 frames 중 가장 큰 값 */
  cols?: number;
  /** 동작 → 줄 · 칸 수. 없는 동작은 idle 로 대신한다 */
  actions?: Record<string, { row: number; frames: number }>;
  /** 한 줄 시트의 칸 수 */
  frames?: number;
  /** 발 앵커 — 칸 안 비율 [x, y] (0~1, 왼쪽 위 기준). 게임 발 자리에 맞춰 놓는다 */
  feet: [number, number];
  /** 손 앵커(주인공만) — 칸 안 비율 [x, y]. 있으면 발 ~ 손 세로 거리로 크기를 맞춘다(무기가 손에 오게) */
  hand?: [number, number];
  /** 추가 배율(1 = 칸 세로를 게임 칸 세로에 맞춤) */
  scale?: number;
};

export type SkinEntry = { src: string; layout?: SkinLayout };
export type SkinCategory = "hero" | "allies" | "monsters" | "bosses" | "effects" | "tiles";
export const SKIN_CATEGORIES: readonly SkinCategory[] = ["hero", "allies", "monsters", "bosses", "effects", "tiles"];

export type SkinManifest = {
  format: 1;
  id: string;
  name: string;
  author?: string;
  /** 분류마다 기본 칸 배치(항목의 layout 이 우선). 없으면 게임 그림과 같은 배치로 보고 그대로 쓴다 */
  layouts: Partial<Record<"hero" | "ally" | "monster" | "boss" | "effect", SkinLayout>>;
  hero: Record<string, SkinEntry>;
  allies: Record<string, SkinEntry>;
  monsters: Record<string, SkinEntry>;
  bosses: Record<string, SkinEntry>;
  effects: Record<string, SkinEntry>;
  tiles: Record<string, SkinEntry>;
  /** 게임 경로(public/ 아래) → 팩 파일. 위 분류에 없는 그림(아이콘 · 배경 등)을 바꾸는 탈출구 */
  files: Record<string, string>;
  /** 주인공을 바꿀 때 입는 장비 겹 그림(titans/anim/hero-gear)을 숨긴다 — 기본 주인공 몸에 맞춘 그림이라 */
  hideHeroGear?: boolean;
  /** 손에 드는 무기 겹 그림(.equipment-weapon-alt · 캔버스 drawHeldWeapon)을 숨긴다 — 팩 주인공이 무기를 그림 안에 들고 있을 때 */
  hideHeroWeapon?: boolean;
  /** 낮은 해상도 도트 팩 — 키울 때 번지지 않게 최근접으로 그린다(html.skin-pixelated · 캔버스 smoothing 끔) */
  pixelated?: boolean;
  /** "dot" 이면 창 · 단추 · 막대도 도트로(html.skin-ui-dot · src/ui/dotUi.css) */
  uiTheme?: "dot";
  /** 주민 NPC → 4칸 시트(40² · 숨 둘 · 깜박임 · 여분). skin/VillageNpcs */
  npcs: Record<string, string>;
  /** 무기 → 직업 이름(주인공 명패) */
  jobs: Record<string, string>;
  /** 게임 안 이름 → 팩 이름. 긴 것부터 바꾼다 */
  texts: Record<string, string>;
};

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const isPair = (v: unknown): v is [number, number] => Array.isArray(v) && v.length === 2 && isNum(v[0]) && isNum(v[1]);
/** 팩 안 상대 경로만 — 상위 폴더 · 절대 경로 · URL 은 받지 않는다 */
export const safeRel = (p: unknown): p is string => typeof p === "string" && p.length > 0 && !/^[a-z]+:|^\/|\\|(^|\/)\.\.(\/|$)/i.test(p);

function readLayout(v: unknown, where: string, errors: string[]): SkinLayout | undefined {
  if (v === undefined) return undefined;
  const o = v as Record<string, unknown>;
  if (!o || typeof o !== "object") { errors.push(`${where}: layout 이 객체가 아니에요`); return undefined; }
  if (!isPair(o.cell) || o.cell[0] <= 0 || o.cell[1] <= 0) { errors.push(`${where}: cell [가로, 세로] 가 필요해요`); return undefined; }
  if (!isPair(o.feet)) { errors.push(`${where}: feet [x, y] 가 필요해요`); return undefined; }
  const out: SkinLayout = { cell: o.cell, feet: o.feet };
  if (o.hand !== undefined) { if (isPair(o.hand)) out.hand = o.hand; else errors.push(`${where}: hand 는 [x, y]`); }
  if (o.scale !== undefined) { if (isNum(o.scale) && o.scale > 0) out.scale = o.scale; else errors.push(`${where}: scale 은 양수`); }
  if (o.cols !== undefined) { if (isNum(o.cols) && o.cols >= 1) out.cols = Math.floor(o.cols); else errors.push(`${where}: cols 는 1 이상`); }
  if (o.frames !== undefined) { if (isNum(o.frames) && o.frames >= 1) out.frames = Math.floor(o.frames); else errors.push(`${where}: frames 는 1 이상`); }
  if (o.actions !== undefined) {
    const acts: Record<string, { row: number; frames: number }> = {};
    for (const [k, a] of Object.entries((o.actions ?? {}) as Record<string, { row?: unknown; frames?: unknown }>)) {
      if (a && isNum(a.row) && a.row >= 0 && isNum(a.frames) && a.frames >= 1) acts[k] = { row: Math.floor(a.row), frames: Math.floor(a.frames) };
      else errors.push(`${where}: actions.${k} 에 row · frames 가 필요해요`);
    }
    out.actions = acts;
  }
  if (!out.actions && !out.frames) errors.push(`${where}: actions(여러 줄) 나 frames(한 줄) 중 하나가 필요해요`);
  return out;
}

/** JSON → manifest. 틀린 항목은 errors 에 적고 빼 둔다(나머지는 쓴다 — 없는 항목은 기본 그림) */
export function parseManifest(raw: unknown, expectId?: string): { manifest: SkinManifest | null; errors: string[] } {
  const errors: string[] = [];
  const o = raw as Record<string, unknown>;
  if (!o || typeof o !== "object") return { manifest: null, errors: ["manifest 가 JSON 객체가 아니에요"] };
  if (o.format !== 1) errors.push(`format 은 1 이어야 해요 (받은 값: ${String(o.format)})`);
  if (typeof o.id !== "string" || !/^[a-z0-9][a-z0-9_-]*$/.test(o.id)) return { manifest: null, errors: [...errors, "id 는 영문 소문자 · 숫자 · - · _"] };
  if (expectId && o.id !== expectId) errors.push(`id(${o.id}) 가 폴더 이름(${expectId}) 과 달라요`);
  const m: SkinManifest = { format: 1, id: o.id, name: typeof o.name === "string" && o.name ? o.name : o.id, layouts: {}, hero: {}, allies: {}, monsters: {}, bosses: {}, effects: {}, tiles: {}, files: {}, npcs: {}, jobs: {}, texts: {} };
  if (typeof o.author === "string") m.author = o.author;
  if (o.hideHeroGear === true) m.hideHeroGear = true;
  if (o.hideHeroWeapon === true) m.hideHeroWeapon = true;
  if (o.pixelated === true) m.pixelated = true;
  if (o.uiTheme === "dot") m.uiTheme = "dot";
  for (const [id, src] of Object.entries((o.npcs ?? {}) as Record<string, unknown>)) { if (safeRel(src)) m.npcs[id] = src; else errors.push(`npcs.${id}: src`); }
  for (const k of ["jobs", "texts"] as const) for (const [a, b] of Object.entries((o[k] ?? {}) as Record<string, unknown>)) { if (a && typeof b === "string" && b) m[k][a] = b; else errors.push(`${k}.${a}: 글자여야 해요`); }
  const lay = (o.layouts ?? {}) as Record<string, unknown>;
  for (const k of ["hero", "ally", "monster", "boss", "effect"] as const) { const l = readLayout(lay[k], `layouts.${k}`, errors); if (l) m.layouts[k] = l; }
  for (const cat of SKIN_CATEGORIES) {
    for (const [id, v] of Object.entries((o[cat] ?? {}) as Record<string, unknown>)) {
      const where = `${cat}.${id}`;
      const src = typeof v === "string" ? v : (v as { src?: unknown })?.src;
      if (!safeRel(src)) { errors.push(`${where}: src 가 팩 안 상대 경로가 아니에요`); continue; }
      const layout = typeof v === "object" && v ? readLayout((v as { layout?: unknown }).layout, `${where}.layout`, errors) : undefined;
      m[cat][id] = layout ? { src, layout } : { src };
    }
  }
  for (const [gamePath, src] of Object.entries((o.files ?? {}) as Record<string, unknown>)) {
    if (!safeRel(gamePath) || !safeRel(src)) { errors.push(`files.${gamePath}: 두 경로 모두 상대 경로여야 해요`); continue; }
    m.files[gamePath] = src;
  }
  return { manifest: m, errors };
}

/** 분류 → 기본 layout 키 */
const LAYOUT_KEY: Record<SkinCategory, keyof SkinManifest["layouts"] | null> = { hero: "hero", allies: "ally", monsters: "monster", bosses: "boss", effects: "effect", tiles: null };

/** 팩 항목 하나 — 분류 · id(대응표 키) · 그림 · 칸 배치 */
export type Resolved = { src: string; layout?: SkinLayout; category: SkinCategory | "files"; id: string };

const HERO_RE = /^titans\/anim\/hero\/hero-(.+)\.webp$/;
const HERO_KINDS = new Set(["bow", "spear", "staff"]);

/** 주인공 파일 이름(hero- 뒤) → 팩 hero 키 후보(구체적인 것부터). 예: ride-attack-bow-frost → ride-attack-bow-frost, ride-attack-bow, ride-attack */
export function heroKeyCandidates(stem: string): string[] {
  if (stem === "portrait") return ["portrait"];
  const parts = stem.split("-");
  const ride = parts[0] === "ride";
  const rest = ride ? parts.slice(1) : parts;
  const mode = rest[0];
  let kind: string | undefined, skin: string | undefined;
  for (const p of rest.slice(1)) { if (!kind && HERO_KINDS.has(p)) kind = p; else skin = skin ? `${skin}-${p}` : p; }
  const pre = ride ? "ride-" : "";
  const out = [stem];
  if (kind && skin) out.push(`${pre}${mode}-${kind}`);
  if (kind || skin) out.push(`${pre}${mode}`);
  return [...new Set(out)];
}
/** 주인공 시트 종류 — 칸 폭이 공격(470)과 나머지(377)로 다르다 */
export function heroSheetOf(stem: string): { sheet: string; ride: boolean } {
  const parts = stem.split("-");
  const ride = parts[0] === "ride";
  return { sheet: (ride ? parts[1] : parts[0]) ?? "idle", ride };
}

/** 게임 경로(public/ 아래, 앞 / 없음) → 팩 항목. 없으면 null(기본 그림) */
export function resolveEntry(m: SkinManifest, path: string): Resolved | null {
  const pick = (cat: SkinCategory, id: string): Resolved | null => {
    const e = m[cat][id];
    if (!e) return null;
    const lk = LAYOUT_KEY[cat];
    return { src: e.src, layout: e.layout ?? (lk ? m.layouts[lk] : undefined), category: cat, id };
  };
  const exact = m.files[path];
  if (exact) return { src: exact, category: "files", id: path };
  let r: RegExpMatchArray | null;
  if ((r = path.match(HERO_RE))) {
    const stem = r[1];
    for (const k of heroKeyCandidates(stem)) { const hit = pick("hero", k); if (hit) return hit; }
    return null;
  }
  if ((r = path.match(/^titans\/anim\/allies\/([\w-]+)\.webp$/))) return pick("allies", r[1]);
  if ((r = path.match(/^titans\/anim\/monsters\/([\w-]+)\.webp$/))) return pick("monsters", r[1]);
  if ((r = path.match(/^titans\/anim\/monsters-hd\/([\w-]+)\.webp$/))) return pick("bosses", r[1]);
  if ((r = path.match(/^titans\/fx\/([\w-]+)\.webp$/))) return pick("effects", r[1]);
  if ((r = path.match(/^titans\/backgrounds\/([\w-]+)\.webp$/))) return pick("tiles", r[1]);
  return null;
}

/** 팩이 그림을 대주는 게임 경로 패턴(목록 · 검사용) */
export function entryCount(m: SkinManifest): number {
  return SKIN_CATEGORIES.reduce((n, c) => n + Object.keys(m[c]).length, 0) + Object.keys(m.files).length;
}
