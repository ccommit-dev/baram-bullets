/* 초원기사키우기 릴스 엔진 — 9:16 플레이어블 광고 공용 런타임 (2026-10-23).
 * window.RF_ART(그림) · window.RF_SCENE(시나리오)을 읽는다. 논리 화면 360x640.
 * 피드 약속(replayform 메시지): 부모 -> {replayform: 'pause'|'resume'|'restart'|'mute'|'key'}, 자식 -> {source: 'replayform', event, data}
 *   event: ready · start · choice · climax · end · cta · replay · swipe · wheel · key
 * 2026-11-05 (사용자: "플레이어블이 아닌 릴스들 수정") — 장면이 스스로 깨 주지 않는다. 가만히 있으면 힌트만 뜨고 지거나 기다린다. 조작이 결과를 바꾼다.
 * 장면 약속: onTap(G,x,y) · onDrag(G,x,y)(누른 채 움직임) · onRelease(G,x,y) · canLose · bot(G) → { tap:[x,y] } | { drag:[x,y] } | { release:[x,y] } | null(검사용 플레이어).
 * 지면 G.lose(제목, [줄…]) — 끝 화면 큰 단추가 '다시 도전'. 이기면 G.finish(초).
 */
(() => {
'use strict';
const SCENE = window.RF_SCENE;
const ART = window.RF_ART || { sprites: {} };
const W = 360, H = 640;
const FONT = '"Jua","Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif';
const EMBEDDED = window.parent !== window;
const CTA_BTN = { x: 60, y: 470, w: 240, h: 58 };
const KEEP_BTN = { x: 90, y: 540, w: 180, h: 40 };
const REPLAY_BTN = { x: 125, y: 546, w: 110, h: 36 };
const MUTE_BTN = { x: 316, y: 10, w: 34, h: 30 };
const GOLDS = new Set(['#e4b657', '#ffe066', '#fff3d0', '#fff3b0', '#ffd75a']);   // 이 색으로 부른 숫자 · 도장은 황금 글꼴로
const TONES = { gold: '#ffd75a', red: '#ff8a4a', blue: '#7cc8ff', green: '#8df0ae', purple: '#cf9bff' };
const cv = document.createElement('canvas');
document.body.appendChild(cv);
let ctx = cv.getContext('2d');
const TEXTS = new Map();   // 구워 둔 큰 글자
let scale = 1, offX = 0, offY = 0, maxDpr = 3, dirty = true;
function resize() {
  dirty = true;
  const dpr = Math.min(maxDpr, window.devicePixelRatio || 1);
  const vw = window.innerWidth, vh = window.innerHeight;
  scale = Math.min(vw / W, vh / H);
  cv.style.width = W * scale + 'px'; cv.style.height = H * scale + 'px';
  offX = (vw - W * scale) / 2; offY = (vh - H * scale) / 2;
  cv.style.left = offX + 'px'; cv.style.top = offY + 'px';
  cv.width = Math.round(W * scale * dpr); cv.height = Math.round(H * scale * dpr);
  ctx.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);
}

// ── 그림 ──
const IMG = {};
const FLASH = (() => { const c = document.createElement('canvas'); return { c, x: c.getContext('2d') }; })();
/** 한 번 그려 두고 다시 쓰는 작은 그림 — 화면을 덮는 그러데이션 · 빛살을 프레임마다 새로 칠하면 느린 폰이 버벅인다 */
const BAKED = {};
function baked(key, w, h, draw) { let c = BAKED[key]; if (!c) { c = BAKED[key] = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); } return c; }
/** 화면을 덮는 둥근 어둠 — 90x160 으로 구워 늘려 그린다 */
const shade = (key, cy, r, stops) => baked(key, 90, 160, (x) => { x.scale(0.25, 0.25); const g = x.createRadialGradient(180, cy, 30, 180, cy, r); for (const [p, c] of stops) g.addColorStop(p, c); x.fillStyle = g; x.fillRect(0, 0, W, H); });
/** 둥근 빛 하나 */
const glow = (c) => baked('glow' + c, 128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
const SHINE = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; return { c, x: c.getContext('2d') }; })();
let artReady = false;
function loadArt() {
  const all = Object.keys(ART.sprites), keys = all.filter((k) => ART.sprites[k].src[0] !== '@');
  return Promise.all(keys.map((k) => new Promise((res) => { const s = ART.sprites[k], im = new Image(); im.onload = () => { IMG[k] = { img: im, w: s.w, h: s.h, px: !!s.px }; res(); }; im.onerror = res; im.src = s.src; })))
    .then(() => {
      for (const k of all) { const s = ART.sprites[k], at = s.src[0] === '@' && IMG[s.src.slice(1)]; if (at) IMG[k] = { img: at.img, w: s.w, h: s.h, px: !!s.px }; }   // 같은 그림을 쓰는 칸
      artReady = Object.keys(IMG).length === all.length;
    });
}

// ── 소리 (짧은 합성음) ──
const SND = {
  ctx: null, out: null, muted: false,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended' && !paused) this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    this.ctx = new AC(); this.out = this.ctx.createGain(); this.out.gain.value = this.muted ? 0 : 0.5; this.out.connect(this.ctx.destination);
  },
  setMuted(on) { this.muted = on; if (this.out) this.out.gain.value = on ? 0 : 0.5; },
  tone(f, d, type = 'square', vol = 0.18, slide = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, f * slide), t + d);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
    o.connect(g); g.connect(this.out); o.start(t); o.stop(t + d + 0.02);
  },
  play(name) {
    const T = { tap: [[520, 0.06, 'square', 0.12, 0.7]], hit: [[180, 0.09, 'sawtooth', 0.16, 0.5]], merge: [[660, 0.08, 'triangle', 0.2], [990, 0.12, 'triangle', 0.18]],
      coin: [[1200, 0.06, 'square', 0.12], [1600, 0.1, 'square', 0.1]], bolt: [[90, 0.35, 'sawtooth', 0.3, 0.3], [1800, 0.08, 'square', 0.12, 0.2]],
      fail: [[300, 0.18, 'square', 0.16, 0.5]], win: [[523, 0.1, 'triangle', 0.2], [659, 0.1, 'triangle', 0.2], [784, 0.1, 'triangle', 0.2], [1046, 0.3, 'triangle', 0.22]],
      flip: [[880, 0.05, 'triangle', 0.14, 1.4]], stamp: [[140, 0.16, 'square', 0.28, 0.5], [520, 0.12, 'triangle', 0.2, 1.5]], legend: [[392, 0.14, 'triangle', 0.22], [523, 0.14, 'triangle', 0.22], [659, 0.14, 'triangle', 0.22], [784, 0.4, 'triangle', 0.24]] }[name] || [];
    T.forEach((a, i) => setTimeout(() => this.tone(...a), i * 90));
  },
};

