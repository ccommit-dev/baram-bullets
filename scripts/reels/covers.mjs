// 릴스 표지 — 빌드한 릴스의 시작 화면(보상 그림이 다 커진 순간)을 찍어 <id>/cover.webp 로 둔다.
// 피드는 릴스가 준비되기 전까지 이 그림을 보여 준다. 그 전에는 "불러오는 중…" 글자뿐이었다(2026-12-15).
// 쓰기: node scripts/reels/build.mjs 뒤에 node scripts/reels/covers.mjs
import { launchBrowser } from "../launch-browser.mjs";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { readFileSync, statSync } from "node:fs";
const SITE = "art-gen/out/reels/site";
const scenes = JSON.parse(readFileSync(`${SITE}/scenes.json`, "utf8"));
const browser = await launchBrowser({ args: ["--no-sandbox", "--allow-file-access-from-files"] });
let total = 0;
for (const id of scenes) {
  const page = await browser.newPage();
  await page.setViewport({ width: 360, height: 640, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true });
  await page.goto(pathToFileURL(resolve(`${SITE}/${id}/index.html`)).href, { waitUntil: "load" });
  await page.waitForFunction(() => window.__rf?.state().art, { timeout: 15000, polling: 100 });
  await page.evaluate(() => { window.__rf.restart(); window.__rf.step(0.95); });
  await page.screenshot({ path: `${SITE}/${id}/cover.webp`, type: "webp", quality: 72 });
  total += statSync(`${SITE}/${id}/cover.webp`).size;
  await page.close();
}
await browser.close();
console.log(`covers ${scenes.length} · ${Math.round(total / 1024)}KB`);
