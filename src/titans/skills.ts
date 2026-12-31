/**
 * 스킬 효과 테이블 — castSkill·자동 시전·카드 UI·프리뷰가 같은 숫자를 본다.
 *
 * 정리 원칙 (스킬 점검 후):
 * - 20종 전부 실효과. 슬롯당 4종은 역할이 서로 다르다 (같은 버프 중복 없음).
 * - 레벨 = 효과 ×(1 + 0.05×(Lv-1)) — 강화 골드가 실제 DPS를 산다.
 * - 버프 지속은 배속에 맞춰 실시간이 줄어든다 (쿨타임과 대칭 → 업타임 불변).
 *
 * 풀 용어:
 *   탭 풀 = 탭·시동기·마무리 (computeTapHit 경유) · 동료 풀 = 동료 자동 공격 · 영웅 풀 = 영웅 자동 공격
 */
import { SKILLS, type TitanSkillDef, type TitanSkillId, type TitanSkillSlot } from "./model";
import { ALLIES_ON } from "../progression/contentCut";
import type { Tier } from "./allyRoster";
import { CHARACTER_HUNT_STATS, characterPassiveTotals, type CharacterHuntStat } from "./characterKit";

export type BuffKind = "crit" | "clone" | "war" | "haste" | "freeze" | "burn";

export type SkillEffect =
  /** 탭 배율 단발 (starter/finisher). buff가 있으면 덤으로 건다 */
  | { kind: "hit"; mult: number; buff?: BuffKind; buffValue?: number }
  /** 처형 — 보스 HP 30% 미만이면 lowMult */
  | { kind: "execute"; mult: number; lowMult: number }
  /** 지속 버프 (linkA/linkB). value: crit=치명 확률 가산, clone=탭 배율, war=동료 배율, haste=영웅 공속 배율, burn=초당 탭 배율 */
  | { kind: "buff"; buff: BuffKind; value: number; bossOnly?: boolean }
  /** 상시 패시브 */
  | { kind: "passive"; stat: "tapDmg" | "critChance" | "bossTime" | "allyDmg"; value: number; perLevel: number };

export const SKILL_EFFECTS: Record<TitanSkillId, SkillEffect> = {
  // ── 시동기: 탭 배율 단발. 서로 다른 부가 효과 ──
  strike: { kind: "hit", mult: 27 },   // 2026-12-30 쿨 12 → 8초(슬롭 평가 "스킬 사이 빈틈") · 초당 세기는 그대로(40/12 ≈ 27/8)
  pierce: { kind: "hit", mult: 52 },
  emberCut: { kind: "hit", mult: 36, buff: "burn", buffValue: 4 },
  frostEdge: { kind: "hit", mult: 40, buff: "freeze" },
  // ── 연계 A: 치명 · 치명(짧게 자주) · 동료 강화 · 영웅 가속 ──
  crit: { kind: "buff", buff: "crit", value: 0.45 },
  waterStep: { kind: "buff", buff: "crit", value: 0.35 },
  stoneGuard: { kind: "buff", buff: "war", value: 1.8 },
  galeChain: { kind: "buff", buff: "haste", value: 0.5 },
  // ── 연계 B: 분신 · 동료 번개 · 강한 분신(짧게) · 보스 화상 ──
  clone: { kind: "buff", buff: "clone", value: 2 },
  thunderLink: { kind: "buff", buff: "war", value: 1.5 },
  bloodMoon: { kind: "buff", buff: "clone", value: 2.4 },
  dragonBreath: { kind: "buff", buff: "burn", value: 10, bossOnly: true },
  // ── 마무리: 파티 고무 · 최대 단발 · 빙결 · 처형 ──
  warcry: { kind: "hit", mult: 60, buff: "war", buffValue: 1.6 },
  meteor: { kind: "hit", mult: 85 },
  tidalBurst: { kind: "hit", mult: 66, buff: "freeze" },
  voidFinish: { kind: "execute", mult: 72, lowMult: 110 },
  // ── 패시브: 탭 · 치명 · 보스 시간 · 동료 ──
  steel: { kind: "passive", stat: "tapDmg", value: 0.2, perLevel: 0.02 },
  focus: { kind: "passive", stat: "critChance", value: 0.08, perLevel: 0.005 },
  guardianSoul: { kind: "passive", stat: "bossTime", value: 4, perLevel: 0.3 },
  elementalMastery: { kind: "passive", stat: ALLIES_ON ? "allyDmg" : "tapDmg", value: 0.12, perLevel: 0.01 },   // 동료를 뺀 동안(progression/contentCut)은 탭 피해 — 효과 없는 칸이었다 (2026-12-31)
};

