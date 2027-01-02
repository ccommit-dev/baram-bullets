/**
 * 스킨 팩 켬/끔 — 켜면 기본 그림 대신 팩 폴더(public/skinpacks/<id>/)의 그림을 쓴다. 형식: docs/SKIN_PACK.md
 *
 * 흐름(그림체 · ui/artStyle 과 같은 방식):
 *   설정에서 켬 → manifest.json 을 받아 확인 → localStorage 에 id · manifest 를 적고 다시 불러온다.
 *   부팅 → assetUrl(동기)이 적어 둔 manifest 로 경로를 바꾼다. 맨 위 모듈(배경 표 등)도 같은 값을 본다.
 *   main → prepareSkinPack(): manifest 새로 받기(바뀌었으면 적고 한 번 다시 불러옴) · 칸 배치가 다른 시트를 게임 배치로 다시 짬 ·
 *          CSS 의 url() 도 같은 표로 바꿈. 이게 끝난 뒤 첫 그리기.
 * 팩이 대주지 않는 그림은 그대로 기본 그림이다. 팩이 꺼져 있으면 아무것도 하지 않는다(받지도 않는다).
 *
 * 기본값(2026-12-02, 사용자 "디폴트를 … 수정"): 저장된 값이 없는 첫 실행은 레트로 도트 팩(DEFAULT_SKIN_PACK)으로 켠다.
 *   그 팩의 manifest 는 번들에 넣어 두어(아래 import) 첫 실행도 다시 불러오기 없이 처음부터 팩 그림이다.
 *   끔은 "off" 로 적어 둔다(값이 없는 것과 구별). 예전 판에서 열어 본 기기(값 없음 · 끔)는 KEY_DEFAULT 버전 키로 한 번만 기본 팩으로 옮기고,
 *   그 뒤 사용자가 고른 값(끔 · 다른 팩)은 그대로 둔다.
 */
import { parseManifest, resolveEntry, type Resolved, type SkinManifest } from "./manifest";
import DEFAULT_MANIFEST from "../../public/skinpacks/retro/manifest.json";
import { canonicalAsset } from "../ui/artStyle";
import { TOSS_BUILD } from "../game/tossBuild";

/** 처음 켰을 때의 팩 — 위 import 와 같은 팩이어야 한다 */
export const DEFAULT_SKIN_PACK = "retro";
/** 기본 팩으로 옮기기 버전 — 기본값을 다시 바꿔 모든 기기를 한 번 더 옮길 때만 올린다 */
const DEFAULT_VERSION = "1";

const KEY_ID = "dodgebullets:skin-pack";
const KEY_MANIFEST = "dodgebullets:skin-pack-manifest";
const KEY_RELOADED = "dodgebullets:skin-pack-reloaded";
const KEY_DEFAULT = "dodgebullets:skin-pack-default";
const OFF = "off";
/** manifest 글을 비교할 꼴로(줄바꿈 · 들여쓰기 무시) */
const canon = (raw: string): string => { try { return JSON.stringify(JSON.parse(raw)); } catch { return raw; } };
const BLANK = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

export type SkinPackInfo = { id: string; name: string };
type State = { id: string; manifest: SkinManifest; raw: string };

const BASE = () => import.meta.env.BASE_URL;
export const skinPackDir = (id: string) => `${BASE()}skinpacks/${id}/`;
export const skinFile = (id: string, src: string) => BASE() + canonicalAsset(`skinpacks/${id}/${src}`);

let state: State | null | undefined;
/** 다시 짠 시트: "분류:id" → blob URL (실패면 null = 기본 그림) */
const repacked = new Map<string, string | null>();
let prepared = false;

const lsGet = (k: string): string | null => { try { return localStorage.getItem(k); } catch { return null; } };
const lsSet = (k: string, v: string | null) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* 저장 못 하면 이번만 */ } };

/** 첫 실행 · 예전 판 기기 → 기본 팩(한 번만). 고른 팩(끔이 아닌 다른 id)은 그대로 */
function migrateDefault(): void {
  if (lsGet(KEY_DEFAULT) === DEFAULT_VERSION) return;
  const cur = lsGet(KEY_ID);
  if (!cur || cur === OFF) { lsSet(KEY_ID, DEFAULT_SKIN_PACK); lsSet(KEY_MANIFEST, JSON.stringify(DEFAULT_MANIFEST)); }
  lsSet(KEY_DEFAULT, DEFAULT_VERSION);
}

function load(): State | null {
  if (state !== undefined) return state;
  state = null;
  if (typeof localStorage === "undefined") return state;
  migrateDefault();
  // 토스판은 기본 팩을 끌 수 없다 — 팩이 대신하는 원래 그림을 번들에서 뺐다(game/tossBuild · scripts/toss-slim.mjs)
  const id = TOSS_BUILD ? DEFAULT_SKIN_PACK : lsGet(KEY_ID);
  const raw = id && id !== OFF ? (TOSS_BUILD && lsGet(KEY_ID) !== DEFAULT_SKIN_PACK ? JSON.stringify(DEFAULT_MANIFEST) : lsGet(KEY_MANIFEST)) : null;
  if (id && raw) {
    try { const { manifest } = parseManifest(JSON.parse(raw), id); if (manifest) state = { id, manifest, raw }; } catch { state = null; }
  }
  return state;
}

