import { useState } from "react";
import { RelicIcon } from "./RelicIcon";
import { OWN_FILTERS, RelicCodex, type OwnFilter } from "./CodexPanels";
import { assetUrl } from "../asset";
import "./relicGacha.css";
import {
  RELICS, RELIC_FAMILIES, RELIC_FAMILY_LABEL, RELIC_MAX_STAR, RELIC_SET, RELIC_SET_FULL_MUL, RELIC_SET_NEED, RELIC_SHARDS_PER_STAR, RELIC_STAT_CAP, cappedStatTotal, familyOwned, relicNextText, relicNoGain, relicStars, relicStatText, relicUpgradable, setActive, setFull, type RelicFamily, type RelicId, type RelicStat, type RelicState,
} from "./relics";
import { TIERS, TIER_LABEL } from "./summonLevel";
/* 2026-10-28 (사용자: "사냥터 스킬탭, 유물탭에 등급별 이 내용은 삭제하고 … 윤곽선으로만 등급 참고") — 등급 글자 칩을 걷고 아이콘 윤곽선 색(동료 등급색)으로만.
   등급 이름은 길게 누르거나 마우스를 올리면(title) 보인다 */

/**
 * 사냥터 성장 서랍 · 유물 탭 (2026-10-27, 사용자: "유물 탭에 퀘스트 UI 처럼 수정").
 * 퀘스트 탭과 같은 줄 모양(.quest-row 판) — [아이콘 · ★] [이름 · 조각 막대 · 효과] [강화]. 계열마다 세트 칩.
 * 2026-11-03: 전체 목록(보유 · 미보유)은 마이페이지 도감 → 유물.
 * 2026-12-18 QA 평가("유물 '도감' 단추가 마이페이지 도감으로 가 맥락이 끊긴다") — 도감은 이 탭 안에서 연다(같은 RelicCodex). "‹ 유물" 로 돌아온다.
 * 2026-11-09 (사용자: "유물 조각제가 너무 이상함 — 단순하게 갖으면 업그레이드 가능하게, 업그레이드 재료로") — 조각은 강화 재료 하나뿐.
 *   막대 = 가진 조각 / 강화에 드는 조각(3), 단추 = 강화(★0 이면 획득). 조각이 모자라면 단추가 꺼져 있고 몇 개 남았는지 보인다.
 *   예전에는 막대("2/3")와 상자("조각 5")가 둘 다 '이미 넣은 조각'이고 초록 '소진' 단추만 남은 조각이라, 같은 카드에 조각 수가 세 가지였다.
 * 2026-12-22 (사용자 시안): 4열 칸 · 계열 거르기 · 요약 띠에 모두 강화 · 아래 세트 효과 판. 칸을 누르면 그 유물이 넓은 줄로 펼쳐지고(강화 단추), 없는 유물은 잠긴 칸.
 * 줄에 보이는 것 — 가진 유물(★1 이상)과 조각이 다 모여 바로 얻을 수 있는 유물. 아직 모으는 중인 유물은 머리줄 "모으는 중 n종"으로만(2026-10-27 가진 것만).
 */
type Props = {
  relics: RelicState;
  /** 강화 재료 — 아직 쓰지 않은 조각 */
  spare: RelicState;
  onUpgrade: (id: RelicId) => void;
  /** 강화할 수 있는 만큼 모두 */
  onUpgradeAll: () => void;
  /** 다시 잡은 대장 조각 확률(0~1) */
  chance: number;
  /** 상점 → 뽑기 → 유물 (2026-11-23 빈 화면 단추) — 없으면 단추를 숨긴다 */
  onShop?: () => void;
};
/** 빈 화면에 보여 줄 최고 등급 유물 셋 — 모으면 무엇이 되는지(리소스 피드백 ⑦) */
const EMPTY_SHOWCASE: RelicId[] = ["sun-core", "king-scepter", "world-seed"];

const NEED = RELIC_SHARDS_PER_STAR;

