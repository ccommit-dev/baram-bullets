import { skinTable } from "../skin/skinPack";
import { killGold } from "./model";
import type { Tier } from "./allyRoster";
import { ALLIES_ON } from "../progression/contentCut";
/**
 * 유물 (2026-10-26, 사용자: "오늘도 환생 2" 차용 3번 — 대장 사다리를 반복형으로 넓힌다).
 *
 * - 대장을 처음 잡으면 지금처럼 사다리 특성(bossLadder.ts), 이미 잡아 본 높이의 대장을 다시 잡으면 RELIC_DROP_CHANCE 로 유물 조각 1개.
 *   환생 뒤 다시 오르는 길 · 벽 앞 파밍이 모두 "다시 잡기"라 조각이 쌓인다.
 * - 유물은 환생해도 남는다(CharacterProgress.relics — 환생이 비우지 않는다).
 * - 조각 RELIC_SHARDS_PER_STAR 개로 ★1, 그다음부터 같은 수마다 ★ 하나(최대 ★5).
 * - 원정 지도 갈림길 첫 보상에도 조각이 섞인다(game/stages.ts BranchReward.relicShards) — 성문 방어 ↔ 사냥터를 잇는다.
 *
 * 2판 (2026-10-28, 사용자: "유물도 개수를 늘려주고 등급을 동료처럼 메겨서 종류 30개이상 다시생성") — 36종.
 * - 계열 6(불 · 서리 · 황금 · 바람 · 대지 · 별빛) × 등급 6(동료와 같은 N 일반 · R 희귀 · SR 영웅 · SSR 전설 · UR 신화 · LR 초월).
 * - 옛 9종은 id · 효과 수치 그대로 R · SR · SSR 자리에 둔다(옛 저장의 ★ 이 그대로 산다). 새 27종은 등급 배율(N ×0.5 … LR ×2)로.
 * - 세트: 같은 계열 ★1 이상 3개면 세트, 6개 모두면 세트 효과 ×1.5.
 * - 상점 뽑기는 재화별 3종(골드 · 강화석 · 보석) — 비쌀수록 높은 등급 확률이 크다(RELIC_BANNER_RATES · 확률 공시).
 *
 * 5판 (2026-12-11, 사용자: "유물 개수가 너무많아서 개수를 절반으로") — 28종 = 계열 7 × 4. 일반 · 희귀 하나씩 + 불 · 황금 · 대지는 전설 · 초월, 서리 · 바람 · 별빛 · 물결은 영웅 · 신화
 *   (등급 수는 56종의 절반 비율: 일반 7 · 희귀 7 · 영웅 4 · 전설 3 · 신화 4 · 초월 3). 뺀 28종에 넣은 조각은 같은 계열 남는 유물의 남은 조각으로(RETIRED_RELICS). 세트 완성 = 계열 4개 모두.
 *
 * 4판 (2026-10-28, 사용자: "유물 개수도 20개더 늘려줘") — 56종 = 계열 7(물결 추가) × 8(일반 2 · 희귀 2 · 영웅 · 전설 · 신화 · 초월).
 * - 효과 종류별 합계 상한(RELIC_STAT_CAP) — 36종을 모두 ★5 로 모으면 탭 ×3.06 · 대장 시간 +53초(제한 30초)까지 올라 후반 대장 벽이 없어졌다.
 *   상한은 옛 9종 ★5 합(탭 +20% · 대장 시간 +13.5초)의 2 ~ 3배 안 — 많이 모을수록 세지지만 끝이 있다. 세트 효과는 상한 밖(작게).
 */

export type RelicFamily = "fire" | "frost" | "gold" | "wind" | "earth" | "star" | "water";
export const RELIC_FAMILIES: readonly RelicFamily[] = ["fire", "frost", "gold", "wind", "earth", "star", "water"];
export type RelicId =
  | "ember-spark" | "ember-ring" | "lava-heart" | "sun-core"
  | "frost-pebble" | "frost-horn" | "snow-crystal" | "glacier-shield"
  | "copper-coin" | "lucky-coin" | "beaver-crown" | "king-scepter"
  | "wind-leaf" | "pinwheel" | "feather-fan" | "cloud-wing"
  | "river-stone" | "bronze-shovel" | "mountain-heart" | "world-seed"
  | "star-sand" | "star-arrow" | "comet-shard" | "galaxy-pearl"
  | "water-drop" | "kingfisher-feather" | "coral-crown" | "mermaid-harp";

