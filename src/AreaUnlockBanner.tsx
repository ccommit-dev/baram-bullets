import { useEffect, useState } from "react";
import { assetUrl } from "./asset";
import { HUNTING_AREAS, type HuntingAreaDef } from "./titans/model";
import { josa } from "./ui/josa";
import "./ui/areaCutscene.css";

/**
 * 지역 개척 컷씬(2026-12-31, 사용자: "ui 조금더 웅장하게 아이콘 특징 그리고 다음 지역에 시나리오도 컷씬 자연스럽게 연결되게 추가").
 * 예전엔 성문이 한 번 갈라지고 3.4초 뒤 사라지는 한 장이었고, 이야기 표가 옛 팩 이름을 열쇠로 써서 한 줄도 뜨지 않았다. 6 ~ 10지역은 1 ~ 5지역 배경을 돌려 써 사막에 숲이 보였다.
 * 지금은 세 장면을 눌러 넘긴다: 떠남(앞 지역에서 있었던 일 · 따르는 부족) → 도착(새 지역 전경 · 기다리는 대장) → 개척(문장 · 층 · 대장 · 배율).
 * 그림은 나노바나나 3(scripts/retro/nb-fb1231.mjs): 행군 한 장 · 지역마다 도착 전경 · 지역 문장. 이야기는 stageNpcs 의 장(1장 목동 … 10장 천공왕좌)을 잇는다.
 * 열쇠는 지역 id(팩이 이름을 바꿔도 따라간다).
 */
// 지역 · 대장 이름은 화면에 보이는 이름(팩이 바꾼 이름 포함)을 그대로 넣는다 — p 앞 지역, a 새 지역. 조사는 ui/josa 가 받침에 맞춘다
type Story = { leaveTitle: (p: HuntingAreaDef) => string; leave: (p: HuntingAreaDef, a: HuntingAreaDef) => string; arrive: (a: HuntingAreaDef) => string };
const STORY: Record<string, Story> = {
  forest: { leaveTitle: (p) => `${josa(p.name, "을/를")} 떠나며`, leave: (p) => `${josa(p.bossName, "이/가")} 쓰러지고 나담에서 이겼습니다. 초원 부족이 깃발 아래 모여 뒤를 따릅니다.`, arrive: (a) => `카라부란 기병의 발자국은 모래 언덕 너머로 이어집니다. 교역로를 막은 ${josa(a.bossName, "이/가")} 기다립니다.` },
  ruins: { leaveTitle: () => "사막을 건너며", leave: (p) => `${josa(p.bossName, "을/를")} 꺾자 사막 부족과 테무르 상단이 합류했습니다. 물과 낙타를 나눠 싣고 북쪽 설산으로 오릅니다.`, arrive: (a) => `눈보라 속에서 늑대 울음이 들립니다. 카라부란 편에 선 ${josa(a.bossName, "을/를")} 꺾어야 초원이 하나가 됩니다.` },
  volcano: { leaveTitle: () => "설산을 내려오며", leave: (p) => `${josa(p.bossName, "이/가")} 무릎을 꿇고 설원 부족까지 따릅니다. 모든 부족이 당신을 칸이라 부르기 시작했습니다.`, arrive: (a) => `옛 도읍의 성문이 닫혀 있습니다. ${josa(a.bossName, "을/를")} 넘어 칸의 칼을 받아야 하늘 길이 열립니다.` },
  abyss: { leaveTitle: () => "칸의 칼을 받고", leave: () => "옛 도읍에서 칸으로 올랐습니다. 하나가 된 초원의 군대가 구름 절벽으로 가는 길을 오릅니다.", arrive: () => "먹구름 뒤에 카라부란의 진영이 있습니다. 끌려간 부모님도 저 위에 계십니다." },
  steppe2: { leaveTitle: () => "구름 절벽을 내려오며", leave: () => "카라부란을 꺾고 부모님을 구했습니다. 달아난 잔당은 서쪽 황혼의 초원에 다시 모이고 있습니다.", arrive: (a) => `해가 지지 않는 초원에 적 기병대의 창끝이 줄지어 섰습니다. ${josa(a.bossName, "을/를")} 꺾어 원정길을 엽니다.` },
  desert2: { leaveTitle: () => "황혼을 지나", leave: (p, a) => `${josa(p.bossName, "이/가")} 쓰러지자 서쪽 부족들이 말머리를 돌려 합류했습니다. 길은 ${josa(a.name, "으로/로")} 좁아집니다.`, arrive: (a) => `절벽 사이 좁은 길을 ${josa(a.bossName, "이/가")} 막고 있습니다. 여기를 뚫으면 전설의 교역로가 열립니다.` },
  tundra: { leaveTitle: () => "협곡을 빠져나와", leave: (p) => `${josa(p.bossName, "이/가")} 쓰러지고 교역로가 열렸습니다. 상단이 보낸 털옷을 두르고 북쪽 끝 빙하로 향합니다.`, arrive: (a) => `얼음 가시 사이에서 ${josa(a.bossName, "이/가")} 깨어났습니다. 그를 꺾어야 검은 성채로 진군할 수 있습니다.` },
  citadel: { leaveTitle: () => "빙하를 넘어", leave: (p) => `${josa(p.bossName, "이/가")} 쓰러지며 얼음 길이 열렸습니다. 길 끝에 검은 깃발이 나부낍니다.`, arrive: (a) => `잔당을 거느린 ${a.bossName}의 성채입니다. 모든 부족의 군대가 성벽 아래 진을 칩니다.` },
  sky: { leaveTitle: () => "검은 성채가 무너지고", leave: (p) => `${josa(p.bossName, "이/가")} 쓰러졌습니다. 성채 꼭대기에서 하늘로 오르는 빛의 길이 열렸습니다.`, arrive: (a) => `구름 위 왕좌를 ${josa(a.bossName, "이/가")} 감고 있습니다. 넘어서면 영원한 초원의 수호자가 됩니다.` },
};
/** 장면이 저절로 넘어가는 시간(ms) — 읽을 틈을 주되 방치 중에도 멈춰 있지 않게. 마지막 장은 단추를 기다린다 */
const AUTO_MS = 6500;
const emblem = (id: string) => assetUrl(`ui/area/emblem-${id}.webp`);

