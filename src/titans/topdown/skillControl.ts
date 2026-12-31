// 스킬 손맛 조작 (2026-12-15, 사용자: "스킬을 특성에 맞게 손맛 컨트롤이 나오게 설계추가")
//   탭은 예전처럼 바로 나간다(자동 시전 · 검사 · 방치 그대로). 그 위에 스킬 성격에 맞는 조작을 하나씩 얹는다:
//   · 모으기(charge)  — 마무리 · 집중 기술. 단추를 꾹 눌렀다 꽉 찬 순간 떼면 완벽
//   · 조준(aim)       — 줄 · 숨결 · 사슬 기술. 단추에서 끌어 방향을 잡는다. 그 줄에 걸린 마릿수만큼
//   · 돌진(dash)      — 발 기술. 끌어서 방향을 잡으면 그쪽으로 몸을 날려 지나간 마릿수만큼
//   · 받아치기(parry) — 방어 · 빙결 기술. 몬스터가 웅크린(공격 예고) 순간 쓰면 그 공격을 막는다
//   · 반격(counter)   — 활 · 지팡이를 든 주인공의 돌진 자리(2026-12-18, 사용자: "원거리 일때는 대시공격이 아닌 추가 반격기 같은 스킬" ·
//                       "몽골 옆으로 쏘는 화살에 영감"). 끌어서 쏠 쪽을 잡으면 그 줄에서 옆으로 비켜 서며(잠깐 맞지 않는다) 그 줄로 화살 부채를 쏜다.
//                       대장 예고 · 몬스터 웅크림 중에 쓰면 완벽(반격). 근접 무기는 그대로 돌진
//   보상은 그 한 번만, 최대 +60%(CTL_MAX, 2026-12-28 +30% 에서 올림). 전투력(powerParts) · 방치 · 오프라인 보상에는 넣지 않는다.
//   DOM · 캔버스 없이 돌아서 노드에서 그대로 검사한다.

export type CtlKind = "charge" | "aim" | "dash" | "parry" | "counter";
export type Grade = "perfect" | "good" | "none";

/** 스킬 → 조작. 표에 없는 스킬(패시브 · 새 스킬)은 탭만 */
export const SKILL_CTL: Record<string, CtlKind> = {
  // 지금 쓰는 9종(RETIRED_SKILL_IDS 밖) — 칸마다 둘 이상의 조작이 섞이게: 시동 = 돌진(도토리 일격은 탭만, 박자 이어 치기는 2026-12-28 뺐다), 연계 A = 받아치기 · 모으기, 연계 B = 조준 · 모으기, 마무리 = 조준 · 모으기
  emberCut: "dash", strike: "charge",   // 도토리 일격 — 2026-12-28 탭만이던 것에 모으기(스킬 수를 1/2/3개로 줄인 대신 스킬마다 손으로 다루게)
  // 댐 방벽 함성(stoneGuard)은 동료 전원 공격력 버프라 막을 게 없다 — "막기" 딱지가 잘못 붙어 있었다(2027-01-01). 다른 버프(crit · clone)처럼 모으기로
  frostEdge: "parry", stoneGuard: "charge", crit: "charge",
  thunderLink: "aim", clone: "charge",
  meteor: "aim", voidFinish: "charge",
  // 은퇴한 스킬(옛 저장에 남아 있을 때만)
  pierce: "aim", dragonBreath: "aim", waterStep: "dash", warcry: "charge", tidalBurst: "charge",
};
/** 단추 모서리 딱지 · 처음 보는 사람에게 보여 줄 한 줄 */
export const CTL_LABEL: Record<CtlKind, { badge: string; hint: string }> = {
  charge: { badge: "꾹", hint: "고리가 찰 때 떼면 쿨타임이 줄어듭니다" },   // 2026-12-31 완벽 = 쿨 −30%(CHARGE_PERFECT_CD)
  aim: { badge: "끌기", hint: "끌어서 방향을 잡고 떼세요" },
  dash: { badge: "돌진", hint: "끌어서 그쪽으로 돌진합니다" },
  parry: { badge: "막기", hint: "몬스터가 웅크릴 때 쓰면 막습니다" },
  counter: { badge: "반격", hint: "끌면 옆으로 비켜 서며 쏩니다" },
};

/** 이 스킬을 이 무기로 쓸 때의 조작 — 돌진 스킬은 활 · 지팡이면 반격(멀리서 쏘는 주인공이 적에게 달려들지 않게) */
export function ctlFor(id: string, weapon?: string): CtlKind | undefined {
  const k = SKILL_CTL[id];
  return k === "dash" && (weapon === "bow" || weapon === "staff") ? "counter" : k;
}
/**
 * 캐릭터 고유 · 탈것 스킬 조작(2026-12-28, 사용자: "캐릭터별 연계기나 고유 스킬 또는 탈것에서 바뀌는 재미를 핵심 재미로").
 * 고유 스킬은 캐릭터 무기 결대로 — 검 돌진 · 창 조준 · 활 반격 · 지팡이 모으기. 탈것 스킬은 모두 돌진(말을 몰아 줄을 꿰뚫는다).
 * 스킬 AUTO 면 예전처럼 쿨마다 저절로, 수동이면 준비된 뒤 SPECIAL_WAIT 초 동안 손을 기다렸다가 저절로 나간다.
 */