/** 5판에서 뺀 유물 → 같은 계열의 남는 유물(옛 저장의 조각을 옮긴다 — normalizeRelicPair) */
export const RETIRED_RELICS: Readonly<Record<string, RelicId>> = { "cinder-chunk": "ember-spark", "flame-dagger": "ember-ring", "flame-feather": "lava-heart", "phoenix-plume": "sun-core", "icicle": "frost-pebble", "frost-cloak": "frost-horn", "ice-lantern": "snow-crystal", "winter-crown": "glacier-shield", "silver-button": "copper-coin", "gold-map": "lucky-coin", "golden-acorn": "beaver-crown", "treasure-chest": "king-scepter", "dandelion": "wind-leaf", "reed-flute": "pinwheel", "storm-bell": "cloud-wing", "tempest-eye": "cloud-wing", "clay-doll": "river-stone", "oak-shield": "bronze-shovel", "mossy-totem": "mountain-heart", "ancient-root": "world-seed", "firefly-jar": "star-sand", "moon-shell": "star-arrow", "star-compass": "galaxy-pearl", "aurora-orb": "galaxy-pearl", "clam-shell": "water-drop", "reed-rod": "kingfisher-feather", "tide-compass": "coral-crown", "sea-tear": "mermaid-harp" };

/** 유물 하나의 효과 종류 — 수치는 ★ 하나당 */
export type RelicStat = "tapMul" | "allyMul" | "bossMul" | "bossTimeSec" | "idleMul" | "goldMul" | "crystalMul";

export type RelicDef = { id: RelicId; family: RelicFamily; tier: Tier; name: string; stat: RelicStat; perStar: number; blurb: string };

/** 등급 배율 — SR(영웅)이 기준 */
export const RELIC_TIER_POWER: Record<Tier, number> = { N: 0.5, R: 0.75, SR: 1, SSR: 1.25, UR: 1.6, LR: 2 };
/** 효과 종류별 SR 기준 ★ 하나당 값 */
const STAT_BASE: Record<RelicStat, number> = { tapMul: 0.04, allyMul: 0.04, bossMul: 0.045, goldMul: 0.045, idleMul: 0.04, crystalMul: 0.04, bossTimeSec: 1.5 };
const BLURB: Record<RelicStat, string> = { tapMul: "탭 피해", allyMul: "동료 피해", bossMul: "대장 피해", goldMul: "처치 골드", idleMul: "방치 배율", crystalMul: "환생 결정", bossTimeSec: "대장 제한 시간" };
const r3 = (v: number) => Math.round(v * 1000) / 1000;
/**
 * 동료 콘텐츠를 뺀 동안(progression/contentCut) 동료 피해 유물은 처치 골드로 — ALLIES_ON 을 켜면 되돌아간다 (2026-12-31, 2027-01-01 재조정).
 * tapMul 로 돌렸을 때는 탭 유물 11종 ★5 합이 229%인데 상한 60%라 과밀도 3.8배(★14~15째부터 전부 "상한·효과 없음")였다.
 * goldMul 은 원래 네이티브 3종만으로는 67%로 상한(100%)에 못 미쳐 — 합류시켜도 184%/1.4배(아래 RELIC_STAT_CAP.goldMul 인상 포함)로 덜 버려진다.
 */
const liveStat = (stat: RelicStat): RelicStat => (!ALLIES_ON && stat === "allyMul" ? "goldMul" : stat);
const def = (id: RelicId, family: RelicFamily, tier: Tier, name: string, stat0: RelicStat, perStar?: number): RelicDef => {
  const stat = liveStat(stat0);
  return { id, family, tier, name, stat, perStar: perStar ?? r3(STAT_BASE[stat] * RELIC_TIER_POWER[tier]), blurb: BLURB[stat] };
};

// 이름 6판 (2026-12-30, 사용자: "유물이 특색이 없다 · 몽골 초원 리소스 풍에 어색하지 않게") — id · 계열 · 등급 · 효과는 그대로, 물건만 초원 유목 살림 · 무구로(그림 nb-soft-icons relics-steppe-a/b)
export const RELICS: readonly RelicDef[] = skinTable<readonly RelicDef[]>([
  // 불 — 탭 · 동료 · 대장
  def("ember-spark", "fire", "N", "부시 쌈지", "tapMul"),
  def("ember-ring", "fire", "R", "불씨 깍지", "tapMul", 0.04),
  def("lava-heart", "fire", "SSR", "게르 화덕", "bossMul", 0.05),
  def("sun-core", "fire", "LR", "태양 무당 거울", "tapMul"),
  // 서리 — 대장 시간 · 방치 · 대장
  def("frost-pebble", "frost", "N", "서리 샤가이", "idleMul"),
  def("frost-horn", "frost", "R", "산양 뿔나팔", "bossTimeSec", 1.5),
  def("snow-crystal", "frost", "SR", "눈표범 송곳니", "idleMul", 0.04),
  def("glacier-shield", "frost", "UR", "서리 버들 방패", "bossTimeSec"),
  // 황금 — 골드 · 환생 결정
  def("copper-coin", "gold", "N", "구리 엽전", "goldMul"),
  def("lucky-coin", "gold", "R", "준마 금화", "goldMul", 0.04),
  def("beaver-crown", "gold", "SSR", "칸의 왕관", "crystalMul", 0.04),
  def("king-scepter", "gold", "LR", "칸의 황금 패자", "crystalMul"),
  // 바람 — 동료 · 탭 · 대장
  def("wind-leaf", "wind", "N", "룽타 깃발", "allyMul"),
  def("feather-fan", "wind", "SR", "검독수리 깃", "tapMul"),
  def("cloud-wing", "wind", "UR", "매사냥 장갑", "allyMul"),
  // 대지 — 방치 · 대장 시간 · 결정
  def("river-stone", "earth", "N", "어워 돌무지", "bossTimeSec"),
  def("mountain-heart", "earth", "SSR", "사슴돌", "bossMul"),
  def("world-seed", "earth", "LR", "황금 안장", "crystalMul"),
  // 별빛 — 결정 · 골드 · 탭
  def("star-sand", "star", "N", "무당 방울", "crystalMul"),
  def("comet-shard", "star", "SR", "운철 단검", "tapMul"),
  def("galaxy-pearl", "star", "UR", "별자리 무당 북", "goldMul"),
  // 4판 (2026-10-28) — 계열마다 일반 · 희귀 하나씩 더
  def("pinwheel", "wind", "R", "푸른 하닥", "allyMul"),
  def("bronze-shovel", "earth", "R", "쇠 편자", "bossMul"),
  def("star-arrow", "star", "R", "우는 화살", "tapMul"),
  // 물결 — 골드 · 방치 · 동료
  def("water-drop", "water", "N", "마유주 가죽부대", "idleMul"),
  def("kingfisher-feather", "water", "R", "은 마유주 사발", "allyMul"),
  def("coral-crown", "water", "SR", "터키석 머리장식", "bossMul"),
  def("mermaid-harp", "water", "UR", "마두금", "allyMul"),
]);

