// 위에서 보는 사냥터 — 그림 전용 시뮬레이션 (2026-12-11, 사용자: "사냥터 기준으로 반영 시작" — A안 탑뷰 난전)
//   전투 계산(체력 · 피해 · 웨이브 · 보상)은 TitansGame 그대로다. 여기는 그 상태를 받아 "어디서 누가 움직이는지"만 정한다.
//   · 몬스터 무리: 논리 대상이 처치되면 시각 대상 하나만 쓰러지고, 남은 무리는 다음 만남에도 유지한다
//   · 주인공: 자동이면 무리 쪽으로 다가가고(무리가 없으면 맵을 돌아다닌다), 스틱을 쥐면 스틱대로(360°)
//   · 집중: 스틱으로 움직인 시간만큼 차오르는 0~1 — 피해 배율은 TitansGame 이 FOCUS_MAX 로 곱한다(탭은 채우지 않는다)
// 2판 (2026-12-11, 사용자: "맵 크기 10배로 키우고 동료 제거하고 장비 파츠랑 스킬 이펙트에 몰방" · "리소스나 이펙트는 준카소 게임개발 모드를 참고")
//   · 맵 = 화면 놀이 칸 넓이의 10배(WORLD_AREA). 좌표는 전부 맵 좌표, 그리는 쪽이 카메라(cam)만큼 민다. 스틱만 화면 좌표다
//   · 카메라: 준카소 엔진의 camFollow(lead — 가는 쪽을 미리) · camBounds(맵 밖을 비추지 않음) · camPunch(맞은 순간 배율이 툭) · 감쇠 흔들림 · 색 번쩍임 · 히트스톱 · 번개
//   · 동료(2026-12-15 되살림, 사용자: 리포트 2번 "동료가 필드에 안 보임" 진행 — 12-11 "동료 제거"를 뒤집음): 출전 동료가 주인공 곁을 따라다니며 주인공이 치는 몬스터를 같이 친다(stepAllies · allyAttack).
//     공격 신호(allyPulse)마다 그 동료가 치고, 장비 파츠 타격(skillFx gearStrike)은 사이사이에 남긴다 — 피해 숫자는 TitansGame 그대로
//   · 스킬은 스킬마다 순서표(skillFx.ts)대로 시전 원 → 탄 · 기둥 → 명중을 그린다
// DOM 없이 돌아서 노드에서 그대로 검사할 수 있다.

import { blockedAt, pushOut, type Block } from "./bgObstacles.ts";
import { awakenLookOf } from "../awakenLooks.ts";
import { clear, flowFrom, openNear, pathDist, pushOutWater, towardGoal, towardHero, walkable, type Walk } from "./walkGrid.ts";

