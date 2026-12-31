// 8판 몬스터 60 · 대장 29 · 펫(아기 12 + 진화) 굽기 (2026-12-31 사용자: "몬스터랑 펫이 아직도 ai 이질감" → 시안 확정 "모두 진행" · "펫도 성장해서 진화")
//   표 = steppe8-table.mjs, 원본 = vendor/nanobanana/steppe8/<시트>.webp(나노바나나 3, 자홍 바탕, 왼쪽을 봄, 주인공 · 탈것 참조로 한 채팅에서 이어 그림).
//   시안은 칸마다 흙 타원(일반) · 이어진 땅 띠(대장)를 깔고 그렸다 — 띠는 맨 아래에서 이어진 폭 90% 넘게 찬 줄부터 아래를, 타원은 바닥에서 가장 넓은 줄 위로 폭이 55% 아래로 떨어지는 줄(발이 나오는 곳)부터 아래를 걷고,
//   몸 덩어리의 1.5% 도 안 되는 부스러기(풀 포기 · 자갈)는 버린다. 줄인 키는 시트마다 기준 칸 하나로 정하고 나머지는 원본 키 비율대로(우는토끼 < 불곰).
//   칸 = own-derive(대기 · 걷기 · 공격을 한 장에서, 새로 칠하지 않음). 새 id(m8- · b8- · pet-*-2/3)는 pets-tier.mjs 와 같은 길로 팩 · 저장소 그림과 manifest 를 만든다:
//     팩 monsters/<id>.webp(+ 대장은 bosses/<id>.webp) · thumbs · generated(낱장 셋), 저장소 titans/anim(-px)/monsters(2배) · generated/monsters(512) · thumbs(128) · 대장은 monsters-hd.
//   이미 있는 펫 자리(pet-slime …)는 같은 파일을 다시 굽고, 사냥터가 쓰는 nbatk 공격 띠도 새 그림의 own 칸(웅크림 · 날기 · 닿음 · 선 자세)으로 바꾼다.
//   끝에 topdown-sprites --monsters <ids> 로 위에서 보는 사냥터 시트를 굽는다. 몸집 상자는 같은 몫의 옛 그림에서 재고 줄인 키 비율만큼 늘인다(일반 = goblin 키 60, 대장 = moss-golem-clean 키 100, 펫 = pet-wolf 키 74).
//   node scripts/retro/creatures-steppe8.mjs [시트 …]   (시트를 주면 그 시트만)
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { load, png, keyBackground, cellBox, kcentroid } from "./generals.mjs";
import { STEPPE8 } from "./steppe8-table.mjs";
import { vendorSheet } from "./vendor-monsters.mjs";
import { Dots } from "./dots.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), SRC = join(HERE, "vendor", "nanobanana", "steppe8");
const ROOT = join(HERE, "..", ".."), PUB = join(ROOT, "public"), PACK = join(PUB, "skinpacks", "retro"), GEN = join(PUB, "titans", "generated", "monsters");
const PREVIEW = process.argv.includes("--preview"), only = process.argv.slice(2).filter((a) => a !== "--preview");   // --preview = 자른 칸만 한 장에 모아 보고 끝낸다

