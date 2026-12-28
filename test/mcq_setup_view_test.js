/**
 * Setup-screen renderer tests for mode and count callbacks.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { renderMcqSetupView, renderMcqStorageWarning } from "../src/ui/mcq_setup_view.js";
import { mcqStudyHistoryLabel } from "../src/ui/mcq_study_view.js";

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
  prepend(node) { this.children.unshift(node); return node; }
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

test("standalone MCQ Study is untimed while standalone Exam retains its timer", () => {
  withDocument(() => {
    let studyBatch = 10;
    let started = false;
    const timerModes = [];
    const context = {
      mode: "study",
      sets: [{ id: "set-a", title: "Set A" }],
      totalAvailable: 20,
      totalEncountered: 5,
      notEncountered: 15,
      getSelectedQuestionCount: () => studyBatch,
      getBatchSteps: max => [1, 5, 10, max],
      getSetMax: () => 20,
      studyBatchSize: 10,
      setStudyBatchSize: value => { studyBatch = value; },
      getSetCount: () => 3,
      setSetCount: () => {},
      getTimerSeconds: mode => { timerModes.push(mode); return mode === "exam" ? 120 : 0; },
      setTimerSeconds: () => {},
      onModeChange: () => {},
      onStart: () => { started = true; }
    };
    const studyStage = new Element("div");
    renderMcqSetupView(studyStage, context);
    const studyElements = flatten(studyStage);
    assert.ok(studyElements.some(element => element.textContent.includes("Quiz Setup")));
    const subtitle = studyElements.find(element => element.className === "mcq-setup-subtitle");
    assert.ok(subtitle);
    assert.match(subtitle.textContent, /5 with recorded history/);
    assert.match(subtitle.textContent, /15 not yet encountered/);
    assert.doesNotMatch(subtitle.textContent, /mastery|%/i);
    assert.equal(studyElements.some(element => element.className?.includes("mcq-timer-input")), false);
    const start = studyElements.find(element => element.className?.includes("btn-generate-next"));
    assert.ok(start);
    start.click();
    assert.equal(started, true);
    const countPills = studyElements.filter(element => element.className?.includes("mcq-count-pill"));
    assert.ok(countPills.length > 1);
    countPills[1].click();
    assert.equal(studyBatch, 5);

    const examStage = new Element("div");
    renderMcqSetupView(examStage, { ...context, mode: "exam" });
    const examElements = flatten(examStage);
    const timerInput = examElements.find(element => element.className?.includes("mcq-timer-input"));
    assert.ok(timerInput);
    assert.equal(timerInput.value, "2:00");
    const examCard = examElements.find(element => element.className?.includes("mcq-mode-card") && element.textContent.includes("Exam Mode"));
    const studyCard = examElements.find(element => element.className?.includes("mcq-mode-card") && element.textContent.includes("Study Mode"));
    assert.ok(examCard);
    assert.ok(studyCard);
    assert.match(examCard.textContent, /adaptive practice only/i);
    assert.match(examCard.textContent, /not a standardized or validated competence assessment/i);
    assert.match(studyCard.textContent, /instant feedback/i);
    assert.ok(timerModes.length > 0);
    assert.ok(timerModes.every(mode => mode === "exam"));
  });
});


test("MCQ question-history labels do not present selection heuristics as mastery", () => {
  assert.equal(mcqStudyHistoryLabel(0), "Fresh");
  assert.equal(mcqStudyHistoryLabel(1), "Previously encountered");
  assert.equal(mcqStudyHistoryLabel(12), "Previously encountered");
  assert.doesNotMatch(mcqStudyHistoryLabel(12), /mastery|%/i);
});


test("MCQ storage integrity failures are announced accessibly", () => {
  withDocument(() => {
    const stage = new Element("div");
    const issue = "Saved MCQ event history failed integrity validation. The original local data has been preserved.";
    renderMcqStorageWarning(stage, issue);
    assert.equal(stage.children.length, 1);
    assert.equal(stage.children[0].className, "mcq-storage-warning");
    assert.equal(stage.children[0].getAttribute("role"), "alert");
    assert.equal(stage.children[0].getAttribute("aria-live"), "assertive");
    assert.equal(stage.children[0].textContent, issue);
    renderMcqStorageWarning(stage, null);
    assert.equal(stage.children.length, 1);
  });
});
