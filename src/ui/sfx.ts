/**
 * 공용 UI 효과음 — 방치 정산 / 지역 개척 / 슬롯 해금 / 성벽 등반용.
 *
 * 2026-12-09 소리 = plinkfx(ui/plink.ts) — 사용자: "영상에 제공하는 사운드를 우리 게임에 맞게 수정". 같은 마스터 · 소리 켜기 · 볼륨을 탄다. 사건마다 크기(G)는 옛 합성음을 50ms 창 RMS 로 잰 값에 맞췄다 — BGM 과의 균형 그대로.
 *
 * `game/sound.ts`의 SoundController는 성문 방어 전용 인스턴스라 다른 화면에서 쓸 수 없다.
 * 여기서는 필요할 때만 AudioContext를 만들고, 토글 상태는 같은 localStorage 키를 공유한다.
 */
import type { Sound } from "plinkfx/core";
import {
  achievement, bossIntro, bowTwang, coin, coinBag, crit, deny, enemyDie, enemyHit, explosionRetro, gem, hop, kaChing, levelComplete, lockOpen, locked,
  lootRare, lose, magicMissile, pickupItem, portal, powerDown, powerupRetro, shootRetro, sparkle, spellCast, stab, summon, swing, swordHit, tap,
  unlock, victory, xpOrb, checkpoint,
  swordDraw, swordClash, fireball, fireCrackle, wind, ice, glassBreak, whoosh, arrowHit, lightning, thunderCrack, stepHeavy, stomp, thud, whisper,
  fallWhistle, explosionBig, debris, metalClang, staticBurst, hitHeavy, chainsRattle, punch, swipe, dash,
  roar, thunderFar,
} from "plinkfx/sounds";
import { loadSoundEnabled, loadVolume } from "../game/sound";
import { plinkPlay, plinkWarm, type PlinkOpt } from "./plink";

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
const SFX_LEVEL = 0.9;
if (typeof window !== "undefined") {
  window.addEventListener("dodge-volume-change", () => { if (master) master.gain.value = SFX_LEVEL * loadVolume("sfx"); });
  if (import.meta.env.DEV) (window as unknown as { __sfxLevel?: () => number | null }).__sfxLevel = () => master?.gain.value ?? null;
}

function context(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (ctx) return ctx;
  try {
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = SFX_LEVEL * loadVolume("sfx");
    master.connect(ctx.destination);
  } catch {
    return null;
  }
  return ctx;
}

function wake(audio: AudioContext): void {
  // 아이폰은 전화 · 다른 앱 뒤 "interrupted" 로 멈춘다(타입에 없는 상태) — running 이 아니면 깨운다
  if (audio.state !== "running") void audio.resume().catch(() => undefined);
}

/* ── plinkfx 재생(ui/plink.ts) ── 짧고 자주 나는 소리는 테이크 넷, 드문 소리는 하나 */
const MANY = new Set<Sound>([coin, enemyHit, shootRetro, swing, stab, bowTwang, magicMissile, tap, deny, hop, crit, enemyDie]);
/** 소리 하나 — gain 은 옛 합성음 크기에 맞춘 배율 */
function snd(sound: Sound, gain: number, o: PlinkOpt = {}): void {
  if (!loadSoundEnabled()) return;
  const audio = context();
  if (!audio || !master) return;
  wake(audio);
  plinkPlay(audio, master, sound, gain, { takes: MANY.has(sound) ? 4 : 1, ...o });
}
let warmed = false;
/** 첫 손짓 뒤 쉬는 틈에 굽는다 — 자주 나는 소리 테이크 넷 먼저, 그다음 드문 소리 하나씩(대장 등장 · 유물 공개 때 굽느라 멈칫하지 않게) */
const RARE: Sound[] = [coinBag, unlock, locked, lockOpen, xpOrb, checkpoint, swordHit, powerDown, portal, explosionRetro, spellCast, sparkle, summon, pickupItem, gem, lootRare, achievement, levelComplete, victory, kaChing, powerupRetro, bossIntro, lose];
function warm(audio: AudioContext): void { if (!warmed) { warmed = true; plinkWarm(audio, [...MANY], 4); plinkWarm(audio, RARE, 1); } }
const jitter = (amt = 0.06) => 1 - amt + Math.random() * amt * 2;

