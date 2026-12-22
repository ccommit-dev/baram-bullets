import { useEffect, useRef, useState } from "react";
import { assetUrl } from "../asset";
import "./studioSplash.css";

/**
 * 시작 로고 · 리소스 로딩 (2026-12-22 사용자: "맨처음 접근시 게임회사로고도 추가" · "리소스 로딩바도 같이 퍼센트까지 보이면서").
 * 켤 때마다 한 번 — 회사 로고 아래 막대가 실제로 받은 리소스 수만큼 차고 퍼센트를 적는다.
 * 일(tasks)은 부른 쪽이 넘긴다(사냥터 묶음 · 표지 그림 · 글꼴). 저장 읽기(ready)도 한 칸으로 센다.
 * 다 받고 MIN_MS 가 지나면 0.3초에 걸쳐 사라진다. 어떤 일이 끝나지 않아도 MAX_MS 에는 넘어간다.
 * 자동 브라우저(navigator.webdriver — 검사 · 스토어 캡처)는 건너뛴다. ?splash=1 이면 검사에서도 켠다.
 */
const MIN_MS = 1300;
const MAX_MS = 9000;

export function studioSplashWanted(): boolean {
  if (typeof window === "undefined") return false;
  const q = new URLSearchParams(window.location.search).get("splash");
  if (q === "1") return true;
  if (q === "0") return false;
  return !(typeof navigator !== "undefined" && navigator.webdriver);
}

/** 그림 한 장 — 실패해도 끝난 것으로 센다(막대가 멈추지 않게) */
export function preloadImage(path: string): Promise<void> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = img.onerror = () => resolve();
    img.src = assetUrl(path);
  });
}

export function StudioSplash({ ready, tasks, onDone }: { ready: boolean; tasks: () => Promise<unknown>[]; onDone: () => void }) {
  const [done, setDone] = useState(0);
  const [total, setTotal] = useState(1);
  const [shown, setShown] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const started = useRef(performance.now());
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    const list = tasks();
    setTotal(list.length + 1);
    let alive = true;
    for (const t of list) t.catch(() => undefined).then(() => { if (alive) setDone((n) => n + 1); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const count = done + (ready ? 1 : 0);
  const target = Math.min(100, Math.round((count / total) * 100));

  // 숫자는 목표를 따라 부드럽게 오른다(한 번에 건너뛰지 않게)
  useEffect(() => {
    if (shown >= target) return;
    const id = requestAnimationFrame(() => setShown((v) => Math.min(target, v + Math.max(1, Math.ceil((target - v) / 6)))));
    return () => cancelAnimationFrame(id);
  }, [shown, target]);

  useEffect(() => {
    if (leaving) return;
    const finish = () => { setLeaving(true); window.setTimeout(() => doneRef.current(), 300); };
    if (shown >= 100) {
      const wait = Math.max(0, MIN_MS - (performance.now() - started.current));
      const id = window.setTimeout(finish, wait + 150);
      return () => window.clearTimeout(id);
    }
    const id = window.setTimeout(finish, Math.max(0, MAX_MS - (performance.now() - started.current)));
    return () => window.clearTimeout(id);
  }, [shown, leaving]);

  return (
    <div className={`studio-splash ${leaving ? "is-leaving" : ""}`} role="status" aria-live="polite" aria-label={`불러오는 중 ${shown}%`}>
      <img className="studio-splash-logo" src={assetUrl("brand/ccommit-games-logo.png")} alt="CCOMMIT GAMES" />
      <div className="studio-splash-load">
        <span className="studio-splash-bar" aria-hidden="true"><i style={{ width: `${shown}%` }} /></span>
        <span className="studio-splash-text"><small>{shown >= 100 ? "준비 완료" : "리소스 불러오는 중"}</small><b>{shown}%</b></span>
      </div>
    </div>
  );
}
