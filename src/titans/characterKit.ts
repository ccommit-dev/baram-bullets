/**
 * 캐릭터마다 패시브 하나 · 고유 스킬 하나 (2026-12-09, 사용자: "패시브 추가랑 영구스킬도 하나씩 각자 추가해줘" → 영구 스킬 = "고유 스킬 (추천)").
 *  - 패시브 — 가지고 있으면 붙는다(장착 무관, 흑요석 · 새벽의 방치 패시브와 같은 규칙). 기본 모험가는 누구나 가져 모두에게 붙는다.
 *    사냥터 능력치는 skills.ts passiveTotals(넷째 인자 = 가진 캐릭터)가 스킬 패시브와 같이 더하고, 탭 · 동료 배율은 통합 전투력(ui/powerFormat)에도 곱한다.
 *    방치 둘(흑요석 · 새벽)은 예전처럼 progression/idle.ts 가 CHARACTER_PASSIVE 로 읽는다.
 *  - 고유 스킬 — 장착한 캐릭터 것 하나가 사냥터 전투 중 쿨마다 저절로 나간다(스킬 칸 · 자동 스위치와 무관). TitansGame castUnique.
 *    효과는 탭 배율 한 방 · 처형(HP 30%↓) · 동료 고무(warParts 곱 — 다른 버프 값을 덮지 않는다) · 원정대 체력 회복만.
 *    원정대 체력은 대장전에서만 깎이니 회복 스킬도 타격이나 고무를 같이 단다 — 회복만이면 일반 사냥에선 아무 일도 안 보인다.
 *    치명 · 분신 · 가속 · 화상 · 빙결은 슬롯 스킬 값을 덮거나(applyBuff) 열충격을 공짜로 부르므로 쓰지 않는다.
 *    세기는 슬롯 시동기(도토리 일격 탭 ×27 · 8초 = 초당 3.4)의 절반 안팎 — SP · 코어로 키우는 스킬 칸이 여전히 주력.
 * 실결제 캐릭터(흑요석 · 새벽 · 붉은 잔영 · 서리 무희)의 상점 설명은 이 표와 글자가 같아야 한다(scripts/verify-systems.mjs).
 */
import type { CharacterSkinId } from "./anim";
import type { TitanSkillId } from "./model";
import { CHARACTER_PASSIVE } from "../economy/productCatalog";
import { skinTable } from "../skin/skinPack";
import { ALLIES_ON } from "../progression/contentCut";

/** 2026-12-18 사용자 "모두 특성 스킬이 다르게" — 열두 명이 서로 다른 능력치를 하나씩 갖게 여섯을 더했다.
 *  tapDmg · allyDmg 만 통합 전투력(ui/powerFormat)에 곱한다 — 나머지는 치명 · 대장 · 처형 · 스킬 · 골드처럼 전투 중에만 오르내리는 값이다 */