/**
 * 효과 종류별 유물 합계 상한(★ 효과만 · 세트는 따로) — 2026-10-28 제정, 2027-01-01 재조정.
 * 종류별 ★5 만렙 총합 대비 상한 비율(과밀도)을 손으로 합산해 보면 idleMul 은 1.0배(낭비 0)·bossMul 은 1.59배로 이미 적절한데
 * tapMul(2.08배)·goldMul(allyMul 합류 후 1.84배)·crystalMul(2.2배)은 들쭉날쭉했다. bossMul 의 1.59배를 기준선 삼아 셋만 올린다.
 * bossMul·idleMul·bossTimeSec(대장 제한 시간 자체라 난이도 직결)은 그대로 둔다.
 */
export const RELIC_STAT_CAP: Record<RelicStat, number> = { tapMul: 0.75, allyMul: 0.6, bossMul: 0.6, goldMul: 1.4, idleMul: 0.4, crystalMul: 0.65, bossTimeSec: 10 };

export const RELIC_FAMILY_LABEL: Record<RelicFamily, string> = { fire: "불", frost: "서리", gold: "황금", wind: "바람", earth: "대지", star: "별빛", water: "물결" };
/** 세트 효과 — 같은 계열 ★1 이상 3개 · 6개 모두면 ×1.5 */
export const RELIC_SET: Record<RelicFamily, { name: string; blurb: string }> = {
  fire: { name: "화상", blurb: "피해 10% 화상 추가" },
  frost: { name: "얼어붙은 대장", blurb: "대장 시간 +2초 · 피해 +10%" },
  gold: { name: "황금 손길", blurb: "골드 +25% · 조각 확률 +4%p" },
  wind: { name: "순풍", blurb: ALLIES_ON ? "동료 피해 +15%" : "조각 확률 +4%p" },
  earth: { name: "대지의 품", blurb: "대장 시간 +1초 · 방치 +0.1" },
  star: { name: "별자리", blurb: "탭 피해 +15% · 환생 결정 +10%" },
  water: { name: "물살", blurb: ALLIES_ON ? "동료 피해 +10% · 골드 +10%" : "골드 +10% · 방치 +0.1" },
};
export const RELIC_SET_NEED = 3;
export const RELIC_SET_FULL_MUL = 1.5;
// 세트는 "상한 밖은 작게" — ★1 세 개(조각 9)로 피해 20% 화상이 붙어, 조각 30개를 들여야 닿는 탭 상한(+60%)보다 셌다(2026-12-18 점검 3/7). 0.2 → 0.1(넷이면 0.15)
export const FIRE_SET_BURN_SHARE = 0.1;

/** 다시 잡은 대장이 조각을 떨어뜨릴 확률 */
export const RELIC_DROP_CHANCE = 0.12;
export const RELIC_SHARDS_PER_STAR = 3;
export const RELIC_MAX_STAR = 5;

/** 유물마다 모은 조각 수 (★ 는 조각에서 계산) */
export type RelicState = Partial<Record<RelicId, number>>;

const IDS = new Set<string>(RELICS.map((r) => r.id));

export function normalizeRelics(raw: unknown): RelicState {
  const out: RelicState = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!IDS.has(k) || typeof v !== "number" || !Number.isFinite(v)) continue;
    const n = Math.max(0, Math.min(RELIC_SHARDS_PER_STAR * RELIC_MAX_STAR, Math.floor(v)));
    if (n > 0) out[k as RelicId] = n;
  }
  return out;
}

