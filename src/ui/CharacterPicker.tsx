/**
 * 플레이어블 캐릭터 고르기 — 마이페이지 · 아래 메뉴 "캐릭터" 탭 · 상점(보석 캐릭터)이 같이 쓴다(2026-12-09).
 * 얻는 길은 titans/anim.ts CHARACTER_ACQUIRE — 실결제(상점 상품) · 보석 구매(두 번 눌러) · 뽑기 · 콘텐츠 해금(조건을 채우면 눌러 받기).
 * 테스트 모드(QA 빌드 · 전부 해금)는 안 산 캐릭터도 입어 본다 — 소유는 주지 않아 패시브는 산 것만(progression/idle.ts).
 */
import { useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { CHARACTER_ACQUIRE, CHARACTER_LABEL, CHARACTER_SKINS, type CharacterSkinId } from "../titans/anim";
import { cardSheetFor } from "./charCard";
import { heroFrames } from "../titans/spriteAnim";
import type { CharacterProgress } from "../progression/model";
import { updateCharacterProgress } from "../progression/storage";
import { characterPerk, characterUnique } from "./characterPerk";
import { qaUnlockOpen } from "../progression/qaUnlock";
import { GachaFx, SteppeSigil } from "./GachaFx";
import { CloseX } from "./CloseX";
import { sfxRelicReveal, sfxRelicSummon } from "./sfx";
import { CHARACTER_GACHA_COST, CHARACTER_GACHA_COST_10, CHARACTER_GACHA_REFUND, CHARACTER_TIER, GACHA_POOL, type GachaTier, applyGacha, applyGachaTen, byTier, gachaRate, gachaTier, ownsCharacter, rollCharacterGacha, unlockStatus } from "../titans/characterUnlock";
import { charLevelOf } from "../titans/characterLevel";
import { formatPower } from "./powerFormat";
import "./characterTab.css";

type Props = {
  progress: CharacterProgress;
  userHash: string;
  onChange: (next: CharacterProgress) => void;
  onMessage: (msg: string) => void;
  /** 이 캐릭터만 보인다(상점의 보석 캐릭터 줄) */
  only?: readonly CharacterSkinId[];
  /** 실결제 캐릭터를 누르면 상점으로 */
  onOpenShop?: () => void;
  /** 이 캐릭터를 장착했을 때 통합 전투력(계산 단위) — 주면 가진 캐릭터 칩에 전투력을 적는다(아래 메뉴 캐릭터 탭, 2026-12-21) */
  powerOf?: (skin: CharacterSkinId) => number;
};

/** 캐릭터 썸네일 — 대기 시트 1프레임. 판(정사각)에 시트를 바로 깔면 옆 칸이 비쳐(도트 주인공은 칸 끝까지 그림) 칸 하나 크기 틀을 안에 둔다 */
function Thumb({ skin }: { skin: CharacterSkinId }) {
  const style: CSSProperties = { backgroundImage: `url(${cardSheetFor(skin)})`, backgroundSize: `${heroFrames("idle") * 100}% 100%` };
  return <i className="skin-thumb" aria-hidden="true"><i className="skin-thumb-cell" style={style} /></i>;
}

/** 뽑기 판 캐릭터 — 아이콘 상자 없이 온몸 도트가 대기 동작으로 숨 쉰다(2026-12-11, 사용자 피드백 5 "캐릭터 아이콘은 없애고 · 애니메이션") */
function Figure({ skin }: { skin: CharacterSkinId }) {
  const n = heroFrames("idle");
  const style = { backgroundImage: `url(${cardSheetFor(skin)})`, backgroundSize: `${n * 100}% 100%`, "--cg-n": String(n) } as CSSProperties;
  return <i className="cg-figure" aria-hidden="true"><i style={style} /></i>;
}

/** 안 가진 캐릭터를 눌렀을 때 알림에 붙는 패시브 · 고유 스킬 (2026-12-09) — 사기 전에 무엇이 붙는지 보인다 */
const kitLine = (skin: CharacterSkinId) => `패시브 ${characterPerk(skin)} / 고유 스킬 ${characterUnique(skin).name}`;
/** 안 가진 캐릭터 칩 아래 한 줄 — 얻는 길 */
// 뽑기 판(GACHA_POOL)에도 든 보석 · 해금 캐릭터가 한 길만 적혀 "상점 상품인데 뽑기에 있다"로 엇갈려 보였다(2026-12-18 QA 평가) — 뽑기 확률을 함께
function sourceLine(skin: CharacterSkinId, p: CharacterProgress): string {
  const a = CHARACTER_ACQUIRE[skin];
  // 칸이 좁아 "상점 · 보석 60 · 뽑기 8%" 가 둘째 줄을 "·" 로 시작했다(2026-12-21 플레이 점검) — 길은 " / " 로 가른다
  const draw = a.kind !== "gacha" && GACHA_POOL.some((g) => g.id === skin) ? ` / 뽑기 ${gachaRate(skin)}%` : "";
  if (a.kind === "gems") return `보석 ${a.cost}${draw}`;
  if (a.kind === "paid") return "상점 상품";
  if (a.kind === "gacha") return `뽑기 ${gachaRate(skin)}%`;
  if (a.kind === "unlock") { const u = unlockStatus(skin, p); return (u ? (u.met ? "해금! 눌러 받기" : `${u.label} ${u.have}/${u.need}`) : "해금") + draw; }
  return "";
}

export function CharacterPicker({ progress, userHash, onChange, onMessage, only, onOpenShop, powerOf }: Props) {
  const [confirmChar, setConfirmChar] = useState<CharacterSkinId | null>(null);
  const qa = qaUnlockOpen();
  const equip = (skin: CharacterSkinId, msg: string) =>
    void updateCharacterProgress(userHash, (current) => ({ ...current, activeCharacter: skin })).then((next) => { onChange(next); onMessage(msg); });
  const pick = (skin: CharacterSkinId) => {
    const name = CHARACTER_LABEL[skin], a = CHARACTER_ACQUIRE[skin];
    if (ownsCharacter(skin, progress)) {
      setConfirmChar(null);
      if (progress.activeCharacter === skin) { onMessage(`${name} 장착 중`); return; }
      equip(skin, `${name} 장착`);
      return;
    }
    // 콘텐츠 해금 — 조건을 채웠으면 받기(두 번 받아도 하나)
    const u = unlockStatus(skin, progress);
    if (u?.met) {
      void updateCharacterProgress(userHash, (current) => {
        const st = unlockStatus(skin, current);
        return !st?.met || current.ownedCharacters.includes(skin) ? current : { ...current, ownedCharacters: [...current.ownedCharacters, skin], activeCharacter: skin };
      }).then((next) => { onChange(next); onMessage(next.ownedCharacters.includes(skin) ? `${name} 해금 · 장착!` : `${u.label} 를 채우면 받습니다`); });
      return;
    }
    if (qa) { equip(skin, `${name} 입어 보기 (테스트 모드, 얻는 길: ${sourceLine(skin, progress)})`); return; }
    if (u) { onMessage(`${name}: ${u.label}에서 해금 (${u.have}/${u.need}) / ${kitLine(skin)}`); return; }
    if (a.kind === "gacha") { onMessage(`${name}: 캐릭터 뽑기 ${gachaRate(skin)}% / ${kitLine(skin)}`); return; }
    if (a.kind === "paid") { onMessage(`${name}: 상점의 캐릭터·코스튬 상품 / ${kitLine(skin)}`); onOpenShop?.(); return; }
    if (a.kind !== "gems") return;
    const gemCost = a.cost;
    if (progress.redGems < gemCost) { onMessage(`보석 ${gemCost}개가 필요합니다 (보유 ${progress.redGems}개)`); return; }
    if (confirmChar !== skin) { setConfirmChar(skin); onMessage(`${name}: 보석 ${gemCost}개 / ${kitLine(skin)}. 한 번 더 누르면 구매합니다`); return; }
    setConfirmChar(null);
    void updateCharacterProgress(userHash, (current) =>
      current.ownedCharacters.includes(skin) || current.redGems < gemCost ? current : { ...current, redGems: current.redGems - gemCost, ownedCharacters: [...current.ownedCharacters, skin], activeCharacter: skin },
    ).then((next) => { onChange(next); onMessage(next.ownedCharacters.includes(skin) ? `${name} 구매 · 장착` : "보석이 부족합니다"); });
  };
  return (
    <div className="character-skin-row">
      {byTier(only ?? CHARACTER_SKINS, (skin) => CHARACTER_TIER[skin]).map((skin) => {
        const owned = ownsCharacter(skin, progress);
        const active = progress.activeCharacter === skin;
        const ready = !owned && !!unlockStatus(skin, progress)?.met;
        const looks = owned || qa;   // 테스트 모드는 안 가진 것도 입을 수 있어 색을 살린다
        const tier = CHARACTER_TIER[skin];
        return (
          <button key={skin} type="button" className={`character-skin-chip ${active ? "active" : ""} ${looks ? "" : "locked"} ${ready ? "ready" : ""} ${confirmChar === skin ? "confirm" : ""}`} data-skin={skin} data-tier={tier} data-source={CHARACTER_ACQUIRE[skin].kind} aria-pressed={active} onClick={() => pick(skin)}>
            <Thumb skin={skin} />
            <em className="cg-tier char-chip-tier" data-tier={tier}>{tier}</em>
            {/* 캐릭터 레벨(2026-12-21, titans/characterLevel) — 가진 캐릭터만. 그림 왼쪽 위 딱지 */}
            {owned && <em className="skin-lv" data-char-lv={charLevelOf(progress, skin).level}>Lv.{charLevelOf(progress, skin).level}</em>}
            <b>{CHARACTER_LABEL[skin]}</b>
            {owned && powerOf && <span className="skin-power"><i aria-hidden="true">⚔</i>{formatPower(powerOf(skin))}</span>}
            <small>{active ? "장착 중" : owned ? characterPerk(skin) : sourceLine(skin, progress)}</small>
          </button>
        );
      })}
    </div>
  );
}

/** 캐릭터 뽑기 판 — 캐릭터 탭 · 상점이 같이 쓴다. 확률은 그대로 보여 준다 */
export function CharacterGacha({ progress, userHash, onChange, onMessage }: Omit<Props, "only" | "onOpenShop">) {
  const [last, setLast] = useState<{ id: CharacterSkinId; dup: boolean; n: number } | null>(null);
  const [busy, setBusy] = useState(false);
  // 소환진 → 공개 (2026-12-21 사용자: "캐릭터 뽑기도 이펙트 추가") — 유물 · 스킬 뽑기와 같은 판(초원 소환진 · GachaFx · 등급 소리).
  // 소환진 1.2초(누르면 바로)와 저장이 둘 다 끝나야 공개한다
  const [summon, setSummon] = useState<GachaTier | null>(null);
  const [shown, setShown] = useState<{ id: CharacterSkinId; dup: boolean; tier: GachaTier; batch?: { id: CharacterSkinId; dup: boolean; tier: GachaTier }[] } | null>(null);
  const skipRef = useRef<(() => void) | null>(null);
  const TIER_ORD: GachaTier[] = ["R", "SR", "SSR", "SSSR", "UR", "UUR"];
  const pull = () => {
    if (busy) return;
    if (progress.redGems < CHARACTER_GACHA_COST) { onMessage(`보석 ${CHARACTER_GACHA_COST}개가 필요합니다 (보유 ${progress.redGems}개)`); return; }
    const pick = rollCharacterGacha(), tier = gachaTier(pick) ?? "R";
    let dup = false, timerDone = false, saved: CharacterProgress | null = null;
    setBusy(true);
    setSummon(tier);
    sfxRelicSummon();
    const reveal = () => {
      if (!timerDone || !saved) return;
      skipRef.current = null;
      setSummon(null);
      onChange(saved);
      setLast((prev) => ({ id: pick, dup, n: (prev?.n ?? 0) + 1 }));
      setShown({ id: pick, dup, tier });
      sfxRelicReveal(tier === "UUR" ? "LR" : tier === "SSSR" ? "UR" : tier);
    };
    const timer = window.setTimeout(() => { timerDone = true; reveal(); }, 1200);
    skipRef.current = () => { window.clearTimeout(timer); timerDone = true; reveal(); };
    void updateCharacterProgress(userHash, (current) => { const r = applyGacha(current, pick); if (!r) return current; dup = r.dup; return r.next; })
      .then((next) => { saved = next; reveal(); })
      .catch(() => { window.clearTimeout(timer); skipRef.current = null; setSummon(null); onMessage("뽑기를 저장하지 못했습니다. 다시 눌러 주세요"); })
      .finally(() => setBusy(false));
  };
  const pullTen = () => {
    if (busy) return;
    if (progress.redGems < CHARACTER_GACHA_COST_10) { onMessage(`보석 ${CHARACTER_GACHA_COST_10}개가 필요합니다 (보유 ${progress.redGems}개)`); return; }
    const picks = Array.from({ length: 10 }, () => rollCharacterGacha());
    const best = picks.reduce<CharacterSkinId>((b, id) => (TIER_ORD.indexOf(gachaTier(id) ?? "R") > TIER_ORD.indexOf(gachaTier(b) ?? "R") ? id : b), picks[0]);
    const bestTier = gachaTier(best) ?? "R";
    let results: { id: CharacterSkinId; dup: boolean }[] = [], timerDone = false, saved: CharacterProgress | null = null;
    setBusy(true);
    setSummon(bestTier);
    sfxRelicSummon();
    const reveal = () => {
      if (!timerDone || !saved) return;
      skipRef.current = null;
      setSummon(null);
      onChange(saved);
      const bestRes = results.find((r) => r.id === best) ?? results[0];
      setLast((prev) => ({ id: bestRes.id, dup: bestRes.dup, n: (prev?.n ?? 0) + 1 }));
      setShown({ id: bestRes.id, dup: bestRes.dup, tier: bestTier, batch: results.map((r) => ({ ...r, tier: gachaTier(r.id) ?? "R" })) });
      sfxRelicReveal(bestTier === "UUR" ? "LR" : bestTier === "SSSR" ? "UR" : bestTier);
    };
    const timer = window.setTimeout(() => { timerDone = true; reveal(); }, 1200);
    skipRef.current = () => { window.clearTimeout(timer); timerDone = true; reveal(); };
    void updateCharacterProgress(userHash, (current) => { const r = applyGachaTen(current, picks); if (!r) return current; results = r.results; return r.next; })
      .then((next) => { saved = next; reveal(); })
      .catch(() => { window.clearTimeout(timer); skipRef.current = null; setSummon(null); onMessage("뽑기를 저장하지 못했습니다. 다시 눌러 주세요"); })
      .finally(() => setBusy(false));
  };
  const lastTier = last ? gachaTier(last.id) : null;
  return (
    <div className="character-gacha">
      <div className="character-gacha-head">
        <div><small>CHARACTER DRAW</small><b>캐릭터 뽑기</b></div>
        <div style={{ display: "flex", gap: "6px" }}>
          <button type="button" className="character-gacha-go" disabled={busy} onClick={pull}>1회 · {CHARACTER_GACHA_COST}</button>
          <button type="button" className="character-gacha-go" disabled={busy} onClick={pullTen}>10회 · {CHARACTER_GACHA_COST_10}</button>
        </div>
      </div>
      {last && (
        <div key={last.n} className="cg-reveal" data-tier={lastTier ?? undefined}>
          <Figure skin={last.id} />
          <div><small>{last.dup ? `이미 보유 · 보석 ${CHARACTER_GACHA_REFUND} 돌려받음` : "새 캐릭터!"}</small><b><em className="cg-tier">{lastTier}</em>{CHARACTER_LABEL[last.id]}</b><span>{characterPerk(last.id)} · {characterUnique(last.id).name}</span></div>
        </div>
      )}
      <div className="character-gacha-pool">
        {byTier(GACHA_POOL, (g) => g.tier).map(({ id, tier }) => (
          <span key={id} data-tier={tier} className={`${ownsCharacter(id, progress) ? "owned" : ""} ${last?.id === id ? "hit" : ""}`} data-pull={last?.id === id ? last.n : undefined}>
            <em className="cg-tier">{tier}</em>
            <Figure skin={id} /><em>{CHARACTER_LABEL[id]}</em>
            <small className="cg-kit">{characterUnique(id).name}</small>
            <small>{gachaRate(id)}%{ownsCharacter(id, progress) ? " · 보유" : ""}</small>
          </span>
        ))}
      </div>
      {summon && createPortal(
        <div className={`gacha-reveal gacha-summoning relic-summoning char-summoning tier-${summon.toLowerCase()}`} role="status" aria-label="캐릭터 뽑는 중 · 누르면 바로 공개" onClick={() => skipRef.current?.()}>
          <GachaFx tier={summon} phase="summon" />
          <div className="gacha-summon-circle">
            <i className="ring r1" /><i className="ring r2" /><i className="ring r3" />
            <i className="sparks" aria-hidden="true" /><i className="sparks s2" aria-hidden="true" />
            <SteppeSigil />
            <b>캐릭터 뽑기</b>
            <small>{summon === "UUR" ? "신화 속 영웅이 초원에 강림합니다!" : summon === "UR" || summon === "SSSR" ? "전설의 장수가 말을 달려옵니다" : summon === "SSR" ? "이름난 장수가 다가옵니다" : "장수가 응답합니다"}</small>
          </div>
        </div>,
        document.body,
      )}
      {shown && createPortal(
        <div className={`relic-draw-modal relic-draw-reveal char-draw-reveal best-${shown.tier.toLowerCase()}`} role="dialog" aria-modal="true" aria-label="캐릭터 뽑기 결과" onClick={() => setShown(null)}>
          <GachaFx tier={shown.tier} phase="reveal" />
          <div className="relic-draw-card char-draw-card" data-tier={shown.tier} onClick={(e) => e.stopPropagation()}>
            <CloseX onClose={() => setShown(null)} />
            <b>{shown.batch ? `10회 결과 · 새 장수 ${shown.batch.filter((x) => !x.dup).length}명` : shown.dup ? "이미 가진 장수" : "새 장수!"}</b>
            <div className="char-draw-hero"><Figure skin={shown.id} /></div>
            <strong><em className="cg-tier">{shown.tier}</em>{CHARACTER_LABEL[shown.id]}</strong>
            {shown.batch ? (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "4px", width: "100%", fontSize: "11px" }}>
                {shown.batch.map((b, i) => <span key={i} style={{ padding: "2px 6px", borderRadius: "6px", background: "rgba(255,255,255,0.08)" }}>{b.tier} {CHARACTER_LABEL[b.id]}{b.dup ? " (중복)" : " (신규)"}</span>)}
              </div>
            ) : (
              <small>{shown.dup ? `보석 ${CHARACTER_GACHA_REFUND}개를 돌려받았습니다` : `${characterPerk(shown.id)} · 눌러서 장착합니다`}</small>
            )}
            <button type="button" className="cta" onClick={() => setShown(null)}>확인</button>
          </div>
        </div>,
        document.body,
      )}
      <p className="character-gacha-note">확률은 위 % 그대로입니다. 이미 가진 캐릭터가 나오면 보석 {CHARACTER_GACHA_REFUND}개를 돌려받습니다.</p>
    </div>
  );
}
