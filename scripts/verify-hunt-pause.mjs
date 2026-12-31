// 알림 · 돌발 퀘스트 · 긴급 의뢰는 전투를 멈추지 않지만, 다른 자동 팝업이 겹치면 안 된다.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";

const source = readFileSync(new URL("../src/titans/huntPause.ts", import.meta.url), "utf8");
const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
let elements = [], time = 1000, nextTimer = 0;
const timers = new Map();
const window = { setTimeout(fn, delay) { const id = ++nextTimer; timers.set(id, { fn, at: time + delay }); return id; } };
const document = {
  querySelectorAll(selector) {
    return elements.filter((el) =>
      (selector.includes('[role="dialog"][data-hunt-live]') && el.live) || el.modal || el.pause,
    );
  },
};
const context = { exports: {}, document, window, Date: { now: () => time } };
vm.runInNewContext(code, context);
const { huntBlocked, screenOccupied, whenScreenFree } = context.exports;
const item = ({ live = false, modal = false, pause = false, home = false, visible = true } = {}) => ({
  live, modal, pause, children: [],
  hasAttribute: (attr) => (attr === "data-hunt-live" && live) || (attr === "data-home" && home),
  getClientRects: () => (visible ? [1] : []),
});
const advance = (ms) => {
  const end = time + ms;
  while (true) {
    const due = [...timers.entries()].filter(([, t]) => t.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
    if (!due) break;
    time = due[1].at;
    timers.delete(due[0]);
    due[1].fn();
  }
  time = end;
};

elements = [item({ live: true, modal: true })];
assert.equal(huntBlocked(), false, "긴급 의뢰 창에서도 전투가 진행된다");
assert.equal(screenOccupied(), true, "긴급 의뢰 위로 다른 팝업이 뜨지 않는다");
let opened = 0;
whenScreenFree(() => opened++, 0);
advance(1600);
assert.equal(opened, 0, "열린 의뢰가 있는 동안 자동 팝업 대기");
elements = [];
advance(1000);
assert.equal(opened, 1, "의뢰를 닫고 화면이 비면 자동 팝업 표시");
elements = [item({ live: true })];
assert.equal(huntBlocked(), false, "알림/돌발 퀘스트에서도 전투 진행");
assert.equal(screenOccupied(), true, "알림/돌발 퀘스트 위로 자동 팝업 대기");
elements = [item({ live: true, home: true, pause: true })];
assert.equal(huntBlocked(), false, "목장에서도 전투 진행");
assert.equal(screenOccupied(true), false, "목장(data-home) 위에는 귀환 정산 팝업 허용");
elements = [item({ modal: true })];
assert.equal(huntBlocked(), true, "일반 전면 창은 전투를 멈춘다");
elements = [item({ modal: true, visible: false })];
assert.equal(huntBlocked(), false, "숨겨진 창은 무시한다");
elements = [item({ live: true, modal: true }), item({ pause: true })];
assert.equal(huntBlocked(), true, "전투 유지 창과 별도의 일시정지 창이 겹치면 일시정지한다");
console.log("ALL PASS: 전투 유지 창과 자동 팝업 대기 분리");
