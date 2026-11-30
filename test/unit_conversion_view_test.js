import test from "node:test";
import assert from "node:assert/strict";
import { renderUnitConversionView } from "../src/ui/unit_conversion_view.js";

class FakeClassList {
  constructor() { this.values = new Set(); }
  add(value) { this.values.add(value); }
  remove(value) { this.values.delete(value); }
}

class FakeElement {
  constructor(tagName = "div") {
    this.tagName = tagName;
    this.children = [];
    this.listeners = {};
    this.attributes = {};
    this.classList = new FakeClassList();
    this.value = "";
    this.disabled = false;
    this.textContent = "";
    this.className = "";
  }
  append(...children) { this.children.push(...children); }
  appendChild(child) { this.children.push(child); return child; }
  replaceChildren(...children) { this.children = [...children]; }
  setAttribute(name, value) { this.attributes[name] = value; }
  addEventListener(name, callback) { this.listeners[name] = callback; }
  querySelectorAll(selector) {
    if (selector === ".unit-conversion-solution") return this.children.filter(child => child.className === "unit-conversion-solution");
    return [];
  }
  remove() { this.removed = true; }
}

function setupDom(t) {
  const prior = globalThis.document;
  globalThis.document = { createElement: tag => new FakeElement(tag) };
  t.after(() => {
    if (prior === undefined) delete globalThis.document;
    else globalThis.document = prior;
  });
}

const exercise = {
  value: 2,
  fromUnit: "m",
  toUnit: "cm",
  expectedValue: 200,
  dimension: { L: 1 },
  quantityKind: "linear",
  conversion: { lhsTex: "2\\,m\\times100", resultTex: "200", toTex: "cm" }
};

function submit(form) {
  form.listeners.submit({ preventDefault() {} });
}

test("unit conversion view assesses incorrect then correct attempts and completes", t => {
  setupDom(t);
  const root = new FakeElement();
  const attempts = [];
  const snapshots = [];
  const completions = [];
  const view = renderUnitConversionView(root, exercise, {
    activityId: "study-1:unit-2",
    onAttempt: attempt => attempts.push(attempt),
    onSnapshot: snapshot => snapshots.push(snapshot),
    onComplete: result => completions.push(result)
  });

  const form = root.children.find(child => child.className === "unit-conversion-answer-form");
  const input = form.children[0].children[0];
  input.value = "150";
  submit(form);
  assert.equal(view.isComplete(), false);
  assert.equal(attempts[0].success, false);
  assert.equal(root.children.filter(child => child.className === "unit-conversion-solution").length, 1);

  input.value = "200";
  submit(form);
  assert.equal(view.isComplete(), true);
  assert.equal(attempts[1].success, true);
  assert.equal(completions.length, 1);
  assert.equal(completions[0].correct, true);
  assert.ok(snapshots.some(snapshot => snapshot.attemptCount === 2 && snapshot.completed));
});

test("unit conversion view rejects blank answers without recording an attempt", t => {
  setupDom(t);
  const root = new FakeElement();
  const attempts = [];
  renderUnitConversionView(root, exercise, { onAttempt: attempt => attempts.push(attempt) });
  const form = root.children.find(child => child.className === "unit-conversion-answer-form");
  submit(form);
  assert.equal(attempts.length, 0);
  assert.match(root.children.find(child => child.className === "unit-conversion-feedback").textContent, /Enter a valid/);
});

test("unit conversion view restores a completed activity without duplicate attempts", t => {
  setupDom(t);
  const root = new FakeElement();
  const attempts = [];
  const completions = [];
  const view = renderUnitConversionView(root, exercise, {
    initialSnapshot: { answer: "200", attemptCount: 1, completed: true },
    onAttempt: attempt => attempts.push(attempt),
    onComplete: result => completions.push(result)
  });
  assert.equal(view.isComplete(), true);
  assert.equal(attempts.length, 0);
  assert.equal(completions.length, 1);
});