export const SLOT_LABEL: Record<TitanSkillSlot, string> = { starter: "시동기", linkA: "연계 A", linkB: "연계 B", finisher: "마무리", passive: "패시브" };
export const SLOT_ORDER: TitanSkillSlot[] = ["starter", "linkA", "linkB", "finisher", "passive"];
/** 역할 배지(2026-12-22 라이브 점검 4번 "역할이 아이콘으로 안 읽혀요") — 연계 A · B 는 한 역할. 색은 src/ui/skillRoles.css(시동 마젠타 · 연계 보라 · 마무리 금 · 패시브 회색) */
export type SkillRole = "starter" | "link" | "finisher" | "passive";
export const SLOT_ROLE: Record<TitanSkillSlot, SkillRole> = { starter: "starter", linkA: "link", linkB: "link", finisher: "finisher", passive: "passive" };
export const SKILL_ROLE_LABEL: Record<SkillRole, string> = { starter: "시동", link: "연계", finisher: "마무리", passive: "패시브" };
export const ELEMENT_LABEL_KR: Record<TitanSkillDef["element"], string> = { blade: "무기", wind: "바람", fire: "불", earth: "땅", light: "빛" };   // blade 는 예전 "북" — 장착 무기로 (2026-10-28)

/**
 * 스킬 등급 (2026-10-28, 사용자: "스킬 탭에 복잡한 탭들 모두 삭제하고 전체 스킬 등급별 설계해서 애니메이션 이펙트") — 동료와 같은 6등급.
 * 학습 비용(SP · 코어) 오름차순으로 등급마다 둘씩 — 탭 하나에 일반 → 초월 순으로 다 보이고, 등급이 높을수록 시전 연출(hunt-motion.css .skill-tier-fx)이 커진다.
 * 효과 · 수치 · 슬롯은 그대로(등급은 보이는 묶음과 연출만). 은퇴 스킬도 표에 두어 옛 저장에서 보여도 등급이 있다
 */
export const SKILL_TIER: Record<TitanSkillId, Tier> = {
  strike: "N", steel: "N",
  emberCut: "R", crit: "R",
  frostEdge: "SR", stoneGuard: "SR",
  clone: "SSR", guardianSoul: "SSR",
  thunderLink: "UR", meteor: "UR",
  voidFinish: "LR", elementalMastery: "LR",
  pierce: "R", waterStep: "R", focus: "SR", galeChain: "SR", bloodMoon: "SSR", warcry: "SSR", dragonBreath: "UR", tidalBurst: "UR",
};
export const BUFF_LABEL: Record<BuffKind, string> = { crit: "치명", clone: "분신", war: "고무", haste: "가속", freeze: "빙결", burn: "화상" };

/** 레벨 배율 — 강화가 실효과를 산다 */
export function skillLevelMult(level: number): number {
  return 1 + Math.max(0, level - 1) * 0.05;
}

export function passiveValue(id: TitanSkillId, level: number): number {
  const e = SKILL_EFFECTS[id];
  if (e.kind !== "passive" || level <= 0) return 0;
  return e.value + Math.max(0, level - 1) * e.perLevel;
}

/** 장착·학습한 패시브 합 — 전투 계산용. owned(가진 캐릭터)를 주면 캐릭터 패시브(titans/characterKit, 2026-12-09)도 더한다 */
export function passiveTotals(
  learned: TitanSkillId[],
  equipped: Partial<Record<TitanSkillSlot, TitanSkillId>>,
  levels: Record<TitanSkillId, number>,
  owned?: readonly string[],
): Record<CharacterHuntStat, number> {
  const out = owned ? characterPassiveTotals(owned) : (Object.fromEntries(CHARACTER_HUNT_STATS.map((k) => [k, 0])) as Record<CharacterHuntStat, number>);
  const id = equipped.passive;
  if (!id || !learned.includes(id)) return out;
  const e = SKILL_EFFECTS[id];
  if (e.kind === "passive") out[e.stat] += passiveValue(id, levels[id] ?? 1);
  return out;
}

/** 버프 지속(ms, 실시간) — 배속만큼 줄여 쿨타임과 대칭 */
export function buffDurationMs(def: TitanSkillDef, level: number, battleSpeed: number): number {
  return (def.durationSec * 1000 * (1 + Math.max(0, level - 1) * 0.02)) / Math.max(1, battleSpeed);
}

