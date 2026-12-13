/**
 * 사용자가 업로드한 몽골 픽셀 아이콘·UI 시트 2장을 정밀 추출(마젠타 크로마키 / 테두리 플러드필 알파 정제)하여
 * baram-bullets 프로젝트의 public/ 및 public/skinpacks/retro/ 에셋에 기존 크기·배치를 유지한 채 적용하는 스크립트.
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const ROOT = "/Users/junshock5/Desktop/github/baram-bullets";
const IMG1 = "/Users/junshock5/.gemini/antigravity/brain/ae190461-81dd-4164-8479-ce097bf8ff14/.user_uploaded/media_1797178775221_4254ce4c.jpg";
const IMG2 = "/Users/junshock5/.gemini/antigravity/brain/ae190461-81dd-4164-8479-ce097bf8ff14/.user_uploaded/media_1797178775221_c080a05b.jpg";

function ensureDir(p) {
  fs.mkdirSync(p, { recursive: true });
}

/**
 * 테두리 플러드필 배경 제거 (은색 코인·강철 투구 내부 회색은 100% 보존하면서 바깥 회색/마젠타 배경만 투명화!)
 */
async function extractRegionClean(srcPath, rect, mode = "gray") {
  const { data, info } = await sharp(srcPath)
    .extract(rect)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const W = info.width;
  const H = info.height;
  const visited = new Uint8Array(W * H);
  const queue = new Int32Array(W * H);
  let qh = 0;
  let qt = 0;

  // 테두리 픽셀에서 배경 기준색 샘플링
  let bgR = 178, bgG = 178, bgB = 178;
  if (mode === "magenta") {
    bgR = 255; bgG = 0; bgB = 255;
  } else {
    let sr = 0, sg = 0, sb = 0, sc = 0;
    for (let x = 0; x < W; x += 2) {
      for (const y of [0, 1, H - 2, H - 1]) {
        const i = (y * W + x) * 4;
        const r = data[i], g = data[i + 1], b = data[i + 2];
        if (Math.abs(r - g) < 18 && Math.abs(g - b) < 18 && r > 120 && r < 220) {
          sr += r; sg += g; sb += b; sc += 1;
        }
      }
    }
    if (sc > 0) {
      bgR = sr / sc; bgG = sg / sc; bgB = sb / sc;
    }
  }

  const isBg = (idx) => {
    const r = data[idx], g = data[idx + 1], b = data[idx + 2];
    if (mode === "magenta") {
      // 마젠타 배경 또는 마젠타 사이의 회색 구분선
      const mag = r > 175 && b > 175 && g < 115 && (r - g > 75) && (b - g > 75);
      const sepGray = Math.abs(r - g) < 15 && Math.abs(g - b) < 15 && r > 90 && r < 145;
      return mag || sepGray;
    }
    const dr = Math.abs(r - bgR), dg = Math.abs(g - bgG), db = Math.abs(b - bgB);
    const neutral = Math.abs(r - g) < 20 && Math.abs(g - b) < 20;
    return neutral && dr < 34 && dg < 34 && db < 34;
  };

  const push = (x, y) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const p = y * W + x;
    if (visited[p]) return;
    const idx = p * 4;
    if (!isBg(idx)) return;
    visited[p] = 1;
    queue[qt++] = p;
  };

  for (let x = 0; x < W; x += 1) {
    push(x, 0);
    push(x, H - 1);
  }
  for (let y = 0; y < H; y += 1) {
    push(0, y);
    push(W - 1, y);
  }

  while (qh < qt) {
    const p = queue[qh++];
    const x = p % W;
    const y = (p - x) / W;
    data[p * 4 + 3] = 0;
    push(x + 1, y);
    push(x - 1, y);
    push(x, y + 1);
    push(x, y - 1);
  }

  // 마젠타/회색 경계 1px 스필 억제
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const p = y * W + x;
      const i = p * 4;
      if (data[i + 3] === 0) continue;
      if (mode === "magenta") {
        const r = data[i], g = data[i + 1], b = data[i + 2];
        if (r > 165 && b > 165 && g < 110 && (r - g > 65) && (b - g > 65)) {
          data[i + 3] = 0;
          continue;
        }
        // 인접 픽셀이 투명이고 보라/분홍빛 번짐이 있으면 감쇠
        const nearBg =
          (x > 0 && data[(p - 1) * 4 + 3] === 0) ||
          (x < W - 1 && data[(p + 1) * 4 + 3] === 0) ||
          (y > 0 && data[(p - W) * 4 + 3] === 0) ||
          (y < H - 1 && data[(p + W) * 4 + 3] === 0);
        if (nearBg && r > 120 && b > 120 && g < 95 && r - g > 40 && b - g > 40) {
          data[i + 3] = 0;
        }
      }
    }
  }

  // 실제 비투명 바운딩 박스 트리밍
  let minX = W, minY = H, maxX = -1, maxY = -1;
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      if (data[(y * W + x) * 4 + 3] > 32) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) {
    return sharp({ create: { width: 64, height: 64, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).png().toBuffer();
  }

  return sharp(data, { raw: { width: W, height: H, channels: 4 } })
    .extract({ left: minX, top: minY, width: maxX - minX + 1, height: maxY - minY + 1 })
    .png({ compressionLevel: 9 })
    .toBuffer();
}

/** 투명 PNG를 정사각(size×size) 안에 깔끔한 패딩(margin%)으로 중앙 배치 */
async function fitSquare(pngBuf, size, padRatio = 0.08) {
  const inner = Math.max(8, Math.round(size * (1 - padRatio * 2)));
  const resized = await sharp(pngBuf)
    .resize(inner, inner, { fit: "inside", kernel: sharp.kernel.nearest })
    .png()
    .toBuffer();
  const meta = await sharp(resized).metadata();
  const left = Math.floor((size - meta.width) / 2);
  const top = Math.floor((size - meta.height) / 2);
  return sharp({
    create: { width: size, height: size, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  })
    .composite([{ input: resized, left, top }])
    .png({ compressionLevel: 9 })
    .toBuffer();
}

/** 어두운 네이비 + 몽골 금테 픽셀 타일(스킬 타일용 — 업로드 이미지 G 섹션 Item Slot 톤) */
async function makeFramedTile(pngBuf, size, accentRgb = [229, 184, 75]) {
  const b = Math.max(3, Math.round(size * 0.04));
  const bg = Buffer.alloc(size * size * 4, 0);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const i = (y * size + x) * 4;
      const edge = x < 2 || y < 2 || x >= size - 2 || y >= size - 2;
      const goldRim = !edge && (x < 2 + b || y < 2 + b || x >= size - 2 - b || y >= size - 2 - b);
      const innerEdge = !edge && !goldRim && (x < 4 + b || y < 4 + b || x >= size - 4 - b || y >= size - 4 - b);
      if (edge) {
        bg[i] = 13; bg[i + 1] = 17; bg[i + 2] = 28; bg[i + 3] = 255;
      } else if (goldRim) {
        bg[i] = accentRgb[0]; bg[i + 1] = accentRgb[1]; bg[i + 2] = accentRgb[2]; bg[i + 3] = 255;
      } else if (innerEdge) {
        bg[i] = 17; bg[i + 1] = 24; bg[i + 2] = 40; bg[i + 3] = 255;
      } else {
        // 짙은 네이비 슬롯 배경
        const grad = Math.round((y / size) * 14);
        bg[i] = 20 + grad; bg[i + 1] = 30 + grad; bg[i + 2] = 52 + grad; bg[i + 3] = 255;
      }
    }
  }
  const inner = Math.round(size * 0.72);
  const icon = await sharp(pngBuf)
    .resize(inner, inner, { fit: "inside", kernel: sharp.kernel.nearest })
    .png()
    .toBuffer();
  const meta = await sharp(icon).metadata();
  return sharp(bg, { raw: { width: size, height: size, channels: 4 } })
    .composite([{ input: icon, left: Math.floor((size - meta.width) / 2), top: Math.floor((size - meta.height) / 2) }])
    .png({ compressionLevel: 9 })
    .toBuffer();
}

