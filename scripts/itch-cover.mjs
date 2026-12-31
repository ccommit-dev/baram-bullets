/**
 * itch.io 표지(630×500) — 대표 그래픽(store/graphics-v2/feature-graphic.png)의 기사 · 양 떼 쪽을 배경으로 자르고,
 * 제목과 한 줄 소개는 출시 빌드 첫 화면 글꼴로 다시 얹는다. 대표 그래픽은 제목이 그림에 박혀 있어 그대로 자르면 글자가 잘린다 (2026-12-31)
 *
 *   npm run build:web && node scripts/itch-cover.mjs [파일=store/itch/cover.png]
 */
import { readFileSync } from "node:fs";
import { preview } from "vite";
import { launchBrowser } from "./launch-browser.mjs";

const OUT = process.argv[2] ?? "store/itch/cover.png", PORT = 5196;
const art = `data:image/png;base64,${readFileSync("store/graphics-v2/feature-graphic.png").toString("base64")}`;
const server = await preview({ preview: { port: PORT, strictPort: true }, logLevel: "error" });
const browser = await launchBrowser({ args: ["--no-sandbox", "--disable-gpu"] });
const page = await browser.newPage();
await page.setViewport({ width: 630, height: 500, deviceScaleFactor: 1 });
await page.goto(`http://localhost:${PORT}`, { waitUntil: "networkidle2" });
await page.waitForSelector(".title-logo b");
await page.evaluate(async (art) => {
  const font = getComputedStyle(document.querySelector(".title-logo b")).fontFamily;
  const d = document.createElement("div");
  // 그림을 높이 560 으로 키워(가로 1147) 왼쪽 515px 를 버린다 — 박힌 제목은 빠지고 기사 · 황금 양 · 개가 가운데 온다
  d.style.cssText = `position:fixed;inset:0;z-index:2147483647;overflow:hidden;font-family:${font};background:url(${art}) -515px -30px / 1147px 560px no-repeat`;
  d.innerHTML = `
    <i style="position:absolute;inset:0 0 auto 0;height:150px;background:linear-gradient(#0d1530cc,#0d153000)"></i>
    <b style="position:absolute;left:0;right:0;top:26px;text-align:center;font-size:62px;line-height:1.1;letter-spacing:1px;white-space:nowrap;color:#ffd84a;text-shadow:5px 0 #25131a,-5px 0 #25131a,0 5px #25131a,0 -5px #25131a,5px 5px #25131a,-5px 5px #25131a,9px 9px 0 #7a3b1a">초원기사키우기</b>
    <span style="position:absolute;left:50%;bottom:26px;transform:translateX(-50%);padding:7px 16px;font-size:24px;font-weight:800;line-height:1.3;white-space:nowrap;color:#25131a;background:#fff3c4;box-shadow:0 0 0 5px #25131a">양 떼를 모는 목동 방치형 RPG</span>`;
  document.body.append(d);
  await document.fonts.ready;
  await new Promise((r) => setTimeout(r, 300));
}, art);
await page.screenshot({ path: OUT });
await browser.close();
await server.close();
console.log(`itch-cover: ${OUT} (630×500)`);
