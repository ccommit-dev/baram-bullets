import { arrowHit, bowTwang, coin, dash, explosionSmall, hurt, ice, jumpSoft, kaChing, lightning, powerup, roundStart, success, thud, whoosh } from "plinkfx/sounds";
import { plinkPlay, plinkWarm } from "../ui/plink";
// 2026-12-09 효과음 = plinkfx(ui/plink.ts, CC0) — 사용자: "영상에 제공하는 사운드를 우리 게임에 맞게 수정". 크기는 옛 합성음(50ms 창 RMS)에 맞춘 배율.
// 배경 음악은 ui/bgm.ts 의 초원 곡(steppe-primal-force) 하나 — 옛 합성 마림바 고리(startBgm)는 2026-12-21 사용자 "초원수비대 bgm 수정"으로 껐다. 전투 중에 곡 대신 이 고리가 울렸다.
// 활 사격 · 명중 · 번개는 사냥터(ui/sfx)와 같은 활 시위 · 화살 꽂힘 · 번개 소리(2026-12-21, 옛 pew 는 레이저처럼 들렸다).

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
    if (!unlocked) { plinkWarm(ctx, [bowTwang, arrowHit, coin], 4); plinkWarm(ctx, [lightning, roundStart, hurt, jumpSoft, dash, whoosh, success, kaChing, explosionSmall, ice, thud, powerup], 1); }
    unlocked = true;
  };

  const canPlay = () => enabled && unlocked && !suspendedByBackground && !!ctx && !!master;

  const stopBgmInternal = () => {};

  // 옛 합성 마림바 고리(startBgmInternal)는 뺐다(2026-12-21) — 배경 음악은 ui/bgm.ts 의 초원 곡. startBgm 은 부르는 곳을 그대로 두려고 남긴 빈 함수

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
      plinkPlay(ctx, master, bowTwang, 0.05, { takes: 4, rate: 0.95 + Math.random() * 0.1 });
    },
    playArrowHit() {
      // 명중
      if (!canPlay() || !ctx || !master) return;
      plinkPlay(ctx, master, arrowHit, 0.03, { takes: 4, rate: 0.94 + Math.random() * 0.12 });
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
      plinkPlay(ctx, master, lightning, 0.1, { cut: 0.45 });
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
      void ensureContext();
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
