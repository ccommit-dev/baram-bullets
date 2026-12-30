import { addDailyProgress, rolledDaily } from "../game/expeditionOps";
import { loadBeatRpg, loadCoins, loadCoinsOldUnit, loadCoinsPrevUnit, loadHighScore, saveCoins } from "../game/storage";
import { COIN_UNIT, EXP_UNIT, SILVER_STEP, UNIT_REV, unitDivisors } from "../economy/units";
import { storageRead, storageSet } from "../game/toss";
import { loadForgeSave } from "../forge/storage";
import { loadTitansSave } from "../titans/storage";
import {
  areaIndexFromLegacyStage,
  emptyCharacterProgress,
  levelFromExp,
  normalizeCharacterProgress,
  type CharacterProgress,
} from "./model";

function progressionKey(userHash: string): string {
  return `dodgebullets:progression:v1:${userHash}`;
}

export async function saveCharacterProgress(
  userHash: string,
  value: CharacterProgress,
): Promise<CharacterProgress> {
  const next = normalizeCharacterProgress({ ...value, updatedAt: Date.now() });
  await storageSet(progressionKey(userHash), JSON.stringify(next));
  return next;
}

/**
 * 저장된 진행도를 읽고 레거시 키(코인·대장간·사냥터·비트)를 **메모리에서** 합친다. 쓰지 않는다.
 * changed = 합친 결과가 저장본과 다르다(또는 저장본이 없다) — 그때만 큐를 거쳐 저장한다.
 *
 * 예전에는 읽을 때마다 합친 결과를 저장했고(updatedAt 이 늘 바뀌어 매번 썼다), 그 쓰기가 갱신 큐 밖이었다. 그래서 읽기가 큐의 쓰기와
 * 겹치면 읽은 시점의 오래된 진행도가 나중에 저장돼 방금 지급한 결제·보상이 사라질 수 있었다 (2026-10-02 결제 정산 리뷰에서 발견).
 */
async function readProgress(userHash: string): Promise<{ value: CharacterProgress; changed: boolean; reliable: boolean }> {
  const { value: raw, reliable } = await storageRead(progressionKey(userHash));
  let base: CharacterProgress;
  // 단위 낮추기 2차(economy/units) — 판 번호가 없는 저장은 예전 단위다. 저장이 없어도(예전 코인 키만 있는 계정) 예전 단위로 본다
  let oldUnit = true;
  let fromRev = 0;
  let preV5 = true;
  try {
    const parsed = raw ? (JSON.parse(raw) as Partial<CharacterProgress>) : null;
    // v5 이전 레코드에만 사냥터 기록으로 개척도를 소급 부여한다.
    // 매 로드마다 부여하면 titans가 개척도를 계속 밀어 올려 게이트가 영영 걸리지 않는다.
    preV5 = !parsed || typeof parsed.pioneeredArea !== "number";
    fromRev = parsed && typeof parsed.unitRev === "number" ? parsed.unitRev : 0;
    oldUnit = !parsed || fromRev < UNIT_REV;
    // 정규화 **전에** 바꾼다 — 정규화는 경험치로 레벨을 다시 세는데, 1/10 이 된 필요 경험치에 예전 경험치를 넣으면 레벨이 부풀어 오른다.
    // 지갑 · 경험치 · 보석 · 판 번호를 한 기록에 같이 써서 두 번 나누는 일이 없다. 판마다 배수가 달라 판 번호에서 지금까지의 배수를 곱한다(unitDivisors)
    const record = parsed && oldUnit ? migrateUnits(parsed, fromRev) : parsed;
    base = record ? normalizeCharacterProgress(record) : emptyCharacterProgress();
  } catch {
    base = emptyCharacterProgress();
  }
  // 예전 코인 키(옛 단위 금액)는 판 0 저장에서만 하한으로 본다 — 판 1 저장에서 다시 읽으면 그 뒤에 쓴 지갑이 되살아난다
  const value = await mergeLegacyProgress(userHash, base, preV5, !raw || fromRev === 0, !!raw && (fromRev === 1 || fromRev === 2));
  const same = (a: CharacterProgress, b: CharacterProgress) => JSON.stringify({ ...a, updatedAt: 0 }) === JSON.stringify({ ...b, updatedAt: 0 });
  return { value, changed: !raw || oldUnit || !same(base, value), reliable };
}
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? Math.max(0, v) : 0);

