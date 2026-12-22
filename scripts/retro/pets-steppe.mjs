// 초원 펫 열 (2026-12-21 사용자: "펫 아이콘 조금 더 초원에 어울릴 만한 펫들로 수정")
//   원본 = 나노바나나 3 한 장(vendor/nanobanana/pets-steppe.png, 자홍 바탕 5×2, 모두 왼쪽을 봄) — 옛 펫 넷(여우 · 코기 · 천사 고양이 · 올빼미) 대기 칸을 그림결 참조로 줬다.
//   칸마다 바탕을 빼고 옛 펫과 같은 키(74)로 k-centroid 줄인 뒤 own-derive 로 대기 · 걷기 · 공격 칸을 만든다. 사냥터 공격 띠(nbatk)는 nb-monster-walk 로 따로.
//   node scripts/retro/pets-steppe.mjs   → vendor/own/pet-<id>/ (own-derive 를 이어 부른다)
import sharp from "sharp";
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { load, png, keyBackground, cellBox, kcentroid } from "./generals.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), SRC = join(HERE, "vendor", "nanobanana", "pets-steppe.png");
/** 시트 읽는 순서(왼쪽 위부터) → 펫 id. 마멋 · 마눌 · 늑대 · 야크 · 낙타 / 독수리 · 눈표범 · 날쥐 · 여우 · 망아지 */
const ORDER = ["slime", "goblin", "wolf", "ogre", "dragon", "boss", "cat", "frog", "fox", "penguin"];
const H = 74;   // 옛 펫 대기 칸 키(58~76)

const S = await load(SRC), rowH = Math.floor(S.h / 2), tmp = join(tmpdir(), "pets-steppe");
mkdirSync(tmp, { recursive: true });
for (let r = 0; r < 2; r++) {
  const R = { w: S.w, h: rowH, d: Uint8Array.from(S.d.subarray(r * rowH * S.w * 4, (r + 1) * rowH * S.w * 4)) };
  keyBackground(R, 5);
  for (let c = 0; c < 5; c++) {
    const id = "pet-" + ORDER[r * 5 + c], cell = cellBox(R, c, 5), small = kcentroid(cell, H / cell.h), f = join(tmp, id + ".png");
    await png(small).png().toFile(f);
    execFileSync(process.execPath, [join(HERE, "own-derive.mjs"), f, id], { stdio: "inherit" });
    console.log(id, `${cell.w}x${cell.h}`, "→", `${small.w}x${small.h}`);
  }
}