/** 카드에 보여줄 효과 한 줄 — 숫자로 비교 가능하게 */
export function skillEffectLabel(id: TitanSkillId, level: number): string {
  const def = SKILLS.find((s) => s.id === id)!;
  const e = SKILL_EFFECTS[id];
  const m = skillLevelMult(Math.max(1, level));
  const dur = def.durationSec > 0 ? ` · ${def.durationSec}초` : "";
  const cd = def.cooldownSec > 0 ? ` · 쿨 ${def.cooldownSec}초` : "";
  switch (e.kind) {
    case "hit": {
      const extra = e.buff === "burn" ? ` + 화상 초당 탭×${(e.buffValue! * m).toFixed(1)}` : e.buff === "freeze" ? " + 보스 시간 정지" : e.buff === "war" ? (ALLIES_ON ? ` + 동료 ×${(e.buffValue! * m).toFixed(2)}` : ` + 탭 피해 +${Math.round((e.buffValue! * m - 1) * 100)}%`) : "";
      return `탭 ×${Math.round(e.mult * m)}${extra}${dur}${cd}`;
    }
    case "execute":
      return `탭 ×${Math.round(e.mult * m)} · HP 30%↓ ×${Math.round(e.lowMult * m)}${cd}`;
    case "buff": {
      const v = e.value * m;
      const text =
        e.buff === "crit" ? `치명 확률 +${Math.round(v * 100)}%`
        : e.buff === "clone" ? `탭 ×${v.toFixed(2)}`
        : e.buff === "war" ? (ALLIES_ON ? `동료 ×${v.toFixed(2)}` : `탭 피해 +${Math.round((v - 1) * 100)}%`)
        : e.buff === "haste" ? `영웅 공속 +${Math.round((1 / v - 1) * 100)}%`
        : e.buff === "burn" ? `보스 화상 초당 탭×${v.toFixed(1)}`
        : "빙결";
      return `${text}${dur}${cd}`;
    }
    case "passive": {
      const v = passiveValue(id, Math.max(1, level));
      return e.stat === "tapDmg" ? `탭 피해 +${Math.round(v * 100)}%`
        : e.stat === "critChance" ? `치명 확률 +${(v * 100).toFixed(1)}%`
        : e.stat === "bossTime" ? `보스 제한시간 +${v.toFixed(1)}초`
        : `동료 피해 +${Math.round(v * 100)}%`;
    }
  }
}

/**
 * 스킬의 평균 기여도(%) — 프리셋 프리뷰용 근사. 탭 풀 기준.
 * hit: mult/cd(초당 탭 배수)를 초당 탭 2회 대비 %. buff: 업타임 × 효과.
 */
export function skillPreviewPct(id: TitanSkillId, level: number): number {
  const def = SKILLS.find((s) => s.id === id)!;
  const e = SKILL_EFFECTS[id];
  const m = skillLevelMult(Math.max(1, level));
  const uptime = def.cooldownSec > 0 ? Math.min(1, def.durationSec / def.cooldownSec) : 0;
  switch (e.kind) {
    case "hit": return Math.round(((e.mult * m) / def.cooldownSec / 2) * 100 + (e.buff === "burn" ? uptime * e.buffValue! * m * 50 : e.buff === "war" ? uptime * (e.buffValue! * m - 1) * 100 : 0));
    case "execute": return Math.round(((e.mult * m) / def.cooldownSec / 2) * 100);
    case "buff":
      return Math.round(
        e.buff === "crit" ? uptime * e.value * m * 2.2 * 100
        : e.buff === "clone" ? uptime * (e.value * m - 1) * 100
        : e.buff === "war" ? uptime * (e.value * m - 1) * 100
        : e.buff === "haste" ? uptime * (1 / e.value - 1) * 45
        : e.buff === "burn" ? uptime * e.value * m * 50
        : 0,
      );
    case "passive": {
      const v = passiveValue(id, Math.max(1, level));
      return Math.round(e.stat === "bossTime" ? v * 3 : v * 100);
    }
  }
}

/** 자동 시전 순서 — 버프(연계)를 먼저 걸고 단발을 넣는다 */
export function autoSkillOrder(): TitanSkillId[] {
  const rank = (s: TitanSkillDef) => (s.slot === "linkA" ? 0 : s.slot === "linkB" ? 1 : s.slot === "starter" ? 2 : s.slot === "finisher" ? 3 : 9);
  return [...SKILLS].filter((s) => s.slot !== "passive").sort((a, b) => rank(a) - rank(b)).map((s) => s.id);
}