/**
 * 단위 이전 한 번 (economy/units) — 판 번호 fromRev 에서 UNIT_REV 까지.
 * 보석 ÷10(판 2): 가진 보석은 올림. 결제 장부(ledger:<상품>:<거래>:<보석>)도 같이 줄인다 — 환불(revokeConsumable)이 이 수만큼 거둬 가서,
 * 그대로 두면 예전 단위 10배를 거뒀다. 열린 순간 제안의 보너스 보석도 같은 배로
 */
function migrateUnits(parsed: Partial<CharacterProgress>, fromRev: number): Partial<CharacterProgress> {
  const div = unitDivisors(fromRev);
  const gems = (v: unknown) => Math.ceil(num(v) / div.gems);
  const out: Partial<CharacterProgress> = { ...parsed, sharedCoins: Math.floor(num(parsed.sharedCoins) / div.coins), exp: Math.floor(num(parsed.exp) / div.exp), redGems: gems(parsed.redGems), unitRev: UNIT_REV };
  if (div.gems > 1 && Array.isArray(parsed.claimedRewards)) {
    out.claimedRewards = parsed.claimedRewards.map((k) => {
      if (typeof k !== "string" || !k.startsWith("ledger:")) return k;
      const cut = k.lastIndexOf(":");
      return `${k.slice(0, cut + 1)}${gems(Number(k.slice(cut + 1)))}`;
    });
  }
  if (div.gems > 1 && parsed.momentOffers && typeof parsed.momentOffers === "object") {
    out.momentOffers = Object.fromEntries(Object.entries(parsed.momentOffers).map(([id, o]) => [id, o && typeof o === "object" ? { ...o, bonusGems: gems((o as { bonusGems?: unknown }).bonusGems) } : o])) as CharacterProgress["momentOffers"];
  }
  return out;
}

/** 진행도를 믿을 수 있게 읽지 못했다 — 덮어쓰지 않으려고 갱신을 멈춘다 (토스 Storage 응답 없음) */
export class ProgressUnreadableError extends Error {
  constructor() { super("진행도를 읽지 못했다 — 덮어쓰지 않는다"); this.name = "ProgressUnreadableError"; }
}

export async function loadCharacterProgress(userHash: string): Promise<CharacterProgress> {
  const r = await readProgress(userHash);
  // 믿을 수 없는 읽기(토스 Storage 응답 없음)는 화면용으로만 — 저장하지 않는다. 빈 값을 "새 유저"로 저장해 진행도를 지우던 경로 (리뷰 #2)
  if (!r.reliable) return r.value;
  // 합친 결과가 달라졌을 때만 저장 — 그것도 큐로 (그 안에서 다시 읽어 합치므로 최신 위에 쓴다)
  if (r.changed || (QA_BUILD && qaMoneyEnabled() && qaTopUp(r.value) !== r.value)) return updateCharacterProgress(userHash, (current) => current);
  return r.value;
}

/** 지급 확인용 — 진짜 저장소에서 읽었을 때만 값을 준다. 응답이 없으면 null (확인 불가 = 미확인) */
export async function readProgressReliably(userHash: string): Promise<CharacterProgress | null> {
  const r = await readProgress(userHash);
  return r.reliable ? r.value : null;
}

