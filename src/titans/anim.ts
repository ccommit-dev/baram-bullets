import { assetUrl } from "../asset";
import { skinHasHero, skinHeroKind, skinTable } from "../skin/skinPack";
import { HERO_ANIM, heroFrameMs, type HeroAnimMode } from "./spriteAnim";

export const IDLE_SHEET = assetUrl("titans/character/base/hero-idle.png");
export const ATTACK_SHEET = assetUrl("titans/character/base/hero-attack.png");

/** 구매 캐릭터 스킨 — 2판 시트는 Blender 동물 옷(2026-11-19, art-gen/blender/hero_skins.py · lib/suit_kit.py), 1판 PNG 는 옛 팔레트 파생(scripts/make-character-skins.mjs) */
export const CHARACTER_SKINS = ["default", "obsidian", "dawn", "ember", "frost", "fox", "crimson", "storm", "shadow", "azure", "rose", "jade", "yisunsin", "tokugawa", "eaglehunter", "khanguard", "khatun", "windmage", "hordegen", "moonarcher", "skygeneral", "skyshaman", "herder", "spearling", "wolfscout", "herbshaman", "blackbanner", "stargazer", "caravan", "gwonyul", "qijiguang", "goldarrow", "zhugeliang", "yukimura"] as const;
export type CharacterSkinId = (typeof CHARACTER_SKINS)[number];

// 팩 이름표(texts)로 바꿔 부른다 — 도트 팩은 캐릭터마다 다른 받은 주인공이라 이름도 그 그림대로(2026-12-09)
export const CHARACTER_LABEL: Record<CharacterSkinId, string> = skinTable({
  default: "기본 모험가",
  obsidian: "흑요석 검사",
  dawn: "새벽의 무희",
  // I 코스튬 — make-character-skins.mjs가 기본 시트에서 파생한 실제 시트 (skins/hero-*-<id>.png)
  ember: "붉은 잔영",
  frost: "서리 무희",
  // 3D 캐릭터(2026-11-25) — Sketchfab 모델(MartinDL "Cartoon Character", CC BY)을 비버 풍 처리해 렌더(art-gen/blender/lib/sf_rig.py · char@fox)
  fox: "여우 모험가",
  // 2026-12-09 추가 6종(사용자: "캐릭터 종류 조금 더") — 도트 팩은 받은 주인공 넷(CC0)을 새 색으로(scripts/retro/hero-ext.mjs CHARS)
  crimson: "진홍 기사",
  storm: "폭풍 닌자",
  shadow: "그림자 무사",
  azure: "청금 기사",
  rose: "장미 방패수",
  jade: "비취 궁수",
  // 2026-12-21 사용자: "몽골 유명 장수들로 수정 · 이순신이나 도쿠가와 이에야스 같은 장수도 추가" — 바깥 장수 둘(나노바나나 3 · scripts/retro/generals.mjs)
  yisunsin: "이순신",
  tokugawa: "도쿠가와 이에야스",
  // 2026-12-28 사용자: "등급별 리소스 추가 · 캐릭터는 UR, SSSR 조금 더" — 등급표 시안의 초원 전사 여덟(나노바나나 3 · scripts/retro/generals.mjs)
  eaglehunter: "독수리 사냥꾼",
  khanguard: "칸의 근위창수",
  khatun: "진홍 카툰",
  windmage: "바람 술사",
  hordegen: "황금 대군 장수",
  moonarcher: "달빛 궁수",
  skygeneral: "천상 장군",
  skyshaman: "하늘 무당",
  // 2026-12-28 사용자: "캐릭터 UR SR, R 더만들어줘" — 아래 등급을 둘씩 채운다(R 초원 목동 · 견습 창병, SR 늑대털 척후 · 약초 무녀, UR 흑기 장군 · 별점 술사)
  herder: "초원 목동",
  spearling: "견습 창병",
  wolfscout: "늑대털 척후",
  herbshaman: "약초 무녀",
  blackbanner: "흑기 장군",
  stargazer: "별점 술사",
  // 2026-12-30 사용자: "캐릭터도 UR, SR 개수가 너무 없어 마저 추가" · "조선 일본 중국 장수도 넣어도되" — SR · UR 셋씩(초원 하나 + 장수 둘)
  caravan: "대상 호위병",
  gwonyul: "권율",
  qijiguang: "척계광",
  goldarrow: "황금 화살 칸비",
  zhugeliang: "제갈량",
  yukimura: "사나다 유키무라",
});

