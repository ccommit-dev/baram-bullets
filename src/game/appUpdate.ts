/**
 * 스토어 새 판 알림 (2026-12-31 사용자 "게임 버전을 맨처음 진입 ui 우측하단에 명시해주고 최신버전이 아니라면 안드로이드/ios 앱으로 바로 이동하는 버튼").
 *
 * 비교 기준은 스토어에 실제로 올라간 판이다. Pages 웹 판은 main 에 올리자마자 바뀌어 심사 중인 판까지 "새 판"으로 보이기 때문에 쓰지 않는다.
 *   android  Play 인앱 업데이트 API(@capawesome/capacitor-app-update) — Play 가 아는 최신 versionCode
 *   ios      App Store 조회(itunes lookup, bundleId) — 최신 판 번호와 앱 번호(trackId). 아직 스토어에 없으면 결과가 비어 단추가 뜨지 않는다
 *   웹 · 토스 늘 최신이라 묻지 않는다
 * 응답 없이 멈추는 브리지가 있었으니(payments/environment 머리말) 끝까지 기다리지 않는다.
 */
import { isNativePlatform, nativePlatformName } from "./native";

export const APP_VERSION = import.meta.env.VITE_APP_VERSION ?? "0.0.0";
const BUNDLE_ID = "com.ccommit.barambullets";
const TIMEOUT_MS = 8000;

export type StoreUpdate = { version: string; open: () => Promise<void> };

/** "0.1.10" > "0.1.9" — 숫자 칸마다 비교 */
export function newerVersion(a: string, b: string): boolean {
  const pa = a.split(".").map((n) => parseInt(n, 10) || 0), pb = b.split(".").map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d) return d > 0;
  }
  return false;
}

/** 안드로이드 versionCode(major*10000 + minor*100 + patch, android/app/build.gradle) → "major.minor.patch" */
export function versionFromCode(code: number): string {
  return `${Math.floor(code / 10000)}.${Math.floor(code / 100) % 100}.${code % 100}`;
}

function withTimeout<T>(p: Promise<T>): Promise<T | null> {
  return Promise.race([p, new Promise<null>((r) => window.setTimeout(() => r(null), TIMEOUT_MS))]);
}

async function checkAndroid(): Promise<StoreUpdate | null> {
  const { AppUpdate, AppUpdateAvailability } = await import("@capawesome/capacitor-app-update");
  const info = await AppUpdate.getAppUpdateInfo();
  const code = Number(info.availableVersionCode);
  if (info.updateAvailability !== AppUpdateAvailability.UPDATE_AVAILABLE || !Number.isFinite(code)) return null;
  const version = versionFromCode(code);
  if (!newerVersion(version, APP_VERSION)) return null;
  return { version, open: () => AppUpdate.openAppStore() };
}

async function checkIos(): Promise<StoreUpdate | null> {
  // fetch 는 itunes 가 CORS 를 주지 않아 막힌다 — 네이티브 HTTP 로 묻는다
  const { CapacitorHttp } = await import("@capacitor/core");
  const res = await CapacitorHttp.get({ url: `https://itunes.apple.com/lookup?bundleId=${BUNDLE_ID}&country=kr&t=${Date.now()}` });
  const data = (typeof res.data === "string" ? JSON.parse(res.data) : res.data) as { results?: { version?: string; trackId?: number }[] };
  const hit = data.results?.[0];
  if (!hit?.version || !hit.trackId || !newerVersion(hit.version, APP_VERSION)) return null;
  const appId = String(hit.trackId);
  return {
    version: hit.version,
    open: async () => { const { AppUpdate } = await import("@capawesome/capacitor-app-update"); await AppUpdate.openAppStore({ appId }); },
  };
}

/** 스토어에 이 앱보다 새 판이 있으면 그 판과 스토어 여는 함수. 없거나 모르면 null */
export async function checkStoreUpdate(): Promise<StoreUpdate | null> {
  if (!isNativePlatform()) return null;
  try {
    const p = nativePlatformName();
    return await withTimeout(p === "ios" ? checkIos() : p === "android" ? checkAndroid() : Promise.resolve(null));
  } catch {
    return null;   // Play 가 없는 기기 · 오프라인 · 스토어 미등록
  }
}
