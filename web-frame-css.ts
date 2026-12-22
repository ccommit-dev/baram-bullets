/**
 * PC 웹 세로 기둥용 CSS 변환 (2026-10-20, src/ui/webFrame.ts) — vite 가 모든 CSS 에 건다.
 * @media 는 창 폭을 보므로, 기둥(WEB_FRAME_W) 안에서 폰 규칙이 켜지고 데스크톱 규칙이 꺼지게 옮긴다. 모바일 결과는 바뀌지 않는다:
 *  1) (max-width: N) 이고 N ≥ 기둥 폭 → 블록 바로 뒤에 같은 규칙을 `:where(html.web-frame)` 를 붙여 한 번 더(:where 라 우선순위 그대로 · 자리도 그대로)
 *     세로 (orientation: portrait) · 가로 아님(not all and (orientation: landscape) …) 도 같다 — 기둥은 늘 세로인데 창이 가로라 꺼졌다. PC 에서만 성장 탭 · 하단 메뉴가 겹쳐 보인 원인(2026-12-14)
 *  2) (min-width: N) · 가로 (orientation: landscape) → 블록 안 선택자에 `:where(html:not(.web-frame))` — 기둥 안에선 꺼진다
 *  3) 숫자vw → calc(숫자 * var(--vw, 1vw)) — 기둥이면 --vw 가 기둥 폭의 1%, 아니면 1vw 그대로
 *  4) 폭 · 방향을 보는데 위 어느 갈래에도 안 맞는 @media(조건 여럿 · screen and … · @supports 안 등)는 빌드를 멈춘다 — 예전엔 말없이 지나쳐
 *     PC 기둥에서 창 폭 기준으로 남았다(12-14 성장 탭 · 하단 메뉴 겹침과 같은 갈래, 2026-12-18 점검 7/7). 조건 하나짜리로 풀어 쓴다.
 *     의도한 예외: (max-width: N<기둥) 은 기둥 안에서 꺼지는 게 맞고, (min-width: N≤기둥) 은 기둥 안에서도 켜지는 게 맞다
 */
import type { AtRule, Plugin, Rule } from "postcss";

export const WEB_FRAME_W = 460;
const ON = ":where(html.web-frame)";
const OFF = ":where(html:not(.web-frame))";

/** 괄호 밖 쉼표에서만 자른다 — split(",") 는 .a:is(.b, .c) 를 괄호 안에서 잘라 선택자 뜻을 바꿨다(2026-12-21 점검 7/7-3) */
function splitTop(selector: string): string[] {
  const out: string[] = [];
  let depth = 0, from = 0;
  for (let i = 0; i < selector.length; i++) {
    const ch = selector[i];
    if (ch === "(" || ch === "[") depth++;
    else if (ch === ")" || ch === "]") depth = Math.max(0, depth - 1);
    else if (ch === "," && depth === 0) { out.push(selector.slice(from, i)); from = i + 1; }
  }
  out.push(selector.slice(from));
  return out;
}

function scope(selector: string, prefix: string, onRoot: string): string {
  return splitTop(selector).map((s) => {
    const t = s.trim();
    if (/^(html|:root)\b/.test(t)) return t.replace(/^(html|:root)/, (m) => `${m}${onRoot}`);
    return `${prefix} ${t}`;
  }).join(", ");
}

function rulesIn(at: AtRule): Rule[] {
  const out: Rule[] = [];
  at.each((n) => {
    if (n.type === "rule") out.push(n as Rule);
    // @media 바로 아래 규칙만 옮길 수 있다 — @supports · @layer 속 규칙은 말없이 빠져 PC 기둥에서 꺼진 채 남았다(2026-12-21 점검 7/7-3). keyframes 는 옮길 필요가 없다
    else if (n.type === "atrule" && !/keyframes$/.test((n as AtRule).name)) throw (n as AtRule).error(`web-frame-css: 폭 · 방향 @media 안의 @${(n as AtRule).name} 은 PC 기둥 변환이 못 옮겨요 — @media 를 그 안쪽으로 넣어 풀어 써 주세요 (${at.params})`);
  });
  return out;
}

export function webFrameCss(): Plugin {
  return {
    postcssPlugin: "web-frame-css",
    Once(root) {
      root.walkAtRules("media", (at) => {
        const p = at.params.replace(/\s+/g, " ").trim();
        const looksAtFrame = /width|orientation/.test(p);
        if (at.parent?.type !== "root") {
          if (looksAtFrame) throw at.error(`web-frame-css: 다른 규칙 안의 @media 는 PC 기둥 변환이 못 봐요 — 맨 바깥으로 꺼내 주세요 (${p})`);
          return;
        }
        const max = /^\(max-width: ?(\d+)px\)$/.exec(p);
        const min = /^\(min-width: ?(\d+)px\)$/.exec(p);
        // 'not all and (orientation: landscape) and …' = 가로가 아닐 때 — 기둥은 늘 세로라 기둥 안에선 켜져야 한다(2026-12-22 라이브 점검: 아래 가로 갈래가
        //   'landscape' 글자만 보고 huntFocus.css 전체를 PC 기둥에서 껐다 — 사냥 HUD 가 폰 배치로 안 바뀌어 STAGE 제목을 몬스터 체력 막대가 덮었다)
        const notLandscape = /^not all and \(orientation: ?landscape\)/.test(p);
        if ((max && Number(max[1]) >= WEB_FRAME_W) || /^\(orientation: ?portrait\)$/.test(p) || notLandscape) {
          const copies = rulesIn(at).filter((r) => !(r.parent && r.parent.type === "atrule" && /keyframes/.test((r.parent as AtRule).name))).map((r) => {
            const c = r.clone();
            c.selector = scope(r.selector, ON, ":where(.web-frame)");
            return c;
          });
          let after: import("postcss").ChildNode = at;
          for (const c of copies) { after.after(c); after = c; }
        } else if ((min && Number(min[1]) > WEB_FRAME_W) || /orientation: ?landscape/.test(p)) {
          for (const r of rulesIn(at)) r.selector = scope(r.selector, OFF, ":where(:not(.web-frame))");
        } else if (looksAtFrame && !(max && Number(max[1]) < WEB_FRAME_W) && !(min && Number(min[1]) <= WEB_FRAME_W)) {
          throw at.error(`web-frame-css: PC 기둥 변환이 모르는 @media 예요 — (max-width: N) 같은 조건 하나짜리로 풀어 써 주세요 (${p})`);
        }
      });
      root.walkDecls((d) => {
        if (d.prop.startsWith("--") && d.prop === "--vw") return;
        if (/\d(\.\d+)?vw\b/.test(d.value)) d.value = d.value.replace(/(-?\d*\.?\d+)vw\b/g, "calc($1 * var(--vw, 1vw))");
      });
    },
  };
}
webFrameCss.postcss = true;
