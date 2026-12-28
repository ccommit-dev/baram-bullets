import { formatPower, unifiedPower } from "./ui/powerFormat";
import { weaponHuntLevel } from "./titans/weapons";
import { CloseX } from "./ui/CloseX";
import { HERO_ATTACK_IMPACT, heroFrames } from "./titans/spriteAnim";
import { useEffect, useMemo, useRef, useState } from "react";
import { combatPower, type CharacterProgress } from "./progression/model";
import { loadCharacterProgress, testModeEnabled, updateCharacterProgress } from "./progression/storage";
import { computeIdleYield, formatDuration, slotLevels, stageCeilingFor } from "./progression/idle";
import { resolveShadow, shadowOpponents, weekKey, type ShadowOpponent } from "./events/shadowArena";
import { formatGold, type TitanSkillId, type TitanSkillSlot } from "./titans/model";
import { loadTitansSave } from "./titans/storage";
import { randomOwnedAlly } from "./titans/allies";
import { riftEventFor, weekdayRift, weekdayRiftSchedule } from "./events/weekdayRift";
import "./events/hotTime.css";
import "./events/riftClimb.css";
import { CLIMB_DAILY_CLEARS, CLIMB_OPEN_EVENT, CLIMB_RIFT_BONUS_MAX, CLIMB_RIFT_BONUS_PER_FLOOR, climbClearsToday, climbFace, climbReward, climbRiftMult, climbStage, type ClimbState } from "./titans/riftClimb";
import { bestiaryThumb } from "./titans/bestiary";
import { HOT_TIME_WINDOWS, activeHotTime, claimableHotTime, hotTimeClaimKey, hotTimeHours, isHotTimeClaimed, nextHotTime } from "./events/hotTime";
import { JOURNAL_ENTRIES, journalRewardLabel } from "./progression/journal";
import { assetUrl } from "./asset";
import { LockIcon } from "./ui/LockIcon";
import { RewardChip, RewardIcon } from "./ui/RewardIcon";
import { AllyArt, MonsterArt } from "./titans/SpriteArt";
import { EquippedCharacter } from "./ui/EquippedCharacter";
import { huntingArea } from "./titans/model";
import { ContentIcon, type ContentIconName } from "./ui/ContentIcon";
import { sfxRiftClaim } from "./ui/sfx";
import { RiftGradeTable, RiftSeal, type RiftBase, type RiftResult } from "./events/RiftSeal";
import "./events/riftSeal.css";

type EventTab = "daily" | "rift" | "weekly" | "journal" | "season";   // 2026-10-08: 주간 도전은 weekly 탭 안으로 (탭 6 → 5)

import { grantChest } from "./economy/chests";
import { MISSION_ALL_DONE_GEMS, RIFT_SECONDS, dailyMissionsDone, dateKey, loadEventSave, msUntilDailyReset, riftAttemptsFor, saveEventSave, type EventSave } from "./events/eventSave";
import { weeklyChallenges, weeklyRewardLabel } from "./events/weekly";
import { SEASON, SEASON_PAID_SUMMARY, addSeasonXp, claimSeasonTier, claimableTiers, freeReward, normalizeSeason, paidReward, rewardLabel, seasonDaysLeft, seasonTier } from "./economy/seasonPass";
import { buyWithStore, grantPurchase, paidStoreNote, paidStoreVisible, paymentsConfigured } from "./payments/store";
import { onStorePricesChanged, priceLabel, productOnSale } from "./payments/prices";
import { ALLIES_ON } from "./progression/contentCut";
import { riftCharExp } from "./titans/characterLevel";
import { BEAT_ON } from "./beat/beatOn";

/** Derive the next reset from the same key used by eventSave, including year boundaries. */
function nextWeeklyReset(now = new Date()): Date {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const current = weekKey(now);
  while (weekKey(next) === current) next.setDate(next.getDate() + 1);
  return next;
}

/**
 * 해금된 슬롯을 전부 장착한 것으로 간주한 맵.
 * 균열은 오프라인이 아니라 즉시 정산이므로 "지금 낼 수 있는 최대 효율"로 계산한다.
 */
function unlockedEquipMap(progress: CharacterProgress): Partial<Record<TitanSkillSlot, TitanSkillId>> {
  const levels = slotLevels(progress);
  const map: Partial<Record<TitanSkillSlot, TitanSkillId>> = {};
  const skillBySlot: Record<TitanSkillSlot, TitanSkillId> = {
    starter: "strike",
    linkA: "crit",
    linkB: "clone",
    finisher: "warcry",
    passive: "steel",
  };
  (Object.keys(levels) as TitanSkillSlot[]).forEach((slot) => {
    if (levels[slot] > 0) map[slot] = skillBySlot[slot];
  });
  return map;
}

