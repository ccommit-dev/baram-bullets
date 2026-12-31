import { HEROES, bigUnit, formatGold, heroDps, tapDamage, type TitanHeroId } from "../titans/model";
import { combatPower, type CharacterProgress } from "../progression/model";
import { effectiveStars, starMultiplier } from "../titans/allies";
import { permanentEffects } from "../progression/crystalTree";
import { ladderEffects } from "../titans/bossLadder";
import { heroRankAtkMul } from "../titans/promotion";
import { gearSetEffects, type GearSetEffects } from "../equipment/gearSets";
import { WEAPON_EFFECTS, weaponForgeBonus } from "../titans/weapons";
import { characterPassiveTotals } from "../titans/characterKit";
import { ALLIES_ON } from "../progression/contentCut";
import { charAtkMul } from "../titans/characterLevel";

/**
 * 전투력 표시 단위 (2026-11-18, 사용자 /goal "수치는 낮은게 핵심" → 고른 안 "전투력 표시만 줄인다").
 * 동료 DPS · 마이페이지 통합 전투력은 화면에서만 ÷100 해서 "전투력"으로 보인다 — 계산(피해 · 체력 · 비교)은 그대로다.
 * 통합 전투력 917,446 → 9,174 · 동료 DPS 160.9K → 1.6K · 처음 동료 DPS 16 → 0.16.
 * 2026-12-30 라이브 점검 5번("전투력 5.2 인데 피해 숫자는 수백까지 뜬다") — ÷100 을 걷었다(100 → 1). 계산 단위가 화면 피해 숫자와 같은 단위라
 * 그대로 보이면 스킬 한 방(실측 3층 76 · 20층 542 · 45층 1,615)보다 전투력(430 · 1,100 · 1,900)이 크고, ÷100 이면 평타 한 방보다도 작았다. 식과 비교는 그대로다
 */
export const POWER_UNIT = 1;

/** 통합 전투력에서 탭 한 번을 초당 몇 번으로 셀까 — 균형 시뮬 · gold-pace 의 손 조작 가정(초당 4탭)과 같다.
 * 탭 공격은 2026-12-11 에 뺐다(사용자: "탭 누르면 공격하는 기능 삭제"). 그래도 이 항(주인공 한 방의 바탕 — 스킬 · 무기 기술 · 화상이 여기에 배율을 곱한다)이
 * 무기 · 대장간 · 세트 성장을 전투력에 보이게 하는 유일한 항이라 무게는 그대로 둔다. 실측: 탭 + 무기 기술 몫은 동료 없는 3층 약 10%, 동료 넷 8층부터 1% 아래 */
export const POWER_TAPS_PER_SEC = 4;

export type PowerParts = { tap: number; allies: number; base: number; total: number };

/** 세트 효과 한 값 — 무기마다 하나만 1 이 아니다(검 탭 · 창 대장 · 활 공격 속도 · 지팡이 스킬). 2026-12-22 예전엔 검 탭만 넣어 창 · 활 · 지팡이 세트를 합성해도 전투력이 그대로였다 */
const setPower = (e: GearSetEffects) => e.tapMul * e.bossMul * e.autoSpeedMul * e.skillDmgMul;

/**
 * 통합 전투력의 구성 (2026-12-07, 성장 검토 P0 "전투력을 실제 강함과 맞춘다").
 * 예전 식은 max(진행 전투력, 탭 + 동료 DPS 합 + …) 이라 동료 레벨이 지수로 커지면 나머지를 덮었고,
 * 동료 성급 · 유물 · 결정 트리 · 대장 사다리 · 승급전 · 세트 파츠는 식에 아예 없어 올려도 숫자가 그대로였다.
 * 이제 사냥터 피해식(TitansGame tapBaseNow · 동료 피해)과 같은 배율을 곱한다:
 *  - 탭: 무기 종류 × 세트(setPower) × 숙련+대장간 눈금 × 대장 사다리 × 결정 트리·유물 × 승급전 × 캐릭터 패시브 × 장착 캐릭터 레벨(2026-12-21 titans/characterLevel) — 초당 4탭으로 센다
 *  - 동료: 편성된 동료만, 레벨 DPS × 성급 × 대장 사다리 × 결정 트리·유물 × 견갑 강화 × 캐릭터 패시브(2026-12-09 titans/characterKit — 가진 캐릭터)
 *  - 바닥: 진행 전투력(레벨 · 최고 층 · 도감 …) — 새 계정도 0 이 아니게. max 가 아니라 더한다(어느 성장이든 숫자가 움직이게)
 * 버프 · 치명 · 스킬 · 약점처럼 전투 중에 오르내리는 것은 넣지 않는다.
 */
