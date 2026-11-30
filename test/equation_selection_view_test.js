import test from "node:test";
import assert from "node:assert/strict";
import { renderEquationSelectionView } from "../src/ui/equation_selection_view.js";

class FakeClassList {
  constructor() { this.values = new Set(); }
  add(value) { this.values.add(value); }
  remove(value) { this.values.delete(value); }
  contains(value) { return this.values.has(value); }
}

class FakeElement {
  constructor(tagName = "div") {
    this.tagName = tagName;
    this.children = [];
    this.dataset = {};
    this.attributes = {};
    this.listeners = {};
    this.classList = new FakeClassList();
    this.disabled = false;
    this.textContent = "";
    this.className = "";
  }
  appendChild(child) { this.children.push(child); return child; }
  replaceChildren(...children) { this.children = [...children]; }
  setAttribute(name, value) { this.attributes[name] = value; }
  addEventListener(name, callback) { this.listeners[name] = callback; }
  click() { if (!this.disabled) this.listeners.click?.(); }
  querySelectorAll(selector) {
    if (selector === "button") return this.children.filter(child => child.tagName === "button");
    return [];
  }
  querySelector(selector) {
    const match = selector.match(/data-equation-id="([^"]+)"/);
    return match
      ? this.children.find(child => child.dataset.equationId === match[1]) || null
      : null;
  }
}

const relations = [
  { id: "eq-x", masteryId: "x-sum", nodes: ["x", "a", "b"], baseFormula: "x = a + b" },
  { id: "eq-y", masteryId: "y-product", nodes: ["y", "x", "c"], baseFormula: "y = x * c" }
];

function setupDom(t) {
  const prior = globalThis.document;
  globalThis.document = { createElement: tag => new FakeElement(tag) };
  t.after(() => {
    if (prior === undefined) delete globalThis.document;
    else globalThis.document = prior;
  });
}

test("equation identification accepts a valid multi-step path and records weighted evidence callbacks", t => {
  setupDom(t);
  const root = new FakeElement();
  const attempts = [];
  const completions = [];
  const view = renderEquationSelectionView(root, {
    givens: ["a", "b", "c"],
    targets: ["y"],
    relations,
    varsDb: {}
  }, {
    activityId: "session-a:activity-2",
    onAttempt: attempt => attempts.push(attempt),
    onComplete: result => completions.push(result)
  });

  const candidates = root.children.find(child => child.className === "equation-selection-candidates");
  const first = candidates.children.find(child => child.dataset.equationId === "eq-x");
  const second = candidates.children.find(child => child.dataset.equationId === "eq-y");
  first.click();
  assert.deepEqual(view.getSelectedEquationIds(), ["eq-x"]);
  assert.equal(view.isComplete(), false);
  second.click();

  assert.equal(view.isComplete(), true);
  assert.deepEqual(view.getSelectedEquationIds(), ["eq-x", "eq-y"]);
  assert.equal(completions.length, 1);
  assert.deepEqual(completions[0].contributingMasteryIds, ["x-sum", "y-product"]);
  assert.deepEqual(attempts.map(item => [item.masteryId, item.success]), [
    ["x-sum", true],
    ["y-product", true]
  ]);
  assert.ok(attempts.every(item => item.eventId.startsWith("session-a:activity-2:")));
});

test("equation identification rejects out-of-order choices and allows undo", t => {
  setupDom(t);
  const root = new FakeElement();
  const attempts = [];
  const view = renderEquationSelectionView(root, {
    givens: ["a", "b", "c"],
    targets: ["y"],
    relations,
    varsDb: {}
  }, { onAttempt: attempt => attempts.push(attempt) });

  const candidates = root.children.find(child => child.className === "equation-selection-candidates");
  const first = candidates.children.find(child => child.dataset.equationId === "eq-x");
  const second = candidates.children.find(child => child.dataset.equationId === "eq-y");
  second.click();
  assert.deepEqual(view.getSelectedEquationIds(), []);
  assert.equal(attempts[0].success, false);

  first.click();
  assert.deepEqual(view.getSelectedEquationIds(), ["eq-x"]);
  const controls = root.children.find(child => child.className === "equation-selection-controls");
  controls.children[0].click();
  assert.deepEqual(view.getSelectedEquationIds(), []);
  assert.equal(first.disabled, false);
});
