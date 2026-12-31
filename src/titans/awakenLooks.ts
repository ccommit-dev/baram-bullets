// 캐릭터마다 다른 변신(2026-12-31, 사용자: "변신시에 리소스가 조금 변하면 더좋겠어 이펙트만 말고, 단 캐릭터별로 각각 변신이 달라야 킥일거같어")
//
// 각성(topdown/sim awaken)의 수치 · 시간은 그대로 두고 겉모습만 캐릭터마다 가른다.
//   name · finishName — 변신 이름과 마무리 일격 이름(화면 글자 · 피해 숫자 꼬리표)
//   rgb               — 빛 고리 · 알갱이 · 번쩍임 색
//   hue · hair        — 변신한 동안 몸 그림을 다시 칠하는 색(0 ~ 360). 옷 · 갑옷은 hue, 머리카락 같은 어두운 곳은 hair 로 물든다(살빛 · 외곽선은 그대로, topdown/TopdownField awakenSheet)
//   그림              — 몸 뒤에 서는 수호 형상 public/titans/awaken/<id>.webp (나노바나나 3 · scripts/retro/nb-fb1231.mjs)
// 신수 백호를 타고 있으면 지금처럼 백호 빙의(sim AWAKEN_FORM.baekho)가 이긴다.
import type { CharacterSkinId } from "./anim";

export type AwakenLook = { name: string; finishName: string; rgb: string; hue: number; hair: number };

export const AWAKEN_LOOKS: Record<CharacterSkinId, AwakenLook> = {
  default: { name: "칸 각성", finishName: "칸의 일격", rgb: "255,214,90", hue: 44, hair: 50 },
  obsidian: { name: "흑요 마신 강림", finishName: "마신의 일격", rgb: "178,128,255", hue: 268, hair: 285 },
  dawn: { name: "새벽 봉황 현신", finishName: "봉황의 날갯짓", rgb: "255,170,120", hue: 18, hair: 340 },
  ember: { name: "불꽃 사자 현신", finishName: "화염 사자후", rgb: "255,112,60", hue: 12, hair: 40 },
  frost: { name: "서리 학 현신", finishName: "서리 날개", rgb: "150,222,255", hue: 196, hair: 210 },
  fox: { name: "구미호 현신", finishName: "아홉 꼬리 화살", rgb: "255,182,80", hue: 30, hair: 5 },
  crimson: { name: "진홍 사자 강림", finishName: "사자의 일격", rgb: "255,84,92", hue: 355, hair: 20 },
  storm: { name: "뇌운 까마귀 강림", finishName: "천둥 깃", rgb: "190,172,255", hue: 252, hair: 200 },
  shadow: { name: "그림자 늑대 빙의", finishName: "그림자 송곳니", rgb: "110,232,212", hue: 172, hair: 190 },
  azure: { name: "청금 용 강림", finishName: "청룡의 숨결", rgb: "92,172,255", hue: 214, hair: 190 },
  rose: { name: "장미 수호 현신", finishName: "가시 방패 강타", rgb: "255,132,182", hue: 334, hair: 350 },
  jade: { name: "비취 사슴 현신", finishName: "비취 뿔 화살", rgb: "122,240,172", hue: 146, hair: 120 },
  yisunsin: { name: "거북선의 혼", finishName: "학익진 일제 포격", rgb: "102,222,232", hue: 186, hair: 200 },
  tokugawa: { name: "쇼군의 투구", finishName: "천하 일통의 창", rgb: "255,172,62", hue: 32, hair: 20 },
  eaglehunter: { name: "금빛 독수리 빙의", finishName: "독수리 급강하", rgb: "255,226,132", hue: 48, hair: 30 },
  khanguard: { name: "철벽 야크 강림", finishName: "야크 돌진창", rgb: "202,216,236", hue: 214, hair: 220 },
  khatun: { name: "카툰의 봉황관", finishName: "봉황관 참격", rgb: "255,92,132", hue: 344, hair: 44 },
  windmage: { name: "회오리 정령 강림", finishName: "회오리 낙하", rgb: "162,255,222", hue: 160, hair: 175 },
  hordegen: { name: "황금 군마 강림", finishName: "군마 돌격", rgb: "255,206,72", hue: 46, hair: 28 },
  moonarcher: { name: "초승달 부엉이 빙의", finishName: "달빛 관통", rgb: "202,212,255", hue: 232, hair: 250 },
  skygeneral: { name: "천상 기린 강림", finishName: "기린의 뿔", rgb: "255,242,192", hue: 52, hair: 190 },
  skyshaman: { name: "텡그리의 북", finishName: "하늘 북소리", rgb: "142,192,255", hue: 220, hair: 280 },
  herder: { name: "큰뿔 숫양 현신", finishName: "숫양 박치기", rgb: "255,240,202", hue: 40, hair: 30 },
  spearling: { name: "멧돼지 용맹", finishName: "멧돼지 돌진", rgb: "255,162,92", hue: 22, hair: 12 },
  wolfscout: { name: "푸른 늑대 빙의", finishName: "푸른 송곳니", rgb: "122,182,255", hue: 212, hair: 222 },
  herbshaman: { name: "약초 정령 현신", finishName: "꽃비 내림", rgb: "152,255,142", hue: 112, hair: 96 },
  blackbanner: { name: "흑기 군령 강림", finishName: "흑기 돌파", rgb: "232,64,64", hue: 0, hair: 280 },
  stargazer: { name: "북두칠성 강림", finishName: "일곱 별 낙하", rgb: "255,250,172", hue: 56, hair: 236 },
  caravan: { name: "사막 낙타 현신", finishName: "모래 폭풍 창", rgb: "242,202,142", hue: 34, hair: 24 },
  gwonyul: { name: "백두 호랑이 강림", finishName: "호랑이 포효", rgb: "255,152,52", hue: 26, hair: 14 },
  qijiguang: { name: "남해 교룡 강림", finishName: "교룡 참", rgb: "72,222,202", hue: 170, hair: 200 },
  goldarrow: { name: "황금 화살비", finishName: "태양 화살", rgb: "255,222,62", hue: 50, hair: 36 },
  zhugeliang: { name: "백우선 팔진", finishName: "팔진도", rgb: "222,255,242", hue: 160, hair: 200 },
  yukimura: { name: "붉은 육문전", finishName: "진홍 십자창", rgb: "255,72,52", hue: 6, hair: 356 },
};