/**
 * 자동 장착 (2026-11-19, 사용자 "칸마다 가장 좋은 스킬 자동 장착") — 프리셋 3종(균형 · 탭 폭발 · 원정대, 화면에선 이미 숨겨져 있었다)을 대신한다.
 * 칸마다 배운 스킬 중 예상 보정(skillPreviewPct — 스킬 탭 '+N%' 와 같은 값)이 가장 큰 것. 같으면 지금 낀 것 → 높은 등급 → 높은 Lv.
 * 닫힌 칸(open 이 false — 비트 숙련 0)과 배운 스킬이 없는 칸은 지금 장착을 그대로 둔다.
 */
const TIER_ORDER: readonly Tier[] = ["N", "R", "SR", "SSR", "UR", "LR"];
type LoadoutInv = { learned: readonly TitanSkillId[]; levels: Partial<Record<TitanSkillId, number>>; equipped: Partial<Record<TitanSkillSlot, TitanSkillId>> };
export function bestSkillLoadout(inv: LoadoutInv, open: (slot: TitanSkillSlot) => boolean = () => true): Partial<Record<TitanSkillSlot, TitanSkillId>> {
  const out: Partial<Record<TitanSkillSlot, TitanSkillId>> = { ...inv.equipped };
  for (const slot of SLOT_ORDER) {
    if (!open(slot)) continue;
    const cands = SKILLS.filter((s) => s.slot === slot && inv.learned.includes(s.id));
    if (!cands.length) continue;
    const key = (id: TitanSkillId) => [skillPreviewPct(id, inv.levels[id] ?? 1), inv.equipped[slot] === id ? 1 : 0, TIER_ORDER.indexOf(SKILL_TIER[id]), inv.levels[id] ?? 1];
    const better = (a: TitanSkillId, b: TitanSkillId) => { const ka = key(a), kb = key(b); for (let i = 0; i < ka.length; i += 1) if (ka[i] !== kb[i]) return ka[i] > kb[i]; return false; };
    out[slot] = cands.map((s) => s.id).reduce((best, id) => (better(id, best) ? id : best));
  }
  return out;
}

/**
 * 한 번에 쓰는 스킬 수 상한(2026-12-28, 사용자: "스킬 개수가 너무 많아 초반 1개 중반 2개 후반 3개까지만") — 패시브는 세지 않는다.
 * 지역으로 나눈다: 푸른 초원 · 고비 사막(1~10층) = 초반 1개, 알타이 설원 · 카라코룸 성(11~23층) = 중반 2개, 텡그리 하늘(24층~) = 후반 3개.
 * 칸(SLOT_STAGE_LEVELS)은 그대로 열리고 저장 장착도 그대로 둔다. 상한을 넘긴 옛 장착은 칸 차례(시동 → 연계 A → 연계 B → 마무리) 앞쪽만 쓴다.
 * 수가 줄어든 대신 손맛 조작 보상(skillControl CTL_MAX)을 키웠다.
 */
export const ACTIVE_SKILL_SLOTS: readonly TitanSkillSlot[] = ["starter", "linkA", "linkB", "finisher"];
export const ACTIVE_CAP_STAGES: readonly { from: number; cap: number }[] = [{ from: 1, cap: 1 }, { from: 11, cap: 2 }, { from: 24, cap: 3 }];
export function activeSkillCap(bestStage: number): number {
  let cap = 1;
  for (const s of ACTIVE_CAP_STAGES) if (bestStage >= s.from) cap = s.cap;
  return cap;
}
/** 다음 상한이 열리는 층(없으면 null) */
export function nextActiveCapStage(bestStage: number): number | null {
  return ACTIVE_CAP_STAGES.find((s) => s.from > bestStage)?.from ?? null;
}
/** 지금 쓰는 스킬 칸 — 장착된 활성 칸 중 칸 차례 앞쪽 cap 개 */
export function usableSkillSlots(equipped: Partial<Record<TitanSkillSlot, TitanSkillId>>, cap: number): TitanSkillSlot[] {
  return ACTIVE_SKILL_SLOTS.filter((s) => !!equipped[s]).slice(0, Math.max(0, cap));
}
/** 상한에 맞춘 자동 장착 — 칸마다 고른 뒤 예상 보정이 큰 활성 스킬 cap 개만 남긴다(패시브는 그대로) */
export function cappedSkillLoadout(inv: LoadoutInv, open: (slot: TitanSkillSlot) => boolean, cap: number): Partial<Record<TitanSkillSlot, TitanSkillId>> {
  const out = bestSkillLoadout(inv, open);
  const ranked = ACTIVE_SKILL_SLOTS.filter((s) => !!out[s]).sort((a, b) => skillPreviewPct(out[b]!, inv.levels[out[b]!] ?? 1) - skillPreviewPct(out[a]!, inv.levels[out[a]!] ?? 1));
  for (const s of ranked.slice(Math.max(0, cap))) delete out[s];
  return out;
}
