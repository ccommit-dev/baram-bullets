// 팩에 없던 원화(리듬 게임 곡 표지 · 음표 꾸미기 아이콘 · 그림자 대전 초상) = 도트 (2026-12-10, 사용자: "아트풍 균일하지 않은건 없는지 전반적으로 수정 검토")
//   도트 팩을 켜도 이 셋만 매끈한 원화로 나와 튀었다. 우리 저장소 그림을 dotify.mjs dotImage 로 줄여(긴 변 n 점) 알파를 끊고 팔레트로 → 4 배.
//   팩 경로는 art/<원래 폴더>-<이름>.png, manifest files 에 원래 경로 → 팩 경로를 넣는다(assetUrl 이 팩을 먼저 본다).
//   다시 굽기:  node scripts/retro/art-dots.mjs --write   (파일 + manifest files 키만 — 다른 키 순서는 그대로)
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dotImage } from "./dotify.mjs";

const PUB = join(dirname(fileURLToPath(import.meta.url)), "../../public");
/** [저장소 폴더, 긴 변 점 수, 팔레트 색 수] — 곡 표지는 썸네일 72px · 큰 표지에서 다 읽히게 64점, 음표 꾸미기 40점, 초상(실루엣으로 어둡게 깐다) 48점 */
export const ART_DIRS = [["beat/covers", 64, 40], ["beat/custom", 40, 24], ["titans/generated/shadow", 48, 24]];
/** { 원래 경로: 팩 상대 경로 } 와 굽는 함수 목록 */
export function artJobs() {
  const jobs = [];
  for (const [dir, n, colours] of ART_DIRS) for (const f of readdirSync(join(PUB, dir)).filter((x) => x.endsWith(".png")).sort()) {
    const from = dir + "/" + f, to = "art/" + dir.split("/").pop() + "-" + f;
    jobs.push({ from, to, make: () => dotImage(join(PUB, from), n, { colours }) });
  }
  return jobs;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href && process.argv.includes("--write")) {
  const OUT = join(PUB, "skinpacks/retro"), mp = join(OUT, "manifest.json"), text = readFileSync(mp, "utf8"), crlf = text.includes("\r\n"), m = JSON.parse(text);
  mkdirSync(join(OUT, "art"), { recursive: true });
  const jobs = artJobs();
  for (const j of jobs) { await (await j.make()).png({ palette: true, dither: 0 }).toFile(join(OUT, j.to)); m.files[j.from] = j.to; }
  const out = JSON.stringify(m, null, 1) + "\n";
  writeFileSync(mp, crlf ? out.replace(/\n/g, "\r\n") : out);
  console.log("art-dots: " + jobs.length + " files");
}
