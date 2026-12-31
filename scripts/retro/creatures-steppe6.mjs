// 초원 세계관에 안 맞던 몬스터 다섯 · 대장 셋 + 적장 카라부란 (2026-12-31 사용자: "몬스터 펫 아직 ai 만든 느낌 · 새로운 리소스 제안 보스 포함 · 캐릭터 탈것에 맞게 어색하지 않게")
//   남아 있던 흔한 판타지 그림(슬라임 · 등불 고블린 · 고글 두더지 · 외눈 박쥐구슬 · 촛불 유령 · 돌 골렘 · 먹구름 거인 · 용암 골렘)을 초원 동물 · 몽골 옛이야기로 바꾼다.
//   카라부란은 5등신 사실 체형이라 2.5등신 주인공 옆에서 혼자 달랐다 — 같은 등신으로 다시.
//   원본 = 나노바나나 3 두 장(vendor/nanobanana/creatures-steppe-6.webp 몬스터 5 · -7.webp 대장 4, 자홍 바탕 한 줄, 왼쪽을 봄). 참조 = 주인공 둘 · 말 · 눈표범 · 늑대 · 마멋 · 곰 · 야크 대장.
//   칸이 일정하지 않아(낙타가 옆 칸까지 넘는다) 덩어리 가운데 x 로 나눈다. 키는 옛 그림 키에 맞춰 k-centroid 로 줄이고 own-derive 로 대기 · 걷기 · 공격 칸을 만든다.
//   옛 그림의 nbatk-* (나노바나나 2 공격 띠)는 지운다 — 남기면 위에서 보는 사냥터에서 공격할 때만 옛 몬스터가 나온다.
//   node scripts/retro/creatures-steppe6.mjs   → vendor/own/<id>/ · 이어서 own-rebake <ids> · topdown-sprites --monsters <ids> 를 부른다(카라부란 낱장은 여기서 굽는다)
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { load, png, keyBackground, kcentroid } from "./generals.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), NB = join(HERE, "vendor", "nanobanana"), PUB = join(HERE, "..", "..", "public");
/** 시트 → [id, 덩어리 가운데 x 범위(왼 · 오른), 줄인 키] */
const SHEETS = {
  "creatures-steppe-6.webp": [["slime", 0, 255, 46], ["goblin", 255, 522, 60], ["sf-tentacle", 522, 840, 52], ["void-imp", 840, 1125, 58], ["sf-ghost", 1125, 1344, 60]],
  "creatures-steppe-7.webp": [["moss-golem-clean", 0, 270, 100], ["abyss-titan", 270, 645, 104], ["magma-golem", 645, 1040, 92], ["karaburan", 1040, 1344, 100]],
};

/** 가운데 x 가 [xa, xb) 인 덩어리(40점 넘는 것)를 모은 상자 */
function blobs(P) {
  const { w: W, h: H, d: S } = P, lab = new Int32Array(W * H).fill(-1), out = [];
  for (let s = 0; s < W * H; s += 1) {
    if (lab[s] >= 0 || S[s * 4 + 3] < 40) continue;
    const b = { id: out.length, x0: W, y0: H, x1: 0, y1: 0, n: 0 }, st = [s]; lab[s] = b.id;
    while (st.length) {
      const i = st.pop(), x = i % W, y = (i / W) | 0; b.n += 1; b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y);
      for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1]) if (j >= 0 && lab[j] < 0 && S[j * 4 + 3] >= 40) { lab[j] = b.id; st.push(j); }
    }
    out.push(b);
  }
  return { lab, out };
}
function cut(P, B, xa, xb) {
  const keep = B.out.filter((b) => b.n > 40 && (b.x0 + b.x1) / 2 >= xa && (b.x0 + b.x1) / 2 < xb), ids = new Set(keep.map((b) => b.id));
  const x0 = Math.min(...keep.map((b) => b.x0)), x1 = Math.max(...keep.map((b) => b.x1)), y0 = Math.min(...keep.map((b) => b.y0)), y1 = Math.max(...keep.map((b) => b.y1));
  const w = x1 - x0 + 1, h = y1 - y0 + 1, d = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) { const k = (y0 + y) * P.w + x0 + x; if (ids.has(B.lab[k])) d.set(P.d.subarray(k * 4, k * 4 + 4), (y * w + x) * 4); }
  return { d, w, h };
}

const tmp = join(tmpdir(), "creatures-steppe6"), ids = [];
mkdirSync(tmp, { recursive: true });
for (const [file, cells] of Object.entries(SHEETS)) {
  const S = await load(join(NB, file));
  keyBackground(S, 1);
  const B = blobs(S);
  for (const [id, xa, xb, H] of cells) {
    const cell = cut(S, B, xa, xb), small = kcentroid(cell, H / cell.h), f = join(tmp, id + ".png");
    await png(small).png().toFile(f);
    for (let i = 0; i < 4; i += 1) rmSync(join(HERE, "vendor", "own", id, `nbatk-${i}.png`), { force: true });
    execFileSync(process.execPath, [join(HERE, "own-derive.mjs"), f, id], { stdio: "inherit" });
    console.log(id, `${cell.w}x${cell.h}`, "→", `${small.w}x${small.h}`);
    ids.push(id);
  }
}
const packIds = ids.filter((id) => id !== "karaburan");   // 카라부란은 팩 시트가 없다(낱장 + 위에서 보는 시트뿐)
execFileSync(process.execPath, [join(HERE, "own-rebake.mjs"), ...packIds], { stdio: "inherit" });
execFileSync(process.execPath, [join(HERE, "topdown-sprites.mjs"), "--monsters", ...ids], { stdio: "inherit" });

// 카라부란 낱장(옆 보기 · 도감) — 팩이 아닌 저장소 그림 titans/generated/monsters/karaburan{,-hit,-defeat}.png(512) · thumbs/karaburan.webp(128). own-rebake 의 낱장 계산과 같은 칸을 4배(점 그대로)
{
  const { vendorSheet } = await import("./vendor-monsters.mjs");
  const sheet = await vendorSheet("karaburan", 128, { x0: 0.04, y0: 0.04, x1: 0.96, y1: 0.97 }, false, 1), G = join(PUB, "titans", "generated", "monsters");
  const cellPng = (c, r) => sharp(sheet.d, { raw: { width: sheet.w, height: sheet.h, channels: 4 } }).extract({ left: c * 128, top: r * 128, width: 128, height: 128 });
  for (const [suf, c, r] of [["", 0, 0], ["-hit", 0, 3], ["-defeat", 1, 3]]) {
    if (!existsSync(join(G, "karaburan" + suf + ".png"))) continue;
    await sharp(await cellPng(c, r).png().toBuffer()).resize(512, 512, { kernel: "nearest" }).png({ palette: true, dither: 0 }).toFile(join(G, "karaburan" + suf + ".png"));
  }
  await cellPng(0, 0).webp({ lossless: true }).toFile(join(G, "thumbs", "karaburan.webp"));
  console.log("karaburan 낱장 512 × 3 · thumb 128");
}