/** 팩이 낮은 해상도 도트라 최근접으로 키워야 하는가(manifest pixelated) */
export function skinPixelated(): boolean { return !!load()?.manifest.pixelated; }
/** 팩 주인공이 무기를 그림 안에 들고 있어 손 무기 겹 그림을 숨기는가(manifest hideHeroWeapon) */
export function skinHidesHeroWeapon(): boolean { return !!load()?.manifest.hideHeroWeapon; }
/** html.skin-pixelated · skin-hide-hero-weapon — 첫 그리기 전에 부른다(main · ui/pixelMode.css) */
export function applySkinClass(): void {
  if (typeof document !== "undefined") document.documentElement.classList.toggle("skin-pixelated", skinPixelated());
  if (typeof document !== "undefined") document.documentElement.classList.toggle("skin-hide-hero-weapon", skinHidesHeroWeapon());
  if (typeof document !== "undefined") document.documentElement.classList.toggle("skin-ui-dot", load()?.manifest.uiTheme === "dot");
}

let textKeys: string[] | null = null;
/** 팩 이름표(manifest texts)로 바꾼 글 — 팩이 없거나 바꿀 이름이 없으면 그대로 */
export function skinText(text: string): string {
  const t = load()?.manifest.texts;
  if (!t) return text;
  if (Object.prototype.hasOwnProperty.call(t, text)) return t[text];
  textKeys ??= Object.keys(t).sort((a, b) => b.length - a.length);
  // 한 번에 하나씩, 이미 바꾼 자리는 다시 바꾸지 않는다
  let out = "", i = 0;
  while (i < text.length) { const k = textKeys.find((x) => text.startsWith(x, i)); if (k) { out += t[k]; i += k.length; } else { out += text[i]; i += 1; } }
  return out;
}
/** 표 안의 글(한글이 든 것만)을 모두 skinText 로 — 이름표를 가진 상수 표를 읽을 때 한 번 */
export function skinTable<T>(v: T): T {
  if (!load()) return v;
  const go = (x: unknown): unknown => (typeof x === "string" ? (/[가-힣]/.test(x) ? skinText(x) : x) : Array.isArray(x) ? x.map(go) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([k, y]) => [k, go(y)])) : x);
  return go(v) as T;
}
/** 지금 무기의 직업 이름 — 팩이 정하지 않았으면 null */
export function skinJob(weaponKind: string): string | null { return load()?.manifest.jobs[weaponKind] ?? null; }
/** 공격이 아닌 동작에도 무기마다 다른 주인공 시트가 팩에 있으면 그 꼬리(-bow …), 없으면 "" */
export function skinHeroKind(stem: string, weaponKind: string | undefined): string {
  return weaponKind && load()?.manifest.hero[`${stem}-${weaponKind}`] ? `-${weaponKind}` : "";
}

/** 팩이 이 주인공 시트 이름표(idle-crimson · ride-attack-bow-jade …)를 주는가 — 팩에만 있는 캐릭터가 팩을 끄면 기존 스킨을 빌려 입는다(titans/anim.ts) */
export function skinHasHero(key: string): boolean { return !!load()?.manifest.hero[key]; }

/** 팩이 이 게임 경로의 그림을 따로 주는가 — 원래 게임에 없는 경로(무기 등급 gN)를 쓰기 전에 묻는다 */
export function skinHasFile(path: string): boolean { const f = load()?.manifest.files; return !!f && Object.prototype.hasOwnProperty.call(f, path); }
/** 주민 NPC 시트 — 팩이 없으면 null */
export function skinNpcUrl(id: string): string | null { const s = load(), src = s?.manifest.npcs[id]; return s && src ? skinPackDir(s.id) + src : null; }

export function activeSkinPack(): SkinPackInfo | null { const s = load(); return s ? { id: s.id, name: s.manifest.name } : null; }

/** 칸 배치를 가진 시트 항목인가(낱장 그림 · 초상 · files 는 아니다) — 다시 짜기 후보 */
const sheetEntry = (r: Resolved) => !!r.layout && r.category !== "tiles" && r.category !== "files" && !(r.category === "hero" && r.id === "portrait");

/** 게임 경로 → 팩 그림 URL. 팩이 없거나 대주지 않으면 null(기본 그림) — asset.ts 가 부른다 */
export function skinUrl(path: string): string | null {
  const s = load();
  if (!s) return null;
  const m = s.manifest;
  if (m.hideHeroGear && path.startsWith("titans/anim/hero-gear/") && Object.keys(m.hero).length > 0) return BLANK;
  const r = resolveEntry(m, path);
  if (!r) return null;
  if (sheetEntry(r)) {
    const k = `${r.category}:${r.id}`;
    if (repacked.has(k)) return repacked.get(k) ?? null;
    if (!prepared) return null;   // 부팅 준비 전(맨 위 모듈) — 배치를 모르니 기본 그림
  }
  return skinFile(s.id, r.src);
}