export type Dir = "down" | "up" | "left" | "right";
export const DIR_INDEX: Record<Dir, number> = { down: 0, up: 1, left: 2, right: 3 };
export const dirOf = (dx: number, dy: number): Dir => (Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up");

/** 스틱 반지름(CSS px) — 손가락이 이보다 멀어지면 받침이 따라온다 */
export const STICK_R = 46;
/** 손을 떼고 이만큼 지나면 자동으로 돌아간다(ms) */
export const AUTO_RETURN_MS = 5000;
/** 수동 집중 최대 피해 배율(+30%, 가안) — 전투력(powerParts) · 방치 · 오프라인 보상에는 넣지 않는다
 *  2026-12-15 (플레이 소감: "드래그를 4번 해도 +6~7%, 손 떼면 수 초 만에 식는다") — 움직인 시간 대신 손으로 싸운 만큼 찬다:
 *  손으로 고른 대상을 치거나(탭 잠금) 스틱으로 움직이는 중에 주인공이 친 한 방 = 1/FOCUS_HITS, 스킬 명중 = FOCUS_SKILL.
 *  FOCUS_HOLD_SEC 동안 더 안 차면 천천히(FOCUS_DECAY_SEC 에 걸쳐) 식는다. 다 차면 초원 질주(RUSH_SEC) — 공속 · 이속이 오르고 집중은 비운다 */
export const FOCUS_MAX = 0.3;
// 2026-12-30 슬롭 피드백("손으로 끌어 네 번에 +6~7% 오르고 몇 초 만에 빠져 조작이 결과를 안 바꾼다") — 75 → 40 · 기다림 2 → 5초 · 식는 시간 12 → 20초.
//   +7%(칸 0.23)까지 17타 → 9타, 손을 뗀 뒤 다 빠지기까지 4.8초 → 9.6초, 질주까지 손으로 75타 → 40타
export const FOCUS_HITS = 40;   // 2026-12-21 평타가 3배 잦아져(AUTO_SWING_SCALE 0.6 → 0.2) 25 → 75 — 질주까지 걸리는 시간은 그대로   // 2026-12-18 평타가 0.6배 간격으로 잦아져(AUTO_SWING_SCALE) 15 → 25 — 질주까지 걸리는 시간은 예전과 같다
export const FOCUS_SKILL = 0.1;
export const FOCUS_DECAY_SEC = 20;
export const FOCUS_HOLD_SEC = 5;
export const RUSH_SEC = 5;
/** 초원 질주 중 주인공 공격 간격 ÷ · 이동 속도 × */
export const RUSH_ATK = 1.4, RUSH_MOVE = 1.5;
/** 손가락을 이만큼(px) 끌어야 스틱(수동)이 된다 — 그보다 짧게 누르고 떼면 탭(대상 고르기) */
export const DRAG_PX = 5;
/** 탭으로 고른 대상을 먼저 노리는 시간(초) */
export const LOCK_SEC = 4;
/** 맵 넓이 = 화면 놀이 칸 넓이 × 이 값(가로 · 세로 각각 √10 배) */
export const WORLD_AREA = 10;
export const WORLD_SIDE = Math.sqrt(WORLD_AREA);

export type Rect = { x0: number; x1: number; y0: number; y1: number };
export type El = string;
export type WeaponKind = "sword" | "spear" | "bow" | "staff";

export type Mon = {
  id: number; key: string; x: number; y: number; sp: number; ph: number; dir: Dir; boss: boolean;
  /** 쓰러지기 시작한 시각(초) — 0.45초 동안 사라진다 */
  dead: number | null; hitT: number; enc: number;
  /** 지연 처치 예약 여부 — 다음 만남 리필 때 이미 죽기로 예정된 몬스터를 살아 있는 수에서 뺀다 */
  dying?: boolean;
  /** 그림 몸 반지름(px) · 그려지는 몸 너비(px) — 그리는 쪽(TopdownField)이 시트 크기로 채운다 */
  rad?: number;
  w?: number;
  /** 이번 틱에 걸었나 — 걷기 칸 · 숨쉬기 그림을 가른다 */
  mv?: boolean;
  /** 옆모습 그림이 보는 쪽 — 제 걸음으로 먼 길을 갈 땐 가는 쪽, 자리에 서 있거나 칠 땐 주인공 쪽(2026-12-21). 없으면 주인공 쪽 */
  face?: "left" | "right";
  /** 실제로 움직인 가로 속도(0.2초 평균, px/s) — 보는 쪽을 정한다. 걸으려던 방향은 장애물 미끄럼 · 간격 밀림으로 실제와 달랐다 */
  svx?: number;
  /** 마지막으로 돈 시각 — 0.3초 안엔 다시 돌지 않는다(문턱 근처에서 좌우로 깜빡이지 않게) */
  faceT?: number;
  /** 장애물에 부딪혀 돌던 쪽 · 이 시각까지는 길 거리 지도를 따라 돌아간다(걷기 칸) */
  side?: number; pathT?: number;
  /** 피격(2026-12-15, 사용자: "몬스터 피격 애니메이션 이펙트 추가") — 맞은 세기 0~1(평타 0.45 · 치명 0.75 · 스킬 1) · 주인공에게 덤빈 시각(그림만) */
  hitP?: number; atkT?: number;
  /** 그림 키(px, 발에서 머리까지 — TopdownField 가 시트 크기로 채운다) · 나타난 시각(초, 들어오는 그림) */
  top?: number; born?: number;
  /** 대장 몸 날리기(내려찍기 도약 · 돌진) — 이 시간 동안 from → to, h = 도약 높이(px, 그림만) */
  leap?: { fx: number; fy: number; tx: number; ty: number; t0: number; dur: number; h: number };
  /** 원거리 몬스터(뒤에 서서 쏜다) · 다음에 쏠 시각 */
  ranged?: boolean; shotNext?: number;
};
/** 대장 예고 공격(2026-12-18, 사용자: "보스몬스터가 가까이 있지도 않는데 때림" · "공격도 너무 안함 너무쉬움") —
 *  땅에 붉은 예고(BOSS_TELE 초) → 내려찍기(원) · 돌진(띠) · 불덩이(원, 날아오는 탄). 예고가 끝날 때 그 자리에 있으면 맞는다. 걷기 · 구르기로 피한다 */
//   2026-12-21 사용자: "보스마다 공격패턴과 스킬이 다양했으면" — nova 땅울림(대장 둘레 큰 원, 멀어져야 산다) · volley 세 갈래 불덩이(원 셋) · rain 화살비(주인공 둘레 작은 원 다섯).
//   대장마다 BOSS_STYLES 한 줄을 받아(그림 키로 고정) 그 순서대로 쓴다
export type BossAtkKind = "slam" | "charge" | "shot" | "nova" | "volley" | "rain";
export type BossAtk = { kind: BossAtkKind; t0: number; at: number; id: number;
  /** 원 가운데(내려찍기 · 불덩이) 또는 돌진 끝 · 돌진 시작 */
  x: number; y: number; fx: number; fy: number; r: number;
  /** 자동 사냥이 이 예고를 구르기로 피할까(예고마다 한 번 AUTO_ROLL_CHANCE 로 정한다) */
  autoRoll?: boolean;
  /** 결과를 냈나(불덩이는 탄이 닿을 때) */
  done?: boolean; land?: number;
  /** 원이 여럿인 공격(세 갈래 · 화살비)의 나머지 원 가운데 */
  pts?: { x: number; y: number }[] };
/** 들판 사건 — TopdownField 가 프레임마다 꺼내 TitansGame 에 알린다(시뮬은 DOM · React 를 모른다) */
export type FieldEvent = { kind: "tele"; atk: BossAtkKind; ms: number } | { kind: "hit"; atk: BossAtkKind } | { kind: "dodge"; atk: BossAtkKind } | { kind: "pickup"; item: ItemKind } | { kind: "ger" }
  | { kind: "awaken"; phase: "start" | "finish" | "end"; form: AwakenForm; label?: string } | { kind: "mshot"; hit: boolean };
/** 원거리 몬스터(2026-12-21, 사용자: "원거리 적도 추가") — 무리 셋 중 하나는 뒤(RANGED_BACK)에 서서 쏜다.
 *  붉은 조준선 MSHOT_TELE 초 → 탄이 그 자리로 날아가 떨어진다. 그때 원 안에 있으면 맞고, 걷기 · 구르기로 피한다. 피해는 일반 몬스터와 같은 숫자만(대열 체력은 대장만 깎는다) */
export const MSHOT_TELE = 0.7, MSHOT_R = 30, MSHOT_SP = 340, MSHOT_RANGE = 470, RANGED_BACK = 250, MSHOT_GAP: [number, number] = [2.8, 4.2];
export type MonShot = { id: number; t0: number; at: number; x: number; y: number; fx: number; fy: number; land?: number;
  /** 방 탄막 한 묶음 번호(아래 ROOM) — 한 묶음은 한 번만 맞히고, 피함 글자도 한 번만 */
  pat?: number; quiet?: boolean };
/**
 * 방 전투(2026-12-30 라이브 점검 18번, progression/stageChallenge ROOM_STAGES · 차원 균열) — 손으로 깨는 도전 안의 규칙 하나.
 * 멈춰 서 있을 때만 주인공 평타가 나가고(canHeroAutoAttack), 움직이는 동안은 쏘지 않는 대신 몬스터 탄막을 피한다.
 * 탄막은 원거리 몬스터 탄(MonShot)을 여러 자리로 묶은 것이다 — 같은 붉은 조준 · 같은 맞음/피함 신호(mshot)라 원정대 체력은 바깥 전투(CHALLENGE_SHOT_HIT)가 깎는다.
 *  room: 원거리 몬스터만 줄(겨눈 줄 위 세 자리)을 쏜다. 한 화면에 두 묶음까지(첫 방이라 부드럽게)
 *  rift: 차원 균열 변형 — 원거리는 열십자 다섯 자리, 근접도 줄을 쏘고, 간격이 짧고 세 묶음까지
 */
export type RoomKind = "room" | "rift";
export const ROOM_LINE_GAP = 52, ROOM_CROSS_GAP = 64;
export const ROOM_RULE: Record<RoomKind, { packs: number; gapMul: number; melee: boolean }> = {
  room: { packs: 2, gapMul: 1, melee: false },
  rift: { packs: 3, gapMul: 0.7, melee: true },
};
/** 손으로 움직이는 중인가(스틱을 기울였거나 구르기 · 돌진으로 몸이 날고 있다) — 방 전투에서 이 동안은 평타가 안 나간다 */
export function handMoving(S: Sim): boolean {
  const sv = stickVec(S);
  return Math.hypot(sv.x, sv.y) > 0.12 || !!S.hero.warp;
}
/** 방 규칙 켜고 끄기 — 켜지는 순간 주인공 머리 위에 규칙 한 줄 */
export function setRoom(S: Sim, kind: RoomKind | null) {
  if ((S.room ?? null) === kind) return;
  S.room = kind;
  S.mshots = [];
  if (kind) heroText(S, "멈추면 쏩니다");
}
/** 각성(변신, 2026-12-18 사용자 12-18 설계 메모 "변신 기능 추가" — 주인공 변신 · 탈것 연동. 동료 각성은 동료가 꺼져 있어 뺐다).
 *  게이지 하나(S.awk 0~1)가 타격 · 피격 · 스킬 적중 · 받아치기 · 구르기로 차고(자동 사냥도 찬다), 다 차면 각성 단추가 켜진다 — 발동은 손으로만.
 *  누르면 시간 정지 AWAKEN_STOP → 폭발 → 오라 · 잔상이 AWAKEN_SEC 동안 → 끝나기 AWAKEN_FINISH_LEAD 초 전 마무리 일격 → 꺼지며 원래대로.
 *  동안: 주인공 공격 · 스킬 피해 × AWAKEN_ATK, 평타 간격 ÷ AWAKEN_SPD, 맞아도 밀리지 않음(경직 무시), 평타가 둘레 무리를 같이 쓸어 친다(그림만 — 피해는 논리 대상 하나).
 *  수치는 집중(FOCUS_MAX)과 같은 규칙 — 손에 든 사냥 화면에만, 전투력 · 방치 · 오프라인 · balance-sim 에는 넣지 않는다.
 *  형태: 칸 각성(금빛)이 기본, 신수 백호를 타고 있으면 백호 빙의(흰 빛 · 발톱) — 같은 신수 탈것에 같은 빙의가 겹친 최종 연출. 청룡 · 주작 · 현무는 얻는 길이 아직 없다 */
export type AwakenForm = "khan" | "baekho";
//   계속 싸우면 다 차는 데 약 20~27초(평타 · 무기 기술이 10초에 45번 남짓 ≈ 0.2 + 스킬 적중 10초에 5~8번 ≈ 0.15~0.24, verify-awaken 에서 쟀다)
//   2026-12-21 평타가 0.6 → 0.2 배 간격으로 잦아져(AUTO_SWING_SCALE, 사용자 "기본공속 3배") 같은 시간에 타격이 3배 — 게이지 빠르기를 그대로 두려고 220 → 660
//   2026-12-30 다 차는 데 13~14초로 빨라졌다(10초에 타격 약 225번 ≈ 0.34 · 스킬 적중 11~12번 ≈ 0.35, 스킬 대기시간 2/3 a60cd061 뒤 verify-awaken 에서 쟀다) — 20~27초로 되돌리려고 660 → 1100 · 0.03 → 0.018
export const AWK_HITS = 1100, AWK_SKILL = 0.018, AWK_HURT = 0.04, AWK_BLOCK = 0.12;
// 2027-01-02 사용자 "흔들림/타격감/시간정지 연출은 이어서 적당한 설정으로" — 발동 시 시간 정지를 0.3 → 0.2초로 줄인다
export const AWAKEN_SEC = 12, AWAKEN_STOP = 0.2, AWAKEN_FINISH_LEAD = 0.7;
export const AWAKEN_ATK = 1.3, AWAKEN_SPD = 1.2;
/** 마무리 일격 = 각성 전 평타 이만큼(한 방 피해 바탕 × 이 값) */
export const AWAKEN_FINISH = 3;
/** 평타 쓸어 치기 반지름(px, 논리 대상 둘레) */
export const AWAKEN_SWEEP = 120;
export const AWAKEN_FORM: Record<AwakenForm, { name: string; rgb: string; aura: string; sweep: string; finish: string; finishName: string }> = {
  khan: { name: "칸 각성", rgb: "255,214,90", aura: "awk-khan", sweep: "circ-light", finish: "cutx-light", finishName: "칸의 일격" },
  baekho: { name: "백호 빙의", rgb: "214,240,255", aura: "awk-baekho", sweep: "claw-ice", finish: "cutx-blade", finishName: "백호의 일격" },
};
/** 겉모습(2026-12-31, 사용자: "캐릭터별로 각각 변신이 달라야") — 칸 각성은 캐릭터마다 이름 · 색 · 마무리 이름이 다르다(titans/awakenLooks). 백호 빙의는 신수 것 그대로. 수치는 형태 · 캐릭터와 무관 */
type AwakenShow = (typeof AWAKEN_FORM)[AwakenForm];
const SHOWS = new Map<string, AwakenShow>();
export function awakenShowOf(form: AwakenForm, heroKey: string): AwakenShow {
  if (form !== "khan") return AWAKEN_FORM[form];
  let s = SHOWS.get(heroKey);
  if (!s) { const L = awakenLookOf(heroKey); s = { ...AWAKEN_FORM.khan, name: L.name, rgb: L.rgb, finishName: L.finishName }; SHOWS.set(heroKey, s); }
  return s;
}
/** 들판 아이템(2026-12-18, 사용자: "던전 스테이지에 너무 단조로워 … 체력, 공속, 거대화하거나 변신 … 어려운 보스 이길수 있게") —
 *  대장전 동안 ITEM_GAP 초마다 주인공 둘레에 떨어진다(일반 몬스터는 ITEM_DROP 확률). 걸어가 밟으면 줍는다 — 자동은 줍지 않으니 손으로 움직인 만큼 이득.
 *  heal 마유주(체력) · haste 바람 깃털(공격 속도) · giant 칸의 투구(거대화 — 크게 그리고 세게 친다) · wolf 푸른 늑대 혼(질풍 — 빨라지고 치명, 각성 게이지도 조금 채운다). 효과 수치는 TitansGame 이 건다 */
//   2026-12-21 사용자: "여러 종류의 아이템도 스폰해줘 던전에" — gold 금화 주머니(처치 골드 몇 번 몫) · shield 매듭 방패(그동안 대장 · 몬스터 공격을 막는다) · bomb 불씨 단지(둘레 폭발 · 지금 상대에 큰 피해).
//   대장전 밖에서도 FIELD_ITEM_GAP 초마다 하나씩 떨어지고, 게르에 들어가면 회복과 함께 하나를 내준다
export type ItemKind = "heal" | "haste" | "giant" | "wolf" | "gold" | "shield" | "bomb";
export type Item = { id: number; kind: ItemKind; x: number; y: number; t0: number };
export const ITEM_GAP = [8, 11] as const, ITEM_FIRST = 3, ITEM_LIFE = 10, ITEM_MAX = 2, ITEM_PICK = 38, ITEM_DROP = 0.03, ITEM_BUFF_SEC = 8;
//   wolf 는 정식 각성(AwakenForm)과 갈라 "질풍"이라 부르고(빠르기 · 치명 8초 그대로), 주우면 각성 게이지도 ITEM_WOLF_AWK 만큼 채운다
export const ITEM_LABEL: Record<ItemKind, string> = { heal: "마유주 · 체력 회복", haste: "바람 깃털 · 공격 속도", giant: "칸의 투구 · 거대화", wolf: "푸른 늑대 혼 · 질풍", gold: "금화 주머니", shield: "매듭 방패 · 공격 막기", bomb: "불씨 단지 · 폭발" };
/** 아이템 빛깔(발밑 고리 · 줍는 반짝임) — 그리는 쪽과 같이 쓴다 */
export const ITEM_RGB: Record<ItemKind, string> = { heal: "140,255,160", haste: "255,240,120", giant: "255,170,60", wolf: "120,200,255", gold: "255,214,90", shield: "180,220,255", bomb: "255,120,60" };
/** 대장전 밖 들판 아이템 간격(초) · 게르 휴식(2026-12-21 사용자: "맵에있는 게르에 들어가면 피가찬다") — 문 앞 GER_REACH px 안에 서면 회복 + 아이템 하나, 게르마다 GER_CD 초에 한 번 */
export const FIELD_ITEM_GAP = [16, 24] as const, GER_REACH = 52, GER_CD = 45;
export const ITEM_WOLF_AWK = 0.25;
/** 시전 몸짓(2026-12-15, 사용자: "스킬에 따른 애니메이션 이펙트로 개별로 다르게") — skillFx 가 스킬마다 고른다 */
export type CastKind = "raise" | "slash" | "spin" | "leap" | "dash" | "guard" | "channel" | "throw" | "vanish";
export type Actor = { x: number; y: number; dir: Dir; moving: boolean; ph: number; atkT: number; atkDir: Dir; hurtT: number; side?: number; castT?: number;
  /** 손맛(2026-12-14) — 이번 한 방이 닿는 시각 · 돌진 중인가 · 돌진 시작 · 멈춘 시각 · 잔상 자리 */
  impactAt?: number; dashing?: boolean; dashT?: number; brakeT?: number; trail?: { x: number; y: number; dir: Dir }[]; trailT?: number;
  /** 손으로 움직일 때 마지막 발밑 먼지 · 질주 속도선 시각 */
  stepT?: number; lineT?: number;
  /** 시전 몸짓 종류 · 길이(초) · 방향(단위) */
  castKind?: CastKind; castDur?: number; castDir?: { x: number; y: number }; castEl?: string;
  /** 맞은 쪽(때린 몬스터 → 주인공, 단위) · 대장에게 맞았나 */
  hurtFrom?: { x: number; y: number }; hurtBig?: boolean;
  /** 몸 날리기(돌진 스킬 · 순간이동) — 이 시간 동안 from → to 로 옮긴다. 평소 이동은 쉰다 */
  warp?: { fx: number; fy: number; tx: number; ty: number; t0: number; dur: number }
  /** 마지막으로 본 옆쪽 — 위 · 아래로 갈 때 옆모습 그림을 이쪽으로 그린다(2026-12-15 리포트: 위아래로 가면 늘 오른쪽을 봤다) */
  face?: "left" | "right";
  /** 이번 휘두름 길이(초) — 앞 휘두름이 덜 끝났으면 그 끝에 이어 붙이고 조금 짧게(2026-12-18: 새 공격이 앞 동작을 중간에 끊었다) */
  atkDur?: number;
  /** 기본 공격 연계(2026-12-18, 사용자: "스킬외에 기본공격 및 연계공격 이 없어서 단조로움") — 1 · 2 · 3타, 마지막 타 시각 · 앞 간격 */
  comboN?: number; comboT?: number; comboGap?: number;
  /** 구르기(2026-12-18, 사용자: "대시 조금더 조작감을 위해") — 무적이 끝나는 시각 · 다시 쓸 수 있는 시각 */
  iUntil?: number; rollT?: number;
  /** 구르기 칸(2026-12-18, 사용자: "대시 … 액션 RPG 로그라이크 처럼") — 마지막으로 센 칸 수 · 그 시각. 지금 칸 = rollStock(S) */
  rollStock?: number; rollStockT?: number;
  /** 아이템 효과가 끝나는 시각(S.t) — 거대화는 크게 그리고 · 변신은 푸른 빛 · 빠르기 */
  giantUntil?: number; wolfUntil?: number; hasteUntil?: number };
/** 들판의 동료 — slot = 대열 자리 번호, tid = 둘러싼 몬스터, joinT = 합류한 시각(뒤늦게 출전한 동료만 달려와 빛난다) */
export type AllyRole = "melee" | "ranged" | "tank" | "healer";
export type Ally = Actor & { id: string; key: string; role: AllyRole; el: string; slot: number; joinT?: number; pathT?: number; face: "left" | "right" };
/** 들판의 펫(2026-12-18, 설계 메모 "펫 기능 추가" — 꺼진 동료 대신 전투 동행) — key = 그 몬스터의 사냥터 시트 이름(아기로 작게 그린다).
 *  주인공 뒤 옆에서 따라 걷고, petPounce 마다 대상 몬스터에 뛰어들었다(PET_HIT 에 닿는다) 걸어 돌아온다. hop = 이번 뛰어듦의 출발 · 닿을 자리 */
export type Pet = Actor & { key: string; pathT?: number; face: "left" | "right"; hop?: { fx: number; fy: number; tx: number; ty: number } };
/** 그림 한 장면 — px = 도트 띠(world.json, 원본 색 그대로 덮어 그림) · glow = 빛 띠(fx/*.webp, 더해 그림) */
export type Fx = { f: string; x: number; y: number; w: number; t0: number; dur: number; kind: "px" | "glow"; under?: boolean; rot?: number; flip?: boolean };
export type Proj = { x: number; y: number; tx: number; ty: number; sp: number; img: string; w: number; target: number | null; hit?: Omit<Fx, "x" | "y" | "t0">; t0: number };
/** tag = 숫자 위 글자 그림(hunter.json type — critical · stun · buff). kind "tag" 는 숫자 없이 그림만(버프 시전 BUFF!) */
export type Num = { x: number; y: number; text: string; kind: "n" | "h" | "c" | "s" | "big" | "hurt" | "tag" | "combo"; t0: number; mon: number | null; total: number; label?: string; tag?: string };
/** sigil = 시전 원(벡터 마법진 — 32px 도트 원을 150px 로 늘리면 계단 덩어리로 보였다, 2026-12-15) */
export type Ring = { x: number; y: number; t0: number; rgb: string; big: boolean; sigil?: boolean };
export type Mark = { x: number; y: number; side: number; t0: number };
/** 알갱이 — burst(터짐) · sparkle(떠오르며 깜빡임, 준카소 엔진과 같은 두 갈래) */
export type Part = { x: number; y: number; vx: number; vy: number; t0: number; life: number; rgb: string; size: number; g: number; twinkle: boolean };
/** 갈라진 빛줄기 — 점을 이어 그린다(맵 좌표) */
export type Zap = { pts: { x: number; y: number }[]; t0: number; rgb: string; w: number };
export type Stick = { p0: { x: number; y: number }; base: { x: number; y: number }; knob: { x: number; y: number }; t0: number; active: boolean; upT: number; /** DRAG_PX 넘게 끌었나 — 끌어야 수동 · 스틱이 보인다 */ dragged: boolean };

export type Sim = {
  t: number; nid: number; enc: number;
  /** 맵(움직일 수 있는 칸) — 맵 좌표 */
  rect: Rect;
  /** 캔버스 위 놀이 칸(화면 좌표) — 위 HUD 아래 · 스킬 칸 위 */
  view: Rect;
  /** 캔버스 (0,0) 이 맵의 어디인가 */
  cam: { x: number; y: number };
  sized: boolean;
  hero: Actor; allies: Ally[]; mons: Mon[]; pet: Pet | null;
  /** 이번 만남의 앞 몬스터 그림 이름 — 이름표(논리 대상)와 맞는 종을 먼저 노린다 */
  lead?: string;
  projs: Proj[]; fx: Fx[]; nums: Num[]; rings: Ring[]; marks: Mark[]; parts: Part[]; zaps: Zap[];
  /** 늦춰 그릴 것(스킬 순서표) — 시각(S.t)이 되면 꺼내 부른다 */
  queue: { at: number; run: () => void }[];
  stick: Stick | null; dragUntil?: number; manual: boolean; focus: number;
  /** 손으로 깨는 새 층(2026-12-30, progression/stageChallenge) — 자동 걸음으로 돌아가지 않고, 자동 구르기 · 돌진 비키기도 하지 않는다. 손을 떼면 그 자리에 서서 친다 */
  challenge?: boolean;
  /** 방 전투(아래 ROOM_RULE) — 멈추면 평타, 움직이면 탄막 피하기. null = 평소 */
  room?: RoomKind | null;
  /** 집중이 마지막으로 찬 시각 · 초원 질주가 끝나는 시각(S.t) */
  focusT: number; rushUntil: number;
  /** 탭으로 고른 대상(몬스터 id)과 그 잠금이 풀리는 시각 */
  lockId: number | null; lockUntil: number;
  /** 실제 시계(초) — 자동 복귀 5초는 사람이 느끼는 시간이라 프레임이 늦어도 늦어지지 않게 이걸로 잰다(그리는 쪽이 프레임마다 넣는다) */
  wall: number; lastTouch: number;
  /** 자동 이동 — 무리가 없을 때 걸어갈 맵 자리 */
  roam: { x: number; y: number };
  /** 연출 — 흔들림(px) · 번쩍임 · 배율 튀김 · 히트스톱(초) · 느려짐 */
  shake: number; flash: { rgb: string; a: number }; punch: number; freeze: number; slow: number; slowUntil: number;
  /** 스킬 손맛 조작(skillControl) — 지금 단추를 누르고 있는 미리보기(모으기 고리 · 조준 줄) */
  ctl: { kind: string; t0: number; aim: { x: number; y: number } | null; pinged?: boolean } | null;
  weapon: WeaponKind;
  lowFx: boolean;
  /** 지역 지도 위 장애물 발(bgObstacles) — 그리는 쪽이 지역 · 맵 크기가 바뀔 때 채운다. 비면 막힘 없음 */
  blocks: Block[];
  /** 움직이려는데 못 움직인 시간(초) — 돌아다니다 장애물 틈에 끼면 다른 자리로 */
  stuck: number;
  /** 걷기 칸(물 · 장애물 · 다리 · 길 거리) — 그리는 쪽이 bg 지도를 깔 때 setWalk 로 채운다. null 이면 예전처럼 곧장 걷는다 */
  walk: Walk | null;
  /** 이때까지는 길 거리를 지도 전체로 잰다(멀리 남은 몬스터) */
  farT?: number;
  /** 대장 예고 공격 — 지금 예고 · 다음 예고 시각 · 몇 번째 */
  bossAtk: BossAtk | null; bossNext: number; bossSeq: number;
  /** 일반 몬스터 덤빔 — 예고 고리 · 웅크림 · 덤벼 듦 · 맞음이 모두 이 한 마리(pickStriker) */
  strikeId: number | null;
  /** 원거리 몬스터 탄(조준 중 · 날아가는 중) · 막 맞힌 탄의 출발 자리(heroHurt 가 덤빈 몸 대신 이쪽에서 맞은 것으로 그린다) */
  mshots: MonShot[]; shotSrc?: { x: number; y: number; t: number };
  events: FieldEvent[];
  /** 들판 아이템 · 다음 대장전 아이템 시각 */
  items: Item[]; itemNext: number;
  /** 아이템 간격이 지금 어느 쪽인가(대장전 · 들판) — 바뀌면 첫 아이템 시각을 다시 잡는다 */
  itemMode?: "boss" | "field";
  /** 각성 게이지(0~1) · 각성이 끝나는 시각(S.t, 0 = 아님) · 시작 시각 · 형태 · 마무리를 냈나 · 탄 탈것(그리는 쪽이 넣는다 — 백호를 타면 백호 빙의) */
  awk: number; awkUntil: number; awkT0: number; awkForm: AwakenForm; awkFin: boolean; mount: string;
  /** 지금 캐릭터(TopdownField 가 매 칸 넣는다) — 변신 겉모습을 고른다 */
  heroKey: string;
  /** 탈것 등급 이동 속도 배율(1 = 걸어서, 1.4 = 초월 탈것) — 그리는 쪽이 넣는다(MOUNT_DEFS.move, 2026-12-21) */
  heroMove: number;
  /** 아래 서랍(퀘스트처럼 사냥이 이어지는 패널)이 전장 아래 절반을 덮었다 — 주인공을 화면 위쪽 1/4 에 비춘다(그리는 쪽이 넣는다, 2026-12-22) */
  camHigh?: boolean;
  /** 이 지역 NPC 가 선 맵 자리(그리는 쪽이 지도를 깔 때 정한다 — 걸어서 닿는 칸) */
  npc?: { x: number; y: number; reach: boolean } | null;
  rnd: () => number;
};

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const actor = (x: number, y: number): Actor => ({ x, y, dir: "down", moving: false, ph: 0, atkT: -9, atkDir: "down", hurtT: -9 });

function worldFor(view: Rect): Rect {
  const w = Math.max(200, view.x1 - view.x0) * WORLD_SIDE, h = Math.max(200, view.y1 - view.y0) * WORLD_SIDE;
  return { x0: 0, y0: 0, x1: Math.round(w), y1: Math.round(h) };
}

export function makeSim(view: Rect, seed = 1): Sim {
  let s = seed >>> 0 || 1;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const rect = worldFor(view), cx = (rect.x0 + rect.x1) / 2, cy = (rect.y0 + rect.y1) / 2;
  const S: Sim = {
    t: 0, nid: 1, enc: 0, rect, view, cam: { x: 0, y: 0 }, sized: false, hero: actor(cx, cy), allies: [], mons: [], pet: null,
    projs: [], fx: [], nums: [], rings: [], marks: [], parts: [], zaps: [], queue: [],
    stick: null, manual: false, focus: 0, focusT: -9, rushUntil: 0, lockId: null, lockUntil: 0, wall: 0, lastTouch: -99, roam: { x: cx, y: cy },
    shake: 0, flash: { rgb: "255,255,255", a: 0 }, punch: 0, freeze: 0, slow: 1, slowUntil: 0, ctl: null, weapon: "sword", lowFx: false, blocks: [], stuck: 0, walk: null, bossAtk: null, bossNext: 0, bossSeq: 0, strikeId: null, mshots: [], events: [], items: [], itemNext: ITEM_FIRST, awk: 0, awkUntil: 0, awkT0: -9, awkForm: "khan", awkFin: false, mount: "", heroKey: "default", heroMove: 1, rnd,
  };
  snapCam(S);
  return S;
}

/** 화면 크기가 바뀌면 놀이 칸만 바꾼다(맵 위 자리는 그대로). 처음 잰 크기로 맵 크기를 정한다 */
export function setView(S: Sim, v: Rect) {
  S.view = v;
  if (!S.sized) {
    S.sized = true;
    const o = S.rect, r = worldFor(v), sx = (r.x1 - r.x0) / Math.max(1, o.x1 - o.x0), sy = (r.y1 - r.y0) / Math.max(1, o.y1 - o.y0);
    const map = (p: { x: number; y: number }) => { p.x = r.x0 + (p.x - o.x0) * sx; p.y = r.y0 + (p.y - o.y0) * sy; };
    map(S.hero); for (const a of S.allies) map(a); if (S.pet) map(S.pet); for (const m of S.mons) map(m); map(S.roam);
    S.rect = r;
  }
  snapCam(S);
}
/** 옛 이름 — 검사 · 다른 코드가 부르면 놀이 칸만 바꾼다 */
export const setRect = setView;

/** 카메라가 비추는 놀이 칸(맵 좌표) */
export function visible(S: Sim): Rect {
  return { x0: S.cam.x + S.view.x0, x1: S.cam.x + S.view.x1, y0: S.cam.y + S.view.y0, y1: S.cam.y + S.view.y1 };
}
function camGoal(S: Sim, lead: { x: number; y: number }) {
  const v = S.view, r = S.rect;
  // 영웅을 화면 왼쪽에 두고 오른쪽 부채꼴 무리 · 대장이 가운데~오른쪽에 넓게 펼쳐지게 — 2027-01-02 라이브 피드백
  // "기사가 왼쪽 가장자리에 고정돼 보인다 · 화면 중앙 60%가 빈 풀밭": 36% → 30%(안쪽으로 당김)로 조금 더 당기고,
  // 끌 때(manual)만 50%로 홱 바뀌던 것을 없앴다 — 드래그 시작 순간 카메라 기준점이 점프해 손가락 움직임과 반대로
  // 화면이 따라와 "끌어도 안 움직인다"처럼 보였다. 이제 기준점은 항상 고정이라 영웅의 실제 이동만 그대로 보인다
  const anchorX = v.x0 + (v.x1 - v.x0) * 0.3;
  const gx = S.hero.x + lead.x - anchorX, gy = S.hero.y + lead.y - (v.y0 + (v.y1 - v.y0) * (S.camHigh ? 0.26 : 0.55));
  // 맵 밖을 비추지 않게(맵이 놀이 칸보다 좁으면 가운데)
  const minX = r.x0 - v.x0, maxX = r.x1 - v.x1, minY = r.y0 - v.y0, maxY = r.y1 - v.y1;
  return { x: minX > maxX ? (minX + maxX) / 2 : clamp(gx, minX, maxX), y: minY > maxY ? (minY + maxY) / 2 : clamp(gy, minY, maxY) };
}
function snapCam(S: Sim) { S.cam = camGoal(S, { x: 0, y: 0 }); }

const alive = (S: Sim) => S.mons.filter((m) => m.dead === null);
/** 대장 몸 반지름(2026-12-18, 사용자: "몬스터/보스간 공격 범위 판정 어색한거") — rad 는 그림 칸 폭 × 0.36 이라 큰 대장(82)은 보이는 몸보다 넓다.
 *  주인공이 대장 곁에 서는 거리 · 칼이 닿는 거리 · 밀어내기 · 내려찍기 착지를 모두 이 몸에서 잰다. 예전 고정 78 · 88 은 큰 대장 몸 한가운데여서 주인공이 대장 몸에 묻혀 싸웠다 */
export const bossBody = (m: Mon) => (m.rad ?? 60) * 0.8;
/** 대장 옆구리 자리 — 영웅이 왼쪽에 서서 오른쪽 대장을 마주 보는 자리를 우선, 막혔으면 반대쪽 */
function flankSpot(S: Sim, m: Mon, gap: number): { x: number; y: number } | null {
  const H = S.hero, y = m.y + clamp(H.y - m.y, -10, 10);
  for (const s of [-1, 1]) { const x = m.x + s * (bossBody(m) + gap); if (x > S.rect.x0 + 12 && x < S.rect.x1 - 12 && heroFree(S, x, y)) return { x, y }; }
  return null;
}
/** 대장 몸에서 — 주인공이 서는 틈 · 칼이 닿는 틈 · 대장을 밀어내는 틈(밀어내기 < 서기 < 닿기 여야 서로 밀지 않고 친다) */
export const BOSS_STOP_GAP = 36, BOSS_SWING_GAP = 54, BOSS_PUSH_GAP = 26;

/** 주인공 자리에서 가장 가까운 트인 자리 — 둘레(가로 170 · 위 190 · 아래 130px)에 나무 · 천막 · 바위 그림과 물이 걸리지 않는 곳. 그런 곳이 없으면 걸리는 것이 가장 적은 곳 */
function openGround(S: Sim, W: Walk): { x: number; y: number } {
  const r = S.rect, H = S.hero;
  const clutter = (x: number, y: number) => {
    const x0 = x - 170, x1 = x + 170, y0 = y - 190, y1 = y + 130; let n = 0;
    for (const b of S.blocks) { const w = Math.min(x1, b.box.x1) - Math.max(x0, b.box.x0), h = Math.min(y1, b.box.y1) - Math.max(y0, b.box.y0); if (w > 0 && h > 0) n += w * h; }
    for (let gy = y0; gy <= y1; gy += 32) for (let gx = x0; gx <= x1; gx += 34) if (!clear(W, gx, gy, gx, gy, true)) n += 32 * 34;
    return n;
  };
  let best = { x: H.x, y: H.y }, bs = Infinity;
  for (let y = r.y0 + 200; y <= r.y1 - 140; y += 40) for (let x = r.x0 + 180; x <= r.x1 - 180; x += 40) {
    if (!walkable(W, x, y)) continue;
    const s = clutter(x, y) + Math.hypot(x - H.x, y - H.y) * 10;
    if (s < bs) { bs = s; best = { x, y }; }
  }
  return best;
}
/** 걷기 칸을 깐다(2026-12-14) — 물 · 막힌 칸에 선 주인공 · 몬스터는 가장 가까운 걸을 칸으로 옮기고 길 거리를 잰다 */
export function setWalk(S: Sim, W: Walk | null) {
  S.walk = W;
  if (!W) return;
  // 지도를 새로 깔 때 주인공을 트인 자리에 세운다(2026-12-17) — 맵 한가운데는 거울 이음매라 설원은 나무 · 천막이, 사막은 벼랑이 무리를 통째로 가렸다
  const q0 = openGround(S, W), dx = q0.x - S.hero.x, dy = q0.y - S.hero.y;
  if (dx || dy) { S.hero.warp = undefined; for (const p of [S.hero, ...S.mons, ...S.allies]) { p.x += dx; p.y += dy; } snapCam(S); }
  for (const p of [S.hero, ...S.mons, ...S.allies]) if (!walkable(W, p.x, p.y)) { const q = openNear(W, p.x, p.y); if (q) { p.x = q.x; p.y = q.y; } }
  flowFrom(W, S.hero.x, S.hero.y, S.t, true);
  S.roam = { x: S.hero.x, y: S.hero.y };
}
/** 몬스터가 들어올 자리 — 물이 아니고, 길로 돌아가는 거리가 곧은 거리의 1.6배(+120) 안인 곳. 아니면 보이는 칸에서 다시 고르고, 끝내 없으면 주인공 곁 */
function spawnSpot(S: Sim, x: number, y: number, r: Rect): { x: number; y: number } {
  const W = S.walk;
  if (!W) return { x, y };
  const H = S.hero, ok = (px: number, py: number) => walkable(W, px, py) && pathDist(W, px, py) <= Math.hypot(px - H.x, py - H.y) * 1.6 + 120;
  if (ok(x, y)) return { x, y };
  for (let k = 0; k < 24; k += 1) {
    const edge = k < 16, side = Math.floor(S.rnd() * 4), u = 0.1 + S.rnd() * 0.8, w = r.x1 - r.x0, h = r.y1 - r.y0;
    const px = edge ? (side === 1 ? r.x1 - 6 : side === 3 ? r.x0 + 6 : r.x0 + w * u) : r.x0 + w * (0.1 + S.rnd() * 0.8);
    const py = edge ? (side === 0 ? r.y0 + 6 : side === 2 ? r.y1 - 4 : r.y0 + h * u) : r.y0 + h * (0.1 + S.rnd() * 0.8);
    if (ok(px, py)) return { x: px, y: py };
  }
  const a = S.rnd() * Math.PI * 2;
  return openNear(W, H.x + Math.cos(a) * 90, H.y + Math.sin(a) * 60, 20) ?? { x: H.x, y: H.y };
}

/** 새 만남 — 보스는 오른쪽 앞자리에 단독 등장, 일반 무리는 오른쪽 부채꼴 가장자리에서 1마리씩 채운다 */
export function spawnEncounter(S: Sim, keys: string[], n: number, boss: boolean) {
  S.enc += 1;
  S.lead = keys[0];
  // 보스전은 일반 졸개를 즉시 비워 보스만 단독으로 구분되게 한다
  if (boss) S.mons = [];
  else if (alive(S).some((m) => m.boss)) S.mons = S.mons.filter((m) => m.dead !== null);
  S.bossAtk = null; S.bossSeq = 0; S.mshots = [];
  // 첫 예고는 내려와 자리 잡은 뒤(등장 0.6초 + 1초)
  if (boss) S.bossNext = S.t + BOSS_FIRST;
  for (const m of alive(S)) m.enc = S.enc;
  const W = S.rect, v = visible(S);
  const r = { x0: Math.max(W.x0, v.x0), x1: Math.min(W.x1, v.x1), y0: Math.max(W.y0, v.y0), y1: Math.min(W.y1, v.y1) };
  const w = r.x1 - r.x0, h = r.y1 - r.y0;
  if (boss) {
    // 대장은 영웅 오른쪽에 크고 뚜렷하게 단독 등장(오른쪽 아이콘 줄에 가리지 않게 맵 오른쪽 끝에서 여유를 둔다)
    if (S.walk) flowFrom(S.walk, S.hero.x, S.hero.y, S.t, true);
    const rightSafe = Math.min(r.x1 - 110, W.x1 - 170);
    const preferX = clamp(S.hero.x + 145, r.x0 + w * 0.42, Math.max(r.x0 + w * 0.42, rightSafe));
    const preferY = clamp(S.hero.y, r.y0 + h * 0.38, r.y1 - 44);
    const at = spawnSpot(S, preferX, preferY, r), x = at.x;
    S.mons.push({ id: S.nid++, key: keys[0], x, y: at.y, sp: 38, ph: 0, dir: "left", boss: true, dead: null, hitT: -9, enc: S.enc, born: S.t });
    S.marks.push({ x: Math.min(r.x1 + 8, x + 28), y: at.y - 24, side: 1, t0: S.t });
    lightning(S, [{ x, y: at.y - 120 }, { x, y: at.y }], "255,120,120");
    juice(S, { shake: 12, flash: ["255,90,90", 0.35], freeze: 0.18 });
    return;
  }
  if (S.walk) flowFrom(S.walk, S.hero.x, S.hero.y, S.t, true);
  const active = alive(S).filter((m) => !m.dying);
  // 최대 n마리(게임에서는 5마리)까지 유지하며 하나 잡을 때마다 하나씩 오른쪽 가장자리에서 채운다
  const needed = Math.max(active.length === 0 ? 1 : 0, n - active.length);
  const fanAngles = [0, -0.78, 0.78, -0.38, 0.38, -1.05, 1.05];
  for (let i = 0; i < needed; i += 1) {
    const slotIdx = (active.length + i) % fanAngles.length;
    const ang = fanAngles[slotIdx] + (S.rnd() - 0.5) * 0.14;
    const dist = 165 + (slotIdx >= 3 ? 65 : 0) + S.rnd() * 35;
    const rawX = clamp(S.hero.x + Math.cos(ang) * dist, Math.min(r.x1 - 24, S.hero.x + 95), r.x1 - 12);
    const rawY = clamp(S.hero.y + Math.sin(ang) * dist * 0.85, r.y0 + 28, r.y1 - 16);
    const at = spawnSpot(S, rawX, rawY, r);
    const x = at.x, y = at.y;
    const ranged = S.nid % 3 === 2;   // 셋 중 하나는 원거리
    S.mons.push({ id: S.nid++, key: keys[i % keys.length], x, y, sp: 66 + S.rnd() * 20, ph: S.rnd() * 4, dir: dirOf(S.hero.x - x, S.hero.y - y), boss: false, dead: null, hitT: -9, enc: S.enc, born: S.t + i * 0.03,
      ...(ranged ? { ranged: true, shotNext: S.t + 1.2 + S.rnd() * 1.2 } : {}) });
    if (i < 5) S.marks.push({ x: r.x1 + 10, y, side: 1, t0: S.t + i * 0.03 });
  }
}

/** 남은 체력 비율 — 살아 있는 마리 수를 ceil(n × 비율)로 맞춘다. 주인공에 가까운 것(맞고 있는 것)부터 쓰러진다 */
export function setHpFrac(S: Sim, frac: number) {
  const mine = S.mons.filter((m) => m.enc === S.enc);
  const total = mine.length, live = mine.filter((m) => m.dead === null);
  if (!total) return;
  const want = frac <= 0 ? 0 : Math.max(1, Math.ceil(total * Math.min(1, frac)));
  if (live.length <= want) return;
  live.sort((a, b) => Math.hypot(a.x - S.hero.x, a.y - S.hero.y) - Math.hypot(b.x - S.hero.x, b.y - S.hero.y));
  for (const m of live.slice(0, live.length - want)) kill(S, m);
}
export function killAll(S: Sim) { for (const m of alive(S)) kill(S, m); S.bossAtk = null; S.mshots = []; }
/** One logical monster defeat corresponds to one visible target defeat. */
/** 대상 처치 — 체력은 맞는 순간 0 이 되지만, 주인공 한 방이 아직 닿기 전이면 그 칸까지 서 있다가 쓰러진다(먼저 쓰러지면 허공을 벤다) */
export function killTarget(S: Sim) {
  const m = target(S); if (!m) return;
  if (m.boss) { kill(S, m); return; }
  const wait = (S.hero.impactAt ?? -9) - S.t;
  if (wait > 0 && wait < 0.8) { m.dying = true; later(S, wait + 0.02, () => { if (m.dead === null && S.mons.includes(m)) kill(S, m); }); }
  else kill(S, m);
}

function kill(S: Sim, m: Mon) {
  m.dead = S.t;
  if (!m.boss && S.items.length < ITEM_MAX && S.rnd() < ITEM_DROP) dropItem(S, m.x, m.y);
  // 쓰러짐 연기 — 나노바나나 3 띠(smoke-poof, 띠가 없으면 drawPx 가 옛 smoke 로 돌아간다, 2026-12-17 리뷰 "몬스터 피격/사망")
  addFx(S, { f: "smoke-poof", x: m.x, y: m.y - (m.boss ? 30 : 16), w: m.boss ? 150 : 72, dur: 0.42, kind: "px" });
  // 쓰러짐 알갱이는 크림색 — 금빛 네모 알갱이가 동전(ui/coinFly)과 같은 색이라 "노란 점이 금화인지 잡티인지" 헷갈렸다(2026-12-28 리소스 피드백)
  burst(S, m.x, m.y - 16, "255,244,214", m.boss ? 22 : 6, m.boss ? 260 : 150);
  if (m.boss) {
    S.bossAtk = null; m.leap = undefined;
    // 격파 시 사망 동작이 슬로모션으로 길어지지 않게 폭발만 남긴다.
    addFx(S, { f: "explosion", x: m.x, y: m.y - 40, w: 220, dur: 0.7, kind: "px" });
    sparkle(S, m.x, m.y - 40, "255,233,168", 26, 90);
    juice(S, { shake: 18, flash: ["255,240,200", 0.5], freeze: 0.045, punch: 0.08 });
    S.slow = 1; S.slowUntil = 0;
  }
}

/** 탭 — 맵 좌표 (x, y) 가까이 선 산 몬스터를 LOCK_SEC 동안 먼저 노린다(TopdownField 가 그 뒤 탭 한 방을 부른다 — 2026-12-15 되살림). 고른 몬스터 id, 없으면 null */
export function lockAt(S: Sim, x: number, y: number): number | null {
  let best: Mon | null = null, bd = Infinity;
  for (const m of S.mons) {
    if (m.dead !== null) continue;
    const r = (m.rad ?? 20) + 22, d = Math.hypot(m.x - x, (m.y - (m.boss ? 40 : 22)) - y);
    if (d < r + 20 && d < bd) { bd = d; best = m; }
  }
  if (!best) return null;
  S.lockId = best.id; S.lockUntil = S.t + LOCK_SEC;
  S.rings.push({ x: best.x, y: best.y, t0: S.t, rgb: "255,90,90", big: false });
  return best.id;
}
/** 손으로 싸운 만큼 집중을 채운다 — 다 차면 초원 질주 */
export function gainFocus(S: Sim, amt: number) {
  if (S.t < S.rushUntil || amt <= 0 || awakened(S)) return;   // 각성 중엔 집중이 차지 않는다 — 질주 · 집중 배율이 각성 배율에 겹겹이 붙지 않게
  S.focus = Math.min(1, S.focus + amt); S.focusT = S.t;
  if (S.focus >= 1) {
    S.rushUntil = S.t + RUSH_SEC;
    juice(S, { shake: 6, flash: ["255,214,90", 0.3], punch: 0.06 });
    S.rings.push({ x: S.hero.x, y: S.hero.y, t0: S.t, rgb: "255,214,90", big: true });
    S.nums.push({ x: S.hero.x, y: S.hero.y - 128, text: "초원 질주!", kind: "big", t0: S.t, mon: null, total: 0 });
  }
}
export function rushing(S: Sim): boolean { return S.t < S.rushUntil; }

/** 각성 중인가(누른 순간의 시간 정지부터 꺼질 때까지) */
export function awakened(S: Sim): boolean { return S.awkUntil > 0 && S.t < S.awkUntil; }
/** 각성 게이지를 채운다 — 각성 중엔 차지 않는다. 다 찬 순간 발밑에 금빛 고리 */
export function gainAwaken(S: Sim, amt: number) {
  if (amt <= 0 || awakened(S) || S.awk >= 1) return;
  S.awk = Math.min(1, S.awk + amt);
  if (S.awk >= 1) { S.rings.push({ x: S.hero.x, y: S.hero.y, t0: S.t, rgb: "255,214,90", big: true }); sparkle(S, S.hero.x, S.hero.y - 40, "255,214,90", 10, 50); }
}
/** 각성 단추 — 게이지가 다 찼을 때만. 시간 정지 → 폭발 · 오라 점화(탈것도 같이) */
export function awaken(S: Sim): boolean {
  if (S.awk < 1 || awakened(S)) return false;
  const H = S.hero, form: AwakenForm = S.mount === "wolf" ? "baekho" : "khan", F = awakenShowOf(form, S.heroKey);
  S.awk = 0; S.awkForm = form; S.awkT0 = S.t; S.awkUntil = S.t + AWAKEN_SEC; S.awkFin = false;
  // 시간 정지 — 세상이 멈추고(step 이 freeze 동안 시각을 넘기지 않는다) 화면이 어두워진 채 주인공 발밑에 빛 고리가 모인다
  S.freeze = Math.max(S.freeze, AWAKEN_STOP);
  S.flash = { rgb: "12,8,2", a: 0.55 };
  S.rings.push({ x: H.x, y: H.y, t0: S.t, rgb: F.rgb, big: false });
  S.events.push({ kind: "awaken", phase: "start", form });
  // 폭발 — 정지가 풀리는 첫 칸에(2026-12-31 캐릭터별 화려한 궁극 각성 연출 강화)
  later(S, 0.001, () => {
    const x = S.hero.x, y = S.hero.y;
    addFx(S, { f: "ring", x, y: y - 30, w: 320, dur: 0.55, kind: "px" });
    addFx(S, { f: "awk-burst", x, y: y - 44, w: 290, dur: 0.65, kind: "px" });
    addFx(S, { f: "smoke-poof", x, y: y - 6, w: 170, dur: 0.5, kind: "px", under: true });
    burst(S, x, y - 36, F.rgb, 36, 380); sparkle(S, x, y - 50, F.rgb, 28, 120);
    S.rings.push(
      { x, y, t0: S.t, rgb: F.rgb, big: true },
      { x, y, t0: S.t + 0.1, rgb: "255,255,255", big: true },
      { x, y, t0: S.t + 0.22, rgb: F.rgb, big: true },
    );
    // 방사형 천둥/빛줄기 6갈래
    for (let k = 0; k < 6; k += 1) {
      const ang = (k / 6) * Math.PI * 2 + 0.2;
      lightning(S, [{ x, y: y - 42 }, { x: x + Math.cos(ang) * 165, y: y - 42 + Math.sin(ang) * 115 }], F.rgb, 4);
    }
    // 둘레 무리에 강한 넉백 충격파
    for (const m of alive(S)) {
      const dx = m.x - x, dy = m.y - y, d = Math.hypot(dx, dy);
      if (d < 260) {
        m.hitT = S.t; m.hitP = 0.85;
        const push = (m.boss ? 10 : 26) * (1 - d / 320);
        const nx = m.x + (dx / (d || 1)) * push, ny = m.y + (dy / (d || 1)) * push;
        if (!S.walk || walkable(S.walk, nx, ny)) { m.x = nx; m.y = ny; }
      }
    }
    S.nums.push({ x, y: y - 128, text: F.name + "!", kind: "big", t0: S.t, mon: null, total: 0 });
    // 2027-01-01 사용자: "변신시 화면 번쩍거리는 현상" — 활성화 직후 어두워진 화면(S.flash, 518줄)이 채 가시기도 전에
    // 밝은 색으로 덮어써 어둠 → 번쩍을 만들었다. 흔들림 · 타격감은 남기고 전체화면 플래시만 뺀다
    // 2027-01-02 사용자 "흔들림/타격감/시간정지 연출은 이어서 적당한 설정으로" — shake·punch 도 한 단계 낮춘다
    juice(S, { shake: 10, punch: 0.1 });
  });
  return true;
}
/** 마무리 일격 — 뛰어올라 내려찍는다(시전 몸짓 leap). 닿는 순간 TitansGame 이 피해를 넣는다(finish 사건) */
function awakenFinish(S: Sim) {
  const H = S.hero, F = awakenShowOf(S.awkForm, S.heroKey), form = S.awkForm, m = target(S);
  H.castT = S.t; H.castKind = "leap"; H.castDur = 0.6; H.castEl = "light";
  if (m) { const dx = m.x - H.x, dy = m.y - H.y, d = Math.hypot(dx, dy) || 1; H.castDir = { x: dx / d, y: dy / d }; }
  later(S, 0.33, () => {
    const tm = target(S), x = tm ? tm.x : S.hero.x, y = tm ? tm.y - (tm.top ?? 56) * 0.45 : S.hero.y - 30;
    // 캐릭터별 궁극 마무리 연쇄 강타(2026-12-31) — 빛기둥 + 하늘에서 내리꽂히는 5갈래 낙뢰/참격 + 광역 넉백
    if (tm) addFx(S, { f: "awk-finish", x: tm.x, y: tm.y - 84, w: 240, dur: 0.55, kind: "px" });
    addFx(S, { f: F.finish, x, y, w: 260, dur: 0.5, kind: "px" });
    addFx(S, { f: "ring", x: S.hero.x, y: S.hero.y - 8, w: 360, dur: 0.55, kind: "px", under: true });
    const victims = alive(S).slice(0, 6);
    victims.forEach((o, vi) => {
      const dx = o.x - S.hero.x, dy = o.y - S.hero.y, d = Math.hypot(dx, dy);
      if (d < 300) {
        o.hitT = S.t; o.hitP = 1;
        const push = o.boss ? 12 : 34;
        const nx = o.x + (dx / (d || 1)) * push, ny = o.y + (dy / (d || 1)) * push;
        if (!S.walk || walkable(S.walk, nx, ny)) { o.x = nx; o.y = ny; }
      }
      later(S, vi * 0.045, () => {
        lightning(S, [{ x: o.x + (vi % 2 ? -24 : 24), y: o.y - 210 }, { x: o.x, y: o.y - 18 }], F.rgb, 4.5);
        burst(S, o.x, o.y - 22, F.rgb, 10, 240);
      });
    });
    burst(S, x, y, F.rgb, 30, 340); burst(S, S.hero.x, S.hero.y - 4, "255,255,255", 16, 260);
    sparkle(S, x, y - 24, F.rgb, 24, 130);
    S.rings.push({ x: S.hero.x, y: S.hero.y, t0: S.t, rgb: F.rgb, big: true }, { x, y, t0: S.t + 0.1, rgb: "255,255,255", big: true });
    // 2027-01-01 사용자: "변신시 화면 번쩍거리는 현상" — 마무리 일격도 같은 이유로 전체화면 플래시만 뺀다
    // 2027-01-02 사용자 "흔들림/타격감/시간정지 연출은 이어서 적당한 설정으로" — shake·punch 도 한 단계 낮춘다(freeze 는 이미 0.14 로 짧다)
    juice(S, { shake: 12, freeze: 0.14, punch: 0.1 });
    S.events.push({ kind: "awaken", phase: "finish", form, label: F.finishName });
  });
}
/** 각성 동안 매 칸 — 마무리 · 꺼짐 · 금빛 알갱이 */
function stepAwaken(S: Sim) {
  if (!S.awkUntil) return;
  const t = S.t, H = S.hero, F = awakenShowOf(S.awkForm, S.heroKey);
  if (!S.awkFin && t >= S.awkUntil - AWAKEN_FINISH_LEAD) { S.awkFin = true; awakenFinish(S); }
  if (t >= S.awkUntil) {
    S.awkUntil = 0;
    addFx(S, { f: "smoke-poof", x: H.x, y: H.y - 20, w: 120, dur: 0.45, kind: "px" });
    addFx(S, { f: "spark", x: H.x, y: H.y - 44, w: 90, dur: 0.35, kind: "px" });
    sparkle(S, H.x, H.y - 40, F.rgb, 12, 60);
    S.events.push({ kind: "awaken", phase: "end", form: S.awkForm });
    return;
  }
  if ((!S.lowFx || S.parts.length < 60) && S.rnd() < 0.18) sparkle(S, H.x + (S.rnd() - 0.5) * 40, H.y - 20 - S.rnd() * 40, F.rgb, 1, 20);
}

/** 맞을 몬스터 — 탭으로 고른 것 → 대장 → 이번 만남의 앞 종 → 주인공에 가장 가까운 산 것 */
export function target(S: Sim): Mon | null {
  let best: Mon | null = null, bd = Infinity;
  for (const m of S.mons) {
    if (m.dead !== null || m.dying) continue;
    // 강 건너 몬스터는 다리로 돌아가는 길 거리로 — 곧은 거리만 보면 건너편을 골라 강가에서 맴돈다
    let base = Math.hypot(m.x - S.hero.x, m.y - S.hero.y);
    if (S.walk) { const pd = pathDist(S.walk, m.x, m.y); base = isFinite(pd) ? Math.max(base, pd) : base + 3000; }
    const d = base - (m.boss ? 1e6 : 0) + (S.lead && m.key !== S.lead ? 1e4 : 0) - (m.id === S.lockId && S.t < S.lockUntil ? 1e8 : 0);
    if (d < bd) { bd = d; best = m; }
  }
  return best;
}
/** 근접 자동 공격은 살아 있는 대상과 실제 교전 거리가 되었을 때만 실행한다. */
export function canHeroAutoAttack(S: Sim): boolean {
  const m = target(S);
  if (!m) return false;
  if (S.room && handMoving(S)) return false;   // 방 전투 — 움직이는 동안은 쏘지 않는다
  if (S.weapon === "bow" || S.weapon === "staff") return true;
  // 근접은 물 건너로 치지 않는다(2026-12-14) — 부채꼴 선두 자리(약 72px)에서 자연스럽게 닿도록 여유를 둔다
  return meleeInReach(S, m);
}
/** Damage and delayed swing/knockback use the same target and reach. */
export function meleeInReach(S: Sim, m: Mon, from: { x: number; y: number } = S.hero): boolean {
  const reach = m.boss ? bossBody(m) + BOSS_SWING_GAP : meleeStopGap(m) + 10;
  return Math.hypot(m.x - from.x, m.y - from.y) <= reach && (!S.walk || clear(S.walk, from.x, from.y, m.x, m.y));
}
/** 근접 · 탱커 동료는 실제로 닿는 거리에 있을 때만 맞는다(원거리 · 힐러는 탄이 날아가 꽂히니 늘 된다) —
 *  2027-01-02 사용자: "근거리 공격 캐릭터들이 멀리서도 원거리처럼 공격되는 현상" 수정. 주인공 자신의 canHeroAutoAttack 과 같은 잣대 */
export function canAllyAutoAttack(S: Sim, id: string): boolean {
  const A = S.allies.find((a) => a.id === id);
  if (!A || !isFront(A)) return true;
  const m = target(S);
  if (!m) return false;
  return meleeInReach(S, m, A);
}
/** 근접(검 · 창) 공격 스킬이 닿는 거리(px, 대상 몸 밖에서 잰다) — 이 안이면 달려들어 쓰고(skillFx meleeClose), 밖이면 쓰지 않고 다가간다.
 *  2026-12-31 사용자: "근거리인데 원거리처럼 공격 스킬 써지는거 수정" — 전엔 스킬 시전이 거리를 보지 않아 검 · 창이 걸어가는 중에도 멀리서 터뜨렸다 */
export const MELEE_SKILL_RANGE = 150;
/** 자동 돌진은 드래그를 빼앗지 않는다. 겨눈 돌진은 실제로 지나가는 대상만 허용. */
export function canHeroSkill(S: Sim, dash?: { x: number; y: number } | null): boolean {
  if (S.weapon === "bow" || S.weapon === "staff") return true;
  const m = target(S);
  if (!m || (S.walk && !clear(S.walk, S.hero.x, S.hero.y, m.x, m.y))) return false;
  if (dash) return inLaneMons(S, dash, MELEE_SKILL_RANGE + 30, 30).includes(m);
  if (handMoving(S)) return false;
  return Math.hypot(m.x - S.hero.x, m.y - S.hero.y) <= MELEE_SKILL_RANGE + (m.boss ? bossBody(m) : Math.min(30, m.rad ?? 20));
}
/** 근접이 스킬을 쓰려 설 자리까지의 거리 — 자동 이동의 멈춤 거리와 같다 */
export function meleeStopGap(m: Mon): number {
  return m.boss ? bossBody(m) + BOSS_STOP_GAP : Math.max(66, 46 + Math.min(30, m.rad ?? 20));
}
/** 주인공에 가까운 산 것 n 마리 */
export function nearest(S: Sim, n: number): Mon[] {
  return alive(S).sort((a, b) => Math.hypot(a.x - S.hero.x, a.y - S.hero.y) - Math.hypot(b.x - S.hero.x, b.y - S.hero.y)).slice(0, n);
}
/** 가장 빽빽한 무리 가운데 — 자동 이동 · 스킬 명중 자리(스킬 맞을 때마다 부른다, 2027-01-02 프레임드랍 조사: 몬스터 n마리 x n마리 전부 맞대 보던 것을
 *  70px 칸으로 미리 나눠(grid bucket) 이웃 칸만 보게 — 몬스터가 몰리는 판(대장 + 부하, 황금 러쉬)에서 이게 프레임을 한꺼번에 여러 틱씩 막던 스파이크 원인이었다 */
export function cluster(S: Sim): { x: number; y: number; n: number } | null {
  const live = alive(S);
  if (!live.length) return null;
  const cell = 70, bucketKey = (x: number, y: number) => `${Math.floor(x / cell)},${Math.floor(y / cell)}`;
  const buckets = new Map<string, Mon[]>();
  for (const m of live) { const k = bucketKey(m.x, m.y), b = buckets.get(k); if (b) b.push(m); else buckets.set(k, [m]); }
  let best: Mon[] | null = null;
  for (const m of live) {
    const cx = Math.floor(m.x / cell), cy = Math.floor(m.y / cell), nb: Mon[] = [];
    for (let dx = -1; dx <= 1; dx += 1) for (let dy = -1; dy <= 1; dy += 1) {
      const b = buckets.get(`${cx + dx},${cy + dy}`);
      if (b) for (const o of b) if (Math.hypot(o.x - m.x, o.y - m.y) < cell) nb.push(o);
    }
    if (!best || nb.length > best.length) best = nb;
  }
  if (!best) return null;
  return { x: best.reduce((s, o) => s + o.x, 0) / best.length, y: best.reduce((s, o) => s + o.y, 0) / best.length, n: best.length };
}

/* ── 연출 도구 (준카소 game_engine 의 juice 와 같은 갈래 · 같은 감쇠) ── */
/** 큰 이펙트(폭이 이 값 이상 — 베기 섬광 120 · 폭발 · 연기)는 한 번에 이만큼만 — 넘치면 가장 먼저 뜬 것을 지운다 */
export const FX_BIG_W = 120, FX_BIG_MAX = 3;
/** 폭발 띠 크기 · 길이 배율 — 2026-12-23 준카소 리소스 피드백(폭발 ~40% 축소 · 짧게, 뒤 보스/영웅 윤곽 가시성 확보) */
export const FX_EXPLOSION_W = 0.48, FX_EXPLOSION_DUR = 0.65;
/** 치명 · 3타 흰 빛(impact-crit 84~96px) — 12-28 다시 잰 화면에서 영웅 · 몬스터를 덮던 "흰 구름"은 폭발이 아니라 이것이었다. 폭 ×0.6 · 길이 ×0.7 */
export const FX_CRIT_W = 0.6, FX_CRIT_DUR = 0.7;
export function addFx(S: Sim, f: Omit<Fx, "t0"> & { t0?: number }) {
  const cap = S.lowFx ? 10 : 40;
  if (S.fx.length >= cap) S.fx.splice(0, S.fx.length - cap + 1);
  if (f.f === "explosion") f = { ...f, w: f.w * FX_EXPLOSION_W, dur: f.dur * FX_EXPLOSION_DUR };
  else if (f.f === "impact-crit") f = { ...f, w: f.w * FX_CRIT_W, dur: f.dur * FX_CRIT_DUR };
  if (f.w >= FX_BIG_W) {
    const big = S.fx.filter((o) => o.w >= FX_BIG_W && S.t < o.t0 + o.dur);
    if (big.length >= FX_BIG_MAX) S.fx.splice(S.fx.indexOf(big[0]), 1);
  }
  S.fx.push({ t0: S.t, ...f });
}
export function burst(S: Sim, x: number, y: number, rgb: string, n: number, speed = 180) {
  const k = S.lowFx ? Math.ceil(n / 3) : n;
  for (let i = 0; i < k; i += 1) { const a = S.rnd() * Math.PI * 2, s = speed * (0.35 + S.rnd() * 0.8); S.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, t0: S.t, life: 0.35 + S.rnd() * 0.4, rgb, size: 3, g: 380, twinkle: false }); }
  if (S.parts.length > 160) S.parts.splice(0, S.parts.length - 160);
}
export function sparkle(S: Sim, x: number, y: number, rgb: string, n: number, spread = 60) {
  const k = S.lowFx ? Math.ceil(n / 3) : n;
  for (let i = 0; i < k; i += 1) { const a = S.rnd() * Math.PI * 2, s = spread * (0.3 + S.rnd()); S.parts.push({ x: x + Math.cos(a) * 6, y: y + Math.sin(a) * 6, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, t0: S.t, life: 0.5 + S.rnd() * 0.6, rgb, size: 3, g: -20, twinkle: true }); }
  if (S.parts.length > 160) S.parts.splice(0, S.parts.length - 160);
}
/** 갈라진 빛줄기 — 점 사이를 지그재그로 */
export function lightning(S: Sim, pts: { x: number; y: number }[], rgb = "255,255,255", w = 3) {
  const out: { x: number; y: number }[] = [];
  for (let i = 0; i < pts.length - 1; i += 1) {
    const a = pts[i], b = pts[i + 1], d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(2, Math.round(d / 18));
    for (let k = 0; k < n; k += 1) { const u = k / n, j = k === 0 ? 0 : (S.rnd() - 0.5) * 18; out.push({ x: a.x + (b.x - a.x) * u + j, y: a.y + (b.y - a.y) * u + j * 0.6 }); }
  }
  out.push(pts[pts.length - 1]);
  S.zaps.push({ pts: out, t0: S.t, rgb, w });
}
export type Juice = { shake?: number; flash?: [string, number]; punch?: number; freeze?: number };
/** 흔들림 · 번쩍임 · 배율 튀김 · 히트스톱 — 저사양이면 흔들림 · 번쩍임을 반으로 */
export function juice(S: Sim, j: Juice) {
  const k = S.lowFx ? 0.5 : 1;
  if (j.shake) S.shake = Math.min(14, S.shake + j.shake * k * 0.5);   // 2027-01-02 사용자 "화면 흔들리는 것도 절반으로" — 기여·상한 모두 반으로
  if (j.flash) { S.flash.rgb = j.flash[0]; S.flash.a = Math.max(S.flash.a, j.flash[1] * k); }
  if (j.punch) S.punch = Math.max(S.punch, j.punch);
  if (j.freeze) S.freeze = Math.max(S.freeze, j.freeze);
}
/** 늦춰 부르기 — 순서표의 at(초) */
export function later(S: Sim, sec: number, run: () => void) { if (sec <= 0) run(); else S.queue.push({ at: S.t + sec, run }); }
const ARROW_MIN_FLIGHT = 0.16;
export function shoot(S: Sim, from: { x: number; y: number }, to: Mon | { x: number; y: number }, img: string, w: number, sp: number, hit?: Proj["hit"]) {
  if (S.projs.length >= (S.lowFx ? 6 : 24)) return;
  const tm = "id" in to ? to : null;
  const ty = to.y - (tm ? 22 : 0);
  if (img === "arrow") sp = Math.min(sp, Math.hypot(to.x - from.x, ty - from.y) / ARROW_MIN_FLIGHT);
  S.projs.push({ x: from.x, y: from.y, tx: to.x, ty, sp: Math.max(1, sp), img, w, target: tm ? tm.id : null, hit, t0: S.t });
}

