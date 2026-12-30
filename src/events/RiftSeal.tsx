/**
 * 균열 막기 화면 (2026-12-07) — 규칙은 events/riftSealRules.ts.
 * 오른쪽 균열에서 몬스터가 걸어 나오고, 두드리면 맞는다(크리티컬 · 연타 · 화면 멈칫). 20초 뒤 등급과 보상.
 * 오른쪽 위 '자동'은 바로 끝낸다 — 지금까지 막은 만큼(최소 ×1.0)으로 정산.
 */
import { CloseX } from "../ui/CloseX";
import { weaponHuntLevel } from "../titans/weapons";
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import type { CharacterProgress } from "../progression/model";
import type { HuntingAreaDef } from "../titans/model";
import type { TitanMonsterKind } from "../titans/model";
import { AllyArt, MonsterArt } from "../titans/SpriteArt";
import { EquippedCharacter } from "../ui/EquippedCharacter";
import { heroFrames } from "../titans/spriteAnim";
import { RewardChip } from "../ui/RewardIcon";
import { formatGold } from "../titans/model";
import { riftCharExp } from "../titans/characterLevel";
import { ALLIES_ON } from "../progression/contentCut";
import { RIFT_ROOM_SEC, riftRoomKillsFor } from "./riftRoom";
import {
  RIFT_BOSS_AT_MS, RIFT_BOSS_HP, RIFT_BOSS_SCORE, RIFT_COMBO_GAP_MS, RIFT_GRADE_MIN, RIFT_MONSTER_HP, RIFT_SEAL_MS, RIFT_WALK_MS,
  riftCritChance, riftGrade, riftGradeMult, riftSpawnGapMs, riftTapDamage, type RiftGrade,
} from "./riftSealRules";

export type RiftBase = { name: string; gold: number; exp: number; materials: number; shards: number; mult: number };
export type RiftResult = { score: number; grade: RiftGrade; mult: number };

/**
 * 등급별 보상표 — 균열에 들어가기 전에 보여 준다(2026-12-21 라이브 점검 5번: 등급이 보상을 얼마나 바꾸는지 시작 전엔 알 수 없었다).
 * gold · materials 는 C 등급(×1.0) 기준 값. 결과 화면(grantRift)과 같은 식 — 은화 · 강화석 · 캐릭터 EXP 만 등급을 탄다.
 * 2026-12-30 균열이 방 전투(events/riftRoom)가 되어 "막은 수" 대신 처치 수 문턱(점수 ÷ RIFT_ROOM_KILL_SCORE)을 적는다
 */
export function RiftGradeTable({ gold, materials, exp }: { gold: number; materials: number; exp: number }) {
  const rows = RIFT_GRADE_MIN.map((r, i) => ({ ...r, min: riftRoomKillsFor(r.min), max: RIFT_GRADE_MIN[i + 1] ? riftRoomKillsFor(RIFT_GRADE_MIN[i + 1].min) - 1 : null, mult: riftGradeMult(r.grade) })).reverse();
  return (
    <div className="rift-grades" data-rift="grades">
      <table>
        <thead><tr><th>등급</th><th>처치 수</th><th>은화</th><th>강화석</th><th>캐릭터 EXP</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.grade} data-grade={r.grade}>
              <td><em className={`rs-grade g-${r.grade}`}>{r.grade}</em> <small>×{r.mult.toFixed(1)}</small></td>
              <td>{r.max === null ? `${r.min} 이상` : `${r.min}~${r.max}`}</td>
              <td>{formatGold(Math.floor(gold * r.mult))}</td>
              <td>{Math.floor(materials * r.mult)}</td>
              <td>{riftCharExp(r.mult)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {/* 2026-12-22 라이브 점검: 화요일 '강화석 3배' 제목 옆에 기본 18 이 보여 배율 기준이 헷갈렸다 — 표 값은 오늘 배율을 이미 곱한 값이다 */}
      <small>표의 숫자는 오늘 요일과 이벤트 배율을 곱한 값입니다. D는 하나도 잡지 못했을 때 받는 참가 보상입니다.</small>
      <small>{RIFT_ROOM_SEC}초 동안 멈추면 쏘고 움직이면 탄막을 피합니다. 계정 EXP는 등급과 관계없이 {exp.toLocaleString()}입니다.</small>
    </div>
  );
}

type Mon = { id: number; kind: TitanMonsterKind; boss: boolean; lane: number; born: number; hp: number; maxHp: number; hitKey: number; lastHit: number; downAt: number };
type Pop = { id: number; x: number; y: number; text: string; crit: boolean; at: number };

const LANES = [0.66, 0.78, 0.9];   // 바닥 높이(필드 높이 비율)

