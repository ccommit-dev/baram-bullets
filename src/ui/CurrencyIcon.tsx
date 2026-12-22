import { assetUrl } from "../asset";

/**
 * 재화 아이콘 (2026-10-08, 사용자: "보석·재화·UI 통일감이 없다") — 예전엔 인라인 SVG(납작한 노란 원 · 붉은 육각)라
 * 상단 지갑·상점·출석의 생성 아이콘(황금 도토리 · 루비 하트)과 다른 그림이었다. 같은 생성 아이콘 파일을 쓴다.
 */
/** 재화 그림 경로 — 지갑 · 보상 칸(RewardIcon)이 이 표 하나를 본다(2026-12-21 점검 4/7-1: 보상 칸이 다른 파일을 그려 통일이 다시 갈라졌다).
 *  은화 = 공유 코인(sharedCoins) — 사냥터 골드와 다른 재화라 은색(2026-11-13, 골드는 하나) */
// 골드도 은화 · 보석과 같은 도트 묶음(ui/attendance → 스킨 팩 attendance-*)으로(2026-12-22, 사용자: "돈 ui 아이콘만 다른점 수정"). 12-14 에 골드만 테두리 칸이 있는 mongol-px 그림으로 바뀌어 상단 지갑에서 골드만 달라 보였다
export const CURRENCY_ICON_PATH = { gold: "ui/attendance/gold.png", silver: "ui/attendance/silver.png", gem: "ui/attendance/gem.png" } as const;
const CURRENCY_ALT = { gold: "골드", silver: "은화", gem: "붉은 보석" } as const;

export function CurrencyIcon({ kind, className = "" }: { kind: "gold" | "silver" | "gem"; className?: string }) {
  return <img className={`currency-icon ${className}`} src={assetUrl(CURRENCY_ICON_PATH[kind])} alt={CURRENCY_ALT[kind]} />;
}

/**
 * 가격 앞 보석 표시 (2026-10-06, 사용자: "아직도 상단 ui에 하늘색 보석은 안보이네") — 가격은 하늘색 💎 이모지였고
 * 상단 지갑은 붉은 보석이라 다른 재화로 보였다. 같은 재화(붉은 보석)이므로 같은 아이콘으로.
 */
export function GemMark() {
  return <CurrencyIcon kind="gem" className="gem-mark" />;
}