/** 평타 한 번의 길이 · 치는 칸(초) — 들기(0 ~ ATK_IMPACT) → 치기(번쩍 · 베기 띠 · 화살이 손을 떠남) → 거두기.
 *  손맛(2026-12-14, 사용자: "공격 타이밍 · 대시 · 스킬 타이밍 손맛"): 예전엔 0.2초 동작이 시작하는 순간에 베기 띠와 숫자가 나와
 *  칼을 들기도 전에 맞았다. 이제 그림 · 숫자 · 히트스톱이 치는 칸에 함께 온다. 피해 · 체력 계산은 그대로 바로 한다 */
export const ATK_DUR = 0.11, ATK_IMPACT = 0.04;   // 2026-12-31 클릭마다 즉각 휘두르도록 더욱 민첩한 공속 · 타격감
/** 주인공 평타(자동 공격 · 무기 기술) — 무기마다: 검 = 휜 베기 · 창 = 찌르기 · 활 = 화살 · 지팡이 = 마력 구슬.
 *  돌려주는 값 = 맞는 그림이 나올 때까지(ms) — 근접은 치는 칸, 활 · 지팡이는 손을 떠난 탄이 꽂히는 때 */
/** 기본 공격 3연계 배율 — 1타 · 2타 · 3타(한 바퀴 평균 1.000 유지). 3타는 크게 · 강하게 밀치고 · 묵직하게 멈춘다 */
export const COMBO_MUL = [0.88, 0.96, 1.16] as const;
/** 이만큼(초) 공격이 없으면 연계가 1타로(가장 느린 자동 공격 1.08초도 이어지게) — 공격 간격이 이보다 길면 그 간격의 1.5배 */
export const COMBO_RESET = 1.2;
/** 3타 강한 밀치기(px, 대장은 ⅓) · 일반 타격 미세 넉백 */
const COMBO_PUSH = 28;
const LIGHT_PUSH = 7;
/** 주인공 한 방. chain = 검 기술의 두 번째 칼(연계 칸을 넘기지 않는다), immediate = 직접 공격 버튼 즉각 연계 실행 */
export function heroAttack(S: Sim, chain = false, maxDur = ATK_DUR, immediate = false): number {
  const H = S.hero, m = target(S);
  // 휘두름 길이는 공격 간격 안으로(2026-12-21 기본 공속 3배: 간격 0.16초 < ATK_DUR — 줄이지 않으면 기다림이 0.2초까지 밀려 숫자가 칼보다 늦었다)
  const dur = Math.max(0.085, Math.min(ATK_DUR, maxDur));
  // 직접 공격(immediate)은 앞 휘두름을 기다리지 않고 누른 즉시 다음 연계 타격으로 전환한다(2026-12-31)
  const prevEnd = H.atkT + (H.atkDur ?? ATK_DUR);
  const wait = immediate ? 0 : Math.max(0, Math.min(0.2, prevEnd - S.t));
  H.atkT = S.t + wait; H.atkDur = wait > 0 ? dur * 0.8 : dur;
  if (!chain) {
    const gap = S.t - (H.comboT ?? -99), win = Math.max(immediate ? 1.6 : COMBO_RESET, (H.comboGap ?? 0) * 1.5);
    H.comboN = gap > win ? 1 : ((H.comboN ?? 0) % 3) + 1;
    if (gap < 5) H.comboGap = gap;
    H.comboT = S.t;
  }
  const step = H.comboN ?? 1, heavy = step === 3 && !chain;
  const w = S.weapon, ranged = w === "bow" || w === "staff";
  // 대상이 잠시 없더라도(처치 직후 리스폰 틈) 직접 공격 버튼을 누르면 보는 방향으로 연계 베기 동작이 즉시 나간다
  if (!m) {
    H.atkDir = H.dir;
    if (immediate) {
      const ang = H.dir === "left" ? Math.PI : H.dir === "up" ? -Math.PI / 2 : H.dir === "down" ? Math.PI / 2 : 0;
      const sx = H.x, sy = H.y - (w === "staff" ? 40 : 30);
      const big = heavy ? 1.5 : step === 2 ? 1.12 : 1, rev = step === 2;
      if (w === "bow") {
        shoot(S, { x: sx, y: sy }, { x: sx + Math.cos(ang) * 190, y: sy + Math.sin(ang) * 190 }, "arrow", heavy ? 48 : 39, 640);
        for (let k = 0; k < step - 1; k += 1) {
          const sp = (k ? -1 : 1) * 0.22;
          shoot(S, { x: sx, y: sy }, { x: sx + Math.cos(ang + sp) * 190, y: sy + Math.sin(ang + sp) * 190 }, "arrow", 34, 640);
        }
      } else if (w === "staff") {
        shoot(S, { x: sx, y: sy }, { x: sx + Math.cos(ang) * 175, y: sy + Math.sin(ang) * 175 + 22 }, "orb", heavy ? 54 : step === 2 ? 42 : 36, heavy ? 360 : 420);
      } else {
        addFx(S, { f: w === "spear" ? "cut-blade" : "curve-blade", x: sx + Math.cos(ang) * 34, y: sy + Math.sin(ang) * 34, w: (w === "spear" ? 84 : 92) * big, dur: heavy ? 0.26 : 0.2, kind: "px", rot: ang + (w === "spear" ? Math.PI / 4 : rev ? Math.PI : 0), flip: rev && w !== "spear" });
      }
      if (!chain) comboText(S, step);
      juice(S, { shake: heavy ? 4.5 : 1.6, punch: heavy ? 0.035 : 0.01 });
    }
    return 0;
  }
  H.atkDir = dirOf(m.x - H.x, m.y - H.y);
  // 직접 공격 버튼 연타 시 살짝 앞으로 치고 나가며 타격감 강화(근접일 때)
  if (S.room && handMoving(S)) return 0;
  if (immediate && !ranged && !handMoving(S) && meleeInReach(S, m)) {
    const dx = m.x - H.x, dy = m.y - H.y, dist = Math.hypot(dx, dy);
    const minGap = m.boss ? bossBody(m) + BOSS_STOP_GAP : 46;
    if (dist > minGap && dist < 165) {
      const stepDist = Math.min(20, dist - minGap);
      const nx = H.x + (dx / dist) * stepDist, ny = H.y + (dy / dist) * stepDist;
      if (!S.walk || walkable(S.walk, nx, ny)) { H.x = nx; H.y = ny; }
    }
  }
  // A manual swing outside reach is a miss, not a remote hit or knockback.
  if (!ranged && !meleeInReach(S, m)) return 0;
  const enc = S.enc, id = m.id;
  const hy = H.y - (w === "staff" ? 40 : 30), d = Math.hypot(m.x - H.x, m.y - 22 - hy);
  const impact = immediate ? 0.02 : wait + ATK_IMPACT * (H.atkDur / ATK_DUR);
  const land = w === "bow" ? Math.max(ARROW_MIN_FLIGHT, d / 640) : ranged ? d / (heavy ? 360 : 420) : 0;
  const ms = Math.round((impact + land) * 1000);
  H.impactAt = S.t + ms / 1000;
  if (!chain && (step >= 2 || immediate)) comboText(S, step);
  later(S, impact, () => {
    if (S.enc !== enc) return;
    const mm = S.mons.find((o) => o.id === id && o.dead === null); if (!mm) return;
    if (!ranged && !meleeInReach(S, mm)) return;
    const sx = S.hero.x, sy = S.hero.y - (w === "staff" ? 40 : 30), ang = Math.atan2(mm.y - 22 - sy, mm.x - sx);
    if (w === "bow") {
      shoot(S, { x: sx, y: sy }, mm, "arrow", heavy ? 48 : 39, 640, { f: "cut-leaf", w: heavy ? 80 : 54, dur: 0.22, kind: "px" });
      // 2타 = 두 발(살짝 벌려) · 3타 = 세 발 부채꼴 — 옆 화살은 그림만. 전엔 곁의 다른 몬스터를 노려 쐈는데, 그 몬스터가
      // 영 딴 쪽에 있으면 한 번의 시위 당기기 동작에서 화살이 사방으로(2027-01-02 사용자: "애니메이션에 맞지 않게 너무 많은 방향으로") —
      // 이제 늘 겨눈 쪽(ang) 좌우로 좁게만 벌린다(대상이 없을 때의 즉각 연계와 같은 폭)
      for (let k = 0; k < step - 1; k += 1) {
        const spread = (k ? -1 : 1) * 0.22;
        shoot(S, { x: sx, y: sy }, { x: sx + Math.cos(ang + spread) * d, y: sy + Math.sin(ang + spread) * d }, "arrow", 34, 640, { f: "cut-leaf", w: 44, dur: 0.2, kind: "px" });
      }
    } else if (w === "staff") {
      shoot(S, { x: sx, y: sy }, mm, "orb", heavy ? 54 : step === 2 ? 42 : 36, heavy ? 360 : 420, { f: "ring", w: heavy ? 110 : 58, dur: heavy ? 0.36 : 0.26, kind: "px" });
    } else {
      // 베기 띠는 칼 끝에(2026-12-15 리포트 3번) — 주인공 앞 한 뼘까지만. 1타 = 휘두르기 · 2타 = 거꾸로 올려 베기 · 3타 = 크게 내려 베기(창은 길게 찌르기)
      const reach = Math.min(Math.hypot(mm.x - sx, mm.y - 22 - sy) * (w === "spear" ? 0.75 : 0.55), (w === "spear" ? 52 : 38) * (heavy ? 1.32 : 1)), ca = Math.cos(ang), sa = Math.sin(ang);
      const big = heavy ? 1.55 : step === 2 ? 1.12 : 1, rev = step === 2;
      addFx(S, { f: w === "spear" ? "cut-blade" : "curve-blade", x: sx + ca * reach, y: sy + sa * reach, w: (w === "spear" ? 84 : 92) * big, dur: heavy ? 0.28 : 0.22, kind: "px", rot: ang + (w === "spear" ? Math.PI / 4 : rev ? Math.PI : 0), flip: rev && w !== "spear" });
      // 매 타격 미세 넉백 + 반동(2026-12-31 타격감 강화)
      if (!heavy) {
        const ux = mm.x - S.hero.x, uy = mm.y - S.hero.y, ud = Math.hypot(ux, uy) || 1, lp = LIGHT_PUSH * (mm.boss ? 0.3 : 1);
        if (!S.walk || walkable(S.walk, mm.x + (ux / ud) * lp, mm.y + (uy / ud) * lp)) { mm.x += (ux / ud) * lp; mm.y += (uy / ud) * lp; }
        mm.hitT = S.t; mm.hitP = Math.max(mm.hitP ?? 0, step === 2 ? 0.65 : 0.5);
      }
      juice(S, { shake: heavy ? 6.5 : step === 2 ? 3.2 : 2.4, punch: heavy ? 0.055 : 0.016, freeze: heavy ? 0.075 : 0.014 });
    }
    // 각성 평타 = 쓸어 치기 — 대상 둘레 무리도 같이 맞는 그림(피해는 TitansGame 이 논리 대상 하나에만 넣는다)
    if (awakened(S)) {
      const F = awakenShowOf(S.awkForm, S.heroKey);
      later(S, land, () => {
        const c = S.mons.find((o) => o.id === id && o.dead === null); if (!c || S.enc !== enc || (!ranged && !meleeInReach(S, c))) return;
        addFx(S, { f: F.sweep, x: c.x, y: c.y - 14, w: 170, dur: 0.3, kind: "px", under: true, rot: S.rnd() * Math.PI });
        let n = 0;
        for (const o of S.mons) {
          if (o === c || o.dead !== null || Math.hypot(o.x - c.x, o.y - c.y) > AWAKEN_SWEEP || n >= (S.lowFx ? 2 : 5)) continue;
          n += 1; o.hitT = S.t; o.hitP = 0.45;
          if (!S.lowFx || S.fx.length < 8) addFx(S, { f: "spark", x: o.x, y: o.y - (o.top ?? 56) * 0.45, w: 44, dur: 0.24, kind: "px" });
        }
      });
    }
    if (heavy) {
      // 3타 — 짧은 멈춤 · 밀치기 · 맞은 빛을 크게(근접은 칼이 닿을 때, 활 · 지팡이는 탄이 닿을 때)
      later(S, land, () => {
        const t2 = S.mons.find((o) => o.id === id && o.dead === null); if (!t2 || S.enc !== enc || (!ranged && !meleeInReach(S, t2))) return;
        const ux = t2.x - S.hero.x, uy = t2.y - S.hero.y, ud = Math.hypot(ux, uy) || 1, push = COMBO_PUSH * (t2.boss ? 0.35 : 1);
        if (!S.walk || walkable(S.walk, t2.x + (ux / ud) * push, t2.y + (uy / ud) * push)) { t2.x += (ux / ud) * push; t2.y += (uy / ud) * push; }
        t2.hitT = S.t; t2.hitP = 1;
        addFx(S, { f: "impact-crit", x: t2.x, y: t2.y - (t2.top ?? 56) * 0.45, w: 112, dur: 0.36, kind: "glow" });
        burst(S, t2.x, t2.y - (t2.top ?? 56) * 0.45, "255,220,120", 12, 260);
        S.rings.push({ x: t2.x, y: t2.y, t0: S.t, rgb: "255,214,90", big: false });
        juice(S, { freeze: 0.08, punch: 0.055, shake: 6.5 });
      });
    }
  });
  return ms;
}
/** 이번 한 방의 연계 배율(TitansGame 이 자동 공격 피해에 곱한다) */
export function comboMul(S: Sim): number { return COMBO_MUL[Math.max(0, Math.min(2, (S.hero.comboN ?? 1) - 1))]; }
/** 연계 숫자 — 영웅 왼쪽 위에 잠깐(오른쪽 몬스터 · 머리 위 체력 막대와 겹치지 않게) */
function comboText(S: Sim, n: number) {
  S.nums = S.nums.filter((x) => x.kind !== "combo");
  S.nums.push({ x: S.hero.x - 44, y: S.hero.y - 78, text: n === 3 ? "3연격!" : `${n}연격`, kind: "combo", t0: S.t, mon: null, total: n });
}