// ── 상태 ──
let S, paused = !EMBEDDED ? false : true, lastInput = 0;
function reset() {
  S = { phase: 'intro', t: 0, pt: 0, endT: 0, floats: [], parts: [], pops: [], shakeT: 0, shakeA: 0, flashT: 0, flashC: '#fff', hint: null, caption: SCENE.caption0 || '', started: false, data: {},
    // 손맛 (2026-10-23, 사용자: "빈약해 보인다 — 이펙트 · 재미 포인트를 과장해도 좋으니") — 멈칫 · 확대 펀치 · 슬로 · 도장 글씨 · 금화 분수 · 꽃가루 · 빛살 · 집중선
    stop: 0, slowT: 0, punch: 0, stamps: [], coins: [], conf: [], raysT: 0, raysX: 180, raysY: 300, raysC: '#e4b657', speedT: 0, lost: null,
    // 카메라 · 충격파 · 가장자리 빛 · 금화 비 (2026-11-05 사용자: "이펙트나 카메라 줌 및 콘텐츠는 조금 더 과장해도 괜찮아")
    cam: { z: 1, x: 180, y: 300, tz: 1, tx: 180, ty: 300, hold: 0 }, kx: 0, ky: 0, rings: [], fx: [], slashN: 0, showT: -1, focus: 0, focusX: 180, focusY: 300, flashD: 0.18, vig: 0, vigC: '#ef4444', rainT: 0, later: [] };
  lastInput = 0;
  if (SCENE.init) SCENE.init(G);
}
const G = {
  W, H, FONT, ctx,
  get t() { return S.t; }, get pt() { return S.pt; }, get phase() { return S.phase; }, get d() { return S.data; },
  get idle() { return S.pt - lastInput; },
  img: (k) => IMG[k],
  /** 발밑 가운데(x, footY) 기준으로 그린다. o: { s, flip, alpha, rot, ax, ay, tint } */
  sprite(k, x, y, o = {}) {
    const im = IMG[k]; if (!im) return;
    const s = o.s ?? 1, w = im.w * s * (o.sx ?? 1), h = im.h * s * (o.sy ?? 1);
    ctx.save(); ctx.globalAlpha = o.alpha ?? 1; ctx.translate(x, y);
    if (im.px) ctx.imageSmoothingEnabled = false;   // 도트 그림(prep-art px) — 1배 그림을 키워 그리니 번지지 않게
    if (o.rot) ctx.rotate(o.rot);
    if (o.flip) ctx.scale(-1, 1);
    ctx.drawImage(im.img, -w * (o.ax ?? 0.5), -h * (o.ay ?? 1), w, h);
    // 피격 번쩍임 — 그림 모양 그대로만(따로 그린 판에 색을 입혀 얹는다). 화면에 바로 source-atop 하면 네모 상자가 보였다
    if (o.flashA) {
      const fc = FLASH.c, fx = FLASH.x;
      const nw = im.img.naturalWidth, nh = im.img.naturalHeight;   // 원본 점 크기로 — 줄였다 키우면 도트가 뭉개진다
      if (fc.width !== nw || fc.height !== nh) { fc.width = nw; fc.height = nh; }
      fx.globalCompositeOperation = 'source-over'; fx.clearRect(0, 0, nw, nh); fx.drawImage(im.img, 0, 0);
      fx.globalCompositeOperation = 'source-atop'; fx.fillStyle = o.flashC || '#fff'; fx.fillRect(0, 0, nw, nh);
      ctx.globalAlpha = (o.alpha ?? 1) * Math.min(1, o.flashA);
      ctx.drawImage(fc, -w * (o.ax ?? 0.5), -h * (o.ay ?? 1), w, h);
    }
    ctx.restore();
  },
  /** 빛줄기가 훑고 지나가는 그림 — sprite 위에 비스듬한 흰 띠를 그림 모양 안에서만 더한다. o.every 초마다 한 번 · o.ph 시작 늦추기 */
  shine(k, x, y, o = {}) {
    G.sprite(k, x, y, o);
    const im = IMG[k]; if (!im) return;
    const every = o.every ?? 1.7, p = ((S.t + (o.ph || 0)) % every) / 0.55; if (p > 1) return;
    const fc = SHINE.c, fx = SHINE.x, nw = fc.width, nh = fc.height;   // 크기를 매번 바꾸면 캔버스를 새로 만들게 되니 128 칸 하나를 지우고 다시 쓴다
    fx.globalCompositeOperation = 'source-over'; fx.clearRect(0, 0, nw, nh); fx.drawImage(im.img, 0, 0, nw, nh); fx.globalCompositeOperation = 'source-in';
    const c = -0.35 + p * 1.7, g = fx.createLinearGradient(0, nh * 0.3, nw, nh * 0.7);
    const st = (v, a) => g.addColorStop(Math.max(0, Math.min(1, v)), `rgba(255,250,215,${a})`);
    st(c - 0.16, 0); st(c - 0.05, 0.5); st(c, 0.95); st(c + 0.05, 0.5); st(c + 0.16, 0);
    fx.fillStyle = g; fx.fillRect(0, 0, nw, nh);
    const s = o.s ?? 1, w = im.w * s * (o.sx ?? 1), h = im.h * s * (o.sy ?? 1);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (o.alpha ?? 1) * 0.6; ctx.translate(x, y); if (im.px) ctx.imageSmoothingEnabled = false;
    if (o.rot) ctx.rotate(o.rot); if (o.flip) ctx.scale(-1, 1);
    ctx.drawImage(fc, -w * (o.ax ?? 0.5), -h * (o.ay ?? 1), w, h); ctx.restore();
  },
  /** 반짝이 — (x, y) 둘레 r 안에서 n 개가 번갈아 켜졌다 꺼진다 */
  twinkle(x, y, rx, ry = rx, n = 6, seed = 0) {
    for (let i = 0; i < n; i++) {
      const per = 0.9 + ((i * 37 + seed) % 10) * 0.07, tt = S.t + i * 0.41 + seed, c = Math.floor(tt / per), p = (tt % per) / per;
      const a = ((c * 97 + i * 61 + seed * 13) % 100) / 100 * Math.PI * 2, d = 0.45 + ((c * 53 + i * 29) % 55) / 100, k = Math.sin(p * Math.PI);
      G.sprite(`ui:star${k > 0.75 ? 2 : k > 0.4 ? 1 : 0}`, x + Math.cos(a) * rx * d, y + Math.sin(a) * ry * d, { s: 0.7 + k * 0.5, ay: 0.5, alpha: Math.min(1, k * 1.6) });
    }
  },
  /** 빛살 한 묶음 — 바깥으로 갈수록 옅어진다 */
  beams(x, y, r, c = '#ffd75a', a = 0.5, spin = 0.5, n = 12, hole = false) {   // hole: 가운데를 비워 앞에 놓인 그림을 덮지 않는다
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(x, y);
    for (const [dir, al, wd] of [[1, a, 0.17], [-0.6, a * 0.55, 0.1]]) {
      const wheel = baked(`beam${c}${n}${wd}${hole}`, 512, 512, (b) => {
        const R = 256, g = b.createRadialGradient(R, R, 0, R, R, R); if (hole) { g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.12, 'rgba(0,0,0,0)'); g.addColorStop(0.3, c); } else { g.addColorStop(0, c); g.addColorStop(0.35, c); } g.addColorStop(1, 'rgba(0,0,0,0)'); b.fillStyle = g; b.beginPath();
        for (let i = 0; i < n; i++) { const q = (i / n) * Math.PI * 2, w = wd * (i % 2 ? 0.55 : 1); b.moveTo(R, R); b.lineTo(R + Math.cos(q - w) * R, R + Math.sin(q - w) * R); b.lineTo(R + Math.cos(q + w) * R, R + Math.sin(q + w) * R); b.closePath(); }
        b.fill();
      });
      ctx.save(); ctx.globalAlpha = al; ctx.rotate(S.t * spin * dir); ctx.drawImage(wheel, -r, -r, r * 2, r * 2); ctx.restore();
    }
    ctx.restore();
  },
  /** 도트 숫자 — 게임의 황금 · 은 숫자 글꼴. 글꼴에 없는 글자가 있으면 false(일반 글자로 쓴다). h = 높이 · o.silver · o.max 최대 폭 · o.align */
  num(s, x, y, h, o = {}) {
    const set = o.silver ? 's' : 'g', gl = []; let w = 0;
    for (const ch of String(s)) { if (ch === ' ') { w += 6; gl.push(null); continue; } const im = IMG[`num:${set}:${ch === 'x' ? '×' : ch}`]; if (!im) return false; gl.push(im); w += im.w - 2; }
    w += 2; let k = h / 20; if (o.max && w * k > o.max) k = o.max / w;
    ctx.save(); ctx.globalAlpha = o.alpha ?? 1; ctx.translate(x, y); ctx.scale(k, k); ctx.imageSmoothingEnabled = false;
    let cx = o.align === 'left' ? 0 : o.align === 'right' ? -w : -w / 2;
    for (const im of gl) { if (!im) { cx += 6; continue; } ctx.drawImage(im.img, cx, -10, im.w, im.h); cx += im.w - 2; }
    ctx.restore(); return true;
  },
  /** 그림 이펙트 — boom · slash-gold · slash-red · slash-blue. (x, y) 가운데 */
  fx(kind, x, y, o = {}) { S.fx.push({ kind, x, y, s: o.s ?? 2, rot: o.rot || 0, flip: !!o.flip, life: o.life ?? (kind === 'boom' ? 0.42 : 0.24), t: 0 }); if (S.fx.length > 14) S.fx.shift(); },
  boom(x, y, s = 2.4) { G.fx('boom', x, y, { s }); },
  /** 베기 — 부를 때마다 각도를 바꾼다. SCENE.slash 가 false 면(화살 · 마법 편) 그리지 않는다 */
  slash(x, y, s = 1) { if (SCENE.slash === false) return; const i = S.slashN++ % 4; G.fx(`slash-${SCENE.slash || 'gold'}`, x, y, { s: 2.7 * s, rot: [-0.35, 0.7, -1.1, 0.2][i], flip: i === 1 }); },
  /** 시간으로 칸 고르기 */
  frame(prefix, frames, fps, t) { const n = frames.length; return `${prefix}:${frames[Math.floor(t * fps) % n]}`; },
  once(prefix, frames, dur, t) { const i = Math.min(frames.length - 1, Math.floor((t / dur) * frames.length)); return `${prefix}:${frames[Math.max(0, i)]}`; },
  bg(k, y = 56, h = 404) {   // 가운데 · 아래 기준으로 잘라 채운다 — 도트 배경을 늘이지 않는다
    const im = IMG[k]; if (!im) return;
    const iw = im.img.naturalWidth, ih = im.img.naturalHeight, s = Math.max(W / iw, h / ih), sw = W / s, sh = h / s, sm = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = false; ctx.drawImage(im.img, (iw - sw) / 2, ih - sh, sw, sh, 0, y, W, h); ctx.imageSmoothingEnabled = sm;
  },
  rr(x, y, w, h, r, fill, stroke, lw = 3) {
    ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); }
  },
  text(s, x, y, o = {}) {
    if ((o.grad || o.bake) && !o.baking && G.bigText(String(s), x, y, o)) return;
    ctx.save(); ctx.font = `${o.weight || 900} ${o.size || 18}px ${FONT}`; ctx.textAlign = o.align || 'center'; ctx.textBaseline = o.base || 'middle';
    if (o.alpha != null) ctx.globalAlpha = o.alpha;
    if (o.stroke) { ctx.lineJoin = 'round'; ctx.lineWidth = o.sw || 5; ctx.strokeStyle = o.stroke; ctx.strokeText(s, x, y); }
    if (o.grad) {   // 금빛 글자 — 위는 밝고 아래로 짙어진다. 테두리 안쪽에 갈색 줄을 한 겹 더 둔다
      const z = o.size || 18; ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(2, (o.sw || 5) * 0.45); ctx.strokeStyle = '#8a4a0c'; ctx.strokeText(s, x, y);
      const g = ctx.createLinearGradient(0, y - z * 0.5, 0, y + z * 0.5); g.addColorStop(0, '#fffbe0'); g.addColorStop(0.45, '#ffd95c'); g.addColorStop(0.55, '#f7b52c'); g.addColorStop(1, '#ffdf7a'); ctx.fillStyle = g;
    } else ctx.fillStyle = o.color || '#fff';
    ctx.fillText(s, x, y); ctx.restore();
  },
  /** 큰 글자는 120px 로 한 번 구워 두고 늘려 그린다 — 굵은 테두리 한글을 크기가 바뀔 때마다 새로 칠하면 첫 화면이 3fps 까지 떨어졌다(2026-12-15 실측) */
  bigText(s, x, y, o) {
    const z = o.size || 18, sw = o.stroke ? (o.sw || 5) / z : 0, key = `t|${s}|${o.grad ? 'g' : o.color || '#fff'}|${o.stroke || ''}|${sw.toFixed(2)}`;
    let c = TEXTS.get(key);
    if (!c) {
      const m = document.createElement('canvas').getContext('2d'); m.font = `900 120px ${FONT}`; const pad = sw * 120 + 8, w = Math.ceil(m.measureText(s).width + pad * 2), h = Math.ceil(120 * 1.3 + pad * 2);
      c = document.createElement('canvas'); c.width = w; c.height = h; const keep = ctx; ctx = c.getContext('2d'); G.text(s, w / 2, h / 2, { size: 120, color: o.color, grad: o.grad, stroke: o.stroke, sw: sw * 120, baking: true }); ctx = keep;
      if (TEXTS.size > 40) TEXTS.delete(TEXTS.keys().next().value); TEXTS.set(key, c);
    }
    const k = z / 120, w = c.width * k, h = c.height * k, al = o.align || 'center', pad = (sw * 120 + 8) * k;
    ctx.save(); if (o.alpha != null) ctx.globalAlpha = o.alpha; ctx.drawImage(c, al === 'center' ? x - w / 2 : al === 'left' ? x - pad : x - w + pad, y - h / 2, w, h); ctx.restore(); return true;
  },
  bar(x, y, w, h, r, fg, bg = 'rgba(0,0,0,.45)') { G.rr(x, y, w, h, h / 2, bg, '#0e1730', 2); if (r > 0) G.rr(x + 2, y + 2, Math.max(h - 4, (w - 4) * Math.min(1, r)), h - 4, (h - 4) / 2, fg); },
  float(s, x, y, color = '#fff', size = 22, life = 0.9) {
    // 연타하면 같은 자리에 숫자가 쌓여 안 읽혔다 — 먼저 뜬 글자를 위로 밀어 올리고, 넷째부터는 빨리 걷는다
    let n = 0;
    for (let i = S.floats.length - 1; i >= 0; i--) {
      const f = S.floats[i]; if (Math.abs(f.x - x) > 80) continue;
      const top = y - (n + 1) * size * 1.05, cur = f.y - (f.t / f.life) * (f.size >= 24 ? 30 : 52);
      if (cur > y + size) continue;
      if (cur > top) f.y -= cur - top;
      n++; if (n > 2) f.life = Math.min(f.life, f.t + 0.1);
    }
    S.floats.push({ s, x, y, color, size, t: 0, life });
  },
  burst(x, y, color = '#e4b657', n = 14, sp = 160) { const N = Math.min(120, Math.round(n * 1.7)), V = sp * 1.25; for (let i = 0; i < N; i++) { const a = Math.random() * Math.PI * 2, v = V * (0.4 + Math.random()); S.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, t: 0, life: 0.55 + Math.random() * 0.5, c: i % 5 === 0 ? '#fff' : color, r: 2.5 + Math.random() * 4, star: i % 6 === 0 }); } if (S.parts.length > 520) S.parts.splice(0, S.parts.length - 520); },
  shake(a = 6, d = 0.25) { S.shakeA = Math.max(S.shakeT > 0 ? S.shakeA : 0, a * 1.4); S.shakeT = Math.max(S.shakeT, d); },
  flash(c = '#fff', d = 0.18) { S.flashC = c; S.flashT = S.flashD = Math.min(0.32, d); },
  /** 알림 판 — 판 자리에 걸친 도장 글씨는 바로 비켜 준다(글자끼리 겹쳐 안 읽혔다) */
  pop(kicker, title, detail = '', tone = 'gold', life = 2.2) { S.pops = [{ kicker, title, detail, tone, t: 0, life }]; const py = SCENE.popY || 168; for (const st of S.stamps) if (Math.abs(st.y - py) < 92) st.life = Math.min(st.life, st.t + 0.12); },
  caption(s) { S.caption = s; },
  hint(x, y) { S.hint = x == null ? null : { x, y }; },
  sfx: (n) => SND.play(n),
  emit,
  /** 처음 손대거나 장면이 진행되면 'start' 한 번 */
  started() { if (!S.started) { S.started = true; emit('start'); } },
  climax() {
    if (S.phase !== 'play') return;
    S.phase = 'climax'; S.pt2 = 0; emit('climax');
    // 절정은 늘 크게: 슬로 · 펀치 · 빛살 · 꽃가루 · 장면이 준 도장 글씨
    const cx = SCENE.raysAt ? SCENE.raysAt[0] : 180, cy = SCENE.raysAt ? SCENE.raysAt[1] : 300;
    // 절정에는 주인공 하나만 보이게 — 떠 있던 숫자 · 도장은 걷고 둘레를 어둡게 눌러 가운데 폭발과 큰 글씨만 남긴다
    S.floats = []; S.stamps = []; S.focus = 1.5; S.focusX = cx; S.focusY = cy; if (SCENE.show) S.showT = 0;
    // 대장이 터지는 편은 불폭발, 무언가를 얻는 편(climaxFx: 'light')은 반짝이가 사방으로 퍼진다 — 얻은 그림을 불길이 가리지 않게
    if (SCENE.climaxFx === 'light') { G.burst(cx, cy, '#fff0a6', 54, 330); G.burst(cx, cy, '#e4b657', 40, 220); } else { G.boom(cx, cy, 4.6); G.after(0.14, () => G.boom(cx - 62, cy + 34, 2.6)); G.after(0.24, () => G.boom(cx + 64, cy - 30, 2.8)); }
    G.slow(0.95); G.punch(0.16); G.rays(cx, cy, 2.6); G.confetti(130); G.zoom(1.34, cx, cy, 1.05); G.flash('#fff', 0.16); G.speed(1.3); G.vignette('#e4b657', 0.6); G.coinRain(1.9); G.shake(12, 0.5);
    [0, 0.16, 0.34].forEach((d, i) => G.after(d, () => G.ring(cx, cy, i === 1 ? '#e4b657' : '#fff', 200 + i * 70, 0.55)));
    if (SCENE.climaxStamp) G.stamp(SCENE.climaxStamp, SCENE.climaxColor || '#e4b657', SCENE.stampY || 340, 1.4);
  },
  /** 멈칫(히트스톱) — 장면 시간만 잠깐 멈춘다 */
  hitstop(sec = 0.07) { S.stop = Math.max(S.stop, sec); },
  /** 슬로 모션 — sec 동안 장면 시간 0.35배 */
  slow(sec = 0.6) { S.slowT = Math.max(S.slowT, sec); },
  /** 화면 확대 펀치 */
  punch(a = 0.06) { S.punch = Math.max(S.punch, a); },
  /** 큰 도장 글씨 — 기울어져 쾅 찍힌다 */
  stamp(text, color = '#e4b657', y = 250, life = 1.1) {
    const py = SCENE.popY || 168; if (S.pops.length && Math.abs(y - py) < 92) y = py + 112;   // 알림 판을 비켜서
    for (const st of S.stamps) if (Math.abs(st.y - y) < 66) st.life = Math.min(st.life, st.t + 0.06);   // 같은 자리의 앞 도장은 걷는다
    S.stamps.push({ text, color, y, t: 0, life, rot: (Math.random() - 0.5) * 0.3 }); SND.play('stamp'); G.ring(180, y, color, 170); G.kick(0, 7); },
  /** 금화 분수 */
  coins(x, y, n = 10) { const N = Math.round(n * 1.6); if (S.coins.length > 240) S.coins.splice(0, S.coins.length - 240); for (let i = 0; i < N; i++) S.coins.push({ x, y, vx: (Math.random() - 0.5) * 260, vy: -220 - Math.random() * 260, t: 0, life: 1 + Math.random() * 0.4, spin: Math.random() * 6 }); if (n) SND.play('coin'); },
  /** 금화 한 닢 흘리기 — 소리 없이 */
  spill(x, y) { S.coins.push({ x, y, vx: (Math.random() - 0.5) * 90, vy: -150 - Math.random() * 80, t: 0, life: 0.75, spin: Math.random() * 6 }); },
  /** 꽃가루 */
  confetti(n = 50) { const C = ['#e4b657', '#ff5d8f', '#4fb0ff', '#7ee081', '#c084fc', '#ff8a1f']; for (let i = 0; i < n; i++) S.conf.push({ x: Math.random() * 360, y: -20 - Math.random() * 200, vx: (Math.random() - 0.5) * 60, vy: 120 + Math.random() * 160, r: Math.random() * 6, vr: (Math.random() - 0.5) * 10, c: C[i % C.length], w: 5 + Math.random() * 5, h: 8 + Math.random() * 6, t: 0 }); },
  /** 빛살 — (x, y) 둘레를 돈다 */
  rays(x = 180, y = 300, sec = 1.6, c = '#e4b657') { S.raysX = x; S.raysY = y; S.raysT = Math.max(S.raysT, sec); S.raysC = c; },
  /** 집중선 */
  speed(sec = 0.8) { S.speedT = Math.max(S.speedT, sec); },
  /** 큰 한 방 묶음 — 멈칫 + 펀치 + 흔들 + 번쩍 */
  impact(power = 1, x = 180, y = 260) { G.hitstop(0.06 + 0.06 * power); G.punch(0.05 + 0.05 * power); G.shake(6 + 7 * power, 0.28 + 0.12 * power); G.ring(x, y, '#fff', 90 + 70 * power); G.speed(0.2 + 0.2 * power); if (power >= 1 && SCENE.climaxFx !== 'light') G.boom(x, y, 1.6 + power); if (power >= 1.5) { G.flash('#fff', 0.1); G.zoom(1.14, x, y, 0.22); } },
  /** 카메라 — z 배로 (x, y) 를 당겼다가 hold 초 뒤 돌아온다. 플레이 중엔 눌렀을 때 좌표가 어긋나지 않게 1.16 까지만 */
  zoom(z = 1.2, x = 180, y = 300, hold = 0.5) { const c = S.cam; c.tz = S.phase === 'play' && !S.finishAt ? Math.min(1.16, z) : z; c.tx = x; c.ty = y; c.hold = hold; },
  /** 충격파 고리 */
  ring(x, y, color = '#fff', r = 120, life = 0.38) { S.rings.push({ x, y, color, r, life, t: 0 }); if (S.rings.length > 24) S.rings.shift(); },
  /** 카메라 툭 밀기 */
  kick(dx = 0, dy = 5) { S.kx += dx; S.ky += dy; },
  /** 화면 가장자리 빛 — 위험 · 절정 */
  vignette(color = '#ef4444', a = 0.5) { S.vigC = color; S.vig = Math.max(S.vig, a); },
  /** 금화 비 */
  coinRain(sec = 1.6) { S.rainT = Math.max(S.rainT, sec); },
  /** sec 초 뒤 fn */
  after(sec, fn) { S.later.push({ at: S.t + sec, fn }); },
  /** 맞을 때 작은 불꽃 */
  spark(x, y, color = '#fff') { for (let i = 0; i < 7; i++) { const a = Math.random() * Math.PI * 2, v = 180 * (0.5 + Math.random()); S.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, t: 0, life: 0.28 + Math.random() * 0.2, c: i % 2 ? color : '#e4b657', r: 2 + Math.random() * 2.5 }); } G.ring(x, y, color, 52, 0.22); G.kick((Math.random() - 0.5) * 4, 2.5); },
  finish(delay = 1.6) { if (S.phase !== 'end' && !S.finishAt) S.finishAt = S.t + delay; },
  /** 패배 — 곧 끝 화면으로. 큰 단추가 '다시 도전' 이 된다 */
  lose(title = '아깝다!', lines = [], delay = 1.1) { if (S.phase === 'end' || S.finishAt) return; S.lost = { title, lines }; S.finishAt = S.t + delay; S.hint = null; SND.play('fail'); G.shake(10, 0.4); G.flash('#7f1d1d', 0.22); G.zoom(1.18, 180, 300, 1.2); G.vignette('#b91c1c', 0.85); G.slow(0.5); emit('lose'); },
  /** 승패가 정해져 끝을 기다리는 중 — 장면은 더 진행하지 않는다 */
  get over() { return !!S.finishAt || S.phase === 'end'; },
  get lost() { return !!S.lost; },
  /** 절정에서 엔진이 보상 그림(SCENE.show)을 앞에 그리는 중 — 장면은 제 그림을 빼서 겹치지 않게 한다 */
  get showing() { return S.showT >= 0; },
};
window.G = G;

