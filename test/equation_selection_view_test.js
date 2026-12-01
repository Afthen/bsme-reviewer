import test from "node:test";
import assert from "node:assert/strict";
import { renderEquationSelectionView } from "../src/ui/equation_selection_view.js";

class FakeClassList {
  constructor() { this.values = new Set(); }
  add(value) { this.values.add(value); }
  remove(value) { this.values.delete(value); }
  contains(value) { return this.values.has(value); }
  toggle(value, force) {
    const next = force === undefined ? !this.values.has(value) : Boolean(force);
    if (next) this.values.add(value);
    else this.values.delete(value);
    return next;
  }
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
    if (match) return this.children.find(child => child.dataset.equationId === match[1]) || null;
    if (selector === ".equation-selection-option-state") {
      return this.children.find(child => child.className === "equation-selection-option-state") || null;
    }
    return null;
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
  assert.equal(second.disabled, true, "downstream equation is locked before its prerequisite");
  second.click();
  assert.deepEqual(view.getSelectedEquationIds(), []);
  assert.deepEqual(attempts, []);

  first.click();
  assert.deepEqual(view.getSelectedEquationIds(), ["eq-x"]);
  assert.equal(second.disabled, false, "downstream equation unlocks when its DAG prerequisite is selected");
  const controls = root.children.find(child => child.className === "equation-selection-controls");
  controls.children[0].click();
  assert.deepEqual(view.getSelectedEquationIds(), []);
  assert.equal(first.disabled, false);
  assert.equal(second.disabled, true, "undo relocks downstream equations");
});


test("equation formulas use explicit KaTeX rendering when the renderer is available", t => {
  setupDom(t);
  const priorWindow = globalThis.window;
  const rendered = [];
  globalThis.window = {
    katex: {
      render(source, element, options) {
        rendered.push({ source, options });
        element.innerHTML = `<span class="katex">${source}</span>`;
      }
    }
  };
  t.after(() => {
    if (priorWindow === undefined) delete globalThis.window;
    else globalThis.window = priorWindow;
  });
  const root = new FakeElement();
  renderEquationSelectionView(root, {
    givens: ["a", "b", "c"],
    targets: ["y"],
    relations,
    varsDb: {}
  });
  assert.ok(rendered.some(item => item.source === "x = a + b"));
  assert.ok(rendered.some(item => item.source === "y = x * c"));
  assert.ok(rendered.every(item => item.options.throwOnError === false));
});


test("equation identification keeps readable math source when KaTeX is unavailable", t => {
  setupDom(t);
  const priorWindow = globalThis.window;
  delete globalThis.window;
  t.after(() => {
    if (priorWindow === undefined) delete globalThis.window;
    else globalThis.window = priorWindow;
  });
  const root = new FakeElement();
  renderEquationSelectionView(root, {
    givens: ["a", "b", "c"],
    targets: ["y"],
    relations,
    varsDb: {}
  });
  const candidates = root.children.find(child => child.className === "equation-selection-candidates");
  const first = candidates.children.find(child => child.dataset.equationId === "eq-x");
  const formula = first.children.find(child => child.className === "equation-selection-formula");
  assert.equal(formula.dataset.mathFallback, "true");
  assert.equal(formula.textContent, "$x = a + b$");
});


test("equation IDs are handled as opaque identities rather than interpolated CSS selectors", t => {
  setupDom(t);
  const root = new FakeElement();
  const opaqueId = 'eq-x"] [data-equation-id="eq-y';
  const view = renderEquationSelectionView(root, {
    givens: ["a", "b", "c"],
    targets: ["y"],
    relations: [
      { id: opaqueId, nodes: ["x", "a", "b"], baseFormula: "x = a + b" },
      { id: "eq-y", nodes: ["y", "x", "c"], baseFormula: "y = x * c" }
    ],
    varsDb: {}
  });
  const candidates = root.children.find(child => child.className === "equation-selection-candidates");
  const first = candidates.children.find(child => child.dataset.equationId === opaqueId);
  const second = candidates.children.find(child => child.dataset.equationId === "eq-y");
  first.click();
  assert.deepEqual(view.getSelectedEquationIds(), [opaqueId]);
  assert.equal(second.disabled, false);
  root.children.find(child => child.className === "equation-selection-controls").children[0].click();
  assert.deepEqual(view.getSelectedEquationIds(), []);
  assert.equal(first.disabled, false);
  assert.equal(second.disabled, true);
});


test("equation identification rejects duplicate or malformed relation identities", t => {
  setupDom(t);
  const root = new FakeElement();
  assert.throws(() => renderEquationSelectionView(root, {
    givens: ["a", "b"],
    targets: ["x"],
    relations: [
      { id: "duplicate", nodes: ["x", "a"], baseFormula: "x = a" },
      { id: "duplicate", nodes: ["x", "b"], baseFormula: "x = b" }
    ],
    varsDb: {}
  }), /unique, non-empty string IDs/);
  assert.throws(() => renderEquationSelectionView(root, {
    givens: ["a", "b"],
    targets: ["x"],
    relations: [{ id: "", nodes: ["x", "a"], baseFormula: "x = a" }],
    varsDb: {}
  }), /unique, non-empty string IDs/);
});
