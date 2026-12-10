// 타격 이펙트 4판 = 도트 (2026-12-10, 사용자: "아트풍 균일하지 않은건 없는지 전반적으로 수정 검토")
//   3판(fx-chibi.mjs, 칸 160 매끈한 벡터)과 같은 모양 · 같은 흐름 · 같은 6칸 띠 · 같은 파일 이름을, 화면에서 주인공 한 점(4 CSS px)과 같은 점 크기로 굽는다.
//   칸 점 개수 = CSS 에서 그 이펙트가 그려지는 크기 ÷ 4: 타격(impact) 76px · 불꽃(hit) 92 · 돌 조각 92 · 터짐 112 · 베기 104 · 날아가는 탄 88~112 · 등급 빛 72~156.
//   다시 굽기:  node scripts/retro/fx-pixel.mjs --write   (public/skinpacks/retro/fx/<id>.webp 만 덮는다 — manifest 는 그대로)
//   미리 보기:  node scripts/retro/fx-pixel.mjs --preview <out.png>
import sharp from "sharp";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { fxChibiHas, fxChibiSvg } from "./fx-chibi.mjs";
import { dotSheet } from "./dotify.mjs";

export const FX_DOTS = { impact: 20, hit: 24, debris: 24, burst: 28, slash: 26, proj: 24, tier: 28 };
export const fxPixelHas = fxChibiHas;
/** 띠 하나(6칸 · 칸 n 점 × 4) — sharp */
//   베기는 초승달이 1~2점 두께라 SVG 외곽선(짙은 선)이 색을 덮어 검은 줄만 남는다 — SVG 선을 빼고 바깥 1점 외곽선만 두른다
const bare = (svg) => svg.replace(/stroke="#2a1b22"/g, 'stroke="none"');
export const fxPixelStrip = (id) => { const k = id.split("-")[0], n = FX_DOTS[k] ?? 24; return dotSheet([...Array(6)].map((_, f) => ({ svg: k === "slash" ? bare(fxChibiSvg(id, f)) : fxChibiSvg(id, f), col: f, row: 0 })), n, n, 6, 1, { colours: 20, round: k === "burst" || k === "tier" }); };

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const OUT = join(dirname(fileURLToPath(import.meta.url)), "../../public/skinpacks/retro");
  const ids = Object.keys(JSON.parse(readFileSync(join(OUT, "manifest.json"), "utf8")).effects).filter(fxPixelHas);
  const at = process.argv.indexOf("--preview");
  if (process.argv.includes("--write")) { for (const id of ids) await (await fxPixelStrip(id)).webp({ lossless: true }).toFile(join(OUT, "fx/" + id + ".webp")); console.log("fx-pixel: " + ids.length + " strips"); }
  if (at > 0) {
    const rows = [];
    for (const id of ids) rows.push(await (await fxPixelStrip(id)).resize({ height: 96, kernel: "nearest" }).flatten({ background: "#5a3a2a" }).png().toBuffer());
    const metas = await Promise.all(rows.map((b) => sharp(b).metadata())), W = Math.max(...metas.map((m) => m.width));
    await sharp({ create: { width: W, height: rows.length * 98, channels: 4, background: "#ffffff" } }).composite(rows.map((b, i) => ({ input: b, left: 0, top: i * 98 }))).png().toFile(process.argv[at + 1]);
    console.log("preview " + process.argv[at + 1]);
  }
}
