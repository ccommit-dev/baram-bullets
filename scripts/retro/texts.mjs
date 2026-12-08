// 산골 마을 이름표 — 게임 안 이름(왼쪽)을 팩이 켜졌을 때 바꿔 부른다. 문장은 통째로(조사가 어긋나지 않게), 이름은 낱말로.
import { BOSSES, CAST } from "./creatures.mjs";
import { VENDOR } from "./vendor-monsters.mjs";
export const WORLD = {
  // 사냥터 다섯 곳
  "새벽 초원": "물안골 어귀", "그림자 숲": "안개솔숲", "붉은 폐허": "돌탑고개", "용암 협곡": "숯가마재", "심연의 성": "달못 벼랑",
  // 성문 방어 장
  "달빛 숲": "안개솔숲", "왕실 폐허": "돌탑고개",
  // 직업 — 수습 칭호 자리
  "수습 모험가": "수습 마을지기",
  // 펫
  "아기 슬라임": "아기 박둥이", "꼬마 고블린": "꼬마 옹기게", "아기 늑대": "아기 싸리여우", "꼬마 설인": "꼬마 맷돌거북", "새끼 용": "새끼 노을잉어", "타이탄의 그림자": "큰잉어의 그림자",
  // 몬스터 이름은 받은 도트 그림에 맞춘 이름(vendor-monsters.mjs VENDOR name)으로 — 아래 texts() 가 잇는다
};
/** 그림 id → 원래 이름(bestiary.ts 에서 읽는다) 과 새 이름을 잇는다 */
export function texts(bestiarySrc) {
  const out = { ...WORLD };
  for (const m of bestiarySrc.matchAll(/\{ art: "([\w-]+)", name: "([^"]+)" \}/g)) { const n = VENDOR[m[1]] ? VENDOR[m[1]].name : (CAST[m[1]] ?? BOSSES[m[1]])?.[0]; if (n && n !== m[2]) out[m[2]] = n; }
  return out;
}