//  2026-12-21 장수 둘(이순신 · 도쿠가와)을 더하며 둘을 더 열었다 — 새 계산이 아니라 처형(execDmg) · 대장(bossDmg)과 같은 피해식 조건 곱 한 칸씩(TitansGame computeTapHit):
//  openDmg = 적 HP 70% 이상일 때(선제), mobDmg = 대장 · 승급전이 아닌 일반 몬스터
//  2026-12-28 등급표 시안 여덟을 더하며 여덟을 더 열었다 — 고유 스킬 · 탈것 스킬 · 고무 · 회복 · 원정대 피해처럼 이미 있는 값 하나에 곱하는 칸이다(TitansGame):
//  uniqueDmg · uniqueCd = 고유 스킬 피해 · 쿨(castUnique), mountSkillDmg · mountCd = 탈것 스킬 피해 · 쿨(castMount), rideDmg = 탈것을 탄 동안 피해(computeTapHit),
//  warSec = 동료 고무 지속(슬롯 · 고유 · 탈것 고무), healGain = 고유 · 탈것 스킬의 원정대 회복량, guard = 대장에게 받는 원정대 피해
//  2026-12-28 사용자 "캐릭터 UR SR, R 더" — R · SR · UR 둘씩 여섯을 더하며 여섯을 더 열었다(TitansGame):
//  midDmg = 적 HP 30~70% 피해(computeTapHit, 선제 · 처형 사이 칸), bossGold = 대장 처치 골드(처치 보상), rallyDmg = 원정대 체력 50% 아래일 때 피해(computeTapHit),
//  warPow = 고유 · 탈것 스킬 고무의 오름폭(1 + (배율 − 1) × (1 + 값)), hitsUp = 연타(2타 이상) 고유 · 탈것 스킬의 타수 + 값, cloneDmg = 분신 버프 중 피해(computeTapHit)
//  2026-12-30 사용자 "캐릭터도 UR, SR 개수가 너무 없어" — SR · UR 셋씩 여섯을 더하며 여섯을 더 열었다(모두 computeTapHit 조건 곱 한 칸):
//  hasteDmg = 가속 버프 중, burnDmg = 적이 불타는 동안, freezeDmg = 적이 얼어붙은 동안, critBuffDmg = 치명 버프 중, warDmg = 동료 고무 중, bossExecDmg = 대장 HP 30% 아래
export type CharacterHuntStat = "tapDmg" | "critChance" | "bossTime" | "allyDmg" | "critDmg" | "bossDmg" | "execDmg" | "skillDmg" | "skillCd" | "goldGain" | "openDmg" | "mobDmg"
  | "uniqueDmg" | "uniqueCd" | "mountSkillDmg" | "mountCd" | "rideDmg" | "warSec" | "healGain" | "guard"
  | "midDmg" | "bossGold" | "rallyDmg" | "warPow" | "hitsUp" | "cloneDmg"
  | "hasteDmg" | "burnDmg" | "freezeDmg" | "critBuffDmg" | "warDmg" | "bossExecDmg";
export const CHARACTER_HUNT_STATS: readonly CharacterHuntStat[] = ["tapDmg", "critChance", "bossTime", "allyDmg", "critDmg", "bossDmg", "execDmg", "skillDmg", "skillCd", "goldGain", "openDmg", "mobDmg",
  "uniqueDmg", "uniqueCd", "mountSkillDmg", "mountCd", "rideDmg", "warSec", "healGain", "guard",
  "midDmg", "bossGold", "rallyDmg", "warPow", "hitsUp", "cloneDmg",
  "hasteDmg", "burnDmg", "freezeDmg", "critBuffDmg", "warDmg", "bossExecDmg"];
export type CharacterPassive = { stat: CharacterHuntStat; value: number } | { idle: "rate" | "cap" };
export type UniqueSkill = {
  name: string;
  cooldownSec: number;
  /** 연출을 빌려 올 슬롯 스킬(탄 · 오라 그림과 원소) — 효과 숫자는 아래 값만. 은퇴 스킬(model RETIRED_SKILL_IDS)은 SKILLS 에 없어 못 쓴다 */
  look: TitanSkillId;
  /** 탭 배율 한 방 */
  mult?: number;
  /** 적 HP 30% 미만이면 이 배율(처형) */
  lowMult?: number;
  /** 동료 고무 배율 · 지속(초) */
  war?: number;
  warSec?: number;
  /** 원정대 체력 회복(최대의 몫) */
  heal?: number;
  /** 같은 배율로 몇 번 치나(연사 · 연타) — 기본 1 */
  hits?: number;
  /** 이 스킬의 타격은 늘 치명(치명 버프 값은 건드리지 않는다) */
  critHit?: boolean;
  /** 대장(보스 · 특수 대결)에게는 이 배율 */
  bossMult?: number;
  /** 맞힌 뒤 슬롯 스킬 쿨을 이만큼(초) 당긴다 */
  cdCut?: number;
};
export type CharacterKit = { passive: CharacterPassive; skill: UniqueSkill };