/** 겹치지 않는 숫자 자리 — 같은 높이 근처에 최근 숫자가 있으면 위로 쌓고 살짝 어긋나게 */
function clearNumPos(S: Sim, x: number, y: number): { x: number; y: number } {
  let nx = x, ny = y;
  for (let tries = 0; tries < 5; tries += 1) {
    const clash = S.nums.some((n) => n.kind !== "combo" && S.t - n.t0 < 0.55 && Math.abs(n.x - nx) < 34 && Math.abs(n.y - ny) < 22);
    if (!clash) break;
    ny -= 24;
    nx += (tries % 2 === 0 ? 1 : -1) * 10;
  }
  return { x: nx, y: ny };
}

export type HitIn = { text: string; amount: number; crit: boolean; big: boolean; skill: boolean; el: El; label?: string; ally: boolean; skillId?: string; tag?: string;
  /** 주인공 자신의 한 방(자동 공격 · 무기 기술) — 숫자를 크게 · 집중을 채운다 */
  hero?: boolean };
/** 맞은 숫자 · 번쩍임 — 평타는 같은 몬스터에서 0.6초 안이면 숫자 하나에 더한다(게임의 합산 숫자와 같은 규칙) */
export function hit(S: Sim, h: HitIn, fmt: (v: number) => string, m = target(S)) {
  // 숫자는 맞은 몸 머리 위, 맞은 빛은 몸에(2026-12-15 리포트 4번) — 예전엔 발에서 54px(대장 86) 고정이라 큰 대장은 몸 한가운데, 무리 숫자는 무리 가운데 허공에 떴다
  const headY = (o: Mon) => o.y - (o.top ?? (o.boss ? 150 : 56)) - 4;
  const x = m ? m.x : S.hero.x, y = m ? headY(m) : S.hero.y - 90, body = m ? m.y - (m.top ?? 56) * 0.45 : y + 30;
  if (m) {
    // 피격 몸짓 세기 — 그리는 쪽이 밀림 · 멈칫 · 흰 번쩍임 크기로 쓴다. 맞는 쪽(주인공 반대)으로 파편이 튄다(2026-12-15)
    m.hitT = S.t; m.hitP = h.skill || h.big ? 1 : h.crit ? 0.75 : h.ally ? 0.3 : 0.45;
    const ax = m.x - S.hero.x, ay = m.y - S.hero.y, ad = Math.hypot(ax, ay) || 1, rgb = EL_RGB[h.el] ?? "255,236,190";
    spray(S, m.x - (ax / ad) * 8, m.y - (m.boss ? 40 : 22), ax / ad, ay / ad, rgb, h.skill || h.big ? 9 : h.crit ? 7 : 4, h.skill || h.big ? 260 : 190);
    if (!h.skill && !h.ally && (!S.lowFx || S.fx.length < 8)) addFx(S, { f: "spark", x: m.x - (ax / ad) * 10, y: m.y - (m.boss ? 44 : 24), w: h.crit ? 56 : 38, dur: 0.24, kind: "px" });
  }
  // 손으로 싸우는 중이면(스틱 · 탭 잠금) 주인공 한 방 · 스킬이 집중을 채운다. 밀림은 위 hitP 로 그림이 맡는다
  const byHand = S.manual || (S.lockId !== null && S.t < S.lockUntil);
  if (byHand && h.skill) gainFocus(S, FOCUS_SKILL);
  else if (byHand && h.hero) gainFocus(S, 1 / FOCUS_HITS);
  // 각성 게이지 — 손 · 자동 가리지 않고 주인공 한 방 · 스킬 적중으로 찬다(동료 · 펫 · 화상은 빼고)
  if (h.skill && !h.ally) gainAwaken(S, AWK_SKILL);
  else if (h.hero) gainAwaken(S, 1 / AWK_HITS);
  if (h.skill || h.big) {
    const c = h.skill ? cluster(S) ?? (m ? { x: m.x, y: m.y, n: 1 } : null) : null;
    const px = c ? c.x : x, py = c ? c.y - 12 : body;
    // 스킬 숫자는 무리 가운데에 가장 가까운 몸 위에
    const cm = c ? alive(S).sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y))[0] ?? m : m;
    // 스킬 명중 그림은 순서표(cast)가 이미 그렸다 — 여기서는 빛 번짐 한 겹 + 숫자
    addFx(S, { f: h.skill ? `burst-${h.el}` : "impact-crit", x: px, y: py, w: h.skill ? 120 : 84, dur: 0.42, kind: "glow" });
    if (h.skill) S.rings.push({ x: px, y: py + 14, t0: S.t, rgb: EL_RGB[h.el] ?? "255,230,160", big: true });
    juice(S, h.skill ? { shake: 6, punch: 0.05, freeze: 0.05 } : { shake: 4, punch: 0.04, freeze: 0.04 });
    if (!h.skill) burst(S, px, py, "255,200,90", 8, 200);
    const pos = clearNumPos(S, cm ? cm.x : x, (cm ? headY(cm) : y) - 6);
    S.nums.push({ x: pos.x, y: pos.y, text: h.text, kind: h.skill ? "big" : "c", t0: S.t, mon: cm?.id ?? null, total: h.amount, label: h.label, tag: h.tag ?? (h.crit && !h.skill ? "critical" : undefined) });
  } else {
    if (!S.lowFx || S.fx.length < 8) addFx(S, { f: `hit-${h.el === "blade" ? "blade" : h.el}`, x: x + (S.rnd() - 0.5) * 16, y: body + (S.rnd() - 0.5) * 12, w: 46, dur: 0.22, kind: "glow" });
    if (!h.ally && S.freeze <= 0) S.freeze = 0.03;   // 잡몹 타격 — 아주 짧게(준카소 0.03)
    const nk = h.ally ? "s" : h.hero ? "h" : "n", cur = S.nums.find((n) => n.mon === (m?.id ?? null) && n.kind === nk && S.t - n.t0 < 0.6);
    // 2027-01-02 라이브 피드백 "크리티컬은 색과 크기로 확실히 구분해라" — 평타(스킬·big 이 아닌 수)는 치명이어도 tag 가
    // 전혀 안 붙어 숫자가 보통 타격과 똑같았다(스킬·big 경로만 위에서 "critical" tag 를 붙였다). 같은 tag 를 그대로 쓴다
    if (cur) { cur.total += h.amount; cur.text = fmt(cur.total); cur.t0 = S.t - 0.08; if (h.crit) cur.tag = "critical"; }
    else {
      const pos = clearNumPos(S, x, y);
      S.nums.push({ x: pos.x, y: pos.y, text: h.text, kind: nk, t0: S.t, mon: m?.id ?? null, total: h.amount, label: h.label, tag: h.crit ? "critical" : undefined });
    }
  }
  const cap = S.lowFx ? 10 : 24;
  if (S.nums.length > cap) S.nums.splice(0, S.nums.length - cap);
}

