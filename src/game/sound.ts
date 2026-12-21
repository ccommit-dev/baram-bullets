import { coin, dash, explosionSmall, hitLight, hurt, ice, jumpSoft, kaChing, pew, powerup, roundStart, success, thud, whoosh, zap } from "plinkfx/sounds";
import { plinkPlay, plinkWarm } from "../ui/plink";
// 2026-12-09 효과음 = plinkfx(ui/plink.ts, CC0) — 사용자: "영상에 제공하는 사운드를 우리 게임에 맞게 수정". 크기는 옛 합성음(50ms 창 RMS)에 맞춘 배율.
// 배경 북 리듬(startBgm)만 옛 합성음 그대로.

export function loadSoundEnabled(): boolean {
  try {
    const raw = localStorage.getItem("dodge-bullets:soundEnabled");
    if (raw === null) return true;
    return raw === "1" || raw === "true";
  } catch {
    return true;
  }
}

/** 음량 (2026-11-03) — 배경 음악 · 효과음 따로, 0~1. 1 이 지금까지의 크기. 바꾸면 "dodge-volume-change" */
export type VolumeKind = "bgm" | "sfx";
const volumeKey = (kind: VolumeKind) => `dodge-bullets:volume:${kind}`;
export function loadVolume(kind: VolumeKind): number {
  try {
    const raw = localStorage.getItem(volumeKey(kind));
    if (raw === null) return 1;
    const v = Number(raw);
    return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 1;
  } catch {
    return 1;
  }
}
export function saveVolume(kind: VolumeKind, value: number): void {
  try { localStorage.setItem(volumeKey(kind), String(Math.max(0, Math.min(1, value)))); } catch { /* 저장소를 못 쓰는 환경 */ }
  try { window.dispatchEvent(new Event("dodge-volume-change")); } catch { /* 창이 없는 환경(노드 검사) */ }
}

export function saveSoundEnabled(enabled: boolean): void {
  try {
    localStorage.setItem("dodge-bullets:soundEnabled", enabled ? "1" : "0");
  } catch {
    // ignore
  }
  // 배경 음악(ui/bgm.ts)이 토글을 따라 멈추고 다시 튼다
  try { window.dispatchEvent(new Event("dodge-sound-change")); } catch { /* 창이 없는 환경(노드 검사) */ }
}

type Tone = {
  freq: number;
  duration: number;
  type?: OscillatorType;
  gain?: number;
};

/** 짧은 잡음 — 북 가죽 두드림·물 튀김 (2026-10-07) */
function playNoise(ctx: AudioContext, master: GainNode, duration: number, gain: number, hp: number, when = 0): void {
  const t0 = ctx.currentTime + when;
  const n = Math.max(1, Math.floor(ctx.sampleRate * duration));
  const buf = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i += 1) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = "highpass"; f.frequency.value = hp;
  const g = ctx.createGain(); g.gain.setValueAtTime(gain, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  src.connect(f); f.connect(g); g.connect(master);
  src.start(t0); src.stop(t0 + duration + 0.02);
}

function playTone(ctx: AudioContext, master: GainNode, tone: Tone, when = 0): void {
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = tone.type ?? "sine";
  osc.frequency.setValueAtTime(tone.freq, t0);
  const peak = tone.gain ?? 0.08;
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(peak, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + tone.duration);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t0);
  osc.stop(t0 + tone.duration + 0.02);
}

export type SoundController = {
  isEnabled: () => boolean;
  setEnabled: (enabled: boolean) => void;
  unlock: () => Promise<void>;
  enterBackground: () => void;
  enterForeground: () => void;
  playStart: () => void;
  playHit: () => void;
  playJump: () => void;
  playDash: () => void;
  playWhoosh: () => void;
  playClear: () => void;
  playCoin: () => void;
  playBuy: () => void;
  /** 활 사격 — 시위 튕기는 소리 · 명중 · 속성별 (2026-09-29) */
  playShot: () => void;
  playArrowHit: () => void;
  playBoom: () => void;
  playFreeze: () => void;
  playZap: () => void;
  playThud: () => void;
  playLearn: () => void;
  startBgm: () => void;
  stopBgm: () => void;
  dispose: () => void;
};

