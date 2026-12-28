/**
 * 첫 화면 번들 크기 검사 (2026-12-22 점검 7/7-2) — 로딩이 8.6초에서 12.0초로 늘어도 푸시 때 막는 검사가 없었다.
 *   node scripts/check-bundle-size.mjs <distDir>
 * <distDir>/index.html 이 바로 가리키는 js(script src · modulepreload)를 gzip 으로 더해 상한을 넘으면 FAIL.
 * lazy 조각은 첫 그리기를 막지 않아 세지 않는다. 상한은 12-22 docs/game 에서 잰 323 KB 보다 조금 위에서 시작해 5초 목표에 맞춰 내린다
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

const LIMIT_KB = 360;

const dir = process.argv[2];
if (!dir) { console.error("사용법: node scripts/check-bundle-size.mjs <distDir>"); process.exit(1); }
const html = readFileSync(join(dir, "index.html"), "utf8");

// <script src> 와 <link rel="modulepreload" href> — 속성 순서는 가리지 않는다
const urls = [];
for (const [tag] of html.matchAll(/<script\b[^>]*>/gi)) {
  const src = tag.match(/\bsrc="([^"]+)"/i);
  if (src) urls.push(src[1]);
}
for (const [tag] of html.matchAll(/<link\b[^>]*>/gi)) {
  const href = tag.match(/\bhref="([^"]+)"/i);
  if (/\brel="modulepreload"/i.test(tag) && href) urls.push(href[1]);
}

// base(/baram-bullets/game/ · ./ · /)를 몰라도 — 앞 경로를 하나씩 떼며 dir 안에서 찾는다
function localFile(url) {
  const parts = url.split(/[?#]/)[0].split("/").filter((p) => p && p !== ".");
  for (let i = 0; i < parts.length; i += 1) {
    const f = join(dir, ...parts.slice(i));
    if (existsSync(f)) return f;
  }
  return null;
}

let total = 0;
const missing = [];
for (const url of urls.filter((u) => !/^(https?:)?\/\//.test(u) && /\.m?js(?:[?#]|$)/.test(u))) {
  const f = localFile(url);
  if (!f) { missing.push(url); continue; }
  const gz = gzipSync(readFileSync(f)).length;
  total += gz;
  console.log(`  ${(gz / 1024).toFixed(1).padStart(8)} KB  ${url}`);
}
const kb = total / 1024;
if (urls.length === 0 || (total === 0 && !missing.length)) {
  console.error(`FAIL: ${dir}/index.html 이 가리키는 js 가 없어요 — 빌드가 덜 됐나요`);
  process.exit(1);
}
if (missing.length) {
  console.error(`FAIL: index.html 이 가리키는 js 를 ${dir} 에서 못 찾았어요 — ${missing.join(", ")}`);
  process.exit(1);
}
if (kb > LIMIT_KB) {
  console.error(`FAIL: 첫 화면 js gzip ${kb.toFixed(1)} KB > 상한 ${LIMIT_KB} KB — 큰 모듈을 진입점에 정적 import 했는지 보세요(lazy 로 나누기)`);
  process.exit(1);
}
console.log(`ok: 첫 화면 js gzip ${kb.toFixed(1)} KB ≤ 상한 ${LIMIT_KB} KB`);