/** 방치 보상 수령 — 동전 한 줌 */
export function sfxIdleClaim(): void { snd(coinBag, 0.14); }
/** 동전 하나가 지갑에 닿을 때(ui/coinFly.ts) — 성문 방어 동전(0.033)보다 작게, 여럿이 연달아 나도 시끄럽지 않게 · 음높이를 살짝 올려 가며 */
export function sfxCoinIn(i = 0): void { snd(coin, 0.02, { rate: 1 + Math.min(6, i) * 0.04 + (Math.random() - 0.5) * 0.04 }); }
/** 지역 개척 성공 — 새 길이 열린다 */
export function sfxAreaUnlock(): void { snd(unlock, 0.18); }
/** 지역 게이트에 막힘 — 잠긴 문 덜컥 */
export function sfxGateBlocked(): void { snd(locked, 0.15); }
/** 비트 스킬 슬롯 해금 — 자물쇠 딸깍 */
export function sfxSlotUnlock(): void { snd(lockOpen, 0.09); }
/** 끝없는 성벽 층 돌파 — 층마다 반음씩 오르는 반짝 */
export function sfxTowerFloor(floor: number): void { snd(xpOrb, 0.042, { rate: Math.pow(2, (floor % 12) / 12), cut: 0.25 }); }
/** 성벽 10층 단위 마일스톤 */
export function sfxTowerMilestone(): void { snd(checkpoint, 0.12); }
/** 대장간 재련 — 성공은 쇠 울림, 실패는 내려가는 음 */
export function sfxReforge(success: boolean): void { if (success) snd(swordHit, 0.08); else snd(powerDown, 0.115); }
/** 일일 던전 즉시 정산권 사용 — 차원문 */
export function sfxRiftClaim(): void { snd(portal, 0.1, { cut: 1.1 }); }

/* ── 사냥터 타격음 — 동료 넷이 연타하므로 부르는 쪽(TitansGame)이 간격을 둔다.
   속성은 음 높이로(흙 낮게 · 빛 · 바람 높게), 연타가 같은 소리로 들리지 않게 ±6% 흔든다 */
const EL_RATE: Record<string, number> = { fire: 0.95, water: 1.1, earth: 0.8, wind: 1.2, blade: 1, light: 1.25 };
/** 평타 */
export function sfxHuntHit(el: string): void { snd(enemyHit, 0.015, { rate: (EL_RATE[el] ?? 1) * jitter() }); }
/** 치명타 · 스킬 · 특수기 */
export function sfxHuntBurst(el: string): void { snd(crit, 0.165, { rate: (EL_RATE[el] ?? 1) * jitter(0.04), cut: 0.45 }); }
/** 동료 탄 발사 */
export function sfxHuntShoot(el: string): void { snd(shootRetro, 0.004, { rate: (EL_RATE[el] ?? 1) * jitter() }); }

/* ── 무기 · 쓰러짐 · 펫 · 스킬 등급 — 주인공 한 방은 무기마다 다른 소리, 쓰러짐 · 스킬은 등급만큼 크게 */
/** 주인공 무기 한 방 — 검 휘두름 · 창 찌르기 · 활 시위 · 지팡이 마법탄 */
export function sfxWeapon(kind: "sword" | "spear" | "bow" | "staff"): void {
  if (kind === "sword") snd(swing, 0.039, { rate: jitter(0.05) });
  else if (kind === "spear") snd(stab, 0.059, { rate: jitter(0.05) });
  else if (kind === "bow") snd(bowTwang, 0.068, { rate: jitter(0.04) });
  else snd(magicMissile, 0.037, { rate: jitter(0.04) });
}
/* ── 위에서 보는 사냥터 소리(2026-12-11 초원 판 — 사용자: "징기즈칸 첨부 기준으로 나노바나나 시안 다시") — 스킬은 갈래마다 두세 소리를 겹치고, 장비 파츠 타격에도 소리를 준다.
   초원 결: 검 = 곡도, 바람 = 말 위 활 연사, 흙 = 말발굽, 어둠 = 무당 북. 크기(G)는 50ms 창 RMS 로 맞췄다: 스킬 주음 = 치명타(crit 0.165)의 0.8, 파츠 = 무기 한 방(swing 0.039)의 0.8 */