/** 남은 조각은 상한 없이 읽는다 — 15 에서 자르면 넘친 몫이 말없이 사라졌다. 넘친 몫은 normalizeRelicPair 가 나눈다 */
function readSpareCounts(raw: unknown): RelicState {
  const out: RelicState = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!IDS.has(k) || typeof v !== "number" || !Number.isFinite(v)) continue;
    const n = Math.max(0, Math.floor(v));
    if (n > 0) out[k as RelicId] = n;
  }
  return out;
}

const RELIC_FULL = RELIC_SHARDS_PER_STAR * RELIC_MAX_STAR;
const TIER_RANK: Record<Tier, number> = { N: 0, R: 1, SR: 2, SSR: 3, UR: 4, LR: 5 };

/**
 * 한 유물에 들어갈 수 있는 조각(넣은 조각 + 남은 조각)은 15 개다. 뺀 유물 둘이 한 유물로 모이면(폭풍 방울 + 태풍의 눈 → 구름 날개) 30 개가 되어
 * 넘친 몫이 쓸 곳 없이 잘려 나갔다 (2026-12-14). 넘친 몫은 같은 계열에서 자리가 남은 유물에 높은 등급부터 나눠 주고, 계열이 다 차면 반환한다(보석 환급).
 */
function spreadRelicOverflow(state: RelicState, spare: RelicState): { spare: RelicState; refundShards: number } {
  const out: RelicState = { ...spare };
  let refundShards = 0;
  for (const r of RELICS) {
    const over = (state[r.id] ?? 0) + (out[r.id] ?? 0) - RELIC_FULL;
    if (over <= 0) continue;
    out[r.id] = (out[r.id] ?? 0) - over;
    if (!out[r.id]) delete out[r.id];
    refundShards += giveToKin(state, out, r, over);
  }
  return { spare: out, refundShards };
}

/** 조각 n 개를 같은 계열에서 자리가 남은 유물에 높은 등급부터 준다(올려도 효과 없는 유물은 건너뛴다) — 못 준 수를 돌려준다. out 을 고친다 */
function giveToKin(state: RelicState, out: RelicState, r: RelicDef, n: number): number {
  const room = (id: RelicId) => Math.max(0, RELIC_FULL - (state[id] ?? 0) - (out[id] ?? 0));
  const kin = RELICS.filter((k) => k.family === r.family && k.id !== r.id && !relicNoGain(state, k.id)).sort((a, b) => TIER_RANK[b.tier] - TIER_RANK[a.tier]);
  for (const k of kin) {
    const give = Math.min(n, room(k.id));
    if (give <= 0) continue;
    out[k.id] = (out[k.id] ?? 0) + give;
    n -= give;
    if (n <= 0) break;
  }
  return Math.max(0, n);
}

/**
 * 상한에 막힌 유물(relicNoGain)의 남은 조각 (2026-12-22 봇 피드백 3/7-1) — 강화도 뽑기도 막혀 "3/3" 으로 영영 묶였다(빙하 방패 ★5 의 서리 뿔피리).
 * 넘친 조각과 같은 길로 같은 계열에 넘기고, 계열에 자리가 없으면 반환한다(보석 환급). 저장할 때마다 정규화가 부르므로 강화 직후에도 돈다
 */
function releaseNoGainSpare(state: RelicState, spare: RelicState): { spare: RelicState; refundShards: number } {
  const out: RelicState = { ...spare };
  let refundShards = 0;
  for (const r of RELICS) {
    const n = out[r.id] ?? 0;
    if (n <= 0 || !relicNoGain(state, r.id)) continue;
    delete out[r.id];
    refundShards += giveToKin(state, out, r, n);
  }
  return { spare: out, refundShards };
}

/** 저장 읽기 — 넣은 조각 · 남은 조각을 함께 읽고, 넣은 조각을 ★ 단위로 맞춘다(settleRelicShards). refundShards = 계열이 다 차서 돌려줄 조각 수 */
export function normalizeRelicPair(rawRelics: unknown, rawSpare: unknown): { relics: RelicState; relicSpare: RelicState; refundShards: number } {
  const spare = readSpareCounts(rawSpare);
  // 5판에서 뺀 유물(넣은 조각 · 남은 조각 모두) → 같은 계열 남는 유물의 남은 조각 (2026-12-11)
  for (const raw of [rawRelics, rawSpare]) {
    if (!raw || typeof raw !== "object") continue;
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
      const to = RETIRED_RELICS[k];
      if (!to || typeof v !== "number" || !Number.isFinite(v) || v <= 0) continue;
      spare[to] = (spare[to] ?? 0) + Math.floor(v);
    }
  }
  const s = settleRelicShards(normalizeRelics(rawRelics), spare);
  const spread = spreadRelicOverflow(s.state, s.spare);
  const freed = releaseNoGainSpare(s.state, spread.spare);
  return { relics: s.state, relicSpare: freed.spare, refundShards: spread.refundShards + freed.refundShards };
}