export function powerParts(progress: CharacterProgress, heroes: Partial<Record<TitanHeroId, number>>, weaponMastery: number, swordLevel = progress.bestForgeLevel): PowerParts {
  const kind = progress.equippedWeaponKind ?? "sword";
  const perm = permanentEffects(progress);
  const ladder = ladderEffects(progress.bossLadder);
  const chars = characterPassiveTotals(progress.ownedCharacters);
  const forge = weaponForgeBonus(kind, swordLevel, progress.expeditionWeaponForge ?? {});
  const tap = WEAPON_EFFECTS[kind].tapMul * WEAPON_EFFECTS[kind].closeMul   // 근접 피해 배율(2026-12-31) — 사냥터 피해식(TitansGame applyDamage)과 같이
    * setPower(gearSetEffects(progress.equippedGear, kind, progress.gearSetLevels, progress.gearTiers))
    * tapDamage(Math.max(0, weaponMastery) + forge)
    * ladder.tapMul * perm.tapMul * heroRankAtkMul(progress.heroRank ?? 0) * (1 + chars.tapDmg) * charAtkMul(progress);
  const shoulder = 1 + (progress.armorLevel ?? 0) * 0.02;
  const allyRaw = (ALLIES_ON ? progress.partyIds : []).reduce(   // 동료 콘텐츠 제외(progression/contentCut) — 싸우지 않는 동료는 전투력에도 없다
    (sum, id) => {
    const level = heroes[id] ?? 0;
    const def = HEROES.find((h) => h.id === id);
    if (!def || level <= 0) return sum;
    return sum + heroDps(def, level) * starMultiplier(effectiveStars(progress.allyStars[id], level));
  }, 0);
  const allies = allyRaw * ladder.allyMul * perm.allyMul * shoulder * (1 + chars.allyDmg);
  // 바닥에도 장착 캐릭터 레벨을 곱한다 — 초반엔 탭 항이 바닥의 1% 남짓이라 탭에만 곱하면 캐릭터마다 전투력이 같은 숫자로 보였다(2026-12-21 캐릭터 칩 실측: Lv 1 · 13 모두 11)
  const base = combatPower(progress) * charAtkMul(progress);
  return { tap, allies, base, total: tap * POWER_TAPS_PER_SEC + allies + base };
}

/**
 * 통합 전투력(계산 단위) — 마이페이지 · 장비창 칩 · 기록 카드 · 사냥터 전투력 알림이 같은 값을 쓴다.
 * 넷째 인자(숙련 합)는 예전 호출과 맞추려고 남겨 두었다 — 비트 숙련은 진행 전투력(바닥)에 이미 들어 있다.
 */
export function unifiedPower(progress: CharacterProgress, heroes: Partial<Record<TitanHeroId, number>>, weaponMastery: number, _mastery?: number, forgeBest = progress.bestForgeLevel): number {
  return Math.max(1, Math.round(powerParts(progress, heroes, weaponMastery, forgeBest).total));
}

export function powerValue(raw: number): number {
  return Math.max(0, raw) / POWER_UNIT;
}

/** 전투력 A → B 두 값 — 반올림하면 같아지는 작은 차이(15 → 15)는 소수 한두 자리까지 늘려 다르게 보이게 (2026-12-07) */
export function formatPowerPair(from: number, to: number): [string, string] {
  const a = formatPower(from), b = formatPower(to);
  if (a !== b) return [a, b];
  const pa = powerValue(from), pb = powerValue(to);
  if (pb >= 10_000) return [a, b];
  for (const d of [1, 2]) { const x = pa.toFixed(d), y = pb.toFixed(d); if (x !== y) return [x, y]; }
  return [a, b];
}

/** 화면 글 — 1 아래는 소수 둘째 · 10 아래는 첫째 · 1만 아래는 정수(천 단위 쉼표) · 그 위는 K/M */
/** "0.37 → 0.41 ▲11%" — 작은 숫자라도 변화가 보이게(2026-12-08: 동료 카드가 "0.02 → 0.02"로 그대로처럼 보였다) */
export function formatPowerChange(from: number, to: number): string {
  const [a, b] = formatPowerPair(from, to);
  if (!(from > 0) || !(to > from)) return `${a} → ${b}`;
  const pct = (to / from - 1) * 100;
  return `${a} → ${b} ▲${pct >= 10 ? Math.round(pct) : pct.toFixed(1)}%`;
}

export function formatPower(raw: number): string {
  const p = powerValue(raw);
  if (p <= 0) return "0";
  if (p < 1) return p.toFixed(2);
  if (p < 10) return p.toFixed(1);
  if (p < 10_000) return Math.round(p).toLocaleString();
  // formatGold stops at T, producing unbounded labels for late-game saves.
  if (!Number.isFinite(p)) return 'MAX';
  if (p >= 999.995e12) return bigUnit(p);
  return formatGold(Math.round(p));
}