/** 숫자가 떠 있는 시간(초) */
export const numLife = (n: Num) => (n.kind === "combo" ? 0.6 : n.kind === "big" ? 1.3 : n.kind === "tag" ? 1.1 : n.kind === "c" ? 0.95 : n.kind === "h" ? 0.9 : 0.75);

/** 숫자 없는 글자 그림 하나(버프 시전 BUFF! — 주인공 머리 위) */
export function heroTag(S: Sim, tag: string) {
  S.nums.push({ x: S.hero.x, y: S.hero.y - 96, text: "", kind: "tag", t0: S.t, mon: null, total: 0, tag });
}

/** 글자 한 줄(손맛 판정 "완벽 모으기!" · "막음!") — 주인공 머리 위, 숫자 글꼴로 */
export function heroText(S: Sim, text: string, kind: "tag" | "c" = "tag") {
  S.nums.push({ x: S.hero.x, y: S.hero.y - 104, text, kind, t0: S.t, mon: null, total: 0 });
}

/** 맞은 숫자(동료 몫이던 것도 주인공 위).
 *  피격(2026-12-15, 사용자: "캐릭터 피격 애니메이션 이펙트 추가") — 가장 가까운 몬스터가 덤벼 들고(그 몬스터 atkT), 주인공은 그 반대쪽으로 밀리며
 *  붉게 깜빡이고, 맞은 자리에 할퀸 자국 · 붉은 파편이 튄다. 대장에게 맞으면 더 크게(잠깐 멈춤까지) */
export function heroHurt(S: Sim, text: string, big = false) {
  const p = S.hero, stiff = awakened(S);
  // 각성 중엔 경직 무시 — 피해 숫자 · 할큄은 나오지만 밀리거나 붉게 깜빡이지 않는다(hurtT 를 찍지 않는다)
  if (!stiff) p.hurtT = S.t;
  gainAwaken(S, AWK_HURT);
  const src = S.shotSrc && S.t - S.shotSrc.t < 0.5 ? S.shotSrc : null;   // 원거리 탄에 맞았다 — 덤빈 몸이 없다
  if (src) {
    S.shotSrc = undefined;
    const sx = p.x - src.x, sy = p.y - src.y, sd = Math.hypot(sx, sy) || 1;
    p.hurtFrom = { x: sx / sd, y: sy / sd }; p.hurtBig = false;
    S.nums.push({ x: p.x, y: p.y - 80, text, kind: "hurt", t0: S.t, mon: null, total: 0 });
    if (!stiff) juice(S, { shake: 4, flash: ["255,70,70", 0.14] });
    return;
  }
  const m0 = (big ? null : strikerOf(S)) ?? target(S) ?? nearest(S, 1)[0];   // 예고 고리를 단 몬스터(pickStriker)가 친다 — 대장 한 방은 대장
  //  멀리 선 몸은 덤비지 않는다 — 대장이 쓰러진 바로 그때 맞으면 화면 끝 몬스터가 들이받는 것처럼 보였다
  const m = m0 && Math.hypot(m0.x - p.x, m0.y - p.y) - (m0.boss ? bossBody(m0) : (m0.rad ?? 20)) < 140 ? m0 : null;
  if (m) {
    m.atkT = S.t;
    const dx = p.x - m.x, dy = p.y - m.y, d = Math.hypot(dx, dy) || 1;
    p.hurtFrom = { x: dx / d, y: dy / d };
  } else p.hurtFrom = { x: 0, y: 1 };
  p.hurtBig = big || !!m?.boss;
  const hx = p.x - p.hurtFrom.x * 6, hy = p.y - 34;
  addFx(S, { f: p.hurtBig ? "explosion" : "claw", x: hx, y: hy, w: p.hurtBig ? 84 : 54, dur: p.hurtBig ? 0.4 : 0.26, kind: "px", flip: p.hurtFrom.x < 0 });
  spray(S, hx, hy, p.hurtFrom.x, p.hurtFrom.y, "255,90,80", p.hurtBig ? 10 : 6, p.hurtBig ? 230 : 170);
  S.nums.push({ x: p.x, y: p.y - 80, text, kind: "hurt", t0: S.t, mon: null, total: 0 });
  if (stiff) { juice(S, { shake: p.hurtBig ? 5 : 2 }); return; }
  juice(S, p.hurtBig ? { shake: 10, flash: ["255,60,60", 0.3], freeze: 0.05 } : { shake: 5, flash: ["255,70,70", 0.18] });
}
/** 막음(받아치기 완벽) — 덤빈 몬스터가 튕겨 나고 방패 번쩍 · 글자 */
export function heroBlock(S: Sim) {
  const p = S.hero, m = strikerOf(S) ?? target(S) ?? nearest(S, 1)[0];
  if (m) { m.atkT = S.t - 0.12; m.hitT = S.t; m.hitP = 1; }   // 덤벼 들다(반쯤 온 자리에서) 튕겨 난다
  addFx(S, { f: "shield", x: p.x, y: p.y - 34, w: 96, dur: 0.4, kind: "px" });
  addFx(S, { f: "parry-flash", x: m ? (p.x + m.x) / 2 : p.x, y: p.y - 30, w: 84, dur: 0.34, kind: "px" });   // 부딪는 번쩍임(나노바나나 3)
  S.rings.push({ x: p.x, y: p.y - 8, t0: S.t, rgb: "255,240,170", big: true });
  sparkle(S, p.x, p.y - 40, "255,240,170", 12, 80);
  heroText(S, "막음!");
  juice(S, { shake: 6, flash: ["255,250,210", 0.25], freeze: 0.08, punch: 0.05 });
  gainAwaken(S, AWK_BLOCK);
}

/** 한쪽으로 튀는 파편 — 맞은 몸에서 맞은 쪽(dx, dy 단위)으로 부채꼴 */
export function spray(S: Sim, x: number, y: number, dx: number, dy: number, rgb: string, n: number, speed = 200) {
  const k = S.lowFx ? Math.ceil(n / 3) : n, a0 = Math.atan2(dy, dx);
  for (let i = 0; i < k; i += 1) { const a = a0 + (S.rnd() - 0.5) * 1.3, s = speed * (0.4 + S.rnd() * 0.7); S.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, t0: S.t, life: 0.3 + S.rnd() * 0.3, rgb, size: S.rnd() < 0.3 ? 4 : 3, g: 520, twinkle: false }); }
  if (S.parts.length > 160) S.parts.splice(0, S.parts.length - 160);
}

/** 조준 띠(o 에서 dir 쪽 len · 반폭 half) 안의 산 몬스터 — 가까운 것부터 */
export function inLaneMons(S: Sim, dir: { x: number; y: number }, len: number, half: number): Mon[] {
  const o = { x: S.hero.x, y: S.hero.y };
  return alive(S).filter((m) => {
    const dx = m.x - o.x, dy = m.y - o.y, along = dx * dir.x + dy * dir.y;
    return along >= -8 && along <= len && Math.abs(dx * dir.y - dy * dir.x) <= half + (m.rad ?? 20) * 0.5;
  }).sort((a, b) => Math.hypot(a.x - o.x, a.y - o.y) - Math.hypot(b.x - o.x, b.y - o.y));
}
/** 주인공이 설 수 있는 자리인가 — 장애물 발도 물 칸도 아닌 곳 */
const heroFree = (S: Sim, x: number, y: number) => !blockedAt(S.blocks, x, y, 3) && (!S.walk || clear(S.walk, x, y, x, y, true));
/** 몸 날리기 — dur 초 동안 (tx, ty) 로. 돌진(0.12초 이상)은 물 · 장애물 앞에서 멈추고, 순간이동은 건너가되 설 수 있는 자리에만 내린다 */
export function warpHero(S: Sim, tx: number, ty: number, dur: number) {
  const H = S.hero, r = S.rect;
  const x = clamp(tx, r.x0 + 12, r.x1 - 12), y = clamp(ty, r.y0 + 40, r.y1 - 6), n = Math.max(1, Math.ceil(Math.hypot(x - H.x, y - H.y) / 4));
  let k = 0;
  if (dur >= 0.12) { while (k < n && heroFree(S, H.x + ((x - H.x) * (k + 1)) / n, H.y + ((y - H.y) * (k + 1)) / n)) k += 1; }
  else { k = n; while (k > 0 && !heroFree(S, H.x + ((x - H.x) * k) / n, H.y + ((y - H.y) * k) / n)) k -= 1; }
  H.warp = { fx: H.x, fy: H.y, tx: H.x + ((x - H.x) * k) / n, ty: H.y + ((y - H.y) * k) / n, t0: S.t, dur };
}
/** 구르기(2026-12-18, 사용자: "대시 조금더 조작감을 위해 추가해야할듯 (갓슬레이어 액션 RPG 로그라이크)") — 이동 도구일 뿐, 피해 배율 없음.
 *  짧게 몸을 날리고(잔상은 warp 가 남긴다) ROLL_IFRAME 동안 맞지 않는다. 스킬 emberCut 의 "dash" 조작과는 따로다 */
//  2026-12-18("기본 공격속도나 대시 … 액션 RPG 로그라이크 처럼"): 한 번 쓰면 1.2초를 기다리던 것을 두 칸으로 — 연달아 두 번 구르고, 한 칸은 0.8초에 다시 찬다
export const ROLL_DIST = 120, ROLL_DUR = 0.15, ROLL_IFRAME = 0.3, ROLL_CD = 0.8, ROLL_CHARGES = 2;
/** 자동 사냥이 내려찍기 · 불덩이 · 돌진 예고 안에 서 있으면 이 확률로 굴러 피한다(예고마다 한 번 정한다). 안 구르면 돌진만 걸어서 비킨다 */
export const AUTO_ROLL_CHANCE = 0.35;
/** 지금 구르기 칸(0 ~ ROLL_CHARGES, 소수 = 차는 중) */
export function rollStock(S: Sim): number {
  const H = S.hero;
  return H.rollStockT == null ? ROLL_CHARGES : Math.min(ROLL_CHARGES, (H.rollStock ?? ROLL_CHARGES) + (S.t - H.rollStockT) / ROLL_CD);
}
/** 구를 쪽 — 손으로 준 쪽 → 스틱 쪽 → 대장 예고 밖으로 → 보는 쪽 */
function rollDir(S: Sim, dir?: { x: number; y: number } | null): { x: number; y: number } {
  const H = S.hero, sv = stickVec(S), B = S.bossAtk;
  let d = dir && Math.hypot(dir.x, dir.y) > 0.01 ? dir : Math.hypot(sv.x, sv.y) > 0.12 ? sv : null;
  if (!d && B && !B.done) {
    if (B.kind === "charge") { const lx = B.x - B.fx, ly = B.y - B.fy, ll = Math.hypot(lx, ly) || 1, side = (H.x - B.fx) * (-ly / ll) + (H.y - B.fy) * (lx / ll); d = { x: (-ly / ll) * (side >= 0 ? 1 : -1), y: (lx / ll) * (side >= 0 ? 1 : -1) }; }
    else { const ex = H.x - B.x, ey = H.y - B.y; d = Math.hypot(ex, ey) > 4 ? { x: ex, y: ey } : { x: H.face === "left" ? 1 : -1, y: 0 }; }
  }
  if (!d) d = { x: H.face === "left" ? -1 : 1, y: 0 };
  const l = Math.hypot(d.x, d.y) || 1;
  return { x: d.x / l, y: d.y / l };
}
export function heroRoll(S: Sim, dir?: { x: number; y: number } | null): boolean {
  const H = S.hero;
  const st = rollStock(S);
  if (st < 1 || H.warp) return false;
  const d = rollDir(S, dir);
  warpHero(S, H.x + d.x * ROLL_DIST, H.y + d.y * ROLL_DIST * 0.8, ROLL_DUR);
  H.iUntil = S.t + ROLL_IFRAME; H.rollStock = st - 1; H.rollStockT = S.t; H.rollT = S.t;
  if (Math.abs(d.x) > 0.2) H.face = d.x < 0 ? "left" : "right";
  H.dir = dirOf(d.x, d.y);
  addFx(S, { f: "smoke", x: H.x, y: H.y - 6, w: 56, dur: 0.34, kind: "px", under: true });
  juice(S, { shake: 1.5 });
  return true;
}
/** 구르기 남은 대기(0 = 바로) · 무적 중인가 */
export const rollLeft = (S: Sim) => { const st = rollStock(S); return st >= 1 ? 0 : (1 - st) * ROLL_CD; };
export const invulnerable = (S: Sim) => S.t < (S.hero.iUntil ?? -9);

/** 이 몬스터의 공격이 주인공에게 닿는 거리인가 — 대장은 몸 + 70, 일반은 몸 + 64(그 밖에서 친 숫자가 뜨던 것, 2026-12-18) */
const inStrikeReach = (S: Sim, m: Mon) => Math.hypot(m.x - S.hero.x, (m.y - S.hero.y) * 1.2) <= (m.boss ? bossBody(m) + 70 : (m.rad ?? 20) + 64);
/** 덤빌 일반 몬스터를 고른다(2026-12-18, 사용자: "몬스터/보스간 공격 범위 판정 어색한거") — 닿는 거리 안에서 가장 가까운 한 마리. 없으면 null(웅크리지도 않는다).
 *  예전엔 "닿는 몬스터가 하나라도 있나"만 보고, 예고 고리 · 웅크림 · 덤벼 듦은 주인공이 겨눈 몬스터(target)에 붙어 먼 몬스터가 때리는 것처럼 보였다 */
export function pickStriker(S: Sim): Mon | null {
  const H = S.hero;
  let best: Mon | null = null, bd = Infinity;
  for (const m of alive(S)) { if (m.boss || m.ranged || !inStrikeReach(S, m)) continue; const d = Math.hypot(m.x - H.x, m.y - H.y); if (d < bd) { bd = d; best = m; } }
  S.strikeId = best ? best.id : null;
  return best;
}
/** pickStriker 로 고른 몬스터(쓰러졌으면 null) */
export function strikerOf(S: Sim): Mon | null { return S.strikeId == null ? null : S.mons.find((m) => m.id === S.strikeId && m.dead === null) ?? null; }
/** 몬스터 공격이 주인공에게 닿는가 — 대장은 아무 대장이나, 일반은 고른 그 한 마리가 아직 닿는 거리에 있을 때만 */
export function monsterInReach(S: Sim, boss: boolean): boolean {
  if (boss) return alive(S).some((m) => m.boss && inStrikeReach(S, m));
  const m = strikerOf(S);
  return !!m && inStrikeReach(S, m);
}

