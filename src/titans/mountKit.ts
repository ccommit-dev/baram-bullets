import type { MountId } from "./mounts";
import type { TitanSkillId } from "./model";

/**
 * 탈것 고유 스킬 (2026-12-21, 사용자: "탑승했을때 펫트마다 고유 스킬 추가" · "몽골 기마궁술 스킬?") — 탄 탈것마다 하나, 캐릭터 고유 스킬처럼 쿨마다 저절로 나간다.
 * 피해는 탭 한 방(computeTapHit) × mult 를 hits 번. heal 은 대열 체력, war 는 공격 배율 버프(warSec 초).
 * 연출은 skillFx SEQ["m:<id>"] (위에서 보기). look 은 소리와 원소를 빌릴 슬롯 스킬이다.
 * 몽골 야생마 "기마 사법" 은 몽골 기마 궁수가 달리며 몸을 돌려 쏘던 사법(파르티아 사법)이고, 백마 "천마 연사" 가 그 위 단계다.
 * 세기는 캐릭터 고유 스킬(용기의 일격 10초 · ×4.5)의 절반 남짓 — 탈것 값(보석 30 · 60 · 100 · 200)이 오를수록 조금씩 세다.
 */
export type MountSkill = { name: string; cooldownSec: number; look: TitanSkillId; mult: number; hits?: number; heal?: number; war?: number; warSec?: number; desc: string };

export const MOUNT_SKILLS: Record<MountId, MountSkill> = {
  boar: { name: "엄니 돌진", cooldownSec: 14, look: "strike", mult: 5, desc: "앞줄을 들이받고 지나갑니다" },
  donkey: { name: "뒷발차기", cooldownSec: 13, look: "strike", mult: 4.5, desc: "뒷발로 앞줄을 걷어찹니다" },
  horse: { name: "기마 사법", cooldownSec: 12, look: "crit", mult: 2, hits: 3, desc: "달리며 몸을 돌려 화살 다섯 발을 쏩니다" },
  bactrian: { name: "사막 행군", cooldownSec: 16, look: "stoneGuard", mult: 3.5, heal: 0.08, desc: "쉬지 않고 걸으며 앞줄을 밀고 체력을 채웁니다" },
  capy: { name: "방울 쉼터", cooldownSec: 18, look: "stoneGuard", mult: 3, heal: 0.1, desc: "방울 소리에 숨을 고르며 체력을 채웁니다" },
  ram: { name: "뿔 박치기", cooldownSec: 14, look: "strike", mult: 5, desc: "뿔로 앞줄을 밀어냅니다" },
  deer: { name: "늑대 울음", cooldownSec: 18, look: "warcry", mult: 3, war: 1.1, warSec: 6, desc: "울음으로 6초 동안 공격이 오릅니다" },
  bear: { name: "곰 내려찍기", cooldownSec: 15, look: "meteor", mult: 7, desc: "뛰어올라 대상을 내려찍습니다" },
  panda: { name: "눈보라 할퀴기", cooldownSec: 14, look: "galeChain", mult: 2.5, hits: 3, desc: "둘레를 세 번 할큅니다" },
  yak: { name: "눈사태 돌진", cooldownSec: 15, look: "frostEdge", mult: 7, desc: "얼음을 뿌리며 들이받습니다" },
  camel: { name: "엄니 휩쓸기", cooldownSec: 15, look: "galeChain", mult: 2.5, hits: 3, desc: "긴 엄니로 둘레를 세 번 휩씁니다" },
  argali: { name: "큰뿔 박치기", cooldownSec: 14, look: "strike", mult: 6, desc: "말린 큰 뿔로 앞줄을 들이받아 밀어냅니다" },
  ostrich: { name: "뿔 들이받기", cooldownSec: 14, look: "meteor", mult: 8, desc: "넓은 뿔로 대상을 크게 들이받습니다" },
  wolf: { name: "백호 발톱", cooldownSec: 13, look: "voidFinish", mult: 3.5, hits: 3, desc: "가까운 셋을 발톱으로 할큅니다" },
  lion: { name: "설원 포효", cooldownSec: 16, look: "warcry", mult: 6, war: 1.12, warSec: 6, desc: "포효로 둘레를 치고 공격이 오릅니다" },
  raptor: { name: "뿔 연타", cooldownSec: 12, look: "crit", mult: 2.5, hits: 4, desc: "큰 뿔로 눈앞의 적을 네 번 들이받습니다" },
  drake: { name: "천마 연사", cooldownSec: 12, look: "crit", mult: 3, hits: 4, desc: "백마 위에서 금빛 화살을 두 번 쏟아붓습니다" },
  goldhorse: { name: "황금 발굽", cooldownSec: 14, look: "meteor", mult: 5, hits: 2, desc: "금빛 발굽으로 두 번 내려찍습니다" },
  unicorn: { name: "흑마 질주", cooldownSec: 16, look: "thunderLink", mult: 7, heal: 0.08, desc: "갈기를 휘날리며 앞줄을 가르고 체력도 채웁니다" },
};
