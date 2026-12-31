/// <reference types="vite/client" />

declare module "*.css" {
  const content: Record<string, string>;
  export default content;
}

interface ImportMetaEnv {
  readonly VITE_COMMUNITY_URL?: string;
  /** 플레이 구매 서버 검증 주소(Worker POST /iap/verify). 비어 있으면 검증하지 않는다 (payments/verify.ts · docs/PAYMENTS.md) */
  readonly VITE_IAP_VERIFY_URL?: string;
  /** 온라인(접속자 · 채팅 · 랭킹) 서버 — 사이트 빌드만 넣는다(src/online/config.ts) */
  readonly VITE_ONLINE_URL?: string;
  /** 운영 지표만 보낼 주소(스토어 빌드용 · 없으면 VITE_ONLINE_URL) */
  readonly VITE_ANALYTICS_URL?: string;
  /** "true" 면 QA 빌드 — CI 디버그 APK · GitHub Pages 데모. 출시 빌드는 비워 둔다 (progression/storage.ts QA_BUILD) */
  readonly VITE_QA_BUILD?: string;
  readonly VITE_TOSS_BUILD?: string;
  /** 토스 미니앱 보상형 광고 그룹 ID (앱인토스 콘솔 발급). 비어 있으면 토스에서도 광고 자리를 숨긴다 */
  readonly VITE_TOSS_AD_GROUP_ID?: string;
  /** 빌드 표기 "판 번호 · 커밋 날짜" — vite.config 가 define 으로 채운다(설정 메뉴 App BUILD_LABEL) */
  readonly VITE_BUILD_LABEL?: string;
  /** package.json 판 번호 — vite.config 가 define 으로 채운다(첫 화면 판 표기 · game/appUpdate) */
  readonly VITE_APP_VERSION?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