export function EventCenter({
  userHash,
  progress,
  open,
  onClose,
  onUpdated,
  initialTab,
}: {
  userHash: string;
  progress: CharacterProgress;
  open: boolean;
  onClose: () => void;
  onUpdated: (p: CharacterProgress) => void;
  /** 추천 배너·루틴 보드가 특정 탭으로 연다 */
  initialTab?: "daily" | "rift" | "weekly" | "journal" | "season";
}) {
  const [tab, setTab] = useState<EventTab>("daily");
  const [huntPower, setHuntPower] = useState<number | null>(null);
  useEffect(() => {
    if (!open) return;
    let active = true;
    void loadTitansSave(userHash).then((s) => { if (active) setHuntPower(unifiedPower(progress, s.heroes, s.equipmentTraining.weaponMastery)); });
    return () => { active = false; };
  }, [open, userHash, progress]);
  const [allTiers, setAllTiers] = useState(false);
  const [save, setSave] = useState<EventSave | null>(null);
  /** 균열 진입 차례 줄 (아래 enterRift) — 훅은 조기 return 위에 */
  const riftChainRef = useRef<Promise<void>>(Promise.resolve());
  const [riftMessage, setRiftMessage] = useState("");
  /** 핫타임 보급 받은 알림 (events/hotTime) — 토벌령 탭에 */
  const [hotMsg, setHotMsg] = useState("");
  /** 균열 계단 (titans/riftClimb.ts) — 사냥터가 올리는 값이라 열 때마다 저장에서 다시 읽는다(App 의 progress 는 사냥터 갱신을 늦게 받는다) */
  const [climb, setClimb] = useState<ClimbState>(() => progress.climb);
  useEffect(() => {
    if (!open) return;
    let alive = true;
    void loadCharacterProgress(userHash).then((p) => { if (alive) setClimb(p.climb); });
    return () => { alive = false; };
  }, [open, userHash]);
  // 열려 있는 동안 30초마다 다시 그린다 — 17:59 에 열어 둔 화면이 19시가 돼도 '19시 개방' 으로 멈춰 있지 않게
  const [, setClock] = useState(0);
  useEffect(() => {
    if (!open) return;
    const t = window.setInterval(() => setClock((c) => c + 1), 30_000);
    return () => window.clearInterval(t);
  }, [open]);
  // 스토어 가격·결제 준비가 바뀌면 시즌 패스 버튼을 다시 그린다 (payments/prices)
  const [, setStoreTick] = useState(0);
  useEffect(() => { const off = onStorePricesChanged(() => setStoreTick((t) => t + 1)); return () => { off(); }; }, []);
  const [shadowLog, setShadowLog] = useState<{ id: string; win: boolean; text: string } | null>(null);
  // 화면 전환 콘텐츠 — 균열 진입은 원정대가 균열 몬스터를 쓸어 담는 연출, 랭크 시험은 그림자와의 대결 연출
  const [riftRun, setRiftRun] = useState<{ name: string; gold: number; exp: number; materials: number; shards: number; mult: number } | null>(null);
  /** 균열 막기 한 판 (2026-12-07, events/riftSeal) — 진입 때 횟수만 쓰고, 보상은 판이 끝나 등급이 나온 뒤 준다. granted 는 두 번 주지 않게 */
  const [riftGame, setRiftGame] = useState<{ key: number; base: RiftBase } | null>(null);
  const riftPendingRef = useRef<{ base: RiftBase; granted: boolean } | null>(null);
  const [duel, setDuel] = useState<{ rank: number; name: string; title: string; win: boolean; playerRoll: number; opponentRoll: number; bonus: number; silver: number } | null>(null);

  useEffect(() => {
    void loadEventSave(userHash).then(setSave);
  }, [userHash, open]);

  // 완주는 마지막 하나를 받을 때만 따졌다 — 비트가 빠진 날(2026-12-18) 나머지 셋을 이미 받아 둔 사람은 받을 길이 없었다. 창을 열 때 한 번 더 본다.
  // 수령과 같은 줄에서 최신 저장으로, 표시를 먼저 쓰고 지급한다(핫타임과 같다) — 두 번 주지 않는다
  useEffect(() => {
    if (!open) return;
    riftChainRef.current = riftChainRef.current.then(async () => {
      const latest = await loadEventSave(userHash);
      if (!dailyMissionsDone(latest) || latest.lastMissionDay === dateKey()) return;
      setSave(await saveEventSave(userHash, { ...latest, weeklyMissionDays: latest.weeklyMissionDays + 1, lastMissionDay: dateKey() }));
      window.dispatchEvent(new Event("dodgebullets:events-changed"));
      onUpdated(await updateCharacterProgress(userHash, (current) => addSeasonXp({ ...current, redGems: current.redGems + MISSION_ALL_DONE_GEMS }, SEASON.xp.missionsAll)));
      setRiftMessage(`오늘의 토벌령 완주 · 보석 +${MISSION_ALL_DONE_GEMS}`);
    }).catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, userHash]);

  useEffect(() => {
    if (open && initialTab) setTab(initialTab);
  }, [open, initialTab]);

  /**
   * 토벌령 — 4개 콘텐츠 축, "오늘 실제로 했는가"(firstClearDates)가 기준이다.
   * 예전 값(최고 스테이지·최고 강화 등 누적 최고치)은 한 번 넘기면 매일 자동 달성되는 목데이터였다.
   */
  const daily = useMemo(() => {
    const today = dateKey();
    const did = (k: keyof CharacterProgress["firstClearDates"]) => (progress.firstClearDates[k] === today ? 1 : 0);
    return [
      { id: "hunt", title: "오늘 보스 처치", desc: "사냥터 보스 1마리", axis: "S", icon: "hunt" as ContentIconName, value: did("hunt"), goal: 1 },
      { id: "pioneer", title: "오늘 초원 수비전", desc: "초원 수비전 1회 완주", axis: "T", icon: "dodge" as ContentIconName, value: did("dodge"), goal: 1 },
      { id: "forge", title: "오늘 장비 강화", desc: "대장간 강화 1회 성공", axis: "M", icon: "forge" as ContentIconName, value: did("forge"), goal: 1 },
      { id: "beat", title: "오늘 비트 수련", desc: "1곡 클리어", axis: "R", icon: "beat" as ContentIconName, value: did("beat"), goal: 1 },
    ].filter((m) => BEAT_ON || m.id !== "beat");   // 비트 수련은 콘텐츠에서 뺐다(2026-12-18)
  }, [progress]);

  const opponents = useMemo(
    () => shadowOpponents(userHash, progress, save?.week ?? weekKey()),
    [userHash, progress, save?.week],
  );

  const riftYield = useMemo(
    () =>
      computeIdleYield(
        progress,
        // 개척 게이트를 우회하지 못하게 방치와 같은 상한을 적용한다.
        // 상한 없이 titanBestStage를 쓰면 미개척 지역의 지역 배율이 균열로 새어 나온다.
        Math.max(1, Math.min(progress.titanBestStage, stageCeilingFor(progress.pioneeredArea))),
        unlockedEquipMap(progress),
        RIFT_SECONDS,
      ),
    [progress],
  );

  if (!open || !save) return null;

  const persist = async (next: EventSave) => {
    const saved = await saveEventSave(userHash, next);
    setSave(saved);
    // 사냥터 허브(루틴 보드·추천)가 즉시 따라오도록
    window.dispatchEvent(new Event("dodgebullets:events-changed"));
  };

  const claimMission = (id: string) => {
    riftChainRef.current = riftChainRef.current.then(() => claimMissionOnce(id)).catch(() => undefined);
    return riftChainRef.current;
  };
  const claimMissionOnce = async (id: string) => {
    const key = `daily:${dateKey()}:${id}`;
    const latest = await loadEventSave(userHash);
    if (latest.claimed.includes(key)) { setSave(latest); return; }
    const nextClaimed = { ...latest, claimed: [...latest.claimed, key] };
    // 주간 도전: 오늘 토벌령을 모두 받은 날은 하루로 집계 (중복 방지)
    const completedToday = dailyMissionsDone(nextClaimed) && nextClaimed.lastMissionDay !== dateKey();
    const nextProgress = await updateCharacterProgress(userHash, (current) => ({
      ...current,
      sharedCoins: current.sharedCoins + 25,   // 은화 ÷10 (2026-11-18)
      enhancementMaterials: current.enhancementMaterials + 2,
      // K: 모두 수령한 날 보석 +10 — 무과금 보석 경로
      redGems: current.redGems + (completedToday ? MISSION_ALL_DONE_GEMS : 0),
    }));
    // G 시즌 경험치 — 토벌령 4종 완주
    if (completedToday) onUpdated(await updateCharacterProgress(userHash, (current) => addSeasonXp(current, SEASON.xp.missionsAll)));
    onUpdated(nextProgress);
    if (completedToday) setRiftMessage(`오늘의 토벌령 완주 · 보석 +${MISSION_ALL_DONE_GEMS}`);
    await persist(completedToday ? { ...nextClaimed, weeklyMissionDays: nextClaimed.weeklyMissionDays + 1, lastMissionDay: dateKey() } : nextClaimed);
  };

  /**
   * 핫타임 보급 (2026-11-11, events/hotTime) — 균열 진입과 같은 줄에서 최신 저장으로: 연타 · 자정 넘김 · 다른 수령이 옛 저장을 덮어 두 번 받는 길을 막는다.
   * 받은 표시를 먼저 쓰고 지급한다 — 사이에 앱이 꺼지면 한 번 못 받을 뿐 두 번 받지는 않는다. 누르는 순간 창도 다시 본다
   */
  const claimHotTime = () => {
    riftChainRef.current = riftChainRef.current.then(claimHotTimeOnce).catch(() => undefined);
    return riftChainRef.current;
  };
  const claimHotTimeOnce = async () => {
    const day = dateKey();
    const latest = await loadEventSave(userHash);
    const win = claimableHotTime(latest.claimed, day);
    if (!win) { setSave(latest); return; }
    await persist({ ...latest, claimed: [...latest.claimed, hotTimeClaimKey(win.id, day)] });
    sfxRiftClaim();
    onUpdated(await updateCharacterProgress(userHash, (current) => ({
      ...current,
      redGems: current.redGems + win.gems,
      enhancementMaterials: current.enhancementMaterials + win.stones,
      eventCoins: current.eventCoins + win.eventCoins,
    })));
    setHotMsg(`${win.label} 받음 · 보석 +${win.gems} · 강화석 +${win.stones} · 이벤트 코인 +${win.eventCoins}`);
  };

  // 균열 진입은 한 줄로 (2026-10-28) — 연달아 누르면 앞 진입이 저장을 마치기 전에 다음 진입이 같은 옛 횟수(save)로 써서 한 번이 사라졌다
  //   (전체 검사 verify-retention 3번 눌러 2/8). 누른 만큼 차례로 하고, 매번 저장된 최신 횟수로 한도를 본다
  /** 균열 막기 정산 — 등급 배율(×1.0~1.3)은 은화 · 강화석에만. EXP · 조각은 그대로 */
  const grantRift = async (pending: { base: RiftBase; granted: boolean }, r: RiftResult) => {
    if (pending.granted) return;
    pending.granted = true;
    const { base } = pending;
    const gold = Math.floor(base.gold * r.mult), materials = Math.floor(base.materials * r.mult);
    const titans = await loadTitansSave(userHash);
    await updateCharacterProgress(userHash, (current) => {
      const shards = { ...current.allyShards };
      for (let i = 0; i < base.shards; i += 1) {
        const target = randomOwnedAlly(titans.heroes, Math.random, current.partyIds, current.allyStars);
        shards[target] = (shards[target] ?? 0) + 1;
      }
      const cid = current.activeCharacter || "default", characterExp = { ...current.characterExp, [cid]: (current.characterExp[cid] ?? 0) + riftCharExp(r.mult) };
      return { ...current, sharedCoins: current.sharedCoins + gold, exp: current.exp + base.exp, characterExp, enhancementMaterials: current.enhancementMaterials + materials, allyShards: shards };
    });
    onUpdated(await updateCharacterProgress(userHash, (current) => addSeasonXp(current, SEASON.xp.rift)));
    setRiftMessage(`${r.grade} 등급 ×${r.mult.toFixed(1)} · 은화 +${formatGold(gold)} · 캐릭터 EXP +${riftCharExp(r.mult)} · 계정 EXP +${base.exp.toLocaleString()} · 강화석 +${materials}${ALLIES_ON ? ` · 동료 조각 +${base.shards}` : ""}${base.mult > 1 ? ` · 이벤트 ×${base.mult}` : ""}`);
  };
  const enterRift = () => {
    riftChainRef.current = riftChainRef.current.then(enterRiftOnce).catch(() => undefined);
    return riftChainRef.current;
  };
  const enterRiftOnce = async () => {
    const save = await loadEventSave(userHash);
    if (save.riftAttempts >= riftAttemptsFor(progress.patronUntil)) return;
    sfxRiftClaim();
    // 요일 균열(CRUMBLE_GAP §5) — 요일마다 다른 축의 보상이 증폭된다
    // 기간 한정 이벤트(주말 2배 등)는 그 위에 곱으로 중첩된다
    const rift = weekdayRift();
    const event = riftEventFor();
    const eventMult = event?.mult ?? 1;
    // 균열 계단에서 오른 단마다 +2%(최대 +30%) — titans/riftClimb
    const climbMult = climbRiftMult(climb);
    const gold = Math.floor(riftYield.gold * rift.goldMult * eventMult * climbMult);
    const materials = Math.floor(riftYield.materials * rift.matMult * eventMult * climbMult);
    const shardCount = Math.round(rift.shards * eventMult);
    // 앞 판이 아직 보상 전이면(연달아 진입) 그 판은 막은 수를 모르니 참가 보상(D ×0.3)으로 먼저 정산한다 — 예전 ×1.0 은 들어갔다 바로 다시 들어가면 0 처치로 기본 보상 전액이었다(2026-12-22 통합 피드백)
    const prev = riftPendingRef.current;
    if (prev && !prev.granted) await grantRift(prev, { score: 0, grade: "D", mult: 0.3 });
    const base: RiftBase = { name: rift.name, gold, exp: riftYield.exp, materials, shards: shardCount, mult: eventMult };
    riftPendingRef.current = { base, granted: false };
    setRiftGame({ key: Date.now(), base });
    await persist({ ...save, riftAttempts: save.riftAttempts + 1, weeklyRiftRuns: save.weeklyRiftRuns + 1 });
    // 비버 상자 (economy/chests, 2026-10-13 P2): 오늘 균열을 다 쓰면 상자 1개
    if (save.riftAttempts + 1 >= riftAttemptsFor(progress.patronUntil)) onUpdated(await updateCharacterProgress(userHash, (current) => grantChest(current)));
  };

  /** 주간 도전 수령 (RETENTION F) */
  const claimWeekly = async (id: string) => {
    const ch = weeklyChallenges(save.week).find((c) => c.id === id);
    if (!ch || save.weeklyClaimed.includes(id) || ch.progressOf(save) < ch.goal) return;
    const titans = await loadTitansSave(userHash);
    const nextProgress = await updateCharacterProgress(userHash, (p) => {
      const next = { ...p };
      if (ch.reward.kind === "gems") next.redGems = p.redGems + ch.reward.amount;
      if (ch.reward.kind === "shards") {
        const shards = { ...p.allyShards };
        for (let i = 0; i < ch.reward.amount; i += 1) {
          const target = randomOwnedAlly(titans.heroes, Math.random, p.partyIds, p.allyStars);
          shards[target] = (shards[target] ?? 0) + 1;
        }
        next.allyShards = shards;
      }
      if (ch.reward.kind === "boost") next.idleBoostUntil = Math.max(p.idleBoostUntil, Date.now()) + ch.reward.hours * 3600 * 1000;
      return addSeasonXp(next, SEASON.xp.weeklyChallenge);
    });
    onUpdated(nextProgress);
    await persist({ ...save, weeklyClaimed: [...save.weeklyClaimed, id] });
  };

  /** 시즌 패스 (G) — 단계 수령 · 유료 트랙 구매 */
  const claimSeason = async (track: "free" | "paid", tier: number) => {
    // 스킬 코어는 진행도의 pendingSkillCores 로 — 사냥터 저장에 바로 쓰면 떠 있는 사냥터가 다음 저장에 덮어써 코어가 사라졌다
    // (2026-10-28, 전체 검사 verify-shop 9→9). 사냥터가 떠 있으면 이벤트로 곧바로 옮기고, 아니면 다음에 열릴 때 옮긴다
    let cores = 0;
    const next = await updateCharacterProgress(userHash, (current) => { const r = claimSeasonTier(current, track, tier); cores = r.cores; return cores > 0 ? { ...r.progress, pendingSkillCores: r.progress.pendingSkillCores + cores } : r.progress; });
    onUpdated(next);
    if (cores > 0) window.dispatchEvent(new Event("dodgebullets:pending-cores"));
  };
  const buySeasonPass = async () => {
    if (import.meta.env.DEV || testModeEnabled()) { onUpdated((await grantPurchase(userHash, SEASON.productId, `qa-${Date.now()}`)).progress); return; }
    if (paymentsConfigured()) {
      const result = await buyWithStore(userHash, SEASON.productId);
      if (result.status === "pending") { setRiftMessage("결제 확인 중입니다. 확인되면 앱을 다시 열 때 지급됩니다"); return; }
      if ((result.status === "granted" || result.status === "duplicate") && result.progress) onUpdated(result.progress);
      return;
    }
    setRiftMessage(paidStoreNote());
  };

  const claimJournal = async (entryId: string) => {
    const entry = JOURNAL_ENTRIES.find((e) => e.id === entryId);
    if (!entry || progress.journalClaimed.includes(entryId)) return;
    const { current, goal } = entry.progressOf(progress);
    if (current < goal) return;
    const titans = await loadTitansSave(userHash);
    const nextProgress = await updateCharacterProgress(userHash, (p) => {
      if (p.journalClaimed.includes(entryId)) return p;
      const next = { ...p, journalClaimed: [...p.journalClaimed, entryId] };
      const reward = entry.reward;
      if (reward.kind === "gems") next.redGems = p.redGems + reward.amount;
      if (reward.kind === "materials") next.enhancementMaterials = p.enhancementMaterials + reward.amount;
      if (reward.kind === "shards") {
        const shards = { ...p.allyShards };
        for (let i = 0; i < reward.amount; i += 1) {
          const target = randomOwnedAlly(titans.heroes, Math.random, p.partyIds, p.allyStars);
          shards[target] = (shards[target] ?? 0) + 1;
        }
        next.allyShards = shards;
      }
      if (reward.kind === "boost") {
        next.idleBoostUntil = Math.max(p.idleBoostUntil, Date.now()) + reward.hours * 3600 * 1000;
      }
      return next;
    });
    onUpdated(nextProgress);
  };

  const challengeShadow = async (opponent: ShadowOpponent) => {
    if (save.shadowCleared.includes(opponent.id)) return;
    const rank = Math.max(0, opponents.indexOf(opponent));
    const result = resolveShadow(progress, opponent);
    setDuel({ rank, name: opponent.name, title: opponent.title, win: result.win, playerRoll: result.playerRoll, opponentRoll: result.opponentRoll, bonus: opponent.bonus, silver: 200 * (1 + rank) });
    if (!result.win) {
      setShadowLog({
        id: opponent.id,
        win: false,
        text: `패배 · ${Math.floor(result.playerRoll).toLocaleString()} vs ${Math.floor(result.opponentRoll).toLocaleString()}`,
      });
      return;
    }
    // 승리 보상에 동료 조각 +3 (LIVEOPS §2.2)
    const titansForShards = await loadTitansSave(userHash);
    const nextProgress = await updateCharacterProgress(userHash, (current) => {
      const shards = { ...current.allyShards };
      for (let i = 0; i < 3; i += 1) {
        const target = randomOwnedAlly(titansForShards.heroes, Math.random, current.partyIds, current.allyStars);
        shards[target] = (shards[target] ?? 0) + 1;
      }
      return {
        ...current,
        sharedCoins: current.sharedCoins + 200 * (1 + opponents.indexOf(opponent)),   // 은화 ÷10 (2026-11-18)
        shoulderShards: current.shoulderShards + 10,
        allyShards: shards,
      };
    });
    onUpdated(nextProgress);
    setShadowLog({
      id: opponent.id,
      win: true,
      text: `승리 · ${Math.floor(result.playerRoll).toLocaleString()} vs ${Math.floor(result.opponentRoll).toLocaleString()}`,
    });
    await persist({
      ...save,
      shadowCleared: [...save.shadowCleared, opponent.id],
      shadowBonus: Number((save.shadowBonus + opponent.bonus).toFixed(2)),
    });
  };

  const power = combatPower(progress);
  const shadowArt = (rank: number) => assetUrl(`ui/events/shadow-${Math.min(3, Math.max(1, rank + 1))}.webp`);
  const journalClaimedCount = JOURNAL_ENTRIES.filter((e) => progress.journalClaimed.includes(e.id)).length;
  const resetHoursLeft = Math.max(1, Math.ceil((nextWeeklyReset().getTime() - Date.now()) / 3600000));

  return (
    <div className="exit-modal event-modal" role="dialog" aria-modal="true" style={{ "--event-bg": `url(${assetUrl("ui/events/bg-modal-starlit.webp")})` } as React.CSSProperties}>
      <div className="exit-card event-card">
        <header className="event-head">
          <h2 className="exit-title">모험가 이벤트</h2>
          <CloseX className="event-close-x" onClose={onClose} />
        </header>
        <div className="event-tabs" role="tablist" aria-label="이벤트 분류">
          {(["daily", "rift", "weekly", "season", "journal"] as EventTab[]).map((id) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? "on" : ""} onClick={() => setTab(id)}>
              {id === "daily"
                ? "토벌령"
                : id === "rift"
                  ? "차원 균열"
                  : id === "weekly"
                    ? "주간 도전"
                    : id === "season"
                      ? "시즌 패스"
                      : "모험 일지"}
            </button>
          ))}
        </div>

        <div className="event-body">
        {tab === "daily" && (
          <div className="event-list">
            <div className="event-hero" style={{ backgroundImage: `url(${assetUrl("ui/events/banner-daily.webp")})` }}>
              <div className="event-hero-copy">
                <h3>오늘의 토벌령</h3>
                <p>목표 완주 시 보석 +{MISSION_ALL_DONE_GEMS}</p>
              </div>
              <span className="event-hero-pill">{daily.filter((m) => save.claimed.includes(`daily:${dateKey()}:${m.id}`)).length}/{daily.length} 완료</span>
            </div>
            {/* 핫타임 보급 (2026-11-11) — 하루 두 번 정해진 시각에 들어오면 한 번. 토벌령 맨 위 */}
            {(() => {
              const now = new Date();
              const day = dateKey();
              const live = activeHotTime(now);
              const claimed = live ? isHotTimeClaimed(save.claimed, live.id, day) : false;
              const next = nextHotTime(now);
              const shown = live ?? next.window;
              const leftMin = live ? Math.max(0, (live.endHour - now.getHours()) * 60 - now.getMinutes()) : 0;
              return (
                <article className={`mission-card hottime-card ${live && !claimed ? "is-live" : ""}`} data-hottime={live ? (claimed ? "done" : "live") : "wait"}>
                  <ContentIcon name="event" className="mission-icon" />
                  <div>
                    <b>핫타임 · {shown.label}</b>
                    <span>{live ? (claimed ? `${hotTimeHours(live)} · 수령 완료` : `${hotTimeHours(live)} · ${leftMin}분 남음`) : `${next.tomorrow ? "내일 " : ""}${next.window.startHour}시 개방`}</span>
                    <i>
                      <em style={{ width: `${live && !claimed ? Math.min(100, (leftMin / ((live.endHour - live.startHour) * 60)) * 100) : 0}%` }} />
                    </i>
                    <small className="journal-reward reward-row">
                      <RewardChip kind="gems" label={`보석 ${shown.gems}`} />
                      <RewardChip kind="materials" label={`강화석 ${shown.stones}`} />
                      <span className="reward-chip"><i className="coin-mark" aria-hidden="true" />코인 {shown.eventCoins}</span>
                    </small>
                  </div>
                  <button disabled={!live || claimed} onClick={() => void claimHotTime()}>
                    {live ? (claimed ? "완료" : "받기") : `${next.window.startHour}시`}
                  </button>
                </article>
              );
            })()}
            {hotMsg && <p className="shop-toast">{hotMsg}</p>}
            <div className="event-coin-bar">
              <div>
                <b>이벤트 코인 {progress.eventCoins.toLocaleString()}</b>
                <small>핫타임 {HOT_TIME_WINDOWS.map((w) => `${w.label} ${hotTimeHours(w)}`).join(" · ")}</small>
              </div>
              <button type="button" className="event-go-btn" onClick={() => { onClose(); window.dispatchEvent(new Event("dodgebullets:open-event-shop")); }}>교환 상점 ›</button>
            </div>
            {daily.map((m) => {
              const key = `daily:${dateKey()}:${m.id}`;
              const done = m.value >= m.goal;
              return (
                <article key={m.id} className="mission-card">
                  <ContentIcon name={m.icon} className="mission-icon" />
                  <div>
                    <b>{m.title}</b>
                    <span>
                      {m.desc} · {Math.min(m.goal, m.value)} / {m.goal}
                    </span>
                    <i>
                      <em style={{ width: `${Math.min(100, (m.value / m.goal) * 100)}%` }} />
                    </i>
                    <small className="journal-reward reward-row"><RewardChip kind="silver" label="은화 25" /><RewardChip kind="materials" label="강화석 2" /></small>
                  </div>
                  <button disabled={!done || save.claimed.includes(key)} onClick={() => void claimMission(m.id)}>
                    {save.claimed.includes(key) ? "완료" : "받기"}
                  </button>
                </article>
              );
            })}
          </div>
        )}

        {tab === "rift" && (
          <section className="rift-event">
            <div className="event-hero" style={{ backgroundImage: `url(${assetUrl("ui/events/banner-rift.webp")})` }}>
              <div className="event-hero-copy">
                <h3>{weekdayRift().name}</h3>
                <p>{weekdayRift().desc} · 20초 방어전 (최대 ×1.3)</p>
              </div>
              <span className="event-hero-pill">{save.riftAttempts}/{riftAttemptsFor(progress.patronUntil)}회</span>
            </div>
            {riftEventFor() && (
              <div className="rift-event-banner" role="status">
                <div>
                  <b>{riftEventFor()!.name}</b>
                  <small>{riftEventFor()!.desc}</small>
                </div>
                <em>×{riftEventFor()!.mult}</em>
              </div>
            )}
            <div className="rift-week" aria-label="요일 균열 일정">
              {weekdayRiftSchedule().map((slot) => (
                <span key={slot.day} className={slot.today ? "today" : ""} title={`${slot.rift.name} · ${slot.rift.desc}`}>
                  {slot.day}
                </span>
              ))}
            </div>
            <div className="rift-preview">
              <div>
                <span>은화</span>
                <strong>{formatGold(Math.floor(riftYield.gold * weekdayRift().goldMult * (riftEventFor()?.mult ?? 1) * climbRiftMult(climb)))}</strong>
              </div>
              <div>
                <span>계정 EXP</span>
                <strong>{riftYield.exp.toLocaleString()}</strong>
              </div>
              <div>
                <span>강화석</span>
                <strong>{Math.floor(riftYield.materials * weekdayRift().matMult * (riftEventFor()?.mult ?? 1) * climbRiftMult(climb))}</strong>
              </div>
              {ALLIES_ON && <div>
                <span>동료 조각</span>
                <strong>{Math.round(weekdayRift().shards * (riftEventFor()?.mult ?? 1))}</strong>
              </div>}
            </div>
            {/* 등급별 보상표 — 들어가기 전에 등급이 바꾸는 몫을 숫자로(2026-12-21 라이브 점검 5번). 위 미리보기는 C 등급 기준 */}
            <RiftGradeTable
              gold={Math.floor(riftYield.gold * weekdayRift().goldMult * (riftEventFor()?.mult ?? 1) * climbRiftMult(climb))}
              materials={Math.floor(riftYield.materials * weekdayRift().matMult * (riftEventFor()?.mult ?? 1) * climbRiftMult(climb))}
              exp={riftYield.exp}
            />
            {riftMessage && <p className="shop-toast">{riftMessage}</p>}
            <button
              className="cta"
              disabled={save.riftAttempts >= riftAttemptsFor(progress.patronUntil)}
              onClick={() => void enterRift()}
            >
              균열 진입 · {save.riftAttempts}/{riftAttemptsFor(progress.patronUntil)}회
            </button>
            {/* 하루 횟수 초기화까지 남은 시간(2026-12-21 라이브 점검 5번) — 균열 · 계단 모두 dateKey(기기 시간 자정)로 바뀐다. 30초 시계(setClock)가 다시 그린다 */}
            <p className="rift-reset" data-rift="reset">균열 횟수와 계단 층수는 자정(기기 시간)에 다시 채워집니다. {formatDuration(msUntilDailyReset() / 1000)} 남았습니다.</p>
            <details className="event-tip">
              <summary>보상 배율 안내</summary>
              <p>
                방치 {formatDuration(RIFT_SECONDS)} 기준(효율 {(riftYield.rate * 100).toFixed(0)}%, 배율 ×{riftYield.multiplier.toFixed(2)}).
                요일 배율(은화 ×{weekdayRift().goldMult}, 강화석 ×{weekdayRift().matMult}), 이벤트 ×{riftEventFor()?.mult ?? 1}, 계단 ×{climbRiftMult(climb).toFixed(2)}를 곱한 값입니다.
              </p>
            </details>
            {/* 균열 계단 (2026-11-11, titans/riftClimb.ts) — 싸움은 사냥터에서. 주 단추(균열 진입) 아래 */}
            {(() => {
              const today = climbClearsToday(climb, dateKey()), face = climbFace(climb.floor), rw = climbReward(climb.floor), bonus = Math.round((climbRiftMult(climb) - 1) * 100);
              const done = today >= CLIMB_DAILY_CLEARS;
              return (
                <div className="rift-climb" data-climb="box">
                  <img src={assetUrl(bestiaryThumb(face.art))} alt="" aria-hidden="true" />
                  <div>
                    <b>균열 계단 · 제 {climb.floor}층</b>
                    {/* 계단이 무엇인지 한두 줄(2026-12-21 라이브 점검 5번) — 숫자는 riftClimb 상수에서 */}
                    <small className="rift-climb-what">층마다 사냥터 대장 하나와 싸웁니다(지금은 {climbStage(climb.floor)}층 대장). 한 층 오를 때마다 균열 보상이 {Math.round(CLIMB_RIFT_BONUS_PER_FLOOR * 100)}%씩 영구히 늘어납니다(최대 {Math.round(CLIMB_RIFT_BONUS_MAX * 100)}%).</small>
                    <small>오늘 {today}/{CLIMB_DAILY_CLEARS}층 · 지금 보너스 +{bonus}%</small>
                    <small className="journal-reward reward-row">
                      <RewardChip kind="materials" label={`강화석 ${rw.stones}`} />
                      {rw.gems > 0 && <RewardChip kind="gems" label={`보석 ${rw.gems}`} />}
                      {rw.shards > 0 && <RewardChip kind="shards" label={`조각 ${rw.shards}`} />}
                    </small>
                  </div>
                  <button type="button" className="rift-climb-go" disabled={done} onClick={() => { window.dispatchEvent(new Event(CLIMB_OPEN_EVENT)); onClose(); }}>
                    {done ? "내일" : "도전"}
                  </button>
                </div>
              );
            })()}
          </section>
        )}

        {/* 2026-10-08: 주간 도전(목표 3종)을 먼저, 그 아래 랭크 시험 — 탭 6 → 5 */}
        {tab === "weekly" && (
          <div className="event-weekly-wrap">
            <div className="event-hero event-hero-shadow" style={{ backgroundImage: `url(${assetUrl("ui/events/banner-shadow.webp")})` }}>
              <div className="event-hero-copy">
                <h3>주간 그림자 시험</h3>
                <p>주간 목표 달성 &amp; 그림자 기사 3인 대결</p>
              </div>
              <span className="event-hero-pill">초기화 {resetHoursLeft}시간</span>
            </div>

            <section className="journal-event weekly-challenge">
              <div className="event-sec-head">
                <h3>주간 목표</h3>
                <span className="event-sec-meta">{save.weeklyClaimed.length}/3 수령</span>
              </div>
              <div className="event-list journal-list">
                {weeklyChallenges(save.week).map((ch) => {
                  const current = ch.progressOf(save);
                  const done = current >= ch.goal;
                  const claimed = save.weeklyClaimed.includes(ch.id);
                  return (
                    <article key={ch.id} className={claimed ? "claimed" : ""}>
                      <div>
                        <b>{ch.title}</b>
                        <span>{Math.min(ch.goal, current)} / {ch.goal}</span>
                        <i><em style={{ width: `${Math.min(100, (current / ch.goal) * 100)}%` }} /></i>
                        <small className="journal-reward"><RewardChip kind={ch.reward.kind} label={weeklyRewardLabel(ch.reward)} /></small>
                      </div>
                      <button disabled={!done || claimed} onClick={() => void claimWeekly(ch.id)}>
                        {claimed ? "완료" : done ? "받기" : "진행중"}
                      </button>
                    </article>
                  );
                })}
              </div>
            </section>

            <section className="weekly-event shadow-arena">
              <div className="event-sec-head">
                <h3>그림자 기사단</h3>
                <span className="event-sec-meta">시험 전력 <strong>{formatPower(power)}</strong> · 기록 +{save.shadowBonus.toFixed(2)}</span>
              </div>
              <div className="shadow-list">
                {opponents.map((opponent, rank) => {
                  const cleared = save.shadowCleared.includes(opponent.id);
                  const log = shadowLog?.id === opponent.id ? shadowLog : null;
                  return (
                    <article key={opponent.id} className={cleared ? "cleared" : ""}>
                      <div className="shadow-figure" aria-hidden="true">
                        <img className="shadow-portrait" src={shadowArt(rank)} alt="" />
                      </div>
                      <div className="shadow-info">
                        <small className="shadow-rank">{opponent.title}</small>
                        <b>{opponent.name}</b>
                        <span>권장 전력 {formatPower(opponent.power)}</span>
                        <small className="journal-reward reward-row">
                          <RewardChip kind="silver" label={`은화 ${200 * (1 + rank)}`} />
                          <span className="reward-chip">견갑 조각 10</span>
                          {ALLIES_ON && <RewardChip kind="shards" label="조각 3" />}
                        </small>
                        {log && <em className={log.win ? "win" : "lose"}>{log.text}</em>}
                      </div>
                      <button disabled={cleared} onClick={() => void challengeShadow(opponent)}>
                        {cleared ? "돌파" : "도전"}
                      </button>
                    </article>
                  );
                })}
              </div>
              <details className="event-tip">
                <summary>시험 규칙 안내</summary>
                <p>
                  매주 고정되는 그림자 기사 3인과의 성장 평가전입니다.
                  사냥터 통합 전투력({huntPower === null ? "…" : formatPower(huntPower)})과 별도인 시험 전력({formatPower(power)})으로 판정하며, 주간 기록은 순위 기록용입니다.
                </p>
              </details>
            </section>
          </div>
        )}

        {tab === "season" && (() => {
          const sp = normalizeSeason(progress);
          const tierNow = seasonTier(sp.xp);
          const daysLeft = seasonDaysLeft();
          const freeOpen = claimableTiers(progress, "free");
          const paidOpen = claimableTiers(progress, "paid");
          const nextXp = Math.max(0, tierNow >= SEASON.tiers ? 0 : SEASON.xpPerTier - (sp.xp % SEASON.xpPerTier));
          return (
            <section className="season-pass" aria-label="시즌 패스">
              <div className="event-hero" style={{ backgroundImage: `url(${assetUrl("ui/events/banner-season.webp")})` }}>
                <div className="event-hero-copy">
                  <h3>시즌 {sp.season + 1} 패스</h3>
                  <p>{daysLeft <= 3 ? "종료 임박 · 미수령 보상은 초기화됩니다" : "초원의 여정으로 단계 보상을 해금하세요"}</p>
                </div>
                <span className={`event-hero-pill ${daysLeft <= 3 ? "is-urgent" : ""}`}>D-{daysLeft}</span>
              </div>
              <header className="season-head">
                <div className="season-progress-row">
                  <div className="season-tier-num">
                    <b>{tierNow}<span>/{SEASON.tiers}단</span></b>
                  </div>
                  <div className="season-xp-wrap">
                    <i className="season-xp"><em style={{ width: `${Math.min(100, ((sp.xp % SEASON.xpPerTier) / SEASON.xpPerTier) * 100)}%` }} /></i>
                    <small>{tierNow >= SEASON.tiers ? "최고 단계 달성" : `다음 단계까지 ${nextXp} XP`}</small>
                  </div>
                </div>
                {sp.paid ? <span className="season-paid-badge">칸의 패스 활성</span> : !(paidStoreVisible() && productOnSale(SEASON.productId)) ? <span className="season-paid-badge">{paidStoreNote()}</span> : (
                  <button type="button" className="cta season-buy" onClick={() => void buySeasonPass()}>
                    <span className="season-buy-top">칸의 패스 · {priceLabel({ id: SEASON.productId, displayPrice: SEASON.paidPriceLabel })}</span>
                    <small>{SEASON_PAID_SUMMARY}</small>
                    <span className="season-perks"><RewardIcon kind="gems" size={18} />{ALLIES_ON ? <><RewardIcon kind="shards" size={18} /><RewardIcon kind="allySkin" size={18} /></> : <RewardIcon kind="materials" size={18} />}<RewardIcon kind="weaponFx" size={18} /></span>
                  </button>
                )}
                <details className="event-tip">
                  <summary>XP 획득 방법</summary>
                  <p>일일 루틴 +{SEASON.xp.routine} · 토벌령 완주 +{SEASON.xp.missionsAll} · 주간 목표 +{SEASON.xp.weeklyChallenge} · 차원 균열 +{SEASON.xp.rift} XP</p>
                </details>
              </header>
              {(freeOpen.length > 0 || paidOpen.length > 0) && (
                <button type="button" className="cta season-claim-all" onClick={() => void (async () => { for (const t of freeOpen) await claimSeason("free", t); for (const t of paidOpen) await claimSeason("paid", t); })()}>
                  수령 가능 {freeOpen.length + paidOpen.length}개 모두 받기
                </button>
              )}
              {/* 30줄을 늘어놓지 않는다 — 현재 단 앞뒤(−1~+4)와 수령 가능한 단만. 전체는 토글 */}
              {(() => {
                const openSet = new Set([...freeOpen, ...paidOpen]);
                const all = Array.from({ length: SEASON.tiers }, (_, i) => i + 1);
                const shown = allTiers ? all : all.filter((t) => openSet.has(t) || (t >= Math.max(1, tierNow - 1) && t <= Math.min(SEASON.tiers, tierNow + 4)));
                return (
                  <>
                    <div className="season-col-head" aria-hidden="true">
                      <span>단</span>
                      <span>무료</span>
                      <span>칸의 패스</span>
                    </div>
                    <ol className="season-tiers">
                      {shown.map((t, i) => {
                        const fr = freeReward(t); const pr = paidReward(t, sp.season);
                        const reached = t <= tierNow;
                        const gap = i > 0 && shown[i - 1] !== t - 1;
                        return (
                          <li key={t} data-tier={t} className={`season-tier ${reached ? "reached" : ""} ${t === tierNow + 1 ? "next" : ""} ${gap ? "after-gap" : ""}`}>
                            <b>{t}</b>
                            <button type="button" className={`season-cell free ${sp.claimedFree.includes(t) ? "claimed" : ""}`} disabled={!freeOpen.includes(t)} onClick={() => void claimSeason("free", t)}><RewardIcon kind={fr.kind} size={18} /><span>{rewardLabel(fr)}</span>{sp.claimedFree.includes(t) ? " ✓" : ""}</button>
                            <button type="button" className={`season-cell paid ${sp.claimedPaid.includes(t) ? "claimed" : ""} ${sp.paid ? "" : "locked"}`} disabled={!paidOpen.includes(t)} onClick={() => void claimSeason("paid", t)}><RewardIcon kind={pr.kind} size={18} /><span>{rewardLabel(pr)}</span>{sp.claimedPaid.includes(t) ? " ✓" : sp.paid ? "" : <LockIcon />}</button>
                          </li>
                        );
                      })}
                    </ol>
                    <button type="button" className="season-expand" onClick={() => setAllTiers((v) => !v)}>{allTiers ? "접기" : `전체 ${SEASON.tiers}단 보기`}</button>
                  </>
                );
              })()}
            </section>
          );
        })()}
        {tab === "journal" && (
          <section className="journal-event">
            <div className="event-hero" style={{ backgroundImage: `url(${assetUrl("ui/events/banner-journal.webp")})` }}>
              <div className="event-hero-copy">
                <h3>모험 일지</h3>
                <p>누적 업적 · 달성 시 보석 획득</p>
              </div>
              <span className="event-hero-pill">{journalClaimedCount}/{JOURNAL_ENTRIES.length}</span>
            </div>
            <div className="event-list journal-list">
              {JOURNAL_ENTRIES.map((entry) => {
                const { current, goal } = entry.progressOf(progress);
                const done = current >= goal;
                const claimed = progress.journalClaimed.includes(entry.id);
                const route = entry.id.startsWith("forge-") ? "forge" : entry.id.startsWith("tower-") ? "tower" : entry.id.startsWith("stars-") ? "heroes" : entry.id.startsWith("pet-") ? "pet" : entry.id.startsWith("pioneer-") ? "hub" : entry.id.startsWith("rebirth-") ? "character" : "sword";
                return (
                  <article key={entry.id} className={claimed ? "claimed" : ""}>
                    <div>
                      <b>{entry.title}</b>
                      <span>
                        {entry.desc} · {Math.min(goal, current).toLocaleString()} / {goal.toLocaleString()}
                      </span>
                      <i>
                        <em style={{ width: `${Math.min(100, (current / goal) * 100)}%` }} />
                      </i>
                      <div className="journal-card-foot">
                        <small className="journal-reward"><RewardChip kind={entry.reward.kind} label={journalRewardLabel(entry.reward)} /></small>
                        {!done && <button type="button" className="event-go-btn" onClick={() => { onClose(); window.dispatchEvent(new CustomEvent("dodgebullets:journal-target", { detail: route })); }}>이동 ›</button>}
                      </div>
                    </div>
                    <button disabled={!done || claimed} onClick={() => void claimJournal(entry.id)}>
                      {claimed ? "완료" : done ? "받기" : "진행중"}
                    </button>
                  </article>
                );
              })}
            </div>
          </section>
        )}
        </div>

        <footer className="event-footer">
          <button className="cta cta-ghost" onClick={onClose}>
            닫기
          </button>
        </footer>
        {riftGame && (
          <RiftSeal key={riftGame.key} base={riftGame.base} area={huntingArea(Math.max(1, progress.titanBestStage))} party={progress.partyIds.slice(0, 3)} progress={progress}
            onFinish={(r) => { const p = riftPendingRef.current; if (p && p.base === riftGame.base) riftChainRef.current = riftChainRef.current.then(() => grantRift(p, r)).catch(() => undefined); }}
            onClose={() => setRiftGame(null)} />
        )}
        {riftRun && <RiftRunOverlay run={riftRun} area={huntingArea(Math.max(1, progress.titanBestStage))} party={progress.partyIds.slice(0, 3)} progress={progress} onClose={() => setRiftRun(null)} />}
        {duel && <DuelOverlay duel={duel} progress={progress} onClose={() => setDuel(null)} />}
      </div>
    </div>
  );
}


