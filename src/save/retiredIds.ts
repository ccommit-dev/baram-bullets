/**
 * 은퇴한 ID (2026-12-18) — 한 번 출시한 ID 는 지우지도 바꾸지도 다시 쓰지도 않는다. 콘텐츠를 빼야 하면 여기에 적는다.
 * 값은 대체 ID(같은 갈래의 지금 ID) 또는 null(대체 없음 — 환급). 옛 저장을 대체 ID · 환급으로 바꾸는 일은 save/migrations 의 단계가 한다.
 *
 * scripts/verify-save-migration.mjs 가 scripts/save-fixtures/shipped-ids.json(지금까지 출시한 ID 전부)과 견준다 —
 * 출시 목록의 ID 가 지금 표에도 없고 여기에도 없으면 실패한다. 은퇴 ID 를 새 콘텐츠에 다시 쓰면 그것도 실패한다.
 *
 * 동료 · 사냥터 스킬은 예전부터 titans/model 의 RETIRED_ALLY_IDS · RETIRED_SKILL_IDS 가 같은 일을 해 왔다(normalize 가 환급) — 그 목록을 그대로 쓴다.
 */
import { RETIRED_ALLY_IDS, RETIRED_SKILL_IDS } from "../titans/model";

export type IdCategory = "ally" | "titanSkill" | "pet" | "mount" | "gear" | "relic" | "talent" | "chip" | "expeditionSkill" | "product" | "skin";

export const RETIRED_IDS: Record<IdCategory, Record<string, string | null>> = {
  ally: Object.fromEntries(RETIRED_ALLY_IDS.map((id) => [id, null])),
  titanSkill: Object.fromEntries(RETIRED_SKILL_IDS.map((id) => [id, null])),
  pet: {},
  mount: {},
  gear: {},
  relic: {},
  talent: {},
  chip: {},
  expeditionSkill: {},
  product: {},
  skin: {},
};