/* ── 대장 예고 공격 ── */
export const BOSS_TELE = 0.6, BOSS_FIRST = 1.6, BOSS_GAP: [number, number] = [1.6, 2.4];
export const SLAM_R = 64, CHARGE_HALF = 30, SHOT_R = 46, SHOT_SP = 520;
/** 자동 이동은 돌진 예고를 보고 이만큼(초) 뒤에 옆으로 비킨다(내려찍기 · 불덩이는 자동으로 피하지 않는다) */
export const AUTO_EVADE_DELAY = 0.3;
/** 대장 공격 버릇 — 이름(예고 때 머리 위 글자) · 공격 순서 · 멀 때 쓰는 원거리 · 간격 배율 · 예고 시간 배율 */
export type BossStyle = { id: string; seq: BossAtkKind[]; ranged: BossAtkKind; gap: number; tele: number; names: Partial<Record<BossAtkKind, string>> };
export const BOSS_STYLES: BossStyle[] = [
  { id: "brute", seq: ["slam", "slam", "nova", "charge"], ranged: "shot", gap: 1, tele: 1, names: { nova: "땅울림!", slam: "내려찍기" } },
  { id: "archer", seq: ["volley", "charge", "rain", "shot"], ranged: "volley", gap: 0.9, tele: 1, names: { volley: "세 갈래 불덩이!", rain: "화살비!" } },
  { id: "shaman", seq: ["rain", "nova", "shot", "slam"], ranged: "rain", gap: 1.05, tele: 1.1, names: { rain: "저주의 비!", nova: "영혼 파동!" } },
  { id: "rider", seq: ["charge", "charge", "slam", "volley"], ranged: "volley", gap: 0.85, tele: 0.9, names: { charge: "돌진!", volley: "말 위 연사!" } },
  { id: "titan", seq: ["nova", "slam", "rain", "volley", "charge"], ranged: "rain", gap: 0.95, tele: 1.05, names: { nova: "대지 진동!", rain: "낙석!", volley: "불벼락!" } },
];
/** 대장 그림 키로 버릇을 고른다 — 같은 대장은 언제나 같은 버릇 */
export function bossStyle(key: string): BossStyle { let h = 7; for (let i = 0; i < key.length; i += 1) h = (h * 31 + key.charCodeAt(i)) >>> 0; return BOSS_STYLES[h % BOSS_STYLES.length]; }
export const NOVA_R = 150, RAIN_R = 40, VOLLEY_SPREAD = 78;
/** 예고 판 안인가(맞는 자리) */
export function inBossZone(B: BossAtk, x: number, y: number): boolean {
  if (B.kind === "charge") {
    const lx = B.x - B.fx, ly = B.y - B.fy, l2 = lx * lx + ly * ly || 1, u = Math.max(0, Math.min(1, ((x - B.fx) * lx + (y - B.fy) * ly) / l2));
    return Math.hypot(x - (B.fx + lx * u), y - (B.fy + ly * u)) <= CHARGE_HALF;
  }
  const inside = (cx: number, cy: number) => ((x - cx) / B.r) ** 2 + ((y - cy) / (B.r * 0.55)) ** 2 <= 1;
  return inside(B.x, B.y) || !!B.pts?.some((p) => inside(p.x, p.y));
}
function bossStart(S: Sim, B: Mon) {
  const H = S.hero, d = Math.hypot(H.x - B.x, H.y - B.y), seq = S.bossSeq++;
  const lineOk = !S.walk || clear(S.walk, B.x, B.y, H.x, H.y, true);
  // 대장 버릇(BOSS_STYLES)의 순서대로 — 멀면 가까이 치는 것(내려찍기 · 땅울림) 대신 돌진(길이 트였을 때) · 버릇의 원거리
  const st = bossStyle(B.key);
  let kind: BossAtkKind = st.seq[seq % st.seq.length];
  if (d > 170 && (kind === "slam" || kind === "nova")) kind = lineOk && seq % 2 === 0 ? "charge" : st.ranged;
  if (kind === "charge" && !lineOk) kind = st.ranged;
  const tele = BOSS_TELE * st.tele * (kind === "nova" || kind === "rain" ? 1.35 : 1);
  const at = S.t + tele;
  const nm = st.names[kind];
  if (nm) S.nums.push({ x: B.x, y: B.y - (B.top ?? 120) - 16, text: nm, kind: "tag", t0: S.t, mon: null, total: 0 });
  if (kind === "charge") {
    const ux = (H.x - B.x) / (d || 1), uy = (H.y - B.y) / (d || 1), len = d + Math.max(70, bossBody(B) + 30);   // 주인공을 꿰뚫고 몸 하나 지나서 선다
    let ex = B.x + ux * len, ey = B.y + uy * len;
    if (S.walk) for (let k = 1; k <= 12; k += 1) { const q = len * (k / 12); if (!walkable(S.walk, B.x + ux * q, B.y + uy * q)) { ex = B.x + ux * (q - 20); ey = B.y + uy * (q - 20); break; } }
    S.bossAtk = { kind, t0: S.t, at, id: B.id, x: ex, y: ey, fx: B.x, fy: B.y, r: CHARGE_HALF };
  } else if (kind === "nova") S.bossAtk = { kind, t0: S.t, at, id: B.id, x: B.x, y: B.y, fx: B.x, fy: B.y, r: NOVA_R };
  else if (kind === "volley") {
    // 주인공 자리 + 옆으로 두 개(대장 → 주인공 줄에 수직)
    const ux = (H.x - B.x) / (d || 1), uy = (H.y - B.y) / (d || 1), px = -uy * VOLLEY_SPREAD, py = ux * VOLLEY_SPREAD;
    S.bossAtk = { kind, t0: S.t, at, id: B.id, x: H.x, y: H.y, fx: B.x, fy: B.y, r: SHOT_R, pts: [{ x: H.x + px, y: H.y + py }, { x: H.x - px, y: H.y - py }] };
  } else if (kind === "rain") {
    // 주인공 자리 + 둘레 넷(빈틈이 생기게 고리 위 무작위)
    const a0 = S.rnd() * Math.PI * 2, pts = [0, 1, 2, 3].map((i) => { const a = a0 + (i * Math.PI) / 2 + (S.rnd() - 0.5) * 0.6, r = 70 + S.rnd() * 40; return { x: H.x + Math.cos(a) * r, y: H.y + Math.sin(a) * r * 0.6 }; });
    S.bossAtk = { kind, t0: S.t, at, id: B.id, x: H.x, y: H.y, fx: B.x, fy: B.y, r: RAIN_R, pts };
  } else S.bossAtk = { kind, t0: S.t, at, id: B.id, x: H.x, y: H.y, fx: B.x, fy: B.y, r: kind === "slam" ? SLAM_R : SHOT_R };
  B.atkT = undefined;
  S.events.push({ kind: "tele", atk: kind, ms: Math.round(tele * 1000) });
}
function bossResolve(S: Sim, A: BossAtk) {
  const H = S.hero, hit = inBossZone(A, H.x, H.y);
  A.done = true;
  if (hit && invulnerable(S)) { S.events.push({ kind: "dodge", atk: A.kind }); heroText(S, "회피!"); sparkle(S, H.x, H.y - 40, "200,240,255", 10, 70); }
  else if (hit) S.events.push({ kind: "hit", atk: A.kind });
  else if ((A.kind !== "shot" && A.kind !== "volley") || Math.hypot(H.x - A.x, H.y - A.y) < A.r * 2.2) { S.events.push({ kind: "dodge", atk: A.kind }); heroText(S, "피함!"); }
}
function stepBoss(S: Sim, t: number) {
  const B = alive(S).find((m) => m.boss);
  if (!B) { S.bossAtk = null; return; }
  const A = S.bossAtk;
  if (!A) { if (t >= S.bossNext && (B.born == null || t - B.born > 0.6)) bossStart(S, B); return; }
  if (A.id !== B.id) { S.bossAtk = null; return; }
  const ranged = A.kind === "shot" || A.kind === "volley";
  if (!A.done && t >= A.at - (A.kind === "slam" ? 0.24 : 0) && !B.leap && (A.kind === "slam" || A.kind === "charge")) {
    if (A.kind === "slam") {
      // 내려찍기 — 예고 끝 0.24초 전에 뛰어올라 원 가장자리(주인공 쪽 반대)에 내려앉는다
      //  착지는 주인공 옆, 대장 몸이 주인공을 덮지 않을 만큼 떨어진 자리(큰 대장이 주인공 위에 내려앉던 것, 2026-12-18)
      const ex = B.x - A.x, ey = B.y - A.y, L0 = Math.max(A.r * 0.95, bossBody(B) + BOSS_STOP_GAP), lx = A.x + (ex >= 0 ? 1 : -1) * L0, ly = A.y + clamp(ey, -12, 12);   // 옆에 — 위 · 아래로 내려앉으면 대장 그림이 주인공을 덮는다
      const ok = !S.walk || walkable(S.walk, lx, ly);
      B.leap = { fx: B.x, fy: B.y, tx: ok ? lx : B.x, ty: ok ? ly : B.y, t0: t, dur: 0.24, h: 70 };
    } else B.leap = { fx: B.x, fy: B.y, tx: A.x, ty: A.y, t0: t, dur: 0.26, h: 0 };
  }
  if (!A.done && t >= A.at) {
    if (ranged) {
      // 불덩이 — 예고가 끝나면 대장 손에서 떠나 원 가운데로 날아간다(닿을 때 맞는다). 세 갈래는 원마다 한 발, 가장 먼 것이 닿을 때 판정
      const hand = { x: B.x, y: B.y - (B.top ?? 120) * 0.55 }, all = [{ x: A.x, y: A.y }, ...(A.pts ?? [])];
      A.done = true; A.land = t + Math.max(...all.map((p) => Math.hypot(p.x - B.x, p.y - B.y))) / SHOT_SP;
      for (const p of all) shoot(S, hand, p, "fireball", 54, SHOT_SP, { f: "explosion", w: 110, dur: 0.4, kind: "px" });
      B.atkT = t;
    } else if (A.kind === "nova" || A.kind === "rain") {
      bossResolve(S, A); B.atkT = t;
      if (A.kind === "nova") { addFx(S, { f: "explosion", x: A.x, y: A.y - 10, w: 300, dur: 0.5, kind: "px" }); S.rings.push({ x: A.x, y: A.y, t0: t, rgb: "255,120,80", big: true }); S.rings.push({ x: A.x, y: A.y, t0: t + 0.1, rgb: "255,200,120", big: true }); burst(S, A.x, A.y - 6, "200,160,110", 18, 320); juice(S, { shake: 14, punch: 0.06, freeze: 0.07 }); }
      else { for (const p of [{ x: A.x, y: A.y }, ...(A.pts ?? [])]) { addFx(S, { f: "explosion", x: p.x, y: p.y - 8, w: 90, dur: 0.36, kind: "px" }); burst(S, p.x, p.y - 4, "220,180,120", 5, 140); } juice(S, { shake: 9, punch: 0.04 }); }
    } else {
      bossResolve(S, A); B.atkT = t;
      if (A.kind === "slam") { addFx(S, { f: "explosion", x: A.x, y: A.y - 10, w: 150, dur: 0.42, kind: "px" }); S.rings.push({ x: A.x, y: A.y, t0: t, rgb: "255,120,80", big: true }); burst(S, A.x, A.y - 6, "200,160,110", 12, 220); juice(S, { shake: 12, punch: 0.05, freeze: 0.06 }); }
      else { addFx(S, { f: "dust", x: B.x, y: B.y - 2, w: 80, dur: 0.34, kind: "px", under: true }); juice(S, { shake: 7 }); }
    }
  }
  if (ranged && A.done && A.land != null && t >= A.land) { A.land = undefined; A.done = false; bossResolve(S, A); juice(S, { shake: 8 }); }
  const over = ranged ? A.done && A.land === undefined : A.done && !B.leap;
  if (over) { const g = bossStyle(B.key).gap; S.bossAtk = null; S.bossNext = t + (BOSS_GAP[0] + S.rnd() * (BOSS_GAP[1] - BOSS_GAP[0])) * g; }
}

/** 원거리 몬스터 쏘기 — 대장이 없을 때만. 한 번에 둘까지 조준한다 */
function stepMonShots(S: Sim, t: number) {
  const H = S.hero, live = alive(S);
  if (live.some((m) => m.boss)) { S.mshots = []; return; }
  const R = S.room ? ROOM_RULE[S.room] : null;
  const packs = () => new Set(S.mshots.map((A) => A.pat ?? -A.id)).size;
  for (const m of live) {
    if (!(m.ranged || (R && R.melee)) || m.dying || (m.born != null && t - m.born < 0.8)) continue;
    if (m.shotNext === undefined) m.shotNext = t + 1.2 + S.rnd() * 1.2;   // 방에선 근접도 쏜다 — 처음 쏘는 때를 따로 잡는다
    if (t < m.shotNext || (R ? packs() >= R.packs : S.mshots.length >= 2)) continue;
    m.shotNext = t + (MSHOT_GAP[0] + S.rnd() * (MSHOT_GAP[1] - MSHOT_GAP[0])) * (R ? R.gapMul * (m.ranged ? 1 : 1.3) : 1);
    if (Math.hypot(H.x - m.x, H.y - m.y) > MSHOT_RANGE || (S.walk && !clear(S.walk, m.x, m.y, H.x, H.y, true))) continue;
    const fx = m.x, fy = m.y - (m.top ?? 56) * 0.5;
    if (!R) { S.mshots.push({ id: m.id, t0: t, at: t + MSHOT_TELE, x: H.x, y: H.y, fx, fy }); continue; }
    // 방 탄막 — 겨눈 줄(쏜 쪽 → 주인공) 위 세 자리, 균열 원거리는 열십자 다섯 자리. 옆으로 비켜서야 산다
    const pat = m.id * 100000 + Math.round(t * 100), dx = H.x - m.x, dy = H.y - m.y, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l;
    const spots: [number, number][] = S.room === "rift" && m.ranged
      ? [[0, 0], [ROOM_CROSS_GAP, 0], [-ROOM_CROSS_GAP, 0], [0, ROOM_CROSS_GAP * 0.6], [0, -ROOM_CROSS_GAP * 0.6]]
      : [[0, 0], [ux * ROOM_LINE_GAP, uy * ROOM_LINE_GAP], [-ux * ROOM_LINE_GAP, -uy * ROOM_LINE_GAP]];
    for (const [ox, oy] of spots) S.mshots.push({ id: m.id, t0: t, at: t + MSHOT_TELE, x: H.x + ox, y: H.y + oy, fx, fy, pat });
  }
  S.mshots = S.mshots.filter((A) => {
    const m = S.mons.find((q) => q.id === A.id);
    if (A.land == null) {
      if (!m || m.dead !== null || m.dying) return false;   // 쏘기 전에 쓰러지면 조준도 사라진다
      if (t < A.at) return true;
      A.fx = m.x; A.fy = m.y - (m.top ?? 56) * 0.5; m.atkT = t;
      A.land = t + Math.hypot(A.x - A.fx, A.y - A.fy) / MSHOT_SP;
      shoot(S, { x: A.fx, y: A.fy }, { x: A.x, y: A.y - 8 }, "fireball", 30, MSHOT_SP, { f: "explosion", w: 56, dur: 0.3, kind: "px" });
      return true;
    }
    if (t < A.land) return true;
    if (A.quiet) return false;
    const hit = ((H.x - A.x) / MSHOT_R) ** 2 + ((H.y - A.y) / (MSHOT_R * 0.55)) ** 2 <= 1;
    const near = hit || Math.hypot(H.x - A.x, H.y - A.y) < MSHOT_R * 2.2;
    if (hit && invulnerable(S)) { heroText(S, "회피!"); S.events.push({ kind: "mshot", hit: false }); }
    else if (hit) { S.shotSrc = { x: A.fx, y: A.fy, t }; S.events.push({ kind: "mshot", hit: true }); }
    else if (near && A.pat === undefined) { heroText(S, "피함!"); S.events.push({ kind: "mshot", hit: false }); }
    // 묶음 탄막 — 맞으면 같은 묶음의 나머지는 소리 없이 떨어진다. 다 비키면 마지막 자리에서 "피함!" 한 번
    if (A.pat !== undefined) {
      const rest = S.mshots.filter((o) => o !== A && o.pat === A.pat && !o.quiet);
      if (hit) for (const o of rest) o.quiet = true;
      else if (!rest.length && near) { heroText(S, "피함!"); S.events.push({ kind: "mshot", hit: false }); }
      else if (!rest.length) S.events.push({ kind: "mshot", hit: false });
    }
    return false;
  });
}
/** 한 발 내딛기(장화 파츠) — 설 수 있는 자리일 때만 */
export function stepHero(S: Sim, dx: number, dy: number) { const H = S.hero; if (heroFree(S, H.x + dx, H.y + dy)) { H.x += dx; H.y += dy; } }

export const EL_RGB: Record<string, string> = { fire: "255,150,70", water: "120,200,255", earth: "240,190,90", wind: "120,240,200", light: "255,240,150", blade: "255,240,200", shadow: "190,140,255", ice: "170,230,255", poison: "170,240,110" };

/** 손가락 — 닿은 자리에 받침, 반지름 밖으로 끌면 받침이 따라온다(화면 좌표) */
export function stickDown(S: Sim, x: number, y: number) {
  // 2026-12-15: 누르기만 해서는 수동이 되지 않는다 — 대장을 연타하다 대장이 쓰러지면 그 탭이 빈 땅 누르기가 되어 주인공이 5초 멈췄다. DRAG_PX 넘게 끌어야 수동
  S.dragUntil = 0;
  S.stick = { p0: { x, y }, base: { x, y }, knob: { x, y }, t0: S.t, active: true, upT: 0, dragged: false };
  S.lastTouch = S.wall;
}
export function stickMove(S: Sim, x: number, y: number) {
  const st = S.stick; if (!st || !st.active) return;
  const dx = x - st.base.x, dy = y - st.base.y, d = Math.hypot(dx, dy);
  if (d > STICK_R) { st.base.x = x - (dx / d) * STICK_R; st.base.y = y - (dy / d) * STICK_R; }
  st.knob = { x, y }; S.lastTouch = S.wall;
  if (!st.dragged && Math.hypot(x - st.p0.x, y - st.p0.y) >= DRAG_PX) { st.dragged = true; S.manual = true; S.dragUntil = S.t + 0.075; }
}
export function stickUp(S: Sim, cancelled = false) {
  if (S.stick?.active) { S.stick.active = false; S.stick.upT = S.t; }
  if (cancelled || S.hero.warp) S.dragUntil = 0;
  S.lastTouch = S.wall;
}
/** 첫 이동 틱 전에 뗀 짧은 드래그도 같은 충돌 검사를 거쳐 한 걸음 이동한다. */
export function stickVec(S: Sim): { x: number; y: number } {
  const st = S.stick;
  if (!st?.dragged || (!st.active && S.t >= (S.dragUntil ?? 0))) return { x: 0, y: 0 };
  const x = st.knob.x - st.base.x, y = st.knob.y - st.base.y, d = Math.hypot(x, y);
  if (d < 2) return { x: 0, y: 0 };
  const scale = Math.max(0.4 / d, 1 / STICK_R);
  return { x: x * scale, y: y * scale };
}
/** 자동으로 돌아가기까지 남은 초(수동일 때만, 손 떼고부터) */
export function autoLeft(S: Sim): number { return S.manual && !S.challenge && !(S.stick?.active) ? Math.max(0, AUTO_RETURN_MS / 1000 - (S.wall - S.lastTouch)) : 0; }

const HERO_FOOT = 10;

/* ── 동료 ── */
/** 동료 공격 한 번의 길이 · 치는 칸(초) — 근접 숫자는 TitansGame 이 0.11초 뒤, 탄은 0.2초에 떠나 0.15~0.36초 난다 */
export const ALLY_ATK_DUR = 0.46, ALLY_ATK_IMPACT = 0.11;
const ALLY_SHOT_AT = 0.2, ALLY_SHOT_FLY = 0.24, ALLY_FOOT = 8;
/** 대열 — 주인공 기준 자리(바라보는 쪽이 +x). 몸이 주인공을 덮지 않게 좌우로 벌리고, 원거리 · 힐러는 뒤 */
const FRONT_SLOTS = [[-46, 24], [46, 26], [-58, -22], [58, -20], [-92, 4], [92, 4]] as const;
const BACK_SLOTS = [[-66, -10], [-58, 34], [-96, 14], [-34, -44], [-104, -26], [-92, 46]] as const;
const isFront = (a: Ally) => a.role === "melee" || a.role === "tank";

/** 출전 동료 — 바뀐 것만 넣고 빼서 자리가 튀지 않게. 싸우는 중 새로 들어온 동료는 화면 밖에서 달려온다 */
export function setAllies(S: Sim, list: { id: string; key: string; role: AllyRole; el: string }[]) {
  const keep = new Map(S.allies.map((a) => [a.id, a])), first = !S.allies.length;
  let f = 0, b = 0;
  S.allies = list.map((d) => {
    const front = d.role === "melee" || d.role === "tank", slot = front ? f++ : b++, old = keep.get(d.id);
    if (old) return Object.assign(old, { key: d.key, role: d.role, el: d.el, slot });
    const [ox, oy] = (front ? FRONT_SLOTS : BACK_SLOTS)[slot % 6], v = visible(S), side = ox < 0 ? -1 : 1;
    const x = first ? S.hero.x + ox : side < 0 ? v.x0 - 30 : v.x1 + 30;
    return { ...actor(x, S.hero.y + oy), id: d.id, key: d.key, role: d.role, el: d.el, slot, face: side < 0 ? "right" : "left", joinT: first ? undefined : S.t } as Ally;
  });
}

/** 근접 동료가 설 자리 — 대상 둘레를 주인공 자리를 비우고 나눠 선다 */
function flank(S: Sim, a: Ally, m: Mon): { x: number; y: number } {
  const h = Math.atan2((S.hero.y - m.y) / 0.6, S.hero.x - m.x), off = [0.95, -0.95, 1.85, -1.85, 2.7, -2.7][a.slot % 6], r = (m.rad ?? 20) + (m.boss ? 30 : 24);
  return { x: m.x + Math.cos(h + off) * r, y: m.y + Math.sin(h + off) * r * 0.6 };
}

/** 동료 한 방 — 주인공이 치는 몬스터(target)를 친다(피해 숫자가 그 몸에 뜬다). 원거리 · 힐러는 탄, 근접 · 탱커는 베기 띠 */
export function allyAttack(S: Sim, id: string) {
  const A = S.allies.find((a) => a.id === id), m = target(S);
  if (!A || !m) return;
  A.atkT = S.t; A.face = m.x < A.x ? "left" : "right";
  const img = A.role === "healer" || A.el === "water" ? "orb" : A.el === "fire" ? "fireball" : "arrow", cut = A.el === "fire" ? "fire" : A.el === "water" ? "ice" : A.el === "earth" ? "earth" : "leaf";
  if (isFront(A)) later(S, ALLY_ATK_IMPACT, () => {
    if (m.dead !== null || (S.lowFx && S.fx.length > 6)) return;
    // 아직 달려가는 중이면 허공에 베기를 남기지 않는다
    if (Math.hypot(A.x - m.x, A.y - m.y) < (m.rad ?? 20) + 60) addFx(S, { f: `cut-${cut}`, x: m.x + (A.x - m.x) * 0.3, y: m.y - (m.top ?? 56) * 0.4, w: 46, dur: 0.2, kind: "px", flip: A.face === "left" });
  });
  else later(S, ALLY_SHOT_AT, () => {
    const to = m.dead === null ? m : target(S);
    if (!to) return;
    const from = { x: A.x + (to.x < A.x ? -16 : 16), y: A.y - 32 };
    shoot(S, from, to, img, img === "arrow" ? 32 : 24, Math.max(260, Math.hypot(to.x - from.x, to.y - 22 - from.y) / ALLY_SHOT_FLY), { f: `cut-${cut}`, w: 40, dur: 0.18, kind: "px" });
  });
}

/** 동료 움찔 — 원정대 체력은 함께 깎인다. 숫자는 주인공 위 하나(heroHurt), 맞은 동료는 몸짓만 */
export function allyFlinch(S: Sim, id: string) { const A = S.allies.find((a) => a.id === id); if (A) A.hurtT = S.t; }