type Layer = [Sound, number, PlinkOpt?];
const SKILL_SND: Record<string, Layer[]> = {
  blade: [[swordDraw, 0.222], [swordClash, 0.146, { at: 0.1 }]],
  fire: [[bowTwang, 0.145], [fireball, 0.249, { at: 0.06 }], [fireCrackle, 0.125, { at: 0.2, cut: 0.5 }]],
  ice: [[wind, 0.169, { rate: 1.3, cut: 0.5 }], [ice, 0.27, { at: 0.05 }], [glassBreak, 0.183, { at: 0.18, rate: 1.1 }]],
  wind: [[bowTwang, 0.182], [bowTwang, 0.145, { at: 0.08, rate: 1.12 }], [whoosh, 0.144, { at: 0.05, rate: 1.2 }], [arrowHit, 0.077, { at: 0.24 }]],
  light: [[lightning, 0.24], [thunderCrack, 0.18, { at: 0.15 }]],
  earth: [[stepHeavy, 0.113, { rate: 0.7 }], [stepHeavy, 0.113, { at: 0.09, rate: 0.75 }], [stepHeavy, 0.113, { at: 0.18, rate: 0.7 }], [stepHeavy, 0.113, { at: 0.27, rate: 0.75 }], [stomp, 0.125, { at: 0.34 }]],
  void: [[thud, 0.133, { rate: 0.6 }], [whisper, 0.215, { at: 0.08, cut: 0.6 }], [thud, 0.12, { at: 0.24, rate: 0.6 }]],
  meteor: [[fallWhistle, 0.258, { rate: 1.2, cut: 0.6 }], [explosionBig, 0.144, { at: 0.35 }], [debris, 0.071, { at: 0.45 }]],
};
const SKILL_GROUP: Record<string, string> = {
  strike: "blade", bloodMoon: "blade", steel: "blade",
  emberCut: "fire", clone: "fire", dragonBreath: "fire",
  frostEdge: "ice", tidalBurst: "ice", guardianSoul: "ice",
  pierce: "wind", focus: "wind", crit: "wind", galeChain: "wind", waterStep: "earth",
  thunderLink: "light", warcry: "light",
  stoneGuard: "earth", elementalMastery: "earth",
  voidFinish: "void", meteor: "meteor",
};
const EL_GROUP: Record<string, string> = { blade: "blade", fire: "fire", water: "ice", wind: "wind", light: "light", earth: "earth" };
/** 스킬 시전(위에서 보기) — 스킬 id 로 갈래를 고르고 없으면 속성으로 */
export function sfxSkillCast(skill: string, el: string): void {
  for (const [s, g, o] of SKILL_SND[SKILL_GROUP[skill] ?? EL_GROUP[el] ?? "blade"]) snd(s, g, o);
}
const GEAR_SND: Record<string, Layer[]> = {
  helmet: [[metalClang, 0.027, { rate: 1.3 }], [staticBurst, 0.034, { at: 0.05, rate: 1.2 }]],
  armor: [[hitHeavy, 0.02], [chainsRattle, 0.045, { at: 0.05, cut: 0.4 }]],
  gloves: [[punch, 0.017, { rate: 1.1 }], [swipe, 0.03, { at: 0.04, rate: 1.3 }]],
  boots: [[stepHeavy, 0.023, { rate: 0.85 }], [stepHeavy, 0.021, { at: 0.08, rate: 0.9 }], [dash, 0.016, { at: 0.1 }]],
  shoulder: [[bowTwang, 0.029, { rate: 1.3 }], [arrowHit, 0.013, { at: 0.12, rate: 1.2 }]],
};
let gearSndAt = 0;
/** 장비 파츠 타격(위에서 보기) — 0.12초마다 오는 신호라 0.3초에 한 번만 */
export function sfxGearStrike(slot: string): void {
  const now = performance.now();
  if (now - gearSndAt < 300 || !GEAR_SND[slot]) return;
  gearSndAt = now;
  for (const [s, g, o] of GEAR_SND[slot]) snd(s, g, { rate: jitter(0.04), ...o });
}