/** 레거시 키를 합친 진행도(메모리) — 저장은 하지 않는다. 저장은 updateCharacterProgress 큐만 */
async function mergeLegacyProgress(
  userHash: string,
  current: CharacterProgress,
  /** 사냥터 최고 기록으로 개척도를 소급 부여할지. v5 이전 레코드 1회만 true. */
  grantPioneerFromTitans = false,
  /** 예전 단위 저장을 막 바꾼 참이다 — 예전 코인 키(옛 단위 금액)를 이번 한 번만 하한으로 본다 */
  oldUnit = false,
  /** 판 1 · 2 저장을 막 바꾼 참이다 — u2 미러 키(÷10 전 금액)를 이번 한 번만 ÷10 하한으로 본다 */
  prevUnit = false,
): Promise<CharacterProgress> {
  const [coins, prevCoins, oldCoins, highScore, beat, forge, titans] = await Promise.all([
    loadCoins(userHash),
    prevUnit ? loadCoinsPrevUnit(userHash) : Promise.resolve(0),
    oldUnit ? loadCoinsOldUnit(userHash) : Promise.resolve(0),
    loadHighScore(userHash),
    loadBeatRpg(userHash),
    loadForgeSave(userHash),
    loadTitansSave(userHash),
  ]);
  const titanExp = Math.floor((Math.max(0, titans.bestStage - 1) * 55) / EXP_UNIT);
  const next = normalizeCharacterProgress({
    ...current,
    exp: Math.max(current.exp, titanExp),
    level: Math.max(current.level, levelFromExp(titanExp)),
    // 레거시 코인 키는 **하한**이지 권위가 아니다.
    // 그대로 덮어쓰면 방치 정산·대장간 이관처럼 sharedCoins에만 들어온 금액이
    // 다음 로드에서 통째로 사라진다. 단일 진실 소스는 sharedCoins다.
    sharedCoins: Math.max(current.sharedCoins, coins, Math.floor(prevCoins / SILVER_STEP), Math.floor(oldCoins / COIN_UNIT)),
    enhancementMaterials: Math.max(current.enhancementMaterials, forge.shards),
    equippedWeaponLevel: Math.max(current.equippedWeaponLevel, forge.level),
    bestForgeLevel: Math.max(current.bestForgeLevel, forge.bestLevel),
    armorLevel: forge.armorLevel,
    // v5 이전 유저 — 사냥터 최고 기록이 속한 지역까지는 개척 완료로 인정한다(소급 잠금 없음).
    // 이후 로드에서는 grantPioneerFromTitans=false라 성문 방어만 개척도를 올린다.
    pioneeredArea: grantPioneerFromTitans
      ? Math.max(current.pioneeredArea, areaIndexFromLegacyStage(titans.bestStage))
      : current.pioneeredArea,
    dodgeBestScore: Math.max(current.dodgeBestScore, highScore),
    titanBestStage: Math.max(current.titanBestStage, titans.bestStage),
    beatSkills: Object.fromEntries(
      Object.entries(current.beatSkills).map(([id, value]) => [
        id,
        Math.max(value, beat.skills[id as keyof typeof beat.skills]),
      ]),
    ) as CharacterProgress["beatSkills"],
    // 비트 sp는 "지금까지 번 총량"이고 skillPoints는 "쓰고 남은 잔액"이다. max()로 합치면
    // 스킬 학습으로 쓴 SP가 다음 로드에서 그대로 환불된다 (코인과 같은 함정). 이미 합산한
    // 양(beatSpMigrated)을 기록해 증가분만 더한다.
    skillPoints: current.skillPoints + Math.max(0, beat.sp - current.beatSpMigrated),
    beatSpMigrated: Math.max(current.beatSpMigrated, beat.sp),
  });
  return next;
}

/** 레거시 키를 다시 합쳐 저장 — 허브 복귀 등. 화면이 들고 있던 진행도가 아니라 **저장본**에서 출발한다 (큐) */
export function migrateLegacyProgress(userHash: string): Promise<CharacterProgress> {
  return updateCharacterProgress(userHash, (current) => current);
}

/**
 * 지갑 잔고를 절대값으로 확정하는 **유일한** 쓰기 경로.
 *
 * `sharedCoins`가 단일 진실 소스이고 레거시 코인 키는 그 미러다.
 * 한쪽만 쓰면 다음 로드에서 `Math.max`가 높은 쪽을 살려 소비가 취소된다 —
 * 원정대 보급소·비트 상점 구매가 실제로 그렇게 환불되고 있었다.
 * 잔고를 낮추는 코드는 반드시 이 함수를 거쳐야 한다.
 */
export async function setWalletBalance(
  userHash: string,
  balance: number,
): Promise<CharacterProgress> {
  const next = Math.max(0, Math.floor(balance));
  await saveCoins(userHash, next);
  return updateCharacterProgress(userHash, (current) => ({ ...current, sharedCoins: next }));
}

