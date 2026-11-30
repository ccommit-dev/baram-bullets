/**
 * 스킬 · 성문 방어 스킬 · 퀘스트 칸 아이콘 = 남색 메달 (2026-11-30, 사용자: 아이콘 콘셉트 시안 A~D 중 "a와 c 섞어서 모두 수정").
 * 규칙: 낱개 아이콘(재화 · 내비 · 유물 · 칩 …)은 A(셀 스티커), 같은 종류가 격자로 늘어서는 칸(스킬 · 퀘스트)은 C(남색 메달).
 * 예전 빛 판(scripts/make-glow-tiles.mjs — 어두운 네모 판 · 속성색 빛)을 같은 입력 · 같은 파일 이름으로 덮어 코드는 그대로다.
 *   node scripts/make-medal-tiles.mjs [skills|dodge|quests]
 * 입력: art-gen/out/b3d-icons/hunt-bare · dodge-bare(ICON_BARE=1 blender -b -P art-gen/blender/icons.py -- hunt dodge), public/titans/quests/<id>.png
 * 메달: 남색 원판(위가 밝은 둥근 빛) · 금테 두 겹 · 안쪽 가는 속성색 고리(스킬 속성을 색으로 남긴다). 그림은 원판 지름의 66%
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const args = process.argv.slice(2);
const want = (s) => args.length === 0 || args.includes(s);
const E = { r: 0, g: 0, b: 0, alpha: 0 };
const hsl = (h, s, l) => `hsl(${h},${s}%,${l}%)`;

export async function medal(input, { size, hue = 48, sat = 90, obj = 0.66 }) {
  const W = size, r = W / 2;
  const svg = `<svg width="${W}" height="${W}" xmlns="http://www.w3.org/2000/svg"><defs>
    <radialGradient id="g" cx="50%" cy="36%" r="64%"><stop offset="0" stop-color="#3f72cf"/><stop offset=".55" stop-color="#22418a"/><stop offset="1" stop-color="#14234d"/></radialGradient>
    <linearGradient id="rim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe680"/><stop offset=".5" stop-color="#f5b400"/><stop offset="1" stop-color="#c98200"/></linearGradient></defs>
    <circle cx="${r}" cy="${r + W * 0.018}" r="${r - W * 0.035}" fill="#0a1430" opacity=".55"/>
    <circle cx="${r}" cy="${r}" r="${r - W * 0.045}" fill="url(#g)" stroke="url(#rim)" stroke-width="${W * 0.055}"/>
    <circle cx="${r}" cy="${r}" r="${r - W * 0.1}" fill="none" stroke="#fff3b0" stroke-width="${W * 0.012}" opacity=".9"/>
    <circle cx="${r}" cy="${r}" r="${r - W * 0.125}" fill="none" stroke="${hsl(hue, sat, 62)}" stroke-width="${W * 0.016}" opacity=".85"/>
    <ellipse cx="${r}" cy="${r - W * 0.2}" rx="${W * 0.26}" ry="${W * 0.11}" fill="#ffffff" opacity=".08"/></svg>`;
  const trimmed = await sharp(input).trim({ threshold: 1 }).png().toBuffer();
  const inner = Math.round(W * obj);
  const fit = await sharp(trimmed).resize(inner, inner, { fit: "contain", background: E }).png().toBuffer();
  return sharp(Buffer.from(svg)).composite([{ input: fit, gravity: "center" }]).png({ palette: true, quality: 92, compressionLevel: 9 }).toBuffer();
}

const HUE = { blade: [272, 85], fire: [20, 95], wind: [172, 80], earth: [34, 75], light: [48, 100] };
if (want("skills")) {
  const src = readFileSync("src/titans/model.ts", "utf8");
  const el = Object.fromEntries([...src.matchAll(/id: "([a-zA-Z]+)",[^\n]*?element: "([a-z]+)"/g)].map((m) => [m[1], m[2]]));
  const dir = "public/ui/skills/titans-tile"; mkdirSync(dir, { recursive: true }); let n = 0;
  for (const f of readdirSync("art-gen/out/b3d-icons/hunt-bare").filter((x) => x.endsWith(".png"))) {
    const id = f.replace(/\.png$/, ""), [hue, sat] = HUE[el[id]] ?? [48, 100];
    writeFileSync(`${dir}/${id}.png`, await medal(readFileSync(`art-gen/out/b3d-icons/hunt-bare/${f}`), { size: 192, hue, sat })); n += 1;
  }
  console.log("skills", n, "→", dir);
}
if (want("dodge")) {
  const DH = { fire: [18, 95], ice: [195, 90], water: [208, 90], wind: [158, 80], earth: [34, 75], bolt: [52, 100], holy: [46, 100], poison: [100, 75], shadow: [282, 80], meteor: [10, 95], ultimate: [300, 85] };
  const dir = "public/dodge/skills-tile"; mkdirSync(dir, { recursive: true }); let n = 0;
  for (const f of readdirSync("art-gen/out/b3d-icons/dodge-bare").filter((x) => x.endsWith(".png"))) {
    const id = f.replace(/\.png$/, ""), [hue, sat] = DH[id] ?? [272, 85];
    writeFileSync(`${dir}/${id}.png`, await medal(readFileSync(`art-gen/out/b3d-icons/dodge-bare/${f}`), { size: 160, hue, sat })); n += 1;
  }
  console.log("dodge", n, "→", dir);
}
if (want("quests")) {
  const dir = "public/titans/quests-tile"; mkdirSync(dir, { recursive: true }); let n = 0;
  for (const f of readdirSync("public/titans/quests").filter((x) => x.endsWith(".png"))) {
    writeFileSync(`${dir}/${f}`, await medal(readFileSync(`public/titans/quests/${f}`), { size: 160, hue: 42, sat: 95, obj: 0.7 })); n += 1;
  }
  console.log("quests", n, "→", dir);
}
