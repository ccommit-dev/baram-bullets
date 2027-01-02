#!/usr/bin/env node
// 부드러운 유물 · 스킬 아이콘 (2026-12-18 사용자: "유물 icon 이나 스킬 icon 조금 더 부드럽고 고급스럽게 — 나노바나나3로 초원 몽골 느낌에 아기자기하면서 애니메이션틱하게")
//   원본 = 나노바나나 3(Google Gemini 이미지 모델)으로 그린 마젠타 바탕 격자 시트 5장 — 원본은 scripts/_mock-assets/soft-icons/(화면 캡처, 커밋 안 함), 잘린 칸만 vendor/nanobanana/soft-icons/ 에 둔다.
//   도트로 줄이지 않는다 — 바탕만 부드럽게 빼고(마젠타 섞인 가장자리는 색을 되돌려 알파로) lanczos 로 줄인다. 게임 쪽은 이 아이콘만 image-rendering: auto(src/ui/softIcons.css).
//
//   node scripts/retro/nb-soft-icons.mjs cut <시트.png> <시트 이름>   → vendor/nanobanana/soft-icons/<id>.webp (긴 변 256 이하, 투명 바탕)
//   견갑(g:)은 팩이 아니라 기본 경로 public/titans/gear/shoulder-<id>.png(256) · 출석 견갑 둘(ui/attendance/<id>-pauldron.png 128)로 굽는다 — 팩(retro/flat)은 자기 견갑 그림이 따로 있다
//   node scripts/retro/nb-soft-icons.mjs bake [id …]               → 팩 아이콘(유물 160 · 사냥 스킬 168/타일 168 · 성문 스킬 128/타일 128) + public/ui/skills/titans{,-tile}
//   build-icons 도 softRelicPng · softSkillPngs 를 먼저 쓴다(다시 구워도 도트로 돌아가지 않게).
import sharp from "sharp";
import { existsSync, mkdirSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const SOFT_DIR = join(dirname(fileURLToPath(import.meta.url)), "vendor", "nanobanana", "soft-icons");

/** 시트 이름 → [열, 줄, 읽는 순서대로 id(null = 버림)] — 아이디 앞머리: r: 유물 · t: 사냥터 스킬 · d: 성문 방어 스킬 */
export const SHEETS = {
  "relics-a": [4, 4, ["r:ember-spark", "r:ember-ring", "r:lava-heart", "r:sun-core", "r:frost-pebble", "r:frost-horn", "r:snow-crystal", "r:glacier-shield",
    "r:copper-coin", "r:lucky-coin", "r:beaver-crown", "r:king-scepter", "r:wind-leaf", "r:feather-fan", "r:cloud-wing", "r:river-stone"]],
  "relics-b": [4, 3, ["r:mountain-heart", "r:world-seed", "r:star-sand", "r:comet-shard", "r:galaxy-pearl", "r:pinwheel", "r:bronze-shovel", "r:star-arrow",
    "r:water-drop", "r:kingfisher-feather", "r:coral-crown", "r:mermaid-harp"]],
  "skills-a": [4, 4, ["t:strike", "t:pierce", "t:emberCut", "t:frostEdge", "t:crit", "t:waterStep", "t:stoneGuard", "t:galeChain",
    "t:clone", "t:thunderLink", "t:bloodMoon", "t:dragonBreath", "t:warcry", "t:meteor", "t:tidalBurst", "t:voidFinish"]],
  "skills-b": [4, 4, ["t:steel", "t:focus", "t:guardianSoul", "t:elementalMastery", "d:basic", "d:basic-sword", "d:basic-spear", "d:basic-bow",
    "d:basic-staff", "d:fire", "d:ice", "d:bolt", "d:wind", "d:holy", "d:earth", "d:water"]],
  "skills-c": [2, 2, ["d:meteor", "d:poison", "d:shadow", "d:ultimate"]],
  // 견갑 넷 (2026-12-18) — 팩을 끈 기본 경로는 업로드 판 한 장을 넷이 같이 썼다. 업로드 판 견갑을 참조로 올려 같은 도트 결로 받았다(g: 장비)
  "shoulders": [2, 2, ["g:scout", "g:shadow", "g:ogre", "g:dragon"]],
  // 용아 견갑(2027-01-02, "돌파 보급" 5종 중 무기 — 신규 전설 등급, 팩 전용) — 나노바나나 3 한 칸 판, 기존 넷과 같은 결로 요청
  "shoulder-fang": [1, 1, ["g:fang"]],
  // 버튼 아이콘(2026-12-18 사용자: "가독성 좋게 나노바나나3 에서 버튼 icon 다시 그려서") — 24px 로 보여서 굵은 외곽선 · 물건 하나. b: → public/ui/buttons/<id>.png
  "buttons": [3, 2, ["b:up-sword", "b:up-spear", "b:up-bow", "b:up-staff", "b:time", "b:gold"]],
  // 2026-12-21 자체평가 — 살 수 있는 강화를 가리키는 손가락 · 잠긴 칸 자물쇠 (Gemini Enterprise 나노바나나 3)
  "buttons2": [2, 1, ["b:finger", "b:lock"]],
  // 사냥 스킬 12종 3판(2026-12-22 라이브 점검 4번 "역할이 아이콘으로 안 읽혀요") — 나노바나나 3, skills-a 결 참조. 역할 형태: 시동 = 화살촉 · 바람, 연계 = 두 갈래 궤적, 마무리 = 해 · 유성, 패시브 = 둥근 문양. 칼 그림은 둘만.
  //   cut 은 skills-a · b 와 같은 t-<id>.webp 를 덮는다(뒤에 자른 것이 이긴다). 줄 순서는 점검 보고서 그대로
  "skills-v3": [4, 3, ["t:strike", "t:emberCut", "t:crit", "t:frostEdge", "t:stoneGuard", "t:clone", "t:thunderLink", "t:meteor",
    "t:voidFinish", "t:steel", "t:guardianSoul", "t:elementalMastery"]],
  // 사냥 스킬 12종 4판(2026-12-28 UI 리팩토링 7 "스킬 카드 아이콘이 대부분 검/불꽃이라 구분이 안 돼") — 나노바나나 3, skills-v3 넷을 결 참조로만. 칼날 · 불 · 둥근 방패 겹침을 풀어 스킬 효과마다 모티프 하나:
  //   베기 궤적 · 불씨 · 눈송이 · 과녁 / 뿔나팔 · 겹친 그림자 · 두 구슬 번개 · 혜성 / 왕관 해골 · 쇠 주먹 · 모래시계 · 세 구슬 고리. 테두리는 그대로 역할 색(ROLE_RIM)
  "skills-v4": [4, 3, ["t:strike", "t:emberCut", "t:frostEdge", "t:crit", "t:stoneGuard", "t:clone", "t:thunderLink", "t:meteor",
    "t:voidFinish", "t:steel", "t:guardianSoul", "t:elementalMastery"]],
  // 유물 뽑기 배너 셋(2026-12-21 사용자: IMG_1138 아이콘 수정) — 배너 얼굴이 그 풀의 최고 유물(눈꽃 · 은 매듭 · 해 메달)이라 무슨 뽑기인지 안 보였다. 내는 재화가 담긴 상자로
  "gacha-banners": [3, 1, ["b:banner-gold", "b:banner-stone", "b:banner-gem"]],
  // 뽑기 소환진(2026-12-21 사용자: "뽑기 이펙트 초원 몽고풍에서 멋있게") — 게르 천창(토오노) 바퀴 · 구름 무늬 금테 · 하닥 띠. s: → public/ui/gacha/<id>.webp(512)
  "summon": [1, 1, ["s:steppe-sigil"]],
  // 초원 유물 28종(2026-12-30 사용자: "유물과 스킬이 아직도 특색이 없고 icon 이 난해 · 몽골 초원 리소스 풍에 어색하지 않게") — 나노바나나 3 새 채팅,
  //   참조는 목장 그림(양털 · 양 · 검독수리 · 술드 깃발)을 색 · 외곽선 결로만. 하트 · 천사 날개 · 산호 · 하프 같은 판타지 물건을 유목 살림 · 무구로 갈았다(이름도 relics.ts 6판).
  //   계열 = 재질 색(불 붉은 쇠 · 서리 흰 뼈 · 황금 금붙이 · 바람 천 · 대지 돌과 가죽 · 별빛 남색 무당 물건 · 물결 은과 터키석)
  "relics-steppe-a": [4, 4, ["r:ember-spark", "r:ember-ring", "r:lava-heart", "r:sun-core", "r:frost-pebble", "r:frost-horn", "r:snow-crystal", "r:glacier-shield",
    "r:copper-coin", "r:lucky-coin", "r:beaver-crown", "r:king-scepter", "r:wind-leaf", "r:pinwheel", "r:feather-fan", "r:cloud-wing"]],
  "relics-steppe-b": [4, 3, ["r:river-stone", "r:bronze-shovel", "r:mountain-heart", "r:world-seed", "r:star-sand", "r:star-arrow", "r:comet-shard", "r:galaxy-pearl",
    "r:water-drop", "r:kingfisher-feather", "r:coral-crown", "r:mermaid-harp"]],
  // 초원 스킬 5판(같은 날 · 같은 채팅) — 용 머리 · 해골 왕관 · 표창 · 모래시계를 걷고 스킬마다 사냥터 연출(skillFx.ts)과 같은 초원 모티프 하나:
  //   초승달 바람 베기 · 나란한 화살 셋 · 불 끄는 칼 · 얼음 창끝 / 나담 과녁 · 말발굽 질풍 · 돌가시 버들 방패 · 회오리 쌍칼 /
  //   기마 궁수 잔상 · 먹구름 번개 · 붉은 달 베기 · 불화살 셋 / 술드 군기 충격파 · 불붙은 바위 · 얼음 강 물기둥 · 늑대 발톱
  "skills-steppe-a": [4, 4, ["t:strike", "t:pierce", "t:emberCut", "t:frostEdge", "t:crit", "t:waterStep", "t:stoneGuard", "t:galeChain",
    "t:clone", "t:thunderLink", "t:bloodMoon", "t:dragonBreath", "t:warcry", "t:meteor", "t:tidalBurst", "t:voidFinish"]],
  // 패시브 넷(활 팔찌 · 당긴 활 · 전사 투구 · 게르 천창) + 성문 방어 16(초원 활 · 칼 · 창 · 무당 지팡이 · 속성 화살 · 던지는 막대 · 햇살 · 독침 · 쇠 표창 · 화살비)
  //   1024 정사각 5줄은 줄 높이가 고르지 않아(약 245 · 203 · 197 · 183 · 196) 칸이 잘렸다. 줄마다 빈 띠를 찾아 260 씩 고른 1024×1300 판으로 다시 놓고 cut 한다
  "skills-steppe-b": [4, 5, ["t:steel", "t:focus", "t:guardianSoul", "t:elementalMastery", "d:basic", "d:basic-sword", "d:basic-spear", "d:basic-bow",
    "d:basic-staff", "d:fire", "d:ice", "d:bolt", "d:wind", "d:holy", "d:earth", "d:water", "d:meteor", "d:poison", "d:shadow", "d:ultimate"]],
};

// 타일 테두리 색 = 2026-12-14 업로드 판(apply-uploaded-mongol-ui.mjs)과 같은 원소 색
const RIM = {
  strike: [245, 193, 59], pierce: [245, 193, 59], emberCut: [239, 83, 80], frostEdge: [96, 195, 245], crit: [245, 193, 59], waterStep: [76, 227, 212],
  stoneGuard: [180, 160, 120], galeChain: [76, 227, 212], clone: [229, 184, 75], thunderLink: [96, 195, 245], bloodMoon: [239, 83, 80], dragonBreath: [249, 115, 22],
  warcry: [255, 212, 102], meteor: [249, 115, 22], tidalBurst: [96, 195, 245], voidFinish: [192, 132, 252], steel: [203, 213, 225], focus: [255, 212, 102],
  guardianSoul: [74, 222, 128], elementalMastery: [76, 227, 212],
  "d:fire": [239, 83, 80], "d:ice": [96, 195, 245], "d:bolt": [255, 212, 102], "d:wind": [76, 227, 212], "d:holy": [255, 212, 102], "d:earth": [180, 140, 90],
  "d:water": [56, 189, 248], "d:meteor": [249, 115, 22], "d:poison": [74, 222, 128], "d:shadow": [168, 85, 247], "d:ultimate": [255, 212, 102],
  "d:basic-sword": [229, 184, 75], "d:basic-spear": [229, 184, 75], "d:basic-bow": [229, 184, 75], "d:basic-staff": [76, 227, 212], "d:basic": [229, 184, 75],
};

// 사냥 스킬 12종 3판은 테두리 = 역할 색(src/ui/skillRoles.css 와 같은 값) — 시동 마젠타 · 연계 보라 · 마무리 금 · 패시브 회색
const ROLE_RIM = { starter: [255, 79, 216], link: [167, 139, 250], finisher: [255, 201, 74], passive: [154, 164, 178] };
for (const [id, role] of Object.entries({ strike: "starter", emberCut: "starter", frostEdge: "link", crit: "link", stoneGuard: "link", clone: "link", thunderLink: "link", meteor: "finisher", voidFinish: "finisher", steel: "passive", guardianSoul: "passive", elementalMastery: "passive" })) RIM[id] = ROLE_RIM[role];

const smooth = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };

