/**
 * 펫 · 탈것 뽑기 (2027-01-01, 사용자: "상점 뽑기에 펫, 탈것도 캐릭터처럼 변경 ui도 캐릭터처럼 간격 수정") — CharacterPicker.tsx 의 CharacterGacha 와 같은 틀.
 * 예전엔 고르는 목록(원하는 한 마리를 보석으로 바로 구매)이었다 — 이제 캐릭터처럼 뽑기 버튼 하나 · 등급 풀 · 소환 연출 · 결과 카드로 통일한다.
 */
import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { assetUrl } from "../asset";
import type { CharacterProgress } from "../progression/model";
import { updateCharacterProgress } from "../progression/storage";
import { byTier, type GachaTier } from "../titans/characterUnlock";
import { PET_DEFS, PET_TIER, PET_TRAITS, PET_IDS, type PetId } from "../titans/pets";
import { MOUNT_DEFS, MOUNT_TIER, MOUNT_TRAITS, MOUNT_IDS, mountGoldBonus, mountLevel, type MountId } from "../titans/mounts";
import { PetArt } from "../titans/SpriteArt";
import type { HuntingAreaDef } from "../titans/model";
import { PET_GACHA_COST, PET_GACHA_COST_10, PET_GACHA_REFUND, MOUNT_GACHA_COST, MOUNT_GACHA_COST_10, MOUNT_GACHA_REFUND, applyPetGacha, applyPetGachaTen, applyMountGacha, applyMountGachaTen, petGachaRate, mountGachaRate, rollPetGacha, rollMountGacha } from "../titans/creatureGacha";
import { GachaFx, SteppeSigil } from "./GachaFx";
import { CloseX } from "./CloseX";
import { sfxRelicReveal, sfxRelicSummon } from "./sfx";
import "./creatureGacha.css";

type CommonProps = { progress: CharacterProgress; userHash: string; onChange: (next: CharacterProgress) => void; onMessage: (msg: string) => void };

