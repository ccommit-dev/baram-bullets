/**
 * CSS 의 url() 도 스킨 팩으로 — 이펙트 띠(fx-sprites.css) 같은 그림은 assetUrl 을 거치지 않고 CSS 에 직접 적혀 있다.
 * 읽힌 스타일시트 규칙을 훑어 url() 이 가리키는 게임 경로를 skinUrl 로 바꾼다. 나중에 붙는 시트(지연 로드 조각의 CSS ·
 * 개발 서버의 <style>)는 head 를 지켜보다 붙는 대로 바꾼다. 원본 CSS 파일은 그대로다.
 */
import { skinUrl } from "./skinPack";

const URL_RE = /url\(\s*(["']?)([^"')]+)\1\s*\)/g;
const done = new WeakSet<CSSStyleSheet>();

/** url() 안 주소 → 게임 경로(public/ 아래). 이 사이트의 그림이 아니면 null */
function gamePath(u: string): string | null {
  if (/^(data|blob):/.test(u)) return null;
  let p = u;
  try { const abs = new URL(u, document.baseURI); if (abs.origin !== location.origin) return null; p = abs.pathname; } catch { return null; }
  const base = import.meta.env.BASE_URL;
  if (p.startsWith(base)) p = p.slice(base.length);
  return p.replace(/^\/+/, "") || null;
}

function rewriteValue(v: string): string | null {
  if (!v.includes("url(")) return null;
  let changed = false;
  const out = v.replace(URL_RE, (all, _q: string, u: string) => {
    const p = gamePath(u);
    const to = p ? skinUrl(p) : null;
    if (!to) return all;
    changed = true;
    return `url("${to}")`;
  });
  return changed ? out : null;
}

function rewriteRules(rules: CSSRuleList): void {
  for (const rule of Array.from(rules)) {
    const style = (rule as CSSStyleRule).style;
    if (style) {
      for (let i = 0; i < style.length; i += 1) {
        const name = style[i];
        const next = rewriteValue(style.getPropertyValue(name));
        if (next) style.setProperty(name, next, style.getPropertyPriority(name));
      }
    }
    const inner = (rule as CSSGroupingRule).cssRules;
    if (inner) rewriteRules(inner);
  }
}

function rewriteSheet(sheet: CSSStyleSheet | null): void {
  if (!sheet || done.has(sheet)) return;
  let rules: CSSRuleList;
  try { rules = sheet.cssRules; } catch { return; }   // 다른 출처 시트 — 읽을 수 없다(우리 그림도 아니다)
  done.add(sheet);
  rewriteRules(rules);
}

export function installSkinCss(): void {
  if (typeof document === "undefined") return;
  for (const s of Array.from(document.styleSheets)) rewriteSheet(s);
  const watch = (node: Node) => {
    if (node instanceof HTMLStyleElement) { rewriteSheet(node.sheet); return; }
    if (node instanceof HTMLLinkElement && node.rel === "stylesheet") {
      if (node.sheet) rewriteSheet(node.sheet);
      node.addEventListener("load", () => rewriteSheet(node.sheet), { once: true });
    }
  };
  new MutationObserver((list) => {
    for (const m of list) {
      for (const n of Array.from(m.addedNodes)) watch(n);
      // 개발 서버 HMR — 같은 <style> 의 글이 바뀌면 새 시트가 된다
      if (m.type === "characterData" || (m.type === "childList" && m.target instanceof HTMLStyleElement)) rewriteSheet((m.target instanceof HTMLStyleElement ? m.target : m.target.parentElement as HTMLStyleElement | null)?.sheet ?? null);
    }
  }).observe(document.head, { childList: true, subtree: true, characterData: true });
}
