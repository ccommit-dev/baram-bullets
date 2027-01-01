/**
 * 햅틱 (2026-10-01) — 2D 모바일 게임의 손맛. 안드로이드 WebView·크롬은 navigator.vibrate 를 지원하고,
 * iOS 사파리·데스크톱은 조용히 무시한다. 소리와 별개로 항상 켜져 있다 (설정은 OS 진동 설정을 따른다).
 *   tap     버튼을 누를 때 (짧게)
 *   press   사냥 화면 구르기 · 각성처럼 노리고 누르는 큰 단추 (30ms, 2026-12-28 12/23 손맛 피드백 2)
 *   hit     피격·성문 피해
 *   heavy   방어막 붕괴·보스 격파
 *   success 클리어·보상
 *   fail    사망
 *
 * iOS 네이티브 앱(2027-01-02, 사용자: "손 컨트롤 신경쓰고 싶어") — navigator.vibrate 는 iOS 사파리·WKWebView에 없어
 * 지금까지 iOS 앱은 손맛 진동이 전혀 없었다. @capacitor/haptics(Taptic Engine)를 네이티브일 때만 동적으로 불러 쓴다 —
 * 웹·앱인토스는 그대로 navigator.vibrate(game/native.ts와 같은 원칙: 동적 import + try/catch 가드).
 */
export type HapticKind = "tap" | "press" | "hit" | "heavy" | "success" | "fail";

const PATTERN: Record<HapticKind, number | number[]> = {
  tap: 8,
  press: 30,
  hit: 28,
  heavy: [45, 30, 70],
  success: [18, 40, 18, 40, 36],
  fail: [60, 40, 60],
};

type HapticsModule = typeof import("@capacitor/haptics");
let nativeHaptics: HapticsModule | null | undefined;
async function loadNativeHaptics(): Promise<HapticsModule | null> {
  if (nativeHaptics !== undefined) return nativeHaptics;
  try {
    const { isNativePlatform } = await import("../game/native");
    nativeHaptics = isNativePlatform() ? await import("@capacitor/haptics") : null;
  } catch {
    nativeHaptics = null;
  }
  return nativeHaptics;
}
if (typeof window !== "undefined") void loadNativeHaptics();   // 미리 불러 둬 첫 탭이 늦게 울리지 않게

const NATIVE_IMPACT: Partial<Record<HapticKind, "Light" | "Medium" | "Heavy">> = { tap: "Light", press: "Medium", hit: "Medium", heavy: "Heavy" };
const NATIVE_NOTIFY: Partial<Record<HapticKind, "Success" | "Error">> = { success: "Success", fail: "Error" };

export function haptic(kind: HapticKind = "tap"): void {
  if (nativeHaptics) {
    const { Haptics, ImpactStyle, NotificationType } = nativeHaptics;
    const imp = NATIVE_IMPACT[kind];
    if (imp) { void Haptics.impact({ style: ImpactStyle[imp] }).catch(() => undefined); return; }
    const notif = NATIVE_NOTIFY[kind];
    if (notif) { void Haptics.notification({ type: NotificationType[notif] }).catch(() => undefined); return; }
    return;
  }
  if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return;
  try { navigator.vibrate(PATTERN[kind]); } catch { /* 지원하지 않는 환경 */ }
}

let installed = false;
/** 모든 버튼의 pointerdown 에 짧은 진동 — 개별 핸들러에 넣지 않아도 앱 전체가 같은 손맛을 낸다. data-no-haptic 으로 뺀다 */
export function installTapHaptics(): void {
  if (installed || typeof document === "undefined") return;
  installed = true;
  document.addEventListener("pointerdown", (e) => {
    const target = e.target as HTMLElement | null;
    const button = target?.closest?.("button");
    if (!button || button.hasAttribute("disabled") || button.hasAttribute("data-no-haptic")) return;
    haptic("tap");
  }, { passive: true, capture: true });
}