/** 캐릭터를 얻는 길 (2026-12-09, 사용자: "상점에서 사거나 뽑기로 얻거나 콘텐츠에서 해금되게") — 실결제(paid)는 예전 char-* 상품 그대로,
 *  새 길은 모두 보석 · 진행으로 준다(환불 회수 대상 아님). 해금 조건 값은 titans/characterUnlock.ts */
export type CharacterAcquire = { kind: "start" } | { kind: "paid" } | { kind: "gems"; cost: number } | { kind: "gacha"; weight: number } | { kind: "unlock" };
export const CHARACTER_ACQUIRE: Record<CharacterSkinId, CharacterAcquire> = {
  default: { kind: "start" },
  obsidian: { kind: "paid" }, dawn: { kind: "paid" }, ember: { kind: "paid" }, frost: { kind: "paid" },
  fox: { kind: "gems", cost: 60 }, crimson: { kind: "gems", cost: 90 },
  shadow: { kind: "gacha", weight: 45 }, azure: { kind: "gacha", weight: 35 }, rose: { kind: "gacha", weight: 20 },
  storm: { kind: "unlock" }, jade: { kind: "unlock" },
  yisunsin: { kind: "gems", cost: 150 }, tokugawa: { kind: "gems", cost: 150 },
  // 2026-12-28 등급표 시안 여덟 — 보석 값은 등급대로(SSSR 120 · UR 150 · UUR 200), 뽑기에도 낮은 확률로 나온다(characterUnlock GACHA_POOL)
  eaglehunter: { kind: "gems", cost: 120 }, khanguard: { kind: "gems", cost: 120 }, khatun: { kind: "gems", cost: 120 }, windmage: { kind: "gems", cost: 120 },
  hordegen: { kind: "gems", cost: 150 }, moonarcher: { kind: "gems", cost: 150 },
  skygeneral: { kind: "gems", cost: 200 }, skyshaman: { kind: "gems", cost: 200 },
  // 2026-12-28 R · SR 넷은 뽑기 캐릭터(목동 · 창병 · 척후 · 무녀 — 그림자 · 청금 · 장미와 같은 길), UR 둘은 보석 150(황금 대군 장수 · 달빛 궁수와 같은 값)
  herder: { kind: "gacha", weight: 20 }, spearling: { kind: "gacha", weight: 18 }, wolfscout: { kind: "gacha", weight: 12 }, herbshaman: { kind: "gacha", weight: 10 },
  blackbanner: { kind: "gems", cost: 150 }, stargazer: { kind: "gems", cost: 150 },
  // 2026-12-30 SR 셋은 뽑기, UR 셋은 보석 150(흑기 장군 · 별점 술사와 같은 값)
  caravan: { kind: "gacha", weight: 9 }, gwonyul: { kind: "gacha", weight: 8 }, qijiguang: { kind: "gacha", weight: 8 },
  goldarrow: { kind: "gems", cost: 150 }, zhugeliang: { kind: "gems", cost: 150 }, yukimura: { kind: "gems", cost: 150 },
};
/** 팩에 그림이 없을 때(팩 끔) 빌려 입는 기존 스킨 — 새 6종은 기본 그림(1.7MB/종)을 따로 두지 않는다 */
const BASE_LOOK: Partial<Record<CharacterSkinId, CharacterSkinId>> = { crimson: "ember", storm: "obsidian", shadow: "obsidian", azure: "frost", rose: "dawn", jade: "frost", yisunsin: "obsidian", tokugawa: "frost",
  eaglehunter: "frost", khanguard: "frost", khatun: "obsidian", windmage: "obsidian", hordegen: "frost", moonarcher: "frost", skygeneral: "obsidian", skyshaman: "obsidian",
  herder: "frost", spearling: "frost", wolfscout: "obsidian", herbshaman: "obsidian", blackbanner: "obsidian", stargazer: "obsidian",
  caravan: "frost", gwonyul: "obsidian", qijiguang: "obsidian", goldarrow: "obsidian", zhugeliang: "obsidian", yukimura: "frost" };

/** 보석으로 사는 3D 캐릭터 (2026-11-25, 사용자: "주인공 캐릭터 상품 추가" → "보석으로 판매") — 실결제 상품(char-*)이 아니다. 2026-12-09 부터 패시브 · 고유 스킬이 붙는다(titans/characterKit).
 * 남의 리그라 손 앵커가 따로(equipment/charAnchors.ts) · 탈것 위 시트 없음(타지 않는다 — 탈것 효과는 그대로) · 입는 파츠는 그리지 않는다 */
