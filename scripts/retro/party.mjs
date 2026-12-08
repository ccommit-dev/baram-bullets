// 동료 — 얼굴 · 옷 · 무기를 처음부터 디자인(역할과 종족은 원래 동료 그대로). 칸 65 × 49, 줄 = 대기 6 · 걷기 6 · 공격 8 · 피격 4, 오른쪽을 본다
// 한 명 = 표 한 줄(SPECS): 털 · 귀 · 얼굴 무늬 · 옷 · 모자 · 무기 · 뒷손 · 등. 그리는 순서는 하나라 모두 같은 몸집 · 같은 발 자리에 선다
import { Dots, HK, INK, fine, hex, ramp } from "./dots.mjs";
export const PW = 65, PH = 49;   // 그림은 65 × 49 좌표로 그리고 두 배 촘촘한 점(130 × 98)에 찍는다 — 곡선 · 선은 그 해상도로 새로 계산한다
const W = hex("#fffdf6"), P = hex("#ff8f8a"), FEET = 42.6;
const S = { steel: ramp("#46546e", "#7e90aa", "#b8c8d8", "#f2f8fc"), gold: ramp("#95571a", "#df9628", "#ffcf4c", "#fff3b0"), wood: ramp("#4a2c1c", "#7c4c2a", "#ac7440", "#d8a468"), cream: ramp("#b99468", "#ebcfa2", "#fcefd2", "#fffaf0") };
/** 이름 붙인 색 계단 — 털 · 옷 · 장식이 함께 쓴다 */
const R = {
  // 털
  orange: ramp("#8c3f1a", "#cf6f28", "#f49a44", "#ffc67e"), golden: ramp("#8a5a1e", "#c88e32", "#efbc56", "#ffe094"), sand: ramp("#a2805a", "#d8b98c", "#f4dfb8", "#fff4dc"),
  brown: ramp("#7a4420", "#b4713a", "#dfa05c", "#f8cc92"), ginger: ramp("#a04410", "#e87820", "#ffa544", "#ffd08a"), slate: ramp("#343449", "#535470", "#7b7d9c", "#adb0c8"),
  snow: ramp("#9aa2bc", "#ccd4e4", "#edf2fa", "#ffffff"), amber: ramp("#a45218", "#e08830", "#ffb658", "#ffdc98"), cocoa: ramp("#4a2a1c", "#74442a", "#a06640", "#c88e5e"),
  bark: ramp("#3c2418", "#5e3a24", "#865634", "#b07c4c"), russet: ramp("#7c2414", "#b8401e", "#e8683a", "#ff9c6a"), ink: ramp("#16141e", "#2a2636", "#423c52", "#605a74"),
  husky: ramp("#4e5a70", "#7e8ca4", "#b8c4d6", "#eef2f8"), rose: ramp("#94425a", "#d0708a", "#f4a0b4", "#ffd4de"), lilac: ramp("#6e5a94", "#a08cc8", "#ccbcec", "#f2eaff"),
  sea: ramp("#1c5a6c", "#2e8ca0", "#5ec0cc", "#a8ecec"), moss: ramp("#3a5a24", "#5e8a34", "#8cba4c", "#c4e488"), lemon: ramp("#a07a14", "#e4b424", "#ffdc4c", "#fff4a4"),
  // 옷 · 장식
  teal: ramp("#12524e", "#1f8478", "#42b8a2", "#8ae6cc"), leaf: ramp("#2c6236", "#4a9c48", "#86cc5c", "#c8f090"), wine: ramp("#6c2028", "#b03a3a", "#e0665a", "#ff9e86"),
  rust: ramp("#6a3014", "#a4501e", "#d87a30", "#f8ac5c"), cobalt: ramp("#22337c", "#3b56bc", "#6488ec", "#a4c4ff"), honey: ramp("#a06414", "#e8a428", "#ffd85c", "#fff6bc"),
  iron: ramp("#3f4c66", "#6c7f9e", "#a4b8d0", "#e4eef8"), scarlet: ramp("#8c1c2c", "#d23c42", "#f87264", "#ffb09c"), pearl: ramp("#8f8398", "#cfc6d4", "#f2ecf2", "#ffffff"),
  cherry: ramp("#8c1428", "#d82c3c", "#ff5e58", "#ffa494"), grape: ramp("#2c1c54", "#4b3288", "#7652c0", "#ac88ec"), magenta: ramp("#7a1c6c", "#be3ca2", "#f074d0", "#ffbcec"),
  ivory: ramp("#a9966c", "#e2d4a8", "#fbf4da", "#ffffff"), sun: ramp("#95571a", "#df9628", "#ffcf4c", "#fff3b0"), mustard: ramp("#8a6410", "#dba41c", "#ffd43c", "#fff29a"),
  sky: ramp("#1c4c74", "#2f86b8", "#5cc4ec", "#b4f0ff"), navy: ramp("#141c40", "#24346c", "#3c5aa0", "#6c90d0"), forest: ramp("#1c3a24", "#2c5e34", "#4a8a44", "#7cba5c"),
  olive: ramp("#4a4a1c", "#76722c", "#a8a044", "#d4cc74"), ember: ramp("#5c1408", "#a4280c", "#e85a14", "#ffa040"), ice: ramp("#3c6c9c", "#6ca4d4", "#a8d8f4", "#eaf8ff"),
  violet: ramp("#3c1c6c", "#6434a8", "#9c64e0", "#d0a8ff"), coal: ramp("#141018", "#2a2030", "#463a4c", "#6a5c70"), lava: ramp("#4c1008", "#8c1c0c", "#d8480c", "#ffb030"),
  plum: ramp("#3c1434", "#6c2860", "#a4489c", "#d884d0"), aqua: ramp("#0c4c5c", "#16808c", "#38bcc0", "#94f0e8"), carrot: ramp("#8c3408", "#dc6414", "#ff9a34", "#ffd08c"),
  pinkcoat: ramp("#8a3456", "#c85c84", "#f090ae", "#ffcce0"), stone: ramp("#3c3c44", "#64646e", "#9494a0", "#c8c8d2"), bamboo: ramp("#2c5a1c", "#4c8a2c", "#80c044", "#c4ec88"),
};
const DARK = ramp("#100c14", "#1e1824", "#2c2434", "#3c3444"), BEAK = ramp("#8c4a08", "#e08a14", "#ffb834", "#ffe08a");
/**
 * 한 명의 표. fur · coat · trim 색 계단, ears(cat · tall · flop · round · mane · bunny · none), face(stripes · panda · mask · spots · beak · patch),
 * hat, weapon, off(뒷손: shield · dagger), back(cape · tail · bushy · puff), 그 밖에 robe · pauldron · straps · zip · boots(steel) · aura(빛 알갱이)
 */
