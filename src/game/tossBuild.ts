/** 앱인토스 번들로 빌드했나 (scripts/toss-build.mjs 가 VITE_TOSS_BUILD=true 로 굽는다). 토스판은 번들 크기 때문에 기본 스킨 팩이 대신하는 원래 그림을 뺀다(scripts/toss-slim.mjs) → 팩을 끌 수 없다 */
export const TOSS_BUILD = import.meta.env?.VITE_TOSS_BUILD === "true";
