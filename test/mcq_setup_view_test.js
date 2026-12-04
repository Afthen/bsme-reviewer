/**
 * Setup-screen renderer tests for mode and count callbacks.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { renderMcqSetupView } from "../src/ui/mcq_setup_view.js";

class Element {
  constructor(tag) {
    this.tagName = tag;
    this.style = {};
    this.children = [];
    this.listeners = {};
    this.classList = {
      add() {},
      remove() {},
      toggle() {}
    };
    this.attributes = {};
    this.value = "";
  }
  set className(value) { this._className = value; }
  get className() { return this._className || ""; }
  set textContent(value) { this._textContent = String(value); this.children = []; }
  get textContent() { return (this._textContent || "") + this.children.map(child => child.textContent).join(""); }
  set innerHTML(value) { this._innerHTML = value; }
  append(...nodes) { nodes.forEach(node => this.appendChild(node)); }
  appendChild(node) { this.children.push(node); return node; }
  addEventListener(type, callback) {
    (this.listeners[type] ||= []).push(callback);
  }
  setAttribute(name, value) { this.attributes[name] = value; }
  getAttribute(name) { return this.attributes[name] ?? null; }
  focus() { this.focused = true; }
  click() { for (const callback of this.listeners.click || []) callback({ target: this }); }
  querySelectorAll(selector) {
    if (selector === '[role="tab"]') return this.children.filter(child => child.attributes.role === "tab");
    return [];
  }
}
function withDocument(run) {
  const previous = globalThis.document;
  globalThis.document = { createElement: tag => new Element(tag) };
  try { return run(); }
  finally {
    if (previous === undefined) delete globalThis.document;
    else globalThis.document = previous;
  }
}
function flatten(root) {
  return [root, ...root.children.flatMap(flatten)];
}

test("setup renderer emits MCQ mode, question count, and start through callbacks", () => {
  withDocument(() => {
    const stage = new Element("div");
    let selectedMode = null;
    let started = false;
    let studyBatch = 10;
    let setCount = 3;
    let timer = 120;
    const context = {
      mode: "study",
      sets: [{ id: "set-a", title: "Set A" }],
      totalAvailable: 20,
      totalSeen: 5,
      averageMasteryPercent: 42,
      unseen: 15,
      getSelectedQuestionCount: () => studyBatch,
      getBatchSteps: max => [1, 5, 10, max],
      getSetMax: () => 20,
      studyBatchSize: 10,
      setStudyBatchSize: value => { studyBatch = value; },
      getSetCount: () => setCount,
      setSetCount: (_, value) => { setCount = value; },
      getTimerSeconds: () => timer,
      setTimerSeconds: (_, value) => { timer = value; },
      onModeChange: value => { selectedMode = value; },
      onStart: () => { started = true; }
    };
    renderMcqSetupView(stage, context);
    const elements = flatten(stage);
    assert.ok(elements.some(element => element.textContent.includes("Quiz Setup")));
    const modeCards = elements.filter(element =>
      element.className?.split(/\s+/).includes("mcq-mode-card")
    );
    const modeTabs = elements.find(element => element.attributes.role === "tablist");
    assert.equal(modeCards.length, 2);
    assert.equal(modeTabs.attributes["aria-label"], "Multiple-choice mode");
    assert.deepEqual(modeCards.map(tab => tab.attributes.role), ["tab", "tab"]);
    assert.equal(modeCards.filter(tab => tab.attributes["aria-selected"] === "true").length, 1);
    let prevented = false;
    modeTabs.listeners.keydown[0]({
      target: modeCards[0],
      key: "ArrowRight",
      preventDefault() { prevented = true; }
    });
    assert.equal(prevented, true);
    assert.equal(modeCards[1].focused, true);
    assert.equal(selectedMode, "exam");
    const start = elements.find(element => element.textContent === "Start Study Session");
    start.listeners.click[0]();
    assert.equal(started, true);
    const countPills = elements.filter(element => element.className?.includes("mcq-count-pill"));
    assert.ok(countPills.length > 0);
    countPills[1].listeners.click[0]();
    assert.equal(studyBatch, 5);
    const timerInput = elements.find(element => element.className?.includes("mcq-timer-input"));
    assert.ok(timerInput);
    assert.equal(timerInput.value, "2:00");
  });
});
