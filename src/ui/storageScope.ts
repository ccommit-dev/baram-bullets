/**
 * 사이트 세이브 분리 — 이 저장소의 GitHub Pages 사이트(ccommit-dev.github.io/baram-bullets/)는 원본 게임 사이트
 * (ccommit-dev.github.io/dodge-bullets/)와 **출처가 같아** localStorage 를 나눠 쓴다. 키가 같아(dodgebullets:*) 한쪽에서 놀면
 * 다른 쪽 세이브가 바뀐다. 그래서 하위 경로 빌드(BASE_URL ≠ "/", 곧 Pages 빌드)에서만 이 탭의 localStorage 키 앞에 접두를 붙인다.
 * 개발 서버 · 안드로이드 · 토스 빌드(BASE_URL "/")는 그대로 — 검사 스크립트가 심는 키도 그대로 맞는다.
 *
 * main.tsx 의 **첫 import** 여야 한다 — 다른 모듈이 맨 위에서 localStorage 를 읽기 전에 바꿔 둔다.
 */
// 테스트판(/baram-bullets/qa/, 2026-12-22)은 공개판과 출처가 같다. 테스트 재화 · 해금이 공개판 세이브에 섞이지 않게 접두를 따로 둔다
const PREFIX = import.meta.env.BASE_URL.endsWith("/qa/") ? "baram-bullets-qa/" : "baram-bullets/";

function install(): void {
  if (import.meta.env.BASE_URL === "/") return;
  let ls: Storage;
  try {
    if (typeof Storage === "undefined" || typeof localStorage === "undefined") return;
    ls = localStorage;
  } catch { return; }   // 저장소가 막힌 브라우저 — 원래 코드의 try/catch 가 그대로 처리한다
  const proto = Storage.prototype;
  const get = proto.getItem, set = proto.setItem, remove = proto.removeItem, keyAt = proto.key;
  const lengthDesc = Object.getOwnPropertyDescriptor(proto, "length");
  const rawLength = (s: Storage) => (lengthDesc?.get ? (lengthDesc.get.call(s) as number) : 0);
  const ownKeys = (s: Storage): string[] => {
    const out: string[] = [];
    for (let i = 0; i < rawLength(s); i += 1) { const k = keyAt.call(s, i); if (k !== null && k.startsWith(PREFIX)) out.push(k.slice(PREFIX.length)); }
    return out;
  };
  proto.getItem = function (this: Storage, key: string) { return get.call(this, this === ls ? PREFIX + key : key); };
  proto.setItem = function (this: Storage, key: string, value: string) { set.call(this, this === ls ? PREFIX + key : key, value); };
  proto.removeItem = function (this: Storage, key: string) { remove.call(this, this === ls ? PREFIX + key : key); };
  proto.key = function (this: Storage, index: number) { return this === ls ? ownKeys(this)[index] ?? null : keyAt.call(this, index); };
  const clear = proto.clear;
  proto.clear = function (this: Storage) { if (this === ls) for (const k of ownKeys(this)) remove.call(this, PREFIX + k); else clear.call(this); };
  if (lengthDesc?.get) Object.defineProperty(proto, "length", { ...lengthDesc, get(this: Storage) { return this === ls ? ownKeys(this).length : rawLength(this); } });
}

install();
export {};