/** 테스트용 보석 무제한 — 설정 메뉴 토글. 켜져 있으면 저장 때마다 보석을 999,999 로 채운다 (실결제 검증 아님, 로컬 플래그) */
export const QA_GEMS_KEY = "dodgebullets:qa-gems";
/** 테스트 모드 플래그 — 설정의 빌드 라벨 7번 탭. 이게 켜져야(또는 DEV) 보석 무제한 메뉴가 보인다 */
export const QA_MODE_KEY = "dodgebullets:qa-mode";
/**
 * **QA 빌드** — 테스트 우회 다섯 경로(원화 상품 무료 지급 · 보석 무제한 자동 충전 · 빌드 라벨 7탭 테스트 모드 · 무료 상점 플래그 ·
 * 설정의 보석 무제한 메뉴)가 열리는 유일한 스위치 (2026-10-02).
 * 개발 서버(DEV)와 VITE_QA_BUILD=true 로 만든 빌드(CI 디버그 APK · GitHub Pages 테스트판 docs/qa)만 QA 다. 공개 사이트 docs/game 은 2026-12-22부터 QA 가 아니다. 출시 빌드(플레이 AAB · ait build)는
 * 플래그가 없어 false 로 접히고, 우회 코드와 그 localStorage 키 문자열이 번들에서 빠진다 — scripts/check-release-build.mjs 가 확인한다.
 * 예전에는 TEST_PHASE = true 하나라 출시 빌드에서도 ₩ 상품이 무료로 지급됐다.
 */