/** 펫 뽑기 판 — 상점 뽑기 › 펫 */
export function PetGacha({ progress, userHash, area, onChange, onMessage }: CommonProps & { area: HuntingAreaDef }) {
  const [last, setLast] = useState<{ id: PetId; dup: boolean; n: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [summon, setSummon] = useState<GachaTier | null>(null);
  const [shown, setShown] = useState<{ id: PetId; dup: boolean; tier: GachaTier; batch?: { id: PetId; dup: boolean; tier: GachaTier }[] } | null>(null);
  const skipRef = useRef<(() => void) | null>(null);
  const TIER_ORD: GachaTier[] = ["R", "SR", "SSR", "SSSR", "UR", "UUR"];
  const pull = () => {
    if (busy) return;
    if (progress.redGems < PET_GACHA_COST) { onMessage(`보석 ${PET_GACHA_COST}개가 필요합니다 (보유 ${progress.redGems}개)`); return; }
    const pick = rollPetGacha(), tier = PET_TIER[pick];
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
    void updateCharacterProgress(userHash, (current) => { const r = applyPetGacha(current, pick); if (!r) return current; dup = r.dup; return r.next; })
      .then((next) => { saved = next; reveal(); })
      .catch(() => { window.clearTimeout(timer); skipRef.current = null; setSummon(null); onMessage("뽑기를 저장하지 못했습니다. 다시 눌러 주세요"); })
      .finally(() => setBusy(false));
  };
  const pullTen = () => {
    if (busy) return;
    if (progress.redGems < PET_GACHA_COST_10) { onMessage(`보석 ${PET_GACHA_COST_10}개가 필요합니다 (보유 ${progress.redGems}개)`); return; }
    const picks = Array.from({ length: 10 }, () => rollPetGacha());
    const best = picks.reduce<PetId>((b, id) => (TIER_ORD.indexOf(PET_TIER[id]) > TIER_ORD.indexOf(PET_TIER[b]) ? id : b), picks[0]);
    const bestTier = PET_TIER[best];
    let results: { id: PetId; dup: boolean }[] = [], timerDone = false, saved: CharacterProgress | null = null;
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
      setShown({ id: bestRes.id, dup: bestRes.dup, tier: bestTier, batch: results.map((r) => ({ ...r, tier: PET_TIER[r.id] })) });
      sfxRelicReveal(bestTier === "UUR" ? "LR" : bestTier === "SSSR" ? "UR" : bestTier);
    };
    const timer = window.setTimeout(() => { timerDone = true; reveal(); }, 1200);
    skipRef.current = () => { window.clearTimeout(timer); timerDone = true; reveal(); };
    void updateCharacterProgress(userHash, (current) => { const r = applyPetGachaTen(current, picks); if (!r) return current; results = r.results; return r.next; })
      .then((next) => { saved = next; reveal(); })
      .catch(() => { window.clearTimeout(timer); skipRef.current = null; setSummon(null); onMessage("뽑기를 저장하지 못했습니다. 다시 눌러 주세요"); })
      .finally(() => setBusy(false));
  };
  return (
    <div className="creature-gacha">
      <div className="creature-gacha-head">
        <div><small>PET DRAW</small><b>펫 뽑기</b></div>
        <div style={{ display: "flex", gap: "6px" }}>
          <button type="button" className="creature-gacha-go" disabled={busy} onClick={pull}>1회 · {PET_GACHA_COST}</button>
          <button type="button" className="creature-gacha-go" disabled={busy} onClick={pullTen}>10회 · {PET_GACHA_COST_10}</button>
        </div>
      </div>
      {last && (
        <div key={last.n} className="cr-reveal" data-tier={PET_TIER[last.id]}>
          <span className="cr-figure"><PetArt id={last.id} area={area} stage={0} /></span>
          <div><small>{last.dup ? `이미 보유 · 보석 ${PET_GACHA_REFUND} 돌려받음` : "새 펫!"}</small><b><em className="cr-tier">{PET_TIER[last.id]}</em>{PET_DEFS[last.id].name}</b><span>{PET_DEFS[last.id].desc} · {PET_TRAITS[last.id].join(" · ")}</span></div>
        </div>
      )}
      <div className="creature-gacha-pool">
        {byTier(PET_IDS, (id) => PET_TIER[id]).map((id) => (
          <span key={id} data-tier={PET_TIER[id]} className={`${(progress.pets[id] ?? 0) > 0 ? "owned" : ""} ${last?.id === id ? "hit" : ""}`} data-pull={last?.id === id ? last.n : undefined}>
            <em className="cr-tier">{PET_TIER[id]}</em>
            <span className="cr-figure"><PetArt id={id} area={area} stage={0} /></span>
            <em>{PET_DEFS[id].name}</em>
            <small className="cr-kit">{PET_DEFS[id].desc}</small>
            <small>{petGachaRate(id)}%{(progress.pets[id] ?? 0) > 0 ? " · 보유" : ""}</small>
          </span>
        ))}
      </div>
      {summon && createPortal(
        <div className={`gacha-reveal gacha-summoning relic-summoning char-summoning tier-${summon.toLowerCase()}`} role="status" aria-label="펫 뽑는 중 · 누르면 바로 공개" onClick={() => skipRef.current?.()}>
          <GachaFx tier={summon} phase="summon" />
          <div className="gacha-summon-circle">
            <i className="ring r1" /><i className="ring r2" /><i className="ring r3" />
            <i className="sparks" aria-hidden="true" /><i className="sparks s2" aria-hidden="true" />
            <SteppeSigil />
            <b>펫 뽑기</b>
            <small>{summon === "UUR" ? "신화 영물이 나타납니다" : summon === "UR" || summon === "SSSR" ? "전설의 펫이 달려옵니다" : summon === "SSR" ? "이름난 펫이 다가옵니다" : "새 친구가 응답합니다"}</small>
          </div>
        </div>,
        document.body,
      )}
      {shown && createPortal(
        <div className={`relic-draw-modal relic-draw-reveal char-draw-reveal best-${shown.tier.toLowerCase()}`} role="dialog" aria-modal="true" aria-label="펫 뽑기 결과" onClick={() => setShown(null)}>
          <GachaFx tier={shown.tier} phase="reveal" />
          <div className="relic-draw-card char-draw-card" data-tier={shown.tier} onClick={(e) => e.stopPropagation()}>
            <CloseX onClose={() => setShown(null)} />
            <b>{shown.batch ? `10회 결과 · 새 펫 ${shown.batch.filter((x) => !x.dup).length}마리` : shown.dup ? "이미 가진 펫" : "새 펫!"}</b>
            <div className="creature-draw-hero"><span className="cr-figure"><PetArt id={shown.id} area={area} stage={0} /></span></div>
            <strong><em className="cr-tier">{shown.tier}</em>{PET_DEFS[shown.id].name}</strong>
            {shown.batch ? (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "4px", width: "100%", fontSize: "11px" }}>
                {shown.batch.map((b, i) => <span key={i} style={{ padding: "2px 6px", borderRadius: "6px", background: "rgba(255,255,255,0.08)" }}>{b.tier} {PET_DEFS[b.id].name}{b.dup ? " (중복)" : " (신규)"}</span>)}
              </div>
            ) : (
              <small>{shown.dup ? `보석 ${PET_GACHA_REFUND}개를 돌려받았습니다` : `${PET_DEFS[shown.id].desc} · 펫 탭에서 장착합니다`}</small>
            )}
            <button type="button" className="cta" onClick={() => setShown(null)}>확인</button>
          </div>
        </div>,
        document.body,
      )}
      <p className="creature-gacha-note">확률은 위 % 그대로입니다. 이미 가진 펫이 나오면 보석 {PET_GACHA_REFUND}개를 돌려받습니다.</p>
    </div>
  );
}