function emit(name, data) {
  (window.__rfEvents || (window.__rfEvents = [])).push({ event: name, data: data || null, t: Math.round(performance.now()) });
  if (EMBEDDED) window.parent.postMessage({ source: 'replayform', event: name, data: data || null }, '*');
}

// ── 갱신 ──
function update(dt) {
  S.t += dt;
  if (S.phase === 'intro') { if (S.t > (SCENE.introDur || 1.5)) { S.phase = 'play'; S.pt = 0; G.started(); } }
  else if (S.phase !== 'end') S.pt += dt;
  if (S.phase === 'end') S.endT += dt;
  if (S.finishAt && S.t >= S.finishAt && S.phase !== 'end') { S.phase = 'end'; S.endT = 0; S.finishAt = 0; S.hint = null; emit('end', { won: !S.lost }); if (!S.lost) { SND.play('win'); G.confetti(60); } }
  // 장면 시간: 멈칫이면 0 · 슬로면 0.35배
  let sdt = dt;
  if (S.stop > 0) { S.stop -= dt; sdt = 0; } else if (S.slowT > 0) { S.slowT -= dt; sdt = dt * 0.35; }
  if (S.phase !== 'end' && SCENE.update && sdt > 0) SCENE.update(G, sdt);
  S.punch = Math.max(0, S.punch - dt * 0.6);
  // 카메라: 인트로는 당겼다 빠지고(1.28 → 1), 이후엔 hold 뒤 제자리로
  { const c = S.cam, introT = SCENE.introDur || 1.5;
    if (S.phase === 'intro') { const k = Math.min(1, S.t / introT); c.z = 1 + 0.28 * (1 - k) * (1 - k); c.tz = 1; c.x = c.tx = 180; c.y = c.ty = 300; }
    else { if (c.hold > 0) { c.hold -= dt; if (c.hold <= 0) c.tz = 1; } const e = Math.min(1, dt * (c.tz > c.z ? 13 : 5)); c.z += (c.tz - c.z) * e; c.x += (c.tx - c.x) * e; c.y += (c.ty - c.y) * e; } }
  S.kx *= Math.pow(0.0015, dt); S.ky *= Math.pow(0.0015, dt);
  for (const r of S.rings) r.t += dt; S.rings = S.rings.filter((r) => r.t < r.life);
  for (const f of S.fx) f.t += dt; S.fx = S.fx.filter((f) => f.t < f.life); S.focus = Math.max(0, S.focus - dt); if (S.showT >= 0) S.showT += dt;
  S.vig = Math.max(0, S.vig - dt * 0.8);
  if (S.rainT > 0) { S.rainT -= dt; if (S.coins.length < 240) for (let i = 0; i < 2; i++) S.coins.push({ x: Math.random() * 360, y: -14, vx: (Math.random() - 0.5) * 40, vy: 160 + Math.random() * 240, t: 0, life: 1.5, spin: Math.random() * 6 }); }
  if (S.later.length) { const due = S.later.filter((l) => S.t >= l.at); S.later = S.later.filter((l) => S.t < l.at); for (const l of due) l.fn(); }
  for (const st of S.stamps) st.t += dt; S.stamps = S.stamps.filter((st) => st.t < st.life);
  for (const c of S.coins) { c.t += dt; c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 640 * dt; c.spin += dt * 12; } S.coins = S.coins.filter((c) => c.t < c.life);
  for (const c of S.conf) { c.t += dt; c.x += c.vx * dt + Math.sin(c.t * 4 + c.r) * 0.6; c.y += c.vy * dt; c.r += c.vr * dt; } S.conf = S.conf.filter((c) => c.y < 680);
  S.raysT = Math.max(0, S.raysT - dt); S.speedT = Math.max(0, S.speedT - dt);
  for (const f of S.floats) f.t += dt; S.floats = S.floats.filter((f) => f.t < f.life);
  for (const p of S.parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt; } S.parts = S.parts.filter((p) => p.t < p.life);
  for (const p of S.pops) p.t += dt; S.pops = S.pops.filter((p) => p.t < p.life);
  S.shakeT = Math.max(0, S.shakeT - dt); S.flashT = Math.max(0, S.flashT - dt);
}

