/**
 * 스킬 아이콘 · 성문 방어 화살 배치 (2026-10-16 2차) — art-gen/blender/icons.py 렌더(art-gen/out/b3d-icons/<set>/) →
 *   hunt   → public/ui/skills/titans/<id>.png 128² (사냥터 스킬 20 — 아이콘이자 명중 팝)
 *   dodge  → public/dodge/skills/<id>.png 128² (성문 방어 스킬 12 — 정령·패널 아이콘)
 *   arrows → public/dodge/arrows/<el>.png 160×38 (수평, 촉이 오른쪽 — draw.ts arrowImg)
 *   node scripts/assemble-icons.mjs <set>   (hunt · dodge · arrows 중 하나만 굽는다)
 *
 * 2027-01-01 점검(4/7-3): 인자 없이 돌리면 b3d-icons 에 있는 묶음을 전부 구워, arrows 만 다시 구우려 해도
 * 스킬 20종까지 같이 덮어썼다. place-skill-icons.mjs(SDXL 후보)도 같은 public/ui/skills/titans 에 쓰므로,
 * 두 파이프라인이 쓰는 원화를 하나로 정하지 않았다면 인자 없이 이 스크립트를 돌리지 않는다.
 */
import sharp from "sharp";
import { existsSync, readdirSync } from "node:fs";

const SRC = "art-gen/out/b3d-icons";
const MAP = { hunt: ["public/ui/skills/titans", 128, 128], dodge: ["public/dodge/skills", 128, 128], arrows: ["public/dodge/arrows", 160, 38] };
const only = process.argv[2];
if (only && !MAP[only]) { console.log(`사용법: node scripts/assemble-icons.mjs <${Object.keys(MAP).join("|")}>`); process.exit(1); }
if (!only) { console.log(`묶음 이름을 인자로 주세요 (예: node scripts/assemble-icons.mjs arrows) — 인자가 없으면 ${Object.keys(MAP).join("·")} 전부를 덮어씁니다.`); process.exit(1); }
for (const [set, [dest, w, h]] of Object.entries(MAP)) {
  if (set !== only) continue;
  if (!existsSync(`${SRC}/${set}`)) continue;
  for (const f of readdirSync(`${SRC}/${set}`).filter((x) => x.endsWith(".png"))) {
    await sharp(`${SRC}/${set}/${f}`).resize(w, h, { kernel: "lanczos3" }).png().toFile(`${dest}/${f}`);
  }
  console.log(set, readdirSync(`${SRC}/${set}`).length);
}
