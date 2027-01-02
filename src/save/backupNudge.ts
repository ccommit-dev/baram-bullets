/**
 * 백업 유도 (2027-01-02) — 토스 · 웹은 자동 클라우드 저장이 없어서(save/playCloud 는 android · ios 전용),
 * 기기를 바꾸거나 앱 · 미니앱을 지우면 진행이 그대로 사라진다. 한 번도 백업 코드를 만든 적 없는 기기의
 * 설정 메뉴에는 "권장" 대신 더 눈에 띄는 배지를 보여준다(App.tsx). 키는 기기별 기억이라 백업 대상이 아니다
 * (save/keys DEVICE_KEY_PREFIXES 에 등록).
 */
const PREFIX = "dodgebullets:backup-exported:";

export function markBackupExported(userHash: string): void {
  try { localStorage.setItem(PREFIX + userHash, String(Date.now())); } catch { /* 저장 못 해도 다음에 또 권하면 된다 */ }
}

export function hasExportedBackup(userHash: string): boolean {
  try { return localStorage.getItem(PREFIX + userHash) !== null; } catch { return false; }
}