/** 동료 자리를 걸을 수 있는 곳으로 — 물 · 바위 안이거나 주인공과 사이가 막혔으면 주인공 쪽으로 당긴다(강 건너에 혼자 서지 않게) */
function allySpot(S: Sim, g: { x: number; y: number }): { x: number; y: number } {
  const W = S.walk, H = S.hero;
  if (!W) return g;
  for (let k = 1; k > 0.2; k -= 0.15) { const x = H.x + (g.x - H.x) * k, y = H.y + (g.y - H.y) * k; if (clear(W, H.x, H.y, x, y)) return { x, y }; }
  return { x: H.x, y: H.y };
}

/** 주인공 곁 자리(g)로 걷는다 — 동료 · 펫이 같이 쓴다. 강 · 바위에 가렸으면 몬스터와 같은 길 거리 지도로 돌아오고(다리로 건넌다),
 *  주인공이 순간이동으로 강을 건너 길이 너무 멀면 g 에 바로 놓고 null(다시 들어옴) */
function follow(S: Sim, A: Actor & { pathT?: number }, g: { x: number; y: number }, dt: number): { vx: number; wp: boolean; d: number } | null {
  const H = S.hero, r = S.rect, t = S.t;
  if (S.walk && !clear(S.walk, A.x, A.y, g.x, g.y)) A.pathT = t + 0.4;
  const onPath = !!S.walk && (A.pathT ?? -9) > t, far = onPath ? pathDist(S.walk!, A.x, A.y) : 0;
  if (far > 900) { A.x = g.x; A.y = g.y; A.pathT = -9; return null; }
  const wp = onPath ? towardHero(S.walk!, A.x, A.y) : null;
  const dx = (wp ?? g).x - A.x, dy = (wp ?? g).y - A.y, d = Math.hypot(dx, dy), left = wp ? Math.max(far, d) : d;
  // 주인공이 돌진(400) · 순간이동을 해도 뒤처지지 않게 멀수록 빨라진다. 선 동료는 자리가 조금 흔들려도 발을 떼지 않는다
  const sp = !wp && d < (A.moving ? 5 : 20) ? 0 : Math.min(460, Math.max(70, left * 3.4));
  let vx = d > 0 ? (dx / d) * sp : 0, vy = d > 0 ? (dy / d) * sp : 0;
  if (sp > 0 && sp * dt > d) { vx = dx / dt; vy = dy / dt; }
  // 몸이 겹치지 않게 — 동료 · 펫끼리 · 주인공과
  for (const o of [H, ...S.allies, ...(S.pet ? [S.pet] : [])]) {
    if (o === A) continue;
    const ex = A.x - o.x, ey = (A.y - o.y) * 1.5, e = Math.hypot(ex, ey), rr = o === H ? 38 : 34;
    if (e < rr && e > 0.01) { vx += (ex / e) * (rr - e) * 5; vy += (ey / e) * (rr - e) * 3.4; }
  }
  A.x = clamp(A.x + vx * dt, r.x0 + 8, r.x1 - 8); A.y = clamp(A.y + vy * dt, r.y0 + 30, r.y1 - 4);
  slide(S, A, vx, vy, dt, wp ? 4 : ALLY_FOOT, r.x0 + 8, r.x1 - 8, r.y0 + 30, r.y1 - 4);
  const v = Math.hypot(vx, vy);
  A.moving = v > 22;
  if (A.moving) A.ph += dt * Math.min(15, 6 + v / 26);
  return { vx, wp: !!wp, d };
}

/** 펫 뛰어듦 — 닿는 시각(TitansGame 피해 그림 fxDelayMs 240 과 같다) · 닿은 채 머무는 끝(그 뒤 걸어 돌아온다) */
export const PET_HIT = 0.24, PET_HOP = 0.42, PET_REACH = 150;
/** 펫 자리 — 주인공 뒤(바라보는 반대쪽) 아래. 동료 앞줄 첫 자리([-46, 24])와 겹치지 않게 조금 안쪽 */
const PET_SPOT = [-30, 20] as const;

/** 장착 펫 — key 가 바뀌면 주인공 곁에서 새로 나타난다(합류 고리). null = 들판에 없음 */
export function setPet(S: Sim, key: string | null) {
  if (!key) { S.pet = null; return; }
  if (S.pet) { S.pet.key = key; return; }
  const H = S.hero, hs = H.face === "left" ? -1 : 1, x = H.x + PET_SPOT[0] * hs, y = H.y + PET_SPOT[1];
  S.pet = { ...actor(x, y), key, face: hs < 0 ? "left" : "right" };
  S.rings.push({ x, y: y - 4, t0: S.t, rgb: "255,230,160", big: false });
}

/** 펫 한 번 덤빔 — 주인공이 치는 몬스터(target) 옆으로 뛰어든다. 피해 숫자는 TitansGame(applyDamage source ally) 그대로 */
export function petPounce(S: Sim) {
  const P = S.pet, m = target(S);
  if (!P || !m) return;
  const side = P.x <= m.x ? -1 : 1, rr = (m.rad ?? 20) + 8;
  P.atkT = S.t; P.face = side < 0 ? "right" : "left";
  // 멀리 있는 대상(무리가 아직 걸어오는 중)이면 PET_REACH 만큼만 그쪽으로 — 0.24초에 맵을 가로질러 날지 않게(옆 보기도 24~240px 로 묶었다)
  let tx = m.x + side * rr, ty = m.y + 2;
  const dx = tx - P.x, dy = ty - P.y, d = Math.hypot(dx, dy);
  if (d > PET_REACH) { tx = P.x + (dx / d) * PET_REACH; ty = P.y + (dy / d) * PET_REACH; }
  P.hop = { fx: P.x, fy: P.y, tx, ty };
}

function stepPet(S: Sim, dt: number) {
  const P = S.pet;
  if (!P) return;
  const H = S.hero, t = S.t, k = t - P.atkT;
  if (P.hop && k < PET_HOP) {
    // 뛰어드는 동안은 땅을 밟지 않는다(장애물 · 물 위를 넘는다) — 닿은 뒤엔 그 자리에 잠깐 머문다
    const u = Math.min(1, k / PET_HIT), e = 1 - (1 - u) * (1 - u);
    P.x = P.hop.fx + (P.hop.tx - P.hop.fx) * e; P.y = P.hop.fy + (P.hop.ty - P.hop.fy) * e; P.moving = false;
    return;
  }
  P.hop = undefined;
  const hs = H.face === "left" ? -1 : 1, g = allySpot(S, { x: H.x + PET_SPOT[0] * hs, y: H.y + PET_SPOT[1] });
  const w = follow(S, P, g, dt), m = target(S);
  const look = w && P.moving && Math.abs(w.vx) > 18 ? w.vx : m ? m.x - P.x : hs;
  if (Math.abs(look) > 4) P.face = look < 0 ? "left" : "right";
}

function stepAllies(S: Sim, dt: number) {
  const H = S.hero, t = S.t, m = target(S), hs = H.face === "left" ? -1 : 1;
  for (const A of S.allies) {
    const [ox, oy] = (isFront(A) ? FRONT_SLOTS : BACK_SLOTS)[A.slot % 6];
    // 대상이 주인공에게서 멀면(아직 걸어오는 중) 근접도 대열에 선다 — 혼자 앞서 달려가지 않게
    const fight = !!m && isFront(A) && Math.hypot(m.x - H.x, m.y - H.y) < 190 + (m.rad ?? 20);
    const g = allySpot(S, fight ? flank(S, A, m!) : { x: H.x + ox * hs, y: H.y + oy });
    const w = follow(S, A, g, dt);
    if (!w) { A.joinT = t; continue; }
    const { vx, wp, d } = w;
    const look = t - A.atkT < ALLY_ATK_DUR && m ? m.x - A.x : A.moving && Math.abs(vx) > 18 ? vx : m ? m.x - A.x : hs;
    if (Math.abs(look) > 4 || !m) A.face = look < 0 ? "left" : "right";
    if (A.joinT !== undefined && !wp && d < 24) {
      // 합류 — 달려와 자리에 서는 순간 발밑 고리와 반짝임
      A.joinT = undefined;
      S.rings.push({ x: A.x, y: A.y - 4, t0: t, rgb: EL_RGB[A.el] ?? "255,230,160", big: true });
      sparkle(S, A.x, A.y - 34, EL_RGB[A.el] ?? "255,230,160", 14, 80);
    }
  }
}

/** 장애물 발에서 밀어내고, 곧장 들이받았으면 옆으로 돌아 걷게 한다(길 찾기 없이 — 둥근 발이라 돌다 보면 빠져나간다) */
/** 물가에서 띄우는 발 반지름 — 다리(너비 24px)를 큰 몬스터도 건너게 몸집과 따로 둔다 */
const WATER_FOOT = 6;
function slide(S: Sim, p: { x: number; y: number; side?: number }, vx: number, vy: number, dt: number, rad: number, x0: number, x1: number, y0: number, y1: number) {
  if (!S.blocks.length && !S.walk) return;
  const lim = { x0, x1, y0, y1 }, nx = p.x, ny = p.y, ox = nx - vx * dt, oy = ny - vy * dt;
  // 장애물 발(타원 · 네모) 다음 물 칸(2026-12-14) — 둘 다 민다
  const nb = S.blocks.length ? pushOut(S.blocks, p, rad, lim) : null, nw = S.walk ? pushOutWater(S.walk, p, Math.min(rad, WATER_FOOT)) : null;
  const n = nb ?? nw;
  if (!n) return;
  const sp = Math.hypot(vx, vy), byHand = S.manual && p === S.hero;
  // 강둑에서는 방향을 지키되, 건물·바위 정면에 막히면 누르는 동안 가장자리를 따라 빠져나온다.
  const skirt = byHand && nb && !nw && Math.hypot(p.x - ox, p.y - oy) < sp * dt * 0.3;
  if ((!byHand || skirt) && sp > 1 && (vx * n.nx + vy * n.ny) / sp < -0.3) {
    // 정면으로 들이받으면(옆 성분이 거의 없으면) 지난번에 돌던 쪽을 그대로 — 좌우를 오가며 떨지 않게
    const tx = -n.ny, ty = n.nx, dot = vx * tx + vy * ty, sg = Math.abs(dot) > sp * 0.15 ? Math.sign(dot) : (p.side ?? 1);
    p.side = sg;
    const along = sg * sp * dt * (byHand ? 0.65 : 0.9);
    p.x = clamp(p.x + tx * along, x0, x1); p.y = clamp(p.y + ty * along, y0, y1);
    if (S.blocks.length) pushOut(S.blocks, p, rad, lim);
    if (S.walk) pushOutWater(S.walk, p, Math.min(rad, WATER_FOOT));
  }
  p.x = clamp(p.x, x0, x1); p.y = clamp(p.y, y0, y1);
  // 겹친 장애물(벼랑 · 건물 줄) 안쪽에서 밀리면 반대편 끝까지 100px 넘게 건너뛴다 — 한 걸음보다 멀리 밀렸거나 바위가 물로 밀어 넣었으면 가로만 · 세로만 · 제자리 순으로
  const W = S.walk;
  if (W && (Math.hypot(p.x - ox, p.y - oy) > Math.hypot(vx, vy) * dt * 2 + 8 || !clear(W, p.x, p.y, p.x, p.y, true))) {
    const free = (x: number, y: number) => clear(W, x, y, x, y, true) && !blockedAt(S.blocks, x, y);
    if (free(nx, oy)) { p.x = nx; p.y = oy; } else if (free(ox, ny)) { p.x = ox; p.y = ny; } else if (free(ox, oy)) { p.x = ox; p.y = oy; }
  }
}

/** 돌아다닐 다음 자리 — 장애물 발 안은 피한다 */
function roamPoint(S: Sim): { x: number; y: number } {
  const r = S.rect;
  let q = { x: (r.x0 + r.x1) / 2, y: (r.y0 + r.y1) / 2 };
  for (let k = 0; k < 10; k += 1) {
    q = { x: r.x0 + 60 + S.rnd() * (r.x1 - r.x0 - 120), y: r.y0 + 80 + S.rnd() * (r.y1 - r.y0 - 140) };
    if (S.walk ? walkable(S.walk, q.x, q.y) && isFinite(pathDist(S.walk, q.x, q.y)) : !blockedAt(S.blocks, q.x, q.y, 24)) break;
  }
  return q;
}

export const HERO_DASH_RANGE = 340;   // 검 · 창 자동 돌진 거리 — 대상 표(TopdownField)가 같이 본다
// 2027-01-02 라이브 피드백 "드래그로 끌어도 손가락을 잘 안 따라온다" — 손으로 끄는 속도(HERO_MAN_SP)가 자동 속도(155)보다
// 느려(100) 직접 조작이 자동보다 굼뜨게 느껴졌다. 자동보다 빠르게 잡아 끄는 손맛이 먼저 나게 한다
const HERO_AUTO_SP = 155, HERO_DASH_SP = 400, HERO_MAN_SP = 175, ROAM_SP = 46;

/** dt = 실제 초. 히트스톱 동안은 세상이 멈추고(연출 감쇠만 돈다), 느려짐 동안은 느리게 */
const ITEM_KINDS: [ItemKind, number][] = [["heal", 0.24], ["haste", 0.16], ["giant", 0.13], ["wolf", 0.13], ["gold", 0.12], ["shield", 0.11], ["bomb", 0.11]];
export const WOLF_MOVE = 1.35, GIANT_SCALE = 1.45;
function pickKind(S: Sim): ItemKind { let r = S.rnd(); for (const [k, w] of ITEM_KINDS) { if ((r -= w) <= 0) return k; } return "heal"; }
/** 아이템 하나를 (x, y) 가까이 걸을 수 있는 땅에 떨군다 */
export function dropItem(S: Sim, x: number, y: number, kind: ItemKind = pickKind(S)) {
  const r = S.rect; let px = x, py = y;
  for (let i = 0; i < 8; i += 1) {
    const qx = clamp(x + (S.rnd() - 0.5) * 60 * i, r.x0 + 30, r.x1 - 30), qy = clamp(y + (S.rnd() - 0.5) * 60 * i, r.y0 + 60, r.y1 - 20);
    if (heroFree(S, qx, qy)) { px = qx; py = qy; break; }
  }
  S.items.push({ id: S.nid++, kind, x: px, y: py, t0: S.t });
  sparkle(S, px, py - 14, "255,240,170", 8, 40);
}
/** 게르 휴식(2026-12-21) — 지도에 그려진 게르(bgObstacles kind g) 문 앞(발 아래쪽)에 서면 회복 사건 + 아이템 하나. 게르마다 GER_CD 초에 한 번, 쓴 게르는 그리는 쪽이 흐리게 */
function stepGers(S: Sim) {
  const H = S.hero, t = S.t;
  for (const k of S.blocks) {
    if (!k.ger || (k.gerT !== undefined && t - k.gerT < GER_CD)) continue;
    const door = k.b + (k.flipY ? -(k.d + 10) : k.d + 10), dx = H.x - k.a, dy = H.y - door;
    if (dx * dx + dy * dy > GER_REACH * GER_REACH) continue;
    k.gerT = t;
    S.events.push({ kind: "ger" });
    heroText(S, "게르 휴식 · 체력 회복");
    sparkle(S, H.x, H.y - 30, "140,255,160", 22, 90); S.rings.push({ x: H.x, y: H.y, t0: t, rgb: "140,255,160", big: true });
    juice(S, { punch: 0.06, flash: ["140,255,160", 0.16] });
    if (S.items.length < ITEM_MAX + 1) { const kinds: ItemKind[] = ["gold", "shield", "bomb", "haste", "giant", "wolf"]; dropItem(S, k.a + (S.rnd() < 0.5 ? -1 : 1) * (50 + S.rnd() * 30), door + (k.flipY ? -40 : 40), kinds[Math.floor(S.rnd() * kinds.length)]); }
    return;
  }
}
/** 대장전 아이템 — 주인공에서 110~200px, 대장 쪽은 피해 떨군다 · 밟으면 줍는다 · ITEM_LIFE 뒤 사라진다 */
function stepItems(S: Sim) {
  const t = S.t, H = S.hero, B = S.mons.find((m) => m.boss && m.dead === null);
  const mode = B ? "boss" : "field";
  if (S.itemMode !== mode) { S.itemMode = mode; S.itemNext = t + (B ? ITEM_FIRST : FIELD_ITEM_GAP[0]); }
  if (!B) {
    // 대장전 밖 들판 — 느긋하게 하나씩(대장이 나오면 대장전 간격으로 바뀐다)
    if (t >= S.itemNext) {
      if (S.items.length < ITEM_MAX) { const a = S.rnd() * Math.PI * 2, d = 120 + S.rnd() * 80; dropItem(S, H.x + Math.cos(a) * d, H.y + Math.sin(a) * d); }
      S.itemNext = t + FIELD_ITEM_GAP[0] + S.rnd() * (FIELD_ITEM_GAP[1] - FIELD_ITEM_GAP[0]);
    }
  } else if (t >= S.itemNext && S.items.length < ITEM_MAX) {
    const away = Math.atan2(H.y - B.y, H.x - B.x), a = away + (S.rnd() - 0.5) * 2.2, d = 110 + S.rnd() * 90;
    dropItem(S, H.x + Math.cos(a) * d, H.y + Math.sin(a) * d);
    S.itemNext = t + ITEM_GAP[0] + S.rnd() * (ITEM_GAP[1] - ITEM_GAP[0]);
  }
  stepGers(S);
  if (!S.items.length) return;
  S.items = S.items.filter((it) => {
    if (t - it.t0 > ITEM_LIFE) return false;
    if (Math.hypot(H.x - it.x, H.y - it.y) > ITEM_PICK) return true;
    const until = t + ITEM_BUFF_SEC;
    if (it.kind === "giant") H.giantUntil = until; else if (it.kind === "wolf") { H.wolfUntil = until; gainAwaken(S, ITEM_WOLF_AWK); } else if (it.kind === "haste") H.hasteUntil = until;
    S.events.push({ kind: "pickup", item: it.kind });
    heroText(S, ITEM_LABEL[it.kind]);
    const rgb = ITEM_RGB[it.kind];
    sparkle(S, H.x, H.y - 30, rgb, 18, 80); S.rings.push({ x: H.x, y: H.y, t0: t, rgb, big: true });
    if (it.kind === "bomb") { S.rings.push({ x: H.x, y: H.y, t0: t + 0.08, rgb, big: true }); sparkle(S, H.x, H.y - 10, "255,200,90", 26, 150); juice(S, { shake: 9, punch: 0.14, flash: [rgb, 0.3] }); }
    else juice(S, { punch: 0.08, flash: [rgb, 0.18] });
    return false;
  });
}