export const CHARACTER_GEM_COST: Partial<Record<CharacterSkinId, number>> = Object.fromEntries(Object.entries(CHARACTER_ACQUIRE).flatMap(([id, a]) => (a.kind === "gems" ? [[id, a.cost]] : [])));
// 3D 모델 캐릭터는 여우 하나 — 예전엔 "보석 값이 있으면 3D" 로 읽어, 보석 캐릭터를 늘리면 타지 못하고 손 앵커가 바뀌었다
export const isModelCharacter = (character: string | undefined): boolean => character === "fox";
/** 탈것 위 시트가 있는가 — 3D 여우는 없었지만, 2026-12-14 초원 전사 팩(c2af5530)이 여우에게도 탄 시트 넷을 무기마다 준다.
 *  예전 규칙(여우는 안 탄다)이 남아 장비창 · 마이페이지에서 여우만 탈것 없이 서 있었다(2026-12-18, 사용자: "캐릭터 변경시에도 전체다 애니메이션 자연스러워야") */
export const canRide = (character: string | undefined): boolean => !isModelCharacter(character) || skinHasHero(`ride-idle-${character}`);
/** 주인공이 탈것 위에 앉아 보이는가 — 탄 시트가 없는 캐릭터(팩 없는 3D 여우)는 걸어 다닌다 */
export const ridesVisually = (character: string | undefined, mounted: boolean): boolean => mounted && canRide(character);

const isSkin = (character: string) => character !== "default" && (CHARACTER_SKINS as readonly string[]).includes(character);
/** 시트 이름표(idle · ride-attack-bow …)에 붙일 캐릭터 — 팩이 그 캐릭터 그림을 안 주면 BASE_LOOK 으로 */
const lookFor = (character: string, stem: string): string => { const b = BASE_LOOK[character as CharacterSkinId]; return b && !skinHasHero(`${stem}-${character}`) ? b : character; };
/** 주인공 시트 — 애니메이션 2판(2026-10-19)이면 대기 6 · 걷기 6 · 공격 8칸 webp(스킨은 make-character-skins --anim2 파생), 아니면 1판 4칸 PNG */
/** 무기별 공격 시트가 있는 무기 (2026-10-27, 사용자: "활·지팡이 동작 — 몸 전체가 활을 당기거나 지팡이를 드는 동작") — 창 찌르기 · 활 당기기 · 지팡이 들어 내뻗기.
 * art-gen/blender/anim2.py HERO_WEAPON_ATTACK → render_anim2 hero-<무기> → assemble-anim2 → hero-attack-<무기>[-스킨].webp. 검은 hero-attack */
export const HERO_WEAPON_SHEETS = ["spear", "bow", "staff"] as const;
export type HeroWeaponSheet = (typeof HERO_WEAPON_SHEETS)[number];
export const hasWeaponSheet = (kind: string | undefined): kind is HeroWeaponSheet => (HERO_WEAPON_SHEETS as readonly string[]).includes(kind ?? "");
/** 스킨 캐릭터의 대기 · 걷기 · 탄 시트 무기 이름표 — 팩이 그 캐릭터 무기별 그림을 줄 때만(2026-12-09 사용자: "캐릭터에 무기를 갈아꼇는데 변경안되는 현상".
 *  도트 팩은 캐릭터마다 칼 · 창 · 활 · 지팡이 든 시트를 따로 굽는다 — scripts/retro/hero-weapons.mjs). 팩이 없으면 예전처럼 무기 없는 이름 */