/** 마젠타 바탕 칸 → 투명 바탕 RGBA. 바탕은 칸 테두리에서 번지는 채우기로만 찾는다(보라 그림 속은 건드리지 않음) */
export function keyCell(px, W, H) {
  const key = new Float32Array(W * H);
  for (let i = 0, p = 0; i < key.length; i += 1, p += 4) {
    const m = Math.min(px[p], px[p + 2]);
    key[i] = Math.max(0, m - px[p + 1]) / 255 * smooth(60, 160, m);   // 마젠타다움: 빨강 · 파랑이 함께 높고 초록이 낮다
  }
  const seen = new Uint8Array(W * H), st = [];
  const push = (i) => { if (!seen[i] && key[i] > 0.1) { seen[i] = 1; st.push(i); } };
  for (let x = 0; x < W; x += 1) { push(x); push((H - 1) * W + x); }
  for (let y = 0; y < H; y += 1) { push(y * W); push(y * W + W - 1); }
  // 그림이 둘러싼 바탕(반지 속 · 엽전 구멍)도 씨앗 — 거의 순수한 마젠타는 그림 색이 아니다
  for (let i = 0; i < key.length; i += 1) if (key[i] > 0.6) push(i);
  while (st.length) {
    const i = st.pop(), x = i % W, y = (i / W) | 0;
    if (x > 0) push(i - 1); if (x < W - 1) push(i + 1); if (y > 0) push(i - W); if (y < H - 1) push(i + W);
  }
  // 닿은 칸 옆 한 겹(외곽선에 섞인 마젠타)도 풀어 준다
  const near = new Uint8Array(seen);
  for (let i = 0; i < seen.length; i += 1) if (seen[i]) { const x = i % W; if (x > 0) near[i - 1] = 1; if (x < W - 1) near[i + 1] = 1; if (i >= W) near[i - W] = 1; if (i < seen.length - W) near[i + W] = 1; }
  // 바탕에 섞인 밝은 빛(노랑 · 흰 빛 + 마젠타 = 분홍)은 바탕에서 이어진 것만 고른다 — 그림 속 분홍(진주 · 은하 무늬)은 외곽선에 막혀 안 닿는다.
  //   알파는 되돌린 색이 0~255 안에 들고(아래 끝) 파랑이 초록을 넘지 않는(따뜻한 빛, 위 끝) 범위의 가운데 — 분홍이 노랑 · 흰 · 주황 빛으로 돌아온다.
  //   보라 그림(파랑 > 빨강)은 조건에 안 걸린다
  const pinkish = (q) => px[q] > 190 && px[q + 2] > px[q + 1] + 15 && px[q] >= px[q + 2] - 25;
  const glow = new Uint8Array(W * H), gs = [];
  for (let i = 0; i < seen.length; i += 1) if (near[i]) { glow[i] = 1; gs.push(i); }
  while (gs.length) {
    const i = gs.pop(), x = i % W, y = (i / W) | 0;
    for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1]) if (j >= 0 && !glow[j] && pinkish(j * 4)) { glow[j] = 1; gs.push(j); }
  }
  const out = Buffer.alloc(W * H * 4);
  for (let i = 0, p = 0; i < key.length; i += 1, p += 4) {
    let a = 1;
    if (near[i]) a = 1 - smooth(0.04, 0.72, key[i]);
    if (glow[i] && pinkish(p)) {
      const lo = Math.max(1 - px[p] / 255, 1 - px[p + 2] / 255, px[p + 1] / 255), hi = 1 - (px[p + 2] - px[p + 1]) / 255;
      a = Math.min(a, lo < hi ? (lo + hi) / 2 : hi);
    }
    if (a < 0.08) continue;
    // 섞인 마젠타를 되돌린다: c = (p - (1 - a) · k) / a
    // 보랏빛(파랑 > 빨강)은 되돌리지 않고 알파만 — 마젠타를 빼면 빨강 · 파랑이 함께 빠져 청록이 된다(표창 보라 꼬리)
    const keep = px[p + 2] > px[p] + 20;
    const un = (v, k) => (keep ? v : Math.max(0, Math.min(255, Math.round((v - (1 - a) * k) / a))));
    out[p] = un(px[p], 255); out[p + 1] = un(px[p + 1], 0); out[p + 2] = un(px[p + 2], 255); out[p + 3] = Math.round(a * 255);
  }
  return out;
}