/** 종류별 합계 줄 (2026-12-22 봇 피드백 3/7-2) — 카드 값은 ★ × 하나 값이라 상한(RELIC_STAT_CAP)이 안 보였다. "탭 48/60% · 대장 시간 10/10초 (상한)" */
const STAT_SHORT: Record<RelicStat, string> = { tapMul: "탭", allyMul: "동료", bossMul: "대장 피해", goldMul: "골드", idleMul: "방치", crystalMul: "결정", bossTimeSec: "대장 시간" };
const pct = (v: number) => (Math.round(v * 1000) / 10).toString();
const statAtCap = (relics: RelicState, s: RelicStat) => cappedStatTotal(relics, s) >= RELIC_STAT_CAP[s] - 1e-9;
function statTotalText(relics: RelicState, s: RelicStat): string {
  const v = cappedStatTotal(relics, s), cap = RELIC_STAT_CAP[s];
  const body = s === "bossTimeSec" ? `${Math.round(v * 100) / 100}/${cap}초` : s === "idleMul" ? `${v.toFixed(2)}/${cap.toFixed(2)}` : `${pct(v)}/${pct(cap)}%`;
  return `${STAT_SHORT[s]} ${body}${statAtCap(relics, s) ? " (상한)" : ""}`;
}

export function RelicTabPanel({ relics, spare, onUpgrade, onUpgradeAll, chance, onShop }: Props) {
  const [dex, setDex] = useState(false);
  const [filter, setFilter] = useState<OwnFilter>("all");
  const [fam, setFam] = useState<RelicFamily | "all">("all");
  const [pick, setPick] = useState<RelicId | null>(null);
  const owned = RELICS.filter((r) => relicStars(relics, r.id) >= 1).length;
  const can = (id: RelicId) => relicUpgradable(relics, spare, id);
  const shown = (id: RelicId) => relicStars(relics, id) >= 1 || can(id);
  const ready = RELICS.filter((r) => can(r.id)).length;
  const collecting = RELICS.filter((r) => relicStars(relics, r.id) < 1 && !can(r.id) && (spare[r.id] ?? 0) > 0).length;
  if (dex) return (
    <div className="quest-panel relic-tab-panel relic-tab-dexview">
      <header className="quest-head relic-tab-head">
        <button type="button" className="relic-tab-dex" onClick={() => setDex(false)}><b>‹ 유물</b></button>
        <nav className="codex-own" aria-label="보유 구분">
          {OWN_FILTERS.map(([k, label]) => <button key={k} type="button" className={filter === k ? "on" : ""} onClick={() => setFilter(k)}>{label}</button>)}
        </nav>
      </header>
      <RelicCodex relics={relics} filter={filter} />
    </div>
  );
  // 칸 하나를 누르면 그 유물이 넓은 줄로 펼쳐진다 — 처음엔 강화할 수 있는 첫 유물(없으면 맨 앞)
  const rows = RELICS.filter((r) => shown(r.id)).sort((x, y) => Number(can(y.id)) - Number(can(x.id)) || TIERS.indexOf(y.tier) - TIERS.indexOf(x.tier) || relicStars(relics, y.id) - relicStars(relics, x.id));
  const inFam = (id: RelicId) => fam === "all" || RELICS.find((r) => r.id === id)?.family === fam;
  const openId = pick && rows.some((r) => r.id === pick && inFam(r.id)) ? pick : rows.find((r) => inFam(r.id))?.id ?? null;
  const locked = RELICS.filter((r) => !shown(r.id) && inFam(r.id)).sort((x, y) => TIERS.indexOf(y.tier) - TIERS.indexOf(x.tier));
  const famOn = RELIC_FAMILIES.filter((f) => familyOwned(relics, f) > 0);
  const statLine = (Object.keys(STAT_SHORT) as RelicStat[]).filter((s) => cappedStatTotal(relics, s) > 0).map((s) => statTotalText(relics, s)).join(" · ");
  return (
    <div className="quest-panel relic-tab-panel relic-grid-panel">
      <header className="quest-head relic-tab-head">
        <b>유물</b>
        <button type="button" className="relic-tab-dex" onClick={() => setDex(true)}>
          <b>도감 ›</b>
        </button>
        {collecting > 0 ? <small className="relic-head-state">모으는 중 {collecting}종</small> : null}
        {/* 요약 띠 (2026-12-22 시안): 보유 · 세트 · 강화 가능 · 모두 강화 */}
        <div className="relic-total-strip" role="status">
          <span>보유 <b>{owned}/{RELICS.length}</b></span>
          <span>세트 <b>{RELIC_FAMILIES.filter((f) => setActive(relics, f)).length}/{RELIC_FAMILIES.length}</b></span>
          <span>강화 가능 <b className={ready > 0 ? "is-ready" : ""}>{ready}개</b></span>
          {ready > 0 && (
            <button type="button" className="relic-upgrade-all" onClick={onUpgradeAll}>
              모두 강화
            </button>
          )}
        </div>
      </header>
      <nav className="relic-fam-filter" aria-label="계열">
        <button type="button" className={fam === "all" ? "on" : ""} onClick={() => setFam("all")}>전체</button>
        {RELIC_FAMILIES.map((f) => <button key={f} type="button" className={fam === f ? "on" : ""} data-family={f} onClick={() => setFam(f)}>{RELIC_FAMILY_LABEL[f]}</button>)}
      </nav>
      {owned === 0 && ready === 0 && (
        <p className="relic-tab-empty">
          {/* 2026-11-23 (리소스 피드백 ⑦ "점선 상자 안 글 세 줄뿐") — 최고 등급 유물 셋을 흐린 실루엣으로 · 뽑기 바로가기 */}
          <span className="relic-empty-show" aria-hidden="true">{EMPTY_SHOWCASE.map((id) => <img key={id} src={assetUrl(`titans/relics/${id}.png`)} alt="" loading="lazy" />)}</span>
          <b>아직 가진 유물이 없어요</b>
          <small>뽑기나 대장 처치로 조각을 모아요. 같은 조각 {NEED}개면 유물이 돼요</small>
          {onShop && <button type="button" className="relic-empty-go" onClick={onShop}>유물 뽑기로 가기 ›</button>}
        </p>
      )}
      <ol className="quest-list relic-grid">
        {rows.filter((r) => inFam(r.id)).map((r) => {
          const stars = relicStars(relics, r.id);
          const max = stars >= RELIC_MAX_STAR;
          const have = spare[r.id] ?? 0;
          const ok = can(r.id);
          const open = openId === r.id;
          return (
            <li key={r.id} className={`quest-row relic-row rarity-${r.tier.toLowerCase()} ${ok ? "is-ready" : ""} ${open ? "is-open" : ""}`} data-relic={r.id} data-tier={r.tier} onClick={(e) => { if (!(e.target as HTMLElement).closest("button")) setPick(r.id); }}>
              <span className={`quest-icon relic-outline rarity-${r.tier.toLowerCase()}`} title={`${TIER_LABEL[r.tier]} 유물`}>
                <RelicIcon id={r.id} />
                <b>★{stars}</b>
              </span>
              {/* 칸 아래 조각 막대 — 펼친 줄에서는 아래 큰 막대가 대신한다 */}
              <span className="relic-tile-bar" aria-hidden="true"><i style={{ width: `${max ? 100 : Math.min(1, have / NEED) * 100}%` }} /><em>{max ? "MAX" : `${have}/${NEED}`}</em>{ok && <b className="relic-tile-up">▲</b>}</span>
              <span className="quest-main">
                <strong><em className="tier-chip">{TIER_LABEL[r.tier]}</em>{r.name}</strong>
                {/* 막대 = 강화 재료: 가진 조각 / 한 번 강화에 드는 조각 */}
                <span className="quest-bar relic-material" aria-label={max ? "최대 ★5" : `조각 ${have}/${NEED}`}>
                  <i style={{ width: `${max ? 100 : Math.min(1, have / NEED) * 100}%` }} />
                  <span className="quest-pay">{stars > 0 ? `${relicStatText(r, stars)}${statAtCap(relics, r.stat) ? " (합계 상한)" : ""}` : "아직 없음"}</span>
                  <em>{max ? "MAX" : `조각 ${have}/${NEED}`}</em>
                </span>
                <small className="quest-next">{max ? "최대 ★5 · 완성" : `다음 ★${stars + 1} · ${relicNextText(relics, r)}`}</small>
              </span>
              {max ? (
                <span className="quest-buy relic-state">
                  <i className="relic-stars-row" aria-label={`별 ${stars}`}>{"★".repeat(stars)}</i>
                  <small>완성</small>
                </span>
              ) : (
                <button type="button" className={`quest-buy relic-consume relic-upgrade ${ok ? "" : "is-short"}`} data-relic={r.id} disabled={!ok} onClick={() => onUpgrade(r.id)}>
                  <b>{stars === 0 ? "획득" : "강화"}</b>
                  <small>{ok ? `★${stars} → ★${stars + 1}` : relicNoGain(relics, r.id) ? "상한 · 효과 없음" : `조각 ${NEED - have}개 더`}</small>
                </button>
              )}
            </li>
          );
        })}
        {/* 아직 없는 유물 — 잠긴 칸(어둡게 · 자물쇠). 눌러 넓은 줄로 펼치면 이름·효과·남은 조각(휴대폰은 title 를 못 봐 2026-12-31 점검 3/7-3) */}
        {locked.map((r) => {
          const lockedOpen = pick === r.id;
          return (
            <li key={r.id} className={`relic-locked rarity-${r.tier.toLowerCase()} ${lockedOpen ? "is-open" : ""}`} data-locked-relic={r.id} title={`${r.name} · 조각 ${spare[r.id] ?? 0}/${NEED}`} onClick={() => setPick(lockedOpen ? null : r.id)}>
              <span className={`quest-icon relic-outline rarity-${r.tier.toLowerCase()}`}><RelicIcon id={r.id} /></span>
              <span className="relic-tile-bar" aria-hidden="true"><i style={{ width: `${Math.min(1, (spare[r.id] ?? 0) / NEED) * 100}%` }} /><em>{spare[r.id] ?? 0}/{NEED}</em></span>
              {lockedOpen && (
                <span className="quest-main relic-locked-info">
                  <strong><em className="tier-chip">{TIER_LABEL[r.tier]}</em>{r.name}</strong>
                  <small>{relicStatText(r, 1)}</small>
                  <em>조각 {Math.max(0, NEED - (spare[r.id] ?? 0))}개 더</em>
                </span>
              )}
            </li>
          );
        })}
      </ol>
      {/* 세트 효과 — 접기/펼치기 요약으로 깔끔하게 정리 (2026-12-31) */}
      {famOn.length > 0 && (
        <details className="relic-sets-details" aria-label="유물 세트 효과">
          <summary>유물 세트 효과 <span>{RELIC_FAMILIES.filter((f) => setActive(relics, f)).length}개 적용 중</span></summary>
          <ul className="relic-set-chips">
            {famOn.map((f) => (
              <li key={f} className={`relic-set-chip ${setActive(relics, f) ? "on" : ""} ${setFull(relics, f) ? "full" : ""}`} data-family={f} title={RELIC_SET[f].name}>
                <b>{RELIC_FAMILY_LABEL[f]} {familyOwned(relics, f)}/{familyOwned(relics, f) < RELIC_SET_NEED ? RELIC_SET_NEED : RELICS.filter((r) => r.family === f).length}</b>
                <span>{RELIC_SET[f].blurb}{setFull(relics, f) ? ` ×${RELIC_SET_FULL_MUL}` : ""}</span>
                <em className="relic-set-state">{setFull(relics, f) ? "최대" : setActive(relics, f) ? "적용" : ""}</em>
              </li>
            ))}
          </ul>
          {statLine && <small className="relic-set-foot relic-stat-total">{statLine}</small>}
          <small className="relic-set-foot">조각 {NEED}개로 ★ 한 단계 · 대장 처치 시 {Math.round(chance * 100)}% 확률로 획득</small>
        </details>
      )}
    </div>
  );
}
