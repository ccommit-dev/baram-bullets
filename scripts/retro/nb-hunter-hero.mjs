// 활 · 지팡이 주인공 시트 — 나노바나나 2 시안(2026-12-14 사용자 첨부) 공격 칸을 검 시트(src/ui/malgai-combat-v2.png)와 같은 4×4 칸 · 키 · 발 자리로 엮는다.
//   node scripts/retro/nb-hunter-hero.mjs
// 원본 = vendor/nanobanana/hunter/hero/*.png(시안에서 칸째 잘라 바탕을 알파로 푼 것) + anchors.json(발 x · 발 y · 머리띠 y).
// 줄: 0 대기 · 1 달리기 · 2 옆 공격 · 3 아래 공격(시안에 아래 공격이 없어 옆 공격을 그대로) — TopdownField 가 검 시트와 같은 규칙으로 읽는다.
import fs from "node:fs";
import sharp from "sharp";

const SRC = "scripts/retro/vendor/nanobanana/hunter/hero";
const A = JSON.parse(fs.readFileSync(`${SRC}/anchors.json`, "utf8"));
// 검 시트 칸(1261×1247 → 315×312)과 그 대기 칸의 발 자리 · 머리띠~발 키(156)
const CW = 315, CH = 312, FOOT_X = 155, BASE = 269, BODY = 156;
const S45 = BODY / 143;                 // 시안 45 의 머리띠~발 = 143
const TOTAL = Math.round(182 * S45);    // 달리기(시안 44)는 머리끝~발 전체 키를 맞춘다 — 머리 비율이 달라 머리띠로 맞추면 머리가 커진다
const SHEETS = {
  bow: { idle: ["bow-1", "bow-1", "bow-6", "bow-6"], attack: ["bow-2", "bow-3", "bow-4", "bow-5"] },
  staff: { idle: ["staff-1", "staff-1", "staff-6", "staff-6"], attack: ["staff-2", "staff-3", "staff-4", "staff-4"] },
};
const RUN = ["run-1", "run-2", "run-3", "run-4"];

async function place(name, col, row) {
  const a = A[name], s = name.startsWith("run-") ? TOTAL / (a.base + 1) : S45;
  const w = Math.max(1, Math.round(a.w * s)), h = Math.max(1, Math.round(a.h * s));
  // 칸 오른쪽으로 넘치면(지팡이 빛줄기) 넘친 만큼 몸을 왼쪽으로 — 빛이 칸 끝에서 잘려 세로 줄이 생기지 않게
  const left = Math.max(0, Math.min(Math.round(FOOT_X - a.feetX * s), CW - w)), top = Math.round(BASE - a.base * s);
  const scaled = await sharp(`${SRC}/${name}.png`).resize(w, h, { kernel: "lanczos3" }).png().toBuffer();
  // 칸 밖으로 나가는 부분(지팡이 빛 · 마법진 끝)은 칸 안에서 자른다 — resize 와 extract 를 한 파이프에 두지 않는다
  const cx0 = Math.max(0, -left), cy0 = Math.max(0, -top), cx1 = Math.min(w, CW - left), cy1 = Math.min(h, CH - top);
  const buf = await sharp(scaled).extract({ left: cx0, top: cy0, width: cx1 - cx0, height: cy1 - cy0 }).png().toBuffer();
  return { input: buf, left: col * CW + left + cx0, top: row * CH + top + cy0 };
}

for (const [kind, rows] of Object.entries(SHEETS)) {
  const comp = [];
  for (let c = 0; c < 4; c++) {
    comp.push(await place(rows.idle[c], c, 0));
    comp.push(await place(RUN[c], c, 1));
    comp.push(await place(rows.attack[c], c, 2));
    comp.push(await place(rows.attack[c], c, 3));
  }
  const out = `src/ui/malgai-${kind}-v1.png`;
  await sharp({ create: { width: CW * 4, height: CH * 4, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(comp).png({ palette: true, colours: 256, dither: 0.5, compressionLevel: 9 }).toFile(out);   // 256색 팔레트 — 눈으로 차이 없이 0.9MB → 0.2MB
  console.log(out, fs.statSync(out).size);
}
