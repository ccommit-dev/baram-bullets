/**
 * 게르 캠프 로비 (2026-12-18, 사용자 설계 메모 "게르 캠프 로비") — 메뉴 단추를 여기저기 흩뿌리는 대신 캠프 한 화면이 허브다.
 * 모험 탭(hub) 자리를 대신한다. 그림 한 장(나노바나나 3 원본 → scripts/retro/camp-lobby.mjs → public/ui/camp/) 위 다섯 곳을 누른다.
 *   게르 = 휴식 · 방치 정산 · 대장장이 = 대장간 허브(ui/Smithy) · 상인 = 상점(먹이 · 재료) · 전령 = 일일 퀘스트 · 시즌 패스
 *   깃발 = 출정 준비(스킬 · 펫 · 변신) → 정복 지도 → 던전 고르기 → 준비 확인 → 출정
 * 펫 교체 · 변신은 아직 없는 기능이라 잠긴 빈 칸으로만 둔다(사용자 결정 2026-12-18).
 * 화면 상태(어느 단계 · 어느 곳)는 여기만 갖고, 실제로 여는 일은 TitansGame 이 넘긴 함수가 한다.
 */
import { useState, type CSSProperties, type ReactNode } from "react";
import { assetUrl } from "../asset";
import type { HubCard } from "../titans/hubCards";
import type { TitanSkillId } from "../titans/model";
import { msUntilDailyReset } from "../events/eventSave";
import { formatDuration } from "../progression/idle";
import { ContentIcon } from "./ContentIcon";
import { SkillIcon } from "./SkillIcon";
import { NAMES } from "./names";
import "./gerCamp.css";

export type CampArea = { id: string; name: string; state: "done" | "here" | "open" | "next" | "locked"; note: string };
export type CampSkill = { slot: string; label: string; id: TitanSkillId | null };
type SpotId = "ger" | "work" | "merchant" | "herald" | "banner";
export type CampSpotId = SpotId;
type Step = "camp" | "map" | "dungeon" | "ready";
/** 고른 던전 — null 은 지금 지역 사냥터 */
type Pick = HubCard | null;

/** 캠프 그림(756 × 1344) 위 자리 — [x, y, 폭, 높이] 퍼센트 · 이름표는 상자 아래 가운데 */
const SPOTS: Record<SpotId, { name: string; box: [number, number, number, number] }> = {
  ger: { name: "게르", box: [30, 15, 40, 18] },
  // 대장장이 자리는 일하기로(2026-12-28 UI 리팩토링 3 · 4: 대장간은 장비 창 한 곳, 일하기는 아이콘 줄에서 캠프로)
  work: { name: "일하기", box: [2, 34, 44, 21] },
  merchant: { name: "상인", box: [53, 43.5, 46, 23] },
  herald: { name: "전령", box: [9, 58, 29, 16.5] },
  banner: { name: "출정 깃발", box: [40, 61, 32, 25] },
};
/** 정복 지도(756 × 1344) 위 지역 빈터 — 아래(첫 지역)에서 위로 [x, y] 퍼센트 */
const MAP_NODES: [number, number][] = [[50, 87], [48, 69], [48, 51], [50, 31], [52, 12]];

const cardIcon = (card: HubCard) =>
  card.id === "dodge" || card.id === "beat" || card.id === "forge"
    ? <ContentIcon name={card.id} />
    : <img className="nav-icon-svg" src={assetUrl(card.id === "tower" ? "ui/idle/tower.png" : card.id === "rift" ? "ui/idle/rift.png" : "ui/idle/expedition.png")} alt="" aria-hidden="true" />;