// ── 그리기 ──
const introOut = () => { const d = SCENE.introDur || 1.5; return S.t > d - 0.3 ? Math.max(0, (d - S.t) / 0.3) : 1; };
function render() {
  // 시작 화면은 뒤 장면이 거의 안 보이니 한 번만 그려 작은 사진으로 깔아 둔다
  if (S.phase === 'intro' && artReady && introOut() === 1) {
    if (!S.shot) { drawScene(); S.shot = document.createElement('canvas'); S.shot.width = 270; S.shot.height = 480; S.shot.getContext('2d').drawImage(cv, 0, 0, 270, 480); }
    ctx.drawImage(S.shot, 0, 0, W, H); drawIntro(); return;
  }
  drawScene();
  if (S.phase === 'intro') drawIntro();
  if (S.phase === 'end') drawEnd();
  if (!artReady) G.text('불러오는 중…', W / 2, H / 2, { size: 16, color: '#e4b657' });
}
function drawScene() {
  ctx.save();
  ctx.fillStyle = '#0f1a33'; ctx.fillRect(0, 0, W, H);
  if (S.shakeT > 0) ctx.translate((Math.random() - 0.5) * S.shakeA * 2, (Math.random() - 0.5) * S.shakeA * 2);
  if (S.punch > 0) { const k = 1 + S.punch; ctx.translate(180, 300); ctx.scale(k, k); ctx.translate(-180, -300); }
  { const c = S.cam, k = Math.max(c.z, 1 + (Math.abs(S.kx) + Math.abs(S.ky)) / 150); if (k > 1.001) { ctx.translate(c.x, c.y); ctx.scale(k, k); ctx.translate(-c.x, -c.y); } if (S.kx || S.ky) ctx.translate(S.kx, S.ky); }
  if (SCENE.draw) SCENE.draw(G, ctx);
  if (S.focus > 0) {   // 절정 집중 — 둘레를 눌러 겹친 글자 · 막대가 뒤로 물러난다
    const a = Math.min(1, S.focus * 2.5) * 0.72, g = ctx.createRadialGradient(S.focusX, S.focusY, 70, S.focusX, S.focusY, 330); g.addColorStop(0, 'rgba(12,16,40,0)'); g.addColorStop(1, `rgba(12,16,40,${a})`);
    ctx.fillStyle = g; ctx.fillRect(-60, -60, W + 120, H + 120);
  }
  if (S.raysT > 0) {   // 빛살 — 더하기 합성으로 빛나게
    G.beams(S.raysX, S.raysY, 480, S.raysC, Math.min(1, S.raysT) * 0.42, 0.8, 14, true);
  }
  if (S.showT >= 0 && S.phase !== 'end') {   // 얻은 것을 앞으로 — 어두운 동그라미 위에 빛살, 그 위에 보상 그림
    const [x, y, z] = SCENE.show, p = prizeOf(), tone = TONES[p.tone] || TONES.gold, q = Math.min(1, S.showT / 0.3), b = q < 1 ? 1 + 2.4 * Math.pow(q - 1, 3) + 1.4 * Math.pow(q - 1, 2) : 1 + Math.sin(S.showT * 4) * 0.02, r = z * 0.95;
    const g = ctx.createRadialGradient(x, y, r * 0.3, x, y, r); g.addColorStop(0, 'rgba(30,16,66,.86)'); g.addColorStop(0.6, 'rgba(24,14,56,.6)'); g.addColorStop(1, 'rgba(20,12,48,0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    G.beams(x, y, r * 1.25, tone, 0.75, 0.7, 12);
    drawPrize(p, x, y, z * Math.max(0.05, b)); G.twinkle(x, y, z * 0.62, z * 0.55, 9);
  }
  if (S.speedT > 0) {   // 집중선
    ctx.save(); ctx.globalAlpha = Math.min(1, S.speedT * 1.5) * 0.55; ctx.strokeStyle = '#fff'; ctx.lineCap = 'round';
    for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2 + S.t * 3, r0 = 150 + ((i * 37 + S.t * 900) % 120), r1 = r0 + 90; ctx.lineWidth = 2 + (i % 3); ctx.beginPath(); ctx.moveTo(180 + Math.cos(a) * r0, 300 + Math.sin(a) * r0 * 1.4); ctx.lineTo(180 + Math.cos(a) * r1, 300 + Math.sin(a) * r1 * 1.4); ctx.stroke(); }
    ctx.restore();
  }
  for (const f of S.fx) {   // 폭발 · 베기 그림
    const n = f.kind === 'boom' ? 5 : 4, i = Math.min(n - 1, Math.floor((f.t / f.life) * n));
    G.sprite(`fx:${f.kind}:${i}`, f.x, f.y, { s: f.s, rot: f.rot, flip: f.flip, ay: 0.5 });
  }
  for (const r of S.rings) {   // 충격파
    const k = r.t / r.life, e = 1 - (1 - k) * (1 - k);
    ctx.save(); ctx.globalAlpha = (1 - k) * 0.9; ctx.strokeStyle = r.color; ctx.lineWidth = Math.max(1, 12 * (1 - k)); ctx.beginPath(); ctx.arc(r.x, r.y, 8 + r.r * e, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }
  for (const c of S.coins) {   // 금화 — 돌며 반짝
    const a = c.t > c.life - 0.25 ? (c.life - c.t) / 0.25 : 1;
    G.sprite(`coin:${Math.floor(c.spin * 0.9) % 6}`, c.x, c.y, { s: 1.15, ay: 0.5, alpha: Math.max(0, a) });
  }
  for (const p of S.parts) {   // 도트 조각 — 네모, 여섯에 하나는 반짝이
    const a = 1 - p.t / p.life;
    if (p.star) { G.sprite(`ui:star${a > 0.6 ? 2 : a > 0.3 ? 1 : 0}`, p.x, p.y, { s: 1.1, ay: 0.5, alpha: a }); continue; }
    ctx.globalAlpha = a; ctx.fillStyle = p.c; const q = Math.max(2, Math.round(p.r * 1.5)); ctx.fillRect(Math.round(p.x - q / 2), Math.round(p.y - q / 2), q, q);
  }
  ctx.globalAlpha = 1;
  for (const f of S.floats) {
    const k = f.t / f.life, big = f.size >= 24;
    // 큰 숫자(치명)는 1.7배로 튀어나왔다 줄고 살짝 기운다 · 작은 숫자는 옆으로 퍼진다
    const pop = 1.18 * (big ? (k < 0.12 ? 0.6 + k * 10 : k < 0.25 ? 1.8 - (k - 0.12) * 6 : 1) : (k < 0.15 ? 0.7 + k * 2 : 1));
    const half = f.s.length * f.size * 0.31, fx0 = Math.max(half + 6, Math.min(W - half - 6, f.x));   // 큰 숫자가 화면 옆으로 잘리지 않게
    ctx.save(); ctx.translate((half * 2 < W - 12 ? fx0 : f.x) + (big ? 0 : Math.sin(f.t * 9) * 2), f.y - k * (big ? 30 : 52)); if (big) ctx.rotate(-0.08);
    const fa = k > 0.7 ? Math.max(0, (1 - k) / 0.3) : 1, gold = GOLDS.has(f.color);
    if (!((gold || f.color === '#fff' || f.color === '#ffffff' || f.color === '#cbd5e1') && G.num(f.s, 0, 0, f.size * pop * 1.05, { silver: !gold, alpha: fa }))) G.text(f.s, 0, 0, { size: f.size * pop, color: f.color, stroke: '#0e1730', sw: big ? 8 : 5, alpha: fa });
    ctx.restore();
  }
  ctx.restore();
  for (const c of S.conf) { ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.r); ctx.fillStyle = c.c; ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h * Math.abs(Math.cos(c.r * 1.3))); ctx.restore(); }
  if (SCENE.drawTop && S.phase !== 'end') SCENE.drawTop(G, ctx);   // 빛살 · 금화 위에 얹을 큰 숫자(화면 기준)
  for (const st of S.stamps) {   // 도장 — 2.6배에서 쾅 · 흔들 · 사라짐
    const k = st.t / st.life, sc = k < 0.12 ? 3.2 - (k / 0.12) * 2.2 : 1 + Math.sin(st.t * 20) * 0.02, a = k > 0.8 ? (1 - k) / 0.2 : Math.min(1, k * 10);
    ctx.save(); ctx.font = `900 58px ${FONT}`; const fit = Math.min(1, 336 / Math.max(1, ctx.measureText(st.text).width)); ctx.restore();   // 길면 화면에 맞춘다
    ctx.save(); ctx.globalAlpha = a; ctx.translate(180, st.y); ctx.rotate(st.rot); ctx.scale(sc * fit, sc * fit);
    if (!(GOLDS.has(st.color) && G.num(st.text, 0, 0, 64 / fit, { max: 330 / fit }))) G.text(st.text, 0, 0, { size: 58, color: st.color, stroke: '#0e1730', sw: 14, grad: GOLDS.has(st.color), bake: true });
    ctx.restore();
  }
  if (S.vig > 0.01) {   // 가장자리 빛
    const g = ctx.createRadialGradient(180, 320, 170, 180, 320, 420); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, S.vigC);
    ctx.save(); ctx.globalAlpha = Math.min(1, S.vig); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
  }
  drawHud();
  for (const p of S.pops) drawPop(p);
  if (S.hint && S.phase === 'play') drawHint(S.hint);
  if (S.flashT > 0) { ctx.globalAlpha = 0.4 * Math.pow(S.flashT / S.flashD, 1.4);   // 바로 옅어진다 — 화면이 하얗게 붙어 있지 않게
    ctx.fillStyle = S.flashC; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
}
/** 앱 아이콘 메달 — 둥글게 잘라 금테를 두르고 빛이 한 번씩 돈다 */
function medal(x, y, r) {
  const im = IMG.logo; if (!im) return;
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = '#14203d'; ctx.fill(); ctx.clip();
  const w = r * 2.5; ctx.drawImage(im.img, x - w / 2, y - w * 0.46, w, w);
  const p = (S.t % 2.6) / 0.6; if (p < 1) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.55; ctx.translate(x - r * 1.6 + p * r * 3.2, y); ctx.rotate(0.5); ctx.fillStyle = '#fff6cf'; ctx.fillRect(-r * 0.22, -r * 1.6, r * 0.44, r * 3.2); }
  ctx.restore();
  const g = ctx.createLinearGradient(x - r, y - r, x + r, y + r); g.addColorStop(0, '#fff0a6'); g.addColorStop(0.5, '#e4b657'); g.addColorStop(1, '#8f5a14');
  ctx.save(); ctx.lineWidth = Math.max(2, r * 0.14); ctx.strokeStyle = '#0e1730'; ctx.beginPath(); ctx.arc(x, y, r + 1, 0, Math.PI * 2); ctx.stroke(); ctx.strokeStyle = g; ctx.beginPath(); ctx.arc(x, y, r - 0.5, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
}
/** 이 편의 보상 그림 — 장면이 prize: { k | ks, anim, name, tag, tone, s, flip, foot } 로 알려 준다. 시작 화면에 먼저 크게 보여 주고, 끝 화면에서 액자에 담는다 */
const prizeOf = () => (typeof SCENE.prize === 'function' ? SCENE.prize(G) : SCENE.prize) || { k: 'logo', name: '', tone: 'gold' };
function drawPrize(p, x, y, size, o = {}) {
  const ks = p.ks || [p.anim ? `${p.k}:${p.anim[Math.floor(S.t * 5) % p.anim.length]}` : p.k], n = ks.length;
  const order = ks.map((k, i) => [k, i - (n - 1) / 2]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
  for (const [k, d] of order) {
    const im = IMG[k]; if (!im) continue;
    const z = (size / Math.max(im.w, im.h)) * (p.s || 1) * (n > 1 ? 0.74 : 1);
    const opt = { s: z, ay: 0.5, flip: p.flip, rot: n > 1 ? d * 0.16 : 0, ph: d * 0.12 };
    const px = x + d * size * (p.spread || 0.46);
    if (o.dim) G.sprite(k, px, y + Math.abs(d) * size * 0.09, { ...opt, flashA: 0.62, flashC: '#2b3350' });
    else G.shine(k, px, y + Math.abs(d) * size * 0.09, opt);
  }
}
function drawHud() {
  // 위: 브랜드 칩 + 소리 단추
  G.rr(22, 11, 152, 28, 14, 'rgba(14,23,48,.86)', '#e4b657', 2);
  medal(26, 25, 17);
  G.text('초원기사키우기', 108, 26, { size: 15, color: '#f0cf86' });
  G.rr(MUTE_BTN.x, MUTE_BTN.y, MUTE_BTN.w, MUTE_BTN.h, 10, 'rgba(14,23,48,.86)', 'rgba(228,182,87,.55)', 1.5);
  G.sprite(SND.muted ? 'ui:snd-off' : 'ui:snd-on', MUTE_BTN.x + 17, MUTE_BTN.y + 15, { ay: 0.5 });
  // 아래: 자막 판
  if (S.phase !== 'end' && S.caption) {
    G.rr(16, 586, 328, 42, 14, 'rgba(14,23,48,.86)', '#e4b657', 2);
    G.text(S.caption, 180, 607, { size: 17, color: '#fff3d0' });
  }
}
function drawPop(p) {
  const k = Math.min(1, p.t / 0.25), out = p.t > p.life - 0.3 ? (p.life - p.t) / 0.3 : 1;
  const sc = 0.8 + 0.2 * (k < 1 ? k * (2 - k) * 1.1 : 1);
  ctx.save(); ctx.globalAlpha = out; ctx.translate(180, SCENE.popY || 168); ctx.scale(sc, sc);
  const tone = p.tone === 'green' ? '#86efac' : p.tone === 'pink' ? '#fda4af' : p.tone === 'purple' ? '#d8b4fe' : '#f0cf86';
  const g = ctx.createLinearGradient(0, -50, 0, 50); g.addColorStop(0, '#2b3f74'); g.addColorStop(1, '#141f3f');
  G.rr(-144, -50, 288, 100, 14, '#0b1226'); G.rr(-141, -47, 282, 94, 12, g, '#e4b657', 3); G.rr(-135, -41, 270, 82, 8, null, 'rgba(255,240,166,.28)', 1.5);
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { ctx.save(); ctx.translate(sx * 141, sy * 47); ctx.rotate(Math.PI / 4); ctx.fillStyle = '#0b1226'; ctx.fillRect(-7, -7, 14, 14); ctx.fillStyle = '#fff0a6'; ctx.fillRect(-4.5, -4.5, 9, 9); ctx.restore(); }
  G.text(p.kicker, 0, -25, { size: 14, color: tone });
  { ctx.save(); ctx.font = `900 25px ${FONT}`; const fit = Math.min(1, 250 / Math.max(1, ctx.measureText(p.title).width)); ctx.restore(); ctx.save(); ctx.translate(0, 2); ctx.scale(fit, fit); G.text(p.title, 0, 0, { size: 25, stroke: '#0b1226', sw: 5, grad: true }); ctx.restore(); }
  if (p.detail) G.text(p.detail, 0, 29, { size: 14, color: '#dbe4fb' });
  ctx.restore();
}
function drawHint(h) {
  const k = (Math.sin(S.t * 8) + 1) / 2;
  ctx.save(); ctx.globalAlpha = 0.95;
  ctx.beginPath(); ctx.arc(h.x, h.y, 18 + k * 10, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 3; ctx.stroke();
  G.sprite('ui:hand', h.x + 12, h.y + 2 + k * 6, { ay: 0.02, ax: 0.3, s: 1.15 });
  ctx.restore();
}
function drawIntro() {
  const k = Math.min(1, S.t / 0.35), out = introOut();
  const p = prizeOf(), tone = TONES[p.tone] || TONES.gold, PY = 226;
  // 첫 화면 = 이 편에서 얻는 것을 크게. 예전엔 검은 막에 글자뿐이라 피드에서 눈에 안 띄었다(2026-12-15)
  ctx.save(); ctx.globalAlpha = out;
  ctx.drawImage(shade('intro', PY, 430, [[0, 'rgba(38,30,86,.5)'], [0.45, 'rgba(16,18,52,.82)'], [1, 'rgba(8,10,30,.95)']]), 0, 0, W, H);
  G.beams(180, PY, 400, tone, 0.62 * out, 0.55, 12);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5 * out; ctx.drawImage(glow(tone), 50, PY - 130, 260, 260); ctx.restore();
  { const q = Math.min(1, S.t / 0.32), b = q < 1 ? 1 + 2.4 * Math.pow(q - 1, 3) + 1.4 * Math.pow(q - 1, 2) : 1 + Math.sin(S.t * 5) * 0.025; drawPrize(p, 180, PY + Math.sin(S.t * 3.2) * 5, 196 * Math.max(0.05, b)); }
  G.twinkle(180, PY, 128, 108, 9);
  { const sl = k < 1 ? 2.1 - k * 1.1 : 1 + Math.sin(S.t * 9) * 0.012; ctx.translate(180, 404); ctx.scale(sl, sl); }
  const lines = SCENE.hook || [];
  lines.forEach((l, i) => {   // 길면 화면 폭에 맞춘다 — 끝 글자가 잘렸다
    const size = i === lines.length - 1 ? 46 : 33;
    ctx.save(); ctx.font = `900 ${size}px ${FONT}`; const fit = Math.min(1, 326 / Math.max(1, ctx.measureText(l).width)); ctx.restore();
    ctx.save(); ctx.translate(0, (i - (lines.length - 1) / 2) * 48); ctx.scale(fit, fit);
    G.text(l, 0, 0, { size, stroke: '#0e1730', sw: 12, grad: i === lines.length - 1, bake: true });
    ctx.restore();
  });
  ctx.restore();
}
function drawEnd() {
  const k = Math.min(1, S.endT / 0.4);
  const p = prizeOf(), tone = TONES[p.tone] || TONES.gold, PY = 142, lost = !!S.lost;
  ctx.save(); ctx.globalAlpha = 0.9 * k; ctx.drawImage(shade(lost ? 'lost' : 'end', PY, 460, [[0, lost ? '#1a2240' : '#2b2358'], [0.5, '#10183a'], [1, '#080d1f']]), 0, 0, W, H); ctx.globalAlpha = k;
  const b = (S.endT < 0.35 ? 0.4 + (S.endT / 0.35) * 0.75 : 1.15 - Math.min(0.15, (S.endT - 0.35) * 0.6)) + Math.sin(S.endT * 4) * 0.015;
  // 끝 화면 = 얻은 보상을 액자에 담아 크게. 예전엔 16편이 모두 같은 앱 아이콘이었다(2026-12-15)
  if (!lost) G.beams(180, PY, 300, tone, 0.6 * k, 0.45, 12);
  ctx.save(); ctx.translate(180, PY); ctx.scale(b, b);
  G.sprite(`ui:frame-${p.tone || 'gold'}`, 0, 0, lost ? { ay: 0.5, flashA: 0.5, flashC: '#1c2544' } : { ay: 0.5 });
  drawPrize(p, 0, p.foot ? -6 : 0, p.foot ? 158 : 112, { dim: lost });
  if (p.tag && !lost) { ctx.save(); ctx.translate(62, -62); ctx.rotate(0.16); const tw = 22 + p.tag.length * 12; G.rr(-tw / 2, -16, tw, 32, 9, '#c81e4a', '#fff0a6', 2.5); G.text(p.tag, 0, 1, { size: 19, color: '#fff', stroke: '#5b0d24', sw: 4 }); ctx.restore(); }
  ctx.restore();
  if (!lost) G.twinkle(180, PY, 118, 92, 8, 3);
  if (p.name) {   // 이름 띠
    ctx.save(); ctx.font = `900 18px ${FONT}`; const w = Math.min(300, ctx.measureText(p.name).width + 44); ctx.restore();
    const g = ctx.createLinearGradient(0, 222, 0, 252); if (lost) { g.addColorStop(0, '#5b688c'); g.addColorStop(1, '#3a4568'); } else { g.addColorStop(0, '#fff0a6'); g.addColorStop(0.5, '#f0c04e'); g.addColorStop(1, '#c98a24'); }
    ctx.fillStyle = '#0b1226'; ctx.beginPath(); ctx.moveTo(180 - w / 2 - 12, 237); ctx.lineTo(180 - w / 2, 219); ctx.lineTo(180 + w / 2, 219); ctx.lineTo(180 + w / 2 + 12, 237); ctx.lineTo(180 + w / 2, 255); ctx.lineTo(180 - w / 2, 255); ctx.fill();
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(180 - w / 2 - 8, 237); ctx.lineTo(180 - w / 2 + 1, 222); ctx.lineTo(180 + w / 2 - 1, 222); ctx.lineTo(180 + w / 2 + 8, 237); ctx.lineTo(180 + w / 2 - 1, 252); ctx.lineTo(180 - w / 2 + 1, 252); ctx.fill();
    G.text(p.name, 180, 238, { size: 18, color: lost ? '#e5ebfb' : '#3b2206' });
  }
  medal(62, 286, 19);
  G.text('초원기사키우기', 200, 287, { size: 31, stroke: '#0e1730', sw: 7, grad: true });
  if (S.lost) G.text(S.lost.title, 180, 328, { size: 27, color: '#fca5a5', stroke: '#0e1730', sw: 6 });
  (S.lost ? S.lost.lines : SCENE.endLines || []).forEach((l, i) => G.text(l, 180, (S.lost ? 370 : 334) + i * 30, { size: i === 0 ? 20 : 17, color: i === 0 ? '#fff' : '#c8d3ee' }));
  const pulse = 1 + Math.sin(S.endT * 6) * 0.04;
  ctx.save(); ctx.translate(180, CTA_BTN.y + CTA_BTN.h / 2); ctx.scale(pulse, pulse);
  G.rr(-CTA_BTN.w / 2, -CTA_BTN.h / 2, CTA_BTN.w, CTA_BTN.h, 18, '#e4b657', '#1b294c', 4);
  G.text(S.lost ? '↻ 다시 도전' : '지금 플레이  ›', 0, 2, { size: 24, color: '#14203d' });
  ctx.restore();
  const low = S.lost ? KEEP_BTN : REPLAY_BTN;
  G.rr(low.x, low.y, low.w, low.h, 12, 'rgba(255,255,255,.12)', 'rgba(255,255,255,.4)', 2);
  G.text(S.lost ? '게임에서 해 보기  ›' : '↻ 다시 하기', 180, low.y + low.h / 2, { size: 15, color: '#fff' });
  ctx.restore();
}

// ── 입력 ──
const inRect = (p, r, pad = 0) => p.x >= r.x - pad && p.x <= r.x + r.w + pad && p.y >= r.y - pad && p.y <= r.y + r.h + pad;
const toLogical = (e) => ({ x: (e.clientX - offX) / scale, y: (e.clientY - offY) / scale });
let gesture = null;
cv.addEventListener('pointerdown', (e) => {
  e.preventDefault(); SND.init();
  const p = toLogical(e);
  gesture = { x: e.clientX, y: e.clientY, t: performance.now(), handled: false };
  if (inRect(p, MUTE_BTN, 4)) { SND.setMuted(!SND.muted); gesture.handled = true; return; }
  if (S.phase === 'end') {
    gesture.handled = true;
    if (S.endT < 0.5) return;
    if (S.lost) { if (inRect(p, CTA_BTN, 6)) { emit('replay'); reset(); return; } if (inRect(p, KEEP_BTN, 8)) openStore(); return; }
    if (inRect(p, CTA_BTN, 6)) { openStore(); return; }
    if (inRect(p, REPLAY_BTN, 8)) { emit('replay'); reset(); return; }
    return;
  }
  if (S.phase === 'intro') { S.phase = 'play'; S.pt = 0; }
  if (S.phase !== 'play') return;
  lastInput = S.pt; G.started();
  if (SCENE.onTap) { const used = SCENE.onTap(G, p.x, p.y); gesture.handled = used !== false; }
});
window.addEventListener('pointermove', (e) => {
  if (!gesture || S.phase !== 'play' || !SCENE.onDrag) return;
  const p = toLogical(e); lastInput = S.pt; if (SCENE.onDrag(G, p.x, p.y) !== false) gesture.handled = true;
});
window.addEventListener('pointerup', (e) => {
  const g = gesture; gesture = null;
  if (g && S.phase === 'play' && SCENE.onRelease) { const p = toLogical(e); SCENE.onRelease(G, p.x, p.y); }
  if (!g || g.handled) return;
  const dy = e.clientY - g.y, dx = e.clientX - g.x;
  if (Math.abs(dy) > 70 && Math.abs(dy) > 2 * Math.abs(dx) && performance.now() - g.t < 600) emit('swipe', { dir: dy < 0 ? 'next' : 'prev' });
});
window.addEventListener('wheel', (e) => { if (EMBEDDED) emit('wheel', { dy: e.deltaY }); }, { passive: true });
window.addEventListener('keydown', (e) => {
  if (EMBEDDED && /^(ArrowUp|ArrowDown|PageUp|PageDown)$/.test(e.key)) { emit('key', { key: e.key }); return; }
  keyPress(e.key);
});
function keyPress(key) {
  if (key !== ' ' && key !== 'Control' && key !== 'z' && key !== 'Z') return;
  SND.init();
  if (S.phase === 'intro') { S.phase = 'play'; S.pt = 0; }
  if (S.phase !== 'play' || !SCENE.onKey) return;
  lastInput = S.pt; G.started(); SCENE.onKey(G, key);
}
window.addEventListener('message', (e) => {
  const d = e.data; if (!d || typeof d.replayform !== 'string') return;
  if (d.replayform === 'pause') { paused = true; if (SND.ctx) SND.ctx.suspend(); }
  else if (d.replayform === 'resume') { paused = false; last = performance.now(); if (SND.ctx) SND.ctx.resume(); }
  else if (d.replayform === 'restart') { reset(); paused = false; last = performance.now(); }
  else if (d.replayform === 'mute') SND.setMuted(!!d.on);
  else if (d.replayform === 'key' && d.type !== 'up' && typeof d.key === 'string') keyPress(d.key);
});
document.addEventListener('visibilitychange', () => { if (SND.ctx) { if (document.hidden) SND.ctx.suspend(); else if (!paused) SND.ctx.resume(); } });
function openStore() {
  emit('cta');
  const url = SCENE.ctaUrl || 'https://ccommit-dev.github.io/baram-bullets/game/';
  try { if (window.mraid && typeof window.mraid.open === 'function') { window.mraid.open(url); return; } } catch (err) { /* 아래로 */ }
  window.open(url, '_blank', 'noopener');
}

// ── 검사용 ──
window.__rf = {
  scene: SCENE.id,
  state: () => Object.assign({ paused, embedded: EMBEDDED, phase: S.phase, t: +S.t.toFixed(2), pt: +S.pt.toFixed(2), endT: +S.endT.toFixed(2), started: S.started, art: artReady && warmed, lost: !!S.lost }, SCENE.debug ? SCENE.debug(G) : {}),
  step: (sec) => { for (let i = 0, n = Math.round(sec * 60); i < n; i++) update(1 / 60); render(); return window.__rf.state(); },
  tap: (x, y) => { if (S.phase === 'intro') { S.phase = 'play'; S.pt = 0; } lastInput = S.pt; G.started(); return SCENE.onTap ? SCENE.onTap(G, x, y) : null; },
  drag: (x, y) => { lastInput = S.pt; return SCENE.onDrag ? SCENE.onDrag(G, x, y) : null; },
  release: (x, y) => { lastInput = S.pt; return SCENE.onRelease ? SCENE.onRelease(G, x, y) : null; },
  restart: () => reset(),
};

reset(); resize();
window.addEventListener('resize', resize);
let last = performance.now(), slow = 0, seen = 0;
function frame(now) {
  const gap = now - last, dt = Math.max(0, Math.min(0.05, gap / 1000)); last = now;
  if (!paused) {
    update(dt);
    // 느린 폰은 해상도를 한 단 낮춘다(3배 → 2배) — 첫 40프레임 가운데 절반이 26ms 를 넘으면 한 번만
    if (maxDpr > 2 && seen < 40) { seen++; if (gap > 26) slow++; if (seen === 40 && slow >= 20) { maxDpr = 2; resize(); } }
  }
  if (!paused || dirty) { dirty = !artReady; render(); }   // 멈춘 릴스(피드의 이웃)는 같은 그림을 다시 그리지 않는다
  requestAnimationFrame(frame);
}
// 첫 그리기는 그림 풀기 · 글자 굽기로 느리다 — 시작 화면과 보상 글자를 몇 번 미리 그려 데운 뒤에 시작한다(그동안 피드는 표지를 보여 준다)
let warmed = false;   // 데우기가 끝나면 처음으로 되돌리니, 밖(검사 · 표지 촬영)에는 그 뒤에야 준비됐다고 알린다
function warm(done) {
  const t0 = performance.now(); let n = 0, prev = t0; cv.style.opacity = '0.01'; S.t = 0.6;
  if (SCENE.climaxStamp) G.text(SCENE.climaxStamp, 180, 300, { size: 58, stroke: '#0e1730', sw: 14, grad: true });
  const tick = () => { const now = performance.now(), gap = now - prev; prev = now; S.shot = null; render(); n++; if (n < 2 || (gap > 40 && now - t0 < 500)) requestAnimationFrame(tick); else { cv.style.opacity = ''; reset(); warmed = true; done(); } };
  requestAnimationFrame(tick);
}
loadArt().then(() => warm(() => { last = performance.now(); requestAnimationFrame(frame); emit('ready'); if (!EMBEDDED) paused = false; }));
})();
