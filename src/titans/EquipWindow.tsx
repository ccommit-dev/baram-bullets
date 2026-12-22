/**
 * 장비창 (2026-11-04, 사용자: "ui 너무 별로야 탈부착 아이템 드래그 드랍처럼 조금 더 온라인 게임처럼") — 무기 칩 네 개가 글자 단추로 줄지어 있던 자리.
 * 가운데 주인공 · 양옆 슬롯 6칸 · 아래 가방. 가방 아이템을 맞는 슬롯으로 끌어다 놓으면 끼워지고, 짧게 누르면 바로 낀다(한 손 · 접근성).
 * 슬롯을 누르면 가방이 그 부위 아이템만 보여 준다 — 세트 파츠까지 스무 개가 넘어 한 판에 다 깔면 길었다(equipment/gearSets).
 * 터치 스크롤과 안 싸우게 6px 움직여야 끌기로 친다. 고스트는 시트의 transform 에 갇히지 않게 body 포털.
 * 2026-11-06 (사용자 참고 장비창): 주인공 아래 능력치 칩 · 발판 빛과 슬롯 연결선 · 등급순 정렬 · 대장간(강화) 단추 · 빈 가방 안내.
 * 2026-12-21 합성은 대장간 합성 탭으로 옮겼다(titans/GearMergePanel) — 여기엔 대장간 단추의 점만 남는다.
 * 2026-12-22 (사용자 시안 반영): 가방은 탭 넷(전체 · 무기 · 방어구 · 탈것)과 5열 칸. 슬롯을 누르면 그 부위만, 탭을 누르면 묶음으로 본다.
 *   맨 아래 '자동 장착'(가장 높은 등급 한 번에) · '대장간' 두 단추. 등급순 정렬 단추는 뺐다 — 가방은 늘 등급 높은 것부터.
 * 2026-11-20 합성(equipment/gearSets mergeGear): 가방 위 '합성' 단추 → 가방 자리에 합성 줄 [파츠] + [여분] + [여분] = [한 등급 위] · 줄마다 합성 · 모두 합성.
 *   합성할 수 있는 게 있으면 단추에 점 하나(새 알림 판은 안 만든다).
 */
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { GearTier as Tier } from "./allyRoster";
import { TIER_LABEL, TIER_RANK } from "./summonLevel";
import "./equipWindow.css";

/** mount — 2026-11-18 탈것 칸(인형 아래 가운데). 낀 탈것을 다시 누르면 내린다 */
export type EquipSlotId = "weapon" | "shoulder" | "helmet" | "armor" | "gloves" | "boots" | "mount";
export type EquipBagItem = { key: string; slot: EquipSlotId; label: string; level?: string; icon: string; on: boolean; pending?: boolean; title: string; className?: string; tier?: Tier; tierLabel?: string; need?: number;
  /** 합성 재료(세트 파츠만) — 여분 수 · 지금 합성 가능 · 합성하면 될 등급(끝이면 없음) */
  copies?: number; mergeable?: boolean; nextTier?: Tier | null;
  /** 합성 결과 칸 그림(2026-11-23) — 등급 그림이 바뀌는 단(영웅 · 신화)이면 바뀐 모습을 미리 보여 준다 */
  nextIcon?: string };
export type EquipSlotView = { id: EquipSlotId; label: string; icon: string | null; level?: string; tier?: Tier; tierLabel?: string; active?: boolean };
export type EquipStat = { key: string; label: string; value: string; title?: string };

const DRAG_START_PX = 6;

/** 가방 탭 — 묶음(전체 · 무기 · 방어구 · 탈것) 또는 슬롯 하나 */
type BagView = "all" | "armor" | EquipSlotId;
const BAG_TABS: { id: BagView; label: string }[] = [{ id: "all", label: "전체" }, { id: "weapon", label: "무기" }, { id: "armor", label: "방어구" }, { id: "mount", label: "탈것" }];
const inView = (v: BagView, s: EquipSlotId) => v === "all" || v === s || (v === "armor" && s !== "weapon" && s !== "mount");