/** 탈것 뽑기 판 — 상점 뽑기 › 탈것 */
export function MountGacha({ progress, userHash, onChange, onMessage }: CommonProps) {
  const [last, setLast] = useState<{ id: MountId; dup: boolean; n: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [summon, setSummon] = useState<GachaTier | null>(null);
  const [shown, setShown] = useState<{ id: MountId; dup: boolean; tier: GachaTier; batch?: { id: MountId; dup: boolean; tier: GachaTier }[] } | null>(null);
  const skipRef = useRef<(() => void) | null>(null);
  const TIER_ORD: GachaTier[] = ["R", "SR", "SSR", "SSSR", "UR", "UUR"];
  const pull = () => {
    if (busy) return;
    if (progress.redGems < MOUNT_GACHA_COST) { onMessage(`보석 ${MOUNT_GACHA_COST}개가 필요합니다 (보유 ${progress.redGems}개)`); return; }
    const pick = rollMountGacha(), tier = MOUNT_TIER[pick];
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
    void updateCharacterProgress(userHash, (current) => { const r = applyMountGacha(current, pick); if (!r) return current; dup = r.dup; return r.next; })
      .then((next) => { saved = next; reveal(); })
      .catch(() => { window.clearTimeout(timer); skipRef.current = null; setSummon(null); onMessage("뽑기를 저장하지 못했습니다. 다시 눌러 주세요"); })
      .finally(() => setBusy(false));
  };
  const pullTen = () => {
    if (busy) return;
    if (progress.redGems < MOUNT_GACHA_COST_10) { onMessage(`보석 ${MOUNT_GACHA_COST_10}개가 필요합니다 (보유 ${progress.redGems}개)`); return; }
    const picks = Array.from({ length: 10 }, () => rollMountGacha());
    const best = picks.reduce<MountId>((b, id) => (TIER_ORD.indexOf(MOUNT_TIER[id]) > TIER_ORD.indexOf(MOUNT_TIER[b]) ? id : b), picks[0]);
    const bestTier = MOUNT_TIER[best];
    let results: { id: MountId; dup: boolean }[] = [], timerDone = false, saved: CharacterProgress | null = null;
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
      setShown({ id: bestRes.id, dup: bestRes.dup, tier: bestTier, batch: results.map((r) => ({ ...r, tier: MOUNT_TIER[r.id] })) });
      sfxRelicReveal(bestTier === "UUR" ? "LR" : bestTier === "SSSR" ? "UR" : bestTier);
    };
    const timer = window.setTimeout(() => { timerDone = true; reveal(); }, 1200);
    skipRef.current = () => { window.clearTimeout(timer); timerDone = true; reveal(); };
    void updateCharacterProgress(userHash, (current) => { const r = applyMountGachaTen(current, picks); if (!r) return current; results = r.results; return r.next; })
      .then((next) => { saved = next; reveal(); })
      .catch(() => { window.clearTimeout(timer); skipRef.current = null; setSummon(null); onMessage("뽑기를 저장하지 못했습니다. 다시 눌러 주세요"); })
      .finally(() => setBusy(false));
  };
  return (
    <div className="creature-gacha">
      <div className="creature-gacha-head">
        <div><small>MOUNT DRAW</small><b>탈것 뽑기</b></div>
        <div style={{ display: "flex", gap: "6px" }}>
          <button type="button" className="creature-gacha-go" disabled={busy} onClick={pull}>1회 · {MOUNT_GACHA_COST}</button>
          <button type="button" className="creature-gacha-go" disabled={busy} onClick={pullTen}>10회 · {MOUNT_GACHA_COST_10}</button>
        </div>
      </div>
      {last && (
        <div key={last.n} className="cr-reveal" data-tier={MOUNT_TIER[last.id]}>
          <span className="cr-figure"><img className="mount-gacha-img" src={assetUrl(`titans/mounts/${last.id}.webp`)} alt="" /></span>
          <div><small>{last.dup ? `이미 보유 · 보석 ${MOUNT_GACHA_REFUND} 돌려받음` : "새 탈것!"}</small><b><em className="cr-tier">{MOUNT_TIER[last.id]}</em>{MOUNT_DEFS[last.id].name}</b><span>사냥 골드 +{(mountGoldBonus(last.id, Math.max(1, mountLevel(progress.mounts, last.id))) * 100).toFixed(1)}% · {MOUNT_TRAITS[last.id].join(" · ")}</span></div>
        </div>
      )}
      <div className="creature-gacha-pool">
        {byTier(MOUNT_IDS, (id) => MOUNT_TIER[id]).map((id) => (
          <span key={id} data-tier={MOUNT_TIER[id]} className={`${(progress.mounts[id] ?? 0) > 0 ? "owned" : ""} ${last?.id === id ? "hit" : ""}`} data-pull={last?.id === id ? last.n : undefined}>
            <em className="cr-tier">{MOUNT_TIER[id]}</em>
            <span className="cr-figure"><img className="mount-gacha-img" src={assetUrl(`titans/mounts/${id}.webp`)} alt="" /></span>
            <em>{MOUNT_DEFS[id].name}</em>
            <small className="cr-kit">이동 +{Math.round(MOUNT_DEFS[id].move * 100)}%</small>
            <small>{mountGachaRate(id)}%{(progress.mounts[id] ?? 0) > 0 ? " · 보유" : ""}</small>
          </span>
        ))}
      </div>
      {summon && createPortal(
        <div className={`gacha-reveal gacha-summoning relic-summoning char-summoning tier-${summon.toLowerCase()}`} role="status" aria-label="탈것 뽑는 중 · 누르면 바로 공개" onClick={() => skipRef.current?.()}>
          <GachaFx tier={summon} phase="summon" />
          <div className="gacha-summon-circle">
            <i className="ring r1" /><i className="ring r2" /><i className="ring r3" />
            <i className="sparks" aria-hidden="true" /><i className="sparks s2" aria-hidden="true" />
            <SteppeSigil />
            <b>탈것 뽑기</b>
            <small>{summon === "UUR" ? "신화 명마가 달려옵니다" : summon === "UR" || summon === "SSSR" ? "전설의 탈것이 다가옵니다" : summon === "SSR" ? "준마가 모습을 드러냅니다" : "탈것이 응답합니다"}</small>
          </div>
        </div>,
        document.body,
      )}
      {shown && createPortal(
        <div className={`relic-draw-modal relic-draw-reveal char-draw-reveal best-${shown.tier.toLowerCase()}`} role="dialog" aria-modal="true" aria-label="탈것 뽑기 결과" onClick={() => setShown(null)}>
          <GachaFx tier={shown.tier} phase="reveal" />
          <div className="relic-draw-card char-draw-card" data-tier={shown.tier} onClick={(e) => e.stopPropagation()}>
            <CloseX onClose={() => setShown(null)} />
            <b>{shown.batch ? `10회 결과 · 새 탈것 ${shown.batch.filter((x) => !x.dup).length}종` : shown.dup ? "이미 가진 탈것" : "새 탈것!"}</b>
            <div className="creature-draw-hero"><span className="cr-figure"><img className="mount-gacha-img" src={assetUrl(`titans/mounts/${shown.id}.webp`)} alt="" /></span></div>
            <strong><em className="cr-tier">{shown.tier}</em>{MOUNT_DEFS[shown.id].name}</strong>
            {shown.batch ? (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "4px", width: "100%", fontSize: "11px" }}>
                {shown.batch.map((b, i) => <span key={i} style={{ padding: "2px 6px", borderRadius: "6px", background: "rgba(255,255,255,0.08)" }}>{b.tier} {MOUNT_DEFS[b.id].name}{b.dup ? " (중복)" : " (신규)"}</span>)}
              </div>
            ) : (
              <small>{shown.dup ? `보석 ${MOUNT_GACHA_REFUND}개를 돌려받았습니다` : "펫 탭 › 탈것에서 장착합니다"}</small>
            )}
            <button type="button" className="cta" onClick={() => setShown(null)}>확인</button>
          </div>
        </div>,
        document.body,
      )}
      <p className="creature-gacha-note">등급별 가중치(R 20 · SR 10 · SSR 5 · SSSR 3 · UR 2 · UUR 1) 합계 100.0% · 이미 가진 탈것이 나오면 보석 {MOUNT_GACHA_REFUND}개를 돌려받습니다.</p>
    </div>
  );
}
