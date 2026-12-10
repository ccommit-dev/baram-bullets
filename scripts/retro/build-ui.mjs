// 9칸 테두리(public/skinpacks/retro/ui/*.png)만 다시 굽는다 — make-retro-pack 전체 굽기 없이 (2026-12-10 오락실 색)
import sharp from "sharp";
import { FRAMES, frame } from "./ui.mjs";
for (const [k, v] of Object.entries(FRAMES)) await sharp(frame(v).d, { raw: { width: 12, height: 12, channels: 4 } }).png().toFile(`public/skinpacks/retro/ui/${k}.png`);
console.log("ui", Object.keys(FRAMES).join(" "));
