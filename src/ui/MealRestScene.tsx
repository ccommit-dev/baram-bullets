/**
 * 게르 식사 보상 연출 (2027-01-02, 사용자: "게르 식사시에 팝업말고 현재내 캐릭터와 펫 탈것 전체가 쉬는 애니메이션씐 추가") —
 * 식사하기를 누르면 글자 토스트(flash) 대신, 지금 장착한 캐릭터 · 펫 · 탈것이 모닥불 앞에 함께 쉬는 장면을 잠깐 보여 준다.
 * 새 그림 없이 있는 것만 쓴다(2027-01-02 사용자 선택): 캐릭터는 캐릭터 창과 같은 대기 시트(ui/charCard),
 * 펫 · 탈것은 목장 양 우리(herd/RanchPen)와 같은 선 자세 그림(public/ui/ranch) — 숨쉬듯 살짝 오르내리는 움직임만 코드로 더한다.
 */
import { useEffect, useRef, type CSSProperties } from "react";
import { assetUrl } from "../asset";
import { cardSheetFor } from "./charCard";
import { heroFrames } from "../titans/spriteAnim";
import "./mealRestScene.css";

// herd/RanchPen 의 같은 이름 함수와 같은 뜻(ui/ranch 그림 이름) — RanchPen 은 양 우리 전용이라 무겁게 나눠 불러와서(lazy) 여기선 따로 둔다
const RANCH_MOUNT_ART = new Set(["boar", "donkey", "horse", "capy", "bactrian", "ram", "deer", "bear", "panda", "yak", "camel", "ostrich", "argali", "wolf", "lion", "raptor", "drake", "goldhorse", "unicorn"]);
const RANCH_PET_ART = new Set(["slime", "goblin", "wolf", "ogre", "dragon", "boss", "cat", "frog", "fox", "penguin", "eaglechick", "skywolf", "lamb", "goatkid", "bankhar"]);
const ranchMountArt = (id: string) => `m-${RANCH_MOUNT_ART.has(id) ? id : "horse"}`;
const ranchPetArt = (id: string, stage = 0) => (!RANCH_PET_ART.has(id) ? "dog" : stage >= 1 ? `p-${id}-${stage >= 2 ? 3 : 2}` : `p-${id}`);

export function MealRestScene({ character, petId, petStage, mountId, text, onClose }: {
  character: string;
  petId: string;
  petStage: number;
  mountId: string;
  text: string;
  onClose: () => void;
}) {
  // onClose 가 부모(TitansGame) 리렌더마다 새 함수라 deps 에 넣으면 타이머가 2.8초 전에 계속 리셋된다 — ref 로 우회
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useEffect(() => {
    const t = window.setTimeout(() => onCloseRef.current(), 2800);
    return () => window.clearTimeout(t);
  }, []);
  const n = heroFrames("idle");
  return (
    <div className="meal-rest-overlay" onClick={onClose} role="button" aria-label="닫기">
      <div className="meal-rest-card" style={{ backgroundImage: `url(${assetUrl("ui/stage/lodge.webp")})` }}>
        <div className="meal-rest-figures">
          {mountId && <i className="meal-rest-mount" style={{ backgroundImage: `url(${assetUrl(`ui/ranch/${ranchMountArt(mountId)}.webp`)})` }} aria-hidden="true" />}
          <i className="meal-rest-hero" style={{ backgroundImage: `url(${cardSheetFor(character)})`, backgroundSize: `${n * 100}% 100%`, "--mrs-n": String(n) } as CSSProperties} aria-hidden="true" />
          {petId && <i className="meal-rest-pet" style={{ backgroundImage: `url(${assetUrl(`ui/ranch/${ranchPetArt(petId, petStage)}.webp`)})` }} aria-hidden="true" />}
        </div>
        <p className="meal-rest-text">🍲 {text}</p>
      </div>
    </div>
  );
}