/** 시트 → 칸마다 바탕 · 땅을 걷은 몸 그림(원본 크기) */
async function cutSheet(file, nc, nr) {
  const P = await load(file);
  // keyBackground 는 칸 네 귀퉁이의 가운데 색을 바탕으로 잡는다 — 눈 · 흙 땅이 아래 귀퉁이를 덮은 시트는 바탕을 흰색으로 잘못 잡아 흰 털(흰 늑대왕)까지 지웠다.
  //   아래 귀퉁이 12점 네모를 자홍으로 칠해 두고 잰다(땅이라 어차피 걷는 자리)
  for (let c = 0; c < nc; c += 1) for (const ox of [0, Math.floor(P.w / nc) - 12]) for (let y = P.h - 12; y < P.h; y += 1) for (let x = 0; x < 12; x += 1) { const i = (y * P.w + Math.floor(c * P.w / nc) + ox + x) * 4; P.d[i] = 255; P.d[i + 1] = 0; P.d[i + 2] = 255; }
  keyBackground(P, nc);
  const { w: W, h: H, d: S } = P, A = (x, y) => S[(y * W + x) * 4 + 3] > 40;
  let band = H;
  // 띠 = 맨 아래에서 이어지는, 폭 90% 넘게 찬 줄들(몸 셋이 나란히 넓으면 몸 줄도 70% 를 넘는다 — 그래서 90% · 높이 14% 까지만)
  for (let y = H - 1; y > H * 0.86; y -= 1) { let n = 0; for (let x = 0; x < W; x += 1) n += A(x, y); if (n > W * 0.9) band = y; else if (band < H) break; }
  if (band < H) for (let y = band; y < H; y += 1) for (let x = 0; x < W; x += 1) S[(y * W + x) * 4 + 3] = 0;
  const cw = W / nc, ch = H / nr, out = [];
  for (let r = 0; r < nr; r += 1) for (let c = 0; c < nc; c += 1) {
    const x0 = Math.round(c * cw), x1 = Math.round((c + 1) * cw), y0 = Math.round(r * ch), y1 = Math.round((r + 1) * ch), w = x1 - x0, h = y1 - y0;
    const d = new Uint8Array(w * h * 4);
    for (let y = 0; y < h; y += 1) d.set(S.subarray(((y0 + y) * W + x0) * 4, ((y0 + y) * W + x1) * 4), y * w * 4);
    const op = (x, y) => d[(y * w + x) * 4 + 3] > 40, cnt = [];
    let yb = -1, yt = h;
    for (let y = 0; y < h; y += 1) { let n = 0; for (let x = 0; x < w; x += 1) n += op(x, y); cnt.push(n); if (n) { yb = y; yt = Math.min(yt, y); } }
    let cut = h;
    if (band >= H && yb > 0) {
      const lo = Math.round(yb - (yb - yt) * 0.16); let yw = yb;
      for (let y = yb; y >= lo; y -= 1) if (cnt[y] > cnt[yw]) yw = y;
      let ys = -1;
      for (let y = yw; y >= yt; y -= 1) if (cnt[y] < cnt[yw] * 0.55) { ys = y; break; }
      if (ys > 0 && yw - ys < (yb - yt) * 0.2) cut = ys + 1 + Math.round((yw - ys) * 0.35);
    }
    for (let y = cut; y < h; y += 1) for (let x = 0; x < w; x += 1) d[(y * w + x) * 4 + 3] = 0;
    stripGround({ w, h, d });
    out.push(dropCrumbs(cellBox({ w, h, d }, 0, 1)));
  }
  return out;
}
/** 얇은 흙띠 — 세로줄마다 맨 아래 불투명 점에서 위로 이어진 길이를 잰다. 몸이 없는 줄(띠만)은 짧다.
 *  짧은 줄이 몸 폭의 25% 넘게 있으면 띠가 있는 것 — 그 길이의 90% 값 T 만큼 모든 줄의 맨 아래를 걷는다(발바닥은 띠에 묻혀 있어 띠 윗선에 선다) */
function stripGround(P) {
  const { w, h, d } = P, op = (x, y) => d[(y * w + x) * 4 + 3] > 40;
  let yt = h, yb = -1;
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) if (op(x, y)) { yt = Math.min(yt, y); yb = Math.max(yb, y); }
  if (yb < 0) return;
  const bh = yb - yt + 1, runs = [], bottoms = new Int32Array(w).fill(-1);
  let cols = 0;
  for (let x = 0; x < w; x += 1) {
    let y = yb; while (y >= yt && !op(x, y)) y -= 1;
    if (y < yt) continue;
    cols += 1; bottoms[x] = y;
    if (y < yb - bh * 0.15) continue;   // 맨 아래 띠 높이에 닿지 않는 줄(꼬리 · 무기 끝)
    let L = 0; while (y - L >= yt && op(x, y - L)) L += 1;
    if (L < bh * 0.12) runs.push(L);
  }
  if (runs.length < cols * 0.25) return;
  runs.sort((a, b) => a - b);
  const T = runs[Math.floor(runs.length * 0.9)] + 1;
  for (let x = 0; x < w; x += 1) if (bottoms[x] >= yb - bh * 0.15) for (let k = 0; k < T; k += 1) { const y = bottoms[x] - k; if (y >= 0) d[(y * w + x) * 4 + 3] = 0; }
}
/** 몸 덩어리의 1.5% 도 안 되는 따로 떨어진 점 무리(땅을 걷고 남은 풀 포기 · 자갈)를 지운다 */
function dropCrumbs(P) {
  const { w, h, d } = P, lab = new Int32Array(w * h).fill(-1), sizes = [];
  for (let s = 0; s < w * h; s += 1) {
    if (lab[s] >= 0 || d[s * 4 + 3] < 40) continue;
    const id = sizes.length, st = [s]; lab[s] = id; let n = 0;
    while (st.length) { const i = st.pop(), x = i % w; n += 1; for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < w * h && lab[j] < 0 && d[j * 4 + 3] >= 40) { lab[j] = id; st.push(j); } }
    sizes.push(n);
  }
  const big = Math.max(...sizes);
  for (let s = 0; s < w * h; s += 1) if (lab[s] >= 0 && sizes[lab[s]] < big * 0.015) d[s * 4 + 3] = 0;
  return P;
}