/** 스킬 손맛 조작(titans/topdown/skillControl, 2026-12-15) — 모으기 꽉 참 '딩' · 완벽 · 좋음 · 받아치기 막음. 이미 받아 둔 소리만 겹친다 */
const CTL_SND: Record<"full" | "perfect" | "good" | "block", Layer[]> = {
  full: [[metalClang, 0.02, { rate: 1.9 }]],
  // 완벽 판정을 더 크게(2027-01-02, 사용자: "퍼펙트 타이밍 때 … 사운드만 더 크게") — 쇳소리 둘에 치명타의 밝은 울림을 더한다
  perfect: [[metalClang, 0.045, { rate: 1.55 }], [staticBurst, 0.032, { at: 0.03, rate: 1.5 }], [crit, 0.05, { at: 0.02, rate: 1.1 }]],
  good: [[metalClang, 0.018, { rate: 1.35 }]],
  // 받아치기(방어)에 칼날 부딪히는 울림을 더한다(2027-01-01, 사용자: "방어 … 소리를 더 어울리게") — 쇳소리 하나였던 것에 칼날 대 칼날 울림을 더함
  block: [[swordClash, 0.045, { rate: 1.05 }], [metalClang, 0.05, { at: 0.01, rate: 0.95 }], [hitHeavy, 0.024, { at: 0.02 }]],
};
export function sfxCtl(kind: "full" | "perfect" | "good" | "block"): void {
  for (const [s, g, o] of CTL_SND[kind]) snd(s, g, o);
}

/** 집중이 가득 차 초원 질주가 시작될 때 — 말발굽 쿵 + 오르는 빛(2026-12-31 라이브 재테스트 P3-1: 가득 찼을 때 소리가 없었다) */
// 초원 질주 — 박차는 순간에 말발굽 두 박(2027-01-01, 사용자: "몽골 기병 말발굽 소리") 을 깔고 기존 가속음을 그대로 잇는다
export function sfxRush(): void {
  snd(stepHeavy, 0.05, { rate: 1.25 }); snd(stepHeavy, 0.05, { at: 0.07, rate: 1.3 });
  snd(powerupRetro, 0.07, { at: 0.05, rate: 1.1 }); snd(stomp, 0.05, { at: 0.09 }); snd(wind, 0.04, { at: 0.11, rate: 1.3, cut: 0.5 });
}

/** 저음 북소리 연타 — "둥-둥-둥" 전운 고조감. 필살기 마무리 · 손으로 낸 3연격처럼 절정의 순간에만(2027-01-02, 사용자: "필살기/콤보 절정은 저음 북소리 롤") */
export function sfxWarDrum(n = 3, startAt = 0): void {
  for (let i = 0; i < n; i += 1) snd(thud, 0.09 - i * 0.012, { at: startAt + i * 0.09, rate: 0.62 - i * 0.04 });
}
/** 몽골 전쟁 뿔피리 · 궁극 각성/일격 효과음(2026-12-31)
 *  look(캐릭터 고유 스킬의 갈래, titans/characterKit skill.look) 을 넘기면 그 속성 소리를 짧게 얹는다(2027-01-02, 사용자: "필살기 사운드는 캐릭터마다 조금씩 달랐으면") —
 *  뼈대(금관 · 번개 · 쿵)는 모두 같이 쓰고, 캐릭터 고유 스킬 갈래(불 · 얼음 · 바람 …)만큼만 덧입는다 */
