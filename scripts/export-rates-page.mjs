/**
 * 확률 공시 사이트 페이지 (2026-12-18) — 게임산업법은 확률형 아이템 확률을 게임 안뿐 아니라 홈페이지에도 표시하라고 한다.
 * 게임 안 "확률 정보" 창과 같은 표(src/titans/skillGacha · relics · characterUnlock)에서 docs/rates.html 을 만든다 — 손으로 옮기다 어긋나지 않게.
 * 동료 소환은 contentCut ALLIES_ON 이 켜질 때만 싣는다(꺼져 있으면 게임에서 뽑을 수 없다).
 *   node scripts/export-rates-page.mjs          파일을 쓴다
 *   node scripts/export-rates-page.mjs --check  코드와 다르면 1 로 끝난다 (verify-payments 가 부른다)
 */
import { build } from "esbuild";
import { mkdtempSync, writeFileSync, readFileSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const root = process.cwd().replace(/\\/g, "/");
const dir = mkdtempSync(join(tmpdir(), "rates-export-"));
const entry = join(dir, "entry.ts");
writeFileSync(entry, [
  `export * as skill from "${root}/src/titans/skillGacha";`,
  `export * as relic from "${root}/src/titans/relics";`,
  `export * as character from "${root}/src/titans/characterUnlock";`,
  `export * as anim from "${root}/src/titans/anim";`,
  `export * as model from "${root}/src/titans/model";`,
  `export * as skills from "${root}/src/titans/skills";`,
  `export * as levels from "${root}/src/titans/summonLevel";`,
  `export * as gacha from "${root}/src/titans/gacha";`,
  `export * as cut from "${root}/src/progression/contentCut";`,
].join("\n"));
await build({ entryPoints: [entry], bundle: true, format: "esm", platform: "neutral", outfile: join(dir, "out.mjs"), define: { "import.meta.env.BASE_URL": '"/"', "import.meta.env.DEV": "false", "import.meta.env.VITE_QA_BUILD": '""' }, loader: { ".png": "empty", ".css": "empty", ".json": "json" }, logLevel: "error" });
// 첫 실행 기본 스킨 팩(retro)의 이름표로 — 게임이 새 사용자에게 보여 주는 이름 그대로 (src/skin/skinPack migrateDefault 가 빈 저장소를 기본 팩으로 채운다)
const mem = new Map();
globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
const { skill, relic, character, anim, model, skills, levels, gacha, cut } = await import(pathToFileURL(join(dir, "out.mjs")).href);
rmSync(dir, { recursive: true, force: true });

const { TIERS, TIER_LABEL } = levels;
const pct = (x, d = 2) => `${(x * 100).toFixed(d).replace(/\.?0+$/, "")}%`;
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const order = (rates) => TIERS.slice().reverse().filter((t) => (rates[t] ?? 0) > 0);

/** 등급 확률 표 + 등급별 이름 목록(같은 등급 안은 균등) */
function bannerSection(title, cost, rates, itemsOf, note) {
  const rows = order(rates).map((t) => {
    const items = itemsOf(t);
    const each = items.length ? rates[t] / items.length : 0;
    return `<tr><th>${TIER_LABEL[t]}</th><td>${pct(rates[t])}</td><td>${items.length}종 · 각 ${pct(each, 3)}</td><td class="names">${items.map(esc).join(", ")}</td></tr>`;
  }).join("\n");
  return `<h3>${esc(title)} <span class="muted">${esc(cost)}</span></h3>
<table><thead><tr><th>등급</th><th>등급 확률</th><th>1종당</th><th>나오는 것</th></tr></thead><tbody>
${rows}
</tbody></table>${note ? `\n<p class="muted">${note}</p>` : ""}`;
}

const skillNames = (t) => model.SKILLS.filter((s) => skills.SKILL_TIER[s.id] === t).map((s) => s.name);
const relicNames = (t) => relic.RELICS.filter((r) => r.tier === t).map((r) => r.name);

const sections = [];
sections.push(`<h2>스킬 뽑기</h2>`);
for (const b of skill.SKILL_BANNERS) {
  const cost = b === "gem" ? `보석 ${skill.SKILL_GEM_DRAW.single} / 10회 ${skill.SKILL_GEM_DRAW.ten}` : "골드(스킬 레벨에 따라 값이 오른다)";
  sections.push(bannerSection(`${skill.SKILL_BANNER_LABEL[b]} 스킬 뽑기`, cost, skill.SKILL_BANNER_RATES[b], skillNames));
}
sections.push(`<p class="muted">최대 레벨까지 채울 카드를 이미 가진 스킬은 뽑기에서 빠지고, 그 몫은 같은 등급의 남은 스킬에 나뉜다. 한 등급을 모두 채우면 그 등급 확률은 남은 등급에 비례해 나뉜다.</p>`);

sections.push(`<h2>유물 뽑기</h2>`);
for (const b of relic.RELIC_BANNERS) {
  const cost = b === "gem" ? `보석 ${relic.RELIC_DRAW.singleCost} / 10회 ${relic.RELIC_DRAW.tenCost}` : b === "stone" ? `강화석 ${relic.RELIC_STONE_DRAW.singleCost} / 10회 ${relic.RELIC_STONE_DRAW.tenCost}` : "골드(지금 층에 따라 값이 오른다)";
  sections.push(bannerSection(`${relic.RELIC_BANNER_LABEL[b]} 유물 뽑기`, cost, relic.RELIC_BANNER_RATES[b], relicNames));
}
sections.push(`<p class="muted">같은 등급 안에서는 조각을 1~${relic.RELIC_SHARDS_PER_STAR - 1}개 모은(아직 ★1 전) 유물이 다른 유물보다 ${relic.RELIC_IN_PROGRESS_WEIGHT}배 잘 나온다. 그래서 "1종당" 값은 아무것도 모으지 않았을 때의 기준이다. 다 모은 유물은 빠지고, 다 모은 등급의 확률은 남은 등급에 비례해 나뉜다. 지금 내 상태의 정확한 확률은 게임 안 "확률 정보"에서 볼 수 있다.</p>`);

sections.push(`<h2>캐릭터 뽑기</h2>`);
const total = character.GACHA_POOL.reduce((s, g) => s + g.weight, 0);
sections.push(`<h3>캐릭터 뽑기 <span class="muted">보석 ${character.CHARACTER_GACHA_COST} · 가진 캐릭터가 나오면 보석 ${character.CHARACTER_GACHA_REFUND} 돌려받음</span></h3>
<table><thead><tr><th>등급</th><th>캐릭터</th><th>확률</th></tr></thead><tbody>
${character.GACHA_POOL.map((g) => `<tr><th>${TIER_LABEL[g.tier]}</th><td>${esc(anim.CHARACTER_LABEL[g.id])}</td><td>${pct(g.weight / total)}</td></tr>`).join("\n")}
</tbody></table>`);

if (cut.ALLIES_ON) {
  sections.push(`<h2>동료 소환</h2>`);
  const rows = levels.SUMMON_LEVEL_PULLS.map((pulls, i) => { const r = levels.tierRates(i + 1); return `<tr><th>Lv.${i + 1} (누적 ${pulls}회~)</th>${TIERS.map((t) => `<td>${pct(r[t])}</td>`).join("")}</tr>`; }).join("\n");
  sections.push(`<h3>동료 소환 <span class="muted">보석 ${gacha.GACHA.singleCost} / 10회 ${gacha.GACHA.tenCost}</span></h3>
<table><thead><tr><th>뽑기 레벨</th>${TIERS.map((t) => `<th>${TIER_LABEL[t]}</th>`).join("")}</tr></thead><tbody>
${rows}
</tbody></table>
<p class="muted">전설 이상 없이 ${gacha.GACHA.pityLimit}회째는 전설 이상 확정 · 초월 없이 ${gacha.GACHA.lrPityLimit}회째는 초월 확정 · 10회 소환은 영웅 이상 1명 보장. 같은 등급 안은 균등하고 픽업 동료는 ${gacha.GACHA.pickupWeight}배.</p>`);
}

const html = `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>초원기사키우기 확률 정보</title>
<link rel="icon" type="image/png" href="assets/ccommit-games-icon.png">
<!-- scripts/export-rates-page.mjs 가 게임 코드에서 만든다 — 손으로 고치지 말 것 -->
<style>
  :root { color-scheme: light dark; }
  body {
    margin: 0 auto; max-width: 860px; padding: 48px 20px 96px;
    font-family: "Pretendard", "Noto Sans KR", "Segoe UI", "Malgun Gothic", system-ui, sans-serif;
    font-size: 15.5px; line-height: 1.7;
    background: #f6f8fa; color: #1b2430;
  }
  @media (prefers-color-scheme: dark) {
    body { background: #0e141b; color: #e6edf5; }
    .muted { color: #92a1b4; }
    th, td { border-color: rgba(160,176,192,.25); }
  }
  h1 { font-size: 26px; line-height: 1.35; margin: 0 0 6px; }
  h2 { font-size: 19px; margin: 38px 0 6px; }
  h3 { font-size: 15.5px; margin: 20px 0 6px; }
  .muted { color: #5b6878; font-size: 13.5px; font-weight: normal; }
  table { width: 100%; border-collapse: collapse; margin: 4px 0 8px; font-size: 14px; }
  th, td { border-bottom: 1px solid rgba(128,144,160,.3); padding: 6px 8px; text-align: left; vertical-align: top; }
  thead th { font-size: 13px; color: #5b6878; }
  td.names { font-size: 13px; }
  .studio-badge { display: inline-flex; align-items: center; gap: 10px; margin-bottom: 18px; font-weight: 800; font-size: 13px; letter-spacing: .12em; color: #d9941e; text-decoration: none; }
  .studio-badge img { width: 32px; height: 32px; object-fit: contain; }
</style>
</head>
<body>
<a class="studio-badge" href="./"><img src="assets/ccommit-games-icon.png" alt="CCOMMIT GAMES">CCOMMIT GAMES</a>
<h1>초원기사키우기 확률 정보</h1>
<p class="muted">게임산업진흥법에 따른 확률형 아이템 정보 공개입니다. 게임 안 각 뽑기 화면의 "확률 정보"에서도 같은 내용을 볼 수 있습니다. 확률이 바뀌면 이 페이지도 함께 바뀝니다.</p>
${sections.join("\n")}
<p class="muted" style="margin-top:40px"><a href="privacy.html">개인정보처리방침</a></p>
</body>
</html>
`;

const file = "docs/rates.html";
if (process.argv.includes("--check")) {
  const same = existsSync(file) && readFileSync(file, "utf8").replace(/\r\n/g, "\n") === html;
  if (!same) { console.log(`STALE ${file} — node scripts/export-rates-page.mjs`); process.exit(1); }
  console.log(`${file} up to date`);
} else {
  writeFileSync(file, html);
  console.log(`wrote ${file}`);
}
