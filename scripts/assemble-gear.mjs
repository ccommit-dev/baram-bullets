/**
 * 장비 파츠 · 북 단계 그림 조립 (2026-10-23, 사용자: "무기 파츠 모델링 … BEAVER RAMPAGE 참고") — art-gen/blender/gear_icons.py 결과를
 * 기존 자리(같은 파일명 · 같은 캔버스 크기)에 앉힌다. 코드가 가리키는 경로는 그대로 — 그림만 바뀐다.
 *   node scripts/assemble-gear.mjs
 *   art-gen/out/b3d-gear/<이름>.png → public/titans/gear/<이름>.png   (weapon · bow · staff · shield · helmet · armor · gloves · boots ×3, 견갑 넷)
 *   art-gen/out/b3d-gear/sword-NN.png → public/forge/swords/sNN.png    (대장간 검 16단계 — 2026-10-27 북 → 검) · spear-N → public/titans/gear/spear-N.png
 */
import sharp from "sharp";
import { existsSync, readdirSync , mkdirSync } from "node:fs";
import { sticker } from "./lib/sticker.mjs";
import { popRelicIcon } from "./relic-icon-pop.mjs";
import { pixelIcon } from "./lib/pixel-icon.mjs";

// 도트 그림체(2026-11-17, --pixel) — gear_icons ART_STYLE=pixel 원본(b3d-gear-px)을 최근접으로 키워 public/titans/gear-px 에(같은 파일 이름 · 크기)
const PX = process.argv.includes("--pixel");
const SRC = process.env.GEAR_SRC ?? (PX ? "art-gen/out/b3d-gear-px" : "art-gen/out/b3d-gear");   // 시험 조립은 GEAR_SRC · GEAR_DST 로 따로(2026-11-23)
const GEAR = process.env.GEAR_DST ?? (PX ? "public/titans/gear-px" : "public/titans/gear");
if (PX) mkdirSync(GEAR, { recursive: true });
const PAD = 0.06;   // 둘레 여백 — 카드 아이콘 틀에 꽉 차되 외곽선이 잘리지 않게

// 캐주얼 아이콘 마무리 (2026-11-23, 사용자: 캐주얼 아이템 아이콘 팩 "이 느낌으로 모두 수정") — 아이콘에만 스티커 외곽선(lib/sticker)과
// 등급 테두리 빛 · 별빛(relic-icon-pop). 손에 드는 무기 그림(weapon · spear · bow · staff-N) · 대장간 검(sNN)은 캐릭터 손에 붙으니 그대로. GEAR_STICKER=0 이면 끔
const FAM = { sword: "fire", spear: "water", bow: "wind", staff: "star", autumn: "fire" };
const SHOULDER_POP = { scout: null, shadow: ["water", "R"], ogre: ["star", "SR"], dragon: ["fire", "SSR"] };
const STEP_TIER = { 1: null, 2: "SR", 3: "UR" };
function iconFinish(name) {
  if (process.env.GEAR_STICKER === "0" || PX) return null;
  let m;
  // 세트 파츠(2026-12-01 사용자: "조금더 고퀄로 소유욕을 불러일으켜주라") — 기본도 계열색 테두리 빛, 영웅 · 전설(-2)은 별빛 둘, 신화(-3)는 뒤에 금빛 빛살 · 후광
  // 받은 반실사 모델(GEAR_REAL=1, gear_sf.py) — 계열색 테두리 빛은 판금을 구리빛으로 물들였다. 기본은 외곽선만, 영웅 · 신화는 금빛 별빛
  if (process.env.GEAR_REAL === "1" && (m = name.match(/^set-([a-z]+)-[a-z]+(?:-([23]))?$/))) return { pop: m[2] ? ["gold", m[2] === "3" ? "SSR" : "SR"] : null, rays: false };
  if ((m = name.match(/^set-([a-z]+)-[a-z]+(?:-([23]))?$/))) return { pop: [FAM[m[1]] ?? "gold", m[2] === "3" ? "LR" : m[2] === "2" ? "SSR" : "R"], rays: m[2] === "3" && process.env.GEAR_RAYS === "1" };   // 빛살은 "중국 느낌"이라 빼고(2026-12-01) GEAR_RAYS=1 일 때만
  if ((m = name.match(/^(helmet|armor|gloves|boots|shield)-3$/))) return { pop: ["gold", "UR"], rays: process.env.GEAR_RAYS === "1" };
  if ((m = name.match(/^icon-([a-z]+)-(\d)$/))) return { pop: STEP_TIER[m[2]] ? [FAM[m[1]], STEP_TIER[m[2]]] : null };
  if ((m = name.match(/^(helmet|armor|gloves|boots|shield)-(\d)$/))) return { pop: STEP_TIER[m[2]] ? ["gold", STEP_TIER[m[2]]] : null };
  if ((m = name.match(/^shoulder-([a-z]+)$/))) return { pop: SHOULDER_POP[m[1]] ?? null };
  // 대장간 검 16단계(2026-11-23 리소스 피드백 ④) — 무대 · 공유 카드 그림. 5~9 푸른 별빛 · 10~14 금 · 15 무지개 끝
  if ((m = name.match(/^sword-(\d\d)$/))) { const lv = +m[1]; return { pop: lv >= 15 ? ["gold", "LR"] : lv >= 10 ? ["gold", "UR"] : lv >= 5 ? ["water", "SR"] : null }; }
  return null;
}