/** 덩어리(알파 > 40) 중 칸 테두리에 닿는 것(옆 칸에서 넘어온 것)은 지운다 */
function dropEdgeBlobs(rgba, W, H) {
  const lab = new Int32Array(W * H).fill(-1), touch = [];
  let n = 0;
  for (let s = 0; s < W * H; s += 1) {
    if (lab[s] >= 0 || rgba[s * 4 + 3] <= 40) continue;
    const st = [s]; lab[s] = n; let t = false;
    while (st.length) {
      const i = st.pop(), x = i % W, y = (i / W) | 0;
      if (x === 0 || y === 0 || x === W - 1 || y === H - 1) t = true;
      for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1]) if (j >= 0 && lab[j] < 0 && rgba[j * 4 + 3] > 40) { lab[j] = n; st.push(j); }
    }
    touch.push(t); n += 1;
  }
  let dropped = 0;
  for (let i = 0; i < W * H; i += 1) if (lab[i] >= 0 && touch[lab[i]]) { rgba[i * 4 + 3] = 0; dropped += 1; }
  return dropped;
}

async function cut(file, name) {
  const [cols, rows, ids] = SHEETS[name] ?? (() => { throw new Error(`시트 이름 모름: ${name}`); })();
  const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const cw = info.width / cols, ch = info.height / rows;
  mkdirSync(SOFT_DIR, { recursive: true });
  for (let k = 0; k < ids.length; k += 1) {
    if (!ids[k]) continue;
    const x0 = Math.round((k % cols) * cw), y0 = Math.round(Math.floor(k / cols) * ch), W = Math.round(cw), H = Math.round(ch);
    const px = Buffer.alloc(W * H * 4);
    for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
      const s = ((y0 + y) * info.width + x0 + x) * 3, d = (y * W + x) * 4;
      px[d] = data[s]; px[d + 1] = data[s + 1]; px[d + 2] = data[s + 2]; px[d + 3] = 255;
    }
    const rgba = keyCell(px, W, H);
    const dropped = dropEdgeBlobs(rgba, W, H);
    // 상자는 알파 > 24 인 점으로 잰다(희미한 빛 번짐이 상자를 칸 끝까지 넓히지 않게)
    let bx0 = W, by0 = H, bx1 = -1, by1 = -1;
    for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) if (rgba[(y * W + x) * 4 + 3] > 24) { bx0 = Math.min(bx0, x); by0 = Math.min(by0, y); bx1 = Math.max(bx1, x); by1 = Math.max(by1, y); }
    if (bx1 < 0) throw new Error(`${ids[k]}: 빈 칸`);
    const img = await sharp(rgba, { raw: { width: W, height: H, channels: 4 } }).extract({ left: bx0, top: by0, width: bx1 - bx0 + 1, height: by1 - by0 + 1 }).png().toBuffer({ resolveWithObject: true });
    const id = ids[k].replace(":", "-");
    const side = ids[k].startsWith("s:") ? 512 : 256;   // 소환진은 화면 폭 가까이 커서 크게 둔다
    await sharp(img.data).resize(side, side, { fit: "inside", withoutEnlargement: true, kernel: "lanczos3" }).webp({ lossless: true }).toFile(join(SOFT_DIR, id + ".webp"));
    console.log(`${id}: ${img.info.width}×${img.info.height}${dropped ? ` (옆 칸 ${dropped}점 지움)` : ""}`);
  }
}

