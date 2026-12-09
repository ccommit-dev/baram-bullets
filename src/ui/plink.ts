/**
 * plinkfx 소리 재생 — 공용 효과음(ui/sfx.ts)과 성문 방어(game/sound.ts)가 같이 쓴다.
 *
 * 2026-12-09 사용자: 영상(1인 게임개발 무료 오픈소스 TOP5)의 "제공하는 사운드를 우리 게임에 맞게 수정".
 * plinkfx(https://github.com/maximilianfeix/plinkfx) — 소리 정의 CC0 · 코드 MIT, 오디오 파일 없음.
 * 패키지의 play() 는 자기 AudioContext · 마스터를 따로 만들므로 쓰지 않고, render() 로 정의를 굽기만 해
 * 부르는 쪽 AudioContext · 마스터(소리 켜기 · 볼륨)로 낸다. 크기 배율(gain)은 부르는 쪽이 옛 합성음에 맞춰 정한다.
 */
import { render, type Sound } from "plinkfx/core";

type Take = { bufs: (AudioBuffer | undefined)[]; last: number; at: number };
const store = new WeakMap<BaseAudioContext, Map<Sound, Take>>();

function entry(audio: BaseAudioContext, sound: Sound): Take {
  let m = store.get(audio);
  if (!m) store.set(audio, (m = new Map()));
  let t = m.get(sound);
  if (!t) m.set(sound, (t = { bufs: [], last: -1, at: -1 }));
  return t;
}

/** 테이크 하나를 굽는다(처음 한 번만) */
export function plinkBuffer(audio: BaseAudioContext, sound: Sound, take: number): AudioBuffer {
  const t = entry(audio, sound);
  let buf = t.bufs[take];
  if (!buf) {
    const data = render(sound, { sampleRate: audio.sampleRate, seed: take });
    buf = audio.createBuffer(1, data.length, audio.sampleRate);
    buf.getChannelData(0).set(data);
    t.bufs[take] = buf;
  }
  return buf;
}

export type PlinkOpt = {
  /** 재생 속도(음 높이) */
  rate?: number;
  /** 늦춤(초) */
  at?: number;
  /** 이 시간(초)에 줄여 끊는다 — 화면 사건보다 긴 소리 */
  cut?: number;
  /** 돌려 쓸 테이크 수 — 자주 나는 짧은 소리는 4, 드문 소리는 1(기본) — 긴 소리 하나 굽는 데 데스크톱 ~30ms 라 테이크를 늘리면 그만큼 첫 재생이 늦다 */
  takes?: number;
};

/** 소리 하나 — 직전과 다른 테이크, 같은 소리가 30ms 안에 또 오면 하나로(겹쳐 커지지 않게) */
export function plinkPlay(audio: BaseAudioContext, dest: AudioNode, sound: Sound, gain: number, o: PlinkOpt = {}): void {
  const t = entry(audio, sound), n = Math.max(1, o.takes ?? 1);
  const t0 = audio.currentTime + (o.at ?? 0);
  if (Math.abs(t0 - t.at) < 0.03) return;
  t.at = t0;
  const v = t.last < 0 || n === 1 ? 0 : (t.last + 1 + Math.floor(Math.random() * (n - 1))) % n;
  t.last = v;
  const src = audio.createBufferSource();
  src.buffer = plinkBuffer(audio, sound, v);
  src.playbackRate.value = o.rate ?? 1;
  const g = audio.createGain();
  g.gain.setValueAtTime(gain, t0);
  if (o.cut) { g.gain.setValueAtTime(gain, t0 + Math.max(0, o.cut - 0.15)); g.gain.linearRampToValueAtTime(0, t0 + o.cut); }
  src.connect(g); g.connect(dest);
  src.start(t0);
  if (o.cut) src.stop(t0 + o.cut + 0.02);
}

/** 쉬는 틈에 미리 굽기(한 번에 8ms씩) — 첫 타격이 늦지 않게 */
export function plinkWarm(audio: BaseAudioContext, sounds: Sound[], takes = 4): void {
  const jobs = sounds.flatMap((s) => Array.from({ length: takes }, (_, v) => () => plinkBuffer(audio, s, v)));
  // 게임 화면은 틈이 드물어 시간 제한 없는 requestIdleCallback 은 몇 초씩 밀린다 — 1초 넘으면 그냥 돈다
  const ric = (globalThis as { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => void }).requestIdleCallback;
  const idle = (f: () => void) => (ric ? ric(f, { timeout: 1000 }) : setTimeout(f, 1));
  const step = () => {
    const t = performance.now();
    while (jobs.length && performance.now() - t < 8) jobs.shift()!();
    if (jobs.length) idle(step);
  };
  idle(step);
}