// iOS · 안드로이드 앱 안에서는 QA 빌드(디버그 APK · native:sync:qa 로 만든 iOS)여도 출시처럼 돈다 — 재화 · 해금 우회 없음(2026-12-21, 사용자: "ios/안드로이드는 모두다 릴리즈로"). QA 는 웹(GitHub Pages)과 개발 서버만
const IN_NATIVE_APP = typeof window !== "undefined" && !!(window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.();
export const QA_BUILD: boolean = import.meta.env.DEV || (import.meta.env.VITE_QA_BUILD === "true" && !IN_NATIVE_APP);
/** 테스트 단계 — QA 빌드에서는 기본으로 켜진다(보석 ∞ · 테스트 구매). 출시 빌드에서는 존재하지 않는다 */
export const TEST_PHASE = QA_BUILD;
/** localStorage `dodgebullets:test-phase` = "0" 이면 테스트 단계를 끈다 — 검증 하니스가 실제 경제(보석 차감·구매 게이트)를 볼 때 쓴다 */
export const TEST_PHASE_KEY = "dodgebullets:test-phase";
/**
 * 주소로 테스트 단계 켜고 끄기 (2026-12-17, 사용자: "테스트 모드는 URL 파라미터나 개발용 토글로만 켜지게") — 공개 사이트 · 디버그 APK 에서
 * 주소 끝에 ?test=1 이면 켜고 ?test=0 이면 끈다. 한 번 열면 이 기기에 남는다(설정의 테스트 모드 단추와 같은 키). 출시 빌드에는 없다
 */
if (QA_BUILD && typeof location !== "undefined") {
  try {
    const v = new URLSearchParams(location.search).get("test");
    if (v === "1" || v === "0") localStorage.setItem(TEST_PHASE_KEY, v);
  } catch { /* 저장 불가 환경 — 기본값으로 */ }
}
/**
 * 신규 유저로 보기 (2026-11-13, 사용자 목표 "설계한 흐름을 직접 볼 길이 없다") — QA 빌드에서 "fresh" 면 빈 저장(`<hash>:fresh`)으로
 * 들어가고 테스트 모드(전부 해금 · 보석 ∞)를 끈다. 원래 QA 저장은 그대로 남아 끄면 돌아간다. 출시 빌드에는 없다
 */
export const QA_PROFILE_KEY = "dodgebullets:qa-profile";
export function freshProfileActive(): boolean {
  if (!QA_BUILD) return false;
  try { return typeof localStorage !== "undefined" && localStorage.getItem(QA_PROFILE_KEY) === "fresh"; } catch { return false; }
}
/** 저장 식별값 — 신규 유저로 보기면 따로 둔 빈 저장 */
export function profileHash(hash: string): string {
  return freshProfileActive() ? `${hash}:fresh` : hash;
}
/**
 * 테스트 단계 켜짐? — "1" 켬 · "0" 끔 · 없으면 **개발 서버만 켜짐**(2026-12-17, 사용자: "신규 유저 기본값에서 보석 자동 충전과 테스트 문구를 끄고,
 * 테스트 모드는 URL 파라미터나 개발용 토글로만"). 공개 사이트 · 디버그 APK 는 처음부터 실제 경제(보석 충전 없음 · 해금 순서대로)로 시작하고,
 * 설정의 테스트 모드 단추나 주소 ?test=1 로 켠다. 12-03 ~ 12-17 에는 QA 빌드면 기본으로 켜졌었다("테스트니 모든 콘텐츠 해금해줘").
 * 그 기간 공개 사이트 · 디버그 APK 저장에는 자동 충전된 보석(999,999 근처)이 남아 있다. 초기화할지 유지할지는 사용자 결정 전이라
 * 지우지 않는다 — 2026-12-30 부터 스위치 하나로 정한다: save/migrations TEST_PURSE_POLICY(판 3 단계 · 기본 "keep" · 출시 빌드에서만).
 *   같은 처지: 돈 무제한(qa-money)을 켰던 저장의 사냥터 골드 999e12(QA_GOLD_AMOUNT, 화면 999.00T — TitansGame 이 Math.max 로 채워 끈 뒤에도 남는다)와
 *   QA_PURSE 값(은화 9,900만 · 강화석 99.9만 …). 12-17 손맛 리뷰의 "골드 999.00T" 가 이것이다. 고칠 때 셋을 같이 본다.
 * 출시 빌드는 TEST_PHASE 가 false 라 늘 꺼짐
 */
export function testPhaseActive(): boolean {
  if (!TEST_PHASE || freshProfileActive()) return false;
  try {
    if (typeof localStorage === "undefined") return import.meta.env.DEV;
    const v = localStorage.getItem(TEST_PHASE_KEY);
    if (v === "0") return false;
    if (v === "1") return true;
    return import.meta.env.DEV;
  } catch { return import.meta.env.DEV; }
}
export function testModeEnabled(): boolean {
  if (!QA_BUILD) return false;
  if (testPhaseActive() || qaMoneyEnabled()) return true;   // 재화 무제한이면 ₩ 상품도 결제 없이 테스트 지급(2026-12-18)
  try { return typeof localStorage !== "undefined" && localStorage.getItem(QA_MODE_KEY) === "1"; } catch { return false; }
}
export function qaGemsEnabled(): boolean {
  if (!QA_BUILD || freshProfileActive()) return false;
  // 보석 자동 충전은 재화 무제한 스위치를 따른다(2026-12-18) — 끄면 보석도 실제 값, 켜면 보석도 가득
  try { if (typeof localStorage !== "undefined" && localStorage.getItem(QA_MONEY_KEY) === "0") return false; } catch { return false; }
  if (qaMoneyEnabled() || testPhaseActive()) return true;
  try { return typeof localStorage !== "undefined" && localStorage.getItem(QA_GEMS_KEY) === "1" && (import.meta.env.DEV || localStorage.getItem(QA_MODE_KEY) === "1"); } catch { return false; }
}
/**
 * 테스트 모드 = 콘텐츠·스킬 칸 전부 해금 (2026-10-16, progression/qaUnlock). QA 빌드에서는 기본 켜짐.
 * 2026-12-18 사용자: "해금+재화 on/off 기능 만들어서 테스트 버전이니 모두 해금 풀어지게 · 재화도 무제한" — 12-17 부터 공개 사이트 · 디버그 APK 는 꺼진 채 시작했는데
 * (테스트 단계를 따라가서) 다시 켜진 채로 시작한다. 설정의 '테스트 · 전부 해금' 줄이 이 키만 1/0 으로 쓴다. 주소 ?test=0 (테스트 단계 끔)이면 기본 꺼짐.
 * 설정의 빌드 라벨 7탭으로 끄면 qa-mode="0" 이 남아 다시 불러와도 해금 규칙이 돌아온다 — removeItem 이면 기본값(켜짐)으로 되돌아간다.
 * 검증 하니스(test-phase=0)는 기본 꺼짐. 출시 빌드는 늘 false (키 문자열도 번들에서 빠진다).
 */
export function qaUnlockAll(): boolean {
  if (!QA_BUILD || freshProfileActive()) return false;
  try {
    const v = typeof localStorage === "undefined" ? null : localStorage.getItem(QA_MODE_KEY);
    if (v === "1") return true;
    if (v === "0") return false;
    // 2026-12-18 QA 평가("배포 빌드에 테스트 표기가 없게 · QA 플래그로 분리") — 공개 사이트 · 디버그 APK 는 주소 ?test=1 을 한 번 연 기기만 기본 켜짐. 개발 서버는 예전처럼 켜짐
    // 2026-12-21 사용자: "웹버전은 테스트 on 으로 모든 재화나 해금 다 풀리게" — 웹 QA 빌드는 다시 기본 켜짐(주소 ?test=0 이면 끔). 12-18 QA 평가 때 ?test=1 기기만 켜던 것을 되돌린다
    return typeof localStorage === "undefined" || localStorage.getItem(TEST_PHASE_KEY) !== "0";
  } catch { return false; }
}
/**
 * 설정의 테스트 줄(전부 해금 · 재화 무제한 · 신규 유저로 보기)을 보일까 (2026-12-18 QA 평가: "설정에 테스트 재화 지급 · 보석 자동 충전이 기본 켜짐으로 노출").
 * 개발 서버, 주소 ?test=1 을 연 기기, 테스트 스위치를 한 번이라도 켠 기기에서만 보인다. 일반 플레이어가 공개 사이트에서 보는 설정에는 없다. 출시 빌드는 늘 false
 */
export function qaToolsVisible(): boolean {
  return QA_BUILD;   // 2026-12-21 웹은 테스트가 기본 켜짐이라 끄고 켜는 줄도 늘 보인다(앱 안에서는 QA_BUILD 가 false)
}
export const QA_GEMS_AMOUNT = 999_999;
/**
 * 돈 무제한 (2026-12-03) — 테스트 단계면 은화 · 강화석 · 인장 · 조각 · 코인 · 표까지 저장할 때마다 이만큼으로 채운다(사냥터 골드는 TitansGame 이 채운다).
 * 개발 서버는 기본 꺼짐 — 브라우저 검사들이 은화 · 골드가 줄어드는지 본다("dodgebullets:qa-money"="1" 로 켠다). 출시 빌드는 늘 꺼짐
 * 공개 사이트(QA 빌드)도 12-17부터 기본 꺼짐 — 12-09 · 12-16 · 12-17 평가가 "상단 재화가 테스트 값에 고정, 써도 안 준다"를 지적했다.
 * 2026-12-18 사용자가 "테스트 버전이니 재화도 무제한"으로 다시 켰다 — 공개 사이트 · 디버그 APK 는 키가 없으면 켜짐(보석 자동 충전 포함, qaGemsEnabled),
 * 설정의 '테스트 · 재화 무제한' 줄이 1/0 을 쓴다. 주소 ?test=0 이면 기본 꺼짐. 개발 서버는 그대로 기본 꺼짐(검사들이 재화가 줄어드는지 본다)
 */
export const QA_MONEY_KEY = "dodgebullets:qa-money";
export const QA_GOLD_AMOUNT = 999e12;
export function qaMoneyEnabled(): boolean {
  if (!QA_BUILD || freshProfileActive()) return false;
  try {
    const v = localStorage.getItem(QA_MONEY_KEY);
    if (v === "1") return true;
    if (v === "0") return false;
    return !import.meta.env.DEV && localStorage.getItem(TEST_PHASE_KEY) !== "0";   // 2026-12-21 웹 QA 빌드는 기본 켜짐(qaUnlockAll 과 같은 규칙) · 개발 서버는 검사들이 은화 감소를 보므로 꺼짐   // 2026-12-18 QA 평가 — 공개 사이트도 ?test=1 을 연 기기만 기본 켜짐(qaUnlockAll 과 같은 규칙)
  } catch { return false; }
}
/**
 * 유료 상품 보이기 (2026-12-21, 사용자: "테스트 버전엔 유료물품 on/off 추가") — QA 빌드에서 "0" 이면 ₩ 상품(재화 · 패키지 · 특별 제안 · 시즌 유료 트랙)을
 * 숨겨 유료 없이 도는 판을 본다. 키가 없으면 보인다(지금까지와 같다). 설정의 '테스트 · 유료 상품' 줄이 1/0 을 쓴다. 출시 빌드는 늘 true(키 문자열도 빠진다)
 */
export const QA_PAID_KEY = "dodgebullets:qa-paid";
export function qaPaidVisible(): boolean {
  if (!QA_BUILD) return true;
  try { return localStorage.getItem(QA_PAID_KEY) !== "0"; } catch { return true; }
}
const QA_PURSE = { sharedCoins: 99_000_000, enhancementMaterials: 999_000, shoulderShards: 99_000, expeditionSeals: 999_000, eventCoins: 999_000, skillPoints: 9_999, towerTickets: 99, beatTicketsBought: 99 } as const;
/** 모자라면 채운 진행도, 넉넉하면 그대로(같은 객체) */
function qaTopUp(p: CharacterProgress): CharacterProgress {
  if (!QA_BUILD) return p;
  const low: Partial<CharacterProgress> = {};
  if (qaGemsEnabled() && p.redGems < QA_GEMS_AMOUNT) low.redGems = QA_GEMS_AMOUNT;
  if (qaMoneyEnabled()) for (const [k, v] of Object.entries(QA_PURSE) as [keyof typeof QA_PURSE, number][]) if (p[k] < v) low[k] = v;
  return Object.keys(low).length > 0 ? { ...p, ...low } : p;
}

/**
 * 진행도 갱신은 **한 줄로 세운다** (2026-10-02) — 읽고·고치고·쓰기 사이에 다른 갱신이 끼면 한쪽이 지워진다.
 * 부팅 결제 복구와 실시간 구매 지급이 동시에 돌 수 있게 되면서 필요해졌다
 */
let progressQueue: Promise<unknown> = Promise.resolve();
export function updateCharacterProgress(
  userHash: string,
  updater: (current: CharacterProgress) => CharacterProgress,
): Promise<CharacterProgress> {
  const run = progressQueue.then(async () => {
    const { value: current, reliable } = await readProgress(userHash);
    if (!reliable) throw new ProgressUnreadableError();
    const next = updater(current);
    return saveCharacterProgress(userHash, qaTopUp(next));
  });
  progressQueue = run.catch(() => undefined);
  return run;
}

export async function grantCharacterReward(
  userHash: string,
  rewardId: string,
  reward: Partial<Pick<CharacterProgress, "exp" | "sharedCoins" | "enhancementMaterials">> & {
    lastContent?: CharacterProgress["lastContent"];
    dodgeStage?: number;
    /** 원정 인장 — 칩·보급 재화 */
    expeditionSeals?: number;
    /** 스킬 조각 — 스킬별 증분 (그 판에 습득해 쓴 스킬의 조각) */
    skillShards?: Partial<Record<string, number>>;
    /**
     * 일일 임무 진행 **증분**. 절대값을 밖에서 계산해 넘기면 화면이 들고 있던 오래된
     * 진행도를 덮어써 오늘치가 날아간다 — 여기 current 로 더한다 (2026-09-28)
     */
    dailyProgress?: { skillKills: number; epicPicks: number; clears: number };
  },
): Promise<CharacterProgress> {
  return updateCharacterProgress(userHash, (current) => {
    if (current.claimedRewards.includes(rewardId)) return current;
    return normalizeCharacterProgress({
      ...current,
      exp: current.exp + Math.max(0, reward.exp ?? 0),
      sharedCoins: current.sharedCoins + Math.max(0, reward.sharedCoins ?? 0),
      enhancementMaterials:
        current.enhancementMaterials + Math.max(0, reward.enhancementMaterials ?? 0),
      dodgeBestStage: Math.max(current.dodgeBestStage, reward.dodgeStage ?? 1),
      expeditionSeals: current.expeditionSeals + Math.max(0, reward.expeditionSeals ?? 0),
      expeditionShards: Object.fromEntries(
        Object.entries(current.expeditionShards).map(([id, n]) => [id, n + Math.max(0, reward.skillShards?.[id] ?? 0)]),
      ) as typeof current.expeditionShards,
      expeditionDaily: reward.dailyProgress
        ? addDailyProgress(rolledDaily(current.expeditionDaily), reward.dailyProgress)
        : rolledDaily(current.expeditionDaily),
      lastContent: reward.lastContent ?? current.lastContent,
      claimedRewards: [...current.claimedRewards, rewardId],
    });
  });
}