const srcOf = (tag) => join(SOFT_DIR, tag.replace(":", "-") + ".webp");

/** 투명 정사각 size 에 그림을 긴 변 size·(1 − 2·pad) 로 가운데 */
async function fit(tag, size, pad) {
  const inner = Math.round(size * (1 - pad * 2));
  const icon = await sharp(srcOf(tag)).resize(inner, inner, { fit: "inside", kernel: "lanczos3" }).png().toBuffer({ resolveWithObject: true });
  return sharp({ create: { width: size, height: size, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: icon.data, left: Math.floor((size - icon.info.width) / 2), top: Math.floor((size - icon.info.height) / 2) }]).png({ compressionLevel: 9 });
}

/** 업로드 판 타일과 같은 틀(짙은 남색 + 원소 색 테) — 안 그림만 부드럽게, 조금 크게(72% → 80%) */
async function tile(tag, size) {
  const accent = RIM[tag.startsWith("t:") ? tag.slice(2) : tag] ?? [229, 184, 75];
  const b = Math.max(3, Math.round(size * 0.04)), bg = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y += 1) for (let x = 0; x < size; x += 1) {
    const i = (y * size + x) * 4;
    const edge = x < 2 || y < 2 || x >= size - 2 || y >= size - 2;
    const rim = !edge && (x < 2 + b || y < 2 + b || x >= size - 2 - b || y >= size - 2 - b);
    const inner = !edge && !rim && (x < 4 + b || y < 4 + b || x >= size - 4 - b || y >= size - 4 - b);
    const g = Math.round((y / size) * 14);
    const c = edge ? [13, 17, 28] : rim ? accent : inner ? [17, 24, 40] : [20 + g, 30 + g, 52 + g];
    bg[i] = c[0]; bg[i + 1] = c[1]; bg[i + 2] = c[2]; bg[i + 3] = 255;
  }
  const inner = Math.round(size * 0.8);
  const icon = await sharp(srcOf(tag)).resize(inner, inner, { fit: "inside", kernel: "lanczos3" }).png().toBuffer({ resolveWithObject: true });
  return sharp(bg, { raw: { width: size, height: size, channels: 4 } })
    .composite([{ input: icon.data, left: Math.floor((size - icon.info.width) / 2), top: Math.floor((size - icon.info.height) / 2) }]).png({ compressionLevel: 9 });
}

