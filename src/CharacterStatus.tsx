import { CloseX } from "./ui/CloseX";
import { MOUNT_DEFS, isMountId, mountSeatShift } from "./titans/mounts";
import { mountAnimStyle } from "./titans/spriteAnim";
import { heroFrameMs, heroFrames } from "./titans/spriteAnim";
import { bootsTierOf, glovesTierOf, shieldTierOf } from "./equipment/anchors";
import { SHOULDER_DEFINITIONS } from "./equipment/shoulders";
import { useEffect, useMemo, useState, type ComponentProps, type CSSProperties } from "react";
import { loadBeatRpg } from "./game/storage";
import { skillTotal, SKILL_LABEL, type BeatRpgProgress, type SkillId } from "./beat/rpg";
import { loadForgeSave } from "./forge/storage";
import { defaultForgeSave, tierAt, type ForgeSave } from "./forge/model";
import { loadTitansSave } from "./titans/storage";
import {
  HEROES,
  defaultTitansSave,
  type TitansSave,
} from "./titans/model";
import type { SafeInsets } from "./game/toss";
import {
  progressToNextLevel,
  totalSkillMastery,
  type CharacterProgress,
  type EvolutionPath,
} from "./progression/model";
import { updateCharacterProgress } from "./progression/storage";
import {
  computeIdleYield,
  idleCapHours,
} from "./progression/idle";
import { HUNTING_AREAS, formatGold, huntingArea } from "./titans/model";
import { charLevelOf } from "./titans/characterLevel";
import { formatWallet } from "./ui/WalletBar";
import { CharacterPicker } from "./ui/CharacterPicker";
import { performRebirth, rebirthGains, rebirthWallStatus, WALL_BOSS_LOSSES } from "./progression/rebirth";
import { sfxRebirth } from "./ui/sfx";
import { LockIcon } from "./ui/LockIcon";
import { KEY_CRYSTALS, freeCrystals, treeIdleMult } from "./progression/crystalTree";
import { CrystalTreePanel } from "./ui/LegacyPanels";
import { AllyCodex, OWN_FILTERS, RelicCodex, type OwnFilter } from "./titans/CodexPanels";
import { BADGES, earnedBadgeIds } from "./progression/badges";
import {
  PET_DEFS,
  PET_HATCH_KILLS,
  PET_IDS,
  PET_IDS_BY_TIER,
  SHOP_PET_IDS,
  isShopPet,
  feedPet as feedPetOnce,
  petEffectLabel,
  petFeedCost,
  petName,
  petStageOf,
  PET_STAGE_LABEL,
  type PetId,
} from "./titans/pets";
import { petCollectionPower, starMilestoneMultiplier, starMilestoneNext, totalStars } from "./progression/collection";
import { TITLES, titleEmblem, WEAPON_SKINS, weaponSkinIcon } from "./economy/gemCatalog";
import { renderShareCard, shareCard } from "./ui/shareCard";
import { shareCardExtras } from "./ui/shareCardData";
import { sheetFor } from "./titans/anim";
import { PetArt, monsterAssetFor } from "./titans/SpriteArt";
import { bestiaryEntries, bestiaryThumb } from "./titans/bestiary";
import { assetUrl } from "./asset";
import { activeSkinPack, skinText } from "./skin/skinPack";
import { ridesVisually } from "./titans/anim";
import { THEMES, WEAPON_FX } from "./economy/cosmetics";
import { EquippedCharacter } from "./ui/EquippedCharacter";
import { weaponHuntLevel, weaponLevelName } from "./titans/weapons";
import { resonantRunesOf } from "./equipment/gearRunes";
import { ContentIcon } from "./ui/ContentIcon";
import { formatPower, unifiedPower } from "./ui/powerFormat";
import { ALLIES_ON } from "./progression/contentCut";
import { BEAT_ON } from "./beat/beatOn";
import { NAMES } from "./ui/names";

type CharacterStatusProps = {
  insets: SafeInsets;
  userHash: string;
  highScore: number;
  progress: CharacterProgress;
  refreshKey: number;
  onOpenContent: (content: "dodge" | "beat" | "forge" | "titans") => void;
  onProgressChange: (progress: CharacterProgress) => void;
  onBack: () => void;
  /** 다른 화면의 도감 단추에서 왔다 — 그 쪽을 열어 둔다 */
  initialCodex?: "monster" | "ally" | "relic" | "pet" | null;
};

export type CodexSub = "monster" | "ally" | "relic" | "pet";
// 동료 도감은 동료 콘텐츠 제외(2026-12-17, progression/contentCut) 동안 뺀다
const CODEX_SUBS: readonly (readonly [CodexSub, string])[] = ([["monster", "몬스터"], ["ally", "동료"], ["relic", "유물"], ["pet", "펫"]] as const).filter(([k]) => ALLIES_ON || k !== "ally");

/** 마이페이지 인형 — 대기 칸을 이 안에서만 넘긴다. 예전엔 칸 번호가 화면 전체 상태라 200ms마다 마이페이지 전체(숨긴 도감 · 펫 · 배지 목록까지)가
 *  다시 그려졌다(2026-12-21 점검 1/7-2). idle 은 AI 보일링이 있어 느리게 돌려야 떨림이 아닌 호흡으로 읽힌다(anim.ts · spriteAnim 칸 수 · 속도) */
function IdleHero(props: Omit<ComponentProps<typeof EquippedCharacter>, "mode" | "frame">) {
  const [frame, setFrame] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setFrame((f) => (f + 1) % heroFrames("idle")), heroFrameMs("idle"));
    return () => window.clearInterval(id);
  }, []);
  return <EquippedCharacter {...props} mode="idle" frame={frame} modes={["idle"]} />;   // 대기만 — 걷기 · 공격 시트는 받지 않는다(2026-12-22 봇 피드백)
}

