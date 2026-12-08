// 나중에 들어온 몬스터 · 펫 · 대장 — creatures.mjs 의 몸 열넷을 색 · 관으로 엮어 같은 굵은 외곽선 2D 로 (2026-12-07, "이거 기준으로 모두 다").
//   이름은 게임 그림 id 그대로(sf-* · golden-lion-clean · pet-cat · pet-fox · pet-penguin). 대장 판(monsters-hd)은 관을 씌운다.
import { BODY, CRE_R as R, crown, mothColors as M } from "./creatures.mjs";
import { hex } from "./dots.mjs";

const ramp5 = (...h) => h.map(hex);
const ICE = ramp5("#3c6c9c", "#6ca4d4", "#a8d8f4", "#d6f0ff", "#f4fcff"), SAND = ramp5("#7a5a2a", "#a8823c", "#cfa95a", "#e8cc86", "#fbecbe"), MAGIC = ramp5("#3c2a6c", "#5e48a4", "#8a74d0", "#b8a8ec", "#e6dcff"), LAVA = ramp5("#3a1410", "#7a2414", "#c43c1c", "#f07a2c", "#ffc860"), GOLD = ramp5("#8a5a14", "#c88c24", "#efbc3c", "#ffe07a", "#fff6c8"), PEN = ramp5("#1c2030", "#2c3448", "#46506a", "#6c7890", "#aab4c8");
const body = {
  "golden-lion-clean": (b) => { BODY.fox(b, GOLD, R.dusk); },
  "sf-dragon-blue": (b) => BODY.carp(b, R.deep),
  "sf-iceelemental": (b) => BODY.moth(b, M("mist", "moon")),
  "sf-icegolem": (b) => BODY.cairn(b, ICE, R.mist),
  "sf-insect": (b) => BODY.cone(b, R.green),
  "sf-lavagolem": (b) => BODY.kiln(b, LAVA),
  "sf-magicgolem": (b) => BODY.cairn(b, MAGIC, R.moon),
  "sf-magmahound": (b) => BODY.pup(b, R.coal, R.ember),
  "sf-mushking": (b) => BODY.shroom(b, R.cap),
  "sf-sandgolem": (b) => BODY.cairn(b, SAND, R.straw),
  "sf-treefellow": (b) => BODY.straw(b, R.green),
  "sf-werewolf": (b) => BODY.fox(b, R.night, R.moon),
  "pet-cat": (b) => BODY.pup(b, R.ash, R.paper),
  "pet-fox": (b) => BODY.fox(b, R.fox),
  "pet-penguin": (b) => BODY.toad(b, PEN),
};
/** 몬스터 · 펫 칸 */
export const EXTRA_CAST = Object.fromEntries(Object.entries(body).map(([id, fn]) => [id, [id, fn]]));
/** 대장 판 — 관을 씌운다(머리 높이는 몸마다 대충 맞춤) */
const CROWN_AT = { "sf-iceelemental": [0, -28, 5], "sf-icegolem": [1, -31, 5], "sf-insect": [3, -23, 6], "sf-magmahound": [-8, -25, 5], "sf-mushking": [0, -28, 6], "sf-treefellow": [0, -29, 8], "sf-werewolf": [-9, -25, 5] };
export const EXTRA_BOSSES = Object.fromEntries(Object.entries(CROWN_AT).map(([id, [x, y, w]]) => [id, [id, (b) => { body[id](b); crown(b, x, y, w); }]]));