export function relicStars(state: RelicState, id: RelicId): number {
  return Math.min(RELIC_MAX_STAR, Math.floor((state[id] ?? 0) / RELIC_SHARDS_PER_STAR));
}

export function relicMaxed(state: RelicState, id: RelicId): boolean {
  return (state[id] ?? 0) >= RELIC_SHARDS_PER_STAR * RELIC_MAX_STAR;
}

/**
 * 더 올려도 효과가 하나도 늘지 않는 유물(2026-12-21 점검 3/7-1) — ★1 이상인데 다음 ★ 몫이 종류별 합계 상한(RELIC_STAT_CAP)에 다 먹힌다.
 * 빙하 방패 ★5 면 서리 뿔피리 · 강가 돌은 ★ 를 올려도 0초인데 뽑기 · 대장 조각이 계속 나오고 강화 단추도 눌렸다. ★0 은 세트 칸 때문에 남긴다
 */
export function relicNoGain(state: RelicState, id: RelicId): boolean {
  const stars = relicStars(state, id);
  if (stars < 1 || stars >= RELIC_MAX_STAR) return false;
  const d = relicDef(id);
  return cappedStatTotal({ ...state, [id]: (stars + 1) * RELIC_SHARDS_PER_STAR }, d.stat) - cappedStatTotal(state, d.stat) <= 1e-9;
}
/** 조각이 더 나올 수 있는 유물 — 다 모았거나 올려도 효과가 없는 것은 뽑기 · 대장 조각에서 뺀다 */
function relicOpen(state: RelicState, id: RelicId): boolean { return !relicMaxed(state, id) && !relicNoGain(state, id); }

/** 계열에서 ★1 이상인 유물 수 */
export function familyOwned(state: RelicState, family: RelicFamily): number {
  return RELICS.filter((r) => r.family === family && relicStars(state, r.id) >= 1).length;
}

export function setActive(state: RelicState, family: RelicFamily): boolean {
  return familyOwned(state, family) >= RELIC_SET_NEED;
}

export function setFull(state: RelicState, family: RelicFamily): boolean {
  return familyOwned(state, family) >= RELICS.filter((r) => r.family === family).length;
}

/** 대장 재처치 · 갈림길 조각이 고르는 무게 — 낮은 등급이 잘 나온다(뽑기와 따로, 공시 대상 아님) */
export const RELIC_DROP_WEIGHT: Record<Tier, number> = { N: 4, R: 3, SR: 2, SSR: 1, UR: 0.4, LR: 0.15 };

/** 반쯤 모은 유물로 몰아주는 등급 — 영웅(SR) 이하 */
const FOCUS_TIERS: readonly Tier[] = ["N", "R", "SR"];

/**
 * 조각 n 개를 나눠 준다. 반쯤 모은(조각 1~2) 유물이 있으면 그쪽부터(첫 ★ 까지 흩어지지 않게) — 없으면 아직 ★ 가 없는 유물 중
 * 등급 무게(RELIC_DROP_WEIGHT)로, 다 가진 뒤에는 다 오르지 않은 것 중에서. rng 는 시험에서 고정한다. 반환 got = 조각이 들어간 유물 차례.
 */
export function grantRelicShards(state: RelicState, n: number, rng: () => number = Math.random): { state: RelicState; got: RelicId[] } {
  const next: RelicState = { ...state };
  const got: RelicId[] = [];
  for (let i = 0; i < n; i++) {
    const open = RELICS.filter((r) => relicOpen(next, r.id));
    if (!open.length) break;
    const unowned = open.filter((r) => relicStars(next, r.id) < 1);
    // 몰아주기는 영웅(SR) 이하만 — 조각 하나뿐인 전설 이상이 있으면 다음 조각이 100% 그쪽으로 가 무게(초월 약 0.2%)를 건너뛰었다(2026-12-18 점검 3/7).
    // 전설 이상은 아래 unowned 안에서 RELIC_DROP_WEIGHT 로만 뽑힌다
    const started = unowned.filter((r) => (next[r.id] ?? 0) > 0 && FOCUS_TIERS.includes(r.tier));
    const pool = started.length ? started : unowned.length ? unowned : open;
    const total = pool.reduce((a, r) => a + RELIC_DROP_WEIGHT[r.tier], 0);
    let roll = rng() * total;
    let pick = pool[pool.length - 1];
    for (const r of pool) { roll -= RELIC_DROP_WEIGHT[r.tier]; if (roll < 0) { pick = r; break; } }
    next[pick.id] = (next[pick.id] ?? 0) + 1;
    got.push(pick.id);
  }
  return { state: next, got };
}

export type RelicEffects = {
  tapMul: number; allyMul: number; bossMul: number; goldMul: number; idleMul: number; crystalMul: number;
  bossTimeSec: number; burnShare: number; dropBonus: number;
  sets: RelicFamily[];
  /** 6개 모두 모은 계열(세트 ×1.5) */
  fullSets: RelicFamily[];
};