export function createSoundController(initialEnabled = loadSoundEnabled()): SoundController {
  let enabled = initialEnabled;
  let unlocked = false;
  let suspendedByBackground = false;
  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let bgmTimer: number | null = null;
  let bgmStep = 0;

  const ensureContext = async () => {
    if (!ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      // Web Audio 가 없거나 막힌 브라우저(일부 인앱 WebView · WebKit 검사 빌드)에서 new AC() 가 던져
      // 처리 안 된 Promise 거부가 됐다(2026-10-16 WebKit 검사) → 소리 없이 게임은 그대로
      if (!AC) return;
      try { ctx = new AC(); } catch { ctx = null; return; }
      master = ctx.createGain();
      master.gain.value = loadVolume("sfx");
      master.connect(ctx.destination);
      window.addEventListener("dodge-volume-change", () => { if (master && enabled) master.gain.value = loadVolume("sfx"); });
    }
    if (ctx.state === "suspended") {
      // resume() 은 사용자 몸짓이 없다고 보는 브라우저(자동 클릭 · 일부 WebView)에서 끝나지 않고 매달린다 — 기다리면 그 뒤 일(출전 시작 · 사운드 켜기)이 멈췄다
      // (2026-12-18 QA 평가: "스테이지 1-1 시작을 4번 눌러도 전투 진입 안 됨"). 0.3초만 기다리고 넘어간다. 늦게 풀리면 그때부터 소리가 난다
      await Promise.race([ctx.resume().catch(() => {}), new Promise((r) => window.setTimeout(r, 300))]);
    }
    if (!unlocked) { plinkWarm(ctx, [pew, hitLight, coin, zap], 4); plinkWarm(ctx, [roundStart, hurt, jumpSoft, dash, whoosh, success, kaChing, explosionSmall, ice, thud, powerup], 1); }
    unlocked = true;
  };

  const canPlay = () => enabled && unlocked && !suspendedByBackground && !!ctx && !!master;

  const stopBgmInternal = () => {
    if (bgmTimer !== null) {
      window.clearInterval(bgmTimer);
      bgmTimer = null;
    }
    bgmStep = 0;
  };

  const startBgmInternal = () => {
    if (!canPlay() || bgmTimer !== null || !ctx || !master) return;
    // 비버 북 리듬 — 펜타토닉 마림바 + 매 4박 북 (2026-10-07)
    const notes = [262, 330, 392, 440, 392, 330];
    bgmTimer = window.setInterval(() => {
      if (!canPlay() || !ctx || !master) return;
      playTone(ctx, master, { freq: notes[bgmStep % notes.length], duration: 0.2, type: "triangle", gain: 0.03 });
      if (bgmStep % 4 === 0) { playTone(ctx, master, { freq: 95, duration: 0.14, type: "sine", gain: 0.05 }); playNoise(ctx, master, 0.05, 0.02, 1200); }
      bgmStep += 1;
    }, 420);
  };

  return {
    isEnabled: () => enabled,

    setEnabled(next: boolean) {
      enabled = next;
      saveSoundEnabled(next);
      if (!next) {
        stopBgmInternal();
        if (master) master.gain.value = 0;
      } else if (unlocked && !suspendedByBackground) {
        if (master) master.gain.value = loadVolume("sfx");
      }
    },

    async unlock() {
      await ensureContext();
      if (enabled && master) master.gain.value = 1;
    },

    enterBackground() {
      suspendedByBackground = true;
      stopBgmInternal();
      if (ctx && ctx.state === "running") {
        void ctx.suspend();
      }
      if (master) master.gain.value = 0;
    },

    enterForeground() {
      suspendedByBackground = false;
      if (!unlocked || !ctx) return;
      if (enabled) {
        void ctx.resume().then(() => {
          if (master) master.gain.value = 1;
        });
      }
    },

    playStart() {
      // 출격 — 라운드 시작 신호
      if (!canPlay() || !ctx || !master) return;
      plinkPlay(ctx, master, roundStart, 0.136);
    },

    playHit() {
      // 맞음
      if (!canPlay() || !ctx || !master) return;
      plinkPlay(ctx, master, hurt, 0.072);
    },

    playJump() {
      if (!canPlay() || !ctx || !master) return;
      plinkPlay(ctx, master, jumpSoft, 0.028);
    },

    playDash() {
      if (!canPlay() || !ctx || !master) return;
      plinkPlay(ctx, master, dash, 0.033);
    },

    playWhoosh() {
      if (!canPlay() || !ctx || !master) return;
      plinkPlay(ctx, master, whoosh, 0.023, { cut: 0.2 });
    },

    playClear() {
      // 웨이브 정리
      if (!canPlay() || !ctx || !master) return;
      plinkPlay(ctx, master, success, 0.121);
    },

    playCoin() {
      // 주움
      if (!canPlay() || !ctx || !master) return;
      plinkPlay(ctx, master, coin, 0.033, { takes: 4 });
    },

    playBuy() {
      if (!canPlay() || !ctx || !master) return;
      plinkPlay(ctx, master, kaChing, 0.061);
    },

    playShot() {
      // 활 사격 — 자주 울리므로 짧고 작게(배경음 · 검격을 덮지 않게)
      if (!canPlay() || !ctx || !master) return;
      plinkPlay(ctx, master, pew, 0.026, { takes: 4, rate: 0.95 + Math.random() * 0.1 });
    },
    playArrowHit() {
      // 명중
      if (!canPlay() || !ctx || !master) return;
      plinkPlay(ctx, master, hitLight, 0.013, { takes: 4, rate: 0.94 + Math.random() * 0.12 });
    },
    playBoom() {
      // 물 폭발
      if (!canPlay() || !ctx || !master) return;
      plinkPlay(ctx, master, explosionSmall, 0.068, { cut: 0.5 });
    },
    playFreeze() {
      if (!canPlay() || !ctx || !master) return;
      plinkPlay(ctx, master, ice, 0.045, { cut: 0.5 });
    },
    playZap() {
      if (!canPlay() || !ctx || !master) return;
      plinkPlay(ctx, master, zap, 0.021, { takes: 4 });
    },
    playThud() {
      if (!canPlay() || !ctx || !master) return;
      plinkPlay(ctx, master, thud, 0.069);
    },
    playLearn() {
      // 스킬 배움
      if (!canPlay() || !ctx || !master) return;
      plinkPlay(ctx, master, powerup, 0.094);
    },

    startBgm() {
      if (!enabled || suspendedByBackground) return;
      void ensureContext().then(() => startBgmInternal());
    },

    stopBgm() {
      stopBgmInternal();
    },

    dispose() {
      stopBgmInternal();
      if (ctx) {
        void ctx.close();
        ctx = null;
        master = null;
      }
    },
  };
}