/**
 * 균열 진입 연출 — 실제 전투처럼: 일반 몬스터 3마리가 차례로 예비→공격하고, 원정대의 타격에 피격→쓰러진다.
 * 셋이 쓰러지면 보스가 등장해 같은 순서로 쓰러지고 보상이 쏟아진다 (약 7초, 탭하면 건너뜀). 사냥터의 종별 동작 CSS 를 그대로 쓴다.
 */
type RiftPhase = "approach" | "prepare" | "attack" | "hit" | "down" | "idle" | "hidden";
export function riftTimeline(tick: number): { monsters: RiftPhase[]; boss: RiftPhase; loot: boolean; strike: number } {
  // 틱 350ms. 몬스터 i: 2+3i 예비 · 3+3i 공격 · 4+3i 피격 · 5+3i 쓰러짐. 보스: 12 등장 · 14 예비 · 15 공격 · 16·17 피격 · 18 쓰러짐 · 19 보상
  const monsters: RiftPhase[] = [0, 1, 2].map((i) => {
    const t = tick - 3 * i;
    if (tick < 2) return "approach";
    if (t < 2) return "idle";
    if (t === 2) return "prepare";
    if (t === 3) return "attack";
    if (t === 4) return "hit";
    return "down";
  });
  const boss: RiftPhase = tick < 12 ? "hidden" : tick < 14 ? "approach" : tick === 14 ? "prepare" : tick === 15 ? "attack" : tick <= 17 ? "hit" : "down";
  const strike = tick >= 2 && tick < 19 ? tick : -1;
  return { monsters, boss, loot: tick >= 19, strike };
}
const RIFT_TICK_MS = 350, RIFT_END_TICK = 22;