// 스킬 이름은 팩 이름표(texts)로 바꿔 부른다 — 캐릭터 이름(anim.ts CHARACTER_LABEL)과 같이(2026-12-14 초원 전사 팩)
export const CHARACTER_KIT: Record<CharacterSkinId, CharacterKit> = skinTable({
  default: { passive: { stat: "tapDmg", value: 0.02 }, skill: { name: "용기의 일격", cooldownSec: 10, look: "strike", mult: 4.5, critHit: true } },
  // 실결제 넷(흑요석 · 새벽 · 붉은 잔영 · 서리 무희)은 상점 글자와 묶여 그대로다(scripts/verify-systems.mjs)
  obsidian: { passive: { idle: "rate" }, skill: { name: "흑요 연참", cooldownSec: 12, look: "voidFinish", mult: 17.5 } },
  dawn: { passive: { idle: "cap" }, skill: { name: "여명의 축복", cooldownSec: 16, look: "thunderLink", war: 1.25, warSec: 5.5 } },
  ember: { passive: { stat: "critChance", value: 0.01 }, skill: { name: "잔영 일섬", cooldownSec: 13, look: "emberCut", mult: 14.5, lowMult: 26 } },
  frost: { passive: { stat: "bossTime", value: 1 }, skill: { name: "서리 방패", cooldownSec: 17, look: "frostEdge", mult: 8, heal: 0.14 } },
  // 2026-12-18 나머지 여덟 — 능력치 · 효과 갈래가 서로 겹치지 않게(연사 · 대장 특효 · 쿨 당김 · 고무 타격 · 연타 회복 · 급소 연사)
  fox: { passive: { stat: "critDmg", value: 0.15 }, skill: { name: "여우비 화살", cooldownSec: 11, look: "crit", mult: 5.5, hits: 3 } },
  crimson: { passive: { stat: "bossDmg", value: 0.08 }, skill: { name: "진홍 돌격", cooldownSec: 15, look: "meteor", mult: 8, bossMult: 20.5 } },
  storm: { passive: { stat: "skillCd", value: 0.06 }, skill: { name: "뇌우 표창", cooldownSec: 8, look: "thunderLink", mult: 8, cdCut: 2 } },
  shadow: { passive: { stat: "execDmg", value: 0.2 }, skill: { name: "그림자 처형", cooldownSec: 16, look: "voidFinish", mult: 9.5, war: 1.3, warSec: 2.5 } },
  azure: { passive: { stat: "skillDmg", value: 0.1 }, skill: { name: "청금 수호", cooldownSec: 17, look: "stoneGuard", war: 1.15, warSec: 5, heal: 0.07 } },
  rose: { passive: { stat: "allyDmg", value: 0.04 }, skill: { name: "장미 맹세", cooldownSec: 19, look: "clone", mult: 5.5, hits: 2, heal: 0.1 } },
  jade: { passive: { stat: "goldGain", value: 0.08 }, skill: { name: "비취 관통", cooldownSec: 14, look: "crit", mult: 3.5, hits: 2, critHit: true } },
  // 2026-12-21 장수 둘 — 이순신은 학익진(연타 + 동료 고무), 도쿠가와는 버티며 쿨을 당기는 진(타격 + 회복 + 쿨 당김)
  yisunsin: { passive: { stat: "openDmg", value: 0.15 }, skill: { name: "학익진", cooldownSec: 15, look: "thunderLink", mult: 4, hits: 2, war: 1.15, warSec: 4 } },
  tokugawa: { passive: { stat: "mobDmg", value: 0.06 }, skill: { name: "인내의 진", cooldownSec: 13, look: "stoneGuard", mult: 6.5, heal: 0.08, cdCut: 1.5 } },
  // 2026-12-28 등급표 시안 여덟 — 패시브는 새 칸 여덟, 스킬은 아직 없던 효과 조합 여덟. 연타에 대장 · 처형 배율이 붙으면 한 대마다 그 배율이라 합(배율 × 연타)으로 문턱을 맞췄다
  eaglehunter: { passive: { stat: "uniqueCd", value: 0.1 }, skill: { name: "검독수리 사냥", cooldownSec: 12, look: "crit", mult: 4, hits: 3, bossMult: 8 } },
  khanguard: { passive: { stat: "guard", value: 0.1 }, skill: { name: "근위 방진", cooldownSec: 16, look: "stoneGuard", war: 1.2, warSec: 4, heal: 0.08, cdCut: 1.5 } },
  khatun: { passive: { stat: "uniqueDmg", value: 0.15 }, skill: { name: "카툰의 칼춤", cooldownSec: 13, look: "emberCut", mult: 4, hits: 2, lowMult: 9 } },
  windmage: { passive: { stat: "mountCd", value: 0.1 }, skill: { name: "회오리 부름", cooldownSec: 11, look: "crit", war: 1.2, warSec: 4, cdCut: 1.5 } },
  hordegen: { passive: { stat: "mountSkillDmg", value: 0.2 }, skill: { name: "만인대 돌격", cooldownSec: 16, look: "meteor", mult: 6.5, war: 1.2, warSec: 4, bossMult: 16 } },
  moonarcher: { passive: { stat: "rideDmg", value: 0.05 }, skill: { name: "달빛 저격", cooldownSec: 12, look: "crit", mult: 4, critHit: true, cdCut: 1.5 } },
  skygeneral: { passive: { stat: "warSec", value: 0.25 }, skill: { name: "천군 강림", cooldownSec: 17, look: "voidFinish", mult: 5, lowMult: 10.5, war: 1.25, warSec: 4, critHit: true } },
  skyshaman: { passive: { stat: "healGain", value: 0.25 }, skill: { name: "텡그리의 부름", cooldownSec: 16, look: "thunderLink", mult: 5.5, war: 1.15, warSec: 4, heal: 0.1 } },
  // 2026-12-28 R · SR · UR 둘씩 — 패시브는 새 칸 여섯(R · SR 은 낮게, UR 은 높게), 스킬은 아직 없던 효과 조합 여섯
  //  12-30 고유 스킬 쿨 2/3 조정(a60cd06)과 같은 규칙: 쿨 2/3(정수), 한 번에 나가는 값은 새 쿨 ÷ 옛 쿨 비율(0.5 단위)
  herder: { passive: { stat: "midDmg", value: 0.05 }, skill: { name: "목동의 연사", cooldownSec: 11, look: "crit", mult: 3, hits: 2, cdCut: 0.5 } },
  spearling: { passive: { stat: "bossGold", value: 0.08 }, skill: { name: "찌르기 연습", cooldownSec: 12, look: "strike", mult: 4, bossMult: 6.5, cdCut: 0.5 } },
  wolfscout: { passive: { stat: "rallyDmg", value: 0.08 }, skill: { name: "늑대 기습", cooldownSec: 12, look: "emberCut", mult: 4.5, lowMult: 9.5, cdCut: 1.5 } },
  herbshaman: { passive: { stat: "warPow", value: 0.12 }, skill: { name: "약초 연기", cooldownSec: 15, look: "frostEdge", mult: 4, heal: 0.07, bossMult: 8 } },
  blackbanner: { passive: { stat: "hitsUp", value: 1 }, skill: { name: "흑기 돌파", cooldownSec: 13, look: "voidFinish", mult: 2.5, critHit: true, bossMult: 5 } },
  stargazer: { passive: { stat: "cloneDmg", value: 0.2 }, skill: { name: "별똥 점괘", cooldownSec: 15, look: "meteor", mult: 6, lowMult: 12, heal: 0.08 } },
  // 2026-12-30 SR · UR 셋씩(대상 호위병 · 권율 · 척계광 / 황금 화살 칸비 · 제갈량 · 사나다 유키무라) — 같은 2/3 규칙
  caravan: { passive: { stat: "hasteDmg", value: 0.08 }, skill: { name: "대상 방진", cooldownSec: 13, look: "stoneGuard", mult: 3.5, war: 1.1, warSec: 3.5, cdCut: 0.5 } },
  gwonyul: { passive: { stat: "burnDmg", value: 0.1 }, skill: { name: "행주 화살비", cooldownSec: 13, look: "crit", mult: 2, hits: 2, critHit: true, cdCut: 0.5 } },
  qijiguang: { passive: { stat: "freezeDmg", value: 0.1 }, skill: { name: "원앙진", cooldownSec: 13, look: "strike", mult: 4.5, lowMult: 9, bossMult: 9 } },
  goldarrow: { passive: { stat: "critBuffDmg", value: 0.15 }, skill: { name: "황금 화살", cooldownSec: 12, look: "crit", mult: 2.5, hits: 2, lowMult: 6.5, cdCut: 1.5 } },
  zhugeliang: { passive: { stat: "warDmg", value: 0.12 }, skill: { name: "팔진도", cooldownSec: 16, look: "thunderLink", mult: 4, war: 1.2, warSec: 4, critHit: true } },
  yukimura: { passive: { stat: "bossExecDmg", value: 0.15 }, skill: { name: "적진 돌파", cooldownSec: 15, look: "emberCut", mult: 4, lowMult: 9.5, war: 1.15, warSec: 3.5 } },
});