export function EquipWindow({ slots, bag, hero, stats, footer, onEquip, onDenied, onShop, onForge, onSlotChange, onAutoEquip }: {
  slots: EquipSlotView[];
  bag: EquipBagItem[];
  hero: ReactNode;
  /** 주인공 아래 능력치 칩 — 지금 실제로 쓰이는 값만 */
  stats?: EquipStat[];
  /** 강화하러 대장간으로 */
  onForge?: () => void;
  footer: (slot: EquipSlotId) => ReactNode;
  /** 슬롯을 고를 때 — 아래 훈련 카드가 그 슬롯 것만 보인다 */
  onSlotChange?: (slot: EquipSlotId) => void;
  onEquip: (item: EquipBagItem) => void;
  onDenied?: (item: EquipBagItem, overSlot: EquipSlotId) => void;
  /** 가방 끝 '＋ 상점' — 지금 고른 칸을 넘긴다(탈것이면 상점 탈것 칸으로) */
  onShop?: (slot: EquipSlotId) => void;
  /** 맨 아래 '자동 장착' — 부위마다 가장 높은 등급을 한 번에 낀다. 바꿀 게 없으면 없음 */
  onAutoEquip?: () => void;
}) {
  const [bagSlot, setBagSlot] = useState<EquipSlotId>("weapon");
  const [view, setView] = useState<BagView>("all");
  const anyMergeable = bag.some((b) => b.mergeable);
  // 등급순 — 높은 등급 먼저, 같으면 원래 순서(낀 것 표시는 그대로)
  const shown = bag.filter((b) => inView(view, b.slot)).map((b, i) => ({ b, i })).sort((x, y) => (TIER_RANK[y.b.tier ?? "N"] - TIER_RANK[x.b.tier ?? "N"]) || x.i - y.i).map((x) => x.b);
  const rootRef = useRef<HTMLElement | null>(null);
  const [drag, setDrag] = useState<{ item: EquipBagItem; x: number; y: number; over: EquipSlotId | null } | null>(null);
  const pressRef = useRef<{ item: EquipBagItem; id: number; x0: number; y0: number; dragging: boolean } | null>(null);
  const suppressClickRef = useRef(false);

  const slotAt = (x: number, y: number): EquipSlotId | null => {
    const el = document.elementsFromPoint(x, y).find((e) => e instanceof HTMLElement && e.dataset.equipSlot) as HTMLElement | undefined;
    return (el?.dataset.equipSlot as EquipSlotId | undefined) ?? null;
  };
  const onDown = (e: ReactPointerEvent<HTMLButtonElement>, item: EquipBagItem) => {
    if (e.button !== 0) return;
    pressRef.current = { item, id: e.pointerId, x0: e.clientX, y0: e.clientY, dragging: false };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const p = pressRef.current;
    if (!p || p.id !== e.pointerId) return;
    if (!p.dragging && Math.hypot(e.clientX - p.x0, e.clientY - p.y0) < DRAG_START_PX) return;
    p.dragging = true;
    setDrag({ item: p.item, x: e.clientX, y: e.clientY, over: slotAt(e.clientX, e.clientY) });
  };
  const finish = (e: ReactPointerEvent<HTMLButtonElement>, cancelled: boolean) => {
    const p = pressRef.current;
    if (!p || p.id !== e.pointerId) return;
    pressRef.current = null;
    if (!p.dragging) return;
    suppressClickRef.current = true;   // 끌고 놓은 뒤 따라오는 click 이 한 번 더 끼우지 않게
    window.setTimeout(() => { suppressClickRef.current = false; }, 0);
    const over = cancelled ? null : slotAt(e.clientX, e.clientY);
    setDrag(null);
    if (!over) return;
    if (over === p.item.slot) onEquip(p.item);
    else onDenied?.(p.item, over);
  };
  // 끄는 동안 페이지 선택 · 길게 누르기 메뉴가 끼지 않게
  useEffect(() => {
    if (!drag) return;
    const stop = (ev: Event) => ev.preventDefault();
    document.addEventListener("contextmenu", stop);
    document.addEventListener("selectstart", stop);
    return () => { document.removeEventListener("contextmenu", stop); document.removeEventListener("selectstart", stop); };
  }, [drag]);

  // 왼쪽 무기 · 투구 · 견갑, 오른쪽 갑옷 · 장갑 · 신발, 탈것은 무대 아래 가운데 (2026-12-22 시안)
  const left = ["weapon", "helmet", "shoulder"].map((id) => slots.find((s) => s.id === id)).filter((s): s is EquipSlotView => !!s);
  const right = slots.filter((s) => s.id === "armor" || s.id === "gloves" || s.id === "boots");
  const mount = slots.find((s) => s.id === "mount");
  const slotEl = (s: EquipSlotView) => {
    const accepts = !!drag && drag.item.slot === s.id;
    const denied = !!drag && drag.over === s.id && drag.item.slot !== s.id;
    return (
      <button key={s.id} type="button" data-equip-slot={s.id} data-tier={s.icon ? s.tier : undefined} data-tier-label={s.icon ? s.tierLabel : undefined} title={s.icon && s.tier ? `${s.tierLabel ?? TIER_LABEL[s.tier]} ${s.label}` : s.label} aria-pressed={bagSlot === s.id} onClick={() => { setBagSlot(s.id); setView(s.id); onSlotChange?.(s.id); }} className={`equip-slot slot-${s.id} ${bagSlot === s.id ? "selected" : ""} ${s.active ? "set-active" : ""} ${s.icon ? "" : "is-empty"} ${accepts ? "can-drop" : ""} ${accepts && drag?.over === s.id ? "drop-over" : ""} ${denied ? "drop-denied" : ""}`} aria-label={s.label}>
        {s.icon ? <img src={s.icon} alt="" draggable={false} /> : null}
        {s.level ? <em>{s.level}</em> : null}
        <small>{s.label}</small>
      </button>
    );
  };

  return (
    <section ref={rootRef} className={`equip-window ${drag ? "is-dragging" : ""}`} aria-label="장비창">
      <div className="equip-doll">
        <div className="equip-col">{left.map(slotEl)}</div>
        <div className="equip-hero"><i className="equip-pad" aria-hidden="true" />{hero}</div>
        <div className="equip-col">{right.map(slotEl)}</div>
        {mount && <div className="equip-mount-slot">{slotEl(mount)}</div>}
      </div>
      {stats && stats.length > 0 && (
        <div className="equip-stats">{stats.map((st) => <span key={st.key} className={`equip-stat stat-${st.key}`} title={st.title}><small>{st.label}</small><b>{st.value}</b></span>)}</div>
      )}
      {/* 탈것 칸은 오른쪽 줄 맨 아래로(2026-12-18 사용자: "장비 … 스크롤하지 않고 모두다 보이게") — 혼자 한 줄을 차지해 가방이 잘렸다 */}
      <div className="equip-bag-bar equip-bag-tabs" role="tablist" aria-label="가방 보기">
        {BAG_TABS.map((t) => <button key={t.id} type="button" role="tab" className={view === t.id ? "on" : ""} aria-selected={view === t.id} data-bag-view={t.id} onClick={() => setView(t.id)}>{t.label}</button>)}
      </div>
      <div className="equip-bag" role="group" aria-label="가방 — 끌어다 슬롯에 놓거나 눌러서 장착">
        {shown.map((item) => (
          <button
            key={item.key}
            type="button"
            className={`equip-item item-${item.slot} ${item.on ? "on" : ""} ${item.pending ? "pending" : ""} ${drag?.item.key === item.key ? "is-lifted" : ""} ${item.className ?? ""}`}
            aria-pressed={item.on}
            title={item.tier ? `${item.tierLabel ?? TIER_LABEL[item.tier]} · ${item.title}` : item.title}
            data-item={item.key}
            data-tier={item.tier}
            data-tier-label={item.tierLabel}
            onPointerDown={(e) => onDown(e, item)}
            onPointerMove={onMove}
            onPointerUp={(e) => finish(e, false)}
            onPointerCancel={(e) => finish(e, true)}
            onClick={() => { if (!suppressClickRef.current) onEquip(item); }}
          >
            <img src={item.icon} alt="" draggable={false} />
            <span>{item.label}{item.level ? " " : ""}{item.level ? <em>{item.level}</em> : null}</span>
            {(item.copies ?? 0) > 0 && <b className={`equip-copies ${item.mergeable ? "ready" : ""}`} aria-label={`여분 ${item.copies}`}>×{item.copies}</b>}
          </button>
        ))}
        {/* 빈 칸에 얻는 길이 없었다(2026-12-18 QA 평가: 탈것 빈 슬롯) — 칸마다 어디서 얻는지 */}
        {shown.length === 0 && <p className="equip-empty">{view === "mount" ? "탈것이 없어요. 아래 ＋상점에서 데려와요" : view === "shoulder" ? "견갑이 없어요. 상점에서 얻어요" : view === "weapon" ? "낄 수 있는 무기가 없어요. 대장간에서 만들어요" : "낄 수 있는 장비가 없어요. 아래 ＋상점(꾸미기 › 장비)에서 얻어요"}</p>}
        {onShop && view !== "weapon" && (
          <button type="button" className="equip-shop-link" onClick={() => onShop(view === "all" || view === "armor" ? "armor" : view)}><b>＋</b><span>상점</span></button>
        )}
      </div>
      {footer(bagSlot)}
      {(onAutoEquip || onForge) && (
        <div className="equip-actions">
          {onAutoEquip && <button type="button" className="equip-auto" onClick={onAutoEquip}>자동 장착</button>}
          {onForge && <button type="button" className={`equip-forge-link ${anyMergeable ? "has-ready" : ""}`} onClick={onForge} aria-label={anyMergeable ? "대장간, 합성할 수 있는 장비가 있습니다" : "대장간"}>대장간</button>}
        </div>
      )}
      {drag && createPortal(<div className="equip-ghost" style={{ left: drag.x, top: drag.y }} aria-hidden="true"><img src={drag.item.icon} alt="" /></div>, document.body)}
    </section>
  );
}

