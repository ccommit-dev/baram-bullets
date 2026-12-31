/**
 * 앱인토스 번들 줄이기 (2026-12-31) — 콘솔은 번들(.ait)을 압축을 푼 크기 100MB 까지만 받는다. 그냥 빌드하면 dist/web 이 216MB 라
 * scripts/toss-build.mjs 가 vite build 뒤에 이 스크립트를 부른다. 토스 빌드(VITE_TOSS_BUILD)에서만 돈다. 줄이는 것 넷:
 *   ① 기본 스킨 팩(retro)이 대신 그리는 원래 그림(titans/anim · titans/fx …)을 뺀다 — 토스판은 팩을 끌 수 없다(skin/skinPack TOSS_BUILD)
 *   ② 60KB 넘는 PNG 를 256색 팔레트로(이름 · 형식 그대로)
 *   ③ 8KB 넘는 webp 를 손실 압축으로 다시(작아질 때만)
 *   ④ mp3 를 96kbps 로(ffmpeg 이 있을 때만)
 *   ⑤ 예제 스킨 팩(sample)을 뺀다
 * 사용: node scripts/toss-slim.mjs [dist/web]
 */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import sharp from "sharp";

const ROOT = path.resolve(process.argv[2] ?? "dist/web");
const mb = (n) => (n / 1e6).toFixed(1) + "MB";
const files = (d, out = []) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); const s = fs.statSync(p); if (s.isDirectory()) files(p, out); else out.push(p); } return out; };
const total = () => files(ROOT).reduce((n, p) => n + fs.statSync(p).size, 0);
const rel = (p) => path.relative(ROOT, p).split(path.sep).join("/");
const before = total();

// ① 팩이 대신하는 원래 그림 — 게임이 쓰는 규칙(skin/manifest resolveEntry) 그대로 판단한다
const tmp = path.join(os.tmpdir(), `toss-slim-${process.pid}.mjs`);
const r = await build({ stdin: { contents: `export { resolveEntry } from "./src/skin/manifest.ts"; export { default as M } from "./public/skinpacks/retro/manifest.json";`, resolveDir: process.cwd(), loader: "ts" }, bundle: true, format: "esm", platform: "node", write: false });
fs.writeFileSync(tmp, r.outputFiles[0].text);
const { resolveEntry, M } = await import(pathToFileURL(tmp).href);
fs.rmSync(tmp, { force: true });
let cut = 0, cutN = 0;
for (const p of files(path.join(ROOT, "titans"))) {
  if (resolveEntry(M, rel(p))) { cut += fs.statSync(p).size; cutN += 1; fs.rmSync(p); }
}
console.log(`① 팩이 대신하는 그림 ${cutN}장 ${mb(cut)} 뺌`);

// 예제 스킨 팩 — 토스판은 팩을 고를 수 없다
fs.rmSync(path.join(ROOT, "skinpacks/sample"), { recursive: true, force: true });
fs.writeFileSync(path.join(ROOT, "skinpacks/index.json"), JSON.stringify({ packs: [{ id: "retro", name: "초원 전사" }] }, null, 2));

// ②③ 그림 다시 압축 — 작아질 때만 바꿔 쓴다
const imgs = files(ROOT).filter((p) => (/\.png$/i.test(p) && fs.statSync(p).size > 60_000) || (/\.webp$/i.test(p) && fs.statSync(p).size > 4_000));
let saved = 0, i = 0;
async function work() {
  while (i < imgs.length) {
    const p = imgs[i++];
    const src = fs.readFileSync(p);
    try {
      const out = /\.png$/i.test(p)
        ? await sharp(src).png({ palette: true, quality: 95, effort: 7, compressionLevel: 9 }).toBuffer()
        : await sharp(src).webp({ quality: 72, alphaQuality: 85, effort: 6 }).toBuffer();
      if (out.length < src.length * 0.95) { fs.writeFileSync(p, out); saved += src.length - out.length; }
    } catch { /* 못 읽는 그림은 그대로 */ }
  }
}
await Promise.all(Array.from({ length: 8 }, work));
console.log(`②③ 그림 ${imgs.length}장 다시 압축 ${mb(saved)} 줄임`);

// ⑥ assets 의 큰 PNG(캐릭터 카드 · 무기 그림, vite 가 해시 이름으로 묶은 것)는 이미 256색이라 더 줄지 않는다 — 내용만 webp 로 바꾼다.
//    이름(.png)은 그대로 둔다: 브라우저(Blink · WebKit)는 그림 형식을 확장자가 아니라 파일 앞머리로 알아본다.
let sniff = 0, sniffN = 0;
for (const p of files(path.join(ROOT, "assets")).filter((f) => /\.png$/i.test(f) && fs.statSync(f).size > 150_000)) {
  const src = fs.readFileSync(p);
  const out = await sharp(src).webp({ quality: 85, alphaQuality: 90, effort: 6 }).toBuffer();
  if (out.length < src.length * 0.85) { fs.writeFileSync(p, out); sniff += src.length - out.length; sniffN += 1; }
}
console.log(`⑥ assets 큰 PNG ${sniffN}장 내용을 webp 로 ${mb(sniff)} 줄임`);

// ④ 소리
let aud = 0;
try {
  execFileSync("ffmpeg", ["-version"], { stdio: "ignore" });
  for (const p of files(ROOT).filter((f) => /\.mp3$/i.test(f))) {
    const o = p + ".tmp.mp3";
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", p, "-codec:a", "libmp3lame", "-b:a", "64k", "-map_metadata", "-1", o]);
    const a = fs.statSync(p).size, b = fs.statSync(o).size;
    if (b < a) { fs.renameSync(o, p); aud += a - b; } else fs.rmSync(o);
  }
  console.log(`④ 소리 ${mb(aud)} 줄임`);
} catch { console.log("④ ffmpeg 이 없어 소리는 그대로"); }

console.log(`dist/web ${mb(before)} → ${mb(total())}`);