const SPECS = {
  // 자주 쓰는 여덟 — 2026-12-03 에 새로 디자인한 그대로(그림이 한 점도 바뀌지 않게 순서 · 값을 지킨다)
  mia: { fur: R.orange, coat: R.teal, trim: R.leaf, ears: "cat", cape: "coat", catTail: true, off: "dagger", hat: "scout", weapon: "dagger", iris: "#2f9c50" },
  leon: { fur: R.golden, coat: R.wine, trim: R.rust, ears: "mane", hat: "hunter", weapon: "bow", flat: true, iris: "#8a4a14" },
  sera: { fur: R.sand, coat: R.cobalt, trim: R.honey, ears: "flop", face: "patch", robe: true, hat: "wizard", weapon: "orb", iris: "#2f64d8" },
  garen: { fur: R.brown, coat: R.iron, trim: R.scarlet, ears: "flop", oneEar: true, off: "shield", boots: "steel", pauldron: true, hat: "knight", weapon: "blade", iris: "#5a3418" },
  ari: { fur: R.ginger, coat: R.pearl, trim: R.cherry, ears: "round", face: "stripes", cape: "trim", straps: true, hat: "band", weapon: "blade", blade: [18, 3], iris: "#c27812" },
  nox: { fur: R.slate, coat: R.grape, trim: R.magenta, ears: "cat", face: "patch", cape: "coat", catTail: true, hat: "hood", weapon: "blade", bladeRamp: "trim", iris: "#d83cae" },
  luna: { fur: R.snow, coat: R.ivory, trim: R.sun, ears: "flop", cape: R.cobalt, off: "shield", boots: "steel", pauldron: true, hat: "crown", halo: true, weapon: "sun", iris: "#3c8ee0" },
  volt: { fur: R.amber, coat: R.mustard, trim: R.sky, ears: "tall", zip: true, hat: "goggles", weapon: "blaster", flat: true, iris: "#1f94b8" },
};
const like = (id, o) => ({ ...SPECS[id], ...o });
// 겉모습(스킨) — 같은 동료의 색만 바꾼다
Object.assign(SPECS, {
  "ari-blaze": like("ari", { coat: R.rust, trim: R.ember, bladeRamp: R.ember, iris: "#e05a14", aura: [R.ember[3], R.sun[3]] }),
  "season-1": like("ari", { coat: R.violet, trim: R.plum, bladeRamp: R.lilac, iris: "#8a4ae0", aura: [R.lilac[3], W] }),
  "season-2": like("ari", { coat: R.ivory, trim: R.sun, bladeRamp: R.sun, iris: "#d89a14", aura: [R.sun[3], W] }),
  "garen-magma": like("garen", { coat: R.coal, trim: R.lava, bladeRamp: R.lava, iris: "#e0481c", aura: [R.lava[3], R.ember[2]] }),
  "leon-frost": like("leon", { fur: R.snow, coat: R.ice, trim: R.sky, iris: "#2f86b8", aura: [R.ice[3], W] }),
  "luna-eclipse": like("luna", { fur: R.slate, coat: R.navy, trim: R.lilac, cape: R.plum, iris: "#9c64e0", aura: [R.lilac[3], W] }),
  "nox-abyss": like("nox", { coat: R.navy, trim: R.aqua, iris: "#38bcc0", aura: [R.aqua[3], R.sky[3]] }),
});
// 나머지 동료 — 일반 · 희귀
Object.assign(SPECS, {
  toto: { fur: R.orange, coat: R.leaf, trim: R.honey, ears: "cat", hat: "straw", weapon: "dagger", iris: "#3c8a3c" },
  kiki: { fur: R.ginger, coat: R.teal, trim: R.sky, ears: "cat", hat: "cap", hatRamp: R.cobalt, weapon: "sling", iris: "#2f64d8" },
  momo: { fur: R.snow, coat: R.leaf, trim: R.honey, ears: "round", earRamp: DARK, face: "panda", muzzle: R.snow, hat: "sprout", weapon: "leafstaff", iris: "#4a2c1c" },
  bobo: { fur: R.cocoa, coat: R.wine, trim: R.olive, ears: "round", hat: "beanie", hatRamp: R.scarlet, weapon: "axe", iris: "#4a2c1c" },
  dodo: { fur: R.orange, coat: R.cobalt, trim: R.sky, ears: "flop", robe: true, hat: "wizard", hatRamp: R.mustard, weapon: "orb", orb: R.sky, iris: "#2f64d8" },
  pipi: { fur: R.russet, coat: R.scarlet, trim: R.honey, ears: "cat", catTail: true, hat: "band", hatRamp: R.honey, weapon: "drum", flat: true, iris: "#8a2a1a" },
  gugu: { fur: R.slate, coat: R.olive, trim: R.rust, ears: "round", face: "mask", hat: "hardhat", weapon: "shovel", iris: "#4a2c1c" },
  nana: { fur: R.snow, coat: R.cobalt, trim: R.pearl, ears: "round", earRamp: DARK, hat: "sailor", weapon: "spear", tip: R.ice, iris: "#2f64d8" },
  rara: { fur: R.stone, coat: R.olive, trim: R.leaf, ears: "round", face: "mask", off: "shield", shield: R.wood ?? S.wood, hat: "helm", hatRamp: S.steel, weapon: "blade", blade: [11, 1.8], iris: "#4a2c1c" },
  sisi: { fur: R.russet, coat: R.cherry, trim: R.honey, ears: "cat", hat: "hood", hatRamp: R.scarlet, weapon: "wand", orb: R.ember, iris: "#e05a14" },
  lulu: { fur: R.sand, coat: R.forest, trim: R.leaf, ears: "cat", cape: R.forest, hat: "hood", hatRamp: R.leaf, weapon: "bow", flat: true, iris: "#3c8a3c" },
  haha: { fur: R.husky, coat: R.cobalt, trim: R.honey, ears: "flop", off: "shield", shield: R.cobalt, boots: "steel", hat: "viking", weapon: "blade", blade: [12, 2], iris: "#2f64d8" },
  reed: { fur: R.orange, coat: R.leaf, trim: R.olive, ears: "cat", hat: "straw", weapon: "bow", flat: true, iris: "#3c8a3c" },
  brook: { fur: R.sand, coat: R.sky, trim: R.pearl, ears: "flop", robe: true, hat: "wizard", hatRamp: R.sky, weapon: "orb", orb: R.ice, iris: "#2f86b8" },
  flint: { fur: R.ginger, coat: R.rust, trim: R.stone, ears: "cat", hat: "band", hatRamp: R.ember, weapon: "axe", head: R.stone, iris: "#a4501e" },
  moss: { fur: R.moss, coat: R.forest, trim: R.olive, ears: "none", off: "shield", shield: R.leaf, boots: "steel", pauldron: true, hat: "leafcap", weapon: "hammer", iris: "#3c5a24" },
  cinder: { fur: R.orange, coat: R.scarlet, trim: R.coal, ears: "cat", robe: true, hat: "band", hatRamp: R.coal, weapon: "wand", orb: R.ember, iris: "#e05a14" },
  pebble: { fur: R.snow, coat: R.cocoa ?? R.brown, trim: R.stone, ears: "flop", earRamp: DARK, face: "spots", hat: "beanie", hatRamp: R.cobalt, weapon: "spear", tip: R.stone, iris: "#4a2c1c" },
  willow: { fur: R.sand, coat: R.bamboo, trim: R.pinkcoat, ears: "flop", robe: true, hat: "wreath", weapon: "leafstaff", iris: "#3c8a3c" },
  gale: { fur: R.husky, coat: R.teal, trim: R.pearl, ears: "tall", hat: "goggles", weapon: "bow", flat: true, iris: "#1f94b8" },
  coral: { fur: R.rose, coat: R.aqua, trim: R.pinkcoat, ears: "tall", hat: "band", hatRamp: R.pinkcoat, weapon: "trident", tip: R.pinkcoat, iris: "#16808c" },
  ash: { fur: R.stone, coat: R.carrot, trim: R.coal, ears: "round", face: "mask", hat: "topper", weapon: "lute", flat: true, iris: "#8a2a1a" },
  birch: { fur: R.sand, coat: R.olive, trim: R.leaf, ears: "flop", off: "shield", shield: R.olive, hat: "antlers", weapon: "axe", iris: "#4a2c1c" },
  bunny: { fur: R.snow, coat: R.pinkcoat, trim: R.leaf, ears: "bunny", back: "puff", robe: true, weapon: "carrot", iris: "#d04060" },
  cat: { fur: R.ink, coat: R.carrot, trim: R.scarlet, ears: "cat", catTail: true, muzzle: R.snow, hat: "none", weapon: "paw", iris: "#e8b424" },
  bao: { fur: R.snow, coat: R.bamboo, trim: R.leaf, ears: "round", earRamp: DARK, face: "panda", muzzle: R.snow, off: "shield", shield: R.bamboo, hat: "none", weapon: "bamboo", iris: "#4a2c1c" },
  // 12-08 붉은 사제 · 흑기사(사용자 참고 캐릭터의 분위기만 — 색 · 옷 · 무기는 이 표로 새로)
  ruby: { fur: R.russet, coat: R.pearl, trim: R.sun, ears: "flop", earRamp: R.russet, robe: true, hat: "band", hatRamp: R.sun, weapon: "sun", iris: "#2f9c50" },
  onyx: { fur: R.coal, coat: R.coal, trim: R.wine, ears: "round", earRamp: DARK, off: "shield", shield: R.ink, boots: "steel", pauldron: true, cape: R.wine, hat: "helm", hatRamp: R.coal, weapon: "blade", bladeRamp: R.stone, iris: "#e0302c" },
  coco: { fur: R.amber, coat: R.cobalt, trim: R.honey, ears: "tall", muzzle: R.snow, off: "shield", shield: R.cobalt, back: "puff", hat: "none", weapon: "blade", blade: [11, 1.8], iris: "#5a3418" },
});
// 영웅 · 전설 · 신화 · 초월 · 예전 동료
Object.assign(SPECS, {
  storm: { fur: R.husky, coat: R.sky, trim: R.pearl, ears: "tall", hat: "cap", hatRamp: R.pearl, weapon: "spear", tip: R.ice, bolt: true, iris: "#1f94b8" },
  frost: { fur: R.snow, coat: R.ice, trim: R.cobalt, ears: "tall", cape: R.ice, hat: "band", hatRamp: R.cobalt, weapon: "blade", bladeRamp: R.ice, iris: "#2f86b8" },
  blaze: { fur: R.orange, coat: R.scarlet, trim: R.coal, ears: "cat", pauldron: true, hat: "helm", hatRamp: R.coal, weapon: "greataxe", head: R.ember, iris: "#e05a14" },
  sage: { fur: R.snow, coat: R.forest, trim: R.honey, ears: "round", earRamp: DARK, face: "panda", muzzle: R.snow, robe: true, hat: "wizard", hatRamp: R.forest, weapon: "leafstaff", iris: "#3c8a3c" },
  hawk: { fur: R.ginger, coat: R.teal, trim: R.honey, ears: "cat", cape: R.teal, hat: "hunter", hatRamp: R.teal, weapon: "bow", flat: true, iris: "#c27812" },
  tide: { fur: R.brown, coat: R.navy, trim: R.honey, ears: "flop", robe: true, hat: "tricorn", weapon: "orb", orb: R.sky, iris: "#2f64d8" },
  anvil: { fur: R.cocoa, coat: R.rust, trim: R.stone, ears: "round", off: "shield", shield: R.stone, boots: "steel", hat: "cap", hatRamp: R.rust, weapon: "hammer", iris: "#4a2c1c" },
  duck: { fur: R.lemon, coat: R.cobalt, trim: R.honey, ears: "none", face: "beak", off: "shield", shield: R.cobalt, boots: "steel", hat: "knight", weapon: "blade", blade: [12, 2], iris: "#24346c" },
  squirrel: { fur: R.orange, coat: R.olive, trim: R.leaf, ears: "cat", back: "bushy", hat: "none", weapon: "acorn", iris: "#4a2c1c" },
  kong: { fur: R.amber, coat: R.teal, trim: R.pearl, ears: "tall", muzzle: R.snow, hat: "band", hatRamp: R.pearl, weapon: "blade", bladeRamp: R.ice, iris: "#5a3418" },
  dot: { fur: R.snow, coat: R.sky, trim: R.navy, ears: "flop", earRamp: DARK, face: "spots", robe: true, hat: "wizard", hatRamp: R.navy, weapon: "orb", orb: R.aqua, iris: "#24346c" },
  rex: { fur: R.golden, coat: R.cherry, trim: R.sun, ears: "mane", maneRamp: R.russet, cape: R.cherry, hat: "crown", weapon: "greatsword", iris: "#8a4a14" },
  aurora: { fur: R.snow, coat: R.lilac, trim: R.aqua, ears: "round", robe: true, cape: R.aqua, hat: "crown", halo: true, weapon: "orb", orb: R.aqua, iris: "#16808c", aura: [R.aqua[3], R.lilac[3]] },
  titan: { fur: R.bark, coat: R.stone, trim: R.olive, ears: "round", pauldron: true, boots: "steel", hat: "viking", weapon: "greataxe", head: R.stone, iris: "#4a2c1c", aura: [R.olive[3], R.sun[3]] },
  solar: { fur: R.golden, coat: R.sun, trim: R.cherry, ears: "mane", maneRamp: R.ember, cape: R.cherry, pauldron: true, hat: "none", weapon: "greatsword", bladeRamp: R.sun, iris: "#c27812", aura: [R.sun[3], W] },
  tempest: { fur: R.husky, coat: R.teal, trim: R.sun, ears: "tall", cape: R.navy, hat: "crown", weapon: "bow", bowRamp: R.sun, flat: true, bolt: true, iris: "#1f94b8", aura: [R.sky[3], W] },
  abyss: { fur: R.ink, coat: R.violet, trim: R.aqua, ears: "tall", robe: true, cape: R.violet, hat: "hood", hatRamp: R.grape, weapon: "orb", orb: R.violet, iris: "#38bcc0", aura: [R.violet[3], R.aqua[3]] },
  phoenix: { fur: R.ginger, coat: R.scarlet, trim: R.sun, ears: "cat", cape: R.ember, pauldron: true, hat: "crest", weapon: "spear", tip: R.ember, iris: "#e05a14", aura: [R.ember[3], R.sun[3]] },
  autumn: { fur: R.russet, coat: R.rust, trim: R.honey, ears: "cat", cape: R.cherry, hat: "hood", hatRamp: R.cherry, weapon: "bow", flat: true, iris: "#c27812", aura: [R.carrot[3], R.sun[3]] },
  rocky: { fur: R.stone, coat: R.scarlet, trim: R.honey, ears: "round", face: "mask", catTail: true, hat: "goggles", weapon: "crossbow", flat: true, iris: "#e05a14", aura: [R.ember[3], R.sun[3]] },
  celes: { fur: R.lilac, coat: R.pearl, trim: R.sky, ears: "flop", robe: true, cape: R.sky, hat: "crown", halo: true, weapon: "wand", orb: R.sky, iris: "#6434a8", aura: [R.sky[3], W] },
  gaia: { fur: R.snow, coat: R.forest, trim: R.honey, ears: "round", earRamp: DARK, face: "panda", muzzle: R.snow, robe: true, cape: R.leaf, hat: "antlers", wreath: true, weapon: "leafstaff", iris: "#3c8a3c", aura: [R.leaf[3], R.sun[3]] },
  inferno: { fur: R.ink, coat: R.coal, trim: R.lava, ears: "cat", cape: R.lava, pauldron: true, boots: "steel", hat: "horns", weapon: "greataxe", head: R.lava, iris: "#ff6a14", aura: [R.lava[3], R.ember[2]] },
  leviathan: { fur: R.sea, coat: R.navy, trim: R.sun, ears: "tall", cape: R.aqua, pauldron: true, hat: "crown", weapon: "trident", tip: R.sun, iris: "#38bcc0", aura: [R.aqua[3], W] },
  pyro: { fur: R.orange, coat: R.scarlet, trim: R.honey, ears: "cat", off: "dagger", offRamp: R.ember, hat: "cap", hatRamp: R.scarlet, weapon: "blade", bladeRamp: R.ember, iris: "#e05a14" },
  marina: { fur: R.snow, coat: R.cobalt, trim: R.pearl, ears: "flop", earRamp: DARK, robe: true, hat: "sailor", weapon: "orb", orb: R.ice, iris: "#2f64d8" },
  bronn: { fur: R.bark, coat: R.rust, trim: R.lava, ears: "round", pauldron: true, boots: "steel", hat: "helm", hatRamp: R.honey, weapon: "greatsword", bladeRamp: R.lava, iris: "#e05a14" },
  orion: { fur: R.orange, coat: R.pinkcoat, trim: R.sun, ears: "cat", cape: R.cobalt, hat: "wizard", hatRamp: R.cobalt, weapon: "spear", tip: R.sun, iris: "#2f64d8" },
  ember: { fur: R.ginger, coat: R.carrot, trim: R.cherry, ears: "cat", cape: R.cherry, hat: "crest", weapon: "wand", orb: R.ember, iris: "#e05a14", aura: [R.ember[3], R.sun[3]] },
});
Object.assign(SPECS, {
  "bronn-iron": like("bronn", { coat: R.iron, trim: R.stone, hatRamp: S.steel, bladeRamp: S.steel, iris: "#5a3418" }),
  "ember-ruby": like("ember", { coat: R.cherry, trim: R.magenta, cape: R.magenta, orb: R.magenta, iris: "#d82c3c", aura: [R.magenta[3], W] }),
  "orion-nova": like("orion", { coat: R.ivory, trim: R.sky, cape: R.sky, hatRamp: R.pearl, tip: R.sky, aura: [R.sky[3], W] }),
});
const ramps = (s, k, d) => (typeof s[k] === "string" ? s[s[k]] : s[k]) ?? d;
/** 동작 값 — bob 위아래, lean 앞으로, arm 무기 든 팔 각도(라디안, 0 = 앞), step 다리, cape 자락 */
function pose(row, i) {
  if (row === 0) { const t = (i / 6) * 6.283; return { bob: Math.sin(t) * 0.8, lean: 0, arm: 0.25 + Math.sin(t) * 0.06, step: 0, cape: Math.sin(t) * 0.8, blink: i === 4 }; }
  if (row === 1) { const t = (i / 6) * 6.283; return { bob: -Math.abs(Math.sin(t)) * 1.6, lean: 1, arm: 0.35 + Math.sin(t) * 0.25, step: Math.sin(t) * 4, cape: 2 + Math.cos(t) }; }
  if (row === 2) { const a = [-0.5, -1.4, -2, -1.2, 0.2, 0.75, 0.6, 0.35][i]; return { bob: i === 2 ? -1 : 0, lean: [-0.5, -1.5, -2, 1, 4, 4, 2.5, 1][i], arm: a, step: [0, -1, -2, 2, 4, 4, 3, 1][i], cape: [0, 1, 2, 3, 4, 3, 2, 1][i], yell: i > 2 && i < 6, swing: i === 3 || i === 4 }; }
  return { bob: 0, lean: [-3, -4, -2, -1][i], arm: [1, 1.1, 0.7, 0.4][i], step: -2, cape: -1, hurt: i < 3 };
}
/** 외곽선을 두르지 않는 빛(베는 궤적 · 고리 · 불꽃)은 모아 두었다 마지막에 */
function weapon(d, kind, x, y, a, c, ps) {
  const glow = (u, v, col) => d.fx.push([u, v, col]);
  const at = (r, o = 0) => [x + Math.cos(a) * r - Math.sin(a) * o, y + Math.sin(a) * r + Math.cos(a) * o], L = (r0, r1, col, t = 1, o = 0) => d.line(...at(r0, o), ...at(r1, o), col, t), poly = (p, rmp, o) => d.poly(p.map(([r, s]) => at(r, s)), rmp, o);
  const arc = (n, b) => { if (ps.swing) for (let k = 0; k < 15; k += 0.4) { const q = a - 1.3 + k * 0.09; for (let z = 0; z < 1 + k / 5; z += 0.5) glow(x + Math.cos(q) * (n + 1 - z), y + Math.sin(q) * (n + 1 - z), z < 1 ? W : b[3]); } };
  const sparks = (pts, col) => { if (ps.swing) for (const [u, v] of pts) { const [p, q] = at(u, v); glow(p, q, W); glow(p + 1, q, col); glow(p, q + 1, col); } };
  if (kind === "dagger") { const b = ramps(c, "offRamp", S.steel); poly([[2, -1.6], [9, -1.8], [13, 0], [9, 1.8], [2, 1.6]], b, { tone: 2 }); L(3, 11, W); L(-1, 2, c.trim[2], 3); }
  if (kind === "blade" || kind === "greatsword") { const [n, w] = kind === "greatsword" ? [21, 3.4] : c.blade ?? [15, 2.1], b = ramps(c, "bladeRamp", S.steel); poly([[3, -w], [n - 3, -w], [n + 1, 0], [n - 3, w], [3, w]], b, { tone: 2 }); L(4, n - 1, b[3]); if (kind === "greatsword") { L(2, 3, S.gold[2], 2, -4.5); L(2, 3, S.gold[2], 2, 4.5); L(2.5, 2.5, S.gold[1], 1, 0); } else { L(2, 3, S.gold[2], 2, -3); L(2, 3, S.gold[2], 2, 3); } L(-2, 2, S.wood[1], 2); arc(n, b); }
  if (kind === "orb") { const o = c.orb ?? R.sky; L(-7, 12, S.wood[1], 2); d.ell(...at(14), 3.6, 3.6, o); d.ell(...at(11), 2.2, 1.6, S.gold); sparks([[18, -4], [20, 1], [17, 5]], o[3]); }
  if (kind === "sun") { L(-4, 9, S.gold[1], 2); d.ell(...at(12), 3.8, 3.8, S.gold); for (const [u, v] of [[16, 0], [12, -4.4], [12, 4.4]]) d.ell(...at(u, v), 1.3, 1.3, S.gold, { edge: false }); }
  if (kind === "bow") { const bw = c.bowRamp ?? S.wood, b = ps.arm < -1 ? -2.4 : 0; for (let k = -9; k <= 9; k += 0.5) { const q = k / 9; const [p, r] = [x + 4 + Math.cos(q * 1.35) * 4.5, y + k]; d.rect(Math.round(p), Math.round(r), 2, 1, bw[Math.abs(k) > 7 ? 3 : 2]); } d.line(x + 5, y - 9, x + 4 + b, y, W); d.line(x + 4 + b, y, x + 5, y + 9, W); if (!ps.swing) { d.line(x + 2 + b, y, x + 13, y, S.cream[1]); d.px(x + 13, y, S.steel[3]); } else if (c.bolt) for (let u = 6; u < 20; u += 1) glow(x + u, y + ((u >> 1) % 2 ? -1 : 1), u % 3 ? R.sky[3] : W); }
  if (kind === "blaster") { d.rect(Math.round(x - 1), Math.round(y - 2), 12, 4, c.trim[1]); d.rect(Math.round(x - 1), Math.round(y - 2), 12, 1, c.trim[3]); d.rect(Math.round(x + 10), Math.round(y - 3), 2, 6, S.gold[2]); d.line(x + 2, y + 2, x + 1, y + 5, S.wood[1], 2); if (ps.swing) for (const [u, v] of [[13, 0], [14, -1], [15, 1], [16, -1], [17, 1], [18, 0]]) { glow(x + u, y + v, S.gold[3]); glow(x + u, y + v + 1, S.gold[2]); } }
  // 새로 더한 무기
  if (kind === "axe" || kind === "greataxe") { const h = ramps(c, "head", S.steel), big = kind === "greataxe"; L(-4, big ? 16 : 13, S.wood[1], 2); if (big) { poly([[9, -1], [16, -1], [18.5, -5], [17.5, -11], [13, -10], [11, -6]], h, { tone: 2 }); poly([[10, 1], [15, 1], [16.5, 4.5], [15, 8], [12, 6]], h, { tone: 1 }); L(18, 17, h[3], 1.4, -5); d.line(...at(18, -5), ...at(17.3, -10), h[3], 1.4); } else { poly([[8, -1], [13, -1], [15, -4], [14, -9.5], [10.5, -8.5], [9, -5]], h, { tone: 2 }); d.line(...at(14.6, -4), ...at(13.8, -9), h[3], 1.4); } L(big ? 16 : 13, big ? 17 : 14, S.gold[2], 2, 0); arc(big ? 18 : 14, h); }
  if (kind === "spear" || kind === "trident") { const t = ramps(c, "tip", S.steel); L(-8, 16, S.wood[2], 2); if (kind === "spear") { poly([[15, -2.2], [22, 0], [15, 2.2]], t, { tone: 2 }); L(16, 20, t[3]); d.ell(...at(14), 1.6, 1.6, c.trim); } else { d.line(...at(15, -3.5), ...at(15, 3.5), t[1], 2); for (const o of [-3.5, 0, 3.5]) { L(15, o ? 20 : 22, t[2], 1.6, o); d.px(...at(o ? 20.5 : 22.5, o), t[3]); } } if (c.bolt && ps.swing) for (let u = 18; u < 28; u += 1) glow(...at(u, (u % 3) - 1), u % 2 ? R.sky[3] : W); else arc(21, t); }
  if (kind === "hammer") { L(-2, 10, S.wood[1], 2); poly([[9, -4.5], [14, -4.5], [14, 4.5], [9, 4.5]], S.steel, { tone: 2 }); L(9.5, 13.5, S.steel[3], 1, -4); L(11.5, 11.5, c.trim[2], 1, 0); arc(13, S.steel); }
  if (kind === "shovel") { L(-6, 11, S.wood[2], 2); poly([[10, -3], [15, -3], [18, 0], [15, 3], [10, 3]], S.steel, { tone: 2 }); L(11, 15, S.steel[3], 1, -2); L(-6, -4, S.wood[0], 3, 0); arc(17, S.steel); }
  if (kind === "sling") { L(-1, 5, S.wood[2], 2); L(5, 9, S.wood[2], 1.6, -2.4); L(5, 9, S.wood[2], 1.6, 2.4); d.line(...at(9, -2.4), ...at(ps.swing ? 9 : 6, 0), W); d.line(...at(ps.swing ? 9 : 6, 0), ...at(9, 2.4), W); if (ps.swing) { const [p, q] = at(16); d.ell(p, q, 1.6, 1.6, R.stone); glow(p - 3, q, W); glow(p - 5, q, W); } }
  if (kind === "crossbow") { L(-3, 11, S.wood[1], 2.4); d.line(...at(8, -6), ...at(10, 0), S.steel[1], 2); d.line(...at(10, 0), ...at(8, 6), S.steel[1], 2); d.line(...at(7, -6), ...at(5, 0), W); d.line(...at(5, 0), ...at(7, 6), W); if (!ps.swing) { L(4, 14, S.cream[1]); d.px(...at(14.5), R.ember[3]); } else for (let u = 12; u < 24; u += 1) glow(...at(u, u % 2 ? -0.5 : 0.5), u % 3 ? R.ember[3] : S.gold[3]); }
  if (kind === "drum") { d.ell(x + 1, y + 4, 6.2, 5.4, R.scarlet); d.ell(x + 1, y + 4, 3.6, 3.2, R.pearl, { edge: false, flat: true }); d.rect(Math.round(x - 5), Math.round(y + 1), 13, 1, S.gold[2]); d.rect(Math.round(x - 5), Math.round(y + 7), 13, 1, S.gold[2]); d.line(x - 1, y - 1, x + 6, ps.swing ? y - 1 : y - 7, S.wood[2], 1.5); d.ell(x + 6.5, ps.swing ? y - 1 : y - 7.5, 1.3, 1.3, S.cream); if (ps.swing) for (const [u, v] of [[10, 0], [11, 4], [9, -4]]) { glow(x + u, y + v, W); glow(x + u + 2, y + v, S.gold[3]); } }
  if (kind === "lute") { d.ell(x + 3, y + 2, 4.4, 3.6, S.wood); d.ell(x + 3, y + 2, 1.2, 1.2, DARK, { edge: false }); d.line(x + 6, y, x + 14, y - 5, S.wood[0], 1.6); d.rect(Math.round(x + 13), Math.round(y - 7), 2, 2, S.gold[2]); if (ps.swing) for (const [u, v] of [[10, -10], [14, -8], [6, -11]]) { glow(x + u, y + v, R.ember[3]); glow(x + u + 1, y + v + 1, S.gold[3]); } }
  if (kind === "carrot") { poly([[1, -2.6], [12, 0], [1, 2.6]], R.carrot, { tone: 2 }); for (const k of [4, 7]) L(k, k, R.carrot[0], 1, 1); L(-4, 0, R.leaf[2], 1.4, -1.5); L(-4, 0, R.leaf[1], 1.4, 1.5); L(-3, 0, R.leaf[3], 1, 0); sparks([[15, -3], [16, 2]], R.pinkcoat[3]); }
  if (kind === "acorn") { const [p, q] = ps.swing ? at(10) : at(3); d.ell(p, q + 0.6, 2.8, 3, S.wood); d.ell(p, q - 1.8, 3.2, 1.6, R.cocoa); d.px(p, q - 3.6, R.cocoa[0]); if (ps.swing) for (let u = 2; u < 8; u += 1) glow(...at(u, 0), u % 2 ? W : S.gold[3]); }
  if (kind === "paw") { d.ell(x + 2, y, 3.2, 3, R.scarlet); d.rect(Math.round(x - 1), Math.round(y - 2), 2, 5, S.cream[2]); if (ps.swing) for (const [u, v] of [[7, -3], [8, 0], [7, 3], [9, -1]]) glow(x + u, y + v, W); }
  if (kind === "bamboo") { L(-6, 13, R.bamboo[2], 2.2); for (const k of [-2, 4, 10]) L(k, k, R.bamboo[0], 2.2); d.ell(...at(13, -2), 2.6, 1.2, R.leaf, { edge: false }); arc(13, R.bamboo); }
  if (kind === "leafstaff") { L(-7, 12, S.wood[1], 2); d.ell(...at(13, -1.6), 2.4, 3.4, R.leaf); d.ell(...at(13, 2), 2.2, 3, R.bamboo); d.ell(...at(14.5, 0), 1.3, 1.3, R.pinkcoat, { edge: false }); sparks([[18, -3], [19, 2], [16, 5]], R.leaf[3]); }
  if (kind === "wand") { const o = c.orb ?? S.gold; L(-2, 9, S.wood[2], 1.5); d.ell(...at(11), 2.6, 2.6, o); const [p, q] = at(11); for (const [u, v] of [[0, -4], [0, 4], [-4, 0], [4, 0]]) d.px(p + u, q + v, o[3]); sparks([[15, -3], [17, 1], [14, 4]], o[3]); }
}
/** 모자 · 머리 장식 */
function hat(d, c, kind, hx, hy, EX, EY, p) {
  const h = (k, dft) => c.hatRamp ?? dft;
  if (kind === "scout") { d.poly([[hx - 8, hy - 4], [hx + 7, hy - 5], [hx + 7, hy - 7], [hx - 7, hy - 7]], c.coat, { tone: 2 }); d.poly([[hx + 2, hy - 6], [hx + 9, hy - 11], [hx + 8, hy - 5]], c.trim); d.poly([[hx + 1, hy - 6], [hx - 1, hy - 12], [hx + 4, hy - 8]], c.trim); }
  if (kind === "hunter") { const r = h(0, c.coat); d.ell(hx - 1, hy - 7, 9, 2.4, r); d.ell(hx - 1, hy - 9, 5.5, 3.2, r); d.poly([[hx - 5, hy - 9], [hx - 13, hy - 15], [hx - 8, hy - 7]], S.cream); }
  if (kind === "wizard") { const r = h(0, c.coat); d.poly([[hx - 8, hy - 6], [hx - 6 - p.cape, hy - 20], [hx + 8, hy - 6]], r); d.ell(hx, hy - 6, 11, 2.6, r); d.rect(EX - 6, EY - 9, 13, 2, c.trim[2]); d.px(EX - 2, EY - 12, c.trim[3]); d.px(EX - 3, EY - 11, c.trim[3]); d.px(EX - 1, EY - 11, c.trim[3]); d.px(EX - 2, EY - 10, c.trim[3]); }
  if (kind === "knight") { d.poly([[hx - 9, hy - 2], [hx - 8, hy - 7], [hx - 2, hy - 10], [hx + 5, hy - 9], [hx + 9, hy - 4]], S.steel); d.rect(EX - 8, EY - 5, 17, 2, S.steel[3]); d.poly([[hx + 1, hy - 9], [hx - 4, hy - 15], [hx - 12 - p.cape, hy - 11], [hx - 5, hy - 8]], c.trim); }
  if (kind === "band") { const r = h(0, c.trim); d.rect(EX - 8, EY - 6, 17, 2, r[1]); d.rect(EX - 8, EY - 6, 17, 1, r[2]); d.line(hx - 8, hy - 5, hx - 14 - p.cape * 0.5, hy - 3, r[2], 2); d.line(hx - 8, hy - 5, hx - 13 - p.cape * 0.5, hy, r[1], 2); }
  if (kind === "hood") { const r = h(0, c.coat); d.poly([[hx - 10, hy + 4], [hx - 10, hy - 5], [hx - 3, hy - 10], [hx + 6, hy - 9], [hx + 3, hy - 6], [hx - 4, hy - 5], [hx - 6, hy + 5]], r); d.poly([[hx + 4, hy - 8], [hx + 8, hy - 9], [hx + 7, hy - 5]], c.trim, { edge: false }); }
  if (kind === "crown") { d.rect(EX - 6, EY - 8, 13, 2, S.gold[2]); for (const u of [-5, 0, 5]) { d.rect(EX + u, EY - 11 + (u ? 1 : -1), 2, 4, S.gold[3]); } d.px(EX + 1, EY - 8, R.cobalt[2]); if (c.halo) for (let a = 0; a < 6.28; a += 0.08) d.fx.push([hx + Math.cos(a) * 7, hy - 14 + Math.sin(a) * 1.8, S.gold[3]]); }
  if (kind === "goggles") { d.rect(EX - 9, EY - 7, 18, 2, S.wood[1]); for (const u of [-2, 5]) { d.ell(hx + u, hy - 6.5, 3.2, 2.6, S.gold); d.ell(hx + u, hy - 6.5, 1.8, 1.4, c.trim, { edge: false }); } }
  // 새로 더한 모자
  if (kind === "straw") { const r = R.honey; d.ell(hx, hy - 7, 12, 2.4, r); d.ell(hx - 0.5, hy - 9.5, 5.6, 3.2, r); d.rect(EX - 5, EY - 9, 11, 1, c.trim[1]); }
  if (kind === "cap") { const r = h(0, c.coat); d.ell(hx - 0.5, hy - 7, 8.4, 4.4, r); d.poly([[hx + 4, hy - 6], [hx + 13, hy - 5], [hx + 12, hy - 3.5], [hx + 4, hy - 4]], r, { tone: 1 }); d.rect(EX - 7, EY - 5, 13, 1, r[0]); d.px(EX - 1, EY - 11, r[3]); }
  if (kind === "beanie") { const r = h(0, c.coat); d.ell(hx - 0.5, hy - 7, 8.6, 4.8, r); d.rect(EX - 8, EY - 5, 16, 2, r[3]); d.ell(hx - 2, hy - 13, 2.4, 2.4, R.pearl); }
  if (kind === "hardhat") { d.ell(hx - 0.5, hy - 7.5, 8.4, 4.6, R.lemon); d.rect(EX - 10, EY - 5, 21, 2, R.lemon[1]); d.rect(EX - 1, EY - 12, 2, 6, R.lemon[3]); }
  if (kind === "sailor") { d.ell(hx - 0.5, hy - 7.5, 8, 3.2, R.pearl); d.rect(EX - 8, EY - 6, 16, 2, R.cobalt[1]); d.rect(EX - 8, EY - 6, 16, 1, R.cobalt[2]); d.line(hx - 8, hy - 5, hx - 12 - p.cape * 0.5, hy - 1, R.cobalt[1], 1.5); }
  if (kind === "tricorn") { d.poly([[hx - 12, hy - 5], [hx - 4, hy - 14], [hx + 4, hy - 13], [hx + 11, hy - 5], [hx, hy - 7]], R.navy); d.line(hx - 11, hy - 5, hx, hy - 7, S.gold[2]); d.line(hx, hy - 7, hx + 10, hy - 5, S.gold[2]); d.ell(hx - 1, hy - 10, 1.4, 1.4, W, { edge: false }); }
  if (kind === "helm") { const r = h(0, S.steel); d.poly([[hx - 9, hy - 2], [hx - 8, hy - 8], [hx - 1, hy - 11], [hx + 6, hy - 9], [hx + 9, hy - 4]], r); d.rect(EX - 8, EY - 5, 17, 2, r[3]); d.rect(EX - 3, EY - 11, 2, 6, r[0]); }
  if (kind === "viking") { d.ell(hx - 0.5, hy - 7, 8.6, 4.4, S.steel); d.rect(EX - 8, EY - 5, 17, 2, S.gold[2]); for (const s of [-1, 1]) d.poly([[hx + s * 6, hy - 8], [hx + s * 12, hy - 12], [hx + s * 13, hy - 17], [hx + s * 9, hy - 11], [hx + s * 5, hy - 10]], S.cream); }
  if (kind === "horns") { for (const s of [-1, 1]) d.poly([[hx + s * 3, hy - 7], [hx + s * 8, hy - 13], [hx + s * 6, hy - 18], [hx + s * 10, hy - 12], [hx + s * 7, hy - 6]], DARK.map((v, k) => (k === 3 ? R.lava[2] : v))); d.rect(EX - 7, EY - 6, 15, 1, R.lava[2]); }
  if (kind === "topper") { d.ell(hx - 0.5, hy - 7, 10, 2, DARK); d.rect(EX - 6, EY - 17, 11, 10, DARK[2]); d.rect(EX - 6, EY - 17, 11, 1, DARK[3]); d.rect(EX - 6, EY - 10, 11, 2, c.coat[1]); }
  if (kind === "sprout") { d.line(hx - 1, hy - 8, hx - 1, hy - 13, R.leaf[1], 1.4); d.ell(hx - 4, hy - 14, 3, 1.6, R.leaf); d.ell(hx + 2, hy - 15, 3, 1.6, R.bamboo); }
  if (kind === "leafcap") { d.ell(hx - 0.5, hy - 7, 8.6, 4.4, R.leaf); for (const u of [-6, -2, 2, 6]) d.ell(hx + u, hy - 9 - (u === -2 || u === 2 ? 2 : 0), 2, 1.4, R.bamboo, { edge: false }); }
  if (kind === "antlers") { for (const s of [-1, 1]) { d.line(hx + s * 4, hy - 7, hx + s * 8, hy - 16, S.wood[2], 1.6); d.line(hx + s * 6, hy - 12, hx + s * 11, hy - 13, S.wood[2], 1.4); d.line(hx + s * 7, hy - 15, hx + s * 5, hy - 19, S.wood[3], 1.2); } }
  if (kind === "crest") { d.poly([[hx - 2, hy - 8], [hx - 6, hy - 18], [hx + 1, hy - 12], [hx + 2, hy - 20], [hx + 5, hy - 11], [hx + 9, hy - 15], [hx + 6, hy - 7]], c.trim); d.poly([[hx, hy - 9], [hx + 2, hy - 15], [hx + 4, hy - 9]], [W, W], { edge: false }); d.rect(EX - 7, EY - 6, 15, 2, c.coat[1]); }
  if (c.wreath || kind === "wreath") { for (let k = 0; k < 9; k += 1) { const a = Math.PI + (k / 8) * Math.PI; d.ell(hx + Math.cos(a) * 8.5, hy - 5 + Math.sin(a) * 5, 1.8, 1.4, R.leaf); } for (const [u, v, col] of [[-6, -9, R.pinkcoat], [0, -10, R.lemon], [6, -9, R.pinkcoat]]) d.ell(hx + u, hy + v, 1.5, 1.5, col, { edge: false }); }
}
export function figureCell(id, row, i) {
  const d = fine(PW, PH); const c = SPECS[id], p = pose(row, i), x = 31, y = FEET, bx = x + p.lean * 0.5, by = y - 9 + p.bob * 0.5, hx = x + p.lean + 0.5, hy = y - 21 + p.bob;
  const cape = ramps(c, "cape", null);
  // 등 — 망토 · 꼬리
  if (c.back === "bushy") { for (const [u, v, r] of [[-7, 4, 3.4], [-10, 0, 4], [-11, -5, 4.2], [-9, -10, 3.6]]) d.ell(bx + u - p.cape * 0.3, by + v, r, r * 1.05, c.fur); d.ell(bx - 10, by - 7, 2, 2.6, c.fur.map((q) => q.map((v) => Math.min(255, v + 30))), { edge: false }); }
  else if (cape) d.poly([[bx - 3, by - 6], [bx - 9 - p.cape, by + 7], [bx - 1, by + 6]], cape, { tone: 1 });
  else if (c.back === "puff") d.ell(bx - 6, by + 3, 2.6, 2.4, R.snow);
  else d.line(bx - 4, by + 4, bx - 9 - p.cape * 0.5, by - 1 + p.cape * 0.4, c.fur[2], 3);
  if (c.catTail) { d.line(bx - 5, by + 4, bx - 10, by, c.fur[2], 2); d.line(bx - 10, by, bx - 11, by - 4 - p.cape * 0.4, c.fur[2], 2); }
  // 뒷손 — 방패 · 둘째 단검
  if (c.off === "shield") { const sx = bx - 5, sy = by + 1, r = c.shield ?? c.coat; d.poly([[sx - 5, sy - 6], [sx + 5, sy - 6], [sx + 5, sy + 2], [sx, sy + 7], [sx - 5, sy + 2]], r); d.ell(sx, sy, 2, 1.7, c.trim); for (const u of [-2, 0, 2]) d.px(sx + u, sy - 3, c.trim[2]); }
  if (c.off === "dagger") weapon(d, "dagger", bx - 5, by + 1, Math.PI - p.arm * 0.6, c, p);
  // 다리 · 신발
  for (const [s, k] of [[-2.8, -1], [2.8, 1]]) { const fx = x + s + p.step * k * 0.6, fy = y - 1.3 - Math.max(0, p.step * k) * 0.35; d.line(bx + s, by + 4, fx, fy, c.coat[0], 3); d.ell(fx + 0.6, fy, 3, 2, c.boots === "steel" ? S.steel : S.wood); }
  // 몸 · 옷
  d.ell(bx, by, 6, 6.2, c.coat); if (c.robe) d.poly([[bx - 6, by], [bx + 6, by], [bx + 7.5, by + 7], [bx - 7.5, by + 7]], c.coat);
  d.rect(Math.round(bx - 5), Math.round(by + 2), 11, 2, c.trim[1]); d.rect(Math.round(bx), Math.round(by + 2), 2, 2, S.gold[3]);
  if (c.pauldron) { d.ell(bx - 5, by - 3, 2.8, 2.4, S.steel); d.line(bx, by - 4, bx, by + 1, c.trim[2]); } if (c.straps) { d.line(bx - 3, by - 5, bx + 2, by + 2, c.trim[1]); d.line(bx + 4, by - 5, bx - 1, by + 1, c.trim[1]); } if (c.zip) { d.rect(Math.round(bx), Math.round(by - 5), 1, 7, c.trim[0]); d.px(bx + 3, by - 2, c.trim[3]); }
  if (c.face === "spots") for (const [u, v] of [[-3, -2], [2, 1], [-1, 4]]) d.ell(bx + u, by + v, 0.9, 0.9, DARK, { edge: false, flat: true });
  d.ell(bx + 0.5, by - 5.5, 5, 2.2, c.trim);   // 목도리 · 깃
  // 귀(뒤) · 갈기
  const er = c.earRamp ?? c.fur, ear = (u, v) => { d.poly(u, er); d.poly(v, [P, P], { edge: false }); };
  if (c.ears === "mane") { for (let k = 0; k < 11; k += 1) { const a = (k / 11) * 6.283; d.ell(hx - 1.5 + Math.cos(a) * 8.6, hy + Math.sin(a) * 7.6, 3.5, 3.3, c.maneRamp ?? c.trim); } }
  if (c.ears === "cat" || c.ears === "tall") { const h = c.ears === "tall" ? 6 : 3; ear([[hx - 8, hy - 3], [hx - 7, hy - 9 - h], [hx - 1, hy - 7]], [[hx - 6, hy - 5], [hx - 6, hy - 7 - h], [hx - 3, hy - 6]]); ear([[hx + 2, hy - 7], [hx + 7, hy - 9 - h], [hx + 8, hy - 3]], [[hx + 4, hy - 6], [hx + 6, hy - 7 - h], [hx + 6, hy - 5]]); }
  if (c.ears === "round") { d.ell(hx - 6, hy - 6, 3, 3, er); d.ell(hx + 6, hy - 6, 3, 3, er); }
  if (c.ears === "bunny") for (const [u, t] of [[-3.5, -0.25], [3, 0.2]]) { d.ell(hx + u + t * 8, hy - 14, 2.6, 7, er); d.ell(hx + u + t * 8, hy - 14, 1.1, 5, [P, P], { edge: false }); }
  // 얼굴
  d.ell(hx, hy, 9, 8, c.fur); if (c.face !== "beak") d.ell(hx + 3.5, hy + 3, 5, 3.6, c.muzzle ?? S.cream, { edge: false });
  if (c.face === "stripes") for (const l of [[-1, -7, -1, -4], [2, -7, 2, -5], [-8, 0, -5, 0], [-7, 3, -4, 3]]) d.line(hx + l[0], hy + l[1], hx + l[2], hy + l[3], hex("#5a2410"));
  if (c.face === "patch") d.ell(hx - 4, hy - 1, 2.6, 2.6, c.fur, { edge: false, flat: true });
  if (c.ears === "flop") { const fl = (c.earRamp ?? c.fur).map((v) => v.map((q) => Math.round(q * 0.8))); d.ell(hx - 7, hy + 1 + p.cape * 0.2, 2.8, 5.4, fl); if (!c.oneEar) d.ell(hx + 8, hy + 0.5, 1.8, 4, fl); }
  const EX = Math.round(hx), EY = Math.round(hy), iris = c.iris;
  if (c.face === "panda") { d.ell(EX + 0.5, EY - 0.2, 3, 3.6, DARK, { edge: false, flat: true }); d.ell(EX + 6, EY - 0.2, 2.6, 3.4, DARK, { edge: false, flat: true }); }
  if (c.face === "mask") d.ell(hx + 1.5, hy - 0.5, 8, 2.8, DARK, { edge: false, flat: true });
  if (c.face === "spots") { d.ell(hx - 5, hy - 4, 1.4, 1.2, DARK, { edge: false, flat: true }); d.ell(hx - 3, hy + 4, 1, 1, DARK, { edge: false, flat: true }); }
  for (const [u, w] of [[-1, 3], [5, 2]]) {   // 큰 눈 — 눈꺼풀 · 눈동자 · 반짝임
    if (p.hurt) { for (const k of [-1, 0, 1]) { d.px(EX + u + 1 + k, EY - 1 + k, INK); d.px(EX + u + 1 + k, EY - 1 - k, INK); } continue; }
    if (p.blink) { d.rect(EX + u, EY, w, 1, INK); continue; }
    const X = (EX + u + w / 2) * HK, Y = (EY - 0.5) * HK + 1, rx = w > 2 ? 3.2 : 2.5, ry = 5; const o = d.o;   // 흰 테 → 짙은 눈동자 → 아래쪽 홍채 → 반짝임 둘
    for (let v = -7; v <= 7; v += 1) for (let h = -5; h <= 5; h += 1) if ((h / (rx + 1.2)) ** 2 + (v / (ry + 1)) ** 2 <= 1) o.px(X + h, Y + v, W);
    for (let v = -5; v <= 5; v += 1) for (let h = -4; h <= 4; h += 1) if ((h / rx) ** 2 + (v / ry) ** 2 <= 1) o.px(X + h, Y + v, v > 0.5 ? hex(iris) : INK);
    o.rect(Math.round(X) - 2, Math.round(Y) - 3, 2, 3, W); o.px(X + 1, Y + 2, W); for (let h = -rx; h <= rx; h += 1) o.px(X + h, Y - 5 + (Math.abs(h) > rx - 1 ? 1 : 0), INK);
  }
  if (c.face === "beak") { d.poly([[hx + 3, hy + 1.5], [hx + 12, hy + 3], [hx + 3, hy + 5]], BEAK); d.line(hx + 4, hy + 3.2, hx + 10, hy + 3.2, BEAK[0]); }
  else { d.rect(EX + 4, EY + 2, 2, 1, INK); d.px(EX - 2, EY + 3, P); d.px(EX - 1, EY + 3, P); if (p.yell) { d.rect(EX + 3, EY + 4, 3, 2, hex("#8a2436")); d.px(EX + 4, EY + 5, P); } else { d.px(EX + 3, EY + 4, INK); d.px(EX + 4, EY + 5, INK); d.px(EX + 5, EY + 4, INK); } }
  // 머리 장식
  hat(d, c, c.hat, hx, hy, EX, EY, p);
  // 앞팔 · 무기
  const ax = bx + 6, ay = by - 0.5 + Math.sin(p.arm) * 1.5; d.line(bx + 3, by - 3, ax, ay, c.coat[1], 3); weapon(d, c.weapon, ax + 1, ay, c.flat ? 0 : p.arm - 0.35, c, p); d.ell(ax, ay, 1.9, 1.9, c.fur);
  if (p.hurt) for (let k = 0; k < d.d.length; k += 4) if (d.d[k + 3] && i === 0) { d.d[k] = Math.min(255, d.d[k] + 50); d.d[k + 1] = Math.round(d.d[k + 1] * 0.85); }
  // 높은 등급 — 몸 둘레를 도는 빛 알갱이(대기 · 걷기)
  if (c.aura && row < 2) for (let k = 0; k < 4; k += 1) { const a = (k / 4) * 6.283 + i * 0.52, u = bx + Math.cos(a) * 12, v = by - 6 + Math.sin(a) * 10, col = c.aura[k % 2]; d.fx.push([u, v, col]); if (k % 2 === 0) { d.fx.push([u + 1, v, col]); d.fx.push([u - 1, v, col]); d.fx.push([u, v - 1, col]); d.fx.push([u, v + 1, col]); } }
  d.outline(); for (const [u, v, col] of d.fx) d.px(u, v, col); return d.o;
}
export function partySheet(id) { const out = new Dots(PW * HK * 8, PH * HK * 4); [6, 6, 8, 4].forEach((n, r) => { for (let i = 0; i < n; i += 1) out.blit(figureCell(id, r, i), i * PW * HK, r * PH * HK); }); return out; }
/** 처음 새로 그린 여덟(주민 · 스킨 미리보기 등에서 쓰는 순서) */
export const PARTY = ["mia", "leon", "sera", "garen", "ari", "nox", "luna", "volt"];
/** 표가 있는 모든 동료 — 팩은 이 그림으로 원래 시트를 덮는다 */
export const ALLY_SPECS = Object.keys(SPECS);
/** 동료 표 · 색 계단 — 굵은 외곽선 2D 동료(ally-chibi.mjs)도 같은 표로 그린다 */
export { SPECS, R as RAMPS, S as METAL };
