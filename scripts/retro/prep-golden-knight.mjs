// Golden Knight(Flixberry Entertainment, OGA, CC0 선택) — 받은 zip 의 낱장 PNG(700·900 × 500)에서 오른쪽 보는 칼 든 대기 · 걷기만 추려
// 한 줄 띠로 줄여 vendor/heroes 에 둔다(원본 zip 36MB 는 저장소에 넣지 않는다). hero-ext.mjs 가 이 띠를 도트로 줄여 쓴다.
//   node scripts/retro/prep-golden-knight.mjs <zip 을 푼 폴더> [폴더 …]
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const ROOTS = process.argv.slice(2), OUT = "scripts/retro/vendor/heroes", S = 0.5, N = 6;
const SETS = { idle: "Golden Knight stand with sword animation idle/Golden Knight stand face right sword idle", walk: "Golden Knight walking/Golden Knight walk with sword face right" };
for (const [name, rel] of Object.entries(SETS)) {
  const dir = ROOTS.map((r) => join(r, rel)).find((d) => existsSync(d)); if (!dir) throw new Error("없음: " + rel);
  const files = readdirSync(dir).filter((f) => f.endsWith(".png")).sort();
  const pick = Array.from({ length: N }, (_, i) => files[Math.floor((i * files.length) / N)]);
  // 고른 칸들의 합친 상자 — 칸끼리 자리가 그대로 맞게(발은 상자 바닥)
  let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
  for (const f of pick) { const { info } = await sharp(join(dir, f)).trim({ threshold: 1 }).toBuffer({ resolveWithObject: true }); const l = -info.trimOffsetLeft, t = -info.trimOffsetTop; x0 = Math.min(x0, l); y0 = Math.min(y0, t); x1 = Math.max(x1, l + info.width); y1 = Math.max(y1, t + info.height); }
  const w = x1 - x0, h = y1 - y0, fw = Math.round(w * S), fh = Math.round(h * S);
  const comps = [];
  for (const [i, f] of pick.entries()) comps.push({ input: await sharp(join(dir, f)).extract({ left: x0, top: y0, width: w, height: h }).resize(fw, fh).png().toBuffer(), left: i * fw, top: 0 });
  await sharp({ create: { width: fw * N, height: fh, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(comps).png({ compressionLevel: 9 }).toFile(join(OUT, `golden-knight-${name}.png`));
  console.log(name, files.length, "→", N, "칸", fw, "×", fh);
}