export function relicEffects(state: RelicState): RelicEffects {
  const add: Record<RelicStat, number> = { tapMul: 0, allyMul: 0, bossMul: 0, bossTimeSec: 0, idleMul: 0, goldMul: 0, crystalMul: 0 };
  for (const r of RELICS) add[r.stat] += relicStars(state, r.id) * r.perStar;
  for (const k of Object.keys(add) as RelicStat[]) add[k] = Math.min(add[k], RELIC_STAT_CAP[k]);   // 종류별 합계 상한
  const sets = RELIC_FAMILIES.filter((f) => setActive(state, f));
  const fullSets = RELIC_FAMILIES.filter((f) => setFull(state, f));
  // 세트 세기: 켜지면 1 · 6개 모두면 ×1.5
  const k = (f: RelicFamily) => (fullSets.includes(f) ? RELIC_SET_FULL_MUL : sets.includes(f) ? 1 : 0);
  // 바람 · 물결 세트의 동료 몫 — 동료를 뺀 동안은 피해가 아닌 효과로: 바람(룽타, 행운) 조각 확률 · 물결 방치.
  // 탭 피해로 돌리면 세트는 상한 밖이라 끝까지 모은 탭 배율이 1.96 → 2.76 으로 뛴다 (2026-12-31 실측)
  const allyOff = ALLIES_ON ? 0 : 1;
  return {
    tapMul: (1 + add.tapMul) * (1 + 0.15 * k("star")),
    allyMul: (1 + add.allyMul) * (1 + 0.15 * k("wind") * (1 - allyOff)) * (1 + 0.1 * k("water") * (1 - allyOff)),
    bossMul: (1 + add.bossMul) * (1 + 0.1 * k("frost")),
    goldMul: (1 + add.goldMul) * (1 + 0.25 * k("gold")) * (1 + 0.1 * k("water")),
    idleMul: add.idleMul + 0.1 * k("earth") + 0.1 * k("water") * allyOff,
    crystalMul: (1 + add.crystalMul) * (1 + 0.1 * k("star")),
    // 서리 4 → 2 · 대지 2 → 1 — 넷씩 모으면 합 9초로 유물 대장 시간 상한(10초)과 맞먹었다. 이제 넷씩 4.5초 (2026-12-18 점검 3/7)
    bossTimeSec: add.bossTimeSec + 2 * k("frost") + 1 * k("earth"),
    burnShare: FIRE_SET_BURN_SHARE * k("fire"),
    dropBonus: 0.04 * k("gold") + 0.04 * k("wind") * allyOff,
    sets,
    fullSets,
  };
}

export function relicDef(id: RelicId): RelicDef {
  return RELICS.find((r) => r.id === id)!;
}

/** 한 줄 효과 문구 — "탭 피해 +8%" · "대장 제한 시간 +3초" */
export function relicStatText(d: RelicDef, stars: number): string {
  return relicStatValueText(d, d.perStar * Math.max(1, stars));
}
function relicStatValueText(d: RelicDef, v: number): string {
  if (d.stat === "bossTimeSec") return `${d.blurb} +${(Math.round(v * 100) / 100).toString()}초`;
  if (d.stat === "idleMul") return `${d.blurb} +${v.toFixed(2)}`;
  return `${d.blurb} +${(Math.round(v * 1000) / 10).toString()}%`;
}

/** 효과 종류의 상한 적용 합계 — relicEffects 와 같은 셈 */
export function cappedStatTotal(state: RelicState, stat: RelicStat): number {
  let sum = 0;
  for (const r of RELICS) if (r.stat === stat) sum += relicStars(state, r.id) * r.perStar;
  return Math.min(sum, RELIC_STAT_CAP[stat]);
}

/**
 * 다음 ★ 의 실제 증가 문구 (2026-12-14) — 카드가 ★ 하나 값을 그대로 보여 줘, 종류별 합계 상한(RELIC_STAT_CAP)에 닿은 뒤에도
 * "다음 ★ +n" 이 떴다(빙하 방패 ★5 뒤 서리 뿔피리는 0초). 상한에 닿아 덜 오르면 실제 몫을, 하나도 안 오르면 "상한 도달"을 쓴다.
 */
export function relicNextText(state: RelicState, d: RelicDef): string {
  const stars = relicStars(state, d.id);
  const full = relicStatText(d, stars + 1);
  const gain = cappedStatTotal({ ...state, [d.id]: (stars + 1) * RELIC_SHARDS_PER_STAR }, d.stat) - cappedStatTotal(state, d.stat);
  if (gain <= 1e-9) return `${d.blurb} 상한 도달 · 효과 없음`;
  if (gain < d.perStar - 1e-9) return `${relicStatValueText(d, gain)}만 더 (상한까지)`;
  return full;
}

export function relicIconUrl(id: RelicId): string {
  return `titans/relics/${id}.png`;
}