async function boxOf(file) {
  const { data, info } = await sharp(file).ensureAlpha().extract({ left: 0, top: 0, width: 384, height: 384 }).raw().toBuffer({ resolveWithObject: true });
  let x0 = 384, y0 = 384, x1 = 0, y1 = 0;
  for (let y = 0; y < 384; y += 1) for (let x = 0; x < 384; x += 1) if (data[(y * info.width + x) * 4 + 3] > 200) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  return { x0: x0 / 384, y0: y0 / 384, x1: x1 / 384, y1: y1 / 384 };
}
const REF = {
  m: { box: await boxOf(join(PUB, "titans/anim/monsters/goblin.webp")), h: 60 },
  b: { box: await boxOf(join(PUB, "titans/anim/monsters/moss-golem-clean.webp")), h: 100 },
  p: { box: await boxOf(join(PUB, "titans/anim/monsters/pet-wolf.webp")), h: 74 },
};
/** 줄인 키 H · 폭 w 인 그림의 몸집 상자 — 기준 상자를 키 비율로 늘이고 발(아래 선)과 가운데는 그대로 */
function boxFor(kind, H, w) {
  const R = REF[kind], hf = (R.box.y1 - R.box.y0) * (H / R.h), wf = Math.min(0.9, hf * (w / H)), cx = (R.box.x0 + R.box.x1) / 2;
  return { x0: Math.max(0.03, cx - wf / 2), x1: Math.min(0.97, cx + wf / 2), y0: Math.max(0.03, R.box.y1 - hf), y1: R.box.y1 };
}

/** manifest(묶음 1칸 · 항목 2칸 들여쓰기)의 한 묶음 끝에 "id": "경로" 줄을 더한다 — 이미 있으면 그대로. 줄바꿈은 그 묶음에 쓰인 것을 따른다 */
function addEntry(text, section, key, value) {
  const m = new RegExp(`(\\r?\\n) "${section}": \\{`).exec(text);
  if (!m) throw new Error("manifest 묶음 없음: " + section);
  const nl = m[1], end = text.indexOf(nl + " }", m.index + 4), body = text.slice(m.index, end);
  if (body.includes(`${nl}  "${key}": `)) return text;
  return text.slice(0, end) + "," + nl + `  "${key}": "${value}"` + text.slice(end);
}

const tmp = join(tmpdir(), "creatures-steppe8"), ids = [], made = [], shots = [];
mkdirSync(tmp, { recursive: true });
let man = readFileSync(join(PACK, "manifest.json"), "utf8");
for (const sh of STEPPE8) {
  if (only.length && !only.includes(sh.sheet)) continue;
  const cells = await cutSheet(join(SRC, sh.sheet + ".webp"), sh.cols, sh.rows);
  const refH = sh.ref !== undefined ? cells[sh.ref].h : 0;
  for (const [i, cell] of sh.cells.entries()) {
    if (!cell) continue;
    const [id] = cell, img = cells[i];
    const H = typeof cell[2] === "number" ? cell[2] : sh.fixH ? (Array.isArray(sh.fixH) ? sh.fixH[i] : sh.fixH) : Math.max(sh.min, Math.min(sh.max, Math.round((sh.refH * img.h) / refH)));
    const small = kcentroid(img, H / img.h), f = join(tmp, id + ".png");
    await png(small).png().toFile(f);
    if (PREVIEW) { shots.push(f); console.log(sh.sheet, i, id, H); continue; }
    for (let k = 0; k < 4; k += 1) rmSync(join(HERE, "vendor", "own", id, `nbatk-${k}.png`), { force: true });
    execFileSync(process.execPath, [join(HERE, "own-derive.mjs"), f, id], { stdio: "inherit" });
    // 사냥터 펫은 공격 4칸 띠(m-pet-<id>-atk)로만 그린다(TopdownField: 0 웅크림 · 1 날기 · 2 닿음 · 3 선 자세) — 옛 그림 띠 대신 새 그림의 own 칸으로 채운다
    if (sh.pet) for (const [k, src] of ["atk-0", "atk-1", "atk-2", "idle-0"].entries()) copyFileSync(join(HERE, "vendor", "own", id, src + ".png"), join(HERE, "vendor", "own", id, `nbatk-${k}.png`));
    if (PREVIEW) continue;
    ids.push(id);
    made.push({ id, kind: sh.boss ? "b" : sh.pet ? "p" : "m", H, w: small.w });
    console.log(sh.sheet, i, id, `${img.w}x${img.h}`, "→", `${small.w}x${small.h}`);
  }
}