/** public/skinpacks/index.json — 고를 수 있는 팩 목록 */
export async function listSkinPacks(): Promise<SkinPackInfo[]> {
  try {
    const res = await fetch(`${BASE()}skinpacks/index.json`, { cache: "no-cache" });
    if (!res.ok) return [];
    const j = (await res.json()) as { packs?: { id?: unknown; name?: unknown }[] };
    return (j.packs ?? []).filter((p) => typeof p.id === "string" && /^[a-z0-9][a-z0-9_-]*$/.test(p.id)).map((p) => ({ id: p.id as string, name: typeof p.name === "string" ? p.name : (p.id as string) }));
  } catch { return []; }
}

async function fetchManifest(id: string): Promise<{ raw: string; manifest: SkinManifest; errors: string[] } | { status: number; error: string }> {
  try {
    const res = await fetch(`${skinPackDir(id)}manifest.json`, { cache: "no-cache" });
    if (!res.ok) return { status: res.status, error: `manifest.json 을 못 받았어요 (${res.status})` };
    const raw = await res.text();
    const { manifest, errors } = parseManifest(JSON.parse(raw), id);
    if (!manifest) return { status: 0, error: errors.join(" · ") };
    if (errors.length) console.warn(`[skin-pack] ${id}: 고칠 곳 ${errors.length}개 — 그 항목은 기본 그림`, errors);
    return { raw, manifest, errors };
  } catch (e) { return { status: 0, error: `manifest.json 을 읽지 못했어요: ${String(e).slice(0, 80)}` }; }
}

/** 팩을 켜고(id) 끈다(null). 성공하면 다시 불러온다 — 미리 읽어 둔 그림이 섞이지 않게 */
export async function setSkinPack(id: string | null, reload = true): Promise<{ ok: boolean; message: string }> {
  if (id === null) {
    lsSet(KEY_ID, OFF); lsSet(KEY_MANIFEST, null); lsSet(KEY_DEFAULT, DEFAULT_VERSION);   // 끔도 고른 값 — 다음 부팅에 기본 팩으로 돌아가지 않게
    if (reload && typeof location !== "undefined") location.reload();
    return { ok: true, message: "기본 그림으로 바꿔요" };
  }
  const got = await fetchManifest(id);
  if ("error" in got) return { ok: false, message: got.error };
  lsSet(KEY_ID, id); lsSet(KEY_MANIFEST, got.raw); lsSet(KEY_DEFAULT, DEFAULT_VERSION);
  if (reload && typeof location !== "undefined") location.reload();
  return { ok: true, message: `스킨 팩: ${got.manifest.name}` };
}

/** 설정 버튼 — 끔 → 첫 팩 → 다음 팩 … → 끔 */
export async function cycleSkinPack(): Promise<{ ok: boolean; message: string }> {
  const packs = await listSkinPacks();
  const cur = activeSkinPack();
  if (!cur && packs.length === 0) return { ok: false, message: "스킨 팩이 없어요 (public/skinpacks/index.json)" };
  const i = cur ? packs.findIndex((p) => p.id === cur.id) : -1;
  const next = i + 1 < packs.length ? packs[i + 1] : null;
  return setSkinPack(next ? next.id : null);
}

/**
 * 첫 그리기 전 준비. 팩이 꺼져 있으면 null(바로 그린다), 켜져 있으면 끝날 때 풀리는 Promise.
 * 다시 불러오기가 필요하면(manifest 가 바뀜 · 팩이 사라짐) 풀리지 않고 다시 불러온다.
 */
export function prepareSkinPack(): Promise<void> | null {
  const s = load();
  if (!s) { prepared = true; return null; }
  return (async () => {
    const fresh = await fetchManifest(s.id);
    if ("error" in fresh) {
      if (fresh.status === 404) {   // 팩 폴더가 없어졌다 — 끄고 기본 그림으로
        console.warn(`[skin-pack] ${s.id}: ${fresh.error} — 팩을 끕니다`);
        await setSkinPack(null);
        return new Promise<void>(() => {});
      }
      console.warn(`[skin-pack] ${s.id}: ${fresh.error} — 적어 둔 manifest 로 갑니다`);
    } else if (canon(fresh.raw) !== canon(s.raw)) {
      // 팩이 바뀌었다 — 적고 한 번만 다시 불러온다(맨 위 모듈이 새 표로 다시 읽도록)
      lsSet(KEY_MANIFEST, fresh.raw);
      let again = false;
      try { again = sessionStorage.getItem(KEY_RELOADED) === fresh.raw.length + ""; sessionStorage.setItem(KEY_RELOADED, fresh.raw.length + ""); } catch { again = true; }
      if (!again) { location.reload(); return new Promise<void>(() => {}); }
      state = { id: s.id, manifest: fresh.manifest, raw: fresh.raw };
    }
    const { repackAll } = await import("./repack");
    await repackAll(load()!, repacked);
    prepared = true;
    const { installSkinCss } = await import("./skinCss");
    installSkinCss();
  })();
}
