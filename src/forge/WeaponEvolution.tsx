/** 무기 여섯 모습 줄 — 지나온 모습은 또렷이, 다음 모습은 그림자로. 스킨 팩이 등급 그림(gN)을 줄 때만 보인다 (titans/weapons.ts weaponGrade) */
import { assetUrl } from "../asset";
import { WEAPON_GRADE_LEVELS, weaponGrade, weaponGradeBadge, type WeaponKind } from "../titans/weapons";

export function WeaponEvolution({ kind, level, max = 15 }: { kind: WeaponKind; level: number; max?: 15 | 20 }) {
  if (!weaponGradeBadge(kind, 0)) return null;
  // 창 · 활 · 지팡이는 0~20 단계라 그 눈금에서 처음 새 모습이 되는 단계를 찾는다
  const need = WEAPON_GRADE_LEVELS.map((t) => { let n = 0; while (n < max && Math.round((n * 15) / max) < t) n += 1; return n; });
  const now = weaponGrade(Math.round((level * 15) / max)), next = now + 1 < need.length ? need[now + 1] : null;
  return (
    <section className="weapon-evolution" aria-label="강화하면 바뀌는 무기 모습">
      <ol>
        {need.map((n, g) => (
          <li key={g} className={g === now ? "now" : g < now ? "past" : g === now + 1 ? "next" : "far"} data-grade={g}>
            <img src={assetUrl(weaponGradeBadge(kind, g) ?? "")} alt="" /><small>+{n}</small>
          </li>
        ))}
      </ol>
      <p>{next === null ? "마지막 모습까지 왔어요!" : <><b>+{next}</b> 에 새 모습 — {next - level}번 더 성공하면 만나요</>}</p>
    </section>
  );
}