if (PREVIEW) {
  const C = 130, cols = 10, rows = Math.ceil(shots.length / cols), comps = [];
  for (const [i, f] of shots.entries()) { const m = await sharp(f).metadata(), k = Math.max(1, Math.floor(Math.min((C - 4) / m.width, (C - 4) / m.height))); comps.push({ input: await sharp(f).resize(m.width * k, m.height * k, { kernel: "nearest" }).png().toBuffer(), left: (i % cols) * C + 2, top: Math.floor(i / cols) * C + C - 2 - m.height * k }); }
  await sharp({ create: { width: cols * C, height: rows * C, channels: 4, background: "#a9c98a" } }).composite(comps).png().toFile(join(tmp, "preview.png"));
  console.log("preview", join(tmp, "preview.png")); process.exit(0);
}
// 팩 · 저장소 그림 — own-rebake 의 계산을 새 id 에도(저장소 원본이 없어도) 쓴다
for (const { id, kind, H, w } of made) {
  const box = boxFor(kind, H, w), boss = kind === "b";
  const mon = "monsters/" + id + ".webp";
  await (await vendorSheet(id, 96, box, false, 2)).save(join(PACK, mon));
  const meta = await sharp(join(PACK, mon)).metadata();
  const big = await sharp(join(PACK, mon)).resize(meta.width * 2, meta.height * 2, { kernel: "nearest" }).webp({ lossless: true }).toBuffer();
  for (const d of ["anim", "anim-px"]) { mkdirSync(join(PUB, "titans", d, "monsters"), { recursive: true }); writeFileSync(join(PUB, "titans", d, "monsters", id + ".webp"), big); }
  man = addEntry(man, "monsters", id, mon);
  if (boss) {
    const bs = "bosses/" + id + ".webp";
    await (await vendorSheet(id, 128, box, false, 2)).save(join(PACK, bs));
    const bm = await sharp(join(PACK, bs)).metadata();
    writeFileSync(join(PUB, "titans/anim/monsters-hd", id + ".webp"), await sharp(join(PACK, bs)).resize(bm.width * 2, bm.height * 2, { kernel: "nearest" }).webp({ lossless: true }).toBuffer());
    man = addEntry(man, "bosses", id, bs);
  }
  if (kind !== "p") {
    // 도감 썸네일(팩 96 칸의 몸만 정사각으로) · 낱장 셋(128 칸: 서 있기 · 맞음 · 쓰러짐)
    const dt = await vendorSheet(id, 96, box, false, 1), t = new Dots(96, 96);
    for (let y = 0; y < 96; y += 1) dt.d.copy(t.d, y * 96 * 4, y * dt.w * 4, y * dt.w * 4 + 96 * 4);
    const b = t.bbox(), s = Math.max(b.x1 - b.x0, b.y1 - b.y0) + 3, c = new Dots(s, s);
    c.blit(t, Math.round(-b.x0 + (s - (b.x1 - b.x0 + 1)) / 2), -b.y0 + s - 2 - (b.y1 - b.y0));
    await c.save(join(PACK, "thumbs", id + ".webp"));
    await sharp(join(PACK, "thumbs", id + ".webp")).resize(128, 128, { kernel: "nearest", fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).webp({ lossless: true }).toFile(join(GEN, "thumbs", id + ".webp"));
    man = addEntry(man, "files", `titans/generated/monsters/thumbs/${id}.webp`, `thumbs/${id}.webp`);
    const sheet = await vendorSheet(id, 128, { x0: 0.04, y0: 0.04, x1: 0.96, y1: 0.97 }, false, 1);
    for (const [suf, c2, r] of [["", 0, 0], ["-hit", 0, 3], ["-defeat", 1, 3]]) {
      const cellPng = sharp(sheet.d, { raw: { width: sheet.w, height: sheet.h, channels: 4 } }).extract({ left: c2 * 128, top: r * 128, width: 128, height: 128 });
      const buf = await cellPng.png().toBuffer();
      await sharp(buf).png({ palette: true, dither: 0 }).toFile(join(PACK, "generated", id + suf + ".png"));
      await sharp(buf).resize(512, 512, { kernel: "nearest" }).png({ palette: true, dither: 0 }).toFile(join(GEN, id + suf + ".png"));
      man = addEntry(man, "files", `titans/generated/monsters/${id}${suf}.png`, `generated/${id}${suf}.png`);
    }
  }
  console.log("팩", id, kind, `키 ${H}`);
}
writeFileSync(join(PACK, "manifest.json"), man);
execFileSync(process.execPath, [join(HERE, "topdown-sprites.mjs"), "--monsters", ...ids], { stdio: "inherit" });
if (existsSync(join(tmp))) console.log("구운 id", ids.length);
