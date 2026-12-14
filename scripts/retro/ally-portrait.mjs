// 동료 초상 — 목록 · 도감 칸용 (2026-12-10 사용자 "모두진행": 동료 · 유물 아이콘을 한 결로).
//   팩의 동료 시트(allies/<id>.webp, 8 × 4 칸) 대기 첫 칸에서 머리와 윗몸만 잘라 같은 배율로 키운다.
//   2026-12-14 초원 동료(ally-vendor.mjs)부터 시트는 점 1배 · 몸 키 약 80 점 — 창 64 점을 2배로. 옛 창(16 점 · 몸 키 약 20 점)처럼 몸의 8할이 들어가고 크기도 같은 128 × 128.
//   머리 꼭대기는 실루엣 꼭대기가 아니다 — 칼 · 귀 · 장대가 위로 솟는다. 몸 가운데(발 무게중심) 근처에서
//   불투명이 5점 넘게 이어지는 첫 줄을 머리 꼭대기로 본다. 그 2점 위부터 P × P 창을 자르고, 몸은 창 왼쪽 45% 에 둔다
//   (아래는 잘려 칸 밖으로 이어진다 — 칸 아래쪽 · 왼쪽에 붙인 구도). 배율은 모두 같은 정수(Z)라 같은 작가 그림의 머리 크기가 같다.
//   유난히 큰 몸은 BODIES.portrait 로 창을 키워 머리를 다른 동료와 맞출 수 있다(지금 초원 몸은 쓰지 않는다).
//   게임 경로 titans/anim/allies/portrait/<id>.webp — 기본 그림(팩 꺼짐)에는 없다. UI 는 skinHasFile 로 확인하고 없으면 전신(AllyArt)을 쓴다.
import sharp from "sharp";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { VENDOR_ALLIES } from "./ally-vendor.mjs";

const COLS = 8, ROWS = 4, PIX = 1;   // 시트 칸 배치 · 점 크기
export const P = 64, Z = 2;          // 창(원래 점) · 배율 → 128 × 128
export const portraitPath = (id) => "titans/anim/allies/portrait/" + id + ".webp";

/** 시트 버퍼 → 초상 sharp(PNG). 대기 첫 칸(0, 0) */
export async function allyPortrait(sheet, id) {
  const meta = await sharp(sheet).metadata();
  const cw = Math.floor(meta.width / COLS), ch = Math.floor(meta.height / ROWS), w = Math.floor(cw / PIX), h = Math.floor(ch / PIX);
  const px = await sharp(sheet).extract({ left: 0, top: 0, width: cw, height: ch }).resize(w, h, { kernel: "nearest" }).ensureAlpha().raw().toBuffer();
  const a = (x, y) => (x >= 0 && y >= 0 && x < w && y < h ? px[(y * w + x) * 4 + 3] : 0);
  // 발 무게중심 — 바닥 6줄
  let bottom = -1;
  for (let y = h - 1; y >= 0 && bottom < 0; y -= 1) for (let x = 0; x < w; x += 1) if (a(x, y) > 127) { bottom = y; break; }
  let sx = 0, n = 0;
  for (let y = Math.max(0, bottom - 5); y <= bottom; y += 1) for (let x = 0; x < w; x += 1) if (a(x, y) > 127) { sx += x; n += 1; }
  const cx = n ? Math.round(sx / n) : Math.floor(w / 2);
  // 머리 꼭대기 — 몸 가운데 ±6 안에서 불투명이 5점 넘게 이어지는 첫 줄
  let top = 0;
  for (let y = 0; y < h; y += 1) {
    let run = 0, best = 0;
    for (let x = cx - 6; x <= cx + 6; x += 1) { run = a(x, y) > 127 ? run + 1 : 0; best = Math.max(best, run); }
    if (best >= 5) { top = y; break; }
  }
  const o = VENDOR_ALLIES[id]?.portrait ?? {};
  const win = o.win ?? P, left = cx - Math.round(win * 0.45), y0 = top - 2 + (o.dy ?? 0);
  // 창이 칸 밖으로 나가면 투명으로 채운다
  const out = Buffer.alloc(win * win * 4);
  for (let y = 0; y < win; y += 1) for (let x = 0; x < win; x += 1) {
    const sxp = left + x, syp = y0 + y;
    if (sxp < 0 || syp < 0 || sxp >= w || syp >= h) continue;
    px.copy(out, (y * win + x) * 4, (syp * w + sxp) * 4, (syp * w + sxp) * 4 + 4);
  }
  return sharp(out, { raw: { width: win, height: win, channels: 4 } }).resize(P * Z, P * Z, { kernel: "nearest" }).png();
}

/** 팩의 동료 시트마다 초상을 굽고 manifest.files 에 게임 경로를 적는다 — make-retro-pack · build-allies 가 같이 부른다 */
export async function writeAllyPortraits(m, OUT) {
  mkdirSync(join(OUT, "allies", "portrait"), { recursive: true });
  let n = 0;
  for (const [id, e] of Object.entries(m.allies)) {
    const src = typeof e === "string" ? e : e.src;
    const to = "allies/portrait/" + id + ".webp";
    await (await allyPortrait(readFileSync(join(OUT, src)), id)).webp({ lossless: true, effort: 5 }).toFile(join(OUT, to));
    m.files[portraitPath(id)] = to;
    n += 1;
  }
  return n;
}