function RiftRunOverlay({ run, area, party, progress, onClose }: { run: { name: string; gold: number; exp: number; materials: number; shards: number; mult: number }; area: ReturnType<typeof huntingArea>; party: string[]; progress: CharacterProgress; onClose: () => void }) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => t + 1), RIFT_TICK_MS);
    return () => window.clearInterval(id);
  }, []);
  // 닫기는 칸 수에 묶는다 (2026-11-16) — 예전엔 따로 7.7초 타이머로 닫아, 칸이 조금만 밀려도(350 → 410ms) 보상 칸(19)에
  // 닿기 전에 닫혀 보상 연출이 건너뛰어졌다(2판 중 1판). onClose 는 부모가 그릴 때마다 새 함수라 칸 시계를 다시 걸지 않게 따로 둔다
  useEffect(() => { if (tick >= RIFT_END_TICK) onClose(); }, [tick, onClose]);
  // 대열이 필드보다 넓으면 통째로 줄인다 — 파티 3명 + 몬스터 3마리는 390px 화면에서 527px 이라
  // 예전엔 뒤쪽 두 마리가 화면 밖에 서서 "몬스터가 한 마리뿐"으로 보였다 (2026-09-15 실측).
  const lineRef = useRef<HTMLDivElement>(null);
  const needRef = useRef(0);
  const [lineScale, setLineScale] = useState(1);
  useEffect(() => {
    const el = lineRef.current;
    if (!el) return;
    const fit = () => {
      const avail = el.clientWidth;
      // 자식(동료 줄·몬스터 줄)의 레이아웃 폭만 더한다 — scrollWidth 는 .ally-body 의 투명 여백 넘침까지 세어 과하게 줄였다
      const gap = parseFloat(getComputedStyle(el).columnGap || "0") || 0;
      const kids = [...el.children] as HTMLElement[];
      const width = kids.reduce((sum, k) => sum + k.offsetWidth, 0) + gap * Math.max(0, kids.length - 1);
      // 쓰러진 몬스터가 접히면 필요 폭이 줄지만 축소율은 최대치로 고정한다 — 안 그러면 전투 내내 화면이 줌인된다
      needRef.current = Math.max(needRef.current, width);
      const need = needRef.current;
      setLineScale(need > avail + 1 ? Math.max(0.6, avail / need) : 1);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [tick, party.length]);
  const tl = riftTimeline(tick);
  const kinds = [0, 1, 2].map((i) => area.normalKinds[i % area.normalKinds.length]);
  const monsterClass = (kind: string, phase: RiftPhase, i: number) => `titans-monster kind-${kind} combat-${kind === "dragon" ? "ranged" : "melee"} ${phase === "approach" ? "is-approaching action-idle" : phase === "prepare" ? "action-prepare" : phase === "attack" ? "action-attack" : phase === "hit" ? `action-idle ${(tick + i) % 2 ? "hit-a" : "hit-b"}` : "action-idle"} ${phase === "down" ? "rift-down" : ""} ${phase === "hidden" ? "rift-hidden" : ""}`;
  const monsterState = (phase: RiftPhase) => (phase === "down" ? "defeat" : phase === "hit" ? "hit" : "idle");
  const progressPct = Math.min(100, Math.round((tick / 19) * 100));
  return (
    <div className="rift-run" role="status" onClick={onClose} style={{ "--area-sky": area.sky, "--area-background": `url(${area.background})` } as React.CSSProperties}>
      <div className="rift-run-field">
        {/* 한 줄 대열: 동료 → 주인공(선두) → 몬스터 줄. 쓰러진 몬스터는 폭 0 으로 접혀 다음 몬스터가 앞으로 당겨진다 — 예전엔 두 무리가 좌우 끝에 따로 서서 허공을 쳤다 */}
        <div className="rift-run-line" ref={lineRef} style={{ "--rift-scale": lineScale } as React.CSSProperties}>
        <div className="rift-run-party">
          {party.map((id, i) => <AllyArt key={id} id={id as never} attacking pulse={tl.strike >= 0 ? tl.strike * 3 + i : 0} hitPulse={tl.monsters.some((p) => p === "attack") || tl.boss === "attack" ? tick : 0} partySlot={i} engaged />)}
          <span className={`rift-hero ${tl.strike >= 0 ? "is-striking" : ""}`} aria-hidden="true">
            <EquippedCharacter worn={progress.equippedGear} wornLevels={progress.gearSetLevels} mode={tl.strike >= 0 ? "attack" : "idle"} frame={tick % heroFrames(tl.strike >= 0 ? "attack" : "idle")} weaponKind={progress.equippedWeaponKind ?? "sword"} weaponLevel={weaponHuntLevel(progress.equippedWeaponKind ?? "sword", progress.equippedWeaponLevel, progress.expeditionWeaponForge ?? {})} shoulder={progress.equippedShoulder} character={progress.activeCharacter} armorLevel={progress.armorLevel} />
          </span>
        </div>
        <div className="rift-run-monsters">
          {kinds.map((kind, i) => (
            <div key={kind + i} className={monsterClass(kind, tl.monsters[i], i)}>
              <MonsterArt kind={kind} area={area} boss={false} state={monsterState(tl.monsters[i])} />
              {tl.monsters[i] === "prepare" && <i className="monster-telegraph" aria-hidden="true" />}
              {tl.monsters[i] === "attack" && <i className="monster-attack-fx" aria-hidden="true" />}
              {tl.monsters[i] === "hit" && <b className="rift-float">-{(1200 + i * 700).toLocaleString()}</b>}
            </div>
          ))}
          <div className={monsterClass("boss", tl.boss, 3) + " rift-boss"}>
            <MonsterArt kind="boss" area={area} boss state={monsterState(tl.boss)} />
            {tl.boss === "prepare" && <i className="monster-telegraph" aria-hidden="true" />}
            {tl.boss === "attack" && <i className="monster-attack-fx" aria-hidden="true" />}
            {tl.boss === "hit" && <b className="rift-float boss">-{(4800 + tick * 300).toLocaleString()}</b>}
            {tl.boss !== "hidden" && <strong>{area.bossName}</strong>}
          </div>
        </div>
        </div>
        <b className="rift-run-title">{run.name} · {tl.boss === "hidden" ? "균열 몬스터 소탕 중" : tl.boss === "down" ? "보스 격파!" : `${area.bossName} 출현`}</b>
        <i className="rift-run-bar"><em style={{ width: `${progressPct}%` }} /></i>
      </div>
      <div className={`rift-run-loot ${tl.loot ? "show" : ""}`}>
        <RewardChip kind="silver" label={`은화 +${formatGold(run.gold)}`} />
        <RewardChip kind="seasonXp" label={`캐릭터 EXP +${riftCharExp(1)}~`} />
        <RewardChip kind="seasonXp" label={`계정 EXP +${run.exp.toLocaleString()}`} />
        <RewardChip kind="materials" label={`강화석 +${run.materials}`} />
        {ALLIES_ON && <RewardChip kind="shards" label={`조각 +${run.shards}`} />}
        {run.mult > 1 && <small>이벤트 ×{run.mult}</small>}
      </div>
    </div>
  );
}

/**
 * 랭크 시험 연출 — 주인공과 그림자 상대가 실제로 번갈아 덤빈다 (2026-10-27, 사용자: "주간 도전 실제 공격 모션 + 우측 상단 스킵(누르면 지금처럼 바로 결과)").
 * 예전엔 전투력 막대 두 개가 차오르고 승패 글자만 떴다. 이제 주인공이 먼저 치고, 한 번에 상대 체력의 1/4 씩 깎는다:
 * 주인공 한 방 = 내 전투력/4 · 상대 한 방 = 상대 전투력/4, 체력 = 받는 쪽 상대 전투력 → 전투력이 높은 쪽이 반드시 먼저 쓰러뜨린다(판정은 resolveShadow 그대로).
 * 오른쪽 위 "스킵"은 곧바로 결과(예전처럼). 결과가 뜬 뒤엔 화면을 누르거나 2초 뒤 닫힌다.
 */
type DuelSwing = { by: "me" | "foe"; dmg: number; meHp: number; foeHp: number };
export function duelSwings(playerRoll: number, opponentRoll: number): DuelSwing[] {
  const meMax = Math.max(1, opponentRoll), foeMax = Math.max(1, playerRoll);
  let meHp = meMax, foeHp = foeMax;
  const meHit = Math.max(1, playerRoll / 4), foeHit = Math.max(1, opponentRoll / 4);
  const out: DuelSwing[] = [];
  for (let i = 0; i < 10 && meHp > 0 && foeHp > 0; i += 1) {
    if (i % 2 === 0) { const d = Math.min(foeHp, meHit); foeHp -= d; out.push({ by: "me", dmg: d, meHp, foeHp }); }
    else { const d = Math.min(meHp, foeHit); meHp -= d; out.push({ by: "foe", dmg: d, meHp, foeHp }); }
  }
  return out;
}
const DUEL_SWING_MS = 520;
function DuelOverlay({ duel, progress, onClose }: { duel: { rank: number; name: string; title: string; win: boolean; playerRoll: number; opponentRoll: number; bonus: number; silver: number }; progress: CharacterProgress; onClose: () => void }) {
  const swings = useMemo(() => duelSwings(duel.playerRoll, duel.opponentRoll), [duel.playerRoll, duel.opponentRoll]);
  const meMax = Math.max(1, duel.opponentRoll), foeMax = Math.max(1, duel.playerRoll);
  // step: -1 = 다가서기 · 0..n-1 = 몇 번째 공격 · n = 결과
  const [step, setStep] = useState(-1);
  const done = step >= swings.length;
  useEffect(() => {
    if (done) { const t = window.setTimeout(onClose, 2000); return () => window.clearTimeout(t); }
    const t = window.setTimeout(() => setStep((v) => v + 1), step < 0 ? 450 : DUEL_SWING_MS);
    return () => window.clearTimeout(t);
  }, [step, done, onClose]);
  const sw = step >= 0 && step < swings.length ? swings[step] : null;
  const last = swings[swings.length - 1];
  const meHp = done ? last?.meHp ?? meMax : sw ? sw.meHp : meMax;
  const foeHp = done ? last?.foeHp ?? foeMax : sw ? sw.foeHp : foeMax;
  const meStrike = sw?.by === "me", foeStrike = sw?.by === "foe";
  return (
    <div className={`duel-overlay duel-fight ${done ? "is-done" : ""} ${duel.win ? "win" : "lose"}`} role="status" onClick={done ? onClose : undefined}>
      {!done && <button type="button" className="duel-skip" onClick={(e) => { e.stopPropagation(); setStep(swings.length); }}>스킵 ›</button>}
      <div className="duel-stage">
        <div className={`duel-fighter me ${step >= 0 ? "engaged" : ""} ${meStrike ? "striking" : ""} ${foeStrike ? "hurt" : ""} ${done && !duel.win ? "down" : ""}`}>
          <EquippedCharacter worn={progress.equippedGear} wornLevels={progress.gearSetLevels} key={`me-${step}`} mode={meStrike ? "attack" : "idle"} frame={meStrike ? HERO_ATTACK_IMPACT : 0} weaponKind={progress.equippedWeaponKind ?? "sword"} weaponLevel={weaponHuntLevel(progress.equippedWeaponKind ?? "sword", progress.equippedWeaponLevel, progress.expeditionWeaponForge ?? {})} shoulder={progress.equippedShoulder} character={progress.activeCharacter} armorLevel={progress.armorLevel} />
          {foeStrike && sw && <b key={`fm-${step}`} className="duel-float foe-dmg">-{Math.round(sw.dmg).toLocaleString()}</b>}
        </div>
        <div className={`duel-fighter foe ${step >= 0 ? "engaged" : ""} ${foeStrike ? "striking" : ""} ${meStrike ? "hurt" : ""} ${done && duel.win ? "down" : ""}`}>
          <span className="shadow-figure big" aria-hidden="true"><img className="shadow-portrait" src={assetUrl(`ui/events/shadow-${Math.min(3, Math.max(1, duel.rank + 1))}.webp`)} alt="" /></span>
          {meStrike && sw && <b key={`mf-${step}`} className="duel-float me-dmg">-{Math.round(sw.dmg).toLocaleString()}</b>}
        </div>
      </div>
      <div className="duel-hud">
        <div className="duel-side me"><b>나</b><i className="duel-bar"><em style={{ width: `${(meHp / meMax) * 100}%` }} /></i><span>{Math.floor(duel.playerRoll).toLocaleString()}</span></div>
        <b className="duel-vs">{done ? (duel.win ? "승리" : "패배") : "VS"}</b>
        <div className="duel-side foe"><b>{duel.name}</b><i className="duel-bar foe"><em style={{ width: `${(foeHp / foeMax) * 100}%` }} /></i><span>{Math.floor(duel.opponentRoll).toLocaleString()}</span></div>
      </div>
      {done && <small className="duel-result">{duel.win ? `주간 기록 +${duel.bonus.toFixed(2)} · 은화 ${duel.silver} · 견갑 조각 10${ALLIES_ON ? " · 동료 조각 3" : ""} 획득` : ALLIES_ON ? "장비 강화와 동료 성급으로 전투력을 올리고 다시 도전하세요" : "장비를 강화해 전투력을 올리고 다시 도전하세요"}</small>}
    </div>
  );
}
