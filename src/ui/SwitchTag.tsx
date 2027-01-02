import { t } from "./i18n";

/** 켬/끔 표시 — 손잡이가 움직이는 스위치와 글자를 같이 보인다(색만으로 가리지 않는다). 누르는 것은 바깥 버튼이 맡는다 (2026-12-03, 사용자: "on/off 표시 잘 모르겠음") */
export function SwitchTag({ on }: { on: boolean }) {
  return <b className={`set-switch ${on ? "is-on" : "is-off"}`}><i aria-hidden="true" />{t(on ? "켬" : "끔")}</b>;
}