export const UNIQUE_CTL: Record<string, CtlKind> = { sword: "dash", spear: "aim", bow: "counter", staff: "charge" };
export function specialCtl(kind: "unique" | "mount", weapon?: string): CtlKind {
  return kind === "mount" ? "dash" : UNIQUE_CTL[weapon ?? "sword"] ?? "charge";
}
/** 수동일 때 고유 · 탈것 스킬이 손을 기다리는 시간(초) — 지나면 저절로(방치 보상이 줄지 않게) */
export const SPECIAL_WAIT = 3;
/**
 * 모으기(꾹) 스킬 손맛 2판(2026-12-31 평가: "AUTO 를 끄면 초원 일격 쿨타임 6.7초 동안 할 일이 없다" · "홀드 타이밍을 AUTO 가 대신 써서 선택으로 느껴지지 않는다").
 *  · 완벽하게 떼면 그 스킬 쿨타임을 30% 덜 기다린다 — 손으로 잘 쓰면 더 자주 쓴다(전투력 · 방치에는 넣지 않는다)
 *  · 스킬 AUTO 여도 최근 5초 안에 화면을 만진 사람에겐 모으기 스킬을 SPECIAL_WAIT 초 맡겨 둔다(고유 스킬과 같은 규칙). 손을 놓은 방치는 예전처럼 곧바로
 */
export const CHARGE_PERFECT_CD = 0.3;
/** 반격 — 옆으로 비켜 서는 거리(맵 px) · 맞지 않는 시간(초) */
export const COUNTER_STEP = 96, COUNTER_IFRAME = 0.42;

/** 손맛 보상 상한 — 2026-12-28 +30% → +60%(사용자: "스킬 개수를 초반 1 · 중반 2 · 후반 3개로 줄이고 스킬별로 유저가 컨트롤할 수 있게 영향력"). 전투력 · 방치 보상에는 넣지 않는다 */
export const CTL_MAX = 0.6;
/** 모으기 — 꽉 차는 데 걸리는 시간(초) · 꽉 찬 뒤 완벽으로 쳐 주는 시간 */
export const CHARGE_FULL = 0.75, CHARGE_PERFECT = 0.3;
/** 조준 · 돌진 — 손가락이 이만큼(px) 움직여야 방향으로 친다(그보다 짧으면 탭) */
export const AIM_DEAD = 16;
/** 조준 줄 길이 · 반폭(맵 px) · 돌진 거리 */
export const AIM_LEN = 330, AIM_HALF = 34, DASH_LEN = 150;

export type CtlResult = { grade: Grade; mult: number; text?: string };
const NONE: CtlResult = { grade: "none", mult: 1 };

/** 모으기 판정 — hold = 누른 시간(초). 반 이상 모으면 좋음(점점 커짐), 꽉 찬 뒤 0.3초 안에 떼면 완벽, 너무 오래 쥐면 좋음 */
export function gradeCharge(hold: number): CtlResult {
  if (hold < CHARGE_FULL * 0.5) return NONE;
  if (hold >= CHARGE_FULL && hold <= CHARGE_FULL + CHARGE_PERFECT) return { grade: "perfect", mult: 1 + CTL_MAX, text: "완벽 모으기!" };
  const k = hold < CHARGE_FULL ? (hold - CHARGE_FULL * 0.5) / (CHARGE_FULL * 0.5) : 1;
  return { grade: "good", mult: 1 + CTL_MAX * (0.25 + 0.25 * k), text: "모으기" };
}
/** 모으기 진행(0~1, 꽉 차면 1) · 완벽 창 안인가 */
export function chargeAt(hold: number): { k: number; perfect: boolean; over: boolean } {
  return { k: Math.min(1, hold / CHARGE_FULL), perfect: hold >= CHARGE_FULL && hold <= CHARGE_FULL + CHARGE_PERFECT, over: hold > CHARGE_FULL + CHARGE_PERFECT };
}

/** 조준 · 돌진 판정 — n = 그 줄(또는 지나간 길)에 걸린 마릿수 */
export function gradeLine(n: number, kind: "aim" | "dash" | "counter"): CtlResult {
  if (n <= 0) return NONE;
  const need = kind === "aim" ? 3 : 2;   // 돌진 · 반격은 둘, 조준은 셋을 꿰면 완벽
  if (n >= need) return { grade: "perfect", mult: 1 + CTL_MAX, text: kind === "counter" ? `${n}마리 반격!` : `${n}마리 관통!` };
  return { grade: "good", mult: 1 + CTL_MAX * (n / need) * 0.6, text: `${n}마리` };
}

/** 받아치기 판정 — 몬스터가 웅크린(공격 예고) 순간이면 완벽(그 공격을 막는다) */
export function gradeParry(warn: string): CtlResult {
  return warn === "prepare" ? { grade: "perfect", mult: 1 + CTL_MAX, text: "받아치기!" } : NONE;
}

type V = { x: number; y: number };
/** 점 p 가 o 에서 dir(단위) 쪽으로 len · 반폭 half 인 띠 안에 있나 */
export function inLane(o: V, dir: V, p: V, len = AIM_LEN, half = AIM_HALF): boolean {
  const dx = p.x - o.x, dy = p.y - o.y, along = dx * dir.x + dy * dir.y;
  if (along < -8 || along > len) return false;
  return Math.abs(dx * dir.y - dy * dir.x) <= half;
}
/** 화면 끌기(px) → 단위 방향. 짧으면 null(탭) */
export function dragDir(dx: number, dy: number): V | null {
  const d = Math.hypot(dx, dy);
  return d < AIM_DEAD ? null : { x: dx / d, y: dy / d };
}

/** 단추가 TitansGame 에 넘기는 조작 — hold(초) · aim(단위 방향, 없으면 탭) */
export type CtlInput = { id: string; hold: number; aim: V | null };