export function sfxUltimate(finisher = false, look?: string): void {
  snd(bossIntro, 0.085, { rate: finisher ? 1.18 : 1.0, cut: 1.4 });
  snd(lightning, 0.16, { at: 0.06 });
  snd(stomp, 0.11, { at: 0.12, rate: 0.85 });
  const group = SKILL_GROUP[look ?? ""] ?? EL_GROUP[look ?? ""];
  if (group) { const [s, g, o] = SKILL_SND[group][0]; snd(s, g * 0.5, { ...o, at: (o?.at ?? 0) + 0.22 }); }
  if (finisher) {
    snd(thunderFar, 0.05, { rate: 0.8, cut: 1.6 });   // 전쟁영화풍 저음 깔개(2027-01-01)
    snd(thunderCrack, 0.18, { at: 0.14 });
    snd(explosionBig, 0.12, { at: 0.22 });
    sfxWarDrum(3, 0.32);
  }
}

/** 길들이기 3D 평원 전투 효과음 — 밧줄 휘두르기 · 먹이 던지기 · 포획 성공 */
export function sfxTameAct(kind: "attack" | "guard" | "feed" | "catch" | "caught"): void {
  if (kind === "attack") { snd(swordClash, 0.09, { rate: jitter(0.06) }); snd(hitHeavy, 0.05, { at: 0.05 }); }
  else if (kind === "guard") { snd(metalClang, 0.07, { rate: 1.1 }); }
  else if (kind === "feed") { snd(hop, 0.04, { rate: 1.15 }); snd(sparkle, 0.09, { at: 0.12, cut: 0.45 }); }
  else if (kind === "catch") { snd(whoosh, 0.09, { rate: 1.3 }); snd(chainsRattle, 0.07, { at: 0.08, cut: 0.35 }); }
  else { snd(victory, 0.22); snd(sparkle, 0.18, { at: 0.15 }); }
}

/** 구르기 — 몸을 날리는 휙 (2026-12-28, 12/23 손맛 피드백 2: 누른 순간 소리가 없었다) */
export function sfxRoll(): void { snd(dash, 0.05); snd(whoosh, 0.06, { at: 0.02, rate: 1.25 }); }

/** 몬스터 쓰러짐 — 대장은 8비트 폭발 */
// 대장 격파를 좀 더 웅장하게(2027-01-01, 사용자: "전쟁영화에 나올법하게") — 폭발 밑에 짐승의 포효를 살짝 깔아 그냥 터지는 게 아니라 쓰러뜨린 느낌을 더한다
export function sfxMonsterDown(boss = false): void { if (boss) { snd(explosionRetro, 0.25); snd(roar, 0.07, { at: 0.03, rate: 0.85, cut: 0.9 }); } else snd(enemyDie, 0.15, { rate: jitter(0.05) }); }
/** 펫 덤빔 — 깡총 */
export function sfxPetPounce(): void { snd(hop, 0.012, { rate: jitter(0.08) }); }
const TIERS = ["N", "R", "SR", "SSR", "UR", "LR"] as const;
/** 스킬 시전 — 낮은 등급은 마법탄(등급마다 조금씩 높게), 영웅부터 주문 시전, 신화부터 반짝이가 붙는다 */
export function sfxSkillTier(tier: (typeof TIERS)[number]): void {
  const rank = TIERS.indexOf(tier);
  if (rank < 3) { snd(magicMissile, 0.045 + rank * 0.006, { rate: 1 + rank * 0.12 }); return; }
  snd(spellCast, 0.17 + (rank - 3) * 0.02, { rate: 1 + (rank - 3) * 0.06, cut: 0.9 + (rank - 3) * 0.2 });
  if (rank >= 4) snd(sparkle, rank === 5 ? 0.39 : 0.3, { at: 0.25 });
}