/** 12×12 9-slice 픽셀 프레임 생성 (업로드 이미지 F/G 몽골 다크네이비+금테 버튼/패널 스타일) */
async function make9Slice(dest, outer, rimTop, rimBot, fill, transparentCenter = false) {
  const S = 12;
  const buf = Buffer.alloc(S * S * 4, 0);
  const set = (x, y, c) => {
    const i = (y * S + x) * 4;
    buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2]; buf[i + 3] = c[3] ?? 255;
  };
  for (let y = 0; y < S; y += 1) {
    for (let x = 0; x < S; x += 1) {
      const corner = (x === 0 || x === S - 1) && (y === 0 || y === S - 1);
      if (corner) { set(x, y, [0, 0, 0, 0]); continue; }
      const isOuter = x === 0 || y === 0 || x === S - 1 || y === S - 1;
      const isRim = x === 1 || y === 1 || x === S - 2 || y === S - 2;
      const isInnerDark = x === 2 || y === 2 || x === S - 3 || y === S - 3;
      if (isOuter) set(x, y, outer);
      else if (isRim) set(x, y, (y === 1 || x === 1) ? rimTop : rimBot);
      else if (isInnerDark) set(x, y, transparentCenter ? outer : fill);
      else set(x, y, transparentCenter ? [0, 0, 0, 0] : fill);
    }
  }
  await sharp(buf, { raw: { width: S, height: S, channels: 4 } }).png().toFile(dest);
}

