// 황금 양 잡기(2026-12-28, 사용자 설계: "30초 동안 뛰어다니는 양을 탭하면 골드, 가끔 황금 양은 보석").
//   지역마다 셋째 판을 넘긴 다음 판(1~3 스테이지 뒤)에 하루 한 번. 사냥은 그대로 돌고 양만 위에 지나간다.
//   그림은 ui/sheep/*.png(나노바나나 3). 양 위치는 rAF 에서 transform 으로만 옮긴다(React 는 잡을 때만 다시 그린다).
import { useEffect, useRef, useState } from "react";
import "./sheepRun.css";
import { assetUrl } from "../asset";
import { huntBlocked } from "./huntPause";

export const SHEEP_RUN_SEC = 30;
/** 황금 양이 나올 확률 — 한 판 평균 2~3마리 */
export const GOLDEN_SHEEP_CHANCE = 0.1;
/** 하루 한 번 · 지역마다 — 날짜:지역 목록 */
const KEY = (h: string) => `dodgebullets:sheep-run:v1:${h}`;

export function sheepRunDone(userHash: string, day: string, areaId: string): boolean {
  try { return (JSON.parse(localStorage.getItem(KEY(userHash)) || "[]") as string[]).includes(`${day}:${areaId}`); } catch { return false; }
}
export function markSheepRun(userHash: string, day: string, areaId: string): void {
  try {
    const list = (JSON.parse(localStorage.getItem(KEY(userHash)) || "[]") as string[]).filter((k) => k.startsWith(`${day}:`));
    localStorage.setItem(KEY(userHash), JSON.stringify([...list, `${day}:${areaId}`]));
  } catch { /* 저장 못 해도 판은 돈다 */ }
}
/** 지역 첫 판 + 3 = 1~3 판을 지난 뒤 */
export function sheepRunStage(stageFrom: number): number { return stageFrom + 3; }

type Sheep = { id: number; golden: boolean; y: number; dir: 1 | -1; speed: number; born: number; hop: number };

export function SheepRun({ onCatch, onDone }: { onCatch: (golden: boolean, x: number, y: number) => void; onDone: (caught: number, golden: number) => void }) {
  const [sheep, setSheep] = useState<Sheep[]>([]);
  const [left, setLeft] = useState(SHEEP_RUN_SEC);
  const [count, setCount] = useState({ caught: 0, golden: 0 });
  const elRefs = useRef(new Map<number, HTMLButtonElement>());
  const S = useRef({ list: [] as Sheep[], elapsed: 0, nextSpawn: 0, id: 1, caught: 0, golden: 0, ended: false });

  useEffect(() => {
    let raf = 0, last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      const s = S.current;
      if (!huntBlocked() && !s.ended) {
        s.elapsed += dt;
        // 1~2초마다 한두 마리, 끝 5초는 몰려나온다
        if (s.elapsed >= s.nextSpawn && s.elapsed < SHEEP_RUN_SEC - 1) {
          const n = s.elapsed > SHEEP_RUN_SEC - 6 ? 2 : 1;
          for (let i = 0; i < n; i++) {
            const dir: 1 | -1 = Math.random() < 0.5 ? 1 : -1;
            s.list.push({ id: s.id++, golden: Math.random() < GOLDEN_SHEEP_CHANCE, y: 0.22 + Math.random() * 0.5, dir, speed: 0.16 + Math.random() * 0.12, born: s.elapsed, hop: Math.random() * 6 });
          }
          s.nextSpawn = s.elapsed + 0.9 + Math.random() * 0.8;
          setSheep([...s.list]);
        }
        // 화면 밖으로 나간 양은 지운다
        const before = s.list.length;
        s.list = s.list.filter((q) => (s.elapsed - q.born) * q.speed * (q.golden ? 1.35 : 1) < 1.25);
        if (s.list.length !== before) setSheep([...s.list]);
        for (const q of s.list) {
          const el = elRefs.current.get(q.id);
          if (!el) continue;
          const p = (s.elapsed - q.born) * q.speed * (q.golden ? 1.35 : 1);
          const x = q.dir === 1 ? -0.12 + p : 1.12 - p;
          const hop = Math.abs(Math.sin((s.elapsed + q.hop) * 9)) * 10;
          el.style.transform = `translate(${(x * 100).toFixed(2)}cqw, calc(${(q.y * 100).toFixed(2)}cqh - ${hop.toFixed(1)}px)) scaleX(${q.dir === 1 ? -1 : 1})`;
        }
        const sec = Math.max(0, Math.ceil(SHEEP_RUN_SEC - s.elapsed));
        setLeft((v) => (v === sec ? v : sec));
        if (s.elapsed >= SHEEP_RUN_SEC) { s.ended = true; onDone(s.caught, s.golden); }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    if (import.meta.env.DEV) (window as unknown as { __sheepRun?: unknown }).__sheepRun = { skip: () => { S.current.elapsed = SHEEP_RUN_SEC; }, state: () => ({ alive: S.current.list.length, caught: S.current.caught, golden: S.current.golden }) };
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const catchSheep = (q: Sheep, e: React.PointerEvent) => {
    e.stopPropagation();
    const s = S.current;
    if (s.ended || !s.list.some((x) => x.id === q.id)) return;
    s.list = s.list.filter((x) => x.id !== q.id);
    s.caught++; if (q.golden) s.golden++;
    setSheep([...s.list]);
    setCount({ caught: s.caught, golden: s.golden });
    onCatch(q.golden, e.clientX, e.clientY);
  };

  return (
    <div className="sheep-run" aria-label="황금 양 잡기">
      <div className="sheep-run-head" role="status">
        <b>황금 양 잡기</b>
        <span className="sheep-run-time" data-low={left <= 5 ? "1" : "0"}>{left}초</span>
        <small>양 {count.caught}마리{count.golden > 0 ? ` / 황금 양 ${count.golden}` : ""}</small>
      </div>
      {sheep.map((q) => (
        <button
          key={q.id}
          type="button"
          className={`sheep-run-sheep td-ignore ${q.golden ? "is-golden" : ""}`}
          ref={(el) => { if (el) elRefs.current.set(q.id, el); else elRefs.current.delete(q.id); }}
          aria-label={q.golden ? "황금 양" : "양"}
          onPointerDown={(e) => catchSheep(q, e)}
        >
          <img src={assetUrl(q.golden ? "ui/sheep/sheep-gold.png" : "ui/sheep/sheep.png")} alt="" draggable={false} />
        </button>
      ))}
    </div>
  );
}
