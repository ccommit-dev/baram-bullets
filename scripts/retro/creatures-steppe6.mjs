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
  // 8판(2026-12-31 사용자: "2달 stage 에 맞춰 … 더 필요하면 더 추가해서") — 두 달치로 늘린 지역 6~10(황혼의 대초원 · 붉은 모래 협곡 · 혹한의 빙하령 · 검은 칸의 성채 · 영원한 천공왕좌)에는 제 몬스터 · 대장이 없었다.
  //   지역마다 종류별 새 얼굴 하나(8~10번 장, 열넷)와 대장 둘(11 · 12번 장, 열)을 같은 대화에서 이어 받았다. 새 id 라 팩 시트는 없고 낱장 · 도감 · 위에서 보는 시트만 굽는다(FRESH)
  "creatures-steppe-8.webp": [["dusk-wolf", 0, 264, 54], ["dusk-raider", 264, 510, 68], ["steppe-bison", 510, 810, 66], ["sand-hyena", 810, 1070, 52], ["canyon-brute", 1070, 1344, 72]],
  "creatures-steppe-9.webp": [["death-worm", 0, 255, 64], ["snow-lynx", 255, 540, 50], ["woolly-rhino", 540, 835, 62], ["snow-owl", 835, 1090, 56], ["iron-guard", 1090, 1344, 68]],
  "creatures-steppe-10.webp": [["fire-archer", 0, 340, 64], ["sky-luu", 340, 690, 72], ["sky-guard", 690, 1000, 68], ["star-deer", 1000, 1344, 72]],
  "creatures-steppe-11.webp": [["dusk-captain", 0, 270, 108], ["redsand-tyrant", 270, 530, 104], ["frost-giant-king", 530, 805, 106], ["iron-khan", 805, 1075, 108], ["storm-luu", 1075, 1344, 108]],
  // 9판(2026-12-31 사용자: "마저 진행" — 남은 어색한 넷): 정면 붉은 날개 텐구(fire-demon) · 눈 달린 풀뭉치(goblin-shaman) · 초록 불 뿜는 해골 용(bone-dragon) · 눈 달린 북(sf-magicgolem)을
  //   대장간 거인 · 긴귀 고슴도치 · 고비 공룡 화석 · 북 무당으로. 14번 장(참조 = 11 · 6번 장). fire-demon 은 받은 도트였어서 OWN 에 새로 넣었다(팩은 뒤집어 굽고 게임이 되뒤집는다)
  "creatures-steppe-14.webp": [["fire-demon", 0, 400, 100], ["goblin-shaman", 400, 560, 40], ["bone-dragon", 560, 1040, 84], ["sf-magicgolem", 1040, 1344, 62]],
  "creatures-steppe-12.webp": [["dusk-eagle-king", 0, 270, 96], ["death-worm-king", 270, 515, 104], ["mammoth-chief", 515, 800, 96], ["siege-yak", 800, 1075, 96], ["khan-garid", 1075, 1344, 104]],
  // 13번 장(2026-12-31): 지역 2~4 이름이 고비 사막 · 알타이 설산 · 카라코룸 성채로 바뀌며 생긴 지역 대장 이름(model.ts bossName) 셋의 얼굴
  // 15번 장(2026-12-31): 층이 많은 검은 칸의 성채(20층) · 영원한 천공왕좌(22층)에 얼굴이 모자라 더한 일반 몬스터 여섯(두 달치 얼굴 밀도 — bestiary.ts)
  "creatures-steppe-15.webp": [["siege-hammerer", 0, 246, 66], ["war-mastiff", 246, 479, 56], ["fort-crossbow", 479, 677, 62], ["storm-golem", 677, 890, 66], ["wind-fox", 890, 1131, 54], ["wind-foal", 1131, 1344, 58]],
  "creatures-steppe-13.webp": [["desert-scorpion-king", 0, 460, 92], ["steel-helm-king", 460, 884, 104], ["snow-wolf-king", 884, 1344, 96]],
};
/** 팩 시트(monsters · bosses)가 없는 id — 낱장(titans/generated/monsters) · 도감 · 위에서 보는 시트만 쓴다. 카라부란과 8판 스물넷 */
const FRESH = new Set(["karaburan", ...["8", "9", "10", "11", "12", "13", "15"].flatMap((n) => SHEETS[`creatures-steppe-${n}.webp`].map((c) => c[0]))]);
/** 인자로 장 번호를 주면 그 장만(예: 8 9 10 11 12). 없으면 모두 */
const ONLY = process.argv.slice(2);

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
for (const [file, cells] of Object.entries(SHEETS).filter(([f]) => !ONLY.length || ONLY.includes(f.match(/-(\d+)\.webp$/)[1]))) {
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
const packIds = ids.filter((id) => !FRESH.has(id));
if (packIds.length) execFileSync(process.execPath, [join(HERE, "own-rebake.mjs"), ...packIds], { stdio: "inherit" });
execFileSync(process.execPath, [join(HERE, "topdown-sprites.mjs"), "--monsters", ...ids], { stdio: "inherit" });

// 팩 시트가 없는 id 의 낱장(옆 보기 · 도감) — 팩이 아닌 저장소 그림 titans/generated/monsters/<id>{,-hit,-defeat}.png(512) · thumbs/<id>.webp(128). own-rebake 의 낱장 계산과 같은 칸을 4배(점 그대로)
{
  const { vendorSheet } = await import("./vendor-monsters.mjs"), G = join(PUB, "titans", "generated", "monsters");
  for (const id of ids.filter((x) => FRESH.has(x))) {
    const sheet = await vendorSheet(id, 128, { x0: 0.04, y0: 0.04, x1: 0.96, y1: 0.97 }, false, 1);
    const cellPng = (c, r) => sharp(sheet.d, { raw: { width: sheet.w, height: sheet.h, channels: 4 } }).extract({ left: c * 128, top: r * 128, width: 128, height: 128 });
    for (const [suf, c, r] of [["", 0, 0], ["-hit", 0, 3], ["-defeat", 1, 3]]) await sharp(await cellPng(c, r).png().toBuffer()).resize(512, 512, { kernel: "nearest" }).png({ palette: true, dither: 0 }).toFile(join(G, id + suf + ".png"));
    await cellPng(0, 0).webp({ lossless: true }).toFile(join(G, "thumbs", id + ".webp"));
    console.log(id, "낱장 512 × 3 · thumb 128");
  }
}