// 합성 등급 그림(set-…-2 · -3) 자리 맞춤 (2026-11-30 장비 파츠 2판) — 등급 그림을 따로 잘라 맞추면 날개가 칸을 넓혀 물건이 기본보다 작아졌다
// (신화 면적이 견갑 0.73 · 갑옷 0.74배). 기본 그림의 물건 상자로 같은 배율 · 같은 자리에 놓고, 덧붙인 장식은 칸 여백까지만 보인다.
// TIER_CAM = gear_icons.py 등급 그림 카메라 배율(기본 대비) · TIER_GROW = 기본 물건 대비 크기(신화는 조금 크게)
const TIER_CAM = { 2: 1.0, 3: 1.25 }, TIER_GROW = { 2: 1.0, 3: 1.06 };
async function tierCanvas(src, base, step, W, H) {
  const { info: bi } = await sharp(base).trim({ threshold: 1 }).toBuffer({ resolveWithObject: true });
  const bx = -bi.trimOffsetLeft, by = -bi.trimOffsetTop, bw = bi.width, bh = bi.height;
  const fs = Math.min((W * (1 - 2 * PAD)) / bw, (H * (1 - 2 * PAD)) / bh) * TIER_GROW[step];
  const sm = await sharp(src).metadata();
  const k = fs * TIER_CAM[step];   // 등급 그림 픽셀 → 칸 픽셀(넓게 찍어 물건이 카메라 배율만큼 작게 나왔으니 그만큼 키운다)
  // 기본 물건 가운데 = 렌더 가운데 기준 같은 상대 자리(두 카메라 모두 원점 정렬)
  const cx = sm.width / 2 + (bx + bw / 2 - sm.width / 2) / TIER_CAM[step], cy = sm.height / 2 + (by + bh / 2 - sm.height / 2) / TIER_CAM[step];
  const RW = Math.round(sm.width * k), RH = Math.round(sm.height * k), pad = Math.max(W, H);
  const big = await sharp(src).resize(RW, RH, { kernel: PX ? "nearest" : "lanczos3" }).extend({ top: pad, bottom: pad, left: pad, right: pad, background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  return sharp(big).extract({ left: Math.round(pad + cx * k - W / 2), top: Math.round(pad + cy * k - H / 2), width: W, height: H }).png().toBuffer();
}

/** 신화 빛살 · 후광 — 물건 뒤에 깔린다. 긴 · 짧은 빛살 열여섯이 가운데서 퍼지고 끝으로 갈수록 옅어진다(금빛 흰색) */
async function raysLayer(W, H) {
  const cx = W / 2, cy = H / 2, R = W * 0.5, n = 16;
  const tri = [];
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2, w = (Math.PI / n) * (i % 2 ? 0.34 : 0.5), L = R * (i % 2 ? 0.8 : 1.0);
    const p = (ang, r) => `${(cx + Math.cos(ang) * r).toFixed(1)},${(cy + Math.sin(ang) * r).toFixed(1)}`;
    tri.push(`<polygon points="${p(a - w, L)} ${p(a + w, L)} ${cx},${cy}" fill="url(#ray)"/>`);
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs>
<radialGradient id="ray" cx="${cx}" cy="${cy}" r="${R}" gradientUnits="userSpaceOnUse"><stop offset="0.15" stop-color="#fff6c8" stop-opacity="0.85"/><stop offset="0.6" stop-color="#ffd34d" stop-opacity="0.38"/><stop offset="1" stop-color="#ffb020" stop-opacity="0"/></radialGradient>
<radialGradient id="halo" cx="${cx}" cy="${cy}" r="${R * 0.62}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fffbe6" stop-opacity="0.9"/><stop offset="0.55" stop-color="#ffe08a" stop-opacity="0.45"/><stop offset="1" stop-color="#ffc840" stop-opacity="0"/></radialGradient>
</defs>${tri.join("")}<circle cx="${cx}" cy="${cy}" r="${R * 0.62}" fill="url(#halo)"/></svg>`;
  return sharp(Buffer.from(svg)).png().toBuffer();
}

async function place(src, dst, finish = null) {
  const meta = existsSync(dst) ? await sharp(dst).metadata() : existsSync(dst.replace(GEAR, "public/titans/gear")) ? await sharp(dst.replace(GEAR, "public/titans/gear")).metadata() : { width: 512, height: 512 };   // 도트는 셀 그림과 같은 크기
  const W = meta.width, H = meta.height;
  const tm = src.match(/\/(set-[a-z]+-[a-z]+)-([23])\.png$/);
  const baseSrc = tm ? src.replace(/-[23]\.png$/, ".png") : null;
  let img;
  // GEAR_TIER_FIT=1 — 등급마다 모양이 바뀌는 4판(gear_v4.py)은 물건마다 칸에 맞춘다(기본 물건 상자로 맞추면 커진 신화 모양이 칸 밖으로 잘렸다)
  if (tm && existsSync(baseSrc) && process.env.GEAR_TIER_FIT !== "1") img = await tierCanvas(src, baseSrc, +tm[2], W, H);
  else {
    const trimmed = await sharp(src).trim({ threshold: 1 }).png().toBuffer();
    const fit = await sharp(trimmed).resize(Math.round(W * (1 - 2 * PAD)), Math.round(H * (1 - 2 * PAD)), { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 }, kernel: PX ? "nearest" : "lanczos3" }).png().toBuffer();
    img = await sharp({ create: { width: W, height: H, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite([{ input: fit, gravity: "center" }]).png().toBuffer();
  }
  const pixGrid = +(process.env.GEAR_PIXEL_GRID ?? 0);
  if (finish && pixGrid && /^(set-|helmet-|armor-|gloves-|boots-|shield-|shoulder-)/.test(dst.split("/").pop())) {
    // 도트 아이템 아이콘(2026-12-01, 사용자: "던파 픽셀 아티스트가 만든 느낌") — 스티커 · 빛살 대신 scripts/lib/pixel-icon.mjs
    const nm = dst.split("/").pop().replace(/\.png$/, "");
    const st = +(nm.match(/-([23])$/)?.[1] ?? 1), fm = FAM[nm.match(/^set-([a-z]+)-/)?.[1]] ?? "gold";
    img = await pixelIcon(img, { grid: pixGrid, out: W, step: /^set-/.test(nm) ? st : +(nm.match(/-(\d)$/)?.[1] ?? 1), fam: fm });
    await sharp(img).png({ palette: true, colors: 64, dither: 0, compressionLevel: 9 }).toFile(dst);
    console.log("placed(pixel)", dst, `${W}×${H}`);
    return;
  }
  if (finish) {
    img = await sticker(img, { width: Math.round((+(process.env.GEAR_STICKER_W ?? 6) * W) / 256) });   // 받은 반실사 모델(gear_sf.py)은 얇게 — GEAR_STICKER_W=3   // 유물과 같은 굵기(256² 에 6px)
    if (finish.pop) img = await popRelicIcon(img, finish.pop[0], finish.pop[1]);
    if (finish.rays) img = await sharp(await raysLayer(W, H)).composite([{ input: img }]).png().toBuffer();
  }
  await sharp(img).png(finish ? { palette: true, quality: 92, compressionLevel: 9 } : { compressionLevel: 9 }).toFile(dst);   // 아이콘은 유물처럼 팔레트(등급 그림 40장이 늘어 크기를 줄인다)
  console.log("placed", dst, `${W}×${H}`);
}

let n = 0;
for (const f of readdirSync(SRC).filter((x) => x.endsWith(".png")).sort()) {
  const name = f.replace(/\.png$/, "");
  // 2026-10-27 무기 4종 — 대장간 단계 그림은 북(drum-NN) 대신 검(sword-NN). 예전 북 렌더는 건너뛴다 · 새 그림(spear-N)은 256² (다른 파츠와 같은 크기)
  if (/^drum-\d\d$/.test(name)) continue;
  const only = process.argv.slice(2).filter((a) => a !== "--pixel");   // node scripts/assemble-gear.mjs spear sword — 이름 앞부분으로 골라 놓기
  if (only.length && !only.some((o) => name.startsWith(o))) continue;
  const m = name.match(/^sword-(\d\d)$/);
  if (PX && m) continue;   // 대장간 검 단계 그림은 도트 없음
  // 무기 아이콘 전용(icon-<kind>-<t>, 2026-11-19 리소스 피드백 ④) → titans/gear/icon/<kind>-<t>.png — 손에 드는 그림(weapon-N 등)과 따로
  const icon = name.match(/^icon-(\w+-\d)$/);
  if (PX && icon) continue;
  if (icon) mkdirSync(`${GEAR}/icon`, { recursive: true });
  const dst = m ? `public/forge/swords/s${m[1]}.png` : icon ? `${GEAR}/icon/${icon[1]}.png` : `${GEAR}/${name}.png`;
  if (!existsSync(dst) && !m) await sharp({ create: { width: 256, height: 256, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).png().toFile(dst);
  await place(`${SRC}/${f}`, dst, iconFinish(name));
  n += 1;
}
console.log("done", n);