export function GerCamp(props: {
  areas: CampArea[];
  hereName: string;
  /** 모험 카드(titans/hubCards) — 싸우는 것은 던전, 대장간은 대장장이, 파견은 전령 */
  cards: HubCard[];
  power: string;
  skills: CampSkill[];
  /** 게르 — 오늘 귀환 정산을 받았나(routine claim) · 오프라인 상한 시간. 균열로 가는 길은 아래 균열 단추(cards 의 rift)가 맡는다 */
  rest: { done: boolean; capHours: number };
  /** 전령 — 기존 일일 퀘스트 · 시즌 패스 단추 줄(같은 클래스라 검사 스크립트가 그대로 찾는다) */
  heraldNode: ReactNode;
  /** 비단길 상인 — 시간별 랜덤 특가 상품 진열 */
  merchantNode?: ReactNode;
  dots: Partial<Record<SpotId, boolean>>;
  /** 일하기 서랍 열기(사냥 화면 아이콘 줄에서 옮겨 왔다) */
  onWork: () => void;
  onShop: () => void;
  /** 처음 열 곳 — 다른 화면의 "상점" 안내가 상인 말 상자를 바로 연다 */
  initialSpot?: SpotId;
  onSkills: () => void;
  onGo: (card: Pick) => void;
  onLocked: (hint: string) => void;
}) {
  const { areas, cards, dots } = props;
  const [step, setStep] = useState<Step>("camp");
  const [spot, setSpot] = useState<SpotId | null>(props.initialSpot ?? null);
  const [pick, setPick] = useState<Pick>(null);
  const card = (id: HubCard["id"]) => cards.find((c) => c.id === id);
  const dungeons = cards.filter((c) => c.id !== "forge" && c.id !== "expedition");
  const expedition = card("expedition"), dodge = card("dodge"), rift = card("rift");
  const locked = (c: HubCard) => { props.onLocked(c.lockHint ?? "아직 잠겨 있습니다"); };
  // 균열 바로 가기 (2026-12-21 라이브 점검 5번: 캠프에서 균열까지 다섯 번을 눌러야 했다) — 던전 목록과 같은 카드(잠금 · 남은 횟수)를 읽는다.
  // 잠겼으면 열리는 층을 단추에 적고 누르면 안내만(2026-12-21 라이브 재테스트 1번의 잠긴 균열 단추와 같은 처리)
  const openRift = () => { if (!rift) return; if (rift.locked) locked(rift); else props.onGo(rift); };
  const riftLine = !rift ? "" : rift.locked
    ? (rift.unlock && /^사냥터 STAGE \d+$/.test(rift.unlock.label) ? `${rift.unlock.label.replace("사냥터 ", "")}에 열립니다` : "아직 잠겨 있습니다")
    : rift.remaining.endsWith("완료") ? `${formatDuration(msUntilDailyReset() / 1000)} 뒤 초기화` : rift.remaining;
  // 초원 수비전 바로 가기(2026-12-22 라이브 점검: 마이페이지 · 캠프 · 출정 · 전령 어디서도 수비전 시작을 못 찾았다 — 깃발 → 지도 → 다음 땅을 눌러야 했다)
  const openDodge = () => { if (!dodge) return; if (dodge.locked) locked(dodge); else props.onGo(dodge); };
  const choose = (c: Pick) => { if (c?.locked) { locked(c); return; } setPick(c); setStep("ready"); };
  const back = () => setStep(step === "ready" ? "dungeon" : step === "dungeon" ? "map" : "camp");
  const tapArea = (a: CampArea) => {
    if (a.state === "here") { setStep("dungeon"); return; }
    if (a.state === "next" && dodge) { choose(dodge); return; }
    props.onLocked(a.state === "done" ? `${a.name}: 이미 정복한 땅입니다` : a.state === "open" ? `${a.name}: 사냥터에서 대장을 넘으면 닿아요` : `${a.name}: 앞 지역을 먼저 정복하세요`);
  };

  if (step !== "camp") {
    const title = step === "map" ? "정복 지도" : step === "dungeon" ? "던전 고르기" : "출정 준비 확인";
    return (
      <section className={`hub-page ger-camp camp-step step-${step}`} aria-label={title}>
        <header className="camp-step-head">
          <button type="button" className="camp-back" onClick={back} aria-label="뒤로">‹</button>
          <h3>{title}</h3>
          <button type="button" className="camp-home" onClick={() => setStep("camp")}>캠프</button>
        </header>
        {step === "map" && (
          <div className="camp-map" style={{ "--map-art": `url(${assetUrl("ui/camp/map.webp")})` } as CSSProperties}>
            {areas.map((a, i) => (
              <button key={a.id} type="button" className={`camp-node is-${a.state}`} data-area={a.id} style={{ left: `${MAP_NODES[i]?.[0] ?? 50}%`, top: `${MAP_NODES[i]?.[1] ?? 50}%` }} onClick={() => tapArea(a)}>
                <i aria-hidden="true">{a.state === "done" ? "✓" : a.state === "here" ? "⚑" : a.state === "locked" ? "✕" : i + 1}</i>
                <b>{a.name}</b><small>{a.note}</small>
              </button>
            ))}
          </div>
        )}
        {step === "dungeon" && (
          <div className="hub-cards nav-popup-grid camp-dungeons">
            <button type="button" data-card="hunt" className="hub-card camp-hunt" onClick={() => choose(null)}>
              <ContentIcon name="hunt" />
              <span className="hub-card-body"><b>사냥터</b><small className="hub-remaining">{props.hereName}</small></span>
            </button>
            {dungeons.map((c) => (
              <button key={c.id} type="button" data-card={c.id} data-gives={c.gives} title={c.gives ? `${c.desc} · 얻는 것: ${c.gives}` : c.desc} className={`hub-card ${c.locked ? "tab-locked" : ""} ${c.dot ? "has-dot" : ""}`} style={{ "--card-art": `url(${assetUrl(`ui/content-cards/${c.id}.webp`)})` } as CSSProperties} onClick={() => choose(c)}>
                {cardIcon(c)}
                <span className="hub-card-body">
                  <b>{c.label}{c.dot && <i className="hub-dot" aria-label="지금 할 수 있음" />}</b>
                  <small className={`hub-remaining ${c.locked && c.unlock ? "hub-unlock-line" : ""}`}>{c.locked && c.unlock ? c.unlock.label : c.remaining}</small>
                </span>
                {c.locked && <img className="tab-lock" src={assetUrl("ui/idle/lock.png")} alt="" />}
              </button>
            ))}
          </div>
        )}
        {step === "ready" && (
          <div className="camp-ready">
            <div className="camp-ready-target">
              {pick ? cardIcon(pick) : <ContentIcon name="hunt" />}
              <span><b>{pick ? pick.label : `사냥터 · ${props.hereName}`}</b><small>{pick ? pick.desc : "지금 지역에서 계속 사냥 · 대장을 넘어 다음 층으로"}</small>{pick?.gives && <small>얻는 것: {pick.gives}</small>}</span>
            </div>
            <dl className="camp-ready-rows">
              <div><dt>전투력</dt><dd><b>{props.power}</b></dd></div>
              <div>
                <dt>스킬</dt>
                <dd className="camp-ready-skills">
                  {props.skills.map((s) => <span key={s.slot} title={s.label} className={s.id ? "" : "empty"}>{s.id ? <SkillIcon id={s.id} size={26} /> : <i aria-hidden="true" />}</span>)}
                  <button type="button" onClick={props.onSkills}>바꾸기</button>
                </dd>
              </div>
              <div className="is-soon"><dt>펫</dt><dd>준비 중</dd></div>
              <div className="is-soon"><dt>변신</dt><dd>준비 중</dd></div>
            </dl>
            <button type="button" className="camp-depart" onClick={() => { setStep("camp"); props.onGo(pick); }}>출정 ›</button>
          </div>
        )}
      </section>
    );
  }

  const panel = (() => {
    if (spot === "ger") return (
      <>
        <b>게르 · 휴식</b>
        {/* 귀환 정산과 균열을 같은 '정산'으로 불러 섞였다(2026-12-21 라이브 점검 5번) — 게르는 귀환 정산만 설명하고, 단추는 균열이라고 적는다 */}
        <p>떠나 있는 동안에도 사냥이 이어집니다(최대 {props.rest.capHours}시간). 쌓인 몫은 다시 들어올 때 {NAMES.idleClaim}으로 받습니다.{props.rest.done ? ` 오늘 ${NAMES.idleClaim}은 받았습니다.` : ""}</p>
        <p>{NAMES.rift}에서는 방치 2시간치를 바로 받습니다.</p>
        {rift && <button type="button" className={rift.locked ? "is-locked" : undefined} onClick={openRift}>{rift.locked ? `${NAMES.rift} · ${riftLine}` : `${NAMES.rift} ›`}</button>}
      </>
    );
    if (spot === "work") return (
      <>
        <b>일하기</b>
        <p>골드를 들여 일을 맡기면 시간마다 골드가 들어옵니다.</p>
        <button type="button" className="camp-work-open" onClick={props.onWork}>일하기 ›</button>
      </>
    );
    if (spot === "merchant") return (
      <>
        <b>비단길 시간별 특가 상인</b>
        {props.merchantNode ?? <p>먹이와 재료를 막 들여왔소. 구경하고 가시오.</p>}
        <button type="button" className="camp-merchant-all" onClick={props.onShop}>전체 상점 가기 ›</button>
      </>
    );
    if (spot === "herald") return (
      <>
        <b>부족 전령</b>
        <p>칸께서 맡기신 일이 있습니다!</p>
        {props.heraldNode}
        {expedition && <button type="button" className={expedition.locked ? "tab-locked" : ""} onClick={() => (expedition.locked ? locked(expedition) : props.onGo(expedition))}>{expedition.label} · {expedition.remaining} ›</button>}
      </>
    );
    if (spot === "banner") return (
      <>
        <b>출정 깃발</b>
        <p>스킬 · 펫 · 변신을 갖추고 정복 지도로 떠나요.</p>
        <div className="camp-banner-row">
          <button type="button" onClick={props.onSkills}>스킬</button>
          <button type="button" className="tab-locked" onClick={() => props.onLocked("펫 교체는 준비 중이에요")}>펫 · 준비 중</button>
          <button type="button" className="tab-locked" onClick={() => props.onLocked("변신은 준비 중이에요")}>변신 · 준비 중</button>
        </div>
        {dodge && <button type="button" className={dodge.locked ? "tab-locked" : undefined} onClick={openDodge}>{dodge.label} ›</button>}
        <button type="button" className="camp-depart" onClick={() => { setSpot(null); setStep("map"); }}>출정 › 정복 지도</button>
      </>
    );
    return null;
  })();

  return (
    <section className="hub-page ger-camp" aria-label="게르 캠프">
      <div className={`camp-scene${spot ? " has-panel" : ""}`} style={{ "--camp-art": `url(${assetUrl("ui/camp/lobby.webp")})` } as CSSProperties} onClick={() => setSpot(null)}>
        <div className="camp-art">
        {(Object.keys(SPOTS) as SpotId[]).map((id) => {
          const [x, y, w, h] = SPOTS[id].box;
          return (
            <button key={id} type="button" className={`camp-spot spot-${id} ${spot === id ? "on" : ""}`} data-spot={id} aria-expanded={spot === id} style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%` }} onClick={(e) => { e.stopPropagation(); setSpot((s) => (s === id ? null : id)); }}>
              <span className="camp-plate">{SPOTS[id].name}{dots[id] && <i className="hub-dot" aria-label="지금 할 수 있음" />}</span>
            </button>
          );
        })}
        {rift && (
          <button type="button" className={`camp-rift ${rift.locked ? "is-locked" : ""}`} data-camp="rift" onClick={(e) => { e.stopPropagation(); setSpot(null); openRift(); }}>
            <img src={assetUrl("ui/idle/rift.png")} alt="" aria-hidden="true" />
            <span><b>{NAMES.rift}</b><small>{riftLine}</small></span>
          </button>
        )}
        {dodge && (
          <button type="button" className={`camp-dodge ${dodge.locked ? "is-locked" : ""}`} data-camp="dodge" onClick={(e) => { e.stopPropagation(); setSpot(null); openDodge(); }}>
            {cardIcon(dodge)}
            <span><b>{dodge.label}</b><small>{dodge.locked && dodge.unlock ? dodge.unlock.label.replace("사냥터 ", "") + "에 열립니다" : dodge.remaining}</small></span>
          </button>
        )}
        </div>
        {panel && <div className={`camp-panel at-${spot}`} role="dialog" aria-label={SPOTS[spot!].name} onClick={(e) => e.stopPropagation()}>{panel}</div>}
      </div>
    </section>
  );
}