async function writeToTargets(buf, targets) {
  for (const [relPath, size, pad = 0.08] of targets) {
    const full = path.join(ROOT, relPath);
    ensureDir(path.dirname(full));
    const fitted = await fitSquare(buf, size, pad);
    await sharp(fitted).toFile(full);
  }
}

async function main() {
  // 1) A. Bottom Menu Icons (IMG1 회색 바탕 행, y=28..108 — 구분선·마젠타 번짐 제로!)
  const menuNames = ["hunt", "growth", "adventure", "character", "companions", "shop", "key", "soalt", "thort", "settings"];
  const menu = {};
  for (let i = 0; i < 10; i += 1) {
    const left = Math.round(i * 102.4 + 6);
    const width = Math.min(1024 - left, 90);
    menu[menuNames[i]] = await extractRegionClean(IMG1, { left, top: 28, width, height: 79 }, "gray");
  }

  // 2) B. Currency Icons (IMG1, y=157..224, 12칸)
  const curCols = [
    ["gold", 8, 84],
    ["silver", 92, 84],
    ["redGem", 176, 84],
    ["enhanceStone", 260, 84],
    ["expeditionSeal", 344, 84],
    ["angelFeather", 428, 84],
    ["key", 512, 84],
    ["event", 596, 84],
  ];
  const cur = {};
  for (const [name, left, width] of curCols) {
    cur[name] = await extractRegionClean(IMG1, { left, top: 158, width, height: 67 }, "gray");
  }

  // 3) C. Large High-Res Equipment Icons (IMG1, y=288..490, 8칸)
  // 활(bow)은 활시위 안쪽 닫힌 회색 영역까지 깔끔하게 투명화
  const bowRaw = await extractRegionClean(IMG1, { left: 252, top: 292, width: 120, height: 200 }, "gray");
  const bowClean = await (async () => {
    const { data, info } = await sharp(bowRaw).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] === 0) continue;
      const r = data[i], g = data[i + 1], b = data[i + 2];
      if (Math.abs(r - g) < 12 && Math.abs(g - b) < 12 && r > 152 && r < 208) {
        data[i + 3] = 0;
      }
    }
    return sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
  })();

  const equip = {
    sword: await extractRegionClean(IMG1, { left: 2, top: 294, width: 124, height: 185 }, "gray"),
    spear: await extractRegionClean(IMG1, { left: 132, top: 292, width: 112, height: 200 }, "gray"),
    bow: bowClean,
    staff: await extractRegionClean(IMG1, { left: 382, top: 292, width: 122, height: 200 }, "gray"),
    helmet: await extractRegionClean(IMG1, { left: 508, top: 298, width: 124, height: 175 }, "gray"),
    armor: await extractRegionClean(IMG1, { left: 634, top: 300, width: 124, height: 175 }, "gray"),
    pauldrons: await extractRegionClean(IMG1, { left: 758, top: 308, width: 124, height: 165 }, "gray"),
    gloves: await extractRegionClean(IMG1, { left: 896, top: 312, width: 60, height: 120 }, "gray"),
    boots: await extractRegionClean(IMG1, { left: 956, top: 344, width: 64, height: 116 }, "gray"),
  };

  // 4) D. 12 Skill Icons (IMG1 가장 선명한 행에서 추출)
  const skillCols10 = [6, 108, 212, 314, 412, 514, 616, 718, 820, 922];
  const skills = {
    multiSlash: await extractRegionClean(IMG1, { left: skillCols10[0], top: 842, width: 94, height: 78 }, "gray"),
    sunder: await extractRegionClean(IMG1, { left: skillCols10[1], top: 842, width: 94, height: 78 }, "gray"),
    arrowRain: await extractRegionClean(IMG1, { left: skillCols10[2], top: 842, width: 94, height: 78 }, "gray"),
    whirlwind: await extractRegionClean(IMG1, { left: skillCols10[3], top: 842, width: 94, height: 78 }, "gray"),
    fire: await extractRegionClean(IMG1, { left: skillCols10[4], top: 842, width: 94, height: 78 }, "gray"),
    frost: await extractRegionClean(IMG1, { left: skillCols10[5], top: 842, width: 94, height: 78 }, "gray"),
    heal: await extractRegionClean(IMG1, { left: skillCols10[6], top: 842, width: 94, height: 78 }, "gray"),
    angelic: await extractRegionClean(IMG1, { left: skillCols10[7], top: 842, width: 94, height: 78 }, "gray"),
    rush: await extractRegionClean(IMG1, { left: skillCols10[8], top: 842, width: 94, height: 78 }, "gray"),
    eagleEye: await extractRegionClean(IMG1, { left: skillCols10[9], top: 842, width: 96, height: 78 }, "gray"),
    // Lightning (IMG1 중간 D행 4번째 — 회색 바깥 테두리 제외하고 번개 사각형만 정밀 크롭)
    lightning: await sharp(IMG1).extract({ left: 325, top: 709, width: 72, height: 72 }).png().toBuffer(),
    // Defend (IMG1 첫 D행 7번째 방패)
    defend: await extractRegionClean(IMG1, { left: 598, top: 564, width: 76, height: 76 }, "gray"),
  };

  // ── A. 하단 메뉴 아이콘 교체 (content-sprite-v1.png 4×2 + 개별 nav-*.png) ──
  const buildContentSprite = async (cellSize, destPath) => {
    const cells = [
      menu.hunt, menu.adventure, menu.thort, menu.growth,
      menu.character, cur.key, cur.event, menu.settings,
    ];
    const comps = [];
    for (let i = 0; i < 8; i += 1) {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const fitted = await fitSquare(cells[i], cellSize, 0.08);
      comps.push({ input: fitted, left: col * cellSize, top: row * cellSize });
    }
    ensureDir(path.dirname(destPath));
    await sharp({
      create: { width: cellSize * 4, height: cellSize * 2, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
    })
      .composite(comps)
      .png({ compressionLevel: 9 })
      .toFile(destPath);
  };

  await buildContentSprite(222, path.join(ROOT, "public/ui/content-icons/content-sprite-v1.png"));
  await buildContentSprite(144, path.join(ROOT, "public/skinpacks/retro/icons/content-icons-content-sprite-v1.png"));

  await writeToTargets(menu.companions, [
    ["public/ui/content-icons/nav-ally.png", 128],
    ["public/skinpacks/retro/icons/content-icons-nav-ally.png", 144],
  ]);
  await writeToTargets(menu.shop, [
    ["public/ui/content-icons/nav-shop.png", 128],
    ["public/skinpacks/retro/icons/content-icons-nav-shop.png", 144],
  ]);
  await writeToTargets(menu.settings, [
    ["public/ui/content-icons/nav-settings.png", 128],
    ["public/skinpacks/retro/icons/content-icons-nav-settings.png", 144],
  ]);

  // ── B. 재화 아이콘 교체 ──
  await writeToTargets(cur.gold, [
    ["public/ui/attendance/gold.png", 128],
    ["public/skinpacks/retro/icons/attendance-gold.png", 144],
    ["public/skinpacks/retro/icons/relics-cur-gold.png", 128],
  ]);
  await writeToTargets(cur.silver, [
    ["public/ui/attendance/silver.png", 128],
    ["public/skinpacks/retro/icons/attendance-silver.png", 144],
  ]);
  await writeToTargets(cur.redGem, [
    ["public/ui/attendance/gem.png", 128],
    ["public/ui/rewards/gem.png", 128],
    ["public/skinpacks/retro/icons/attendance-gem.png", 144],
    ["public/skinpacks/retro/icons/rewards-gem.png", 128],
    ["public/skinpacks/retro/icons/relics-cur-gem.png", 128],
  ]);
  await writeToTargets(cur.enhanceStone, [
    ["public/ui/attendance/enhance-stone.png", 128],
    ["public/skinpacks/retro/icons/attendance-enhance-stone.png", 144],
    ["public/skinpacks/retro/icons/relics-cur-stone.png", 128],
  ]);
  await writeToTargets(cur.expeditionSeal, [
    ["public/ui/attendance/expedition-seal.png", 128],
    ["public/skinpacks/retro/icons/attendance-expedition-seal.png", 144],
  ]);
  await writeToTargets(cur.angelFeather, [
    ["public/ui/attendance/skill-orb.png", 128],
    ["public/ui/rewards/boost.png", 128],
  ]);

  // ── C. 장비 아이콘 교체 (무기 4종 + 투구/갑옷/견갑/장갑/장화) ──
  const weaponKinds = ["sword", "spear", "bow", "staff"];
  for (const kind of weaponKinds) {
    const targets = [];
    for (const n of [1, 2, 3]) {
      targets.push([`public/titans/gear/icon/${kind}-${n}.png`, 192, 0.06]);
      targets.push([`public/skinpacks/retro/gear/icon-${kind}-${n}.png`, 64, 0.05]);
    }
    for (let g = 0; g <= 5; g += 1) {
      targets.push([`public/skinpacks/retro/gear/icon-${kind}-g${g}.png`, 64, 0.05]);
    }
    await writeToTargets(equip[kind], targets);
  }

  for (const [part, buf] of [
    ["helmet", equip.helmet],
    ["armor", equip.armor],
    ["gloves", equip.gloves],
    ["boots", equip.boots],
  ]) {
    await writeToTargets(buf, [
      [`public/titans/gear/${part}-1.png`, 256, 0.08],
      [`public/titans/gear/${part}-2.png`, 256, 0.08],
      [`public/titans/gear/${part}-3.png`, 256, 0.08],
    ]);
  }
  await writeToTargets(equip.pauldrons, [
    ["public/titans/gear/shoulder-scout.png", 256, 0.08],
    ["public/titans/gear/shoulder-ogre.png", 256, 0.08],
    ["public/titans/gear/shoulder-dragon.png", 256, 0.08],
    ["public/titans/gear/shoulder-shadow.png", 256, 0.08],
    ["public/ui/attendance/dragon-pauldron.png", 128, 0.08],
    ["public/ui/attendance/scout-pauldron.png", 128, 0.08],
    ["public/ui/attendance/shoulder-shards.png", 128, 0.08],
  ]);

  // ── D. 사냥터 20스킬 + 원정 기본/원소 스킬 아이콘 교체 ──
  const titanSkillMap = {
    strike: [skills.multiSlash, [245, 193, 59]],
    pierce: [skills.sunder, [245, 193, 59]],
    emberCut: [skills.fire, [239, 83, 80]],
    frostEdge: [skills.frost, [96, 195, 245]],
    crit: [skills.eagleEye, [245, 193, 59]],
    waterStep: [skills.frost, [76, 227, 212]],
    stoneGuard: [skills.defend, [180, 160, 120]],
    galeChain: [skills.whirlwind, [76, 227, 212]],
    clone: [skills.rush, [229, 184, 75]],
    thunderLink: [skills.lightning, [96, 195, 245]],
    bloodMoon: [skills.multiSlash, [239, 83, 80]],
    dragonBreath: [skills.fire, [249, 115, 22]],
    warcry: [skills.angelic, [255, 212, 102]],
    meteor: [skills.sunder, [249, 115, 22]],
    tidalBurst: [skills.arrowRain, [96, 195, 245]],
    voidFinish: [skills.angelic, [192, 132, 252]],
    steel: [skills.defend, [203, 213, 225]],
    focus: [skills.eagleEye, [255, 212, 102]],
    guardianSoul: [skills.heal, [74, 222, 128]],
    elementalMastery: [skills.angelic, [76, 227, 212]],
  };

  for (const [id, [buf, rim]] of Object.entries(titanSkillMap)) {
    const raw128 = await fitSquare(buf, 128, 0.08);
    const raw168 = await fitSquare(buf, 168, 0.08);
    const tile192 = await makeFramedTile(buf, 192, rim);
    const tile168 = await makeFramedTile(buf, 168, rim);
    await sharp(raw128).toFile(path.join(ROOT, `public/ui/skills/titans/${id}.png`));
    await sharp(tile192).toFile(path.join(ROOT, `public/ui/skills/titans-tile/${id}.png`));
    await sharp(raw168).toFile(path.join(ROOT, `public/skinpacks/retro/icons/titans-${id}.png`));
    await sharp(tile168).toFile(path.join(ROOT, `public/skinpacks/retro/icons/titans-tile-${id}.png`));
  }

  const expSkillMap = {
    fire: [skills.fire, [239, 83, 80]],
    ice: [skills.frost, [96, 195, 245]],
    bolt: [skills.lightning, [255, 212, 102]],
    wind: [skills.whirlwind, [76, 227, 212]],
    holy: [skills.angelic, [255, 212, 102]],
    earth: [skills.sunder, [180, 140, 90]],
    water: [skills.frost, [56, 189, 248]],
    meteor: [skills.sunder, [249, 115, 22]],
    poison: [skills.heal, [74, 222, 128]],
    shadow: [skills.rush, [168, 85, 247]],
    ultimate: [skills.angelic, [255, 212, 102]],
    "basic-sword": [equip.sword, [229, 184, 75]],
    "basic-spear": [equip.spear, [229, 184, 75]],
    "basic-bow": [equip.bow, [229, 184, 75]],
    "basic-staff": [equip.staff, [76, 227, 212]],
    basic: [skills.multiSlash, [229, 184, 75]],
  };

  for (const [id, [buf, rim]] of Object.entries(expSkillMap)) {
    const raw128 = await fitSquare(buf, 128, 0.08);
    const tile128 = await makeFramedTile(buf, 128, rim);
    const p1 = path.join(ROOT, `public/skinpacks/retro/icons/skills-${id}.png`);
    const p2 = path.join(ROOT, `public/skinpacks/retro/icons/skills-tile-${id}.png`);
    if (fs.existsSync(p1)) await sharp(raw128).toFile(p1);
    if (fs.existsSync(p2)) await sharp(tile128).toFile(p2);
  }

  // ── F/G. 9-slice 도트 UI 프레임 교체 (몽골 다크 네이비 + 금테 톤, 가독성·크기 100% 보존) ──
  const uiDir = path.join(ROOT, "public/skinpacks/retro/ui");
  // wood.png: 밝은 글자가 올라가는 메인 컨테이너(지갑·하단 내비·시트·가방) → 다크 네이비 + 몽골 금테!
  await make9Slice(path.join(uiDir, "wood.png"), [13, 17, 28], [229, 184, 75], [168, 124, 42], [23, 34, 58]);
  // panel.png: 어두운 글자가 올라가는 카드/말풍선 → 따뜻한 몽골 양피지 + 금테 (가독성 유지)
  await make9Slice(path.join(uiDir, "panel.png"), [24, 18, 14], [224, 186, 102], [176, 134, 62], [244, 235, 214]);
  // gold.png: 강조 액션 버튼 → 선명한 몽골 황금 버튼
  await make9Slice(path.join(uiDir, "gold.png"), [24, 16, 6], [255, 226, 122], [198, 134, 26], [242, 186, 52]);
  // blue.png: 보조 탭 버튼 → 짙은 몽골 슬레이트 블루 + 밝은 청옥/강철 테두리
  await make9Slice(path.join(uiDir, "blue.png"), [12, 18, 32], [98, 146, 214], [38, 62, 108], [32, 54, 96]);
  // green.png: 긍정/획득 버튼 → 텡그리 청옥 에메랄드 버튼
  await make9Slice(path.join(uiDir, "green.png"), [10, 26, 26], [104, 224, 208], [28, 122, 110], [34, 152, 136]);
  // gray.png: 비활성/잠금 버튼 → 다크 슬레이트 그레이
  await make9Slice(path.join(uiDir, "gray.png"), [16, 18, 24], [120, 128, 144], [64, 70, 84], [82, 88, 102]);
  // field.png: 전장 외곽 테두리(안쪽 투명) → 몽골 황금 + 옵시디언 테두리
  await make9Slice(path.join(uiDir, "field.png"), [13, 17, 28], [229, 184, 75], [156, 114, 38], [0, 0, 0, 0], true);

  // ── 검수용 컨택트 시트 저장 ──
  const previewItems = [
    menu.hunt, menu.growth, menu.adventure, menu.character, menu.companions, menu.shop, menu.settings, cur.event,
    cur.gold, cur.silver, cur.redGem, cur.enhanceStone, cur.expeditionSeal, cur.angelFeather, cur.key, equip.pauldrons,
    equip.sword, equip.spear, equip.bow, equip.staff, equip.helmet, equip.armor, equip.gloves, equip.boots,
    skills.multiSlash, skills.sunder, skills.arrowRain, skills.whirlwind, skills.lightning, skills.fire, skills.frost, skills.defend,
    skills.heal, skills.angelic, skills.rush, skills.eagleEye,
  ];
  const cols = 8;
  const rows = Math.ceil(previewItems.length / cols);
  const cell = 72;
  const comps = [];
  for (let i = 0; i < previewItems.length; i += 1) {
    const fitted = await fitSquare(previewItems[i], cell - 8, 0.06);
    comps.push({ input: fitted, left: (i % cols) * cell + 4, top: Math.floor(i / cols) * cell + 4 });
  }
  const verifyPath = path.join(ROOT, "tmp/mongol-ui-icons-verify.png");
  ensureDir(path.dirname(verifyPath));
  await sharp({
    create: { width: cols * cell, height: rows * cell, channels: 4, background: { r: 21, g: 29, b: 46, alpha: 1 } },
  })
    .composite(comps)
    .png()
    .toFile(verifyPath);

  console.log("Applied all uploaded Mongolian UI/currency/gear/skill icons & 9-slice frames -> baram-bullets!");
  console.log("Verify sheet:", verifyPath);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