/** 표에 없는 값(옛 저장의 모르는 캐릭터)은 기본 모험가 */
export const characterKit = (id: string): CharacterKit => CHARACTER_KIT[id as CharacterSkinId] ?? CHARACTER_KIT.default;
const owns = (id: string, owned: readonly string[]) => id === "default" || owned.includes(id);

/** 가진 캐릭터 패시브의 사냥터 능력치 합 */
export function characterPassiveTotals(owned: readonly string[]): Record<CharacterHuntStat, number> {
  const out = Object.fromEntries(CHARACTER_HUNT_STATS.map((k) => [k, 0])) as Record<CharacterHuntStat, number>;
  for (const [id, kit] of Object.entries(CHARACTER_KIT)) if ("stat" in kit.passive && owns(id, owned)) out[kit.passive.stat] += kit.passive.value;
  // 동료를 뺀 동안(progression/contentCut) 동료 피해 패시브는 탭 피해로 센다 — 효과 없는 칸이었다 (2026-12-31)
  if (!ALLIES_ON) { out.tapDmg += out.allyDmg; out.allyDmg = 0; }
  return out;
}

const pct = (v: number) => `${Math.round(v * 1000) / 10}`;
/** 패시브 한 줄 — 캐릭터 칩 · 캐릭터 탭 무대 · 상점 설명이 같은 말을 쓴다 */
export function passiveLabel(p: CharacterPassive): string {
  if ("idle" in p) return p.idle === "rate" ? `방치 효율 +${pct(CHARACTER_PASSIVE.obsidianIdleRate)}%p` : `방치 캡 +${Math.round(CHARACTER_PASSIVE.dawnCapHours * 60)}분`;
  return p.stat === "tapDmg" ? `탭 피해 +${pct(p.value)}%`
    : p.stat === "critChance" ? `치명 확률 +${pct(p.value)}%p`
    : p.stat === "bossTime" ? `대장 시간 +${p.value}초`
    : p.stat === "critDmg" ? `치명 피해 +${pct(p.value)}%`
    : p.stat === "bossDmg" ? `대장 피해 +${pct(p.value)}%`
    : p.stat === "execDmg" ? `HP 30%↓ 적 피해 +${pct(p.value)}%`
    : p.stat === "skillDmg" ? `스킬 피해 +${pct(p.value)}%`
    : p.stat === "skillCd" ? `스킬 쿨 -${pct(p.value)}%`
    : p.stat === "goldGain" ? `사냥 골드 +${pct(p.value)}%`
    : p.stat === "openDmg" ? `HP 70%↑ 적 피해 +${pct(p.value)}%`
    : p.stat === "mobDmg" ? `일반 몬스터 피해 +${pct(p.value)}%`
    : p.stat === "uniqueDmg" ? `고유 스킬 피해 +${pct(p.value)}%`
    : p.stat === "uniqueCd" ? `고유 스킬 쿨 -${pct(p.value)}%`
    : p.stat === "mountSkillDmg" ? `탈것 스킬 피해 +${pct(p.value)}%`
    : p.stat === "mountCd" ? `탈것 스킬 쿨 -${pct(p.value)}%`
    : p.stat === "rideDmg" ? `탈것 탄 동안 피해 +${pct(p.value)}%`
    : p.stat === "warSec" ? `${ALLIES_ON ? "동료 고무" : "고무"} 지속 +${pct(p.value)}%`
    : p.stat === "healGain" ? `원정대 회복량 +${pct(p.value)}%`
    : p.stat === "guard" ? `대장에게 받는 피해 -${pct(p.value)}%`
    : p.stat === "midDmg" ? `HP 30~70% 적 피해 +${pct(p.value)}%`
    : p.stat === "bossGold" ? `대장 처치 골드 +${pct(p.value)}%`
    : p.stat === "rallyDmg" ? `원정대 체력 50%↓ 피해 +${pct(p.value)}%`
    : p.stat === "warPow" ? `고유 · 탈것 고무 세기 +${pct(p.value)}%`
    : p.stat === "hitsUp" ? `연타 스킬 +${p.value}타`
    : p.stat === "cloneDmg" ? `분신 중 피해 +${pct(p.value)}%`
    : p.stat === "hasteDmg" ? `가속 중 피해 +${pct(p.value)}%`
    : p.stat === "burnDmg" ? `불타는 적 피해 +${pct(p.value)}%`
    : p.stat === "freezeDmg" ? `얼어붙은 적 피해 +${pct(p.value)}%`
    : p.stat === "critBuffDmg" ? `치명 버프 중 피해 +${pct(p.value)}%`
    : p.stat === "warDmg" ? `${ALLIES_ON ? "동료 고무" : "고무"} 중 피해 +${pct(p.value)}%`
    : p.stat === "bossExecDmg" ? `대장 HP 30%↓ 피해 +${pct(p.value)}%`
    : `${ALLIES_ON ? "동료" : "탭"} 피해 +${pct(p.value)}%`;
}
/** 고유 스킬 효과 한 줄 — 슬롯 스킬 카드(skillEffectLabel)와 같은 말투.
 *  항목 사이는 " / " (2026-12-21 플레이 점검: "탭 ×7 · 확정 치명 · 쿨 15초" 처럼 가운뎃점이 셋 넘게 이어져 카드에서 줄이 "·" 로 시작했다) */
export function uniqueSkillLabel(s: UniqueSkill): string {
  const parts: string[] = [];
  if (s.mult) parts.push(`탭 ×${s.mult}${s.hits && s.hits > 1 ? ` ${s.hits}연타` : ""}`);
  if (s.critHit) parts.push("확정 치명");
  if (s.bossMult) parts.push(`대장 ×${s.bossMult}`);
  if (s.lowMult) parts.push(`HP 30%↓ ×${s.lowMult}`);
  if (s.cdCut) parts.push(`스킬 쿨 -${s.cdCut}초`);
  if (s.war) parts.push(ALLIES_ON ? `동료 ×${s.war} ${s.warSec}초` : `탭 피해 +${pct(s.war - 1)}% ${s.warSec}초`);
  if (s.heal) parts.push(`원정대 체력 +${pct(s.heal)}%`);
  // 항목 안 띄어쓰기는 NBSP — 좁은 카드에서 "확정 / 치명" 처럼 한 항목이 두 줄로 갈렸다. 줄은 " / " 에서만 바뀐다
  return [...parts, `쿨 ${s.cooldownSec}초`].map((p) => p.replace(/ /g, "\u00a0")).join(" / ");
}