const skinWeapon = (stem: string, weaponKind: string | undefined, character: string): string => (weaponKind && skinHasHero(`${stem}-${weaponKind}-${character}`) ? `-${weaponKind}` : "");
export function sheetFor(character: string, mode: HeroAnimMode, weaponKind?: string): string {
  character = lookFor(character, mode === "attack" && hasWeaponSheet(weaponKind) ? `attack-${weaponKind}` : mode);
  if (HERO_ANIM) return assetUrl(`titans/anim/hero/hero-${mode}${mode === "attack" ? (hasWeaponSheet(weaponKind) ? `-${weaponKind}` : "") : isSkin(character) ? skinWeapon(mode, weaponKind, character) : skinHeroKind(mode, weaponKind)}${isSkin(character) ? `-${character}` : ""}.webp`);
  const m = mode === "walk" ? "idle" : mode;
  if (isSkin(character)) return assetUrl(`titans/character/skins/hero-${m}-${character}.png`);
  return m === "attack" ? ATTACK_SHEET : IDLE_SHEET;
}
/** 탈것 위 주인공 시트 — 앉은 자세. 스킨은 같은 팔레트 파생 */
export function rideSheetFor(character: string, mode: HeroAnimMode, weaponKind?: string): string {
  character = lookFor(character, `ride-${mode}${mode === "attack" && hasWeaponSheet(weaponKind) ? `-${weaponKind}` : ""}`);
  return assetUrl(`titans/anim/hero/hero-ride-${mode}${mode === "attack" ? (hasWeaponSheet(weaponKind) ? `-${weaponKind}` : "") : isSkin(character) ? skinWeapon(`ride-${mode}`, weaponKind, character) : skinHeroKind(`ride-${mode}`, weaponKind)}${isSkin(character) ? `-${character}` : ""}.webp`);
}
/** 주인공 초상(머리~가슴 정사각, scripts/make-hero-portrait.mjs) — 마이페이지 · 스킬 연계 · 순위 아이콘. 1:2 칸 시트를 정사각에 늘리면 납작했다 (2026-10-19) */
export function heroPortrait(): string {
  return HERO_ANIM ? assetUrl("titans/anim/hero/hero-portrait.webp") : IDLE_SHEET;
}
export const SPRITE_FRAME_COUNT = 4;
/**
 * idle 시트의 4프레임은 자세가 아니라 AI 생성 특유의 미세한 그림 차이다.
 * 150ms로 돌리면 머리카락·얼굴 디테일이 잘게 떨려 보이는 "보일링" 현상이 난다.
 * 240ms면 호흡하는 미묘한 움직임으로 읽힌다.
 */
export const IDLE_FRAME_MS = 240;
/** 공격 한 번 길이 — 2판은 8칸 480ms(anim-layout.json) */
export const ATTACK_CLIP_MS = HERO_ANIM ? Math.round(heroFrameMs("attack") * 8) : 420;

/** 고른 캐릭터 · 무기의 시트를 미리 받아 둔다 — 장비는 다음 몬스터에서 바뀌니(TitansGame appliedLook) 그때 빈 칸 없이 갈아 끼우게 (2026-12-09 무기 바꿔 들기) */
//   탄 시트는 탈것을 낀 때만 받는다 — 예전엔 ridesVisually(character, true) 로 물어 탈것 없는 사람도 탄 시트 3장을 더 받았다.
//   쥔 시트는 12장까지(오래된 것부터 놓는다, spriteAnim warmSheets 와 같은 상한) — 캐릭터 · 무기를 바꿔 볼수록 풀린 그림이 쌓여 웹뷰가 꺼질 수 있었다(2026-12-18 점검 1/7)
const heldLook = new Map<string, HTMLImageElement>();
const HELD_LOOK_MAX = 12;
export function preloadHeroLook(character: string, weaponKind: string | undefined, mounted: boolean): void {
  if (!HERO_ANIM || typeof Image === "undefined") return;
  const modes = ["idle", "walk", "attack"] as const;
  for (const src of [...modes.map((m) => sheetFor(character, m, weaponKind)), ...(ridesVisually(character, mounted) ? modes.map((m) => rideSheetFor(character, m, weaponKind)) : [])]) {
    const held = heldLook.get(src);
    if (held) { heldLook.delete(src); heldLook.set(src, held); continue; }   // 다시 쓰면 맨 뒤로 — 지금 입은 모습이 먼저 밀려나지 않게
    const img = new Image();
    img.decoding = "async";
    img.src = src;
    void img.decode?.().catch(() => {});
    heldLook.set(src, img);
    while (heldLook.size > HELD_LOOK_MAX) heldLook.delete(heldLook.keys().next().value as string);
  }
}
/** 미리 받은 주인공 시트 — 참조를 쥐고 있어야 풀어 둔 그림이 바로 버려지지 않는다 (2026-10-19) */
const heldSheets: HTMLImageElement[] = [];
export function preloadTitanSheets(): void {
  if (heldSheets.length) return;
  for (const src of HERO_ANIM ? (["idle", "walk", "attack"] as const).map((m) => sheetFor("default", m)) : [IDLE_SHEET, ATTACK_SHEET]) {
    const img = new Image();
    img.decoding = "async";
    img.src = src;
    void img.decode?.().catch(() => {});
    heldSheets.push(img);
  }
}
