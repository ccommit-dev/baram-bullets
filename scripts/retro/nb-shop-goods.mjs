#!/usr/bin/env node
// 상점 물건 아이콘 — 재화 · 패키지 · 칭호 칸 (2026-12-31 사용자: "유물 스킬 상점 아이콘들도 마저 다듬기 · 결이 안맞는게 너무많음").
//   상점 칸에 반짝이 캐주얼 그림(보석 · 금화 · 모래시계)과 64px 도트가 칠한 그림(VIP 투구 · 뿔나팔 · 꾸러미)과 섞여 있었다.
//   그 셋과 유물 그림을 참조로 나노바나나 3 에 자홍 바탕 5 × 2 시트를 받았다(vendor/nanobanana/shop/goods-*.png).
//   바탕 빼기는 nb-paid-icons 와 같은 keyCell, 칸마다 그림 상자를 찾아 정사각으로 · lanczos 로 원래 크기에 맞춘다.
//   예전 그림은 팩(skinpacks/retro/manifest.json)이 flat/ 도트로 돌려 놓고 있어서, 다시 그린 경로는 그 줄을 지운다(정렬하지 않고 줄만).
//   캐릭터 상품(char-*)은 새로 그리지 않고 캐릭터 카드의 얼굴 그림(src/ui/chars-card/portrait-*.webp)을 쓴다.
//
//   node scripts/retro/nb-shop-goods.mjs
import sharp from "sharp";
import { readFileSync, writeFileSync } from "node:fs";
import { keyCell } from "./nb-soft-icons.mjs";
sharp.cache(false);

const V = "scripts/retro/vendor/nanobanana/shop/";
/** 시트 → [열, 행, 칸마다 내보낼 경로들(public/ 아래)] */
const SHEETS = {
  "goods-a.png": [5, 2, [
    ["ui/shop/gems-80.png"], ["ui/shop/gems-450.png"], ["ui/shop/gems-1200.png"], ["ui/shop/gold-pack.png"], ["ui/shop/material-pack.png"],
    ["ui/shop/idle-boost.png", "ui/rewards/boost.png"], ["ui/shop/gate-fund.png", "ui/idle/gate-fund.png"], ["ui/shop/dodge-x3.png"], ["ui/shop/patron-30d.png"], ["ui/attendance/expedition-seal.png"],
  ]],
  "goods-b.png": [5, 2, [
    ["ui/idle/anvil.png"], ["ui/rewards/forge-ticket.png"], ["ui/idle/tower.png"], ["ui/idle/idle-report.png"], ["ui/idle/rift.png"],
    ["titans/titles/title-pioneer.png"], ["titans/titles/title-wall.png"], ["titans/titles/title-titan.png"], ["ui/attendance/skill-orb.png"], ["ui/attendance/shoulder-shards.png"],
  ]],
  "goods-c.png": [5, 1, [
    ["ui/shop/pack-wall.png"], ["ui/shop/pack-rebirth.png"], ["ui/shop/chest-closed.png"], ["ui/shop/adventurer-mid.png"], ["ui/shop/adventurer-advanced.png"],
  ]],
};
const PAD = 0.04;
const written = [];

for (const [file, [cols, rows, outs]] of Object.entries(SHEETS)) {
  let src;
  try { src = readFileSync(V + file); } catch { console.log("없음:", file); continue; }
  const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, rgba = keyCell(data, W, H);
  for (let k = 0; k < outs.length; k += 1) {
    const cx0 = Math.round((k % cols) * W / cols), cx1 = Math.round(((k % cols) + 1) * W / cols);
    const cy0 = Math.round(Math.floor(k / cols) * H / rows), cy1 = Math.round((Math.floor(k / cols) + 1) * H / rows);
    let bx0 = W, by0 = H, bx1 = -1, by1 = -1;
    for (let y = cy0; y < cy1; y += 1) for (let x = cx0; x < cx1; x += 1) if (rgba[(y * W + x) * 4 + 3] > 40) { bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); by0 = Math.min(by0, y); by1 = Math.max(by1, y); }
    if (bx1 < 0) { console.log("빈 칸:", file, k); continue; }
    const w = bx1 - bx0 + 1, h = by1 - by0 + 1, side = Math.round(Math.max(w, h) * (1 + PAD * 2));
    const cell = Buffer.alloc(side * side * 4), ox = Math.round((side - w) / 2), oy = Math.round((side - h) / 2);
    for (let y = 0; y < h; y += 1) rgba.copy(cell, ((y + oy) * side + ox) * 4, ((by0 + y) * W + bx0) * 4, ((by0 + y) * W + bx0 + w) * 4);
    for (const out of outs[k]) {
      const { width: size } = await sharp(`public/${out}`).metadata();   // 원래 크기 그대로(128 · 96)
      const png = await sharp(cell, { raw: { width: side, height: side, channels: 4 } }).resize(size, size, { kernel: "lanczos3" }).png({ compressionLevel: 9 }).toBuffer();
      writeFileSync(`public/${out}`, png);
      written.push(out);
      console.log(out, `${w}×${h} → ${size}`, png.length, "B");
    }
  }
}

// 캐릭터 상품 — 카드 얼굴 그림(96)을 128 로
for (const id of ["obsidian", "dawn", "ember", "frost"]) {
  const out = `ui/shop/char-${id}.png`;
  writeFileSync(`public/${out}`, await sharp(`src/ui/chars-card/portrait-${id}.webp`).resize(128, 128, { kernel: "lanczos3" }).png({ compressionLevel: 9 }).toBuffer());
  written.push(out);
  console.log(out, "portrait → 128");
}

// 팩이 이 경로를 flat/ · icons/ 도트로 돌리던 줄을 지운다(정렬 · 다시 쓰기 없이 줄만)
const MAN = "public/skinpacks/retro/manifest.json";
const lines = readFileSync(MAN, "utf8").split("\n");
const keep = lines.filter((l) => !written.some((p) => l.trimStart().startsWith(`"${p}":`)));
if (keep.length !== lines.length) {
  const text = keep.join("\n").replace(/,(\s*\n\s*})/g, "$1");   // 지운 줄이 묶음 끝이면 남은 쉼표를 뗀다
  JSON.parse(text);
  writeFileSync(MAN, text);
  console.log("manifest:", lines.length - keep.length, "줄 지움");
}
