/**
 * 플레이어블 캐릭터 고르기 — 마이페이지와 아래 메뉴 "캐릭터" 탭(2026-12-09, 사용자: "캐릭터 변경 탭이 없어 · 동료 왼쪽에")이 같이 쓴다.
 * 테스트 모드(QA 빌드 · 전부 해금)는 안 산 캐릭터도 입어 본다 — 소유는 주지 않아 패시브는 산 것만(progression/idle.ts).
 * 가진 캐릭터는 누르면 바로 장착, 보석 캐릭터는 두 번 눌러 산다(첫 번은 값 안내). 실결제 상품이 아니라 환불 회수 대상이 아니다.
 */
import { useState } from "react";
import { CHARACTER_GEM_COST, CHARACTER_LABEL, CHARACTER_SKINS, sheetFor, type CharacterSkinId } from "../titans/anim";
import { heroFrames } from "../titans/spriteAnim";
import type { CharacterProgress } from "../progression/model";
import { updateCharacterProgress } from "../progression/storage";
import { characterPerk } from "./characterPerk";
import { qaUnlockOpen } from "../progression/qaUnlock";
import "./characterTab.css";

export function CharacterPicker({ progress, userHash, onChange, onMessage }: {
  progress: CharacterProgress;
  userHash: string;
  onChange: (next: CharacterProgress) => void;
  onMessage: (msg: string) => void;
}) {
  const [confirmChar, setConfirmChar] = useState<CharacterSkinId | null>(null);
  const pick = (skin: CharacterSkinId) => {
    const owned = skin === "default" || progress.ownedCharacters.includes(skin) || qaUnlockOpen();
    if (owned) {
      setConfirmChar(null);
      if (progress.activeCharacter === skin) { onMessage(`${CHARACTER_LABEL[skin]} 장착 중`); return; }
      void updateCharacterProgress(userHash, (current) => ({ ...current, activeCharacter: skin })).then((next) => { onChange(next); onMessage(`${CHARACTER_LABEL[skin]} 장착`); });
      return;
    }
    const gemCost = CHARACTER_GEM_COST[skin];
    if (gemCost === undefined) { onMessage("보석 상점에서 구매할 수 있는 캐릭터입니다."); return; }
    if (progress.redGems < gemCost) { onMessage(`보석 ${gemCost}개가 필요합니다 (보유 ${progress.redGems}개)`); return; }
    if (confirmChar !== skin) { setConfirmChar(skin); onMessage(`${CHARACTER_LABEL[skin]} — 보석 ${gemCost}개. 한 번 더 누르면 구매합니다`); return; }
    setConfirmChar(null);
    void updateCharacterProgress(userHash, (current) =>
      current.ownedCharacters.includes(skin) || current.redGems < gemCost ? current : { ...current, redGems: current.redGems - gemCost, ownedCharacters: [...current.ownedCharacters, skin], activeCharacter: skin },
    ).then((next) => { onChange(next); onMessage(next.ownedCharacters.includes(skin) ? `${CHARACTER_LABEL[skin]} 구매 · 장착` : "보석이 부족합니다"); });
  };
  return (
    <div className="character-skin-row">
      {CHARACTER_SKINS.map((skin) => {
        const owned = skin === "default" || progress.ownedCharacters.includes(skin) || qaUnlockOpen();
        const active = progress.activeCharacter === skin;
        return (
          <button key={skin} type="button" className={`character-skin-chip ${active ? "active" : ""} ${owned ? "" : "locked"}`} data-skin={skin} aria-pressed={active} onClick={() => pick(skin)}>
            {/* 캐릭터 썸네일 — 대기 시트 1프레임. 판(정사각)에 시트를 바로 깔면 옆 칸이 비쳐(도트 주인공은 칸 끝까지 그림) 칸 하나 크기 틀을 안에 둔다 */}
            <i className="skin-thumb" aria-hidden="true"><i className="skin-thumb-cell" style={{ backgroundImage: `url(${sheetFor(skin, "idle")})`, backgroundSize: `${heroFrames("idle") * 100}% 100%` }} /></i>
            <b>{CHARACTER_LABEL[skin]}</b>
            <small>
              {active ? "장착 중" : [owned ? characterPerk(skin) || "패시브 없음" : "", owned ? "" : CHARACTER_GEM_COST[skin] !== undefined ? `보석 ${CHARACTER_GEM_COST[skin]}` : "미보유"].filter(Boolean).join(" · ")}
            </small>
          </button>
        );
      })}
    </div>
  );
}