export function RiftSeal({ base, area, party, progress, onFinish, onClose }: {
  base: RiftBase;
  area: HuntingAreaDef;
  party: string[];
  progress: CharacterProgress;
  /** 판이 끝났다 — 부모가 보상을 준다(한 번만 부른다) */
  onFinish: (r: RiftResult) => void;
  onClose: () => void;
}) {
  const [now, setNow] = useState(0);
  const startRef = useRef(0);
  const monsRef = useRef<Mon[]>([]);
  const popsRef = useRef<Pop[]>([]);
  const nextSpawnRef = useRef(300);
  const idRef = useRef(1);
  const scoreRef = useRef(0);
  const comboRef = useRef({ n: 0, last: -9999, best: 0 });
  const bossSpawnedRef = useRef(false);
  const [shake, setShake] = useState(0);
  const [heroPulse, setHeroPulse] = useState(0);
  const [result, setResult] = useState<RiftResult | null>(null);
  const finishedRef = useRef(false);

  const finish = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const grade = riftGrade(scoreRef.current);
    const r = { score: scoreRef.current, grade, mult: riftGradeMult(grade) };
    setResult(r);
    onFinish(r);
  };

  // 시계 — requestAnimationFrame 한 줄. 몬스터 걷기 · 등장 · 새어 나감은 시각으로 계산한다
  useEffect(() => {
    let raf = 0;
    startRef.current = performance.now();
    const step = () => {
      const t = performance.now() - startRef.current;
      if (!finishedRef.current) {
        // 등장
        if (t >= nextSpawnRef.current && t < RIFT_SEAL_MS - 1200) {
          const kinds = area.normalKinds;
          const lane = Math.floor(Math.random() * LANES.length);
          monsRef.current.push({ id: idRef.current++, kind: kinds[Math.floor(Math.random() * kinds.length)], boss: false, lane, born: t, hp: RIFT_MONSTER_HP, maxHp: RIFT_MONSTER_HP, hitKey: 0, lastHit: -9999, downAt: 0 });
          nextSpawnRef.current = t + riftSpawnGapMs(t);
        }
        if (!bossSpawnedRef.current && t >= RIFT_BOSS_AT_MS) {
          bossSpawnedRef.current = true;
          monsRef.current.push({ id: idRef.current++, kind: "boss" as TitanMonsterKind, boss: true, lane: 1, born: t, hp: RIFT_BOSS_HP, maxHp: RIFT_BOSS_HP, hitKey: 0, lastHit: -9999, downAt: 0 });
        }
        // 새어 나감 · 쓰러진 몬스터 치우기
        monsRef.current = monsRef.current.filter((m) => (m.downAt ? t - m.downAt < 450 : t - m.born < (m.boss ? RIFT_SEAL_MS : RIFT_WALK_MS)));
        popsRef.current = popsRef.current.filter((p) => t - p.at < 700);
        if (t >= RIFT_SEAL_MS) finish();
      }
      setNow(t);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** 몬스터 그림이 있는 자리(필드 %) — 아래 render 와 같은 식 */
  const monAt = (m: Mon, t: number) => {
    const walk = Math.min(1, (t - m.born) / (m.boss ? 2600 : RIFT_WALK_MS));
    return { x: m.boss ? 88 - walk * 28 : 88 - walk * 54, y: LANES[m.lane] * 100 };
  };
  // 빈 바닥을 눌러도 가장 가까운 몬스터를 친다(2026-12-22 라이브 점검: 20초 내내 두드렸는데 막음 0 — 몬스터가 4초 만에 지나가
  //   본 자리를 누르면 이미 비어 있었다). 몬스터 단추를 바로 누른 것은 그 몬스터를 친다
  const hitNearest = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (finishedRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * 100, py = ((e.clientY - rect.top) / rect.height) * 100;
    const t = performance.now() - startRef.current;
    let best: Mon | null = null, bestD = Infinity;
    for (const m of monsRef.current) {
      if (m.downAt) continue;
      const a = monAt(m, t), d = Math.abs(a.x - px) + Math.abs(a.y - 8 - py) * 0.5;
      if (d < bestD) { bestD = d; best = m; }
    }
    if (best) strike(best, e.clientX, e.clientY, rect);
  };
  const hit = (m: Mon, e: ReactPointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const rect = (e.currentTarget.closest(".rs-field") as HTMLElement | null)?.getBoundingClientRect();
    strike(m, e.clientX, e.clientY, rect);
  };
  const strike = (m: Mon, clientX: number, clientY: number, rect: DOMRect | undefined) => {
    if (finishedRef.current || m.downAt) return;
    const t = performance.now() - startRef.current;
    const c = comboRef.current;
    c.n = t - c.last <= RIFT_COMBO_GAP_MS ? c.n + 1 : 1;
    c.last = t;
    c.best = Math.max(c.best, c.n);
    const crit = Math.random() < riftCritChance(c.n);
    m.hp -= riftTapDamage(crit);
    m.hitKey += 1;
    m.lastHit = t;
    setHeroPulse((p) => p + 1);
    const x = rect ? ((clientX - rect.left) / rect.width) * 100 : 50;
    const y = rect ? ((clientY - rect.top) / rect.height) * 100 : 50;
    popsRef.current.push({ id: idRef.current++, x, y, text: crit ? `크리티컬! ${riftTapDamage(true)}` : `${riftTapDamage(false)}`, crit, at: t });
    if (crit) setShake((s) => s + 1);
    if (m.hp <= 0) {
      m.downAt = t;
      scoreRef.current += m.boss ? RIFT_BOSS_SCORE : 1;
      if (m.boss) setShake((s) => s + 1);
    }
  };

  const left = Math.max(0, RIFT_SEAL_MS - now);
  const combo = comboRef.current;
  const comboLive = now - combo.last <= RIFT_COMBO_GAP_MS && combo.n >= 3;
  const grade = riftGrade(scoreRef.current);
  const heroMode = now - comboRef.current.last < 260 ? "attack" : "idle";

  return (
    <div className="rift-seal" role="dialog" aria-label="균열 막기" style={{ "--area-sky": area.sky, "--area-background": `url(${area.background})` } as CSSProperties}>
      <div className="rs-top">
        {!result && <CloseX className="screen-x" onClose={onClose} />}
        <b className="rs-title">{base.name} · 균열 막기</b>
        <span className="rs-score" data-rs="score">막음 {scoreRef.current} · <em className={`rs-grade g-${grade}`}>{grade}</em></span>
        {!result && <button type="button" className="rs-auto" onClick={(e) => { e.stopPropagation(); finish(); }}>자동</button>}
      </div>
      <i className="rs-timer" aria-hidden="true"><em style={{ width: `${(left / RIFT_SEAL_MS) * 100}%` }} /></i>
      <div key={shake} className={`rs-field ${shake ? "rs-shake" : ""}`} onPointerDown={hitNearest}>
        <i className="rs-portal" aria-hidden="true" />
        <div className="rs-party" aria-hidden="true">
          {party.slice(0, 3).map((id, i) => <AllyArt key={id} id={id as never} attacking pulse={heroPulse + i} partySlot={i} engaged />)}
          <span className="rs-hero">
            <EquippedCharacter worn={progress.equippedGear} wornLevels={progress.gearSetLevels} mode={heroMode} frame={Math.floor(now / 90) % heroFrames(heroMode)} weaponKind={progress.equippedWeaponKind ?? "sword"} weaponLevel={weaponHuntLevel(progress.equippedWeaponKind ?? "sword", progress.equippedWeaponLevel, progress.expeditionWeaponForge ?? {})} character={progress.activeCharacter} armorLevel={progress.armorLevel} />
          </span>
        </div>
        {monsRef.current.map((m) => {
          // 균열(오른쪽 88%)에서 대열 앞(34%)까지 걷는다. 대장은 60% 에서 멈춰 버틴다
          const { x } = monAt(m, now);
          const state = m.downAt ? "defeat" : now - m.lastHit < 260 ? "hit" : "idle";
          return (
            <button
              key={m.id}
              type="button"
              className={`rs-mon ${m.boss ? "is-boss" : ""} ${m.downAt ? "is-down" : ""}`}
              data-rs="mon"
              style={{ left: `${x}%`, top: `${LANES[m.lane] * 100}%`, zIndex: 10 + m.lane } as CSSProperties}
              onPointerDown={(e) => hit(m, e)}
              aria-label={m.boss ? "균열 대장" : "균열 몬스터"}
            >
              <MonsterArt kind={m.kind} area={area} boss={m.boss} state={state} hitKey={m.hitKey} />
              {!m.downAt && <i className="rs-hp"><em style={{ width: `${(m.hp / m.maxHp) * 100}%` }} /></i>}
            </button>
          );
        })}
        {popsRef.current.map((p) => (
          <b key={p.id} className={`rs-pop ${p.crit ? "crit" : ""}`} style={{ left: `${p.x}%`, top: `${p.y}%` }}>{p.text}</b>
        ))}
        {comboLive && <b className="rs-combo" key={combo.n}>{combo.n} 연타</b>}
        {now < 1600 && !result && <p className="rs-hint">균열에서 몬스터가 나온다 · 두드려 막자!</p>}
      </div>
      {result && (
        <div className="rs-result" onClick={onClose}>
          <b className={`rs-grade big g-${result.grade}`}>{result.grade}</b>
          <span>막은 몬스터 {result.score} · 최고 연타 {combo.best} · 보상 ×{result.mult.toFixed(1)}</span>
          {result.score === 0 && <small className="rs-base-note">막은 몬스터가 없어 참가 보상(D, ×0.3)만 받습니다.</small>}
          <div className="rs-loot">
            <RewardChip kind="silver" label={`은화 +${formatGold(Math.floor(base.gold * result.mult))}`} />
            <RewardChip kind="seasonXp" label={`캐릭터 EXP +${riftCharExp(result.mult)}`} />
            <RewardChip kind="seasonXp" label={`계정 EXP +${base.exp.toLocaleString()}`} />
            <RewardChip kind="materials" label={`강화석 +${Math.floor(base.materials * result.mult)}`} />
            {ALLIES_ON && <RewardChip kind="shards" label={`조각 +${base.shards}`} />}   {/* 동료 제외 중엔 미리보기처럼 숨긴다(2026-12-18 QA 평가: 미리보기에 없던 조각 +2) */}
            {base.mult > 1 && <small>이벤트 ×{base.mult}</small>}
          </div>
          <button type="button" className="cta rs-close">받기</button>
        </div>
      )}
    </div>
  );
}
