// 팩 이름 · 직업 · 이름표만 manifest 에 다시 쓴다 — make-retro-pack 전체 굽기(파일 900여 개 · manifest 순서 바뀜) 없이 (2026-12-10)
import { readFileSync, writeFileSync } from "node:fs";
import { texts, JOB_NAMES } from "./texts.mjs";
const MAN = "public/skinpacks/retro/manifest.json", IDX = "public/skinpacks/index.json", NAME = "동전 마을 오락실";
const m = JSON.parse(readFileSync(MAN, "utf8"));
m.name = NAME; m.jobs = JOB_NAMES; m.texts = texts(readFileSync("src/titans/bestiary.ts", "utf8"));
writeFileSync(MAN, (JSON.stringify(m, null, 1) + "\n").replace(/\n/g, "\r\n"));   // 저장소 파일은 CRLF · 한 칸 들여쓰기
const idx = JSON.parse(readFileSync(IDX, "utf8"));
for (const p of idx.packs) if (p.id === "retro") p.name = NAME;
writeFileSync(IDX, JSON.stringify(idx, null, 2) + "\n");
console.log("texts", Object.keys(m.texts).length, "jobs", JSON.stringify(m.jobs));
