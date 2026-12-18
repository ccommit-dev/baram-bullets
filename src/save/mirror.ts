/**
 * 동기 미러 키의 진짜 사본 쓰기 (2026-12-18) — save/keys 의 syncMirror 키(칸 성장)는 화면이 localStorage 를 바로 읽고 쓴다.
 * 네이티브 WebView 의 localStorage 는 OS 가 지울 수 있고, 백업은 storageGet 으로 읽으므로 같은 값을 storageSet 쪽에도 남긴다.
 * 키마다 마지막 값만 차례로 쓴다 — 빠르게 여러 번 저장해도 늦게 끝난 옛 쓰기가 새 값을 덮지 않는다.
 */
import { storageSet } from "../game/toss";

const pending = new Map<string, string>();
let flushing = false;

async function flush(): Promise<void> {
  flushing = true;
  try {
    while (pending.size > 0) {
      const [key, value] = pending.entries().next().value as [string, string];
      pending.delete(key);
      try { await storageSet(key, value); } catch { /* 다음 저장 때 다시 */ }
    }
  } finally {
    flushing = false;
  }
}

export function persistMirror(key: string, value: string): void {
  pending.set(key, value);
  if (!flushing) void flush();
}