type Props = {
  area: HuntingAreaDef;
  onDone: () => void;
};

export function AreaUnlockBanner({ area, onDone }: Props) {
  const at = HUNTING_AREAS.findIndex((a) => a.id === area.id), prev = at > 0 ? HUNTING_AREAS[at - 1] : null, story = STORY[area.id];
  // 떠남 장면은 앞 지역과 이야기가 있을 때만
  const scenes: ("leave" | "arrive" | "crest")[] = prev && story ? ["leave", "arrive", "crest"] : ["arrive", "crest"];
  const [i, setI] = useState(0);
  const scene = scenes[i], last = i === scenes.length - 1;
  const next = () => (last ? onDone() : setI(i + 1));

  useEffect(() => {
    if (last) return;
    const id = window.setTimeout(() => setI((k) => Math.min(k + 1, scenes.length - 1)), AUTO_MS);
    return () => window.clearTimeout(id);
  }, [i, last, scenes.length]);

  const arriveArt = assetUrl(`ui/area/arrive-${area.id}.webp`);
  return (
    <div className={`area-cut is-${scene}`} role="dialog" aria-modal="true" aria-label={`지역 개척 ${area.name}`} data-scene={scene} onClick={next}
      style={{ ["--ac-accent" as string]: area.accent, ["--ac-sky" as string]: area.sky, ["--ac-ground" as string]: area.ground }}>
      <div className="area-cut-art" key={scene === "leave" ? "leave" : "arrive"} style={{ backgroundImage: `url(${scene === "leave" ? assetUrl("ui/area/journey.webp") : arriveArt})` }} aria-hidden="true" />
      <div className="area-cut-shade" aria-hidden="true" />
      {scene === "leave" && prev && story && (
        <div className="area-cut-body" key="leave">
          <div className="area-cut-route" aria-hidden="true">
            <img src={emblem(prev.id)} alt="" />
            <span className="area-cut-path"><i /><i /><i /><i /><i /></span>
            <img className="is-next" src={emblem(area.id)} alt="" />
          </div>
          <p className="area-cut-kicker">{prev.name} 개척 완료</p>
          <h2>{story.leaveTitle(prev)}</h2>
          <p className="area-cut-text">{story.leave(prev, area)}</p>
        </div>
      )}
      {scene === "arrive" && (
        <div className="area-cut-body" key="arrive">
          <p className="area-cut-kicker">제 {at + 1} 지역</p>
          <h2>{area.name}</h2>
          {story && <p className="area-cut-text">{story.arrive(area)}</p>}
        </div>
      )}
      {scene === "crest" && (
        <div className="area-cut-body is-crest" key="crest">
          <div className="area-cut-emblem">
            <i className="area-cut-rays" aria-hidden="true" />
            <img src={emblem(area.id)} alt="" aria-hidden="true" />
          </div>
          <p className="area-cut-kicker">지역 개척</p>
          <h2>{area.name}</h2>
          <ul className="area-cut-facts">
            <li><small>층</small><b>STAGE {area.stageFrom} ~ {area.stageTo >= 9999 ? "∞" : area.stageTo}</b></li>
            <li><small>대장</small><b>{area.bossName}</b></li>
            <li><small>획득 배율</small><b>×{area.rewardMultiplier}</b></li>
          </ul>
        </div>
      )}
      <div className="area-cut-foot">
        <div className="area-cut-dots" aria-hidden="true">{scenes.map((s, k) => <i key={s} className={k === i ? "on" : ""} />)}</div>
        <button type="button" className="area-cut-next" onClick={(e) => { e.stopPropagation(); next(); }}>{last ? "출정" : "다음"}</button>
        {!last && <button type="button" className="area-cut-skip" onClick={(e) => { e.stopPropagation(); onDone(); }}>건너뛰기</button>}
      </div>
    </div>
  );
}
