/**
 * 돈 들어오는 연출 (2026-12-09, 사용자: "돈 들어오는 이펙트 참고해서 우리 게임에도 넣어줘") — 처치하면 동전이 몬스터에서 튀어 올라
 * 바닥에 한 번 튕기고, 잠깐 흩어져 있다가 지갑 금화 아이콘으로 빨려 들어간다. 닿을 때마다 아이콘이 톡 커지고 동전 소리.
 *   참고 화면은 구조(흩어짐 → 모여 들어감)만 따른다 — 그림은 우리 금화(도트 팩이면 네모 도트, 아니면 둥근 금화).
 *   React 상태를 거치지 않는다: 사냥터 교전은 1초 미만이라 처치가 잦다 — body 위 고정 층에 <i> 를 붙이고 Web Animations 로 움직인 뒤 지운다.
 *   한 번에 떠 있는 동전은 MAX 개까지, 동작 줄이기 설정이면 끈다.
 */
import "./coinFly.css";

const MAX = 60;
let layer: HTMLDivElement | null = null;

function getLayer(): HTMLDivElement {
  if (layer && layer.isConnected) return layer;
  layer = document.createElement("div");
  layer.className = "coin-fly-layer";
  layer.setAttribute("aria-hidden", "true");
  document.body.appendChild(layer);
  return layer;
}

const reducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

export type CoinBurstOpt = {
  /** 동전 수 */
  count: number;
  /** 날아갈 곳(지갑 금화 아이콘) */
  target: Element | null;
  /** 대장 — 더 멀리 · 더 높이 튄다 */
  big?: boolean;
  /** 동전 하나가 닿을 때 */
  onArrive?: (i: number) => void;
};

/** from = 몬스터 그림 상자(화면 좌표) */
export function coinBurst(from: DOMRect, o: CoinBurstOpt): void {
  if (typeof document === "undefined" || document.hidden || !o.target || reducedMotion()) return;
  if (typeof Element === "undefined" || !("animate" in Element.prototype)) return;
  const t = o.target.getBoundingClientRect();
  if (t.width === 0 || from.width === 0) return;
  const L = getLayer();
  const room = Math.max(0, MAX - L.childElementCount);
  const n = Math.min(o.count, room);
  if (n <= 0) return;
  const tx = t.left + t.width / 2, ty = t.top + t.height / 2;
  const ox = from.left + from.width / 2, oy = from.top + from.height * 0.55;
  const ground = from.bottom - Math.min(14, from.height * 0.08);
  // 동전 그림 = 지갑 금화 아이콘 그 자체(2026-12-28 리소스 피드백 "금화 드랍이 노란 점으로만 보임") — 위 골드 표시와 같은 모양이라 '모으는 물건'으로 읽힌다.
  //   주소는 그 <img> 의 src 를 그대로 쓴다(Pages 하위 경로에서도 맞다). 그림이 없는 지갑이면 예전 둥근 금화
  const icon = o.target instanceof HTMLImageElement && o.target.currentSrc ? o.target.currentSrc : "";
  const half = icon ? (o.big ? 15 : 11) : o.big ? 7 : 5;   // 동전 크기 절반(CSS .coin-fly / .big / .icon 과 같다)
  const T = (x: number, y: number, s = 1) => `translate(${(x - half).toFixed(1)}px, ${(y - half).toFixed(1)}px) scale(${s})`;
  for (let i = 0; i < n; i += 1) {
    const el = document.createElement("i");
    el.className = (o.big ? "coin-fly big" : "coin-fly") + (icon ? " icon" : "");
    if (icon) { el.style.backgroundImage = `url("${icon}")`; el.style.setProperty("--land", `${380 + i * 30}ms`); }   // 닿는 순간(burst 끝) 반짝 — CSS ::after
    L.appendChild(el);
    // 흩어질 자리 — 몬스터 발밑 좌우로 부채꼴
    const side = (i % 2 ? 1 : -1) * (0.35 + Math.random() * 0.65);
    const spread = (o.big ? 90 : 52) * side;
    const lx = ox + spread, ly = ground + (Math.random() * 10 - 4);
    const peak = oy - (o.big ? 48 : 26) - Math.random() * (o.big ? 40 : 24);
    const burst = 380, bounce = 140, hold = 140 + Math.random() * 160 + i * 18, fly = 420 + Math.random() * 120;
    const total = burst + bounce + hold + fly;
    const at = (ms: number) => Math.min(1, ms / total);
    // 빨려 들어가는 길 — 지갑 쪽으로 휘는 한 번의 곡선(가운데 점을 옆으로 민다)
    const mx = (lx + tx) / 2 + (lx < tx ? -40 : 40), my = Math.min(ly, ty) + (ly - ty) * 0.35;
    const anim = el.animate(
      [
        { transform: T(ox, oy, 0.5), opacity: 0, offset: 0 },
        { transform: T((ox + lx) / 2, peak, 1), opacity: 1, offset: at(burst * 0.45), easing: "cubic-bezier(.4,0,1,1)" },
        { transform: T(lx, ly), opacity: 1, offset: at(burst), easing: "cubic-bezier(0,0,.4,1)" },
        { transform: T(lx + spread * 0.08, ly - 7), offset: at(burst + bounce * 0.5), easing: "cubic-bezier(.4,0,1,1)" },
        { transform: T(lx + spread * 0.12, ly), offset: at(burst + bounce) },
        { transform: T(lx + spread * 0.12, ly), offset: at(burst + bounce + hold), easing: "cubic-bezier(.55,0,.9,.6)" },
        { transform: T(mx, my, 0.9), offset: at(burst + bounce + hold + fly * 0.55) },
        { transform: T(tx, ty, 0.6), opacity: 1, offset: 1 },
      ],
      { duration: total, delay: i * 30, fill: "both" },
    );
    const done = () => { el.remove(); };
    anim.onfinish = () => { done(); o.onArrive?.(i); };
    anim.oncancel = done;
  }
}

/** 지갑 아이콘이 톡 커진다 — 동전이 닿을 때 */
export function coinPulse(target: Element | null): void {
  if (!target || !("animate" in target)) return;
  (target as HTMLElement).animate(
    [{ transform: "scale(1)" }, { transform: "scale(1.28)", filter: "brightness(1.35)" }, { transform: "scale(1)" }],
    { duration: 170, easing: "ease-out" },
  );
}
