/**
 * 인터랙티브 목장 돌보기 상태 & 특별 상인 출현 판정 (2026-12-31).
 * 양·펫·탈것을 터치로 관리(먹이 주기 · 털갈이/털 깎기 · 오물 치우기 · 쓰다듬기)하고
 * 특정 시간에 랜덤으로만 등장하는 특별 상인의 유무(있다/없다)를 계산한다.
 */
import { merchantHourKey, msUntilNextHour } from "../titans/campMerchant";

export type RanchPoop = { id: number; x: number; y: number };
export type RanchCareState = {
  /** 포만감 0~100 */
  hunger: number;
  /** 기분 0~100 */
  mood: number;
  /** 마지막 갱신 시각(ms) */
  updatedAt: number;
  /** 다음 털갈이/털 깎기 가능 시각(ms) */
  shearReadyAt: number;
  /** 마지막 먹이 준 시각(ms) */
  lastFeedAt: number;
  /** 바닥 오물 목록 (최대 3개) */
  poops: RanchPoop[];
  /** 오늘 오물 치우기 횟수 */
  cleansToday: number;
  day: string;
};

export const RANCH_CARE_PREFIX = "dodgebullets:ranch-care:v1:";
const SHEAR_COOLDOWN_MS = 180_000; // 3분마다 털 깎기 가능
const POOP_INTERVAL_MS = 90_000;   // 1.5분마다 오물 1개 생성(최대 3개)

function todayKey(now = Date.now()): string {
  return new Date(now).toLocaleDateString("sv-SE");
}

function makePoop(id: number): RanchPoop {
  const spots: [number, number][] = [
    [22, 46], [36, 44], [62, 74], [74, 70], [32, 76], [68, 36],
  ];
  const [x, y] = spots[id % spots.length];
  return { id, x, y };
}

export function defaultRanchCare(now = Date.now()): RanchCareState {
  return {
    hunger: 72,
    mood: 80,
    updatedAt: now,
    shearReadyAt: now - 1000, // 첫 진입 시 바로 털 깎기 체험 가능
    lastFeedAt: 0,
    poops: [makePoop(1), makePoop(2)],
    cleansToday: 0,
    day: todayKey(now),
  };
}

export function tickRanchCare(state: RanchCareState, now = Date.now()): RanchCareState {
  const elapsed = Math.max(0, now - state.updatedAt);
  const dKey = todayKey(now);
  const cleansToday = state.day === dKey ? state.cleansToday : 0;
  if (elapsed < 15_000 && state.day === dKey) return state;
  const mins = elapsed / 60_000;
  const hunger = Math.max(15, Math.round(state.hunger - mins * 0.6));
  const mood = Math.max(20, Math.round(state.mood - mins * 0.35 - state.poops.length * 0.2));
  const poops = [...state.poops];
  const addPoops = Math.min(3 - poops.length, Math.floor(elapsed / POOP_INTERVAL_MS));
  for (let i = 0; i < addPoops; i += 1) {
    poops.push(makePoop((Math.floor(now / 1000) + i) % 997));
  }
  return { ...state, hunger, mood, updatedAt: now, poops, cleansToday, day: dKey };
}

export function loadRanchCare(userHash: string, now = Date.now()): RanchCareState {
  try {
    const raw = localStorage.getItem(RANCH_CARE_PREFIX + userHash);
    if (!raw) return defaultRanchCare(now);
    const parsed = JSON.parse(raw) as Partial<RanchCareState>;
    const base = defaultRanchCare(now);
    const merged: RanchCareState = {
      hunger: typeof parsed.hunger === "number" ? Math.max(0, Math.min(100, parsed.hunger)) : base.hunger,
      mood: typeof parsed.mood === "number" ? Math.max(0, Math.min(100, parsed.mood)) : base.mood,
      updatedAt: typeof parsed.updatedAt === "number" ? parsed.updatedAt : now,
      shearReadyAt: typeof parsed.shearReadyAt === "number" ? parsed.shearReadyAt : base.shearReadyAt,
      lastFeedAt: typeof parsed.lastFeedAt === "number" ? parsed.lastFeedAt : 0,
      poops: Array.isArray(parsed.poops) ? parsed.poops.slice(0, 3) : base.poops,
      cleansToday: typeof parsed.cleansToday === "number" ? parsed.cleansToday : 0,
      day: typeof parsed.day === "string" ? parsed.day : todayKey(now),
    };
    return tickRanchCare(merged, now);
  } catch {
    return defaultRanchCare(now);
  }
}

export function saveRanchCare(userHash: string, state: RanchCareState): void {
  try {
    localStorage.setItem(RANCH_CARE_PREFIX + userHash, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function feedRanchAction(state: RanchCareState, now = Date.now()): { next: RanchCareState; wool: number; ok: boolean } {
  if (now - state.lastFeedAt < 2500 && state.hunger >= 98) return { next: state, wool: 0, ok: false };
  const next: RanchCareState = {
    ...state,
    hunger: Math.min(100, state.hunger + 30),
    mood: Math.min(100, state.mood + 10),
    lastFeedAt: now,
    updatedAt: now,
  };
  return { next, wool: 6, ok: true };
}

export function shearRanchAction(state: RanchCareState, sheepCount: number, now = Date.now()): { next: RanchCareState; wool: number; ok: boolean; waitSec: number } {
  if (now < state.shearReadyAt) {
    return { next: state, wool: 0, ok: false, waitSec: Math.ceil((state.shearReadyAt - now) / 1000) };
  }
  const wool = Math.max(12, Math.min(80, 12 + Math.floor(sheepCount * 0.6)));
  const next: RanchCareState = {
    ...state,
    mood: Math.min(100, state.mood + 8),
    shearReadyAt: now + SHEAR_COOLDOWN_MS,
    updatedAt: now,
  };
  return { next, wool, ok: true, waitSec: 0 };
}

export function cleanPoopAction(state: RanchCareState, poopId?: number, now = Date.now()): { next: RanchCareState; cleaned: number } {
  if (state.poops.length === 0) return { next: state, cleaned: 0 };
  const poops = poopId !== undefined ? state.poops.filter((p) => p.id !== poopId) : [];
  const cleaned = state.poops.length - poops.length;
  const next: RanchCareState = {
    ...state,
    poops,
    mood: Math.min(100, state.mood + cleaned * 10),
    cleansToday: state.cleansToday + cleaned,
    updatedAt: now,
  };
  return { next, cleaned };
}

export function petAnimalAction(state: RanchCareState, now = Date.now()): RanchCareState {
  return { ...state, mood: Math.min(100, state.mood + 6), updatedAt: now };
}

/**
 * 특별 상인 출현 판정 — 매 정시(YYYY-MM-DD-HH)마다 결정론적 시드로 랜덤 등장/부재를 정한다.
 * 약 60% 시간대에 출현하며, 없을 때는 다음 정시까지 남은 시간을 안내한다.
 */
export function specialMerchantStatus(now = Date.now()): { present: boolean; leftMin: number; leftSec: number; hourKey: string } {
  const hourKey = merchantHourKey(new Date(now));
  let h = 2166136261;
  const key = `special-merchant-spawn:${hourKey}`;
  for (let i = 0; i < key.length; i += 1) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const roll = (h >>> 0) % 10;
  // 0~5 (60% 확률) 출현, 6~9 (40% 확률) 부재중
  const present = roll < 6;
  const leftMs = msUntilNextHour(now);
  return {
    present,
    leftMin: Math.floor(leftMs / 60_000),
    leftSec: Math.floor((leftMs % 60_000) / 1000),
    hourKey,
  };
}
