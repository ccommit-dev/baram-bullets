import type { ShoulderId } from "../progression/model";
import { ALLIES_ON } from "../progression/contentCut";

export const SHOULDER_DEFINITIONS: Record<ShoulderId, { name:string; grade:"normal"|"rare"|"epic"|"legendary"; effect:string; color:string }> = {
  scout:{name:"정찰 견갑",grade:"normal",effect:"초원 수비전 이동·회피 보조",color:"#94a3b8"},
  shadow:{name:"그림자 견갑",grade:"rare",effect:"피버 치명타·기습 강화",color:"#3b82f6"},
  ogre:{name:"오우거 견갑",grade:"epic",effect:ALLIES_ON ? "방어 후 반격·동료 피해 강화" : "방어 후 반격 강화",color:"#a855f7"},
  dragon:{name:"용린 견갑",grade:"legendary",effect:"화염 공명·스킬 피해 강화",color:"#f59e0b"},
  // 돌파 보급(2027-01-02) 전용 신규 디자인 — 용린(금빛 비늘)과 짝을 이루는 진홍 송곳니 견갑
  fang:{name:"용아 견갑",grade:"legendary",effect:"연속 공격·치명타 강화",color:"#dc2626"},
};