const FALLBACK = AWAKEN_LOOKS.default;
export function awakenLookOf(character: string): AwakenLook {
  return (AWAKEN_LOOKS as Record<string, AwakenLook>)[character] ?? FALLBACK;
}

/** 변신한 몸 색 — 한 점(r, g, b 0 ~ 255)을 다시 칠한다. 살빛 · 짙은 외곽선 · 거의 흰 곳은 그대로 두고, 나머지는 밝기를 살린 채 hue(어두운 곳은 hair)로 물들인다.
 *  사냥 화면(canvas)과 미리보기 굽기(scripts)가 같은 식을 쓰도록 순수 함수로 둔다 */
export function awakenTint(r: number, g: number, b: number, look: Pick<AwakenLook, "hue" | "hair">): [number, number, number] {
  const mx = Math.max(r, g, b) / 255, mn = Math.min(r, g, b) / 255, l = (mx + mn) / 2, d = mx - mn;
  if (l < 0.13) return [r, g, b];
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (d !== 0) { const R = r / 255, G = g / 255, B = b / 255; h = mx === R ? ((G - B) / d) % 6 : mx === G ? (B - R) / d + 2 : (R - G) / d + 4; h = (h * 60 + 360) % 360; }
  // 살빛(주황 ~ 살구, 밝고 덜 진한 곳)은 얼굴 · 손이라 그대로
  if (h >= 14 && h <= 36 && s >= 0.4 && l >= 0.6 && l <= 0.9) return [r, g, b];
  if (l > 0.93 && s < 0.2) return [r, g, b];
  const dark = l < 0.4, nl = Math.min(0.94, dark ? l * 1.12 + 0.03 : l * 0.94 + 0.07);
  // 노랑은 어두워지면 올리브로 보인다 — 금빛 계열은 어두울수록 주황 쪽으로 돌려 금 · 구리로 읽히게
  let nh = dark ? look.hair : look.hue;
  if (nh > 34 && nh < 70 && nl < 0.62) nh -= (0.62 - nl) * 60;
  const ns = Math.min(1, dark ? 0.55 + s * 0.3 : 0.62 + s * 0.38);
  const c = (1 - Math.abs(2 * nl - 1)) * ns, x = c * (1 - Math.abs(((nh / 60) % 2) - 1)), m = nl - c / 2, k = Math.floor(nh / 60) % 6;
  const [R, G, B] = k === 0 ? [c, x, 0] : k === 1 ? [x, c, 0] : k === 2 ? [0, c, x] : k === 3 ? [0, x, c] : k === 4 ? [x, 0, c] : [c, 0, x];
  return [Math.round((R + m) * 255), Math.round((G + m) * 255), Math.round((B + m) * 255)];
}
