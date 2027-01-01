import { josa } from "./ui/josa";
import { createPortal } from "react-dom";
import { GEAR_PARTS, GEAR_PART_DEF, gearEffects, gearPartValue, gearTierOfEnhance, gearTrainingCost, type GearPart } from "./equipment/parts";
import { AllySigInfo } from "./titans/AllySigInfo";
import { AllyDetail } from "./titans/AllyDetail";
import { allySignature, isSignatureHit, signatureBaseMul, SIG_HALO_CD_SEC, SIG_QUAKE_FREEZE_MS, type SigFx } from "./titans/allySignature";
import { activeLimited, limitedAllyHitMul, limitedDaysLeft, limitedGearBossMul } from "./titans/limitedAllies";
import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ComponentProps, type CSSProperties, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { qaUnlockOpen, subscribeQaUnlock } from "./progression/qaUnlock";
import { heroFrameMs, heroFrames, warmMonsterSheets } from "./titans/spriteAnim";
import { CHARACTER_ACQUIRE, CHARACTER_SKINS, preloadHeroLook, ridesVisually } from "./titans/anim";
import { cardSheetFor, portraitFor } from "./ui/charCard";
import { CharacterGacha, CharacterPicker } from "./ui/CharacterPicker";
import { foldRoster } from "./ui/rosterFold";
import { characterPerk, characterUnique } from "./ui/characterPerk";
import { CHAR_EXP_BOSS, CHAR_EXP_KILL, charAtkMul, charAtkMulAt, charLevelInfo, charLevelOf } from "./titans/characterLevel";
import { characterKit, characterPassiveTotals } from "./titans/characterKit";
import { CLASS_GROWTH, bodyText, heroBody } from "./titans/combatBody";
import type { SafeInsets } from "./game/toss";
import {
  ATTACK_CLIP_MS,
  CHARACTER_LABEL, type CharacterSkinId } from "./titans/anim";
import {
  BOSS_TIME_SEC,
  HEROES,
  MOBS_PER_STAGE,
  SKILLS,
  bulkUpgradeQuote,
  defaultTitansSave,
  formatGold,
  goldG,
  heroDps,
  heroUpgradeCost,
  killGold,
  goldDeflator,
  monsterHp,
  capNormalHit,
  monsterKind,
  monsterLabel,
  playerIdleDps,
  AUTO_SWING_MIN,
  AUTO_SWING_SCALE,
  earlyHitMul,
  huntingArea,
  stageClearBonus,
  equipmentTrainingCost,
  SURPRISE_GIFT_GEMS,
  tapDamage,
  upgradesToBeatBoss,
  type TitanHeroId,
  type TitanMonsterKind,
  type TitanSkillId,
  type TitanSkillSlot,
  type HuntResume,
  type TitansSave,
} from "./titans/model";
import { emptyHuntMods, pickHuntPerks, type HuntMods, type HuntPerkDef } from "./titans/huntPerks";
import { HUNTING_AREAS } from "./titans/model";
import { KhanGrowthPanel } from "./ui/KhanGrowthPanel";   // 칸 성장 탭 (2026-12-14 되살림, 사용자: "테마 + 칸 성장 탭")
import { AWAKENING_TIERS, computeKhanEffects, emptyKhanGrowth, KHAN_STATS, KHAN_TRAITS, loadKhanGrowth, planStatPurchase, saveKhanGrowth, spentTraitPoints, totalTraitPoints, type KhanBuyMode, type KhanGrowthSave, type KhanStatId, type KhanTraitId } from "./progression/khanGrowth";
import { PetFieldPortrait, TopdownField, type TopdownHandle } from "./titans/topdown/TopdownField";
import { AWAKEN_FINISH, AWAKEN_FORM, ITEM_BUFF_SEC, type FieldEvent } from "./titans/topdown/sim";
import { WEAPON_TWIST, comboLabel } from "./titans/skillCombo";
import { CHARGE_FULL, CHARGE_PERFECT_CD, CTL_LABEL, CTL_MAX, SPECIAL_WAIT, ctlFor, dragDir, gradeCharge, gradeLine, gradeParry, specialCtl, type CtlInput, type CtlKind, type CtlResult } from "./titans/topdown/skillControl";
import { useHuntView } from "./titans/topdown/view";
import { hunterStatusSrc, monsterArtName } from "./titans/topdown/sprites";
import { dressFrom } from "./titans/topdown/gearDress";
import "./ui/bossPick.css";   // 2026-12-07 대장 도전 3택
import "./ui/walletSheet.css";   // 2026-12-07 재화 한눈에
import { WEAK_LABEL, WEAK_MUL, WEAK_WINDOW_MS, allyHitsWeak, partyWeakMatches, rollBossWeak, skillHitsWeak, type BossWeak } from "./titans/bossWeak";
import { ALLY_FEATURES, allyFeatureEffects } from "./titans/allyFeatures";
import { bootsTierOf, glovesTierOf, shieldTierOf } from "./equipment/anchors";
import { GachaFx, SteppeSigil } from "./ui/GachaFx";
import { BOSS_ATTACK_GAP_MS, BOSS_HIT_MIN_FRAC, BOSS_TELE_HIT_MUL, MOB_ATTACK_GAP_MS, bossHitFraction, bossPace, partyMaxHpLabel } from "./titans/bossPressure";
import { AllyArt, MonsterArt, PetArt, allyIdleCell, formationCells, monsterAssetFor, monsterVisibleMargin } from "./titans/SpriteArt";
import { AllyIcon, TierStars, allyPortraitPath } from "./titans/AllyIcon";
import { useTween } from "./ui/useTween";
import { ALLY_SKINS, skinPrice } from "./titans/skins";
import { FIRST_LR_STAGE, FIRST_TEN_SSR, GACHA, gachaPool, pullOnce, pullTen, rateTable, type PullResult } from "./titans/gacha";
import { coachBossFail, coachField, coachSkillTap, coachTick, newPetCoach } from "./titans/petAdvice";
import { BUFF_LABEL, ELEMENT_LABEL_KR, SKILL_EFFECTS, SKILL_ROLE_LABEL, SKILL_TIER, SLOT_LABEL, SLOT_ORDER, SLOT_ROLE, autoSkillOrder, ACTIVE_SKILL_SLOTS, activeSkillCap, cappedSkillLoadout, nextActiveCapStage, usableSkillSlots, buffDurationMs, passiveTotals, skillEffectLabel, skillLevelMult, skillPreviewPct, type BuffKind } from "./titans/skills";
import { GEM_PACK, TITLES, WEAPON_SKINS, titleEmblem, goldPackAmount, weaponSkinIcon, weaponSkinStyle } from "./economy/gemCatalog";
import { loadTitansSave, saveTitansSave } from "./titans/storage";
import { PROGRESSION_BALANCE } from "./progression/balance";
import { grantCharacterReward, loadCharacterProgress, QA_BUILD, QA_GOLD_AMOUNT, qaGemsEnabled, qaMoneyEnabled, testModeEnabled, updateCharacterProgress } from "./progression/storage";
import { track as trackEvent, trackOnce } from "./analytics/events";
import { loadBeatRpg } from "./game/storage";
import { bestScoreOverall } from "./beat/rpg";
import { emptyCharacterProgress, type CharacterProgress, type ShoulderId } from "./progression/model";
import {
  BEAT_SKILL_BY_SLOT,
  IDLE,
  computeIdleYield,
  rollIdleRareDrops,
  idleBottleneck,
  idleCapHours,
  masteryToNextSlotLevel,
  SLOT_STAGE_LEVELS,
  SP_PER_NEW_STAGE,
  stageToNextSlotLevel,
  nextSlotLevelStage,
  nextAreaName,
  slotLevels,
  stageCeilingFor,
  type IdleBottleneck,
  type IdleYield,
} from "./progression/idle";
import { SKILL_LABEL } from "./beat/rpg";
import { IdleReturnModal } from "./IdleReturnModal";
import { huntBlocked, whenScreenFree } from "./titans/huntPause";
import { useAttentionBudget } from "./ui/attentionBudget";
import { AreaGateModal } from "./AreaGateModal";
import nadamBowIconUrl from "./ui/nadam-bow-icon.png";
import { setHuntBgm, type HuntMood } from "./ui/bgm";
import { sfxBossEntrance, sfxCoinIn, sfxBossFail, sfxIdleClaim, sfxPurchase, sfxRebirth, sfxUpgrade, sfxGateBlocked, sfxHuntBurst, sfxHuntHit, sfxHuntShoot, sfxMonsterDown, sfxPetPounce, sfxRelicReveal, sfxRelicSummon, sfxSkillTier, sfxSlotUnlock, sfxUltimate, sfxWeapon , sfxUiTap, sfxUiDenied } from "./ui/sfx";
import { coinBurst, coinPulse } from "./ui/coinFly";
import { rollCoinDrop } from "./titans/eventCoins";
import { URGENT_OPEN_STAGE, activeUrgent, completeUrgent, countUrgentBoss, issueUrgent, urgentFace, urgentReward, urgentTimeSec, type UrgentKind } from "./titans/urgent";
import { SPECIAL_FOE, SPECIAL_TITLE, specialFace, specialHp, specialTimeSec, type SpecialFight } from "./titans/specialFight";
import { canChallengeRank, guardianFace, guardianHp, heroRankAtkMul, heroRankDef, nextHeroRank } from "./titans/promotion";
import { PromotionPoster } from "./titans/PromotionPoster";
import { ClimbPoster } from "./titans/ClimbPoster";
import { CLIMB_OPEN_EVENT, afterClimb, canClimbToday, climbClearsToday, climbFace, climbHp, climbReward, climbStage } from "./titans/riftClimb";
import { UrgentPoster } from "./titans/UrgentPoster";
import { LADDER, ladderCount, ladderCut, ladderLockLine, ladderOpen, ladderStep, nextLadder, type LadderId } from "./progression/ladder";
import { ALLIES_ON, KHAN_ON } from "./progression/contentCut";
import "./ui/focus.css";   // 2026-11-13 정리 — 다음 목표 한 줄 · 우편함 · 잠긴 탭
import { trialCeiling, trialDpsMul } from "./titans/trialAlly";
import { HERO_FIG } from "./equipment/heroAnchors";
import { canRebirthNow, performRebirth, rebirthGains, rebirthWallStatus, WALL_BOSS_LOSSES } from "./progression/rebirth";
import { BATTLE_SPEED_EVENT, SKILL_DOCK_EVENT, noteBattleSpeed, skillDockLeft, skillUiHidden, takeBattleSpeedRequest } from "./ui/skillDockPref";
import { type EquipSlotId, EquipWindow, type EquipBagItem, type EquipSlotView } from "./titans/EquipWindow";
import { GearMergePanel } from "./titans/GearMergePanel";
import { Smithy, type SmithyTab, type ForgeWorkView } from "./ui/Smithy";
import { canHoldRunes, engraveRune, gearRuneEffects, resonantRunesOf, nextRuneSocketAt, rollRuneOffer, RUNE_DEF, RUNE_GRADE_LABEL, RUNE_OPEN_COST, RUNE_REROLL_COST, RUNE_SOCKETS_MAX, runeCutText, runeCutValue, runeEffectsText, runeResonance, runeSocketCount, type RuneId } from "./equipment/gearRunes";
import { partEquipTier, shoulderEquipTier, weaponEquipTier } from "./equipment/equipTier";
import { gearSetEnhanceCost, GEAR_ITEM_PRICE, gearMergeCopies, gearTierLabel, canMergeGear, gearTierOf, mergeAllGear, mergeGear, nextGearTier, GEAR_SET_KINDS, GEAR_SET_NAME, GEAR_SET_PRICE, GEAR_SET_SLOTS, gearFullSetText, gearItemEffectText, gearItemIconPath, gearItemId, gearItemKind, gearItemName, gearItemSlot, gearSetEffects, gearSetSummary, isGearItemId, type GearItemId, gearItemSetLabel, isLimitedGear } from "./equipment/gearSets";
import { QuestPanel } from "./titans/QuestPanel";
import { characterWeapon, WEAPON_EFFECTS, WEAPON_KINDS, WEAPON_LABEL, WEAPON_TECH, weaponBadgePath, weaponForgeBonus, weaponGrade, weaponHuntLevel, weaponLevelName, weaponRangeText, weaponStatText, type WeaponKind } from "./titans/weapons";
import { SUMMON_LEVEL_PULLS, summonLevel, summonLevelProgress, TIERS, TIER_LABEL, TIER_RANK } from "./titans/summonLevel";
import type { Tier as AllyRarity } from "./titans/allyRoster";
import { RelicTabPanel } from "./titans/RelicTabPanel";
import { buyQuest, claimQuestBonus, planAutoQuests, QUESTS, questBlock, questBonusAmount, questBonusLeftMs, questCost, questPay, tickQuests } from "./titans/quests";
import { climbLadder, ladderEffects, perkForStage, LADDER_LABEL } from "./titans/bossLadder";
import { freeCrystals, permanentEffects } from "./progression/crystalTree";
import { MEAL_AD_HOURS, MEAL_BUFF_MUL, MEAL_FREE_HOURS, mealBuffActive } from "./progression/mealBuff";
import { drawRelicShards, grantRelicShards, relicNoGain, relicBannerCost, relicBannerTierRates, relicDef, relicDrawRates, relicIconUrl, relicStars, RELICS, RELIC_BANNERS, RELIC_BANNER_LABEL, RELIC_BANNER_RATES, RELIC_FAMILY_LABEL, RELIC_SET, RELIC_SHARDS_PER_STAR, RELIC_MAX_STAR, addRelicSpare, relicMerged, relicStatText, relicUpgradable, setActive, upgradeRelic, type RelicBanner, type RelicId } from "./titans/relics";
import { RelicIcon } from "./titans/RelicIcon";
import type { Tier as RelicTierRank } from "./titans/allyRoster";
import "./titans/skillTab.css";
import "./titans/uiMerge.css";
import { discoveryGems, discoveryKey, type DiscoveryKind } from "./titans/discovery";
import {
  ALLY_IDS,
  ALLY_ELEMENT,
  ALLY_RARITY,
  ALLY_ROLE,
  EXPEDITION_HOURS,
  EXPEDITION_MAX,
  RARITY_COLOR,
  RARITY_LABEL,
  ELEMENT_LABEL,
  ROLE_LABEL,
  SHOP_ALLY_GEM_COST,
  STAR_CAP,
  STAR_MULT,
  effectiveStars,
  expeditionReward,
  partySlotCount,
  partyRoleEffects,
  canFieldAlly,
  fieldedParty,
  partySynergies,
  shardCostToNext,
  starMultiplier,
  randomOwnedAlly,
} from "./titans/allies";
import { BEAT_TICKET_MAX_BOUGHT } from "./beat/tickets";
import { GOLDEN_ESCAPE_SEC, GoldenRush, HuntStamp } from "./titans/huntMoments";
import { HerdRun, type HerdCommit } from "./herd/HerdRun";
import { HERD_ROLE, PET_HERD_ROLE, TAME_MAX_WOOL, loyaltyOf, ranchBlessing, tamePet } from "./herd/herdRules";
import { KARABURAN_GEMS, KARABURAN_SEEN, KARABURAN_STAGE, karaburanRescueDue, setKaraburanReached } from "./titans/karaburan";
import { KaraburanRescue } from "./ui/KaraburanRescue";
import { CHALLENGE_CARD_MS, CHALLENGE_MOB_HIT, CHALLENGE_SHOT_HIT, CHALLENGE_TIME_SEC, STAGE_CHALLENGE_ON, clockText, autoMayAdvance, challengeStage, farmStage, isRoomStage, reachedStage, resumeStageFor } from "./progression/stageChallenge";

import { RIFT_ROOM_EVENT, RIFT_ROOM_SEC, riftRoomPendingKey, riftRoomResult } from "./events/riftRoom";
import { grantRiftReward } from "./events/riftGrant";
import type { RiftBase } from "./events/RiftSeal";
import { MOUNT_RIDE } from "./titans/mountRide";
import { mountAnimStyle, mountCellStyle, mountFrameIndex, type MountAction } from "./titans/spriteAnim";
import { MOUNT_SKILLS } from "./titans/mountKit";
import { MOUNT_DEFS, MOUNT_IDS, MOUNT_MAX_LEVEL, MOUNT_TIER, MOUNT_TRAITS, mountSeatShift, activeMountGold, isMountId, mountLevelFromStones, mountGoldBonus, mountIdleBonus, mountLevel, mountUpgradeCost, type MountId } from "./titans/mounts";
import { PET_ATTACK_SEC, PET_DEFS, PET_GEM_PRICE, PET_HATCH_KILLS, PET_TIER, PET_TRAITS, PET_IDS, PET_IDS_BY_TIER, activePetEffect, evolvePet, feedPet, isShopPet, pendingHatches, petArt, petAttackMul, petEffectLabel, petEvolveCheck, petFeedCost, petFieldArt, petLevelCap, petName, petStageOf, PET_STAGE_LABEL, type PetId } from "./titans/pets";
import { assetUrl } from "./asset";
import { skinHasFile, skinJob, skinPixelated } from "./skin/skinPack";
import { VillageNpcs, type NpcGo } from "./skin/VillageNpcs";
import { NOTIFY_ID, cancelLocalNotification, scheduleLocalNotification, weeklyDeadlineAt, setNotifyPromptAllowed } from "./game/native";
import { dateKey, emptyEventSave, loadEventSave, updateEventSave, type EventSave } from "./events/eventSave";
import { claimableHotTime, hotTimeClaimKey, nextHotTime } from "./events/hotTime";
import { weeklyChallenges } from "./events/weekly";
import { ROUTINE_HELP, ROUTINE_REWARD_GEMS, routineItems, routineRewardAvailable, type RoutineItem } from "./progression/routine";
import { hubCards } from "./titans/hubCards";
import { GerCamp, type CampArea, type CampSpotId, type CampStep } from "./ui/GerCamp";
import { CampHuntLive } from "./herd/CampHuntLive";
import { VIP_TIERS, addVipSpend, loadVip, markVipClaimed, parsePriceKrw, vipStatus, type VipSave } from "./economy/vip";
import { loadMerchantState, merchantClock, merchantOffers as merchantLineup, merchantPeriodKey, merchantRefreshCost, msUntilNextPeriod, saveMerchantState, type MerchantOffer, type MerchantReward, type MerchantState } from "./titans/campMerchant";
import { STAGE_QUESTS, rewardIconPath, loadStageNpcTalked, loadStageQuestClaimed, npcArtPath, questPreviewKind, questPreviewPath, saveStageNpcTalked, saveStageQuestClaimed, stageNpcFor, stageRewardText, type StageQuestDef } from "./titans/stageNpcs";
import { NAMES } from "./ui/names";
import { lowFxOn } from "./ui/perfMode";
import { deviceLowTier, fxGovernor, governorEnabled, isSafeBoot } from "./ui/perfGovernor";
import { CHEST_POINTS_FOR_CHEST, CHEST_POINTS_PER_OPEN, CHEST_TABLE, grantChest, openChest } from "./economy/chests";
import { recommendNext, type RecommendAction, type WallInfo } from "./progression/recommend";
import {
  onboardingTargetStep,
} from "./progression/onboarding";
import { EquippedCharacter } from "./ui/EquippedCharacter";
import { ContentIcon, type ContentIconName } from "./ui/ContentIcon";
import { RewardIcon, grantRewardKinds, rewardIconUrl, type RewardIconKind } from "./ui/RewardIcon";
import railRelicIcon from "./ui/rail-icons/relic.png";   // 재화 한눈에 — 유물 조각 · SP 는 하단 메뉴(유물 · 스킬)와 같은 그림
import railSkillIcon from "./ui/rail-icons/skill.png";
import { CURRENCY_ICON_PATH, CurrencyIcon, GemMark } from "./ui/CurrencyIcon";
import { ProductIcon } from "./ui/ProductIcon";
import { PaidContents } from "./ui/PaidContents";
import { paidContents } from "./payments/contents";
import { WalletBar, formatWallet } from "./ui/WalletBar";
import { bestiaryThumb, huntMonsterVariant, monsterArtKey } from "./titans/bestiary";
import { BEAT_SHOP_ITEMS, beatItemIcon, equipBeatItem, equippedBeatItem, grantBeatItem, ownsBeatItem, type BeatShopItem } from "./beat/shop";
import { CURRENCY_LABEL, closestGoal, purchaseAdvice, shortfallLabel, topAffordable, type AdviceAction, type PurchaseAdvice } from "./economy/purchaseAdvice";
import { SkillIcon, skillIconUrl, skillTileUrl } from "./ui/SkillIcon";
import { LockIcon } from "./ui/LockIcon";
import { ElementGlyph } from "./ui/ElementGlyph";
import { formatPower, formatPowerChange, formatPowerPair, unifiedPower } from "./ui/powerFormat";
import { FilterChips } from "./ui/FilterChips";
import "./ui/simple-lists.css";
import "./ui/shop-style.css";   // 2026-11-09 꾸미기 진열 · 특별 탭 — 맨 뒤(ui-polish · simple-lists 의 상점 규칙을 덮는다)
import "./ui/mount-show.css";   // 2026-11-09 탈것 진열(달리는 모습 · 종 배경) · 전장 등급 빛
import "./ui/creatureTiers.css";   // 2026-12-11 탈것 · 펫 등급 특색(새 종 포함) — 도트 입자 · 외곽 빛
import "./ui/petPanel.css";   // 2026-12-18 펫 시트 · 아이콘 줄 펫 단추
import "./ui/qaFixes.css";   // 2026-12-18 QA 평가 고침의 작은 규칙들
import "./ui/powerDelta.css";   // 2026-12-07 전투력 A → B 알림
import "./ui/expeditionTidy.css";   // 2026-12-07 파견 화면 정리 — 맨 뒤
import "./titans/huntPack.css";   // 2026-12-10 몬스터 무리(함께 나온 몬스터)
import "./ui/equipRider.css";   // 2026-12-07 장비창 인형 탄 모습
import "./ui/huntCombo.css";   // 2026-12-07 사냥터 탭 연타
import "./ui/simplify.css";   // 2026-12-07 단순화 층 — 모든 화면 CSS 맨 뒤
import "./ui/ranchFullscreen.css";
import { SKILL_BANNERS, SKILL_BANNER_LABEL, SKILL_BANNER_RATES, consumeSkillCopies, drawSkillCopies, skillBannerCost, skillGoldUpgradeCost, skillCardPlan, skillBannerTierRates, skillDrawRates, type SkillBanner } from "./titans/skillGacha";
import { shoulderIconUrl } from "./ui/ShoulderIcon";
import { SHOULDER_DEFINITIONS } from "./equipment/shoulders";
import { IDLE_BOOST_GEMS, PAID_GROUPS, SHARD_PACK_AMOUNT, SHARD_PACK_GEMS, SHARD_PACK_WEEKLY_LIMIT, STORE_PRODUCTS, dealState, packageTriggered, patronDailyGems, type StoreProduct } from "./economy/productCatalog";
import { eventBuysThisWeek, eventProductsFor, type EventGrant, type EventProduct } from "./economy/eventShop";
import { SEASON, SEASON_PAID_SUMMARY, SEASON_CORE_REFUND_FIX_KEY, SEASON_CORE_REFUND_KEY, SEASON_CORE_REFUND_PAST_KEY, addSeasonXp, seasonCoreRefund, seasonCoreRefundExcess, seasonDaysLeft, seasonIndex, seasonTier } from "./economy/seasonPass";
import { BOOSTER_AD_HOURS, BOSS_RETRY_BONUS_SEC, adsConfigured, consumeAdReward, rewardedAvailability, showRewarded, type AdPlacement } from "./ads/rewarded";
import { THEMES, WEAPON_FX, cosmeticTier } from "./economy/cosmetics";
import { MOMENT_OFFERS, activeMomentOffers, momentBonusGems, momentTimeLeft, openMomentOffer, paidOffersUnlocked, patronPreview, type MomentOfferKind } from "./economy/momentOffers";
import { firstDoubleAvailable, packagePurchased, paidStoreNote, paidStoreVisible, paymentsConfigured, purchaseGrant, purchaseProduct, REFUND_NOTE } from "./payments/store";
import { gemPackBonusPercent } from "./economy/gateFund";
import { onStorePricesChanged, priceLabel, productOnSale } from "./payments/prices";
import { weekKey as currentWeekKey } from "./events/shadowArena";
import { TOWER_TICKET_MAX } from "./game/towerTickets";
import { BEAT_ON } from "./beat/beatOn";
import { CloseX } from "./ui/CloseX";

/** 위에서 보기 몬스터 탭 상한(2026-12-15) — 한 방 간격 · 한 방 크기(주인공 한 방의 몇 배) · 스킬 쿨 단축 간격 · 한 번에 깎는 쿨 */
/** 퀘스트 자동 진행이 쓰는 골드 몫(2026-12-18) — 다 쓰면 무기 숙련 · 장비에 쓸 골드가 바닥나서 절반만 */
const QUEST_AUTO_SHARE = 0.5;
const TAP_HIT_GAP_MS = 150, TAP_DMG_MUL = 0.2, TAP_CD_GAP_MS = 1000, TAP_CD_CUT_SEC = 0.2;

type TitansGameProps = {
  insets: SafeInsets;
  userHash: string;
  forgedWeaponLevel?: number;
  /** 견갑 강화 단계 — 전장 견갑 외형 티어 */
  armorLevel?: number;
  onOpenContent: (content: "dodge" | "beat" | "forge" | "profile" | "tower" | "nadam") => void;
  /** 마이페이지 도감의 그 쪽으로 (2026-11-03 도감 일원화) */
  onOpenCodex?: (sub: "monster" | "ally" | "relic" | "pet") => void;
  /** 설정 버튼+메뉴 — 헤더의 마이페이지 왼쪽에 (App 이 만든다) */
  settingsNode?: ReactNode;
  /** 처음 열 탭 (2026-10-14) — 마이페이지의 콘텐츠 바로가기는 모드를 바로 켜지 않고 모험 허브(hub)로 보낸다 */
  initialTab?: ShopTab;
  /** 목장을 정복 지도 단계로 연다(2026-12-30 라이브 테스트 13번) — 마이페이지의 초원 수비전 칸은 수비전을 바로 켜지 않고 지도 노드로 보낸다 */
  initialCampStep?: CampStep;
  /** 이벤트 센터를 특정 탭으로 연다 (추천 배너·루틴 보드) */
  onOpenEvents?: (tab: "daily" | "rift" | "weekly" | "journal" | "season") => void;
  /** 오늘 받을 출석이 있다 — 우편함 한 줄(2026-12-21, 출석 창은 저절로 열지 않는다) */
  attendanceDue?: boolean;
  onOpenAttendance?: () => void;
};

/** 사냥 저장의 숙련 → 파츠 숙련표 (2026-10-14) */
const gearMasteryOf = (t: TitansSave["equipmentTraining"]) => ({ helmet: t.helmetMastery ?? 0, armor: t.armorMastery ?? 0, gloves: t.glovesMastery ?? 0, boots: t.bootsMastery ?? 0 });
type ShopTab = "khan" | "sword" | "quest" | "relic" | "hub" | "smithy" | "expedition" | "character" | "pet" | "heroes" | "skills" | "premium" | "event-shop" | "event-shop2";
/** 동료 도감 한 쪽 장 수 — 폰 세로에서 스크롤 없이 보이는 양 (2026-10-08) */
/**
 * 두 무리 깊이(전장 높이 %) — 2026-10-20 "땅은 그대로 두고 더 넓게 분산".
 * 왼쪽 무리(주인공 · 원거리)는 −16~6%(위로는 얕게 — 원거리 셋이 앞뒤 줄로 서는 대열은 깊을수록 세로 간격이 좁아져 서로 28% 겹쳤다, verify-formation [back]): 아래(앞)로도 내려온다 — AUTO · 배속 버튼을 스킬 줄 왼쪽 끝에 세로로 옮겨(위끝 62px) 그 위까지 땅을 쓴다.
 * −16%(375px 전장 ≈75px)에서 주인공 발 84px · 원거리 발 79px. −18% 는 주인공 무기가 알림 칩 왼끝에 닿았다(실측).
 * 오른쪽 무리(몬스터 · 근접)는 −7~9%: 알림 칩을 전장 오른쪽 위로 옮겨 스킬 줄(위끝 49px) 위까지 내려온다(몬스터 이름표가 스킬 줄 위에 남는 −7%).
 *   9% 넘으면 뒷줄 발이 풀밭 선에 닿는다(실측: 개인 간격 최대 · 10% 에서 스테이지 나갈 때 선 위, 12% 는 교전 중에도 3px 넘음).
 * 둘 다 제 범위 아래쪽 45% 밖이면 한쪽(반반)을 뒤집어 아래 땅이 비지 않게 한다.
 */
/**
 * 전장이 낮으면(< 440px — 360×640 등) 동료 몸(px)에 비해 전장이 작아 넓은 깊이에서 머리가 HUD · 알림 칩에 닿았다(실측 allyTop 78px).
 * 그때는 알림 칩을 예전 자리(오른쪽 아래)에 두고 깊이를 좁힌다(왼쪽 −9~3 · 오른쪽 0~7, 대열 세로 간격 0.65배 — 왼쪽 −10% 부터 주인공 무기 끝이 오른쪽 아래 칩에 닿았다, 360×640 실측). 넓은 전장(390×844 의 490px 등)은 위 범위.
 */
const LANES_WIDE = { lMin: -16, lMax: 6, rMin: -7, rMax: 9 }, LANES_COMPACT = { lMin: -9, lMax: 3, rMin: 0, rMax: 7 };
const WIDE_FIELD_MIN_H = 440;
/** 스테이지 등장 걷기를 느려 보이게 하는 배율 — 시간이 아니라 보이는 속도(걸음 칸 · 걷는 거리 ÷ 1.3, fx-sprites.css party-walk-in). spawn · AllyArt walkRate */
const STAGE_WALK_SLOW = 1.3;
/** 오른쪽 무리 깊이 − 왼쪽 무리 깊이 상한(전장 높이 %) — lanePair */
const LANE_GAP_MAX = 14;
function lanePair(wide: boolean): { laneL: number; laneR: number; wide: boolean } {
  const { lMin, lMax, rMin, rMax } = wide ? LANES_WIDE : LANES_COMPACT;
  let l = lMin + Math.random() * (lMax - lMin);
  let r = rMin + Math.random() * (rMax - rMin);
  // 둘 다 아래쪽 45% 밖이면 한쪽을 뒤집는다 — 절반 기준이면 가운데쯤에 둘이 서서 아래 땅이 빌 때가 있었다(verify-walk-y 최저 발 126px)
  const tl = lMin + (lMax - lMin) * 0.45, tr = rMin + (rMax - rMin) * 0.45;
  if (l > tl && r > tr) {
    // 가운데 기준 뒤집기는 45% 선을 넘겨 그대로 위쪽에 남기도 해서 비율로 아래쪽 45% 안에 옮긴다
    if (Math.random() < 0.5) l = lMin + ((l - tl) / (lMax - tl)) * (tl - lMin); else r = rMin + ((r - tr) / (rMax - tr)) * (tr - rMin);
  }
  // 오른쪽 무리가 왼쪽보다 14 넘게 높으면 오른쪽을 내린다 (2026-11-18) — 차이 16 이상에서 근접 앞줄(R0)이 왼쪽 가운데 줄(L1)과 같은 높이에 서,
  // 벽에 붙은 원거리가 비켜설 자리가 없어 17~33% 겹쳤다(verify-formation variants45 · 51 미아×엠버, 차이 15 이하는 15% 이하 — 만남 60개 실측).
  // 왼쪽을 올리면 둘이 같이 아래쪽 45% 밖에 설 수 있어(verify-walk-y) 오른쪽만 내린다
  if (r - l > LANE_GAP_MAX) r = l + LANE_GAP_MAX;
  return { laneL: Math.round(l * 10) / 10, laneR: Math.round(r * 10) / 10, wide };
}
// 10연 마지막 한 장 — 가장 좋은 카드를 맨 뒤로 돌리고 뒤집기 전에 멈춘다(릴스 first-ten 에서 가져옴, 확률 · 결과는 그대로)
const GACHA_LAST_COUNT = 10, GACHA_LAST_PAUSE_MS = 950;
const ALLY_PAGE_SIZE = 6;   // 접힌 카드가 한 줄씩이 되어 폰 세로 시트에도 6장이 들어간다(2026-11-03, 예전 폰 4장)
const MANAGEMENT_PAGE_COPY: Partial<Record<ShopTab, { kicker: string; title: string; desc: string }>> = {
  // 모험 허브 (2026-10-13, docs/FOCUS_CAPYGO P0): 콘텐츠·모험 팝업 둘을 한 화면으로 — 카드 6장 + 루틴 줄
  hub: { kicker: "RANCH", title: "목장", desc: "게르와 양 우리, 개집, 상인, 전령, 출정 깃발이 있는 목장입니다." },
  // 대장간 허브 (2026-12-21, QA 테스트 "대장간 단일 허브") — 숙련 · 세트 파츠 강화 · 합성 · 작업장(대장간 화면)을 한 시트에
  smithy: { kicker: "BLACKSMITH", title: "대장간", desc: "강화, 합성, 작업장을 한곳에서 합니다." },
  expedition: { kicker: "EXPEDITION", title: "파견", desc: "벤치 동료를 보내 두면 시간이 지난 뒤 조각·강화석을 들고 돌아옵니다." },
  // 캐릭터 (2026-12-09, 사용자: "캐릭터 변경 탭이 없어 · 캐릭터 아이콘 추가 및 설정 · 동료 왼쪽에") — 마이페이지 안에만 있던 고르기를 아래 메뉴로
  character: { kicker: "CHARACTER", title: "캐릭터", desc: "가진 캐릭터는 누르면 바로 바뀝니다. 보석 캐릭터는 두 번 눌러 삽니다." },
  // 펫 (2026-12-18, 사용자: "캐릭터에 있지말고 펫 icon으로 빼서 정리") — 캐릭터 시트 안에 있던 동행 펫 칸을 오른쪽 아이콘 줄의 펫 시트로
  pet: { kicker: "PET & MOUNT", title: "펫 · 탈것", desc: "동행 펫과 탈것을 한 곳에서 고르고 강화합니다. 펫은 같이 사냥하고, 탈것은 이동·돌진 스킬과 사냥 골드를 올려 줍니다." },
  heroes: { kicker: "ALLY ARCHIVE", title: "동료", desc: "보유 동료를 편성하고 역할, 속성, 성급을 관리하세요." },
  premium: { kicker: "PREMIUM SHOP", title: "상점", desc: ALLIES_ON ? "재화, 성장 패키지, 동료와 외형 상품을 확인하세요." : "재화, 성장 패키지, 외형 상품을 확인하세요." },
  "event-shop": { kicker: "LIMITED EVENT", title: "이벤트 상점", desc: "수비전 시즌 한정 보급품과 성장 재료를 교환하세요." },
  "event-shop2": { kicker: "SPECIAL SUPPLY", title: "특별 상점", desc: "주간 도전과 출석을 위한 기간 한정 패키지입니다." },
};
type PremiumCategory = "currency" | "merchant" | "package" | "relic" | "skill" | "ally" | "chest" | "chardraw" | "title" | "weapon" | "pet" | "mount" | "gear" | "character";
/**
 * 상점 탭 합치기 (2026-11-03, 사용자: "유저 입장에서 난잡하지 않게 탭을 머지해서 가독성이 딱 좋게") — 예전엔 위 3칸(상점 · 이벤트 · 특별) 아래에 8칸(재화 ~ 외형)이
 * 두 줄로 있어 한 화면에 탭이 11개였다. 이제 시트 머리 5칸 하나로 고르고, 작은 아래 줄은 종류가 나뉘는 뽑기 · 꾸미기에만 둔다. 특별 상품은 패키지 칸 아래로
 */
type ShopGroup = "currency" | "merchant" | "package" | "draw" | "style" | "event";
const CASH_TAB_IDS: readonly string[] = ["gems-80", "gems-450", "gems-1200", "remove-ads", "adventurer-starter", "adventurer-mid", "adventurer-advanced"];
const SHOP_GROUPS: readonly { id: ShopGroup; label: string }[] = [{ id: "currency", label: "재화" }, { id: "merchant", label: "특가" }, { id: "package", label: "패키지" }, { id: "draw", label: "뽑기" }, { id: "style", label: "꾸미기" }, { id: "event", label: "이벤트" }];
const SHOP_SUBTABS: Partial<Record<ShopGroup, readonly (readonly [PremiumCategory, string])[]>> = {
  // 2026-12-23 사용자: "상점 꾸미기에 펫을 뽑기로 이동 · 꾸미기에 캐릭터는 삭제"
  // 2026-12-28 사용자: "탈것 ui 뽑기로 이동하고 펫처럼" — 탈것은 꾸미기 묶음(아래 탭 없이 장비창 ＋상점으로만 열림)에서 뽑기 › 펫 옆 칸으로
  draw: ([["relic", "유물"], ["skill", "스킬"], ["ally", "동료"], ["chardraw", "캐릭터"], ["pet", "펫"], ["mount", "탈것"]] as const).filter(([c]) => ALLIES_ON || c !== "ally"),
  style: [["title", "칭호"], ["weapon", "외형"]],
};
const shopGroupOf = (c: PremiumCategory): ShopGroup => (c === "currency" || c === "merchant" || c === "package" ? c : c === "relic" || c === "skill" || c === "ally" || c === "chest" || c === "chardraw" || c === "pet" || c === "mount" ? "draw" : "style");
/**
 * 상점 카드 화면 문구 (2026-10-26 사용자: "글이 너무 길다") — 상품 데이터(productCatalog)의 설명은 스토어 등록 CSV 에도 쓰여 그대로 두고,
 * 카드에선 한 줄 설명(blurb) + 짧은 효과 칩(lines)만 보인다. 없는 상품은 원래 설명 · 내용 그대로
 */
/** 캐릭터 상품 카드 — 소개 줄은 패시브, 아래 줄은 고유 스킬. titans/characterKit 표에서 읽는다(2026-12-09, 예전 "외형 전용 코스튬" · 한 줄에 둘은 375px 카드에서 잘렸다) */
const charShopCopy = (id: CharacterSkinId) => ({ blurb: `패시브 ${characterPerk(id)}`, lines: [`고유 스킬 ${characterUnique(id).name}`] });
const SHOP_COPY: Record<string, { blurb?: string; lines?: string[] }> = {
  "remove-ads": { blurb: BEAT_ON ? "보상 5곳을 광고 없이 바로" : "보상 4곳을 광고 없이 바로", lines: ["정산 2배 하루 3회", "가속 4h 하루 1회", "대장 +10초 하루 3회", BEAT_ON ? "수비전 · 비트 2배 하루 3회씩" : "수비전 2배 하루 3회"] },
  "dodge-x3": { blurb: "초원 수비전을 3배 빠르게", lines: [] },
  "gate-fund": { blurb: "초원 수비전을 깰 때마다 보석", lines: ["깬 단계는 바로 받음"] },   // 보석 총량은 든 것 줄(payments/contents · GATE_FUND_TOTAL_GEMS) — 예전 "1,700" 은 보석 ÷10 때 빠뜨린 글자
  "adventurer-starter": { blurb: "초반 성장 입문 세트" },
  // 아래 둘은 카드에 상품 설명(스토어 등록 글)이 그대로 떴다 — 줄표 · 광고 문구라 게임 카드 글만 따로 둔다 (2026-12-18, 사용자: "ai slop체를 기본적으로 삭제")
  "daily-deal": { blurb: "하루 1번 사는 작은 보급" },
  "season-pass": { blurb: `4주 유료 트랙: ${SEASON_PAID_SUMMARY}` },
  "pack-wall": { blurb: "벽에 막혔을 때 1회" },
  "pack-rebirth": { blurb: "첫 환생 뒤 1회" },
  "patron-30d": { blurb: "30일 동안 매일" },
  "char-obsidian": charShopCopy("obsidian"),
  "char-dawn": charShopCopy("dawn"),
  "char-ember": charShopCopy("ember"),
  "char-frost": charShopCopy("frost"),
};

/** 실제 앱 이탈이 이 시간 이상일 때만 귀환 정산을 표시한다. */
const IDLE_REPORT_MIN_SECONDS = 10 * 60;

/** 피해 출처 — 숫자 색·아이콘을 분리해 "누가 때렸는지" 읽히게 한다 (첫 플레이 점검표 #2) */
type FloatSource = "tap" | "hero" | "ally" | "skill";

type FloatText = {
  id: number;
  x: number;
  y: number;
  text: string;
  crit: boolean;
  source: FloatSource;
  hue?: number;
  /** 스킬 숫자에 붙는 이름("꼬리 치기 박자")·아이콘 — 누가 무엇으로 때렸는지 */
  label?: string;
  skill?: TitanSkillId;
  /** 평타 연타 합산 숫자(2026-10-21) — 같은 숫자에 더하며 다시 튀어 오른다(bump 가 key) */
  sum?: boolean;
  bump?: number;
};

/** 스킬 발동 연출 한 조각 — 좌표는 필드 기준 px (2026-10-06) */
type SkillShot = { id: number; kind: "shot" | "beam" | "impact" | "link" | "aura" | "proj"; skill?: TitanSkillId; rarity?: AllyRarity; fly?: number; element: string; x: number; y: number; dx: number; dy: number; ang: number; len: number; big: boolean };

type FxBurst = {
  id: number;
  kind: "slash" | "thrust" | "hit" | "ally" | "strike" | "crit" | "clone" | "warcry" | "spark" | "burst" | "debris" | "bolt" | "coin" | `sig-${SigFx}` | `tierhit-${AllyRarity}`;
  x: number;
  y: number;
  hue?: number;
  /** 때린 쪽 속성(fire·water·earth·wind·blade·light) — 타격 그림 색 (2026-10-21) */
  el?: string;
  /** 덧붙는 클래스 — 상위 동료 시그니처 큰 폭발 'sig-ult t-UR' (2026-11-16) */
  mod?: string;
};

/** 버프 상태 — 만료 시각(performance.now 기준)과 그때의 수치. 값은 titans/skills.ts가 정한다 */
type BuffState = {
  critUntil: number;
  critBonus: number;
  cloneUntil: number;
  cloneMult: number;
  warcryUntil: number;
  warMult: number;
  /** 동료 고무를 건 스킬마다 (2026-12-07) — 바위 수호 · 번개 연계가 같은 칸(war)이라 나중 것이 앞 배율을 덮어썼다. 이제 걸린 것끼리 곱한다 */
  warParts?: { id: string; value: number; until: number }[];
  hasteUntil: number;
  hasteMult: number;
  freezeUntil: number;
  burnUntil: number;
  /** 초당 화상 피해(절대값 — 시전 시점의 탭 기본 피해 × 배율) */
  burnPerSec: number;
  burnBossOnly: boolean;
};

const EMPTY_BUFFS: BuffState = { critUntil: 0, critBonus: 0, cloneUntil: 0, cloneMult: 1, warcryUntil: 0, warMult: 1, warParts: [], hasteUntil: 0, hasteMult: 1, freezeUntil: 0, burnUntil: 0, burnPerSec: 0, burnBossOnly: false };
/** 들판 아이템 거대화 피해 배율(2026-12-18) */
const GIANT_DMG = 1.6;
/** 지금 동료 고무 배율 — 걸린 스킬(warParts)끼리 곱한다. 옛 상태(warParts 없음)는 예전처럼 warMult */
function warMultAt(b: BuffState, now: number): number {
  if (b.warParts && b.warParts.length) return b.warParts.reduce((m, p) => (now < p.until ? m * p.value : m), 1);
  return now < b.warcryUntil ? b.warMult : 1;
}
/** 고무 한 갈래를 얹는다 — 같은 출처는 갈아 끼우고 끝난 갈래는 버린다. 슬롯 스킬 · 캐릭터 고유 스킬(char:<id>)이 같이 쓴다 */
function withWarPart(b: BuffState, id: string, value: number, until: number, now: number): BuffState {
  const parts = [...(b.warParts ?? []).filter((p) => p.until > now && p.id !== id), { id, value, until }];
  return { ...b, warcryUntil: Math.max(b.warcryUntil, until), warMult: parts.reduce((m, p) => m * p.value, 1), warParts: parts };
}
const AUTO_SKILL_ORDER = autoSkillOrder();

type CooldownMap = Record<TitanSkillId, number>;
type BattlePhase = "combat" | "monster-death" | "boss-ready" | "stage-clear" | "stage-exit" | "stage-enter";

function emptyCds(): CooldownMap {
  return Object.fromEntries(SKILLS.map((skill) => [skill.id, 0])) as CooldownMap;
}

function shoulderTrainingMaterials(level: number): { expedition: number; beat: number } {
  if (level < 5) return { expedition: 0, beat: 0 };
  if (level < 15) return { expedition: 1 + Math.floor((level - 5) / 3), beat: 0 };
  return { expedition: 4 + Math.floor((level - 15) / 4), beat: 1 + Math.floor((level - 15) / 5) };
}

/** 긴급 의뢰 골드에 곱하는 영구 배수 — 펫 · 탈것 · 갑옷 · 대장 사다리 · 결정/유물. 도감 · 워밍업 · 첫 클리어 2배는 처치 골드에만 붙는다 */
function urgentGoldMul(character: CharacterProgress, save: TitansSave, permGoldMul: number): number {
  return (1 + activePetEffect(character.pets, character.activePet, "gold", character.petStages)) * (1 + activeMountGold(character.mounts, character.activeMount))
    * gearEffects(gearMasteryOf(save.equipmentTraining), character.gearEnhance).goldMul * ladderEffects(character.bossLadder).goldMul * permGoldMul
    * gearRuneEffects(character.gearRunes, character.equippedGear, character.gearSetLevels).goldMul;   // 황금 룬 (equipment/gearRunes, 2026-11-17)
}

/**
 * 무료 지급 게이트 (과금 점검): ₩ 상품 6종을 무료로 1회씩 주던 QA 경로는 개발 빌드 또는
 * `dodgebullets:qa-free-store` 플래그에서만 열린다(QA 빌드 한정). 출시 빌드에서는 토스·플레이 결제로만 팔고, 결제가 안 되는 웹에서는 유료 상품을 숨긴다.
 */
const FREE_STORE_ENABLED =
  import.meta.env.DEV ||
  (QA_BUILD && typeof localStorage !== "undefined" && (() => { try { return localStorage.getItem("dodgebullets:qa-free-store") === "1"; } catch { return false; } })());

/** 룬 표지 글자 — 불꽃 · 바람 · 대지 · 황금 */
const RUNE_GLYPH: Record<RuneId, string> = { flame: "불", gale: "풍", earth: "땅", gold: "금" };

/** 대장 앞 강화 3택 (2026-12-07 추가 · 2026-12-11 사용자 요청으로 끔) */
const BOSS_PICK_ON = false;

/** 닫은 순간 제안 · 알림 — TitansGame 이 다시 그려져도(모험 · 다른 화면에서 돌아옴) 이번 실행 동안은 다시 띄우지 않는다.
 *  2026-12-17 리뷰: 보스 실패 뒤 벽 돌파 세트 제안과 "벽 도달" 알림이 닫아도 돌아오면 다시 떴다(useState 라 다시 그릴 때 비었다) */
const sessionDismissed: { offers: string[]; alerts: string[] } = { offers: [], alerts: [] };

/** 층 안 진행(몇 번째 몬스터) — 마이페이지 · 초원 수비전 · 균열에 다녀오면 TitansGame 이 새로 붙어 wave 가 1 로 돌아갔다(2026-12-30 슬롭 피드백 "화면 바꾸면 스테이지 진행이 초기화").
 *  모듈에 들고 있다가 같은 계정 · 같은 층으로 30분 안에 돌아오면 그 몬스터부터 다시. 대장 · 특수 대결은 담지 않는다(대장은 늘 다시 도전 단추로) */
let huntWaveMemo: { user: string; stage: number; wave: number; at: number } | null = null;
const HUNT_WAVE_MEMO_MS = 30 * 60 * 1000;

export function TitansGame({ insets, userHash, forgedWeaponLevel: drumLevel = 0, armorLevel = 0, onOpenContent, onOpenEvents, attendanceDue = false, onOpenAttendance, settingsNode, initialTab, initialCampStep }: TitansGameProps) {
  if (import.meta.env.DEV) { const w = window as unknown as { __titansRenders?: number }; w.__titansRenders = (w.__titansRenders ?? 0) + 1; }   // scripts/_probe-render.mjs
  const [save, setSave] = useState<TitansSave>(() => defaultTitansSave());
  const [ready, setReady] = useState(false);
  const [tab, setTabRaw] = useState<ShopTab>(initialTab ?? "sword");
  const [khanGrowth, setKhanGrowth] = useState<KhanGrowthSave>(() => loadKhanGrowth(userHash));
  const khanFx = useMemo(() => computeKhanEffects(khanGrowth), [khanGrowth]);
  const khanFxRef = useRef(khanFx);
  khanFxRef.current = khanFx;
  useEffect(() => { setKhanGrowth(loadKhanGrowth(userHash)); }, [userHash]);
  useEffect(() => { saveKhanGrowth(userHash, khanGrowth); }, [userHash, khanGrowth]);
  /** 가로 화면의 장비 성장·스킬 서랍 (2026-10-15, 사용자: "가로모드에 장비성장 스킬 ui 가 하단으로 빠지고 맵이 잘 보이게") — 세로에선 쓰지 않는다 */
  const [growthOpen, setGrowthOpen] = useState(false);
  const [premiumCategory, setPremiumCategory] = useState<PremiumCategory>("currency");
  const [petSub, setPetSub] = useState<"pet" | "mount">("pet");
  // 펫 · 탈것 목록의 "+N종" 칸을 눌러 펼쳤는지(2026-12-28 UI 리팩토링 6, ui/rosterFold)
  const [rosterAll, setRosterAll] = useState<{ pet?: boolean; mount?: boolean }>({});
  const [pickedMount, setPickedMount] = useState<MountId>("horse");
  const [wave, setWave] = useState(1);
  const [boss, setBoss] = useState(false);
  const [chesterson, setChesterson] = useState(false);
  const [hp, setHp] = useState(10);
  const [maxHp, setMaxHp] = useState(10);
  const [bossLeft, setBossLeft] = useState(BOSS_TIME_SEC);
  // 보스 약점 (2026-10-08, titans/bossWeak.ts) — 8초마다 바뀐다. 사냥 강화 선택권이 있으면 3장을 띄운다 (titans/huntPerks.ts)
  const [bossWeak, setBossWeak] = useState<BossWeak | null>(null);
  const bossWeakRef = useRef<BossWeak | null>(null);
  const [bossReady, setBossReady] = useState(false);
  // 목장에 들어올 때의 골드 — 목장 실시간 사냥 창이 "그 뒤로 사냥으로 번 골드"를 보인다(2026-12-31)
  //   탭이 바뀐 그 그림에서 한 번 적는다(렌더 중 상태 맞추기 — 효과로 하면 한 그림 늦는다)
  //   저장을 다 불러오기(ready) 전 골드(0)는 기준으로 쓰지 않는다 — 켜자마자 "+수백 골드"가 떴다
  const [ranchEntry, setRanchEntry] = useState<{ tab: string; ready: boolean; gold: number }>({ tab: "", ready: false, gold: 0 });
  if (ranchEntry.tab !== tab || ranchEntry.ready !== ready) setRanchEntry({ tab, ready, gold: save.gold });
  const [monsterHit, setMonsterHit] = useState(0);
  /** 보스 처치 3단계 (계획안 B): 1 경직 → 2 균열 → 3 붕괴+골드 분출. 0이면 없음 */
  const [bossBreak, setBossBreak] = useState<0 | 1 | 2 | 3>(0);
  const [impact, setImpact] = useState<"normal" | "critical" | null>(null);
  const [floats, setFloats] = useState<FloatText[]>([]);
  const [fx, setFx] = useState<FxBurst[]>([]);
  const [shots, setShots] = useState<SkillShot[]>([]);
  const shotIdRef = useRef(0);
  /** 버프 종류 → 건 스킬 (영웅 머리 위 강화 칸) */
  const [buffSource, setBuffSource] = useState<Partial<Record<BuffKind, TitanSkillId>>>({});
  const [toast, setToast] = useState("");
  const [cds, setCds] = useState<CooldownMap>(() => emptyCds());
  const [buffs, setBuffs] = useState<BuffState>(EMPTY_BUFFS);
  /** 소환 결과 연출 (확률형 재설계) — 카드 뒤집기 모달. null이면 닫힘 */
  const [gachaReveal, setGachaReveal] = useState<PullResult[] | null>(null);
  /** 새 동료 소개 (2026-11-16) — 결과 창을 닫은 뒤 처음 얻은 영웅 이상을 한 명씩. at = 지금 보이는 차례 */
  const [allyShowcase, setAllyShowcase] = useState<{ ids: TitanHeroId[]; at: number } | null>(null);
  // 첫 탭 = 모두 공개 창(카드당 0.18초)은 결과가 실제로 그려진 다음 프레임부터 잰다(2026-11-03) — 결과 창을 처음 그릴 때 메인 스레드가 멈춰(CPU 4배 저하에서 수 초)
  // 커밋 시각부터 재면 창이 그 사이 지나가, 멈춘 화면에서 누른 첫 탭이 카드를 못 본 채 닫았다. 그려지기 전 탭은 모두 공개로
  useLayoutEffect(() => {
    if (!gachaReveal) return;
    gachaRevealAtRef.current = Number.POSITIVE_INFINITY;
    let inner = 0;
    const outer = window.requestAnimationFrame(() => { inner = window.requestAnimationFrame(() => { gachaRevealAtRef.current = Date.now(); }); });
    return () => { window.cancelAnimationFrame(outer); window.cancelAnimationFrame(inner); };
  }, [gachaReveal]);
  /** 연출 카드 설명 (2026-10-14): 탭/마우스 오버한 카드 — 등급 설명·역할·특성·능력치 */
  const [gachaFocus, setGachaFocus] = useState<number | null>(null);
  /** 소환진 사전 연출 (계획안 E) — 1.2초 뒤 gachaReveal로 넘어간다 */
  const [gachaSummoning, setGachaSummoning] = useState<{ tier: AllyRarity; count: number } | null>(null);
  const [showGachaRates, setShowGachaRates] = useState(false);
  /** 상점 유물 뽑기 결과 (titans/relics drawRelicShards, 2026-10-26) — 나온 조각 차례 */
  const [relicDrawResult, setRelicDrawResult] = useState<RelicId[] | null>(null);
  /** 유물 뽑기 소환진 (2026-10-28, "상점 유물뽑기에 동료처럼 이펙트") — 1.2초 뒤 결과 */
  const [relicSummoning, setRelicSummoning] = useState<{ tier: RelicTierRank; count: number } | null>(null);
  /** 스킬 뽑기 (2026-10-28 titans/skillGacha.ts) — 소환진 · 공개 · 확률 정보를 펼친 재화 */
  const [skillSummoning, setSkillSummoning] = useState<{ tier: RelicTierRank; count: number } | null>(null);
  /** 소환진을 눌러 바로 공개 (2026-11-02, 사용자: "부드러운 조작감") — 동료 · 유물 · 스킬 소환 공통 */
  const summonSkipRef = useRef<(() => void) | null>(null);
  const runSummon = (reveal: () => void, ms = 1200) => {
    let done = false;
    const go = () => { if (done) return; done = true; summonSkipRef.current = null; reveal(); };
    summonSkipRef.current = go;
    window.setTimeout(go, ms);
  };
  /** 결과 카드가 차례로 뜨는 중이면 첫 탭은 모두 공개, 그다음 탭이 닫기 */
  const [gachaRevealAll, setGachaRevealAll] = useState(false);
  const gachaRevealAtRef = useRef(0);
  const gachaBestSfxRef = useRef(0);
  const gachaOpenRef = useRef(false);
  useEffect(() => { gachaOpenRef.current = !!gachaSummoning || !!gachaReveal || !!allyShowcase; }, [gachaSummoning, gachaReveal, allyShowcase]);
  /** 서랍 닫기 — 짧게 내려간 뒤 사냥터로 (2026-11-02). 예전엔 바로 사라졌다 */
  const [sheetClosing, setSheetClosing] = useState(false);
  const sheetDragY = useRef<number | null>(null);
  const [skillDrawResult, setSkillDrawResult] = useState<TitanSkillId[] | null>(null);
  const [skillRatesOpen, setSkillRatesOpen] = useState<SkillBanner | null>(null);
  /** 파견 출정 팝업 (2026-10-27, 사용자: "파견 출정 시 간단한 애니 팝업") — 동료가 오른쪽으로 걸어 나간다 · 1.6초 뒤 저절로 닫힘 */
  const [expeditionSendPop, setExpeditionSendPop] = useState<{ allyId: TitanHeroId; hours: number; seq: number } | null>(null);
  useEffect(() => {
    if (!expeditionSendPop) return;
    const t = window.setTimeout(() => setExpeditionSendPop(null), 1600);
    return () => window.clearTimeout(t);
  }, [expeditionSendPop]);
  const [showRelicRates, setShowRelicRates] = useState(false);
  /** 동료 값 조정 다시 계산 안내 (2026-10-27) — normalizeTitansSave 가 남긴 rebalanceNotice */
  const [rebalanceInfo, setRebalanceInfo] = useState<NonNullable<TitansSave["rebalanceNotice"]> | null>(null);
  /** 상점 유물 뽑기 — 고른 등급 탭 */
  const [relicShopBanner, setRelicShopBanner] = useState<RelicBanner>("gold");
  const [skillSlotTab, setSkillSlotTab] = useState<TitanSkillSlot | null>(null);   // 스킬 목록 필터 — null = 전체. 조합 칸을 눌러도 바뀐다
  // 목록 필터 (2026-11-04, 사용자: "카테고리 그룹처럼 짓지말고 내용들을 나열 · 필터 버튼을 작게")
  const packageFilter: string = "all";
  /** 패키지에서 펼친 상품 · 동료 뽑기 확률 · 천장 펼침 (2026-11-05, 사용자: "단순 명료하게") */
  const [pkgOpen, setPkgOpen] = useState<string | null>(null);
  const [questAuto, setQuestAuto] = useState<{ count: number; cost: number } | null>(null);   // 퀘스트 자동 진행 확인 창 (2026-12-18)
  const [gachaDetailOpen, setGachaDetailOpen] = useState(false);
  const [animMode, setAnimMode] = useState<"idle" | "attack">("idle");
  /** 릴스에서 가져온 순간들 (titans/huntMoments) — 황금 몬스터 시간 제한 · 무기 기술 칸 · 크게 찍히는 글자 */
  const [goldenRush, setGoldenRush] = useState<{ hits: number } | null>(null);
  // 2026-12-28 준카소 기믹 피드백 — 층을 넘긴 순간의 정산 한 줄(2.5초, 누르면 닫힘) · 손으로 쓴 스킬 이름 띠(0.8초) · 처음 한 번만 뜨는 안내 줄.
  // 대장 등장은 이미 "대장 등장!" 도장(showHuntStamp, 2026-12-15)이 1.5초 뜬다 — 띠를 하나 더 두지 않고 대장 머리 위 체력 막대만 굵게 했다(gimmick1228.css)
  const [clearSum, setClearSum] = useState<{ gold: number; key: number } | null>(null);
  const [castBanner, setCastBanner] = useState<{ name: string; key: number } | null>(null);
  const [huntHint, setHuntHint] = useState<{ text: string; key: number } | null>(null);
  /** 이 층에서 처치로 번 골드 — 층을 넘기면 정산 한 줄에 쓰고 비운다 */
  const stageGoldRef = useRef(0);
  const showCastBanner = (name: string) => {
    const key = performance.now();
    setCastBanner({ name, key });
    window.setTimeout(() => setCastBanner((c) => (c?.key === key ? null : c)), 800);
  };
  const [huntStamp, setHuntStamp] = useState<{ text: string; sub?: string; tone: "gold" | "record"; seq: number } | null>(null);
  const recordShownRef = useRef(-1);
  const showHuntStamp = (text: string, sub: string | undefined, tone: "gold" | "record") => {
    const seq = performance.now();
    setHuntStamp({ text, sub, tone, seq });
    window.setTimeout(() => setHuntStamp((cur) => (cur?.seq === seq ? null : cur)), 1500);
  };
  /** 탈것 위 방어 — 몬스터가 덤빌 때 480ms. 공격 칸보다 앞선다(뜸해서 안 그러면 거의 안 보인다) */
  const [rideGuard, setRideGuard] = useState(false);
  const rideGuardUntilRef = useRef(0);
  // 프레임은 전체 화면 상태가 아니다 (2026-11-02) — 초당 5~17번 넘어갈 때마다 5천 줄 화면 전체가 다시 그려졌다. 주인공(HeroFrameChar)만 구독한다
  const frameStore = useRef(createFrameStore()).current;
  const setFrameIdx = frameStore.set;
  const [skillVisual, setSkillVisual] = useState<TitanSkillId | null>(null);
  /** 시전 등급 연출 (2026-10-28) — 스킬 등급(SKILL_TIER)이 높을수록 전장 전체 빛 · 고리가 커진다(hunt-motion.css .skill-tier-fx) */
  const [tierFx, setTierFx] = useState<{ id: TitanSkillId; tier: AllyRarity; seq: number; x: number; y: number } | null>(null);
  /** 상위 동료 시그니처 컷인 (2026-11-16, 사용자: "전장에서 쓰는 고유 기술을 크게") — 전설(SSR) 이상. 스킬 시전 연출과 겹치지 않게 그 뒤 1.5초는 쉰다 */
  const [allyCut, setAllyCut] = useState<{ id: TitanHeroId; tier: AllyRarity; move: string; seq: number } | null>(null);
  const allyCutAtRef = useRef<{ global: number; skill: number; by: Partial<Record<TitanHeroId, number>> }>({ global: 0, skill: 0, by: {} });
  /** 장착 연출 (2026-10-28, 사용자: "실제 장착시 바로 스킬 이펙트 화려하게") — 카드 · 칸이 빛나고 전장에서 그 스킬 시전 연출을 한 번(피해 · 쿨타임 없음) */
  const [equipFx, setEquipFx] = useState<{ id: TitanSkillId; seq: number } | null>(null);
  /** 펫 덤빔(2026-10-28) — 번호가 바뀔 때마다 주인공 곁 펫이 몬스터 쪽으로 뛰었다 돌아온다(hunt-motion.css .hero-pet.pet-attack) */
  const [petAtk, setPetAtk] = useState(0);
  /** 펫이 뛰어드는 길 — 뛰는 순간 몬스터까지 재서 정한다(titans/partyMotion.css) */
  const [petMove, setPetMove] = useState<CSSProperties>({});
  const petRestRef = useRef(0);
  const petAccRef = useRef(0);
  const [allyPulse, setAllyPulse] = useState<Record<string, number>>({});
  // 위에서 보는 사냥터(2026-12-11, titans/topdown) — 켜져 있으면 캔버스가 같은 전투를 그린다(꺼져 있으면 ref 는 null)
  const topdownRef = useRef<TopdownHandle>(null);
  const topView = useHuntView() === "top";
  const topViewRef = useRef(topView);
  topViewRef.current = topView;
  // 몬스터 한 번 덤빔 = 동료 한 명 피격 (2026-10-19) — 예전엔 한 카운터를 전원이 받아 덤빌 때마다 파티가 같이 움찔하고 공격이 끊겼다
  const [allyHit, setAllyHit] = useState<Record<string, number>>({});
  /** 원정대 체력 (titans/bossPressure, 2026-10-27) — 대장전마다 1 에서 시작, 대장의 공격이 깎는다. 0 이면 대장 도전 실패 */
  const partyHpRef = useRef(1);
  /** 들판 아이템 "칸의 투구"(거대화) 효과가 끝나는 때(performance.now) — 주인공 피해 ×GIANT_DMG */
  const giantUntilRef = useRef(0);
  const [partyHp, setPartyHp] = useState(1);
  const partyDownRef = useRef(false);
  /** 원정대 쓰러짐 연출 (2026-10-28, 사용자: "죽는모션 피격 애니메이션 모두 수정") — 대장 반격에 체력 0 이면 1.3초 쓰러졌다 일어난다 */
  const [partyKo, setPartyKo] = useState(0);
  // 손으로 깨는 새 층(2026-12-30, progression/stageChallenge, 사용자: "궁수의전설처럼 스테이지별로 깨서 컨트롤에 집중") — 도전 중인 층(null = 자동 사냥) · 결과 카드
  const [challenge, setChallengeState] = useState<number | null>(null);
  const challengeRef = useRef<number | null>(null);
  // 도전 제한 시간(2026-12-31, progression/stageChallenge CHALLENGE_TIME_SEC) — 도전을 새로 열 때마다(층 도전 · 1층 다시 도전 · 켤 때 이어 가기) 처음부터
  const challengeLeftRef = useRef(CHALLENGE_TIME_SEC);
  const [challengeLeft, setChallengeLeft] = useState(CHALLENGE_TIME_SEC);
  const setChallenge = useCallback((v: number | null) => { if (v !== null) { challengeLeftRef.current = CHALLENGE_TIME_SEC; setChallengeLeft(CHALLENGE_TIME_SEC); } challengeRef.current = v; setChallengeState(v); }, []);
  // 목동 런(2026-12-30, herd/HerdRun) — 목장 양 우리(pen) · 개집(kennel) 분리(2026-12-31)
  const [herdOpen, setHerdOpen] = useState(false);
  const [herdMode, setHerdMode] = useState<"pen" | "kennel">("pen");
  // 스테이지 일반 / 어려움 등급 (2026-12-31) — 같은 날 목장의 고르는 단추를 걷었다(사용자: "어려움 일반 … 삭제하고 그냥 자동 사냥으로 진행하게"). 고를 곳이 없으니 늘 일반이다.
  //   어려움으로 저장해 둔 기기도 일반으로 돈다 — 저장 키(dodgebullets:stage-diff:v1:, save/keys.ts)는 지우지 않고 읽지만 않는다
  const [difficulty] = useState<"normal" | "hard">("normal");
  const difficultyRef = useRef<"normal" | "hard">(difficulty);
  difficultyRef.current = difficulty;
  // VIP 누적 결제 등급 & 모달 (2026-12-31)
  const [vip, setVip] = useState<VipSave>(() => loadVip(userHash));
  const vipRef = useRef<VipSave>(vip);
  vipRef.current = vip;
  const [vipModalOpen, setVipModalOpen] = useState(false);
  // 기본공격 버튼 수동 홀드 (AUTO OFF 일 때 직접 공격)
  const attackHoldRef = useRef(false);
  const [attackHolding, setAttackHolding] = useState(false);
  const [challengeCard, setChallengeCard] = useState<{ kind: "clear" | "fail"; stage: number; retry: boolean; key: number; timeout?: boolean } | null>(null);
  const failChallengeRef = useRef<(down: boolean, timeout?: boolean) => void>(() => {});
  // 차원 균열 = 방 전투의 던전 변형(2026-12-30, events/riftRoom) — 깬 층에서 RIFT_ROOM_SEC 초, 처치 수로 등급. null = 균열 판 아님. 도전(challenge)과 따로 둬 도달 층 기록을 건드리지 않는다
  const [riftRun, setRiftRunState] = useState<{ base: RiftBase; kills: number; left: number } | null>(null);
  const riftRunRef = useRef<{ base: RiftBase; kills: number; left: number } | null>(null);
  const setRiftRun = useCallback((v: { base: RiftBase; kills: number; left: number } | null) => { riftRunRef.current = v; setRiftRunState(v ? { ...v } : null); }, []);
  const finishRiftRef = useRef<() => void>(() => {});
  /** 대장전 · 특수 대결 중에 진입하면 그 싸움을 끊지 않고 끝난 뒤 연다 */
  const riftQueuedRef = useRef<RiftBase | null>(null);
  const lastBossHitLeftRef = useRef(0);
  /** 동료 위 피해 숫자 — 몬스터 · 대장의 공격 */
  const [partyDmg, setPartyDmg] = useState<{ id: string; text: string; key: number; boss: boolean } | null>(null);
  const [equippedShoulder, setEquippedShoulder] = useState<ShoulderId | null>(null);
  const [skillPoints, setSkillPoints] = useState(0);
  const [redGems, setRedGems] = useState(0);
  // 결제로 받은 스킬 코어 — 진행도의 pendingSkillCores 를 사냥터 저장이 준비된 뒤에 옮긴다 (부팅 정산·실시간 결제 공통, 리뷰 #4).
  // 진행도 큐에서 0 으로 만들며 그 순간의 정확한 개수를 받아 더하므로 두 번 더해지지 않는다
  const coresMovingRef = useRef(false);
  // 스토어 가격을 받으면 다시 그린다 (payments/prices)
  const [, setPriceTick] = useState(0);
  useEffect(() => { const off = onStorePricesChanged(() => setPriceTick((t) => t + 1)); return () => { off(); }; }, []);
  // 지갑 숫자는 굴러간다 — 뚝 바뀌면 웹 같다 (2026-10-01)
  const [claimingProduct, setClaimingProduct] = useState<string | null>(null);
  const [character, setCharacter] = useState<CharacterProgress>(() => emptyCharacterProgress());
  // 주인공 무기 (2026-10-15, 사용자: "캐릭터 아이템도 북 외에도 두 가지 더") — 북은 대장간 북(+0~15), 활·지팡이는 대장간 원정 무기(+0~20 → 15 눈금)
  // 주인공 무기 4종 (2026-10-27, titans/weapons.ts) — 검은 대장간 단계(예전 북 자리), 창 · 활 · 지팡이는 대장간 무기 강화(0~20 → 15 눈금)
  /** 고른 무기(저장) — 2026-10-28 (사용자: "아이템 탈부착은 다음 스테이지에 반영되게") 사냥터 모습 · 공격은 appliedLook(지금 스테이지에 들고 들어온 장비) */
  // 캐릭터마다 무기 하나(2026-12-21)라 캐릭터 무기가 먼저다. 저장 무기만 보면 캐릭터를 바꾼 직후 옛 무기 키로 시트를 찾다 없으면 옛 작은 도트(chars3)로 떨어졌다(2026-12-28 사용자 캡처)
  const wantedWeaponKind: WeaponKind = characterWeapon(character.activeCharacter) ?? character.equippedWeaponKind ?? "sword";
  // 고른 무기를 든 시트를 미리 받는다 — 다음 몬스터에서 바꿔 들 때 깜빡이지 않게 (2026-12-09)
  const wantedMounted = isMountId(character.activeMount);
  useEffect(() => { preloadHeroLook(character.activeCharacter ?? "default", wantedWeaponKind, wantedMounted); }, [character.activeCharacter, wantedWeaponKind, wantedMounted]);
  const [appliedLook, setAppliedLook] = useState<{ weaponKind: WeaponKind; weaponSkin: string; shoulder: ShoulderId | null } | null>(null);
  /** 고른 장비(아래에서 매 렌더 채운다) — spawn 이 다음 몬스터를 부를 때 꺼내 든다 */
  const lookWantedRef = useRef<{ weaponKind: WeaponKind; weaponSkin: string; shoulder: ShoulderId | null } | null>(null);
  //   "다음 몬스터부터 바꿔 든다"는 무기를 고를 수 있을 때의 규칙 — 캐릭터 고정 무기와 다르면 들고 있던 무기를 버리고 캐릭터 무기를 바로 든다
  const weaponKind: WeaponKind = appliedLook && appliedLook.weaponKind === (characterWeapon(character.activeCharacter) ?? appliedLook.weaponKind) ? appliedLook.weaponKind : wantedWeaponKind;
  const forgedWeaponLevel = weaponHuntLevel(weaponKind, drumLevel, character.expeditionWeaponForge ?? {});
  /** 메인 루프(의존성 고정)가 읽는 지금 무기 단계 */
  /** DEV — 준 피해 합계(출처별). 무기 밸런스를 실제 게임에서 잰다(scripts/_probe-weapon-dps.mjs) */
  const devDmgRef = useRef<Record<string, number>>({});
  // 피해에 더하는 대장간 눈금 — 창 · 활 · 지팡이는 20단계 모두 오른다(titans/weapons weaponForgeBonus). 그림 · 표시는 forgedWeaponLevel(0~15)
  const forgeBonus = weaponForgeBonus(weaponKind, drumLevel, character.expeditionWeaponForge ?? {});
  // 세트 파츠 룬 (equipment/gearRunes, 2026-11-17) — 불꽃 치명 · 바람 동료 속도 · 대지 대장 시간 · 황금 골드. 낀 파츠의 열린 홈만 · 룬마다 상한
  const runeFx = useMemo(() => gearRuneEffects(character.gearRunes, character.equippedGear, character.gearSetLevels), [character.gearRunes, character.equippedGear, character.gearSetLevels]);
  // 공명한 파츠 → 입은 모습이 룬 색으로 빛난다(EquippedCharacter data-res)
  const resonantRunes = useMemo(() => resonantRunesOf(character.equippedGear, character.gearSetLevels, character.gearRunes), [character.equippedGear, character.gearSetLevels, character.gearRunes]);
  const runeFxRef = useRef(runeFx);
  runeFxRef.current = runeFx;
  const forgeBonusRef = useRef(forgeBonus);
  forgeBonusRef.current = forgeBonus;
  // 캐릭터 체력 · 방어(titans/combatBody, 2026-12-31) — 캐릭터 · 레벨 · 무기 갈래 · 무기 등급으로 받는 피해 배율이 정해진다(대장 · 도전 층 · 원거리 탄에 맞을 때)
  const heroTaken = heroBody(character.activeCharacter || "default", charLevelOf(character).level, weaponKind, weaponGrade(forgedWeaponLevel)).taken;
  const heroTakenRef = useRef(heroTaken);
  heroTakenRef.current = heroTaken;
  // 대장간 견갑 강화(0~15) — 동료 지원 배율. 예전엔 아무도 안 쓰는 shoulderEnhance 를 읽어 늘 0 이었다(2026-11-17)
  const armorLevelRef = useRef(armorLevel);
  armorLevelRef.current = armorLevel;
  const forgedWeaponLevelRef = useRef(forgedWeaponLevel);
  forgedWeaponLevelRef.current = forgedWeaponLevel;
  const weaponKindRef = useRef<WeaponKind>(weaponKind);
  weaponKindRef.current = weaponKind;
  const weaponTechRef = useRef(0);
  // 하한 2 — 기본 스킬(도토리 북치기)이 시동기 한도 1을 선점해 Lv.11까지 다른 시동기를 못 배우던 함정 제거
  // 테스트 모드 해금 (2026-10-16, progression/qaUnlock) — 스킬 칸·보유 한도·콘텐츠 카드 잠금을 읽을 때만 연다. 설정에서 끄면 바로 다시 잠긴다
  const qaOpen = useSyncExternalStore(subscribeQaUnlock, qaUnlockOpen, () => false);
  const skillTypeCapacity = qaOpen ? 10 : Math.min(10, Math.max(2, Math.ceil(character.level / 10)));
  const [idleReport, setIdleReport] = useState<{
    result: IdleYield;
    stage: number;
    bottleneck: IdleBottleneck;
    /** 희귀 드랍 (2026-10-29) — 정산 화면을 열 때 정해 보여 주고, 받을 때 남은 조각(relicSpare) · 스킬 카드(copies)로 들어간다 */
    drops: { relics: RelicId[]; skills: TitanSkillId[] };
  } | null>(null);
  /** 귀환 정산 창을 열었나 — 저절로 열지 않고 우편함 맨 위 "귀환 정산" 줄을 눌러 연다(2026-12-21 사용자: "ui 바로 띄우지 말고 퀘스트로만 가이드하고 ui 다 보이게") */
  const [idleReportOpen, setIdleReportOpen] = useState(false);
  /** 귀환 정산을 띄울 차례를 기다리는 중이면 취소 함수(titans/huntPause whenScreenFree) */
  const idleGateRef = useRef<(() => void) | null>(null);
  // 오른쪽 아이콘 줄은 알림 · 캠프 둘만 남아 접기를 뺐다(2026-12-28 UI 리팩토링 3). 늘 펼친다 — 저장 키 hunt-rail-folded 는 읽지도 지우지도 않는다
  const railRef = useRef<HTMLDivElement>(null);
  // 캠프를 특정 곳(상인)으로 바로 연다 — 상점 안내가 캠프 상인 한 곳으로 모였다(UI 리팩토링 4). seq 가 바뀌면 캠프를 새로 그린다
  //   step 은 정복 지도처럼 목장 안 단계를 바로 여는 길(2026-12-30 수비전 진입 하나로)
  const [campSpot, setCampSpot] = useState<{ spot?: CampSpotId; step?: CampStep; pick?: "dodge"; seq: number } | null>(() => (initialCampStep ? { step: initialCampStep, seq: 1 } : null));
  useEffect(() => () => idleGateRef.current?.(), []);
  const [gateNotice, setGateNotice] = useState(false);
  // 잠긴 지역 창은 지역마다 한 번만(2026-12-31 평가: 자동 사냥이 상한 층 대장을 되풀이해 잡을 때마다 창이 다시 떠 보스전 위에 겹쳤다) — 그 뒤로는 한 줄 안내만
  const gateShownRef = useRef(0);
  const [shardPackTarget, setShardPackTarget] = useState<TitanHeroId>("mia");
  const [battlePhase, setBattlePhase] = useState<BattlePhase>("combat");
  /** QoL — 일괄 레벨업 수량 (0 = MAX) */
  const [buyAmount, setBuyAmount] = useState<1 | 10 | 0>(1);
  /** 펼친 카드(동료 · 스킬) — 접힌 카드는 이름 · 한 줄 · 오른쪽 주 버튼 하나만, 누르면 설명 · 보조 버튼 (2026-10-22, 사용자: "버튼과 글자가 너무 많다 · 버튼은 최대한 우측") */
  const [openCard, setOpenCard] = useState<string | null>(null);
  /** 퀘스트 (titans/quests.ts, 2026-10-26) — 주기 진행은 ref 로 돌리고 골드가 들어올 때만 저장 · 화면 막대는 퀘스트 탭일 때만 250ms 마다 */
  const questAccRef = useRef(0);
  const questProgRef = useRef<number[]>([]);
  const [questProg, setQuestProg] = useState<number[]>([]);
  const [questDone, setQuestDone] = useState<{ rows: number[]; key: number } | null>(null);
  /** 전환이 끝나면 부를 spawn(스테이지, 처치 수) — 건너뛰기가 같은 걸 바로 부른다 */
  const pendingSpawnRef = useRef<[number, number] | null>(null);
  /** spawn 이 건 "대열 준비" 타이머 — 이게 돌아야 교전이 시작된다. 전환 스킵은 이것만 남기고 지운다 */
  const formationTimerRef = useRef<number | null>(null);
  // 관리 시트는 탭이 바뀌어도 같은 요소라 스크롤이 남는다 — 모험 맨 아래 파견 카드를 누르면 파견 화면이 아래로 내려간 채 열려 자리 · 수령 단추가 머리 밑에 숨었다 (2026-10-26 모바일 점검)
  const hubSheetRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => { hubSheetRef.current?.scrollTo({ top: 0 }); }, [tab]);
  const tabRef = useRef<ShopTab>("sword");
  /** 보상 팝업 — 첫 발견 · 대장 사다리 (2026-10-22 아처 키우기 3 · 4번) */
  const [rewardPop, setRewardPop] = useState<{ kicker: string; title: string; detail: string; tone: "discovery" | "ladder" | "gift" | "relic"; icon?: string; key: number } | null>(null);
  const discoveredLocalRef = useRef(new Set<string>());
  /** 자동 환생 뒤 사냥터를 처음 불러올 때와 같은 길로 다시 세운다(편성 · 스테이지 · 저장) */
  const [reloadKey, setReloadKey] = useState(0);
  const autoRebirthBusyRef = useRef(false);
  /** 환생 중 사냥터 저장 멈춤 (2026-10-28) — performRebirth 가 사냥터 저장을 1층으로 비우는 동안 돌던 사냥이 옛 층 · 골드로 덮어썼다(전체 검사 9층 · 1101). 다시 불러와 준비되면 푼다 */
  const saveFrozenRef = useRef(false);
  const rewardQueueRef = useRef<{ kicker: string; title: string; detail: string; tone: "discovery" | "ladder" | "gift" | "relic"; icon?: string }[]>([]);
  /** 대장 3택이 떠 있나 (2026-12-09 자체평가 "팝업 셋이 겹친다") — 보상 팝업은 3택이 닫힌 뒤에 띄운다 */
  const bossPickOpenRef = useRef(false);
  /** 불 유물 세트 화상 — 준 피해의 일부를 모았다가 0.6초마다 화상 숫자로 (titans/relics.ts) */
  const relicBurnPoolRef = useRef(0);
  const relicBurnAccRef = useRef(0);
  const rewardBusyRef = useRef(false);
  const toggleCard = (id: string) => (e: { target: EventTarget | null; currentTarget?: EventTarget | null }) => {
    if ((e.target as Element | null)?.closest?.("button, select, a, input, .ally-card-actions, .skill-card-actions")) return;   // 버튼 사이 틈을 빗나가 눌러도 접히지 않게
    const card = e.currentTarget as HTMLElement | null | undefined;
    // 동료 카드는 펼치면 격자 맨 위 큰 무대가 된다(card-grid.css order -1) — 무대 머리부터 보이게 start (2026-11-18)
    if (openCard !== id && card) window.requestAnimationFrame(() => card.scrollIntoView({ block: card.classList.contains("ally-card") ? "start" : "nearest" }));   // 펼친 카드가 아래 메뉴에 가려지지 않게(2026-11-03, 동료 쪽 6장) — 여유는 uiMerge.css scroll-margin
    setOpenCard((cur) => (cur === id ? null : id));
  };
  /**
   * 자동 강화 (2026-10-21, 사용자: "오늘도 환생2 처럼 장비 성장 UI에 자동으로 업그레이드 모드를 추가해줘") — 켜 두면 장비 성장 탭이 열려 있는 동안
   * 0.3초마다 무기 · 파츠 4종 중 가장 싼 훈련 1단계를 사냥 골드로 산다(견갑은 강화석 · 조각을 써서 빼다). 켬/끔은 이 기기에 기억
   */
  // 대장간 강화 탭에서 큰 카드로 보는 장비(2026-12-22 시안) — 카드를 누르면 바뀐다
  const [smithyFocus, setSmithyFocus] = useState<string>("weapon");
  const focusCard = (id: string) => ({ onClick: (e: { target: EventTarget }) => { if (!(e.target as HTMLElement).closest("button")) setSmithyFocus(id); } });
  const [autoTrain, setAutoTrain] = useState(() => { try { return localStorage.getItem("dodgebullets:auto-train") === "1"; } catch { return false; } });
  /** 자동 강화를 한 번이라도 켰나 — 셋째 목표 "자동 강화 켜기"는 켠 적 없는 동안만 나온다(일부러 끈 사람에게 다시 조르지 않는다) */
  const [autoTrainSeen, setAutoTrainSeen] = useState(() => { try { return localStorage.getItem("dodgebullets:auto-train") === "1" || localStorage.getItem("dodgebullets:auto-train-seen") === "1"; } catch { return false; } });
  const [autoTrainHit, setAutoTrainHit] = useState<{ slot: string; seq: number; count: number } | null>(null);
  /** 동료 탭 역할 필터 (점검표 #4) */
  const [allyFilter, setAllyFilter] = useState<"all" | "melee" | "ranged" | "tank" | "healer">("all");
  const [allyPage, setAllyPage] = useState(0);   // 보유 동료 쪽(6장씩)
  /** 동료 탭 (2026-11-03) — 편성 줄 / 상세. 뽑기는 상점, 전체 목록은 마이페이지 도감으로 옮겼다 */
  /** 이벤트 저장(균열·토벌령·주간) — 루틴 보드·추천 엔진이 읽는다 */
  const [events, setEvents] = useState<EventSave>(() => emptyEventSave());
  const [navPopup, setNavPopup] = useState<"content" | "adventure" | null>(null);
  const [dismissedAlerts, setDismissedAlerts] = useState<string[]>(() => sessionDismissed.alerts);
  useEffect(() => { sessionDismissed.alerts = dismissedAlerts; }, [dismissedAlerts]);
  /** 벽 미터 — 마지막 보스 실패의 정량 정보 (RETENTION D) */
  const [wallInfo, setWallInfo] = useState<WallInfo | null>(null);
  /** 첫 보스 실패 직후 무료 +10초 카드 (세션 1회) — 두 번째 실패부터는 순간 제안(초급 세트) */
  const [freeRetryCard, setFreeRetryCard] = useState(false);
  const freeRetryUsedRef = useRef(false);
  const sessionBossFailsRef = useRef(0);
  /** 이번 세션에서 '나중에'를 누른 순간 제안 (상품 id) */
  const [dismissedOffers, setDismissedOffers] = useState<string[]>(() => sessionDismissed.offers);
  useEffect(() => { sessionDismissed.offers = dismissedOffers; }, [dismissedOffers]);
  const openOffer = (kind: MomentOfferKind) => {
    void updateCharacterProgress(userHash, (current) => openMomentOffer(current, kind)).then((next) => { setCharacter(next); });
  };
  const [nowTick, setNowTick] = useState(() => Date.now());
  /** 특수 대결 (2026-11-11, titans/specialFight.ts) — 긴급 의뢰 현상범 · 승급전 수호자. 없으면 null: 평소 사냥 */
  const [specialFight, setSpecialFight] = useState<SpecialFight | null>(null);
  const specialRef = useRef<SpecialFight | null>(null);
  const [urgentOpen, setUrgentOpen] = useState(false);
  const [promoOpen, setPromoOpen] = useState(false);
  const [climbOpen, setClimbOpen] = useState(false);
  /** 전환 띠 글자 — 특수 대결이 시작될 때 · 끝날 때 "STAGE CLEAR" 대신 */
  const [specialBanner, setSpecialBanner] = useState<string | null>(null);
  /** 층을 실제로 넘긴 처치인가 — 위에서 보기는 무리가 맵에 남아 싸우는 중이라, 한 마리 잡을 때마다 STAGE CLEAR 띠를 띄우면 전투 중에 "깼다"가 겹쳐 보였다(2026-12-15 애니메이션 리포트 6번) */
  const [realClear, setRealClear] = useState(false);
  /** 콘텐츠 선택 카드 "최고점수" — 비트 기록은 비트 저장소에 있어 팝업을 열 때 읽는다 */
  const [beatBestScore, setBeatBestScore] = useState(0);
  const [monsterAction, setMonsterAction] = useState<"idle" | "prepare" | "attack">("idle");
  // 스킬 손맛 조작(titans/topdown/skillControl, 2026-12-15) — 받아치기는 예고(prepare) 순간을 읽고, 이 시각까지 오는 공격 한 번을 막는다.
  const monsterActionRef = useRef(monsterAction);
  monsterActionRef.current = monsterAction;
  const parryUntilRef = useRef(0);
  /** 매듭 방패 아이템(위에서 보기 들판, 2026-12-21) — 이때까지 대장 · 몬스터 공격을 막는다 */
  const shieldUntilRef = useRef(0);
  const pressRef = useRef<{ id: TitanSkillId | "unique" | "mount"; pid: number; t0: number; x: number; y: number; aim: { x: number; y: number } | null } | null>(null);
  const pressDoneAtRef = useRef(0);
  const [formationEngaged, setFormationEngaged] = useState(false);
  const [formationReady, setFormationReady] = useState(false);
  // 2026-10-20 사용자: "공격할 때마다 움직이는데 — stage 가 갱신되고 첫 공격 전에만 움직이게". 사용자의 "stage" = 몬스터 한 마리(STAGE CLEAR 마다, 확인함).
  // 몬스터가 나올 때마다 주인공 · 동료가 새 자리로 걸어 들어가고(partyApproach), 교전 중엔 공격 때 몸이 자리를 옮기는 돌진 · 반동을 모두 뺐다(anim-plus.css).
  // monsterIn — 몬스터가 오른쪽에서 걸어 들어오는 것(대열과 같은 때)
  const [partyApproach, setPartyApproach] = useState(false);
  const [monsterIn, setMonsterIn] = useState(false);
  /** 몬스터 무리 (2026-12-10, 사용자: "몬스터도 꼭 한 마리만 나올 필요 없음") — 앞 몬스터와 함께 나온 뒤쪽 몬스터들. seq 는 만남마다(spawn) 1씩 */
  const [pack, setPack] = useState<{ seq: number; kinds: TitanMonsterKind[] }>({ seq: 0, kinds: [] });
  const spawnedOnceRef = useRef(false);
  // seq — 만남(몬스터 등장)마다 1씩. 동료가 걸어 들어갈 높이를 만남마다 새로 뽑는다 (SpriteArt allyStageJitter)
  // laneL · laneR — 만남 깊이(전장 높이 %, 왼쪽 −16~6 · 오른쪽 −7~9, lanePair). 왼쪽 무리(주인공 · 원거리 동료)와 오른쪽 무리(몬스터 · 근접 동료)가 따로 (2026-10-20, 사용자: "몬스터 y 고정" → "더 넓게 분산")
  // partyMeetRight · partyMl — 스테이지 첫 몬스터의 자리 · 보이는 몸 왼쪽 여백. 근접 동료 자리를 이것으로 굳히고, 다음 몬스터가 제 여백만큼 비켜 선다
  const [encounterMotion, setEncounterMotion] = useState({ heroLeft: 27, monsterRight: 8, monsterJit: 0, durationMs: 1250, seq: 0, laneL: 0, laneR: 0, wide: false, partyMeetRight: 8, partyMl: 0.22 });

  const saveRef = useRef(save);
  /** 우편함 목록 — 개발 훅(__huntState.inbox)이 읽는다 */
  const inboxRef = useRef<Array<{ key: string; small: string; title: string; cls: string }>>([]);
  const characterRef = useRef(character);
  // ── 해금 계단 관문 (2026-11-13) — 탭 이동 · 콘텐츠 열기는 모두 여기를 지난다. 다음 목표 · 추천 · 구매 추천 · 루틴이 잠긴 탭을 열던 길을 막는다 ──
  const ladderBest = () => Math.max(characterRef.current.titanBestStage, saveRef.current.bestStage);
  const TAB_LADDER: Partial<Record<ShopTab, LadderId>> = { quest: "quest", heroes: "allies", skills: "skills", relic: "relic", hub: "dodge", expedition: "expedition", premium: "events", "event-shop": "events", "event-shop2": "events" };
  const setTab = (t: ShopTab) => {
    const id = TAB_LADDER[t];
    if (id && !ladderOpen(id, ladderBest())) { flash(ladderLockLine(id), 3000); return; }
    setTabRaw(t);
  };
  const CONTENT_LADDER: Record<string, LadderId | undefined> = { dodge: "dodge", beat: "beat", forge: "forge", tower: "tower" };
  const launchContent: typeof onOpenContent = (c) => {
    const id = CONTENT_LADDER[c as string];
    if (id && !ladderOpen(id, ladderBest())) { flash(ladderLockLine(id), 3000); return; }
    onOpenContent(c);
  };
  // 초원 수비전 안내(목표 · 퀘스트 · 주민 · 구매 추천 · 귀환 정산)는 수비전을 바로 켜지 않고 목장 정복 지도를 연다(2026-12-30 라이브 테스트 13번: 진입은 지도 노드 하나).
  //   지도의 준비 확인 "출정"만 launchContent 로 수비전을 켠다
  const openContent: typeof onOpenContent = (c) => {
    if (c !== "dodge") { launchContent(c); return; }
    if (!ladderOpen("dodge", ladderBest())) { flash(ladderLockLine("dodge"), 3000); return; }
    setNavPopup(null); setGrowthOpen(false); setCampSpot({ step: "ready", pick: "dodge", seq: Date.now() }); setTabRaw("hub");
  };
  /** 다음 땅은 나담 활쏘기 우승으로 열린다 — 지역 대장을 넘었으면 바로 출전, 아니면 사냥터로 돌려보내며 안내(퀘스트 · 정복 지도 같은 길) */
  const goNadam = () => {
    if (save.stage >= stageCeilingFor(character.pioneeredArea) && character.pioneeredArea < HUNTING_AREAS.length) { onOpenContent("nadam"); return; }
    setTab("sword"); flash("지역 대장을 넘으면 나담 활쏘기에 바로 출전합니다", 2600);
  };
  /** 마을 주민 바로 가기 — 잠긴 곳은 메뉴와 같은 안내 */
  const npcGo = (go: NpcGo) => {
    if (go === "forge") { openSmithy(); return; }
    if (go === "dodge") { openContent(go); return; }
    const lock = go === "shop" ? "events" : go;
    if (!ladderOpen(lock, ladderBest())) { flash(ladderLockLine(lock), 3000); return; }
    if (go === "shop") { openCampMerchant(); return; }
    setGrowthOpen(true); setTab(go);
  };
  const waveRef = useRef(wave);
  const bossRef = useRef(boss);
  const chestRef = useRef(chesterson);
  const hpRef = useRef(hp);
  const bossLeftRef = useRef(bossLeft);
  const buffsRef = useRef(buffs);
  const cdsRef = useRef(cds);
  const floatId = useRef(0);
  const fxId = useRef(0);
  /** 평타 합산 숫자 — 지금 올라가는 숫자에 더한다 (2026-10-21, 사용자: "피해 숫자는 연타를 하나로 합쳐 올라가게") */
  /** 평타 치명 글자를 마지막으로 따로 띄운 때 — 공속 3배(2026-12-21)로 치명이 초당 1~2번이라, 1초 안의 다음 치명은 합산 숫자에 더한다 */
  const heroCritFloatAtRef = useRef(0);
  const sumFloatRef = useRef<{ id: number; total: number; at: number; bump: number; timer: number; x: number; y: number } | null>(null);
  /** 몬스터 번쩍임 간격 · 히트스톱 간격 — 동료 넷이 연타해도 몬스터가 늘 보이게 */
  const lastFlashRef = useRef(0);
  const lastSmallFxRef = useRef(0);
  const hitStopAtRef = useRef({ big: 0, small: 0 });
  /** 타격음 간격 — 동료 넷 연타가 소리를 덮지 않게 평타 70ms · 탄 110ms (2026-10-21) */
  const sfxAtRef = useRef({ hit: 0, shoot: 0 });
  /** 주인공 무기 소리 간격(2026-10-28) — 탭 연타가 소리를 덮지 않게 120ms */
  const weaponSfxAtRef = useRef(0);
  const fieldRef = useRef<HTMLDivElement>(null);
  // 간단한 충돌 분리 (2026-10-08, 사용자: "캐릭터별 간단한 충돌 체크로 간격을 벌려줘") — 발 높이가 비슷한(같은 줄) 주인공·동료끼리
  const sepFrozenRef = useRef(false);
  // 가로로 35% 넘게 겹치면 뒤에 선 동료를 민다(원거리는 왼쪽, 근접은 오른쪽). 겹침이 없어지면 서서히 제자리로. 슬롯 % 계산은 그대로 두고 margin 만 더한다
  useEffect(() => {
    const tick = () => {
      const field = fieldRef.current;
      if (!field) return;
      // 위에서 보기엔 겹칠 DOM 대열이 없다 — 재지 않는다. 재면 110ms 마다 레이아웃을 강제로 다시 계산해 대장전 프레임이 떨어졌다(2026-12-30 준카소 피드백 2)
      if (field.classList.contains("view-top")) return;
      // 교전 중(다 걸어 들어온 뒤)엔 도착 순간 한 번 끝까지 풀고(같은 계산을 여러 번 돌려 수렴) 다음 만남까지 굳힌다 (2026-10-20, 사용자 "첫 공격 전에만 움직이게").
      // 예전처럼 320ms 마다 밀고 · 2px 씩 되돌리면 교전 중 동료가 4~8px 미끄러졌다(verify-walk-y). 걸을 때는 예전대로 틱마다 한 번
      const settled = field.classList.contains("phase-combat") && !field.querySelector(".is-approaching");
      if (!settled) sepFrozenRef.current = false;
      else if (sepFrozenRef.current) return;
      const hero = field.querySelector<HTMLElement>(".titans-hero");
      const allies = [...field.querySelectorAll<HTMLElement>(".titan-ally-art[data-party-slot]")];
      // 칸 상자엔 투명 여백이 양옆 22% 씩 있다 — 그린 몸(가운데)만으로 잰다. 칸 전체로 재면 주인공과 닿지도 않은 동료를 밀어 옆 동료에 올렸다
      // 동료는 그린 몸(.ally-body 가운데 45% 폭 · 위 12% 제외) — .ally-body 가 칸 상자보다 넓어(105 대 70px) 칸 상자 56% 로 재면
      // 몸 폭을 39px 로 작게 봐 verify-formation(47~50px)이 22% 로 재는 겹침을 "겹침 없음"으로 넘겼다. 주인공은 예전대로 상자 70%
      const coreRect = (el: HTMLElement, hero: boolean) => {
        const r = el.getBoundingClientRect();
        if (hero) { const t = r.width * 0.15; return { left: r.left + t, right: r.right - t, width: r.width - 2 * t, bottom: r.bottom, top: r.top + r.height * 0.12 }; }
        const v = (el.querySelector<HTMLElement>(".ally-body") ?? el).getBoundingClientRect();
        // 달려든 동안(.ally-wander)은 제자리로 친다 — 안 그러면 공격할 때마다 비켜서기 값이 흔들린다
        const wander = el.querySelector<HTMLElement>(".ally-wander");   // 물러나는 중에도 translate 가 남아 있다 · 주인공을 피해 위로 돌아가는 칸(세로)도 뺀다
        const [sortie, sortieY] = wander ? (getComputedStyle(wander).translate || "0px").split(" ").map((t) => Number.parseFloat(t) || 0) : [0, 0];
        const w = v.width * 0.45, left = v.left - sortie + (v.width - w) / 2, dy = sortieY ?? 0;
        return { left, right: left + w, width: w, bottom: v.bottom - dy, top: v.top - dy + v.height * 0.12 };
      };
      // 바탕 상자(지금 --sep-dx 를 뺀 것) + 계산 중 dx — 여러 번 돌릴 때 매번 다시 재지 않고 dx 만 옮긴다
      const items = [hero, ...allies].filter((el): el is HTMLElement => !!el).map((el, k) => {
        // 바탕은 지금 그려진 값으로 뺀다 — --sep-dx 는 0.2초 전환의 목표값이라, 전환 중에 빼면 프레임이 느릴수록 바탕이 어긋났다
        const cur = k === 0 ? 0 : Number.parseFloat(el.style.getPropertyValue("--sep-dx")) || 0;
        const applied = k === 0 ? 0 : Number.parseFloat(getComputedStyle(el).translate) || 0;
        const r = coreRect(el, k === 0);
        // 주인공과 잴 때는 예전 상자(칸 상자 가운데 56%) — 주인공 규칙의 35% · 20% 문턱이 이 폭에 맞춰져 있다
        const box = el.getBoundingClientRect(), t = box.width * (k === 0 ? 0.15 : 0.22);
        // 도착하면 걷는 동안 쌓인 값을 버리고 0 에서 푼다 — 쌓인 값은 프레임 속도마다 달라, 상한까지 밀린 동료가 벽에 막힌 옆 동료와 포갠 채 굳었다(bronn −60 · ember 벽, 겹침 5~50%)
        return { el, cur, dx: settled ? 0 : cur, base: { left: r.left - applied, right: r.right - applied, width: r.width, bottom: r.bottom, top: r.top }, art: { left: box.left + t - applied, right: box.right - t - applied, width: box.width - 2 * t, bottom: box.bottom }, full: box.right - applied };
      });
      const artOf = (it: (typeof items)[number]) => ({ left: it.art.left + it.dx, right: it.art.right + it.dx, width: it.art.width, bottom: it.art.bottom, top: 0 });
      const rectOf = (it: (typeof items)[number]) => ({ left: it.base.left + it.dx, right: it.base.right + it.dx, width: it.base.width, bottom: it.base.bottom, top: it.base.top });
      const fr = field.getBoundingClientRect();
      // 원거리는 전장 왼쪽 28px(자세 애니메이션 폭) 안쪽까지만, 근접은 몬스터 왼쪽 가장자리(−6px)까지만 — 몬스터 오른쪽에서 치면 안 된다
      const mon = field.querySelector<HTMLElement>(".titans-monster")?.getBoundingClientRect();
      // 전장 밖으로는 밀지 않는다 — 원거리 동료가 왼쪽 가장자리 밖(+24px)으로 나가 verify-anim-clip 이 잡았다
      const monEdge = mon ? mon.left + mon.width * (Number(getComputedStyle(field).getPropertyValue("--monster-ml")) || 0.22) : 0;   // 몬스터 보이는 몸 왼쪽
      const clampDx = (it: (typeof items)[number], dx: number) => {
        // 경계는 예전 상자(칸 상자 가운데 56%)로 — 좁은 몸 상자(.ally-body 45%)로 재면 그림이 전장 왼쪽 밖으로 14px 나갔다(verify-anim-clip)
        // 앞줄 근접(몬스터 곁)은 비켜서도 곁에 남는다 — 대신 상대가 더 민다(2026-11-03, verify-hunt-motion 60px 를 65px 로 넘긴 적이 있다)
        const nearMon = mon && it.el.classList.contains("combat-melee") ? monEdge - it.full : null;
        const nearLimit = (field.querySelector(".titans-hero.has-mount") ? 74 : 52) + 24;   /* 평소 거리(--ally-stand 22px)만큼 더 비켜설 수 있어야 주인공에 포개지 않는다 */   // 탈것을 타면 올라간 몸을 비켜설 자리가 더 필요하다 — 52 면 22% 포갠 채 막혔다
        const meleeMin = nearMon !== null && nearMon <= nearLimit ? nearMon - nearLimit : -Infinity;
        const minDx = Math.max(fr.left + 36 - it.art.left, meleeMin);   // 28 → 36px — 동료끼리 미는 일이 잦아져 왼쪽 끝까지 밀린 동료의 공격 칸(a2x)이 6px 나갔다 · 38 로 옮겼다가(20px 기준) 되돌렸다(2026-11-06): 2px 줄어든 자리만큼 큰 몬스터 앞 원거리 둘이 겹쳐(중앙값 9 → 11~13%) verify-formation 이 흔들렸다. verify-hunt-motion 은 이제 "맨 앞 원거리 ≥ 40 · 모두 화면 안"
        const maxDx = mon ? mon.left - 6 - it.art.right : fr.right - 28 - it.art.right;
        return Math.max(Math.min(minDx, 0), Math.min(Math.max(maxDx, 0), Math.max(-60, Math.min(60, dx))));
      };
      // 겹침 = 몸끼리 포개진 넓이 ÷ 작은 몸 넓이 (2026-11-02) — 예전엔 발 높이 26px 안쪽만 같은 줄로 보고 가로만 쟀다. 근접(R)과 원거리(L)는
      // 무리 깊이(--lane-r / --lane-l)가 달라 발이 26px 넘게 벌어져도 몸(키 약 70px)은 크게 포개졌다 — verify-formation 도 넓이로 잰다
      type Box = ReturnType<typeof rectOf>;
      const xOverlap = (a: Box, b: Box) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
      const yOverlap = (a: Box, b: Box) => Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
      const minArea = (a: Box, b: Box) => Math.max(1, Math.min(a.width * (a.bottom - a.top), b.width * (b.bottom - b.top)));
      const overlapRatio = (a: Box, b: Box) => (xOverlap(a, b) * yOverlap(a, b)) / minArea(a, b);
      // 탈것을 타면 주인공 몸이 위로 올라가 칸 상자 규칙(발 26px)이 놓친다 — 올라간 몸 상자(대기 시트 인물 자리)와 동료 몸을 넓이로 잰다 (2026-11-04, 탄 때 최악 28% · 안 탄 때 11%, _probe-mount-overlap)
      // 자리 잡은 뒤에만 — 걸어오는 주인공 기준으로 밀면 동료를 오른쪽으로 31~55px 보내 도리어 99% 포갰다
      const eqBox = settled && hero?.classList.contains("has-mount") ? hero.querySelector<HTMLElement>(".equipped-character")?.getBoundingClientRect() : undefined;
      const riderBox: Box | null = eqBox ? { left: eqBox.left + eqBox.width * 0.2, right: eqBox.left + eqBox.width * 0.72, width: eqBox.width * 0.52, top: eqBox.top + eqBox.height * 0.58, bottom: eqBox.bottom } : null;
      for (let round = 0; round < (settled ? 10 : 1); round += 1) {
        for (let i = 1; i < items.length; i += 1) {
          const b = items[i], br = rectOf(b);
          let dx = b.dx;
          let pushed = false;
          // 주인공 + 앞서 놓인 동료 전부와 잰다 (2026-10-14, 사용자: "동료끼리 충돌체크가 안 돼서 어색") — 예전엔 주인공만 봐서,
          // 주인공을 피해 왼쪽으로 민 원거리 동료가 옆 동료 위로 14px 올라탔다(luna×orion 28%)
          for (let j = 0; j < i; j += 1) {
            const a = items[j], ar = rectOf(a);
            if (j === 0 && riderBox) {
              if (overlapRatio(riderBox, br) > 0.1) {
                const targetX = (0.08 * minArea(riderBox, br)) / Math.max(1, yOverlap(riderBox, br));
                dx += (br.left + br.width / 2 < riderBox.left + riderBox.width / 2 ? -1 : 1) * Math.min(18, xOverlap(riderBox, br) - targetX + 2);
                pushed = true;
              }
              continue;
            }
            if (j === 0) {
              // 주인공과는 예전 규칙 그대로 — 같은 줄(발 26px 안)에서 가로 35% 넘게 겹치면 원거리는 왼쪽 · 근접은 오른쪽(몬스터 쪽)으로.
              // 넓이 · 가운데 기준으로 바꿔 보니 근접 동료를 몬스터에게서 70px 떼어 놓았다(verify-hunt-motion 60px)
              const ha = artOf(a), hb = artOf(b);
              if (Math.abs(ha.bottom - hb.bottom) > 26) continue;
              const ov = xOverlap(ha, hb), minW = Math.min(ha.width, hb.width);
              // 방향은 서 있는 칸으로(2026-11-03) — 왼쪽 무리(L)는 왼쪽, 앞줄(R)은 몬스터 쪽. 예전엔 원거리/근접 종류로 정해, L 칸의 근접(루나 등)이 오른쪽으로 +54px 밀려 앞줄 동료를 지나쳐 포갰다(luna×bronn 45~76%, verify-play-art 가끔)
              if (ov > minW * 0.35) { dx += (b.el.dataset.cell === "L" || b.el.classList.contains("combat-ranged") ? -1 : 1) * Math.min(18, ov - minW * 0.35 + 2); pushed = true; }
              continue;
            }
            // 동료끼리는 몸이 포개진 넓이로 · 10% 넘으면 둘이 반씩 비켜선다 (2026-11-02) — 근접이 셋인 파티(셋째가 L0 로 넘침)는 주인공이 근접일 때
            // L0 가 --ranged-advance 로 앞으로 · R0 가 --melee-front-dx 로 뒤로 와 큰 몬스터 층(42 · 45 · 51 …)에서 22~39% 겹친 채 굳었다
            // (verify-formation [variants] 기준 12%). 예전엔 같은 줄 · 가로 35% 만 봐 무리 깊이가 다른 R · L 칸 쌍을 그냥 넘겼고,
            // 뒤에 놓인 쪽만 밀어 왼쪽 무리는 전장 가장자리에 막혀 옆 동료(L1)에 올라탔다
            if (overlapRatio(ar, br) > 0.1) {
              // 넓이 8% 까지 줄이는 데 필요한 가로 이동 — 세로로 덜 포갠 쌍은 조금만 민다. 호흡 · 공격 바운스(세로 ±6px)에도 12% 밑에 남게 여유
              const targetX = (0.08 * minArea(ar, br)) / Math.max(1, yOverlap(ar, br));
              const push = Math.min(18, xOverlap(ar, br) - targetX + 2);
              // 칸이 다르면 지금 자리와 상관없이 왼쪽 무리(L)는 왼쪽, 앞줄(R)은 몬스터 쪽 — 큰 몬스터 앞에선 앞줄이 당겨져 L 이 R 보다 오른쪽에 서기도 해, 자리 기준으로 밀면 뒤바뀐 채 양쪽 경계까지 벌어져 포갰다(luna +54 · bronn −16, 45~81%)
              const cellA = a.el.dataset.cell, cellB = b.el.dataset.cell;
              const away = cellA && cellB && cellA !== cellB ? (cellB === "L" ? -1 : 1) : br.left + br.width / 2 < ar.left + ar.width / 2 ? -1 : 1;
              // 쌍의 어느 쪽도 주인공 쪽으로는 비켜서지 않는다 — 세로로 겹치는 주인공 쪽이면 상대가 다 민다(mia +12px · bronn 이 주인공과 20~36%, 앞 동료만 막았을 땐 뒤 동료가 밀렸다)
              const heroBox = items[0] && items[0].el === hero ? rectOf(items[0]) : null;
              const towardHero = (box: Box, dir: number) => !!heroBox && yOverlap(heroBox, box) > 0 && dir === Math.sign((heroBox.left + heroBox.right) / 2 - (box.left + box.right) / 2);
              const aStays = towardHero(ar, -away), bStays = towardHero(br, away);
              const next = aStays ? a.dx : clampDx(a, a.dx - away * (bStays ? push : push / 2));
              if (!bStays) dx += away * (push - Math.abs(next - a.dx));
              a.dx = next;
              pushed = true;
            }
          }
          // 겹침이 풀리면 제자리로 — 최소 2px 씩 줄인다(10% 만 줄이면 2px 미만 변화는 쓰지 않는 규칙에 걸려 14px 에서 영영 멈췄다).
          // 되돌림은 누구와도(앞 · 뒤 모두) 거의 안 겹칠 때만 — 앞 동료만 보면 뒤 동료가 민 것을 바로 되돌려 다시 겹쳤다. 주인공과는 예전대로 가로 20%
          const relaxOk = items.every((o, k) => {
            if (k === i) return true;
            const or = rectOf(o);
            if (k === 0 && riderBox) return overlapRatio(riderBox, br) <= 0.04;
            if (k === 0) { const ha = artOf(o), hb = artOf(b); return Math.abs(ha.bottom - hb.bottom) > 26 || xOverlap(ha, hb) <= Math.min(ha.width, hb.width) * 0.2; }
            return overlapRatio(or, br) <= 0.04;
          });
          if (!pushed && relaxOk) dx = Math.sign(dx) * Math.max(0, Math.abs(dx) - Math.max(2, Math.abs(dx) * 0.1));
          b.dx = clampDx(b, dx);
        }
      }
      for (const it of items.slice(1)) {
        const next = Math.abs(it.dx) < 0.5 ? 0 : Math.round(it.dx);
        if (Math.abs(next - it.cur) >= 2) it.el.style.setProperty("--sep-dx", `${next}px`);   // 2px 미만 변화는 쓰지 않는다 — 전환이 계속 돌지 않게
      }
      if (settled) sepFrozenRef.current = true;
    };
    // 320 → 110ms (2026-11-02) — 동료끼리 넓이로 재며 도착 순간 미는 일이 잦아져, 도착 뒤 첫 틱(최대 320ms) + 전환(0.32초)이 교전 시작 뒤까지 이어졌다(verify-walk-y 4~10px).
    // 110ms 틱 + 0.2초 전환이면 도착 뒤 0.33초 안에 끝난다 · 굳힌 뒤엔 틱이 바로 돌아간다(측정 없음)
    const id = window.setInterval(tick, 110);
    return () => window.clearInterval(id);
  }, []);
  // 주민(NPC) 구역 막기 (2026-12-07, 사용자: "npc쪽 캐릭터랑 동료 못가게 … 라이브 반영", 산골 도트 팩의 마을 주민).
  // 하늘 상자 아래 끝(.titans-ground 위 끝)이 주민이 서는 줄이다. 발은 늘 그 아래였지만(실측 23~103px), 전장이 낮은 화면(PC 1280×800 ·
  // 1366×680 · 폰 360×640)이나 위쪽 깊이 만남에서 뒷줄 · 걸어 들어오는 동료의 머리가 주민 줄까지 올라가 주민 사이로 간 것처럼 보였다.
  // 0.1초마다 사람마다 그린 몸의 머리를 재서, 주민 줄을 넘은 사람만 넘은 만큼 내린다. 그림 상자 위 투명 여백 — 동료 12%(위 충돌 분리와 같은 기준) ·
  // 주인공은 대기 시트 여백 HERO_FIG.y0(약 31%) — 12% 로 재면 경계 아래 주인공을 넘었다고 보고 만남마다 다르게 내려 걸어 들어올 때 발이 흔들렸다(verify-walk-y 130→118).
  // 대열 전체를 내리면 낮은 전장에선 앞줄 발이 스킬 줄에 막혀 다 못 내렸다(1280×800 머리 −36px) — 넘는 건 뒷줄 · 걸어 들어오는 사람뿐이라 그들만.
  // 새 자리로 옮길 때(만남 깊이 · 대열이 바뀔 때)는 그리기 전에 한 번 더 맞춰(useLayoutEffect) 걷는 도중 높이가 바뀌지 않게 한다.
  // 전장 높이 14% 까지. 주민이 없는 화면은 0(villageNpcs.css --npc-push)
  const npcGuard = useCallback(() => {
    const MARGIN = 16, MAX = 0.14;   // 주민 발 = 지평선 아래 14px(villageNpcs.css)
    const field = fieldRef.current;
    if (!field) return;
    // 위에서 보기엔 주민 · DOM 대열이 없다 — 0.1초마다 전장 높이를 재 레이아웃을 강제로 다시 계산하던 것을 건너뛴다(2026-12-30 준카소 피드백 2)
    if (field.classList.contains("view-top")) return;
    const ground = field.querySelector<HTMLElement>(".titans-ground");
    const on = !!ground && !!field.querySelector(".village-npc");
    const line = on && ground ? ground.getBoundingClientRect().top + MARGIN : 0, cap = field.getBoundingClientRect().height * MAX;
    const figs: Array<[HTMLElement | null, number]> = [[field.querySelector<HTMLElement>(".titans-hero"), HERO_FIG.y0 / 100],
      ...[...field.querySelectorAll<HTMLElement>(".titans-allies .titan-ally-art[data-party-slot]")].map((el): [HTMLElement, number] => [el, 0.12])];
    for (const [el, gap] of figs) {
      if (!el) continue;
      const cur = Number.parseFloat(el.style.getPropertyValue("--npc-push")) || 0;
      let need = 0;
      if (on) {
        const r = (el.querySelector<HTMLElement>(".ally-body") ?? el).getBoundingClientRect();
        // 달려든 몸짓(.ally-wander translate 세로)은 빼고 제자리로 잰다 — 넣으면 달려들 때마다 내린 양이 바뀌어 교전 중 동료가 오르내렸다(verify-walk-y 33px).
        // 달려드는 길은 SpriteArt 가 주민 줄을 넘지 않게 고른다
        const w = el.querySelector<HTMLElement>(".ally-wander"), wy = w ? Number.parseFloat((getComputedStyle(w).translate || "0px 0px").split(" ")[1] ?? "0") || 0 : 0;
        // 지금 내려 둔 만큼(cur)을 빼고 잰 원래 머리
        if (r.height > 0) need = Math.round(Math.max(0, Math.min(cap, line - (r.top - wy + r.height * gap - cur))));
      }
      if (Math.abs(need - cur) >= 1) el.style.setProperty("--npc-push", `${need}px`);
    }
  }, []);
  useEffect(() => {
    const id = window.setInterval(npcGuard, 100);
    return () => window.clearInterval(id);
  }, [npcGuard]);
  useLayoutEffect(() => { npcGuard(); }, [npcGuard, encounterMotion.seq, encounterMotion.laneL, encounterMotion.laneR, encounterMotion.wide]);
  const toastTimer = useRef<number | null>(null);
  /** 동료별 누적 공격 수 — N 타마다 시그니처 기술 (allySignature.ts) */
  const allyAttackNo = useRef<Partial<Record<TitanHeroId, number>>>({});
  // DEV 훅 (2026-10-14) — 시그니처 부가 효과 실검사(shoot-all-allies)가 대장 제한 시간·정지 시각을 읽는다. 출시 번들엔 없다
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    (window as unknown as { __huntState?: () => unknown }).__huntState = () => ({ inbox: inboxRef.current.map(({ key, small, title, cls }) => ({ key, small, title, cls })), now: performance.now(), bossLeft: bossLeftRef.current, freezeUntil: buffsRef.current.freezeUntil, boss: !!bossRef.current, urgent: specialRef.current?.kind === "urgent" ? specialRef.current.urgent : null, special: specialRef.current?.kind ?? null, dmg: { ...devDmgRef.current }, kills: saveRef.current.totalKills, stage: saveRef.current.stage, phase: battlePhaseRef.current, formation: formationReadyRef.current });
    (window as unknown as { __huntDmgReset?: () => void }).__huntDmgReset = () => { devDmgRef.current = {}; };
    // 새 동료 소개 화면을 바로 띄운다(2026-11-16 verify-ally-desire 캡처) — 뽑기 확률에 기대지 않고
    (window as unknown as { __allyShowcase?: (ids: TitanHeroId[]) => void }).__allyShowcase = (ids) => setAllyShowcase({ ids, at: 0 });
    return () => { delete (window as unknown as { __huntState?: unknown }).__huntState; delete (window as unknown as { __huntDmgReset?: unknown }).__huntDmgReset; delete (window as unknown as { __allyShowcase?: unknown }).__allyShowcase; };
  }, []);
  const allyAttackAcc = useRef<Record<TitanHeroId, number>>(Object.fromEntries(ALLY_IDS.map((id, index) => [id, (index * .17) % 1])) as Record<TitanHeroId, number>);
  const autoAttackAcc = useRef(0);
  /** 캐릭터 경험치 — 처치마다 저장하지 않고 모았다가 10 이 차거나 대장을 잡으면 한 번에(titans/characterLevel) */
  const charExpPendingRef = useRef<Record<string, number>>({});
  const charExpSavedAtRef = useRef(0);
  const burnAcc = useRef(0);
  /** L 보스 실패 후 광고 +10초 — 다음 보스 도전 1회에만 적용 */
  const bossRetryBonusRef = useRef(0);
  const attackUntil = useRef(0);
  const animResetRef = useRef(false);
  const animModeRef = useRef<"idle" | "attack">("idle");
  /** 주인공이 걸어 들어오는 중 — 칸 넘기기(rAF)가 걷기 칸을 쓴다 */
  const heroWalkRef = useRef(false);
  /** 이번 만남 걷는 시간 ÷ 기준 1250ms — 주인공 걷기 칸도 그만큼 느리게/빠르게 (발이 미끄러지지 않게) */
  const heroWalkRateRef = useRef(1);
  // 탈것은 스테이지를 넘어가는 동안(뛰어나가고 · 들어오는 칸)에도 달린다 — 맨몸은 그 구간에 대기 그림 그대로라 칸 속도를 바꾸지 않는다
  // 탈것 위에 앉아 보이는가 — 3D 캐릭터(여우 모험가, 2026-11-25)는 앉은 시트가 없어 걸어 다닌다(탈것 효과는 그대로)
  const heroRides = ridesVisually(character.activeCharacter, isMountId(character.activeMount));
  const rideMoving = partyApproach || (heroRides && (battlePhase === "stage-exit" || battlePhase === "stage-enter"));
  useEffect(() => { heroWalkRef.current = rideMoving; }, [rideMoving]);
  const battlePhaseRef = useRef<BattlePhase>("combat");
  const battleTimers = useRef<number[]>([]);
  const pendingStageRef = useRef<number | null>(null);
  const formationReadyRef = useRef(false);
  const bossFailStreakRef = useRef(0);
  const killCountsRef = useRef<Partial<Record<TitanMonsterKind, number>>>({});
  /** castSkill은 렌더마다 재생성 — 전투 인터벌(의존성 없음)에서 최신본을 쓰기 위한 ref */
  const castSkillRef = useRef<(id: TitanSkillId) => void>(() => {});
  /** 한 번에 쓰는 스킬 수 상한(titans/skills.activeSkillCap) — 메인 루프 · 시전이 읽는다 */
  const skillCapRef = useRef(1);
  /** 쉬는 칸만큼 쓰는 스킬 피해를 키운다(2026-12-28) — 열린 칸 수 / 상한. 스킬 수를 줄여도 자동 사냥 속도가 그대로이게 */
  const skillBoostRef = useRef(1);
  /** 캐릭터 고유 스킬 (2026-12-09, titans/characterKit) — 남은 쿨(초, 배속 반영)은 캐릭터를 바꿔도 이어진다(바꿔 끼워 연달아 쏘지 못하게). 첫 전투 몇 초 뒤 첫 발 */
  const uniqueCdRef = useRef(5);
  /** 탈것 고유 스킬 쿨(2026-12-21, titans/mountKit) — 탄 탈것이 있을 때만 준다 */
  const mountCdRef = useRef(8);
  const castMountRef = useRef<(ctl?: CtlInput) => void>(() => {});
  const castUniqueRef = useRef<(ctl?: CtlInput) => void>(() => {});
  /** 수동일 때 고유 · 탈것 스킬이 준비된 뒤 손을 기다린 시간(초, 2026-12-28) — SPECIAL_WAIT 지나면 저절로 */
  const uniqueWaitRef = useRef(0), mountWaitRef = useRef(0);
  const chargeWaitRef = useRef<Record<string, number>>({});   // 모으기 스킬이 AUTO 중에 손을 기다리기 시작한 시각(skillControl CHARGE_PERFECT_CD 주석)
  /** 마지막으로 화면을 만진 시각 — 5초 넘게 손을 떼고 있으면(방치) 고유 · 탈것 스킬이 손을 기다리지 않는다 */
  const lastTouchAtRef = useRef(-1e9);
  useEffect(() => {
    const on = () => { lastTouchAtRef.current = performance.now(); };
    window.addEventListener("pointerdown", on, true);
    return () => window.removeEventListener("pointerdown", on, true);
  }, []);
  /**
   * 저사양 판정 (점검표 #12) — 코어 4개 이하 또는 메모리 3GB 이하면 이펙트·숫자
   * 동시 개수를 줄이고 대기 호흡 애니메이션을 끈다. 동료는 이미 출전 인원만 렌더한다.
   */
  const lowFxRef = useRef<boolean>(deviceLowTier() || isSafeBoot());
  // 효과 단계 조절기 (ui/perfGovernor ② — 첨부 엔진 차용 2026-11-19): 사냥터가 보이는 동안 1초 창으로 재서 느리면 줄이고, 빠르면 되살린다(되살리기 기다림은 두 배씩).
  // 출시 빌드만 — 개발 서버는 jsxDEV 가 느리게 만들어 검사 판이 저사양으로 바뀐다
  useEffect(() => {
    if (!governorEnabled()) return;
    const gov = fxGovernor("hunt", lowFxRef.current);
    let raf = 0, last = 0;
    const tick = (t: number) => {
      raf = requestAnimationFrame(tick);
      const dt = last ? t - last : 0;
      last = t;
      if (document.visibilityState !== "visible" || tabRef.current !== "sword") { last = 0; return; }   // 사냥터 탭 = "sword"
      const next = gov.sample(dt);
      if (next != null) lowFxRef.current = next;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    saveRef.current = save;
  }, [save]);
  useEffect(() => {
    characterRef.current = character;
  }, [character]);
  useEffect(() => {
    tabRef.current = tab;
  }, [tab]);
  useEffect(() => {
    waveRef.current = wave;
  }, [wave]);
  useEffect(() => {
    bossRef.current = boss;
  }, [boss]);
  useEffect(() => {
    chestRef.current = chesterson;
  }, [chesterson]);
  useEffect(() => {
    hpRef.current = hp;
  }, [hp]);
  useEffect(() => {
    bossLeftRef.current = bossLeft;
  }, [bossLeft]);
  useEffect(() => {
    buffsRef.current = buffs;
  }, [buffs]);
  useEffect(() => {
    cdsRef.current = cds;
  }, [cds]);
  useEffect(() => {
    animModeRef.current = animMode;
  }, [animMode]);
  useEffect(() => {
    battlePhaseRef.current = battlePhase;
  }, [battlePhase]);

  const later = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    battleTimers.current.push(id);
  }, []);

  /** 방치 캡이 차는 시각에 로컬 푸시 예약 — 정산할 때마다 갱신 (네이티브에서만 동작) */
  /** retention-6: 주간 도전 마감(일 20시) — 미수령이 남아 있을 때만 예약, 다 받았으면 취소 */
  const scheduleWeeklyDeadlineNotify = useCallback((ev: EventSave) => {
    const at = weeklyDeadlineAt();
    const unclaimed = weeklyChallenges(ev.week).filter((ch) => !ev.weeklyClaimed.includes(ch.id)).length;
    if (!at || unclaimed === 0) { void cancelLocalNotification([NOTIFY_ID.weeklyDeadline]); return; }
    void scheduleLocalNotification(NOTIFY_ID.weeklyDeadline, "주간 도전 마감 임박", `오늘 밤 초기화됩니다. 받지 않은 주간 보상이 ${unclaimed}개 있습니다.`, at);
  }, []);
  // 알림 권한은 두 번째 접속 · 튜토리얼 뒤에만 묻는다 (native.setNotifyPromptAllowed, 2026-10-06)
  useEffect(() => { setNotifyPromptAllowed(character.sessionCount >= 2 && character.onboardingStep >= 4); }, [character.sessionCount, character.onboardingStep]);
  useEffect(() => { scheduleWeeklyDeadlineNotify(events); }, [events, scheduleWeeklyDeadlineNotify]);
  const scheduleIdleCapNotify = useCallback((progress: CharacterProgress) => {
    const at = new Date(Date.now() + idleCapHours(progress) * 3600 * 1000);
    void scheduleLocalNotification(
      NOTIFY_ID.idleCap,
      "방치 보상이 가득 찼어요",
      "사냥터 보상이 더 쌓이지 않습니다. 지금 정산하세요.",
      at,
    );
  }, []);

  // 보스 제한시간 — 방진 시너지(§2)와 아기 늑대 펫(§1)이 연장한다.
  // spawn이 의존성 없는 콜백이라 ref로 전달한다.
  // + 탱커 도발(역할 효과 +5초/명) + 댐지기의 혼(패시브)
  const bossTimeSec = useMemo(
    () =>
      BOSS_TIME_SEC +
      partySynergies(fieldedParty(character.partyIds, stageCeilingFor(character.pioneeredArea), character.claimedRewards)).effects.bossTimeBonus +
      partyRoleEffects(character.partyIds).bossTimeBonus +
      passiveTotals(save.skillInventory.learned, save.skillInventory.equipped, save.skillInventory.levels, character.ownedCharacters).bossTime +   // + 캐릭터 패시브(titans/characterKit)
      activePetEffect(character.pets, character.activePet, "bossTime", character.petStages) +
      save.huntMods.bossTimeBonus +
      gearEffects(gearMasteryOf(save.equipmentTraining), character.gearEnhance).bossTimeSec +   // 투구 (equipment/parts)
      permanentEffects(character).bossTimeSec +   // 서리 유물 (titans/relics.ts)
      runeFx.bossTimeAdd,   // 대지 룬 (equipment/gearRunes)
    [character.partyIds, character.pets, character.activePet, save.skillInventory, save.huntMods, save.equipmentTraining, character.gearEnhance, character.relics, runeFx, character.ownedCharacters],
  );
  /** 결정 강화 트리 × 유물 (progression/crystalTree.ts, 2026-10-26) — 탭 · 동료 · 대장 · 골드 배율 */
  const perm = useMemo(() => permanentEffects(character), [character.crystalTree, character.relics]);
  const permRef = useRef(perm);
  permRef.current = perm;
  /** 게르 식사 버프(전투력 +20% 한시, progression/mealBuff) — idleBoostUntil과 같은 모양으로 호출 시점에 직접 비교 */
  const mealMul = () => (characterRef.current.mealBuffUntil > Date.now() ? MEAL_BUFF_MUL : 1);
  // 전투력 A → B (2026-12-07, 성장 검토 P0) — 예전엔 숙련 · 대장간 · 견갑에만 전후 숫자가 있었다. 동료 레벨 · 성급 · 유물 · 결정 트리 ·
  //   세트 합성 · 승급전 · 사다리까지, 통합 전투력(ui/powerFormat)이 1% 넘게 오르면 위에 한 줄로 띄운다. 연달아 오르면(자동 강화) 처음 값 → 마지막 값으로 묶는다.
  //   불러오기 직후(빈 저장 → 실제 저장)는 4초 동안 세지 않는다
  const powerNow = useMemo(() => unifiedPower(character, save.heroes, save.equipmentTraining.weaponMastery), [character, save.heroes, save.equipmentTraining.weaponMastery]);
  const powerDeltaRef = useRef({ prev: 0, from: 0, timer: 0, armedAt: Number.POSITIVE_INFINITY });
  const powerNowRef = useRef(powerNow);
  powerNowRef.current = powerNow;
  /** 한 번 눌러 강해지기 (2026-12-07, 사용자: "단순화 · 성장 재미") — 골드로 살 수 있는 무기 숙련 · 출전 동료 레벨 중 골드당 전투력이 가장 많이 오르는 한 칸.
   *  성장 판을 열지 않아도 전장 오른쪽 아래 단추 하나로 오른다. 값은 통합 전투력(ui/powerFormat)으로 잰다 */
  const { bestUpgrade, nextUpgrade } = useMemo(() => {
    const gold = save.gold, wm = save.equipmentTraining.weaponMastery;
    type Pick = { kind: "weapon" | "ally"; id?: TitanHeroId; name: string; cost: number; gain: number; level: number; stat: string };
    let best: Pick | null = null;
    let next: Pick | null = null;
    const consider = (c: Pick) => {
      if (c.gain <= 0) return;
      if (!next || c.cost < next.cost) next = c;
      if (c.cost <= gold && (!best || c.gain / c.cost > best.gain / best.cost)) best = c;
    };
    consider({ kind: "weapon", name: "무기 숙련", cost: equipmentTrainingCost("weapon", wm), gain: unifiedPower(character, save.heroes, wm + 1) - powerNow, level: wm,
      stat: `피해 ${formatGold(tapDamage(wm + forgeBonus))} → ${formatGold(tapDamage(wm + 1 + forgeBonus))}` });
    for (const id of ALLIES_ON ? character.partyIds : []) {   // 동료 콘텐츠 제외(progression/contentCut) — 추천 강화에 동료 레벨업이 나오지 않는다
      const lv = save.heroes[id] ?? 0, def = HEROES.find((h) => h.id === id);
      if (!def || lv <= 0) continue;
      const k = starMultiplier(effectiveStars(character.allyStars[id], lv));
      const [a, b] = formatPowerPair(heroDps(def, lv) * k, heroDps(def, lv + 1) * k);
      consider({ kind: "ally", id, name: def.name, cost: heroUpgradeCost(def, lv), gain: unifiedPower(character, { ...save.heroes, [id]: lv + 1 }, wm) - powerNow, level: lv, stat: `공격 ${a} → ${b}` });
    }
    return { bestUpgrade: best as Pick | null, nextUpgrade: next as Pick | null };
  }, [save.gold, save.heroes, save.equipmentTraining.weaponMastery, character, powerNow, forgeBonus]);
  const [coachDismissed, setCoachDismissed] = useState<string[]>([]);
  const dismissCoach = useCallback((id: string) => {
    setCoachDismissed((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }, []);
  // 살 수 있는 강화 강조 (2026-12-21 자체평가 "골드 68 · 비용 17 인데 무기 Lv.2 그대로 — 초록색 말고는 알림이 없다").
  //   살 수 있으면 단추가 1.5초마다 커졌다 작아지고 빨간 점이 붙는다. 골드가 비용의 3배를 넘은 채 10초면 손가락을 한 번(세션당) 4초 보인다. 사면 2초 동안 표시를 끈다
  const [buyQuiet, setBuyQuiet] = useState(false);
  const [buyFinger, setBuyFinger] = useState(false);
  const buyFingerShownRef = useRef(false);
  const richUpgrade = !!bestUpgrade && save.gold >= bestUpgrade.cost * 3;
  useEffect(() => {
    if (!richUpgrade || buyFingerShownRef.current) return;
    const t = window.setTimeout(() => { buyFingerShownRef.current = true; setBuyFinger(true); window.setTimeout(() => setBuyFinger(false), 4000); }, 10_000);
    return () => window.clearTimeout(t);
  }, [richUpgrade]);
  const doBestUpgrade = () => {
    const b = bestUpgrade;
    if (!b || saveRef.current.gold < b.cost) return;
    setBuyQuiet(true); setBuyFinger(false); window.setTimeout(() => setBuyQuiet(false), 2000);
    dismissCoach("train");
    sfxUpgrade();
    if (b.kind === "weapon") setSave((prev) => ({ ...prev, gold: prev.gold - b.cost, equipmentTraining: { ...prev.equipmentTraining, weaponMastery: prev.equipmentTraining.weaponMastery + 1 } }));
    else if (b.id) { const id = b.id; setSave((prev) => ({ ...prev, gold: prev.gold - b.cost, heroes: { ...prev.heroes, [id]: prev.heroes[id] + 1 } })); }
  };
  // 펫 훈수(2026-12-22~23, titans/petAdvice) — 사냥 중 행동을 세어 2초마다 한 줄을 고른다. 각성 100%·보스 출현·일상 응원까지 포함
  const petCoachRef = useRef(newPetCoach(performance.now()));
  const [petSay, setPetSay] = useState<{ text: string; at: number } | null>(null);
  const awakenReadyRef = useRef(false);
  const [stageQuestClaimed, setStageQuestClaimed] = useState<string[]>(() => loadStageQuestClaimed(userHash));
  const [stageNpcTalked, setStageNpcTalked] = useState<string[]>(() => loadStageNpcTalked(userHash));   // 맵에서 말을 건 NPC(말 걸기 퀘스트)
  const [merchantState, setMerchantState] = useState<MerchantState>(() => loadMerchantState(userHash, merchantPeriodKey()));
  const petCoachStateRef = useRef({ canUpgrade: false });
  petCoachStateRef.current.canUpgrade = !!bestUpgrade && save.gold >= bestUpgrade.cost;
  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.visibilityState === "hidden" || battlePhaseRef.current === "stage-exit" || battlePhaseRef.current === "stage-enter") return;
      const sv = saveRef.current, eq = Object.values(sv.skillInventory.equipped).filter(Boolean).length;
      const tip = coachTick(petCoachRef.current, { floor: sv.stage, canUpgrade: petCoachStateRef.current.canUpgrade, manualSkills: !sv.autoSkill && eq > 0, skillsEquipped: eq, skillUiHidden: skillUiHidden(), awakenReady: awakenReadyRef.current, isBoss: bossRef.current }, performance.now());
      if (tip) setPetSay({ text: tip.text, at: performance.now() });
    }, 2000);
    return () => window.clearInterval(id);
  }, []);
  /** 대장 자동 도전 (2026-12-07, 사용자: "스킵을 안 눌러도 자동 보스까지") — 진 대장은 그때 전투력 · 시각을 적어 두고, 10% 강해지거나 60초 뒤에 다시 덤빈다 */
  const autoBossFailRef = useRef<{ power: number; at: number; ups?: number | null; weaponAt?: number } | null>(null);
  /** 이번 대장전에 넣은 피해 — 전부 · 평타(합 · 횟수) · 무기 기술. 실패하면 "무기 강화 N번이면 잡아요" 를 이 몫으로 센다(2026-12-21 라이브 점검 3번) */
  const bossFightDmgRef = useRef({ all: 0, auto: 0, autoN: 0, tech: 0 });
  const [powerDelta, setPowerDelta] = useState<{ from: number; to: number; key: number } | null>(null);
  useEffect(() => { powerDeltaRef.current.armedAt = performance.now() + 4000; }, []);
  useEffect(() => {
    const r = powerDeltaRef.current, prev = r.prev;
    r.prev = powerNow;
    if (prev <= 0 || performance.now() < r.armedAt || powerNow < prev * 1.01) return;
    if (!r.timer) r.from = prev;
    window.clearTimeout(r.timer);
    setPowerDelta({ from: r.from, to: powerNow, key: Date.now() });
    r.timer = window.setTimeout(() => { r.timer = 0; setPowerDelta(null); }, 2400);
  }, [powerNow]);
  const bossTimeRef = useRef(bossTimeSec);
  useEffect(() => {
    bossTimeRef.current = bossTimeSec;
  }, [bossTimeSec]);

  const spawn = useCallback((stage: number, nextWave: number, asBoss: boolean, special: SpecialFight | null = null) => {
    relicBurnPoolRef.current = 0;   // 앞 대상에 모인 화상이 새 몬스터에 떨어지지 않게
    bossFightDmgRef.current = { all: 0, auto: 0, autoN: 0, tech: 0 };
    const isChest = !asBoss && (Math.random() < 0.04 || (import.meta.env.DEV && !!(window as unknown as { __huntForceGolden?: boolean }).__huntForceGolden));
    // 특수 대결 — 체력 · 시간은 종류마다. 어려움 등급은 체력 ×2.4(난이도 2배 이상, 2026-12-31)
    const hardHpMul = difficultyRef.current === "hard" ? 2.4 : 1;
    const mhp = Math.round((special ? specialHp(special, stage) : monsterHp(stage, asBoss) * (isChest ? 1.6 : 1)) * hardHpMul);
    const fightSec = special ? specialTimeSec(special, bossTimeRef.current) : bossTimeRef.current;
    setWave(nextWave);
    if (!asBoss && !special && huntWaveMemo) huntWaveMemo = { ...huntWaveMemo, stage, wave: nextWave, at: Date.now() };
    // 저장에도(2026-12-30 라이브 점검 2번) — 모듈 메모는 새로 고침에 사라진다. 게이지는 저장할 때 사냥터에서 읽어 채운다(withResume)
    if (!asBoss && !special) setSave((prev) => (prev.huntResume?.stage === stage && prev.huntResume.wave === nextWave ? prev : { ...prev, huntResume: { stage, wave: nextWave, awk: prev.huntResume?.awk ?? 0, focus: prev.huntResume?.focus ?? 0 } }));
    setBoss(asBoss);
    if (asBoss) sfxBossEntrance();
    setChesterson(isChest);
    setHp(mhp);
    setMaxHp(mhp);
    setBossLeft(fightSec);
    waveRef.current = nextWave;
    bossRef.current = asBoss;
    specialRef.current = special;
    setSpecialFight(special);
    if (!special) setSpecialBanner(null);
    setRealClear(false);
    chestRef.current = isChest;
    hpRef.current = mhp;
    bossLeftRef.current = fightSec;
    // 원정대 체력은 대장전마다 가득 (일반 몬스터의 공격은 숫자만). 도전 중엔 층 첫 몬스터 · 대장 때만 채운다 — 일반 몬스터 덤빔이 체력을 깎는다
    if ((challengeRef.current === null && !riftRunRef.current) || nextWave <= 1 || asBoss) {
      partyHpRef.current = 1;
      setPartyHp(1);
      partyDownRef.current = false;
    }
    lastBossHitLeftRef.current = fightSec;
    // 보스 약점 — 보스전 시작과 함께 첫 창. 일반 몬스터는 약점 없음
    const weak = asBoss ? rollBossWeak(performance.now(), null, Math.random, WEAK_WINDOW_MS + saveRef.current.huntMods.weakWindowMs + allyFeatureEffects(characterRef.current.partyIds).weakWindowMs) : null;
    bossWeakRef.current = weak;
    setBossWeak(weak);
    formationReadyRef.current = false;
    setFormationReady(false);
    // 자리 다시 잡기는 대열이 화면 밖일 때만 (2026-10-20, 사용자: "몬스터도 오른쪽 끝에서부터 걸어오게 · 캐릭터도 자연스럽게 방향이 정해지면 걸어오게 —
    // 지금은 어색하게 y로 각각 움직임"). STAGE CLEAR 뒤엔 대열이 오른쪽으로 뛰어 나갔다(stage-exit) 왼쪽에서 들어오므로(stage-enter) 그 사이 새 높이로 옮겨
    // 두면 화면에서는 왼쪽에서 가로로 걸어 들어온다. 대장 바로 부르기처럼 대열이 화면에 있으면 자리를 그대로 두고 몬스터만 들어온다
    const relocate = battlePhaseRef.current === "stage-exit" || !spawnedOnceRef.current;
    spawnedOnceRef.current = true;
    // 장비 탈부착은 다음 서브 스테이지에 (2026-10-28, 사용자: "메인 스테이지 예약이 아니라 1-1 처럼 서브스테이지 다음때") — 새 몬스터(대장 · 반복 사냥 포함)를 부를 때 고른 장비를 든다
    // 같은 장비면 상태를 바꾸지 않는다 — 몬스터마다 새 객체로 다시 그리지 않게
    const want = lookWantedRef.current;
    if (want) setAppliedLook((prev) => (prev && prev.weaponKind === want.weaponKind && prev.weaponSkin === want.weaponSkin && prev.shoulder === want.shoulder ? prev : { ...want }));
    setMonsterIn(false);
    if (relocate) setFormationEngaged(false);
    const rolledKind = monsterKind(stage, asBoss, isChest, nextWave);
    // 무리 — 일반 몬스터는 1~3마리가 함께 나온다(혼자 40% · 둘 40% · 셋 20%). 체력 · 보상 · 처치 수는 한 마리일 때 그대로이고 그 체력을 나눠 진다:
    // 체력이 1/N 씩 줄 때마다 뒤에 선 몬스터가 하나씩 쓰러지고 마지막에 앞 몬스터. 대장 · 황금 · 특수 대결 · 1층은 혼자
    const mates = asBoss || isChest || special || stage < 2 ? 0 : ((r) => (r < 0.4 ? 0 : r < 0.8 ? 1 : 2))(Math.random());
    setPack((p) => ({ seq: p.seq + 1, kinds: Array.from({ length: mates }, (_, i) => monsterKind(stage, false, false, nextWave + 3 + i * 2)) }));
    const speedBase = rolledKind === "wolf" ? 820 : rolledKind === "slime" ? 1180 : rolledKind === "ogre" ? 1550 : rolledKind === "dragon" ? 1080 : asBoss ? 1500 : 1250;
    // 걷는 속도 (2026-10-20, 사용자: "걷는 속도도 항상 같지 않게") — 종별 기준에 만남마다 0.7~1.3배(예전 0.88~1.12 는 늘 같아 보였다)
    // 스테이지 등장 걷기를 느려 '보이게' (2026-11-19 사용자: "스테이지 걸어오는 속도를 조금 늦춰줘" · 2026-11-20 고침).
    // 11-19 판은 걷는 시간을 1.3배로 늘렸는데, 몬스터를 잡을 때마다 대열이 다시 걸어 들어와(stage-exit → relocate) 만남마다 0.4초씩
    // 사냥 속도가 느려졌고, 걷는 동안엔 동료가 못 치니 탭을 연타하면 동료 공격이 덜 쌓여 상위 동료 시그니처가 거의 안 나왔다
    // (verify-ally-desire 1.0: 5/5 · 1.3: 1/5, 옆 세션 실측). 이제 시간은 그대로 · 걷는 거리(party-walk-in)와 걸음 칸 속도만 ÷ 1.3
    const durationMs = Math.round(speedBase * (.7 + Math.random() * .6));
    if (relocate) heroWalkRateRef.current = (durationMs / 1250) * STAGE_WALK_SLOW;
    const monsterJit = Math.random() * 2;
    setEncounterMotion((prev) => !relocate ? { ...prev, durationMs, monsterRight: (rolledKind === "dragon" ? 2 : 8) + prev.monsterJit, partyMl: prev.partyMl } : ({
      // 바닥 스폰 배치: 주인공 16~19% · 근접 동료 14~24%(몬스터 왼쪽에 붙음) · 몬스터는 오른쪽 28~34%(폭 30% → 왼쪽 가장자리 36~42%)
      // 2026-10-08 사용자: 주인공·동료 겹침 — 주인공 54~66px 가 되면서 근접 슬롯(몬스터 왼쪽에 붙음)과 100% 겹쳤다.
      // 몬스터를 오른쪽으로(30 → 16%) 물려 왼쪽부터 원거리(0~3%) · 주인공(28%) · 근접(몬스터 왼쪽) · 몬스터 네 띠가 생긴다
      heroLeft: 26 + Math.random() * 2,
      // 흔들림을 ±1%로 — 근접 동료가 몬스터 좌표에 붙으므로(App.css) 넓게 흔들면 주인공과 겹친다
      // 용은 2026-10-02 에 보이는 몸이 상자를 꽉 채우는 드레이크로 바뀌어(여백 23/32% → 4/2%) 근접 동료가 20px 왼쪽에 붙으며 주인공을 덮었다 — 더 오른쪽에 세운다
      // 390px 실측: 몬스터 오른쪽 8% → 왼쪽 가장자리 247px, 근접 163~237, 주인공 26% = 101~155, 원거리 0~3% = 50~124 — 네 띠가 겹치지 않는다
      monsterRight: (rolledKind === "dragon" ? 2 : 8) + monsterJit,
      monsterJit,
      partyMeetRight: (rolledKind === "dragon" ? 2 : 8) + monsterJit,
      partyMl: (() => { const f = special ? specialFace(special, stage) : null; return monsterVisibleMargin(monsterAssetFor(rolledKind, f?.area ?? huntingArea(stage), asBoss, isChest, "idle", f?.stage ?? stage))[0]; })(),
      durationMs,
      seq: prev.seq + 1,
      // 무리마다 깊이 — lanePair 주석
      // 전장이 아직 안 그려졌으면(불러온 직후 첫 스테이지) 창 높이로 가늠 — 390×844 창의 전장 490 · 360×640 은 380 (전장 ≈ 창 높이의 0.58)
      ...lanePair((document.querySelector(".titans-field")?.getBoundingClientRect().height || window.innerHeight * 0.58) >= WIDE_FIELD_MIN_H),
    }));
    // 두 프레임 뒤에 — 한 프레임 안에 꺼짐 · 켜짐이 같이 계산되면 몬스터가 오른쪽 밖 자리를 거치지 않고(전환 없음) 걸어 들어오지 않았다
    window.requestAnimationFrame(() => window.requestAnimationFrame(() => { setFormationEngaged(true); setMonsterIn(true); if (relocate) setPartyApproach(true); }));
    const approachMs = durationMs + 120;
    const formationTimer = window.setTimeout(() => {
      formationReadyRef.current = true;
      setFormationReady(true);
      setPartyApproach(false);
    }, approachMs);
    formationTimerRef.current = formationTimer;
    battleTimers.current.push(formationTimer);
  }, []);
  // 장비 탈부착은 다음 서브 스테이지에 (2026-10-28) — 무기 · 무기 외형 · 견갑을 바꾸면 저장은 바로, 사냥터의 모습 · 공격은 다음 몬스터가 나올 때(spawn).
  // 불러온 직후 · 스테이지가 바뀔 때도 한 번(대비)
  const lookWanted = { weaponKind: wantedWeaponKind, weaponSkin: character.equippedWeaponSkin ?? "", shoulder: equippedShoulder };
  lookWantedRef.current = lookWanted;
  useEffect(() => {
    if (!ready || !lookWantedRef.current) return;
    setAppliedLook({ ...lookWantedRef.current });
  }, [ready, save.stage]);
  const lookPending = !!appliedLook && (appliedLook.weaponKind !== lookWanted.weaponKind || appliedLook.weaponSkin !== lookWanted.weaponSkin || appliedLook.shoulder !== lookWanted.shoulder);
  // DEV 훅 — 검사가 스테이지를 넘기지 않고 고른 장비를 바로 들게(verify-weapons-play 등)
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    (window as unknown as { __huntApplyLook?: () => void }).__huntApplyLook = () => { if (lookWantedRef.current) setAppliedLook({ ...lookWantedRef.current }); };
    return () => { delete (window as unknown as { __huntApplyLook?: unknown }).__huntApplyLook; };
  }, []);
  // DEV 훅 (2026-10-27) — 대장의 반격 실검사(_probe-b-items)가 일반 몬스터 10마리를 기다리지 않고 지금 층의 대장전을 연다. 출시 번들엔 없다
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    (window as unknown as { __huntStartBoss?: () => void }).__huntStartBoss = () => {
      setBossReady(false);
      spawn(saveRef.current.stage, MOBS_PER_STAGE, true);
      battlePhaseRef.current = "combat";
      setBattlePhase("combat");
    };
    return () => { delete (window as unknown as { __huntStartBoss?: unknown }).__huntStartBoss; };
  }, [spawn]);

  // 이 층에 나올 몬스터 시트를 미리 디코드 (2026-12-07) — 한 층 10마리에 종류가 섞여 만남마다 시트가 바뀐다(안드로이드 첫 교체 깜빡임)
  useEffect(() => {
    const area = huntingArea(save.stage);
    const arts = [...new Set(Array.from({ length: MOBS_PER_STAGE }, (_, i) => monsterKind(save.stage, false, false, i + 1)))]
      .map((k) => (k === "boss" ? undefined : huntMonsterVariant(k, area, save.stage)?.art))
      .filter((a): a is string => !!a);
    warmMonsterSheets(arts);
  }, [save.stage]);

  // 사냥 중 황금 양 잡기(12-28, titans/sheepRun)는 목동 런으로 옮겼다(2026-12-30, 사용자 설계 메모 "황금 양은 목동 런에 흡수") — 하루 한 번 표시 키(sheep-run:v1)는 DEVICE_KEY_PREFIXES 에 그대로 둔다

  useEffect(() => {
    let cancelled = false;
    // 시트 미리 받기는 preloadHeroLook(718줄, character.activeCharacter 로) 하나로 — 항상 "default" 만 받던
    // preloadTitanSheets 는 없앴다(2027-01-01 점검 1/7-2): 스킨 캐릭터를 쓰면 쓰지도 않을 기본 시트 셋(약 25MB)이 그대로 버려졌다
    void Promise.all([loadTitansSave(userHash), loadCharacterProgress(userHash)]).then(([rawLoaded, rawProgress]) => {
      if (cancelled) return;
      const loaded = rawLoaded;
      let progress = rawProgress;

      // 도감(§7) 보유 동기화 — effectiveStars의 암묵 ★1을 저장값에도 반영해야
      // progress만 보는 도감 전투력·성급 마일스톤이 보유 동료를 셀 수 있다.
      const starsFix = ALLY_IDS.filter((id) => loaded.heroes[id] > 0 && (progress.allyStars[id] ?? 0) <= 0);
      // 편성(§2) 소급 — 편성 도입 전 세이브는 전원이 출전 중이었다. 보유 수만큼(최대 6)
      // 슬롯 하한을 보장하고, DPS 상위 순으로 자동 편성해 전력 손실 없이 넘어온다.
      const owned = HEROES.filter((h) => loaded.heroes[h.id] > 0);
      const needsParty = progress.partyIds.length === 0 && owned.length > 0;
      if (starsFix.length > 0 || needsParty) {
        const cap = needsParty ? Math.min(6, Math.max(progress.partyCap, owned.length)) : progress.partyCap;
        const autoParty = needsParty
          ? [...owned]
              .sort(
                (a, b) =>
                  heroDps(b, loaded.heroes[b.id]) * starMultiplier(effectiveStars(progress.allyStars[b.id], loaded.heroes[b.id])) -
                  heroDps(a, loaded.heroes[a.id]) * starMultiplier(effectiveStars(progress.allyStars[a.id], loaded.heroes[a.id])),
              )
              .slice(0, partySlotCount(progress.towerBestFloor, cap))
              .map((h) => h.id)
          : progress.partyIds;
        const stars = { ...progress.allyStars };
        starsFix.forEach((id) => {
          stars[id] = 1;
        });
        progress = { ...progress, allyStars: stars, partyIds: autoParty, partyCap: cap };
        void updateCharacterProgress(userHash, (current) => {
          const merged = { ...current.allyStars };
          starsFix.forEach((id) => {
            merged[id] = Math.max(1, merged[id] ?? 0);
          });
          return {
            ...current,
            allyStars: merged,
            partyIds: current.partyIds.length === 0 ? autoParty : current.partyIds,
            partyCap: Math.max(current.partyCap, cap),
          };
        });
      }

      // 은퇴한 동료·스킬의 환불 — normalizeTitansSave 가 계산해 둔 보석·SP 를 진행도에 얹고 비운다 (2026-10-01)
      if (loaded.pendingRefund && (loaded.pendingRefund.gems > 0 || loaded.pendingRefund.sp > 0)) {
        const r = loaded.pendingRefund;
        progress = { ...progress, redGems: progress.redGems + r.gems, skillPoints: progress.skillPoints + r.sp };
        void updateCharacterProgress(userHash, (current) => ({ ...current, redGems: current.redGems + r.gems, skillPoints: current.skillPoints + r.sp }));
        loaded.pendingRefund = null;
        void saveTitansSave(userHash, loaded);
      }

      // 동료 값 조정(2026-10-27) — 다시 계산한 레벨 · 돌려준 골드를 한 번 알리고 비운다
      if (loaded.rebalanceNotice && loaded.rebalanceNotice.changes.length > 0) {
        setRebalanceInfo(loaded.rebalanceNotice);
        loaded.rebalanceNotice = null;
        void saveTitansSave(userHash, loaded);
      }

      // 번개 강화 삭제(2026-10-28) — 옛 단계에 쓴 골드를 돌려줬다는 걸 한 번 알린다
      if ((loaded.lightningRefund ?? 0) > 0) {
        const g = loaded.lightningRefund ?? 0;
        window.setTimeout(() => flash(`번개 강화를 없앴어요 · 쓴 골드 ${formatGold(g)} 돌려받음`, 4000, true), 1200);   // 한 번뿐인 알림이라 4초
        loaded.lightningRefund = 0;
        void saveTitansSave(userHash, loaded);
      }

      // 개척하지 않은 지역으로는 진입할 수 없다 — 저장값이 앞서 있으면 경계로 되돌린다.
      const ceiling = qaUnlockOpen() ? Number.MAX_SAFE_INTEGER : stageCeilingFor(progress.pioneeredArea);   // 테스트 모드는 지역 문 없음(대장 처치 판정과 같이)
      // 지역 문에 막힌 채 지역 대장을 잡아 둔 층에 서 있고, 그 사이 나담으로 길이 열렸으면 다음 층(새 지역 첫 층)에서 이어 간다
      const gateOpened = (loaded.gateCleared ?? 0) > 0 && loaded.gateCleared === loaded.stage && loaded.stage < ceiling;
      const stage = gateOpened ? loaded.stage + 1 : Math.min(loaded.stage, ceiling);
      // idleClaimedAt은 마지막 보상 수령 시각이라 플레이 중에도 오래될 수 있다.
      // 실제 사냥터 저장 시각을 써야 콘텐츠 탭 이동을 오프라인 복귀로 오인하지 않는다.
      const lastActiveAt = loaded.lastActiveAt || progress.idleClaimedAt || Date.now();
      const awaySeconds = Math.max(0, (Date.now() - lastActiveAt) / 1000);
      const eligibleAwaySeconds = awaySeconds >= IDLE_REPORT_MIN_SECONDS ? awaySeconds : 0;
      const result = computeIdleYield(progress, stage, loaded.skillInventory.equipped, eligibleAwaySeconds);

      // P1 따라잡기 — 방치가 진행시킨 스테이지(endStage)에서 재개한다
      const climbed = Math.max(stage, result.endStage);
      // 손으로 깨는 새 층(2026-12-30) — 못 깬 층에 서 있으면 깬 층(파밍)에서 이어 간다. 아무 층도 못 깬 새 계정만 1층 도전으로 시작
      const rs = topViewRef.current ? resumeStageFor(climbed, reachedStage(Math.max(loaded.bestStage, climbed), progress.titanBestStage)) : { stage: climbed, challenge: false };
      const resumeStage = rs.stage;
      if (rs.challenge) setChallenge(resumeStage);
      // 방치가 올린 층도 이번 판 도달(bestStage)로 친다 — 환생 미리 보기가 복귀 직후 옛 층을 보였다
      setSave({ ...loaded, stage: resumeStage, bestStage: Math.max(loaded.bestStage, climbed), lastActiveAt: Date.now(), gateCleared: gateOpened ? 0 : loaded.gateCleared });
      setCharacter(progress);
      setEquippedShoulder(progress.equippedShoulder);
      setSkillPoints(progress.skillPoints);
      setRedGems(progress.redGems);
      // 첫 접속 보석 1000 은 30일 출석 첫날 칸으로 옮겼다(AttendanceModal, 2026-10-22 "출석 1,000") — 받으면 claimedRewards 에 welcome-gift
      if (!progress.discoverySeeded) {
        const seeded = [
          ...Object.entries(progress.monsterKills).filter(([, n]) => (n ?? 0) > 0).map(([k]) => discoveryKey("monster", k)),
          ...HEROES.filter((h) => (loaded.heroes[h.id] ?? 0) > 0).map((h) => discoveryKey("ally", h.id)),
          ...Array.from({ length: Math.max(0, loaded.acorns.best) }, (_, i) => discoveryKey("acorn", i + 1)),
        ];
        void updateCharacterProgress(userHash, (cur) => ({ ...cur, discoverySeeded: true, discovered: [...new Set([...cur.discovered, ...seeded])] })).then(setCharacter);
      }

      // 오프라인 10분 이상일 때만 정산 화면과 보상을 만든다.
      // 짧은 새로고침·콘텐츠 이동은 보상 수령 시각도 변경하지 않는다.
      if (awaySeconds >= IDLE_REPORT_MIN_SECONDS && result.seconds >= IDLE_REPORT_MIN_SECONDS && result.gold > 0) {
        // 희귀 드랍 — 쌓인 시간마다 낮은 확률로 유물 조각 · 스킬 카드(골드 뽑기 풀). DEV 검사는 __idleRareForce 로 개수를 고정한다
        const force = import.meta.env.DEV ? (window as unknown as { __idleRareForce?: { relicShards: number; skillCards: number } }).__idleRareForce : undefined;
        const rare = force ?? rollIdleRareDrops(result.seconds);
        trackEvent("idle_offer", { duration: Math.round(result.seconds) });
        const report = {
          result,
          stage,
          bottleneck: idleBottleneck(progress, result, resumeStage, progress.pioneeredArea, loaded.skillInventory.equipped),
          drops: {
            relics: drawRelicShards(relicMerged(progress.relics, progress.relicSpare), rare.relicShards, Math.random, "gold").got,
            skills: drawSkillCopies(loaded.skillInventory, rare.skillCards, "gold").got,
          },
        };
        // 전투 화면을 먼저 보이고, 다른 창(출석 …)과 겹치지 않게 차례로 연다(titans/huntPause, 2026-12-18 리뷰)
        idleGateRef.current?.();
        idleGateRef.current = whenScreenFree(() => setIdleReport(report));
      }

      const memo = huntWaveMemo;
      // 메모가 없으면(새로 고침 · 다시 켬) 저장한 이어 하기 — 같은 층일 때만. 못 깬 층에서 깬 층으로 내려왔으면(resumeStageFor) 층이 달라 1 부터다(2026-12-30 라이브 점검 2번)
      const savedWave = loaded.huntResume && loaded.huntResume.stage === resumeStage ? loaded.huntResume.wave : 1;
      const resumeWave = Math.min(MOBS_PER_STAGE, Math.max(1, memo && memo.user === userHash && memo.stage === resumeStage && Date.now() - memo.at < HUNT_WAVE_MEMO_MS ? memo.wave : savedWave));
      huntWaveMemo = { user: userHash, stage: resumeStage, wave: resumeWave, at: Date.now() };
      spawn(resumeStage, resumeWave, false);
      resumeGaugesRef.current = loaded.huntResume;   // 각성 · 집중 게이지는 층과 상관없이 — 사냥터 캔버스가 ready 뒤에 붙어 거기서 되살린다
      saveFrozenRef.current = false;   // 다시 불러온 저장으로 준비됐다 — 환생 중 멈춘 저장을 푼다
      setReady(true);
      scheduleIdleCapNotify(progress);
      // 핫타임 보급 (events/hotTime) — 다음 창이 열릴 때 알림. 같은 id 라 들어올 때마다 다시 잡힌다
      { const nh = nextHotTime(); void scheduleLocalNotification(NOTIFY_ID.hotTime, "핫타임 보급", `${nh.window.label}이 열렸습니다. 이벤트 센터 토벌령에서 보석과 강화석을 받으세요.`, nh.at); }
      // 자동 환생을 켰는데 이미 조건을 채운 채 들어오면(마이페이지에서 켜고 돌아온 경우) 잠깐 뒤 환생.
      //   지금 선 지역이 벽으로 기록된 곳일 때만 — 보상 층 아래에서 건너뛴 벽 기록이 남아, 한참 더 오른 뒤 앱을 다시 열 때 갑자기 환생했다(2026-12-18 검토)
      if (progress.autoRebirth && canRebirthNow(progress) && progress.wallAreas.includes(huntingArea(resumeStage).id)) window.setTimeout(() => void autoRebirthRef.current(), 2500);
      // 세션 카운트(종료 예고 카드는 첫 3세션) + 이벤트 저장 로드
      void updateCharacterProgress(userHash, (current) => {
        // 원정 후원 계약(월정액) — 하루 1회 보석 지급. 결제 연동 시 patronUntil이 세팅된다
        const today = new Date().toLocaleDateString("sv-SE");
        const patronDue = current.patronUntil > Date.now() && current.patronClaimedDate !== today;
        return {
          ...current,
          sessionCount: current.sessionCount + (reloadKey > 0 ? 0 : 1),   // 자동 환생으로 다시 불러온 것은 새 세션이 아니다
          redGems: current.redGems + (patronDue ? patronDailyGems(Date.now()) : 0),
          patronClaimedDate: patronDue ? today : current.patronClaimedDate,
        };
      }).then((next) => {
        setCharacter(next);
        setRedGems(next.redGems);
        if (next.patronUntil > Date.now() && next.patronClaimedDate === new Date().toLocaleDateString("sv-SE") && next.redGems > progress.redGems) flash(`후원 계약 · 오늘의 보석 +${patronDailyGems(Date.now())}`);
      });
      void loadEventSave(userHash).then(setEvents);
    });
    return () => {
      cancelled = true;
      if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
      battleTimers.current.forEach(window.clearTimeout);
      battleTimers.current = [];
    };
  }, [userHash, spawn, scheduleIdleCapNotify, reloadKey]);

  // 테스트 단계 돈 무제한 (2026-12-03, progression/storage qaMoneyEnabled) — 사냥터 골드 · 스킬 코어는 줄면 다시 채운다
  useEffect(() => {
    if (!QA_BUILD || !ready || !qaMoneyEnabled() || (save.gold >= QA_GOLD_AMOUNT && save.skillInventory.skillCores >= 999)) return;
    setSave((prev) => ({ ...prev, gold: Math.max(prev.gold, QA_GOLD_AMOUNT), skillInventory: { ...prev.skillInventory, skillCores: Math.max(prev.skillInventory.skillCores, 999) } }));
  }, [ready, save.gold, save.skillInventory.skillCores]);

  /** 저장 직전에 각성 · 집중 게이지를 사냥터(캔버스 시뮬)에서 읽어 이어 하기 칸에 채운다(2026-12-30 라이브 점검 2번) — 매 프레임 setSave 로 옮기지 않는다.
   *  부팅 때 불러온 게이지는 캔버스가 붙은 뒤 첫 저장 직전에 되살린다(부팅 코드가 돌 때는 아직 topdownRef 가 비어 있다). 캔버스가 없으면(옆 보기) 불러온 값을 그대로 둔다 */
  const resumeGaugesRef = useRef<HuntResume | null>(null);
  const withResume = (s: TitansSave): TitansSave => {
    const td = topdownRef.current, pending = resumeGaugesRef.current;
    if (td && pending) { td.restoreGauges(pending); resumeGaugesRef.current = null; }
    const g = td?.gauges();
    return g && s.huntResume ? { ...s, huntResume: { ...s.huntResume, awk: g.awk, focus: g.focus } } : s;
  };
  useEffect(() => {
    if (!ready || saveFrozenRef.current) return;
    void saveTitansSave(userHash, withResume({ ...save, lastActiveAt: Date.now() }));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, save, userHash]);
  // 화면을 떠날 때(새로 고침 · 앱 내리기) 한 번 더 — 마지막 처치 뒤에 찬 게이지까지
  useEffect(() => {
    if (!ready) return;
    const flush = () => { if (!saveFrozenRef.current) void saveTitansSave(userHash, withResume({ ...saveRef.current, lastActiveAt: Date.now() })); };
    const onVis = () => { if (document.visibilityState === "hidden") flush(); };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onVis);
    return () => { window.removeEventListener("pagehide", flush); document.removeEventListener("visibilitychange", onVis); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, userHash]);

  /** 방치 보상 확정 — 골드는 사냥터 저장에, EXP·강화석은 공유 진행도에 들어간다. */
  const claimIdle = useCallback(
    (then?: () => void, goldMult = 1) => {
      const report = idleReport;
      if (!report) return;
      setIdleReport(null);
      setIdleReportOpen(false);
      // L 보상형 광고 2배 — 골드만 2배 (조각·EXP·강화석은 그대로)
      if (goldMult !== 1) report.result = { ...report.result, gold: Math.floor(report.result.gold * goldMult) };
      // 방치 골드는 공유 지갑(대장간 소비처)으로 간다.
      // 사냥터 자체 골드(save.gold)는 액티브 전투 보상으로 남겨 방치가 플레이를 대체하지 않게 한다.
      void updateCharacterProgress(userHash, (current) => {
        // 조각 드랍 (4h당 1개) — 보유 동료 중 무작위 배분
        const shards = { ...current.allyShards };
        for (let i = 0; i < report.result.allyShardDrops; i += 1) {
          const target = randomOwnedAlly(saveRef.current.heroes, Math.random, current.partyIds, current.allyStars);
          shards[target] = (shards[target] ?? 0) + 1;
        }
        return {
          ...current,
          sharedCoins: current.sharedCoins + report.result.gold,
          exp: current.exp + report.result.exp,
          enhancementMaterials: current.enhancementMaterials + report.result.materials,
          allyShards: shards,
          relicSpare: addRelicSpare(current.relicSpare, report.drops.relics),   // 희귀 드랍 유물 조각 → 남은 조각(강화 재료, 유물 탭에서 강화)
          idleClaimedAt: Date.now(),
          // 온보딩 마지막 단계(§8) — 첫 방치 정산이 이벤트·상점을 연다
          onboardingStep: current.onboardingStep === 3 ? 4 : current.onboardingStep,
          // 복귀 워밍업 (RETENTION C): 2h+ 이탈 후 정산 = 5분 골드 ×2, 하루 3회
          ...(() => {
            const today = new Date().toLocaleDateString("sv-SE");
            const day = current.warmupDay.date === today ? current.warmupDay : { date: today, count: 0 };
            if (report.result.seconds + report.result.wastedSeconds < 2 * 3600 || day.count >= 3) return {};
            return { warmupUntil: Date.now() + 5 * 60 * 1000, warmupDay: { date: today, count: day.count + 1 } };
          })(),
        };
      }).then((next) => {
        if (report.drops.skills.length) {
          // 희귀 드랍 스킬 카드 → 스킬 카드(상점 스킬 뽑기와 같은 곳 — 스킬 탭에서 배우거나 소진)
          setSave((prev) => {
            const copies = { ...(prev.skillInventory.copies ?? {}) };
            for (const id of report.drops.skills) copies[id] = (copies[id] ?? 0) + 1;
            return { ...prev, skillInventory: { ...prev.skillInventory, copies } };
          });
        }
        // 긴급 의뢰 — 방치 보상을 받으면 현상범 하나 (하루 한 번, titans/urgent.ts)
        if (Math.max(saveRef.current.bestStage, next.titanBestStage) >= URGENT_OPEN_STAGE) {
          setSave((prev) => { const urgent = issueUrgent(prev.urgent, "idle", Date.now(), dateKey()); return urgent === prev.urgent ? prev : { ...prev, urgent }; });
        }
        trackEvent("dungeon_reward_claim", { stage: report.stage, reward: report.result.gold, duration: Math.round(report.result.seconds) });
        trackEvent("idle_claim", { stage: report.stage });
        setCharacter(next);
        setSkillPoints(next.skillPoints);
        scheduleIdleCapNotify(next);
        then?.();
      });
    },
    [idleReport, userHash, scheduleIdleCapNotify],
  );

  // Idle / attack sprite playback
  useEffect(() => {
    if (!ready) return;
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const tick = (now: number) => {
      const dt = now - last;
      last = now;
      acc += dt;
      // 공격 시작 시 누적치를 비운다 — idle에서 남은 최대 150ms가 그대로 이월되면
      // 와인드업(0번) 프레임이 간헐적으로 즉시 넘어가 펀치가 뚝 끊겨 보인다.
      if (animResetRef.current) {
        animResetRef.current = false;
        acc = 0;
      }
      const attacking = animModeRef.current === "attack" && now < attackUntil.current;
      if (!attacking && animModeRef.current === "attack") {
        animModeRef.current = "idle";
        setAnimMode("idle");
        setFrameIdx(0);
        acc = 0;
      }
      // 애니메이션 2판(2026-10-19): 동작마다 칸 수·속도가 다르다 — 대기 6칸 1.2s · 걷기 6칸 0.6s(걸어 들어올 때) · 공격 8칸 0.48s
      const mode = now < rideGuardUntilRef.current ? "guard" : attacking ? "attack" : heroWalkRef.current ? "walk" : "idle";
      const step = heroFrameMs(mode) * (mode === "walk" ? heroWalkRateRef.current : 1);
      if (acc >= step) {
        const steps = Math.floor(acc / step);
        acc -= steps * step;
        setFrameIdx((i) => (i + steps) % heroFrames(mode));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [ready]);

  // 보상 팝업은 줄을 세운다 — 환영 선물 위로 첫 처치 발견이 바로 덮어 쓰던 것(2026-10-22). 밀리면 오래된 발견부터 버린다
  const pumpRewardPop = () => {
    // 10연 결과 윗줄 카드 3장을 가렸다 — 뽑기 연출이 닫힌 뒤에 차례로 띄운다
    if (gachaOpenRef.current || bossPickOpenRef.current) { rewardBusyRef.current = true; setRewardPop(null); window.setTimeout(pumpRewardPop, 300); return; }
    const next = rewardQueueRef.current.shift();
    if (!next) { rewardBusyRef.current = false; setRewardPop(null); return; }
    rewardBusyRef.current = true;
    setRewardPop({ ...next, key: Date.now() + Math.random() });
    window.setTimeout(pumpRewardPop, next.tone === "gift" ? 4800 : 2800);
  };
  const showRewardPop = (tone: "discovery" | "ladder" | "gift" | "relic", kicker: string, title: string, detail: string, icon?: string) => {
    const q = rewardQueueRef.current;
    q.push({ tone, kicker, title, detail, icon });
    if (q.length > 3) { const i = q.findIndex((x) => x.tone === "discovery"); q.splice(i >= 0 ? i : 0, 1); }
    if (!rewardBusyRef.current) pumpRewardPop();
  };
  /** 첫 발견 — 처음 한 번만 보석 + 팝업 (titans/discovery.ts). 옮겨 담기(seeded) 전에는 주지 않는다 */
  const discover = (kind: DiscoveryKind, id: string | number) => {
    const key = discoveryKey(kind, id);
    const c = characterRef.current;
    if (!c.discoverySeeded || c.discovered.includes(key) || discoveredLocalRef.current.has(key)) return;
    discoveredLocalRef.current.add(key);
    const gems = discoveryGems(kind, id);
    void updateCharacterProgress(userHash, (cur) => (cur.discovered.includes(key) ? cur : { ...cur, discovered: [...cur.discovered, key], redGems: cur.redGems + gems }))
      .then((next) => { setCharacter(next); setRedGems(next.redGems); });
    // 발견 카드는 띄우지 않는다(2026-12-18, 사용자: "콘텐츠 진행시에 불필요하게 ui 팝업이 많이떠서 플레이에 지장") — 새 몬스터마다 전장 위에 떴다. 보석 · 도감 기록은 그대로
  };
  /** 자동 환생 — 마이페이지 단추와 같은 처리(progression/rebirth.ts) 뒤 사냥터를 다시 불러온다 */
  const autoRebirth = async (manual = false) => {
    const cur = characterRef.current;
    // 손 환생은 조건 없이(2026-12-18) — 자동 환생만 벽 기록과, 보상이 붙는 층(rebirthRewardFrom)까지 닿았는지를 본다
    if (autoRebirthBusyRef.current || (!manual && (!cur.autoRebirth || !canRebirthNow(cur) || !rebirthGains(cur, saveRef.current.bestStage).rewarded))) return;
    autoRebirthBusyRef.current = true;
    saveFrozenRef.current = true;
    let reloaded = false;
    try {
      const r = await performRebirth(userHash, cur, saveRef.current.bestStage);   // 저장에 아직 안 쓴 이번 판 층까지
      reloaded = true;
      sfxRebirth();
      window.setTimeout(() => { saveFrozenRef.current = false; }, 10000);   // 안전망 — 다시 불러오기가 어떤 이유로 준비에 닿지 못해도 저장이 영영 멈추지 않게
      setCharacter(r.next);
      setRedGems(r.next.redGems);
      // 진행 중이던 전투 연출(STAGE CLEAR → 퇴장 → 입장)을 끊는다 — 다시 불러오기가 그 타이머를 지워 단계가 멈춰 있었다
      battlePhaseRef.current = "combat";
      setBattlePhase("combat");
      pendingStageRef.current = null;
      setBossReady(false);
      bossFailStreakRef.current = 0;
      setReady(false);
      huntWaveMemo = null;   // 환생 · 다시 시작은 1층 첫 몬스터부터
      setReloadKey((k) => k + 1);
      // later() 는 다시 불러오기 정리에서 지워진다 — 그냥 타이머로
      window.setTimeout(() => showRewardPop("ladder", r.rewarded ? `${manual ? "" : "자동 "}환생 · ${r.next.rebirthCount}회` : "다시 시작", "1층부터 다시", r.rewarded ? `${r.runBest}층 도달: 출발 골드 ${formatGold(r.startGold)} · 강화석 +${r.stones} · 결정 +${r.crystals}${r.walled ? " · 24시간 방치 2배" : ""}` : `보상 없음: ${r.rewardFrom}층부터 받습니다`), 600);
    } finally {
      autoRebirthBusyRef.current = false;
      if (!reloaded) saveFrozenRef.current = false;   // 환생이 실패하면 저장을 다시 연다
    }
  };
  const autoRebirthRef = useRef(autoRebirth);
  autoRebirthRef.current = autoRebirth;
  const [rebirthTip, setRebirthTip] = useState(false);
  const [rebirthArm, setRebirthArm] = useState(false);
  const rebirthTipRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!rebirthTip) return;
    const away = (e: PointerEvent) => { if (!rebirthTipRef.current?.contains(e.target as Node)) { setRebirthTip(false); setRebirthArm(false); } };
    document.addEventListener("pointerdown", away, true);   // 전장 stopPropagation 앞에서 받는다
    return () => document.removeEventListener("pointerdown", away, true);
  }, [rebirthTip]);
  // 황금 몬스터 시간 제한 (릴스 golden-monster) — 자리 잡은 뒤 7초 안에 못 잡으면 도망가고 같은 라운드의 일반 몬스터가 대신 나온다. 잡을 몫 수는 안 줄어든다
  useEffect(() => {
    if (!chesterson || !formationReady || battlePhase !== "combat") return;
    setGoldenRush((r) => r ?? { hits: 0 });
    const t = window.setTimeout(() => {
      setGoldenRush(null);
      // 목장(hub)에서는 사냥이 밑에서 돌 뿐 전장이 안 보인다 — 전장 안내는 목장 위에 띄우지 않는다(2026-12-31)
      huntFlash("황금 몬스터가 도망쳤다!");
      spawn(saveRef.current.stage, waveRef.current, false);
    }, (GOLDEN_ESCAPE_SEC * 1000) / save.battleSpeed);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chesterson, formationReady, battlePhase, encounterMotion.seq, save.battleSpeed]);
  useEffect(() => { if (!chesterson) setGoldenRush(null); }, [chesterson]);
  // 탈것 코끝이 몬스터를 파고들지 않게 (2026-11-05) — 만남마다 자리 잡은 뒤 재서 그만큼 뒤로(--ride-back) · 공격 칸에 코끝이 조금 더 나가 12px 여유. 몸이 작은 몬스터는 더 가까이 서서 고정값으로는 겹쳤다. 꼬리가 전장 밖으로 나가지는 않게
  useEffect(() => {
    if (!formationReady) return;
    const field = document.querySelector(".titans-field"), hero = document.querySelector<HTMLElement>(".titans-hero.has-mount");
    const mount = hero?.querySelector(".hero-mount")?.getBoundingClientRect(), mon = field?.querySelector(".titans-monster .titan-monster-art")?.getBoundingClientRect();
    if (!field || !hero || !mount || !mon || mon.width === 0) return;
    const cur = parseFloat(hero.style.getPropertyValue("--ride-back")) || 0;
    const nose = mount.left + mount.width * 0.95, monLeft = mon.left + mon.width * encounterMotion.partyMl;
    const room = Math.max(0, mount.left + mount.width * 0.13 - field.getBoundingClientRect().left - 4);
    hero.style.setProperty("--ride-back", `${Math.round(Math.max(0, Math.min(cur + room, cur + nose - monLeft + 16)))}px`);
  }, [formationReady, encounterMotion.seq, encounterMotion.partyMl]);
  // 낮은 세로 폰(높이 700 이하, 390×664 · SE 553 · 360×640) — 성장 탭을 누르면 판이 아래 내비 뒤에서 시작해 안 보였다(2026-11-09, 사용자 목록).
  // 사냥터 높이를 줄이면 대열이 알림 칩과 겹쳐(verify-hud-layout) 화면째 판 첫 줄이 보일 만큼만 내린다. 보통 폰(844)은 그대로
  const revealGrowthPanel = () => {
    if (typeof window === "undefined" || !window.matchMedia?.("(orientation: portrait) and (max-height: 700px)").matches) return;
    if (document.querySelector(".titans-field.view-top")) return;   // 오른쪽 아이콘 줄(2026-12-14) — 서랍이 고정 자리라 끌어올릴 것이 없다
    window.setTimeout(() => {
      const layer = document.querySelector<HTMLElement>(".titans-layer"), tabs = document.querySelector(".titans-growth-tabs"), nav = document.querySelector(".titans-bottom-nav");
      if (!layer || !tabs || !nav) return;
      const need = tabs.getBoundingClientRect().bottom + 150 - nav.getBoundingClientRect().top;
      if (need > 4) layer.scrollBy({ top: need, behavior: "smooth" });
    }, 80);
  };
  // 탈것 앞뒤 그리기 (2026-11-09, 사용자 목록 "탈것을 탄 주인공과 동료가 겹침") — 탈것(주인공 z 5)이 옆으로 길어 한 줄에 다 설 자리가 없다(전장 366px 에
  // 탈것 120 · 동료 넷). 자리는 그대로 두고 그리는 순서만 깊이대로: 자리 잡은 뒤 발이 탈것 발보다 앞(아래)인 동료만 위에(data-front · ui/mount-show.css).
  // 예전엔 동료 무리(z 3) 전체가 주인공 밑이라 카메라 쪽에 선 원거리 동료도 탈것 꼬리에 가렸다
  useEffect(() => {
    const field = document.querySelector(".titans-field");
    const allies = field ? [...field.querySelectorAll<HTMLElement>(".titan-ally-art[data-party-slot]")] : [];
    const hero = field?.querySelector<HTMLElement>(".titans-hero.has-mount");
    if (!formationReady || !hero) { allies.forEach((el) => el.removeAttribute("data-front")); return; }
    const t = window.setTimeout(() => {
      const footY = hero.getBoundingClientRect().bottom;
      for (const el of allies) {
        const v = (el.querySelector<HTMLElement>(".ally-body") ?? el).getBoundingClientRect();
        const wander = el.querySelector<HTMLElement>(".ally-wander");   // 달려든 칸의 세로 이동은 뺀다
        const dy = wander ? Number.parseFloat((getComputedStyle(wander).translate || "0px").split(" ")[1] ?? "0") || 0 : 0;
        el.setAttribute("data-front", v.bottom - dy > footY + 2 ? "1" : "0");
      }
    }, 120);
    return () => window.clearTimeout(t);
  }, [formationReady, encounterMotion.seq, character.activeMount]);
  // 스킬 칸을 주인공 발밑으로 (2026-11-03, 사용자: "사냥터 스킬아이콘 캐릭터 가까이") — 만남마다 자리 잡은 뒤 한 번 잰다. 교전 중엔 움직이지 않아 누르기 쉽다
  const skillDockRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const place = () => {
      const dock = skillDockRef.current, hero = document.querySelector(".titans-field .titans-hero");
      if (!dock || !hero) return;
      if (topView) { dock.style.paddingLeft = ""; document.querySelector<HTMLElement>(".titans-field .hud-best-upgrade")?.style.removeProperty("margin-bottom"); return; }   // 탑뷰는 AUTO · ×2 바로 옆 고정 배치(topdown.css)
      if (skillDockLeft()) { dock.style.paddingLeft = "58px"; return; }   // 설정 — 엄지 쪽(AUTO · ×2 옆). 전환 중에 바꿔도 바로
      if (!formationReady) return;   // 주인공이 걷는 동안엔 재지 않는다
      const skills = [...dock.querySelectorAll<HTMLElement>(".titans-skill")];
      if (!skills.length) return;
      const d = dock.getBoundingClientRect(), h = hero.getBoundingClientRect();
      const width = skills.reduce((n, b) => n + b.offsetWidth, 0) + 6 * (skills.length - 1);
      // 칸이 지금 그려진 자리에서 옮길 만큼만 — 왼쪽 AUTO 묶음 때문에 칸은 padding 만으로 계산한 자리보다 15px 오른쪽에 있다
      const a = skills[0].getBoundingClientRect(), z = skills[skills.length - 1].getBoundingClientRect();
      const shift = h.left + h.width / 2 - (a.left + z.right) / 2;
      // 오른쪽 아래 ▲강화 단추를 덮지 않게(2026-12-15) — 그 왼쪽까지만 가고, 그래도 겹치면(칸이 많을 때) 단추를 스킬 줄 위로 올린다
      const up = document.querySelector<HTMLElement>(".titans-field .hud-best-upgrade"), room = up ? up.getBoundingClientRect().left - d.left - width - 8 : d.width - width - 4;
      dock.style.paddingLeft = `${Math.round(Math.max(58, Math.min(d.width - width - 4, room, (Number.parseFloat(getComputedStyle(dock).paddingLeft) || 0) + shift)))}px`;
      if (up) up.style.marginBottom = room < 58 ? `${Math.round(d.height + 6)}px` : "";
    };
    place();
    // 준비 순간엔 주인공이 아직 걸어오는 중이다(29px 왼쪽) — 멈춘 뒤 한 번 더
    const settle = window.setTimeout(place, 1300);
    window.addEventListener("resize", place);
    window.addEventListener(SKILL_DOCK_EVENT, place);
    return () => { window.clearTimeout(settle); window.removeEventListener("resize", place); window.removeEventListener(SKILL_DOCK_EVENT, place); };
  }, [formationReady, topView]);
  // 전투 배속 ×2 — 설정 창이 바꿔 달라고 하면 받고, 지금 값은 설정 창이 읽게 알려 둔다(2026-12-28 ×2 를 사냥 화면에서 설정으로)
  useEffect(() => { noteBattleSpeed(save.battleSpeed); }, [save.battleSpeed]);
  //   저장은 비동기로 읽혀(ready) 그 전에 바꾸면 덮인다 — 맡겨 둔 부탁(마이페이지에서 바꾼 것)은 저장을 다 읽은 뒤 가져간다
  useEffect(() => {
    if (!ready) return;
    const apply = (v: 1 | 2) => setSave((prev) => (prev.battleSpeed === v ? prev : { ...prev, battleSpeed: v }));
    const pending = takeBattleSpeedRequest();
    if (pending) apply(pending);
    const onSpeed = (e: Event) => { takeBattleSpeedRequest(); apply((e as CustomEvent<1 | 2>).detail === 2 ? 2 : 1); };
    window.addEventListener(BATTLE_SPEED_EVENT, onSpeed);
    return () => window.removeEventListener(BATTLE_SPEED_EVENT, onSpeed);
  }, [ready]);
  // 상단 배너 · 알림 큐 — 한 번에 하나만 띄우고 2~3초 간격으로 줄을 세워 겹침을 막는다
  const toastHoldUntil = useRef(0);
  const toastBusy = useRef(false);
  const toastCurrent = useRef("");
  const toastQueue = useRef<{ msg: string; ms: number; hold: boolean }[]>([]);
  const toastDrain = useRef(0);
  const modalUp = () => [...document.querySelectorAll('[aria-modal="true"]')].some((e) => e.getClientRects().length > 0);
  const drainToasts = () => {
    toastDrain.current = 0;
    const q = toastQueue.current;
    if (!q.length || toastBusy.current) return;
    if (modalUp()) { toastDrain.current = window.setTimeout(drainToasts, 400); return; }
    const n = q.shift()!;
    showToast(n.msg, n.ms, n.hold);
  };
  const showToast = (msg: string, ms: number, hold: boolean) => {
    if (!hold && Date.now() < toastHoldUntil.current) return;
    const dur = Math.max(2000, Math.min(ms, 3000));
    if (hold) toastHoldUntil.current = Date.now() + dur;
    toastBusy.current = true;
    toastCurrent.current = msg;
    setToast(msg);
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => {
      toastTimer.current = null;
      toastCurrent.current = "";
      setToast("");
      // 다음 줄 선 배너와 2~3초 간격이 유지되도록 짧은 숨고르기 뒤 꺼낸다
      toastDrain.current = window.setTimeout(() => {
        toastBusy.current = false;
        drainToasts();
      }, 350);
    }, dur);
  };
  const flash = (msg: string, ms = 2200, hold = false) => {
    if (modalUp() || toastBusy.current) {
      if (toastCurrent.current === msg) return;
      const q = toastQueue.current;
      if (!q.some((x) => x.msg === msg)) q.push({ msg, ms, hold });
      if (q.length > 3) q.shift();
      if (modalUp() && !toastDrain.current) toastDrain.current = window.setTimeout(drainToasts, 400);
      return;
    }
    showToast(msg, ms, hold);
  };
  /** 사냥이 혼자 내는 알림(황금 몬스터 도망 · 대장 실패 · 지역 문 · 벽 도달) — 목장을 보는 동안에도 사냥은 돌지만 이 글은 목장 위에 띄우지 않는다(2026-12-31 목장 메인) */
  const huntFlash = (msg: string, ms?: number, hold?: boolean) => { if (tabRef.current !== "hub") flash(msg, ms, hold); };
  useEffect(() => () => window.clearTimeout(toastDrain.current), []);
  // 사냥터 알림은 동시에 둘까지(ui/attentionBudget) — 위에서 보기 사냥터에서만
  useAttentionBudget(topView && ready);
  // 안내 한 칸의 자리 — 상단 바(체력 · STAGE 줄) 바로 아래. CSS(ui/focusPass.css)의 --hud-slot-top 이 이 값을 쓴다
  useEffect(() => {
    const place = () => {
      const r = document.querySelector(".titans-field .titans-hp")?.getBoundingClientRect();
      if (r && r.height > 0) document.documentElement.style.setProperty("--hud-slot-top", `${Math.round(r.bottom + 6)}px`);
      // 같은 줄을 전장 기준으로도 — 다음 목표 배너가 STAGE 줄을 덮지 않게 그 아래에 둔다(2026-12-21 라이브 재테스트 3번)
      const f = document.querySelector(".titans-field")?.getBoundingClientRect();
      if (r && f && r.height > 0) document.documentElement.style.setProperty("--hud-slot-field", `${Math.round(r.bottom - f.top + 4)}px`);
    };
    place();
    const t = window.setInterval(place, 1500);
    window.addEventListener("resize", place);
    return () => { window.clearInterval(t); window.removeEventListener("resize", place); };
  }, []);
  // 강화가 사냥터에 반영됐다고 알린다 (2026-11-17, 사용자: "아이템이 업그레이드 될 때마다 성능이 게임에 반영") — 대장간은 다른 화면이라
  // 돌아오면 이 화면이 새로 그려진다. 지난번 본 무기 눈금 · 견갑 단계보다 오르면 오른 수치를 한 번 띄우고 주인공을 반짝인다.
  // 검 단계는 돌아온 뒤 조금 늦게 들어오기도 해서(App 의 옛 저장 이전) 값이 바뀔 때마다 다시 본다
  const [powerUp, setPowerUp] = useState(0);
  useEffect(() => {
    if (!ready) return;
    const key = `dodgebullets:upgrade-seen:${userHash}`;
    const now = { kind: weaponKind, bonus: forgeBonus, armor: armorLevel };
    let seen: typeof now | null = null;
    try { seen = JSON.parse(localStorage.getItem(key) ?? "null") as typeof now | null; } catch { seen = null; }
    try { localStorage.setItem(key, JSON.stringify(now)); } catch { /* 저장 못 해도 알림만 한 번 더 뜬다 */ }
    if (!seen) return;
    const m = saveRef.current.equipmentTraining.weaponMastery;
    const msgs: string[] = [];
    if (seen.kind === now.kind && now.bonus > seen.bonus) msgs.push(`${WEAPON_LABEL[now.kind]} 강화 반영 · 탭 피해 ${formatGold(tapDamage(m + seen.bonus))} → ${formatGold(tapDamage(m + now.bonus))}`);
    if (ALLIES_ON && now.armor > (seen.armor ?? 0)) msgs.push(`견갑 +${now.armor} 반영 · 동료 피해 +${(seen.armor ?? 0) * 2}% → +${now.armor * 2}%`);
    if (!msgs.length) return;
    flash(msgs.join(" · "), 2800, true);
    setPowerUp((n) => n + 1);
  }, [ready, userHash, weaponKind, forgeBonus, armorLevel]);

  // 부팅 스토어 정산(App → payments/reconcile)이 지급·회수했으면 화면과 스킬 코어를 맞춘다
  useEffect(() => {
    const onReconciled = (e: Event) => {
      const d = (e as CustomEvent<{ granted: number; revoked: number; cores: number; handled: boolean }>).detail;
      if (!d) return;
      d.handled = true;
      void loadCharacterProgress(userHash).then((next) => { setCharacter(next); setRedGems(next.redGems); });
      setToast(d.granted ? `결제 ${d.granted}건을 지급했습니다` : `환불된 구매 ${d.revoked}건을 회수했습니다`);
      if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
      toastTimer.current = window.setTimeout(() => setToast(""), 2400);
    };
    window.addEventListener("dodgebullets:store-reconciled", onReconciled);
    return () => window.removeEventListener("dodgebullets:store-reconciled", onReconciled);
  }, [userHash]);
  useEffect(() => {
    if (!ready || coresMovingRef.current || character.pendingSkillCores <= 0) return;
    coresMovingRef.current = true;
    let moved = 0;
    void updateCharacterProgress(userHash, (current) => { moved = current.pendingSkillCores; return { ...current, pendingSkillCores: 0 }; })
      .then((next) => {
        if (moved > 0) setSave((prev) => ({ ...prev, skillInventory: { ...prev.skillInventory, skillCores: prev.skillInventory.skillCores + moved } }));
        setCharacter(next);
      })
      .catch(() => undefined)
      // 옮기는 동안 더 쌓였으면(시즌 패스 모두 받기) 다시 읽어 이어 옮긴다
      .finally(() => { coresMovingRef.current = false; void loadCharacterProgress(userHash).then((p) => { if (p.pendingSkillCores > 0) setCharacter(p); }); });
  }, [ready, character.pendingSkillCores, userHash]);
  // 불러온 뒤 한 번 (2026-10-28, 사용자 확정): ① 시즌 패스 코어 보상 — 예전엔 받은 코어가 사냥터 저장에 덮여 사라질 수 있었다(economy/seasonPass.seasonCoreRefund).
  // ② 유물 강화 안내 — 강화할 수 있는 유물이 처음 생겼을 때 한 번(claimedRewards "relic-upgrade-notice-v2", 2026-11-09 소진 → 강화)
  useEffect(() => {
    if (!ready) return;
    let refund = 0, notice = false, excess = 0, fromPending = 0;
    void updateCharacterProgress(userHash, (cur) => {
      refund = seasonCoreRefund(cur);
      // ③ 예전 지난 시즌 보상(1판 · 시즌마다 8)이 넘치게 준 코어 — 안 쓴 코어에서만 되돌린다(2026-11-02, 사용자 확정). 먼저 아직 옮기지 않은 코어에서
      excess = seasonCoreRefundExcess(cur);
      fromPending = Math.min(excess, cur.pendingSkillCores + refund);
      notice = !cur.claimedRewards.includes("relic-upgrade-notice-v2") && RELICS.some((r) => relicUpgradable(cur.relics, cur.relicSpare, r.id));
      const newPast = !cur.claimedRewards.includes(SEASON_CORE_REFUND_PAST_KEY);
      const keys = [
        ...(cur.claimedRewards.includes(SEASON_CORE_REFUND_KEY) ? [] : [SEASON_CORE_REFUND_KEY]),
        ...(newPast ? [SEASON_CORE_REFUND_PAST_KEY] : []),
        // 새 기준으로 받는 저장 · 넘친 코어를 정리한 저장은 다시 보지 않는다
        ...((newPast || excess > 0) && !cur.claimedRewards.includes(SEASON_CORE_REFUND_FIX_KEY) ? [SEASON_CORE_REFUND_FIX_KEY] : []),
        ...(notice ? ["relic-upgrade-notice-v2"] : []),
      ];
      if (keys.length === 0) return cur;
      return { ...cur, pendingSkillCores: cur.pendingSkillCores + refund - fromPending, claimedRewards: [...cur.claimedRewards, ...keys] };
    }).then((next) => {
      // 남은 몫은 사냥터 저장의 안 쓴 코어에서 — 0 밑으로는 안 간다(쓴 코어는 그대로)
      let taken = fromPending;
      if (excess > fromPending) {
        const rest = excess - fromPending;
        taken += Math.min(rest, saveRef.current.skillInventory.skillCores);
        setSave((prev) => ({ ...prev, skillInventory: { ...prev.skillInventory, skillCores: Math.max(0, prev.skillInventory.skillCores - rest) } }));
      }
      // 표시할 것이 있을 때만 상태를 바꾼다 — 키만 적은 저장 때문에 들어오는 순간 다시 그리면 대열 걷기가 흔들렸다(verify-formation 겹침)
      if (refund > 0 || notice || excess > 0) setCharacter(next);
      if (taken > 0) flash(`지난 시즌 보상을 다시 계산해 더 받은 스킬 코어 ${taken}개를 돌려받았습니다.`, 4500, true);
      else if (refund > 0) flash(`시즌 패스 스킬 코어 ${refund}개를 다시 지급했습니다.`, 4000, true);
      else if (notice) flash("유물 조각 3개면 사냥터 › 유물에서 강화로 ★가 오릅니다.", 4000, true);
    }).catch(() => undefined);
  }, [ready, userHash]);
  // 다른 화면(이벤트 센터 시즌 패스)이 진행도에 코어를 쌓았다 — 다시 읽으면 위 효과가 사냥터 저장으로 옮긴다
  useEffect(() => {
    const onPending = () => void loadCharacterProgress(userHash).then((p) => { if (p.pendingSkillCores > 0) setCharacter(p); });
    window.addEventListener("dodgebullets:pending-cores", onPending);
    return () => window.removeEventListener("dodgebullets:pending-cores", onPending);
  }, [userHash]);

  const pushFx = (kind: FxBurst["kind"], x: number, y: number, hue?: number, el?: string, mod?: string) => {
    // 위에서 보기는 캔버스(TopdownField)가 타격을 그린다 — DOM 이펙트(.titans-fx)는 topdown.css 가 숨긴다. 숨긴 채 타격마다 상자를 재고 상태를 바꿔
    //   화면 전체를 다시 그리던 것이 대장전 프레임 저하의 주원인이었다(2026-12-30 준카소 피드백 2 · 4배 저하 프로파일 getBoundingClientRect 17%)
    if (topViewRef.current) return;
    const id = ++fxId.current;
    setFx((prev) => [...prev.slice(lowFxRef.current ? -8 : -22), { id, kind, x, y, hue, el, mod }]);
    window.setTimeout(() => {
      setFx((prev) => prev.filter((f) => f.id !== id));
    }, kind === "slash" || kind === "thrust" ? 360 : kind === "hit" || kind === "ally" || kind === "spark" || kind.startsWith("tierhit-") ? 420 : mod?.startsWith("sig-ult") ? 760 : kind === "burst" || kind === "debris" ? 620 : 850);
  };
  /**
   * 이펙트를 캐릭터 몸 위에 (2026-10-20, 사용자: "이펙트 위치가 이상해 — 캐릭터나 몬스터 근처로").
   * 예전엔 전장 고정 % (타격 72~82% · 38~52% 등)라 만남마다 깊이가 바뀌는 몬스터 · 대열(두 무리 깊이)을 따라가지 못하고 허공에 떴다.
   * 지금 그 캐릭터 상자를 재서 상자 안 비율(fx, fy)에 놓는다. 못 재면(전장 밖 · 아직 안 그려짐) 예전 고정 자리
   */
  const fxSpot = (target: "monster" | "hero" | "pet" | TitanHeroId, fx: number, fy: number, fallbackX: number, fallbackY: number, jitter = 0): { x: number; y: number } => {
    if (topViewRef.current) return { x: fallbackX, y: fallbackY };   // 위에서 보기엔 잴 DOM 몸이 없다(pushFx 위 설명)
    const field = fieldRef.current;
    const sel = target === "monster" ? ".titans-monster .titan-monster-art" : target === "hero" ? ".titans-hero .titans-hero-facing" : target === "pet" ? ".titans-pet" : `.titans-allies .ally-${target} .ally-body`;
    const el = field?.querySelector(sel) ?? (target === "hero" ? field?.querySelector(".titans-hero") : target !== "monster" && target !== "pet" ? field?.querySelector(`.titans-allies .ally-${target}`) : null);
    const fr = field?.getBoundingClientRect(), r = el?.getBoundingClientRect();
    if (!fr || !r || fr.width === 0 || r.width === 0) return { x: fallbackX, y: fallbackY };
    const j = () => (Math.random() - 0.5) * 2 * jitter;
    return { x: ((r.left + r.width * (fx + j()) - fr.left) / fr.width) * 100, y: ((r.top + r.height * (fy + j()) - fr.top) / fr.height) * 100 };
  };
  const pushFxAt = (kind: FxBurst["kind"], target: Parameters<typeof fxSpot>[0], fx: number, fy: number, fallbackX: number, fallbackY: number, hue?: number, jitter = 0, el?: string, mod?: string) => {
    if (topViewRef.current) return;   // pushFx 위 설명
    const { x, y } = fxSpot(target, fx, fy, fallbackX, fallbackY, jitter);
    // 가장자리 캐릭터에 붙인 이펙트가 전장 밖으로 나가지 않게 반폭만큼 안쪽으로 — 시그니처(120px · 회전 · 고리)가 왼쪽 끝 원거리 동료 · 오른쪽 몬스터에서 삐져나갔다(verify-anim-clip)
    const fw = fieldRef.current?.getBoundingClientRect().width ?? 0;
    const half = fw > 0 ? ((kind.startsWith("sig-") ? 100 : kind === "burst" ? 68 : kind === "debris" || kind === "spark" ? 46 : 30) / fw) * 100 : 0;   // 시그니처는 120px 사각이 돌며 대각선 ≈170px · 큰 폭발 136px · 불꽃 · 파편 92px
    pushFx(kind, Math.max(half, Math.min(100 - half, x)), y, hue, el, mod);
  };
  /** 치명타 · 스킬 · 특수기 순간 캐릭터를 0.06초 멈춘다(히트스톱) — 이펙트는 계속 돈다. 자리는 안 움직인다 (2026-10-21). 평타는 짧게(0.035초, 0.4초에 한 번) */
  const hitStop = (ms = 60, gap = 220) => {
    const el = fieldRef.current;
    const pn = performance.now();
    // 큰 타격과 평타는 따로 센다 — 같은 시각을 쓰면 근접 평타의 짧은 멈춤 뒤 0.22초 안의 치명 · 스킬 · 특수기 멈춤이 빠졌다. 평타는 큰 멈춤 직후엔 쉰다
    const big = ms >= 50;
    const at = hitStopAtRef.current;
    if (!el || (big ? pn - at.big < gap : pn - at.small < gap || pn - at.big < 220)) return;   // 저사양에서도 — data 속성 하나라 비용이 거의 없다
    if (big) at.big = pn; else at.small = pn;
    // data 속성으로 — 같은 순간 setImpact 가 전장 className 을 통째로 다시 써서 classList 로 붙인 클래스는 바로 지워졌다
    el.dataset.hitstop = "1";
    const until = Math.max(Number(el.dataset.hitstopUntil ?? 0), pn + ms);   // 짧은 멈춤이 끝나며 진행 중인 큰 멈춤을 자르지 않게
    el.dataset.hitstopUntil = String(until);
    window.setTimeout(() => { if (performance.now() >= until - 2 && Number(el.dataset.hitstopUntil) === until) delete el.dataset.hitstop; }, until - pn);
  };
  /**
   * 원거리 · 힐러 동료의 탄 — 동료 손에서 몬스터까지 날아가는 속성 탄(public/titans/fx/proj-<속성>.webp, fx2.py).
   * 공격 칸의 놓는 순간(≈0.2초)에 떠나 거리 비례로 날아가고, 돌려준 ms 뒤에 피해 · 타격 그림이 난다. 못 재면 0 (2026-10-21)
   */
  const spawnAllyProj = (id: TitanHeroId, el: string, big: boolean): number => {
    const field = fieldRef.current;
    const fr = field?.getBoundingClientRect();
    const a = field?.querySelector(`.titans-allies .ally-${id} .ally-body`)?.getBoundingClientRect();
    const m = field?.querySelector(".titans-monster .titan-monster-art")?.getBoundingClientRect();
    if (!fr || !a || !m || fr.width === 0 || a.width === 0 || m.width === 0) return 0;
    const x = a.left + a.width * 0.78 - fr.left, y = a.top + a.height * 0.42 - fr.top;
    const tx = m.left + m.width * 0.4 - fr.left, ty = m.top + m.height * (0.42 + Math.random() * 0.16) - fr.top;
    if (tx <= x) return 0;
    const fly = Math.round(Math.min(360, Math.max(150, Math.hypot(tx - x, ty - y) / 1.1)));
    const release = 200;
    const sid = ++shotIdRef.current;
    const dx = tx - x, dy = ty - y;
    const shot: SkillShot = { id: sid, kind: "proj", element: el, x, y, dx, dy, ang: (Math.atan2(dy, dx) * 180) / Math.PI, len: Math.hypot(dx, dy), big, fly, rarity: ALLY_RARITY[id] };
    window.setTimeout(() => {
      const pn = performance.now();
      if (pn - sfxAtRef.current.shoot > 110) { sfxAtRef.current.shoot = pn; sfxHuntShoot(el); }
      setShots((prev) => [...prev.slice(lowFxRef.current ? -4 : -10), shot]);
      window.setTimeout(() => setShots((prev) => prev.filter((s) => s.id !== sid)), fly + 40);
    }, release);
    return release + fly;
  };

  /**
   * 주인공의 활 화살 · 지팡이 마법탄 (2026-10-28) — 주인공 무기 손에서 몬스터까지 날아간다(동료 탄과 같은 길 · hunt-motion.css el-arrow / el-arcane).
   * 돌려준 ms 뒤에 맞는 그림(번쩍임 · 불꽃). 피해 숫자 · 체력은 바로(fxDelayMs) — 처치 속도 · 숫자 합산이 그대로다. 못 재면 0
   */
  const spawnHeroProj = (kind: "bow" | "staff"): number => {
    if (topViewRef.current) return 0;   // 위에서 보기는 캔버스가 탄을 그리고 꽂히는 때(heroAttack)를 준다 — DOM 탄(.skill-shot)은 숨겨져 있다
    const field = fieldRef.current;
    const fr = field?.getBoundingClientRect();
    const h = field?.querySelector(".titans-hero")?.getBoundingClientRect();
    const m = field?.querySelector(".titans-monster .titan-monster-art")?.getBoundingClientRect();
    if (!fr || !h || !m || fr.width === 0 || h.width === 0 || m.width === 0) return 0;
    const x = h.left + h.width * 0.86 - fr.left, y = h.top + h.height * 0.6 - fr.top;
    const tx = m.left + m.width * 0.42 - fr.left, ty = m.top + m.height * (0.4 + Math.random() * 0.16) - fr.top;
    if (tx <= x) return 0;
    const fly = Math.round(Math.min(320, Math.max(140, Math.hypot(tx - x, ty - y) / (kind === "bow" ? 1.4 : 1.0))));
    const release = kind === "bow" ? 150 : 200;   // 활은 시위를 놓는 칸, 지팡이는 내뻗는 칸
    const sid = ++shotIdRef.current;
    const dx = tx - x, dy = ty - y;
    const shot: SkillShot = { id: sid, kind: "proj", element: kind === "bow" ? "arrow" : "arcane", x, y, dx, dy, ang: (Math.atan2(dy, dx) * 180) / Math.PI, len: Math.hypot(dx, dy), big: false, fly };
    window.setTimeout(() => {
      setShots((prev) => [...prev.slice(lowFxRef.current ? -4 : -10), shot]);
      window.setTimeout(() => setShots((prev) => prev.filter((q) => q.id !== sid)), fly + 40);
    }, release);
    return release + fly;
  };
  /** 주인공 한 방의 그림 — 검: 붙어서 베기 · 창: 앞으로 찌르기 · 활: 화살 · 지팡이: 마법탄. 돌려준 ms 뒤에 맞는 그림 */
  const heroAttackFx = (jitter = 0): number => {
    const k = weaponKindRef.current;
    { const pn = performance.now(); if (pn - weaponSfxAtRef.current > 120) { weaponSfxAtRef.current = pn; sfxWeapon(k); } }   // 무기마다 다른 한 방 소리(2026-10-28)
    if (k === "bow" || k === "staff") {
      const ms = spawnHeroProj(k);
      if (ms > 0) {
        window.setTimeout(() => pushFxAt(k === "bow" ? "hit" : "burst", "monster", 0.42, 0.48, 70, 45, k === "bow" ? 40 : 275, 0.06, k === "bow" ? undefined : "light"), ms);
        return ms;
      }
    }
    if (k === "spear") { pushFxAt("thrust", "hero", 0.8, 0.84, 34, 52, undefined, jitter); return 0; }   // 손(상자 가로 80% · 세로 84% — 상자 위 58% 는 빈칸)에서 몬스터 쪽으로
    // 검: 몬스터에 붙어 몸 높이(상자 세로 78%)에서 크게 벤다(el-hero) — 예전 0.5 는 상자 위 빈칸이라 머리 위 허공을 벴다
    pushFxAt("slash", "hero", 0.98, 0.78, 28 + Math.random() * 8, 50 + Math.random() * 8, undefined, jitter, "hero");
    return 0;
  };

  /** 숫자가 사냥터 밖으로 안 나가게 반폭만큼 안쪽으로 (2026-11-09, 사용자 목록 R4) — 이펙트(pushFxAt)와 같은 방식. 반폭은 글자 폭 대략(px) */
  const clampFloatX = (x: number, halfPx: number) => {
    const fw = fieldRef.current?.getBoundingClientRect().width ?? 0;
    const half = fw > 0 ? (halfPx / fw) * 100 : 0;
    return Math.max(half, Math.min(100 - half, x));
  };
  const pushFloat = (
    dmg: number,
    crit: boolean,
    clientX?: number,
    clientY?: number,
    source: FloatSource = "hero",
    hue?: number,
    label?: string,
    skill?: TitanSkillId,
    delayMs = 0,
    merge = false,
  ) => {
    // 평타 연타는 숫자 하나에 더한다 — 0.6초 안에 다시 맞으면 같은 숫자가 커지며 제자리에서 다시 튀고, 멈추면 올라가 사라진다
    if (merge) {
      const pn = performance.now();
      const cur = sumFloatRef.current;
      if (cur && pn - cur.at < 600) {
        cur.total += dmg; cur.at = pn; cur.bump += 1;
        window.clearTimeout(cur.timer);
        const { id, total, bump, x, y } = cur;
        setFloats((prev) => (prev.some((f) => f.id === id)
          ? prev.map((f) => (f.id === id ? { ...f, text: formatGold(total), bump } : f))
          : [...prev, { id, x, y, text: formatGold(total), crit: false, source, sum: true, bump }]));
        cur.timer = window.setTimeout(() => {
          setFloats((prev) => prev.filter((f) => f.id !== id));
          if (sumFloatRef.current?.id === id) sumFloatRef.current = null;
        }, 780);
        return;
      }
      const spot = fxSpot("monster", 0.5, 0.14, 62 + Math.random() * 10, 34 + Math.random() * 10, 0.08);
      const id = ++floatId.current;
      const timer = window.setTimeout(() => {
        setFloats((prev) => prev.filter((f) => f.id !== id));
        if (sumFloatRef.current?.id === id) sumFloatRef.current = null;
      }, 780);
      const sx = clampFloatX(spot.x, 46);   // 합산 숫자는 커진다
      sumFloatRef.current = { id, total: dmg, at: pn, bump: 0, timer, x: sx, y: spot.y };
      setFloats((prev) => [...prev.slice(lowFxRef.current ? -3 : -5), { id, x: sx, y: spot.y, text: formatGold(dmg), crit: false, source, sum: true, bump: 0 }]);
      return;
    }
    const rect = fieldRef.current?.getBoundingClientRect();
    // 좌표가 없으면 몬스터 머리 위(지금 상자에서) — 예전 고정 58~74% · 30~46% 는 깊이가 바뀐 몬스터와 떨어져 떴다 (2026-10-20)
    // 치명타는 몬스터 머리 위로 — 손가락 · 명중 자리(몬스터 몸 38%)에 두면 큰 글자 · 이름이 아래 몬스터 이름표와 겹쳤다 (2026-10-21)
    const spot = clientX && clientY && rect && !crit ? null : fxSpot("monster", 0.5, crit ? -0.06 : 0.12, 58 + Math.random() * 16, crit ? 24 : 30 + Math.random() * 16, crit ? 0.06 : 0.18);
    const x = clampFloatX(spot ? spot.x : ((clientX! - rect!.left) / rect!.width) * 100, label ? 62 : crit ? 48 : 34);
    const y = spot ? spot.y : ((clientY! - rect!.top) / rect!.height) * 100;
    const id = ++floatId.current;
    // 저사양 모드는 동시 숫자를 절반으로 — 숫자 폭주가 프레임을 먹는다
    const show = () => {
      setFloats((prev) => [...prev.slice(lowFxRef.current ? -3 : -5), { id, x, y, text: formatGold(dmg), crit, source, hue, label, skill }]);
      window.setTimeout(() => {
        setFloats((prev) => prev.filter((f) => f.id !== id));
      }, label ? 900 : 700);
    };
    if (delayMs > 0) window.setTimeout(show, delayMs); else show();
  };

  const playAttackAnim = (immediate = false) => {
    attackUntil.current = performance.now() + ATTACK_CLIP_MS;
    animModeRef.current = "attack";
    animResetRef.current = true;
    setAnimMode("attack");
    setFrameIdx(0);
    return topdownRef.current?.heroAttack(immediate ? 0.095 : undefined, immediate);
  };

  const applyDamageRef = useRef<((raw: number, crit: boolean, opts?: { source?: FloatSource; label?: string; skill?: TitanSkillId; chain?: boolean }) => void) | null>(null);
  const applyDamage = useCallback(
    (
      raw: number,
      crit: boolean,
      opts?: { clientX?: number; clientY?: number; fromAlly?: TitanHeroId | "tap"; source?: FloatSource; hue?: number; label?: string; skill?: TitanSkillId; delayMs?: number; chain?: boolean; /** 맞는 그림만 늦춘다(화살 · 마법탄이 꽂히는 순간) — 숫자 · 체력은 바로 */ fxDelayMs?: number },
    ) => {
      if (raw <= 0 || battlePhaseRef.current !== "combat") return;
      // 보스 약점 (2026-10-08): 약점 속성 스킬·같은 속성 동료는 ×1.6(+사냥 강화) · 오리온 성창은 보스 전체 ×1.15 · [약점 사냥]은 명중마다 +1초
      let mul = 1;
      let label = opts?.label;
      if (bossRef.current) {
        const pn = performance.now();
        const wk = bossWeakRef.current;
        const hm = saveRef.current.huntMods;
        const af = allyFeatureEffects(characterRef.current.partyIds);
        const skillEl = opts?.skill ? SKILLS.find((s) => s.id === opts.skill)?.element ?? "" : "";
        const weakHit = (opts?.skill && skillHitsWeak(wk, skillEl, pn)) || (opts?.fromAlly && opts.fromAlly !== "tap" && allyHitsWeak(wk, opts.fromAlly, pn));
        // DEV 측정 모드 — 대장 약점(무작위 속성 ×1.6)을 끈다. 무기마다 굴림 순서가 달라 약점이 다르게 걸렸다
        if (weakHit && !(import.meta.env.DEV && (window as unknown as { __huntProbe?: { noWeak?: boolean } }).__huntProbe?.noWeak)) {
          mul *= WEAK_MUL + hm.weakBonus;
          label = "약점!";
          if (hm.weakHunt && opts?.skill) { bossLeftRef.current += 1; setBossLeft(bossLeftRef.current); }
        }
        mul *= af.bossMul * permRef.current.bossMul * mealMul() * WEAPON_EFFECTS[weaponKindRef.current].bossMul * gearSetEffects(characterRef.current.equippedGear, weaponKindRef.current, characterRef.current.gearSetLevels, characterRef.current.gearTiers).bossMul * limitedGearBossMul(characterRef.current.equippedGear?.gloves, characterRef.current.partyIds);   // × 결정 트리 대장 사냥꾼 · 유물 (2026-10-26) · 창 (2026-10-27) · 한정 전용 장갑(그 동료 출전 중, 2026-11-16) · 게르 식사 버프(2027-01-02)
      }
      if (opts?.source !== "ally") mul *= WEAPON_EFFECTS[weaponKindRef.current].closeMul;   // 근접 피해(2026-12-31) — 검 · 창은 붙어야 치는 대신 평타 · 기술 · 스킬이 세다(펫 · 동료 몫은 빼고)
      if (opts?.skill) mul *= WEAPON_EFFECTS[weaponKindRef.current].skillDmgMul * gearSetEffects(characterRef.current.equippedGear, weaponKindRef.current, characterRef.current.gearSetLevels, characterRef.current.gearTiers).skillDmgMul;   // 지팡이 — 스킬 피해 (2026-10-27)
      // 수동 집중(위에서 보기 · 스틱으로 움직인 시간, 최대 FOCUS_MAX) — 지금 손으로 싸우는 피해에만. 전투력 · 방치 · 오프라인 계산은 이 길을 지나지 않는다
      if (topdownRef.current) mul *= topdownRef.current.focusMul();
      // 각성(위에서 보기, 2026-12-18) — 주인공 공격 · 스킬만(동료 · 펫 · 화상은 아님). 집중과 같은 규칙: 전투력 · 방치 · 오프라인 계산은 이 길을 지나지 않는다
      if (topdownRef.current && (opts?.source === "hero" || opts?.source === "tap" || (opts?.source === "skill" && opts?.skill))) mul *= topdownRef.current.awakenMul();
      // 맞힌 한 방은 적어도 1 — 1 보다 작은 피해(낮은 레벨 동료 · 배율 1 미만 대장)를 내림해 "-0 약점!" 이 떴다(2026-12-17 리뷰)
      let dealt = Math.max(1, Math.floor(raw * mul));
      // 일반 몬스터 한 방 상한(2027-01-01) — 환생이 쌓일수록 영구 배율(결정 트리 · 유물 · 세트)이 커져 한 방에 녹는다는 피드백.
      //   최소 3타를 보장하도록 묶는다. 보스 · 특수 대결은 별도 설계(2단계)라 그대로 둔다
      if (!bossRef.current && !specialRef.current) dealt = capNormalHit(dealt, monsterHp(saveRef.current.stage, false));
      if (bossRef.current && !specialRef.current) {
        const b = bossFightDmgRef.current;
        b.all += dealt;
        if (opts?.source === "hero" && opts?.fromAlly === "tap") { b.auto += dealt; b.autoN += 1; } else if (opts?.source === "hero") b.tech += dealt;
      }
      if (import.meta.env.DEV) {
        // 탭 · 자동(주인공 자동 공격) · 기술(무기 기술) · 동료 · 스킬(스킬 · 화상 · 번개)
        const k = opts?.fromAlly && opts.fromAlly !== "tap" ? "ally" : opts?.source === "hero" ? (opts?.fromAlly === "tap" ? "auto" : "tech") : opts?.source === "skill" ? "skill" : "tap";
        const kk = bossRef.current ? `${k}@boss` : k;   // 대장에게 준 피해는 따로 — 대장 실패 뒤 일반 몬스터 피해가 섞이지 않게
        devDmgRef.current[kk] = (devDmgRef.current[kk] ?? 0) + dealt;
        if (k === "auto") devDmgRef.current[`#${kk}`] = (devDmgRef.current[`#${kk}`] ?? 0) + 1;   // 평타 횟수 — 한 방 피해 · 빠르기를 따로 잰다(verify-awaken)
        devDmgRef.current[bossRef.current ? "boss" : "mob"] = (devDmgRef.current[bossRef.current ? "boss" : "mob"] ?? 0) + dealt;
        // 스킬은 이름별 피해 · 횟수도 — 무기 간 스킬 배율을 한 방 단위로 잰다(운석 쿨 38초 > 측정 창이라 합계는 위상에 흔들린다)
        if (k === "skill") { const sk = `${kk}:${opts?.label ?? "?"}`; devDmgRef.current[sk] = (devDmgRef.current[sk] ?? 0) + dealt; devDmgRef.current[`#${sk}`] = (devDmgRef.current[`#${sk}`] ?? 0) + 1; }
      }
      if (permRef.current.burnShare > 0 && opts?.label !== "화상") relicBurnPoolRef.current += raw * permRef.current.burnShare;
      // 타격 표현 (2026-10-21, 사용자: "흰 조준선을 공격한 동료의 속성 색 타격 그림으로 · 평타는 작은 불꽃만, 치명타 · 스킬 · 특수기는 크게") —
      // 때린 쪽 속성: 동료 = ALLY_ELEMENT, 스킬 = 스킬 원소, 화상 = 불, 주인공 · 탭 = 칼날
      const hitEl = opts?.skill
        ? (SKILLS.find((s) => s.id === opts.skill)?.element ?? "blade")
        : opts?.label === "화상"
          ? "fire"
          : opts?.fromAlly && opts.fromAlly !== "tap"
            ? ALLY_ELEMENT[opts.fromAlly]
            : "blade";
      const big = crit || (opts?.source === "ally" && !!opts?.label);
      const physical = !opts?.skill && opts?.label !== "화상" && (!opts?.fromAlly || opts.fromAlly === "tap" || ALLY_ROLE[opts.fromAlly] === "melee" || ALLY_ROLE[opts.fromAlly] === "tank");
      const heroAutoCrit = crit && opts?.fromAlly === "tap" && opts?.source === "hero" && !label;
      const critQuiet = heroAutoCrit && performance.now() - heroCritFloatAtRef.current < 1000;
      if (heroAutoCrit && !critQuiet) heroCritFloatAtRef.current = performance.now();
      const merge = (!big || critQuiet) && !label && !opts?.delayMs && (opts?.source === "ally" || opts?.source === "hero");   // 탭은 손가락 자리에 따로 (verify-checklist #2)
      // 화면 숫자는 실제 깎인 체력까지만 — 체력보다 큰 타격(처형기 등)이 그대로 뜨면 "9999" 같은 수가 보여 체력바와 안 맞았다
      const shownDmg = Math.min(dealt, Math.max(1, hpRef.current));
      pushFloat(shownDmg, crit, merge ? undefined : opts?.clientX, merge ? undefined : opts?.clientY, opts?.source ?? "hero", opts?.hue, label, opts?.skill, opts?.delayMs, merge);
      // [연쇄 번개]·녹스 치명 연계 — 치명 스킬 명중 뒤 한 번 더 (한 단계만, chain 표시로 재귀 차단)
      if (crit && opts?.source === "skill" && !opts?.chain) {
        const chain = (saveRef.current.huntMods.chainLightning ? 0.3 : 0) + allyFeatureEffects(characterRef.current.partyIds).critChain;
        if (chain > 0) window.setTimeout(() => applyDamageRef.current?.(raw * chain, false, { source: "skill", label: "연쇄", skill: opts?.skill, chain: true }), 140 + (opts?.delayMs ?? 0));
      }
      // 몬스터 번쩍임 · 찌그러짐 · 타격 그림 — 탄이 날아가는 스킬은 꽂히는 순간(delayMs)에
      const hitFx = () => {
        const pn = performance.now();
        // 평타 DOM 맞는 그림은 0.3초에 한 번(2026-12-21) — 공속 3배로 평타가 초당 4~5번이 되자 맞을 때마다 setImpact · setMonsterHit · pushFx 가
        //   전장을 두세 번씩 다시 그려(휴대폰 한 번 ~100ms) 메인 스레드를 채웠다. 위에서 보기의 타격 그림은 캔버스(topdownRef.hit)가 매번 그리고, 소리는 따로 70ms 문턱
        if (!big && pn - lastSmallFxRef.current < 300) { if (pn - sfxAtRef.current.hit > 70) { sfxAtRef.current.hit = pn; sfxHuntHit(hitEl); } return; }
        if (!big) lastSmallFxRef.current = pn;
        // 번쩍임은 한 번 짧게 — 동료 넷이 연타하면 0.15초 안 재타격은 번쩍임을 다시 켜지 않아 몬스터 제 색이 보인다
        if (big || pn - lastFlashRef.current > 150) {
          lastFlashRef.current = pn;
          setMonsterHit((n) => n + 1);
        }
        setImpact(big ? "critical" : "normal");
        // 피격 프레임은 짧게(90/130ms) — 파티 4명이 연타하면 흰 프레임이 거의 상시 노출되던 문제
        window.setTimeout(() => setImpact(null), big ? 130 : 90);
        if (big) sfxHuntBurst(hitEl);
        else if (pn - sfxAtRef.current.hit > 70) { sfxAtRef.current.hit = pn; sfxHuntHit(hitEl); }
        if (big) {
          // 탄으로 날아간 스킬은 명중 칸(.shot-impact)이 같은 폭발을 그린다 — 겹치지 않게
          if (!(opts?.skill && opts?.delayMs)) pushFxAt("burst", "monster", 0.45, 0.48, 72, 42, undefined, 0.06, hitEl);
          if (!lowFxRef.current) pushFxAt("debris", "monster", 0.42, 0.62, 72, 50, undefined, 0.06, hitEl);
          hitStop();
        } else {
          pushFxAt("spark", "monster", 0.42, 0.5, 72 + Math.random() * 10, 38 + Math.random() * 14, undefined, 0.12, hitEl);
          if (physical) hitStop(35, 400);
          if (physical && !lowFxRef.current && Math.random() < 0.45) pushFxAt("debris", "monster", 0.42, 0.62, 72, 50, undefined, 0.1, hitEl);
        }
      };
      const fxDelay = opts?.delayMs || opts?.fxDelayMs;
      topdownRef.current?.hit({ text: formatGold(shownDmg), amount: shownDmg, crit, big, skill: !!opts?.skill, el: hitEl, label, ally: opts?.source === "ally", skillId: opts?.skill, hero: opts?.source === "hero" || opts?.source === "tap" }, fxDelay);
      // 늦춘 맞는 그림은 쏠 때의 몬스터가 아직 있을 때만 — 날아가는 사이 다음 몬스터로 바뀌면 빈 자리에 번쩍였다(2026-10-28 verify-walk-y 이펙트 자리)
      const fxTarget = `${saveRef.current.stage}:${waveRef.current}:${bossRef.current ? 1 : 0}`;
      if (fxDelay) window.setTimeout(() => { if (`${saveRef.current.stage}:${waveRef.current}:${bossRef.current ? 1 : 0}` === fxTarget) hitFx(); }, fxDelay); else hitFx();

      const next = hpRef.current - dealt;
      if (next > 0) {
        hpRef.current = next;
        setHp(next);
        return;
      }

      const s = saveRef.current;
      const wasBoss = bossRef.current;
      // 차원 균열 판 — 처치를 세고, 열 번째 무리 뒤에도 대장 대신 첫 무리로 돌아간다(events/riftRoom)
      if (riftRunRef.current && !wasBoss && !specialRef.current) { setRiftRun({ ...riftRunRef.current, kills: riftRunRef.current.kills + 1 }); if (waveRef.current >= MOBS_PER_STAGE) waveRef.current = 0; }
      topdownRef.current?.defeatTarget();
      sfxMonsterDown(wasBoss);   // 쓰러짐 소리(2026-10-28)
      battlePhaseRef.current = "monster-death";
      setBattlePhase("monster-death");

      // 특수 대결 (2026-11-11, titans/specialFight.ts) — 스테이지 흐름 밖이다. 처치 수 · 도감 · 사다리 · 다음 층은 건드리지 않고 보상만 주고 싸우던 자리로 돌아간다
      const specialWon = specialRef.current;
      if (specialWon) {
        const urgentWon = specialWon.kind === "urgent" ? specialWon : null;
        const reward = urgentReward(s.stage);
        const face = urgentFace(s.stage);
        const gold = Math.floor(reward.gold * urgentGoldMul(characterRef.current, s, permRef.current.goldMul));
        // 이미 받은 보상이면 없이 돌아간다 — 의뢰는 같은 객체가 돌아오면, 승급은 이미 그 등급이면
        const paid = specialWon.kind === "urgent" ? completeUrgent(s.urgent, specialWon.urgent, specialWon.day) !== s.urgent
          : specialWon.kind === "promotion" ? characterRef.current.heroRank < specialWon.rank
          : characterRef.current.climb.floor === specialWon.floor && canClimbToday(characterRef.current.climb, dateKey());
        bossWeakRef.current = null;
        setBossWeak(null);
        setBossBreak(1);
        later(() => setBossBreak(2), 300);
        later(() => setBossBreak(3), 650);
        later(() => setBossBreak(0), 1450);
        if (paid && urgentWon) {
          setSave((prev) => ({ ...prev, gold: prev.gold + gold, urgent: completeUrgent(prev.urgent, urgentWon.urgent, urgentWon.day) }));
          void updateCharacterProgress(userHash, (cur) => ({ ...cur, enhancementMaterials: cur.enhancementMaterials + reward.stones, eventCoins: cur.eventCoins + reward.coins, urgentCleared: cur.urgentCleared + 1 })).then(setCharacter);
          later(() => showRewardPop("ladder", "긴급 의뢰 완료", `${face.name} 처치`, `골드 +${formatGold(gold)} · 강화석 +${reward.stones} · 이벤트 코인 +${reward.coins}`, bestiaryThumb(face.art)), 500);
        }
        if (paid && specialWon.kind === "promotion") {
          // 승급 — 등급 · 보석은 한 갱신에서(이미 그 등급이면 그대로)
          const def = heroRankDef(specialWon.rank);
          sfxSlotUnlock();
          void updateCharacterProgress(userHash, (cur) => (cur.heroRank >= specialWon.rank ? cur : { ...cur, heroRank: specialWon.rank, redGems: cur.redGems + def.gems }))
            .then((next) => { setCharacter(next); setRedGems(next.redGems); });
          later(() => showRewardPop("ladder", "승급 돌파", def.title, `주인공 공격 +${Math.round(def.atkBonus * 100)}% · 붉은 보석 +${def.gems}`, bestiaryThumb(guardianFace(specialWon.rank).art)), 500);
        }
        if (paid && specialWon.kind === "climb") {
          // 균열 계단 — 다음 단 · 오늘 수 · 강화석 · 보석 · 조각을 한 갱신에서(이미 오른 단이면 그대로)
          const floor = specialWon.floor, rw = climbReward(floor), day = dateKey();
          void updateCharacterProgress(userHash, (cur) => {
            const climb = afterClimb(cur.climb, floor, day);
            if (climb === cur.climb) return cur;
            const shards = { ...cur.allyShards };
            for (let i = 0; i < rw.shards; i += 1) { const t = randomOwnedAlly(saveRef.current.heroes, Math.random, cur.partyIds, cur.allyStars); shards[t] = (shards[t] ?? 0) + 1; }
            return { ...cur, climb, enhancementMaterials: cur.enhancementMaterials + rw.stones, redGems: cur.redGems + rw.gems, allyShards: shards };
          }).then((next) => { setCharacter(next); setRedGems(next.redGems); });
          later(() => showRewardPop("ladder", "균열 계단", `제 ${floor}단 돌파`, [`강화석 +${rw.stones}`, rw.gems ? `보석 +${rw.gems}` : "", ALLIES_ON && rw.shards ? `동료 조각 +${rw.shards}` : "", floor <= 15 ? "균열 정산 +2%" : ""].filter(Boolean).join(" · "), bestiaryThumb(climbFace(floor).art)), 500);
        }
        setSpecialBanner(specialWon.kind === "urgent" ? "현상범 처치!" : specialWon.kind === "promotion" ? "승급 성공!" : `제 ${specialWon.floor}단 돌파!`);
        pendingStageRef.current = s.stage;
        pendingSpawnRef.current = [s.stage, waveRef.current];
        later(() => {
          battlePhaseRef.current = "stage-clear";
          setBattlePhase("stage-clear");
        }, 360);
        later(() => {
          battlePhaseRef.current = "stage-exit";
          setBattlePhase("stage-exit");
        }, 820);
        later(() => {
          pendingSpawnRef.current = null;
          spawn(s.stage, waveRef.current, false);
          battlePhaseRef.current = "stage-enter";
          setBattlePhase("stage-enter");
        }, 1500);
        later(() => {
          battlePhaseRef.current = "combat";
          setBattlePhase("combat");
          pendingStageRef.current = null;
        }, 1980);
        return;
      }

      // 몬스터 도감 (LIVEOPS §2.3) — 종별 카운트는 배치로 모아 보스 클리어 때 플러시.
      // 킬마다 storage 쓰기를 하면 저장 부하가 크다.
      const killedKind = monsterKind(s.stage, wasBoss, chestRef.current, waveRef.current);
      discover("monster", killedKind);
      // 이벤트 코인 (2026-10-22 아처 키우기 8번) — 가끔 떨어진다. 드물어서 떨어질 때만 저장
      const coins = rollCoinDrop(Math.random(), Math.random(), wasBoss);
      if (coins > 0) {
        pushFxAt("coin", "monster", 0.5, 0.35, 62, 34, undefined, 0.04, `c${coins}`);
        void updateCharacterProgress(userHash, (cur) => ({ ...cur, eventCoins: cur.eventCoins + coins })).then(setCharacter);
      }
      killCountsRef.current[killedKind] = (killCountsRef.current[killedKind] ?? 0) + 1;
      if (wasBoss) {
        bossFailStreakRef.current = 0;
        autoBossFailRef.current = null;
        setWallInfo(null);
        bossWeakRef.current = null;
        setBossWeak(null);
      }

      // 도감 마일스톤 보너스: 10/100/1,000 처치 → +2/4/8%
      const codexKills =
        (characterRef.current.monsterKills[killedKind] ?? 0) + (killCountsRef.current[killedKind] ?? 0);
      const codexMult = codexKills >= 1000 ? 1.08 : codexKills >= 100 ? 1.04 : codexKills >= 10 ? 1.02 : 1;

      // 오늘의 첫 보스 클리어 2배 (LIVEOPS §2.4)
      const today = new Date().toLocaleDateString("sv-SE");
      const firstClearToday = wasBoss && characterRef.current.firstClearDates.hunt !== today;

      // 아기 슬라임 펫(§1) — 사냥 골드 가산
      const petGold = (1 + activePetEffect(characterRef.current.pets, characterRef.current.activePet, "gold", characterRef.current.petStages)) * (1 + activeMountGold(characterRef.current.mounts, characterRef.current.activeMount));   // 탈것도 같이 곱한다 (2026-11-03)
      const warmupMult = characterRef.current.warmupUntil > Date.now() ? 2 : 1;
      const hardRewardMul = difficultyRef.current === "hard" ? 2.4 : 1;
      const vipGoldMul = 1 + vipStatus(vipRef.current).goldBonusPct / 100;
      const goldGain = Math.floor(
        (killGold(s.stage, wasBoss, chestRef.current) + (wasBoss ? stageClearBonus(s.stage) : 0)) *
          hardRewardMul *
          vipGoldMul *
          codexMult *
          petGold *
          warmupMult *
          gearEffects(gearMasteryOf(saveRef.current.equipmentTraining), characterRef.current.gearEnhance).goldMul *   // 갑옷 (equipment/parts)
          ladderEffects(characterRef.current.bossLadder).goldMul *   // 대장 사다리 (2026-10-22)
          permRef.current.goldMul *   // 결정 트리 처치 골드 · 황금 유물 (2026-10-26)
          runeFxRef.current.goldMul *   // 황금 룬 (2026-11-17)
          khanFxRef.current.goldMul *   // 칸의 성장 · 특성 · 천사 각성 골드 배율
          (1 + passiveTotals(saveRef.current.skillInventory.learned, saveRef.current.skillInventory.equipped, saveRef.current.skillInventory.levels, characterRef.current.ownedCharacters).goldGain) *   // 캐릭터 패시브(비취 매 궁수 · 2026-12-18)
          (wasBoss ? 1 + characterPassiveTotals(characterRef.current.ownedCharacters).bossGold : 1) *   // 견습 창병 패시브(대장 처치 골드, 2026-12-28)
          (firstClearToday ? 2 : 1),
      );
      // 돈 들어오는 연출 (2026-12-09, ui/coinFly.ts) — 몬스터 발밑에 동전이 흩어졌다가 지갑 금화로 들어간다. 저사양이면 반만
      {
        // 위에서 보기는 옛 배우(.titans-monster)가 자리만 지킨 채 숨어 있다 — 동전은 캔버스에서 쓰러지는 몬스터 자리(대상 앵커)에서 튄다(2026-12-15 리포트 10번)
        const art = (fieldRef.current?.querySelector(".td-target-anchor") ?? fieldRef.current?.querySelector(".titans-monster .titan-monster-art"))?.getBoundingClientRect();
        const wallet = document.querySelector(".titans-wallet .titans-gold > :first-child");
        if (art && goldGain > 0) {
          const n = wasBoss ? 12 : 4;
          coinBurst(art, { count: lowFxRef.current ? Math.ceil(n / 2) : n, big: wasBoss, target: wallet, onArrive: (i) => { coinPulse(wallet); sfxCoinIn(i); } });
        }
      }
      if (firstClearToday) {   // 보상 2배는 그대로, 알림 토스트는 뺐다(2026-12-18, 사용자: "콘텐츠 진행시에 불필요하게 ui 팝업이 많이떠서 플레이에 지장")
        void updateCharacterProgress(userHash, (current) => ({
          ...current,
          firstClearDates: { ...current.firstClearDates, hunt: today },
        })).then(setCharacter);
      }
      if (wasBoss) {
        // 주간 도전(보스 처치) 카운트
        void updateEventSave(userHash, (e) => ({ ...e, weeklyBossKills: e.weeklyBossKills + 1 })).then(setEvents);
        // 3단계 처치 연출 — 경직(0.3s) → 균열(0.35s) → 붕괴+골드 분출. 다음 스폰(1.5s) 직전에 정리
        setBossBreak(1);
        later(() => setBossBreak(2), 300);
        later(() => setBossBreak(3), 650);
        later(() => setBossBreak(0), 1450);
        // 도감 카운트 플러시 (보스 주기 = 자연스러운 배치 경계)
        const pending = killCountsRef.current;
        killCountsRef.current = {};
        void updateCharacterProgress(userHash, (current) => {
          const merged = { ...current.monsterKills };
          (Object.keys(pending) as TitanMonsterKind[]).forEach((k) => {
            merged[k] = (merged[k] ?? 0) + (pending[k] ?? 0);
          });
          // 펫 부화 (§1) — 도감 최종 마일스톤(1,000처치) 도달 시 아기 버전이 태어난다.
          // 플러시 경계에서만 판정하므로 킬마다 검사하는 비용이 없다.
          const hatched = pendingHatches(merged, current.pets);
          if (hatched.length === 0) return { ...current, monsterKills: merged };
          const pets = { ...current.pets };
          hatched.forEach((id) => {
            pets[id] = 1;
          });
          return {
            ...current,
            monsterKills: merged,
            pets,
            activePet: current.activePet || hatched[0],
          };
        }).then((next) => {
          const born = Object.keys(next.pets).filter(
            (id) => (next.pets[id as TitanMonsterKind] ?? 0) > 0 && (characterRef.current.pets[id as TitanMonsterKind] ?? 0) <= 0,
          ) as TitanMonsterKind[];
          setCharacter(next);
          if (born.length > 0) {
            flash(`${PET_DEFS[born[0]].name} 부화! 마이페이지에서 확인하세요`);
            // 필드 펫 자리(좌측)에서 황금 버스트 — 부화가 눈에 보이게
            pushFxAt("crit", "pet", 0.5, 0.5, 15, 50, 45);
            pushFxAt("warcry", "pet", 0.5, 0.5, 15, 50, 45);
          }
        });
      }

      // 지역 개척 게이트 — 미개척 지역으로는 넘어갈 수 없다. 성문 방어으로만 열린다.
      // 스테이지 증가보다 **먼저** 판정해야 한다. 나중에 보면 이미 상한을 넘긴 뒤라
      // 헤더는 다음 스테이지를 가리키는데 몬스터는 이전 스테이지가 나온다.
      // 테스트 모드(qaUnlock)에서는 지역 문을 연다 (2026-10-26 사용자: "보스 잡아도 다음 스테이지로 안 넘어간다" — QA 배포는 테스트 모드가 기본이라
      // 지역 끝 대장을 잡아도 성문 방어 개척 전에는 같은 스테이지에 머물렀다). 테스트 모드를 끄면 예전처럼 성문 방어로 연다
      const gateBlocked =
        wasBoss && !qaUnlockOpen() && s.stage >= stageCeilingFor(characterRef.current.pioneeredArea);
      // 손으로 깨는 새 층(2026-12-30) — 자동 사냥은 깬 층 끝에서 같은 층을 되풀이한다(파밍). 도전을 깨면 기록만 올리고 그 층에서 자동 사냥을 이어 간다
      const inChallenge = challengeRef.current !== null;
      const farmHold = wasBoss && !gateBlocked && !inChallenge && topViewRef.current && !autoMayAdvance(s.stage, reachedStage(s.bestStage, characterRef.current.titanBestStage));
      const advancing = wasBoss && !gateBlocked && !farmHold;
      const challengeClear = advancing && inChallenge;
      const moving = advancing && !challengeClear;
      const nextStage = moving ? s.stage + 1 : s.stage;

      // 캐릭터 레벨(2026-12-21, titans/characterLevel) — 장착한 캐릭터가 경험치를 받는다. 10 이 모이거나 대장을 잡으면 저장하고, 레벨이 오르면 한 줄 알린다
      {
        const cid = characterRef.current.activeCharacter || "default", pend = charExpPendingRef.current;
        pend[cid] = (pend[cid] ?? 0) + (wasBoss ? CHAR_EXP_BOSS : CHAR_EXP_KILL);
        // 저장은 대장 · 레벨 오름 · 10초에 한 번만. 10 처치마다 저장하면 저장 줄이 밀려 장비 장착 같은 다른 저장이 5~13초 늦었다(2026-12-21 verify-gear-sets)
        const before = charLevelOf(characterRef.current, cid).level;
        const levelUp = charLevelInfo((characterRef.current.characterExp?.[cid] ?? 0) + (pend[cid] ?? 0)).level > before;
        const nowMs = performance.now();
        if (wasBoss || levelUp || (Object.values(pend).reduce((t, v) => t + v, 0) >= 10 && nowMs - charExpSavedAtRef.current >= 10_000)) {
          charExpPendingRef.current = {};
          charExpSavedAtRef.current = nowMs;
          void updateCharacterProgress(userHash, (cur) => {
            const ce = { ...cur.characterExp };
            for (const [k, v] of Object.entries(pend)) ce[k] = (ce[k] ?? 0) + v;
            return { ...cur, characterExp: ce };
          }).then((next) => {
            setCharacter(next);
            const after = charLevelOf(next, cid).level;
            if (after > before) flash(`${CHARACTER_LABEL[cid as CharacterSkinId] ?? "모험가"} Lv.${after}! 공격 +${Math.round((charAtkMulAt(after) - 1) * 100)}% · 체력 +${Math.round((after - 1) * CLASS_GROWTH[characterWeapon(cid) ?? weaponKindRef.current].hpPerLevel * 100)}%`, 2000);
          });
        }
      }
      stageGoldRef.current += goldGain;
      setSave((prev) => ({
        ...prev,
        gold: prev.gold + goldGain,
        // 긴급 의뢰 — 오늘 대장 세 번째에 현상범이 붙는다 (titans/urgent.ts)
        urgent: wasBoss && Math.max(prev.bestStage, characterRef.current.titanBestStage) >= URGENT_OPEN_STAGE ? countUrgentBoss(prev.urgent, Date.now(), today) : prev.urgent,
        skillInventory: wasBoss ? { ...prev.skillInventory, skillCores: prev.skillInventory.skillCores + 1 } : prev.skillInventory,
        // 사냥 강화 (2026-10-08): 보스마다 선택권 +1(최대 3) · 새 지역으로 넘어가면 지역 효과는 비운다 (지역 = 런)
        huntPicks: 0,   // 사냥 강화 3택 제거 (2026-10-21)
        huntMods: moving && huntingArea(prev.stage + 1).id !== huntingArea(prev.stage).id ? { ...prev.huntMods, tapMul: 1, allyMul: 1, bossTimeBonus: 0, cooldownMul: 1, burnMul: 1, freezeMul: 1, critDmgMul: 1, weakWindowMs: 0, weakBonus: 0, weakHunt: false, thermalShock: false, chainLightning: false, picked: [] } : prev.huntMods,
        totalKills: prev.totalKills + 1,
        bestStage: advancing ? Math.max(prev.bestStage, prev.stage + 1) : prev.bestStage,
        stage: moving ? prev.stage + 1 : prev.stage,
        // 지역 문에 막힌 대장도 잡은 것으로 기억한다 — 나담으로 길이 열리면 같은 대장을 또 잡지 않고 다음 층에서 이어 간다(2026-12-31 라이브 재테스트: "STAGE 5 보스 → 1/10")
        gateCleared: gateBlocked ? prev.stage : prev.gateCleared,
      }));

      if (wasBoss) {
        setBossReady(false);
        const clearedStage = s.stage;
        // 신기록 (릴스 rebirth-speed) — 환생한 뒤 예전 최고 층을 처음 넘는 순간. 첫 판은 층마다 신기록이라 알리지 않는다
        if (advancing && s.stage >= s.bestStage && characterRef.current.rebirthCount > 0 && recordShownRef.current !== characterRef.current.rebirthCount) {
          recordShownRef.current = characterRef.current.rebirthCount;
          later(() => showHuntStamp("신기록!", `최고 ${s.stage + 1}층 돌파`, "record"), 260);
        }
        // 대장 사다리 (2026-10-22 아처 키우기 3번) — 처음 깬 대장 높이마다 영구 특성 한 칸
        // 깜짝 선물 (2026-10-22 아처 키우기 5번) — 환영 선물을 받은 새 계정이 처음 대장을 잡으면 +500 한 번
        if (characterRef.current.claimedRewards.includes("welcome-gift") && !characterRef.current.claimedRewards.includes("surprise-gift")) {
          void updateCharacterProgress(userHash, (cur) => (cur.claimedRewards.includes("surprise-gift") ? cur : { ...cur, redGems: cur.redGems + SURPRISE_GIFT_GEMS, claimedRewards: [...cur.claimedRewards, "surprise-gift"] }))
            .then((next) => { setCharacter(next); setRedGems(next.redGems); });
        }
        const climbed = climbLadder(characterRef.current.bossLadder, clearedStage);
        if (climbed.perk) {
          // 깜짝 선물 · 대장 사다리 · 유물 조각은 받기만 하고 카드는 띄우지 않는다(2026-12-18, 사용자: "콘텐츠 진행시에 불필요하게 ui 팝업이 많이떠서 플레이에 지장"). 사다리 단계는 마이페이지 · 유물 조각은 유물 탭에 남는다
          void updateCharacterProgress(userHash, (cur) => ({ ...cur, bossLadder: climbLadder(cur.bossLadder, clearedStage).ladder })).then(setCharacter);
        } else if (!farmHold && Math.random() < permRef.current.relicChance) {
          // 깬 층 파밍(2026-12-30 farmHold)에서 같은 대장을 되풀이해 잡을 때는 굴리지 않는다 — 예전엔 환생 뒤 다시 오를 때만 굴렀다
          // 유물 (2026-10-26, "오늘도 환생 2" 차용) — 이미 잡아 본 높이의 대장을 다시 잡으면 확률로 조각 1개. 환생해도 남는다
          const roll = Math.random();
          // 조각은 남은 조각으로 — 강화 재료(3개 = ★ 한 단계, 유물 탭에서 강화)
          const before = relicMerged(characterRef.current.relics, characterRef.current.relicSpare);
          const { got } = grantRelicShards(before, 1, () => roll);
          if (got.length) {
            void updateCharacterProgress(userHash, (cur) => ({ ...cur, relicSpare: addRelicSpare(cur.relicSpare, grantRelicShards(relicMerged(cur.relics, cur.relicSpare), 1, () => roll).got) })).then(setCharacter);
          }
        }
        // 비트를 끈 동안 SP 는 사냥터 최고 층을 새로 넘길 때 준다(idle.SP_PER_NEW_STAGE). 갱신 안에서 current 로 보면 안 된다 —
        // 진행도를 읽을 때 사냥터 저장의 bestStage 를 합치므로(storage.mergeLegacyProgress) 그 사이 저장된 새 층이 이미 들어와 있다. 그래서 처치 순간의 화면 값으로 본다
        const spGain = !BEAT_ON && advancing && clearedStage + 1 > characterRef.current.titanBestStage ? SP_PER_NEW_STAGE : 0;
        // 보스 처치 보상은 막혀도 그대로 준다 — 잡은 건 잡은 것이다.
        void grantCharacterReward(userHash, `titans:${clearedStage}:${Date.now()}`, {
          exp: Math.round((PROGRESSION_BALANCE.titans.bossExpBase + clearedStage * PROGRESSION_BALANCE.titans.bossExpPerStage) * (clearedStage <= PROGRESSION_BALANCE.titans.earlyExpUntil ? PROGRESSION_BALANCE.titans.earlyExpMul : 1)),
          lastContent: "titans",
        }).then(() =>
          updateCharacterProgress(userHash, (current) => ({
            ...current,
            // 막혔으면 최고 기록도 올리지 않는다 — 벽 앞에서 파밍한다고
            // titanBestStage가 상한 너머로 포화되면 프로필 표기가 어긋난다.
            titanBestStage: advancing
              ? Math.max(current.titanBestStage, clearedStage + 1)
              : current.titanBestStage,
            skillPoints: current.skillPoints + spGain,
            // 지역 퀘스트 "도전 층 손으로 깨기" — 도전으로 처음 깬 층만 센다(자동 사냥 · 파밍은 세지 않는다)
            handClears: current.handClears + (challengeClear ? 1 : 0),
            // 개척도(pioneeredArea)는 여기서 올리지 않는다 — 성문 방어만 지역을 연다.
            lastContent: "titans",
          })),
        ).then((next) => {
          // 스킬 칸(slotLevels)과 SP 는 화면 값을 읽는다 — 새 층이 바로 칸을 열고 SP 를 쓸 수 있게
          setCharacter(next);
          setSkillPoints(next.skillPoints);
        });
        if (gateBlocked) {
          if (inChallenge) setChallenge(null);
          sfxGateBlocked();
          // 잠긴 지역 창은 지역마다 이 기기에서 한 번만(2026-12-31 라이브 재테스트) — 예전엔 사냥터를 다시 열 때마다 대장을 잡으면 또 떴다. 그 뒤로는 위 가운데 나담 단추가 길을 알린다
          if (gateShownRef.current !== characterRef.current.pioneeredArea) {
            gateShownRef.current = characterRef.current.pioneeredArea;
            if (!hintSeen(`gate-area-${characterRef.current.pioneeredArea}`)) setGateNotice(true);
          }
          huntFlash(`나담 활쏘기에서 이기면 ${nextAreaName(characterRef.current.pioneeredArea) ?? "다음 지역"} 길이 열립니다`);
          later(() => {
            spawn(s.stage, 1, false);
            battlePhaseRef.current = "combat";
            setBattlePhase("combat");
          }, 700);
          return;
        }

        setRealClear(true);
        // 층 정산 한 줄 — 이 층에서 번 골드와 다음 열림(2026-12-28 기믹 피드백 2번: 클리어 뒤 코인만 흩어지고 얻은 양 · 다음 목표가 없었다)
        const sumKey = Date.now();
        setClearSum({ gold: stageGoldRef.current, key: sumKey });
        stageGoldRef.current = 0;
        window.setTimeout(() => setClearSum((c) => (c?.key === sumKey ? null : c)), 2500);
        // "STAGE n CLEAR! +골드" 토스트 · 첫 보스 뒤 방치 안내 토스트는 뺐다(2026-12-18, 사용자: "콘텐츠 진행시에 불필요하게 ui 팝업이 많이떠서 플레이에 지장") — 같은 순간 STAGE CLEAR 띠 · 골드 날아가기가 이미 알린다
        // 돌파 카드는 대장 퇴장 · 동전 연출이 끝나고 다음 판이 들어올 때(1.5초 뒤) 띄운다 — 바로 띄우면 쓰러지는 대장 이름표 · 동전이 카드 위에 겹쳤다
        if (challengeClear) setChallenge(null);
        pendingStageRef.current = nextStage;
        pendingSpawnRef.current = [nextStage, 1];
        later(() => {
          battlePhaseRef.current = "stage-clear";
          setBattlePhase("stage-clear");
        }, 360);
        later(() => {
          battlePhaseRef.current = "stage-exit";
          setBattlePhase("stage-exit");
        }, 820);
        later(() => {
          pendingSpawnRef.current = null;
          spawn(nextStage, 1, false);
          if (challengeClear) setChallengeCard({ kind: "clear", stage: s.stage, retry: false, key: Date.now() });
          battlePhaseRef.current = "stage-enter";
          setBattlePhase("stage-enter");
        }, 1500);
        later(() => {
          battlePhaseRef.current = "combat";
          setBattlePhase("combat");
          pendingStageRef.current = null;
        }, 1980);
        return;
      }

      if (chestRef.current) {
        setGoldenRush(null);
        showHuntStamp("골드 ×10!", `+${goldG(goldGain)}`, "gold");
        if (!lowFxRef.current) for (let k = 0; k < 6; k += 1) pushFxAt("coin", "monster", 0.5, 0.4, 70, 40, undefined, 0.45);
      }
      if (waveRef.current >= MOBS_PER_STAGE) {
        if (bossReady) {
          later(() => {
            spawn(s.stage, MOBS_PER_STAGE, false);
            battlePhaseRef.current = "combat";
            setBattlePhase("combat");
          }, 360);
          return;
        }
        setBossReady(true);
        pendingStageRef.current = s.stage;
        pendingSpawnRef.current = [s.stage, MOBS_PER_STAGE];
        // "일반 스테이지 완료 · 보스 도전 가능!" 토스트는 뺐다(2026-12-18, 사용자: "콘텐츠 진행시에 불필요하게 ui 팝업이 많이떠서 플레이에 지장") — 층마다 떴다. 보스 도전 단추가 대신 알린다
        later(() => {
          battlePhaseRef.current = "stage-clear";
          setBattlePhase("stage-clear");
        }, 300);
        later(() => {
          battlePhaseRef.current = "stage-exit";
          setBattlePhase("stage-exit");
        }, 680);
        later(() => {
          pendingSpawnRef.current = null;
          spawn(s.stage, MOBS_PER_STAGE, false);
          battlePhaseRef.current = "stage-enter";
          setBattlePhase("stage-enter");
        }, 1360);
        later(() => {
          battlePhaseRef.current = "combat";
          setBattlePhase("combat");
        }, 1840);
      } else {
        pendingSpawnRef.current = [s.stage, waveRef.current + 1];
        later(() => {
          pendingStageRef.current = s.stage;
          battlePhaseRef.current = "stage-clear";
          setBattlePhase("stage-clear");
        }, 220);
        later(() => {
          battlePhaseRef.current = "stage-exit";
          setBattlePhase("stage-exit");
        }, 540);
        later(() => {
          pendingSpawnRef.current = null;
          spawn(s.stage, waveRef.current + 1, false);
          battlePhaseRef.current = "stage-enter";
          setBattlePhase("stage-enter");
        }, 1_180);
        later(() => {
          pendingStageRef.current = null;
          battlePhaseRef.current = "combat";
          setBattlePhase("combat");
        }, 1_660);
      }
    },
    [bossReady, later, spawn, userHash],
  );

  useEffect(() => {
    applyDamageRef.current = applyDamage;
  }, [applyDamage]);

  /** 탭 기본 피해(버프 · 치명 전) — 타격과 장비창 능력치 칩이 같은 식을 쓴다 (2026-11-06) */
  const tapBaseNow = useCallback(() => {
    const inv = saveRef.current.skillInventory;
    const passive = passiveTotals(inv.learned, inv.equipped, inv.levels, characterRef.current.ownedCharacters);
    // 단단한 앞니(패시브) — 탭 기본 피해 상시 증가
    // × 대장 사다리 탭 피해 — 2026-10-22 아처 키우기 3번 (번개 강화는 2026-10-28 삭제)
    return WEAPON_EFFECTS[weaponKindRef.current].tapMul * gearSetEffects(characterRef.current.equippedGear, weaponKindRef.current, characterRef.current.gearSetLevels, characterRef.current.gearTiers).tapMul * tapDamage(saveRef.current.equipmentTraining.weaponMastery + forgeBonus) * (1 + passive.tapDmg) * ladderEffects(characterRef.current.bossLadder).tapMul * permRef.current.tapMul * mealMul() * heroRankAtkMul(characterRef.current.heroRank) * khanFxRef.current.atkMul * (bossRef.current ? khanFxRef.current.bossMul : 1) * charAtkMul(characterRef.current);   // × 결정 트리 공격력 · 칸 성장 · 천사 각성 · 장착 캐릭터 레벨(titans/characterLevel) · 게르 식사 버프(2027-01-02)
  }, [forgeBonus]);

  const computeTapHit = useCallback((forceCrit = false) => {
    const now = performance.now();
    const inv = saveRef.current.skillInventory;
    const passive = passiveTotals(inv.learned, inv.equipped, inv.levels, characterRef.current.ownedCharacters);
    const base = tapBaseNow();
    const b = buffsRef.current;
    // 동료를 뺀 동안(progression/contentCut) 고무는 주인공에게 건다(2026-12-31) — 동료 타격에만 곱하던 칸이라 바위 수호 · 번개 연계 · 전투 함성의 고무,
    //   고유 · 탈것 스킬의 고무, 고무 세기 · 지속 패시브가 아무 일도 하지 않았다. 분신과 곱하지 않고 더한다(분신 ×2 + 고무 ×1.8 = ×2.8) — 곱하면 두 칸을 같이 켠 구간이 ×3.6 으로 뛴다
    const clone = (now < b.cloneUntil ? b.cloneMult : 1) + (ALLIES_ON ? 0 : warMultAt(b, now) - 1);
    // 북채 집중(패시브) + 치명 버프
    const critChance = Math.min(0.95, 0.08 + WEAPON_EFFECTS[weaponKindRef.current].critAdd + passive.critChance + (now < b.critUntil ? b.critBonus : 0) + gearEffects(gearMasteryOf(saveRef.current.equipmentTraining), characterRef.current.gearEnhance).critChance + runeFxRef.current.tapCritAdd + khanFxRef.current.critChanceAdd);   // + 불꽃 룬 + 장갑 + 칸 스탯/특성
    // 사냥 강화 — 탭·스킬 배수와 치명 피해 배수 (지역 런 효과)
    const hm = saveRef.current.huntMods;
    // 캐릭터 패시브 갈래(2026-12-18, titans/characterKit) — 대장 · 승급전 피해, 남은 체력 30% 아래 처형 피해
    const hpMaxNow = specialRef.current ? specialHp(specialRef.current, saveRef.current.stage) : monsterHp(saveRef.current.stage, bossRef.current);
    //   2026-12-21 장수 둘: HP 70% 이상 적(선제 · 이순신) · 대장 아닌 일반 몬스터(도쿠가와)
    const kit = (bossRef.current || specialRef.current ? 1 + passive.bossDmg : 1 + passive.mobDmg) * (hpRef.current < hpMaxNow * 0.3 ? 1 + passive.execDmg : 1) * (hpRef.current >= hpMaxNow * 0.7 ? 1 + passive.openDmg : 1) * (isMountId(characterRef.current.activeMount) ? 1 + passive.rideDmg : 1) * (now < giantUntilRef.current ? GIANT_DMG : 1)
      * (hpRef.current >= hpMaxNow * 0.3 && hpRef.current < hpMaxNow * 0.7 ? 1 + passive.midDmg : 1) * (partyHpRef.current < 0.5 ? 1 + passive.rallyDmg : 1) * (now < b.cloneUntil ? 1 + passive.cloneDmg : 1)   // 2026-12-28 초원 목동 · 늑대털 척후 · 별점 술사 패시브
      * (now < b.hasteUntil ? 1 + passive.hasteDmg : 1) * (now < b.burnUntil ? 1 + passive.burnDmg : 1) * (now < b.freezeUntil ? 1 + passive.freezeDmg : 1) * (now < b.critUntil ? 1 + passive.critBuffDmg : 1) * (now < b.warcryUntil ? 1 + passive.warDmg : 1)
      * ((bossRef.current || specialRef.current) && hpRef.current < hpMaxNow * 0.3 ? 1 + passive.bossExecDmg : 1);   // 2026-12-30 대상 호위병 · 권율 · 척계광 · 황금 화살 칸비 · 제갈량 · 사나다 유키무라 패시브
    // DEV 측정 모드 (scripts/_probe-weapon-dps2.mjs) — 치명을 굴리지 않고 기댓값으로. 운석 같은 큰 한 방 몇 번의 치명이 측정을 ±15% 흔들었다
    if (import.meta.env.DEV && (window as unknown as { __huntProbe?: { expectCrit?: boolean } }).__huntProbe?.expectCrit) {
      return { dmg: base * hm.tapMul * clone * kit * (1 + Math.min(1, critChance) * (3.2 * hm.critDmgMul * khanFxRef.current.critDmgMul * (1 + passive.critDmg) - 1)), crit: false, base: base * hm.tapMul };
    }
    const crit = forceCrit || Math.random() < critChance;
    return { dmg: base * hm.tapMul * clone * kit * (crit ? 3.2 * hm.critDmgMul * khanFxRef.current.critDmgMul * (1 + passive.critDmg) : 1), crit, base: base * hm.tapMul };
  }, [tapBaseNow]);

  // 위에서 보기 몬스터 탭 = 그 몬스터를 노리고 한 방(2026-12-15, 사용자: 탭 피해 되살리기 — 12-11 "탭 누르면 공격하는 기능 삭제"를 뒤집음).
  // 빈 땅 탭 · 옆 보기는 여전히 공격하지 않는다. 손으로 싸운 이득이 자동보다 30~50% 넘지 않게 상한 셋(집중 · 질주가 이미 평균 ×1.2~1.28 이라 남은 몫만):
  // 한 방은 0.15초에 한 번(초당 ~6.7) · 크기는 주인공 한 방의 20%, 스킬 쿨 0.2초 단축은 1초에 한 번
  const tapGateRef = useRef({ hit: 0, cd: 0, direct: 0 });
  const tapMonster = () => {
    if (battlePhaseRef.current !== "combat" || !formationReadyRef.current) return;
    const gate = tapGateRef.current, tnow = performance.now();
    if (tnow - gate.hit < TAP_HIT_GAP_MS) return;
    gate.hit = tnow;
    const { dmg, crit } = computeTapHit();
    const impactMs = playAttackAnim();
    setSave((prev) => ({ ...prev, totalTaps: prev.totalTaps + 1 }));
    applyDamage(Math.max(1, dmg * TAP_DMG_MUL * (topdownRef.current?.comboMul() ?? 1)), crit, { fromAlly: "tap", source: "tap", fxDelayMs: impactMs });
    if (chestRef.current) setGoldenRush((r) => (r ? { hits: r.hits + 1 } : r));
    if (tnow - gate.cd >= TAP_CD_GAP_MS) {
      gate.cd = tnow;
      setCds((prev) => { const next = { ...prev }; for (const k of Object.keys(next) as TitanSkillId[]) next[k] = Math.max(0, next[k] - TAP_CD_CUT_SEC); return next; });
    }
  };
  /** 직접 공격 버튼 즉각 연계 공격(2026-12-31) — AUTO ON/OFF 무관하게 누를 때마다 대기 없이 바로 1→2→3연격 발동 */
  const directComboAttack = () => {
    const gate = tapGateRef.current, tnow = performance.now();
    if (tnow - gate.direct < 45) return;
    gate.direct = tnow;
    const impactMs = playAttackAnim(true);
    sfxWeapon(weaponKindRef.current);
    if (battlePhaseRef.current !== "combat" || !formationReadyRef.current) return;
    const { dmg, crit } = computeTapHit();
    setSave((prev) => ({ ...prev, totalTaps: prev.totalTaps + 1 }));
    applyDamage(Math.max(1, dmg * TAP_DMG_MUL * (topdownRef.current?.comboMul() ?? 1)), crit, { fromAlly: "tap", source: "tap", fxDelayMs: impactMs });
    if (chestRef.current) setGoldenRush((r) => (r ? { hits: r.hits + 1 } : r));
    if (tnow - gate.cd >= TAP_CD_GAP_MS) {
      gate.cd = tnow;
      setCds((prev) => { const next = { ...prev }; for (const k of Object.keys(next) as TitanSkillId[]) next[k] = Math.max(0, next[k] - TAP_CD_CUT_SEC); return next; });
    }
  };

  // Player/ally auto attacks + boss timer. Damage lands with each visible attack.
  // 사냥이 멈춘 벽시계 시각 — 그동안 워밍업 남은 시간 표시도 멈춘다(2026-12-21 라이브 재테스트: 장비 패널 뒤에서 워밍업 숫자가 계속 줄었다)
  const huntPausedWallRef = useRef(0);
  useEffect(() => {
    if (!ready) return;
    let last = performance.now(), pausedAt = 0;
    const id = window.setInterval(() => {
      const now = performance.now();
      // 전면 창(귀환 정산 · 진행법 · 출석 …)이나 패널이 떠 있으면 이 틱을 통째로 쉰다 — 자동 공격 · 스킬 · 보스 시간 · 쿨 · 퀘스트 골드 모두(titans/huntPause).
      // last 를 지금으로 당겨 창을 닫은 첫 틱에 밀린 시간이 한꺼번에 흐르지 않게 한다
      if (huntBlocked()) { if (!pausedAt) { pausedAt = now; huntPausedWallRef.current = Date.now(); } last = now; return; }
      huntPausedWallRef.current = 0;
      // 워밍업(골드 ×2 5분)은 벽시계라 창 뒤에서도 줄었다 — 멈춘 만큼 뒤로 민다(2026-12-18 리뷰)
      if (pausedAt) {
        const ms = now - pausedAt;
        pausedAt = 0;
        if (ms >= 1000 && characterRef.current.warmupUntil > Date.now() - ms) void updateCharacterProgress(userHash, (c) => (c.warmupUntil > Date.now() - ms ? { ...c, warmupUntil: c.warmupUntil + ms } : c)).then(setCharacter);
      }
      // 배속(QoL)은 공격·보스 타이머·쿨타임에 대칭 적용 — 보스 1초당 DPS가
      // 변하지 않아 벽 판정이 그대로다. 빨라지는 건 체감 진행 속도뿐이다.
      const dt = Math.min(0.25, (now - last) / 1000) * saveRef.current.battleSpeed;
      last = now;

      if (
        saveRef.current.autoSkill &&
        battlePhaseRef.current === "combat" &&
        formationReadyRef.current &&
        document.visibilityState !== "hidden"
      ) {
        // 순서: 연계(버프) → 시동기 → 마무리. 가시덤불 처형은 보스 30% 미만(또는 시간 촉박)까지 아낀다
        for (const id of AUTO_SKILL_ORDER) {
          const sk = SKILLS.find((s) => s.id === id)!;
          if (cdsRef.current[id] > 0) { delete chargeWaitRef.current[id]; continue; }
          if (pressRef.current?.id === id) continue;   // 손으로 모으거나 조준하는 중인 스킬은 자동이 가로채지 않는다
          if (topViewRef.current && ctlFor(id, weaponKindRef.current) === "charge" && performance.now() - lastTouchAtRef.current < 5000 && performance.now() - (chargeWaitRef.current[id] ??= performance.now()) < SPECIAL_WAIT * 1000) continue;   // 손이 있는 동안은 꾹 타이밍을 사람에게(실제 시간 — 틱 dt 는 0.25초에서 잘려 느린 기기에서 몇 배 길어졌다)
          if (!saveRef.current.skillInventory.learned.includes(id)) continue;
          if (saveRef.current.skillInventory.equipped[sk.slot] !== id) continue;
          if (!usableSkillSlots(saveRef.current.skillInventory.equipped, skillCapRef.current).includes(sk.slot)) continue;
          if (id === "voidFinish" && bossRef.current && hpRef.current >= (specialRef.current ? specialHp(specialRef.current, saveRef.current.stage) : monsterHp(saveRef.current.stage, true)) * 0.3 && bossLeftRef.current > 6) continue;
          // 검 · 창은 때리는 스킬을 대상 곁에서만 쓴다(2026-12-31 "근거리인데 원거리처럼 공격 스킬 써지는거 수정") — 멀면 건너뛰고 다가간 뒤에 쓴다
          if ((SKILL_EFFECTS[id].kind === "hit" || SKILL_EFFECTS[id].kind === "execute") && topdownRef.current && !topdownRef.current.canSkill()) continue;
          castSkillRef.current(id);
        }
      }
      // 캐릭터 고유 스킬 — 자동 스위치 · 스킬 칸과 무관. 쿨은 슬롯 스킬처럼 배속 dt 로 준다
      // 2026-12-28 고유 · 탈것 스킬은 단추로 눌러 쓴다(조작 보상). 스킬 AUTO 면 쿨마다 저절로, 수동이면 준비된 뒤 SPECIAL_WAIT 초 손을 기다렸다가 저절로
      const specialOk = battlePhaseRef.current === "combat" && formationReadyRef.current && !partyDownRef.current && document.visibilityState !== "hidden";
      const handsOn = performance.now() - lastTouchAtRef.current < 5000;   // 손을 뗀 지 5초가 넘으면 기다리지 않는다(방치 피해 유지)
      uniqueCdRef.current = Math.max(0, uniqueCdRef.current - dt);
      const closeOk = !topdownRef.current || topdownRef.current.canSkill();   // 검 · 창의 때리는 고유 · 탈것 스킬도 닿는 거리에서만 저절로 나간다
      if (uniqueCdRef.current <= 0 && specialOk && pressRef.current?.id !== "unique" && (closeOk || !characterKit(characterRef.current.activeCharacter || "default").skill.mult)) { uniqueWaitRef.current += dt; if (saveRef.current.autoSkill || !handsOn || uniqueWaitRef.current >= SPECIAL_WAIT) castUniqueRef.current(); }
      // 탈것 고유 스킬 — 탄 동안만. 고유 스킬과 같은 박에 겹치지 않게 1초 띄운다
      if (characterRef.current.activeMount) {
        mountCdRef.current = Math.max(0, mountCdRef.current - dt);
        // 고유 스킬과 같은 박에 겹치지 않게 1초 띄운다 — 고유 스킬이 손을 기다리는 동안(쿨 0)은 막지 않는다
        if (mountCdRef.current <= 0 && (uniqueCdRef.current > 1 || uniqueWaitRef.current > 0) && specialOk && closeOk && pressRef.current?.id !== "mount") { mountWaitRef.current += dt; if (saveRef.current.autoSkill || !handsOn || mountWaitRef.current >= SPECIAL_WAIT) castMountRef.current(); }
      }

      const buff = buffsRef.current;
      const inv = saveRef.current.skillInventory;
      const passive = passiveTotals(inv.learned, inv.equipped, inv.levels, characterRef.current.ownedCharacters);
      // 동료 배율 = 고무 버프(댐 방벽 북소리·번개 합주·별빛 피날레) × 숲의 공명(패시브)
      const war = warMultAt(buff, now) * (1 + passive.allyDmg);
      if (document.visibilityState !== "hidden") {
        // 도토리 합성은 뺐다 (2026-10-26 사용자: "도토리 콘텐츠는 삭제 · 오늘도 환생 자동 돈 버는 시스템으로") — 저장의 acorns 는 옛 저장 호환으로만 남는다
        // 퀘스트 — 배속과 무관하게 실제 시간으로 돈다
        questAccRef.current += dt / Math.max(1, saveRef.current.battleSpeed);
        if (questAccRef.current >= 0.25) {
          const add = questAccRef.current;
          questAccRef.current = 0;
          if (questProgRef.current.length !== QUESTS.length) questProgRef.current = saveRef.current.quests.prog.slice();
          const r = tickQuests({ ...saveRef.current.quests, prog: questProgRef.current }, add, goldDeflator(saveRef.current.stage));   // 골드 단위 — 지금 층 배수(quests.questPay)
          questProgRef.current = r.state.prog;
          if (r.gold > 0) {
            const prog = r.state.prog.slice();
            setSave((prev) => ({ ...prev, gold: prev.gold + r.gold, quests: { ...prev.quests, prog } }));
            if (tabRef.current === "quest") setQuestDone({ rows: r.done, key: now });
          }
          if (tabRef.current === "quest") setQuestProg(r.state.prog);
        }
      }
      if (battlePhaseRef.current === "combat" && formationReadyRef.current && document.visibilityState !== "hidden") {
        // 급류 연타(가속) — 영웅 자동 공격 간격 단축. 활 세트 공격 속도도 여기서 나눈다(2026-12-22 — 예전엔 동료 줄에만 있어 동료를 뺀 뒤 활 세트가 효과 0 이었다)
        const slowInterval = Math.max(.48, 1.08 - Math.min(.6, saveRef.current.equipmentTraining.weaponMastery * .012)) * (now < buff.hasteUntil ? buff.hasteMult : 1) / (1 + gearEffects(gearMasteryOf(saveRef.current.equipmentTraining), characterRef.current.gearEnhance).autoSpeed) / ladderEffects(characterRef.current.bossLadder).speedMul / WEAPON_EFFECTS[weaponKindRef.current].autoSpeedMul / gearSetEffects(characterRef.current.equippedGear, weaponKindRef.current, characterRef.current.gearSetLevels, characterRef.current.gearTiers).autoSpeedMul / (topdownRef.current?.rushMul() ?? 1) / (topdownRef.current?.awakenSpeed() ?? 1);   // ÷ 각성(2026-12-18) · ÷ 초원 질주(위에서 보기 · 집중을 다 채우면 5초, 2026-12-15) · ÷ 신발 · ÷ 대장 사다리 공속 · ÷ 활(2026-10-27)
        // 빠른 평타(2026-12-18, 사용자: "기본 공격속도 … 액션 RPG 로그라이크 처럼") — 위 간격(예전 그대로)을 AUTO_SWING_SCALE 배로 줄여 더 자주 휘두르고,
        //   한 방 피해(아래 swingShare)는 같은 비율로 줄여 초당 피해 · 밸런스는 예전 그대로다. 아이템 · 질주를 겹쳐도 AUTO_SWING_MIN 아래로는 안 내려간다
        const autoInterval = Math.max(AUTO_SWING_MIN, slowInterval * AUTO_SWING_SCALE), swingShare = autoInterval / slowInterval;
        // 화상(불꽃 장작 타·용암 북 울림) — 0.5초 단위로 몰아서 넣어 피해 숫자 도배를 막는다
        if (now < buff.burnUntil && buff.burnPerSec > 0 && (!buff.burnBossOnly || bossRef.current)) {
          burnAcc.current += dt;
          if (burnAcc.current >= 0.5) {
            applyDamage(buff.burnPerSec * burnAcc.current * saveRef.current.huntMods.burnMul * allyFeatureEffects(characterRef.current.partyIds).burnMul, false, { source: "skill", label: "화상" });
            burnAcc.current = 0;
          }
        } else burnAcc.current = 0;
        // 불 유물 세트 화상 — 모은 피해를 0.6초마다 한 번에 (숫자 도배 방지)
        if (relicBurnPoolRef.current > 0) {
          relicBurnAccRef.current += dt;
          if (relicBurnAccRef.current >= 0.6) {
            const pool = relicBurnPoolRef.current;
            relicBurnPoolRef.current = 0;
            relicBurnAccRef.current = 0;
            applyDamage(pool, false, { source: "skill", label: "화상" });
          }
        }
        // 펫 (2026-10-28) — 장착 · 부화한 펫이 PET_ATTACK_SEC 마다 덤빈다. 뛰어 닿는 순간(0.24초) 맞는 그림, 숫자 · 체력은 바로
        const petId = characterRef.current.activePet as PetId;
        const petLv = PET_IDS.includes(petId) ? characterRef.current.pets[petId] ?? 0 : 0;
        if (petLv > 0) {
          petAccRef.current += dt;
          if (petAccRef.current >= PET_ATTACK_SEC) {
            petAccRef.current %= PET_ATTACK_SEC;
            {
              const petEl = fieldRef.current?.querySelector(".hero-pet")?.getBoundingClientRect(), monEl = fieldRef.current?.querySelector(".titans-monster .titan-monster-art")?.getBoundingClientRect();
              const ml = fieldRef.current ? Number.parseFloat(getComputedStyle(fieldRef.current).getPropertyValue("--monster-ml")) || 0.22 : 0.22;
              const from = petRestRef.current, rest = -16 + Math.random() * 26;
              const dx = petEl && monEl && monEl.width > 0 ? Math.max(24, Math.min(240, monEl.left + monEl.width * ml - (petEl.left + petEl.width * 0.62) + from + Math.random() * 10)) : 90;
              petRestRef.current = rest;
              setPetMove({ "--pet-from": `${from.toFixed(1)}px`, "--pet-rest": `${rest.toFixed(1)}px`, "--pet-dx": `${dx.toFixed(1)}px`, "--pet-arc": `${(-12 - Math.random() * 24).toFixed(1)}px`, "--pet-dur": `${(0.54 + Math.random() * 0.2).toFixed(2)}s` } as CSSProperties);
            }
            setPetAtk((n) => n + 1);
            sfxPetPounce();
            applyDamage(playerIdleDps(saveRef.current.equipmentTraining.weaponMastery + forgeBonusRef.current) * petAttackMul(petLv), false, { source: "ally", hue: 95, fxDelayMs: 240 });   // 주인공 자동 공격과 같은 바탕(ref 로 — 인터벌 안)
          }
        } else petAccRef.current = 0;
        autoAttackAcc.current += dt;
        // 2026-12-31: AUTO 해제 시 자동 공격 중지 — AUTO ON 이거나 기본공격 버튼을 누르는 동안만 평타 실행
        if ((saveRef.current.autoAttack || attackHoldRef.current) && autoAttackAcc.current >= autoInterval && (!topdownRef.current || topdownRef.current.canAutoAttack())) {
          // 밀린 휘두름(2026-12-21) — 공속 3배로 간격(0.22초 · 강한 판 0.07초)이 이 고리(110ms)와 비슷하거나 짧아졌다. 한 틱에 하나만 치면
          //   무거운 기기 · 각성 · 질풍에서 휘두름이 틱 수에 묶여 초당 피해가 줄었다(자동 브라우저 6fps 에서 각성 ×1.2 가 ×1.0). 밀린 만큼 숫자를 이어서 넣는다(그림은 한 번)
          const swings = Math.min(4, Math.floor(autoAttackAcc.current / autoInterval));
          autoAttackAcc.current = Math.min(autoInterval, autoAttackAcc.current - swings * autoInterval);
          attackUntil.current = performance.now() + ATTACK_CLIP_MS;
          animModeRef.current = "attack";
          animResetRef.current = true;
          setAnimMode("attack");
          setFrameIdx(0);
          // 위에서 보기는 캔버스가 치는 칸 · 탄이 꽂히는 때를 안다 — 맞는 그림(숫자 · 번쩍임 · 히트스톱)을 그때에(2026-12-14 손맛)
          const impactMs = topdownRef.current?.heroAttack(autoInterval * 0.95);
          const fly = heroAttackFx();   // 무기마다 다른 한 방(2026-10-28) — 활 · 지팡이는 날아가 꽂히는 순간 맞는 그림
          // 자동 공격에도 대장간 단계 · 무기 탭 배율 (2026-10-27 감사: 예전엔 숙련만 봐서 방치하면 대장간 강화가 사냥 DPS 를 전혀 안 올렸다)
          for (let k = 0; k < swings; k += 1) applyDamage(playerIdleDps(saveRef.current.equipmentTraining.weaponMastery + forgeBonusRef.current) * WEAPON_EFFECTS[weaponKindRef.current].tapMul * heroRankAtkMul(characterRef.current.heroRank) * khanFxRef.current.atkMul * (bossRef.current ? khanFxRef.current.bossMul : 1) * charAtkMul(characterRef.current) * (topdownRef.current?.comboMul() ?? 1) * (performance.now() < giantUntilRef.current ? GIANT_DMG : 1) * swingShare * earlyHitMul(saveRef.current.stage, !!bossRef.current || !!specialRef.current), false, { fromAlly: "tap", source: "hero", fxDelayMs: (impactMs ?? fly ?? 0) + Math.round(k * autoInterval * 1000) });   // 기본 공격 3연계(위에서 보기, 2026-12-18) — 1 · 0.9 · 1.1, 한 바퀴 평균 1
          // 무기 기술 · 황금 몬스터 연타 — 예전엔 탭이 셌다. 탭 공격을 뺀 뒤(2026-12-11, 사용자: "탭 누르면 공격하는 기능 삭제")엔 주인공 자동 공격이 센다
          if (chestRef.current) { setGoldenRush((r) => (r ? { hits: r.hits + 1 } : r)); if (!lowFxRef.current) pushFxAt("coin", "monster", 0.5, 0.35, 70, 40, undefined, 0.2); }
          const tech = WEAPON_TECH[weaponKindRef.current];
          weaponTechRef.current += swings;
          if (weaponTechRef.current >= tech.every) {
            weaponTechRef.current = 0;
            const mul = bossRef.current && tech.bossMul ? tech.bossMul : tech.mul;
            // 검 기술 = 0.13초 뒤 두 번째 칼 — 기술 숫자는 그 칼이 닿을 때, 다른 무기는 평타가 닿은 바로 뒤에(위에서 보기, 2026-12-14 손맛)
            const comboMs = weaponKindRef.current === "sword" ? topdownRef.current?.comboAttack() : undefined;
            if (tech.fx === "bolt") pushFxAt("bolt", "monster", 0.5, 0.3, 58, 30, 285);
            else pushFxAt("slash", "monster", 0.5, 0.45, 44, 50, undefined, 0.05);
            applyDamage(computeTapHit().base * mul * swingShare * earlyHitMul(saveRef.current.stage, !!bossRef.current || !!specialRef.current), true, { source: "hero", delayMs: comboMs ?? (impactMs != null ? impactMs + 40 : 120) });
          }
        }
      } else {
        autoAttackAcc.current = 0;
      }

      if (ALLIES_ON && battlePhaseRef.current === "combat" && formationReadyRef.current && document.visibilityState !== "hidden") {   // 동료 콘텐츠 제외(2026-12-17, progression/contentCut) — 동료는 공격하지 않는다
        // 보호구 강화(대장간)는 동료 지원 배율로 붙는다 — 견갑 훈련(사냥터 골드)과 별개 축
        const shoulderBoost = 1 + saveRef.current.equipmentTraining.shoulderMastery * .025 + armorLevelRef.current * 0.02;
        // 편성(§2): 출전 슬롯에 오른 동료만 싸운다 · 엄호 사격 시너지가 DPS를 증폭한다
        const synergyDps = partySynergies(fieldedParty(characterRef.current.partyIds, stageCeilingFor(characterRef.current.pioneeredArea), characterRef.current.claimedRewards)).effects.dpsMult;
        for (const h of HEROES) {
          const level = saveRef.current.heroes[h.id];
          if (level <= 0 || !characterRef.current.partyIds.includes(h.id)) continue;
          allyAttackAcc.current[h.id] += dt * WEAPON_EFFECTS[weaponKindRef.current].autoSpeedMul * gearSetEffects(characterRef.current.equippedGear, weaponKindRef.current, characterRef.current.gearSetLevels, characterRef.current.gearTiers).autoSpeedMul * runeFxRef.current.allySpeedMul;   // 활 — 동료 공격 속도도 (2026-10-27 감사) · 바람 룬(2026-11-17)
          if (allyAttackAcc.current[h.id] < h.attackInterval) continue;
          allyAttackAcc.current[h.id] %= h.attackInterval;
          setAllyPulse((prev) => ({ ...prev, [h.id]: (prev[h.id] ?? 0) + 1 }));
          // 시그니처 (2026-10-14) — N 타마다 이름 있는 기술 ×mul, 나머지 타는 평균이 1 이 되게 낮춘다(밸런스 불변)
          const sig = allySignature(h.id);
          const no = (allyAttackNo.current[h.id] = (allyAttackNo.current[h.id] ?? 0) + 1);
          const isSig = isSignatureHit(sig, no);
          // 시그니처: 화살 · 마력탄 · 베기는 날아가 꽂히는 곳(몬스터), 충격파는 탱커 발밑, 빛 고리는 힐러 몸. 평타 고리는 그 동료 앞
          // 평타는 예전 동료 앞 고리(.titans-fx-ally) 대신 — 근접은 휘두르는 칸이, 원거리 · 힐러는 날아가는 탄(spawnAllyProj)이 보여 준다 (2026-10-21)
          // 타격 그림은 applyDamage 가 몬스터에 낸다
          if (isSig && sig.fx === "quake") pushFxAt(`sig-${sig.fx}`, h.id, 0.5, 0.9, 40, 60, h.hue);
          else if (isSig && sig.fx === "halo") pushFxAt(`sig-${sig.fx}`, h.id, 0.5, 0.45, 40, 55, h.hue);
          else if (isSig) pushFxAt(`sig-${sig.fx}`, "monster", 0.42, 0.5, 72, 45, h.hue, 0.08);
          // 부가 효과 (2026-10-14 보완) — 힐러 빛 고리: 모든 스킬 쿨 −0.25초 · 탱커 충격파: 대장 제한 시간 0.2초 정지
          if (isSig && sig.effect === "cd") setCds((prev) => { const next = { ...prev }; for (const k of Object.keys(next) as TitanSkillId[]) next[k] = Math.max(0, next[k] - SIG_HALO_CD_SEC); return next; });
          if (import.meta.env.DEV && isSig && (sig.effect === "cd" || sig.effect === "freeze")) ((window as unknown as { __huntSigLog?: unknown[] }).__huntSigLog ??= []).push({ t: performance.now(), id: h.id, fx: sig.fx, boss: !!bossRef.current, bossLeft: bossLeftRef.current });
          if (isSig && sig.effect === "freeze" && bossRef.current) { const until = performance.now() + SIG_QUAKE_FREEZE_MS; buffsRef.current = { ...buffsRef.current, freezeUntil: Math.max(buffsRef.current.freezeUntil, until) }; setBuffs((b) => ({ ...b, freezeUntil: Math.max(b.freezeUntil, until) })); }
          const hitBase = heroDps(h, level) * starMultiplier(effectiveStars(characterRef.current.allyStars[h.id], level)) * h.attackInterval * war * shoulderBoost * synergyDps * saveRef.current.huntMods.allyMul * ladderEffects(characterRef.current.bossLadder).allyMul * trialDpsMul(h, trialCeiling(stageCeilingFor(characterRef.current.pioneeredArea), saveRef.current.bestStage)) * permRef.current.allyMul * mealMul() * limitedAllyHitMul(h.id, !!bossRef.current);   // × 결정 트리 공격력 · 화염 깃털 (2026-10-26) · 월간 한정 대장 전용(대장 ×1.2 · 일반 ×0.82, 2026-11-16)   // × 도토리 · 대장 사다리 (2026-10-22) · 체험 출전(titans/trialAlly, 2026-10-23) · 게르 식사 버프(2027-01-02)
          const hitMul = isSig ? sig.mul : signatureBaseMul(sig);
          if (import.meta.env.DEV) { const log = ((window as unknown as { __huntHitLog?: unknown[] }).__huntHitLog ??= []); if (log.length < 4000) log.push({ id: h.id, no, sig: isSig, base: hitBase, dmg: hitBase * hitMul, fx: sig.fx, move: sig.move }); }
          const role = ALLY_ROLE[h.id];
          const flight = role === "ranged" || role === "healer" ? spawnAllyProj(h.id, ALLY_ELEMENT[h.id], isSig) : 0;
          // 영웅 이상은 명중마다 등급 폭발(ui/tiers.css) — 그림만, 피해는 그대로
          const tierHit = !lowFxRef.current && TIER_RANK[ALLY_RARITY[h.id]] >= TIER_RANK.SR ? (`tierhit-${ALLY_RARITY[h.id]}` as FxBurst["kind"]) : null;
          const land = () => {
            applyDamage(hitBase * hitMul, false, { fromAlly: h.id, source: "ally", hue: h.hue, label: isSig ? sig.move : undefined, fxDelayMs: flight > 0 ? 0 : 110 / saveRef.current.battleSpeed });
            if (tierHit) pushFxAt(tierHit, "monster", 0.42, 0.5, 72, 45, undefined, 0.14);
            // 상위 동료 시그니처는 크게 (2026-11-16) — 속성 폭발 × 등급 배율(ui/allyShowcase.css), 전설 이상은 컷인. 그림만
            const rk = TIER_RANK[ALLY_RARITY[h.id]];
            if (isSig && rk >= TIER_RANK.SR && !lowFxRef.current) {
              pushFxAt("burst", "monster", 0.42, 0.5, 72, 45, h.hue, 0.06, ALLY_ELEMENT[h.id], `sig-ult t-${ALLY_RARITY[h.id]}`);
              if (rk >= TIER_RANK.SSR) showAllyCut(h.id, sig.move);
            }
          };
          // 원거리 · 힐러는 탄이 꽂히는 순간에 피해 — 눈으로 따라간다 (2026-10-21, 사용자: "공격이 몬스터까지 날아가는 탄과 궤적")
          if (flight > 0) window.setTimeout(land, flight); else land();
        }
      }

      // 보스 약점 창 교체 (2026-10-08) — 창이 닫히면 직전과 다른 속성으로. 레온 표식·[약점 관찰]이 창을 늘린다
      if (bossRef.current && battlePhaseRef.current === "combat") {
        const pn = performance.now();
        const wk = bossWeakRef.current;
        if (!wk || pn >= wk.until) {
          const nw = rollBossWeak(pn, wk, Math.random, WEAK_WINDOW_MS + saveRef.current.huntMods.weakWindowMs + allyFeatureEffects(characterRef.current.partyIds).weakWindowMs);
          bossWeakRef.current = nw;
          setBossWeak(nw);
        }
      }
      if (bossRef.current) {
        // 빙결(얼음 물방울·댐 수문 개방) — 제한시간 정지
        // 등장 걷기 동안도 정지 (2026-10-27 난이도 감사): 원정대가 자리 잡기 전엔 아무도 못 때리는데 시간이 흘러,
        // 대장의 반격(bossPressure)이 그 1~2초를 "느린 페이스"로 읽어 첫 한 대에 체력 19% 를 깎았다(×2 배속이면 두 배 — 걷기는 실제 시간)
        const left = bossLeftRef.current - (now < buffsRef.current.freezeUntil || !formationReadyRef.current ? 0 : dt);
        bossLeftRef.current = left;
        setBossLeft(Math.max(0, left));
        // 긴급 의뢰 실패 — 잃는 것은 없다. 싸우던 자리로 돌아가고 마감 전이면 다시 도전할 수 있다(실패 연속 · 벽 · 제안 · 알림은 세지 않는다)
        const specialLost = left <= 0 ? specialRef.current : null;
        if (specialLost) {
          if (specialLost.kind === "urgent") huntFlash(partyDownRef.current ? "원정대가 쓰러졌다 · 현상범이 달아났다" : "현상범이 달아났다 · 마감 전이면 다시 도전!");
          else if (specialLost.kind === "promotion") huntFlash(partyDownRef.current ? "원정대가 쓰러졌다 · 수호자를 넘지 못했다" : "수호자를 넘지 못했다 · 언제든 다시 도전!");
          else huntFlash(partyDownRef.current ? "원정대가 쓰러졌다 · 계단 대장을 넘지 못했다" : "계단 대장을 넘지 못했다 · 오늘 횟수는 그대로");
          if (partyDownRef.current) { const k = performance.now(); setPartyKo(k); window.setTimeout(() => setPartyKo((cur) => (cur === k ? 0 : cur)), 1300); }
          partyDownRef.current = false;
          sfxBossFail();
          spawn(saveRef.current.stage, waveRef.current, false);
          battlePhaseRef.current = "combat";
          setBattlePhase("combat");
        }
        if (left <= 0 && !specialLost) {
          // 대장전 피해 기록은 아래 spawn 이 비우므로 여기서 한 번 센다
          const failUps = upgradesToBeatBoss(bossFightDmgRef.current, monsterHp(saveRef.current.stage, true), saveRef.current.equipmentTraining.weaponMastery + forgeBonusRef.current);
          { const ups = failUps; const head = partyDownRef.current ? "쓰러졌습니다" : "보스 실패"; huntFlash(ups === 0 ? `${head} · 조금 모자랐습니다. 다시 도전하세요` : ups ? `${head} · 무기 강화 ${ups}번이면 잡을 수 있습니다` : `${head} · 스킬을 강화해 다시 도전하세요`, 2600); }   // 동료는 꺼져 있다(contentCut) — 예전 "동료를 키워" 대신 할 일 하나
          if (partyDownRef.current) { const k = performance.now(); setPartyKo(k); window.setTimeout(() => setPartyKo((cur) => (cur === k ? 0 : cur)), 1300); }
          partyDownRef.current = false;
          // 벽 미터 (RETENTION D): 제한시간 동안 깎은 비율 — 추천 배너가 정량 게이지로 보여준다
          setWallInfo({ ratio: Math.max(0.02, Math.min(0.99, 1 - hpRef.current / Math.max(1, monsterHp(saveRef.current.stage, true)))), stage: saveRef.current.stage });
          // 도전 중 대장에게 지면 바로 아래 깬 층으로(progression/stageChallenge). 1층은 그 자리에서 다시 도전
          const challengeLost = challengeRef.current !== null;
          if (challengeLost) failChallengeRef.current(false);
          else {
            setBossReady(true);
            spawn(saveRef.current.stage, MOBS_PER_STAGE, false);
            battlePhaseRef.current = "combat";
            setBattlePhase("combat");
          }
          // DPS 벽 감지 (LIVEOPS §1.3) — 2연속 실패 = 이 지역의 벽.
          // 벽은 실패가 아니라 이정표다: 최초 도달 시 보석 보상 + 돌파 3택 배너,
          // 그리고 wallAreas 기록이 환생 조건(3지역)을 채운다.
          bossFailStreakRef.current += 1;
          // 도전 실패는 깬 층으로 내려가니 그 층 대장의 자동 도전을 막지 않는다(전투력 +10% · 60초 기다림은 같은 층 재도전에만)
          autoBossFailRef.current = challengeLost ? null : { power: powerNowRef.current, at: Date.now(), ups: failUps, weaponAt: saveRef.current.equipmentTraining.weaponMastery };
          sfxBossFail();
          sessionBossFailsRef.current += 1;
          coachBossFail(petCoachRef.current, performance.now());
          void scheduleLocalNotification(NOTIFY_ID.bossRetry, "보스 재도전 준비 완료", `Stage ${saveRef.current.stage} 보스가 기다립니다. 동료를 레벨업하고 다시 도전하세요.`, new Date(Date.now() + 30 * 60000));
          // 결제 타이밍 (retention-2): 실패 1회차 → 무료 +10초 카드(세션 1회), 2회차부터 → 초급 세트 순간 제안.
          // 단 이번 실패가 지역 벽 최초 도달이면 아래 벽 제안이 대신 뜬다.
          const wallNow = bossFailStreakRef.current >= WALL_BOSS_LOSSES && !characterRef.current.wallAreas.includes(huntingArea(saveRef.current.stage).id);
          if (!wallNow) {
            if (sessionBossFailsRef.current === 1 && !freeRetryUsedRef.current) setFreeRetryCard(true);
            else openOffer("boss-fail");
          }
          if (bossFailStreakRef.current >= WALL_BOSS_LOSSES) {
            bossFailStreakRef.current = 0;
            const areaId = huntingArea(saveRef.current.stage).id;
            if (!characterRef.current.wallAreas.includes(areaId)) {
              // 벽 기록과 벽 제안(retention-2)은 같은 갱신에서 — 따로 쓰면 나중 쓰기가 앞의 momentOffers 를 덮는다
              void updateCharacterProgress(userHash, (current) =>
                current.wallAreas.includes(areaId)
                  ? current
                  : openMomentOffer({
                      ...current,
                      wallAreas: [...current.wallAreas, areaId],
                      redGems: current.redGems + 3,
                    }, "wall"),
              ).then((next) => {
                setCharacter(next);
                setRedGems(next.redGems);
                huntFlash(`${huntingArea(saveRef.current.stage).name}의 벽 도달 · 보석 +3`);
                // 자동 환생 (2026-10-22 아처 키우기 7번) — 조건을 채우면 잠깐 알린 뒤 바로 환생
                if (next.autoRebirth && canRebirthNow(next)) window.setTimeout(() => void autoRebirthRef.current(), 1600);
              });
            } else if (characterRef.current.autoRebirth && canRebirthNow(characterRef.current)) {
              // 이미 기록한 지역에서 다시 막혀도 자동 환생을 본다 — 전에는 처음 기록할 때만 봐서, 보상 층 아래라 건너뛴 뒤로는 막혀도 돌지 않았다
              window.setTimeout(() => void autoRebirthRef.current(), 1600);
            }
          }
        }
      }

      // 도전 제한 시간 — 일반 몬스터 구간만 센다(대장이 나오면 대장 시간이 맡는다). 다 쓰면 도전 실패
      if (challengeRef.current !== null && battlePhaseRef.current === "combat" && !bossRef.current && !specialRef.current && !partyDownRef.current) {
        const before = Math.ceil(challengeLeftRef.current);
        challengeLeftRef.current = Math.max(0, challengeLeftRef.current - dt);
        const sec = Math.ceil(challengeLeftRef.current);
        if (sec !== before) setChallengeLeft(sec);
        if (challengeLeftRef.current <= 0) failChallengeRef.current(false, true);
      }

      setCds((prev) => {
        let changed = false;
        const next = { ...prev };
        (Object.keys(next) as TitanSkillId[]).forEach((k) => {
          if (next[k] > 0) {
            next[k] = Math.max(0, next[k] - dt);
            changed = true;
          }
        });
        return changed ? next : prev;
      });
    }, 100);
    return () => window.clearInterval(id);
  }, [ready, applyDamage, computeTapHit, spawn, userHash]);

  // 몬스터 기질 (2026-10-16, 사용자: "몬스터도 너무 가만히 있어 — 공격·피격 등 스테이지마다 랜덤성 요소로 긴장감") — 스테이지마다 정해진다
  const temper = useMemo(() => monsterTemper(save.stage, boss), [save.stage, boss]);
  const monsterCounterRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    if (!ready || battlePhase !== "combat" || !formationReady) {
      setMonsterAction("idle");
      return;
    }
    const timers: number[] = [];
    const later = (fn: () => void, ms: number) => { timers.push(window.setTimeout(fn, ms)); };
    // 타이밍 체인: 준비(0.32s 클립) → 타격(0.48s 클립) → 복귀. 클립 내부 타이밍은 그대로 두고(줄이면 모션이 뭉개진다) 간격·횟수만 흔든다
    let busyUntil = 0;   // 덤비는 중엔 반격·다음 공격을 겹치지 않는다
    const strike = (prep: number) => {
      // 위에서 보기 일반 몬스터 — 닿는 거리에 덤빌 몸(pickStriker)이 없으면 웅크리지도 치지도 않는다(2026-12-18, "공격 범위 판정 어색")
      const tdS = topdownRef.current;
      if (tdS && !bossRef.current && !tdS.pickStriker()) return 0;
      busyUntil = performance.now() + prep + 540;
      setMonsterAction("prepare");
      later(() => setMonsterAction("attack"), prep);
      later(() => {
        // 전면 창이 떠 있으면 닿지 않는다 — 이 고리는 전투 100ms 고리와 따로 돌아, 대장전 중 창 뒤에서 원정대 체력을 깎아 질 수 있었다(2026-12-17 리뷰 2번)
        if (huntBlocked()) return;
        // 받아치기(예고 중에 방어 · 빙결 스킬을 손으로 썼다) — 이번 한 번은 맞지 않는다. 대장 체력 깎임도 없다
        //   대장 피해는 지난 공격부터 흐른 시간(gap)에 비례하니 막은 순간도 '지난 공격'으로 친다 — 아니면 다음 한 방이 막은 몫까지 몰아 친다
        // 위에서 보기(2026-12-18, 사용자: "보스몬스터가 가까이 있지도 않는데 때림") — 대장은 예고 공격(onTopdownField)만 친다. 일반 몬스터는 닿는 거리 밖이면 치지 않고, 구르는 중(무적)이면 피한다
        const td = topdownRef.current;
        if (td && (bossRef.current || !td.inReach(false))) return;
        if (performance.now() < parryUntilRef.current) { parryUntilRef.current = 0; if (bossRef.current) lastBossHitLeftRef.current = bossLeftRef.current; topdownRef.current?.block(); return; }
        if (td && performance.now() < shieldUntilRef.current) { td.block(); return; }   // 매듭 방패(들판 아이템, 2026-12-21)
        if (td && td.dodging()) { td.evade(); return; }
        // 일반 몬스터는 1.5초마다 덤벼 매번 막으면 절반을 방어 자세로 보낸다 — 1.6초에 한 번만
        if (ridesVisually(characterRef.current.activeCharacter, isMountId(characterRef.current.activeMount)) && performance.now() > rideGuardUntilRef.current + 1100) {
          const until = performance.now() + heroFrameMs("guard") * heroFrames("guard");
          rideGuardUntilRef.current = until;
          setFrameIdx(0);
          setRideGuard(true);
          window.setTimeout(() => { if (performance.now() >= rideGuardUntilRef.current - 1) { setRideGuard(false); setFrameIdx(0); } }, heroFrameMs("guard") * heroFrames("guard"));
        }
        const ids = ALLIES_ON ? characterRef.current.partyIds.filter((pid) => (saveRef.current.heroes[pid as TitanHeroId] ?? 0) > 0) : [];
        const target = ids[Math.floor(Math.random() * ids.length)];
        if (target) setAllyHit((prev) => ({ ...prev, [target]: (prev[target] ?? 0) + 1 }));
        // 실제 피해 (2026-10-27, titans/bossPressure) — 대장은 원정대 체력을 깎고(0 이면 실패), 일반 몬스터는 숫자만
        const stageNow = saveRef.current.stage;
        const label = partyMaxHpLabel(stageNow);
        if (bossRef.current && !partyDownRef.current) {
          const T = Math.max(1, specialRef.current ? specialTimeSec(specialRef.current, bossTimeRef.current) : bossTimeRef.current);
          const left = bossLeftRef.current;
          const gap = Math.max(0.3, Math.min(4, lastBossHitLeftRef.current - left));
          lastBossHitLeftRef.current = left;
          const hpMax = Math.max(1, specialRef.current ? specialHp(specialRef.current, stageNow) : monsterHp(stageNow, true));
          const role = partyRoleEffects(characterRef.current.partyIds);
          const hardDmgMul = difficultyRef.current === "hard" ? 2.0 : 1;
          const frac = bossHitFraction(stageNow, role.tanks, role.healers, bossPace(hpRef.current / hpMax, 1 - left / T), T, gap) * (1 - characterPassiveTotals(characterRef.current.ownedCharacters).guard) * heroTakenRef.current * hardDmgMul;   // × 캐릭터 체력 · 방어(무기 단단함 포함, titans/combatBody 2026-12-31)
          partyHpRef.current = Math.max(0, partyHpRef.current - frac);
          setPartyHp(partyHpRef.current);
          if (target) setPartyDmg({ id: target, text: `-${Math.max(1, Math.round(frac * label)).toLocaleString()}`, key: performance.now(), boss: true });
          if (partyHpRef.current <= 0) { partyDownRef.current = true; bossLeftRef.current = 0; }
        } else if ((challengeRef.current !== null || riftRunRef.current) && !partyDownRef.current) {
          // 도전 중(2026-12-30) — 일반 몬스터 덤빔도 원정대 체력을 깎는다. 어려움 등급은 피해 2배
          const mobHit = CHALLENGE_MOB_HIT * (difficultyRef.current === "hard" ? 2.0 : 1) * (1 - ranchBlessing(characterRef.current.herd.ranchSheep)) * heroTakenRef.current;
          partyHpRef.current = Math.max(0, partyHpRef.current - mobHit);
          setPartyHp(partyHpRef.current);
          setPartyDmg({ id: "hero", text: `-${Math.max(1, Math.round(mobHit * label)).toLocaleString()}`, key: performance.now(), boss: false });
          if (partyHpRef.current <= 0) failChallengeRef.current(true);
        } else if (target) {
          setPartyDmg({ id: target, text: `-${Math.max(1, Math.round(label * (0.02 + Math.random() * 0.02))).toLocaleString()}`, key: performance.now(), boss: false });
        }
      }, prep + 70);
      later(() => setMonsterAction("idle"), prep + 540);
      return prep + 540;
    };
    // 맞으면 가끔 바로 되받아친다(기질 counter 확률) — 일반 몬스터는 1초 안에 쓰러져 정해진 주기로는 한 번도 못 덤볐다
    monsterCounterRef.current = () => {
      if (performance.now() < busyUntil + 250 || Math.random() >= temper.counter * AUTO_SWING_SCALE) return;   // 맞을 때마다 굴리는 확률 — 평타가 잦아진 만큼 나눠 초당 반격 수는 그대로
      if (bossRef.current && topdownRef.current) return;   // 위에서 보기 대장은 예고 공격만
      strike(200);
    };
    const cycle = () => {
      if (huntBlocked()) { later(cycle, 300); return; }   // 전면 창 동안은 덤비지 않고 기다린다
      // 위에서 보기 대장은 예고 공격(내려찍기 · 돌진 · 불덩이)을 캔버스가 친다 — onTopdownField. 여기 주기 공격은 쉰다
      if (bossRef.current && topdownRef.current) { later(cycle, 500); return; }
      // 닿는 몬스터가 없으면 헛손질 웅크림도 하지 않고 조금 뒤 다시 본다
      if (topdownRef.current && !bossRef.current && !topdownRef.current.pickStriker()) { later(cycle, 250); return; }
      let busy: number;
      if (Math.random() < temper.feint) {
        // 헛손질 — 웅크렸다가 안 친다(다음 공격 타이밍을 못 읽게)
        busyUntil = performance.now() + 300;
        setMonsterAction("prepare");
        later(() => setMonsterAction("idle"), 300);
        busy = 300;
      } else {
        busy = strike(boss ? 360 : 320);
        // 연속 공격 — 짧게 한 번 더(준비 0.2초)
        if (Math.random() < temper.combo) { const at = busy + 140; later(() => strike(200), at); busy = at + 740; }
      }
      // 다음 공격까지 — 기질 속도 × 0.55~1.25 무작위 (배속이면 조인다). 화면 연출만이라 밸런스와 무관
      const gap = ((boss ? BOSS_ATTACK_GAP_MS : MOB_ATTACK_GAP_MS) * temper.pace * (0.55 + Math.random() * 0.7)) / save.battleSpeed;   // 2026-10-27: 1.8 · 2.3초 → 1.1 · 1.5초 ("너무 공격을 안 해")
      later(cycle, Math.max(busy + 200, gap));
    };
    // 첫 덤빔은 자리 잡자마자(0.25~0.6초) — 예전 1.4초는 일반 몬스터가 쓰러진 뒤라 "가만히 있다"로 보였다 (2026-10-16)
    later(cycle, ((boss ? 520 : 420) * (0.6 + Math.random() * 0.8)) / save.battleSpeed);
    return () => { timers.forEach((t) => window.clearTimeout(t)); monsterCounterRef.current = null; };
  }, [battlePhase, boss, formationReady, ready, save.battleSpeed, temper]);
  useEffect(() => { if (monsterHit > 0) monsterCounterRef.current?.(); }, [monsterHit]);
  // 위에서 보기 대장 예고 공격(2026-12-18, 사용자: "보스 공격도 너무 안함 너무쉬움") — 예고 → 맞음/피함. 피해 바탕은 옆 보기와 같은 bossHitFraction(지난 공격부터 흐른 시간 비례),
  //   예고를 보고 피할 수 있는 만큼 맞으면 BOSS_TELE_HIT_MUL 배 · 적어도 BOSS_HIT_MIN_FRAC. 피하면 그 몫은 사라진다(받아치기와 같다)
  const onTopdownField = useCallback((e: FieldEvent) => {
    if (e.kind === "hit" || e.kind === "dodge") coachField(petCoachRef.current, e.kind, performance.now());
    else if (e.kind === "mshot" && e.hit) coachField(petCoachRef.current, "shot", performance.now());
    // 들판 아이템(2026-12-18) — 대장전 밖에서도 줍는다. 회복은 대열 체력 35% · 공속은 자동 공격 간격 ×0.6 · 거대화는 피해 ×GIANT_DMG · 변신은 치명 +50%, 모두 ITEM_BUFF_SEC 초
    // 게르 휴식(2026-12-21) — 대열 체력 60% 회복(쓰러졌으면 그대로)
    if (e.kind === "ger") {
      if (!partyDownRef.current) { partyHpRef.current = Math.min(1, partyHpRef.current + 0.6); setPartyHp(partyHpRef.current); }
      sfxUpgrade();
      return;
    }
    if (e.kind === "pickup") {
      const now = performance.now(), until = now + ITEM_BUFF_SEC * 1000;
      // 2026-12-21 새 아이템 — 금화 주머니(일반 처치 골드 8마리 몫) · 매듭 방패(그동안 맞지 않는다) · 불씨 단지(평타 한 방 × 6 을 지금 상대에)
      if (e.item === "gold") { const g = Math.max(1, Math.floor(killGold(saveRef.current.stage, false, chestRef.current) * 8)); setSave((prev) => ({ ...prev, gold: prev.gold + g })); sfxUpgrade(); return; }
      if (e.item === "shield") { shieldUntilRef.current = until; sfxUpgrade(); return; }
      if (e.item === "bomb") {
        sfxHuntBurst("fire");
        const swing = playerIdleDps(saveRef.current.equipmentTraining.weaponMastery + forgeBonusRef.current) * WEAPON_EFFECTS[weaponKindRef.current].tapMul * heroRankAtkMul(characterRef.current.heroRank) * khanFxRef.current.atkMul * (bossRef.current ? khanFxRef.current.bossMul : 1);
        applyDamageRef.current?.(swing * 6, true, { source: "hero", label: "불씨 단지" });
        return;
      }
      if (e.item === "heal") { if (!partyDownRef.current) { partyHpRef.current = Math.min(1, partyHpRef.current + 0.35); setPartyHp(partyHpRef.current); } }
      else if (e.item === "haste") setBuffs((b) => ({ ...b, hasteUntil: Math.max(b.hasteUntil, until), hasteMult: Math.min(now < b.hasteUntil ? b.hasteMult : 1, 0.6) }));
      else if (e.item === "giant") giantUntilRef.current = until;
      else setBuffs((b) => ({ ...b, critUntil: Math.max(b.critUntil, until), critBonus: Math.max(now < b.critUntil ? b.critBonus : 0, 0.5) }));
      sfxUpgrade();
      return;
    }
    // 각성(2026-12-18) — 시작은 시간 정지 소리, 마무리 일격은 각성 전 평타 한 방(빠른 평타로 나누기 전) × AWAKEN_FINISH 를 논리 대상에
    if (e.kind === "awaken") {
      if (e.phase === "start") { sfxSkillTier("LR"); sfxUltimate(false); }
      else if (e.phase === "finish") {
        sfxUltimate(true);
        const swing = playerIdleDps(saveRef.current.equipmentTraining.weaponMastery + forgeBonusRef.current) * WEAPON_EFFECTS[weaponKindRef.current].tapMul * heroRankAtkMul(characterRef.current.heroRank) * khanFxRef.current.atkMul * (bossRef.current ? khanFxRef.current.bossMul : 1);
        applyDamageRef.current?.(swing * AWAKEN_FINISH, true, { source: "hero", label: e.label ?? AWAKEN_FORM[e.form].finishName });
      }
      return;
    }
    // 원거리 몬스터 탄(2026-12-21) — 일반 몬스터 덤빔과 같은 숫자만(대열 체력은 대장만 깎는다). 맞은 그림은 시뮬이 탄 쪽에서 그린다
    if (e.kind === "mshot") {
      if (!e.hit || huntBlocked() || bossRef.current) return;
      if (performance.now() < shieldUntilRef.current) { topdownRef.current?.block(); return; }   // 매듭 방패(들판 아이템)는 탄도 막는다
      const label = partyMaxHpLabel(saveRef.current.stage);
      if ((challengeRef.current !== null || riftRunRef.current) && !partyDownRef.current) {
        // 도전 중(2026-12-30) — 원거리 탄도 원정대 체력을 깎는다(차원 균열 판의 탄막도)
        const shotHit = CHALLENGE_SHOT_HIT * (1 - ranchBlessing(characterRef.current.herd.ranchSheep)) * heroTakenRef.current;
        partyHpRef.current = Math.max(0, partyHpRef.current - shotHit);
        setPartyHp(partyHpRef.current);
        setPartyDmg({ id: "hero", text: `-${Math.max(1, Math.round(shotHit * label)).toLocaleString()}`, key: performance.now(), boss: false });
        if (partyHpRef.current <= 0) failChallengeRef.current(true);
        return;
      }
      setPartyDmg({ id: "hero", text: `-${Math.max(1, Math.round(label * (0.02 + Math.random() * 0.02))).toLocaleString()}`, key: performance.now(), boss: false });
      return;
    }
    if (!bossRef.current || partyDownRef.current) return;
    const consume = () => { lastBossHitLeftRef.current = bossLeftRef.current; };
    if (e.kind === "tele") { setMonsterAction("prepare"); return; }
    if (e.kind === "dodge") { consume(); setMonsterAction("idle"); return; }
    setMonsterAction("attack");
    window.setTimeout(() => setMonsterAction("idle"), 420);
    if (performance.now() < parryUntilRef.current) { parryUntilRef.current = 0; consume(); topdownRef.current?.block(); return; }
    if (performance.now() < shieldUntilRef.current) { consume(); topdownRef.current?.block(); return; }
    const stageNow = saveRef.current.stage, label = partyMaxHpLabel(stageNow);
    const T = Math.max(1, specialRef.current ? specialTimeSec(specialRef.current, bossTimeRef.current) : bossTimeRef.current);
    const left = bossLeftRef.current, gap = Math.max(0.3, Math.min(5, lastBossHitLeftRef.current - left));
    lastBossHitLeftRef.current = left;
    const hpMax = Math.max(1, specialRef.current ? specialHp(specialRef.current, stageNow) : monsterHp(stageNow, true));
    const role = partyRoleEffects(characterRef.current.partyIds);
    const frac = Math.min(1, Math.max(BOSS_HIT_MIN_FRAC, bossHitFraction(stageNow, role.tanks, role.healers, bossPace(hpRef.current / hpMax, 1 - left / T), T, gap) * BOSS_TELE_HIT_MUL)) * (1 - characterPassiveTotals(characterRef.current.ownedCharacters).guard) * heroTakenRef.current;
    partyHpRef.current = Math.max(0, partyHpRef.current - frac);
    setPartyHp(partyHpRef.current);
    const ids = characterRef.current.partyIds.filter((pid) => (saveRef.current.heroes[pid as TitanHeroId] ?? 0) > 0);
    setPartyDmg({ id: ids[0] ?? "hero", text: `-${Math.max(1, Math.round(frac * label)).toLocaleString()}`, key: performance.now(), boss: true });
    if (partyHpRef.current <= 0) { partyDownRef.current = true; bossLeftRef.current = 0; }
  }, []);
  // 제자리에서 어슬렁 — 교전 중 0.9~1.8초마다 다른 자리로 조금씩 움직인다(기질 폭만큼). 공격·피격 모션은 그 위에서 그대로
  const [monsterDrift, setMonsterDrift] = useState({ x: 0, y: 0 });
  useEffect(() => {
    // 2026-10-20 사용자: "첫 공격 전에만 움직이게" — 교전 중 어슬렁(0.9~1.8초마다 자리 이동)은 끈다. 공격 · 피격 모션(제자리로 돌아오는 것)은 그대로.
    // 상태는 남겨 둔다 — 인라인 translate 가 idle.css 의 지상 띠 올림(−52px)을 덮어 온 몬스터 높이를 그대로 두려고
    setMonsterDrift({ x: 0, y: 0 });
  }, [battlePhase, formationReady, ready, temper]);

  const trainEquipment = async (slot: "weapon" | "shoulder" | GearPart) => {
    if (slot !== "weapon" && slot !== "shoulder") {
      // 파츠 4종 — 사냥 골드만, 무기처럼 일괄 구매 (2026-10-14)
      const pkey = `${slot}Mastery` as "helmetMastery" | "armorMastery" | "glovesMastery" | "bootsMastery";
      const plevel = save.equipmentTraining[pkey] ?? 0;
      const pq = bulkUpgradeQuote((l) => gearTrainingCost(slot, l), plevel, save.gold, buyAmount);
      if (pq.count === 0) return;
      sfxUpgrade();
      setSave((prev) => ({ ...prev, gold: prev.gold - pq.cost, equipmentTraining: { ...prev.equipmentTraining, [pkey]: (prev.equipmentTraining[pkey] ?? 0) + pq.count } }));
      flash(`${GEAR_PART_DEF[slot].name} 숙련 Lv.${plevel + pq.count}${pq.count > 1 ? ` (+${pq.count})` : ""}`);
      setAutoTrainHit((h) => ({ slot, seq: (h?.seq ?? 0) + 1, count: pq.count }));   // 손으로 훈련해도 카드 아이콘이 튄다 (2026-10-23)
      return;
    }
    const key = slot === "weapon" ? "weaponMastery" : "shoulderMastery";
    const level = save.equipmentTraining[key];
    if (slot === "shoulder") {
      const maxCount = buyAmount === 0 ? 999 : buyAmount;
      let count = 0;
      let gold = 0;
      let expedition = 0;
      let beat = 0;
      while (count < maxCount) {
        const nextLevel = level + count;
        const nextGold = equipmentTrainingCost("shoulder", nextLevel);
        const materials = shoulderTrainingMaterials(nextLevel);
        if (gold + nextGold > save.gold || expedition + materials.expedition > character.enhancementMaterials || beat + materials.beat > character.shoulderShards) break;
        gold += nextGold;
        expedition += materials.expedition;
        beat += materials.beat;
        count += 1;
      }
      if (count === 0) return;
      const next = await updateCharacterProgress(userHash, (current) => ({
        ...current,
        enhancementMaterials: Math.max(0, current.enhancementMaterials - expedition),
        shoulderShards: Math.max(0, current.shoulderShards - beat),
      }));
      setCharacter(next);
      setSave((prev) => ({ ...prev, gold: prev.gold - gold, equipmentTraining: { ...prev.equipmentTraining, shoulderMastery: prev.equipmentTraining.shoulderMastery + count } }));
      flash(`견갑 숙련 Lv.${level + count}${count > 1 ? ` (+${count})` : ""}`);
      return;
    }
    const quote = bulkUpgradeQuote((l) => equipmentTrainingCost(slot, l), level, save.gold, buyAmount);
    if (quote.count === 0) return;
    setSave((prev) => ({
      ...prev,
      gold: prev.gold - quote.cost,
      equipmentTraining: { ...prev.equipmentTraining, [key]: prev.equipmentTraining[key] + quote.count },
    }));
    if (slot === "weapon") setAutoTrainHit((h) => ({ slot, seq: (h?.seq ?? 0) + 1, count: quote.count }));
    const fw = forgeBonus;
    flash(`${slot === "weapon" ? "무기" : "견갑"} 숙련 Lv.${level + quote.count}${quote.count > 1 ? ` (+${quote.count})` : ""}${slot === "weapon" ? ` · 탭 피해 ${formatGold(tapDamage(level + fw))} → ${formatGold(tapDamage(level + quote.count + fw))}` : ""}`);
  };

  // 자동 강화 루프 — 저장은 함수형 setSave 안에서 다시 계산(같은 틱에 두 번 사지 않게), 표시는 마지막으로 산 칸만 반짝
  useEffect(() => {
    try { localStorage.setItem("dodgebullets:auto-train", autoTrain ? "1" : "0"); if (autoTrain) localStorage.setItem("dodgebullets:auto-train-seen", "1"); } catch { /* 저장 못 해도 이번 실행엔 켜짐 */ }
    if (!autoTrain) return;
    setAutoTrainSeen(true);
    // 한 틱에 살 수 있는 만큼 산다(2026-12-28 봇 피드백 — 한 틱 한 단계면 보스 보상 뒤 2~3초 골드가 강화값의 몇 배로 쌓여 보였다). 무한 반복을 막는 상한 30
    const buyAll = (s: TitansSave) => {
      let next = s;
      let last: "weapon" | GearPart | null = null;
      let n = 0;
      for (; n < 30; n += 1) {
        const options: { slot: "weapon" | GearPart; cost: number }[] = [{ slot: "weapon", cost: equipmentTrainingCost("weapon", next.equipmentTraining.weaponMastery) }];
        for (const part of GEAR_PARTS) {
          const lv = next.equipmentTraining[`${part}Mastery` as "helmetMastery"] ?? 0;
          const enh = characterRef.current.gearEnhance?.[part] ?? 0;
          if (gearPartValue(part, lv, enh) >= GEAR_PART_DEF[part].cap) continue;
          options.push({ slot: part, cost: gearTrainingCost(part, lv) });
        }
        const pick = options.filter((o) => o.cost <= next.gold).sort((a, b) => a.cost - b.cost)[0];
        if (!pick) break;
        const key = pick.slot === "weapon" ? "weaponMastery" : (`${pick.slot}Mastery` as "helmetMastery");
        next = { ...next, gold: next.gold - pick.cost, equipmentTraining: { ...next.equipmentTraining, [key]: (next.equipmentTraining[key] ?? 0) + 1 } };
        last = pick.slot;
      }
      return { next, last, n };
    };
    const id = window.setInterval(() => {
      const { last, n } = buyAll(saveRef.current);
      if (!last) return;
      setSave((prev) => buyAll(prev).next);
      setAutoTrainHit((h) => ({ slot: last, seq: (h?.seq ?? 0) + 1, count: (h?.count ?? 0) + n }));
    }, 300);
    return () => window.clearInterval(id);
  }, [autoTrain]);
  // 자동 강화 기본 켜짐 (2026-12-28 봇 피드백 "손 놓으면 골드가 쌓이기만 한다") — 둘 중 먼저 오는 때 켠다:
  //   ① 무기 · 파츠 숙련 합이 처음 오를 때(손으로 첫 강화) ② 손을 놓아 골드가 무기 강화값의 2배에 닿을 때(한 번도 누르지 않은 사람)
  // 켠 적이 있으면(autoTrainSeen) 고른 것으로 본다 — 끄려면 먼저 켜야 하므로 일부러 끈 사람은 그대로 둔다. 끄는 단추는 사냥터 알약 · 장비 탭에 남는다.
  // 불러오기(ready) 전 기본값과는 견주지 않는다(옛 저장을 불러온 것을 강화로 보지 않게)
  const masterySum = save.equipmentTraining.weaponMastery + GEAR_PARTS.reduce((a, p) => a + (save.equipmentTraining[`${p}Mastery` as "helmetMastery"] ?? 0), 0);
  const goldPiling = save.gold >= 2 * equipmentTrainingCost("weapon", save.equipmentTraining.weaponMastery);
  const masterySumRef = useRef<number | null>(null);
  useEffect(() => {
    if (!ready) return;
    const prev = masterySumRef.current;
    masterySumRef.current = masterySum;
    if (prev === null || autoTrain || autoTrainSeen) return;
    if (masterySum <= prev && !goldPiling) return;
    setAutoTrain(true);
    flash("자동 강화가 켜졌습니다. 골드가 모이면 알아서 강화합니다 (끄기: 자동 강화 단추)", 3200);
  }, [ready, masterySum, goldPiling, autoTrain, autoTrainSeen]);   // eslint-disable-line react-hooks/exhaustive-deps
  const autoTrainAffordable = save.gold >= equipmentTrainingCost("weapon", save.equipmentTraining.weaponMastery) || GEAR_PARTS.some((part) => {
    const lv = save.equipmentTraining[`${part}Mastery` as "helmetMastery"] ?? 0;
    return gearPartValue(part, lv, character.gearEnhance?.[part] ?? 0) < GEAR_PART_DEF[part].cap && save.gold >= gearTrainingCost(part, lv);
  });

  /** 이번 주 조각팩 구매 횟수 — 주간 제한(과금 상한 설계)의 판정 */
  const shardPackBoughtThisWeek = (id: TitanHeroId): number => {
    const week = currentWeekKey();
    if (character.weeklyShardPacks.week !== week) return 0;
    return character.weeklyShardPacks.bought[id] ?? 0;
  };

  /** 이벤트·특별 상점 (확정 구매, 주간 한도). 골드는 공유 지갑, 코어는 사냥터 저장, 방지권은 대장간 진입 시 이관 */
  const buyEventProduct = async (product: EventProduct) => {
    const week = currentWeekKey();
    if (redGems < product.gemCost || (product.coinCost ?? 0) > character.eventCoins || eventBuysThisWeek(character, product.id, week) >= product.weeklyLimit) return;
    // 조각은 가진 동료 모두에게(2026-10-28 — 동료 고르기 없음) · 신화 · 초월 상자는 가진 신화 · 초월에게 · 특가 동료는 없으면 합류
    const owned = HEROES.filter((h) => saveRef.current.heroes[h.id] > 0).map((h) => h.id);
    const ownedTop = owned.filter((id) => ALLY_RARITY[id] === "UR" || ALLY_RARITY[id] === "LR");
    const pre = product.grant(character);
    const unlockNew = !!pre.allyUnlock && (saveRef.current.heroes[pre.allyUnlock] ?? 0) <= 0;
    if (pre.topTierShards && !ownedTop.length) { flash("가진 신화 · 초월 동료가 없습니다. 특가 동료나 뽑기로 먼저 얻으세요."); return; }
    let grant: EventGrant | null = null;
    const next = await updateCharacterProgress(userHash, (current) => {
      const record = current.weeklyEventBuys.week === week ? current.weeklyEventBuys : { week, bought: {} };
      const bought = record.bought[product.id] ?? 0;
      if (bought >= product.weeklyLimit || current.redGems < product.gemCost || current.eventCoins < (product.coinCost ?? 0)) return current;
      const g = product.grant(current);
      if (g.gearItem && current.ownedGear.includes(g.gearItem)) return current;   // 한정 장비는 한 번만
      // 등반권은 보유 상한이 있다 — 넘치게 사면 보석만 사라진다
      if (g.towerTickets && current.towerTickets + g.towerTickets > TOWER_TICKET_MAX) return current;
      if (g.beatTickets && current.beatTicketsBought + g.beatTickets > BEAT_TICKET_MAX_BOUGHT) return current;   // 비트 시도권 보유 상한 (2026-10-28)
      grant = g;
      return {
        ...current,
        redGems: current.redGems - product.gemCost + (g.gems ?? 0),
        eventCoins: current.eventCoins - (product.coinCost ?? 0),
        sharedCoins: current.sharedCoins + (g.gold ?? 0),
        enhancementMaterials: current.enhancementMaterials + (g.materials ?? 0),
        expeditionSeals: current.expeditionSeals + (g.seals ?? 0),
        shoulderShards: current.shoulderShards + (g.shoulderShards ?? 0),
        allyShards: (() => {
          const out = { ...current.allyShards };
          if (g.allyShards) for (const id of owned) out[id] = (out[id] ?? 0) + g.allyShards;
          if (g.topTierShards) for (const id of ownedTop) out[id] = (out[id] ?? 0) + g.topTierShards;
          if (g.allyUnlock && !unlockNew) out[g.allyUnlock] = (out[g.allyUnlock] ?? 0) + GACHA.dupeShards[ALLY_RARITY[g.allyUnlock]];
          return out;
        })(),
        forgeTicketsPending: current.forgeTicketsPending + (g.forgeTickets ?? 0),
        towerTickets: Math.min(TOWER_TICKET_MAX, current.towerTickets + (g.towerTickets ?? 0)),
        beatTicketsBought: current.beatTicketsBought + (g.beatTickets ?? 0),
        idleBoostUntil: g.idleBoostHours ? Math.max(Date.now(), current.idleBoostUntil) + g.idleBoostHours * 3600 * 1000 : current.idleBoostUntil,
        weeklyEventBuys: { week, bought: { ...record.bought, [product.id]: bought + 1 } },
        ownedGear: g.gearItem ? [...new Set([...current.ownedGear, g.gearItem])] : current.ownedGear,
        lastContent: "titans",
      };
    });
    if (!grant) {
      if (product.grant(character).towerTickets) flash(`등반권은 ${TOWER_TICKET_MAX}장까지 가질 수 있습니다`);
      if (product.grant(character).beatTickets) flash(`산 비트 시도권은 ${BEAT_TICKET_MAX_BOUGHT}장까지 가질 수 있습니다`);
      return;
    }
    const g: EventGrant = grant;
    setCharacter(next);
    setRedGems(next.redGems);
    if (g.cores) setSave((prev) => ({ ...prev, skillInventory: { ...prev.skillInventory, skillCores: prev.skillInventory.skillCores + (g.cores ?? 0) } }));
    if (g.allyUnlock && unlockNew) {
      const uid = g.allyUnlock;
      setSave((prev) => ({ ...prev, heroes: { ...prev.heroes, [uid]: Math.max(1, prev.heroes[uid] ?? 0) } }));
      discover("ally", uid);
    }
    sfxSlotUnlock();
    flash(`${product.name} 구매: ${product.summary(next)}`);
  };

  const buyShardPack = async () => {
    const id = shardPackTarget;
    if (redGems < SHARD_PACK_GEMS || save.heroes[id] <= 0) return;
    sfxPurchase();
    const week = currentWeekKey();
    const next = await updateCharacterProgress(userHash, (current) => {
      const record = current.weeklyShardPacks.week === week ? current.weeklyShardPacks : { week, bought: {} };
      const bought = record.bought[id] ?? 0;
      if (bought >= SHARD_PACK_WEEKLY_LIMIT || current.redGems < SHARD_PACK_GEMS) return current;
      return {
        ...current,
        redGems: current.redGems - SHARD_PACK_GEMS,
        allyShards: { ...current.allyShards, [id]: (current.allyShards[id] ?? 0) + SHARD_PACK_AMOUNT },
        weeklyShardPacks: { week, bought: { ...record.bought, [id]: bought + 1 } },
      };
    });
    setCharacter(next);
    setRedGems(next.redGems);
    flash(`${HEROES.find((h) => h.id === id)?.name} 조각 +${SHARD_PACK_AMOUNT}`);
  };

  const buyIdleBooster = async () => {
    if (redGems < IDLE_BOOST_GEMS || character.idleBoostUntil > Date.now()) return;
    const next = await updateCharacterProgress(userHash, (current) =>
      current.redGems < IDLE_BOOST_GEMS || current.idleBoostUntil > Date.now()
        ? current
        : { ...current, redGems: current.redGems - IDLE_BOOST_GEMS, idleBoostUntil: Date.now() + 24 * 3600 * 1000 },
    );
    setCharacter(next);
    setRedGems(next.redGems);
    flash("방치 가속 24시간 시작: 산출 2배");
  };

  /** 상점 전용 동료(luna·volt) — 보석으로 ★1 확정 해금. 성급은 조각 파밍으로만. */
  const buyShopAlly = async (id: TitanHeroId) => {
    const gemCost = SHOP_ALLY_GEM_COST[id];
    const def = HEROES.find((h) => h.id === id);
    if (!def || gemCost === undefined || save.heroes[id] > 0 || redGems < gemCost) return;
    const next = await updateCharacterProgress(userHash, (current) => {
      const slots = partySlotCount(current.towerBestFloor, current.partyCap);
      return {
        ...current,
        redGems: Math.max(0, current.redGems - gemCost),
        allyStars: { ...current.allyStars, [id]: Math.max(1, current.allyStars[id]) },
        partyIds:
          current.partyIds.includes(id) || current.partyIds.length >= slots
            ? current.partyIds
            : [...current.partyIds, id],
      };
    });
    setCharacter(next);
    setRedGems(next.redGems);
    setSave((prev) => ({ ...prev, heroes: { ...prev.heroes, [id]: 1 } }));
    setAllyPulse((prev) => ({ ...prev, [id]: (prev[id] ?? 0) + 1 }));
    flash(`${def.name} 합류! (★1)`);
    discover("ally", id);
  };

  /**
   * 동료 소환 (확률형 재설계) — titans/gacha.ts 엔진. 풀은 현재 진행도 기준(상점 동료 제외),
   * 천장 60·10연 SR 보장·픽업 2배. 새 동료는 빈 슬롯이 있으면 자동 편성 — "뽑았는데 안 싸우는" 상황을 막는다.
   */
  /** 상점 유물 뽑기 — 재화마다 등급 확률이 다르다(2026-10-28: 골드 일반 ~ 영웅 · 강화석 희귀 ~ 신화 · 보석 영웅 ~ 초월) · 등급 안에서 균등 */
  const drawRelic = async (banner: RelicBanner, count: 1 | 10) => {
    const c = relicBannerCost(banner, saveRef.current.stage);
    const cost = count === 10 ? c.ten : c.single;
    const cur = banner;
    if (relicDrawRates(relicMerged(characterRef.current.relics, characterRef.current.relicSpare), banner).every((x) => x.rate === 0)) return;
    if (cur === "gold" && saveRef.current.gold < cost) { flash(`골드가 부족합니다 (필요 ${formatGold(cost)})`); return; }
    let got: RelicId[] = [];
    const next = await updateCharacterProgress(userHash, (current) => {
      const have = cur === "stone" ? current.enhancementMaterials : cur === "gem" ? current.redGems : Infinity;
      if (have < cost) return current;
      // 뽑은 조각은 남은 조각으로 — 강화 재료(3개 = ★ 한 단계, 유물 탭에서 강화)
      const d = drawRelicShards(relicMerged(current.relics, current.relicSpare), count, Math.random, banner);
      if (d.got.length === 0) return current;
      got = d.got;
      return { ...current, relicSpare: addRelicSpare(current.relicSpare, d.got), ...(cur === "stone" ? { enhancementMaterials: current.enhancementMaterials - cost } : cur === "gem" ? { redGems: current.redGems - cost } : {}) };
    });
    if (got.length === 0) { flash(cur === "stone" ? "강화석이 모자랍니다" : "보석이 모자랍니다"); return; }
    if (cur === "gold") setSave((prev) => ({ ...prev, gold: Math.max(0, prev.gold - cost) }));
    setCharacter(next);
    setRedGems(next.redGems);
    // 소환진 → 공개 (동료 소환과 같은 꼴 · 최고 등급 색 · 등급별 소리)
    const best = got.map((id) => relicDef(id).tier).sort((x, y) => TIERS.indexOf(y) - TIERS.indexOf(x))[0] ?? "N";
    setRelicSummoning({ tier: best, count: got.length });
    sfxRelicSummon();
    runSummon(() => {
      setRelicSummoning(null);
      sfxRelicReveal(best);
      setRelicDrawResult(got);
    });
  };

  /**
   * 유물 강화 (2026-11-09, 사용자: "유물 조각제가 너무 이상함 — 단순하게 갖으면 업그레이드 가능하게, 업그레이드 재료로") —
   * 남은 조각 3개로 ★+1(★0 이면 획득). "all" 이면 강화할 수 있는 만큼 모두. ★ 가 오르면 등급 소리 · 세트가 새로 켜지면 세트 안내
   */
  const upgradeRelics = async (target: RelicId | "all") => {
    const before = characterRef.current.relics;
    const ups: RelicId[] = [];
    const next = await updateCharacterProgress(userHash, (cur) => {
      let relics = cur.relics, spare = cur.relicSpare;
      ups.length = 0;
      for (const id of target === "all" ? RELICS.map((r) => r.id) : [target]) {
        for (let k = 0; k < (target === "all" ? RELIC_MAX_STAR : 1); k += 1) {
          const r = upgradeRelic(relics, spare, id);
          if (!r.ok) break;
          relics = r.state; spare = r.spare; ups.push(id);
        }
      }
      return ups.length > 0 ? { ...cur, relics, relicSpare: spare } : cur;
    });
    if (ups.length === 0) return;
    setCharacter(next);
    setRedGems(next.redGems);   // 강화로 상한에 막힌 유물의 남은 조각은 저장 정규화가 계열로 넘기거나 보석으로 돌려준다(normalizeRelicPair)
    const kinds = [...new Set(ups)];
    const top = kinds.map(relicDef).sort((x, y) => TIERS.indexOf(y.tier) - TIERS.indexOf(x.tier))[0];
    const setNow = [...new Set(kinds.map((x) => relicDef(x).family))].find((fam) => setActive(next.relics, fam) && !setActive(before, fam));
    sfxRelicReveal(top.tier);
    if (setNow) {
      showRewardPop("relic", `${RELIC_FAMILY_LABEL[setNow]} 세트 완성!`, top.name, `${RELIC_SET[setNow].name}: ${RELIC_SET[setNow].blurb}`, relicIconUrl(top.id));
    } else if (kinds.length === 1) {
      const stars = relicStars(next.relics, top.id);
      const gained = relicStars(before, top.id) === 0;
      showRewardPop("relic", gained ? "유물 획득!" : `유물 ${"★".repeat(stars)}`, top.name,
        `${relicStatText(top, stars)}${stars < RELIC_MAX_STAR ? ` · 다음 강화 조각 ${RELIC_SHARDS_PER_STAR}개` : " · 최대 ★5"}`, relicIconUrl(top.id));
    } else {
      showRewardPop("relic", `유물 ${ups.length}단계 강화`, `${top.name} 외 ${kinds.length - 1}종`,
        kinds.slice(0, 4).map((x) => `${relicDef(x).name} ★${relicStars(next.relics, x)}`).join(" · ") + (kinds.length > 4 ? " …" : ""), relicIconUrl(top.id));
    }
  };

  /** 상점 스킬 뽑기 (2026-10-28, 사용자: "스킬도 상점에서 돈으로 배울수 있게 동료, 유물처럼 이펙트") — 골드는 사냥터 저장, 보석은 진행도.
   *  뽑은 스킬은 스킬 카드로(사냥터 저장 setSave 로만 — 밖에서 저장에 쓰면 사냥터가 덮어쓴다) */
  const drawSkill = async (banner: SkillBanner, count: 1 | 10) => {
    const c = skillBannerCost(banner, saveRef.current.stage, saveRef.current.skillInventory);
    const cost = count === 10 ? c.ten : c.single;
    const inv = saveRef.current.skillInventory;
    if (skillDrawRates(inv, banner).every((x) => x.rate === 0)) { flash("이 뽑기의 스킬을 모두 최대 레벨까지 모았어요"); return; }
    if (banner === "gold" && saveRef.current.gold < cost) { flash(`골드가 부족합니다 (필요 ${formatGold(cost)})`); return; }
    if (banner === "gem") {
      let paid = false;
      const next = await updateCharacterProgress(userHash, (cur) => { if (cur.redGems < cost) return cur; paid = true; return { ...cur, redGems: cur.redGems - cost }; });
      if (!paid) { flash("보석이 모자랍니다"); return; }
      setCharacter(next);
      setRedGems(next.redGems);
    }
    const { got } = drawSkillCopies(saveRef.current.skillInventory, count, banner);
    if (got.length === 0) return;
    setSave((prev) => {
      const copies = { ...(prev.skillInventory.copies ?? {}) };
      for (const id of got) copies[id] = (copies[id] ?? 0) + 1;
      return { ...prev, gold: banner === "gold" ? Math.max(0, prev.gold - cost) : prev.gold, skillInventory: { ...prev.skillInventory, copies } };
    });
    // 소환진 → 공개 (동료 · 유물 소환과 같은 판 · 최고 등급 색 · 등급별 소리)
    const best = got.map((id) => SKILL_TIER[id]).sort((x, y) => TIERS.indexOf(y) - TIERS.indexOf(x))[0] ?? "N";
    setSkillSummoning({ tier: best, count: got.length });
    sfxRelicSummon();
    runSummon(() => {
      setSkillSummoning(null);
      sfxSkillTier(best);
      setSkillDrawResult(got);
    });
  };

  /** 스킬 카드 소진 — 안 배운 스킬은 1장으로 배우고(칸 한도는 그대로), 배운 스킬은 남은 카드를 모두 Lv 로. 장착 연출을 한 번 */
  const consumeSkillCard = (id: TitanSkillId) => {
    const def = SKILLS.find((x) => x.id === id);
    const inv = saveRef.current.skillInventory;
    if (!def || (inv.copies?.[id] ?? 0) <= 0) return;
    if (!inv.learned.includes(id)) {
      const inType = SKILLS.filter((x) => x.slot === def.slot && inv.learned.includes(x.id)).length;
      if (inType >= skillTypeCapacity) { flash(`${SLOT_LABEL[def.slot]} 보유 한도 ${skillTypeCapacity}개 · 캐릭터 레벨을 올리세요`); return; }
    }
    const r = consumeSkillCopies(inv, id);
    if (r.used <= 0) return;
    setSave((prev) => {
      const again = consumeSkillCopies(prev.skillInventory, id);
      if (again.used <= 0) return prev;
      // 카드로 배워도 SP 학습(learnSkill)처럼 그 칸에 바로 낀다(2026-11-19) — 예전엔 빈 칸일 때만 껴서, 찬 칸에선 장착 연출만 나오고 안 꼈다(학습 단추가 카드 우선이 되며 주 경로가 됐다)
      const equipped = again.learnedNow ? { ...again.inv.equipped, [def.slot]: id } : again.inv.equipped;
      return { ...prev, skillInventory: { ...again.inv, equipped } };
    });
    previewSkillEquip(id);
    flash(r.learnedNow ? `${def.name} 학습 · 카드 1장` : `${def.name} Lv.${r.inv.levels[id] ?? 1} · 카드 ${r.used}장 소진`, 1800);
  };

  const summonAlly = async (count: 1 | 10) => {
    const cost = count === 10 ? GACHA.tenCost : GACHA.singleCost;
    if (redGems < cost || gacha.entries.length === 0) return;
    const pulled =
      count === 10
        ? pullTen(gacha, save.heroes, Math.min(GACHA.pityLimit - 1, character.gachaPity), Math.random, character.gachaPulls === 0, FIRST_TEN_SSR, character.gachaLrPity)
        : (() => { const r = pullOnce(gacha, save.heroes, Math.min(GACHA.pityLimit - 1, character.gachaPity), Math.random, null, character.gachaLrPity); return { results: [r.result], pity: r.pity, lrPity: r.lrPity }; })();   // 옛 저장의 60 초과 카운터는 천장 직전으로
    // 높은 등급부터 빈 편성 칸에 — 첫 10연 전설이 맨 뒤에 나와 칸이 차서 못 들어가던 것(2026-10-22)
    const newIds = [...new Set(pulled.results.filter((r) => !r.duplicate).sort((x, y) => TIERS.indexOf(y.rarity) - TIERS.indexOf(x.rarity)).map((r) => r.id))];
    let paid = false;
    const next = await updateCharacterProgress(userHash, (current) => {
      if (current.redGems < cost) return current;
      paid = true;
      const slots = partySlotCount(current.towerBestFloor, current.partyCap);
      const stars = { ...current.allyStars };
      const shards = { ...current.allyShards };
      for (const r of pulled.results) {
        if (r.duplicate) shards[r.id] = (shards[r.id] ?? 0) + r.shards;
        else stars[r.id] = Math.max(1, stars[r.id] ?? 0);
      }
      const party = [...current.partyIds];
      // 빈 칸은 높은 등급부터 채운다(2026-10-28) — 풀에 동료가 다 들어가 10연에 새 동료가 많아져, 뽑은 순서대로면 첫 10연 전설이 칸이 없어 빠졌다
      for (const id of [...newIds].sort((x, y) => TIER_RANK[ALLY_RARITY[y]] - TIER_RANK[ALLY_RARITY[x]])) if (!party.includes(id) && party.length < slots) party.push(id);
      // 10연이면 비버 상자 1개 (economy/chests, 2026-10-13 P2)
      const withChest = count === 10 ? grantChest(current) : current;
      // 첫 10연 전설이 아직 못 여는 지역 동료면 출전 허가를 같이 — 뽑고 바로 같이 싸워 봐야 "4성 경험"
      const passes = pulled.results.filter((r) => r.fieldPass).map((r) => `field-pass:${r.id}`);
      const claimed = passes.length > 0 ? [...new Set([...withChest.claimedRewards, ...passes])] : withChest.claimedRewards;
      return { ...withChest, claimedRewards: claimed, redGems: current.redGems - cost, allyStars: stars, allyShards: shards, partyIds: party, gachaPity: pulled.pity, gachaLrPity: pulled.lrPity, gachaPulls: current.gachaPulls + count };
    });
    if (!paid) return;
    setCharacter(next);
    setRedGems(next.redGems);
    gachaOpenRef.current = true;
    for (const id of newIds) discover("ally", id);
    if (newIds.length > 0) {
      setSave((cur) => {
        const heroes = { ...cur.heroes };
        for (const id of newIds) heroes[id] = Math.max(1, heroes[id]);
        return { ...cur, heroes };
      });
      setAllyPulse((prev) => { const out = { ...prev }; for (const id of newIds) out[id] = (out[id] ?? 0) + 1; return out; });
    }
    // 사전 연출 (계획안 E): 소환진 1.2s — 색은 최종 최고 등급을 예고하되 30%는 한 단계 위로 페이크
    // 6등급 (2026-10-27) — 소환진 색은 최고 등급을 예고하되 30%는 한 단계 위로 페이크(초월은 페이크 없음)
    const order = TIERS;
    const best = pulled.results.map((r) => r.rarity).sort((a, b) => TIER_RANK[b] - TIER_RANK[a])[0] ?? "R";
    const fake = best !== "LR" && Math.random() < 0.3;
    const tease = fake ? order[Math.min(order.length - 1, TIER_RANK[best] + 1)] : best;
    setGachaSummoning({ tier: tease, count });
    sfxRelicSummon();   // 동료 소환진만 1.2초 무음이었다 · 공개도 등급과 무관한 소리였다 (2026-11-02)
    runSummon(() => {
      setGachaSummoning(null);
      setGachaRevealAll(false);
      if (count < GACHA_LAST_COUNT) {
        sfxRelicReveal(best);
        setGachaReveal(pulled.results);
        return;
      }
      // 10연은 가장 좋은 카드를 맨 뒤로 — 결과는 그대로, 보여 주는 순서만 바꾼다. 최고 등급 소리는 그 카드가 뒤집힐 때
      const at = pulled.results.findIndex((r) => r.rarity === best);
      sfxRelicReveal("R");
      gachaBestSfxRef.current = window.setTimeout(() => { gachaBestSfxRef.current = 0; sfxRelicReveal(best); }, (count - 1) * 180 + GACHA_LAST_PAUSE_MS + 350);
      setGachaReveal([...pulled.results.slice(0, at), ...pulled.results.slice(at + 1), pulled.results[at]]);
    });
  };

  /** 뽑기 결과 창 닫기 — 처음 얻은 영웅(SR) 이상이 있으면 높은 등급부터 한 명씩 소개(새 동료 소개) */
  const closeGachaReveal = () => {
    const fresh = [...new Set((gachaReveal ?? []).filter((r) => !r.duplicate && TIER_RANK[r.rarity] >= TIER_RANK.SR).sort((a, b) => TIER_RANK[b.rarity] - TIER_RANK[a.rarity]).map((r) => r.id))];
    setGachaReveal(null);
    if (fresh.length > 0) { setAllyShowcase({ ids: fresh, at: 0 }); sfxRelicReveal(ALLY_RARITY[fresh[0]]); }
  };
  const nextAllyShowcase = () => setAllyShowcase((cur) => {
    if (!cur || cur.at + 1 >= cur.ids.length) return null;
    sfxRelicReveal(ALLY_RARITY[cur.ids[cur.at + 1]]);
    return { ...cur, at: cur.at + 1 };
  });
  /** 성급 승급 — 조각 소비, 환생에도 보존되는 영구 성장 */
  const starUpAlly = async (id: TitanHeroId) => {
    const lv = save.heroes[id];
    const stars = effectiveStars(character.allyStars[id], lv);
    const cost = shardCostToNext(id, stars);
    if (lv <= 0 || cost === null || character.allyShards[id] < cost) return;
    const next = await updateCharacterProgress(userHash, (current) => {
      const cur = effectiveStars(current.allyStars[id], lv);
      const need = shardCostToNext(id, cur);
      if (need === null || current.allyShards[id] < need) return current;
      return {
        ...current,
        allyShards: { ...current.allyShards, [id]: current.allyShards[id] - need },
        allyStars: { ...current.allyStars, [id]: cur + 1 },
      };
    });
    setCharacter(next);
    sfxSlotUnlock();
    flash(`${HEROES.find((h) => h.id === id)?.name} ★${effectiveStars(next.allyStars[id], lv)} 승급!`);
  };

  /** 출전/벤치 토글 (§2) — 슬롯이 차 있으면 추가 불가, 파견 중 동료는 출전 불가 */
  const toggleParty = async (id: TitanHeroId) => {
    const onExpedition = character.expeditions.some((e) => e.allyId === id);
    if (onExpedition) return;
    // 개척 상한 게이트 — 소환으로 얻은 후반 동료가 Lv.1로 25스테이지를 건너뛰던 구멍을 막는다
    const def = HEROES.find((h) => h.id === id);
    if (def && !character.partyIds.includes(id) && !canFieldAlly(id, def.unlockStage, stageCeilingFor(character.pioneeredArea), character.claimedRewards)) {
      flash(`${def.name}: 나담 활쏘기로 STAGE ${def.unlockStage} 지역을 열어야 출전합니다.`);
      return;
    }
    const slots = partySlotCount(character.towerBestFloor, character.partyCap);
    const inParty = character.partyIds.includes(id);
    if (!inParty && character.partyIds.length >= slots) {
      flash(`출전 슬롯이 가득 찼습니다 (${slots}자리)`);
      return;
    }
    const next = await updateCharacterProgress(userHash, (current) => ({
      ...current,
      partyIds: current.partyIds.includes(id)
        ? current.partyIds.filter((p) => p !== id)
        : [...current.partyIds, id].slice(0, slots),
    }));
    setCharacter(next);
  };

  /** 파견 (§3) — 벤치 동료를 4/8/12시간 보내 등급·성급 비례 보상을 받는다 */
  const sendExpedition = async (id: TitanHeroId, hours: 4 | 8 | 12) => {
    if (
      save.heroes[id] <= 0 ||
      character.partyIds.includes(id) ||
      character.expeditions.length >= EXPEDITION_MAX ||
      character.expeditions.some((e) => e.allyId === id)
    )
      return;
    const endsAt = Date.now() + hours * 3600 * 1000;
    const next = await updateCharacterProgress(userHash, (current) =>
      current.expeditions.length >= EXPEDITION_MAX || current.expeditions.some((e) => e.allyId === id)
        ? current
        : {
            ...current,
            expeditions: [...current.expeditions, { allyId: id, endsAt, hours }],
          },
    );
    setCharacter(next);
    const name = HEROES.find((h) => h.id === id)?.name ?? "동료";
    setExpeditionSendPop((prev) => ({ allyId: id, hours, seq: (prev?.seq ?? 0) + 1 }));
    const slot = next.expeditions.findIndex((e) => e.allyId === id);
    if (slot >= 0) {
      void scheduleLocalNotification(
        NOTIFY_ID.expeditionBase + slot,
        "파견대 귀환",
        `${name} 파견대가 돌아왔습니다. 보상을 수령하세요!`,
        new Date(endsAt),
      );
    }
  };

  /** 완료된 파견 일괄 수령 — 보상 조각은 파견 간 동료 본인에게 쌓인다 */
  const claimExpeditions = async () => {
    const done = character.expeditions.filter((e) => e.endsAt <= Date.now());
    if (done.length === 0) return;
    sfxIdleClaim();
    const next = await updateCharacterProgress(userHash, (current) => {
      const finished = current.expeditions.filter((e) => e.endsAt <= Date.now());
      if (finished.length === 0) return current;
      const shards = { ...current.allyShards };
      let materials = 0;
      let gems = 0;
      finished.forEach((e) => {
        const stars = effectiveStars(current.allyStars[e.allyId], saveRef.current.heroes[e.allyId]);
        const reward = expeditionReward(e.allyId, stars, e.hours);
        shards[e.allyId] = (shards[e.allyId] ?? 0) + reward.shards;
        materials += reward.materials;
        gems += reward.gems;
      });
      return {
        ...current,
        allyShards: shards,
        enhancementMaterials: current.enhancementMaterials + materials,
        redGems: current.redGems + gems,
        expeditions: current.expeditions.filter((e) => e.endsAt > Date.now()),
      };
    });
    setCharacter(next);
    setRedGems(next.redGems);
    flash(`파견 ${done.length}건 귀환: 조각·강화석 수령 완료`);
    // 알림 정리: 전부 취소 후 아직 진행 중인 파견만 다시 예약 (슬롯 재배치)
    void cancelLocalNotification([NOTIFY_ID.expeditionBase, NOTIFY_ID.expeditionBase + 1]).then(() => {
      next.expeditions.forEach((e, slot) => {
        const name = HEROES.find((h) => h.id === e.allyId)?.name ?? "동료";
        void scheduleLocalNotification(
          NOTIFY_ID.expeditionBase + slot,
          "파견대 귀환",
          `${name} 파견대가 돌아왔습니다. 보상을 수령하세요!`,
          new Date(e.endsAt),
        );
      });
    });
  };

  /** 동료 스킨 구매 — 확정 구매, 구매 즉시 자동 장착 */
  const buyAllySkin = async (skinId: string) => {
    const def = ALLY_SKINS[skinId];
    // J: 픽업 동료의 스킨은 20% 할인 — 가격은 구매 시점의 픽업 목록으로 확정
    const price = skinPrice(skinId, gacha.pickups);
    if (!def || price === null || character.ownedAllySkins.includes(skinId) || redGems < price) return;
    const next = await updateCharacterProgress(userHash, (current) =>
      current.ownedAllySkins.includes(skinId) || current.redGems < price
        ? current
        : {
            ...current,
            redGems: current.redGems - price,
            ownedAllySkins: [...current.ownedAllySkins, skinId],
            equippedAllySkins: { ...current.equippedAllySkins, [def.ally]: skinId },
          },
    );
    setCharacter(next);
    setRedGems(next.redGems);
    setAllyPulse((prev) => ({ ...prev, [def.ally]: (prev[def.ally] ?? 0) + 1 }));
    flash(`${def.name} 스킨 장착!`);
  };

  /** 스킨 장착/해제 토글 */
  const toggleAllySkin = async (allyId: TitanHeroId, skinId: string) => {
    if (!character.ownedAllySkins.includes(skinId)) return;
    const next = await updateCharacterProgress(userHash, (current) => {
      const equipped = { ...current.equippedAllySkins };
      if (equipped[allyId] === skinId) delete equipped[allyId];
      else equipped[allyId] = skinId;
      return { ...current, equippedAllySkins: equipped };
    });
    setCharacter(next);
  };

  /** 비트 커스텀 구매·장착 — 소유는 진행도 저장에 (비트 메뉴의 커스텀 상점과 같은 아이템) */
  const buyBeatCustom = async (item: BeatShopItem) => {
    const owned = ownsBeatItem(character.beatCosmetics, item);
    if (!owned && redGems < item.cost) return;
    const next = await updateCharacterProgress(userHash, (current) => {
      if (ownsBeatItem(current.beatCosmetics, item)) return { ...current, beatCosmetics: equipBeatItem(current.beatCosmetics, item) };
      if (current.redGems < item.cost) return current;
      return { ...current, redGems: current.redGems - item.cost, beatCosmetics: grantBeatItem(current.beatCosmetics, item) };
    });
    setCharacter(next);
    setRedGems(next.redGems);
    flash(owned ? `비트 수련에 ${item.name} 장착` : `${item.name} 구매, 비트 수련에 장착`);
  };

  /** 무기 외형 구매 — 확정 구매, 즉시 장착 */
  /** 펫 바로 부화 (2026-10-28) — 붉은 보석. 장착 펫이 없으면 바로 장착 */
  const buyPet = async (pid: PetId) => {
    sfxPurchase();
    const price = PET_GEM_PRICE[pid];
    if ((character.pets[pid] ?? 0) > 0 || redGems < price) return;
    const next = await updateCharacterProgress(userHash, (current) =>
      (current.pets[pid] ?? 0) > 0 || current.redGems < price
        ? current
        : { ...current, redGems: current.redGems - price, pets: { ...current.pets, [pid]: 1 }, activePet: current.activePet || pid },
    );
    setCharacter(next);
    setRedGems(next.redGems);
    flash(`${PET_DEFS[pid].name} ${isShopPet(pid) ? "데려왔다" : "부화"}! 주인공 곁에서 같이 사냥한다`);
  };
  const equipPetShop = async (pid: PetId) => {
    if ((character.pets[pid] ?? 0) <= 0) return;
    const next = await updateCharacterProgress(userHash, (current) => ({ ...current, activePet: current.activePet === pid ? "" : pid }));
    setCharacter(next);
    flash(next.activePet === pid ? `${PET_DEFS[pid].name} 장착` : `${PET_DEFS[pid].name} 해제`);
  };
  /** 펫 시트 동행 펫 간식(2026-12-18) — 도감과 같은 값(titans/pets feedPet) */
  const feedPetHere = async (pid: PetId) => {
    const next = await updateCharacterProgress(userHash, (current) => feedPet(current, pid));
    setCharacter(next);
    if ((next.pets[pid] ?? 0) > (character.pets[pid] ?? 0)) flash(`${PET_DEFS[pid].name} Lv.${next.pets[pid]} — ${PET_DEFS[pid].desc} ${petEffectLabel(pid, next.pets[pid], petStageOf(next.petStages, pid))}`);
  };
  /** 펫 진화(2026-12-31, titans/pets evolvePet) — 상한 레벨 · 넘은 층 · 강화석을 보고 한 단계 */
  const evolvePetHere = async (pid: PetId) => {
    const best = ladderBest();
    const next = await updateCharacterProgress(userHash, (current) => evolvePet(current, pid, best));
    setCharacter(next);
    const st = petStageOf(next.petStages, pid);
    if (st > petStageOf(character.petStages, pid)) flash(`${PET_DEFS[pid].name}이(가) ${PET_STAGE_LABEL[st]} ${petName(pid, st)}(으)로 자랐어요! 이제 Lv.${petLevelCap(st)} 까지 · ${PET_DEFS[pid].desc} ${petEffectLabel(pid, next.pets[pid] ?? 0, st)}`, 2600);
  };
  // 무기 세트 파츠 (2026-11-04, equipment/gearSets) — 빈 칸이면 산 것을 바로 낀다
  // 장비 합성 (equipment/gearSets mergeGear) — 가진 파츠 + 그 등급 몫의 여분(2 ~ 5개) = 한 등급 위. id 없으면 모두 합성. 대장간 허브 합성 탭(ui/Smithy)이 부른다
  const mergeGearPiece = async (id?: GearItemId) => {
    const next = await updateCharacterProgress(userHash, (c) => {
      if (id) { const r = mergeGear(id, c.ownedGear, c.gearTiers, c.gearCopies); return r ? { ...c, gearTiers: r.tiers, gearCopies: r.copies } : c; }
      const all = mergeAllGear(c.ownedGear, c.gearTiers, c.gearCopies);
      return all.merged > 0 ? { ...c, gearTiers: all.tiers, gearCopies: all.copies } : c;
    });
    if (JSON.stringify(next.gearTiers) === JSON.stringify(character.gearTiers)) return;   // 합성할 게 없었다
    setCharacter(next);
    sfxPurchase();
    if (id) flash(`${gearItemName(id)} 합성! ${gearTierLabel(gearTierOf(next.gearTiers, id))} · ${gearItemEffectText(id, next.gearSetLevels[id] ?? 0, gearTierOf(next.gearTiers, id))}`);
    else flash(`모두 합성! · ${gearSetSummary(next.equippedGear, weaponKindRef.current, next.gearSetLevels, next.gearTiers)}`);
  };
  const buyGear = async (ids: GearItemId[], price: number, label: string) => {
    const missing = ids.filter((id) => !character.ownedGear.includes(id));
    // 가진 파츠 한 개를 다시 사면 여분(합성 재료, 2026-11-20) — 세트 묶음 값은 빠진 것만 산다
    const copyOf = ids.length === 1 && missing.length === 0 && !isLimitedGear(ids[0]) && nextGearTier(gearTierOf(character.gearTiers, ids[0])) !== null ? ids[0] : null;
    if ((missing.length === 0 && !copyOf) || redGems < price) return;
    sfxPurchase();
    if (copyOf) {
      const next = await updateCharacterProgress(userHash, (c) => (c.redGems < price || !c.ownedGear.includes(copyOf) ? c : { ...c, redGems: c.redGems - price, gearCopies: { ...c.gearCopies, [copyOf]: (c.gearCopies[copyOf] ?? 0) + 1 } }));
      setCharacter(next);
      setRedGems(next.redGems);
      const have = next.gearCopies[copyOf] ?? 0, need = gearMergeCopies(gearTierOf(next.gearTiers, copyOf));
      flash(have >= need ? `${label} 여분 ${have}개, 대장간 합성 탭에서 합칠 수 있습니다` : `${label} 여분 ${have}/${need}`);
      return;
    }
    const next = await updateCharacterProgress(userHash, (c) => {
      if (c.redGems < price || ids.every((id) => c.ownedGear.includes(id))) return c;
      const eq = { ...c.equippedGear };
      for (const id of ids) if (!eq[gearItemSlot(id)]) eq[gearItemSlot(id)] = id;
      return { ...c, redGems: c.redGems - price, ownedGear: [...new Set([...c.ownedGear, ...ids])], equippedGear: eq };
    });
    setCharacter(next);
    setRedGems(next.redGems);
    flash(`${label} 구매! 장비 성장에서 끌어다 낄 수 있어요`);
  };
  // 탈것 (2026-11-03, titans/mounts) — 펫과 같은 길
  const buyMount = async (mid: MountId) => {
    const price = MOUNT_DEFS[mid].gemPrice;
    if ((character.mounts[mid] ?? 0) > 0 || redGems < price) return;
    sfxPurchase();
    let carried = 1;
    const next = await updateCharacterProgress(userHash, (current) => {
      if ((current.mounts[mid] ?? 0) > 0 || current.redGems < price) return current;
      carried = mountLevelFromStones(mid, current.mountStones);   // 탈것에 쓴 강화석(한 값)으로 닿는 레벨부터 — 갈아타도 묻히지 않게 (2026-12-22 봇 피드백 3/7-3)
      return { ...current, redGems: current.redGems - price, mounts: { ...current.mounts, [mid]: carried }, activeMount: current.activeMount || mid };
    });
    setCharacter(next);
    setRedGems(next.redGems);
    flash(carried > 1
      ? `${MOUNT_DEFS[mid].name} 구매! 가장 키운 탈것만큼 Lv.${carried} 부터`
      : `${MOUNT_DEFS[mid].name} 구매! 주인공이 타고 다닌다`);
  };
  const equipMount = async (mid: MountId) => {
    if ((character.mounts[mid] ?? 0) <= 0) return;
    const next = await updateCharacterProgress(userHash, (current) => ({ ...current, activeMount: current.activeMount === mid ? "" : mid }));
    setCharacter(next);
    flash(next.activeMount === mid ? `${MOUNT_DEFS[mid].name} 장착` : `${MOUNT_DEFS[mid].name} 내림`);
  };
  const upgradeMount = async (mid: MountId) => {
    const cost = mountUpgradeCost(mountLevel(character.mounts, mid), mid, character.mountStones);
    if (cost === null || character.enhancementMaterials < cost) return;
    sfxUpgrade();
    const next = await updateCharacterProgress(userHash, (current) => {
      // 모자란 몫만 내고 탈것 강화석(한 값)에 더한다 — 가진 탈것 레벨은 저장 정규화가 이 값으로 다시 센다
      const lv = mountLevel(current.mounts, mid), c = mountUpgradeCost(lv, mid, current.mountStones);
      return c === null || current.enhancementMaterials < c ? current : { ...current, enhancementMaterials: current.enhancementMaterials - c, mountStones: current.mountStones + c, mounts: { ...current.mounts, [mid]: lv + 1 } };
    });
    setCharacter(next);
    flash(`${MOUNT_DEFS[mid].name} Lv.${next.mounts[mid] ?? 0}`);
  };
  const buyWeaponSkin = async (skinId: string) => {
    const def = WEAPON_SKINS[skinId];
    if (!def || character.ownedWeaponSkins.includes(skinId) || redGems < def.gemCost) return;
    const next = await updateCharacterProgress(userHash, (current) =>
      current.ownedWeaponSkins.includes(skinId) || current.redGems < def.gemCost
        ? current
        : {
            ...current,
            redGems: current.redGems - def.gemCost,
            ownedWeaponSkins: [...current.ownedWeaponSkins, skinId],
            equippedWeaponSkin: skinId,
          },
    );
    setCharacter(next);
    setRedGems(next.redGems);
    sfxPurchase();
    flash(`${def.name} 장착: 다음 몬스터부터 적용`);   // 외형도 다음 몬스터(서브 스테이지)부터(2026-10-28)
  };

  const toggleWeaponSkin = async (skinId: string) => {
    if (!character.ownedWeaponSkins.includes(skinId)) return;
    const next = await updateCharacterProgress(userHash, (current) => ({
      ...current,
      equippedWeaponSkin: current.equippedWeaponSkin === skinId ? "" : skinId,
    }));
    setCharacter(next);
    flash(next.equippedWeaponSkin ? `${WEAPON_SKINS[skinId]?.name ?? "외형"} 장착 · 다음 몬스터부터` : "무기 외형 해제 · 다음 몬스터부터");   // 장비 탈부착은 다음 몬스터(서브 스테이지)부터(2026-10-28)
  };

  /** 칭호 구매 — 표시 칭호가 없으면 자동 장착 */
  const buyTitle = async (titleId: string) => {
    const def = TITLES[titleId];
    if (!def || character.ownedTitles.includes(titleId) || redGems < def.gemCost) return;
    sfxPurchase();
    const next = await updateCharacterProgress(userHash, (current) =>
      current.ownedTitles.includes(titleId) || current.redGems < def.gemCost
        ? current
        : {
            ...current,
            redGems: current.redGems - def.gemCost,
            ownedTitles: [...current.ownedTitles, titleId],
            activeTitle: current.activeTitle || titleId,
          },
    );
    setCharacter(next);
    setRedGems(next.redGems);
    flash(`칭호 「${def.name}」 획득`);
  };

  /** 재화 팩 — 수량이 진행도 비례(goldPackAmount)라 어느 시점에도 유의미하다 */
  const buyGoldPack = async () => {
    if (redGems < GEM_PACK.goldPackCost) return;
    const amount = goldPackAmount(character);
    const next = await updateCharacterProgress(userHash, (current) =>
      current.redGems < GEM_PACK.goldPackCost
        ? current
        : { ...current, redGems: current.redGems - GEM_PACK.goldPackCost },
    );
    if (next.redGems === redGems) return;
    setCharacter(next);
    setRedGems(next.redGems);
    setSave((prev) => ({ ...prev, gold: prev.gold + amount }));
    flash(`황금 보급 상자 개봉: +${goldG(amount)}`);
  };

  const buyMaterialPack = async () => {
    if (redGems < GEM_PACK.materialPackCost) return;
    const next = await updateCharacterProgress(userHash, (current) =>
      current.redGems < GEM_PACK.materialPackCost
        ? current
        : {
            ...current,
            redGems: current.redGems - GEM_PACK.materialPackCost,
            enhancementMaterials: current.enhancementMaterials + GEM_PACK.materialPackAmount,
          },
    );
    setCharacter(next);
    setRedGems(next.redGems);
    flash(`강화석 상자 개봉: +${GEM_PACK.materialPackAmount}`);
  };

  // 스킬 코어 상자·파견 즉시 완료권은 BM 간결화로 뺐다 (2026-10-08) — 코어는 성문 방어·시즌 패스, 파견은 기다리는 콘텐츠

  const buyHero = (id: TitanHeroId) => {
    const def = HEROES.find((h) => h.id === id);
    if (!def) return;
    // 2026-10-28 스테이지 해금 없음 — 골드 소환 값(baseCost, 후반 동료일수록 비싸다)이 곧 문이다
    const lv = save.heroes[id];
    // 소환(0→1)은 항상 1레벨 — 일괄 수량은 레벨업에만 적용된다
    const quote =
      lv === 0
        ? { count: save.gold >= heroUpgradeCost(def, 0) ? 1 : 0, cost: heroUpgradeCost(def, 0) }   // 카드에 보이는 값과 같게(2026-11-13 — 예전엔 원가 baseCost 를 받았다)
        : bulkUpgradeQuote((l) => heroUpgradeCost(def, l), lv, save.gold, buyAmount);
    if (quote.count === 0) return;
    sfxUpgrade();
    setSave((prev) => ({
      ...prev,
      gold: prev.gold - quote.cost,
      heroes: { ...prev.heroes, [id]: prev.heroes[id] + quote.count },
    }));
    // 레벨업은 DPS 전후를 같이 (2026-10-22 "효과가 안 보이는 강화" 피하기)
    const stars = starMultiplier(effectiveStars(character.allyStars[id], Math.max(1, lv + quote.count)));
    flash(lv === 0 ? `${def.name} 소환!` : `${def.name} Lv.${lv + quote.count}${quote.count > 1 ? ` (+${quote.count})` : ""} · 전투력 ${formatPowerChange(heroDps(def, lv) * stars, heroDps(def, lv + quote.count) * stars)}`);
    if (lv === 0) discover("ally", id);
    if (lv === 0) {
      setAllyPulse((prev) => ({ ...prev, [id]: (prev[id] ?? 0) + 1 }));
      pushFxAt("ally", id, 0.5, 0.5, 36, 58, def.hue);
      // 첫 소환은 빈 슬롯에 자동 출전 — 소환했는데 안 싸우는 상황을 막는다.
      // 도감(§7) 보유 판정용 ★1 기록도 여기서 함께 남긴다.
      void updateCharacterProgress(userHash, (current) => {
        const slots = partySlotCount(current.towerBestFloor, current.partyCap);
        return {
          ...current,
          allyStars: { ...current.allyStars, [id]: Math.max(1, current.allyStars[id] ?? 0) },
          partyIds:
            current.partyIds.includes(id) || current.partyIds.length >= slots
              ? current.partyIds
              : [...current.partyIds, id],
        };
      }).then(setCharacter);
    }
  };

  /**
   * 스킬 발동 연출 (2026-10-06, 사용자: "스킬이 현재 모험가 기준으로 발동되는지 구분이 안되 이팩트나 데미지를 실제 모험가가 쓰는걸로 보이게") —
   * 예전엔 화면 고정 좌표(56%, 44%)에 폭발이 터지고 숫자가 아무 데나 떠 누가 쓴 기술인지 읽히지 않았다.
   * 시전 순간 영웅·몬스터·동료의 실제 위치를 재서 영웅 → 몬스터로 날아가고(빛 원소·관통은 빛줄기), 몬스터에서 터지며 숫자에 스킬 이름이 붙는다.
   * 동료 강화는 영웅 → 동료 연결선. transform·opacity 만 움직인다(기기 실측: box-shadow·filter 애니메이션이 FPS 를 깎았다).
   */
  const castGeometry = () => {
    const field = fieldRef.current;
    if (!field) return null;
    const fr = field.getBoundingClientRect();
    const hero = field.querySelector(".titans-hero .titans-hero-facing")?.getBoundingClientRect() ?? field.querySelector(".titans-hero")?.getBoundingClientRect();
    const mon = field.querySelector(".titans-monster")?.getBoundingClientRect();
    if (!hero || !mon || fr.width === 0) return null;
    const allies = [...field.querySelectorAll(".titans-allies .titan-ally-art")].map((el) => {
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2 - fr.left, y: r.top + r.height * 0.45 - fr.top };
    });
    return {
      hx: hero.left + hero.width * 0.62 - fr.left, hy: hero.top + hero.height * 0.42 - fr.top,
      mx: mon.left + mon.width * 0.42 - fr.left, my: mon.top + mon.height * 0.5 - fr.top,
      clientMx: mon.left + mon.width * 0.42, clientMy: mon.top + mon.height * 0.38,
      allies,
    };
  };
  const spawnShot = (kind: SkillShot["kind"], skill: TitanSkillId, element: string, x: number, y: number, tx = x, ty = y, big = false, delayMs = 0) => {
    const id = ++shotIdRef.current;
    const dx = tx - x, dy = ty - y;
    const shot: SkillShot = { id, kind, skill, element, x, y, dx, dy, ang: (Math.atan2(dy, dx) * 180) / Math.PI, len: Math.hypot(dx, dy), big };
    const add = () => {
      setShots((prev) => [...prev.slice(lowFxRef.current ? -3 : -7), shot]);
      window.setTimeout(() => setShots((prev) => prev.filter((s) => s.id !== id)), kind === "impact" ? 620 : kind === "aura" ? 760 : 520);
    };
    if (delayMs > 0) window.setTimeout(add, delayMs); else add();
  };
  /** 시동기·마무리는 원소 투사체, 빛·관통은 빛줄기 — 명중 시각(ms) */
  const SHOT_TRAVEL_MS = 230;

  /** 무기 바꾸기 (2026-10-27) — 장착만 바꾸고, 스킬 세트는 아래 효과가 맞바꾼다(대장간에서 바꿔도 같은 길) */
  const equipWeapon = (k: WeaponKind) => {
    if (wantedWeaponKind === k) return;
    weaponTechRef.current = 0;
    // 다음 몬스터(서브 스테이지)부터 든다(2026-10-28) — 지금 몬스터와 싸우는 동안엔 무기가 바뀌지 않는다
    // 캐릭터 고정 무기(titans/weapons CHARACTER_WEAPON, 2026-12-18)면 저장이 그 무기로 되돌린다 — 바뀌지 않은 까닭을 말한다
    void updateCharacterProgress(userHash, (c) => ({ ...c, equippedWeaponKind: k })).then((next) => { setCharacter(next); flash(next.equippedWeaponKind !== k ? `이 캐릭터는 ${WEAPON_LABEL[next.equippedWeaponKind]}만 씁니다. 다른 무기는 ${CHARACTER_LABEL.default}로 쓰세요.` : `다음 몬스터부터 ${WEAPON_LABEL[k]} 장착 · ${weaponStatText(k)}`, 2400); });
  };
  // 무기별 스킬 세트 — 지금 세트(loadoutKind)를 그 무기에 맡기고, 장착 무기에 맡겨 둔 세트를 꺼낸다(처음이면 지금 세트 그대로)
  useEffect(() => {
    if (!ready) return;
    const inv = saveRef.current.skillInventory;
    const from = inv.loadoutKind;
    if (from === weaponKind) return;
    setSave((prev) => {
      const cur = prev.skillInventory;
      if (cur.loadoutKind === weaponKind) return prev;
      const loadouts = cur.loadoutKind ? { ...(cur.loadouts ?? {}), [cur.loadoutKind]: { ...cur.equipped } } : { ...(cur.loadouts ?? {}) };
      const stored = loadouts[weaponKind];
      return { ...prev, skillInventory: { ...cur, loadouts, loadoutKind: weaponKind, equipped: stored && Object.keys(stored).length ? { ...stored } : { ...cur.equipped } } };
    });
  }, [ready, weaponKind]);

  /** 세트 파츠 강화 — 공용 코인 + 강화석 */
  const enhanceGearItem = (id: GearItemId) => {
    void updateCharacterProgress(userHash, (c) => {
      const lv = c.gearSetLevels[id] ?? 0, cost = gearSetEnhanceCost(lv);
      if (!cost || c.sharedCoins < cost.coins || c.enhancementMaterials < cost.materials || !c.ownedGear.includes(id)) return c;
      return { ...c, sharedCoins: c.sharedCoins - cost.coins, enhancementMaterials: c.enhancementMaterials - cost.materials, gearSetLevels: { ...c.gearSetLevels, [id]: lv + 1 } };
    }).then((next) => {
      setCharacter(next); sfxUiTap();
      const lv = next.gearSetLevels[id] ?? 0;
      // +3 · +6 · +9 — 룬 홈이 열린다(equipment/gearRunes). 강화 한 번이 '숫자 +1' 로 끝나지 않게
      if (canHoldRunes(id) && lv % 3 === 0 && runeSocketCount(lv) > runeSocketCount(lv - 1)) { flash(`${gearItemName(id)} +${lv} · 룬 홈 ${runeSocketCount(lv)}칸이 열렸어요! 눌러서 룬을 새겨요`, 2400, true); setRunePop((n) => n + 1); return; }
      flash(`${gearItemName(id)} +${lv} · ${gearSetSummary(next.equippedGear, weaponKindRef.current, next.gearSetLevels, next.gearTiers)}`);
    });
  };
  // 룬 새기기 (2026-11-17) — 홈을 열면(강화석) 후보 셋 · 하나 고른다 · 다시 뽑기(강화석). 후보는 저장에 남고 뽑을 때마다 runeRolls 가 늘어 같은 후보가 다시 안 나온다
  const [runePop, setRunePop] = useState(0);
  const openRuneOffer = (id: GearItemId, socket: number) => {
    void updateCharacterProgress(userHash, (c) => {
      if (!c.ownedGear.includes(id) || !canHoldRunes(id) || socket >= runeSocketCount(c.gearSetLevels[id] ?? 0) || c.runeOffer) return c;
      if (c.enhancementMaterials < RUNE_OPEN_COST.materials || c.sharedCoins < RUNE_OPEN_COST.coins) return c;
      const rolls = (c.runeRolls ?? 0) + 1;
      return { ...c, enhancementMaterials: c.enhancementMaterials - RUNE_OPEN_COST.materials, sharedCoins: c.sharedCoins - RUNE_OPEN_COST.coins, runeRolls: rolls, runeOffer: rollRuneOffer(id, socket, rolls, userHash) };
    }).then((next) => { setCharacter(next); sfxUiTap(); });
  };
  const rerollRuneOffer = () => {
    void updateCharacterProgress(userHash, (c) => {
      if (!c.runeOffer || c.enhancementMaterials < RUNE_REROLL_COST.materials || c.sharedCoins < RUNE_REROLL_COST.coins) return c;
      const rolls = (c.runeRolls ?? 0) + 1;
      return { ...c, enhancementMaterials: c.enhancementMaterials - RUNE_REROLL_COST.materials, sharedCoins: c.sharedCoins - RUNE_REROLL_COST.coins, runeRolls: rolls, runeOffer: rollRuneOffer(c.runeOffer.id, c.runeOffer.socket, rolls, userHash) };
    }).then((next) => { setCharacter(next); sfxUiTap(); });
  };
  const pickRune = (i: number) => {
    void updateCharacterProgress(userHash, (c) => {
      if (!c.runeOffer || !c.runeOffer.cands[i]) return c;
      return { ...c, gearRunes: engraveRune(c.gearRunes, c.runeOffer, i), runeOffer: null };
    }).then((next) => {
      setCharacter(next); sfxUiTap();
      const off = character.runeOffer, cut = off?.cands[i];
      if (!off || !cut) return;
      const res = runeResonance(next.gearRunes[off.id]);
      if (res) { flash(`공명! ${gearItemName(off.id)}: ${RUNE_DEF[res].name} 셋, 룬 효과 ×1.5`, 2600, true); setRunePop((n) => n + 1); return; }
      flash(`${RUNE_GRADE_LABEL[cut.grade]} ${RUNE_DEF[cut.rune].name}을 새겼어요 · ${runeEffectsText(gearRuneEffects(next.gearRunes, next.equippedGear, next.gearSetLevels))}`, 2200);
    });
  };
  const closeRuneOffer = () => { void updateCharacterProgress(userHash, (c) => ({ ...c, runeOffer: null })).then((next) => setCharacter(next)); };
  /** 상위 동료 시그니처 컷인 — 동료마다 9초 · 아무 동료든 3초 · 스킬 시전 연출 뒤 1.5초는 쉰다(네 명 · ×2 배속에서 도배되지 않게) */
  const showAllyCut = (id: TitanHeroId, move: string) => {
    const now = performance.now(), at = allyCutAtRef.current;
    if (now - at.global < 3000 || now - at.skill < 1500 || now - (at.by[id] ?? -1e9) < 9000) return;
    at.global = now; at.by[id] = now;
    const seq = now;
    setAllyCut({ id, tier: ALLY_RARITY[id], move, seq });
    if (import.meta.env.DEV) ((window as unknown as { __allyCutLog?: unknown[] }).__allyCutLog ??= []).push({ t: now, id, tier: ALLY_RARITY[id], move });
    window.setTimeout(() => setAllyCut((cur) => (cur?.seq === seq ? null : cur)), ALLY_RARITY[id] === "LR" ? 1500 : 1300);
  };
  /** 시전 등급 연출 (ui/tiers.css) — 폭발은 몬스터 가운데서, 신화 · 초월은 길게. 못 재면 전장 가운데 */
  const fireTierFx = (id: TitanSkillId, seq: number) => {
    const fr = fieldRef.current?.getBoundingClientRect();
    const m = fieldRef.current?.querySelector(".titans-monster .titan-monster-art")?.getBoundingClientRect();
    const hasM = !!fr && !!m && fr.width > 0 && m.width > 0;
    const x = hasM ? ((m.left + m.width / 2 - fr.left) / fr.width) * 100 : 50, y = hasM ? ((m.top + m.height / 2 - fr.top) / fr.height) * 100 : 55;
    const tier = SKILL_TIER[id];
    setTierFx({ id, tier, seq, x, y });
    allyCutAtRef.current.skill = performance.now();
    window.setTimeout(() => setTierFx((cur) => (cur?.seq === seq ? null : cur)), tier === "LR" ? 1400 : tier === "UR" ? 1250 : 1100);
    sfxSkillTier(tier);
  };

  /** 손맛 판정(슬롯 · 고유 · 탈것 스킬이 같이 쓴다) — 판정 글자 끝에 얻은 보상 "+N%" 를 붙인다(2026-12-30 라이브 점검 1번: 손으로 누를 이유가 화면에 안 보였다).
   *  강화 기술은 그 몫이 지속 시간이다 */
  const judgeCtl = (ctlKind: CtlKind | undefined, ctl: CtlInput | undefined, now: number): CtlResult => {
    const res = judgeCtlRaw(ctlKind, ctl, now);
    return res.text && res.mult > 1 ? { ...res, text: `${res.text} +${Math.round((res.mult - 1) * 100)}%` } : res;
  };
  const judgeCtlRaw = (ctlKind: CtlKind | undefined, ctl: CtlInput | undefined, now: number): CtlResult => {
    if (ctl && ctlKind === "charge") return gradeCharge(ctl.hold);
    if (ctl && ctlKind === "aim" && ctl.aim) return gradeLine(topdownRef.current?.laneCount(ctl.aim, "aim") ?? 0, "aim");
    if (ctl && ctlKind === "dash") return gradeLine(topdownRef.current?.laneCount(ctl.aim, "dash") ?? 0, "dash");
    // 반격 — 대장 예고 · 몬스터 웅크림 중이면 맞을 공격을 비켜 서며 쏘니 완벽, 아니면 쏘는 줄에 걸린 마릿수
    if (ctl && ctlKind === "counter") return topdownRef.current?.threatened() || monsterActionRef.current === "prepare" ? { grade: "perfect", mult: 1 + CTL_MAX, text: "반격!" } : gradeLine(topdownRef.current?.laneCount(ctl.aim, "counter") ?? 0, "counter");
    if (ctlKind === "parry") { const res = gradeParry(monsterActionRef.current); if (res.grade === "perfect") parryUntilRef.current = now + 700; return res; }
    return { grade: "none", mult: 1 };
  };
  /** ctl = 손으로 누른 조작(누른 시간 · 끈 방향, titans/topdown/skillControl). 자동 시전 · 키보드 클릭은 없다 → 손맛 보상 없음(×1) */
  const castSkill = (id: TitanSkillId, ctl?: CtlInput) => {
    const def = SKILLS.find((s) => s.id === id);
    if (!def) return;
    if (!save.skillInventory.learned.includes(id) || save.skillInventory.equipped[def.slot] !== id || def.slot === "passive") return;
    if (!usableSkillSlots(save.skillInventory.equipped, skillCapRef.current).includes(def.slot)) return;   // 상한 밖(쉬는 칸)
    if (cdsRef.current[id] > 0) return;
    const now = performance.now();
    // 손맛 판정 — 위에서 보기에서만(옆 보기엔 조준 띠 · 박자 고리가 없다). 보상은 이 한 번만 최대 +30%: 피해(때리는 기술) 또는 지속 시간(강화 기술)
    const ctlKind = topView && ctl ? ctlFor(id, weaponKindRef.current) : undefined;
    // 검 · 창은 때리는 스킬을 대상 곁에서만(끌어서 쓰는 돌진은 몸이 날아가니 예외) — 멀면 쿨을 쓰지 않고 까닭을 띄운다
    const hitSkill = SKILL_EFFECTS[id].kind === "hit" || SKILL_EFFECTS[id].kind === "execute";
    if (hitSkill && ctlKind !== "dash" && topdownRef.current && !topdownRef.current.canSkill(true)) return;
    const ctlRes0 = judgeCtl(ctlKind, ctl, now);
    const chargeRefund = ctlKind === "charge" && ctlRes0.grade === "perfect";   // 완벽 모으기 = 쿨타임 30% 덜(skillControl CHARGE_PERFECT_CD)
    const ctlRes = chargeRefund && ctlRes0.text ? { ...ctlRes0, text: `${ctlRes0.text}, 쿨 −${Math.round(CHARGE_PERFECT_CD * 100)}%` } : ctlRes0;
    const ctlPower = ctl && ctlKind === "charge" ? Math.min(1, ctl.hold / CHARGE_FULL) : undefined;
    setSkillVisual(id);
    window.setTimeout(() => setSkillVisual((active) => (active === id ? null : active)), 820);
    fireTierFx(id, now);
    const visualKind: FxBurst["kind"] = def.slot === "starter" ? "strike" : def.slot === "finisher" ? "warcry" : def.element === "fire" ? "clone" : "crit";
    // 효과 숫자는 titans/skills.ts 한 곳에서 온다. 레벨 = ×(1+0.05/Lv), 힐러 축복 = 쿨 −10%/명
    const level = Math.max(1, save.skillInventory.levels[id] ?? 1);
    const mult = skillLevelMult(level);
    const effect = SKILL_EFFECTS[id];
    const kitPassive = passiveTotals(save.skillInventory.learned, save.skillInventory.equipped, save.skillInventory.levels, characterRef.current.ownedCharacters);   // 캐릭터 패시브 — 스킬 피해 · 쿨 (2026-12-18)
    // 스킬 × 캐릭터 조합(titans/skillCombo, 2026-12-18) — 타격 스킬은 무기 결대로 나눠 터진다
    const twist = WEAPON_TWIST[weaponKindRef.current];
    const comboText = comboLabel(weaponKindRef.current, effect.kind === "hit" || effect.kind === "execute");
    setCds((prev) => ({ ...prev, [id]: def.cooldownSec * partyRoleEffects(characterRef.current.partyIds).cooldownMult * saveRef.current.huntMods.cooldownMul * WEAPON_EFFECTS[weaponKindRef.current].skillCdMul * (1 - kitPassive.skillCd) * (chargeRefund ? 1 - CHARGE_PERFECT_CD : 1) }));   // × 지팡이 (2026-10-27)
    const geo = castGeometry();
    topdownRef.current?.cast(id, def.element, ctlKind || comboText || hitSkill ? { close: hitSkill, aim: ctl?.aim ?? null, power: ctlPower, grade: ctlRes.grade, manual: !!ctl, text: [ctlRes.text, comboText].filter(Boolean).join(" · ") || undefined } : undefined);   // 위에서 보기 — 스킬마다 순서표(titans/topdown/skillFx.ts)
    // 위치를 못 재면(전장이 아직 안 그려짐) 예전 고정 위치 폭발로 — 잴 수 있으면 영웅에서 나가는 연출만 (2026-10-06)
    if (!geo) pushFx(visualKind, 56, 44, def.element === "fire" ? 18 : def.element === "wind" ? 185 : def.element === "earth" ? 75 : def.element === "light" ? 48 : 330);
    const ALLY_BUFF: TitanSkillId[] = ["stoneGuard", "thunderLink", "warcry"];
    if (geo) {
      // 영웅 발밑 원소 오라 — 누가 시전했는지
      spawnShot("aura", id, def.element, geo.hx, geo.hy + 28);
      if (effect.kind === "hit" || effect.kind === "execute") {
        const beam = id === "pierce";   // 빛 스킬도 이제 탄 그림(proj-light) — 빛줄기는 관통 찌르기만 (2026-10-21)
        spawnShot(beam ? "beam" : "shot", id, def.element, geo.hx, geo.hy, geo.mx, geo.my, def.slot === "finisher");
        spawnShot("impact", id, def.element, geo.mx, geo.my, geo.mx, geo.my, def.slot === "finisher", SHOT_TRAVEL_MS);
      }
      if (ALLY_BUFF.includes(id)) geo.allies.forEach((a, i) => spawnShot("link", id, def.element, geo.hx, geo.hy, a.x, a.y, false, 60 + i * 50));
    }
    // 지속은 배속만큼 실시간이 줄어 쿨타임과 대칭 — ×2가 업타임을 2배로 만들던 버그 제거
    const durMs = buffDurationMs(def, level, saveRef.current.battleSpeed) * (effect.kind === "buff" ? ctlRes.mult : 1);   // 강화 기술의 손맛 보상 = 지속 시간
    const bossOnlyBurn = effect.kind === "buff" && !!effect.bossOnly;
    // 버프는 연장만 한다 — 짧은 버프가 긴 버프를 잘라먹지 않게 (물수제비 스텝이 붉은 달 난타를 1초 줄이던 문제)
    const applyBuff = (kind: BuffKind, value: number) => {
      // 빙결은 [깊은 얼음]·루나 결박만큼 길다. [열충격] — 불타는 적을 얼리면 탭 피해 ×6 폭발 (사냥 강화 콤보)
      const freezeMul = kind === "freeze" ? saveRef.current.huntMods.freezeMul * allyFeatureEffects(characterRef.current.partyIds).freezeMul : 1;
      const until = now + durMs * freezeMul * (kind === "war" ? 1 + kitPassive.warSec : 1);   // × 천상 장군 패시브(고무 지속, 2026-12-28)
      // 열충격 (2026-12-07, 성장 검토 P1 "조합 하나를 되살린다") — 예전엔 사냥 강화 카드(꺼짐)가 있어야 했고, 불꽃 장작 타 · 얼음 물방울이 둘 다 시동기라
      //   함께 낄 수 없었다. 이제 얼음 물방울은 연계 A 칸이고, 화상 중에 얼리든 언 적을 태우든 어느 순서로든 터진다
      if ((kind === "freeze" && now < buffsRef.current.burnUntil) || (kind === "burn" && now < buffsRef.current.freezeUntil)) {
        applyDamage(computeTapHit().base * (saveRef.current.huntMods.thermalShock ? 9 : 6), true, { source: "skill", label: "열충격 연계!", skill: id, delayMs: 200 });
        pushFxAt("burst", "monster", 0.45, 0.45, 70, 40, 18, 0, "fire");
      }
      setBuffSource((prev) => (prev[kind] === id ? prev : { ...prev, [kind]: id }));
      setBuffs((b) => {
        switch (kind) {
          case "crit": return { ...b, critUntil: Math.max(b.critUntil, until), critBonus: value };
          case "clone": return { ...b, cloneUntil: Math.max(b.cloneUntil, until), cloneMult: value };
          case "war": return withWarPart(b, id, value, until, now);
          case "haste": return { ...b, hasteUntil: Math.max(b.hasteUntil, until), hasteMult: value };
          case "freeze": return { ...b, freezeUntil: Math.max(b.freezeUntil, until) };
          case "burn": return { ...b, burnUntil: Math.max(b.burnUntil, until), burnPerSec: value, burnBossOnly: bossOnlyBurn };
        }
      });
    };
    if (effect.kind === "hit" || effect.kind === "execute") {
      playAttackAnim();
      if (!geo) {
        if (def.slot === "starter") pushFxAt("slash", "hero", 0.95, 0.5, 30, 40);
        else pushFxAt("warcry", "monster", 0.45, 0.5, 58, 42, def.element === "fire" ? 18 : 210);
      }
      const { dmg, base } = computeTapHit();
      const low = effect.kind === "execute" && hpRef.current < (specialRef.current ? specialHp(specialRef.current, saveRef.current.stage) : monsterHp(saveRef.current.stage, bossRef.current)) * 0.3;
      const hitMult = effect.kind === "execute" ? (low ? effect.lowMult : effect.mult) : effect.mult;
      const one = dmg * hitMult * mult * ctlRes.mult * skillBoostRef.current * (1 + kitPassive.skillDmg) * (twist.bossMul && (bossRef.current || specialRef.current) ? twist.bossMul : 1);
      applyDamage(one * twist.first, true, { source: "skill", clientX: geo?.clientMx, clientY: geo?.clientMy, label: topView ? undefined : def.name, skill: id, delayMs: geo ? SHOT_TRAVEL_MS : 0 });
      twist.extra.forEach((m, n) => applyDamage(one * m, true, { source: "skill", clientX: geo?.clientMx, clientY: geo?.clientMy, label: n === 0 ? twist.name : undefined, skill: id, delayMs: (geo ? SHOT_TRAVEL_MS : 0) + twist.gapMs * (n + 1) }));
      if (twist.burn) applyBuff("burn", base * twist.burn.perSec * mult);
      if (effect.kind === "hit" && effect.buff) {
        applyBuff(effect.buff, effect.buff === "burn" ? base * (effect.buffValue ?? 0) * mult : (effect.buffValue ?? 1) * mult);
      }
      if (!topView) flash(low ? `${def.name} · 처형!` : `${def.name}!`);
      return;
    }
    if (effect.kind === "buff") {
      // 강화도 모험가가 시전한다 — 예전엔 버프를 걸 때 영웅이 가만히 있어 누가 건 기술인지 읽히지 않았다 (2026-10-06)
      playAttackAnim();
      const value =
        effect.buff === "burn" ? computeTapHit().base * effect.value * mult
        : effect.buff === "haste" ? effect.value
        : effect.buff === "crit" ? Math.min(0.85, effect.value * mult)
        : effect.value * mult;
      applyBuff(effect.buff, value);
      if (!topView) flash(`${def.name} · ${BUFF_LABEL[effect.buff]}!`);
    }
  };

  /** 캐릭터 고유 스킬 (2026-12-09, 사용자: "영구스킬도 하나씩 각자") — 장착 캐릭터 것 하나가 전투 중 쿨마다 저절로. 효과는 titans/characterKit,
   *  탄 · 오라 그림은 look 슬롯 스킬 것을 빌린다(위에서 보기 연출은 2026-12-15부터 캐릭터마다 따로 — skillFx "u:<캐릭터>").
   *  처형은 시전 순간의 HP 로 정한다(슬롯 처형처럼 아끼지 않는다 — 쿨이 짧다) */
  const castUnique = (ctl?: CtlInput) => {
    const charId = characterRef.current.activeCharacter || "default";
    const sk = characterKit(charId).skill;
    const look = SKILLS.find((s) => s.id === sk.look);
    if (!look) return;
    // 캐릭터 패시브(2026-12-28) — 고유 스킬 피해 · 쿨, 고무 지속, 회복량
    const cp = characterPassiveTotals(characterRef.current.ownedCharacters);
    // 검 · 창의 때리는 고유 스킬은 대상 곁에서만(끌어서 쓰는 돌진은 예외) — 멀면 쿨을 쓰지 않는다
    if (sk.mult && !(topView && ctl && specialCtl("unique", characterWeapon(charId) ?? weaponKindRef.current) === "dash") && topdownRef.current && !topdownRef.current.canSkill(true)) return;
    uniqueCdRef.current = sk.cooldownSec * (1 - cp.uniqueCd);
    uniqueWaitRef.current = 0;
    const now = performance.now();
    const geo = castGeometry();
    // 손맛(2026-12-28) — 캐릭터 무기 결대로 돌진 · 조준 · 반격 · 모으기. 피해 · 회복 · 고무 지속에 한 번만 곱한다
    const ctlKind = topView && ctl ? specialCtl("unique", characterWeapon(charId) ?? weaponKindRef.current) : undefined;
    const ctlRes = judgeCtl(ctlKind, ctl, now), cm = ctlRes.mult;
    playAttackAnim();
    topdownRef.current?.cast(`u:${charId}`, look.element, { sfx: sk.look, close: !!sk.mult, ...(ctl ? { aim: ctl.aim, manual: true, grade: ctlRes.grade, power: ctlKind === "charge" ? Math.min(1, ctl.hold / CHARGE_FULL) : undefined, move: ctlKind === "dash" || ctlKind === "counter" ? ctlKind : undefined, text: ctlRes.text } : {}) });   // 위에서 보기 — 캐릭터마다 따로 그린 순서표(소리는 빌린 스킬 갈래)
    if (geo) spawnShot("aura", sk.look, look.element, geo.hx, geo.hy + 28);
    if (sk.mult) {
      if (geo) {
        spawnShot("shot", sk.look, look.element, geo.hx, geo.hy, geo.mx, geo.my);
        spawnShot("impact", sk.look, look.element, geo.mx, geo.my, geo.mx, geo.my, false, SHOT_TRAVEL_MS);
      } else pushFxAt("slash", "hero", 0.95, 0.5, 30, 40);
      const hpMax = specialRef.current ? specialHp(specialRef.current, saveRef.current.stage) : monsterHp(saveRef.current.stage, bossRef.current);
      const low = !!sk.lowMult && hpRef.current < hpMax * 0.3;
      // 캐릭터마다 다른 고유 스킬(2026-12-18, 사용자: "캐릭터마다 특성 스킬 모두 다르게") — 연타 · 확정 치명 · 대장 배율
      const m = low ? sk.lowMult ?? sk.mult : bossRef.current || specialRef.current ? sk.bossMult ?? sk.mult : sk.mult;
      const hits = (sk.hits ?? 1) > 1 ? (sk.hits ?? 1) + cp.hitsUp : 1;   // 흑기 장군 패시브(연타 스킬 +타, 2026-12-28)
      for (let h = 0; h < hits; h += 1) {
        const { dmg } = computeTapHit(!!sk.critHit);
        applyDamage(dmg * m * (1 + cp.uniqueDmg) * cm, true, { source: "skill", clientX: geo?.clientMx, clientY: geo?.clientMy, label: topView || h > 0 ? undefined : sk.name, skill: sk.look, delayMs: (geo ? SHOT_TRAVEL_MS : 0) + h * 140 });
      }
    }
    if (sk.cdCut) { const cut = sk.cdCut; setCds((prev) => { const next = { ...prev }; for (const k of Object.keys(next) as TitanSkillId[]) next[k] = Math.max(0, next[k] - cut); return next; }); }
    if (sk.war) {
      const war = 1 + (sk.war - 1) * (1 + cp.warPow), until = now + ((sk.warSec ?? 6) * (1 + cp.warSec) * cm * 1000) / Math.max(1, saveRef.current.battleSpeed);   // × 약초 무녀 패시브(고무 세기, 2026-12-28)
      setBuffs((b) => withWarPart(b, `char:${charId}`, war, until, now));
    }
    const hpBefore = partyHpRef.current;
    if (sk.heal) {
      partyHpRef.current = Math.min(1, partyHpRef.current + sk.heal * (1 + cp.healGain) * cm);
      setPartyHp(partyHpRef.current);
    }
    if (geo && (sk.war || sk.heal)) geo.allies.forEach((a, i) => spawnShot("link", sk.look, look.element, geo.hx, geo.hy, a.x, a.y, false, 60 + i * 50));
    if (import.meta.env.DEV) {
      // 개발 훅 — 고유 스킬 실검사가 읽는다. 고무는 상태가 반영된 뒤(다음 렌더) 값을 적는다
      const entry: Record<string, unknown> = { t: now, id: charId, name: sk.name, hpBefore, partyHp: partyHpRef.current, ctl: ctlKind ?? null, grade: ctlRes.grade, mult: cm };
      ((window as unknown as { __huntUniqueLog?: unknown[] }).__huntUniqueLog ??= []).push(entry);
      window.setTimeout(() => { entry.war = warMultAt(buffsRef.current, performance.now()); }, 300);
    }
    if (!topView) flash(`${sk.name}!`);
  };

  // 탈것 고유 스킬(2026-12-21, 사용자: "탑승했을때 펫트마다 고유 스킬 추가" · "몽골 기마궁술 스킬?") — 캐릭터 고유 스킬과 같은 길(탭 한 방 × mult · 회복 · 공격 버프)
  const castMount = (ctl?: CtlInput) => {
    const mid = characterRef.current.activeMount;
    if (!mid || !isMountId(mid)) return;
    const sk = MOUNT_SKILLS[mid], look = SKILLS.find((s) => s.id === sk.look);
    if (!look) return;
    const cp = characterPassiveTotals(characterRef.current.ownedCharacters);   // 캐릭터 패시브(2026-12-28) — 탈것 스킬 피해 · 쿨, 고무 지속, 회복량
    mountCdRef.current = sk.cooldownSec * (1 - cp.mountCd);
    mountWaitRef.current = 0;
    const now = performance.now(), geo = castGeometry();
    // 손맛(2026-12-28) — 탈것은 모두 돌진: 끌어서 말을 몰면 지나간 줄의 마릿수만큼
    const ctlKind = topView && ctl ? specialCtl("mount") : undefined;
    const ctlRes = judgeCtl(ctlKind, ctl, now), cm = ctlRes.mult;
    topdownRef.current?.cast(`m:${mid}`, look.element, { sfx: sk.look, text: [sk.name, ctlRes.text].filter(Boolean).join(" · "), ...(ctl ? { aim: ctl.aim, manual: true, grade: ctlRes.grade, move: "dash" as const } : {}) });
    if (geo) { spawnShot("shot", sk.look, look.element, geo.hx, geo.hy, geo.mx, geo.my); spawnShot("impact", sk.look, look.element, geo.mx, geo.my, geo.mx, geo.my, false, SHOT_TRAVEL_MS); }
    for (let h = 0, hits = (sk.hits ?? 1) > 1 ? (sk.hits ?? 1) + cp.hitsUp : 1; h < hits; h += 1) {
      const { dmg } = computeTapHit(false);
      applyDamage(dmg * sk.mult * (1 + cp.mountSkillDmg) * cm, true, { source: "skill", clientX: geo?.clientMx, clientY: geo?.clientMy, label: topView || h > 0 ? undefined : sk.name, skill: sk.look, delayMs: (geo ? SHOT_TRAVEL_MS : 0) + 120 + h * 130 });
    }
    if (sk.war) { const war = 1 + (sk.war - 1) * (1 + cp.warPow), until = now + ((sk.warSec ?? 6) * (1 + cp.warSec) * cm * 1000) / Math.max(1, saveRef.current.battleSpeed); setBuffs((b) => withWarPart(b, `mount:${mid}`, war, until, now)); }
    if (sk.heal && !partyDownRef.current) { partyHpRef.current = Math.min(1, partyHpRef.current + sk.heal * (1 + cp.healGain) * cm); setPartyHp(partyHpRef.current); }
    if (!topView) flash(`${sk.name}!`);
  };

  useEffect(() => {
    castSkillRef.current = castSkill;
    castUniqueRef.current = castUnique;
    castMountRef.current = castMount;
  });


  // 긴급 의뢰 (2026-11-11, titans/urgent.ts) — 오늘 첫 사냥이면 현상범 하나. 열리는 층에 닿은 뒤부터 · 대결 중엔 붙이지 않는다(자정을 넘겨도 싸우던 의뢰가 지워지지 않게)
  const urgentUnlocked = Math.max(save.bestStage, character.titanBestStage) >= URGENT_OPEN_STAGE;
  const urgentDay = dateKey();
  const urgentLoginIssued = save.urgent.day === urgentDay && save.urgent.issued.login !== undefined;
  useEffect(() => {
    if (!ready || !urgentUnlocked || urgentLoginIssued || specialFight) return;
    setSave((prev) => { const urgent = issueUrgent(prev.urgent, "login", Date.now(), urgentDay); return urgent === prev.urgent ? prev : { ...prev, urgent }; });
  }, [ready, urgentUnlocked, urgentLoginIssued, specialFight, urgentDay]);
  const urgentNow = ready ? activeUrgent(save.urgent, nowTick, urgentDay) : null;
  // 승급전 — 다음 등급 문턱에 닿았으면 (titans/promotion.ts)
  const promoNext = ready && canChallengeRank(character.heroRank, Math.max(save.bestStage, character.titanBestStage)) ? nextHeroRank(character.heroRank) : null;
  // 승급전 알림 칸 — 알림 줄 두 자리 중 하나에 놓인다(아래 battle-alert-stack)
  const promoAlert = promoNext && !boss && !specialFight && !dismissedAlerts.includes(`promo:${promoNext.rank}`) && ladderOpen("promotion", Math.max(character.titanBestStage, save.bestStage)) ? (
      <button type="button" className="battle-alert reward promo-alert" onClick={() => setPromoOpen(true)}>
        <small>승급전</small><b>{promoNext.title} 도전</b><i>›</i>
      </button>
  ) : null;
  const urgentNone = urgentNow === null;
  // 마감이 지나면 전단도 닫는다 — 열린 채 두면 다음 의뢰가 붙는 순간 전단이 저절로 뜬다
  useEffect(() => { if (urgentNone) setUrgentOpen(false); }, [urgentNone]);
  // 균열 계단 (titans/riftClimb.ts) — 이벤트 센터 균열 탭의 '도전' 이 사냥터로 데려와 전단을 연다
  useEffect(() => {
    const openClimb = () => { setNavPopup(null); setTab("sword"); setClimbOpen(true); };
    window.addEventListener(CLIMB_OPEN_EVENT, openClimb);
    return () => window.removeEventListener(CLIMB_OPEN_EVENT, openClimb);
  }, []);

  // 이벤트 센터가 저장을 바꾸면 루틴 보드·추천이 즉시 따라온다 · 1초 틱은 워밍업 타이머용
  useEffect(() => {
    const refresh = () => void loadEventSave(userHash).then(setEvents);
    window.addEventListener("dodgebullets:events-changed", refresh);
    const tick = window.setInterval(() => setNowTick(Date.now()), 1000);
    return () => {
      window.removeEventListener("dodgebullets:events-changed", refresh);
      window.clearInterval(tick);
    };
  }, [userHash]);

  // 온보딩(§8) 자동 진행 — 조건(Stage 5 / 첫 개척 / Stage 10)을 채우면 다음 단계로.
  // 단계 4(이벤트·상점)는 조건이 아니라 "첫 방치 정산" 행위로만 오른다 (claimIdle 참조).
  useEffect(() => {
    if (!ready || character.onboardingStep >= 4) return;
    const target = onboardingTargetStep(character);
    if (target <= character.onboardingStep) return;
    void updateCharacterProgress(userHash, (current) => {
      const next = onboardingTargetStep(current);
      return next > current.onboardingStep ? { ...current, onboardingStep: next } : current;
    }).then((next) => {
      setCharacter(next);   // 알림은 사다리 쪽 하나만(아래 ladderSeen)
      if (next.onboardingStep >= 1) trackOnce("tutorial_complete", { stage: next.titanBestStage });   // 코치(첫 안내)가 끝나는 5층
    });
  }, [ready, character, userHash]);

  // 운영 지표 "첫 강화" — 무기 숙련 · 동료 레벨 합이 처음 오른 순간(▲강화 · 훈련 · 레벨업 · 자동 어느 길이든). 설치마다 한 번
  const growthSeenRef = useRef<number | null>(null);
  useEffect(() => {
    if (!ready) return;
    const g = save.equipmentTraining.weaponMastery + Object.values(save.heroes).reduce((a, b) => a + b, 0);
    if (growthSeenRef.current !== null && g > growthSeenRef.current) trackOnce("hunt_upgrade", { stage: save.stage });
    growthSeenRef.current = g;
  }, [ready, save.equipmentTraining.weaponMastery, save.heroes, save.stage]);

  const learnSkill = async (id: TitanSkillId) => {
    const def = SKILLS.find((skill) => skill.id === id);
    if (!def || save.skillInventory.learned.includes(id)) return;
    const learnedInType = SKILLS.filter((skill) => skill.slot === def.slot && save.skillInventory.learned.includes(skill.id)).length;
    if (learnedInType >= skillTypeCapacity) { flash(`${def.slot} 보유 한도 ${skillTypeCapacity}개 · 캐릭터 레벨을 올리세요`); return; }
    if (save.skillInventory.skillCores < def.learnCoreCost || skillPoints < def.learnSpCost) { flash("스킬 포인트 또는 코어가 부족합니다"); return; }
    // 화면 먼저 (2026-11-24, verify-gacha '배우면 바로 장착 컷인 1.5초' 가 1.85~2.2초로 실패) — 예전엔 진행도 저장(큐 → 읽기 → 옛 키 합치기 → 쓰기)이
    // 끝난 뒤에야 배움 · 장착 · 컷인을 보였다. 저장은 이벤트 루프를 대여섯 번 건너는데, 전장 틱 렌더가 메인 스레드를 꽉 채우면 한 번에 ~110ms 씩 밀려
    // 누른 뒤 2초 가까이 아무 반응이 없었다(토스 WebView 는 브리지 응답이 늦으면 더 길다). 이제 앞에서 확인한 값으로 바로 반영하고 저장은 뒤에서 —
    // 저장이 거절하면(다른 화면이 그새 SP 를 썼다 · 저장소를 못 읽었다) 그때만 되돌린다. 빨리 두 번 눌러도 배움이 먼저 반영돼 두 번 깎이지 않는다
    const prevInSlot = save.skillInventory.equipped[def.slot];
    setSkillPoints((sp) => sp - def.learnSpCost);
    setSave((prev) => ({ ...prev, skillInventory: { ...prev.skillInventory, learned: [...prev.skillInventory.learned, id], levels: { ...prev.skillInventory.levels, [id]: 1 }, equipped: { ...prev.skillInventory.equipped, [def.slot]: id }, skillCores: prev.skillInventory.skillCores - def.learnCoreCost } }));
    flash(`${def.name} 학습 완료`);
    previewSkillEquip(id);   // 배우면 바로 그 칸에 끼워진다 — 장착 연출도 같이
    let paid = false;
    const progress = await updateCharacterProgress(userHash, (current) => {
      if (current.skillPoints < def.learnSpCost) return current;
      paid = true;
      return { ...current, skillPoints: current.skillPoints - def.learnSpCost, lastContent: "titans" };
    }).catch(() => null);
    if (progress && paid) { setSkillPoints(progress.skillPoints); return; }
    // 되돌림 — 이 스킬만 빼고(그새 다른 변경은 둔다) 칸은 원래 것으로, 코어는 돌려준다
    setSave((prev) => {
      const inv = prev.skillInventory;
      if (!inv.learned.includes(id)) return prev;
      return { ...prev, skillInventory: { ...inv, learned: inv.learned.filter((x) => x !== id), levels: Object.fromEntries(Object.entries(inv.levels).filter(([k]) => k !== id)) as typeof inv.levels, equipped: inv.equipped[def.slot] === id ? { ...inv.equipped, [def.slot]: prevInSlot } : inv.equipped, skillCores: inv.skillCores + def.learnCoreCost } };
    });
    if (progress) setSkillPoints(progress.skillPoints);
    else setSkillPoints((sp) => sp + def.learnSpCost);
    setEquipFx(null);
    setSkillVisual((active) => (active === id ? null : active));
    flash(progress ? "스킬 포인트가 부족합니다" : "스킬을 배우지 못했습니다. 다시 눌러 주세요.");
  };

  /** 장착 미리보기 — 시전 연출만(컷인 · 등급 빛 · 원소 오라 · 소리). 피해 · 쿨타임 · 버프는 없다 */
  const previewSkillEquip = (id: TitanSkillId) => {
    const def = SKILLS.find((s) => s.id === id);
    if (!def) return;
    const seq = performance.now();
    setEquipFx({ id, seq });
    window.setTimeout(() => setEquipFx((cur) => (cur?.seq === seq ? null : cur)), 1200);
    setSkillVisual(id);
    window.setTimeout(() => setSkillVisual((active) => (active === id ? null : active)), 820);
    fireTierFx(id, seq);
    const geo = castGeometry();
    if (geo) spawnShot("aura", id, def.element, geo.hx, geo.hy + 28);
    else pushFx(def.slot === "starter" ? "strike" : def.slot === "finisher" ? "warcry" : def.element === "fire" ? "clone" : "crit", 56, 44, def.element === "fire" ? 18 : def.element === "wind" ? 185 : def.element === "earth" ? 75 : def.element === "light" ? 48 : 330);
  };

  const toggleSkill = (id: TitanSkillId) => {
    const def = SKILLS.find((skill) => skill.id === id);
    if (!def || !save.skillInventory.learned.includes(id)) return;
    // 칸이 0레벨이면 장착할 수 없다 — 비트 수련을 뺀 뒤(2026-12-18)엔 사냥터 층으로 연다(idle.SLOT_STAGE_LEVELS)
    const equippedNow = save.skillInventory.equipped[def.slot] === id;
    if (!equippedNow && !qaOpen && slotLevels(character)[def.slot] <= 0) {
      const beatSkill = BEAT_SKILL_BY_SLOT[def.slot];
      flash(BEAT_ON ? `연습실에서 ${SKILL_LABEL[beatSkill]} 숙련 5를 먼저 올리세요` : `사냥터 ${SLOT_STAGE_LEVELS[def.slot][0]}층에서 이 칸이 열려요`);
      return;
    }
    // 쓰는 스킬 수 상한 — 빈 칸에 새로 끼우면 하나가 늘어난다(같은 칸 바꿔 끼우기는 그대로)
    if (!equippedNow && def.slot !== "passive" && !save.skillInventory.equipped[def.slot] && usableSkillSlots(save.skillInventory.equipped, skillCap).length >= skillCap) {
      const nx = nextActiveCapStage(huntBest);
      flash(`지금은 스킬 ${skillCap}개까지 씁니다. 낀 스킬을 빼거나 ${nx ? `STAGE ${nx}에서 한 칸 더 열립니다` : "같은 칸 스킬과 바꿔 끼우세요"}`, 2600);
      return;
    }
    if (!equippedNow) previewSkillEquip(id);
    setSave((prev) => ({ ...prev, skillInventory: { ...prev.skillInventory, equipped: { ...prev.skillInventory.equipped, [def.slot]: prev.skillInventory.equipped[def.slot] === id ? undefined : id } } }));
  };

  const upgradeSkill = (id: TitanSkillId) => {
    const def = SKILLS.find((skill) => skill.id === id);
    const level = save.skillInventory.levels[id];
    const cost = skillGoldUpgradeCost(level);
    if (!def || !save.skillInventory.learned.includes(id) || level >= def.maxLevel || save.gold < cost) return;
    sfxUpgrade();
    setSave((prev) => ({
      ...prev,
      gold: prev.gold - cost,
      skillInventory: { ...prev.skillInventory, levels: { ...prev.skillInventory.levels, [id]: level + 1 } },
    }));
    flash(`${def.name} Lv.${level + 1}`);
  };

  /** L 보상형 광고 — 자리 상태를 확인하고, 광고(또는 광고 제거 보유)면 보상을 적용한 뒤 카운터를 올린다 */
  const [adBusy, setAdBusy] = useState(false);
  const watchAd = async (placement: AdPlacement, apply: () => void) => {
    if (adBusy) return;
    const today = new Date().toLocaleDateString("sv-SE");
    const availability = rewardedAvailability(characterRef.current, placement, today);
    if (availability === "none") return;
    setAdBusy(true);
    trackEvent("ad_start", { placement });
    try {
      const ok = availability === "free" ? true : await showRewarded(placement);
      if (!ok) { flash("광고를 끝까지 보지 않아 보상이 적용되지 않았습니다"); return; }
      trackEvent("ad_complete", { placement });
      const next = await updateCharacterProgress(userHash, (current) => consumeAdReward(current, placement, today));
      setCharacter(next);
      apply();
    } finally {
      setAdBusy(false);
    }
  };
  const buyAdBooster = () => watchAd("booster4h", () => {
    void updateCharacterProgress(userHash, (current) => ({ ...current, idleBoostUntil: Math.max(Date.now(), current.idleBoostUntil) + BOOSTER_AD_HOURS * 3600 * 1000 })).then((next) => { setCharacter(next); flash(`방치 가속 ${BOOSTER_AD_HOURS}시간: 산출 2배`); });
  });
  const retryBossWithAd = () => watchAd("bossRetry", () => { bossRetryBonusRef.current = BOSS_RETRY_BONUS_SEC; flash(`다음 보스 도전 제한시간 +${BOSS_RETRY_BONUS_SEC}초`); });
  /** 게르 식사(2027-01-02, progression/mealBuff) — 무료 1일 1회 + 광고 연장, idleBoostUntil과 같은 배선 */
  const claimMealFree = () => {
    const today = new Date().toLocaleDateString("sv-SE");
    if (characterRef.current.mealFreeClaimDate === today) return;
    void updateCharacterProgress(userHash, (current) =>
      current.mealFreeClaimDate === today
        ? current
        : { ...current, mealBuffUntil: Math.max(Date.now(), current.mealBuffUntil) + MEAL_FREE_HOURS * 3600 * 1000, mealFreeClaimDate: today },
    ).then((next) => { setCharacter(next); flash(`식사 완료! 전투력 +20% · ${MEAL_FREE_HOURS}시간`); });
  };
  const extendMealWithAd = () => watchAd("mealBuff", () => {
    void updateCharacterProgress(userHash, (current) => ({ ...current, mealBuffUntil: Math.max(Date.now(), current.mealBuffUntil) + MEAL_AD_HOURS * 3600 * 1000 })).then((next) => { setCharacter(next); flash(`식사 버프 +${Math.round(MEAL_AD_HOURS * 60)}분 연장`); });
  });

  /** 실결제(₩) — 어댑터가 검증한 구매만 지급. 미연동 환경에서는 안내 토스트만 */
  const buyPaidProduct = async (productId: string) => {
    if (claimingProduct) return;
    // 결제 흐름은 하나 — QA 빌드 테스트 모드면 무료 테스트 지급, 아니면 스토어 (payments/store.purchaseProduct)
    setClaimingProduct(productId);
    try {
      const result = await purchaseProduct(userHash, productId);
      if (result.status === "pending") { flash("결제 확인 중입니다. 확인되면 자동으로 지급됩니다."); return; }
      if (result.status === "unavailable") { flash(paidStoreNote()); return; }
      if (result.status === "cancelled" || !result.progress) return;
      if (result.status === "duplicate") { flash("이미 지급된 구매입니다"); return; }
      const { progress, bonus } = result;
      setCharacter(progress);
      setRedGems(progress.redGems);
      // 결제 누적 금액을 VIP 레벨에 반영 (2026-12-31)
      const prodObj = STORE_PRODUCTS.find((p) => p.id === productId);
      const krw = prodObj ? parsePriceKrw(priceLabel(prodObj)) : 1_100;
      const nextVip = addVipSpend(userHash, krw);
      setVip(nextVip);
      sfxSlotUnlock();
      flash(`${prodObj?.name ?? productId} 구매 완료${bonus ? ` · 보너스 보석 +${bonus}` : ""} (VIP +₩${krw.toLocaleString()})`);
    } finally {
      setClaimingProduct(null);
    }
  };

  const claimFreeProduct = async (productId: string) => {
    const claimKey = `free-store-v1:${productId}`;
    if (claimingProduct || characterRef.current.claimedRewards.includes(claimKey)) return;
    setClaimingProduct(productId);
    const grants: Record<string, { gems: number; gold: number; materials: number; cores: number; shoulder?: ShoulderId }> = {
      "gems-80": { gems: 8, gold: 0, materials: 0, cores: 0 },
      "gems-450": { gems: 45, gold: 0, materials: 0, cores: 0 },
      "gems-1200": { gems: 120, gold: 0, materials: 0, cores: 0 },
      "adventurer-starter": { gems: 8, gold: 500, materials: 10, cores: 0, shoulder: "scout" },
      // 송사리 모델 (2026-10-08) — QA 무료 경로. 실결제 지급·한도 기록은 payments/store.ts applyPurchase 가 담당
      "daily-deal": { gems: 4, gold: 300, materials: 15, cores: 0 },
      "weekend-pack": { gems: 30, gold: 0, materials: 60, cores: 0 },
      // 순간 제안 패키지 (QA 무료 경로)
      "pack-wall": { gems: 10, gold: 0, materials: 0, cores: 0 },
      "pack-rebirth": { gems: 40, gold: 0, materials: 0, cores: 10 },
    };
    const grant = grants[productId];
    if (!grant) {
      setClaimingProduct(null);
      return;
    }
    try {
      const updated = await updateCharacterProgress(userHash, (current) => {
        if (current.claimedRewards.includes(claimKey)) return current;
        return {
          ...current,
          redGems: current.redGems + grant.gems,
          sharedCoins: current.sharedCoins + grant.gold,
          enhancementMaterials: current.enhancementMaterials + grant.materials,
          ownedShoulders: grant.shoulder
            ? [...new Set([...current.ownedShoulders, grant.shoulder])]
            : current.ownedShoulders,
          claimedRewards: [...current.claimedRewards, claimKey],
          lastContent: "titans",
        };
      });
      setCharacter(updated);
      characterRef.current = updated;
      setRedGems(updated.redGems);
      if (grant.gold > 0 || grant.cores > 0) {
        setSave((current) => ({
          ...current,
          gold: current.gold + grant.gold,
          skillInventory: {
            ...current.skillInventory,
            skillCores: current.skillInventory.skillCores + grant.cores,
          },
        }));
      }
      flash(`${STORE_PRODUCTS.find((product) => product.id === productId)?.name ?? "체험 상품"} 무료 수령 완료`);
    } finally {
      setClaimingProduct(null);
    }
  };

  // 전환 건너뛰기 (2026-10-26 사용자: "스킵하면 다음 스테이지로 안 넘어간다") — 예전엔 일반 몬스터 사이 전환에서도 spawn(스테이지, 1)을 불러
  // 처치 수가 매번 1로 되돌아갔다(10마리를 못 채워 대장 · 다음 스테이지가 영영 안 왔다). 이제 전환이 하려던 spawn 을 그대로 한다 — 이미 나왔으면 다시 부르지 않는다
  /** 보스 도전 (2026-11-05, 사용자: "해당 라운드만 종료되고 다시 시작되게 · 동료나 캐릭터도 맨 왼쪽에서 다시 오게") — 지금 몬스터와 라운드를 끝내고,
   * 대열이 스테이지 넘어갈 때처럼 뛰어나갔다가 왼쪽 끝에서 걸어 들어온다. 뛰어나가는 동안은 전투가 멈춰 대장 제한 시간도 안 흐른다 */
  /** 대장 도전 3택 (2026-12-07, 성장 검토 P1) — 꺼 둔 사냥 강화 카드를 대장 앞에서만 1장. 같은 층 재도전은 다시 고르지 않는다. 지역이 바뀌면 지금처럼 비운다 */
  const [bossPick, setBossPick] = useState<HuntPerkDef[] | null>(null);
  bossPickOpenRef.current = !!bossPick;
  /** 3택 남은 초 (2026-12-09 자체평가 — 3초는 읽기도 전에 넘어갔다) */
  const [bossPickLeft, setBossPickLeft] = useState(0);
  /** 재화 한눈에 (2026-12-07, 성장 검토 P2 — 합치지 않고 보이게) — 지갑 줄을 누르면 19종 가까운 재화를 한 판에: 보유 · 얻는 곳 · 쓰는 곳 */
  const [walletSheet, setWalletSheet] = useState(false);
  /** 스킬 판 접기 (2026-12-07, 사용자: "스킬 단순화") — 지금 배울 수 없는 스킬(SP · 코어 · 카드 모자람)은 접어 두고 장착 · 보유 · 배울 수 있는 것만. 칸을 누르거나 '더 보기'면 다 */
  const [skillShowAll, setSkillShowAll] = useState(false);
  // 손으로 깨는 새 층(2026-12-30, progression/stageChallenge) — 도전을 연다: 도달 층으로 올라가 첫 몬스터부터 손으로
  const startChallenge = () => {
    if (challengeRef.current !== null || bossRef.current || specialRef.current || riftRunRef.current) return;
    const st = challengeStage(reachedStage(saveRef.current.bestStage, characterRef.current.titanBestStage));
    if (!qaUnlockOpen() && st > stageCeilingFor(characterRef.current.pioneeredArea)) { flash(`${nextAreaName(characterRef.current.pioneeredArea) ?? "다음 지역"} 진입로가 막혀 있습니다`); return; }
    setChallenge(st);
    setChallengeCard(null);
    setBossReady(false);
    if (st === KARABURAN_STAGE) flash("적장 카라부란과의 결전! 대장을 쓰러뜨려 부모님을 구하세요", 3600);
    autoBossFailRef.current = null;
    setSave((prev) => ({ ...prev, stage: st }));
    pendingStageRef.current = st;
    pendingSpawnRef.current = [st, 1];
    battlePhaseRef.current = "stage-exit";
    setBattlePhase("stage-exit");
    later(() => { pendingSpawnRef.current = null; spawn(st, 1, false); battlePhaseRef.current = "stage-enter"; setBattlePhase("stage-enter"); }, 480);
    later(() => { battlePhaseRef.current = "combat"; setBattlePhase("combat"); pendingStageRef.current = null; }, 960);
    flash("스틱으로 움직여 피하세요. 손을 떼면 그 자리에서 공격합니다", 2600);
  };
  // 도전 실패 — 체력이 다했거나(down) 대장 시간이 끝났다. 바로 아래 깬 층으로 내려가 자동 사냥, 1층은 그 자리에서 다시 도전
  failChallengeRef.current = (down: boolean, timeout = false) => {
    if (riftRunRef.current && challengeRef.current === null) { if (down) { const k = performance.now(); setPartyKo(k); window.setTimeout(() => setPartyKo((cur) => (cur === k ? 0 : cur)), 1300); sfxBossFail(); } partyDownRef.current = false; finishRiftRef.current(); return; }
    const st = challengeRef.current ?? saveRef.current.stage;
    const back = Math.max(1, st - 1), retry = st <= 1;
    setChallenge(retry ? 1 : null);
    setBossReady(false);
    partyDownRef.current = false;
    if (down) { const k = performance.now(); setPartyKo(k); window.setTimeout(() => setPartyKo((cur) => (cur === k ? 0 : cur)), 1300); sfxBossFail(); }
    setSave((prev) => ({ ...prev, stage: back }));
    spawn(back, 1, false);
    battlePhaseRef.current = "combat";
    setBattlePhase("combat");
    setChallengeCard({ kind: "fail", stage: st, retry, key: Date.now(), timeout });
  };
  useEffect(() => {
    if (!challengeCard) return;
    const id = window.setTimeout(() => setChallengeCard((c) => (c?.key === challengeCard.key ? null : c)), CHALLENGE_CARD_MS);
    return () => window.clearTimeout(id);
  }, [challengeCard]);
  // 차원 균열 판(2026-12-30, events/riftRoom) — 이벤트 센터 '균열 진입'이 연다. 깬 층으로 내려가 첫 무리부터, 방 규칙(rift 탄막)으로 RIFT_ROOM_SEC 초
  const riftPendingKey = riftRoomPendingKey(userHash);
  const spawnRef = useRef(spawn);
  spawnRef.current = spawn;
  finishRiftRef.current = () => {
    const run = riftRunRef.current;
    if (!run) return;
    setRiftRun(null);
    localStorage.removeItem(riftPendingKey);
    const r = riftRoomResult(run.kills);
    void grantRiftReward(userHash, run.base, r).then(({ progress, text }) => {
      setCharacter(progress);
      showRewardPop("ladder", NAMES.rift, `${r.grade} 등급 ×${r.mult.toFixed(1)} / 처치 ${run.kills}`, text);
    });
  };
  useEffect(() => {
    // 앞 판이 끝나기 전에 앱을 닫았으면 참가 보상(D)으로 정산한다 — 예전 균열의 "보상 전 판은 D ×0.3" 규칙 그대로
    const left = localStorage.getItem(riftPendingKey);
    if (left) { localStorage.removeItem(riftPendingKey); try { void grantRiftReward(userHash, JSON.parse(left) as RiftBase, riftRoomResult(0)).then(({ progress }) => setCharacter(progress)); } catch { /* 깨진 값 — 버린다 */ } }
    const start = (base: RiftBase) => {
      riftQueuedRef.current = null;
      if (riftRunRef.current) finishRiftRef.current();
      const st = farmStage(reachedStage(saveRef.current.bestStage, characterRef.current.titanBestStage));
      localStorage.setItem(riftPendingKey, JSON.stringify(base));
      setChallenge(null);
      setChallengeCard(null);
      setBossReady(false);
      setNavPopup(null);
      setTab("sword");
      setRiftRun({ base, kills: 0, left: RIFT_ROOM_SEC * 1000 });
      setSave((prev) => ({ ...prev, stage: st }));
      pendingStageRef.current = st;
      pendingSpawnRef.current = [st, 1];
      battlePhaseRef.current = "stage-exit";
      setBattlePhase("stage-exit");
      window.setTimeout(() => { pendingSpawnRef.current = null; spawnRef.current(st, 1, false); battlePhaseRef.current = "stage-enter"; setBattlePhase("stage-enter"); }, 480);
      window.setTimeout(() => { battlePhaseRef.current = "combat"; setBattlePhase("combat"); pendingStageRef.current = null; }, 960);
    };
    const open = (e: Event) => {
      const base = (e as CustomEvent<RiftBase>).detail;
      if (!base) return;
      // 대장전 · 특수 대결(균열 계단 · 긴급 의뢰 · 승급전) 중이면 끊으면 그 판 횟수를 잃는다 — 끝나면 연다
      if (bossRef.current || specialRef.current) { riftQueuedRef.current = base; flash(`싸움이 끝나면 ${NAMES.rift}이 열립니다`); return; }
      start(base);
    };
    window.addEventListener(RIFT_ROOM_EVENT, open);
    // 남은 시간 — 창이 덮어 사냥이 멈춘 동안은 줄지 않는다
    const tick = window.setInterval(() => {
      if (riftQueuedRef.current && !bossRef.current && !specialRef.current && battlePhaseRef.current === "combat") start(riftQueuedRef.current);
      const run = riftRunRef.current;
      if (!run || huntBlocked() || document.visibilityState === "hidden") return;
      const left = run.left - 250;
      if (left <= 0) finishRiftRef.current(); else setRiftRun({ ...run, left });
    }, 250);
    return () => { window.removeEventListener(RIFT_ROOM_EVENT, open); window.clearInterval(tick); };
  }, [userHash]);   // eslint-disable-line react-hooks/exhaustive-deps
  if (import.meta.env.DEV) (window as unknown as { __stageChallenge?: unknown }).__stageChallenge = {
    start: () => startChallenge(),
    fail: () => failChallengeRef.current(true),
    setTimeLeft: (sec: number) => { challengeLeftRef.current = sec; },
    state: () => ({ challenge: challengeRef.current, stage: saveRef.current.stage, best: saveRef.current.bestStage, titanBest: characterRef.current.titanBestStage, partyHp: partyHpRef.current, timeLeft: challengeLeftRef.current, rift: riftRunRef.current ? { kills: riftRunRef.current.kills, left: riftRunRef.current.left } : null }),
    riftEnd: () => finishRiftRef.current(),
  };
  const tryBossChallenge = () => {
    const s = saveRef.current;
    // 대장 앞 강화 카드 끔 (2026-12-11, 사용자 피드백 4 "대장 앞 강화 카드 선택 콘텐츠 삭제") — 바로 도전. 이미 고른 강화(huntMods)는 저장에 남아 그대로 적용된다
    if (!BOSS_PICK_ON || s.huntMods.lastPickStage === s.stage) { startBossRound(); return; }
    const areaIndex = Math.max(0, HUNTING_AREAS.findIndex((a) => a.id === huntingArea(s.stage).id));
    const cards = pickHuntPerks(s.huntMods, { learned: s.skillInventory.learned, equipped: Object.values(s.skillInventory.equipped).filter(Boolean) as TitanSkillId[] }, Math.random, areaIndex);
    if (cards.length === 0) { startBossRound(); return; }
    setBossPick(cards);
  };
  const chooseBossPerk = (card: HuntPerkDef | null) => {
    setBossPick(null);
    setSave((prev) => {
      const mods = { ...prev.huntMods, picked: card ? [...prev.huntMods.picked, card.id] : prev.huntMods.picked, lastPickStage: prev.stage };
      if (card) card.apply(mods);
      return { ...prev, huntMods: mods };
    });
    if (card) flash(`${card.label}: ${card.desc}`, 2200);
    startBossRound();
  };
  // 대장은 손으로 누를 때까지 기다린다(2027-01-01, 사용자 피드백: 도전 단추가 저절로 사라져 당황) — 2026-12-10에 넣었던 자동 도전
  // 타이머(대기 2.5초 · 재도전 전투력 +10% 또는 60초)를 뺐다. 그 타이머는 "스킵을 안 하면 다음 스테이지나 보스 안 나온다"던 문제의 우회였는데,
  // 일반 몬스터 사냥 자체는 이 타이머와 무관하게 흐른다 — 막히는 자리는 대장 입구 하나뿐이라 손으로 누르게 둔다
  // 3택은 10초 안에 안 고르면 첫 장으로 — 자동 사냥이 멈추지 않게(2026-12-09: 3초 → 10초, 남은 초를 막대 · 숫자로)
  useEffect(() => {
    if (!bossPick) return;
    const end = Date.now() + BOSS_PICK_SEC * 1000;
    setBossPickLeft(BOSS_PICK_SEC);
    const iv = window.setInterval(() => setBossPickLeft(Math.max(0, Math.ceil((end - Date.now()) / 1000))), 250);
    const t = window.setTimeout(() => chooseBossPerk(bossPick[0]), BOSS_PICK_SEC * 1000);
    return () => { window.clearTimeout(t); window.clearInterval(iv); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bossPick]);
  // 방 전투 3 · 6 · 9번째 방 카드(2026-12-31 라이브 재테스트 P3-6, 궁수 전설식 방 돌파) — 방 전투 도전 층(stageChallenge ROOM_STAGES)에서 처치 3 · 6 · 9번째마다 사냥 강화 3장 중 하나.
  //   대장 앞 3택(BOSS_PICK_ON)은 12-11 사용자가 지운 그대로 둔다. 고른 강화는 이 도전 동안만 — 도전이 끝나면(깸 · 실패 · 다른 층) 고르기 전 huntMods 로 되돌린다.
  //   huntMods 를 쓰는 곳(피해 · 쿨 · 화상 …)이 이미 saveRef 를 읽어 그대로 붙는다. 중간에 앱을 닫아 남은 강화는 lastPickStage = ROOM_PICK_MARK 로 알아보고 다음 방 도전에서 비운다
  const [roomPick, setRoomPick] = useState<{ at: number; rift: boolean; cards: HuntPerkDef[] } | null>(null);
  const [roomPickLeft, setRoomPickLeft] = useState(0);
  // 혜택 단추 접기(2026-12-31 라이브 재테스트 P2-1: 전투 화면 요소 약 20 → 14) — 한정 패키지 · VIP · 광고 제거 셋을 평소엔 "혜택" 한 칸으로, 누르면 6초 펼친다
  const [paidOpen, setPaidOpen] = useState(false);
  useEffect(() => { if (!paidOpen) return; const tm = window.setTimeout(() => setPaidOpen(false), 6000); return () => window.clearTimeout(tm); }, [paidOpen]);
  const roomRunRef = useRef<{ key: string; done: number[]; backup: HuntMods; armed: boolean } | null>(null);
  // 방 카드가 도는 판 — 방 전투 도전 층, 또는 차원 균열(던전 변형). 같은 날 층 도전이 꺼져(STAGE_CHALLENGE_ON) 지금 실제로 도는 쪽은 균열이다
  //   셈은 "지금 싸우는 몬스터 번호"(처치 수 + 1) — 도전은 wave, 균열은 균열 처치 수 + 1
  const roomKey = riftRun ? "rift" : challenge !== null && isRoomStage(challenge) ? `room:${challenge}` : null;
  const roomCount = riftRun ? riftRun.kills + 1 : wave;
  useEffect(() => {
    if (!roomKey || roomPick || boss) return;
    if (roomRunRef.current?.key !== roomKey) {
      const cur = saveRef.current.huntMods;
      roomRunRef.current = { key: roomKey, done: [], backup: cur.lastPickStage === ROOM_PICK_MARK ? emptyHuntMods() : cur, armed: roomKey === "rift" };
    }
    const run = roomRunRef.current;
    // 도전을 막 열면 wave 는 직전 사냥 층 값이 남아 있다가 첫 몬스터가 나올 때 1 로 돌아간다 — 1 을 본 뒤부터 센다(다시 도전 때 곧바로 카드가 뜨지 않게)
    if (!run.armed) { if (roomCount > 1) return; run.armed = true; }
    const at = ROOM_PICK_AT.find((n) => roomCount > n && !run.done.includes(n));
    if (at == null) return;
    run.done.push(at);
    const s = saveRef.current;
    const cards = pickHuntPerks(s.huntMods, { learned: s.skillInventory.learned, equipped: Object.values(s.skillInventory.equipped).filter(Boolean) as TitanSkillId[] }, Math.random, 0);
    if (cards.length) setRoomPick({ at, rift: roomKey === "rift", cards });
  }, [roomKey, roomCount, roomPick, boss]);
  useEffect(() => {
    const run = roomRunRef.current;
    if (!run || roomKey === run.key) return;
    roomRunRef.current = null;
    setRoomPick(null);
    setSave((prev) => ({ ...prev, huntMods: run.backup }));
  }, [roomKey]);   // eslint-disable-line react-hooks/exhaustive-deps
  // 판 도중 새로 고침 · 앱 종료 — 되돌릴 기록(roomRunRef)은 사라지고 강화만 저장에 남는다. 표식이 남아 있으면 저장을 다 읽은 뒤 한 번 비운다(대장 3택이 꺼져 huntMods 에 다른 값은 없다)
  const roomLeakCheckedRef = useRef(false);
  useEffect(() => {
    if (!ready || roomLeakCheckedRef.current) return;
    roomLeakCheckedRef.current = true;
    if (!roomRunRef.current && saveRef.current.huntMods.lastPickStage === ROOM_PICK_MARK) setSave((prev) => ({ ...prev, huntMods: emptyHuntMods() }));
  }, [ready]);   // eslint-disable-line react-hooks/exhaustive-deps
  const chooseRoomPerk = (card: HuntPerkDef | null) => {
    setRoomPick(null);
    if (!card) return;
    setSave((prev) => {
      const mods = { ...prev.huntMods, picked: [...prev.huntMods.picked, card.id], lastPickStage: ROOM_PICK_MARK };
      card.apply(mods);
      return { ...prev, huntMods: mods };
    });
    flash(`${card.label}: ${card.desc}`, 2200);
  };
  useEffect(() => {
    if (!roomPick) return;
    const end = Date.now() + BOSS_PICK_SEC * 1000;
    setRoomPickLeft(BOSS_PICK_SEC);
    const iv = window.setInterval(() => setRoomPickLeft(Math.max(0, Math.ceil((end - Date.now()) / 1000))), 250);
    const tm = window.setTimeout(() => chooseRoomPerk(roomPick.cards[0]), BOSS_PICK_SEC * 1000);
    return () => { window.clearTimeout(tm); window.clearInterval(iv); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomPick]);
  const startBossRound = () => {
    battleTimers.current.forEach(window.clearTimeout);
    battleTimers.current = [];
    pendingStageRef.current = null;
    pendingSpawnRef.current = null;
    formationReadyRef.current = false;
    setFormationReady(false);
    setBossReady(false);
    setMonsterIn(false);
    setMonsterAction("idle");
    battlePhaseRef.current = "stage-exit";
    setBattlePhase("stage-exit");
    later(() => {
      spawn(saveRef.current.stage, MOBS_PER_STAGE, true);   // stage-exit 에서 부르면 자리를 다시 잡는다(spawn relocate)
      battlePhaseRef.current = "stage-enter";
      setBattlePhase("stage-enter");
    }, 680);
    later(() => {
      battlePhaseRef.current = "combat";
      setBattlePhase("combat");
    }, 1160);
  };

  /** 특수 대결 시작 (2026-11-11) — 대장 도전처럼 지금 몬스터를 물리고 현상범 · 수호자를 부른다. 처치 수(wave) · 대장 대기는 그대로 두고, 끝나면 그 자리로 돌아온다 */
  const startUrgent = (kind: UrgentKind) => startSpecial({ kind: "urgent", urgent: kind, day: dateKey() });
  const startSpecial = (special: SpecialFight) => {
    battleTimers.current.forEach(window.clearTimeout);
    battleTimers.current = [];
    pendingStageRef.current = null;
    pendingSpawnRef.current = null;
    formationReadyRef.current = false;
    setFormationReady(false);
    setMonsterIn(false);
    setMonsterAction("idle");
    setUrgentOpen(false);
    setPromoOpen(false);
    setClimbOpen(false);
    setSpecialBanner(special.kind === "urgent" ? "현상범 출현!" : special.kind === "promotion" ? "승급전!" : `균열 계단 제 ${special.floor}단`);
    battlePhaseRef.current = "stage-exit";
    setBattlePhase("stage-exit");
    later(() => {
      spawn(saveRef.current.stage, waveRef.current, true, special);   // stage-exit 에서 부르면 자리를 다시 잡는다(spawn relocate)
      battlePhaseRef.current = "stage-enter";
      setBattlePhase("stage-enter");
    }, 680);
    later(() => {
      battlePhaseRef.current = "combat";
      setBattlePhase("combat");
    }, 1160);
  };

  const skipStageTransition = () => {
    if (pendingStageRef.current === null && pendingSpawnRef.current === null) return;
    // 대열 준비 타이머는 남긴다 — 새 몬스터가 이미 나온 뒤(입장 연출 중)에 누르면 그 타이머까지 지워 교전이 영영 시작되지 않았다.
    // 폰 터치는 클릭보다 늦게 닿아 이 구간에 자주 걸렸다 (2026-10-26 모바일 실터치 검사: 스킵 한 번 뒤 사냥이 멈춤)
    const keep = formationTimerRef.current;
    battleTimers.current.forEach((id) => { if (id !== keep) window.clearTimeout(id); });
    battleTimers.current = keep !== null ? [keep] : [];
    pendingStageRef.current = null;
    const next = pendingSpawnRef.current;
    pendingSpawnRef.current = null;
    if (next) spawn(next[0], next[1], false);
    battlePhaseRef.current = "combat";
    setBattlePhase("combat");
  };

  const kind: TitanMonsterKind = monsterKind(save.stage, boss, chesterson, wave);
  const area = huntingArea(save.stage);
  // 특수 대결 — 현상범 · 수호자의 얼굴(지역 · 층 · 이름). 그림 · 이름 · 공격 방식만 따르고 체력 · 시간은 spawn 이 정한다
  const face = specialFight ? specialFace(specialFight, save.stage) : null;
  const faceStage = face?.stage ?? save.stage;
  const faceArea = face?.area ?? area;
  // 배경 음악 분위기 (2026-10-28, 사용자: "스테이지별 콘텐츠별 알맞은 음악") — 대장전 = 오케스트라 전투 · 상점 · 뽑기 = 글로켄슈필 · 폐허(11층)부터 = 축제 피리 · 그 앞 = 숲(ui/bgm)
  // 일괄 레벨업 수량 — 장비 성장은 제 줄, 동료 시트는 편성 줄 안으로(2026-11-03 줄 합치기)
  const bulkToggle = (
    <div className="bulk-toggle" role="group" aria-label="일괄 레벨업 수량">
      <span>일괄 레벨업</span>
      {([1, 10, 0] as const).map((n) => (
        <button key={n} type="button" className={buyAmount === n ? "on" : ""} onClick={() => setBuyAmount(n)}>
          {n === 0 ? "MAX" : `×${n}`}
        </button>
      ))}
    </div>
  );
  const huntMood: HuntMood = boss ? "boss" : tab === "premium" || tab === "event-shop" || tab === "event-shop2" ? "shop" : save.stage >= 11 ? "late" : "field";
  useEffect(() => { setHuntBgm(huntMood); }, [huntMood]);
  useEffect(() => () => setHuntBgm("field"), []);
  const monsterRanged = kind === "dragon" || (boss && (faceArea.id === "volcano" || faceArea.id === "abyss"));
  const label = face?.name ?? monsterLabel(kind, chesterson, faceStage);
  // 대장 등장 알림(위에서 보기, 2026-12-15 리포트 9번) — 대장이 맵 위쪽에 말없이 서 있기만 했다. 대장 무리마다 한 번, 위쪽 띠에 이름과 함께
  const bossStampSeqRef = useRef(-1);
  useEffect(() => {
    if (!topView || !boss || battlePhase !== "combat" || bossStampSeqRef.current === pack.seq) return;
    bossStampSeqRef.current = pack.seq;
    showHuntStamp("대장 등장!", label, "record");
  }, [topView, boss, battlePhase, pack.seq]);   // eslint-disable-line react-hooks/exhaustive-deps
  // 편성(§2) — 출전 동료만 DPS·필드 렌더에 반영한다
  const partySlots = partySlotCount(character.towerBestFloor, character.partyCap);
  const synergy = useMemo(() => partySynergies(fieldedParty(character.partyIds, stageCeilingFor(character.pioneeredArea), character.claimedRewards)), [character.partyIds, character.pioneeredArea, character.claimedRewards]);
  const now = performance.now();
  const fieldCeiling = stageCeilingFor(character.pioneeredArea);
  /** I 외형: 장착한 무기 이펙트·전장 테마 정의 (없으면 undefined) */
  const equippedFxDef = character.equippedWeaponFx ? WEAPON_FX[character.equippedWeaponFx] : undefined;
  const equippedThemeDef = character.equippedTheme ? THEMES[character.equippedTheme] : undefined;
  const buyCosmetic = async (kind: "fx" | "theme", id: string) => {
    const cost = kind === "fx" ? WEAPON_FX[id]?.gemCost : THEMES[id]?.gemCost;
    if (cost == null || redGems < cost) return;
    const next = await updateCharacterProgress(userHash, (current) => {
      const owned = kind === "fx" ? current.ownedWeaponFx : current.ownedThemes;
      if (owned.includes(id) || current.redGems < cost) return current;
      return kind === "fx"
        ? { ...current, redGems: current.redGems - cost, ownedWeaponFx: [...current.ownedWeaponFx, id], equippedWeaponFx: id }
        : { ...current, redGems: current.redGems - cost, ownedThemes: [...current.ownedThemes, id], equippedTheme: id };
    });
    setCharacter(next);
    setRedGems(next.redGems);
    flash(`${kind === "fx" ? WEAPON_FX[id].name : THEMES[id].name} 구매 · 장착`);
  };
  const toggleCosmetic = async (kind: "fx" | "theme", id: string) => {
    const next = await updateCharacterProgress(userHash, (current) =>
      kind === "fx"
        ? { ...current, equippedWeaponFx: current.equippedWeaponFx === id ? "" : (current.ownedWeaponFx.includes(id) ? id : current.equippedWeaponFx) }
        : { ...current, equippedTheme: current.equippedTheme === id ? "" : (current.ownedThemes.includes(id) ? id : current.equippedTheme) },
    );
    setCharacter(next);
  };
  const allies = useMemo(
    () => HEROES.filter((h) => save.heroes[h.id] > 0 && character.partyIds.includes(h.id) && canFieldAlly(h.id, h.unlockStage, fieldCeiling, character.claimedRewards)),
    [save.heroes, character.partyIds, fieldCeiling, character.claimedRewards],
  );
  // 대형 칸 (2026-10-14) — 근딜·탱커가 몬스터 앞 두 칸(R), 나머지는 주인공 뒤 칸(L). 역할표(ALLY_ROLE)로 정한다
  const allyLines = useMemo(() => allies.map((h) => (ALLY_ROLE[h.id] === "ranged" || ALLY_ROLE[h.id] === "healer" ? "back" as const : "front" as const)), [allies]);
  const allyCells = useMemo(() => formationCells(allyLines), [allyLines]);
  // 주인공 장착 파츠 (2026-10-15, 사용자: "장비 성장 아이템들이 캐릭터에 장착되게") — 숙련 Lv1 이면 나무로 보이고, 대장간 강화 +5 철 · +10 금
  const heroGear = useMemo(() => {
    const m = gearMasteryOf(save.equipmentTraining), e = character.gearEnhance ?? { helmet: 0, armor: 0, gloves: 0, boots: 0 };
    const pt = (p: GearPart) => (m[p] >= 1 ? Math.max(1, gearTierOfEnhance(e[p])) : 0);
    return {
      shield: shieldTierOf(character.dodgeBestStage),
      helmet: pt("helmet"), armor: pt("armor"),
      gloves: Math.max(glovesTierOf(save.equipmentTraining.weaponMastery), pt("gloves")),
      boots: Math.max(bootsTierOf(character.towerBestFloor), pt("boots")),
    };
  }, [save.equipmentTraining, character.gearEnhance, character.dodgeBestStage, character.towerBestFloor]);
  // 뽑기 레벨(누적 뽑기 수)이 등급 확률을 정한다 (2026-10-27 · titans/summonLevel.ts)
  const summonLv = summonLevel(character.gachaPulls);
  const gacha = useMemo(() => gachaPool(save.stage, character.pioneeredArea, Date.now(), summonLv), [save.stage, character.pioneeredArea, summonLv]);
  /** 동료 뽑기는 상점 뽑기 → 동료 칸 (2026-11-03) — 동료 탭의 뽑기 화면을 옮겼다 */
  const allyDrawOpen = tab === "premium" && premiumCategory === "ally";
  /** 동료 탭 목록 = 보유 + 골드로 부를 수 있는 다음 1명(첫 소환 안내도 여기). 나머지는 마이페이지 도감 (2026-11-03) */
  const rosterHeroes = useMemo(() => {
    const next = HEROES.filter((h) => h.unlockStage < 9999 && save.heroes[h.id] <= 0 && SHOP_ALLY_GEM_COST[h.id] === undefined).sort((a, b) => a.baseCost - b.baseCost)[0];
    // 미아는 첫 소환 안내(coach)가 가리키는 카드라 아직 없으면 늘 보인다
    // 상점 전용 동료(보석, 2026-11-24 사용자: "새 동료가 동료 탭에도 보이게")도 안 가졌을 때 잠금 카드로 — 카드 단추가 보석 구매(buyShopAlly)다
    // 순서: 가진 동료 · 다음 소환(미아) 먼저, 안 가진 상점 동료는 맨 뒤 — 앞쪽에 끼면 '다음 소환' 카드가 둘째 쪽으로 밀렸다
    const shopLocked = (h: (typeof HEROES)[number]) => SHOP_ALLY_GEM_COST[h.id] !== undefined && !(save.heroes[h.id] > 0);
    const shown = HEROES.filter((h) => save.heroes[h.id] > 0 || h.id === next?.id || h.id === "mia" || SHOP_ALLY_GEM_COST[h.id] !== undefined);
    return [...shown.filter((h) => !shopLocked(h)), ...shown.filter(shopLocked)];
  }, [save.heroes]);
  // 동료 콘텐츠 제외 중(progression/contentCut)엔 동료 뽑기 대신 스킬 뽑기 — 추천 단추(runAdvice "gacha")가 탭 목록에서 뺀 동료 칸(보석 동료 · 조각팩 · 동료 뽑기)을 열었다(2026-12-21 점검 2/7-1)
  const openAllyDraw = () => openCampMerchant(ALLIES_ON ? "ally" : "skill");
  // retention-5: 뽑기 페이지에서 픽업 회전 D-2 이하면 보석 1,200 제안(천장 절반) — 창은 회전 종료까지
  useEffect(() => {
    if (!allyDrawOpen || gacha.rotationPool <= 2) return;
    // retention-6: 픽업 교체 24시간 전 알림 — 뽑기 페이지를 본 유저에게만
    const rotationEndMs = Date.now() + gacha.rotationDaysLeft * 86400000;
    void scheduleLocalNotification(NOTIFY_ID.pickupRotation, "픽업 동료 교체 D-1", "내일 픽업이 바뀝니다. 지금 픽업 동료 스킨은 20% 할인 중입니다.", new Date(rotationEndMs - 86400000));
  }, [allyDrawOpen, gacha.rotationPool, gacha.rotationDaysLeft]);
  useEffect(() => {
    if (!allyDrawOpen || gacha.rotationPool <= 2 || gacha.rotationDaysLeft > 2) return;
    if (!paidOffersUnlocked(characterRef.current)) return;
    const rotationEnd = Date.now() + gacha.rotationDaysLeft * 86400000;
    void updateCharacterProgress(userHash, (current) => openMomentOffer(current, "pickup", Date.now(), rotationEnd)).then((next) => setCharacter(next));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allyDrawOpen, gacha.rotationPool, gacha.rotationDaysLeft, userHash]);

  const expeditionsDone = character.expeditions.filter((e) => e.endsAt <= Date.now()).length;

  // 다음 목표 3종 (점검표 #3): 동료 합류 · 스킬 학습 · 지역 개척 — 남은 거리를 항상 보여준다
  // 해금 계단 (progression/ladder.ts, 2026-11-13) — 사냥터 최고 층(환생해도 줄지 않는다)이 시스템을 하나씩 연다
  const huntBest = Math.max(character.titanBestStage, save.bestStage);
  // 24층 카라부란 결전(titans/karaburan.ts) — 대장 그림을 고르는 곳이 진행도를 모르니 도달 층을 알려 둔다(같은 값이면 아무 일 없다)
  setKaraburanReached(huntBest);
  const karaburanRescue = ready && ladderOpen("karaburan", huntBest) && karaburanRescueDue(character.titanBestStage, character.claimedRewards);
  // 손으로 깨는 새 층(2026-12-30) — 다음에 도전할 층 · 도전 단추를 띄울까(깬 층에서 자동 사냥 중이고, 그 층이 열린 지역 안일 때)
  const challengeTarget = challengeStage(reachedStage(save.bestStage, character.titanBestStage));
  const challengeOpen = STAGE_CHALLENGE_ON && challenge === null && !boss && !specialFight && battlePhase === "combat" && save.stage < challengeTarget && (qaUnlockOpen() || challengeTarget <= stageCeilingFor(character.pioneeredArea));
  const skillCap = qaOpen ? 3 : activeSkillCap(huntBest);
  const nextCapStage = qaOpen ? null : nextActiveCapStage(huntBest);
  skillCapRef.current = skillCap;
  const openActiveSlots = ACTIVE_SKILL_SLOTS.filter((s) => qaOpen || slotLevels(character)[s] > 0).length;
  const skillBoost = Math.max(1, openActiveSlots / skillCap);
  skillBoostRef.current = skillBoost;
  const usableSlots = usableSkillSlots(save.skillInventory.equipped, skillCap);
  /** 잠긴 칸 표시(data-lock) — 자물쇠를 붙인다. 이름은 그대로 보인다(2026-12-21 사용자: "ui 다 보이게", 옛 판은 이름 자리를 이 STAGE 로 바꿨다) */
  const lockAt = (id: LadderId) => (ladderOpen(id, huntBest) ? undefined : `STAGE ${ladderStep(id).stage}`);
  // 아래 메뉴 칸이 열리는 순간 한 번 빛낸다(2026-12-28 자체평가 3번 "지금 눌러도 되는 탭인지 구분이 안 된다"). 저장을 다 읽기 전(ready 전)의 층 변화는 열림이 아니다
  const navOpen = { skills: ladderOpen("skills", huntBest), relic: ladderOpen("relic", huntBest) };
  const navOpenPrev = useRef<typeof navOpen | null>(null);
  const [navGlow, setNavGlow] = useState<keyof typeof navOpen | null>(null);
  useEffect(() => {
    if (!ready) return;
    const prev = navOpenPrev.current; navOpenPrev.current = navOpen;
    const opened = prev && (Object.keys(navOpen) as (keyof typeof navOpen)[]).find((k) => !prev[k] && navOpen[k]);
    if (!opened) return;
    setNavGlow(opened);
    const t = window.setTimeout(() => setNavGlow(null), 2600);
    return () => window.clearTimeout(t);
  }, [ready, navOpen.skills, navOpen.relic]);   // eslint-disable-line react-hooks/exhaustive-deps
  // 새 칸이 열리면 한 번 알린다. 처음 보는 저장(ladderSeen −1)은 조용히 맞춘다 — 이미 지난 저장에 안내가 줄줄이 뜨지 않게
  useEffect(() => {
    if (!ready) return;
    const count = ladderCount(huntBest);
    if (character.ladderSeen === count) return;
    const opened = (character.ladderSeen >= 0 && count > character.ladderSeen ? LADDER.slice(character.ladderSeen, count) : []).filter((s) => !ladderCut(s.id));
    void updateCharacterProgress(userHash, (c) => ({ ...c, ladderSeen: ladderCount(Math.max(c.titanBestStage, huntBest)) })).then(setCharacter);
    // 새 칸이 열리면 소리만 — 전장 가운데 "○○ 열림" 띠는 뺐다(2026-12-18, 사용자: "콘텐츠 진행시에 불필요하게 ui 팝업이 많이떠서 플레이에 지장"). 열린 칸은 아이콘 잠금이 풀리고 "다음 열림" 줄이 다음 목표로 바뀐다
    if (opened.length) sfxSlotUnlock();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, huntBest, character.ladderSeen]);
  const openEvents = (t: Parameters<NonNullable<typeof onOpenEvents>>[0]) => {
    if (!ladderOpen("events", huntBest)) { flash(ladderLockLine("events"), 3000); return; }
    onOpenEvents?.(t);
  };
  useEffect(() => {
    const openEventShop = () => { setTab("event-shop"); setNavPopup(null); };
    const openJournalTarget = (event: Event) => {
      const route = (event as CustomEvent<string>).detail;
      if (route === "forge" || route === "tower") openContent(route);
      else if (route === "heroes" || route === "pet" || route === "hub" || route === "character" || route === "sword") setTab(route);
    };
    window.addEventListener("dodgebullets:open-event-shop", openEventShop);
    window.addEventListener("dodgebullets:journal-target", openJournalTarget);
    return () => { window.removeEventListener("dodgebullets:open-event-shop", openEventShop); window.removeEventListener("dodgebullets:journal-target", openJournalTarget); };
  }, []);
  const nextGoals = useMemo(() => {
    // 2026-10-28 스테이지 해금 없음 — 아직 없는 동료 중 골드로 가장 싸게 부를 수 있는 동료(뽑기로도 만난다)
    const nextAlly = HEROES.filter((h) => h.unlockStage < 9999 && save.heroes[h.id] <= 0 && SHOP_ALLY_GEM_COST[h.id] === undefined)
      .sort((a, b) => a.baseCost - b.baseCost)[0];
    const nextSkill = SKILLS.find((sk) => !save.skillInventory.learned.includes(sk.id));
    const ceiling = stageCeilingFor(character.pioneeredArea);
    const areaName = nextAreaName(character.pioneeredArea);
    const goals: { id: string; label: string; value: string; ratio: number; done: boolean; onClick: () => void; lock?: LadderId; art?: string }[] = [];
    if (ALLIES_ON && nextAlly) {
      const reachable = save.gold >= heroUpgradeCost(nextAlly, 0);
      goals.push({
        id: "ally",
        label: "다음 동료",
        value: reachable ? `${nextAlly.name} 소환 가능` : `${nextAlly.name} · ${goldG(heroUpgradeCost(nextAlly, 0))}`,
        ratio: reachable ? 1 : save.gold / Math.max(1, heroUpgradeCost(nextAlly, 0)),
        done: reachable,
        onClick: () => setTab("heroes"),
        lock: "allies",
        art: allyPortraitPath(nextAlly.id) ?? undefined,
      });
    }
    if (nextSkill) {
      const spOk = skillPoints >= nextSkill.learnSpCost, cores = save.skillInventory.skillCores, ok = spOk && cores >= nextSkill.learnCoreCost;
      // 모자란 쪽을 보인다(2026-12-21 플레이 점검) — SP 만 적어 "SP 4/4" 인데도 못 배우는 까닭(스킬 코어)이 안 보였다. 괄호로 묶고 숫자 앞은 NBSP — 좁은 폰에서 "·" 가 줄 끝에 매달렸다
      goals.push({
        id: "skill",
        label: "다음 스킬",
        value: ok ? `${nextSkill.name} 학습 가능` : !spOk ? `${nextSkill.name} (SP\u00a0${skillPoints}/${nextSkill.learnSpCost})` : `${nextSkill.name} (코어\u00a0${cores}/${nextSkill.learnCoreCost})`,
        ratio: ok ? 1 : Math.min(skillPoints / nextSkill.learnSpCost, save.skillInventory.skillCores / Math.max(1, nextSkill.learnCoreCost)),
        done: ok,
        onClick: () => setTab("skills"),
        lock: "skills",
        art: `__skill:${nextSkill.id}`,
      });
    }
    if (areaName) {
      goals.push({
        id: "area",
        label: "다음 지역",
        // 다음 땅은 나담 활쏘기 우승으로 연다(2026-12-28) — 12-31 평가: 목표 줄이 아직 "초원 수비전 필요"라 수비전으로 보냈다
        value: save.stage >= ceiling ? `${areaName} · 나담 활쏘기 우승 필요` : `${areaName} · STAGE ${ceiling}까지 ${ceiling - save.stage}`,
        ratio: Math.min(1, save.stage / ceiling),
        done: save.stage >= ceiling,
        onClick: goNadam,
      });
    }
    return goals;
  }, [save.heroes, save.stage, save.skillInventory, character.pioneeredArea, character.onboardingStep, skillPoints, onOpenContent, qaOpen]);

  // ── 리텐션: 루틴 보드 · 추천 1개 · 워밍업 · 종료 예고 ──
  const routine = useMemo(() => routineItems(character, events, nowTick), [character, events, nowTick]);
  useEffect(() => {
    if (tab !== "hub") return;
    let alive = true;
    void loadBeatRpg(userHash).then((r) => { if (alive) setBeatBestScore(bestScoreOverall(r)); });
    return () => { alive = false; };
  }, [tab, userHash]);
  const routineArt = (id: "quest" | "season"): CSSProperties | undefined => (skinHasFile(`ui/content-cards/${id}.webp`) ? ({ "--card-art": `url(${assetUrl(`ui/content-cards/${id}.webp`)})` } as CSSProperties) : undefined);
  const hubCardList = useMemo(() => hubCards(character, events, { beatBest: beatBestScore, now: nowTick, huntBest: Math.max(character.titanBestStage, save.bestStage) }), [character, events, beatBestScore, nowTick, qaOpen]);
  // 게르 캠프 정복 지도(ui/GerCamp) — 지나온 지역 · 지금 사냥 중 · 길만 열린 곳 · 성문 방어로 열 다음 곳 · 잠긴 곳
  const campAreas = useMemo<CampArea[]>(() => {
    const here = Math.max(0, HUNTING_AREAS.findIndex((a) => a.id === huntingArea(save.stage).id));
    const open = Math.max(1, Math.min(HUNTING_AREAS.length, Math.floor(character.pioneeredArea))) - 1;
    return HUNTING_AREAS.map((a, i) => {
      const state: CampArea["state"] = i < here ? "done" : i === here ? "here" : i <= open ? "open" : i === open + 1 ? "next" : "locked";
      // 지역 차별성 1줄(2027-01-01) — 그 땅의 대장 · 몬스터 종류. 잠긴 지역을 탭했을 때 "뭐가 다른지"가 안 보였다
      const kinds = Array.from(new Set(a.normalKinds.map((k) => monsterLabel(k, false, a.stageFrom)))).join("·");
      const hint = `${a.bossName} · ${kinds}`;
      return { id: a.id, name: a.name, state, note: state === "done" ? "정복" : state === "here" ? "지금 사냥 중" : state === "open" ? "길이 열림" : state === "next" ? "나담 활쏘기로 열기" : "잠김", hint };
    });
  }, [save.stage, character.pioneeredArea]);
  const routineReward = routineRewardAvailable(character, routine);
  // 핫타임 보급 — 받을 수 있으면 알림 줄 맨 끝(다른 알림이 없을 때만 보인다)
  const hotClaim = claimableHotTime(events.claimed, dateKey(), new Date(nowTick));
  const recommendation = useMemo(
    () => recommendNext(character, save, events, { wall: wallInfo, equipped: save.skillInventory.equipped, now: nowTick }),
    [character, save, events, wallInfo, nowTick],
  );
  // 구매 추천 (2026-10-06) — 재화가 모이면 지금 살 수 있는 것을 효과 순으로. 알림 줄에 저절로 뜬다
  const advice = useMemo(() => purchaseAdvice({ ...character, redGems }, save, nowTick), [character, redGems, save, nowTick]);
  const adviceTop = useMemo(() => topAffordable(advice, 3), [advice]);
  const adviceGoal = useMemo(() => (adviceTop.length ? null : closestGoal(advice)), [advice, adviceTop]);
  const [adviceOpen, setAdviceOpen] = useState(false);
  // ── 다음 목표 한 줄 · 우편함 (2026-11-13, 사용자 목표 4 "화면에 다음 목표 한 줄만, 나머지 알림은 우편함 하나로") ──
  // 예전 알림 줄은 일곱 종류가 한 칸을 두고 다퉜다(같은 블록이 두 번씩 그려지기도). 이제 전장엔 다음 목표 한 줄, 나머지는 우편함 목록
  // 2026-12-28 사용자 "수호자 소르 아이콘 겹치는거 퀘스트 알람이랑 분리" — 들판 NPC 와 오른쪽 단추가 같은 창(퀘스트 + 보상 · 알림)을 열고 배지도 같은 퀘스트를 셌다.
  //   NPC 는 지역 퀘스트만("quest"), 오른쪽 단추는 알림만("mail") 연다
  const [inboxOpen, setInboxOpen] = useState<false | "quest" | "mail">(false);
  const [npcTalk, setNpcTalk] = useState(false);   // NPC 대화창(맵에서 "말 걸기", 2026-12-28)
  const dismiss = (key: string) => setDismissedAlerts((items) => [...items, key]);
  // 성장 서랍 단추 (2026-12-17) — 오른쪽 아이콘 줄 · 옆 보기 탭 줄 · 위에서 보기 하단 메뉴(장비 · 스킬 · 유물)가 같은 함수 · 같은 빨간 점을 쓴다
  // 대장간 허브 — 잠금 없이 연다(STAGE 14 전엔 작업장만 미리 보기). 캠프 대장장이 · 장비창 · 마이페이지 목표 · 안내가 모두 여기로
  const [smithyTab, setSmithyTab] = useState<SmithyTab>(initialTab === "smithy" ? "work" : "enhance");
  const openSmithy = (t?: SmithyTab) => { setNavPopup(null); setGrowthOpen(false); if (t) setSmithyTab(t); setTab("smithy"); };
  /** 작업장 → 대장간 화면(ForgeGame)의 그 탭으로 — 한 번 읽고 지운다 */
  const openForgeView = (view: ForgeWorkView) => {
    try { sessionStorage.setItem("dodgebullets:forge-view", view); } catch { /* 못 남겨도 첫 탭으로 열린다 */ }
    openContent("forge");
  };
  const toggleGrowth = (t: "quest" | "sword" | "skills" | "relic") => {
    if (t !== "sword" && !ladderOpen(t, huntBest)) { flash(ladderLockLine(t), 3000); return; }
    setNavPopup(null);
    setGrowthOpen((o) => (tab === t ? !o : true));
    setTab(t);
    if (t === "quest") setQuestProg(questProgRef.current.slice());
  };
  const skillDot = save.skillInventory.learned.length > 0 && SKILLS.some((x) => (save.skillInventory.copies?.[x.id] ?? 0) > 0 && (!save.skillInventory.learned.includes(x.id) || skillCardPlan(save.skillInventory, x.id).used > 0));
  const relicDot = RELICS.some((r) => relicUpgradable(character.relics, character.relicSpare, r.id));
  // 모험 허브 — 위에서 보기는 오른쪽 아이콘 줄 맨 위(2026-12-17, 사용자: "모험을 우측 상단 아이콘으로 이동"), 옆 보기는 하단 메뉴
  // 목동 런 · 목장 저장(2026-12-30) — 양털 · 목장 · 편성은 진행도(herd)에 함수형으로, 골드는 사냥터 저장(setSave), 황금 양 보석은 진행도 붉은 보석
  //   길들인 아기 동물(extra.pet)은 펫 목록에 — 없으면 Lv1 부화, 있으면 Lv+1, 다 키웠으면 양털. 장착 펫이 없으면 그 아이를 바로 데리고 다닌다
  const herdCommit: HerdCommit = (fn, extra) => {
    const gold = Math.max(0, Math.floor(extra?.gold ?? 0)), gems = Math.max(0, Math.floor(extra?.gems ?? 0)), pet = extra?.pet;
    if (gold > 0) setSave((prev) => ({ ...prev, gold: prev.gold + gold }));
    void updateCharacterProgress(userHash, (c) => {
      let next = { ...c, herd: fn(c.herd), redGems: c.redGems + gems };
      if (pet) {
        const got = tamePet(next.pets, pet, petLevelCap(petStageOf(next.petStages, pet)));   // 진화 단계의 상한까지만
        next = got.result === "max" ? { ...next, herd: { ...next.herd, wool: next.herd.wool + TAME_MAX_WOOL } } : { ...next, pets: got.pets, activePet: next.activePet || pet };
      }
      return next;
    }).then((next) => { setCharacter(next); if (gems > 0) setRedGems(next.redGems); }).catch(() => undefined);
  };
  // 목장은 집이라 처음부터 열린다(2026-12-30 사용자: "시작부터 던전이 아니라 목동") — 예전엔 성문 방어 계단(2층)에 묶여 새 계정은 잠긴 단추만 봤다. 수비전 카드만 안에서 제 계단을 본다
  const openHub = () => { setNavPopup(null); if (topView && tab === "hub") { setTab("sword"); return; } setCampSpot(null); setTab("hub"); };
  /** 상인 클릭 시 미리보기 없이 전체 상점으로 바로 이동 (2026-12-31) */
  const openCampMerchant = (category?: PremiumCategory) => {
    setNavPopup(null); setGrowthOpen(false);
    if (!ladderOpen("events", huntBest)) { flash(ladderLockLine("events"), 3000); return; }
    if (category) setPremiumCategory(category);
    setTab("premium");
  };
  // 우편함 (2026-12-18 QA 평가: "누르면 상세 대신 이벤트 화면 · 만료일 · 전체 받기 없음") — 바로 받는 줄(claim)은 "받기", 화면을 옮기는 줄은 "이동 ›".
  //   받을 줄이 있으면 머리에 "모두 받기", 기한이 있는 줄(핫타임 · 일일 루틴)은 기한을 적는다. 핫타임은 이벤트 화면을 열지 않고 그 자리에서 받는다
  const inboxItems: Array<{ key: string; small: string; title: string; cls: string; run: () => void; claim?: boolean; until?: string }> = [];
  if (idleReport && !idleReportOpen) inboxItems.push({ key: "idle-return", small: "귀환 정산", title: `보상 받기 · 은화 ${formatGold(idleReport.result.gold)}`, cls: "battle-alert claim", run: () => setIdleReportOpen(true) });
  // 출석만 2층(성문 방어 계단)에서 먼저 연다 — 이벤트 전체(3층)에 묶여 첫 세션에 안 보였다(2026-12-22 통합 피드백 P1)
  if (attendanceDue && ladderOpen("dodge", huntBest)) inboxItems.push({ key: "attendance", small: "출석", title: "오늘 출석 보상 받기", cls: "battle-alert reward", run: () => onOpenAttendance?.() });
  for (const item of routine) if (item.id === "claim" && !item.done && !dismissedAlerts.includes(`routine:${item.id}:${item.detail}`)) inboxItems.push({ key: `claim:${item.detail}`, small: "귀환 정산", title: item.detail, cls: "battle-alert claim", run: () => { dismiss(`routine:${item.id}:${item.detail}`); runRoutine(item); } });
  if (routineReward && !dismissedAlerts.includes(`routine-reward:${character.routineClaimedDate}`)) inboxItems.push({ key: "routine-reward", small: "일일 루틴", title: `보상 받기 · 보석 ${ROUTINE_REWARD_GEMS}`, cls: "battle-alert reward", claim: true, until: "오늘 자정까지", run: () => { dismiss(`routine-reward:${character.routineClaimedDate}`); void claimRoutine(); } });
  if (recommendation && !dismissedAlerts.includes(`recommend:${recommendation.title}`)) inboxItems.push({ key: "recommend", small: recommendation.tone === "claim" ? "받을 보상" : "성장 알림", title: recommendation.title, cls: `battle-alert tone-${recommendation.tone}`, run: () => { dismiss(`recommend:${recommendation.title}`); runAction(recommendation.action); } });
  if (promoAlert && promoNext) inboxItems.push({ key: "promo", small: "승급전", title: `${promoNext.title} 도전`, cls: "battle-alert reward promo-alert", run: () => setPromoOpen(true) });
  if (urgentNow && !boss && ladderOpen("urgent", huntBest)) { const left = Math.max(0, urgentNow.deadline - nowTick); inboxItems.push({ key: "urgent", small: "긴급 의뢰", title: `현상범 · ${Math.floor(left / 60000)}:${String(Math.floor((left % 60000) / 1000)).padStart(2, "0")} 남음`, cls: "battle-alert reward urgent-alert", run: () => setUrgentOpen(true) }); }
  // 구매 추천은 우편함에서 뺐다(2026-11-16 정리 — 받을 것 사이에 판매 권유가 같은 모양으로 섞였다). 상점 시트가 같은 추천을 보여 준다
  if (hotClaim && ladderOpen("events", huntBest) && !dismissedAlerts.includes(`hottime:${hotClaim.id}:${dateKey()}`)) inboxItems.push({ key: "hottime", small: "핫타임", title: `${hotClaim.label} · 보석 ${hotClaim.gems}`, cls: "battle-alert reward hottime-alert", claim: true, until: `${hotClaim.endHour}시까지`, run: () => { dismiss(`hottime:${hotClaim.id}:${dateKey()}`); void claimHotInbox(); } });
  inboxRef.current = inboxItems;
  // 맵 스테이지별 NPC 퀘스트 & 캠프 시간별 랜덤 상인 (2026-12-23)
  const activeStageNpc = stageNpcFor(save.stage);
  const stageQuestRows = STAGE_QUESTS.map((q) => {
    const prog = Math.min(q.goal, q.progressOf(character, save.bestStage, save.equipmentTraining.weaponMastery, stageNpcTalked));
    const claimed = stageQuestClaimed.includes(q.id);
    const done = prog >= q.goal;
    return { q, prog, done, claimed, claimable: done && !claimed };
  });
  const stageClaimableCount = stageQuestRows.filter((r) => r.claimable).length;
  // 돌발 퀘스트 창은 한 번에 하나만 보여 준다(2026-12-31, 사용자: "해당 스테이지 퀘스트 1개만 받기 버튼이 있고 … 미리 보는 애니메이션으로").
  //   고르는 차례: ① 받을 보상이 있는 줄(지난 지역 것도) ② 지역 대장을 넘어 나담이 열렸으면 나담 ③ 이 지역의 아직 못 끝낸 첫 줄
  const areaQuestRows = stageQuestRows.filter((r) => r.q.areaId === activeStageNpc.areaId);
  const nadamOpenNow = save.stage >= stageCeilingFor(character.pioneeredArea) && character.pioneeredArea < HUNTING_AREAS.length;
  /** 지역 끝 대장을 잡고 다음 지역(나담)을 기다리는 중 */
  const gateParked = nadamOpenNow && !qaUnlockOpen() && (save.gateCleared ?? 0) === save.stage;
  const featuredQuest = stageQuestRows.find((r) => r.claimable)
    ?? (nadamOpenNow ? areaQuestRows.find((r) => !r.done && r.q.go === "nadam") : undefined)
    ?? areaQuestRows.find((r) => !r.done)
    ?? null;
  const npcTalkRow = stageQuestRows.find((r) => r.q.talk === activeStageNpc.id);
  const npcTalkPending = !!npcTalkRow && !npcTalkRow.done;
  const talkToNpc = () => {
    if (!stageNpcTalked.includes(activeStageNpc.id)) {
      const next = [...stageNpcTalked, activeStageNpc.id];
      setStageNpcTalked(next);
      saveStageNpcTalked(userHash, next);
    }
    setNpcTalk(true);
  };
  const inboxClaimableCount = inboxItems.filter((it) => it.claim || it.key === "attendance" || it.key === "idle-return").length;
  const claimStageQuest = async (q: StageQuestDef) => {
    if (stageQuestClaimed.includes(q.id)) return;
    const nextClaimed = [...stageQuestClaimed, q.id];
    setStageQuestClaimed(nextClaimed);
    saveStageQuestClaimed(userHash, nextClaimed);
    sfxIdleClaim();
    if (q.reward.kind === "gold") {
      setSave((prev) => ({ ...prev, gold: prev.gold + q.reward.amount }));
    } else {
      const next = await updateCharacterProgress(userHash, (c) => ({
        ...c,
        redGems: c.redGems + (q.reward.kind === "gems" ? q.reward.amount : 0),
        enhancementMaterials: c.enhancementMaterials + (q.reward.kind === "materials" ? q.reward.amount : 0),
        sharedCoins: c.sharedCoins + (q.reward.kind === "silver" ? q.reward.amount : 0),
      }));
      setCharacter(next);
      setRedGems(next.redGems);
    }
    flash(`퀘스트 완료 · ${q.title} (${stageRewardText(q.reward)})`, 2400);
  };
  /** 쌓인 퀘스트 보상을 한 번에 — 받음 표를 한 번에 적는다(하나씩 부르면 앞에 적은 표를 덮어써 같은 보상을 또 받게 된다) */
  const claimAllStageQuests = async () => {
    const rows = stageQuestRows.filter((r) => r.claimable);
    if (rows.length === 0) return;
    const nextClaimed = [...stageQuestClaimed, ...rows.map((r) => r.q.id)];
    setStageQuestClaimed(nextClaimed);
    saveStageQuestClaimed(userHash, nextClaimed);
    sfxIdleClaim();
    const sum = (kind: StageQuestDef["reward"]["kind"]) => rows.reduce((a, r) => a + (r.q.reward.kind === kind ? r.q.reward.amount : 0), 0);
    const gold = sum("gold"), gems = sum("gems"), materials = sum("materials"), silver = sum("silver");
    if (gold > 0) setSave((prev) => ({ ...prev, gold: prev.gold + gold }));
    if (gems + materials + silver > 0) {
      const next = await updateCharacterProgress(userHash, (c) => ({ ...c, redGems: c.redGems + gems, enhancementMaterials: c.enhancementMaterials + materials, sharedCoins: c.sharedCoins + silver }));
      setCharacter(next);
      setRedGems(next.redGems);
    }
    flash(`퀘스트 보상 ${rows.length}개를 받았습니다`, 2400);
  };
  // 특별 상인 2판(2026-12-31, titans/campMerchant) — 3시간마다 새 진열 8종 · 진열마다 새로고침(1번 공짜, 그 뒤 보석). 진열이 바뀌면 산 기록도 비운다
  const curMerchantPeriod = merchantPeriodKey(nowTick);
  const merchant: MerchantState = merchantState.period === curMerchantPeriod ? merchantState : { period: curMerchantPeriod, reroll: 0, bought: [] };
  const merchantOffers = merchantLineup(curMerchantPeriod, merchant.reroll, userHash, killGold(Math.max(1, save.stage), false, false));
  const merchantNextCost = merchantRefreshCost(merchant.reroll);
  const commitMerchant = (next: MerchantState) => { setMerchantState(next); saveMerchantState(userHash, next); };
  const buyMerchantOffer = async (offer: MerchantOffer) => {
    if (merchant.bought.includes(offer.id)) return;
    if (offer.currency === "gold" && saveRef.current.gold < offer.price) { flash("골드가 부족합니다"); return; }
    if (offer.currency === "silver" && character.sharedCoins < offer.price) { flash("은화가 부족합니다"); return; }
    if (offer.currency === "gems" && redGems < offer.price) { flash("보석이 부족합니다"); return; }
    const got = (k: MerchantReward["kind"]) => offer.rewards.reduce((n, r) => n + (r.kind === k ? r.amount : 0), 0);
    const gold = got("gold") - (offer.currency === "gold" ? offer.price : 0), cores = got("skillCores");
    if (gold || cores) setSave((prev) => ({ ...prev, gold: Math.max(0, prev.gold + gold), skillInventory: cores ? { ...prev.skillInventory, skillCores: prev.skillInventory.skillCores + cores } : prev.skillInventory }));
    const nextChar = await updateCharacterProgress(userHash, (c) => ({
      ...c,
      sharedCoins: Math.max(0, c.sharedCoins - (offer.currency === "silver" ? offer.price : 0)),
      redGems: Math.max(0, c.redGems - (offer.currency === "gems" ? offer.price : 0) + got("gems")),
      enhancementMaterials: c.enhancementMaterials + got("materials"),
      shoulderShards: c.shoulderShards + got("shoulderShards"),
      idleBoostUntil: got("boostHours") ? Math.max(Date.now(), c.idleBoostUntil) + got("boostHours") * 3_600_000 : c.idleBoostUntil,
    }));
    setCharacter(nextChar);
    setRedGems(nextChar.redGems);
    commitMerchant({ ...merchant, bought: [...merchant.bought, offer.id] });
    sfxPurchase();
    flash(`특가 구매 · ${offer.name}`, 2400);
  };
  const refreshMerchant = async () => {
    const cost = merchantRefreshCost(merchant.reroll);
    if (cost === null) { flash(`새로고침을 다 썼어요 · ${merchantClock(msUntilNextPeriod(nowTick))} 뒤 새 진열`, 2600); return; }
    if (cost > 0) {
      if (redGems < cost) { flash("보석이 부족합니다"); return; }
      const nextChar = await updateCharacterProgress(userHash, (c) => ({ ...c, redGems: Math.max(0, c.redGems - cost) }));
      setCharacter(nextChar);
      setRedGems(nextChar.redGems);
    }
    commitMerchant({ period: curMerchantPeriod, reroll: merchant.reroll + 1, bought: [] });
    sfxUiTap();
    flash("상인이 짐을 새로 풀었어요", 1800);
  };
  // 다음 목표 — ① 지금 바로 되는 목표(소환 · 학습) ② 다음 해금 계단(사냥터 층) ③ 남은 목표(다음 지역 등)
  const nextLine = (() => {
    const open = nextGoals.filter((g) => !dismissedAlerts.includes(`goal:${g.id}:${g.value}`) && (!g.lock || ladderOpen(g.lock, huntBest)));
    // 첫 목표 — 무기 강화 한 번(옛 말풍선 "골드가 모였습니다" 자리, 2026-12-21). 살 수 있으면 누르면 바로 올리고, 아직이면 추천 강화 단추를 반짝인다
    if (character.onboardingStep === 0 && save.equipmentTraining.weaponMastery < 2) return { art: undefined as string | undefined, small: "첫 목표", text: bestUpgrade ? "무기 강화 한 번" : "골드 모아 무기 강화", cls: `battle-alert goal${bestUpgrade ? " done" : ""} goal-train`, run: () => { if (bestUpgrade) { doBestUpgrade(); return; } const el = document.querySelector<HTMLElement>(".titans-field .hud-best-upgrade"); if (el) { el.classList.add("coach-pulse"); window.setTimeout(() => el.classList.remove("coach-pulse"), 2400); } } };
    // 둘째 목표 — 장비 강화 한 번(2026-12-23 봇 피드백 "골드가 쌓여도 쓸 곳이 무기 하나뿐"). 투구 · 갑옷 · 장갑 · 신발 중 가장 싼 칸을 한 단계 올려 장비 탭이 골드를 쓰는 곳임을 알린다
    if (character.onboardingStep === 0 && GEAR_PARTS.every((p) => (save.equipmentTraining[`${p}Mastery` as "helmetMastery"] ?? 0) === 0)) {
      const pick = GEAR_PARTS.map((p) => ({ p, cost: gearTrainingCost(p, 0) })).sort((a, b) => a.cost - b.cost)[0];
      const ok = save.gold >= pick.cost;
      return { art: undefined as string | undefined, small: "둘째 목표", text: ok ? "장비 강화 한 번" : "골드 모아 장비 강화", cls: `battle-alert goal${ok ? " done" : ""} goal-gear`, run: () => {
        if (saveRef.current.gold < pick.cost) { flash("장비 탭에서 골드로 장비 네 부위를 강화합니다", 2600); return; }
        const key = `${pick.p}Mastery` as "helmetMastery";
        sfxUpgrade();
        setSave((prev) => (prev.gold < pick.cost || (prev.equipmentTraining[key] ?? 0) > 0 ? prev : { ...prev, gold: prev.gold - pick.cost, equipmentTraining: { ...prev.equipmentTraining, [key]: 1 } }));
        flash(`${GEAR_PART_DEF[pick.p].name} Lv.1 · ${GEAR_PART_DEF[pick.p].stat} ${GEAR_PART_DEF[pick.p].format(GEAR_PART_DEF[pick.p].perLevel)}. 장비 탭에서 더 올릴 수 있습니다`, 3000);
      } };
    }
    // 셋째 목표 — 자동 강화 켜기(초원 수비전과 같은 STAGE 2 부터). 켜 두면 손을 놓아도 골드가 강화로 이어진다. 한 번 켠 뒤로는 나오지 않는다 · 첫째 · 둘째처럼 새 계정만
    if (character.onboardingStep === 0 && !autoTrain && !autoTrainSeen && ladderOpen("dodge", huntBest)) {
      return { art: undefined as string | undefined, small: "셋째 목표", text: "자동 강화 켜기", cls: "battle-alert goal done goal-auto-train", run: () => { setAutoTrain(true); flash("자동 강화를 켰습니다. 골드가 모이면 알아서 강화합니다", 2600); } };
    }
    const now = open.find((g) => g.done);
    if (now) return { art: now.art, small: now.label, text: now.value, cls: `battle-alert goal done goal-${now.id}`, run: () => { dismiss(`goal:${now.id}:${now.value}`); now.onClick(); } };
    const step = nextLadder(huntBest);
    // 접힌 목표 알약에 진행 칩(2026-12-22 통합 피드백 "수비전까지 8/10") — 바로 다음 층에 열리면 이 층 처치 수, 아니면 열리는 층
    if (step) return { art: undefined as string | undefined, chip: huntBest + 1 === step.stage && save.stage === huntBest && !boss ? `${step.name}까지 ${Math.min(wave, MOBS_PER_STAGE)}/${MOBS_PER_STAGE}` : `${step.name} · S${step.stage}`, small: "다음 열림", text: `${step.name} · STAGE ${step.stage}`, cls: "battle-alert goal ladder-goal", run: () => flash(ladderLockLine(step.id), 3000) };
    // 계단이 다 열린 뒤엔 스킬 칸 레벨이 열리는 층(2026-12-30 준카소 피드백 6/7-1: 15층 천탑 뒤로 다음 목표가 비었다)
    const slotStep = nextSlotLevelStage(huntBest);
    if (slotStep) { const nm = `${SLOT_LABEL[slotStep.slot]} 칸 Lv${slotStep.level}`; return { art: undefined as string | undefined, chip: `${nm} · S${slotStep.stage}`, small: "다음 열림", text: `${nm} · STAGE ${slotStep.stage}`, cls: "battle-alert goal ladder-goal", run: () => flash(`STAGE ${slotStep.stage}에서 ${SLOT_LABEL[slotStep.slot]} 칸 레벨이 오릅니다(Lv${slotStep.level})`, 3000) }; }
    const g = open[0];
    return g ? { art: g.art, small: g.label, text: g.value, cls: `battle-alert goal goal-${g.id}`, run: () => { dismiss(`goal:${g.id}:${g.value}`); g.onClick(); } } : null;
  })();
  // 다음 목표 배너는 내용이 바뀔 때 10초 보이고 접힌다 · 90초마다 10초 다시(2026-12-21 라이브 재테스트 3번: "학습 가능" 배너가 계속 떠 STAGE 제목을 가렸다) · 접힌 동안은 빨간 점(goal-dot), 누르면 다시 10초
  const goalKey = nextLine?.text ?? "";
  const [goalShown, setGoalShown] = useState({ key: "", at: 0 });
  useEffect(() => { if (goalKey !== goalShown.key) setGoalShown({ key: goalKey, at: Date.now() }); }, [goalKey, goalShown.key]);
  const goalFresh = goalKey === goalShown.key && (nowTick - goalShown.at) % 90000 < 10000;
  // 처음 한 번만 뜨는 안내 줄(상단 바 아래 2.5초) — 스킬 AUTO 를 끈 채 스킬이 처음 준비됐을 때 · 위에서 보기 집중 수치.
  // 시작 이야기 · 버튼 안내 같은 창(aria-modal)이 덮여 있는 동안은 세지 않는다 — 덮인 채 떴다 지나가면 안내가 없던 것과 같다
  const showHint = (text: string, ms = 2500) => {
    const key = Date.now();
    setHuntHint({ text, key });
    window.setTimeout(() => setHuntHint((h) => (h?.key === key ? null : h)), ms);
  };
  const hintSeen = (id: string) => { try { if (localStorage.getItem(`dodgebullets:hint:${id}`)) return true; localStorage.setItem(`dodgebullets:hint:${id}`, "1"); } catch { /* 저장 불가 */ } return false; };
  const readySkillName = !save.autoSkill && ready
    ? SKILLS.find((sk) => sk.slot !== "passive" && save.skillInventory.equipped[sk.slot] === sk.id && save.skillInventory.learned.includes(sk.id) && (cds[sk.id] ?? 0) <= 0)?.name
    : undefined;
  const readySkillRef = useRef<string | undefined>(undefined);
  readySkillRef.current = readySkillName;
  useEffect(() => {
    if (!ready) return;
    let shownSec = 0;   // 덮이지 않은 사냥 화면을 본 초
    const t = window.setInterval(() => {
      if (modalUp() || document.querySelector(".titans-toast, .hunt-hint, .titans-layer.is-management-page, .titans-layer.growth-open")) return;
      shownSec += 1;
      if (readySkillRef.current && shownSec >= 2 && !hintSeen("skill-tap")) { showHint(`${readySkillRef.current} 준비! 아래 단추를 직접 누르면 피해 최대 +${Math.round(CTL_MAX * 100)}%`, 3000); return; }
      if (topView && shownSec >= 9 && !hintSeen("focus")) showHint("집중: 직접 움직이거나 치면 차올라 피해 최대 +30%", 3000);
    }, 1000);
    return () => window.clearInterval(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, topView]);
  const runAdvice = (a: AdviceAction) => {
    setAdviceOpen(false);
    if (a.kind === "content") openContent(a.content);
    else if (a.tab === "gacha") openAllyDraw();
    else setTab(a.tab);
  };
  const adviceCost = (a: PurchaseAdvice) => a.cost.filter((c) => c.amount > 0).map((c) => `${CURRENCY_LABEL[c.currency]} ${formatWallet(c.amount)}`).join(" · ");
  // 도감 발견 — 사냥터에 처음 나온 몬스터 그림을 기록한다 (2026-10-06, 미발견은 도감에서 실루엣)
  const fieldArtKey = monsterArtKey(monsterAssetFor(kind, faceArea, boss, chesterson, "idle", faceStage));
  useEffect(() => {
    if (!fieldArtKey || character.seenMonsters.includes(fieldArtKey) || fieldArtKey === "golden-lion-clean") return;
    void updateCharacterProgress(userHash, (current) => (current.seenMonsters.includes(fieldArtKey) ? current : { ...current, seenMonsters: [...current.seenMonsters, fieldArtKey] })).then(setCharacter).catch(() => {});
  }, [fieldArtKey, character.seenMonsters, userHash]);
  const warmupLeft = Math.max(0, character.warmupUntil - (huntPausedWallRef.current || nowTick));
  const idlePreview = useMemo(
    () => (character.sessionCount <= 3 ? computeIdleYield(character, save.stage, save.skillInventory.equipped, 8 * 3600) : null),
    [character, save.stage, save.skillInventory.equipped],
  );
  const runAction = (action: RecommendAction) => {
    if (action.kind === "content") openContent(action.content);
    else if (action.kind === "tab") setTab(action.tab);
    else if (action.kind === "events") {
      if (onOpenEvents) onOpenEvents(action.tab);
      else flash("설정 › 모험가 이벤트에서 열 수 있습니다");
    }
  };
  const runRoutine = (item: RoutineItem) => {
    if (item.go.kind === "claim") {
      flash(item.done ? `오늘 ${NAMES.idleClaim}은 이미 받았습니다` : `방치 보상은 다시 들어올 때 ${NAMES.idleClaim}으로 받습니다. ${NAMES.rift}에서는 바로 받습니다.`);
      if (!item.done && onOpenEvents) onOpenEvents("rift");
      return;
    }
    if (item.go.kind === "content") runAction({ kind: "content", content: item.go.content });
    else if (item.go.kind === "events") runAction({ kind: "events", tab: item.go.tab });
    else runAction({ kind: "tab", tab: item.go.tab });
  };
  /** 우편함 핫타임 받기 — EventCenter.claimHotTimeOnce 와 같은 값 · 같은 키(최신 저장을 읽어 두 번 받지 않는다) */
  const claimHotInbox = async () => {
    const day = dateKey();
    const latest = await loadEventSave(userHash);
    const win = claimableHotTime(latest.claimed, day);
    if (!win) { setEvents(latest); return; }
    setEvents(await updateEventSave(userHash, (cur) => ({ ...cur, claimed: [...cur.claimed, hotTimeClaimKey(win.id, day)] })));
    const next = await updateCharacterProgress(userHash, (current) => ({ ...current, redGems: current.redGems + win.gems, enhancementMaterials: current.enhancementMaterials + win.stones, eventCoins: current.eventCoins + win.eventCoins }));
    setCharacter(next);
    setRedGems(next.redGems);
    flash(`${win.label} 받음 · 보석 +${win.gems} · 강화석 +${win.stones} · 이벤트 코인 +${win.eventCoins}`);
  };
  const claimRoutine = async () => {
    if (!routineReward) return;
    sfxIdleClaim();
    const today = new Date().toLocaleDateString("sv-SE");
    const next = await updateCharacterProgress(userHash, (current) =>
      current.routineClaimedDate === today ? current : addSeasonXp({ ...current, routineClaimedDate: today, redGems: current.redGems + ROUTINE_REWARD_GEMS }, SEASON.xp.routine),
    );
    setCharacter(next);
    setRedGems(next.redGems);
    flash(`오늘 루틴 완료: 보석 +${ROUTINE_REWARD_GEMS}`);
  };

  const paidProductsUnlocked = paidOffersUnlocked(character);
  /**
   * 퀘스트 단추 = 자동 진행 (2026-12-18 사용자: "꼭 해야하는지 모르겠음 버튼을 누르면 자동으로 진행되게 · 돈이 들때만 경고창") — 10분 보너스는 공짜라 바로 받고,
   * 골드로 올릴 단계가 있으면 확인 창(얼마 · 몇 단계)을 띄운다. 할 일이 없으면 false — 예전처럼 목록을 연다
   */
  const runQuestAuto = (): boolean => {
    const cur = saveRef.current, unit = goldDeflator(cur.stage);
    let did = false;
    const bonus = claimQuestBonus(cur.quests, Date.now(), unit);
    if (bonus) {
      setSave((prev) => { const rr = claimQuestBonus(prev.quests, Date.now(), goldDeflator(prev.stage)); return rr ? { ...prev, gold: prev.gold + rr.gold, quests: { ...rr.state, prog: questProgRef.current.length ? questProgRef.current.slice() : rr.state.prog } } : prev; });
      flash(`퀘스트 10분 보너스 · 골드 +${formatGold(bonus.gold)}`);
      did = true;
    }
    const plan = planAutoQuests(cur.quests, Math.floor((cur.gold + (bonus?.gold ?? 0)) * QUEST_AUTO_SHARE), unit);
    if (plan.count > 0) { setQuestAuto({ count: plan.count, cost: plan.cost }); return true; }
    return did;
  };
  const applyQuestAuto = () => {
    setQuestAuto(null);
    let got = 0;
    setSave((prev) => {
      const plan = planAutoQuests(prev.quests, Math.floor(prev.gold * QUEST_AUTO_SHARE), goldDeflator(prev.stage));
      got = plan.count;
      return plan.count > 0 ? { ...prev, gold: prev.gold - plan.cost, quests: { ...plan.state, prog: questProgRef.current.length ? questProgRef.current.slice() : plan.state.prog } } : prev;
    });
    window.setTimeout(() => flash(got > 0 ? `퀘스트 ${got}단계 올렸어요 · 골드는 시간마다 저절로 들어와요` : "올릴 퀘스트가 없어요"), 0);
  };
  // 재화 탭 현금 결제 칸 (2026-12-18 사용자: "재화에는 현금 결제 보석구매 추가 — 광고 제거 + 초보자/중급/고급 패키지") — 패키지 탭에서는 뺀다
  const cashProducts = CASH_TAB_IDS.map((id) => STORE_PRODUCTS.find((p) => p.id === id)).filter((p): p is StoreProduct => !!p && p.visible && productOnSale(p.id) && !(p.id === "remove-ads" && (character.adFree || !adsConfigured())))
    .filter((p) => !(p.id === "remove-ads" && character.adFree)).filter((p) => !p.id.startsWith("adventurer-") || !packagePurchased(character, p.id));
  /** 유료 상품 카드 한 장 — 패키지 탭 · 재화 탭(현금 결제 칸)이 같이 쓴다(2026-12-18) */
  const renderPaidCard = (product: StoreProduct) => {
          const claimed = character.claimedRewards.includes(`free-store-v1:${product.id}`);
          const deal = dealState(character, product.id, nowTick);
          const dealLabel = deal === "bought" ? (product.id === "daily-deal" ? "오늘 구매 완료" : "이번 주 구매 완료") : deal === "weekday" ? "토·일 한정" : null;
          const doubleReady = firstDoubleAvailable(character, product.id);
          // 실결제 전용 상품(캐릭터·월정액)은 무료 체험 지급 대상이 아니다 — Play Billing 연동 후 판매
          const paidOnly = product.id.startsWith("char-") || product.id === "patron-30d" || product.id === "remove-ads";
          // 든 것이 그림 줄(PaidContents)로 보이는 상품은 같은 글자 줄을 다시 펼치지 않는다 (2026-12-18)
          const lines = SHOP_COPY[product.id]?.lines ?? (paidContents(product.id).length > 0 ? [] : product.contents);
          const pkgIsOpen = product.id === "remove-ads" || pkgOpen === product.id;
          return <article key={product.id} className={`titans-card premium-product-card pkg-row ${pkgIsOpen ? "is-open" : ""} ${product.id.startsWith("gems-") ? "gem-pack" : ""}`} data-product={product.id} onClick={(e) => { if (!(e.target as Element).closest("button") && lines.length > 0 && product.id !== "remove-ads") setPkgOpen(pkgOpen === product.id ? null : product.id); }}>
          <ProductIcon id={product.id} />
          <div><strong>{product.name} {product.badge && <em>{product.badge}</em>}{(() => {
            // 보석팩 보너스 — 기준 팩(80개) 가격 대비, 화면 가격으로 계산한 값만 (근거 없는 % 를 쓰지 않는다)
            const gems = purchaseGrant(product.id)?.gems ?? 0;
            const base = STORE_PRODUCTS.find((p) => p.id === "gems-80");
            const pct = product.id.startsWith("gems-") && product.id !== "gems-80" && base ? gemPackBonusPercent(gems, priceLabel(product), priceLabel(base), 8) : null;
            return pct ? <em className="gem-bonus-badge">+{pct}% 보너스</em> : null;
          })()}{product.id === "gate-fund" && <em className="gem-bonus-badge">수령: 보급·임무</em>}{doubleReady && <em className="first-double-badge">첫 구매 2배</em>}{momentBonusGems(character, product.id, nowTick) > 0 && <em className="moment-bonus-badge">지금 +{momentBonusGems(character, product.id, nowTick)} 보석</em>}</strong><p>{SHOP_COPY[product.id]?.blurb ?? product.description}</p><PaidContents productId={product.id} />{lines.length > 0 && pkgIsOpen && <small className="shop-lines">{lines.map((line) => <i key={line}>{line}</i>)}</small>}{lines.length > 0 && product.id !== "remove-ads" && <button type="button" className="pkg-more" aria-label={pkgIsOpen ? "접기" : "자세히"} aria-expanded={pkgIsOpen} onClick={() => setPkgOpen(pkgOpen === product.id ? null : product.id)}>{pkgIsOpen ? "▴" : "▾"}</button>}</div>
          {paidOnly || !FREE_STORE_ENABLED ? (
            <button type="button" className={paymentsConfigured() ? "paid-buy" : ""} title={paymentsConfigured() ? "스토어 결제" : QA_BUILD && testModeEnabled() ? "테스트 구매 (즉시 지급)" : "토스 앱·안드로이드 앱에서 구매할 수 있습니다"} disabled={claimingProduct !== null || dealLabel !== null} onClick={() => void buyPaidProduct(product.id)}>{claimingProduct === product.id ? "결제 중…" : dealLabel ?? priceLabel(product)}</button>
          ) : (
            <button type="button" disabled={claimed || claimingProduct !== null || dealLabel !== null} onClick={() => void claimFreeProduct(product.id)}>{claimed ? "수령 완료" : claimingProduct === product.id ? "지급 중…" : dealLabel ?? "무료 1회 (QA)"}</button>
          )}
        </article>;
  };

  // 스킬 예상 DPS 보정 (점검표 #5) — 장착 액티브의 평균 업타임 가중치 합. 정확한 시뮬이
  // 아니라 "이 조합이 얼마나 강한가"의 상대 지표다.
  const skillDpsPreview = useMemo(
    () =>
      SKILLS.reduce((sum, sk) => {
        if (save.skillInventory.equipped[sk.slot] !== sk.id || !save.skillInventory.learned.includes(sk.id)) return sum;
        return sum + skillPreviewPct(sk.id, save.skillInventory.levels[sk.id]);
      }, 0),
    [save.skillInventory],
  ).toFixed(0);

  /** 자동 장착 (2026-11-19, titans/skills.bestSkillLoadout) — 칸마다 배운 스킬 중 예상 보정이 가장 큰 것. 잠긴 칸(비트 숙련 0)은 그대로 */
  const autoLoadout = useMemo(() => {
    const locks = slotLevels(character);
    return cappedSkillLoadout(save.skillInventory, (slot) => qaOpen || locks[slot] > 0, skillCap);
  }, [save.skillInventory, character, qaOpen, skillCap]);
  const autoChanged = SLOT_ORDER.filter((slot) => autoLoadout[slot] !== save.skillInventory.equipped[slot]);
  const autoPreview = SLOT_ORDER.reduce((sum, slot) => { const id = autoLoadout[slot]; return id && save.skillInventory.learned.includes(id) ? sum + skillPreviewPct(id, save.skillInventory.levels[id]) : sum; }, 0).toFixed(0);
  const autoEquipSkills = () => {
    if (!autoChanged.length) { flash("이미 가장 좋은 스킬을 끼고 있습니다"); return; }
    const locks = slotLevels(character);
    setSave((prev) => ({ ...prev, skillInventory: { ...prev.skillInventory, equipped: cappedSkillLoadout(prev.skillInventory, (slot) => qaOpen || locks[slot] > 0, skillCap) } }));
    const first = autoLoadout[autoChanged[0]];
    if (first) previewSkillEquip(first);
    flash(`자동 장착: ${autoChanged.length}칸 바꿈, 스킬 보정 +${autoPreview}%`);
  };
  /** 강화 단추 하나 (2026-11-19, 사용자 "카드 소진과 골드 강화를 하나로") — 카드로 오를 Lv 이 있으면 카드부터(무료), 없으면 골드 1Lv */
  const enhanceSkill = (id: TitanSkillId) => {
    if (skillCardPlan(saveRef.current.skillInventory, id).used > 0) consumeSkillCard(id);
    else upgradeSkill(id);
  };

  /** 추천 편성 (점검표 #4) — DPS 상위를 뽑되 원거리 2명을 보장해 엄호 사격 시너지를 켠다 */
  const recommendParty = async () => {
    const ceiling = stageCeilingFor(character.pioneeredArea);
    const owned = HEROES.filter((h) => save.heroes[h.id] > 0 && canFieldAlly(h.id, h.unlockStage, ceiling, character.claimedRewards) && !character.expeditions.some((e) => e.allyId === h.id));
    const slots = partySlotCount(character.towerBestFloor, character.partyCap);
    const dpsOf = (h: (typeof HEROES)[number]) =>
      heroDps(h, save.heroes[h.id]) * starMultiplier(effectiveStars(character.allyStars[h.id], save.heroes[h.id]));
    const sorted = [...owned].sort((a, b) => dpsOf(b) - dpsOf(a));
    const pick = sorted.slice(0, slots).map((h) => h.id);
    const rangedIn = pick.filter((id) => ALLY_ROLE[id] === "ranged").length;
    const rangedOut = sorted.filter((h) => ALLY_ROLE[h.id] === "ranged" && !pick.includes(h.id));
    for (let i = rangedIn; i < 2 && rangedOut.length > 0 && pick.length >= 2; i += 1) {
      const swapIdx = [...pick].reverse().findIndex((id) => ALLY_ROLE[id] !== "ranged");
      if (swapIdx < 0) break;
      pick.splice(pick.length - 1 - swapIdx, 1, rangedOut.shift()!.id);
    }
    const next = await updateCharacterProgress(userHash, (current) => ({ ...current, partyIds: pick }));
    setCharacter(next);
    flash(`추천 편성 적용: ${pick.length}명 출전`);
  };

  // 첫 60초 코치 (점검표 #1) — 단추를 누르거나 10초가 지나면 완전히 닫는다(가운데 떠서 사냥터를 가리지 않게)
  const coach = useMemo((): { id: string; text: string; target: "sword" | "heroes" } | null => {
    if (character.onboardingStep > 0) return null;
    // 살 수 있을 때만 띄운다(2026-12-21 자체평가 — 골드 7 · 비용 17 로 못 살 때 떴다가 10초 뒤 사라져, 정작 살 수 있을 땐 없었다)
    // 첫 강화 안내는 말풍선 대신 목표 줄(nextLine 의 "첫 목표")로 옮겼다(2026-12-21 사용자: "퀘스트로만 가이드")
    if (ALLIES_ON && save.heroes.mia <= 0 && ladderOpen("allies", huntBest) && !coachDismissed.includes("summon")) return { id: "summon", text: "동료 탭에서 스카우트 미아를 소환하세요", target: "heroes" as const };
    return null;
  }, [character.onboardingStep, save.heroes.mia, save.equipmentTraining.weaponMastery, huntBest, coachDismissed, bestUpgrade]);
  const coachId = coach?.id ?? null;
  const coachRef = useRef<HTMLButtonElement>(null);
  const [coachAnchor, setCoachAnchor] = useState<{ right: number; bottom: number; arrowRight: number } | null>(null);
  // 말풍선은 가리키는 단추(강화) 바로 위에 붙이고, 보인 뒤 10초가 지나면 완전히 닫는다
  useEffect(() => {
    if (!coachId) { setCoachAnchor(null); return; }
    const place = () => {
      if (topView && coach?.target === "sword" && !growthOpen && !MANAGEMENT_PAGE_COPY[tab]) {
        const up = document.querySelector<HTMLElement>(".titans-field .hud-best-upgrade");
        if (up) {
          const r = up.getBoundingClientRect();
          if (r.width > 0 && r.height > 0) {
            // PC 웹 기둥(webFrame)은 .titans-layer 가 fixed 기준 상자가 되므로, window 대신 그 상자 기준으로 잡는다
            const host = (coachRef.current?.offsetParent as HTMLElement | null) ?? document.querySelector<HTMLElement>(".titans-layer");
            const hr = host ? host.getBoundingClientRect() : { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight };
            const right = Math.max(8, Math.round(hr.right - r.right));
            const bottom = Math.max(62, Math.round(hr.bottom - r.top + 12));
            const arrowRight = Math.max(16, Math.round(r.width / 2 - 6));
            setCoachAnchor({ right, bottom, arrowRight });
            return;
          }
        }
      }
      setCoachAnchor(null);
    };
    place();
    let shown = 0;
    const t = window.setInterval(() => {
      place();
      if (!coachRef.current?.getClientRects().length || modalUp()) return;
      shown += 0.25;
      if (shown >= 10) { dismissCoach(coachId); window.clearInterval(t); }
    }, 250);
    window.addEventListener("resize", place);
    return () => { window.clearInterval(t); window.removeEventListener("resize", place); };
  }, [coachId, coach?.target, topView, tab, growthOpen, dismissCoach]);

  const pad = {
    paddingTop: Math.max(12, insets.top),
    paddingRight: Math.max(12, insets.right),
    paddingBottom: Math.max(12, insets.bottom),
    paddingLeft: Math.max(12, insets.left),
  };

  if (!ready) {
    return (
      <div className="titans-layer titans-loading">
        <p>댐 사냥터 준비 중…</p>
      </div>
    );
  }

  /** 순간 제안 카드 (retention-2~5) — 전장 위와 뽑기 페이지 상단에 같은 카드 */
  const closeSheet = () => {
    if (sheetClosing) return;
    setSheetClosing(true);
    window.setTimeout(() => { setSheetClosing(false); setTab("sword"); }, 170);
  };
  const momentOfferCard = (() => {
          const offer = activeMomentOffers(character, nowTick).find((o) => !dismissedOffers.includes(o.productId));
          if (!offer) return null;
          const def = MOMENT_OFFERS[offer.kind as MomentOfferKind];
          const product = STORE_PRODUCTS.find((p) => p.id === offer.productId && paidStoreVisible() && productOnSale(p.id));
          if (!def || !product) return null;
          const doubleReady = firstDoubleAvailable(character, product.id);
          return (
            <div className={`moment-offer kind-${offer.kind}`} role="dialog" data-product={product.id} onPointerDown={(e) => e.stopPropagation()}>
              <CloseX onClose={() => setDismissedOffers((d) => [...d, product.id])} />
              <div className="moment-head">{def.title} <small>{priceLabel(product)}</small>{doubleReady && <small>첫 구매 2배</small>}</div>
              <span className="moment-timer">{momentTimeLeft(offer.until, nowTick)}</span>
              <div className="moment-sub">{def.subtitle} · 지금 사면 보석 +{offer.bonusGems}</div>
              <div className="moment-actions">
                <button type="button" className="moment-buy" disabled={claimingProduct !== null} onClick={() => void buyPaidProduct(product.id)}>{product.name}<em>{priceLabel(product)}</em></button>
                <button type="button" className="moment-later" onClick={() => setDismissedOffers((d) => [...d, product.id])}>나중에</button>
              </div>
            </div>
          );
  })();

  const rideAction: MountAction = rideMoving ? "walk" : rideGuard ? "guard" : animMode === "attack" ? "attack" : "idle";
  // 주인공 · 맞는 몬스터 위 정보 — 옆 보기는 배우 상자 안에, 위에서 보기는 캔버스 앵커(TopdownField heroInfo · targetInfo)에 그린다
  const heroMarker = (
    <>
    <span className={`hero-marker ${TITLES[character.activeTitle ?? ""] || character.heroRank > 0 ? "has-title" : ""}`} aria-hidden="true" style={TITLES[character.activeTitle ?? ""] ? { "--title-color": TITLES[character.activeTitle ?? ""].color } as CSSProperties : character.heroRank > 0 ? { "--title-color": heroRankDef(character.heroRank).markColor } as CSSProperties : undefined} data-rank={character.heroRank}><b>{TITLES[character.activeTitle ?? ""] ? <img className="title-emblem" src={titleEmblem(character.activeTitle ?? "")} alt="" /> : character.heroRank > 0 ? "★ " : ""}{TITLES[character.activeTitle ?? ""]?.name ?? (character.heroRank > 0 ? heroRankDef(character.heroRank).title : character.activeCharacter && character.activeCharacter !== "default" ? CHARACTER_LABEL[character.activeCharacter as CharacterSkinId] ?? "모험가" : skinJob(weaponKind) ?? "모험가")}</b><i>▼</i></span>
    </>
  );
  const heroCastTray = (
    <>
    {/* 시전 이름표 — 영웅을 따라다닌다 (예전엔 화면 가운데 컷인) */}
    {skillVisual && (() => {
      const sd = SKILLS.find((s) => s.id === skillVisual);
      return sd ? (
        <span key={`tag-${skillVisual}-${cds[skillVisual]}`} className={`hero-cast-tag el-${sd.element}`} data-skill={skillVisual}>
          <SkillIcon id={skillVisual} size={22} /><b>{sd.name}</b>
        </span>
      ) : null;
    })()}
    {/* 걸려 있는 강화 — 아이콘 + 남은 초 (어느 스킬이 모험가에게 걸려 있는지) */}
    {(() => {
      const rows = (Object.keys(buffSource) as BuffKind[]).map((k) => {
        const until = k === "crit" ? buffs.critUntil : k === "clone" ? buffs.cloneUntil : k === "war" ? buffs.warcryUntil : k === "haste" ? buffs.hasteUntil : k === "freeze" ? buffs.freezeUntil : buffs.burnUntil;
        return { k, skill: buffSource[k]!, left: Math.ceil((until - now) / 1000) };
      }).filter((r) => r.left > 0);
      return rows.length ? (
        <span className="hero-buff-tray" aria-label="걸려 있는 스킬">
          {rows.map((r) => <span key={r.k} className={`hero-buff k-${r.k}`}><SkillIcon id={r.skill} size={18} /><small>{r.left}</small></span>)}
        </span>
      ) : null;
    })()}
    </>
  );
  const monsterStatus = (
    <>
    {/* 상태 이펙트 (계획안 C): 화상 불꽃 · 빙결 결정 — HUD 칩 없이도 전장에서 읽힌다 */}
    <span className="status-layer" aria-hidden="true">
      {now < buffs.burnUntil && (!buffs.burnBossOnly || boss) && <i className="st-burn"><b /><b /><b /></i>}
      {now < buffs.freezeUntil && <i className="st-freeze"><b /><b /><b /><b /></i>}
    </span>
    </>
  );
  const bossWeakBadge = (
    <>
    {/* 보스 약점 배지 (2026-10-08) — 속성·남은 시간 링. 같은 속성 스킬·동료가 ×1.6 */}
    {boss && bossWeak && (
      <i key={bossWeak.seq} className={`boss-weak weak-${bossWeak.element}`} style={{ "--weak-ms": `${bossWeak.windowMs}ms` } as CSSProperties} aria-label={`약점 ${WEAK_LABEL[bossWeak.element]}`}>
        <b>약점</b><span>{WEAK_LABEL[bossWeak.element]}</span>
      </i>
    )}
    </>
  );

  // 대장간 허브 노드 (2026-12-21) — 장비 탭에 있던 숙련 카드 · 자동 · 일괄과 장비창 아래 칸의 세트 파츠 강화(룬)를 옮겨 왔다
  const gearBag: EquipBagItem[] = character.ownedGear.map((id): EquipBagItem => ({ key: id, slot: gearItemSlot(id), label: gearItemSetLabel(id), icon: assetUrl(gearItemIconPath(id, gearTierOf(character.gearTiers, id))), on: character.equippedGear[gearItemSlot(id)] === id, title: `${gearItemName(id)} · ${gearItemEffectText(id, character.gearSetLevels[id] ?? 0, gearTierOf(character.gearTiers, id))}`, tier: gearTierOf(character.gearTiers, id), tierLabel: gearTierLabel(gearTierOf(character.gearTiers, id)), need: gearMergeCopies(gearTierOf(character.gearTiers, id)), copies: isLimitedGear(id) ? undefined : character.gearCopies[id] ?? 0, mergeable: canMergeGear(id, character.ownedGear, character.gearTiers, character.gearCopies), nextTier: isLimitedGear(id) ? null : nextGearTier(gearTierOf(character.gearTiers, id)), nextIcon: isLimitedGear(id) || !nextGearTier(gearTierOf(character.gearTiers, id)) ? undefined : assetUrl(gearItemIconPath(id, nextGearTier(gearTierOf(character.gearTiers, id)) ?? "N")) }));
  const gearEnhanceBlock = (slot: Exclude<EquipSlotId, "weapon" | "mount">) => {
      const gid = character.equippedGear[slot];
      if (!gid) return null;
      if (isLimitedGear(gid)) return <div className="gear-set-enhance is-limited" data-gear-enhance={gid}><span><b><em className="tier-chip tier-UR">한정</em> {gearItemName(gid)}</b><small>{gearItemEffectText(gid)}</small></span></div>;
      const lv = character.gearSetLevels[gid] ?? 0, cost = gearSetEnhanceCost(lv);
      return (
        <div className="gear-set-enhance" data-gear-enhance={gid}>
          <span><b><em className={`tier-chip tier-${gearTierOf(character.gearTiers, gid)}`}>{gearTierLabel(gearTierOf(character.gearTiers, gid))}</em> {gearItemName(gid)} +{lv}</b><small>{gearItemEffectText(gid, lv, gearTierOf(character.gearTiers, gid))}{cost ? ` → +${gearItemEffectText(gid, lv + 1, gearTierOf(character.gearTiers, gid)).split("+").pop()}` : " (최대)"}</small>{cost && <small className="smithy-have-line">{haveTag(cost.coins, character.sharedCoins, "", "은화 ")}{haveTag(cost.materials, character.enhancementMaterials, "", " · 강화석 ")}</small>}</span>
          <button type="button" disabled={!cost || character.sharedCoins < cost.coins || character.enhancementMaterials < cost.materials} onClick={() => enhanceGearItem(gid)}>{cost ? <>강화<small className="btn-cost">{formatGold(cost.coins)} · 강화석 {cost.materials}</small></> : "최대"}</button>
          {(() => {
            // 룬 홈 (equipment/gearRunes) — +3 · +6 · +9 에서 열림 · 빈 홈 · 새긴 홈을 누르면 후보 세 장
            const open = runeSocketCount(lv), cuts = character.gearRunes[gid] ?? [], res = open >= RUNE_SOCKETS_MAX ? runeResonance(cuts) : null;
            const offer = character.runeOffer, mine = offer && offer.id === gid ? offer : null, nextAt = nextRuneSocketAt(lv);
            const canOpen = character.enhancementMaterials >= RUNE_OPEN_COST.materials && character.sharedCoins >= RUNE_OPEN_COST.coins;
            return (
              <div className={`gear-runes ${res ? `is-resonant res-${res}` : ""}`} data-gear-runes={gid} key={`runes-${runePop}`}>
                <div className="rune-sockets">
                  {Array.from({ length: RUNE_SOCKETS_MAX }, (_, k) => {
                    const cut = k < open ? cuts[k] ?? null : null, picking = !!mine && mine.socket === k;
                    return (
                      <button key={k} type="button" data-socket={k} className={`rune-socket ${k < open ? "" : "is-locked"} ${cut ? `has-rune rune-${cut.rune} g${cut.grade}` : ""} ${picking ? "is-picking" : ""}`} disabled={k >= open || !!offer || !canOpen} title={k >= open ? `+${(k + 1) * 3} 에 열려요` : cut ? `${runeCutText(cut, !!res)}, 누르면 다시 새기기` : "누르면 룬 후보 세 장"} onClick={() => openRuneOffer(gid, k)}>
                        {cut ? <i className="rune-gem" style={{ "--rune": RUNE_DEF[cut.rune].color } as CSSProperties}>{RUNE_GLYPH[cut.rune]}</i> : k < open ? <i className="rune-empty">＋</i> : <small>+{(k + 1) * 3}</small>}
                      </button>
                    );
                  })}
                  <span className="rune-sum">
                    {res ? <b className="rune-res">공명 · {RUNE_DEF[res].name} ×1.5</b> : null}
                    <small>{open === 0 ? `+3 강화하면 룬 홈이 열려요` : mine ? "후보 하나를 골라요" : `${cuts.some(Boolean) ? "새긴 홈을 누르면 다시 새기기" : "빈 홈을 누르면 후보 세 장"} · 강화석 ${RUNE_OPEN_COST.materials}${nextAt ? ` · 다음 홈 +${nextAt}` : ""}`}</small>
                  </span>
                </div>
                {mine && (
                  <div className="rune-offer" role="group" aria-label="룬 고르기">
                    <div className="rune-cands">
                      {mine.cands.map((c, i) => (
                        <button key={`${mine.rolls}-${i}`} type="button" className={`rune-cand rune-${c.rune} g${c.grade}`} style={{ "--rune": RUNE_DEF[c.rune].color, "--i": i } as CSSProperties} onClick={() => pickRune(i)}>
                          <i className="rune-gem">{RUNE_GLYPH[c.rune]}</i>
                          <em className={`rune-grade g${c.grade}`}>{RUNE_GRADE_LABEL[c.grade]}</em>
                          <b>{RUNE_DEF[c.rune].name}</b>
                          <small>{RUNE_DEF[c.rune].stat} {RUNE_DEF[c.rune].fmt(runeCutValue(c))}</small>
                        </button>
                      ))}
                    </div>
                    <div className="rune-offer-bar">
                      <button type="button" className="rune-reroll" disabled={character.enhancementMaterials < RUNE_REROLL_COST.materials} onClick={rerollRuneOffer}>다시 뽑기<small className="btn-cost">강화석 {RUNE_REROLL_COST.materials}</small></button>
                      <button type="button" className="rune-keep" onClick={closeRuneOffer}>그대로 두기</button>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      );
  };
  const smithyGearSlots = (["shoulder", ...GEAR_PARTS] as const).filter((slot) => !!character.equippedGear[slot]);
  /** 비용 / 보유 — 모자라면 빨갛게(2026-12-21 QA: "전후 수치 · 비용 · 보유량을 한 줄로") */
  const haveTag = (cost: number, have: number, unit: string, lead = " · ") => <span className={`smithy-have ${have < cost ? "is-short" : ""}`}>{lead}{formatGold(cost)}{unit} / 보유 {formatGold(Math.floor(have))}</span>;
  // 탈것 강화(강화석) — 장비창 탈것 칸에서 옮겨 왔다. 타고 있는 탈것만
  const smithyMount = isMountId(character.activeMount) ? character.activeMount : null;
  const smithyEnhanceNode = (
    <>
        <div className="smithy-controls">
        {(
          <button
            type="button"
            className={`auto-train-toggle ${autoTrain ? "on" : ""} ${autoTrain && !autoTrainAffordable ? "waiting" : ""}`}
            aria-pressed={autoTrain}
            onClick={() => { setAutoTrain((v) => !v); setAutoTrainHit(null); }}
          >
            <i aria-hidden="true" />
            <b>자동 강화</b>
            <small>{autoTrain ? (autoTrainAffordable ? `가장 싼 장비부터 · ${autoTrainHit?.count ?? 0}회` : "골드가 모이면 이어서 강화") : "켜 두면 골드로 알아서 훈련"}</small>
          </button>
        )}
        {bulkToggle}
        </div>
        {(
          <>
            <article key={autoTrainHit?.slot === "weapon" ? `w${autoTrainHit.seq}` : "w"} data-tier={weaponEquipTier(forgedWeaponLevel)} className={`titans-card equipment-training-card ${autoTrainHit?.slot === "weapon" ? "auto-hit" : ""} ${smithyFocus === "weapon" ? "is-focus" : ""}`} {...focusCard("weapon")}>
              <div className="training-item-icon weapon"><img src={assetUrl(weaponBadgePath(weaponKind, forgedWeaponLevel))} alt="" aria-hidden="true" /></div>
              <div>
                <strong data-tier-label={gearTierLabel(weaponEquipTier(forgedWeaponLevel))}>무기 숙련 · Lv.{save.equipmentTraining.weaponMastery}</strong><p>탭 피해 {formatGold(tapDamage(save.equipmentTraining.weaponMastery + forgeBonus))} → {formatGold(tapDamage(save.equipmentTraining.weaponMastery + 1 + forgeBonus))}{haveTag(equipmentTrainingCost("weapon", save.equipmentTraining.weaponMastery), save.gold, "G")}</p>
              </div>
              <button type="button" disabled={save.gold < equipmentTrainingCost("weapon", save.equipmentTraining.weaponMastery)} onClick={() => trainEquipment("weapon")}>훈련<small className="btn-cost">{goldG(equipmentTrainingCost("weapon", save.equipmentTraining.weaponMastery))}</small></button>
            </article>
            <article data-tier={shoulderEquipTier(SHOULDER_DEFINITIONS[equippedShoulder ?? "scout"].grade)} className={`titans-card equipment-training-card ${smithyFocus === "shoulder" ? "is-focus" : ""}`} {...focusCard("shoulder")}>
              {/* 다른 파츠와 같은 틀·크기 (2026-10-16) — 미장착이면 정찰 견갑을 흐리게 */}
              <div className={`training-item-icon gear-icon shoulder-gear ${equippedShoulder ? "" : "is-empty"}`}><img src={shoulderIconUrl(equippedShoulder ?? "scout")} alt="" aria-hidden="true" /></div>
              <div><strong data-tier-label={gearTierLabel(shoulderEquipTier(SHOULDER_DEFINITIONS[equippedShoulder ?? "scout"].grade))}>{equippedShoulder ? SHOULDER_DEFINITIONS[equippedShoulder].name : "견갑 미장착"} · 숙련 Lv.{save.equipmentTraining.shoulderMastery}</strong><p>{equippedShoulder ? SHOULDER_DEFINITIONS[equippedShoulder].effect : "기본 견갑"}{shoulderTrainingMaterials(save.equipmentTraining.shoulderMastery).expedition > 0 ? ` · 강화석 ${shoulderTrainingMaterials(save.equipmentTraining.shoulderMastery).expedition}` : ""}{shoulderTrainingMaterials(save.equipmentTraining.shoulderMastery).beat > 0 ? ` · 견갑 조각 ${shoulderTrainingMaterials(save.equipmentTraining.shoulderMastery).beat}` : ""}{haveTag(equipmentTrainingCost("shoulder", save.equipmentTraining.shoulderMastery), save.gold, "G")}</p></div>
              <button type="button" disabled={save.gold < equipmentTrainingCost("shoulder", save.equipmentTraining.shoulderMastery) || character.enhancementMaterials < shoulderTrainingMaterials(save.equipmentTraining.shoulderMastery).expedition || character.shoulderShards < shoulderTrainingMaterials(save.equipmentTraining.shoulderMastery).beat} onClick={() => void trainEquipment("shoulder")}>훈련<small className="btn-cost">{goldG(equipmentTrainingCost("shoulder", save.equipmentTraining.shoulderMastery))}</small></button>
            </article>
            {/* 파츠 4종 (2026-10-14, 사용자: "카피바라 키우기처럼 파츠 4개 더 · 총 6개 성장") — 숙련은 사냥 골드, 강화는 대장간 */}
            {GEAR_PARTS.map((part) => {
              const def = GEAR_PART_DEF[part];
              const lv = save.equipmentTraining[`${part}Mastery` as "helmetMastery"] ?? 0;
              const enh = character.gearEnhance?.[part] ?? 0;
              const cost = gearTrainingCost(part, lv);
              const now = gearPartValue(part, lv, enh), next = gearPartValue(part, lv + 1, enh);
              const capped = now >= def.cap;
              return (
                <article key={autoTrainHit?.slot === part ? `${part}${autoTrainHit.seq}` : part} className={`titans-card equipment-training-card gear-part-card gear-${part} ${autoTrainHit?.slot === part ? "auto-hit" : ""} ${smithyFocus === part ? "is-focus" : ""}`} data-gear-part={part} data-tier={partEquipTier(enh)} {...focusCard(part)}>
                  <div className="training-item-icon gear-icon"><img src={assetUrl(`titans/gear/${part === "armor" ? "armor" : part}-${Math.max(1, gearTierOfEnhance(enh))}.png`)} alt="" aria-hidden="true" /></div>
                  <div>
                    <strong data-tier-label={gearTierLabel(partEquipTier(enh))}>{def.name}{enh > 0 ? ` +${enh}` : ""} · 숙련 Lv.{lv}</strong>
                    <p>{def.stat} {def.format(now)}{capped ? " (최대)" : ` → ${def.format(next)}`}{!capped && haveTag(cost, save.gold, "G")}</p>
                  </div>
                  <button type="button" disabled={capped || save.gold < cost} onClick={() => void trainEquipment(part)}>{capped ? "최대" : <>훈련<small className="btn-cost">{goldG(cost)}</small></>}</button>
                </article>
              );
            })}
          </>
        )}
      <b className="smithy-section-title">세트 파츠 강화 · 룬</b>
      {smithyGearSlots.length === 0 ? <p className="smithy-note">끼고 있는 세트 파츠가 없어요. 장비 탭에서 세트 파츠를 끼면 여기서 강화하고 룬을 새겨요.</p> : (
        <div className="equip-window smithy-gear-host">
          {smithyGearSlots.map((slot) => (
            <div key={slot} className="equip-info"><b className="smithy-gear-head">{slot === "shoulder" ? "견갑" : GEAR_PART_DEF[slot].name}</b>{gearEnhanceBlock(slot)}</div>
          ))}
        </div>
      )}
      <b className="smithy-section-title">탈것 강화</b>
      {!smithyMount ? <p className="smithy-note">타고 있는 탈것이 없어요. 장비 탭 탈것 칸에서 태우면 여기서 강화석으로 올려요.</p> : (() => {
        const lv = Math.max(1, mountLevel(character.mounts, smithyMount)), cost = mountUpgradeCost(lv, smithyMount, character.mountStones);
        return (
          <div className="equip-window smithy-gear-host">
            <div className="equip-info">
              <div className="gear-set-enhance mount-enhance" data-mount-info={smithyMount}>
                <span><b><em className={`tier-chip tier-${cosmeticTier(MOUNT_DEFS[smithyMount].gemPrice)}`}>{TIER_LABEL[cosmeticTier(MOUNT_DEFS[smithyMount].gemPrice)]}</em> {MOUNT_DEFS[smithyMount].name} Lv.{lv}</b>
                  <small className="mount-info">사냥 골드 +{(mountGoldBonus(smithyMount, lv) * 100).toFixed(1)}%{MOUNT_DEFS[smithyMount].idleBase > 0 ? ` · 방치 +${(mountIdleBonus(smithyMount, lv) * 100).toFixed(1)}%` : ""}{cost !== null ? ` → +${(mountGoldBonus(smithyMount, lv + 1) * 100).toFixed(1)}%` : " (최대)"}{cost !== null && haveTag(cost, character.enhancementMaterials, "", " · 강화석 ")}</small></span>
                {cost !== null ? <button type="button" className="mount-upgrade" disabled={character.enhancementMaterials < cost} onClick={() => void upgradeMount(smithyMount)}>강화<small className="btn-cost">강화석 {cost}</small></button> : <button type="button" disabled>최대</button>}
              </div>
            </div>
          </div>
        );
      })()}
    </>
  );

  return (
    <div className={`titans-layer ${lowFxRef.current || lowFxOn() ? "perf-low" : ""} ${recommendation ? "has-recommend" : ""} ${MANAGEMENT_PAGE_COPY[tab] ? "is-management-page" : ""} page-${tab} ${navPopup ? "has-popup" : ""} ${growthOpen ? "growth-open" : ""} $`} style={pad}>
      {walletSheet && (() => {
        const sum = (o: Partial<Record<string, number>> | undefined) => Object.values(o ?? {}).reduce<number>((a, v) => a + (v ?? 0), 0);
        // 2026-12-18 QA 평가("12종 가까이 나열돼 정보 과다 · 우선순위가 안 보인다") — 쓰는 곳 기준 네 묶음 · 그림이 있는 재화는 그림. 꺼진 콘텐츠(파견 · 동료 레벨)는 얻기 · 쓰기에서 뺐다
        // 2026-12-21(사용자: "아직도 가독성이 안좋음") — 모든 줄에 그림(없던 여섯은 게임 안 같은 그림: 결정 = 환생 단추 · 등반권 = 천탑 · 유물 · SP = 하단 메뉴),
        //   얻는 곳 · 쓰는 곳을 두 줄로 나눠 한 줄에 이어 붙지 않게. 글자는 13px 이상
        const art = (k: RewardIconKind) => rewardIconUrl(k) ?? "";
        const rows: { name: string; amount: number; gets: string; uses: string; group: string; icon: string }[] = [
          { name: "골드", amount: save.gold, gets: "사냥 처치, 퀘스트", uses: ALLIES_ON ? "무기 숙련, 동료 레벨, 스킬 강화" : "무기 숙련, 스킬 강화", group: "grow", icon: art("gold") },
          { name: "은화", amount: character.sharedCoins, gets: BEAT_ON ? `${NAMES.idleClaim}, 초원 수비전, 비트 수련, 균열` : `${NAMES.idleClaim}, 초원 수비전, 균열`, uses: "대장간, 세트, 파츠 강화, 룬", group: "grow", icon: art("silver") },
          { name: "강화석", amount: character.enhancementMaterials, gets: "초원 수비전, 균열, 방치", uses: "대장간 강화, 룬, 펫, 탈것, 유물 뽑기", group: "grow", icon: art("materials") },
          { name: "붉은 보석", amount: character.redGems, gets: "이벤트, 승급전, 상점", uses: "뽑기, 세트 파츠, 탈것, 펫, 꾸미기", group: "draw", icon: art("gems") },
          { name: "유물 조각", amount: sum(character.relicSpare), gets: "유물 뽑기, 몬스터", uses: "유물 ★", group: "draw", icon: railRelicIcon },
          ...(ALLIES_ON ? [{ name: "동료 조각", amount: sum(character.allyShards), gets: "균열, 파견, 천탑", uses: "동료 ★ 승급", group: "draw", icon: art("shards") }] : []),
          { name: "SP", amount: character.skillPoints, gets: BEAT_ON ? "비트 수련, 출석" : "사냥터 새 최고 층", uses: "스킬 배우기", group: "skill", icon: railSkillIcon },
          { name: "스킬 코어", amount: save.skillInventory.skillCores, gets: "대장 처치", uses: "스킬 배우기", group: "skill", icon: art("cores") },
          { name: "결정", amount: freeCrystals(character), gets: "환생", uses: "결정 트리, 진화", group: "skill", icon: assetUrl("titans/relics/tree-crystal.png") },
          { name: "인장", amount: character.expeditionSeals, gets: "초원 수비전", uses: "수비전 칩, 보급", group: "content", icon: assetUrl("ui/attendance/expedition-seal.png") },
          { name: "견갑 조각", amount: character.shoulderShards, gets: BEAT_ON ? "초원 수비전, 비트 수련" : "초원 수비전, 출석", uses: "견갑", group: "content", icon: art("shoulderShards") },
          { name: "등반권", amount: character.towerTickets, gets: "매일 3장, 상점", uses: "끝없는 천탑", group: "content", icon: assetUrl("ui/idle/tower.png") },
          { name: "이벤트 코인", amount: character.eventCoins, gets: "몬스터가 가끔", uses: "이벤트 상점", group: "content", icon: assetUrl("ui/attendance/event-chest.png") },
        ];
        const groups: [string, string][] = [["grow", "성장 · 강화"], ["draw", "뽑기 · 꾸미기"], ["skill", "스킬 · 환생"], ["content", "콘텐츠 전용"]];
        return (
          // aria-modal — 전면 창이라 사냥터를 멈추고(huntBlocked) 골드 증감 "+1" 이 창 위로 새지 않는다(clarity.css, 2026-12-21 캡처)
          <div className="wallet-sheet" role="dialog" aria-modal="true" aria-label="재화 한눈에" onClick={() => setWalletSheet(false)}>
            <div className="wallet-sheet-panel is-compact-summary" onClick={(e) => e.stopPropagation()}>
              <CloseX onClose={() => setWalletSheet(false)} />
              <b className="wallet-sheet-title">재화 한눈에 요약</b>
              <div className="wallet-sheet-rows is-grid-summary">
                {groups.map(([g, label]) => { const list = rows.filter((r) => r.group === g && (Math.floor(r.amount) > 0 || r.name === "골드")); return list.length === 0 ? null : (
                  <div key={`g-${g}`} className="ws-group-block">
                    <b className="ws-group">{label}</b>
                    <div className="ws-grid">
                      {list.map((r) => (
                        <div key={r.name} className="wallet-sheet-row" data-currency={r.name}>
                          <img className="ws-icon" src={r.icon} width={24} height={24} alt="" aria-hidden="true" />
                          <div className="ws-meta">
                            <span className="ws-name">{r.name}</span>
                            <strong className="ws-amount">{formatGold(Math.floor(r.amount))}</strong>
                          </div>
                          <small className="ws-uses">{r.uses}</small>
                        </div>
                      ))}
                    </div>
                  </div>
                ); })}
              </div>
              <button type="button" className="wallet-sheet-close" onClick={() => setWalletSheet(false)}>닫기</button>
            </div>
          </div>
        );
      })()}
      {roomPick && (
        <div className="boss-pick room-pick" role="dialog" aria-modal="true" aria-label="방 돌파 강화 고르기" data-room-pick={roomPick.at}>
          <div className="boss-pick-sheet">
            <b className="boss-pick-title">{roomPick.rift ? `${NAMES.rift} ${roomPick.at}마리 처치` : `방 ${roomPick.at} 돌파`}: 강화 하나를 고르세요</b>
            <small className="boss-pick-sub">{roomPick.rift ? `이번 ${NAMES.rift} 동안만` : "이번 도전 동안만"} 유지됩니다. <b>{roomPickLeft}초</b>가 지나면 첫 장을 고릅니다.</small>
            <i className="boss-pick-timer" aria-hidden="true" style={{ animationDuration: `${BOSS_PICK_SEC}s` }} />
            <div className="boss-pick-cards">
              {roomPick.cards.map((c) => (
                <button key={c.id} type="button" className={`boss-pick-card rar-${c.rarity} ${c.combo ? "is-combo" : ""}`} data-perk={c.id} onClick={() => chooseRoomPerk(c)}>
                  <em>{c.rarity === "epic" ? "에픽" : c.rarity === "rare" ? "레어" : "일반"}{c.combo ? " · 조합" : ""}</em>
                  <strong>{c.label}</strong>
                  <small>{c.desc}</small>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
      {bossPick && (
        <div className="boss-pick" role="dialog" aria-label="대장 도전 강화 고르기">
          <div className="boss-pick-sheet">
            <CloseX onClose={() => setBossPick(null)} />
            <b className="boss-pick-title">대장 도전: 강화 하나를 고르세요</b>
            <small className="boss-pick-sub">이 지역에 있는 동안 유지됩니다. <b data-boss-pick-left>{bossPickLeft}초</b>가 지나면 첫 장을 고릅니다.</small>
            <i className="boss-pick-timer" aria-hidden="true" style={{ animationDuration: `${BOSS_PICK_SEC}s` }} />
            <div className="boss-pick-cards">
              {bossPick.map((c) => (
                <button key={c.id} type="button" className={`boss-pick-card rar-${c.rarity} ${c.combo ? "is-combo" : ""}`} data-perk={c.id} onClick={() => chooseBossPerk(c)}>
                  <em>{c.rarity === "epic" ? "에픽" : c.rarity === "rare" ? "레어" : "일반"}{c.combo ? " · 조합" : ""}</em>
                  <strong>{c.label}</strong>
                  <small>{c.desc}</small>
                </button>
              ))}
            </div>
            <button type="button" className="boss-pick-skip" onClick={() => chooseBossPerk(null)}>고르지 않고 도전</button>
          </div>
        </div>
      )}
      <header className="titans-header">
        <button type="button" className="titans-back" onClick={() => openContent("profile")}>
          <span className="mypage-icon" aria-hidden="true" style={{ backgroundImage:`url(${portraitFor(character.activeCharacter)})`, backgroundSize:"cover", backgroundPosition:"center" }} />
          <span className="mypage-label">마이페이지{character.activeTitle && TITLES[character.activeTitle] ? <small className="mypage-title" style={{ color:TITLES[character.activeTitle].color }}>{TITLES[character.activeTitle].name}</small> : null /* '칭호 미설정' 글자는 뺐다(2026-11-16 정리 — 늘 보이는 빈 값) */}</span>
        </button>
        {/* 환생 단추 (2026-11-03, 사용자: "마이페이지 오른쪽 여백에 환생하기 버튼 · 오버시 조건 요약") — 올리면(터치는 누르면) 조건 요약. 첫 탭이 바로 환생하지 않게 요약 안 단추로 진행 */}
        {(() => {
          const wall = rebirthWallStatus(character, save.stage), gains = rebirthGains(character, save.bestStage);
          // 환생 단추는 의미가 생길 때만(2026-11-13 정리 목표 7) — 벽에 막혀 본 적이 있거나 · 환생해 봤거나 · 사냥터 26층 이상. 초반엔 늘 0/2 였다
          // 2026-12-18 조건 없는 환생 — 이번 판이 보상 층에 닿으면 바로 보인다 · 단추 숫자는 이번 판 층
          // 환생 입구는 마이페이지 '계승'과 이 머리 단추 둘이다 — QA 빌드에서 늘 보이던 `|| qaOpen` 은 뺐다(2026-12-18 QA 평가: 입구 중복 · 보상 없는데 환생하기)
          if (!(wall.have > 0 || character.rebirthCount > 0 || huntBest >= 26 || gains.rewarded)) return null;
          return (
            <div ref={rebirthTipRef} className={`header-rebirth ${gains.rewarded ? "ready" : ""} ${rebirthTip ? "open" : ""}`}>
              <button type="button" className="header-rebirth-btn" aria-expanded={rebirthTip} aria-label={`환생 · 이번 판 ${gains.runBest}층`} onClick={() => { setRebirthTip((v) => !v); setRebirthArm(false); }}>
                <img src={assetUrl("titans/relics/tree-crystal.png")} alt="" />
                <b>환생</b><small>{gains.runBest}층</small>
              </button>
              <div className="header-rebirth-tip" role="tooltip">
                {rebirthTip && <CloseX className="rebirth-x" onClose={() => { setRebirthTip(false); setRebirthArm(false); }} />}
                {/* 2026-12-18 손 환생은 조건 없이 — 이번 판에 닿은 층으로 받는 것이 달라진다. 벽 기록은 자동 환생 조건 */}
                <strong>환생 · 이번 판 <em>{gains.runBest}층</em></strong>
                <p className="gain">{gains.rewarded ? `골드 ${formatGold(gains.startGold)} · 강화석 +${gains.stones} · 결정 +${gains.crystals}` : `${gains.rewardFrom}층부터 보상, 지금은 없음`}</p>
                <p className="next">1층부터 다시 · 자동 환생 {wall.ruleShort} {wall.have}/{wall.need}</p>
                <button type="button" className={`header-rebirth-go ${rebirthArm ? "armed" : ""}`} onClick={() => { if (!rebirthArm) { setRebirthArm(true); return; } setRebirthTip(false); setRebirthArm(false); void autoRebirthRef.current(true); }}>
                  {/* 보상이 없는 층에서도 "환생하기" 로 같았다(2026-12-18 QA 평가) — 마이페이지 계승과 같은 말로, 누르면 한 번 더 묻는다 */}
                  {rebirthArm ? (gains.rewarded ? "정말 환생하기 (사냥터 초기화)" : "보상 없이 1층부터 시작할까요?") : gains.rewarded ? "환생하기" : "1층부터 다시 (보상 없음)"}
                </button>
              </div>
            </div>
          );
        })()}
        <div className="titans-wallet" role="button" tabIndex={0} title="누르면 재화 한눈에" onClick={() => setWalletSheet(true)} onKeyDown={(e) => { if (e.key === "Enter") setWalletSheet(true); }}>
          <span className="titans-gold"><CurrencyIcon kind="gold" /><strong><TweenNumber value={save.gold} /></strong><GoldDelta value={save.gold} /></span>
          {/* 은화 (2026-11-16 정리) — 자동 사냥 줄 · 귀환 정산이 은화를 주는데 지갑엔 없었다. 성문 방어 지갑과 같은 순서: 은화 · 강화석 · 보석 */}
          {/* 0 인 재화는 숨긴다(2026-12-28 UI 리팩토링 6) — 골드만 늘 보인다 */}
          {character.sharedCoins > 0 && <span className="titans-silver" title="은화"><CurrencyIcon kind="silver" /><strong data-wallet="silver">{formatGold(character.sharedCoins)}</strong></span>}
          {/* 강화석(파란 수정) — 상점 강화석 상자·대장간이 쓰는데 머리에 없어 '하늘색 보석'이 안 보인다고 읽혔다 (2026-10-06) */}
          {tab === "event-shop"
            ? character.eventCoins > 0 && <span className="titans-coin" title="이벤트 코인"><i className="coin-mark" aria-hidden="true" /><strong data-wallet="coin">{formatGold(character.eventCoins)}</strong></span>
            : character.enhancementMaterials > 0 && <span className="titans-stone" title="강화석"><img src={assetUrl("ui/attendance/enhance-stone.png")} alt="강화석" /><strong data-wallet="stone">{formatGold(character.enhancementMaterials)}</strong></span>}
          {/* 붉은 보석 — 테스트 빌드에서도 숫자로(예전 ∞ 라 보유량이 안 보였다). 누르면 상점으로 가던 입구는 뺐다(2026-12-31 라이브 재테스트 P2-6: 상점 입구 셋 → 목장 상인 하나) — 지갑 전체와 같이 재화 설명만 연다 */}
          {redGems > 0 && <span className="titans-gem" title={qaGemsEnabled() ? "테스트 단계 · 보석 자동 충전" : "붉은 보석"}><CurrencyIcon kind="gem" /><strong data-wallet="gem"><TweenNumber value={redGems} /></strong></span>}
          {/* 테스트 빌드 재화 무제한(2026-12-03 사용자 결정) — 숫자가 가짜처럼 보인다는 평가(12-09), 테스트 값이라고 밝힌다. 출시 빌드엔 없다 */}
          {QA_BUILD && qaMoneyEnabled() && <em className="wallet-qa-tag" data-wallet-qa>테스트 재화</em>}
        </div>
      </header>

      <section
        ref={fieldRef}
        className={`titans-field ${topView ? "view-top" : ""} ${difficulty === "hard" ? "is-hard" : ""} phase-${battlePhase} ${partyKo ? "party-ko" : ""} hero-${weaponKind === "sword" || weaponKind === "spear" ? "melee" : "ranged"} ${partyApproach ? "party-entering" : ""} ${encounterMotion.wide ? "lanes-wide" : ""} ${boss ? "boss" : ""} ${specialFight ? `is-special is-${specialFight.kind}` : ""} ${chesterson ? "chest" : ""} ${impact ? `impact-${impact}` : ""} ${bossBreak ? `boss-break-${bossBreak}` : ""} ${bossBreak === 1 || bossBreak === 2 ? "boss-breaking" : ""} ${skillVisual || allyCut ? "has-cutin" : ""}`}
        data-weapon-fx={equippedFxDef ? character.equippedWeaponFx : undefined}
        data-theme={equippedThemeDef ? character.equippedTheme : undefined}
        data-area={area.id}
        style={{
          ...(equippedThemeDef ? { "--fx-theme": "1" } : {}),
          ...(equippedFxDef ? { "--fx-trail": equippedFxDef.trail, "--fx-rot": `${equippedFxDef.hue - 200}deg` } : {}),
          "--area-sky": equippedThemeDef?.sky ?? area.sky,
          "--area-ground": area.ground,
          "--area-accent": area.accent,
          "--area-background": `url(${area.background})`,
          "--area-ground-art": `url(${area.groundArt})`,
          "--hero-meet-left": `${encounterMotion.heroLeft}%`,
          "--party-meet-right": `${encounterMotion.partyMeetRight}%`,
          "--party-ml": String(encounterMotion.partyMl),
          // 일반 몬스터: 보이는 몸 왼쪽 가장자리가 스테이지 첫 몬스터와 같은 자리에 오도록 — 근접 동료가 몬스터마다 옮겨 서지 않는다.
          // 대장은 몸(--boss-size)이 달라 예전처럼 제 자리에 서고 근접 동료가 한 번 옮겨 선다
          "--monster-meet-right": boss ? `${encounterMotion.monsterRight}%` : `calc(${encounterMotion.partyMeetRight}% + var(--monster-size, 112px) * (${monsterVisibleMargin(monsterAssetFor(kind, faceArea, boss, chesterson, "idle", faceStage))[0]} - ${encounterMotion.partyMl}))`,
          // 근접 슬롯이 몬스터 박스가 아니라 '보이는' 몸 가장자리에 붙도록 — (옛 새끼 용처럼) 좌우 여백이 큰 원화에서 동료가 허공에 서던 문제
          "--monster-ml": String(monsterVisibleMargin(monsterAssetFor(kind, faceArea, boss, chesterson, "idle", faceStage))[0]),
          "--monster-mr": String(monsterVisibleMargin(monsterAssetFor(kind, faceArea, boss, chesterson, "idle", faceStage))[1]),
          "--encounter-duration": `${encounterMotion.durationMs}ms`,
          "--lane-l": `${encounterMotion.laneL}%`,
          "--lane-ln": String(encounterMotion.laneL),   // 원근(대열 세로 간격 · 몸 크기)용 숫자 — anim-plus.css
          "--lane-r": `${encounterMotion.laneR}%`,
          "--fk": encounterMotion.wide ? "1" : "0.65",   // 낮은 전장 대열 세로 간격(anim-plus.css) — 0.8 은 개인 간격 최대 · 오른쪽 5% 에서 뒷줄 발이 풀밭 선 2px 아래뿐(360×640)
          "--lane-rn": String(encounterMotion.laneR),
        } as CSSProperties}
      >
        <div className="titans-background" aria-hidden="true" />
        {tierFx && !lowFxRef.current && (
          <i key={tierFx.seq} className={`skill-tier-fx tier-${tierFx.tier}`} data-tier={tierFx.tier} aria-hidden="true" style={{ "--fx-x": `${tierFx.x}%`, "--fx-y": `${tierFx.y}%` } as CSSProperties}>
            <b />
            <span className="tier-burst" />
            {TIER_RANK[tierFx.tier] >= TIER_RANK.SSR && <span className={`tier-cutin tier-${tierFx.tier}`}><SkillIcon id={tierFx.id} /><em className="tier-chip">{TIER_LABEL[tierFx.tier]}</em><strong>{SKILLS.find((sk) => sk.id === tierFx.id)?.name}</strong></span>}
          </i>
        )}
        {allyCut && !lowFxRef.current && (() => {
          const h = HEROES.find((x) => x.id === allyCut.id);
          return (
            <div key={allyCut.seq} className={`ally-cutin tier-${allyCut.tier} el-${ALLY_ELEMENT[allyCut.id]}`} data-ally={allyCut.id} aria-hidden="true">
              {TIER_RANK[allyCut.tier] >= TIER_RANK.UR && <i className="ally-cutin-flash" />}
              <span className="ally-cutin-band">
                <span className="ally-cutin-art"><AllyArt id={allyCut.id} /></span>
                <span className="ally-cutin-copy"><em className="tier-chip">{TIER_LABEL[allyCut.tier]}</em><strong>{allyCut.move}</strong><small>{h?.name}</small></span>
              </span>
            </div>
          );
        })()}
        {/* 목장(hub)이 떠 있으면 전장 순간 연출은 숨긴다 — 목장 위로 "잡아요!"가 떴는데 누를 몬스터가 없었다(2026-12-31) */}
        {goldenRush && tab !== "hub" && <GoldenRush seq={encounterMotion.seq} hits={goldenRush.hits} sec={GOLDEN_ESCAPE_SEC / save.battleSpeed} />}
        {huntStamp && tab !== "hub" && <HuntStamp key={huntStamp.seq} text={huntStamp.text} sub={huntStamp.sub} tone={huntStamp.tone} />}
        {/* 무기 기술 칸(연사)은 뺐다(2026-12-28 UI 리팩토링 1) — 기술 피해는 숫자로 보인다. 세는 값(weaponTechRef)은 그대로 */}
        {/* 땅 띠 (2026-10-12, 사용자: "땅을 걷는 듯한 맵"): 배경은 위 지평선 띠, 아래는 평평한 흙 — 캐릭터가 이 위에 선다 */}
        <div className="titans-ground" aria-hidden="true" />
        {/* 공격 단추(2026-12-21 ~ 12-30)는 뺐다 — 평타는 늘 자동이다(라이브 점검 1번). 그림(ui/buttons/attack-*.png)은 남긴다 */}
        {topView && (
          <TopdownField
            ref={topdownRef}
            fieldRef={fieldRef}
            heroKey={character.activeCharacter || "default"}
            allies={allies.map((h) => ({ id: h.id, key: character.equippedAllySkins[h.id] || h.id, role: ALLY_ROLE[h.id], el: ALLY_ELEMENT[h.id] }))}
            encounterKey={`${pack.seq}:${boss ? 1 : 0}`}
            monsterKeys={[monsterArtName(kind, faceArea, boss, chesterson, faceStage), ...pack.kinds.map((mk) => monsterArtName(mk, faceArea, false, false, faceStage))]}
            boss={boss}
            combat={battlePhase === "combat"}
            hpFrac={hp / Math.max(1, maxHp)}
            allyPulse={allyPulse}
            pet={petFieldArt(character.activePet, character.pets[character.activePet as PetId] ?? 0, petStageOf(character.petStages, character.activePet))}
            petPulse={petAtk}
            petSay={petSay}
            partyHit={partyDmg}
            warn={monsterAction}
            ground={area.ground}
            accent={area.accent}
            lowFx={lowFxRef.current}
            weaponKind={weaponKind}
            activeMount={character.activeMount}
            gear={dressFrom(character.equippedGear, character.gearTiers, weaponKind)}
            area={area.id}
            stage={save.stage}
            heroInfo={<>{heroCastTray}</>}
            heroHp={partyHp}
            challenge={challenge !== null}
            room={riftRun ? "rift" : challenge !== null && isRoomStage(challenge) ? "room" : null}
            hardMode={difficulty === "hard"}
            onField={onTopdownField}
            onTapMonster={tapMonster}
            npcHasClaimable={stageClaimableCount > 0}
            onNpcClick={() => setInboxOpen("quest")}
            npcTalkPending={npcTalkPending}
            onNpcTalk={talkToNpc}
            onAwakenState={(ready) => { awakenReadyRef.current = ready; }}
            targetInfo={<>
              {boss && (
                <div className="td-boss-plate">
                  {/* 약점 배지는 이름표 안에서 이름표 위 8px 에 둔다(2026-12-30 봇 피드백 1번 — 보상 줄이 붙어 이름표가 높아지자 고정 46px 배지가 이름을 덮었다) */}
                  {bossWeakBadge}
                  {/* 2027-01-01 사용자: "보스도 그냥 보스이로둬주고" — 몬스터 종 이름 빼고 그냥 "보스" */}
                  <strong className="td-boss-name">보스</strong>
                  {/* 머리 위엔 막대만 — 체력 숫자는 상단 보스 바에 이미 있다(2026-12-30 봇 피드백 1번) */}
                  <div className="td-boss-hp" aria-label={`보스 체력 ${formatGold(Math.max(0, hp))} / ${formatGold(maxHp)}`}>
                    <i style={{ width: `${Math.max(0, Math.min(100, (hp / Math.max(1, maxHp)) * 100))}%` }} />
                  </div>
                  <small className="td-boss-reward">격파 보상 · 골드 +{formatGold(Math.round(killGold(save.stage, true, false) + stageClearBonus(save.stage)))}</small>
                </div>
              )}
              {monsterStatus}
              <span className="td-status" aria-label="몬스터 상태">{now < buffs.burnUntil && (!buffs.burnBossOnly || boss) && <img src={hunterStatusSrc("st-burn")} alt="화상" />}{now < buffs.freezeUntil && <img src={hunterStatusSrc("st-freeze")} alt="빙결" />}</span>
            </>}
          />
        )}
        {/* 위에서 보는 사냥터엔 주민을 두지 않는다 (2026-12-11, 사용자: "바뀐 던전에 npc는 빼주라") */}
        {!topView && <VillageNpcs area={area.id} hidden={boss || !!specialFight} onGo={npcGo} />}
        {/* 2026-10-07 사용자: "스테이지 줄·자동 사냥 문구를 작게 해 맵 HP바 아래로, 맵은 더 크게" — 위에 있던 스테이지 줄·방치 카드를 전장 안 한 줄로 */}
        <div className="titans-stagebar in-field">
          <div>
            <p className="titans-kicker">초원 기사 키우기 · STEPPE RPG</p>
            <h1>
              {difficulty === "hard" && <em className="stage-diff-badge">어려움</em>}
              {specialFight ? SPECIAL_TITLE[specialFight.kind] : `STAGE ${save.stage}`}
              {specialFight ? "" : boss ? " BOSS" : bossReady ? " · 보스 대기" : gateParked ? " · 관문 대기" : ` · ${wave}/${MOBS_PER_STAGE}`}
              {/* 스테이지 진행 막대(2026-12-31 봇 피드백 1번 — 한 방에 잡히는 판엔 체력 막대가 늘 꽉 차 보여 진행이 안 읽혔다) */}
              {!specialFight && !boss && !bossReady && <i className="stage-wave-bar" aria-hidden="true"><b style={{ width: `${Math.min(100, (Math.min(wave, MOBS_PER_STAGE) / MOBS_PER_STAGE) * 100)}%` }} /></i>}
            </h1>
            <small className="titans-area-name">{area.name} · 최고 STAGE {save.bestStage}</small>
            {warmupLeft > 0 && !bossReady && battlePhase === "combat" && (
              <span className="warmup-chip">워밍업 ×2 · {Math.floor(warmupLeft / 60000)}:{String(Math.floor((warmupLeft % 60000) / 1000)).padStart(2, "0")}</span>
            )}
            {idlePreview && !idleReport && (
              <span className="idle-preview-chip" title="지금 닫아도 원정대가 8시간 동안 사냥합니다">
                지금 닫아도 8시간 후 +{formatGold(idlePreview.gold)} 은화
              </span>
            )}
          </div>
        </div>
        {/* 손으로 깨는 새 층(2026-12-30) — 깬 층에서 자동 사냥 중이면 다음 새 층 도전 단추, 도전 중엔 원정대 체력, 끝나면 결과 카드(누르지 않아도 사냥은 이어진다) */}
        {/* 지역 끝 대장을 잡았는데 다음 지역이 잠겨 있으면 같은 층을 돈다 — 1/10 으로 돌아간 것처럼 보이지 않게 "지역 끝"과 나담 단추를 둔다(2026-12-31 라이브 재테스트) */}
        {topView && gateParked && !specialFight && !boss && (<button type="button" className="td-challenge-go td-ignore is-nadam" data-gate-nadam="" onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); goNadam(); }}><img className="td-nadam-icon" src={nadamBowIconUrl} alt="" aria-hidden="true" /><span className="td-nadam-copy"><b>나담 활쏘기</b><small>이기면 {nextAreaName(character.pioneeredArea) ?? "다음 지역"} 열림 ›</small></span></button>)}
        {topView && challengeOpen && !challengeCard && (<button type="button" className="td-challenge-go td-ignore" onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); startChallenge(); }}><b>도전</b><span>STAGE {challengeTarget}</span></button>)}
        {/* 차원 균열 판(2026-12-30, events/riftRoom) — 도전 체력 줄과 같은 자리 · 같은 모양에 남은 시간 · 처치 수 */}
        {topView && riftRun && challenge === null && !boss && (<div className={`titans-party-hp td-challenge-hp td-rift-hp ${partyHp < 0.3 ? "low" : ""}`} data-rift-room="hud" role="meter" aria-label="원정대 체력" aria-valuenow={Math.round(partyHp * 100)} aria-valuemin={0} aria-valuemax={100}><i><em style={{ width: `${partyHp * 100}%` }} /></i><small><b>{NAMES.rift}</b> {Math.ceil(riftRun.left / 1000)}초 / 처치 {riftRun.kills}</small></div>)}
        {topView && challenge !== null && !boss && (<div className={`titans-party-hp td-challenge-hp ${partyHp < 0.3 ? "low" : ""}`} role="meter" aria-label="원정대 체력" aria-valuenow={Math.round(partyHp * 100)} aria-valuemin={0} aria-valuemax={100}><i><em style={{ width: `${partyHp * 100}%` }} /></i><small><b>도전</b> 원정대 {Math.round(partyHp * partyMaxHpLabel(save.stage)).toLocaleString()}</small><span className={`td-challenge-clock ${challengeLeft <= 15 ? "low" : ""}`} role="timer" aria-label="도전 남은 시간">⏱ {clockText(challengeLeft)}</span></div>)}
        {topView && challenge !== null && <div className="td-challenge-frame" aria-hidden="true" />}
        {topView && challengeCard && (<div key={challengeCard.key} className={`td-challenge-card td-ignore is-${challengeCard.kind}`} role="status" onPointerDown={(e) => e.stopPropagation()}>
          <b>{challengeCard.kind === "clear" ? `STAGE ${challengeCard.stage} 돌파` : challengeCard.timeout ? (challengeCard.retry ? "시간이 다 됐습니다. 다시 도전합니다" : `STAGE ${challengeCard.stage} 시간 초과`) : challengeCard.retry ? "쓰러졌습니다. 다시 도전합니다" : `STAGE ${challengeCard.stage} 도전 실패`}</b>
          <small>{challengeCard.kind === "clear" ? "깬 층은 자동 사냥이 돕니다" : challengeCard.retry ? "스틱으로 움직여 공격을 피하세요" : `STAGE ${Math.max(1, challengeCard.stage - 1)}에서 자동 사냥으로 힘을 기릅니다`}</small>
          {!challengeCard.retry && <div><button type="button" className="is-main" onClick={(e) => { e.stopPropagation(); startChallenge(); }}>{challengeCard.kind === "clear" ? `다음 도전 STAGE ${challengeCard.stage + 1}` : "다시 도전"}</button><button type="button" onClick={(e) => { e.stopPropagation(); setChallengeCard(null); }}>자동 사냥</button></div>}
        </div>)}
        {/* "자동 사냥" 상태 줄은 뺐다(2026-12-28 UI 리팩토링 1) — AUTO 단추가 같은 일을 알린다. 방치 보상 시간은 귀환 정산 창이 알린다 */}
        {/* I 전장 테마 파티클 — 오로라 띠 · 꽃잎 · 공허 별 */}
        {equippedThemeDef && (
          <span className={`theme-particles theme-${equippedThemeDef.particles}`} aria-hidden="true">
            {Array.from({ length: equippedThemeDef.particles === "aurora" ? 1 : 6 }, (_, i) => <i key={i} />)}
          </span>
        )}
        {/* 스킬 컷인 (계획안 C): 시동기 검 궤적 · 연계 마법진 · 마무리 플래시+줌 */}
        {skillVisual && (() => {
          const slot = SKILLS.find((s) => s.id === skillVisual)?.slot ?? "starter";
          const element = SKILLS.find((s) => s.id === skillVisual)?.element ?? "blade";
          return (
            <div key={`${skillVisual}-${cds[skillVisual]}`} className={`skill-cutin cutin-${slot} element-${element}`} aria-hidden="true">
              {/* 2026-10-06: 이름·마법진은 화면 가운데가 아니라 영웅 머리 위(hero-cast-tag)로 — 가운데에 뜨면 누가 썼는지 읽히지 않았다 */}
              {slot === "finisher" && <span className="cutin-flash" />}
            </div>
          );
        })()}
        <div className={`titans-hero ${heroRides ? "has-mount" : ""} ${formationEngaged ? "is-engaged" : ""} ${partyApproach ? "is-approaching" : ""} ${animMode} ${skillVisual ? `skill-${skillVisual}` : ""} ${now < buffs.hasteUntil ? "hero-haste" : ""} ${now < buffs.critUntil ? "hero-crit-aura" : ""} ${now < buffs.cloneUntil ? "hero-clone" : ""}`} style={{ "--hero-fig-top": `${HERO_FIG.y0}%` } as CSSProperties}>
          {/* 주인공 표시 — 동료와 같은 크기가 되면서 누가 나인지 읽히지 않았다: 머리 위 명패 + 발밑 링.
              칭호가 있으면 명패가 칭호 색으로 커진다 — 이름표 · 명패에 같은 칭호가 두 번 나오던 것을 하나로 (2026-11-03, 사용자: "칭호 중복 2개 중 1개 제거") */}
          {!topView && heroMarker}
          <span className="hero-ring" aria-hidden="true" />
          {!topView && heroCastTray}
          <div className={`titans-hero-facing facing-${animMode}`}>
            {/* 탈것 (2026-11-03) — 주인공 아래에. 주인공만 위로 올린다(동료 대열은 그대로) */}
            {heroRides && isMountId(character.activeMount) && <HeroMountLayer store={frameStore} art={MOUNT_DEFS[character.activeMount].art} action={rideAction} tier={cosmeticTier(MOUNT_DEFS[character.activeMount].gemPrice)} />}
            {/* 펫 (2026-10-28) — 주인공 뒤 발치에서 같이 걷고(주인공 상자 안이라 들어오고 나갈 때 같이 움직인다) 덤빌 땐 몬스터 쪽으로 뛴다. 예전엔 전장 왼쪽 위에 떠 있기만 했다 */}
            {character.activePet && (character.pets[character.activePet as PetId] ?? 0) > 0 && (
              <div key={`pet-${petAtk}`} style={petMove} data-pet-dx={String(petMove["--pet-dx" as keyof CSSProperties] ?? "")} data-tier={cosmeticTier(PET_GEM_PRICE[character.activePet as PetId] ?? 0)} className={`hero-pet titans-pet-${character.activePet} ${petAtk > 0 ? "pet-attack" : ""}`} title={PET_DEFS[character.activePet as PetId].name} aria-hidden="true">
                <PetArt id={character.activePet as PetId} area={area} state={petAtk > 0 ? "attack" : "idle"} stage={petStageOf(character.petStages, character.activePet)} />
              </div>
            )}
            {powerUp > 0 && <i key={`pu-${powerUp}`} className="hero-powerup-burst" aria-hidden="true" />}
            <HeroFrameChar store={frameStore} ride={heroRides && isMountId(character.activeMount) ? { art: MOUNT_DEFS[character.activeMount].art, action: rideAction } : undefined} riding={heroRides} footFix={!heroRides} mode={heroRides ? rideAction : animMode === "attack" ? "attack" : partyApproach ? "walk" : "idle"} worn={character.equippedGear} wornLevels={character.gearSetLevels} wornRunes={resonantRunes} weaponLevel={forgedWeaponLevel} weaponKind={weaponKind} shoulder={appliedLook ? appliedLook.shoulder : equippedShoulder} character={character.activeCharacter} weaponSkin={appliedLook ? appliedLook.weaponSkin : character.equippedWeaponSkin} armorLevel={armorLevel} gear={heroGear} />
          </div>
        </div>

        {/* 상태 이펙트 (계획안 C): 고무 = 동료 발밑 금색 링 */}
        <div className={`titans-allies ${now < buffs.warcryUntil ? "party-inspired" : ""}`}>
          {allies.map((h, allySlot) => (
            <AllyArt
              key={h.id}
              id={h.id}
              partySlot={allySlot}
              line={allyLines[allySlot]}
              cell={allyCells[allySlot].cell}
              lineIndex={allyCells[allySlot].index}
              skin={character.equippedAllySkins[h.id]}
              stars={effectiveStars(character.allyStars[h.id], save.heroes[h.id])}
              attacking
              pulse={allyPulse[h.id] ?? 0}
              hitPulse={allyHit[h.id] ?? 0}
              engaged={formationEngaged}
              approaching={partyApproach}
              stage={save.stage}
              encounter={encounterMotion.seq}
              speed={save.battleSpeed}
              walkRate={(encounterMotion.durationMs / 1250) * (partyApproach ? STAGE_WALK_SLOW : 1)}   /* 등장 걷기만 걸음을 느리게(거리도 ÷ 1.3) */
            />
          ))}
          {/* 맞은 동료 위 피해 숫자 (2026-10-27, titans/bossPressure) — 대장은 붉게 크게 */}
          {partyDmg && <b key={partyDmg.key} className={`party-dmg-float ${partyDmg.boss ? "boss" : ""}`} style={{ "--slot": Math.max(0, allies.findIndex((h) => h.id === partyDmg.id)) } as CSSProperties}>{partyDmg.text}</b>}
        </div>


        {/*
          피격 반동은 hit-a/hit-b를 번갈아 붙여 매 타격마다 CSS 애니메이션을 재시작한다.
          단일 "hit" 클래스를 monsterHit % 2로 토글하면 절반의 타격에는 클래스가 떨어져
          반동이 아예 재생되지 않는다 (같은 이름은 재적용해도 재시작하지 않으므로).
        */}
        <div className={`titans-monster kind-${kind} combat-${monsterRanged ? "ranged" : "melee"} atk-${temper.style} ${monsterIn ? "is-engaged" : ""} ${monsterIn && !formationReady ? "is-approaching" : ""} action-${monsterAction} ${monsterHit > 0 ? (monsterHit % 2 ? "hit-a" : "hit-b") : ""} ${monsterHit > 0 && (monsterHit * 7 + save.stage * 3) % 4 === 0 ? "hit-strong" : ""} ${impact === "critical" ? "critical hit-big" : ""} ${now < buffs.freezeUntil ? "st-frozen" : ""} ${now < buffs.burnUntil && (!buffs.burnBossOnly || boss) ? "st-burning" : ""}`} style={{ translate: `${monsterDrift.x}px ${monsterDrift.y}px` }}>
          {/* 스테이지 기질(atk-*)의 몸놀림은 이 겉 상자에서 — 안쪽 그림은 종별 공격 키프레임(슬라임 덮치기·고블린 찌르기 …)을 그대로 쓴다 */}
          <div className="monster-temper">
          {/* 맞을 때 제자리에서 찌그러지는 상자(2026-10-21) — 발이 바닥에 붙은 채 scale 만, 자리 이동 없음 */}
          <div className="monster-squash">
          <MonsterArt
            kind={kind}
            area={faceArea}
            boss={boss}
            golden={chesterson}
            stage={faceStage}
            action={monsterAction}
            hitKey={monsterHit}
            state={
              bossBreak >= 3 || (bossBreak === 0 && (battlePhase === "monster-death" || battlePhase === "stage-clear" || battlePhase === "stage-exit"))
                ? "defeat"
                : impact || bossBreak === 1
                  ? "hit"
                  : monsterAction === "attack"
                    ? "attack"   // 2026-10-13: 돌진 프레임(-attack.png, make-monster-states) — CSS 돌진과 겹쳐 "친다"가 읽힌다
                    : "idle"
            }
          />
          </div>
          </div>
          {!topView && monsterStatus}
          {bossBreak === 2 && <i className="boss-crack" aria-hidden="true" />}
          {bossBreak === 3 && (
            <span className="boss-gold-burst" aria-hidden="true">
              {Array.from({ length: 14 }, (_, i) => (
                <i key={i} style={{ "--i": i, "--dx": Math.round(Math.cos((i / 14) * Math.PI * 2) * (34 + (i % 3) * 14)), "--dy": Math.round(40 + Math.abs(Math.sin((i / 14) * Math.PI * 2)) * 50) } as CSSProperties} />
              ))}
            </span>
          )}
          <strong>{label}</strong>
          {!topView && bossWeakBadge}
          {monsterAction === "prepare" && <i className="monster-telegraph" aria-hidden="true" />}
          {monsterAction === "attack" && <i className="monster-attack-fx" aria-hidden="true" />}
        </div>
        {/* 몬스터 무리 — 앞 몬스터(위 .titans-monster) 뒤에 선다. 맞는 건 앞 몬스터 하나(체력 막대 · 동료 돌진 · 스킬 모두 그쪽)이고, 체력이 1/N 씩 줄 때마다 뒤에서부터 쓰러진다 */}
        {pack.kinds.map((mk, i) => {
          // 앞 몬스터가 쓰러지면 남은 무리도 같이 — 처치 길은 hp 를 0 으로 내리지 않고 바로 monster-death 로 넘어간다(한 방에 잡으면 뒤 몬스터가 선 채 남았다)
          const down = battlePhase === "monster-death" || battlePhase === "stage-clear" || battlePhase === "stage-exit" || hp <= maxHp * (1 - (i + 1) / (pack.kinds.length + 1));
          return (
            <div key={`${pack.seq}-${i}`} className={`hunt-pack-mate mate-${i} kind-${mk} ${monsterIn ? "is-engaged" : ""} ${monsterIn && !formationReady ? "is-approaching" : ""} ${down ? "is-down" : ""}`} aria-hidden="true">
              <MonsterArt kind={mk} area={faceArea} boss={false} stage={faceStage} state={down ? "defeat" : "idle"} />
            </div>
          );
        })}

        {(battlePhase === "stage-clear" || battlePhase === "stage-exit") && (!topView || realClear || specialBanner) && (
          <div className="titans-clear-banner">{specialBanner ?? "STAGE CLEAR"}</div>
        )}
        {clearSum && (() => {
          const step = nextLadder(huntBest), slotStep = step ? null : nextSlotLevelStage(huntBest);
          return (
            <button key={clearSum.key} type="button" className="hunt-clear-sum" data-clear-sum onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); setClearSum(null); }}>
              <b><img src={assetUrl(CURRENCY_ICON_PATH.gold)} alt="골드" />+{formatGold(clearSum.gold)}</b>
              {step ? <small>다음 열림: {step.name} (STAGE {step.stage})</small> : slotStep && <small>다음 열림: {SLOT_LABEL[slotStep.slot]} 칸 Lv{slotStep.level} (STAGE {slotStep.stage})</small>}
            </button>
          );
        })()}
        {castBanner && <div key={castBanner.key} className="hunt-cast-banner" data-cast-banner aria-hidden="true">{castBanner.name}</div>}
        {(battlePhase === "stage-clear" || battlePhase === "stage-exit" || battlePhase === "stage-enter") && (
          <button type="button" className="titans-transition-skip" onPointerDown={(event) => event.stopPropagation()} onClick={skipStageTransition}>
            스킵
          </button>
        )}
        {/* 옆 보기는 쓰러진 몬스터가 사라지고 다음 몬스터가 화면 밖에서 걸어 들어올 때까지 1초 남짓 빈다(2026-12-17 자체평가) — 그 자리에 알린다. 위에서 보기는 무리가 끊이지 않아 필요 없다 */}
        {!topView && !boss && !realClear && !specialBanner && (battlePhase === "stage-exit" || battlePhase === "stage-enter") && <span className="next-monster-hint" aria-hidden="true">다음 몬스터 등장 중…</span>}

        {/* 스킬 투사체·빛줄기·명중·연결선·오라 — 영웅 위치에서 출발 (2026-10-06) */}
        {shots.map((s) => (
          <span
            key={s.id}
            className={`skill-shot shot-${s.kind} el-${s.element} ${s.big ? "big" : ""} ${s.rarity ? `rar-${s.rarity}` : ""}`}
            style={{ left: `${s.x}px`, top: `${s.y}px`, "--dx": `${s.dx}px`, "--dy": `${s.dy}px`, "--ang": `${s.ang}deg`, "--len": `${s.len}px`, ...(s.fly ? { "--fly": `${s.fly}ms` } : {}) } as CSSProperties}
            data-skill={s.skill}
            aria-hidden="true"
          >
            {s.kind === "impact" && <i className="fx-burst" />}
            {s.kind === "impact" && s.skill && <SkillIcon id={s.skill} size={s.big ? 46 : 34} field />}
            {(s.kind === "shot" || s.kind === "proj") && <i />}
          </span>
        ))}
        {fx.map((f) => (
          <span
            key={f.id}
            className={`titans-fx titans-fx-${f.kind}${f.el ? ` el-${f.el}` : ""}${f.mod ? ` ${f.mod}` : ""}`}
            style={{
              left: `${f.x}%`,
              top: `${f.y}%`,
              ["--fx-hue" as string]: f.hue ?? 200,
            }}
          />
        ))}

        {floats.map((f) => (
          <span
            key={f.sum ? `${f.id}-${f.bump ?? 0}` : f.id}
            className={`titans-float src-${f.source} ${f.crit ? "crit" : ""} ${f.sum ? "sum" : ""}`}
            data-bump={f.sum ? f.bump ?? 0 : undefined}
            style={{ left: `${f.x}%`, top: `${f.y}%`, ...(f.hue !== undefined ? { "--float-hue": f.hue } : {}) } as CSSProperties}
          >
            {!f.sum && <i aria-hidden="true">{f.source === "tap" ? "☝" : f.source === "ally" ? "◆" : f.source === "skill" ? "✦" : "⚔"}</i>}
            {f.label && <em className="float-label">{f.label}</em>}
            {f.crit && <small className="float-crit">CRIT</small>}-{f.text}
          </span>
        ))}

        <div className="titans-hp">
          <div className="titans-hp-fill" style={{ width: `${(hp / Math.max(1, maxHp)) * 100}%` }} />
          {/* 무엇의 체력인지(2026-12-18, 사용자: "상단 빨간 게이지가 무엇인지 명시") — 지금 치는 몬스터(대장) 체력 */}
          <span>
            <b className="titans-hp-label">{boss ? "대장 체력" : "몬스터 체력"}</b>{formatGold(Math.max(0, hp))} / {formatGold(maxHp)}
          </span>
        </div>

        {boss && (<>
          <div className={`titans-party-hp ${partyHp < 0.3 ? "low" : ""}`} role="meter" aria-label="원정대 체력" aria-valuenow={Math.round(partyHp * 100)} aria-valuemin={0} aria-valuemax={100}>
            <i><em style={{ width: `${partyHp * 100}%` }} /></i>
            <small>원정대 {Math.round(partyHp * partyMaxHpLabel(save.stage)).toLocaleString()}</small>
          </div>
          <div className="titans-boss-timer">
            {specialFight ? SPECIAL_FOE[specialFight.kind] : "BOSS"} {bossLeft.toFixed(1)}s
            <i style={{ width: `${(bossLeft / (specialFight ? specialTimeSec(specialFight, bossTimeSec) : bossTimeSec)) * 100}%` }} />
          </div>
        </>)}

        {bossReady && !boss && battlePhase === "combat" && (
          <button
            type="button"
            className="titans-boss-challenge"
            onPointerDown={(event) => event.stopPropagation()}
            onClick={(event) => {
              event.stopPropagation();
              tryBossChallenge();
            }}
          >
            {(() => { const f = autoBossFailRef.current; if (!f) return <>보스 도전 ›</>; const need = Math.max(0, Math.round((f.power * 1.1 / Math.max(1, powerNow) - 1) * 100)); const ups = f.ups == null ? null : Math.max(0, f.ups - (save.equipmentTraining.weaponMastery - (f.weaponAt ?? 0))); const hint = ups != null ? (ups > 0 ? `무기 강화 ${ups}번 더` : "이제 잡을 수 있습니다") : need > 0 ? `전투력 +${need}% 더` : ""; return <>다시 도전 ›{hint && <small className="auto-boss-note">{hint}</small>}</>; })()}
            {/* 동료가 꺼진 동안(contentCut) 동료 칸은 탭 피해로 센다(titans/bossLadder, 2026-12-31) — 그래서 이 줄도 다른 칸처럼 보인다. 12-21 에는 효과 없는 칸이라 줄을 뺐었다 */}
            {perkForStage(character.bossLadder, save.stage) && <small className="boss-ladder-hint">{LADDER_LABEL[perkForStage(character.bossLadder, save.stage)!]} 영구 +</small>}
          </button>
        )}
        {/* L 보상형 광고: 보스 실패 후 +10초 — 미연동이면 자리 없음 */}
        {bossReady && !boss && battlePhase === "combat" && bossFailStreakRef.current > 0 && bossRetryBonusRef.current === 0 && rewardedAvailability(character, "bossRetry", new Date().toLocaleDateString("sv-SE")) !== "none" && (
          <button type="button" className="ad-boss-retry" disabled={adBusy} onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); void retryBossWithAd(); }}>
            {character.adFree ? "광고 제거 · " : "광고 보고 "}다음 도전 +{BOSS_RETRY_BONUS_SEC}초
          </button>
        )}

        {/* 자동 강화 칩은 전장에서 뺐다(2026-12-28 UI 리팩토링 1) — 대장간 창 안 스위치만 둔다. 켜짐 값(autoTrain · localStorage)은 그대로 */}
        {/* 추천 강화 단추 — 보스전 포함 모든 상태에서 같은 자리에 고정, 살 수 있으면 밝게 깜빡이고 못 사면 필요 골드 N 표시 */}
        <button
          type="button"
          className={`hud-best-upgrade ${bestUpgrade ? (buyQuiet ? "is-bought" : "is-affordable") : "is-locked"}`}
          data-best-upgrade
          disabled={!bestUpgrade}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => { e.stopPropagation(); openSmithy("enhance"); }}
          title={bestUpgrade ? `${bestUpgrade.name} +1 · ${formatGold(bestUpgrade.cost)} 골드` : nextUpgrade ? `${nextUpgrade.name} Lv.${nextUpgrade.level + 1} · 필요 골드 ${formatGold(nextUpgrade.cost)}` : "골드가 모이면 켜집니다"}
        >
          <b>
            {bestUpgrade
              ? <img className="bu-icon bu-art" src={assetUrl(bestUpgrade.kind === "ally" && bestUpgrade.id ? allyPortraitPath(bestUpgrade.id) ?? `ui/buttons/up-${weaponKind}.png` : `ui/buttons/up-${weaponKind}.png`)} alt="" aria-hidden="true" />
              : <i className="bu-icon" aria-hidden="true" />}
            {/* 지금 레벨(2026-12-22 라이브 점검: 단추는 다음 레벨 Lv.526 · 대장간은 지금 Lv.525 라 숫자가 어긋났다). 오르는 몫은 아래 줄(피해 a → b)이 보인다 */}
            {bestUpgrade
              ? `${bestUpgrade.kind === "weapon" ? "무기" : bestUpgrade.name} Lv.${bestUpgrade.level}`
              : nextUpgrade
                ? `${nextUpgrade.kind === "weapon" ? "무기" : nextUpgrade.name} Lv.${nextUpgrade.level}`
                : "강화"}
          </b>
          {bestUpgrade && <small className="bu-stat">{bestUpgrade.stat}</small>}
          {/* 살 수 있으면 단추 위 "구매 가능" 말풍선(2026-12-22 오전 봇 피드백 1번 — 빨간 점만으로는 사도 된다는 뜻이 안 읽혔다). 사면 buyQuiet 동안 바로 꺼진다 */}
          {bestUpgrade && !buyQuiet && <i className="tab-dot bu-ready" aria-label="구매 가능" data-dot="구매 가능" />}
          {buyFinger && <img className="bu-finger" src={assetUrl("ui/buttons/finger.png")} alt="" aria-hidden="true" />}
          <small className="bu-cost">
            {bestUpgrade
              ? <><img className="bu-coin" src={assetUrl(CURRENCY_ICON_PATH.gold)} alt="골드" />{formatGold(bestUpgrade.cost)}</>
              : nextUpgrade
                ? `필요 골드 ${formatGold(nextUpgrade.cost)}`
                : "골드 모으는 중"}
          </small>
        </button>
        {powerDelta && <div key={powerDelta.key} className="power-delta" role="status" data-power-delta>전투력 {formatPowerPair(powerDelta.from, powerDelta.to)[0]} → <b>{formatPowerPair(powerDelta.from, powerDelta.to)[1]}</b> <em>▲ {Math.round((powerDelta.to / Math.max(1, powerDelta.from) - 1) * 100)}%</em></div>}
        <div ref={skillDockRef} className="titans-skill-dock" onPointerDown={(e) => e.stopPropagation()}>
          {/* AUTO 아이콘 위쪽 유료/혜택 아이콘 3종: 시간한정 패키지 · VIP · 광고제거 (2026-12-31) */}
          {(() => {
            const vs = vipStatus(vip);
            const leftMs = 3_600_000 - (nowTick % 3_600_000);   // 시간 한정 패키지는 정시마다
            const mm = String(Math.floor(leftMs / 60000)).padStart(2, "0");
            const ss = String(Math.floor((leftMs % 60000) / 1000)).padStart(2, "0");
            return (
              <div className={`hud-paid-stack${paidOpen ? " is-open" : ""}`} role="group" aria-label="한정 패키지 · VIP · 광고 제거">
                {!paidOpen ? (
                <button type="button" className={`hud-paid-btn is-limited is-fold ${vs.claimable.length > 0 ? "has-claim" : ""}`} title="한정 패키지 · VIP · 광고 제거" aria-expanded="false" onClick={() => setPaidOpen(true)}>
                  <img src={assetUrl("ui/shop/limited-pack-icon.png")} alt="" aria-hidden="true" />
                  <span>혜택</span>
                  {vs.claimable.length > 0 && <i className="hud-paid-dot" aria-label="VIP 보상 수령 가능" />}
                </button>
                ) : (<>
                <button
                  type="button"
                  className="hud-paid-btn is-limited"
                  title="시간 한정 패키지"
                  onClick={() => { setPremiumCategory("package"); setTab("premium"); }}
                >
                  <img src={assetUrl("ui/shop/limited-pack-icon.png")} alt="" aria-hidden="true" />
                  <span>{mm}:{ss}</span>
                </button>
                <button
                  type="button"
                  className={`hud-paid-btn is-vip ${vs.claimable.length > 0 ? "has-claim" : ""}`}
                  title={`VIP Lv.${vs.level} · 결제 누적 보상`}
                  onClick={() => setVipModalOpen(true)}
                >
                  <img src={assetUrl("ui/shop/vip-crown.png")} alt="" aria-hidden="true" />
                  <span>VIP {vs.level}</span>
                  {vs.claimable.length > 0 && <i className="hud-paid-dot" aria-label="VIP 보상 수령 가능" />}
                </button>
                {adsConfigured() && <button
                  type="button"
                  className={`hud-paid-btn is-adfree ${character.adFree ? "is-owned" : ""}`}
                  title={character.adFree ? "광고 제거 적용 중" : "광고 제거 영구 구매"}
                  onClick={() => {
                    if (character.adFree) { flash("광고 제거가 영구 적용되어 있습니다", 2200); return; }
                    setPremiumCategory("package");
                    setTab("premium");
                  }}
                >
                  <img src={assetUrl("ui/shop/adfree-badge.png")} alt="" aria-hidden="true" />
                  <span>{character.adFree ? "적용중" : "NO AD"}</span>
                </button>}
                </>)}
              </div>
            );
          })()}
          <div className="battle-qol" role="group" aria-label="전투 편의">
            {(() => {
              const skillAutoOn = save.autoSkill;   // 라벨은 스킬 자동만 말한다 — 평타 상태는 옆 공격 단추가 "자동/공격"으로(새 저장 기본값이 평타 켬 · 스킬 끔)
              const handPct = Math.round(CTL_MAX * 100);
              return (
                <button
                  type="button"
                  className={`qol-btn qol-auto qol-auto-all ${skillAutoOn ? "on" : ""}`}
                  data-auto="all"
                  title={skillAutoOn ? "스킬을 저절로 씁니다" : `스킬을 직접 누릅니다(+${handPct}%)`}
                  aria-pressed={skillAutoOn}
                  onClick={() => {
                    const next = !skillAutoOn;
                    setSave((prev) => ({ ...prev, autoAttack: next, autoSkill: next }));
                    showHint(next ? "스킬 자동 켬: 평타와 스킬을 저절로 씁니다" : `스킬 자동 끔: 공격 단추와 스킬을 직접 누릅니다(피해 최대 +${handPct}%)`, 2800);
                  }}
                >
                  {/* 원형 자동 토글 (2027-01-01 원형 발광 HUD) */}
                  자동<small>{skillAutoOn ? "켬" : "끔"}</small>
                </button>
              );
            })()}
            {/* 전투 배속 칩 */}
            <button
              type="button"
              className={`qol-btn qol-speed ${save.battleSpeed === 2 ? "on" : ""}`}
              data-speed={save.battleSpeed}
              title="전투 배속"
              aria-label={`전투 배속 ×${save.battleSpeed}`}
              aria-pressed={save.battleSpeed === 2}
              onClick={() => setSave((prev) => ({ ...prev, battleSpeed: prev.battleSpeed === 2 ? 1 : 2 }))}
            >
              ×{save.battleSpeed}
            </button>
          </div>
          {/* 기본공격 대형 원형 앵커 — 무기 4종(검/활/창/지팡이) + 곡선 2색 게이지 (2027-01-01) */}
          {topView && (() => {
            const wLabel = weaponKind === "bow" ? "활" : weaponKind === "spear" ? "창" : weaponKind === "staff" ? "지팡이" : "검";
            return (
              <button
                type="button"
                className={`td-attack ${save.autoAttack ? "is-auto" : "is-manual"} ${attackHolding ? "is-holding" : ""}`}
                data-weapon={weaponKind}
                aria-label={`${wLabel} 기본 공격 (${save.autoAttack ? "자동" : "수동"})`}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  attackHoldRef.current = true;
                  setAttackHolding(true);
                  // 자동 ON/OFF 무관하게 누를 때마다 대기 없이 바로 1→2→3 연계 공격 발동(2026-12-31)
                  directComboAttack();
                }}
                onPointerUp={() => { attackHoldRef.current = false; setAttackHolding(false); }}
                onPointerLeave={() => { attackHoldRef.current = false; setAttackHolding(false); }}
                onPointerCancel={() => { attackHoldRef.current = false; setAttackHolding(false); }}
              >
                <svg className="atk-arc" viewBox="0 0 80 80" aria-hidden="true">
                  <path d="M 10 42 A 30 30 0 0 1 70 42" fill="none" stroke="rgba(15,23,42,0.58)" strokeWidth="5.5" strokeLinecap="round" />
                  <path d="M 10 42 A 30 30 0 0 1 38 12.2" fill="none" stroke="#38bdf8" strokeWidth="4.2" strokeLinecap="round" />
                  <path d="M 43 12.4 A 30 30 0 0 1 63 22.5" fill="none" stroke="#f59e0b" strokeWidth="4.2" strokeLinecap="round" />
                </svg>
                <img src={assetUrl(`ui/buttons/attack-${weaponKind}.png`)} alt="" aria-hidden="true" />
                <small>{save.autoAttack ? `${wLabel}·자동` : `${wLabel}·공격`}</small>
              </button>
            );
          })()}
          {/* 장착 스킬 + 필살기(finisher) 구분 — 실제 스킬 투명 원형 메달 + 부채꼴 쿨타임 */}
          {SKILLS.filter((sk) => save.skillInventory.equipped[sk.slot] === sk.id && sk.slot !== "passive" && usableSlots.includes(sk.slot)).map((sk) => {
            const learned = save.skillInventory.learned.includes(sk.id);
            const equipped = save.skillInventory.equipped[sk.slot] === sk.id;
            const cd = cds[sk.id];
            const ready = learned && equipped && cd <= 0 && sk.slot !== "passive";
            const isFinisher = sk.slot === "finisher";
            const ctlKind = topView ? ctlFor(sk.id, weaponKind) : undefined;
            const parryNow = ready && ctlKind === "parry" && monsterAction === "prepare";
            return (
              <button
                key={sk.id}
                type="button"
                className={`titans-skill tier-${SKILL_TIER[sk.id]} ${ready ? "ready" : ""} ${skillVisual === sk.id ? "casting" : ""}${parryNow ? " parry-now" : ""}${ready && !save.autoSkill ? " tap-me" : ""}`}
                data-slot={sk.slot}
                data-element={sk.element}
                disabled={!learned || !equipped || cd > 0 || sk.slot === "passive"}
                onPointerDown={(e) => {
                  if (!ctlKind || (e.pointerType === "mouse" && e.button !== 0)) return;
                  pressRef.current = { id: sk.id, pid: e.pointerId, t0: e.timeStamp, x: e.clientX, y: e.clientY, aim: null };
                  try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* 이미 끝난 손가락 */ }
                  topdownRef.current?.ctl(ctlKind, null);
                }}
                onPointerMove={(e) => {
                  const p = pressRef.current;
                  if (!p || p.pid !== e.pointerId || (ctlKind !== "aim" && ctlKind !== "dash" && ctlKind !== "counter")) return;
                  p.aim = dragDir(e.clientX - p.x, e.clientY - p.y);
                  topdownRef.current?.ctl(ctlKind, p.aim);
                }}
                onPointerUp={(e) => {
                  const p = pressRef.current;
                  if (!p || p.pid !== e.pointerId) return;
                  pressRef.current = null;
                  topdownRef.current?.ctl(null);
                  pressDoneAtRef.current = performance.now();
                  coachSkillTap(petCoachRef.current, performance.now());
                  if (ready) showCastBanner(sk.name);
                  castSkill(sk.id, { id: sk.id, hold: (e.timeStamp - p.t0) / 1000, aim: p.aim });
                }}
                onPointerCancel={() => { pressRef.current = null; topdownRef.current?.ctl(null); }}
                onContextMenu={(e) => { if (ctlKind) e.preventDefault(); }}
                onClick={() => {
                  if (performance.now() - pressDoneAtRef.current < 450) return;
                  coachSkillTap(petCoachRef.current, performance.now()); if (ready) showCastBanner(sk.name); castSkill(sk.id);
                }}
                title={ctlKind ? CTL_LABEL[ctlKind].hint : sk.name}
                aria-label={isFinisher ? `필살기 ${sk.name}` : sk.name}
              >
                <SkillIcon id={sk.id} field />
                {(isFinisher || ctlKind) && (
                  <i className={`skill-ctl ${ctlKind ? `ctl-${ctlKind}` : "ctl-finisher"}`} aria-hidden="true">
                    {isFinisher ? "필살" : CTL_LABEL[ctlKind!].badge}
                  </i>
                )}
                {(!learned || !equipped || cd > 0 || parryNow) && (
                  <small>{!learned ? "미학습" : !equipped ? "미장착" : cd > 0 ? (cd >= 1 ? `${Math.ceil(cd)}` : cd.toFixed(1)) : "지금!"}</small>
                )}
                <em className="skill-name" aria-hidden="true">{sk.name}</em>
                {learned && equipped && cd > 0 && sk.slot !== "passive" && (
                  <i className="skill-cd-ring" style={{ "--cd": cd / sk.cooldownSec } as CSSProperties} aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>
          {/* 상단 아크 캐릭터 고유 스킬(황금) · 탈것 고유 스킬(에메랄드-금 + 장착 탈것 초상) */}
          {topView && (() => {
            const charId = character.activeCharacter || "default";
            const u = characterKit(charId).skill, ucd = uniqueCdRef.current;
            const mid = isMountId(character.activeMount) ? character.activeMount : null, ms = mid ? MOUNT_SKILLS[mid] : null, mcd = mountCdRef.current;
            const uk = specialCtl("unique", characterWeapon(charId) ?? weaponKind), mk = specialCtl("mount");
            const press = (key: "unique" | "mount", kind: CtlKind, live: () => boolean, fire: (ctl?: CtlInput) => void, wait: () => string) => ({
              onPointerDown: (e: ReactPointerEvent<HTMLButtonElement>) => {
                if (!live() || (e.pointerType === "mouse" && e.button !== 0)) return;
                e.stopPropagation();
                pressRef.current = { id: key, pid: e.pointerId, t0: e.timeStamp, x: e.clientX, y: e.clientY, aim: null };
                try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* 이미 끝난 손가락 */ }
                topdownRef.current?.ctl(kind, null);
              },
              onPointerMove: (e: ReactPointerEvent<HTMLButtonElement>) => {
                const p = pressRef.current;
                if (!p || p.id !== key || p.pid !== e.pointerId || (kind !== "aim" && kind !== "dash" && kind !== "counter")) return;
                p.aim = dragDir(e.clientX - p.x, e.clientY - p.y);
                topdownRef.current?.ctl(kind, p.aim);
              },
              onPointerUp: (e: ReactPointerEvent<HTMLButtonElement>) => {
                const p = pressRef.current;
                if (!p || p.id !== key || p.pid !== e.pointerId) return;
                pressRef.current = null;
                topdownRef.current?.ctl(null);
                pressDoneAtRef.current = performance.now();
                fire({ id: key, hold: (e.timeStamp - p.t0) / 1000, aim: p.aim });
              },
              onPointerCancel: () => { if (pressRef.current?.id === key) pressRef.current = null; topdownRef.current?.ctl(null); },
              onContextMenu: (e: ReactMouseEvent) => e.preventDefault(),
              onClick: (e: ReactMouseEvent) => {
                e.stopPropagation();
                if (performance.now() - pressDoneAtRef.current < 450) return;
                if (live()) fire(); else flash(wait(), 2200);
              },
            });
            return (
              <div className="auto-skill-row" aria-label="고유 스킬과 탈것 스킬" onPointerDown={(e) => e.stopPropagation()}>
                <button type="button" className={`auto-skill special-skill unique-skill ${ucd <= 0 ? "ready" : ""}`} data-char={charId} data-ctl={uk} aria-label={`고유 스킬 ${u.name}`} title={`${CHARACTER_LABEL[charId as CharacterSkinId] ?? "모험가"} 고유 · ${u.name}`}
                  {...press("unique", uk, () => uniqueCdRef.current <= 0, (c) => castUnique(c), () => `${u.name}: ${Math.ceil(uniqueCdRef.current)}초 뒤에 씁니다`)}>
                  <SkillIcon id={u.look} field />
                  <i className="auto-skill-kind" aria-hidden="true">고유</i>
                  <i className="auto-skill-tag">{u.name}</i>
                  {ucd > 0 && <i className="auto-skill-cd" style={{ "--cd": ucd / u.cooldownSec } as CSSProperties} aria-hidden="true" />}
                </button>
                {ms && mid && (
                  <button type="button" className={`auto-skill special-skill mount ${mcd <= 0 ? "ready" : ""}`} data-mount={mid} data-ctl={mk} aria-label={`탈것 스킬 ${ms.name}`} title={`${MOUNT_DEFS[mid].name} · ${ms.name}`}
                    {...press("mount", mk, () => mountCdRef.current <= 0, (c) => castMount(c), () => `${ms.name}: ${Math.ceil(mountCdRef.current)}초 뒤에 씁니다`)}>
                    <img className="mount-medallion-img" src={assetUrl(`titans/mounts/${mid}.webp`)} alt="" aria-hidden="true" />
                    <i className="auto-skill-kind" aria-hidden="true">탈것</i>
                    <i className="auto-skill-tag">{ms.name}</i>
                    {mcd > 0 && <i className="auto-skill-cd" style={{ "--cd": mcd / ms.cooldownSec } as CSSProperties} aria-hidden="true" />}
                  </button>
                )}
              </div>
            );
          })()}
        {/* 결제 타이밍 카드 (retention-2~5): 무료 +10초 → 순간 제안 1장. 창이 닫히면 상점 패키지 탭에 정가로 남는다 */}
        {freeRetryCard && (
          <div className="moment-offer free" role="dialog" onPointerDown={(e) => e.stopPropagation()}>
            <CloseX onClose={() => setFreeRetryCard(false)} />
            <div className="moment-head">다음 보스전 <small>무료 1회</small></div>
            <div className="moment-actions">
              <button type="button" className="moment-buy" onClick={() => { freeRetryUsedRef.current = true; bossRetryBonusRef.current = BOSS_RETRY_BONUS_SEC; setFreeRetryCard(false); flash(`다음 보스 +${BOSS_RETRY_BONUS_SEC}초`); }}><img className="moment-icon" src={assetUrl("ui/buttons/time.png")} alt="" aria-hidden="true" />+{BOSS_RETRY_BONUS_SEC}초 받기</button>
            </div>
          </div>
        )}
        {!freeRetryCard && momentOfferCard}
        {/* 알림 단추 (우편 자리) — 출석 · 귀환 정산 · 일일 루틴 · 승급전 · 긴급 의뢰 · 핫타임. 지역 퀘스트는 들판 NPC 가 따로 연다(2026-12-28 분리), 받을 보상이 있을 때만 숫자 배지 */}
        {/* 보스전에도 숨기지 않고 반투명으로 자리를 지킨다 — 숨기면 아래 캠프 단추가 이 자리로 올라와 잘못 누른다(2026-12-30 봇 피드백 3번) */}
        {(
          <button type="button" className={`inbox-btn${boss ? " is-quiet" : ""}`} aria-label={`알림${inboxClaimableCount > 0 ? ` 받을 보상 ${inboxClaimableCount}개` : ""}`} onPointerDown={(event) => event.stopPropagation()} onClick={() => setInboxOpen("mail")}>
            <i className="inbox-glyph" aria-hidden="true" />{inboxClaimableCount > 0 && <b className="inbox-claim-badge">받기</b>}
            {/* 긴급 의뢰가 있으면 남은 시간 — 1분 전엔 붉게 */}
            {urgentNow && ladderOpen("urgent", huntBest) && (() => { const left = Math.max(0, urgentNow.deadline - nowTick); return <small className={`inbox-urgent ${left < 60_000 ? "is-last" : ""}`}>{Math.floor(left / 60000)}:{String(Math.floor((left % 60000) / 1000)).padStart(2, "0")}</small>; })()}
          </button>
        )}
        {/* 전투력 (2026-12-07, 사용자: "유저가 성장 재미를 느끼게") — 전장 오른쪽 위에 늘. 무엇을 올리든 이 숫자가 오르고, 오르면 반짝인다(power-delta 와 같은 값) */}
        {!boss && !specialFight && (
          // 2026-12-21(사용자: "내 캐릭터별 레벨, 전투력도 가시성좋게") — 앞에 장착 캐릭터 레벨, 바닥에 다음 레벨까지 경험치 띠
          (() => {
            const lv = charLevelOf(character);
            return (
              <button type="button" className={`hud-power ${powerDelta ? "is-up" : ""}`} data-hud-power data-char-lv={lv.level} style={{ "--xp": lv.max ? 1 : lv.into / lv.need } as CSSProperties} onPointerDown={(event) => event.stopPropagation()} onClick={() => setTab("sword")} title={`${CHARACTER_LABEL[(character.activeCharacter || "default") as CharacterSkinId] ?? "모험가"} Lv.${lv.level}${lv.max ? " (최고)" : ` · 경험치 ${lv.into}/${lv.need}`} · 통합 전투력: 누르면 장비 성장`}>
                <em className="hud-lv">Lv.{lv.level}</em><i aria-hidden="true">⚔</i><b>{formatPower(powerNow)}</b>
              </button>
            );
          })()
        )}
        {/* 다음 목표 한 줄 — 상단 토스트와 한 번에 하나만 표시 */}
        <div className="battle-alert-stack" onPointerDown={(event) => event.stopPropagation()}>
          {!toast && nextLine && !specialFight && !goalFresh && (
            // 접힌 다음 목표 — 빨간 점 하나. 누르면 다시 10초 펼친다
            <button type="button" className="goal-dot" aria-label={`다음 목표 · ${nextLine.text}`} title={nextLine.text} onClick={() => { setGoalShown({ key: goalKey, at: Date.now() }); setNowTick(Date.now()); }}>
              {nextLine.art ? <img src={nextLine.art.startsWith("__skill:") ? skillIconUrl(nextLine.art.slice(8) as TitanSkillId) : assetUrl(nextLine.art)} alt="" aria-hidden="true" /> : <img src={assetUrl("ui/buttons/goal.png")} alt="" aria-hidden="true" />}
              {/* 2026-12-22 준카소 기믹 피드백: "!" 만으로는 무엇인지 몰랐다 — 깃발 도트 아이콘 + 글자 라벨 */}
              <small aria-hidden="true">{(nextLine as { chip?: string }).chip ?? "목표"}</small>
            </button>
          )}
          {!toast && nextLine && !specialFight && goalFresh && (
            <button type="button" className={`${nextLine.cls}${nextLine.art ? " has-art" : ""}`} onClick={nextLine.run}>
              {/* 2026-12-18 "추천하는거에 아이템 리소스를 보여서" — 부를 동료 초상 · 배울 스킬 그림 */}
              {nextLine.art && <img className="goal-art" src={nextLine.art.startsWith("__skill:") ? skillIconUrl(nextLine.art.slice(8) as TitanSkillId) : assetUrl(nextLine.art)} alt="" aria-hidden="true" />}
              <small>{nextLine.small}</small><b>{nextLine.text}</b><i>›</i>
            </button>
          )}
        </div>
      </section>

      <div className="titans-buffs">
        {now < buffs.critUntil && <span>치명 +{Math.round(buffs.critBonus * 100)}%</span>}
        {now < buffs.cloneUntil && <span>분신 ×{buffs.cloneMult.toFixed(1)}</span>}
        {now < buffs.warcryUntil && <span>고무 ×{warMultAt(buffs, now).toFixed(1)}</span>}
        {now < buffs.hasteUntil && <span>가속</span>}
        {now < buffs.freezeUntil && <span>빙결</span>}
        {now < buffs.burnUntil && <span>화상</span>}
      </div>


      {/* 사냥터 오른쪽 아이콘 줄 (2026-12-14, 사용자: 성장 탭 아이콘이 겹친다 → 던전 화면 우측 중간 위 아이콘으로) — 위에서 보는 사냥터에서만 세로 아이콘 줄(ui/huntRail.css), 옆 보기 · 가로는 예전 탭 줄 */}
      <div ref={railRef} className="titans-tabs titans-growth-tabs" onClickCapture={(e) => { if ((e.target as HTMLElement).closest("button:not(.growth-drawer-close):not(.rail-shop):not(.rail-fold)")) revealGrowthPanel(); }}>
        {/* 접기 단추는 뺐다(2026-12-28 UI 리팩토링 3) — 줄이 알림 · 캠프 둘이라 접을 일이 없다 */}
        {/* 모험 (2026-12-17, 사용자: "모험을 우측 상단 아이콘으로 이동") — 위에서 보는 사냥터에서만 이 줄 맨 위. 옆 보기는 하단 메뉴 그대로 */}
        {topView && <button type="button" className={`rail-hub${tab === "hub" ? " on" : ""}`} aria-label="목장" title="목장" onClick={openHub}><RailIcon k="hub" /><span className="gt-label">목장</span></button>}
        {/* 칸 성장은 콘텐츠 제외(2026-12-17, progression/contentCut) 동안 뺀다 */}
        {KHAN_ON && <button type="button" className={`rail-khan${tab === "khan" ? " on" : ""}`} aria-expanded={growthOpen && tab === "khan"} onClick={() => { setGrowthOpen((o) => (tab === "khan" ? !o : true)); setTab("khan"); }}>
          <RailIcon k="khan" /><span className="gt-label">칸 성장</span>{totalTraitPoints(save.bestStage, khanGrowth.awakening) > spentTraitPoints(khanGrowth.traits) && <i className="tab-dot" aria-label="남은 특성 포인트" data-dot="포인트" />}
        </button>}
        {/* 2×2 (2026-10-26, 사용자: "퀘스트를 왼쪽으로 · 4번째 유물") — 장비 성장 · 스킬 / 퀘스트 · 유물 */}
        {/* 퀘스트가 맨 왼쪽 (2026-11-04, 사용자) */}
        {/* 위에서 보기에선 일하기를 캠프 "일하기" 자리로 옮겼다(2026-12-28 UI 리팩토링 3). 옆 보기 탭 줄은 그대로 */}
        {!topView && <button type="button" className={`rail-quest${tab === "quest" ? " on" : ""}${ladderOpen("quest", huntBest) ? "" : " tab-locked"}`} aria-label="일하기" title="일하기" aria-expanded={growthOpen && tab === "quest"} onClick={() => toggleGrowth("quest")}>
          <RailIcon k="quest" /><span className="gt-label" data-lock={lockAt("quest")}>일하기</span>{(QUESTS.some((_, i) => questBlock(save.quests, i, save.gold, goldDeflator(save.stage)) === null) || (questBonusLeftMs(save.quests, Date.now()) === 0 && questBonusAmount(save.quests, goldDeflator(save.stage)) > 0)) && <i className="tab-dot" aria-label="올릴 수 있는 일하기" data-dot="받기" />}
        </button>}
        {/* 유물 (2026-10-26, 사용자: "4번째에는 유물 추가") — 마이페이지에만 있던 유물 판을 성장 서랍으로 · 뽑기는 상점 */}
        <button type="button" className={`rail-sword${tab === "sword" ? " on" : ""}`} aria-expanded={growthOpen && tab === "sword"} onClick={() => toggleGrowth("sword")}>
          <RailIcon k="sword" /><span className="gt-label" data-short="장비">장비 성장</span>
        </button>
        <button type="button" className={`rail-skills${tab === "skills" ? " on" : ""}${ladderOpen("skills", huntBest) ? "" : " tab-locked"}`} aria-expanded={growthOpen && tab === "skills"} onClick={() => toggleGrowth("skills")}>
          <RailIcon k="skills" /><span className="gt-label" data-lock={lockAt("skills")}>스킬</span>{skillDot && <i className="tab-dot" aria-label="쓸 수 있는 스킬 카드" data-dot="새 카드" />}
        </button>
        {/* 퀘스트 (2026-10-26, "오늘도 환생 2" — 시간마다 골드) · 2×2 의 왼쪽 아래 — 지금 살 수 있는 줄이 있으면 점 */}
        <button type="button" className={`rail-relic${tab === "relic" ? " on" : ""}${ladderOpen("relic", huntBest) ? "" : " tab-locked"}`} aria-expanded={growthOpen && tab === "relic"} onClick={() => toggleGrowth("relic")}>
          <RailIcon k="relic" /><span className="gt-label" data-lock={lockAt("relic")}>유물</span>{relicDot && <i className="tab-dot" aria-label="강화할 수 있는 유물" data-dot="강화" />}
        </button>
        {/* 펫 (2026-12-18, 사용자: "펫 icon으로 빼서") — 그림은 지금 데리고 다니는 펫(없으면 아기 마멋)의 선 칸 */}
        {/* 상점 단추는 뺐다(2026-12-28 UI 리팩토링 3 · 4) — 상점은 캠프 상인 한 곳에서 들어간다 */}
        <button type="button" className="growth-drawer-close" aria-label="서랍 닫기" onClick={() => setGrowthOpen(false)}>▾</button>
      </div>

      {questAuto && (
        <div className="inbox-backdrop quest-auto-backdrop" role="presentation" onClick={() => setQuestAuto(null)}>
          <section className="inbox-sheet quest-auto-sheet" role="dialog" aria-modal="true" data-hunt-live="" aria-label="일하기 자동 진행" onClick={(event) => event.stopPropagation()}>
            <header><b>일하기 자동 진행</b><button type="button" className="inbox-close" aria-label="닫기" onClick={() => setQuestAuto(null)}>×</button></header>
            <p className="quest-auto-line">골드 <b>{formatGold(questAuto.cost)}</b>를 써서 일하기 <b>{questAuto.count}단계</b>를 올립니다. 가진 골드의 절반까지만 씁니다.</p>
            <div className="quest-auto-actions">
              <button type="button" className="quest-auto-go" onClick={applyQuestAuto}>올리기</button>
              <button type="button" className="quest-auto-list" onClick={() => { setQuestAuto(null); setGrowthOpen(true); setTab("quest"); setQuestProg(questProgRef.current.slice()); }}>목록 보기</button>
            </div>
          </section>
        </div>
      )}
      {inboxOpen && (
        <div className="inbox-backdrop" role="presentation" onClick={() => setInboxOpen(false)}>
          <section className={`inbox-sheet quest-board-sheet is-${inboxOpen}`} role="dialog" aria-modal="true" data-hunt-live="" aria-label={inboxOpen === "quest" ? "돌발 퀘스트" : "알림"} onClick={(event) => event.stopPropagation()}>
            <header>
              <b>{inboxOpen === "quest" ? "돌발 퀘스트" : "알림"}</b>
              {inboxOpen === "mail" && inboxItems.filter((it) => it.claim).length > 1 && (
                <button type="button" className="inbox-claim-all" onClick={() => inboxItems.filter((it) => it.claim).forEach((it) => it.run())}>모두 받기</button>
              )}
            </header>
            <CloseX onClose={() => setInboxOpen(false)} />
            {inboxOpen === "quest" && <>
            {/* 현재 스테이지 NPC 인사 배너 */}
            <div className="npc-quest-banner">
              <span className="npc-quest-avatar" aria-hidden="true"><img src={assetUrl(npcArtPath(activeStageNpc.id))} alt="" draggable={false} /></span>
              <div>
                <strong>{activeStageNpc.name} <em>{activeStageNpc.role}</em> <em className="npc-story-chapter">{activeStageNpc.chapter}</em></strong>
                <p>{activeStageNpc.greeting}</p>
              </div>
            </div>
            {/* 돌발 퀘스트는 한 번에 하나 — 미리보기 애니메이션 + 받기(끝냈으면) 또는 바로 진행 (2026-12-31) */}
            <div className="npc-quest-section-label">{activeStageNpc.areaId}지역 · {area.name} 퀘스트 <em className="npc-quest-count">{areaQuestRows.filter((r) => r.claimed).length} / {areaQuestRows.length}</em></div>
            <div className="npc-quest-list is-one">
              {featuredQuest ? (() => {
                const { q, prog, done, claimable } = featuredQuest;
                const kind = questPreviewKind(q);
                return (
                <div key={q.id} className={`npc-quest-card npc-quest-one ${claimable ? "is-ready" : ""} ${q.talk ? "is-talk" : ""}`} data-quest={q.id}>
                  <div className={`npc-quest-preview is-${kind}`} data-preview={kind} aria-hidden="true"><i style={{ backgroundImage: `url(${assetUrl(questPreviewPath(kind))})` }} /></div>
                  <div className="npc-quest-info">
                    <div className="npc-quest-top">
                      <em className="npc-area-tag">{q.areaId}지역</em>
                      {q.kind && <em className={`npc-kind-tag is-${q.kind}`}>{q.kind === "main" ? "메인" : "선택"}</em>}
                      <b>{q.title}</b>
                      <span className="npc-reward-pill"><img className="npc-reward-icon" src={assetUrl(rewardIconPath(q.reward.kind))} alt="" draggable={false} />{stageRewardText(q.reward)}</span>
                    </div>
                    <small>{q.desc} ({prog.toLocaleString()}/{q.goal.toLocaleString()})</small>
                    <i className="npc-quest-bar"><em style={{ width: `${Math.min(100, Math.round((prog / Math.max(1, q.goal)) * 100))}%` }} /></i>
                  </div>
                  {done ? (
                    /* 보상이 여럿 쌓였으면 한 번에 받는다 — 한 장씩 여러 번 누르게 하지 않는다 */
                    <button type="button" className="npc-quest-claim" onClick={() => void (stageClaimableCount > 1 ? claimAllStageQuests() : claimStageQuest(q))}>{stageClaimableCount > 1 ? `보상 ${stageClaimableCount}개 모두 받기` : "보상 받기"}</button>
                  ) : (
                    <button type="button" className="npc-quest-go is-quick-run" onClick={() => {
                      setInboxOpen(false);
                      if (q.talk) { talkToNpc(); return; }
                      if (q.go === "nadam") { goNadam(); return; }
                      if (q.go === "dodge") openContent("dodge");
                      else if (q.go === "smithy") openSmithy("enhance");
                      else if (q.go === "events") openEvents("daily");
                      else if (q.go === "herd") { setHerdMode("pen"); setHerdOpen(true); }
                      else if (q.go === "challenge") { setTab("sword"); startChallenge(); }
                      else { setTab("sword"); }
                    }}>퀘스트 받기 ›</button>
                  )}
                </div>
                );
              })() : <p className="npc-quest-empty">이 지역 퀘스트를 모두 마쳤습니다.</p>}
            </div>
            </>}
            {/* 일일 보상 · 출석 · 알림 — 알림 단추로만 연다 */}
            {inboxOpen === "mail" && inboxItems.length === 0 && <p className="inbox-empty">새 알림이 없습니다.</p>}
            {inboxOpen === "mail" && inboxItems.length > 0 && (
              <>
                {inboxItems.map((it) => (
                  <button key={it.key} type="button" data-key={it.key} className={`${it.cls} inbox-row`} onClick={() => { setInboxOpen(false); it.run(); }}>
                    <small>{it.small}</small><b>{it.title}{it.until && <em className="inbox-until">{it.until}</em>}</b><i className={it.claim ? "inbox-go claim" : "inbox-go"}>{it.claim ? "받기" : "이동 ›"}</i>
                  </button>
                ))}
              </>
            )}
          </section>
        </div>
      )}
      {/* NPC 대화 — 맵에서 NPC 발치에 닿아 "말 걸기"를 눌렀을 때(2026-12-28) */}
      {npcTalk && (
        <div className="inbox-backdrop" role="presentation" onClick={() => setNpcTalk(false)}>
          <section className="inbox-sheet quest-board-sheet npc-talk-sheet" role="dialog" aria-modal="true" data-hunt-live="" aria-label={`${activeStageNpc.name} 대화`} onClick={(event) => event.stopPropagation()}>
            <CloseX onClose={() => setNpcTalk(false)} />
            <div className="npc-quest-banner is-talk">
              <span className="npc-quest-avatar" aria-hidden="true"><img src={assetUrl(npcArtPath(activeStageNpc.id))} alt="" draggable={false} /></span>
              <div>
                <strong>{activeStageNpc.name} <em>{activeStageNpc.role}</em></strong>
                <p>{activeStageNpc.greeting}</p>
              </div>
            </div>
            {/* 이야기 장(2026-12-28) — 시작 이야기(카라부란이 부모님을 끌고 감)를 지역마다 NPC 가 잇는다. 끝은 늘 다음 땅을 여는 나담 활쏘기 */}
            <div className="npc-story">
              <em className="npc-story-chapter">{activeStageNpc.chapter}</em>
              {activeStageNpc.story.map((line) => <p key={line}>{line}</p>)}
            </div>
            {npcTalkRow?.claimable && (
              <button type="button" className="npc-quest-claim npc-talk-claim" onClick={() => void claimStageQuest(npcTalkRow.q)}>{npcTalkRow.q.title} · 보상 받기 ({stageRewardText(npcTalkRow.q.reward)})</button>
            )}
            <button type="button" className="npc-quest-link" onClick={() => { setNpcTalk(false); setInboxOpen("quest"); }}>돌발 퀘스트 보기 ›</button>
          </section>
        </div>
      )}
      {adviceOpen && (
        <div className="advice-backdrop" role="presentation" onClick={() => setAdviceOpen(false)}>
          <div className="advice-sheet" role="dialog" aria-modal="true" aria-label="구매 추천" onClick={(e) => e.stopPropagation()}>
            <header><b>구매 추천</b><small>지금 가진 재화로 살 수 있는 것 · 효과 순</small><button type="button" className="hub-sheet-close" onClick={() => setAdviceOpen(false)} aria-label="닫기">×</button></header>
            <WalletBar testGems={qaGemsEnabled()} items={[{ kind: "gem", amount: redGems }, { kind: "gold", amount: save.gold, label: "골드" }, { kind: "silver", amount: character.sharedCoins, label: "은화" }, { kind: "stone", amount: character.enhancementMaterials }, { kind: "seal", amount: character.expeditionSeals }]} />
            <ol className="advice-list">
              {adviceTop.map((a, i) => (
                <li key={a.id} className={`advice-row cur-${a.currency}`}>
                  <span className="advice-rank">{i + 1}</span>
                  <span className="advice-body"><b>{a.title}</b><small>{a.reason}</small><em>{adviceCost(a)}</em></span>
                  <button type="button" onClick={() => { setDismissedAlerts((items) => [...items, `advice:${a.id}`]); runAdvice(a.action); }}>가기</button>
                </li>
              ))}
              {adviceTop.length === 0 && adviceGoal && (
                <li className="advice-row goal">
                  <span className="advice-rank">◎</span>
                  <span className="advice-body"><b>다음 목표 · {adviceGoal.title}</b><small>{adviceGoal.reason}</small><em>{shortfallLabel(adviceGoal, character, save)} 모으면 살 수 있어요 ({Math.round(adviceGoal.ratio * 100)}%)</em></span>
                </li>
              )}
            </ol>
          </div>
        </div>
      )}
      {/* 관리 페이지(동료·뽑기·상점)는 전장을 가리는 전체 페이지가 아니라 하단 바 위로 올라오는 시트다 (사용자 지시: 하단 UI) */}
      {MANAGEMENT_PAGE_COPY[tab] && <div className={`hub-sheet-backdrop ${sheetClosing ? "closing" : ""}`} onClick={closeSheet} aria-hidden="true" />}
      {/* 장비 성장·스킬은 전장 아래 인라인, 관리 페이지(동료·뽑기·상점)는 같은 섹션을 시트로 띄운다 */}
      {/* 목장(hub)은 사냥을 멈추지 않는다(data-hunt-live, 2026-12-31 사용자: "게르에서 자동사냥도 보고") — 목장 그림 속 실시간 사냥 창(herd/CampHuntLive)이 밑에서 도는 사냥터를 비춘다 */}
      <div ref={hubSheetRef} className={MANAGEMENT_PAGE_COPY[tab] ? `hub-sheet ${sheetClosing ? "closing" : ""}` : "hub-inline"} hidden={!MANAGEMENT_PAGE_COPY[tab] && !growthOpen} data-hunt-pause={MANAGEMENT_PAGE_COPY[tab] || (growthOpen && topView && tab !== "quest") ? "" : undefined} data-home={tab === "hub" ? "" : undefined} data-hunt-live={tab === "hub" ? "" : undefined} role={MANAGEMENT_PAGE_COPY[tab] ? "dialog" : undefined} aria-label={MANAGEMENT_PAGE_COPY[tab]?.title}>
        {MANAGEMENT_PAGE_COPY[tab] && <button type="button" className="hub-sheet-handle" onClick={closeSheet} aria-label="닫기 · 아래로 밀어도 닫힌다" onPointerDown={(e) => { sheetDragY.current = e.clientY; }} onPointerMove={(e) => { if (sheetDragY.current !== null && e.clientY - sheetDragY.current > 36) { sheetDragY.current = null; closeSheet(); } }} onPointerUp={() => { sheetDragY.current = null; }}><i /></button>}
        {MANAGEMENT_PAGE_COPY[tab] && (
        <header className="hub-sheet-head">
          {/* 제목이 바로 옆 전환 탭과 같은 말이라 빼고 전환 탭이 제목 역할을 한다 (동료 도감 / 상점 — 2026-09-18) */}
          {(tab === "heroes" || tab === "hub" || tab === "smithy" || tab === "character" || tab === "pet") && <h2 className="hub-sheet-title">{tab === "hub" ? "목장" : tab === "smithy" ? "대장간" : tab === "character" ? "캐릭터" : tab === "pet" ? "펫 · 탈것" : "동료"}</h2>}
          {tab === "expedition" && (
            <nav className="hub-sheet-switch" aria-label="파견 메뉴">
              <button type="button" onClick={() => setTab("hub")}>목장</button>
              <button type="button" className="on">파견</button>
            </nav>
          )}
          {(tab === "premium" || tab === "event-shop" || tab === "event-shop2") && (
            <nav className="hub-sheet-switch shop-merged-tabs" aria-label="상점 메뉴">
              {SHOP_GROUPS.map((g) => {
                const cur: ShopGroup = tab === "premium" ? shopGroupOf(premiumCategory) : tab === "event-shop" ? "event" : "package";
                return (
                  <button key={g.id} type="button" className={cur === g.id ? "on" : ""} onClick={() => {
                    if (g.id === "event") { setTab("event-shop"); return; }
                    setTab("premium");
                    // 뽑기 · 꾸미기는 그 묶음에 있으면 그대로, 아니면 첫 칸
                    const sub = SHOP_SUBTABS[g.id];
                    if (!sub) setPremiumCategory(g.id as PremiumCategory);
                    else if (shopGroupOf(premiumCategory) !== g.id) setPremiumCategory(sub[0][0]);
                  }}>{g.label}</button>
                );
              })}
            </nav>
          )}
          <button type="button" className="hub-sheet-close" onClick={closeSheet} aria-label="닫기">×</button>
        </header>
        )}
      {/* data-shop-cat — 상점 칸마다 다른 판 배치(2026-12-22 재화 탭: 보석 3열 · 보석으로 사기 2열, ui/deploy1222.css) */}
      <section className="titans-shop" data-shop-cat={tab === "premium" ? premiumCategory : undefined}>
        {/* 장비 · 스킬 · 유물 서랍도 오른쪽 위 X 로 닫는다 (2026-12-18) — 서랍 판(fixed · 스크롤) 맨 위에 붙어 스크롤해도 남는다(ui/winX.css growth-x) */}
        {!MANAGEMENT_PAGE_COPY[tab] && growthOpen && <CloseX className="growth-x" onClose={() => setGrowthOpen(false)} />}
        {/* 구매 추천 줄은 뺐다(2026-12-18 사용자: "상점에 구매추천 삭제") */}
        {tab === "relic" && (
          <RelicTabPanel relics={character.relics} spare={character.relicSpare} onUpgrade={(id) => void upgradeRelics(id)} onUpgradeAll={() => void upgradeRelics("all")} chance={perm.relicChance} onShop={() => openCampMerchant("relic")} />
        )}
        {tab === "quest" && (
          <QuestPanel
            onAuto={() => { if (!runQuestAuto()) flash("지금은 받을 보너스도, 골드로 올릴 단계도 없어요"); }}
            key={questDone?.key ?? 0}
            state={save.quests}
            gold={save.gold}
            unit={goldDeflator(save.stage)}
            prog={questProg.length ? questProg : save.quests.prog}
            done={questDone?.rows ?? []}
            onBonus={() => {
              // 10분 보너스 (2026-10-27, 사용자: "10분당 돈을 현재 초당 금액의 100배 더 주는 버튼")
              const r = claimQuestBonus(saveRef.current.quests, Date.now(), goldDeflator(saveRef.current.stage));
              if (!r) {
                const left = questBonusLeftMs(saveRef.current.quests, Date.now());
                flash(left > 0 ? `10분 보너스 · ${Math.ceil(left / 60000)}분 뒤에 다시` : "퀘스트를 먼저 돌려 보세요");
                return;
              }
              setSave((prev) => { const rr = claimQuestBonus(prev.quests, Date.now(), goldDeflator(prev.stage)); return rr ? { ...prev, gold: prev.gold + rr.gold, quests: { ...rr.state, prog: questProgRef.current.length ? questProgRef.current.slice() : rr.state.prog } } : prev; });
              flash(`10분 보너스 · 골드 +${formatGold(r.gold)}`);
              showRewardPop("gift", "퀘스트 10분 보너스", `골드 +${formatGold(r.gold)}`, "초당 퀘스트 골드 × 100 · 10분 뒤 다시");
            }}
            onBuy={(i) => {
              const cur = saveRef.current;
              const unit = goldDeflator(cur.stage);
              const r = buyQuest(cur.quests, i, cur.gold, unit);
              if (!r) {
                const lv = cur.quests.levels[i];
                const why = questBlock(cur.quests, i, cur.gold, unit);
                flash(why === "prev" ? "앞 퀘스트를 먼저 여세요" : why === "max" ? "최대 레벨입니다" : `골드가 부족합니다 (필요 ${formatGold(questCost(i, lv, unit))})`);
                return;
              }
              const lv = saveRef.current.quests.levels[i];
              setSave((prev) => { const rr = buyQuest(prev.quests, i, prev.gold, goldDeflator(prev.stage)); return rr ? { ...prev, gold: prev.gold - rr.cost, quests: { ...rr.state, prog: questProgRef.current.length ? questProgRef.current.slice() : rr.state.prog } } : prev; });
              flash(lv === 0 ? `퀘스트 열림 · ${QUESTS[i].name}` : `${QUESTS[i].name} Lv.${lv + 1} · 한 번에 ${formatGold(questPay(i, lv, unit))} → ${formatGold(questPay(i, lv + 1, unit))}`);
            }}
          />
        )}
        {tab === "khan" && (
          <KhanGrowthPanel
            growth={khanGrowth}
            onClose={() => setGrowthOpen(false)}
            gold={save.gold}
            bestStage={save.bestStage}
            onUpgradeStat={(statId: KhanStatId, mode: KhanBuyMode) => {
              const def = KHAN_STATS.find((s) => s.id === statId);
              if (!def) return;
              const lv = khanGrowth.stats[statId] ?? 0;
              const plan = planStatPurchase(def, lv, saveRef.current.gold, mode);
              if (plan.count <= 0 || saveRef.current.gold < plan.totalCost) return;
              setSave((prev) => (prev.gold < plan.totalCost ? prev : { ...prev, gold: prev.gold - plan.totalCost }));
              setKhanGrowth((prev) => ({
                ...prev,
                stats: { ...prev.stats, [statId]: Math.min(def.maxLevel, (prev.stats[statId] ?? 0) + plan.count) },
              }));
            }}
            onUpgradeTrait={(traitId: KhanTraitId) => {
              const def = KHAN_TRAITS.find((t) => t.id === traitId);
              if (!def) return;
              const avail = totalTraitPoints(save.bestStage, khanGrowth.awakening) - spentTraitPoints(khanGrowth.traits);
              if (avail <= 0 || (khanGrowth.traits[traitId] ?? 0) >= def.maxLevel) return;
              setKhanGrowth((prev) => ({
                ...prev,
                traits: { ...prev.traits, [traitId]: Math.min(def.maxLevel, (prev.traits[traitId] ?? 0) + 1) },
              }));
            }}
            onResetTraits={() => {
              setKhanGrowth((prev) => ({ ...prev, traits: emptyKhanGrowth().traits }));
              flash("특성 포인트를 무료 초기화했습니다");
            }}
            onAwaken={() => {
              const next = AWAKENING_TIERS[khanGrowth.awakening + 1];
              if (!next) return;
              if (save.bestStage < next.reqStage) { flash(`STAGE ${next.reqStage} 도달 후 각성할 수 있습니다`); return; }
              if (saveRef.current.gold < next.goldCost) { flash(`골드가 부족합니다 (${goldG(next.goldCost)} 필요)`); return; }
              setSave((prev) => ({ ...prev, gold: prev.gold - next.goldCost }));
              setKhanGrowth((prev) => ({ ...prev, awakening: next.tier }));
              flash(`천사 각성 완료! [${next.name}] · ${next.wingLabel} 해금!`, 3200);
            }}
          />
        )}
        {tab === "sword" && (() => {
          // 장비창 (titans/EquipWindow) — 무기 등급 테두리는 사냥터 단계로
          const lvOf = (k: WeaponKind) => weaponHuntLevel(k, drumLevel, character.expeditionWeaponForge ?? {});
          const wantedLv = lvOf(wantedWeaponKind);
          const slots: EquipSlotView[] = [
            { id: "weapon", label: "무기", icon: assetUrl(weaponBadgePath(wantedWeaponKind, wantedLv)), level: `+${wantedLv}`, tier: weaponEquipTier(wantedLv), tierLabel: gearTierLabel(weaponEquipTier(wantedLv)) },
            (() => {
              const set = character.equippedGear.shoulder;
              return set
                ? { id: "shoulder" as const, label: "견갑", icon: assetUrl(gearItemIconPath(set, gearTierOf(character.gearTiers, set))), active: gearItemKind(set) === wantedWeaponKind, tier: gearTierOf(character.gearTiers, set), tierLabel: gearTierLabel(gearTierOf(character.gearTiers, set)) }
                : { id: "shoulder" as const, label: "견갑", icon: equippedShoulder ? shoulderIconUrl(equippedShoulder) : null, tier: equippedShoulder ? shoulderEquipTier(SHOULDER_DEFINITIONS[equippedShoulder].grade) : undefined, tierLabel: equippedShoulder ? gearTierLabel(shoulderEquipTier(SHOULDER_DEFINITIONS[equippedShoulder].grade)) : undefined };
            })(),
            ...GEAR_PARTS.map((part): EquipSlotView => {
              const enh = character.gearEnhance?.[part] ?? 0, set = character.equippedGear[part];
              // 세트 파츠를 끼면 그 그림 · 같은 무기면 등급 테두리. 숙련 · 강화 효과는 끼든 말든 그대로
              return { id: part, label: GEAR_PART_DEF[part].name, icon: assetUrl(set ? gearItemIconPath(set, gearTierOf(character.gearTiers, set)) : `titans/gear/${part}-${Math.max(1, gearTierOfEnhance(enh))}.png`), level: enh > 0 ? `+${enh}` : undefined, active: !!set && gearItemKind(set) === wantedWeaponKind, tier: set ? gearTierOf(character.gearTiers, set) : partEquipTier(enh), tierLabel: set ? gearTierLabel(gearTierOf(character.gearTiers, set)) : gearTierLabel(partEquipTier(enh)) };
            }),
            (() => {
              // 탈것 칸 (2026-11-18) — 탄 탈것 그림 · Lv · 등급(꾸미기 등급 = 보석 값)
              const mid = isMountId(character.activeMount) ? character.activeMount : null;
              return { id: "mount" as const, label: "탈것", icon: mid ? assetUrl(`titans/mounts/${mid}.webp`) : null, level: mid ? `Lv.${mountLevel(character.mounts, mid)}` : undefined, tier: mid ? cosmeticTier(MOUNT_DEFS[mid].gemPrice) : undefined };
            })(),
          ];
          const bag: EquipBagItem[] = [
            ...WEAPON_KINDS.filter((k) => !characterWeapon(character.activeCharacter) || k === characterWeapon(character.activeCharacter)).map((k): EquipBagItem => ({ key: k, slot: "weapon", label: WEAPON_LABEL[k], level: `+${lvOf(k)}`, icon: assetUrl(weaponBadgePath(k, lvOf(k))), on: wantedWeaponKind === k, pending: wantedWeaponKind === k && weaponKind !== k, title: `${weaponStatText(k)} · ${WEAPON_TECH[k].desc}`, className: "weapon-kind-chip", tier: weaponEquipTier(lvOf(k)), tierLabel: gearTierLabel(weaponEquipTier(lvOf(k))) })),
            ...(character.ownedShoulders ?? []).map((id): EquipBagItem => ({ key: id, slot: "shoulder", label: SHOULDER_DEFINITIONS[id].name.replace(" 견갑", ""), icon: shoulderIconUrl(id), on: equippedShoulder === id && !character.equippedGear.shoulder, title: `${SHOULDER_DEFINITIONS[id].name} · ${SHOULDER_DEFINITIONS[id].effect}`, tier: shoulderEquipTier(SHOULDER_DEFINITIONS[id].grade), tierLabel: gearTierLabel(shoulderEquipTier(SHOULDER_DEFINITIONS[id].grade)) })),
            ...MOUNT_IDS.filter((mid) => (character.mounts[mid] ?? 0) > 0).map((mid): EquipBagItem => ({ key: `mount:${mid}`, slot: "mount", label: MOUNT_DEFS[mid].name.split(" ").pop() ?? MOUNT_DEFS[mid].name, level: `Lv.${mountLevel(character.mounts, mid)}`, icon: assetUrl(`titans/mounts/${mid}.webp`), on: character.activeMount === mid, title: `${MOUNT_DEFS[mid].name} · 사냥 골드 +${(mountGoldBonus(mid, mountLevel(character.mounts, mid)) * 100).toFixed(1)}% (${character.activeMount === mid ? "누르면 내림" : "끌어 놓거나 누르면 탑승"})`, tier: cosmeticTier(MOUNT_DEFS[mid].gemPrice) })),
            ...gearBag,
          ];
          return (
            <EquipWindow
              slots={slots}
              bag={bag}
              stats={[
                { key: "tap", label: "탭 피해", value: formatGold(Math.round(tapBaseNow())), title: "버프와 치명타를 빼고 탭 한 번에 주는 피해" },
                { key: "power", label: "전투력", value: formatPower(unifiedPower(character, save.heroes, save.equipmentTraining.weaponMastery)), title: "마이페이지의 통합 전투력과 같은 값" },
              ]}
              onForge={() => openSmithy("enhance")}
              // 장비창 인형도 탄 모습 (2026-12-07, 사용자: "인벤토리에 탈것 있을 때 캐릭터 모습에 반영") — 예전엔 탈것 칸에 끼워도 인형은 걸어 다니는 모습 그대로였다.
              //   마이페이지(CharacterStatus)와 같은 방식: 탈것 그림을 아래에 깔고 주인공은 안장 자리에 앉힌다
              hero={(() => {
                const mid = heroRides && isMountId(character.activeMount) ? character.activeMount : null;
                const seat = mid ? mountSeatShift(MOUNT_DEFS[mid].art) : null;
                return (
                  <div className={`equip-rider ${mid ? "is-riding" : ""}`} data-riding={mid ?? ""} style={seat ? ({ "--seat-dx": `${seat[0]}%`, "--seat-dy": `${seat[1]}%` } as CSSProperties) : undefined}>
                    {mid && <div className="hero-mount status-mount" aria-hidden="true"><i style={mountAnimStyle(MOUNT_DEFS[mid].art, "idle")} /></div>}
                    <HeroFrameChar store={frameStore} mode="idle" modes={["idle"]} riding={!!mid} weaponLevel={wantedLv} weaponKind={wantedWeaponKind} shoulder={equippedShoulder} character={character.activeCharacter} weaponSkin={character.equippedWeaponSkin} worn={character.equippedGear} wornLevels={character.gearSetLevels} wornRunes={resonantRunes} />
                  </div>
                );
              })()}
              footer={(slot) => (
                <div className="equip-info">
                  {slot === "mount" ? (() => {
                    const mid = isMountId(character.activeMount) ? character.activeMount : null;
                    // 탈것을 하나도 없으면 얻는 길을 단추로(2026-12-21 QA: "탈것 빈 슬롯에 획득 경로 안내 없음")
                    if (!mid) return MOUNT_IDS.some((m) => (character.mounts[m] ?? 0) > 0)
                      ? <><b>탈것 없음</b><small className="mount-info">가방의 탈것을 끌어다 놓거나 누르면 탑니다. 사냥 골드가 오릅니다.</small></>
                      : <><b>탈것 없음</b><small className="mount-info">목장 상인(뽑기 › 탈것)에서 붉은 보석으로 데려와요. 타면 사냥 골드가 올라요.</small><button type="button" className="equip-smithy-link" onClick={() => openCampMerchant("mount")}>탈것 데려오기 ›</button></>;
                    const lv = Math.max(1, mountLevel(character.mounts, mid)), cost = mountUpgradeCost(lv, mid);
                    return (
                      <div className="gear-set-enhance mount-enhance" data-mount-info={mid}>
                        <span><b><em className={`tier-chip tier-${cosmeticTier(MOUNT_DEFS[mid].gemPrice)}`}>{TIER_LABEL[cosmeticTier(MOUNT_DEFS[mid].gemPrice)]}</em> {MOUNT_DEFS[mid].name} Lv.{lv}</b>
                          <small className="mount-info">사냥 골드 +{(mountGoldBonus(mid, lv) * 100).toFixed(1)}%{MOUNT_DEFS[mid].idleBase > 0 ? ` · 방치 +${(mountIdleBonus(mid, lv) * 100).toFixed(1)}%` : ""}{cost !== null ? ` → 다음 +${(mountGoldBonus(mid, lv + 1) * 100).toFixed(1)}%` : " (최대)"}</small>
                          <small className="mount-move">이동 속도 +{Math.round(MOUNT_DEFS[mid].move * 100)}%</small></span>
                        <button type="button" className="equip-smithy-link mount-smithy-link" onClick={() => openSmithy("enhance")}>강화는 대장간 ›</button>
                        <button type="button" className="mount-unequip" onClick={() => void equipMount(mid)}>내리기</button>
                      </div>
                    );
                  })() : slot === "weapon" ? (
                    <>
                      <b><em className={`tier-chip tier-${weaponEquipTier(wantedLv)}`}>{gearTierLabel(weaponEquipTier(wantedLv))}</em> {weaponLevelName(wantedWeaponKind, wantedLv)} +{wantedLv}</b>
                      <small className="weapon-kind-stat">{lookPending ? <b className="look-pending">다음 몬스터부터 {WEAPON_LABEL[wantedWeaponKind]} · </b> : null}{weaponStatText(wantedWeaponKind).split(" · ").map((t) => <i key={t} className="stat-chip">{t}</i>)}<span className="tech-line"><em>기술</em> {WEAPON_TECH[wantedWeaponKind].name} · {WEAPON_TECH[wantedWeaponKind].desc}</span></small>
                    </>
                  ) : (
                    <>
                      <b>{gearSetSummary(character.equippedGear, wantedWeaponKind, character.gearSetLevels, character.gearTiers)}</b>
                      <small className="gear-set-stat">{gearFullSetText(wantedWeaponKind)}</small>
                      {(() => {
                        // 세트 조건(2026-12-21 QA: "세트 0/5 인데 장착 중") — 장착 무기와 같은 세트 파츠만 센다. 다른 무기 세트를 끼면 빠지는 걸 적는다
                        const off = Object.values(character.equippedGear).filter((id): id is GearItemId => !!id && !isLimitedGear(id) && gearItemKind(id) !== wantedWeaponKind).length;
                        return <small className="gear-set-rule">{josa(WEAPON_LABEL[wantedWeaponKind], "을/를")} 들 때는 {WEAPON_LABEL[wantedWeaponKind]} 세트 파츠만 셉니다{off > 0 ? ` · 지금 낀 ${off}개는 다른 무기 세트라 빠져요` : ""}</small>;
                      })()}
                      {runeEffectsText(runeFx) ? <small className="gear-rune-total">룬 · {runeEffectsText(runeFx)}</small> : null}
                      {character.equippedGear[slot] && !isLimitedGear(character.equippedGear[slot]!) && <button type="button" className="equip-smithy-link" onClick={() => openSmithy("enhance")}>강화 · 룬은 대장간에서 ›</button>}
                    </>
                  )}
                </div>
              )}
              onEquip={(item) => {
                sfxUiTap();
                if (item.slot === "mount") { const mid = item.key.replace(/^mount:/, ""); if (isMountId(mid)) void equipMount(mid); return; }   // 다시 누르면 내린다(equipMount 가 토글)
                if (item.slot === "weapon") { equipWeapon(item.key as WeaponKind); return; }
                if (isGearItemId(item.key)) {
                  const gid = item.key, gslot = gearItemSlot(gid), off = character.equippedGear[gslot] === gid;
                  void updateCharacterProgress(userHash, (c) => {
                    const eq = { ...c.equippedGear };
                    if (c.equippedGear[gslot] === gid) delete eq[gslot]; else eq[gslot] = gid;
                    return { ...c, equippedGear: eq };
                  }).then((next) => { setCharacter(next); flash(`${gearItemName(gid)} ${off ? "해제" : "장착"} · ${gearSetSummary(next.equippedGear, wantedWeaponKind, next.gearSetLevels, next.gearTiers)}`); });
                  return;
                }
                // 견갑은 탈부착 — 낀 것을 다시 누르면 벗는다. 모습은 다음 몬스터부터(lookWanted)
                const id = equippedShoulder === item.key && !character.equippedGear.shoulder ? null : (item.key as ShoulderId);
                setEquippedShoulder(id);
                void updateCharacterProgress(userHash, (c) => { const eq = { ...c.equippedGear }; delete eq.shoulder; return { ...c, equippedShoulder: id, equippedGear: eq }; }).then((next) => { setCharacter(next); flash(id ? `${SHOULDER_DEFINITIONS[id].name} 장착 · 다음 몬스터부터` : "견갑 해제 · 다음 몬스터부터"); });
              }}
              onDenied={(item) => { sfxUiDenied(); const label = item.slot === "weapon" ? "무기" : item.slot === "shoulder" ? "견갑" : item.slot === "mount" ? "탈것" : GEAR_PART_DEF[item.slot].name; flash(`${josa(label, "은/는")} ${label} 칸에 놓으세요`); }}
              onShop={(slot) => openCampMerchant(slot === "mount" ? "mount" : "gear")}
              // 자동 장착 (2026-12-22 시안) — 세트 파츠 부위마다 등급 → 강화 → 지금 무기와 같은 세트 순으로 가장 좋은 것. 저장은 한 번
              onAutoEquip={() => {
                sfxUiTap();
                const score = (c: typeof character, id: GearItemId) => TIER_RANK[gearTierOf(c.gearTiers, id)] * 1000 + (c.gearSetLevels[id] ?? 0) * 2 + (gearItemKind(id) === wantedWeaponKind ? 1 : 0);
                const pick = (c: typeof character) => {
                  const eq = { ...c.equippedGear };
                  for (const id of c.ownedGear) {
                    const s = gearItemSlot(id), cur = eq[s];
                    if (cur !== id && (!cur || score(c, id) > score(c, cur))) eq[s] = id;
                  }
                  return { eq, changed: Object.keys(eq).filter((s) => eq[s as keyof typeof eq] !== c.equippedGear[s as keyof typeof eq]).length };
                };
                if (pick(character).changed === 0) { flash("이미 가장 좋은 장비를 끼고 있습니다"); return; }
                void updateCharacterProgress(userHash, (c) => ({ ...c, equippedGear: pick(c).eq })).then((next) => { setCharacter(next); flash(`자동 장착 · ${gearSetSummary(next.equippedGear, wantedWeaponKind, next.gearSetLevels, next.gearTiers)}`); });
              }}
            />
          );
        })()}
        {tab === "smithy" && (
          <Smithy
            tab={smithyTab}
            onTab={setSmithyTab}
            materials={[
              { key: "gold", name: "골드", amount: formatGold(Math.floor(save.gold)), icon: <RewardIcon kind="gold" size={22} />, gets: "사냥 처치, 퀘스트", uses: "무기 숙련, 부위 숙련, 스킬 강화", go: [{ label: "사냥터", run: () => setTab("sword") }] },
              { key: "silver", name: "은화", amount: formatGold(character.sharedCoins), icon: <RewardIcon kind="silver" size={22} />, gets: `${NAMES.idleClaim}, 초원 수비전, 균열`, uses: "세트 파츠 강화, 룬, 작업장", go: [{ label: "초원 수비전", run: () => openContent("dodge") }, { label: NAMES.rift, run: () => openEvents("rift") }] },
              { key: "materials", name: "강화석", amount: formatGold(character.enhancementMaterials), icon: <RewardIcon kind="materials" size={22} />, gets: "초원 수비전, 균열, 방치", uses: "세트 파츠 강화, 룬, 견갑 숙련, 탈것", go: [{ label: "초원 수비전", run: () => openContent("dodge") }, { label: NAMES.rift, run: () => openEvents("rift") }] },
            ]}
            enhance={smithyEnhanceNode}
            merge={(
              <div className="equip-window smithy-merge-host">
                <GearMergePanel
                  rows={gearBag}
                  tierLabel={gearTierLabel}
                  info={(key) => {
                    const id = key as GearItemId, tier = gearTierOf(character.gearTiers, id), next = nextGearTier(tier), lv = character.gearSetLevels[id] ?? 0;
                    return { name: gearItemName(id), nowText: gearItemEffectText(id, lv, tier), nextText: next ? gearItemEffectText(id, lv, next) : undefined };
                  }}
                  onMerge={(key) => void mergeGearPiece(key && isGearItemId(key) ? key : undefined)}
                  onShop={() => openCampMerchant("gear")}
                />
              </div>
            )}
            mergeReady={gearBag.some((b) => b.mergeable)}
            work={[
              { view: "forge", name: "무기 단계 강화", level: `+${weaponKind === "sword" ? drumLevel : character.expeditionWeaponForge?.[weaponKind] ?? 0}`, icon: <ContentIcon name="forge" />, desc: "은화로 장착 무기의 단계를 올려요. 높은 단계는 실패하면 내려가거나 깨질 수 있어요" },
              { view: "gear", name: "부위 강화", icon: <img src={assetUrl("titans/gear/helmet-2.png")} alt="" />, desc: "투구, 갑옷, 장갑, 신발을 +10까지. 단계마다 숙련 효과가 10% 올라요" },
              { view: "armor", name: "견갑 강화", icon: <img src={shoulderIconUrl(equippedShoulder ?? "scout")} alt="" />, desc: "강화석과 견갑 조각으로 견갑을 올려요. 실패하면 방지권을 써요" },
              { view: "exchange", name: "조합소", icon: <RewardIcon kind="forgeTickets" size={36} />, desc: "실패하고 주운 검 조각으로 방지권과 새 검을 만들어요" },
            ]}
            workLock={ladderOpen("forge", huntBest) ? null : `STAGE ${ladderStep("forge").stage}에 열려요`}
            onWork={openForgeView}
          />
        )}
        {tab === "hub" && (
          // 게르 캠프 로비 (2026-12-18, 사용자 설계 메모 "게르 캠프 로비") — 예전 모험 허브(핵심 한 줄 · 루틴 줄 · 카드 6장)를 캠프 그림 한 장으로(ui/GerCamp).
          //   루틴 줄은 전령 말 상자로, 카드는 깃발 → 정복 지도 → 던전 고르기 → 준비 확인 · 대장간은 대장장이 · 파견은 전령으로 갈라 들어간다
          <GerCamp
            key={campSpot?.seq ?? 0}
            huntLive={topView ? (
              <CampHuntLive
                heroAt={() => topdownRef.current?.heroOnScreen() ?? null}
                title={specialFight ? SPECIAL_TITLE[specialFight.kind] : `STAGE ${save.stage}${boss ? " BOSS" : bossReady ? " · 보스 대기" : ` · ${Math.min(wave, MOBS_PER_STAGE)}/${MOBS_PER_STAGE}`}`}
                area={area.name}
                goldGain={Math.max(0, Math.floor(save.gold - ranchEntry.gold))}
                boss={boss}
                onOpen={() => { setNavPopup(null); setGrowthOpen(false); setTab("sword"); }}
              />
            ) : undefined}
            userHash={userHash}
            areas={campAreas}
            hereName={huntingArea(save.stage).name}
            cards={hubCardList}
            power={formatPower(powerNow)}
            skills={SLOT_ORDER.map((slot) => ({ slot, label: SLOT_LABEL[slot], id: save.skillInventory.equipped[slot] ?? null }))}
            rest={{ done: routine.find((item) => item.id === "claim")?.done ?? true, capHours: idleCapHours(character), claim: idleReport && !idleReportOpen ? formatGold(idleReport.result.gold) : null }}
            onRestClaim={() => setIdleReportOpen(true)}
            meal={{
              active: mealBuffActive(character),
              remainingMs: Math.max(0, character.mealBuffUntil - Date.now()),
              freeClaimed: character.mealFreeClaimDate === new Date().toLocaleDateString("sv-SE"),
              adAvailability: rewardedAvailability(character, "mealBuff", new Date().toLocaleDateString("sv-SE")),
            }}
            onMealFree={claimMealFree}
            onMealAd={extendMealWithAd}
            dots={{ banner: hubCardList.some((card) => card.dot), herald: routine.some((item) => item.id === "mission" && !item.done) || QUESTS.some((_, i) => questBlock(save.quests, i, save.gold, goldDeflator(save.stage)) === null) }}
            herd={character.herd}
            pets={character.pets}
            petStages={character.petStages}
            activePet={character.activePet}
            activeMount={character.activeMount}
            mounts={character.mounts}
            day={dateKey()}
            onHerdRun={(mode) => { setHerdMode(mode); setHerdOpen(true); }}
            onHerdSave={(fn) => herdCommit(fn)}
            onRanchReward={(r) => {
              if (r.gold > 0) setSave((prev) => ({ ...prev, gold: prev.gold + r.gold }));
            }}
            onForge={() => openSmithy("enhance")}
            initialSpot={campSpot?.spot}
            initialStep={campSpot?.step}
            initialPick={campSpot?.pick}
            onNextArea={goNadam}
            lastClearedStage={Math.max(1, farmStage(reachedStage(character.titanBestStage, save.bestStage)))}
            onWork={() => toggleGrowth("quest")}
            onChoreBonus={() => {
              // 목장 손일(털 깎기 · 풀 베기)을 마치면 일하기 10분 보너스가 차 있을 때 같이 받는다 (2026-12-31 목장 일감 = 일하기)
              const r = claimQuestBonus(saveRef.current.quests, Date.now(), goldDeflator(saveRef.current.stage));
              if (!r) return 0;
              setSave((prev) => { const rr = claimQuestBonus(prev.quests, Date.now(), goldDeflator(prev.stage)); return rr ? { ...prev, gold: prev.gold + rr.gold, quests: { ...rr.state, prog: questProgRef.current.length ? questProgRef.current.slice() : rr.state.prog } } : prev; });
              return r.gold;
            }}
            onShop={() => { if (!ladderOpen("events", huntBest)) { flash(ladderLockLine("events"), 3000); return; } setTab("premium"); }}
            onSkills={() => toggleGrowth("skills")}
            onGo={(card) => { if (!card) { setTab("sword"); return; } if (card.go.kind === "content") launchContent(card.go.content); else if (card.go.kind === "events") openEvents(card.go.tab); else setTab(card.go.tab); }}
            onLocked={(hint) => flash(hint, 2600)}
            onSpecialMerchant={() => openCampMerchant("merchant")}
            heraldNode={(
              <>
                {/* 일일 퀘스트 · 시즌 패스도 모험 카드처럼 그림 위에 이름 띠(2026-12-18, 사용자: "부족한 부분 나노바나나3로 icon이나 페이지 어색한거 수정") — 작은 아이콘 하나가 빈 칸에 떠 있었다. 팩에 그림이 없으면 예전 아이콘 */}
                {/* 루틴 줄 — 예전 '모험' 팝업의 항목(정산 제외)과 시즌. 같은 클래스라 캡처·검사 스크립트가 그대로 찾는다 */}
                <div className="nav-popup-grid adventure-grid hub-routine">
                  {/* 균열 · 강화 · 파견은 아래 카드와 같은 내용이라 뺐다 (2026-11-03, 사용자: "중복된 내용이 있다면 단순화 혹은 제거") */}
                  {routine.filter((item) => item.id === "mission").map((item) => (
                    <button key={item.id} type="button" className={`${item.done ? "done" : ""}${ladderOpen("events", huntBest) ? "" : " tab-locked"}${routineArt("quest") ? " has-art" : ""}`} style={routineArt("quest")} onClick={() => { if (!ladderOpen("events", huntBest)) { flash(ladderLockLine("events"), 3000); return; } runRoutine(item); }}>
                      {item.id === "forge" ? <ContentIcon name="forge" /> : <img className="nav-icon-svg" src={assetUrl(item.id === "rift" ? "ui/idle/rift.png" : item.id === "expedition" ? "ui/idle/expedition.png" // 일일 퀘스트 = 팩의 초원 두루마리(2026-12-14) — 팩에 없으면 예전 개척 깃발
                        : skinHasFile("ui/idle/hub-quest.png") ? "ui/idle/hub-quest.png" : "ui/idle/pioneer-flag.png")} alt="" aria-hidden="true" />}
                      <span><b>{item.label}</b><small>{item.detail}</small><small className="nav-help">{ROUTINE_HELP[item.id]}</small></span>
                    </button>
                  ))}
                  <button type="button" className={`season-nav${ladderOpen("events", huntBest) ? "" : " tab-locked"}${routineArt("season") ? " has-art" : ""}`} style={routineArt("season")} onClick={() => openEvents("season")}><img className="nav-icon-svg" src={assetUrl(skinHasFile("ui/idle/hub-season.png") ? "ui/idle/hub-season.png" : "ui/idle/star.png")} alt="" aria-hidden="true" /><span><b>시즌 패스 {seasonIndex(nowTick) + 1}</b><small>티어 {seasonTier(character.seasonPass.xp)} · {seasonDaysLeft(nowTick)}일 남음</small></span></button>
                </div>
              </>
            )}
          />
        )}
        {tab === "expedition" && (() => {
          // 파견 전용 화면 (2026-10-26 사용자: "파견 콘텐츠 수정") — 예전엔 허브 카드가 동료 도감으로만 보내고 보내기 단추는 접힌 동료 카드 안에 숨어 있었다.
          // 위: 자리 2칸(남은 시간 · 진행 막대 · 들고 올 것) · 가운데: 귀환 수령 · 아래: 보낼 수 있는 벤치 동료와 시간별 보상
          const leftText = (ms: number) => { const min = Math.ceil(ms / 60000); return min >= 60 ? `${Math.floor(min / 60)}시간 ${min % 60}분` : `${min}분`; };
          const rarityRank = { LR: 0, UR: 1, SSR: 2, SR: 3, R: 4, N: 5 } as const;
          const bench = HEROES.filter((h) => save.heroes[h.id] > 0 && !character.partyIds.includes(h.id) && !character.expeditions.some((e) => e.allyId === h.id))
            .sort((a, b) => rarityRank[ALLY_RARITY[a.id]] - rarityRank[ALLY_RARITY[b.id]]);
          const full = character.expeditions.length >= EXPEDITION_MAX;
          return (
            <section className="expedition-panel" aria-label="파견" data-slots={character.expeditions.length} data-done={expeditionsDone}>
              {/* 무엇을 하는 곳인지 한 줄 (2026-12-07, 사용자: "파견 UI 어색") — 예전엔 빈 자리 두 칸과 '0명'만 있어 왜 보내는지 알 수 없었다 */}
              <header className="expedition-head">
                <img src={assetUrl("ui/idle/expedition.png")} alt="" aria-hidden="true" />
                <span><b>파견</b><small>쉬는 동료를 보내면 {EXPEDITION_HOURS.join(" · ")}시간 뒤 조각과 강화석을 가져옵니다. 자리 {character.expeditions.length}/{EXPEDITION_MAX}</small></span>
              </header>
              <div className="expedition-slots">
                {Array.from({ length: EXPEDITION_MAX }, (_, i) => {
                  const e = character.expeditions[i];
                  if (!e) return <div key={`empty-${i}`} className="expedition-slot empty"><b>빈 자리</b><small>아래에서 동료와 시간을 고르세요</small></div>;
                  const h = HEROES.find((x) => x.id === e.allyId)!;
                  const left = Math.min(e.hours * 3600000, Math.max(0, e.endsAt - Date.now()));   // nowTick 은 최대 1초 늦어 갓 보낸 파견이 "8시간 1분" 으로 보였다
                  const done = left <= 0;
                  const r = expeditionReward(e.allyId, effectiveStars(character.allyStars[e.allyId], save.heroes[e.allyId]), e.hours);
                  return (
                    <div key={e.allyId} className={`expedition-slot ${done ? "done" : ""}`}>
                      <AllyArt id={e.allyId} skin={character.equippedAllySkins[e.allyId]} />
                      <span>
                        <b>{h.name} · {e.hours}시간</b>
                        <small className="expedition-left">{done ? "귀환 완료" : `${leftText(left)} 남음`}</small>
                        <i className="expedition-bar"><i style={{ width: `${Math.round((1 - left / (e.hours * 3600000)) * 100)}%` }} /></i>
                        <small>조각 +{r.shards} · 강화석 +{r.materials}{r.gems > 0 ? ` · 보석 +${r.gems}` : ""}</small>
                      </span>
                    </div>
                  );
                })}
              </div>
              {expeditionsDone > 0 && (
                <button type="button" className="expedition-claim" onClick={() => void claimExpeditions()}>
                  <img src={assetUrl("ui/idle/expedition.png")} alt="" aria-hidden="true" />
                  파견 {expeditionsDone}건 귀환: 보상 받기
                </button>
              )}
              <h3 className="expedition-bench-title">보낼 수 있는 동료 {bench.length}명{full ? " · 자리가 다 찼어요" : ""}</h3>
              {bench.length === 0 ? (
                <div className="expedition-empty">
                  <p>보낼 동료가 없습니다. 출전 대열에서 한 명을 빼거나 새 동료를 소환하세요.</p>
                  <button type="button" className="expedition-go-allies" onClick={() => setTab("heroes")}>동료 보러 가기</button>
                </div>
              ) : (
                <div className="expedition-bench">
                  {bench.map((h) => {
                    const stars = effectiveStars(character.allyStars[h.id], save.heroes[h.id]);
                    return (
                      <article key={h.id} className="expedition-ally" data-ally={h.id}>
                        <AllyArt id={h.id} skin={character.equippedAllySkins[h.id]} />
                        <span className="expedition-ally-name"><b>{h.name}</b><small className={`rar-${ALLY_RARITY[h.id].toLowerCase()}`}>{ALLY_RARITY[h.id]} ★{stars}</small></span>
                        <span className="expedition-hours">
                          {EXPEDITION_HOURS.map((hours) => {
                            const r = expeditionReward(h.id, stars, hours);
                            return (
                              <button key={hours} type="button" disabled={full} onClick={() => void sendExpedition(h.id, hours)}>
                                <b>{hours}시간</b>
                                <small>조각 {r.shards} · 석 {r.materials}{r.gems > 0 ? ` · 보석 ${r.gems}` : ""}</small>
                              </button>
                            );
                          })}
                        </span>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })()}
        {tab === "character" && (() => {
          const cur = (CHARACTER_LABEL as Record<string, string>)[character.activeCharacter] ? character.activeCharacter as CharacterSkinId : "default";
          return (
            <article className="titans-card character-panel">
              <div className="character-stage">
                <i className="character-stage-hero" style={{ backgroundImage: `url(${cardSheetFor(cur, weaponKind)})`, backgroundSize: `${heroFrames("idle") * 100}% 100%`, animationTimingFunction: `steps(${heroFrames("idle")})`, ["--stage-end" as string]: `${(heroFrames("idle") / Math.max(1, heroFrames("idle") - 1)) * 100}%` }} aria-hidden="true" />
                <div className="character-stage-info"><small>장착 중</small><b>{CHARACTER_LABEL[cur]}</b>
                  {/* 캐릭터 레벨 · 전투력(2026-12-21, titans/characterLevel) — 장착하고 사냥한 만큼 오른다 */}
                  {(() => { const lv = charLevelOf(character, cur); return (
                    <div className="character-stage-lv" data-char-lv={lv.level}>
                      <em>Lv.{lv.level}</em>
                      <span className="character-xp" aria-hidden="true"><i style={{ width: `${Math.round((lv.max ? 1 : lv.into / lv.need) * 100)}%` }} /></span>
                      <small>{lv.max ? "최고 레벨" : `${lv.into} / ${lv.need}`}</small>
                    </div>
                  ); })()}
                  <div className="character-stage-power"><i aria-hidden="true">⚔</i> 전투력 <b>{formatPower(powerNow)}</b><small>레벨 공격 +{Math.round((charAtkMul(character, cur) - 1) * 100)}%</small></div>
                  {/* 체력 · 방어(2026-12-31, titans/combatBody) — 캐릭터마다 다르고 레벨 · 무기 등급으로 오른다 */}
                  {(() => { const cw = characterWeapon(cur) ?? weaponKind; return <span className="character-stage-body" data-char-body={cur}>{weaponRangeText(cw)} · {bodyText(heroBody(cur, charLevelOf(character, cur).level, cw, weaponGrade(weaponHuntLevel(cw, drumLevel, character.expeditionWeaponForge ?? {}))))}</span>; })()}
                  <span>패시브 · {characterPerk(cur)}</span><span className="character-stage-unique"><em>고유 스킬</em> {characterUnique(cur).name}: {characterUnique(cur).effect}</span></div>
              </div>
              <CharacterPicker progress={character} userHash={userHash} onChange={(next) => { setCharacter(next); setRedGems(next.redGems); }} onMessage={(msg) => flash(msg, 2200)} onOpenShop={() => openCampMerchant("package")}
                powerOf={(skin) => unifiedPower({ ...character, activeCharacter: skin, equippedWeaponKind: characterWeapon(skin) ?? character.equippedWeaponKind }, save.heroes, save.equipmentTraining.weaponMastery)} fold />
              {/* 뽑기는 상점 뽑기 탭 한 곳(2026-12-28 UI 리팩토링 4) — 캐릭터 창 아래 뽑기 칸 대신 가는 단추 하나 */}
              <button type="button" className="character-gacha-go" onClick={() => openCampMerchant("chardraw")}>목장 상인에게서 뽑기 ›</button>
            </article>
          );
        })()}
        {/* 펫 · 탈것 통합 시트 (2026-12-21, 사용자: "펫에 탈것도 같이 넣는게 좋을것같에") —
            상단 세그먼트([펫 | 탈것]) + 통합 초원 마구간 쇼케이스(현재 탑승 탈것 + 동행 펫) + 개별 관리 그리드 */}
        {tab === "pet" && (() => {
          const ownedPets = PET_IDS.filter((p) => (character.pets[p] ?? 0) > 0);
          const pid = ownedPets.includes(character.activePet as PetId) ? (character.activePet as PetId) : null;
          const plv = pid ? character.pets[pid] ?? 0 : 0;
          const pst = pid ? petStageOf(character.petStages, pid) : 0;
          const pcost = pid ? petFeedCost(plv, pst) : null;
          const part = pid ? petFieldArt(pid, plv, pst) : null;
          const pevo = pid ? petEvolveCheck(character, pid, ladderBest()) : null;

          const ownedMounts = MOUNT_IDS.filter((m) => mountLevel(character.mounts, m) > 0);
          const activeMid: MountId | null = isMountId(character.activeMount) && mountLevel(character.mounts, character.activeMount) > 0 ? character.activeMount : null;
          const viewMid: MountId = isMountId(pickedMount) ? pickedMount : (activeMid ?? ownedMounts[0] ?? "horse");
          const viewDef = MOUNT_DEFS[viewMid];
          const viewLv = mountLevel(character.mounts, viewMid);
          const viewCost = mountUpgradeCost(viewLv, viewMid, character.mountStones);
          const viewOn = activeMid === viewMid;

          const activeGoldPct = activeMid ? (mountGoldBonus(activeMid, mountLevel(character.mounts, activeMid)) * 100).toFixed(1) : "0.0";
          const activeIdlePct = activeMid ? (mountIdleBonus(activeMid, mountLevel(character.mounts, activeMid)) * 100).toFixed(1) : "0.0";

          return (
            <article className="titans-card pet-panel pet-mount-unified" data-pet={pid ?? ""} data-sub={petSub}>
              {/* 상단 세그먼트 탭: 펫 | 탈것 */}
              <div className="pet-sub-tabs" role="tablist" aria-label="펫 · 탈것 구분">
                <button type="button" role="tab" aria-selected={petSub === "pet"} className={petSub === "pet" ? "on" : ""} onClick={() => setPetSub("pet")}>
                  펫 <em>{ownedPets.length}/{PET_IDS.length}</em>
                </button>
                <button type="button" role="tab" aria-selected={petSub === "mount"} className={petSub === "mount" ? "on" : ""} onClick={() => { setPetSub("mount"); if (activeMid) setPickedMount(activeMid); }}>
                  탈것 <em>{ownedMounts.length}/{MOUNT_IDS.length}</em>
                </button>
              </div>

              {/* 통합 초원 마구간 쇼케이스 (현재 탑승 탈것 + 동행 펫 + 합산 효과) */}
              <section className="pet-stable-stage" aria-label="출전 펫 및 탈것 현황">
                <div className="pet-stable-pair">
                  <div className="pet-stable-slot" onClick={() => setPetSub("mount")}>
                    <span className="pet-stable-figure is-mount" aria-hidden="true">
                      {activeMid ? <i style={mountAnimStyle(MOUNT_DEFS[activeMid].art, "walk")} /> : <b className="pet-stable-empty">미탑승</b>}
                    </span>
                    <small>{activeMid ? `${MOUNT_DEFS[activeMid].name} Lv.${mountLevel(character.mounts, activeMid)}` : "탈것 없음"}</small>
                  </div>
                  <span className="pet-stable-plus" aria-hidden="true">+</span>
                  <div className="pet-stable-slot" onClick={() => setPetSub("pet")}>
                    <span className="pet-stable-figure is-pet" aria-hidden="true">
                      {part ? <PetFieldPortrait art={part} /> : <b className="pet-stable-empty">미동행</b>}
                    </span>
                    <small>{pid ? `${petName(pid, pst)}${pst > 0 ? ` (${PET_STAGE_LABEL[pst]})` : ""} Lv.${plv}` : "펫 없음"}</small>
                  </div>
                </div>
                <div className="pet-stable-summary">
                  <span>탈것 골드 <b>+{activeGoldPct}%</b></span>
                  <span>방치 <b>+{activeIdlePct}%</b></span>
                  <span>펫 공격 <b>{pid ? `×${petAttackMul(plv).toFixed(2)}` : "-"}</b></span>
                </div>
              </section>

              {petSub === "pet" ? (
                <>
                  <section className={`pet-panel-main${pid ? "" : " is-empty"}`} aria-label="동행 펫">
                    <span className="pet-panel-art">{part ? <PetFieldPortrait art={part} /> : null}</span>
                    <div className="pet-panel-info">
                      {/* 충성도(2026-12-30 라이브 점검 17번) — 목동 런 길들이기 · 편성에서 오른다(herd.loyalty) */}
                      <small>{pid ? `동행 펫 / 충성도 ${loyaltyOf(character.herd, pid)}` : "동행 펫"}</small>
                      <b>{pid ? `${petName(pid, pst)} Lv.${plv}/${petLevelCap(pst)}` : "없음"}{pid ? <em className="pet-stage-chip" data-stage={pst}>{PET_STAGE_LABEL[pst]}</em> : null}</b>
                      <span>{pid ? `같이 사냥: ${PET_ATTACK_SEC}초마다 주인공 한 방 ×${petAttackMul(plv).toFixed(2)} · ${PET_DEFS[pid].desc} ${petEffectLabel(pid, plv, pst)}` : ownedPets.length ? "아래에서 같이 사냥할 펫을 고르세요" : "몬스터 1,000마리 처치로 부화 · 상점에서도 데려와요"}</span>
                    </div>
                    {pid && (pcost !== null
                      ? <button type="button" className="pet-panel-feed" disabled={character.enhancementMaterials < pcost} onClick={() => void feedPetHere(pid)}>간식<small className="btn-cost">강화석 {pcost}</small></button>
                      : pevo?.next
                        ? <button type="button" className={`pet-panel-feed pet-panel-evolve${pevo.ok ? "" : " is-locked"}`} aria-disabled={!pevo.ok} title={pevo.ok ? `${PET_STAGE_LABEL[pst + 1]}(으)로 진화` : pevo.reason} onClick={() => pevo.ok ? void evolvePetHere(pid) : flash(pevo.reason, 2200)}>진화<small className="btn-cost">{pevo.ok || character.enhancementMaterials < pevo.next.stones ? `강화석 ${pevo.next.stones}` : `${pevo.next.stage}층부터`}</small></button>
                        : <button type="button" className="pet-panel-feed" disabled>MAX</button>)}
                  </section>
                  <div className="pet-panel-grid" role="group" aria-label="펫 고르기">
                    {(() => { const fold = foldRoster(PET_IDS_BY_TIER, (p) => (character.pets[p] ?? 0) > 0, !!rosterAll.pet); return [...fold.shown.map((p) => {
                      const lvNow = character.pets[p] ?? 0, has = lvNow > 0, shop = isShopPet(p);
                      const kills = shop ? 0 : Math.min(PET_HATCH_KILLS, character.monsterKills[p as TitanMonsterKind] ?? 0);
                      return (
                        <button key={p} type="button" className={`${p === pid ? "on" : ""}${has ? "" : " locked"}`} data-tier={PET_TIER[p]} aria-pressed={p === pid}
                          title={has ? (p === pid ? `${PET_DEFS[p].name} 내려두기` : `${PET_DEFS[p].name}와 같이 사냥`) : shop ? "상점에서 데려오기" : `몬스터 ${PET_HATCH_KILLS.toLocaleString()}마리 처치로 부화`}
                          onClick={() => { if (has) { void equipPetShop(p); return; } if (shop) { openCampMerchant("pet"); return; } flash(`${PET_DEFS[p].name}: 처치 ${kills.toLocaleString()} / ${PET_HATCH_KILLS.toLocaleString()} 이면 부화`, 2200); }}>
                          <em className="tier-chip pet-tier-chip" data-tier={PET_TIER[p]}>{PET_TIER[p]}</em>
                          {p === pid && <i className="pet-card-check" aria-hidden="true">✓</i>}
                          <PetFieldPortrait art={petArt(p, petStageOf(character.petStages, p))} />
                          <small>{petName(p, petStageOf(character.petStages, p))}</small>
                          <em>{has ? `Lv.${lvNow}` : shop ? "상점" : `부화 ${Math.floor((kills / PET_HATCH_KILLS) * 100)}%`}</em>
                        </button>
                      );
                    }), fold.more > 0 && <button key="more" type="button" className="roster-more" onClick={() => setRosterAll((v) => ({ ...v, pet: true }))} aria-label={`못 가진 펫 ${fold.more}종 더 보기`}><b>+{fold.more}종</b><small>더 보기</small></button>]; })()}
                  </div>
                </>
              ) : (
                <>
                  {/* 선택된 탈것 상세 · 탑승 · 강화 · 구매 */}
                  <section className="pet-panel-main mount-panel-main" data-tier={MOUNT_TIER[viewMid]} aria-label="선택한 탈것">
                    <span className="pet-panel-art mount-panel-art"><i style={mountAnimStyle(viewDef.art, "walk")} /></span>
                    <div className="pet-panel-info">
                      <small><em className="tier-chip" data-tier={MOUNT_TIER[viewMid]}>{MOUNT_TIER[viewMid]}</em> {MOUNT_TRAITS[viewMid].join(" · ")}</small>
                      <b>{viewDef.name}{viewLv > 0 ? ` Lv.${viewLv}/${MOUNT_MAX_LEVEL}` : ""}</b>
                      <span><b>{MOUNT_SKILLS[viewMid].name}</b> {MOUNT_SKILLS[viewMid].desc} · 사냥 골드 +{(mountGoldBonus(viewMid, Math.max(1, viewLv)) * 100).toFixed(1)}%{viewDef.idleBase > 0 ? ` · 방치 +${(mountIdleBonus(viewMid, Math.max(1, viewLv)) * 100).toFixed(1)}%` : ""}</span>
                      <small className="mount-move">이동 속도 +{Math.round(viewDef.move * 100)}%</small>
                    </div>
                    <div className="mount-panel-actions">
                      {viewLv > 0 ? (
                        <>
                          <button type="button" className={`mount-panel-equip ${viewOn ? "on" : ""}`} onClick={() => void equipMount(viewMid)}>{viewOn ? "내리기" : "타기"}</button>
                          {viewCost !== null
                            ? <button type="button" className="pet-panel-feed" disabled={character.enhancementMaterials < viewCost} onClick={() => void upgradeMount(viewMid)}>강화<small className="btn-cost">강화석 {viewCost}</small></button>
                            : <button type="button" className="pet-panel-feed" disabled>MAX</button>}
                        </>
                      ) : (
                        <button type="button" className="pet-panel-feed mount-panel-buy" disabled={redGems < viewDef.gemPrice} onClick={() => void buyMount(viewMid)}>데려오기<small className="btn-cost"><GemMark />{viewDef.gemPrice}</small></button>
                      )}
                    </div>
                  </section>
                  {/* 4열 탈것 전체 로스터 그리드 */}
                  <div className="mount-panel-grid" role="group" aria-label="탈것 고르기">
                    {(() => { const fold = foldRoster(MOUNT_IDS, (mid) => mountLevel(character.mounts, mid) > 0 || mid === viewMid, !!rosterAll.mount); return [...fold.shown.map((mid) => {
                      const def = MOUNT_DEFS[mid];
                      const mlv = mountLevel(character.mounts, mid);
                      const has = mlv > 0;
                      const riding = activeMid === mid;
                      const selected = viewMid === mid;
                      return (
                        <button key={mid} type="button" data-mount={mid} data-tier={MOUNT_TIER[mid]} className={`${selected ? "selected" : ""} ${riding ? "on" : ""} ${has ? "" : "locked"}`} aria-pressed={selected}
                          onClick={() => {
                            if (selected && has) { void equipMount(mid); return; }
                            setPickedMount(mid);
                          }}>
                          <em className="tier-chip mount-tier-chip" data-tier={MOUNT_TIER[mid]}>{MOUNT_TIER[mid]}</em>
                          {riding && <i className="pet-card-check" aria-hidden="true">✓</i>}
                          <span className="mount-grid-thumb" aria-hidden="true"><img src={assetUrl(`titans/mounts/${mid}.webp`)} alt="" loading="lazy" /></span>
                          <small>{def.name}</small>
                          <em>{has ? `Lv.${mlv}` : `◆${def.gemPrice}`}</em>
                        </button>
                      );
                    }), fold.more > 0 && <button key="more" type="button" className="roster-more" onClick={() => setRosterAll((v) => ({ ...v, mount: true }))} aria-label={`못 가진 탈것 ${fold.more}종 더 보기`}><b>+{fold.more}종</b><small>더 보기</small></button>]; })()}
                  </div>
                </>
              )}
            </article>
          );
        })()}
        {tab === "heroes" && (
          <article className="titans-card party-panel">
            {/* 출전 무대 (2026-11-18) — 오두막 무대 위 그루터기 받침대에 편성 동료가 선다. 누르면 그 동료 카드를 연다 */}
            <div className="party-stage" style={{ backgroundImage: `url(${assetUrl("ui/stage/lodge.webp")})` }}>
              {Array.from({ length: partySlots }, (_, i) => {
                const id = character.partyIds[i] as TitanHeroId | undefined;
                return (
                  <button key={i} type="button" className={`party-stage-slot ${id ? `rarity-${ALLY_RARITY[id].toLowerCase()}` : "empty"}`} aria-label={id ? `${HEROES.find((x) => x.id === id)?.name ?? id} 보기` : "빈 자리"} disabled={!id}
                    onClick={() => {
                      if (!id) return;
                      const roster = rosterHeroes.filter((x) => allyFilter === "all" || ALLY_ROLE[x.id] === allyFilter);
                      let idx = roster.findIndex((x) => x.id === id);
                      if (idx < 0) { setAllyFilter("all"); idx = rosterHeroes.findIndex((x) => x.id === id); }
                      if (idx >= 0) setAllyPage(Math.floor(idx / ALLY_PAGE_SIZE));
                      setOpenCard(`ally:${id}`);
                    }}>
                    <img className="party-stage-pedestal" src={assetUrl("ui/stage/pedestal.webp")} alt="" aria-hidden="true" />
                    {id ? <AllyArt id={id} skin={character.equippedAllySkins[id]} stars={effectiveStars(character.allyStars[id], save.heroes[id] ?? 0)} /> : <span className="party-stage-empty">+</span>}
                  </button>
                );
              })}
            </div>
            <div className="party-panel-head">
              <strong>
                편성 {character.partyIds.length}/{partySlots}
              </strong>
              <small>
                {partySlots < 6
                  ? `천탑 ${character.towerBestFloor < 50 ? 50 : 100}층 등반 시 슬롯 +1`
                  : "슬롯 최대"}
              </small>
            </div>
            <div className="party-synergies">
              {synergy.list.map((s) => (
                <span key={s.id} className={`synergy-chip ${s.active ? "on" : ""}`} title={s.desc}>
                  {s.name}
                </span>
              ))}
              {/* 역할 실효과 — 탱커 도발(보스 시간) · 힐러 축복(스킬 쿨) */}
              {(() => {
                const role = partyRoleEffects(character.partyIds);
                return (
                  <>
                    <span className={`synergy-chip role-chip ${role.tanks > 0 ? "on" : ""}`} title="탱커 1명당 보스 제한시간 +5초 (최대 2명)">도발 +{role.bossTimeBonus}초</span>
                    <span className={`synergy-chip role-chip ${role.healers > 0 ? "on" : ""}`} title="힐러 1명당 스킬 쿨타임 −10% (최대 2명)">축복 쿨 −{Math.round((1 - role.cooldownMult) * 100)}%</span>
                  </>
                );
              })()}
              {/* 동료 특성 실효과 (2026-10-08) · 약점 상성 — 편성이 보스에서 시험받는다 */}
              {allyFeatureEffects(character.partyIds).active.map((id) => (
                <span key={id} className="synergy-chip feature-chip on" title={ALLY_FEATURES[id].desc}>{ALLY_FEATURES[id].label}</span>
              ))}
              <span className="synergy-chip weak-chip on" title="보스 약점과 같은 속성의 동료는 피해 ×1.6입니다. 불, 바람, 땅을 고루 두세요.">
                약점 상성 불 {partyWeakMatches(character.partyIds, "fire")} · 바람 {partyWeakMatches(character.partyIds, "wind")} · 땅 {partyWeakMatches(character.partyIds, "earth")}
              </span>
            </div>
            <div className="party-tools">
              <div className="role-filter" role="group" aria-label="역할 필터">
                {(["all", "melee", "ranged", "tank", "healer"] as const).map((role) => (
                  <button key={role} type="button" className={allyFilter === role ? "on" : ""} onClick={() => setAllyFilter(role)}>
                    {role === "all" ? "전체" : ROLE_LABEL[role]}
                  </button>
                ))}
              </div>
              <button type="button" className="recommend-party" onClick={() => void recommendParty()}>
                추천 편성
              </button>
            </div>
            {expeditionsDone > 0 && (
              <button type="button" className="expedition-claim" onClick={() => void claimExpeditions()}>
                <img src={assetUrl("ui/idle/expedition.png")} alt="" aria-hidden="true" />
                파견 {expeditionsDone}건 귀환: 보상 받기
              </button>
            )}
            {expeditionsDone === 0 && character.expeditions.length > 0 && (
              <p className="expedition-progress">
                <img src={assetUrl("ui/idle/expedition.png")} alt="" aria-hidden="true" />
                파견 {character.expeditions.length}팀 진행 중
              </p>
            )}
          </article>
        )}
        {tab === "heroes" && <div className="ally-roster-grid" aria-label={`보유 동료 ${rosterHeroes.length}명`} data-roster-count={rosterHeroes.filter((h) => allyFilter === "all" || ALLY_ROLE[h.id] === allyFilter).length}>
          {/* 머리줄(도감 N명 · 등급별 확률 칩)을 걷었다(2026-11-03) — 칩이 단추처럼 보이는데 눌러도 아무 일이 없었다. 등급 확률은 동료 뽑기 칸 · 확률 공시에 그대로 */}
          {/* 13장 세로 스크롤 → 6장씩 쪽 (2026-10-08 사용자: "동료 쪽 스크롤 남아 있는 거 리팩토링") */}
          {(() => { const roster = rosterHeroes.filter((h) => allyFilter === "all" || ALLY_ROLE[h.id] === allyFilter); const pages = Math.max(1, Math.ceil(roster.length / ALLY_PAGE_SIZE)); const pg = Math.min(allyPage, pages - 1); return pages > 1 ? (
            <nav className="ally-pages ally-pager" aria-label="동료 쪽">
              <button type="button" className="ally-page-prev" disabled={pg === 0} aria-label="이전 쪽" onClick={() => setAllyPage(pg - 1)}>‹</button>
              <span>{pg * ALLY_PAGE_SIZE + 1}–{Math.min(roster.length, (pg + 1) * ALLY_PAGE_SIZE)} <small>/ {roster.length}명</small></span>
              <button type="button" className="ally-page-next" disabled={pg >= pages - 1} aria-label="다음 쪽" onClick={() => setAllyPage(pg + 1)}>›</button>
            </nav>
          ) : null; })()}
          {rosterHeroes.filter((h) => allyFilter === "all" || ALLY_ROLE[h.id] === allyFilter).slice(Math.min(allyPage, Math.max(0, Math.ceil(rosterHeroes.filter((h) => allyFilter === "all" || ALLY_ROLE[h.id] === allyFilter).length / ALLY_PAGE_SIZE) - 1)) * ALLY_PAGE_SIZE, Math.min(allyPage, Math.max(0, Math.ceil(rosterHeroes.filter((h) => allyFilter === "all" || ALLY_ROLE[h.id] === allyFilter).length / ALLY_PAGE_SIZE) - 1)) * ALLY_PAGE_SIZE + ALLY_PAGE_SIZE).map((h) => {
            const lv = save.heroes[h.id];
            const gemCost = SHOP_ALLY_GEM_COST[h.id];
            const shopOnly = gemCost !== undefined;
            // 출전 허가(첫 10연 전설)로 가진 동료는 잠금으로 보이지 않는다 — DPS · 체험 배율을 보여 준다 (2026-10-23)
            // 2026-10-28 스테이지 해금 없음 — 잠금은 상점 전용 미보유만. 아직 없는 동료는 등급 · 이 동료의 뽑기 확률을 보인다
            const locked = shopOnly && lv === 0;
            const drawRate = gacha.entries.find((e) => e.id === h.id)?.rate ?? 0;
            const cost = heroUpgradeCost(h, lv);
            const rarity = ALLY_RARITY[h.id];
            const stars = effectiveStars(character.allyStars[h.id], lv);
            const shards = character.allyShards[h.id];
            const nextCost = shardCostToNext(h.id, Math.max(1, stars));
            const cap = STAR_CAP[rarity];
            const mult = starMultiplier(Math.max(1, stars));
            const inParty = character.partyIds.includes(h.id);
            const expedition = character.expeditions.find((e) => e.allyId === h.id);
            const expeditionLeft = expedition ? Math.max(0, expedition.endsAt - Date.now()) : 0;
            const skinEntry = Object.entries(ALLY_SKINS).find(
              ([skinId, def]) => def.ally === h.id && character.ownedAllySkins.includes(skinId),
            );
            return (
              <article key={h.id} data-ally={h.id} className={`titans-card ally-card rarity-${rarity.toLowerCase()} ${inParty ? "in-party" : ""} ${expedition ? "on-expedition" : ""} ${lv === 0 ? "not-owned" : ""} ${openCard === `ally:${h.id}` ? "is-open" : ""}`} onClick={toggleCard(`ally:${h.id}`)}>
                {/* 2026-12-10 접힌 카드 = 초상 칸(AllyIcon, 팩이 대 주면) · 펼친 카드 = 큰 무대라 전신 */}
                {openCard === `ally:${h.id}` ? <AllyArt id={h.id} skin={character.equippedAllySkins[h.id]} /> : <AllyIcon id={h.id} skin={character.equippedAllySkins[h.id]} />}
                <TierStars tier={rarity} />
                {/* 카드 격자 배지 (2026-11-18 /goal "이런 느낌의 ui") — 판 위 왼쪽 위 Lv · 오른쪽 위 속성 · 없는 동료는 잠금. 글자는 card-grid.css 가 놓는다 */}
                <span className="ally-card-badges" aria-hidden="true">
                  {lv > 0 && <b className="ally-lv-badge">Lv.{lv}</b>}
                  <i className={`ally-el-badge el-${ALLY_ELEMENT[h.id]}`}><ElementGlyph el={ALLY_ELEMENT[h.id]} /></i>
                  {lv === 0 && <i className="ally-lock-badge"><LockIcon /></i>}
                </span>
                <div>
                  <strong>
                    <em className="rarity-tag">{TIER_LABEL[rarity]}</em>
                    <em className="role-tag">{ROLE_LABEL[ALLY_ROLE[h.id]]}</em>
                    <em className={`role-tag element-${ALLY_ELEMENT[h.id]}`}>{ELEMENT_LABEL[ALLY_ELEMENT[h.id]]}</em>
                    <span className="ally-name">{h.name}</span>{lv > 0 && <span className="ally-lv-inline"> · Lv.{lv}</span>}
                  </strong>
                  {lv > 0 && !canFieldAlly(h.id, h.unlockStage, fieldCeiling, character.claimedRewards) && <small className="ceiling-tag" title="나담 활쏘기로 지역을 열면 출전합니다">STAGE {h.unlockStage} 개척 후 출전</small>}
                  {lv > 0 && (
                    <span className="ally-stars" aria-label={`성급 ${stars}/${cap}`}>
                      {Array.from({ length: cap }, (_, i) => (
                        <i key={i} className={i < stars ? "on" : ""}>★</i>
                      ))}
                      {mult > 1 && <b>×{mult}</b>}
                    </span>
                  )}
                  <p>
                    {shopOnly && lv === 0
                      ? `보석 상점 전용 동료 · ${h.attackType}`
                      : locked
                        ? `${TIER_LABEL[rarity]} · ${h.attackType}`
                        : (() => { const k = mult * trialDpsMul(h, trialCeiling(fieldCeiling, save.bestStage)); return lv > 0 ? `전투력 ${formatPowerChange(heroDps(h, lv) * k, heroDps(h, lv + 1) * k)}` : `전투력 ${formatPower(heroDps(h, 1) * k)}`; })()}
                  </p>
                  {!(shopOnly && lv === 0) && <small className="ally-attack-line">{h.attackType}{trialDpsMul(h, trialCeiling(fieldCeiling, save.bestStage)) < 1 ? ` · 체험 ×${trialDpsMul(h, trialCeiling(fieldCeiling, save.bestStage)).toFixed(2)}(STAGE ${h.unlockStage} 개척 시 제 힘)` : ""}</small>}
                  {lv === 0 && !shopOnly && <small className="ally-draw-rate">뽑기 {(drawRate * 100).toFixed(drawRate < 0.001 ? 3 : 2)}% · 골드 소환 {goldG(h.baseCost)}</small>}
                  <small className="ally-feature">{h.feature}</small>
                  <AllySigInfo hero={h} />
                  {lv > 0 && (
                    <small className="ally-shards">
                      조각 {shards}
                      {nextCost !== null ? ` / ${nextCost} · ★${Math.max(1, stars) + 1} 승급` : " · 최대 성급"}
                    </small>
                  )}
                  {lv > 0 && skinEntry && (
                    <button
                      type="button"
                      className={`ally-skin-chip ${character.equippedAllySkins[h.id] === skinEntry[0] ? "on" : ""}`}
                      onClick={() => void toggleAllySkin(h.id, skinEntry[0])}
                    >
                      {skinEntry[1].name.split(" ")[0]} 스킨 {character.equippedAllySkins[h.id] === skinEntry[0] ? "장착 중" : "장착"}
                    </button>
                  )}
                </div>
                {/* 상세는 카드를 눌러 연다 (2026-11-05) — 옛 '상세 정보' 칸과 동료 고르기 줄을 없앴다 */}
                {openCard === `ally:${h.id}` && lv > 0 && (
                  <AllyDetail hero={h} level={lv} stars={stars} skin={character.equippedAllySkins?.[h.id]} dpsText={formatPower(heroDps(h, lv) * starMultiplier(Math.max(1, stars)))} shards={shards} nextStarCost={nextCost} inParty={inParty} />
                )}
                <div className="ally-card-actions">
                  {openCard === `ally:${h.id}` && lv > 0 && bulkToggle}
                  {shopOnly && lv === 0 ? (
                    <button type="button" disabled={redGems < (gemCost ?? 0)} onClick={() => void buyShopAlly(h.id)}>
                      <GemMark />{gemCost}
                    </button>
                  ) : (
                    <button type="button" disabled={locked || save.gold < cost} onClick={() => buyHero(h.id)}>
                      {lv === 0 ? "소환" : buyAmount === 1 ? "레벨업" : buyAmount === 0 ? "레벨업 MAX" : `레벨업 ×${buyAmount}`}
                    </button>
                  )}
                  {lv > 0 && nextCost !== null && (
                    <button
                      type="button"
                      className="ally-star-up"
                      disabled={shards < nextCost}
                      onClick={() => void starUpAlly(h.id)}
                    >
                      ★ 승급
                    </button>
                  )}
                  {lv > 0 && !expedition && (
                    <button
                      type="button"
                      className={`ally-party-toggle ${inParty ? "benched-action" : ""}`}
                      onClick={() => void toggleParty(h.id)}
                    >
                      {inParty ? "벤치로" : "출전"}
                    </button>
                  )}
                  {lv > 0 && expedition && (expeditionLeft > 0 ? (
                    <span className="ally-expedition-status">
                      파견 중 · {(() => { const min = Math.ceil(expeditionLeft / 60000); return min >= 60 ? `${Math.floor(min / 60)}시간 ${min % 60}분` : `${min}분`; })()} 남음
                    </span>
                  ) : (
                    <button type="button" className="ally-expedition-status returned" onClick={(ev) => { ev.stopPropagation(); void claimExpeditions(); }}>
                      파견 귀환 · 보상 받기
                    </button>
                  ))}
                  {lv > 0 && !inParty && !expedition && character.expeditions.length < EXPEDITION_MAX && (
                    <span className="ally-expedition-send">
                      {EXPEDITION_HOURS.map((hours) => (
                        <button key={hours} type="button" onClick={() => void sendExpedition(h.id, hours)}>
                          {hours}h
                        </button>
                      ))}
                    </span>
                  )}
                </div>
              </article>
            );
          })}</div>}

        {tab === "skills" && (
          <article className="titans-card skill-preset-card">
            <div className="party-panel-head">
              <strong>모험가 스킬</strong>
              <small>{WEAPON_LABEL[weaponKind]} 스킬 세트 · 예상 DPS 보정 +{skillDpsPreview}%</small>
              {/* 쓰는 스킬 상한(2026-12-28, 사용자: "초반 1개 중반 2개 후반 3개") — 칸이 남아도 상한까지만 전투에 나간다 */}
              <em className="skill-cap-chip" data-cap={skillCap} title={nextCapStage ? `STAGE ${nextCapStage}에서 한 칸 더 씁니다` : "스킬을 모두 씁니다"}>쓰는 스킬 {usableSlots.length}/{skillCap}{skillBoost > 1 ? <small> / 피해 ×{+skillBoost.toFixed(1)}</small> : null}{nextCapStage ? <small> / STAGE {nextCapStage}에 +1</small> : null}</em>
            </div>
            {/* 모험가 스킬 연계 (2026-10-06) — 스킬은 동료가 아니라 모험가가 쓴다: 초상 → 시전 순서 ①~④ → 패시브 */}
            <div className="hero-skill-combo" aria-label="모험가 스킬 시전 순서">
              <span className="combo-hero" style={{ backgroundImage: `url(${portraitFor(character.activeCharacter)})`, backgroundSize: "contain", backgroundPosition: "center" }} aria-hidden="true" />
              {SLOT_ORDER.map((slot, i) => {
                const eq = save.skillInventory.equipped[slot];
                const locked = !qaOpen && slotLevels(character)[slot] <= 0;
                // 빈 칸에 다음 할 일(2026-12-22 라이브 점검 4번 "빈 4칸 안내 없음") — 배운 게 있으면 장착 · 배울 수 있으면 배우기 · 둘 다 없으면 상점 스킬 뽑기
                const inv = save.skillInventory;
                const learnedHere = SKILLS.some((x) => x.slot === slot && inv.learned.includes(x.id));
                const roomHere = SKILLS.filter((x) => x.slot === slot && inv.learned.includes(x.id)).length < skillTypeCapacity;
                const learnableHere = roomHere && SKILLS.some((x) => x.slot === slot && !inv.learned.includes(x.id) && ((inv.copies?.[x.id] ?? 0) > 0 || (skillPoints >= x.learnSpCost && inv.skillCores >= x.learnCoreCost)));
                const next: "equip" | "learn" | "draw" | null = eq || locked ? null : learnedHere ? "equip" : learnableHere ? "learn" : "draw";
                const nextLabel = locked ? (BEAT_ON ? "연습실" : `STAGE ${SLOT_STAGE_LEVELS[slot][0]}`) : next === "equip" ? "장착하기" : next === "learn" ? "배우기" : next === "draw" ? "뽑기로 얻기" : "";
                return (
                  <button key={slot} type="button" data-role={SLOT_ROLE[slot]} data-next={next ?? undefined} className={`combo-step ${slot === "passive" ? "passive" : ""} ${eq ? "on" : ""} ${locked ? "locked" : ""} ${skillSlotTab === slot ? "focus" : ""} ${equipFx && eq === equipFx.id ? "equip-pop" : ""}`} onClick={() => {
                    // 빈 칸 · 잠긴 칸을 눌러도 목록만 걸러져 아무 말이 없었다(2026-12-18 QA 평가) — 할 일을 한 줄로
                    if (skillSlotTab !== slot) {
                      if (locked) flash(BEAT_ON ? `${SLOT_LABEL[slot]} 칸은 연습실에서 숙련을 올리면 열려요` : `${SLOT_LABEL[slot]} 칸은 사냥터 ${SLOT_STAGE_LEVELS[slot][0]}층에서 열려요`);
                      else if (next === "equip") flash(`아래 ${SLOT_LABEL[slot]} 스킬에서 장착을 누르세요`);
                      else if (next === "learn") flash(`아래 ${SLOT_LABEL[slot]} 스킬을 배우고 장착하세요`);
                      else if (next === "draw") { flash(`${SLOT_LABEL[slot]} 스킬은 상점 스킬 뽑기에서 카드로 얻습니다`); openCampMerchant("skill"); return; }
                    }
                    setSkillSlotTab(skillSlotTab === slot ? null : slot);
                  }} title={SLOT_LABEL[slot]}>
                    {eq ? <SkillIcon id={eq} size={34} /> : <span className="combo-empty">{locked ? <LockIcon /> : "+"}</span>}
                    <small>{slot === "passive" ? "상시" : `${i + 1}`} {SLOT_LABEL[slot]}</small>
                    <b className="combo-name">{eq ? SKILLS.find((x) => x.id === eq)?.name ?? "" : nextLabel}</b>
                  </button>
                );
              })}
            </div>
            {/* 자동 장착 (2026-11-19) — 숨겨져 있던 프리셋 3종 줄을 단추 하나로. 이미 가장 좋으면 흐린 '장착 중' */}
            <button type="button" className={`skill-auto-equip ${autoChanged.length ? "is-ready" : "is-best"}`} data-changes={autoChanged.length} onClick={autoEquipSkills}>
              {autoChanged.length ? <>자동 장착 <small>+{skillDpsPreview}% → +{autoPreview}%</small></> : <>가장 좋은 스킬 장착 중 <small>+{skillDpsPreview}%</small></>}
            </button>
            {/* 캐릭터 고유 스킬(2026-12-22 라이브 점검 4번 "고유 스킬이 스킬 탭에 아예 없어요") — 보여 주기만. 장착 캐릭터 것이 전투 중 쿨마다 저절로 나간다(castUnique).
                아이콘은 SkillIcon 대신 타일 그림 — .skill-icon-<id> 를 찾는 검사(verify-gacha · skill-cast)가 이 칸을 집지 않게 */}
            {(() => {
              const cid = (CHARACTER_LABEL as Record<string, string>)[character.activeCharacter] ? character.activeCharacter as CharacterSkinId : "default";
              const u = characterKit(cid).skill, uq = characterUnique(cid);
              return (
                <button type="button" className="skill-unique" data-character={cid} onClick={() => setTab("character")} title="캐릭터 창에서 바꿉니다">
                  {/* 고유 스킬은 일반 스킬 그림을 빌려 쓴다(용기의 일격 = 도토리 일격 그림) — 캐릭터 얼굴 배지로 가른다(2026-12-22 라이브 점검) */}
                  <span className="skill-unique-art"><img className="skill-unique-icon" src={skillTileUrl(u.look)} alt="" draggable={false} /><i className="skill-unique-face" style={{ backgroundImage: `url(${portraitFor(cid)})` }} aria-hidden="true" /></span>
                  <span className="skill-unique-text">
                    <em className="skill-unique-tag">고유 스킬</em>
                    <b>{uq.name}</b>
                    <span className="skill-unique-eff">{uq.effect}</span>
                    <span className="skill-unique-note">{CHARACTER_LABEL[cid]} 장착 중 · 전투 중 쿨마다 저절로 나갑니다</span>
                  </span>
                </button>
              );
            })()}
          </article>
        )}
        {/* 전체 스킬 — 등급 묶음(일반 → 초월, 2026-10-28 사용자: "복잡한 탭들 모두 삭제 · 전체 스킬 등급별"). 슬롯(시동기 · 연계 · 마무리 · 패시브)은 카드의 칩으로.
            예전 슬롯 탭 5개는 한 번에 한 슬롯(3장)만 보여 줘서 무엇이 있는지 알려면 다섯 번 눌러야 했다. 조합 칸을 누르면 그 슬롯 카드로 내려가 표시(slot-focus) */}
        {/* 2026-10-28 (사용자: "스킬탭 … 등급별 이 내용은 삭제하고 … 윤곽선으로만 등급 · 스킬 장착시스템이 너무 불편해 조금더 가독성좋게") —
            등급 머리줄 · 등급 글자를 걷고 카드 윤곽선 색(동료 등급색)으로만. 목록은 장착 칸(시동기 → 연계 A → 연계 B → 마무리 → 패시브)마다 묶고,
            머리줄에 그 칸에 지금 낀 스킬을 보여 준다 — 무엇을 어디에 끼우는지 한눈에 */}
        {tab === "skills" &&
          SLOT_ORDER.filter((sl) => !skillSlotTab || skillSlotTab === sl).flatMap((slotOf) => {
            const inSlot = SKILLS.filter((sk) => sk.slot === slotOf).sort((x, y) => TIERS.indexOf(SKILL_TIER[x.id]) - TIERS.indexOf(SKILL_TIER[y.id]));
            if (!inSlot.length) return [];
            const eqId = save.skillInventory.equipped[slotOf];
            const eqDef = eqId ? SKILLS.find((x) => x.id === eqId) : undefined;
            return inSlot.map((sk) => {
            const learned = save.skillInventory.learned.includes(sk.id);
            const equipped = save.skillInventory.equipped[sk.slot] === sk.id;
            const level = save.skillInventory.levels[sk.id];
            const learnedInType = SKILLS.filter((skill) => skill.slot === sk.slot && save.skillInventory.learned.includes(skill.id)).length;
            const upgradeCost = skillGoldUpgradeCost(level);   // 골드 단위 낮추기 — upgradeSkill 과 같은 값
            const beatSkill = BEAT_SKILL_BY_SLOT[sk.slot];
            const mastery = character.beatSkills[beatSkill];
            const slotLevel = slotLevels(character)[sk.slot];
            const slotShut = slotLevel <= 0 && !qaOpen;
            const toNext = masteryToNextSlotLevel(mastery);
            const tier = SKILL_TIER[sk.id];
            const cards = save.skillInventory.copies?.[sk.id] ?? 0;
            // 카드 값은 Lv 따라 1 · 2 · 3 · 5장(2026-10-28 skillGacha.skillCardsPerLevel) — 지금 카드로 오를 Lv · 다음 Lv 에 드는 카드
            const cardPlan = skillCardPlan(save.skillInventory, sk.id);
            // 접힌 카드의 버튼은 지금 할 일 하나(2026-11-03, "난잡하지 않게") — 안 배움: 학습 · 안 낌: 장착 · 낌: 강화. 나머지는 카드를 펼치면
            // 단추 합치기(2026-11-19, 사용자 "카드 소진과 골드 강화를 강화 단추 하나로") — 학습은 카드가 있으면 카드 1장(SP · 코어 그대로), 없으면 SP · 코어.
            // 강화는 카드로 오를 Lv 이 있으면 카드 전부(enhanceSkill), 없으면 골드 1Lv
            const learnByCard = !learned && cards > 0 && learnedInType < skillTypeCapacity;
            const canLearn = learnedInType < skillTypeCapacity && skillPoints >= sk.learnSpCost && save.skillInventory.skillCores >= sk.learnCoreCost;
            const enhanceByCard = learned && cardPlan.used > 0;
            const maxed = learned && level >= sk.maxLevel;
            const mainAction: "equip" | "level" = learned && equipped ? "level" : "equip";
            const later = !learned && !learnByCard && !canLearn && !skillShowAll && !skillSlotTab;
            if (later) return null;
            return <article key={sk.id} data-slot={sk.slot} data-tier={tier} title={`${TIER_LABEL[tier]} 스킬`} className={`titans-card skill-learn-card skill-outline rarity-${tier.toLowerCase()} tier-${tier} ${equipFx?.id === sk.id ? "equip-pop" : ""} ${skillSlotTab === sk.slot ? "slot-focus" : ""} element-${sk.element} ${equipped ? "equipped" : ""} ${slotShut ? "slot-locked" : ""} ${learned ? "" : "unlearned"} ${openCard === `skill:${sk.id}` ? "is-open" : ""}`} onClick={toggleCard(`skill:${sk.id}`)}>
              <SkillIcon id={sk.id} />
              {/* 역할 배지(2026-12-22) — 접힌 카드에서도 보인다(.skill-slot-tag 는 접힌 카드에서 숨는다, skill-grid.css) */}
              <i className="skill-role" data-role={SLOT_ROLE[sk.slot]}>{SKILL_ROLE_LABEL[SLOT_ROLE[sk.slot]]}</i>
              {/* 잠긴 칸 = 자물쇠 표시만(2026-11-19) — CSS 가상 요소로 그린다(ui/skill-grid.css .slot-locked .skill-card-actions::before) */}
              <div>
                <strong>
                  <em className="tier-chip">{TIER_LABEL[tier]}</em>{sk.name} <em className="skill-element-tag">{ELEMENT_LABEL_KR[sk.element]}</em><em className={`skill-slot-tag ${slotShut ? "locked" : ""}`} title={slotShut ? (BEAT_ON ? "연습실에서 열기" : `사냥터 ${SLOT_STAGE_LEVELS[sk.slot][0]}층에서 열려요`) : undefined}>{slotShut && <LockIcon />}{SLOT_LABEL[sk.slot]}</em>
                  {learned && <em className="skill-level-tag">Lv.{level}/{sk.maxLevel}</em>}
                  {equipped && <em className="skill-equipped-tag">장착</em>}
                  {cards > 0 && <em className="skill-card-tag">카드 {cards}</em>}
                </strong>
                <p className="skill-effect">{skillEffectLabel(sk.id, Math.max(1, level))}</p>
                <p>{sk.desc}{learned && level < sk.maxLevel ? ` · 다음 Lv: ${skillEffectLabel(sk.id, level + 1).split(" · ")[0]}` : ""}</p>
                <small className={`slot-link ${slotShut ? "locked" : ""}`}>
                  {BEAT_ON ? <><em>{SKILL_LABEL[beatSkill]}</em> 숙련 {mastery} · </> : null}슬롯 {slotLevel > 0 ? `Lv.${slotLevel}` : slotShut ? "잠김" : "테스트 해금"}
                  {BEAT_ON ? toNext !== null && ` · 다음까지 ${toNext}` : stageToNextSlotLevel(sk.slot, slotLevel) !== null && ` · 다음 ${stageToNextSlotLevel(sk.slot, slotLevel)}층`}
                  {slotLevel > 0 && ` · 방치 효율 +${(slotLevel * IDLE.ratePerSlotLevel * 100).toFixed(1)}%p`}
                </small>
                {!learned && <small className="skill-learn-cost">학습 {learnByCard ? "카드 1장" : `SP ${sk.learnSpCost} · 코어 ${sk.learnCoreCost}`} · {SLOT_LABEL[sk.slot]} {learnedInType}/{skillTypeCapacity}</small>}
                {cards > 0 && <small className="skill-card-count">스킬 카드 {cards}장{learned ? (enhanceByCard ? ` · 강화하면 카드로 Lv.${cardPlan.toLevel}` : !maxed ? ` · 다음 Lv 에 ${cardPlan.nextNeed}장(그 전엔 골드)` : "") : ""}</small>}
              </div>
              <div className="skill-card-actions">
                <button type="button" className={`skill-equip-btn ${equipped ? "is-equipped" : learned ? "is-ready" : "is-learn"} ${mainAction === "equip" ? "is-main" : ""}`} data-skill={sk.id} data-via={learned ? undefined : learnByCard ? "card" : "sp"} disabled={!learned && !learnByCard && !canLearn} onClick={() => learned ? toggleSkill(sk.id) : learnByCard ? consumeSkillCard(sk.id) : void learnSkill(sk.id)}>
                  {learned ? equipped ? "장착됨 · 해제" : eqDef && eqDef.id !== sk.id ? "교체" : "장착" : <>학습{learnByCard && <small>카드 1장</small>}</>}
                </button>
                {learned && <button type="button" className={`skill-level-button skill-enhance ${mainAction === "level" ? "is-main" : ""}`} data-skill={sk.id} data-via={maxed ? "max" : enhanceByCard ? "card" : "gold"} disabled={maxed || (!enhanceByCard && save.gold < upgradeCost)} onClick={() => enhanceSkill(sk.id)}>{maxed ? "MAX" : <>강화<small>{enhanceByCard ? `카드 ${cardPlan.used}장 → Lv.${cardPlan.toLevel}` : `${goldG(upgradeCost)}`}</small></>}</button>}
              </div>
            </article>
          });
          })}
        {tab === "skills" && !skillSlotTab && (() => {
          const hidden = SKILLS.filter((sk) => { const inv = save.skillInventory; if (inv.learned.includes(sk.id)) return false; const cap = SKILLS.filter((x) => x.slot === sk.slot && inv.learned.includes(x.id)).length < skillTypeCapacity; const byCard = cap && (inv.copies?.[sk.id] ?? 0) > 0; const can = cap && skillPoints >= sk.learnSpCost && inv.skillCores >= sk.learnCoreCost; return !byCard && !can; }).length;
          if (!hidden) return null;
          return <button type="button" className="skill-show-all" data-skill-show-all onClick={() => setSkillShowAll((v) => !v)}>{skillShowAll ? "배울 수 있는 것만 보기" : `아직 배울 수 없는 스킬 ${hidden}개 더 보기`}</button>;
        })()}
        {tab === "premium" && (
          <>
            {/* 특별 상인 특가(2026-12-31 사용자: "특별상인도 일반상점처럼 전체이동으로 · 파격적이게 싸게 여러개 · 특정 시간마다 새로고침") — 목장의 특별 상인이 이 칸으로 바로 온다 */}
            {premiumCategory === "merchant" && (
              <section className="merchant-page" aria-label="특별 상인 특가">
                <header className="merchant-hero">
                  <img className="merchant-hero-npc" src={assetUrl("ui/camp/special-merchant.png")} alt="" aria-hidden="true" />
                  <div className="merchant-hero-text">
                    <b>비단길 특별 상인</b>
                    <small>3시간마다 새 짐 · 최대 80% 할인</small>
                    <em className="merchant-timer">새 진열까지 {merchantClock(msUntilNextPeriod(nowTick))}</em>
                  </div>
                  <button type="button" className="merchant-refresh" data-merchant-refresh disabled={merchantNextCost === null} onClick={() => void refreshMerchant()}>
                    <b>새로고침</b>
                    <small>{merchantNextCost === null ? "다음 진열에" : merchantNextCost === 0 ? "무료" : <><CurrencyIcon kind="gem" />{merchantNextCost}</>}</small>
                  </button>
                </header>
                <div className="merchant-grid">
                  {merchantOffers.map((offer) => {
                    const bought = merchant.bought.includes(offer.id);
                    const canAfford = offer.currency === "gold" ? save.gold >= offer.price : offer.currency === "silver" ? character.sharedCoins >= offer.price : redGems >= offer.price;
                    const money = (v: number) => (offer.currency === "gold" ? formatGold(v) : v.toLocaleString());
                    return (
                      <article key={offer.id} className={`merchant-card${bought ? " is-sold" : ""}`} data-merchant-offer={offer.id}>
                        <em className="merchant-off">-{offer.discountPct}%</em>
                        {offer.tag && <em className="merchant-tag">{offer.tag}</em>}
                        <img className="merchant-art" src={assetUrl(offer.icon)} alt="" aria-hidden="true" />
                        <b className="merchant-name">{offer.name}</b>
                        <ul className="merchant-gets">
                          {offer.rewards.map((r) => (
                            <li key={r.kind}>{r.kind === "gold" ? `골드 ${formatGold(r.amount)}` : r.kind === "boostHours" ? `방치 2배 ${r.amount}시간` : `${({ materials: "강화석", gems: "보석", shoulderShards: "견갑 조각", skillCores: "스킬 코어" } as const)[r.kind]} ×${r.amount}`}</li>
                          ))}
                        </ul>
                        <button type="button" className="merchant-buy" disabled={bought || !canAfford} onClick={() => void buyMerchantOffer(offer)}>
                          {bought ? "구매 완료" : <><s>{money(offer.origPrice)}</s><span><CurrencyIcon kind={offer.currency === "gems" ? "gem" : offer.currency} />{money(offer.price)}</span></>}
                        </button>
                      </article>
                    );
                  })}
                </div>
              </section>
            )}
            {/* 인앱 결제 상단 VIP · 한정 패키지 · 광고 제거 바로가기 띠 (2026-12-31) */}
            {(premiumCategory === "package" || premiumCategory === "currency") && (() => {
              const vs = vipStatus(vip);
              return (
                <div className="shop-paid-quickstrip" role="group" aria-label="VIP 및 주요 유료 혜택">
                  <button type="button" className="spq-btn is-limited" onClick={() => setPremiumCategory("package")}>
                    <img src={assetUrl("ui/shop/limited-pack-icon.png")} alt="" aria-hidden="true" />
                    <span><b>시간 한정</b><small>특가 패키지</small></span>
                  </button>
                  <button type="button" className={`spq-btn is-vip ${vs.claimable.length > 0 ? "has-claim" : ""}`} onClick={() => setVipModalOpen(true)}>
                    <img src={assetUrl("ui/shop/vip-crown.png")} alt="" aria-hidden="true" />
                    <span><b>VIP Lv.{vs.level}</b><small>{vs.claimable.length > 0 ? `보상 ${vs.claimable.length}개!` : `골드 +${vs.goldBonusPct}%`}</small></span>
                  </button>
                  {adsConfigured() && <button type="button" className={`spq-btn is-adfree ${character.adFree ? "is-owned" : ""}`} onClick={() => { if (!character.adFree) void buyPaidProduct("remove-ads"); else flash("광고 제거가 이미 적용되어 있습니다", 2000); }}>
                    <img src={assetUrl("ui/shop/adfree-badge.png")} alt="" aria-hidden="true" />
                    <span><b>광고 제거</b><small>{character.adFree ? "적용 완료" : "영구 제거"}</small></span>
                  </button>}
                </div>
              );
            })()}
            {SHOP_SUBTABS[shopGroupOf(premiumCategory)] && (
              <FilterChips className="shop-sub-tabs" label="상점 종류" value={premiumCategory} items={SHOP_SUBTABS[shopGroupOf(premiumCategory)]!} onChange={setPremiumCategory} />
            )}
            {premiumCategory === "ally" && (
          <section className="gacha-stage-page" aria-label="동료 뽑기">
            {/* 자리표시자 마감: 배지 = 픽업 최고 등급, 제목 = 지역·픽업 이름, 게이지 = 천장 진행도(gachaPity/60) */}
            {/* 월간 한정 (2026-11-16, titans/limitedAllies) — 창이 열린 동안만. 확률은 아래 공시 표에도 같은 값 */}
            {gacha.limited && (() => {
              const w = activeLimited();
              const h = HEROES.find((x) => x.id === gacha.limited);
              if (!w || !h) return null;
              const rate = gacha.entries.find((e) => e.id === h.id)?.rate ?? 0;
              return (
                <div className="limited-banner" data-limited={h.id} data-tier={ALLY_RARITY[h.id]}>
                  <span className="limited-banner-art"><AllyArt id={h.id} /></span>
                  <span className="limited-banner-copy">
                    <em className="limited-tag">이번 달 한정 · {limitedDaysLeft(w)}일 남음</em>
                    <strong><em className="tier-chip" data-tier={ALLY_RARITY[h.id]}>{TIER_LABEL[ALLY_RARITY[h.id]]}</em> {h.name}</strong>
                    <small>대장 전용: 대장에게 ×{w.bossMul} · 일반 몬스터 ×{w.mobMul} · 확률 {(rate * 100).toFixed(2)}%</small>
                    <small>전용 장갑은 이벤트 상점(이벤트 코인)</small>
                  </span>
                </div>
              );
            })()}
            <div className="gacha-stage-hero">
              {gacha.pickups.length > 0 && (() => {
                const best = gacha.pickups.map((id) => ALLY_RARITY[id]).sort((a, b) => TIERS.indexOf(b) - TIERS.indexOf(a))[0];
                return <span className="gacha-rarity-badge" style={{ background: `linear-gradient(135deg, ${RARITY_COLOR[best]}, #ec4899)` }}>{TIER_LABEL[best]} 픽업</span>;
              })()}
              <div className="gacha-pickup-showcase">
                {gacha.pickups.slice(0, 2).map((id) => <AllyArt key={id} id={id} />)}
              </div>
              <div>
                <small>{area.name.toUpperCase()} · PICK UP{gacha.rotationPool > 2 ? ` · 회전까지 ${gacha.rotationDaysLeft}일` : ""}</small>
                <h2>{gacha.pickups.length ? gacha.pickups.map((id) => HEROES.find((h) => h.id === id)?.name).join(" · ") : "다음 지역 픽업 준비 중"}</h2>
              </div>
            </div>
            {momentOfferCard}
            <div className="gacha-page-actions">
              <button type="button" disabled={redGems < GACHA.singleCost || gacha.entries.length === 0} onClick={() => void summonAlly(1)}><b>1회 소환</b><small><GemMark />{GACHA.singleCost}</small></button>
              <button type="button" disabled={redGems < GACHA.tenCost || gacha.entries.length === 0} onClick={() => void summonAlly(10)}><b>10회 소환</b><small><GemMark />{GACHA.tenCost}</small>{character.gachaPulls === 0 && <em className="first-ten-badge">첫 10연 전설 확정</em>}</button>
            </div>
            <button type="button" className="gacha-detail-toggle" aria-expanded={gachaDetailOpen} onClick={() => setGachaDetailOpen((o) => !o)}><span>확률 · 천장</span><small>뽑기 Lv.{summonLevelProgress(character.gachaPulls).level} · 천장 {Math.min(GACHA.pityLimit, character.gachaPity)}/{GACHA.pityLimit}</small><i aria-hidden="true">{gachaDetailOpen ? "▴" : "▾"}</i></button>
            {gachaDetailOpen && (
              <div className="gacha-details">
                <p>{gacha.pickups.length ? `전설 이상 픽업 ${gacha.pickups.length}명은 같은 등급 안에서 확률 2배, ${gacha.rotationDaysLeft}일마다 바뀝니다.` : "다음 픽업을 준비 중입니다."} 10회 소환하면 SR 이상 1명이 보장됩니다.</p>
            {(() => {
              const sp = summonLevelProgress(character.gachaPulls);
              // 다음 레벨 확률도 지금 풀(개척 지역)로 — 기본표(tierRates)를 그대로 보이면 지역에 전설이 없을 때 받을 수 없는 확률을 공시하게 된다
              const nextBand = sp.to !== null ? gachaPool(save.stage, character.pioneeredArea, Date.now(), sp.level + 1).bandRate : null;
              const topNow = gacha.bandRate.SSR + gacha.bandRate.UR + gacha.bandRate.LR;
              const topNext = nextBand ? nextBand.SSR + nextBand.UR + nextBand.LR : topNow;
              return (
                <>
                  <div className="gacha-level summon-level">
                    <b>뽑기 Lv.{sp.level}</b>
                    <i><em style={{ width: `${sp.to === null ? 100 : Math.min(100, ((character.gachaPulls - sp.from) / (sp.to - sp.from)) * 100)}%` }} /></i>
                    <span>{sp.to === null ? "최고 레벨" : topNext <= 0 ? `Lv.${sp.level + 1} 까지 ${sp.to - character.gachaPulls}회 · 이 지역엔 전설 없음` : `Lv.${sp.level + 1} 까지 ${sp.to - character.gachaPulls}회 · 전설 이상 ${(topNow * 100).toFixed(1)}% → ${(topNext * 100).toFixed(1)}%`}</span>
                  </div>
                  <ul className="summon-tier-rates" aria-label="지금 등급 확률">
                    {TIERS.map((t) => <li key={t} className={`rarity-${t.toLowerCase()}`}><b>{TIER_LABEL[t]}</b><small>{gacha.bandRate[t] > 0 ? `${(gacha.bandRate[t] * 100).toFixed(gacha.bandRate[t] < 0.01 ? 2 : 1)}%` : "—"}</small></li>)}
                  </ul>
                </>
              );
            })()}
            <div className="gacha-level">
              <b>천장 {Math.min(GACHA.pityLimit, character.gachaPity)}/{GACHA.pityLimit}</b>
              <i><em style={{ width: `${Math.min(100, (character.gachaPity / GACHA.pityLimit) * 100)}%` }} /></i>
              <span>{gacha.entries.some((e) => TIER_RANK[e.rarity] >= TIER_RANK.SSR) ? "전설 이상" : "최고 등급"} 확정까지 {Math.max(1, GACHA.pityLimit - Math.min(GACHA.pityLimit - 1, character.gachaPity))}회</span>
            </div>
            {/* 초월 천장 — 초반 지역에서도 쌓인다. 풀에 초월이 없으면 확정은 초월 지역(FIRST_LR_STAGE~)에서 */}
            <div className="gacha-level gacha-lr-pity">
              <b>초월 천장 {character.gachaLrPity}/{GACHA.lrPityLimit}</b>
              <i><em style={{ width: `${Math.min(100, (character.gachaLrPity / GACHA.lrPityLimit) * 100)}%` }} /></i>
              <span>{gacha.entries.some((e) => e.rarity === "LR")
                ? `초월 확정까지 ${Math.max(1, GACHA.lrPityLimit - character.gachaLrPity)}회`
                : character.gachaLrPity >= GACHA.lrPityLimit - 1
                  ? `가득 참 · STAGE ${FIRST_LR_STAGE} 지역 첫 소환에 초월 확정`
                  : `쌓는 중 · 초월은 STAGE ${FIRST_LR_STAGE} 지역부터`}</span>
            </div>
                <button type="button" className="gacha-rates-open" onClick={() => setShowGachaRates(true)}><b>확률 정보</b><small>등급별 확률 보기</small></button>
              </div>
            )}
                      </section>
        )}
            {premiumCategory === "chest" && (
              <section className="shop-chest-page" aria-label="비버 상자">
                {/* 비버 상자 줄 (economy/chests, P2): 성벽 10층 · 균열 3회 · 10연에서 오고, 열면 포인트 → 100점에 상자 1 */}
                <div className="hub-chests" data-chests={character.chests}>
                  <img className="nav-icon-svg" src={assetUrl("ui/shop/chest-closed.png")} alt="" aria-hidden="true" />{/* 비버 상자 그림 — Sketchfab 보물 상자(2026-11-24). 예전엔 성문 보급 상품 그림을 빌려 썼다 */}
                  <span>
                    <b>비버 상자 {character.chests}개</b>
                    <small>포인트 {character.chestPoints}/{CHEST_POINTS_FOR_CHEST} · {CHEST_TABLE.map((d) => `${d.label.split(" (")[0]} ${d.percent}%`).join(" · ")}</small>
                  </span>
                  <button type="button" className="hub-chest-open" disabled={character.chests <= 0} onClick={() => {
                    sfxIdleClaim();
                    void updateCharacterProgress(userHash, (current) => openChest(current, Math.random, () => randomOwnedAlly(saveRef.current.heroes, Math.random, current.partyIds, current.allyStars)).progress).then((next) => {
                      const opened = next.chestsOpened - character.chestsOpened;
                      if (opened > 0) {
                        const gotMat = next.enhancementMaterials - character.enhancementMaterials, gotSeal = next.expeditionSeals - character.expeditionSeals;
                        flash(gotMat > 0 ? `상자 · 강화석 +${gotMat}` : gotSeal > 0 ? `상자 · 인장 +${gotSeal}` : "상자 · 동료 조각 +3");
                      }
                      setCharacter(next);
                    });
                  }}>{character.chests > 0 ? "열기" : "없음"}</button>
                </div>
                <p className="shop-chest-note">천탑 10층, 균열 3회 완료{ALLIES_ON ? ", 동료 10연" : ""}에서 얻습니다. 한 번 열면 {CHEST_POINTS_PER_OPEN}점, {CHEST_POINTS_FOR_CHEST}점마다 상자 1개를 더 받습니다.</p>
              </section>
            )}
            {/* 유물 뽑기 (2026-10-26 보석 → 조각 · 10-27 재화별 · 뽑기 화면) · 3판 2026-10-28 (사용자: "유물도 … 등급을 동료처럼") —
                36종 6등급. 재화마다 등급 확률이 다른 뽑기 셋: 골드(일반 ~ 영웅) · 강화석(희귀 ~ 신화) · 보석(영웅 ~ 초월). 다 모은 유물은 빠진다 */}
            {/* 유물 뽑기 4판 (2026-10-28, 사용자: "상점 유물탭 ui 패키지 아이템 각각 ui처럼 변경") — 재화 탭 · 진열 대신 패키지 칸처럼
                재화마다 머리줄 하나 + 1회 · 10회 상품 칸. 확률 정보는 머리줄의 단추로 그 재화 아래에 펼친다(유물별 확률 공시) */}
            {premiumCategory === "relic" && (
              <section className="relic-draw-page relic-gacha-page relic-shop-list" aria-label="유물 뽑기">
                {/* 올리는 곳 = 아래 메뉴 유물 칸(위에서 보기) · 오른쪽 유물 단추(옆 보기). 아직 안 열렸으면 여는 층을 말한다 — 2026-12-30 라이브 점검 3번: 없는 "유물 탭"을 가리켰다 */}
                <p className="list-note">{ladderOpen("relic", huntBest)
                  ? `조각 ${RELIC_SHARDS_PER_STAR}개면 ${topView ? "아래 메뉴" : "오른쪽"} 유물에서 ★+1 올립니다. 같은 계열 3개면 세트 효과입니다.`
                  : `뽑은 조각은 모아 둡니다. STAGE ${ladderStep("relic").stage}에서 ${topView ? "아래 메뉴" : "오른쪽"} 유물이 열리면 ${RELIC_SHARDS_PER_STAR}개마다 ★+1 올립니다.`}</p>
                {RELIC_BANNERS.map((banner) => {
                  // 들어간 조각 + 남은 조각(2026-10-28 중복 소진) — 남은 조각으로 채울 수 있는 유물은 나오지 않는다
                  const merged = relicMerged(character.relics, character.relicSpare);
                  const rates = relicDrawRates(merged, banner);
                  const open = rates.filter((x) => x.rate > 0).length;
                  const tierRates = relicBannerTierRates(merged, banner);
                  const bannerTiers = TIERS.filter((t) => (RELIC_BANNER_RATES[banner][t] ?? 0) > 0);
                  const topTier = bannerTiers[bannerTiers.length - 1];
                  const cost = relicBannerCost(banner, save.stage);
                  const have = banner === "gold" ? save.gold : banner === "stone" ? character.enhancementMaterials : redGems;
                  const mark = banner === "gold" ? <CurrencyIcon kind="gold" /> : banner === "stone" ? <img className="relic-cost-stone" src={assetUrl("ui/attendance/enhance-stone.png")} alt="" aria-hidden="true" /> : <GemMark />;
                  const fmt = (n: number) => (banner === "gold" ? formatGold(n) : n.toLocaleString());
                  const pool = RELICS.filter((r) => bannerTiers.includes(r.tier));
                  const ownedInPool = pool.filter((r) => relicStars(character.relics, r.id) >= 1).length;
                  const ratesOpen = showRelicRates && relicShopBanner === banner;
                  const off = Math.round((1 - cost.ten / (cost.single * 10)) * 100);
                  return (
                    <Fragment key={banner}>
                      <article className={`titans-card premium-product-card relic-draw-product  draw-row banner-${banner}`} data-banner={banner}>
                        {/* 배너 얼굴 = 내는 재화가 담긴 상자(2026-12-21 사용자: IMG_1138 아이콘 수정) — 그 풀의 최고 유물 그림은 무슨 뽑기인지 알려 주지 못했다 */}
                        <span className={`relic-product-thumb banner-thumb rarity-${topTier.toLowerCase()}`} aria-hidden="true"><img className="soft-icon" src={assetUrl(`ui/buttons/banner-${banner}.png`)} alt="" /></span>
                        <div>
                          <strong>{RELIC_BANNER_LABEL[banner]} 유물</strong>
                          <span className="draw-row-sub">{open > 0 ? <>{TIER_LABEL[bannerTiers[0]]} ~ {TIER_LABEL[topTier]} · 보유 {ownedInPool}/{pool.length}</> : "모두 ★5 로 모았어요"}</span>
                          <button type="button" className="relic-gacha-rates" aria-expanded={ratesOpen} onClick={() => { setRelicShopBanner(banner); setShowRelicRates(!ratesOpen); }}>{ratesOpen ? "확률 접기" : "확률"}</button>
                        </div>
                        <span className="draw-row-buy">
                          {([1, 10] as const).map((n) => (
                            <button key={n} type="button" data-count={n} disabled={have < (n === 1 ? cost.single : cost.ten) || open === 0} onClick={() => void drawRelic(banner, n)}><b>{n}회{n === 10 && off > 0 ? ` −${off}%` : ""}</b><small>{mark}{fmt(n === 1 ? cost.single : cost.ten)}</small></button>
                          ))}
                        </span>
                      </article>
                      {ratesOpen && (
                        <div className="relic-rates-groups" aria-label={`${RELIC_BANNER_LABEL[banner]} 유물 뽑기 확률`}>
                          {bannerTiers.map((t) => (
                            <section key={t} className={`relic-rates-group rarity-${t.toLowerCase()}`}>
                              <h5><b>{TIER_LABEL[t]}</b><span>{((tierRates[t] ?? 0) * 100).toFixed(1)}%</span></h5>
                              <ul className="relic-rates">
                                {rates.filter((x) => relicDef(x.id).tier === t).map((x) => (
                                  <li key={x.id}><RelicIcon id={x.id} /><span>{RELIC_FAMILY_LABEL[relicDef(x.id).family]} · {relicDef(x.id).name}</span><b>{x.rate > 0 ? `${(x.rate * 100).toFixed(2)}%` : "완성 · 제외"}</b></li>
                                ))}
                              </ul>
                            </section>
                          ))}
                        </div>
                      )}
                    </Fragment>
                  );
                })}
              </section>
            )}
            {/* 스킬 뽑기 (2026-10-28, 사용자: "스킬도 상점에서 돈으로 배울수 있게 동료, 유물처럼") — 유물 칸과 같은 패키지 줄 칸.
                골드(일반 ~ 영웅) · 보석(영웅 ~ 초월). 뽑은 스킬은 카드 — 사냥터 스킬 탭에서 카드로 배우거나 소진해 Lv +1. 스킬별 확률 공시 */}
            {premiumCategory === "skill" && (
              <section className="relic-draw-page relic-gacha-page relic-shop-list skill-shop-list" aria-label="스킬 뽑기">
                <p className="list-note">뽑은 스킬 카드로 스킬을 배우고 레벨을 올립니다.</p>
                {SKILL_BANNERS.map((banner) => {
                  const inv = save.skillInventory;
                  const rates = skillDrawRates(inv, banner);
                  const open = rates.filter((x) => x.rate > 0).length;
                  const tierRates = skillBannerTierRates(inv, banner);
                  const bannerTiers = TIERS.filter((t) => (SKILL_BANNER_RATES[banner][t] ?? 0) > 0);
                  const topTier = bannerTiers[bannerTiers.length - 1];
                  const cost = skillBannerCost(banner, save.stage, save.skillInventory);
                  const have = banner === "gold" ? save.gold : redGems;
                  const mark = banner === "gold" ? <CurrencyIcon kind="gold" /> : <GemMark />;
                  const fmt = (n: number) => (banner === "gold" ? formatGold(n) : n.toLocaleString());
                  const pool = SKILLS.filter((x) => bannerTiers.includes(SKILL_TIER[x.id]));
                  const learnedInPool = pool.filter((x) => inv.learned.includes(x.id)).length;
                  const face = pool.filter((x) => SKILL_TIER[x.id] === topTier)[0] ?? pool[0];
                  const ratesOpen = skillRatesOpen === banner;
                  const off = Math.round((1 - cost.ten / (cost.single * 10)) * 100);
                  return (
                    <Fragment key={banner}>
                      <article className={`titans-card premium-product-card relic-draw-product skill-draw-product draw-row banner-${banner}`} data-banner={banner}>
                        <span className={`relic-product-thumb skill-product-thumb rarity-${topTier.toLowerCase()}`} aria-hidden="true"><SkillIcon id={face.id} size={36} /></span>
                        <div>
                          <strong>{SKILL_BANNER_LABEL[banner]} 스킬</strong>
                          <span className="draw-row-sub">{open > 0 ? <>{TIER_LABEL[bannerTiers[0]]} ~ {TIER_LABEL[topTier]} · 배움 {learnedInPool}/{pool.length}</> : "모두 다 배웠어요"}</span>
                          <button type="button" className="relic-gacha-rates" aria-expanded={ratesOpen} onClick={() => setSkillRatesOpen(ratesOpen ? null : banner)}>{ratesOpen ? "확률 접기" : "확률"}</button>
                        </div>
                        <span className="draw-row-buy">
                          {([1, 10] as const).map((n) => (
                            <button key={n} type="button" data-count={n} disabled={have < (n === 1 ? cost.single : cost.ten) || open === 0} onClick={() => void drawSkill(banner, n)}><b>{n}회{n === 10 && off > 0 ? ` −${off}%` : ""}</b><small>{mark}{fmt(n === 1 ? cost.single : cost.ten)}</small></button>
                          ))}
                        </span>
                      </article>
                      {ratesOpen && (
                        <div className="relic-rates-groups" aria-label={`${SKILL_BANNER_LABEL[banner]} 스킬 뽑기 확률`}>
                          {bannerTiers.map((t) => (
                            <section key={t} className={`relic-rates-group rarity-${t.toLowerCase()}`}>
                              <h5><b>{TIER_LABEL[t]}</b><span>{((tierRates[t] ?? 0) * 100).toFixed(1)}%</span></h5>
                              <ul className="relic-rates">
                                {rates.filter((x) => SKILL_TIER[x.id] === t).map((x) => (
                                  <li key={x.id}><SkillIcon id={x.id} size={28} /><span>{SLOT_LABEL[SKILLS.find((y) => y.id === x.id)?.slot ?? "starter"]} · {SKILLS.find((y) => y.id === x.id)?.name}</span><b>{x.rate > 0 ? `${(x.rate * 100).toFixed(2)}%` : "완성 · 제외"}</b></li>
                                ))}
                              </ul>
                            </section>
                          ))}
                        </div>
                      )}
                    </Fragment>
                  );
                })}
              </section>
            )}
            {/* 보석 소비형 상품 (LIVEOPS §3.3) — 확정 구매, 확률 없음 */}
            {premiumCategory === "ally" && HEROES.filter((h) => SHOP_ALLY_GEM_COST[h.id] !== undefined && save.heroes[h.id] === 0).map((h) => (
              <article key={h.id} className="titans-card premium-product-card gem-product shop-ally-product" data-shop-ally={h.id}>
                {/* 동료 얼굴(2026-11-24) — 예전엔 보석 그림이라 누구를 사는지 안 보였다. 상점 전용 넷(Sketchfab)도 여기서 */}
                <span className="shop-ally-thumb" aria-hidden="true" style={{ "--ally-size": "64px" } as CSSProperties}><AllyArt id={h.id} /></span>
                <div><strong>{h.name} <em>보석 전용 동료</em></strong><p>{h.feature}</p></div>
                <button type="button" disabled={redGems < (SHOP_ALLY_GEM_COST[h.id] ?? 0)} onClick={() => void buyShopAlly(h.id)}><GemMark />{SHOP_ALLY_GEM_COST[h.id]}</button>
              </article>
            ))}
            {premiumCategory === "ally" && <article className="titans-card premium-product-card gem-product">
              <CurrencyIcon kind="gem" />
              <div>
                <strong>성급 조각 선택팩 <em>주 {SHARD_PACK_WEEKLY_LIMIT}회/동료</em></strong>
                <p>원하는 동료의 조각 ×{SHARD_PACK_AMOUNT} · 확정 지급</p>
                <select
                  className="shard-pack-select"
                  value={shardPackTarget}
                  onChange={(e) => setShardPackTarget(e.target.value as TitanHeroId)}
                  aria-label="조각 받을 동료"
                >
                  {HEROES.filter((h) => save.heroes[h.id] > 0).map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name} · 이번 주 {shardPackBoughtThisWeek(h.id)}/{SHARD_PACK_WEEKLY_LIMIT}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                disabled={redGems < SHARD_PACK_GEMS || shardPackBoughtThisWeek(shardPackTarget) >= SHARD_PACK_WEEKLY_LIMIT || save.heroes[shardPackTarget] <= 0}
                onClick={() => void buyShardPack()}
              >
                <GemMark />{SHARD_PACK_GEMS}
              </button>
            </article>}
            {/* 무기 외형 3종(진홍·빙하·황금) — 지금 장착한 무기 그림의 색 바꾸기 · 오라 (2026-10-27, 북 그림 대신) */}
            {/* 펫 (2026-10-28, 사용자: "상점에서도 팔게") — 도감 1,000 처치 대신 붉은 보석으로 바로 부화 · 장착. 부화한 펫은 장착 단추만 */}
            {premiumCategory === "pet" && <p className="list-note">주인공 곁에서 같이 사냥 · 장착 1마리 효과</p>}
            {premiumCategory === "pet" && PET_IDS_BY_TIER.map((pid) => {
              const def = PET_DEFS[pid];
              const lv = character.pets[pid] ?? 0;
              const on = character.activePet === pid;
              return (
                <article key={`pet-${pid}`} className="titans-card premium-product-card gem-product pet-product style-tile" data-pet={pid} data-tier={PET_TIER[pid]}>
                  <span className="pet-thumb" aria-hidden="true"><PetArt id={pid} area={area} stage={petStageOf(character.petStages, pid)} /></span>
                  <div><strong><em className="tier-chip" data-tier={PET_TIER[pid]}>{PET_TIER[pid]}</em>{def.name}</strong><span className="mount-traits pet-traits">{PET_TRAITS[pid].map((tr) => <em key={tr}>{tr}</em>)}<em className="pet-herd-role" title={HERD_ROLE[PET_HERD_ROLE[pid]].desc}>목동 {HERD_ROLE[PET_HERD_ROLE[pid]].name}</em></span><p>{def.desc} · 공 ×{petAttackMul(Math.max(1, lv)).toFixed(2)}{lv > 0 ? ` · Lv.${lv}` : ""}</p></div>
                  <button type="button" disabled={lv <= 0 && redGems < PET_GEM_PRICE[pid]} onClick={() => void (lv > 0 ? equipPetShop(pid) : buyPet(pid))}>
                    {lv > 0 ? (on ? "해제" : "장착") : <><GemMark />{PET_GEM_PRICE[pid]}</>}
                  </button>
                </article>
              );
            })}
            {premiumCategory === "gear" && <p className="list-note">같은 무기를 들면 효과 · 장비 성장에서 끌어다 탈부착</p>}
            {premiumCategory === "gear" && [...GEAR_SET_KINDS].sort((a, b) => Number(b === wantedWeaponKind) - Number(a === wantedWeaponKind)).flatMap((kind) => {   // 무기별 2차 탭은 뺐다(2026-12-18 사용자) — 든 무기 세트를 맨 위에, 나머지는 차례로
              const ids = GEAR_SET_SLOTS.map((slot) => gearItemId(kind, slot));
              const missing = ids.filter((id) => !character.ownedGear.includes(id));
              const setPrice = missing.length === ids.length ? GEAR_SET_PRICE : missing.length * GEAR_ITEM_PRICE;
              return [
                <article key={kind} className="titans-card gear-set-card gear-list-row" data-gear-set={kind}>
                  <img src={assetUrl(weaponBadgePath(kind, 8))} alt="" aria-hidden="true" />
                  <div><strong>{GEAR_SET_NAME[kind]} 세트 <em>{WEAPON_LABEL[kind]} 전용</em></strong><p>{gearFullSetText(kind)}</p></div>
                  {missing.length > 0 ? (
                    <button type="button" className="gear-set-buy" disabled={redGems < setPrice} onClick={() => void buyGear(ids, setPrice, `${GEAR_SET_NAME[kind]} 세트`)}>
                      {missing.length === ids.length ? "20% 할인" : `남은 ${missing.length}개`} <GemMark />{setPrice}
                    </button>
                  ) : <p className="gear-set-done">모두 보유</p>}
                </article>,
                ...ids.map((id) => {
                  const owned = character.ownedGear.includes(id);
                  return (
                    <article key={id} data-tier={gearTierOf(character.gearTiers, id)} data-gear-kind={kind} className="titans-card gear-list-row gear-item-row">
                      <img src={assetUrl(gearItemIconPath(id, gearTierOf(character.gearTiers, id)))} alt="" aria-hidden="true" />
                      <div><strong><em className="tier-chip">{gearTierLabel(gearTierOf(character.gearTiers, id))}</em> {gearItemName(id)}</strong><p>{gearItemEffectText(id, character.gearSetLevels[id] ?? 0, gearTierOf(character.gearTiers, id))}{owned ? ` · 여분 ${character.gearCopies[id] ?? 0}/${gearMergeCopies(gearTierOf(character.gearTiers, id))}` : ""}</p></div>
                      <button type="button" className={`gear-piece ${owned ? "owned" : ""}`} data-gear-item={id} disabled={redGems < GEAR_ITEM_PRICE || (owned && nextGearTier(gearTierOf(character.gearTiers, id)) === null)} title={owned ? `${gearItemName(id)} 여분: ${gearMergeCopies(gearTierOf(character.gearTiers, id))}개 모으면 장비 성장에서 합성` : `${gearItemName(id)} · ${gearItemEffectText(id)}`} onClick={() => void buyGear([id], GEAR_ITEM_PRICE, gearItemName(id))}>
                        {owned ? <><small>여분</small><GemMark />{GEAR_ITEM_PRICE}</> : <><GemMark />{GEAR_ITEM_PRICE}</>}
                      </button>
                    </article>
                  );
                }),
              ];
            })}
            {/* 캐릭터 (2026-12-09, 사용자: "추가된 캐릭터를 상점에서 사거나 뽑기로 얻거나 콘텐츠에서 해금되게") — 보석 캐릭터는 여기서 사고, 뽑기는 뽑기 › 캐릭터 */}
            {premiumCategory === "character" && (
              <section className="shop-character" aria-label="캐릭터 상점">
                <p className="list-note">보석 캐릭터는 두 번 눌러 삽니다. 나머지는 뽑기 › 캐릭터나 캐릭터 탭에서 얻습니다.</p>
                <CharacterPicker only={CHARACTER_SKINS.filter((id) => CHARACTER_ACQUIRE[id].kind === "gems" || CHARACTER_ACQUIRE[id].kind === "paid")} progress={character} userHash={userHash} onChange={(next) => { setCharacter(next); setRedGems(next.redGems); }} onMessage={(msg) => flash(msg, 2200)} onOpenShop={() => setPremiumCategory("package")} />
              </section>
            )}
            {premiumCategory === "chardraw" && (
              <section className="shop-character" aria-label="캐릭터 뽑기">
                <CharacterGacha progress={character} userHash={userHash} onChange={(next) => { setCharacter(next); setRedGems(next.redGems); }} onMessage={(msg) => flash(msg, 2200)} />
              </section>
            )}
            {premiumCategory === "mount" && <p className="list-note">타면 사냥 골드와 이동 속도가 오릅니다. 등급이 높을수록 빠릅니다.</p>}
            {premiumCategory === "mount" && MOUNT_IDS.map((mid) => {
              const def = MOUNT_DEFS[mid];
              const lv = mountLevel(character.mounts, mid);
              const on = character.activeMount === mid;
              const cost = mountUpgradeCost(lv, mid, character.mountStones);
              return (
                <article key={mid} className={`titans-card premium-product-card gem-product mount-product style-tile ${on ? "on" : ""}`} data-mount={mid} data-tier={MOUNT_TIER[mid]}>
                  <span className="mount-thumb" aria-hidden="true"><i style={mountAnimStyle(def.art, "walk")} /></span>
                  <div>
                    <strong><em className="tier-chip" data-tier={MOUNT_TIER[mid]}>{MOUNT_TIER[mid]}</em>{def.name}{lv > 0 && <> <em>{`Lv.${lv}/${MOUNT_MAX_LEVEL}`}</em></>}</strong>
                    <span className="mount-traits">{MOUNT_TRAITS[mid].map((t) => <em key={t}>{t}</em>)}</span>
                    <p className="mount-skill"><b>{MOUNT_SKILLS[mid].name}</b> {MOUNT_SKILLS[mid].desc} (쿨 {MOUNT_SKILLS[mid].cooldownSec}초)</p>
                    <p>사냥 골드 +{(mountGoldBonus(mid, Math.max(1, lv)) * 100).toFixed(1)}%{cost !== null ? ` · 다음 +${(mountGoldBonus(mid, lv + 1) * 100).toFixed(1)}%` : lv >= MOUNT_MAX_LEVEL ? " · 최대" : ""}</p>
                    <p className="mount-move">이동 속도 +{Math.round(def.move * 100)}%</p>
                    {MOUNT_DEFS[mid].idleBase > 0 && <p className="mount-idle">방치 보상 +{(mountIdleBonus(mid, Math.max(1, lv)) * 100).toFixed(1)}%{lv > 0 && lv < MOUNT_MAX_LEVEL ? ` · 다음 +${(mountIdleBonus(mid, lv + 1) * 100).toFixed(1)}%` : ""}</p>}
                  </div>
                  <span className="mount-actions">
                    {lv > 0 ? (
                      <>
                        <button type="button" className="mount-equip" onClick={() => void equipMount(mid)}>{on ? "내리기" : "타기"}</button>
                        {cost !== null && <button type="button" className="mount-upgrade" disabled={character.enhancementMaterials < cost} onClick={() => void upgradeMount(mid)}>강화 {cost}</button>}
                      </>
                    ) : (
                      <button type="button" className="mount-buy" disabled={redGems < def.gemPrice} onClick={() => void buyMount(mid)}><GemMark />{def.gemPrice}</button>
                    )}
                  </span>
                </article>
              );
            })}
            {/* 무기 외형은 팔지 않는다(2026-12-21 사용자: "꾸미기 외형에 무기 삭제") — 이미 산 것만 남겨 해제 · 장착할 수 있게 */}
            {premiumCategory === "weapon" && character.ownedWeaponSkins.length > 0 && <p className="premium-subhead style-subhead"><b>가진 무기 외형</b><small>더는 팔지 않습니다</small></p>}
            {premiumCategory === "weapon" && Object.entries(WEAPON_SKINS).filter(([skinId]) => character.ownedWeaponSkins.includes(skinId)).map(([skinId, def]) => {
              const owned = character.ownedWeaponSkins.includes(skinId);
              const equipped = character.equippedWeaponSkin === skinId;
              return (
                <article key={skinId} className="titans-card premium-product-card gem-product blade-product style-show" data-tier={cosmeticTier(def.gemCost)}>
                  <span className="blade-thumb" style={weaponSkinStyle(def) as CSSProperties} aria-hidden="true">
                    <img className="weapon-skin-thumb weapon-skin" src={assetUrl(weaponSkinIcon(skinId, weaponKind, forgedWeaponLevel))} alt="" />
                  </span>
                  <div>
                    <strong><em className="tier-chip">{TIER_LABEL[cosmeticTier(def.gemCost)]}</em>{def.name}</strong>
                    <p>{def.desc}</p>
                  </div>
                  <button
                    type="button"
                    disabled={!owned && redGems < def.gemCost}
                    onClick={() => void (owned ? toggleWeaponSkin(skinId) : buyWeaponSkin(skinId))}
                  >
                    {owned ? (equipped ? "해제" : "장착") : <><GemMark />{def.gemCost}</>}
                  </button>
                </article>
              );
            })}
            {/* 비트 수련 커스텀 — 판정 레일 · 구호 (2026-10-06, "커스텀 아이템 리소스 및 상점 연동").
                2026-10-27: 무기 외형과 섞여 '북' 이 주인공 무기처럼 읽혔다 → 소제목으로 갈라 비트 디펜스 꾸미기임을 밝힌다 */}
            {BEAT_ON && premiumCategory === "weapon" && <p className="premium-subhead style-subhead"><b>비트 디펜스 꾸미기</b><small>판정 레일과 구호는 비트 수련에서만 보입니다</small></p>}
            {BEAT_ON && premiumCategory === "weapon" && BEAT_SHOP_ITEMS.filter((item) => item.cost > 0).map((item) => {
              const owned = ownsBeatItem(character.beatCosmetics, item);
              const on = equippedBeatItem(character.beatCosmetics, item);
              return (
                <article key={`beat-${item.kind}-${item.id}`} className="titans-card premium-product-card gem-product beat-custom-product style-tile" data-beat-item={`${item.kind}-${item.id}`} data-tier={cosmeticTier(item.cost)}>
                  <img className="beat-custom-thumb" src={beatItemIcon(item)} alt="" aria-hidden="true" />
                  <div><strong><em className="tier-chip">{TIER_LABEL[cosmeticTier(item.cost)]}</em>{item.name} <em>{item.kind === "ring" ? "판정 레일" : "구호"}</em></strong><p>{item.desc}</p></div>
                  <button type="button" disabled={on || (!owned && redGems < item.cost)} onClick={() => void buyBeatCustom(item)}>
                    {on ? "장착 중" : owned ? "장착" : <><GemMark />{item.cost}</>}
                  </button>
                </article>
              );
            })}
            {/* I 무기 이펙트 · 전장 테마 — 외형 탭 (소제목: 위 비트 꾸미기와 갈라 사냥터 것임을 밝힌다) */}
            {premiumCategory === "weapon" && <p className="premium-subhead style-subhead"><b>무기 이펙트</b><small>휘두를 때 남는 빛 · 사냥터</small></p>}
            {premiumCategory === "weapon" && Object.entries(WEAPON_FX).filter(([, def]) => def.gemCost !== null || character.ownedWeaponFx.includes("fx-season")).map(([fxId, def]) => {
              const owned = character.ownedWeaponFx.includes(fxId);
              const equipped = character.equippedWeaponFx === fxId;
              return (
                <article key={fxId} className="titans-card premium-product-card gem-product fx-product style-tile" data-fx={fxId} data-tier={cosmeticTier(def.gemCost ?? 900)}>
                  <span className="fx-thumb" style={{ "--fx-trail": def.trail } as CSSProperties} aria-hidden="true"><i /><i /><i /></span>
                  <div><strong><em className="tier-chip">{TIER_LABEL[cosmeticTier(def.gemCost ?? 900)]}</em>{def.name}</strong><p>{def.desc}</p></div>
                  <button type="button" disabled={!owned && (def.gemCost === null || redGems < def.gemCost)} onClick={() => void (owned ? toggleCosmetic("fx", fxId) : buyCosmetic("fx", fxId))}>
                    {owned ? (equipped ? "해제" : "장착") : def.gemCost === null ? "시즌 한정" : <><GemMark />{def.gemCost}</>}
                  </button>
                </article>
              );
            })}
            {premiumCategory === "weapon" && <p className="premium-subhead style-subhead"><b>전장 테마</b><small>사냥터 하늘 · 땅 색</small></p>}
            {premiumCategory === "weapon" && Object.entries(THEMES).map(([themeId, def]) => {
              const owned = character.ownedThemes.includes(themeId);
              const equipped = character.equippedTheme === themeId;
              return (
                <article key={themeId} className="titans-card premium-product-card gem-product theme-product style-tile" data-tier={cosmeticTier(def.gemCost)}>
                  <span className="theme-thumb" style={{ "--t-sky": def.sky, "--t-ground": def.ground, "--t-accent": def.accent } as CSSProperties} aria-hidden="true"><i /><i /></span>
                  <div><strong><em className="tier-chip">{TIER_LABEL[cosmeticTier(def.gemCost)]}</em>{def.name}</strong><p>{def.desc}</p></div>
                  <button type="button" disabled={!owned && redGems < def.gemCost} onClick={() => void (owned ? toggleCosmetic("theme", themeId) : buyCosmetic("theme", themeId))}>
                    {owned ? (equipped ? "해제" : "장착") : <><GemMark />{def.gemCost}</>}
                  </button>
                </article>
              );
            })}
            {/* 칭호 — 프로필 과시 축. 표시 변경은 마이페이지에서 */}
            {premiumCategory === "title" && Object.entries(TITLES).map(([titleId, def]) => {
              const owned = character.ownedTitles.includes(titleId);
              return (
                <article key={titleId} className="titans-card premium-product-card gem-product title-product style-show" data-tier={cosmeticTier(def.gemCost)} style={{ "--title-c": def.color } as CSSProperties}>
                  {/* 칭호는 글자가 곧 상품 — 머리 위에 뜨는 모습 그대로 명판에 (예전: 색 바꾼 ✦ 하나, 이름 색은 ui-polish 의 !important 잉크에 덮였다) */}
                  <span className="title-plate" aria-hidden="true"><i /><img className="title-emblem" src={titleEmblem(titleId)} alt="" /><b>{def.name}</b><i /></span>
                  <div>
                    <strong><em className="tier-chip">{TIER_LABEL[cosmeticTier(def.gemCost)]}</em>{def.name}</strong>
                    <p>{def.desc}</p>
                  </div>
                  <button type="button" disabled={owned || redGems < def.gemCost} onClick={() => void buyTitle(titleId)}>
                    {owned ? "보유 중" : <><GemMark />{def.gemCost}</>}
                  </button>
                </article>
              );
            })}
            {/* 붉은 보석 현금 충전 — 웹 공개판에서도 충전 상품과 구매 안내를 명확히 노출 (2026-12-31) */}
            {premiumCategory === "currency" && <>
              <p className="list-note cash-head cash-banner"><b>붉은 보석 충전</b><span>보석 팩은 팩마다 첫 구매 2배</span></p>
              {paidStoreVisible() ? (
                cashProducts.length > 0 && <>
                  <p className="list-note cash-head shop-sec">보석</p>
                  {cashProducts.map((product) => renderPaidCard(product))}
                </>
              ) : (
                <>
                  <p className="list-note">{paidStoreNote()}</p>
                  {STORE_PRODUCTS.filter((p) => p.visible && p.id.startsWith("gems-")).map((product) => (
                    <article key={product.id} className="titans-card premium-product-card pkg-row gem-pack" data-product={product.id}>
                      <ProductIcon id={product.id} />
                      <div>
                        <strong>{product.name}{product.badge && <em>{product.badge}</em>}<em className="first-double-badge">첫 구매 2배</em></strong>
                        <p>{SHOP_COPY[product.id]?.blurb ?? product.description}</p>
                        <PaidContents productId={product.id} />
                      </div>
                      <button type="button" onClick={() => flash(paidStoreNote(), 2800)}>{priceLabel(product)}</button>
                    </article>
                  ))}
                </>
              )}
              <p className="list-note cash-head shop-sec">보석으로 사기</p>
            </>}
            {premiumCategory === "currency" && <><article className="titans-card premium-product-card gem-product">
              <img className="pack-icon" src={assetUrl("ui/shop/gold-pack.png")} alt="" aria-hidden="true" />
              <div>
                <strong>황금 보급 상자</strong>
                <p>사냥터 골드 +{formatGold(goldPackAmount(character))} · 최고 스테이지 비례 <i className="feeds">→ 동료 레벨 · 무기 훈련</i></p>
              </div>
              <button type="button" disabled={redGems < GEM_PACK.goldPackCost} onClick={() => void buyGoldPack()}>
                <GemMark />{GEM_PACK.goldPackCost}
              </button>
            </article>
            <article className="titans-card premium-product-card gem-product">
              <img className="pack-icon" src={assetUrl("ui/shop/material-pack.png")} alt="" aria-hidden="true" />
              <div>
                <strong>강화석 상자</strong>
                <p>강화석 +{GEM_PACK.materialPackAmount} · 대장간·펫 간식 재료 <i className="feeds">→ 북 강화 · 보호구</i></p>
              </div>
              <button type="button" disabled={redGems < GEM_PACK.materialPackCost} onClick={() => void buyMaterialPack()}>
                <GemMark />{GEM_PACK.materialPackCost}
              </button>
            </article>
            {/* 루프 ⑤ (2026-10-08): 빌드를 바꾸는 보석 상품 — 성문 방어 칩·스킬 무기의 인장. 이벤트 상점 상품을 재화 탭에도 보인다 */}
            {(() => {
              const sp = eventProductsFor("event-shop").find((p) => p.id === "gem-seal-pack");
              if (!sp) return null;
              const left = sp.weeklyLimit - eventBuysThisWeek(character, sp.id, currentWeekKey());
              return (
                <article className="titans-card premium-product-card gem-product seal-product">
                  <img className="pack-icon" src={assetUrl("ui/attendance/expedition-seal.png")} alt="" aria-hidden="true" />
                  <div>
                    <strong>수비전 인장 묶음 <em>주 {sp.weeklyLimit}회</em></strong>
                    <p>수비전 인장 +20 · 이번 주 {Math.max(0, left)}회 남음 <i className="feeds">→ 초원 수비전 칩 · 스킬 무기</i></p>
                  </div>
                  <button type="button" disabled={redGems < sp.gemCost || left <= 0} onClick={() => void buyEventProduct(sp)}>
                    {left <= 0 ? "이번 주 한도" : <><GemMark />{sp.gemCost}</>}
                  </button>
                </article>
              );
            })()}</>}
            {/* 동료 스킨(코스튬) — 외형 전용 확정 구매. 얼터너티브(별도 동료)와 다른 축 */}
            {premiumCategory === "ally" && Object.entries(ALLY_SKINS).filter(([skinId, def]) => def.gemCost !== null || character.ownedAllySkins.includes(skinId)).map(([skinId, skinDef]) => {
              const owned = character.ownedAllySkins.includes(skinId);
              const price = skinPrice(skinId, gacha.pickups);
              const pickupDeal = price !== null && skinDef.gemCost !== null && price < skinDef.gemCost;
              return (
                <article key={skinId} className={`titans-card premium-product-card gem-product skin-product ${pickupDeal ? "pickup-deal" : ""}`}>
                  <span className="skin-thumb" style={{ backgroundImage: `url(${skinDef.url})` }} aria-hidden="true" />
                  <div>
                    <strong>{skinDef.name} <em>코스튬</em>{pickupDeal && <i className="skin-pickup">픽업 -20%</i>}</strong>
                    <p>{skinDef.desc}{ALLIES_ON ? " · 동료 탭에서 장착/해제" : ""}</p>
                  </div>
                  <button
                    type="button"
                    disabled={owned || price === null || redGems < price}
                    onClick={() => void buyAllySkin(skinId)}
                  >
                    {owned ? "보유 중" : price === null ? "시즌 한정" : pickupDeal ? <><s>{skinDef.gemCost}</s><GemMark />{price}</> : <><GemMark />{price}</>}
                  </button>
                </article>
              );
            })}
            {/* L 보상형 광고: 방치 가속 4h (1일 1회) — 미연동이면 카드 자체가 없다 */}
            {premiumCategory === "currency" && rewardedAvailability(character, "booster4h", new Date().toLocaleDateString("sv-SE")) !== "none" && (
              <article className="titans-card premium-product-card gem-product ad-product">
                <img className="pack-icon" src={assetUrl("ui/shop/idle-boost.png")} alt="" aria-hidden="true" />
                <div>
                  <strong>방치 가속 {BOOSTER_AD_HOURS}h {character.adFree ? <em>광고 제거</em> : <em>광고</em>}</strong>
                  <p>{character.adFree ? "광고 없이 오늘 1회 자동 적용" : "30초 광고 시청 · 오늘 1회"}</p>
                </div>
                <button type="button" disabled={adBusy} onClick={() => void buyAdBooster()}>{adBusy ? "재생 중…" : character.adFree ? "받기" : "▶ 광고"}</button>
              </article>
            )}
            {premiumCategory === "currency" && <article className="titans-card premium-product-card gem-product">
              <img className="pack-icon" src={assetUrl("ui/shop/idle-boost.png")} alt="" aria-hidden="true" />
              <div>
                <strong>방치 가속권 24h {character.idleBoostUntil > Date.now() && <em>적용 중</em>}</strong>
                <p>24시간 동안 방치 산출 2배 · 중첩 불가 <i className="feeds">→ {NAMES.idleClaim} 골드·경험치</i></p>
              </div>
              <button
                type="button"
                disabled={redGems < IDLE_BOOST_GEMS || character.idleBoostUntil > Date.now()}
                onClick={() => void buyIdleBooster()}
              >
                <GemMark />{IDLE_BOOST_GEMS}
              </button>
            </article>}
          </>
        )}
        {/* 결제 준비 (점검표 #14): 강한 유료 패키지는 D3 잔존(출석 3일) 또는 Lv.20 전에는 숨긴다 */}
        {tab === "premium" && premiumCategory === "package" && !paidProductsUnlocked && (
          <p className="paid-gate-note">모험가 세트, 캐릭터, 월정액 상품은 출석 3일차나 Lv.20부터 열립니다.</p>
        )}
        {tab === "premium" && premiumCategory === "package" && !paidStoreVisible() && (
          <p className="paid-gate-note">{paidStoreNote()}</p>
        )}
        {tab === "premium" && premiumCategory === "package" && paidStoreVisible() && (() => {
          // 2026-10-08 송사리 모델 — 상품을 5묶음(매일·주말 / 보석 / 패스·영구 / 1회 한정 / 외형)으로 보여 준다. 묶음 안 순서는 PAID_GROUPS
          const paidList = STORE_PRODUCTS.filter((product) => product.visible && productOnSale(product.id) && !CASH_TAB_IDS.includes(product.id)).filter((product) => paidProductsUnlocked || product.id.startsWith("gems") || (product.id === "remove-ads" && character.adsWatchedTotal > 0)).filter((product) => !(product.id === "remove-ads" && (character.adFree || !adsConfigured()))).filter((product) => !product.trigger || (packageTriggered(product.trigger, character) && !packagePurchased(character, product.id)));
          const groupItems = (group: (typeof PAID_GROUPS)[number]) => group.ids.map((id) => paidList.find((p) => p.id === id)).filter((p): p is (typeof paidList)[number] => !!p);
          const shownGroups = PAID_GROUPS.filter((g) => groupItems(g).length > 0);
          // 패키지 종류 탭은 뺐다(2026-12-18 사용자: "패키지에 탭은 삭제 해주고 전체로만") — packageFilter 는 늘 "all"
          return [...shownGroups.filter((g) => packageFilter === "all" || packageFilter === g.id).map((group) => {
          const items = groupItems(group);
          return <Fragment key={group.id}>{packageFilter === group.id && <p className="list-note">{group.note}</p>}{items.map((product) => {
          return renderPaidCard(product);
        })}</Fragment>;
          })];
        })()}
        {tab === "premium" && premiumCategory === "package" && packageFilter === "special" && <p className="list-note shop-special-head">이번 주 특별 상품 · 주마다 횟수가 새로 채워져요</p>}
        {(tab === "event-shop" || tab === "event-shop2" || (tab === "premium" && premiumCategory === "package" && (packageFilter === "all" || packageFilter === "special"))) && (
          <div className="event-offer-grid">
            {/* 실상품 (economy/eventShop.ts): 확정 구매 · 주간 한도 · 진행도 비례 수량 */}
            {/* 동료 고르기 칸은 걷었다(2026-10-28) — 조각 상품은 가진 동료 모두에게, 신화 · 초월 상품은 가진 신화 · 초월 모두에게 */}
            {eventProductsFor(tab === "event-shop" ? "event-shop" : "event-shop2", character).map((product, index) => {
              const bought = eventBuysThisWeek(character, product.id, currentWeekKey());
              const left = product.weeklyLimit - bought;
              return (
                <article key={product.id} className={`event-offer-card offer-${index + 1}${product.coinCost ? " coin-offer" : ""}`}>
                  {/* 그림 (2026-11-09) — 동료 특가는 그 주 동료, 나머지는 상품 그림(상자 · 조각 · 모루 · 성벽). 예전엔 열 개가 그림 네 장을 돌려 썼다 */}
                  <div className="event-offer-art">{product.ally?.() ? (() => { const c = allyIdleCell(product.ally()! as TitanHeroId); return <i className="event-offer-ally" style={{ backgroundImage: "url(" + c.src + ")", backgroundSize: c.cols * 100 + "% " + c.rows * 100 + "%", backgroundPosition: "0 " + (c.rows > 1 ? (c.row / (c.rows - 1)) * 100 : 0) + "%" }} aria-hidden="true" />; })() : product.art ? <img className="event-offer-img" src={assetUrl(product.art)} alt="" aria-hidden="true" /> : <ContentIcon name={product.icon as ContentIconName} />}<span>{product.badge}</span></div>
                  <div>
                    <small>이번 주 {left}/{product.weeklyLimit}회 남음</small>
                    <h2>{product.name}</h2>
                    <p>{product.summary(character)}</p>
                    <span className="reward-row">{grantRewardKinds(product.grant(character)).map((k) => <RewardIcon key={k} kind={k} size={22} />)}</span>
                  </div>
                  <button type="button" disabled={left <= 0 || redGems < product.gemCost || character.eventCoins < (product.coinCost ?? 0) || (!!product.grant(character).allyShards && !HEROES.some((h) => save.heroes[h.id] > 0))} onClick={() => void buyEventProduct(product)}>
                    {left <= 0 ? "이번 주 한도 소진" : product.coinCost ? <><i className="coin-mark" aria-hidden="true" />{product.coinCost}</> : <><GemMark />{product.gemCost}</>}
                  </button>
                </article>
              );
            })}
          </div>
        )}
        {/* 청약철회 안내 — 유료 상품이 보이는 칸(패키지 · 재화) 맨 아래 (payments/store REFUND_NOTE) */}
        {tab === "premium" && (premiumCategory === "package" || premiumCategory === "currency") && paidStoreVisible() && <p className="list-note refund-note">{REFUND_NOTE}</p>}
      </section>
      </div>

      <nav className="titans-bottom-nav compact" aria-label="주요 메뉴">
        <button type="button" className={`nav-hunt${tab === "sword" && !(topView && growthOpen) ? " on" : ""}`} onClick={() => { setNavPopup(null); setGrowthOpen(false); setTab("sword"); }}><ContentIcon name="hunt" /><span>사냥터</span></button>
        {topView && <button type="button" className={growthOpen ? "on nav-growth" : "nav-growth"} aria-expanded={growthOpen} aria-label="성장 메뉴" onClick={() => { setNavPopup(null); if (MANAGEMENT_PAGE_COPY[tab]) { setTab("sword"); setGrowthOpen(true); } else { setGrowthOpen((open) => !open); } }}><ContentIcon name="forge" /><span>성장</span></button>}
        {/* 위에서 보기 하단 메뉴 = 장비 · 스킬 · 캐릭터 · 유물 넷 (2026-12-17, 사용자: "하단 네비에는 장비/스킬/캐릭터/유물만 남기고") — 장비 · 스킬 · 유물은 오른쪽 아이콘 줄에서 내려왔다(같은 함수 toggleGrowth).
            모험은 오른쪽 아이콘 줄 맨 위, 설정은 그 줄 맨 아래 자리(ui/huntRail.css). 사냥터 · 성장 · 모험 · 상점 단추는 옆 보기 · 검사용으로 남기고 위에서 보기에서만 숨긴다 */}
        {topView && <button type="button" className={`nav-sword${growthOpen && tab === "sword" ? " on" : ""}`} onClick={() => toggleGrowth("sword")}><RailIcon k="sword" /><span>장비</span></button>}
        {topView && <button type="button" className={`nav-skills${growthOpen && tab === "skills" ? " on" : ""}${ladderOpen("skills", huntBest) ? "" : " tab-locked"}${navGlow === "skills" ? " tab-just-opened" : ""}`} onClick={() => toggleGrowth("skills")}><RailIcon k="skills" /><span data-lock={lockAt("skills")}>스킬</span>{skillDot && <i className="tab-dot" aria-label="쓸 수 있는 스킬 카드" data-dot="새 카드" />}</button>}
        <button type="button" className={`nav-hub${tab === "hub" ? " on" : ""}`} onClick={openHub}><ContentIcon name="event" /><span>목장</span></button>
        <button type="button" className={`nav-character ${tab === "character" ? "on" : ""}`} onClick={() => { setNavPopup(null); setGrowthOpen(false); setTab(topView && tab === "character" ? "sword" : "character"); }}><span className="content-icon nav-character-icon" aria-hidden="true" style={{ backgroundImage: `url(${portraitFor(character.activeCharacter)})` }} /><span>캐릭터</span></button>
        {/* 유물 칸은 늘 보인다 — 열리기 전엔 잠긴 채 여는 STAGE 를 적는다(2026-12-31 사용자: "맨 우측 유물은 잠금 스테이지 걸어서 비어있지 않게"). 예전엔 STAGE 8 전까지 숨어 하단 메뉴 오른쪽이 비었다.
            테스트 해금으로 이미 열렸으면 층과 상관없이 보인다(2026-12-30 라이브 점검 3번: 유물 뽑기 안내가 가리키는 유물 칸이 테스트판 낮은 층에서 숨어 있었다) */}
        {topView && <button type="button" className={`nav-relic${growthOpen && tab === "relic" ? " on" : ""}${ladderOpen("relic", huntBest) ? "" : " tab-locked"}${navGlow === "relic" ? " tab-just-opened" : ""}`} onClick={() => toggleGrowth("relic")}><RailIcon k="relic" /><span data-lock={lockAt("relic")}>유물</span>{relicDot && <i className="tab-dot" aria-label="강화할 수 있는 유물" data-dot="강화" />}</button>}
        {/* 펫은 오른쪽 아이콘 줄에서 하단 메뉴로 내렸다(2026-12-21 사용자: "우측에 있는 펫 아이콘을 하단으로 빼줘") */}
        {topView && <button type="button" className={`nav-pet${tab === "pet" ? " on" : ""}`} onClick={() => { setNavPopup(null); setGrowthOpen(false); setTab(tab === "pet" ? "sword" : "pet"); }}><span className="rail-icon rail-icon-pet" aria-hidden="true"><img className="nav-pet-horse" src={assetUrl("ui/buttons/nav-pet-horse.png")} alt="" /></span><span>펫</span></button>}
        {/* 동료는 콘텐츠 제외(2026-12-17, progression/contentCut) 동안 뺀다 */}
        {ALLIES_ON && <button type="button" className={`nav-heroes${tab === "heroes" ? " on" : ""}${ladderOpen("allies", huntBest) ? "" : " tab-locked"}`} onClick={() => { setNavPopup(null); if (topView && tab === "heroes") { setTab("sword"); return; } if (!ladderOpen("allies", huntBest)) { flash(ladderLockLine("allies"), 3000); return; } setTab("heroes"); }}><ContentIcon name="ally" /><span>동료</span></button>}
        <button type="button" className={`nav-shop ${tab === "premium" || tab === "event-shop" || tab === "event-shop2" ? "on" : ""}${ladderOpen("events", huntBest) ? "" : " tab-locked"}`} onClick={() => { setNavPopup(null); if (!ladderOpen("events", huntBest)) { flash(ladderLockLine("events"), 3000); return; } setTab("premium"); }}><ContentIcon name="shop" /><span data-lock={lockAt("events")}>상점</span>{character.chests > 0 && <i className="tab-dot" aria-label="안 연 비버 상자" data-dot="상자" />}</button>
        {/* 설정 (2026-10-14 사용자: "설정 아이콘을 상점 탭 오른쪽으로") — 메뉴는 위로 연다 */}
        {/* 설정은 마이페이지(왼쪽 위 초상)로 옮겼다(2026-12-18 사용자: "하단 설정을 마이페이지 적당한 상단위에") — 옆 보기(개발 서버)만 예전 자리 */}
        {!topView && settingsNode}
      </nav>

      {promoOpen && promoNext && !boss && !specialFight && (
        <PromotionPoster
          rank={character.heroRank}
          next={promoNext}
          guardianArt={guardianFace(promoNext.rank).art}
          hp={guardianHp(promoNext.rank)}
          timeSec={specialTimeSec({ kind: "promotion", rank: promoNext.rank }, bossTimeSec)}
          canStart={battlePhase === "combat" && !chesterson}
          onStart={() => startSpecial({ kind: "promotion", rank: promoNext.rank })}
          onClose={() => { setPromoOpen(false); setDismissedAlerts((items) => [...items, `promo:${promoNext.rank}`]); }}
        />
      )}
      {climbOpen && !boss && !specialFight && (() => {
        const f = character.climb.floor, face = climbFace(f), day = dateKey();
        return (
          <ClimbPoster
            state={character.climb}
            clearsToday={climbClearsToday(character.climb, day)}
            floorArt={face.art}
            floorName={face.name}
            stageEq={climbStage(f)}
            hp={climbHp(f)}
            timeSec={specialTimeSec({ kind: "climb", floor: f }, bossTimeSec)}
            reward={climbReward(f)}
            canStart={battlePhase === "combat" && !chesterson && canClimbToday(character.climb, day)}
            onStart={() => startSpecial({ kind: "climb", floor: f })}
            onClose={() => setClimbOpen(false)}
          />
        );
      })()}
      {urgentOpen && urgentNow && !boss && (
        <UrgentPoster
          kind={urgentNow.kind}
          face={urgentFace(save.stage)}
          stage={save.stage}
          timeSec={urgentTimeSec(bossTimeSec)}
          reward={{ ...urgentReward(save.stage), gold: Math.floor(urgentReward(save.stage).gold * urgentGoldMul(character, save, perm.goldMul)) }}
          leftMs={urgentNow.deadline - nowTick}
          state={save.urgent}
          now={nowTick}
          day={urgentDay}
          canStart={battlePhase === "combat" && !chesterson}
          onStart={() => startUrgent(urgentNow.kind)}
          onClose={() => setUrgentOpen(false)}
        />
      )}
      {toast && <div className="titans-toast">{toast}</div>}
      {huntHint && !toast && <div key={huntHint.key} className="hunt-hint" data-hunt-hint role="status">{huntHint.text}</div>}
      {rewardPop && !gachaSummoning && !gachaReveal && (
        <div key={rewardPop.key} className={`reward-pop tone-${rewardPop.tone}`} role="status">
          {rewardPop.icon && <img className="reward-pop-icon" src={assetUrl(rewardPop.icon)} alt="" aria-hidden="true" />}
          <small>{rewardPop.kicker}</small>
          <b>{rewardPop.title}</b>
          {rewardPop.detail && <em>{rewardPop.detail}</em>}
        </div>
      )}

      {/* 새 동료 소개 (2026-11-16) — 처음 얻은 영웅 이상. 누르면 다음 · '모두 넘기기' 한 번이면 끝 */}
      {allyShowcase && (() => {
        const id = allyShowcase.ids[allyShowcase.at];
        const h = HEROES.find((x) => x.id === id);
        if (!h) return null;
        const tier = ALLY_RARITY[id];
        const sig = allySignature(id);
        const left = allyShowcase.ids.length - allyShowcase.at - 1;
        return (
          <div key={id} className={`ally-showcase tier-${tier}`} data-tier={tier} data-ally={id} role="dialog" aria-label={`새 동료 ${TIER_LABEL[tier]} ${h.name}`} onClick={nextAllyShowcase}>
            <CloseX onClose={nextAllyShowcase} />
            <i className="ally-showcase-rays" aria-hidden="true" />
            <GachaFx tier={tier} phase="reveal" />
            <div className="ally-showcase-stage">
              <span className="ally-showcase-new">새 동료</span>
              <span className="ally-showcase-art"><i className="ally-showcase-floor" aria-hidden="true" /><AllyArt id={id} /></span>
              <em className="tier-chip" data-tier={tier}>{TIER_LABEL[tier]}</em>
              <strong className="ally-showcase-name">{h.name}</strong>
              <span className="ally-showcase-role">{ROLE_LABEL[ALLY_ROLE[id]]} · {ELEMENT_LABEL[ALLY_ELEMENT[id]] ?? ALLY_ELEMENT[id]}</span>
              <span className="ally-showcase-move"><b>{sig.move}</b><small>{sig.desc}</small></span>
              <span className="ally-showcase-next">{left > 0 ? `눌러서 다음 · ${left}명 더` : "눌러서 닫기"}</span>
            </div>
            {left > 0 && <button type="button" className="ally-showcase-skip" onClick={(e) => { e.stopPropagation(); setAllyShowcase(null); }}>모두 넘기기</button>}
          </div>
        );
      })()}
      {/* 소환진 (계획안 E) — 등급 예고 색(파랑 R · 보라 SR · 금 SSR)으로 1.2초 기대감을 만든 뒤 카드 공개 */}
      {gachaSummoning && (
        <div className={`gacha-reveal gacha-summoning tier-${gachaSummoning.tier.toLowerCase()}`} role="status" aria-label="소환 중 · 누르면 바로 공개" onClick={() => summonSkipRef.current?.()}>
          {/* 2026-10-16 (사용자: "가챠 이펙트 원복하고 원래 내용에 조금 더 화려하게 — 폭죽·조명 연산 이펙트") — 원래 마법진 그대로 + 뒤에 GachaFx(빛·폭죽 캔버스) */}
          <GachaFx tier={gachaSummoning.tier} phase="summon" />
          <div className="gacha-summon-circle">
            <i className="ring r1" /><i className="ring r2" /><i className="ring r3" />
            <i className="sparks" aria-hidden="true" /><i className="sparks s2" aria-hidden="true" />
            <SteppeSigil />
            <b>{gachaSummoning.count === 10 ? "10회 소환" : "소환"}</b>
            <small>{gachaSummoning.tier === "SSR" ? "전설의 기운이 감돕니다" : gachaSummoning.tier === "SR" ? "영웅의 기운" : "동료가 응답합니다"}</small>
          </div>
        </div>
      )}
      {/* 소환 연출 — 카드가 순서대로 뒤집히고 등급색으로 빛난다. 새 동료/중복 조각을 구분해 보여준다 */}
      {gachaReveal && (
        <div className={`gacha-reveal gacha-result ${gachaReveal.some((r) => TIER_RANK[r.rarity] >= TIER_RANK.SSR) ? "has-ssr" : gachaReveal.some((r) => r.rarity === "SR") ? "has-sr" : ""}`} role="dialog" aria-modal="true" aria-label="소환 결과" onClick={() => {
          // 차례로 뜨는 중이면 첫 탭은 모두 공개(카드당 0.18초), 다 떴으면 닫기
          if (!gachaRevealAll && Date.now() - gachaRevealAtRef.current < gachaReveal.length * 180 + 300 + (gachaReveal.length >= GACHA_LAST_COUNT ? GACHA_LAST_PAUSE_MS : 0)) {
            if (gachaBestSfxRef.current) { window.clearTimeout(gachaBestSfxRef.current); gachaBestSfxRef.current = 0; sfxRelicReveal(gachaReveal[gachaReveal.length - 1].rarity); }
            setGachaRevealAll(true);
            return;
          }
          window.clearTimeout(gachaBestSfxRef.current); gachaBestSfxRef.current = 0;
          closeGachaReveal();
        }}>
          <CloseX onClose={() => { window.clearTimeout(gachaBestSfxRef.current); gachaBestSfxRef.current = 0; closeGachaReveal(); }} />
          <i className="gacha-burst" aria-hidden="true" />
          <i className="gacha-rays" aria-hidden="true" />
          <GachaFx tier={gachaReveal.map((r) => r.rarity).sort((a, b) => TIER_RANK[b] - TIER_RANK[a])[0] ?? "R"} phase="reveal" />
          <i className="gacha-light-sweep" aria-hidden="true" />
          {gachaReveal.length >= GACHA_LAST_COUNT && !gachaRevealAll && <b className="gacha-last-tease" style={{ animationDelay: `${(gachaReveal.length - 1) * 0.18}s` }} aria-hidden="true">마지막 한 장…!</b>}
          <div className={`gacha-reveal-grid count-${gachaReveal.length} ${gachaRevealAll ? "reveal-all" : ""}`} onClick={(e) => e.stopPropagation()}>
            {gachaReveal.map((r, i) => {
              const h = HEROES.find((x) => x.id === r.id)!;
              const lastCard = gachaReveal.length >= GACHA_LAST_COUNT && i === gachaReveal.length - 1;
              return (
                <div key={`${r.id}-${i}`} data-ally={r.id} className={`gacha-card rarity-${r.rarity.toLowerCase()} ${r.duplicate ? "dup" : "new"} ${r.duplicate && (() => { const st = Math.max(1, character.allyStars[r.id] ?? 1); const need = shardCostToNext(r.id, st); return need !== null && (character.allyShards[r.id] ?? 0) >= need; })() ? "dup-ready-card" : ""} ${gachaFocus === i ? "is-focus" : ""} ${lastCard ? "is-last" : ""}`} style={{ "--flip-delay": `${i * 0.18 + (lastCard ? GACHA_LAST_PAUSE_MS / 1000 : 0)}s`, animationDelay: `${i * 0.18}s` } as CSSProperties}
                  role="button" tabIndex={0} aria-label={`${RARITY_LABEL[r.rarity]} ${h.name}`} title={`${RARITY_LABEL[r.rarity]}(${r.rarity}) · ${ROLE_LABEL[ALLY_ROLE[h.id]]} · ${h.feature}`}
                  onMouseEnter={() => setGachaFocus(i)} onClick={() => setGachaFocus((f) => (f === i ? null : i))} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setGachaFocus(i); } }}>
                  <div className="gacha-card-inner">
                    <div className="gacha-card-back"><i className="gacha-back-sigil" aria-hidden="true" /><i className="gacha-back-glow" aria-hidden="true" /></div>
                    <div className="gacha-card-front">
                      {/* 카드 머리 한 줄: 등급 · (잠금) — 2026-10-23 아이폰 캡처: 잠금 "🔒 S10" 이 등급 표를 덮었고 ★ 가 잘렸다. 자세한 건 카드를 누르면 설명 패널 */}
                      <span className="gacha-card-head">
                        <em className="gacha-rarity-badge" style={{ "--rc": RARITY_COLOR[r.rarity] } as CSSProperties}>{TIER_LABEL[r.rarity]}{r.pickup && <i className="pickup">픽업</i>}</em>
                        {!canFieldAlly(h.id, h.unlockStage, fieldCeiling, character.claimedRewards) && <i className="gacha-lock" title={`STAGE ${h.unlockStage} 지역을 개척해야 출전`} aria-label={`STAGE ${h.unlockStage} 개척 후 출전`}><LockIcon /></i>}
                      </span>
                      <span className="gacha-art"><AllyArt id={r.id} />{r.rarity !== "R" && <i className="gacha-sparkles" aria-hidden="true">{Array.from({ length: r.rarity === "SSR" ? 8 : 4 }, (_, k) => <i key={k} />)}</i>}
                      </span>
                      <b>{h.name.split(" ").slice(-1)[0]}</b>
{r.duplicate && (() => {
                        // 중복은 재료 — 다음 성급까지 조각이 얼마나 찼는지 (2026-10-22 아처 키우기 6번). 같은 동료가 뒤에 또 나오면 그 몫은 빼고 차례로 찬다
                        const later = gachaReveal.slice(i + 1).filter((x) => x.id === r.id && x.duplicate).reduce((a, x) => a + x.shards, 0);
                        const have = Math.max(0, (character.allyShards[r.id] ?? 0) - later);
                        const st = Math.max(1, character.allyStars[r.id] ?? 1);
                        const need = shardCostToNext(r.id, st);
                        if (need === null) return <em className="dup-progress max" title={`★${st} 최대`} aria-label={`★${st} 최대`}><i className="dup-bar"><i style={{ width: "100%" }} /></i></em>;
                        const ready = have >= need;
                        return (
                          // 작은 카드(10연 · 360px 폭은 그림 칸 45×40)에서 글자 판이 비버를 다 가렸다 — 그림 위에는 얇은 막대만, 승급 가능이면 작은 ★ 표만. 숫자는 title · 설명 패널
                          <em className={`dup-progress ${ready ? "ready" : ""}`} title={ready ? `★${st + 1} 승급 가능` : `★${st + 1}까지 ${have}/${need}`} aria-label={ready ? `★${st + 1} 승급 가능` : `★${st + 1}까지 ${have}/${need}`}>
                            <i className="dup-bar"><i style={{ width: `${Math.min(100, (have / need) * 100)}%` }} /></i>
                          </em>
                        );
                      })()}
                      <small>{r.duplicate ? `조각 +${r.shards}` : "새 동료!"}</small>
                    </div>
                  </div>
                  {/* 데스크톱 말풍선 (2026-10-14 보완): hover 가 되는 기기에서만 CSS 로 보인다 — 탭 기기는 아래 설명 패널 */}
                  <span className="gacha-tip" role="tooltip">
                    <b style={{ color: RARITY_COLOR[r.rarity] }}>{RARITY_LABEL[r.rarity]} {r.rarity}</b> {h.name}
                    <small>{ROLE_LABEL[ALLY_ROLE[h.id]]} · {ELEMENT_LABEL[ALLY_ELEMENT[h.id]]} · {h.attackType}</small>
                    <small>{h.feature}</small>
                    <AllySigInfo hero={h} compact />
                    <small>전투력 {formatPower(h.baseDps)} · ★{STAR_CAP[r.rarity]} (×{STAR_MULT[STAR_CAP[r.rarity]]}) · 중복 조각 +{GACHA.dupeShards[r.rarity]}</small>
                  </span>
                </div>
              );
            })}
            {/* 설명 패널 — 탭/마우스 오버한 카드. 등급이 능력치에 어떻게 닿는지(성급 상한·중복 조각·파견 조각·고유 특성) */}
            {(() => {
              const r = gachaFocus !== null ? gachaReveal[gachaFocus] : null;
              const h = r ? HEROES.find((x) => x.id === r.id) : null;
              if (!r || !h) return <p className="gacha-detail gacha-detail-hint">카드를 누르면 등급, 역할, 특성이 보입니다</p>;
              const feat = ALLY_FEATURES[r.id as keyof typeof ALLY_FEATURES];
              const dupe = GACHA.dupeShards[r.rarity];
              const expMul = { N: 0.75, R: 1, SR: 1.5, SSR: 2, UR: 2.5, LR: 3 }[r.rarity];
              return (
                <div className={`gacha-detail rarity-${r.rarity.toLowerCase()}`} onClick={(e) => e.stopPropagation()}>
                  <b><em style={{ color: RARITY_COLOR[r.rarity] }}>{RARITY_LABEL[r.rarity]} {r.rarity}</em> {h.name}</b>
                  <small>{h.role} · {ROLE_LABEL[ALLY_ROLE[h.id]]} · {ELEMENT_LABEL[ALLY_ELEMENT[h.id]]} 속성 · {h.attackType}</small>
                  <p>{h.feature}{feat ? ` · 고유 특성 「${feat.label}」 ${feat.desc}` : ""}</p>
                  <AllySigInfo hero={h} />
                  <ul>
                    <li>기본 전투력 <b>{formatPower(h.baseDps)}</b></li>
                    <li>성급 상한 <b>★{STAR_CAP[r.rarity]}</b> (최대 ×{STAR_MULT[STAR_CAP[r.rarity]]})</li>
                    <li>중복 조각 <b>+{dupe}</b> · 파견 조각 <b>×{expMul}</b></li>
                    {/* 중복은 재료 — 지금 조각으로 다음 성급까지, 오르면 피해 배율 전 → 후 (2026-10-22 아처 키우기 6번) */}
                    {r.duplicate && (() => {
                      const st = Math.max(1, character.allyStars[r.id] ?? 1);
                      const need = shardCostToNext(r.id, st);
                      const have = character.allyShards[r.id] ?? 0;
                      return need === null
                        ? <li>성급 <b>★{st} 최대</b></li>
                        : <li className={have >= need ? "dup-ready" : ""}>★{st + 1} 조각 <b>{have}/{need}</b> · 피해 <b>×{STAR_MULT[st]} → ×{STAR_MULT[st + 1]}</b>{have >= need && ALLIES_ON ? " · 동료 탭에서 승급" : ""}</li>;
                    })()}
                    {!canFieldAlly(h.id, h.unlockStage, fieldCeiling, character.claimedRewards) && <li className="warn">STAGE {h.unlockStage} 지역을 나담 활쏘기로 열어야 출전</li>}
                    {canFieldAlly(h.id, h.unlockStage, fieldCeiling, character.claimedRewards) && trialDpsMul(h, trialCeiling(fieldCeiling, save.bestStage)) < 1 && <li className="trial">체험 출전 · 피해 ×{trialDpsMul(h, trialCeiling(fieldCeiling, save.bestStage)).toFixed(2)}(STAGE {h.unlockStage} 개척 시 제 힘)</li>}
                  </ul>
                </div>
              );
            })()}
            <button type="button" className="cta gacha-close" onClick={() => { window.clearTimeout(gachaBestSfxRef.current); gachaBestSfxRef.current = 0; closeGachaReveal(); setGachaFocus(null); }}>확인</button>
          </div>
        </div>
      )}

      {/* 확률 공시 — 게임산업법 확률형 아이템 표시. 풀·등급·동료별 확률·천장·보장 규칙 */}
      {expeditionSendPop && (
        <div key={expeditionSendPop.seq} className="expedition-send-pop" role="status" aria-live="polite" onClick={() => setExpeditionSendPop(null)}>
          <div className="expedition-send-card">
            <div className="expedition-send-road" aria-hidden="true">
              <span className="expedition-send-walker"><AllyArt id={expeditionSendPop.allyId} skin={character.equippedAllySkins[expeditionSendPop.allyId]} /></span>
              <i className="expedition-send-dust" />
            </div>
            <b>{HEROES.find((h) => h.id === expeditionSendPop.allyId)?.name ?? "동료"} 파견 출발!</b>
            <small>{expeditionSendPop.hours}시간 뒤 조각 · 강화석을 들고 돌아와요</small>
          </div>
        </div>
      )}
      {/* 문서 끝(body)에 띄운다 — 사냥터 안 층(stacking context)에 있으면 App 의 첫 접속 출석 창 아래에 깔렸다 */}
      {rebalanceInfo && createPortal(
        <div className="relic-draw-modal rebalance-modal" role="dialog" aria-modal="true" aria-label="동료 밸런스 조정 안내" onClick={() => setRebalanceInfo(null)}>
          <div className="relic-draw-card" onClick={(e) => e.stopPropagation()}>
            <CloseX onClose={() => setRebalanceInfo(null)} />
            <b>동료 밸런스 조정</b>
            <p className="rebalance-lead">오리온, 새 동료의 힘과 강화 비용을 낮췄습니다. 키운 동료는 예전 힘 이상이 되도록 레벨을 올렸습니다.</p>
            <ul className="rebalance-list">
              {rebalanceInfo.changes.slice(0, 6).map((c) => (
                <li key={c.id}><span>{HEROES.find((h) => h.id === c.id)?.name ?? c.id}</span><b>Lv.{c.from} → Lv.{c.to}</b></li>
              ))}
              {rebalanceInfo.changes.length > 6 && <li><span>외 {rebalanceInfo.changes.length - 6}명</span><b /></li>}
            </ul>
            {rebalanceInfo.gold > 0 && <p className="rebalance-gold"><CurrencyIcon kind="gold" /> 남은 골드 {formatGold(rebalanceInfo.gold)} 돌려받음</p>}
            <button type="button" className="cta" onClick={() => setRebalanceInfo(null)}>확인</button>
          </div>
        </div>,
        document.body,
      )}
      {/* 유물 소환진 (2026-10-28) — 동료 소환진 판을 그대로(등급색 · GachaFx) · 글만 유물 */}
      {relicSummoning && (
        <div className={`gacha-reveal gacha-summoning relic-summoning tier-${relicSummoning.tier.toLowerCase()}`} role="status" aria-label="유물 뽑는 중 · 누르면 바로 공개" onClick={() => summonSkipRef.current?.()}>
          <GachaFx tier={relicSummoning.tier} phase="summon" />
          <div className="gacha-summon-circle">
            <i className="ring r1" /><i className="ring r2" /><i className="ring r3" />
            <i className="sparks" aria-hidden="true" /><i className="sparks s2" aria-hidden="true" />
            <SteppeSigil />
            <b>{relicSummoning.count >= 10 ? "유물 10회" : "유물 뽑기"}</b>
            <small>{TIER_RANK[relicSummoning.tier] >= TIER_RANK.UR ? "오래된 힘이 깨어납니다" : TIER_RANK[relicSummoning.tier] >= TIER_RANK.SSR ? "전설의 유물이 빛납니다" : "유물이 응답합니다"}</small>
          </div>
        </div>
      )}
      {relicDrawResult && (
        <div className={`relic-draw-modal relic-draw-reveal best-${(relicDrawResult.map((id) => relicDef(id).tier).sort((x, y) => TIERS.indexOf(y) - TIERS.indexOf(x))[0] ?? "N").toLowerCase()}`} role="dialog" aria-modal="true" aria-label="유물 뽑기 결과" onClick={() => setRelicDrawResult(null)}>
          <GachaFx tier={relicDrawResult.map((id) => relicDef(id).tier).sort((x, y) => TIERS.indexOf(y) - TIERS.indexOf(x))[0] ?? "N"} phase="reveal" />
          <div className="relic-draw-card" onClick={(e) => e.stopPropagation()}>
            <CloseX onClose={() => setRelicDrawResult(null)} />
            <b>유물 조각 {relicDrawResult.length}개</b>
            <div className="relic-draw-grid">
              {[...new Set(relicDrawResult)].sort((x, y) => TIERS.indexOf(relicDef(y).tier) - TIERS.indexOf(relicDef(x).tier)).map((id, k) => {
                const n = relicDrawResult.filter((x) => x === id).length;
                const stars = relicStars(character.relics, id);
                return (
                  <div key={id} className={`relic-draw-item relic-outline rarity-${relicDef(id).tier.toLowerCase()}`} data-relic={id} data-tier={relicDef(id).tier} style={{ animationDelay: `${k * 90}ms` } as CSSProperties}>
                    <RelicIcon id={id} />
                    <span>{relicDef(id).name}</span>
                    <small>조각 +{n} · {stars >= 1 ? "★".repeat(stars) : "★ 없음"} · {relicUpgradable(character.relics, character.relicSpare, id) ? "강화 가능" : stars >= RELIC_MAX_STAR ? "최대 ★5" : `재료 ${Math.min(character.relicSpare[id] ?? 0, RELIC_SHARDS_PER_STAR)}/${RELIC_SHARDS_PER_STAR}`}</small>
                  </div>
                );
              })}
            </div>
            <button type="button" className="cta" onClick={() => setRelicDrawResult(null)}>확인</button>
          </div>
        </div>
      )}
      {/* 스킬 소환진 · 공개 (2026-10-28) — 유물 · 동료 소환과 같은 판(등급색 · GachaFx) · 글만 스킬 */}
      {skillSummoning && (
        <div className={`gacha-reveal gacha-summoning relic-summoning skill-summoning tier-${skillSummoning.tier.toLowerCase()}`} role="status" aria-label="스킬 뽑는 중 · 누르면 바로 공개" onClick={() => summonSkipRef.current?.()}>
          <GachaFx tier={skillSummoning.tier} phase="summon" />
          <div className="gacha-summon-circle">
            <i className="ring r1" /><i className="ring r2" /><i className="ring r3" />
            <i className="sparks" aria-hidden="true" /><i className="sparks s2" aria-hidden="true" />
            <SteppeSigil />
            <b>{skillSummoning.count >= 10 ? "스킬 10회" : "스킬 뽑기"}</b>
            <small>{TIER_RANK[skillSummoning.tier] >= TIER_RANK.UR ? "전설의 비기가 깨어납니다" : TIER_RANK[skillSummoning.tier] >= TIER_RANK.SSR ? "숨은 기술이 빛납니다" : "기술이 응답합니다"}</small>
          </div>
        </div>
      )}
      {skillDrawResult && (() => {
        const best = skillDrawResult.map((id) => SKILL_TIER[id]).sort((x, y) => TIERS.indexOf(y) - TIERS.indexOf(x))[0] ?? "N";
        return (
          <div className={`relic-draw-modal relic-draw-reveal skill-draw-reveal best-${best.toLowerCase()}`} role="dialog" aria-modal="true" aria-label="스킬 뽑기 결과" onClick={() => setSkillDrawResult(null)}>
            <GachaFx tier={best} phase="reveal" />
            <div className="relic-draw-card" onClick={(e) => e.stopPropagation()}>
              <CloseX onClose={() => setSkillDrawResult(null)} />
              <b>스킬 카드 {skillDrawResult.length}장</b>
              <div className="relic-draw-grid">
                {[...new Set(skillDrawResult)].sort((x, y) => TIERS.indexOf(SKILL_TIER[y]) - TIERS.indexOf(SKILL_TIER[x])).map((id, k) => {
                  const n = skillDrawResult.filter((x) => x === id).length;
                  const learned = save.skillInventory.learned.includes(id);
                  return (
                    <div key={id} className={`relic-draw-item relic-outline skill-draw-item rarity-${SKILL_TIER[id].toLowerCase()}`} data-skill={id} data-tier={SKILL_TIER[id]} style={{ animationDelay: `${k * 90}ms` } as CSSProperties}>
                      <SkillIcon id={id} size={44} />
                      <span>{SKILLS.find((x) => x.id === id)?.name}</span>
                      <small>카드 +{n} · {learned ? `Lv.${save.skillInventory.levels[id] ?? 1} · 소진해 Lv 올리기` : "새 스킬 · 카드로 학습"}</small>
                    </div>
                  );
                })}
              </div>
              <button type="button" className="cta" onClick={() => setSkillDrawResult(null)}>확인</button>
            </div>
          </div>
        );
      })()}
      {showGachaRates && (
        <div className="gacha-reveal gacha-rates" role="dialog" aria-modal="true" aria-label="소환 확률 공시" onClick={() => setShowGachaRates(false)}>
          <div className="gacha-rates-sheet" onClick={(e) => e.stopPropagation()}>
            <CloseX onClose={() => setShowGachaRates(false)} />
            <strong>소환 · 뽑기 확률 공시</strong>
            {/* 2026-10-28 (사용자: "확률공시 요약 및 가독성 좋게") — 한 문단에 다 적던 것을 ① 등급 요약 칸 ② 규칙 줄 ③ 등급별로 접은 동료 표로 */}
            <small className="rates-sub">뽑기 Lv.{summonLv} · 누적 {character.gachaPulls}회 · 스테이지 해금 없음(상점 전용 동료만 제외)</small>
            <ul className="rates-tier-grid" aria-label="등급별 확률 요약">
              {TIERS.map((t) => {
                const n = gacha.entries.filter((e) => e.rarity === t).length;
                return <li key={t} className={`rarity-${t.toLowerCase()}`}><b style={{ color: RARITY_COLOR[t] }}>{TIER_LABEL[t]}</b><strong>{(gacha.bandRate[t] * 100).toFixed(2)}%</strong><small>{n}명{n ? ` · 각 ${((gacha.bandRate[t] / n) * 100).toFixed(t === "LR" || t === "UR" ? 3 : 2)}%` : ""}</small></li>;
              })}
            </ul>
            <ul className="rates-rules">
              <li><b>천장</b> 전설 이상 없이 {GACHA.pityLimit}회째는 전설 이상 확정 · 지금 {Math.min(GACHA.pityLimit, character.gachaPity)}회</li>
              <li><b>초월 천장</b> 초월 없이 {GACHA.lrPityLimit}회째는 초월 확정 · 지금 {character.gachaLrPity}회</li>
              <li><b>10회 소환</b> 영웅(SR) 이상 1명 보장 · 첫 10회는 전설 1명 확정</li>
              <li><b>픽업</b> 전설 이상 {gacha.pickups.length}명 · 같은 등급 안에서 2배 · {gacha.rotationDaysLeft}일 뒤 교대</li>
              <li><b>중복</b> 조각 {TIERS.map((t) => `${TIER_LABEL[t]} ${GACHA.dupeShards[t]}`).join(" · ")}</li>
              <li><b>뽑기 레벨</b> 누적 {SUMMON_LEVEL_PULLS.join(" · ")}회에 오르고 높은 등급 확률이 오릅니다</li>
            </ul>
            {TIERS.slice().reverse().map((t) => {
              const rows = rateTable(gacha).filter((r) => r.rarity === t);
              if (!rows.length) return null;
              return (
                <details key={t} className={`rates-tier rarity-${t.toLowerCase()}`} open={t === "LR" || t === "UR"}>
                  <summary><b style={{ color: RARITY_COLOR[t] }}>{TIER_LABEL[t]}</b> {rows.length}명 · 합 {(gacha.bandRate[t] * 100).toFixed(2)}%</summary>
                  <table>
                    <tbody>
                      {rows.map((row) => (
                        <tr key={row.id}>
                          <td>{HEROES.find((h) => h.id === row.id)?.name}{row.pickup ? " (픽업)" : ""}</td>
                          <td>{row.percent}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </details>
              );
            })}
            {/* 유물 · 스킬 뽑기도 한 창에서 (2026-10-28, 사용자 아쉬운 점 "확률 공시 창") — 재화별 등급 합은 머리줄, 펼치면 하나하나. 지금 보유로 빠진 것은 '완성 · 제외' */}
            <strong className="rates-more-head">유물 · 스킬 뽑기 확률</strong>
            {RELIC_BANNERS.map((b) => {
              const merged = relicMerged(character.relics, character.relicSpare);
              const rates = relicDrawRates(merged, b);
              const tr = relicBannerTierRates(merged, b);
              const tiers = TIERS.filter((t) => (RELIC_BANNER_RATES[b][t] ?? 0) > 0);
              return (
                <details key={`relic-${b}`} className="rates-tier rates-other" data-rates={`relic-${b}`}>
                  <summary><b>유물 · {RELIC_BANNER_LABEL[b]}</b> {tiers.map((t) => `${TIER_LABEL[t]} ${((tr[t] ?? 0) * 100).toFixed(1)}%`).join(" · ")}</summary>
                  <table><tbody>{rates.filter((x) => tiers.includes(relicDef(x.id).tier)).map((x) => <tr key={x.id}><td>{TIER_LABEL[relicDef(x.id).tier]} · {relicDef(x.id).name}</td><td>{x.rate > 0 ? `${(x.rate * 100).toFixed(2)}%` : relicNoGain(merged, x.id) ? "상한 · 제외" : "완성 · 제외"}</td></tr>)}</tbody></table>
                </details>
              );
            })}
            {SKILL_BANNERS.map((b) => {
              const rates = skillDrawRates(save.skillInventory, b);
              const tr = skillBannerTierRates(save.skillInventory, b);
              const tiers = TIERS.filter((t) => (SKILL_BANNER_RATES[b][t] ?? 0) > 0);
              return (
                <details key={`skill-${b}`} className="rates-tier rates-other" data-rates={`skill-${b}`}>
                  <summary><b>스킬 · {SKILL_BANNER_LABEL[b]}</b> {tiers.map((t) => `${TIER_LABEL[t]} ${((tr[t] ?? 0) * 100).toFixed(1)}%`).join(" · ")}</summary>
                  <table><tbody>{rates.filter((x) => tiers.includes(SKILL_TIER[x.id])).map((x) => <tr key={x.id}><td>{TIER_LABEL[SKILL_TIER[x.id]]} · {SKILLS.find((y) => y.id === x.id)?.name}</td><td>{x.rate > 0 ? `${(x.rate * 100).toFixed(2)}%` : "완성 · 제외"}</td></tr>)}</tbody></table>
                </details>
              );
            })}
            <button type="button" className="cta" onClick={() => setShowGachaRates(false)}>닫기</button>
          </div>
        </div>
      )}

      {coach && (
        <button
          ref={coachRef}
          type="button"
          className={`coach-bubble coach-${coach.target}${coachAnchor ? " coach-above-upgrade" : ""}`}
          style={coachAnchor ? ({ right: `${coachAnchor.right}px`, bottom: `${coachAnchor.bottom}px`, "--coach-arrow-right": `${coachAnchor.arrowRight}px` } as CSSProperties) : undefined}
          onClick={() => {
            dismissCoach(coach.id);
            const pulse = (sel: string) => {
              const el = document.querySelector<HTMLElement>(sel);
              if (!el) return false;
              el.classList.add("coach-pulse");
              window.setTimeout(() => el.classList.remove("coach-pulse"), 2400);
              return true;
            };
            if (coach.target === "sword") {
              if (bestUpgrade) { doBestUpgrade(); return; }
              if (coachAnchor && pulse(".titans-field .hud-best-upgrade")) return;
              if (tab !== "smithy" || smithyTab !== "enhance") openSmithy("enhance"); else pulse(".equipment-training-card button");
            }
            if (coach.target === "heroes") { if (tab !== "heroes") setTab("heroes"); else pulse('[data-ally="mia"] .ally-card-actions button'); }
          }}
        >
          <span className="coach-arrow-icon" aria-hidden="true">▼</span>
          {coach.target === "heroes" && tab === "heroes" ? "스카우트 미아 카드의 소환 버튼을 누르세요" : coach.target === "sword" && tab === "smithy" && !coachAnchor ? "무기 숙련의 훈련 버튼을 누르세요" : coach.text}
        </button>
      )}

      {idleReport && idleReportOpen && (
        <IdleReturnModal
          result={idleReport.result}
          drops={idleReport.drops}
          stage={idleReport.stage}
          bottleneck={idleReport.bottleneck}
          onClaim={() => claimIdle()}
          onGoContent={(content) => claimIdle(() => openContent(content))}
          adOption={(() => { const a = rewardedAvailability(character, "idleDouble", new Date().toLocaleDateString("sv-SE")); return a === "none" ? null : a; })()}
          adBusy={adBusy}
          onClaimDouble={() => void watchAd("idleDouble", () => claimIdle(undefined, 2))}
          patronOption={(() => {
            const pv = patronPreview(character, idleReport.result.seconds + idleReport.result.wastedSeconds, idleReport.result.wastedSeconds, idleReport.result.gold, idleReport.result.seconds);
            return pv ? { ...pv, price: (() => { const p = STORE_PRODUCTS.find((x) => x.id === "patron-30d"); return p ? priceLabel(p) : "₩5,500"; })(), busy: claimingProduct !== null } : null;
          })()}
          onBuyPatron={() => void buyPaidProduct("patron-30d")}
        />
      )}

      {karaburanRescue && (
        <KaraburanRescue onDone={() => {
          void updateCharacterProgress(userHash, (cur) => (cur.claimedRewards.includes(KARABURAN_SEEN) ? cur : { ...cur, redGems: cur.redGems + KARABURAN_GEMS, claimedRewards: [...cur.claimedRewards, KARABURAN_SEEN] }))
            .then((next) => { setCharacter(next); setRedGems(next.redGems); });
          flash("끝없는 천탑에서 카라부란을 쫓아요", 3000);
        }} />
      )}
      {herdOpen && (
        <HerdRun mode={herdMode} character={character.activeCharacter || "default"} herd={character.herd} day={dateKey()} killGold={killGold(save.stage, false, false)} pets={character.pets} petStages={character.petStages} activePet={character.activePet} activeMount={character.activeMount} commit={herdCommit} onClose={() => setHerdOpen(false)} areaIndex={character.pioneeredArea} />
      )}
      {vipModalOpen && (() => {
        const vs = vipStatus(vip);
        const claimTier = async (level: number) => {
          const tier = VIP_TIERS.find((t) => t.level === level);
          if (!tier || vs.level < level || vip.claimedLevels.includes(level)) return;
          const nextVip = markVipClaimed(userHash, level);
          setVip(nextVip);
          const updated = await updateCharacterProgress(userHash, (cur) => ({
            ...cur,
            redGems: cur.redGems + tier.reward.gems,
            enhancementMaterials: cur.enhancementMaterials + tier.reward.materials,
            sharedCoins: cur.sharedCoins + tier.reward.silver,
          }));
          setCharacter(updated);
          setRedGems(updated.redGems);
          sfxSlotUnlock();
          flash(`VIP Lv.${level} 보상 수령! 보석 +${tier.reward.gems} · 강화석 +${tier.reward.materials} · 은화 +${tier.reward.silver}`, 2800);
        };
        return (
          <div className="inbox-backdrop vip-backdrop" role="presentation" onClick={() => setVipModalOpen(false)}>
            <section className="vip-modal" role="dialog" aria-modal="true" aria-label="VIP 등급 혜택" onClick={(e) => e.stopPropagation()}>
              <CloseX onClose={() => setVipModalOpen(false)} />
              <div className="vip-head">
                <img src={assetUrl("ui/shop/vip-crown.png")} alt="" aria-hidden="true" />
                <div>
                  <strong>VIP Lv.{vs.level} <em>{vs.title}</em></strong>
                  <small>누적 결제 ₩{vs.spendKrw.toLocaleString()} · 사냥 골드 영구 +{vs.goldBonusPct}%</small>
                  <div className="vip-bar"><i style={{ width: `${vs.pct}%` }} /></div>
                  <small className="vip-next">{vs.nextNeed ? `다음 VIP Lv.${vs.level + 1}까지 ₩${vs.remainKrw.toLocaleString()}` : "최고 VIP 등급 달성!"}</small>
                </div>
              </div>
              <div className="vip-tier-list">
                {VIP_TIERS.map((t) => {
                  const unlocked = vs.level >= t.level;
                  const claimed = vip.claimedLevels.includes(t.level);
                  return (
                    <div key={t.level} className={`vip-tier-row ${unlocked ? "is-unlocked" : ""} ${claimed ? "is-claimed" : ""}`}>
                      <div className="vip-tier-info">
                        <b>VIP Lv.{t.level} · {t.title}</b>
                        <small>누적 ₩{t.needKrw.toLocaleString()} · 골드 +{t.goldBonusPct}%</small>
                        <em>보석 +{t.reward.gems} · 강화석 +{t.reward.materials} · 은화 +{t.reward.silver}</em>
                      </div>
                      {claimed ? (
                        <span className="vip-btn-done">수령 완료</span>
                      ) : unlocked ? (
                        <button type="button" className="vip-btn-claim" onClick={() => void claimTier(t.level)}>받기</button>
                      ) : (
                        <button type="button" className="vip-btn-shop" onClick={() => { setVipModalOpen(false); setPremiumCategory("package"); setTab("premium"); }}>충전 ›</button>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        );
      })()}
      {gateNotice && (
        <AreaGateModal
          pioneeredArea={character.pioneeredArea}
          onGoNadam={() => {
            setGateNotice(false);
            onOpenContent("nadam");
          }}
          onDismiss={() => setGateNotice(false)}
        />
      )}
    </div>
  );
}

/**
 * 몬스터 기질 (2026-10-16) — 스테이지로 정해지는 의사난수. 같은 스테이지는 늘 같고, 스테이지마다 달라 긴장감이 생긴다.
 *   pace 공격 간격 배수 0.75~1.3 · combo 연속 공격 확률 0~0.45 · feint 헛손질 확률 0~0.22
 *   style 덤비는 모양(lunge 앞으로 · leap 뛰어올라 내리찍기 · slam 내려치기 · dash 길게 돌진) · wander 어슬렁 폭(px) · counter 맞으면 되받아칠 확률 0.06~0.18
 * 대장은 더 사납게(연속 공격 +0.15, 간격 ×0.9).
 */
export function monsterTemper(stage: number, boss: boolean): { pace: number; combo: number; feint: number; style: "lunge" | "leap" | "slam" | "dash"; wanderX: number; wanderY: number; counter: number } {
  let h = Math.imul(stage + 7, 2654435761) ^ (boss ? 0x9e3779b9 : 0);
  const r = () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
  const styles = ["lunge", "leap", "slam", "dash"] as const;
  return {
    pace: (0.75 + r() * 0.55) * (boss ? 0.9 : 1),
    combo: Math.min(0.6, r() * 0.45 + (boss ? 0.15 : 0)),
    feint: r() * 0.22,
    style: styles[Math.floor(r() * styles.length)],
    wanderX: 4 + Math.round(r() * 10),
    wanderY: Math.round(r() * 6),
    counter: 0.06 + r() * 0.12 + (boss ? 0.06 : 0),   // 맞을 때마다 되받아칠 확률 — 아군 타격이 초당 여러 번이라 작게
  };
}

/** 지갑 숫자 — 굴러가는 애니메이션(프레임마다 상태 변경)이 화면 전체를 다시 그리지 않게 자기 칸에 가둔다 (2026-11-02) */
/** 대장 3택 제한 시간(초) — 2026-12-09 3 → 10 */
const BOSS_PICK_SEC = 10;
/** 방 전투 카드를 여는 방(처치 수) · 방 카드로 고른 강화 표시(huntMods.lastPickStage) — 위 roomPick 주석 */
// 표식은 저장 손질(normalizeHuntMods: lastPickStage 0~1e9)을 지나도 남아야 한다 — -1 은 0 으로 잘려 새로 고침 뒤 못 알아봤다. 실제 층은 1e9 에 닿지 않는다
const ROOM_PICK_AT = [3, 6, 9], ROOM_PICK_MARK = 1e9;

/** 골드 +N / −N 이 지갑 옆에 잠깐 떠오른다 (2026-12-09 자체평가 "돈을 쓰고 모으는 맛이 없다"). 0.6초마다 묶어 한 번 — 처치마다 뜨면 어지럽다 */
function GoldDelta({ value }: { value: number }) {
  const prev = useRef(value), acc = useRef(0), timer = useRef(0), anchor = useRef<HTMLElement>(null);
  const [pop, setPop] = useState<{ n: number; key: number; x: number; y: number } | null>(null);
  useEffect(() => {
    const d = value - prev.current;
    prev.current = value;
    // 테스트 재화 다시 채움(999T) · 불러오기 같은 큰 뜀은 세지 않는다
    if (d === 0 || (QA_BUILD && value === QA_GOLD_AMOUNT) || Math.abs(d) > Math.max(1e6, Math.abs(value) * 0.5 + 1)) return;
    acc.current += d;
    if (timer.current) return;
    timer.current = window.setTimeout(() => {
      timer.current = 0;
      const n = Math.round(acc.current);
      acc.current = 0;
      // 상단 배너("다음 열림") · 스테이지 줄과 겹치지 않도록 배너 아래 빈 띠에 띄운다. 토스트나 보스 배너가 겹치면 생략
      const hp = document.querySelector(".titans-field .titans-hp")?.getBoundingClientRect();
      const r = anchor.current?.parentElement?.getBoundingClientRect();
      const toastUp = !!document.querySelector(".titans-toast");
      const partyHpUp = !!document.querySelector(".titans-field .titans-party-hp");
      if (n !== 0 && !toastUp) {
        if (hp && hp.height > 0 && !partyHpUp) {
          const alertEl = document.querySelector(".titans-field .battle-alert-stack > *");
          const ar = alertEl?.getBoundingClientRect();
          const gx = hp.left + hp.width * 0.5;
          const gy = Math.max(hp.bottom + 34, ar && ar.height > 0 ? ar.bottom + 6 : hp.bottom + 34);
          setPop({ n, key: Date.now(), x: gx, y: gy });
        } else if (r && (!hp || hp.height <= 0)) {
          setPop({ n, key: Date.now(), x: r.left + r.width / 2, y: r.bottom + 4 });
        }
      }
    }, 600);
  }, [value]);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return <>
    <i ref={anchor} hidden />
    {pop && createPortal(<i key={pop.key} className={`gold-delta ${pop.n > 0 ? "up" : "down"}`} style={{ left: pop.x, top: pop.y }} data-gold-delta aria-hidden="true"><small>골드 </small>{pop.n > 0 ? "+" : "−"}{formatGold(Math.abs(pop.n))}</i>, document.body)}
  </>;
}

function TweenNumber({ value, plain }: { value: number; plain?: boolean }) {
  const shown = useTween(value);
  return <>{plain ? shown.toLocaleString() : formatGold(shown)}</>;
}

type FrameUpdate = number | ((i: number) => number);
/** 주인공 프레임 번호 저장소 — useSyncExternalStore 로 HeroFrameChar 만 구독한다 */
function createFrameStore() {
  let frame = 0;
  const subs = new Set<() => void>();
  return {
    get: () => frame,
    set: (next: FrameUpdate) => {
      const v = typeof next === "function" ? next(frame) : next;
      if (v === frame) return;
      frame = v;
      subs.forEach((f) => f());
    },
    sub: (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; },
  };
}
function HeroFrameChar({ store, ride, ...props }: { store: ReturnType<typeof createFrameStore>; ride?: { art: string; action: MountAction } } & Omit<ComponentProps<typeof EquippedCharacter>, "frame">) {
  const frame = useSyncExternalStore(store.sub, store.get);
  if (!ride) return <EquippedCharacter {...props} frame={frame} />;
  // 안장 자리를 따라간다 — 값은 왼쪽 보는 원본의 칸 비율이라 뒤집고, 탈것 상자(200% 정사각, ui-polish.css) → 주인공 상자(가로 100% · 세로 200%)로 바꾼다
  const s = MOUNT_RIDE[ride.art]?.[ride.action]?.[mountFrameIndex(ride.action, frame)] ?? [0, 0, 0];
  const [sdx, sdy] = mountSeatShift(ride.art);   // 탈것마다 앉는 높이(2026-11-09)
  // 도트 팩(2026-12-09, 사용자: "탈것 애니메이션 어색") — 도트 그림을 10° 넘게 돌리면 계단이 깨져 흔들려 보인다. 기울기는 1/3 만 따라간다(오르내림은 그대로)
  const tilt = skinPixelated() ? 0.35 : 1;
  return <div className="ride-rider" style={{ transform: `translate(${-s[0] * 200 + sdx}%, ${s[1] * 100 + sdy}%) rotate(${-s[2] * tilt}deg)` }}><EquippedCharacter {...props} frame={frame} /></div>;
}
/** 탈것 — 주인공과 같은 칸 번호로 달리고 · 덤비고 · 버틴다 (2026-11-05, 사용자: "탈것을 탈 때 탄 애니메이션도 같이 공격 방어 이동 자세") */
function HeroMountLayer({ store, art, action, tier }: { store: ReturnType<typeof createFrameStore>; art: string; action: MountAction; tier?: string }) {
  const frame = useSyncExternalStore(store.sub, store.get);
  // 종 · 등급(2026-11-09) — 발밑 빛 · 불씨/눈/잎 입자(ui/mount-show.css). 영웅은 빛 없이
  return <div className="hero-mount" data-action={action} data-mount={art.replace("mount-", "")} data-tier={tier} aria-hidden="true"><i style={mountCellStyle(art, action, mountFrameIndex(action, frame))} /></div>;
}

/** 사냥터 오른쪽 아이콘 줄 그림 (2026-12-14) — 그림은 ui/huntRail.css 의 .rail-icon-<k> */
function RailIcon({ k }: { k: string }) {
  return <span className={`rail-icon rail-icon-${k}`} aria-hidden="true" />;
}