/**
 * 상점 유물 뽑기 (2026-10-26 · 10-27 재화별 · 10-28 등급 6) — 한 번 = 조각 1개. 10회는 10% 싸다.
 * 재화마다 나오는 등급 확률이 다르다(RELIC_BANNER_RATES). 등급 안에서는 아직 다 모으지 않은 유물 중 균등.
 * 다 모은 등급은 빠지고 남은 등급끼리 비례로 나눈다. 모든 유물이 ★5 면 뽑을 수 없다.
 * 보석 값은 게임 안 숫자에 묶여 있다(scripts/verify-relic-forge-econ.mjs): ★ 하나(조각 3 = 18 보석)는 고르는 동료 첫 승급(24)보다 싸고 절반 이상(2026-11-18 보석 ÷10 — 예전 180 · 240).
 */
/** 2026-10-27 사용자 확정: 1회 60 유지(40 · 80 안과 견준 뒤 "지금처럼") */
export const RELIC_DRAW = { singleCost: 6, tenCost: 54 } as const;   // 보석 ÷10 (2026-11-18)
export const RELIC_STONE_DRAW = { singleCost: 30, tenCost: 270 } as const;

export type RelicBanner = "gold" | "stone" | "gem";
export const RELIC_BANNERS: readonly RelicBanner[] = ["gold", "stone", "gem"];
export const RELIC_BANNER_LABEL: Record<RelicBanner, string> = { gold: "골드", stone: "강화석", gem: "보석" };
/** 재화별 등급 확률 — 합 1 (확률 공시) */
export const RELIC_BANNER_RATES: Record<RelicBanner, Partial<Record<Tier, number>>> = {
  gold: { N: 0.62, R: 0.3, SR: 0.08 },
  stone: { R: 0.45, SR: 0.35, SSR: 0.15, UR: 0.05 },
  gem: { SR: 0.4, SSR: 0.34, UR: 0.19, LR: 0.07 },
};

/** 뽑기 값 — 골드는 지금 층의 사냥 골드 5분치(처치 골드 × 초당 0.7 × 300초, 최소 100) */
export function relicBannerCost(banner: RelicBanner, stage: number): { single: number; ten: number } {
  if (banner === "gem") return { single: RELIC_DRAW.singleCost, ten: RELIC_DRAW.tenCost };
  if (banner === "stone") return { single: RELIC_STONE_DRAW.singleCost, ten: RELIC_STONE_DRAW.tenCost };
  const single = Math.max(100, Math.round(killGold(Math.max(1, stage), false, false) * 0.7 * 300));
  return { single, ten: single * 9 };
}

/**
 * 모으다 만 유물 가중 (2026-10-29, 아쉬운 점 "보석 유물 뽑기 ★ 가 약 3배 느리다 — 첫 초월 ★1 약 89일") — 같은 등급 안에서
 * 아직 ★1 이 안 된(조각 1 ~ 2개) 유물이 그 등급의 다른 유물보다 이만큼 잘 나온다. 등급 확률 · 가격(60/540, 사용자 확정)은 그대로,
 * 첫 ★ 까지 흩어지던 조각이 모인다. ★1 이 된 뒤의 조각(★2 ~ ★5 채우기)은 가중하지 않는다 — 모든 칸에 가중하면 한 유물에 몰려
 * 여러 유물을 고루 갖추는 속도가 늦어졌다(전설 7종 ★1 118 → 122회). ★1 전만 가중: 첫 초월 ★1 114 → 84회 · 전설 7종 ★1 118 → 98회 ·
 * 신화 7종 ★1 204 → 173회(보석, 시뮬 1500회)
 */
export const RELIC_IN_PROGRESS_WEIGHT = 3;

/** 지금 한 번 뽑을 때 각 유물이 나올 확률 — 다 모은 유물은 0 · 다 모은 등급은 남은 등급끼리 비례 · 등급 안은 ★1 전 유물 가중 */
export function relicDrawRates(state: RelicState, banner: RelicBanner): { id: RelicId; rate: number }[] {
  const tierRates = RELIC_BANNER_RATES[banner];
  const openOf = (t: Tier) => RELICS.filter((r) => r.tier === t && relicOpen(state, r.id));
  const weightOf = (id: RelicId) => { const n = state[id] ?? 0; return n > 0 && n < RELIC_SHARDS_PER_STAR ? RELIC_IN_PROGRESS_WEIGHT : 1; };   // ★1 전(조각 1 ~ 2)만
  const live = (Object.keys(tierRates) as Tier[]).filter((t) => openOf(t).length > 0);
  const sum = live.reduce((a, t) => a + (tierRates[t] ?? 0), 0);
  const tierWeight = new Map(live.map((t) => [t, openOf(t).reduce((a, r) => a + weightOf(r.id), 0)]));
  return RELICS.map((r) => {
    if (!live.includes(r.tier) || !relicOpen(state, r.id) || sum <= 0) return { id: r.id, rate: 0 };
    return { id: r.id, rate: ((tierRates[r.tier] ?? 0) / sum) * (weightOf(r.id) / (tierWeight.get(r.tier) ?? 1)) };
  });
}