/** 유물 뽑기 — 소환진 1.2초 동안 깊은 데서 차오르는 화음(공개에 겹치지 않게 1.2초에 끊는다) */
export function sfxRelicSummon(): void { snd(summon, 0.1, { cut: 1.2 }); }
/** 유물 공개 — 등급마다 다른 소리: 일반 줍기 · 희귀 보석 · 영웅 희귀 전리품 · 전설 업적 · 신화 판 완료 · 초월 승리 팡파르 */
export function sfxRelicReveal(tier: (typeof TIERS)[number]): void {
  const rank = Math.max(0, TIERS.indexOf(tier));
  const pick: [Sound, number][] = [[pickupItem, 0.039], [gem, 0.1], [lootRare, 0.1], [achievement, 0.18], [levelComplete, 0.34], [victory, 0.31]];
  const [s, g] = pick[rank];
  snd(s, g);
  if (rank >= 4) snd(sparkle, 0.3, { at: 0.5 });
}

/* ── 손에 닿는 순간들 — 버튼 · 구매 · 강화 · 환생 · 대장 입장 · 실패 */
let lastTapAt = 0;
/** 버튼 — 작고 동글한 톡 (화면 전체에 깔린다) */
export function sfxUiTap(): void {
  const now = Date.now();
  if (now - lastTapAt < 50) return;
  lastTapAt = now;
  snd(tap, 0.022);
}
/** 못 누르는 단추 — 둔탁한 퉁 */
export function sfxUiDenied(): void {
  const now = Date.now();
  if (now - lastTapAt < 120) return;
  lastTapAt = now;
  snd(deny, 0.038);
}
/** 구매 — 계산대 짤랑 */
export function sfxPurchase(): void { snd(kaChing, 0.1); }
let lastUpgradeAt = 0;
/** 강화 · 레벨업 — 8비트 상승음. 자동 강화가 연달아 불러도 덮이지 않게 간격을 둔다 */
export function sfxUpgrade(): void {
  const now = Date.now();
  if (now - lastUpgradeAt < 180) return;
  lastUpgradeAt = now;
  snd(powerupRetro, 0.098);
}
/** 환생 — 오르는 연주와 길게 잡는 화음 */
export function sfxRebirth(): void { snd(levelComplete, 0.16); }
/** 대장 입장 — 낮고 불길한 금관 + 깊은 곳에서 차오르는 화음과 먼 천둥(2027-01-02, 사용자: "더 웅장하게") */
export function sfxBossEntrance(): void {
  snd(bossIntro, 0.082, { cut: 2.2 });
  snd(summon, 0.095, { at: 0.06, rate: 0.82, cut: 1.7 });
  snd(thunderFar, 0.05, { at: 0.25, rate: 0.75, cut: 1.8 });
}
/** 대장 실패 — 와와 */
export function sfxBossFail(): void { snd(lose, 0.13); }
let uiInstalled = false;
/**
 * 앱 전체 버튼 소리 · 소리 깨우기. 개별 핸들러에 넣지 않아도 같은 손맛 — 햅틱(ui/haptics.ts)과 짝.
 * click 에서 낸다: 아이폰은 pointerdown 을 재생 제스처로 안 쳐 줄 때가 있고, 스크롤 시작에 소리가 나지 않게.
 * 비활성 단추는 click 이 오지 않아 pointerup 으로 '못 누름' 소리. data-no-sfx 로 뺀다.
 */
export function installUiSfx(): void {
  if (uiInstalled || typeof document === "undefined") return;
  uiInstalled = true;
  const wakeUp = () => { if (!loadSoundEnabled()) return; const a = context(); if (a) { wake(a); warm(a); } };
  for (const type of ["touchend", "click", "keydown"]) window.addEventListener(type, wakeUp, { capture: true, passive: true });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && ctx) wake(ctx); });
  document.addEventListener("click", (e) => {
    const b = (e.target as HTMLElement | null)?.closest?.("button");
    if (b && !b.hasAttribute("data-no-sfx")) sfxUiTap();
  }, { capture: true, passive: true });
  document.addEventListener("pointerup", (e) => {
    const b = (e.target as HTMLElement | null)?.closest?.("button");
    if (b && b.hasAttribute("disabled") && !b.hasAttribute("data-no-sfx")) sfxUiDenied();
  }, { capture: true, passive: true });
}
