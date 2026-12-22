/** 무기 여섯 모습 줄 — 지나온 모습은 또렷이, 다음 모습은 그림자로. 스킨 팩이 등급 그림(gN)을 줄 때만 보인다 (titans/weapons.ts weaponGrade) */
import { useEffect, useRef, useState } from "react";
import { assetUrl } from "../asset";
import { WEAPON_GRADE_LEVELS, weaponGrade, weaponGradeBadge, type WeaponKind } from "../titans/weapons";
import { weaponEquipTier } from "../equipment/equipTier";
import { gearTierLabel } from "../equipment/gearSets";

export function WeaponEvolution({ kind, level, max = 15 }: { kind: WeaponKind; level: number; max?: 15 | 20 }) {
  // 새 모습이 되는 순간 — 강화 연출(0.2초 남짓)과 따로, 1.9초 동안 크게 보여 준다. 누르면 바로 닫는다. 무기를 바꿔 등급이 달라진 것은 아니다
  const grade = weaponGrade(Math.round((level * 15) / max)), prev = useRef({ kind, grade });
  const [reveal, setReveal] = useState<number | null>(null);
  useEffect(() => { const p = prev.current; prev.current = { kind, grade }; if (p.kind === kind && grade > p.grade) setReveal(grade); else if (p.kind !== kind || grade < p.grade) setReveal(null); }, [kind, grade]);
  useEffect(() => { if (reveal === null) return; const t = window.setTimeout(() => setReveal(null), 1900); return () => window.clearTimeout(t); }, [reveal]);
  if (!weaponGradeBadge(kind, 0)) return null;
  // 창 · 활 · 지팡이는 0~20 단계라 그 눈금에서 처음 새 모습이 되는 단계를 찾는다
  const need = WEAPON_GRADE_LEVELS.map((t) => { let n = 0; while (n < max && Math.round((n * 15) / max) < t) n += 1; return n; });
  const now = grade, next = now + 1 < need.length ? need[now + 1] : null;
  return (
    <section className="weapon-evolution" aria-label="강화하면 바뀌는 무기 모습">
      {reveal !== null && <button type="button" className="merge-reveal weapon-reveal" data-grade={reveal} onClick={() => setReveal(null)} aria-label="새 무기 모습 닫기"><i aria-hidden="true" /><img src={assetUrl(weaponGradeBadge(kind, reveal) ?? "")} alt="" /><b>새 모습!</b><small>+{level}</small></button>}
      <ol>
        {need.map((n, g) => (
          <li key={g} className={g === now ? "now" : g < now ? "past" : g === now + 1 ? "next" : "far"} data-grade={g}>
            <img src={assetUrl(weaponGradeBadge(kind, g) ?? "")} alt="" /><small><span>{gearTierLabel(weaponEquipTier(WEAPON_GRADE_LEVELS[g]))}</span><span>+{n}</span></small>
          </li>
        ))}
      </ol>
      <p>{next === null ? "마지막 모습까지 왔어요!" : <>{next - level}번 더 성공하면 <b>+{next}</b> 에서 새 모습이 나와요</>}</p>
    </section>
  );
}
