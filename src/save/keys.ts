/**
 * 저장 키 등록부 (2026-12-18) — 유저 저장은 키 하나가 아니라 여러 키에 흩어져 있다. 백업 내보내기 · 가져오기, 세이브 마이그레이션,
 * (나중의) 클라우드 백업이 모두 **이 목록 하나**를 본다. 예전에는 game/backup.ts 가 손으로 목록을 들고 있어서
 * 칸 성장(khan-growth)과 지금 쓰는 지갑 미러(coins:u3)가 빠졌고, 그 두 키는 백업으로 옮겨지지 않았다.
 *
 * 규칙 — 새 저장 키를 만들면 여기에 넣는다. scripts/verify-save-migration.mjs 가 src 의 `dodgebullets:…${…}` 키 틀을 모두 찾아
 * SAVE_KEYS · DEVICE_KEY_PREFIXES · SYSTEM_KEY_PREFIXES 어디에도 없으면 실패한다. docs/SAVE_MIGRATION.md
 */

export type SaveKeyDef = {
  /** 키 앞부분 — 뒤에 userHash 가 붙는다. 백업 데이터의 칸 이름도 이 앞부분이다(기기가 바뀌어도 그대로 옮기려고) */
  prefix: string;
  /**
   * 동기 API 가 localStorage 를 바로 읽고 쓰는 키. 진짜 사본은 storageSet 쪽(토스 Storage · 네이티브 Preferences)에 두고,
   * 부팅 때(save/runner prepareSave) localStorage 로 옮겨 놓는다. 쓰기는 save/mirror persistMirror 로 진짜 사본에도 남긴다
   */
  syncMirror?: boolean;
};

export const SAVE_KEYS: readonly SaveKeyDef[] = [
  { prefix: "dodgebullets:progression:v1:" },
  { prefix: "dodgebullets:titans:" },
  { prefix: "dodgebullets:forge:" },
  { prefix: "dodgebullets:khan-growth:", syncMirror: true },
  { prefix: "dodgebullets:attendance:v1:" },
  { prefix: "dodgebullets:events:v2:" },
  { prefix: "dodgebullets:highScore:" },
  { prefix: "dodgebullets:coins:u3:" },   // 지금 지갑 미러(진행도 sharedCoins 의 하한)
  { prefix: "dodgebullets:coins:u2:" },   // 은화 ÷10 전 미러 — 판 1 · 2 진행도를 바꿀 때 한 번 읽는다
  { prefix: "dodgebullets:coins:" },      // 예전 단위 미러 — 예전 백업을 되살릴 때 한 번 읽는다
  { prefix: "dodgebullets:shop:" },
  { prefix: "dodgebullets:beatCosmetics:" },
  { prefix: "dodgebullets:beatRpg:" },
  { prefix: "dodgebullets:beatUnlock:" },
];

export const SAVE_KEY_PREFIXES: readonly string[] = SAVE_KEYS.map((k) => k.prefix);

/** 기기에만 남는 화면 기억 · 성능 값 — 저장이 아니다(백업 · 마이그레이션 대상 아님) */
export const DEVICE_KEY_PREFIXES: readonly string[] = [
  "dodgebullets:upgrade-seen:",
  "dodgebullets:beat:freeRetry:",
  "dodgebullets:render-scale:",
  "dodgebullets:fx-wait:",
  "dodgebullets:hint:",   // 사냥터 처음 한 번 안내(스킬 준비 · 집중) 본 기억 — TitansGame hintSeen
  "dodgebullets:sheep-run:v1:",
  "dodgebullets:rift-room-pending:",   // 끝나기 전 차원 균열 판(2026-12-30, events/riftRoom) — 다음 실행에 참가 보상으로 정산하고 지운다. 판 하나짜리 임시 값이라 백업하지 않는다
  "dodgebullets:store-cta:v1:",   // 웹 판 Play 설치 권유 본 기억 · 처음 들어온 길(2026-12-30, marketing/storeLink)   // 황금 양 잡기 하루 한 번 표시(2026-12-28) — 잃어도 그날 한 번 더 열릴 뿐
  "dodgebullets:ranch-care:v1:", // 목장 인터랙티브 돌보기 상태(먹이·털갈이·오물·기분, 2026-12-31)
  "dodgebullets:stage-diff:v1:", // 스테이지 난이도(일반/어려움, 2026-12-31)
  "dodgebullets:vip:v1:",        // VIP 누적 결제·보상 수령 상태(2026-12-31)
  "dodgebullets:camp-hunt-pos:v1", // 목장 실시간 사냥 창(PIP) 드래그 위치 기억(2026-12-31)
  "dodgebullets:backup-exported:", // 이 기기에서 백업 코드를 만든 적 있는지(save/backupNudge, 2027-01-02) — 기기별 기억이라 백업 대상 아님
];

/** 마이그레이션이 쓰는 키 — 저장 판 번호와 이전 직전 사본 */
export const SAVE_META_PREFIX = "dodgebullets:save-meta:";
export const SAVE_SNAPSHOT_PREFIX = "dodgebullets:save-snapshot:";
/** Play 게임즈 저장 칸과 이 기기의 연결(save/playCloud) — 기기에만 남긴다. 백업에 들어가면 다른 기기가 남의 칸을 자기 것으로 여긴다 */
export const PLAY_CLOUD_PREFIX = "dodgebullets:play-cloud:";
export const SYSTEM_KEY_PREFIXES: readonly string[] = [SAVE_META_PREFIX, SAVE_SNAPSHOT_PREFIX, PLAY_CLOUD_PREFIX];
