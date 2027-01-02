/**
 * 언어 (2027-01-02, 사용자: "중국어 영어 로컬라이제이션") — 한국어 · English · 中文(简体).
 * 번역 라이브러리 없이 DICT 로만 — 기존 한글 문자열을 키로 그대로 쓴다(t("설정") 처럼 감싸면 끝, 컴포넌트를 새로 짜지 않아도 된다).
 * DICT 에 없는 문자열은 그대로 한국어로 나온다 — 번역은 화면을 조금씩 넓혀 간다(지금은 설정 메뉴).
 * 그림체 · 스킨 팩과 같은 방식(ui/artStyle): localStorage 에 두고, 바꾸면 다시 불러온다(읽어 둔 화면 문구가 섞이지 않게).
 */
export type Lang = "ko" | "en" | "zh";
const KEY = "dodgebullets:lang";
const ORDER: Lang[] = ["ko", "en", "zh"];
export const LANG_LABEL: Record<Lang, string> = { ko: "한국어", en: "English", zh: "中文" };

let cached: Lang | null = null;
export function getLang(): Lang {
  if (cached) return cached;
  let v: string | null = null;
  try { v = typeof localStorage !== "undefined" ? localStorage.getItem(KEY) : null; } catch { v = null; }
  cached = v === "en" || v === "zh" ? v : "ko";
  return cached;
}

export function setLang(lang: Lang, reload = true): void {
  try { localStorage.setItem(KEY, lang); } catch { /* 저장 못 하면 이번만 */ }
  cached = lang;
  if (reload && typeof location !== "undefined") location.reload();
}

export function nextLang(lang: Lang): Lang { return ORDER[(ORDER.indexOf(lang) + 1) % ORDER.length]; }

const DICT: Record<string, { en: string; zh: string }> = {
  "언어": { en: "Language", zh: "语言" },
  "기기 화면 문구를 이 언어로 바꿉니다": { en: "Changes the app's text to this language", zh: "将应用的文字切换为此语言" },
  "설정": { en: "Settings", zh: "设置" },
  "마이페이지": { en: "My Page", zh: "我的页面" },
  "내 정보 / 외형 / 환생": { en: "Info / Look / Rebirth", zh: "信息／外观／转生" },
  "사운드": { en: "Sound", zh: "声音" },
  "효과음과 배경 음악": { en: "Sound effects and background music", zh: "音效和背景音乐" },
  "스킬 · 재화 아이콘": { en: "Skill & currency icons", zh: "技能・货币图标" },
  "끄면 사냥 화면의 스킬 단추와 재화 줄을 숨깁니다": { en: "When off, hides the skill buttons and currency bar on the hunting screen", zh: "关闭后将隐藏狩猎画面的技能按钮和货币栏" },
  "더 보기": { en: "More", zh: "更多" },
  "빌드": { en: "Build", zh: "版本" },
  "스킬 칸 위치": { en: "Skill slot position", zh: "技能栏位置" },
  "왼쪽": { en: "Left", zh: "左侧" },
  "주인공 곁": { en: "Beside hero", zh: "角色旁" },
  "전투 중 스킬 버튼 자리": { en: "Where the skill buttons sit during combat", zh: "战斗中技能按钮的位置" },
  "그림체": { en: "Art style", zh: "画风" },
  "셀": { en: "Cel", zh: "赛璐璐" },
  "도트": { en: "Pixel", zh: "像素" },
  "스킨 팩이 없는 그림의 화풍": { en: "Art style used where no skin pack applies", zh: "没有皮肤包时使用的画风" },
  "사냥터 보기": { en: "Hunting view", zh: "狩猎视角" },
  "위에서": { en: "Top-down", zh: "俯视" },
  "옆에서": { en: "Side", zh: "侧视" },
  "위에서 보면 스틱으로 직접 움직여요": { en: "In top-down view you move directly with the stick", zh: "俯视视角下可直接用摇杆移动" },
  "스킨 팩": { en: "Skin pack", zh: "皮肤包" },
  "끔": { en: "Off", zh: "关" },
  "켬": { en: "On", zh: "开" },
  "누를 때마다 다음 그림 묶음": { en: "Tap to cycle to the next art pack", zh: "点按切换下一个图包" },
  "화려한 이펙트": { en: "Flashy effects", zh: "华丽特效" },
  "끄면 느린 기기에서 부드러워요": { en: "Turn off for smoother play on slow devices", zh: "关闭后在低性能设备上更流畅" },
  "외부 그림 · 음악 크레딧": { en: "External art & music credits", zh: "外部美术・音乐鸣谢" },
  "전체 화면": { en: "Fullscreen", zh: "全屏" },
  "주소창을 숨기고 넓게": { en: "Hide the address bar for more space", zh: "隐藏地址栏，画面更宽" },
  "화면 방향": { en: "Screen orientation", zh: "屏幕方向" },
  "자동 → 가로 → 세로": { en: "Auto → Landscape → Portrait", zh: "自动 → 横屏 → 竖屏" },
  "자동": { en: "Auto", zh: "自动" },
  "가로": { en: "Landscape", zh: "横屏" },
  "세로": { en: "Portrait", zh: "竖屏" },
  "게임 가이드": { en: "Game guide", zh: "游戏指南" },
  "진행법": { en: "How to play", zh: "玩法说明" },
  "처음이라면 여기부터": { en: "Start here if you're new", zh: "新手从这里开始" },
  "출석 이벤트": { en: "Attendance Event", zh: "出勤活动" },
  "30일": { en: "30 Days", zh: "30天" },
  "모험가 이벤트": { en: "Adventurer Event", zh: "冒险者活动" },
  "세이브 백업": { en: "Save Backup", zh: "存档备份" },
  "권장": { en: "Recommended", zh: "推荐" },
  "백업 안 함": { en: "Not Backed Up", zh: "未备份" },
  "기기를 바꿀 때 옮기는 코드": { en: "A code to move your save when switching devices", zh: "更换设备时用来转移存档的代码" },
  "앱으로 받기": { en: "Get the App", zh: "获取应用" },
  "세이브 백업 코드로 이어 합니다": { en: "Continue with your save-backup code", zh: "使用存档备份代码继续游戏" },
  "구매 복원": { en: "Restore Purchases", zh: "恢复购买" },
  "스토어": { en: "Store", zh: "商店" },
};

/** DICT 에 있는 한글 문자열만 현재 언어로 바꾼다 — 없으면 한국어 그대로(점진 번역) */
export function t(ko: string): string {
  const l = getLang();
  if (l === "ko") return ko;
  return DICT[ko]?.[l] ?? ko;
}
