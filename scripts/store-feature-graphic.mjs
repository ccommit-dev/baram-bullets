/**
 * 스토어 대표 이미지(1024×500) — 출시 빌드의 글꼴 · 제목 모양 · 앱 아이콘 원화 · 실제 캐릭터 그림만 쓴다 (2026-12-17)
 *
 *   npm run build:web && node scripts/store-feature-graphic.mjs [파일=store/feature-graphic.png]
 */
import { readFileSync } from "node:fs";
import { preview } from "vite";
import { launchBrowser } from "./launch-browser.mjs";

const OUT = process.argv[2] ?? "store/feature-graphic.png", PORT = 5196;
const uri = (p) => `data:image/png;base64,${readFileSync(p).toString("base64")}`;
const server = await preview({ preview: { port: PORT, strictPort: true }, logLevel: "error" });
const browser = await launchBrowser({ args: ["--no-sandbox", "--disable-gpu"] });
const page = await browser.newPage();
await page.setViewport({ width: 1024, height: 500, deviceScaleFactor: 1 });
await page.goto(`http://localhost:${PORT}`, { waitUntil: "networkidle2" });
await page.waitForSelector(".title-logo b");
// 첫 화면의 글꼴을 그대로 물려받아 가로 배너로 다시 놓는다
await page.evaluate(async (icon) => {
  const font = getComputedStyle(document.querySelector(".title-logo b")).fontFamily;
  const d = document.createElement("div");
  d.style.cssText = `position:fixed;inset:0;z-index:2147483647;overflow:hidden;font-family:${font};background:linear-gradient(90deg,#141a3c 0%,#17264f 45%,#1d4a68 100%)`;
  d.innerHTML = `
    <i style="position:absolute;inset:0;background-image:radial-gradient(#fff 1px,transparent 1.6px),radial-gradient(#ffe9a8 1px,transparent 1.6px);background-size:61px 67px,89px 79px;background-position:7px 11px,23px 29px;opacity:.5"></i>
    <img src="${icon}" style="position:absolute;right:0;top:-30px;width:560px;height:560px;-webkit-mask-image:linear-gradient(90deg,transparent 0,#000 26%);mask-image:linear-gradient(90deg,transparent 0,#000 26%)">
    <div style="position:absolute;left:36px;top:152px;display:grid;gap:30px;justify-items:start">
      <b style="font-size:66px;line-height:1.1;letter-spacing:1px;white-space:nowrap;color:#ffd84a;text-shadow:5px 0 #25131a,-5px 0 #25131a,0 5px #25131a,0 -5px #25131a,5px 5px #25131a,-5px 5px #25131a,9px 9px 0 #7a3b1a">초원기사키우기</b>
      <span style="padding:8px 18px;font-size:27px;font-weight:800;line-height:1.3;white-space:nowrap;color:#25131a;background:#fff3c4;box-shadow:0 0 0 5px #25131a">몽골 초원을 달리는 픽셀 방치형 RPG</span>
    </div>`;
  document.body.append(d);
  await Promise.all([...d.querySelectorAll("img")].map((i) => i.decode())); await document.fonts.ready;
}, uri("store/icon-512.png"));
await new Promise((r) => setTimeout(r, 600));
await page.screenshot({ path: OUT });
console.log("wrote", OUT);
await browser.close(); await server.close(); process.exit(0);