export const softRelicPng = (id) => (existsSync(srcOf("r:" + id)) ? fit("r:" + id, 160, 0.06) : null);

/** build-icons 의 스킬 표(manifest 경로 → sharp)를 덮는 값 */
export async function softSkillPngs() {
  const out = {};
  for (const [, [, , ids]] of Object.entries(SHEETS)) for (const tag of ids) {
    if (!tag || tag.startsWith("r:") || tag.startsWith("b:") || tag.startsWith("s:") || !existsSync(srcOf(tag))) continue;
    const id = tag.slice(2);
    if (tag.startsWith("t:")) { out[`ui/skills/titans/${id}.png`] = await fit(tag, 168, 0.06); out[`ui/skills/titans-tile/${id}.png`] = await tile(tag, 168); }
    else { out[`dodge/skills/${id}.png`] = await fit(tag, 128, 0.06); out[`dodge/skills-tile/${id}.png`] = await tile(tag, 128); }
  }
  return out;
}

async function bake(only) {
  const pack = resolve("public/skinpacks/retro"), want = (id) => !only.length || only.includes(id);
  let n = 0;
  for (const f of readdirSync(SOFT_DIR)) {
    const tag = f.replace(/\.webp$/, "").replace(/^([rtdgbs])-/, "$1:"), kind = tag[0], id = tag.slice(2);
    if (!want(id)) continue;
    if (kind === "r") { await (await fit(tag, 160, 0.06)).toFile(join(pack, `icons/relics-${id}.png`)); n += 1; }
    if (kind === "t") {
      await (await fit(tag, 168, 0.06)).toFile(join(pack, `icons/titans-${id}.png`));
      await (await tile(tag, 168)).toFile(join(pack, `icons/titans-tile-${id}.png`));
      // 팩이 없을 때 쓰는 기본 경로도 업로드 판처럼 같은 그림으로(128 · 타일 192)
      await (await fit(tag, 128, 0.06)).toFile(resolve(`public/ui/skills/titans/${id}.png`));
      await (await tile(tag, 192)).toFile(resolve(`public/ui/skills/titans-tile/${id}.png`));
      n += 4;
    }
    if (kind === "g") {
      await (await fit(tag, 256, 0.08)).toFile(resolve(`public/titans/gear/shoulder-${id}.png`));
      n += 1;
      if (id === "scout" || id === "dragon") { await (await fit(tag, 128, 0.08)).toFile(resolve(`public/ui/attendance/${id}-pauldron.png`)); n += 1; }
    }
    if (kind === "b") { mkdirSync(resolve("public/ui/buttons"), { recursive: true }); await (await fit(tag, 96, 0.02)).toFile(resolve(`public/ui/buttons/${id}.png`)); n += 1; }
    if (kind === "s") { mkdirSync(resolve("public/ui/gacha"), { recursive: true }); await (await fit(tag, 512, 0)).webp({ quality: 88, alphaQuality: 90 }).toFile(resolve(`public/ui/gacha/${id}.webp`)); n += 1; }   // 512 PNG 는 650KB 라 webp
    if (kind === "d") {
      await (await fit(tag, 128, 0.06)).toFile(join(pack, `icons/skills-${id}.png`));
      await (await tile(tag, 128)).toFile(join(pack, `icons/skills-tile-${id}.png`));
      n += 2;
    }
  }
  console.log("nb-soft-icons bake:", n, "files");
}

if (process.argv[1]?.endsWith("nb-soft-icons.mjs")) {
  const [cmd, ...rest] = process.argv.slice(2);
  if (cmd === "cut") await cut(rest[0], rest[1]);
  else if (cmd === "bake") await bake(rest);
  else console.log("usage: cut <sheet.png> <name> | bake [id …]");
}