export function step(S: Sim, dtReal: number) {
  // 감쇠 — 준카소 엔진과 같은 곡선(흔들림 0.05^dt · 번쩍임 0.02^dt)
  S.shake *= Math.pow(0.05, dtReal); if (S.shake < 0.3) S.shake = 0;
  S.flash.a *= Math.pow(0.02, dtReal); if (S.flash.a < 0.01) S.flash.a = 0;
  S.punch *= Math.pow(0.004, dtReal); if (S.punch < 0.002) S.punch = 0;
  // Repeated hit stops must not indefinitely starve a held movement gesture.
  const sv = stickVec(S), tilt = Math.min(1, Math.hypot(sv.x, sv.y));
  if (S.freeze > 0) { S.freeze -= dtReal; if (!tilt) return; S.freeze = 0; }
  if (S.slowUntil && S.t > S.slowUntil) { S.slow = 1; S.slowUntil = 0; }
  const dt = dtReal * S.slow;
  const t = (S.t += dt), H = S.hero, r = S.rect;
  if (S.challenge) S.manual = true;
  else if (S.manual && !(S.stick?.active) && S.wall - S.lastTouch > AUTO_RETURN_MS / 1000) S.manual = false;
  // 늦춘 연출
  if (S.queue.length) { const due = S.queue.filter((q) => q.at <= t); S.queue = S.queue.filter((q) => q.at > t); for (const q of due) q.run(); }
  // 주인공 이동 — 길 거리 지도는 주인공 칸이 바뀌면 다시 잰다(몬스터 · 주인공이 강 · 장애물을 돌아간다)
  //   길이 900px 을 넘는 몬스터가 남아 있으면 지도 전체를 잰다 — 1000px 밖은 길을 몰라 강둑으로 곧장 걸어가 그대로 멈췄다(2026-12-17)
  if (S.walk) { if (t < (S.farT ?? -9)) S.walk.far = true; flowFrom(S.walk, H.x, H.y, t); }
  let vx = 0, vy = 0, onPath = false;
  const mv = S.heroMove || 1;   // 탈것 등급 이동 속도 — 손 이동 · 자동 걸음 · 돌아다니기에 곱한다(달려들기 400 은 그대로)
  if (S.manual) { if (tilt > 0.12) { const k = HERO_MAN_SP * mv * (rushing(S) ? RUSH_MOVE : 1) * (t < (H.wolfUntil ?? 0) ? WOLF_MOVE : 1) * tilt / Math.max(1e-6, Math.hypot(sv.x, sv.y)); vx = sv.x * k; vy = sv.y * k; } }
  else {
    const m = target(S), BA = S.bossAtk;
    // 자동 — 돌진 띠만 AUTO_EVADE_DELAY 뒤 옆으로 걸어 비킨다. 내려찍기 · 불덩이는 손으로(걷기 · 구르기) 피해야 한다
    // 예고마다 한 번 AUTO_ROLL_CHANCE 로 구를지 정한다 — 구르면 무적으로 빠져나가고, 안 구르면 돌진만 아래처럼 걸어서 비킨다
    if (BA && !BA.done && t - BA.t0 > AUTO_EVADE_DELAY && inBossZone(BA, H.x, H.y)) {
      if (BA.autoRoll === undefined) BA.autoRoll = S.rnd() < AUTO_ROLL_CHANCE;
      if (BA.autoRoll) heroRoll(S);
    }
    if (BA && !BA.done && BA.kind === "charge" && t - BA.t0 > AUTO_EVADE_DELAY && inBossZone(BA, H.x, H.y)) {
      let ex: number, ey: number;
      if (BA.kind === "charge") { const lx = BA.x - BA.fx, ly = BA.y - BA.fy, ll = Math.hypot(lx, ly) || 1, sd = (H.x - BA.fx) * (-ly / ll) + (H.y - BA.fy) * (lx / ll) >= 0 ? 1 : -1; ex = (-ly / ll) * sd; ey = (lx / ll) * sd; }
      else { ex = H.x - BA.x; ey = H.y - BA.y; const el = Math.hypot(ex, ey); if (el < 2) { ex = 1; ey = 0; } else { ex /= el; ey /= el; } }
      vx = ex * HERO_AUTO_SP * mv; vy = ey * HERO_AUTO_SP * mv;
    }
    else if (m) {
      // 곧게 안 보이면(강 · 바위 너머) 길을 따라 다음 자리로 — 멈출 거리는 곧게 보일 때만
      const seen = !S.walk || clear(S.walk, H.x, H.y, m.x, m.y);
      if (S.walk) S.walk.far = !seen && pathDist(S.walk, m.x, m.y) > 1000;
      const wp = seen ? null : towardGoal(S.walk!, H.x, H.y, m.x, m.y);
      const melee = S.weapon === "sword" || S.weapon === "spear";
      // 대장은 왼쪽 옆구리 자리, 일반 몬스터도 왼쪽 앞에서 마주 서서 영웅 몸통이 가리지 않게
      const normalStop = melee ? meleeStopGap(m) : 118;
      const flank = !wp && m.boss ? flankSpot(S, m, melee ? BOSS_STOP_GAP : 74)
        : !wp && !m.boss && heroFree(S, m.x - normalStop, m.y) ? { x: m.x - normalStop, y: m.y } : null;
      const gx = wp ? wp.x : flank ? flank.x : m.x, gy = wp ? wp.y : flank ? flank.y : m.y; onPath = !!wp;
      const dx = gx - H.x, dy = gy - H.y, d = Math.hypot(dx, dy);
      const stop = flank ? 4 : wp ? 0 : melee ? (m.boss ? bossBody(m) + BOSS_STOP_GAP : normalStop) : m.boss ? bossBody(m) + 74 : 118;
      if (d > stop && d > 0.5) {
        const speed = (!wp && melee && d <= HERO_DASH_RANGE ? HERO_DASH_SP : HERO_AUTO_SP * mv) * (rushing(S) ? RUSH_MOVE : 1);
        const cappedSpeed = Math.min(speed, (d - stop) / Math.max(dt, 0.000001));
        vx = (dx / d) * cappedSpeed; vy = (dy / d) * cappedSpeed;
      }
    }
    else {
      // 무리가 없으면 넓은 맵을 돌아다닌다 — 닿으면 다음 자리
      let dx = S.roam.x - H.x, dy = S.roam.y - H.y, d = Math.hypot(dx, dy);
      if (d < 12 || S.stuck > 1) { S.roam = roamPoint(S); S.stuck = 0; dx = S.roam.x - H.x; dy = S.roam.y - H.y; d = Math.hypot(dx, dy) || 1; }
      if (S.walk && !clear(S.walk, H.x, H.y, S.roam.x, S.roam.y)) { const wp = towardGoal(S.walk, H.x, H.y, S.roam.x, S.roam.y); if (wp) { onPath = true; dx = wp.x - H.x; dy = wp.y - H.y; d = Math.hypot(dx, dy) || 1; } }
      vx = (dx / d) * ROAM_SP * mv; vy = (dy / d) * ROAM_SP * mv;
    }
  }
  const hx0 = H.x, hy0 = H.y;
  if (H.warp) {
    // 몸 날리기(돌진 · 순간이동 스킬) — 걷기 대신 정해진 길을 빠르게(앞이 빠르고 끝에서 선다). 잔상은 아래 dashing 이 남긴다
    const w = H.warp, k = Math.min(1, (t - w.t0) / w.dur), e = 1 - (1 - k) ** 3;
    H.x = w.fx + (w.tx - w.fx) * e; H.y = w.fy + (w.ty - w.fy) * e;
    vx = (w.tx - w.fx) / w.dur; vy = (w.ty - w.fy) / w.dur;
    if (k >= 1) H.warp = undefined;
  } else {
    H.x = clamp(H.x + vx * dt, r.x0 + 12, r.x1 - 12); H.y = clamp(H.y + vy * dt, r.y0 + 40, r.y1 - 6);
    slide(S, H, vx, vy, dt, onPath ? 4 : HERO_FOOT, r.x0 + 12, r.x1 - 12, r.y0 + 40, r.y1 - 6);
  }
  // 장애물 틈에 끼어 제자리면 — 돌아다니기는 다른 자리로(위 roam), 걷는 그림은 멈춘다
  const want = Math.hypot(vx, vy) * dt, got = Math.hypot(H.x - hx0, H.y - hy0), pinned = want > 0.5 && got < want * 0.25;
  S.stuck = pinned ? S.stuck + dt : 0;
  if (pinned) { vx = 0; vy = 0; }
  stepItems(S);
  stepAwaken(S);
  const spd = Math.hypot(vx, vy);
  H.moving = spd > 8;
  // 걸음 칸은 빠르기에 맞춰 넘긴다 — 400 으로 달려드는데 걷는 박자(9칸/초)면 발이 미끄러져 보였다
  if (H.moving) { H.dir = dirOf(vx, vy); H.ph += dt * 9 * Math.min(1.8, Math.max(1, spd / HERO_AUTO_SP) ** 0.6); }
  // 돌진(근접 무기가 대상에게 달려드는 400) — 박차는 먼지 · 잔상 · 멈출 때 미끄럼 먼지(그림만, 2026-12-14)
  const dashing = (!S.manual || !!H.warp) && spd > HERO_AUTO_SP * mv + 40;
  if (dashing && !H.dashing) { H.dashT = t; addFx(S, { f: "step-dust", x: H.x, y: H.y - 12, w: 56, dur: 0.34, kind: "px", under: true }); }
  if (!dashing && H.dashing && t - (H.dashT ?? t) > 0.1) { H.brakeT = t; addFx(S, { f: "dust", x: H.x, y: H.y - 2, w: 64, dur: 0.3, kind: "px", under: true }); }
  H.dashing = dashing;
  // 손으로 움직일 때 발 뒤 먼지 · 초원 질주 속도선(2026-12-17 리뷰: 카메라가 따라가 배경만 흘러 어느 쪽으로 가는지 몸으로 안 보였다).
  //   그림은 나노바나나 3 효과 띠(nb-hunter.mjs fx2 — step-dust · speed-lines). 저사양이면 이펙트가 쌓였을 때 건너뛴다
  if (S.manual && H.moving && !dashing && !H.warp && (!S.lowFx || S.fx.length < 8)) {
    const d = spd || 1;
    if (t - (H.stepT ?? -9) > 0.2) { H.stepT = t; addFx(S, { f: "step-dust", x: H.x - (vx / d) * 8, y: H.y - 2, w: 30, dur: 0.36, kind: "px", under: true, flip: vx > 0 }); }
    if (rushing(S) && t - (H.lineT ?? -9) > 0.12) { H.lineT = t; addFx(S, { f: "speed-lines", x: H.x - (vx / d) * 20, y: H.y - 26 - (vy / d) * 10, w: 60, dur: 0.28, kind: "px", rot: Math.atan2(vy, vx) }); }
  }
  // 각성 중엔 걷거나 칠 때도 잔상이 남는다 — 각성 잔상은 1장만(실루엣이 안 겹치게), 돌진 잔상은 그대로 3장
  const awkTrail = awakened(S) && (H.moving || t - H.atkT < ATK_DUR);
  // 2027-01-02 라이브 피드백 "기본 공격에 궤적(트레일)이 안 보인다" — 각성·돌진 때만 잔상이 남아 보통 평타는 아예 없었다.
  // 평타 휘두르는 ATK_DUR(0.11초, 100~150ms 구간) 동안만 짧게 1장 남긴다 — 위 돌진·각성 잔상과 같은 그림을 그대로 쓴다
  const atkTrail = !awakened(S) && !dashing && t - H.atkT < ATK_DUR;
  if ((dashing || awkTrail || atkTrail) && t - (H.trailT ?? -9) > (dashing ? 0.035 : 0.07)) { H.trail = [{ x: H.x, y: H.y, dir: H.dir }, ...(H.trail ?? [])].slice(0, dashing ? 3 : 1); H.trailT = t; }
  else if (!dashing && !awkTrail && !atkTrail && H.trail?.length && t - (H.trailT ?? -9) > 0.04) { H.trail.pop(); H.trailT = t; }
  // 시전 중(조준한 쪽 · 돌진하는 쪽)에는 그쪽을 본 채로 둔다
  const casting = H.castT !== undefined && t - H.castT < (H.castDur ?? 0.42);
  if (!H.moving && t - H.atkT > ATK_DUR && !casting) { const m = target(S); if (m) H.dir = dirOf(m.x - H.x, m.y - H.y); }
  // 옆쪽 — 옆으로 움직이면 그쪽, 서 있으면 대상 쪽, 공격 중이면 친 쪽(그림이 위 · 아래 칸이 없는 옆모습 시트라 이걸로 뒤집는다)
  { const m = target(S), cx = casting && H.castDir ? H.castDir.x * 100 : 0, ax = t - H.atkT < ATK_DUR && m ? m.x - H.x : 0, fx = Math.abs(cx) > 20 ? cx : Math.abs(ax) > 6 ? ax : Math.abs(vx) > 6 ? vx : !H.moving && m ? m.x - H.x : 0; if (Math.abs(fx) > 6) H.face = fx < 0 ? "left" : "right"; }
  stepAllies(S, dt);
  stepPet(S, dt);
  // 카메라 — 가는 쪽을 0.3초 미리, 맵 밖은 안 비춘다
  const goal = camGoal(S, { x: vx * 0.3, y: vy * 0.3 }), k = 1 - Math.pow(0.002, dtReal);
  S.cam.x += (goal.x - S.cam.x) * k; S.cam.y += (goal.y - S.cam.y) * k;
  // 집중 — 스틱으로 움직인 시간만 채운다
  // 집중 — 손으로 친 만큼 찬다(gainFocus). 2초 넘게 안 차면 천천히 식고, 질주가 끝나면 비운다
  if (S.rushUntil && t >= S.rushUntil) { S.rushUntil = 0; S.focus = 0; }
  else if (!rushing(S) && t - S.focusT > FOCUS_HOLD_SEC) S.focus = Math.max(0, S.focus - dt / FOCUS_DECAY_SEC);
  // 탄
  for (const p of S.projs.slice()) {
    if (p.img === "arrow" && p.t0 === t) continue;
    const m = p.target != null ? S.mons.find((o) => o.id === p.target && o.dead === null) : null;
    if (m) { p.tx = m.x; p.ty = m.y - 22; }
    const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy), mv = p.sp * dt;
    if (d <= mv) {
      S.projs.splice(S.projs.indexOf(p), 1);
      if (p.hit && (!S.lowFx || S.fx.length < 8)) addFx(S, { ...p.hit, x: p.tx, y: p.ty });
      if (m) m.hitT = t;
    } else { p.x += (dx / d) * mv; p.y += (dy / d) * mv; }
  }
  // 몬스터: 영웅 오른쪽 부채꼴 자리로 나누어 배치하고 몬스터 사이를 몸 너비의 80% 이상 띄운다
  const live = alive(S);
  const tgNow = target(S);
  const normalOrder = live.filter((m) => !m.boss).sort((a, b) => {
    if (tgNow && a.id === tgNow.id) return -1;
    if (tgNow && b.id === tgNow.id) return 1;
    return (a.ranged ? 1 : 0) - (b.ranged ? 1 : 0) || a.id - b.id;   // 원거리는 뒷자리
  });
  // 오른쪽 부채꼴 5자리 + 몬스터별 개성 오프셋(군집 방지 · 각개 자연 이동, 2026-12-31)
  const fanOffset = (slot: number, bodyW: number, monId: number): { x: number; y: number } => {
    const W = Math.max(54, bodyW);
    const sep = W * 1.9;
    // 몬스터별 고유 각도/거리 편차 + 시간에 따른 완만한 좌우 유영
    const seed = ((monId * 2654435761) >>> 0) % 1000 / 1000;
    const seed2 = (((monId + 7) * 1597334677) >>> 0) % 1000 / 1000;
    const swayAngle = t * (0.9 + seed * 0.7) + seed2 * Math.PI * 2;
    const jitterX = (seed - 0.5) * W * 1.15 + Math.cos(swayAngle) * 26;
    const jitterY = (seed2 - 0.5) * W * 1.45 + Math.sin(swayAngle * 1.15) * 34;
    // 슬롯 0~7을 영웅 주변 반원~전방으로 넓게 분산 (한 덩어리로 몰리지 않게)
    const slots: [number, number][] = [
      [Math.max(76, W * 1.38), -12],
      [Math.max(122, W * 2.2), -sep * 0.96],
      [Math.max(122, W * 2.2), sep * 0.96],
      [Math.max(204, W * 3.65), -sep * 0.55],
      [Math.max(204, W * 3.65), sep * 0.55],
      [-Math.max(94, W * 1.7), -sep * 0.85],
      [-Math.max(94, W * 1.7), sep * 0.85],
      [Math.max(268, W * 4.7), 0],
    ];
    if (slot < slots.length) return { x: slots[slot][0] + jitterX * 0.65, y: slots[slot][1] + jitterY * 0.7 };
    const extra = slot - slots.length;
    return { x: Math.max(280, W * 5.0) + Math.floor(extra / 2) * sep + jitterX, y: (extra % 2 === 0 ? -1 : 1) * sep * 0.82 + jitterY };
  };
  stepBoss(S, t);
  stepMonShots(S, t);
  for (const m of live) {
    if (m.leap) {
      // 대장 몸 날리기(내려찍기 도약 · 돌진) — 걷기 대신 정해진 길로
      const L = m.leap, k = Math.min(1, (t - L.t0) / L.dur), e = L.h ? k : 1 - (1 - k) ** 2;
      m.x = L.fx + (L.tx - L.fx) * e; m.y = L.fy + (L.ty - L.fy) * e; m.mv = true; m.ph += dt * 10;
      if (Math.abs(L.tx - L.fx) > 4) m.face = L.tx > L.fx ? "right" : "left";
      if (k >= 1) m.leap = undefined;
      continue;
    }
    // 예고 중엔 대장이 서서 힘을 모은다(걸어오지 않는다)
    if (m.boss && S.bossAtk && S.bossAtk.id === m.id && !S.bossAtk.done) { m.mv = false; if (Math.abs(H.x - m.x) > 6) m.face = H.x > m.x ? "right" : "left"; continue; }
    const mr = m.rad ?? 20, mw = Math.max(54, m.w ?? mr / 0.36), x0m = m.x;
    const paceMul = 0.88 + (((m.id * 73) % 27) / 100);
    // 목표 자리: 보스는 영웅 오른쪽 정면, 일반 몬스터는 영웅 주변 각개 분산 자리
    let gx: number, gy: number;
    if (m.boss) {
      // 맵 오른쪽 끝(아이콘 줄 뒤)에 박히지 않게 여유를 두고 영웅 오른쪽에 선다
      const rightLimit = Math.max(r.x0 + 120, r.x1 - 150);
      gx = clamp(H.x + bossBody(m) + BOSS_STOP_GAP + 6, r.x0 + 48, rightLimit);
      gy = clamp(H.y, r.y0 + 50, r.y1 - 24);
    } else {
      const slot = Math.max(0, normalOrder.indexOf(m));
      const off = fanOffset(slot, mw, m.id);
      gx = clamp(H.x + (m.ranged ? Math.max(off.x, RANGED_BACK) : off.x), r.x0 + 20, r.x1 - 20);   // 원거리는 거리를 둔다(다가가면 물러난다)
      gy = clamp(H.y + off.y, r.y0 + 44, r.y1 - 16);
      if (S.walk && !walkable(S.walk, gx, gy)) {
        const nearOpen = openNear(S.walk, gx, gy, 10);
        if (nearOpen) { gx = nearOpen.x; gy = nearOpen.y; }
      }
    }
    const gdx = gx - m.x, gdy = gy - m.y, gd = Math.hypot(gdx, gdy);
    const dx = H.x - m.x, dy = H.y - m.y;
    let mx = 0, my = 0;
    // 맞은 직후엔 잠깐 멈칫한다(세게 맞을수록 길게, 0.05~0.12초)
    const stun = t - m.hitT < 0.05 + 0.07 * (m.hitP ?? 0.45);
    // 곧게 안 보이면 길 거리 지도를 내려가 강은 다리로, 바위는 돌아서 온다
    if (S.walk && !clear(S.walk, m.x, m.y, H.x, H.y)) m.pathT = t + 0.5;
    if (S.walk && (m.pathT ?? -9) > t && pathDist(S.walk, m.x, m.y) > 900) S.farT = t + 1.5;
    const wp = S.walk && (m.pathT ?? -9) > t ? towardHero(S.walk, m.x, m.y) : null;
    if (stun) { /* 멈칫 */ }
    else if (wp) { const ex = wp.x - m.x, ey = wp.y - m.y, l = Math.hypot(ex, ey) || 1; mx = (ex / l) * m.sp * paceMul; my = (ey / l) * m.sp * paceMul; }
    else if (gd > 8) {
      const moveSp = Math.min(m.sp * 1.38 * paceMul, gd / Math.max(dt, 0.016));
      // 직선 군집 이동 방지: 각개 미세 측면 회전 성분 추가
      const flank = m.boss ? 0 : Math.sin(t * 1.7 + m.id * 2.13) * 0.24;
      const ux0 = gdx / gd, uy0 = gdy / gd;
      const ux = ux0 * Math.cos(flank) - uy0 * Math.sin(flank);
      const uy = ux0 * Math.sin(flank) + uy0 * Math.cos(flank);
      mx = ux * moveSp; my = uy * moveSp;
      const hd0 = Math.hypot(dx, dy) || 1, along = (mx * dx + my * dy) / hd0;
      if (along < 0 && !m.ranged) { mx -= (along * dx) / hd0; my -= (along * dy) / hd0; }
    }
    // 몬스터 간격 유지: 두 몸 평균 너비 × 2.05 이상(자연스러운 각개 간격)
    for (const o of live) {
      if (o === m) continue;
      const ex = m.x - o.x, ey = m.y - o.y, e = Math.hypot(ex, ey);
      const ow = Math.max(54, o.w ?? (o.rad ?? 20) / 0.36);
      const rr = ((mw + ow) * 0.5) * 2.05;
      if (e < rr) {
        const ux = e > 0.01 ? ex / e : (m.id > o.id ? 1 : -1);
        const uy = e > 0.01 ? ey / e : (m.id % 2 ? 0.5 : -0.5);
        mx += ux * (rr - e) * 6.2; my += uy * (rr - e) * 6.2;
      }
    }
    // 영웅 몸통 보호 구역: 몬스터가 영웅 위로 겹치지 않도록 밀어내고 오른쪽으로 유도
    {
      const ex = m.x - H.x, ey = m.y - H.y, e = Math.hypot(ex, ey);
      const hr = m.boss ? bossBody(m) + BOSS_PUSH_GAP : Math.min(meleeStopGap(m), Math.max(62, mw * 0.65 + 28));
      if (e < hr) {
        const ux = e > 0.01 ? ex / e : 1, uy = e > 0.01 ? ey / e : 0;
        mx += Math.max(ux, 0.35) * (hr - e) * 6; my += uy * (hr - e) * 5;
      }
    }
    m.x = clamp(m.x + mx * dt, r.x0 - 6, r.x1 + 6); m.y = clamp(m.y + my * dt, r.y0, r.y1 + 4);
    slide(S, m, mx, my, dt, wp ? 4 : Math.min(16, mr * 0.5), r.x0 - 6, r.x1 + 6, r.y0, r.y1 + 4);
    m.mv = Math.hypot(mx, my) > 12; m.dir = wp && m.mv ? dirOf(mx, my) : dirOf(dx, dy); if (m.mv) m.ph += dt * 6;
    // 보는 쪽(2026-12-21, 사용자: "뒤로 오면서 다가온다") — 주인공만 보게 했더니, 자리(주인공 오른쪽)로 돌아 들어가거나 바위를 따라 미끄러질 때
    //   몸은 주인공을 보고 발은 반대로 가 뒷걸음질로 보였다. 실제로 움직인 속도(0.2초 평균)가 빠르면 가는 쪽, 거의 서 있으면 주인공 쪽을 본다
    const vxNow = (m.x - x0m) / Math.max(dt, 1e-3);
    m.svx = (m.svx ?? 0) + (vxNow - (m.svx ?? 0)) * Math.min(1, dt / 0.2);
    const want = !stun && Math.abs(m.svx) > Math.max(24, m.sp * 0.4) ? (m.svx > 0 ? "right" : "left") : Math.abs(dx) > 6 ? (dx > 0 ? "right" : "left") : m.face;
    if (want && want !== m.face && (!m.face || t - (m.faceT ?? -9) >= 0.3)) { m.face = want; m.faceT = t; }
  }
  // 알갱이
  for (const p of S.parts) { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= Math.pow(0.2, dt); }
  // 수명
  S.mons = S.mons.filter((m) => m.dead === null || t - m.dead < 0.45);
  S.fx = S.fx.filter((f) => t - f.t0 < f.dur);
  S.nums = S.nums.filter((n) => t - n.t0 < numLife(n));
  S.rings = S.rings.filter((g) => t - g.t0 < 0.5);
  S.marks = S.marks.filter((k2) => t - k2.t0 < 0.7);
  S.parts = S.parts.filter((p) => t - p.t0 < p.life);
  S.zaps = S.zaps.filter((z) => t - z.t0 < 0.24);
  S.projs = S.projs.filter((p) => t - p.t0 < 2.5);
  if (S.stick && !S.stick.active && t - S.stick.upT > 0.25) S.stick = null;
}