/** 등급별 지금 확률(공시 요약) */
export function relicBannerTierRates(state: RelicState, banner: RelicBanner): Partial<Record<Tier, number>> {
  const out: Partial<Record<Tier, number>> = {};
  for (const x of relicDrawRates(state, banner)) if (x.rate > 0) { const t = relicDef(x.id).tier; out[t] = (out[t] ?? 0) + x.rate; }
  return out;
}

export function drawRelicShards(state: RelicState, n: number, rng: () => number = Math.random, banner: RelicBanner = "gem"): { state: RelicState; got: RelicId[] } {
  let next: RelicState = { ...state };
  const got: RelicId[] = [];
  for (let i = 0; i < n; i++) {
    const rates = relicDrawRates(next, banner).filter((x) => x.rate > 0);
    if (!rates.length) break;
    let roll = rng();
    let pick = rates[rates.length - 1].id;
    for (const x of rates) { roll -= x.rate; if (roll < 0) { pick = x.id; break; } }
    next = { ...next, [pick]: (next[pick] ?? 0) + 1 };
    got.push(pick);
  }
  return { state: next, got };
}

/**
 * 중복 소진 (2026-10-28, 사용자: "동일한 유물이나 스킬이 있으면 소진하면서 레벨 높일 수 있게") — 뽑기 · 대장 다시 잡기 · 갈림길 조각은
 * 먼저 '남은 조각'(progression.relicSpare)에 쌓이고, 유물 탭에서 소진해야 ★ 에 들어간다. 옛 저장의 relics 는 이미 들어간 조각 그대로(★ 유지).
 * 뽑기 · 조각 고르기는 들어간 조각 + 남은 조각을 함께 본다 — 남은 조각으로 다 채울 수 있는 유물은 더 나오지 않는다.
 */
export function relicMerged(state: RelicState, spare: RelicState): RelicState {
  const out: RelicState = { ...state };
  for (const [id, n] of Object.entries(spare) as [RelicId, number][]) if (n > 0) out[id] = (out[id] ?? 0) + n;
  return out;
}

export function addRelicSpare(spare: RelicState, got: readonly RelicId[]): RelicState {
  const out: RelicState = { ...spare };
  for (const id of got) out[id] = (out[id] ?? 0) + 1;
  return out;
}

/** 지금 소진할 수 있는 남은 조각 수(★5 까지 남은 칸만) */
export function relicSpareUsable(state: RelicState, spare: RelicState, id: RelicId): number {
  return Math.max(0, Math.min(spare[id] ?? 0, RELIC_SHARDS_PER_STAR * RELIC_MAX_STAR - (state[id] ?? 0)));
}

/**
 * 강화 (2026-11-09, 사용자: "유물 조각제가 너무 이상함 — 단순하게 갖으면 업그레이드 가능하게, 업그레이드 재료로") —
 * 조각은 강화 재료다. 남은 조각이 ★ 한 단계 값(3개)만큼 있으면 강화할 수 있고, 누르면 정확히 3개를 써서 ★+1(★0 이면 획득).
 * 예전 '소진'은 ★ 가 안 올라도 남은 조각을 모두 밀어 넣어, 넣은 조각 · 남은 조각 두 칸에 조각이 흩어졌다(카드의 "2/3" · "조각 5" 가 둘 다 넣은 조각).
 */
export function relicUpgradable(state: RelicState, spare: RelicState, id: RelicId): boolean {
  return relicStars(state, id) < RELIC_MAX_STAR && !relicNoGain(state, id) && (spare[id] ?? 0) >= RELIC_SHARDS_PER_STAR;
}

export function upgradeRelic(state: RelicState, spare: RelicState, id: RelicId): { state: RelicState; spare: RelicState; ok: boolean } {
  if (!relicUpgradable(state, spare, id)) return { state, spare, ok: false };
  const left = (spare[id] ?? 0) - RELIC_SHARDS_PER_STAR;
  const nextSpare: RelicState = { ...spare };
  if (left > 0) nextSpare[id] = left; else delete nextSpare[id];
  return { state: { ...state, [id]: relicStars(state, id) * RELIC_SHARDS_PER_STAR + RELIC_SHARDS_PER_STAR }, spare: nextSpare, ok: true };
}

/** 넣은 조각은 늘 ★ 단위 — 옛 '소진'이 남긴 1~2개(★ 를 못 채운 조각)는 남은 조각으로 돌려준다. ★ · 효과는 그대로(★ = 넣은 조각 ÷ 3 버림) */
export function settleRelicShards(state: RelicState, spare: RelicState): { state: RelicState; spare: RelicState } {
  let nextState: RelicState | null = null, nextSpare: RelicState | null = null;
  for (const [id, n] of Object.entries(state) as [RelicId, number][]) {
    const rem = n % RELIC_SHARDS_PER_STAR;
    if (rem === 0) continue;
    nextState ??= { ...state };
    nextSpare ??= { ...spare };
    if (n - rem > 0) nextState[id] = n - rem; else delete nextState[id];
    nextSpare[id] = (nextSpare[id] ?? 0) + rem;
  }
  return { state: nextState ?? state, spare: nextSpare ?? spare };
}
