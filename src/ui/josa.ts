/**
 * 한국어 조사 붙이기 (2026-12-18 QA 평가: "지팡이을" 같은 조사 오류) — 낱말 끝 글자의 받침으로 고른다.
 * josa("지팡이", "을/를") → "지팡이를" · josa("검", "은/는") → "검은" · "으로/로" 는 ㄹ 받침이면 "로"
 */
export function josa(word: string, pair: "을/를" | "이/가" | "은/는" | "과/와" | "으로/로"): string {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  const has = code >= 0 && code <= 11171 ? code % 28 : 0;
  const [withBatchim, without] = pair.split("/");
  if (pair === "으로/로") return word + (has && has !== 8 ? withBatchim : without);
  return word + (has ? withBatchim : without);
}