export function CharacterStatus({
  insets,
  userHash,
  highScore,
  progress,
  refreshKey,
  onOpenContent,
  onProgressChange,
  onBack,
  initialCodex,
}: CharacterStatusProps) {
  const [beat, setBeat] = useState<BeatRpgProgress | null>(null);
  const [forge, setForge] = useState<ForgeSave>(() => defaultForgeSave());
  const [mypageTab, setMypageTab] = useState<"character" | "codex" | "badge">(initialCodex ? "codex" : "character");
  // 도감 일원화 (2026-11-03) — 몬스터 · 동료 · 유물 · 펫을 도감 안의 탭으로. 펫은 같은 내용의 위 칸을 없애고 여기로 옮겼다
  const [codexSub, setCodexSub] = useState<CodexSub>(initialCodex && (ALLIES_ON || initialCodex !== "ally") ? initialCodex : "monster");
  const [ownFilter, setOwnFilter] = useState<OwnFilter>("all");
  const [titans, setTitans] = useState<TitansSave>(() => defaultTitansSave());
  // 저장을 다 읽기 전엔 위 숫자가 새 계정 기본값으로 그려졌다가 바뀌었다 — 그 사이 공유하면 낮은 전투력이 카드에 찍혔다(2026-12-18 점검 1/7)
  const [loaded, setLoaded] = useState(false);
  // 사냥터 저장을 불러오기 전에는 환생 단추를 막는다 — 기본값(1층)으로 "받는 것 없음"을 보이는데 실제 지급은 저장본 층으로 했다
  const [titansLoaded, setTitansLoaded] = useState(false);
  // 대장간 저장만 실패하면 forge 가 기본값이라 낮은 전투력 · 강화 카드가 진짜처럼 보이고 공유됐다 — 따로 둔다(2026-12-22 봇 피드백)
  const [forgeLoaded, setForgeLoaded] = useState(false);
  // 읽기에 실패한 저장이 있으면 영웅 카드에 "다시 불러오기"를 남긴다 — 예전엔 토스트 2.8초 뒤 숫자가 "…"에서 멈추고 환생 · 공유가 막힌 채 다시 받을 길이 없었다(2026-12-21 점검 1/7-3)
  const [loadFailed, setLoadFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [growthMessage, setGrowthMessage] = useState("");
  const riding = ridesVisually(progress.activeCharacter, isMountId(progress.activeMount));
  // 결과 문구는 화면 아래 토스트로 2.8초 (2026-10-21, 사용자: "마이페이지 동작을 안하네") — 예전엔 위 카드 맨 아래 한 줄이라
  // 도감 · 펫 · 배지 탭(길이 1,400px)에서 누르면 결과가 화면 밖에 떠 아무 반응이 없어 보였다
  useEffect(() => {
    if (!growthMessage) return;
    const t = window.setTimeout(() => setGrowthMessage(""), 2800);
    return () => window.clearTimeout(t);
  }, [growthMessage]);
  /** I 외형: 장착 중인 무기 이펙트·전장 테마 이름 — 마이페이지 칩 + 공유 카드 서브라인 */
  const cosmeticLabels = [
    progress.equippedWeaponFx && WEAPON_FX[progress.equippedWeaponFx] ? WEAPON_FX[progress.equippedWeaponFx].name : "",
    progress.equippedTheme && THEMES[progress.equippedTheme] ? THEMES[progress.equippedTheme].name : "",
  ].filter(Boolean);
  const [rebirthConfirm, setRebirthConfirm] = useState(false);
  const [rebirthBusy, setRebirthBusy] = useState(false);
  // 환생 확인은 6초 또는 탭을 옮기면 풀린다 — 예전엔 확인 문구가 토스트로 2.8초 만에 사라지고 단추는 "정말 환생하기"로 계속 남아
  // 나중에 한 번 잘못 눌러도 사냥터가 초기화됐다(2026-12-21 점검 1/7-1)
  useEffect(() => {
    if (!rebirthConfirm) return;
    const t = window.setTimeout(() => setRebirthConfirm(false), 6000);
    return () => window.clearTimeout(t);
  }, [rebirthConfirm]);
  // 진화 계통도 환생처럼 두 번 누르기 — 한 번에 결정이 빠져 옆 단추를 잘못 누르면 되돌릴 길이 없었다(2026-12-22 봇 피드백). 6초 또는 탭을 옮기면 풀린다
  const [evoConfirm, setEvoConfirm] = useState<Exclude<EvolutionPath, "novice"> | null>(null);
  useEffect(() => {
    if (!evoConfirm) return;
    const t = window.setTimeout(() => setEvoConfirm(null), 6000);
    return () => window.clearTimeout(t);
  }, [evoConfirm]);
  useEffect(() => { setRebirthConfirm(false); setEvoConfirm(null); }, [mypageTab]);

  useEffect(() => {
    let cancelled = false;
    // 따로 받아 된 것만 쓴다 — 하나(콘텐츠에서 뺀 비트 저장 등)만 실패해도 전부 막히던 것. 비트가 꺼져 있으면 아예 읽지 않는다
    void Promise.allSettled([BEAT_ON ? loadBeatRpg(userHash) : Promise.resolve(null), loadForgeSave(userHash), loadTitansSave(userHash)]).then(
      ([nextBeat, nextForge, nextTitans]) => {
        if (cancelled) return;
        if (nextBeat.status === "fulfilled") setBeat(nextBeat.value);
        if (nextForge.status === "fulfilled") { setForge(nextForge.value); setForgeLoaded(true); }
        if (nextTitans.status === "fulfilled") { setTitans(nextTitans.value); setLoaded(true); setTitansLoaded(true); }
        const failed = [nextBeat, nextForge, nextTitans].some((r) => r.status === "rejected");
        setLoadFailed(failed);
        if (failed) setGrowthMessage("기록을 불러오지 못했습니다");
      },
    );
    return () => {
      cancelled = true;
    };
  }, [refreshKey, reloadKey, userHash]);

  const summary = useMemo(() => {
    const mastery = Math.max(beat ? skillTotal(beat.skills) : 0, totalSkillMastery(progress));
    const allies = HEROES.filter((hero) => titans.heroes[hero.id] > 0).length;
    const power = unifiedPower(progress, titans.heroes, titans.equipmentTraining.weaponMastery, mastery, forge.bestLevel);   // ui/powerFormat — 장비창 칩과 같은 식
    return { mastery, allies, combatPower: power };
  }, [beat, forge.bestLevel, progress, titans]);

  const levelProgress = progressToNextLevel(progress);
  // 사냥터 인형과 같은 무기 — 예전엔 weaponKind 를 안 넘겨 활 · 지팡이를 껴도 검을 들었다
  const heroWeaponKind = progress.equippedWeaponKind ?? "sword";
  // 장착 무기 이름 · 단계 — 검만 대장간 단계(0~15), 창 · 활 · 지팡이는 무기 강화(0~20). 예전엔 무엇을 껴도 검 이름을 찍었다 (2026-12-28 대장간 · 무기 일원화)
  const heroWeaponPlus = heroWeaponKind === "sword" ? progress.equippedWeaponLevel : progress.expeditionWeaponForge?.[heroWeaponKind] ?? 0;
  const heroWeaponName = weaponLevelName(heroWeaponKind, weaponHuntLevel(heroWeaponKind, progress.equippedWeaponLevel, progress.expeditionWeaponForge ?? {}));
  const recommendation =
    progress.enhancementMaterials < 8
      ? { title: "초원 수비전에서 강화 재료 모으기", content: "dodge" as const }
      : progress.equippedWeaponLevel < Math.min(15, progress.level)
        ? { title: "대장간에서 장착 무기 강화하기", content: "forge" as const }
        : BEAT_ON && summary.mastery < progress.level * 3
          ? { title: "비트 수련으로 스킬 숙련 올리기", content: "beat" as const }
          : { title: "사냥터에서 레벨 올리기", content: "titans" as const };

  const skills = (Object.keys(SKILL_LABEL) as SkillId[]).map((id) => ({
    id,
    label: SKILL_LABEL[id],
    level: Math.max(beat?.skills[id] ?? 0, progress.beatSkills[id]),
  }));
  const earnedBadges = earnedBadgeIds(progress);
  // 환생 리워크 (LIVEOPS §1.4): 스테이지 숫자 대신 "벽에 부딪힌 지역 수"가 조건.
  // 벽 도달은 TitansGame이 wallAreas에 기록한다 — 유저 입장에선 "2개 지역에서 한계를
  // 본 뒤 다시 태어난다"는 서사가 Stage 30보다 명확하다.
  // 지역 수 · 환생 처리는 progression/rebirth.ts (사냥터 자동 환생과 같이 쓴다)
  // 2026-12-18 손 환생은 조건 없이 — 벽은 자동 환생이 언제 도는지만 정한다. 받는 것은 이번 판에 닿은 층(titans.bestStage)으로
  const gains = rebirthGains(progress, titans.bestStage);
  const wall = rebirthWallStatus(progress, titans.stage);
  const toggleAutoRebirth = async () => {
    const next = await updateCharacterProgress(userHash, (current) => ({ ...current, autoRebirth: !current.autoRebirth }));
    onProgressChange(next);
    setGrowthMessage(next.autoRebirth ? `자동 환생 켜짐: 대장 ${WALL_BOSS_LOSSES}연패 지역 ${wall.need}곳이면 바로 환생해 1층부터 다시 오릅니다` : "자동 환생 꺼짐");
  };

  const chooseEvolution = async (path: Exclude<EvolutionPath, "novice">) => {
    // 진화 포인트는 결정으로 합쳤다(2026-11-16) — 고를 때마다 결정 KEY_CRYSTALS 개
    // 이미 고른 계통을 다시 누르면 결정만 빠져나갔다 — 바뀌는 것이 없으면 쓰지 않는다
    if (progress.evolutionPath === path) {
      setGrowthMessage("이미 고른 계통입니다.");
      return;
    }
    if (progress.rebirthCount < 1 || freeCrystals(progress) < KEY_CRYSTALS) {
      setGrowthMessage(`환생 뒤 결정 ${KEY_CRYSTALS}개로 고를 수 있습니다.`);
      return;
    }
    // 첫 탭은 비용 · 남는 결정만 보인다 — 같은 단추를 한 번 더 눌러야 쓴다
    if (evoConfirm !== path) {
      setEvoConfirm(path);
      return;
    }
    setEvoConfirm(null);
    // 잔액 · 같은 계통 확인을 저장 함수 안에서 다시 — 빠른 연타는 옛 progress 로 두 번 통과했다
    let changed = false;
    const next = await updateCharacterProgress(userHash, (current) => {
      if (current.evolutionPath === path || current.rebirthCount < 1 || freeCrystals(current) < KEY_CRYSTALS) return current;
      changed = true;
      return { ...current, evolutionPath: path, evolutionChoices: current.evolutionChoices + 1 };
    });
    onProgressChange(next);
    if (changed) setGrowthMessage("진화 계통이 적용되었습니다.");
  };

  /** 펫 장착/해제 (§1) — 액티브 패시브는 1마리만 */
  const equipPet = async (id: PetId) => {
    if ((progress.pets[id] ?? 0) <= 0) return;
    const next = await updateCharacterProgress(userHash, (current) => ({
      ...current,
      activePet: current.activePet === id ? "" : id,
    }));
    onProgressChange(next);
  };

  /** 간식 주기 — 강화석을 소비해 펫 레벨을 올린다 */
  const feedPet = async (id: PetId) => {
    const level = progress.pets[id] ?? 0;
    const cost = petFeedCost(level, petStageOf(progress.petStages, id));
    if (level <= 0 || cost === null || progress.enhancementMaterials < cost) return;
    const next = await updateCharacterProgress(userHash, (current) => feedPetOnce(current, id));
    onProgressChange(next);
    setGrowthMessage(`${PET_DEFS[id].name} Lv.${next.pets[id]}: ${PET_DEFS[id].desc} 강화`);
  };

  const rebirth = async () => {
    // 리셋이 생겼으므로 실수 방지 확인 단계
    if (!rebirthConfirm) {
      setRebirthConfirm(true);
      return;
    }
    if (rebirthBusy) return;   // 기다리는 동안 두 번 더 누르면 옛 progress 로 환생이 다시 나갔다
    setRebirthConfirm(false);
    setRebirthBusy(true);
    try {
      const r = await performRebirth(userHash, progress);   // progression/rebirth.ts — 사냥터 자동 환생과 같은 길
      sfxRebirth();
      onProgressChange(r.next);
      setTitans(r.titans);
      setGrowthMessage(r.rewarded
        ? `계승 완료: ${r.runBest}층 보상으로 출발 골드 ${formatWallet(r.startGold)}, 강화석 +${r.stones}, 결정 +${r.crystals}, 24시간 방치 2배`
        : "환생 완료 · 1층부터 다시 (보상 없음)");
    } catch {
      setGrowthMessage("환생하지 못했습니다. 다시 시도해 주세요");
    } finally {
      setRebirthBusy(false);
    }
  };

  return (
    <div
      className="character-page"
      style={{
        paddingTop: Math.max(72, insets.top + 64),
        paddingRight: Math.max(18, insets.right + 18),
        paddingBottom: Math.max(28, insets.bottom + 20),
        paddingLeft: Math.max(18, insets.left + 18),
      }}
    >
      <header className="character-header">
        <div>
          <p className="character-eyebrow">MY PAGE</p>
          <h1>마이페이지</h1>
          <p>네 콘텐츠의 성장이 하나의 캐릭터에 합산됩니다.</p>
          <button
            type="button"
            className="share-card-btn"
            disabled={!loaded || !forgeLoaded}
            onClick={() => {
              void shareCardExtras(userHash, progress).then((extras) => renderShareCard({
                ...extras,
                backdrop: huntingArea(Math.max(1, progress.titanBestStage)).background,
                headline: "모험가 기록",
                subline: `Lv.${progress.level} · 사냥터 Stage ${progress.titanBestStage}${cosmeticLabels.length ? ` · ${cosmeticLabels.join(" · ")}` : ""}`,
                power: summary.combatPower,
                titleName: progress.activeTitle ? TITLES[progress.activeTitle]?.name : undefined,
                titleColor: progress.activeTitle ? TITLES[progress.activeTitle]?.color : undefined,
                characterSheet: sheetFor(progress.activeCharacter, "idle", heroWeaponKind),   // 화면 인형과 같은 무기 시트
              })).then(async (blob) => {
                if (!blob) return;
                const result = await shareCard(blob);
                setGrowthMessage(result === "shared" ? "기록 카드를 공유했습니다" : result === "opened" ? "기록 카드를 새 탭에 열었습니다. 길게 눌러 저장하세요" : result === "shown" ? "기록 카드를 띄웠습니다. 스크린샷으로 저장하세요" : "공유를 지원하지 않는 환경입니다");
              }).catch(() => setGrowthMessage("기록 카드를 만들지 못했습니다"));
            }}
          >
            기록 카드 공유
          </button>
        </div>
        <button type="button" className="character-back" onClick={onBack}>
          사냥터로
        </button>
        <CloseX className="screen-x" onClose={onBack} />
      </header>

      <section className="character-hero-card">
        <div className="character-equipment-preview">
          {/* 탄 시트가 없는 캐릭터(팩 없는 3D 여우)는 타지 않는다(anim.ridesVisually) — 탈것 그림도 깔지 않는다 */}
          <div className={`character-equipment-facing ${riding ? "is-riding" : ""}`} style={riding && isMountId(progress.activeMount) ? (() => { const [dx, dy] = mountSeatShift(MOUNT_DEFS[progress.activeMount].art); return { "--seat-dx": `${dx}%`, "--seat-dy": `${dy}%` } as CSSProperties; })() : undefined}>
            {riding && isMountId(progress.activeMount) && <div className="hero-mount status-mount" aria-hidden="true"><i style={mountAnimStyle(MOUNT_DEFS[progress.activeMount].art, "idle")} /></div>}
            <IdleHero riding={riding} worn={progress.equippedGear} wornLevels={progress.gearSetLevels} wornRunes={resonantRunesOf(progress.equippedGear, progress.gearSetLevels, progress.gearRunes)} weaponKind={heroWeaponKind} weaponLevel={weaponHuntLevel(heroWeaponKind, progress.equippedWeaponLevel, progress.expeditionWeaponForge ?? {})} shoulder={progress.equippedShoulder} evolution={progress.evolutionPath} character={progress.activeCharacter} weaponSkin={progress.equippedWeaponSkin} gear={{ shield: shieldTierOf(progress.dodgeBestStage), gloves: glovesTierOf(titans.equipmentTraining.weaponMastery), boots: bootsTierOf(progress.towerBestFloor) }} />
          </div>
        </div>
        <div className="character-identity">
          {cosmeticLabels.length > 0 && (
            <div className="cosmetic-chips">{cosmeticLabels.map((label) => <span key={label}>{label}</span>)}</div>
          )}
          {((progress.activeTitle && TITLES[progress.activeTitle]) || (progress.equippedWeaponSkin && WEAPON_SKINS[progress.equippedWeaponSkin])) && (
            <div className="character-badges">
              {progress.activeTitle && TITLES[progress.activeTitle] && (
                <em className="character-title" style={{ "--title-c": TITLES[progress.activeTitle].color } as CSSProperties}>
                  <img className="character-title-emblem" src={titleEmblem(progress.activeTitle)} alt="" aria-hidden="true" />
                  {TITLES[progress.activeTitle].name}
                </em>
              )}
              {/* 외형 — 칭호와 같은 금빛 뱃지 언어를 쓰되 칼날 오라 색으로(2027-01-02, 사용자: "외형도 … 내정보에 반영되게 이쁘게") */}
              {progress.equippedWeaponSkin && WEAPON_SKINS[progress.equippedWeaponSkin] && (
                <em className="character-skin" style={{ "--skin-c": WEAPON_SKINS[progress.equippedWeaponSkin].aura } as CSSProperties}>
                  <img className="character-skin-emblem" src={assetUrl(weaponSkinIcon(progress.equippedWeaponSkin, heroWeaponKind, weaponHuntLevel(heroWeaponKind, progress.equippedWeaponLevel, progress.expeditionWeaponForge ?? {})))} alt="" aria-hidden="true" />
                  {WEAPON_SKINS[progress.equippedWeaponSkin].name}
                </em>
              )}
            </div>
          )}
          {(() => {
            const charLv = charLevelOf(progress);
            const charPct = charLv.need > 0 ? Math.min(100, (charLv.into / charLv.need) * 100) : 100;
            return (
              <>
                <span>캐릭터 Lv.{charLv.level} (계정 Lv.{progress.level}) · 통합 전투력</span>
                <strong>{loaded && forgeLoaded ? formatPower(summary.combatPower) : "…"}</strong>
                <small>캐릭터 EXP {charLv.into}/{charLv.need} · 계정 {levelProgress.current}/{levelProgress.required}</small>
                {loadFailed && <button type="button" className="character-reload" onClick={() => { setLoadFailed(false); setReloadKey((k) => k + 1); }}>다시 불러오기</button>}
                <i className="character-exp"><b style={{ width: `${charPct}%` }} /></i>
              </>
            );
          })()}
        </div>
        <div className="character-quick-stats">
          <span><b>{formatGold(progress.sharedCoins)}</b> 은화</span>
          <span><b>{loaded ? formatGold(titans.gold) : "…"}</b> 골드</span>
          <span><b>{progress.skillPoints}</b> 스킬 포인트</span>
        </div>
        {/* 방치 수급 — 전에는 허브 전장 위 카드에 있었다. 전투 화면이 아니라 성장 수치를 보는 곳에 둔다 (2026-09-21) */}
        {(() => {
          const perHour = computeIdleYield(progress, titans.stage, titans.skillInventory.equipped, 3600);
          const capHours = idleCapHours(progress);
          return (
            <div className="character-idle-yield">
              <span className="character-idle-head">자동 사냥 <em>시간당</em></span>
              <span className="character-idle-chips">
                <span><b>{loaded ? `+${perHour.gold.toLocaleString()}` : "…"}</b>은화</span>
                <span><b>{loaded ? `+${perHour.exp.toLocaleString()}` : "…"}</b>EXP</span>
                <span><b>{loaded ? `+${perHour.materials.toLocaleString()}` : "…"}</b>강화석</span>
              </span>
              <small>최대 {capHours}h 까지 쌓이고, 사냥터를 열면 {NAMES.idleClaim}으로 받습니다</small>
            </div>
          );
        })()}
      </section>

      <section className="legacy-growth">
        {/* 긴 세로 스크롤 대신 묶음 탭 (2026-10-08 사용자: "스크롤 없이, 페이지를 추가하더라도") */}
        <nav className="mypage-tabs" role="tablist">
          {([["character", "캐릭터·칭호"], ["codex", "도감"], ["badge", "배지·진화"]] as const).map(([k, label]) => <button key={k} type="button" role="tab" aria-selected={mypageTab === k} className={mypageTab === k ? "on" : ""} onClick={() => setMypageTab(k)}>{label}</button>)}
        </nav>
        <div className={`mypage-group ${mypageTab === "character" ? "" : "hidden"}`}>
        <div className="legacy-heading"><div><small>CHARACTER</small><strong>플레이어블 캐릭터</strong></div><span>{1 + progress.ownedCharacters.length}종 보유</span></div>
        <CharacterPicker progress={progress} userHash={userHash} onChange={onProgressChange} onMessage={setGrowthMessage} />

        {/* 칭호가 없으면 칸째 숨어 '캐릭터·칭호' 탭에 칭호가 없어 보였다(2026-12-18 QA 평가) — 제목과 얻는 길은 늘 */}
        {progress.ownedTitles.length === 0 && (
          <>
            <div className="legacy-heading"><div><small>TITLE</small><strong>칭호</strong></div><span>0/{Object.keys(TITLES).length}종</span></div>
            <p className="title-empty-note">아직 칭호가 없어요. 상점 › 꾸미기 › 칭호에서 얻어요</p>
          </>
        )}
        {progress.ownedTitles.length > 0 && (
          <>
            <div className="legacy-heading"><div><small>TITLE</small><strong>칭호</strong></div><span>{progress.ownedTitles.length}종 보유</span></div>
            <div className="title-row">
              {progress.ownedTitles
                .filter((id) => TITLES[id])
                .map((id) => {
                  const def = TITLES[id];
                  const active = progress.activeTitle === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      className={`title-chip ${active ? "active" : ""}`}
                      style={{ color: def.color }}
                      onClick={() => {
                        void updateCharacterProgress(userHash, (current) => ({
                          ...current,
                          activeTitle: current.activeTitle === id ? "" : id,
                        })).then((next) => {
                          onProgressChange(next);
                          setGrowthMessage(next.activeTitle === id ? `칭호 「${def.name}」 표시` : "칭호 표시 해제");
                        });
                      }}
                    >
                      <img className="title-emblem" src={titleEmblem(id)} alt="" aria-hidden="true" />{def.name}
                    </button>
                  );
                })}
            </div>
          </>
        )}

        </div>
        {mypageTab === "codex" && (
          <div className="codex-head">
            <nav className="codex-tabs" role="tablist" aria-label="도감 종류">
              {CODEX_SUBS.map(([k, label]) => <button key={k} type="button" role="tab" aria-selected={codexSub === k} className={codexSub === k ? "on" : ""} onClick={() => setCodexSub(k)}>{label}</button>)}
            </nav>
            {codexSub !== "pet" && (
              <nav className="codex-own" aria-label="보유 구분">
                {OWN_FILTERS.map(([k, label]) => <button key={k} type="button" className={ownFilter === k ? "on" : ""} onClick={() => setOwnFilter(k)}>{label}</button>)}
              </nav>
            )}
          </div>
        )}
        {mypageTab === "codex" && codexSub === "ally" && <AllyCodex heroes={titans.heroes} filter={ownFilter} stars={progress.allyStars} />}
        {mypageTab === "codex" && codexSub === "relic" && <RelicCodex relics={progress.relics} filter={ownFilter} />}
        <div className={`mypage-group ${mypageTab === "codex" && codexSub === "monster" ? "" : "hidden"}`}>
        <div className="legacy-heading"><div><small>CODEX</small><strong>몬스터 도감</strong></div><span>처치 마일스톤마다 골드 보너스</span></div>
        <div className="codex-grid">
          {(Object.keys(progress.monsterKills) as Array<keyof typeof progress.monsterKills>).map((kind) => {
            const kills = progress.monsterKills[kind];
            const bonus = kills >= 1000 ? 8 : kills >= 100 ? 4 : kills >= 10 ? 2 : 0;
            const nextAt = kills >= 1000 ? null : kills >= 100 ? 1000 : kills >= 10 ? 100 : 10;
            const label = activeSkinPack() ? skinText({ slime: "슬라임", goblin: "고블린", wolf: "그림자 늑대", ogre: "오우거", dragon: "아기 비룡", boss: "보스" }[kind]) : { slime: "슬라임", goblin: "고블린", wolf: "늑대", ogre: "오우거", dragon: "용", boss: "보스" }[kind];
            return (
              <div key={kind} className={`codex-chip ${bonus > 0 ? "tiered" : ""} ${kills > 0 ? "seen" : "unseen"}`}>
                {/* 도감 썸네일 — 만난 적 없는 몬스터는 실루엣 */}
                <img className="codex-thumb" src={monsterAssetFor(kind === "boss" ? "boss" : kind, HUNTING_AREAS[4], kind === "boss", false)} alt="" aria-hidden="true" />
                <b>{label}</b>
                <span>{kills.toLocaleString()}{nextAt !== null ? ` / ${nextAt.toLocaleString()}` : "마리"}</span>
                {bonus > 0 && <small>골드 +{bonus}%</small>}
              </div>
            );
          })}
        </div>

        {/* 몬스터 얼굴 도감 (2026-10-06) — 사냥터·성문 방어의 일반 변종과 대장. 열린 지역의 것만 보인다 */}
        {(() => {
          const entries = bestiaryEntries();
          // 실제로 만난 것만 그림·이름 — 나머지는 검은 실루엣 + ??? (2026-10-06, 예전엔 '지역이 열렸는가'로 다 보였다)
          const seen = entries.filter((e) => progress.seenMonsters.includes(e.art));
          return (
            <>
              <div className="legacy-heading"><div><small>BESTIARY</small><strong>몬스터 얼굴</strong></div><span>{seen.length}/{entries.length} 발견</span></div>
              <div className="bestiary-grid">
                {entries.filter((e) => ownFilter === "all" || (ownFilter === "own") === progress.seenMonsters.includes(e.art)).map((e) => {
                  const open = progress.seenMonsters.includes(e.art);
                  return (
                    <div key={e.art} className={`bestiary-chip ${e.boss ? "boss" : ""} ${open ? "seen" : "unseen"}`} data-art={e.art}>
                      <img src={assetUrl(bestiaryThumb(e.art))} alt="" aria-hidden="true" loading="lazy" />
                      <b>{open ? e.name : "???"}</b>
                      <small>{open ? `${HUNTING_AREAS.find((a) => a.id === e.area)?.name}${e.boss ? " · 대장" : ""}` : `${HUNTING_AREAS.find((a) => a.id === e.area)?.name} 어딘가`}</small>
                    </div>
                  );
                })}
              </div>
            </>
          );
        })()}

        </div>
        <div className={`mypage-group ${mypageTab === "codex" && codexSub === "pet" ? "" : "hidden"}`}>
        <div className="legacy-heading">
          <div><small>PETS</small><strong>도감의 아이들</strong></div>
          <span>{PET_IDS.filter((id) => (progress.pets[id] ?? 0) > 0).length}/{PET_IDS.length} 부화 · 전투력 +{petCollectionPower(progress)}</span>
        </div>
        <p className="pet-note">
          같은 몬스터를 {PET_HATCH_KILLS.toLocaleString()}마리 잡으면 그 아기 펫이 부화합니다. 부화하면 전투력 +30, 장착한 1마리는 패시브도 붙습니다.
          몬스터 펫은 레벨업·진화(청년·어른)시킬수록 전투력도 더 오릅니다.
          {SHOP_PET_IDS.map((id) => PET_DEFS[id].name).join(", ")}은(는) 상점 › 펫에서 데려옵니다.
        </p>
        <div className="pet-grid">
          {PET_IDS_BY_TIER.map((id) => {
            const def = PET_DEFS[id];
            const level = progress.pets[id] ?? 0;
            const hatched = level > 0;
            const shopOnly = isShopPet(id);   // 상점 펫(2026-11-24) — 처치로는 안 나온다
            const kills = shopOnly ? 0 : progress.monsterKills[id] ?? 0;
            const stage = petStageOf(progress.petStages, id);
            const cost = petFeedCost(level, stage);
            const effectLabel = petEffectLabel(id, level, stage);
            const active = progress.activePet === id;
            return (
              <div key={id} className={`pet-chip ${hatched ? "hatched" : "egg"} ${active ? "active" : ""}`}>
                <button
                  type="button"
                  className="pet-figure"
                  aria-disabled={!hatched}
                  onClick={() => (hatched ? void equipPet(id) : setGrowthMessage(shopOnly ? "상점 › 펫에서 보석으로 데려올 수 있습니다" : `이 몬스터를 ${kills.toLocaleString()}/${PET_HATCH_KILLS.toLocaleString()} 처치하면 알이 부화합니다`))}
                  title={hatched ? (active ? "장착 해제" : "장착") : shopOnly ? "상점에서 데려오기" : `${kills.toLocaleString()}/${PET_HATCH_KILLS.toLocaleString()} 처치`}
                >
                  <PetArt id={id} area={HUNTING_AREAS[0]} stage={stage} />
                </button>
                <b>{petName(id, stage)}</b>
                {hatched ? (
                  <>
                    <span>{stage > 0 ? `${PET_STAGE_LABEL[stage]} · ` : ""}Lv.{level} · {def.desc} {effectLabel}</span>
                    <small>{active ? "장착 중" : "탭하여 장착"}</small>
                    <button
                      type="button"
                      className="pet-feed"
                      disabled={cost === null || progress.enhancementMaterials < cost}
                      onClick={() => void feedPet(id)}
                    >
                      {cost === null ? (stage < 2 ? "진화는 펫 창에서" : "MAX") : `간식 (강화석 ${cost})`}
                    </button>
                  </>
                ) : shopOnly ? (
                  <span>상점 › 펫</span>
                ) : (
                  <>
                    <span>{kills.toLocaleString()} / {PET_HATCH_KILLS.toLocaleString()} 처치</span>
                    <i className="pet-hatch-bar"><em style={{ width: `${Math.min(100, (kills / PET_HATCH_KILLS) * 100)}%` }} /></i>
                  </>
                )}
              </div>
            );
          })}
        </div>
        </div>
        <div className={`mypage-group ${mypageTab === "badge" ? "" : "hidden"}`}>
        <p className="collection-summary">
          성급 도감 ★{totalStars(progress)} 합계 · 방치 배율 +{starMilestoneMultiplier(progress).toFixed(2)} 영구
          {starMilestoneNext(progress) !== null && ` · 다음 마일스톤 ★${starMilestoneNext(progress)}`}
        </p>

        {/* 배지 · 계승 정리 (2026-10-23, 사용자 캡처: 잠긴 배지가 흐려 안 읽히고 · 판 안쪽 여백 없이 가장자리에 붙고 · 환생 문단이 길었다) */}
        <div className="legacy-heading"><div><small>COLLECTION</small><strong>모험 배지</strong></div><span>{earnedBadges.length}/{BADGES.length}</span></div>
        <div className="badge-grid mp-badges">
          {BADGES.map((badge) => {
            const on = earnedBadges.includes(badge.id);
            return (
              <div key={badge.id} className={`badge-chip mp-badge ${on ? "earned" : "locked"}`} title={badge.condition}>
                {/* 배지 그림(2026-11-23) — 잠겨도 무엇을 받는지 보이게 그림을 흐리게 두고 자물쇠만 얹는다 */}
                <b aria-hidden="true" className={badge.art ? "has-art" : undefined}>{badge.art ? <><img src={assetUrl(badge.art)} alt="" loading="lazy" />{!on && <LockIcon />}</> : on ? badge.icon : <LockIcon />}</b>
                <span><strong>{badge.name}</strong><small>{badge.condition}</small></span>
              </div>
            );
          })}
        </div>
        <div className="legacy-heading"><div><small>REBIRTH</small><strong>계승</strong></div><span>결정 {freeCrystals(progress)} / {progress.inheritanceCrystals} · 방치 +{treeIdleMult(progress.crystalTree).toFixed(2)}</span></div>
        <div className="mp-rebirth">
          {/* 벽 조건을 풀어 쓴다 (2026-11-03, 사용자: "벽조건은 뭔지 구체화") — 2026-12-18 부터 손 환생은 조건 없음 · 벽은 자동 환생 조건 */}
          <div className={`rebirth-wall-guide ${wall.ready ? "ready" : ""}`}>
            <strong>자동 환생 조건 · {wall.needText}의 벽 <em>{wall.have}/{wall.need}</em></strong>
            <p>{wall.rule}</p>
            <ul aria-label="지역별 벽 기록">
              {wall.areas.map((a) => <li key={a.id} className={`${a.done ? "done" : ""} ${a.here ? "here" : ""}`}>{a.done ? "✓ " : ""}{a.name}{a.here ? " · 지금" : ""}</li>)}
            </ul>
            <p className="next">{wall.next}</p>
          </div>
          {/* 환생하면 받는 것 — 이번 판에 닿은 층으로 차등(2026-12-18). 한 줄씩 이름 · 값 */}
          <ul className="rebirth-preview mp-gain" aria-label="환생하면 받는 것">
            <li className="wide"><span>이번 판 도달</span> <b>{gains.runBest}층{gains.rewarded ? "" : ` · ${gains.rewardFrom}층부터 보상`}</b></li>
            <li><span>출발 골드</span> <b>{gains.rewarded ? formatWallet(gains.startGold) : "없음"}</b></li>
            <li><span>강화석</span> <b>{gains.rewarded ? `+${gains.stones}` : "없음"}</b></li>
            <li><span>결정</span> <b>{gains.rewarded ? `+${gains.crystals}${gains.walled ? "" : " · 벽 조건 채우면 +열쇠"}` : "없음"}</b></li>
            <li><span>방치 산출</span> <b>{gains.rewarded && gains.walled ? "24시간 2배" : gains.rewarded ? "벽 조건 채우면 2배" : "없음"}</b></li>
            <li className="wide"><span>시작 스테이지</span> <b>늘 1층부터, 사다리와 유물은 유지</b></li>
          </ul>
          {rebirthConfirm && <p className="rebirth-warn" role="alert">{gains.rewarded
            ? "사냥터 스테이지와 골드는 처음으로 돌아가고, 성급, 재련, 개척, 공유 재화는 남습니다. 한 번 더 누르면 환생합니다."
            : `보상은 ${gains.rewardFrom}층부터라 지금은 받는 것이 없습니다. 그래도 환생하려면 한 번 더 누르세요.`}</p>}
          <button type="button" className={`rebirth-button ${rebirthConfirm ? "confirming" : ""}`} disabled={!titansLoaded || rebirthBusy} style={{ "--wall-p": `${Math.min(100, (gains.runBest / gains.rewardFrom) * 100)}%` } as CSSProperties} onClick={() => void rebirth()}>
            {rebirthConfirm ? "정말 환생하기 (사냥터 초기화)" : gains.rewarded ? `환생 ${progress.rebirthCount + 1}회째 시작` : "1층부터 다시 (보상 없음)"}
          </button>
          {/* 자동 환생 (2026-10-22 아처 키우기 7번 — "언제까지 환생하냐, 귀찮다") */}
          <button type="button" className={`auto-rebirth-toggle ${progress.autoRebirth ? "on" : ""}`} role="switch" aria-checked={progress.autoRebirth} onClick={() => void toggleAutoRebirth()}>
            <i aria-hidden="true" /><span><b>자동 환생</b><small>대장 {WALL_BOSS_LOSSES}연패 지역 {wall.need}곳이면 바로 환생해 1층부터</small></span>
          </button>
        </div>
        <CrystalTreePanel userHash={userHash} progress={progress} onProgressChange={onProgressChange} onMessage={setGrowthMessage} />
        <div className="legacy-heading"><div><small>EVOLUTION</small><strong>진화 계통</strong></div><span>{progress.rebirthCount < 1 ? "첫 환생 뒤 선택" : `결정 ${KEY_CRYSTALS}개로 선택`}</span></div>
        {evoConfirm && <p className="rebirth-warn evo-warn" role="alert">{({ swordmaster: "검성으로", guardian: "수호자로", arcane: "공명술사로" } as const)[evoConfirm]} 바꾸면 결정 {KEY_CRYSTALS}개 사용 · 남는 결정 {Math.max(0, freeCrystals(progress) - KEY_CRYSTALS)}개. 한 번 더 누르면 바꿉니다.</p>}
        <div className={`evolution-tree mp-evo ${progress.rebirthCount < 1 ? "is-locked" : ""}`}>
          <button type="button" className={`${progress.evolutionPath === "swordmaster" ? "selected" : ""} ${evoConfirm === "swordmaster" ? "confirming" : ""}`} onClick={() => void chooseEvolution("swordmaster")}><b>검성</b><small>치명타 · 방치 배율 +0.15</small></button>
          <button type="button" className={`${progress.evolutionPath === "guardian" ? "selected" : ""} ${evoConfirm === "guardian" ? "confirming" : ""}`} onClick={() => void chooseEvolution("guardian")}><b>수호자</b><small>생존 · 방치 시간 +2h</small></button>
          <button type="button" className={`${progress.evolutionPath === "arcane" ? "selected" : ""} ${evoConfirm === "arcane" ? "confirming" : ""}`} onClick={() => void chooseEvolution("arcane")}><b>공명술사</b><small>{BEAT_ON ? "비트 · 방치 효율 +3%p" : "스킬 · 방치 효율 +3%p"}</small></button>
        </div>
        </div>
        {growthMessage && <p className="growth-message mypage-toast" role="status">{growthMessage}</p>}
      </section>

      <section className="equipment-strip" aria-label="장착 장비">
        <div><small>무기</small><strong>+{heroWeaponPlus} {heroWeaponName}</strong></div>
        <div><small>견갑</small><strong>{progress.equippedShoulder ? SHOULDER_DEFINITIONS[progress.equippedShoulder].name : "미장착"}</strong></div>
        <div><small>재료</small><strong>{progress.enhancementMaterials}개</strong></div>
      </section>

      <button type="button" className="character-goal" onClick={() => onOpenContent(recommendation.content)}>
        <span>다음 성장 목표</span>
        <strong>{recommendation.title}</strong>
        <b>바로가기 ›</b>
      </button>

      <div className="character-content-grid">
        {/* 비트 수련 카드는 콘텐츠에서 뺐다(2026-12-18, beat/beatOn) */}
        {BEAT_ON && <button type="button" className="status-card status-skill" onClick={() => onOpenContent("beat")}>
          <ContentIcon name="beat" className="status-icon" />
          <span className="status-copy">
            <small>스킬 수련</small>
            <strong>비트 숙련도 {summary.mastery}</strong>
            <em>{skills.map((skill) => `${skill.label} ${skill.level}`).join(" · ")}</em>
          </span>
          <span className="status-enter">수련하기 ›</span>
        </button>}

        <button type="button" className="status-card status-wealth" onClick={() => onOpenContent("dodge")}>
          <ContentIcon name="dodge" className="status-icon" />
          <span className="status-copy">
            <small>초원 수비전</small>
            <strong>은화 {progress.sharedCoins.toLocaleString()}</strong>
            <em>재료 {progress.enhancementMaterials} · 최고 점수 {Math.max(highScore, progress.dodgeBestScore).toLocaleString()}</em>
          </span>
          <span className="status-enter">모험에서 ›</span>
        </button>

        <button type="button" className="status-card status-hunt" onClick={() => onOpenContent("titans")}>
          <ContentIcon name="hunt" className="status-icon" />
          <span className="status-copy">
            <small>레벨 · 사냥터</small>
            <strong>최고 사냥터 {loaded ? titans.bestStage : "…"}</strong>
            <em>현재 Stage {loaded ? titans.stage : "…"}{ALLIES_ON ? ` · 동료 ${summary.allies}/${HEROES.length}` : ""}</em>
          </span>
          <span className="status-enter">사냥하기 ›</span>
        </button>

        <button type="button" className="status-card status-item" onClick={() => onOpenContent("forge")}>
          <ContentIcon name="forge" className="status-icon" />
          <span className="status-copy">
            <small>아이템 · 강화</small>
            <strong>{forgeLoaded ? (heroWeaponKind === "sword" ? `+${forge.level} ${tierAt(forge.level).name}` : `+${heroWeaponPlus} ${heroWeaponName}`) : "…"}</strong>
            <em>{forgeLoaded ? `최고 +${forge.bestLevel} · 조각 ${forge.shards} · 방지권 ${forge.tickets}` : "…"}</em>
          </span>
          <span className="status-enter">강화하기 ›</span>
        </button>
      </div>

      <p className="character-footnote">각 콘텐츠에서 얻은 기록은 캐릭터 상태에 자동 반영됩니다.</p>
    </div>
  );
}
