import test from "node:test";
import assert from "node:assert/strict";
import { renderStudySetupView } from "../src/ui/study_setup_view.js";

class FakeClassList {
  constructor() { this.values = new Set(); }
  add(value) { this.values.add(value); }
  remove(value) { this.values.delete(value); }
  toggle(value, force) {
    const active = force === undefined ? !this.values.has(value) : Boolean(force);
    if (active) this.values.add(value);
    else this.values.delete(value);
    return active;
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
    this.value = "";
    this.selected = false;
    this.textContent = "";
    this.className = "";
  }
  append(...children) { this.children.push(...children); }
  appendChild(child) { this.children.push(child); return child; }
  replaceChildren(...children) { this.children = [...children]; }
  setAttribute(name, value) { this.attributes[name] = value; }
  addEventListener(name, callback) { this.listeners[name] = callback; }
  click() { this.listeners.click?.(); }
}

function setupDom(t) {
  const prior = globalThis.document;
  globalThis.document = { createElement: tag => new FakeElement(tag) };
  t.after(() => {
    if (prior === undefined) delete globalThis.document;
    else globalThis.document = prior;
  });
}

test("Study setup offers quick recipes and starts with the selected round count", t => {
  setupDom(t);
  const root = new FakeElement();
  const starts = [];
  const view = renderStudySetupView(root, {
    topicCount: 4,
    mcqBankCount: 2,
    initialRecipe: "recall-choose-apply",
    initialRounds: 3,
    onStart: selection => starts.push(selection)
  });

  const cards = root.children.find(child => child.className === "study-preset-section")
    .children[1].children;
  const selected = cards.find(card => card.dataset.recipe === "recall-choose-apply");
  assert.equal(selected.attributes["aria-pressed"], "true");
  const options = root.children.find(child => child.className === "study-session-options");
  const select = options.children[1].children[0];
  assert.equal(select.value, "");
  select.value = "3";
  const start = root.children.find(child => child.className === "btn-generate-next study-start");
  start.click();

  assert.deepEqual(view.getSelection(), { recipe: "recall-choose-apply", rounds: 3 });
  assert.deepEqual(starts, [{ recipe: "recall-choose-apply", rounds: 3 }]);
});

test("Study setup prevents starting a recipe without its required source scope", t => {
  setupDom(t);
  const root = new FakeElement();
  let started = false;
  renderStudySetupView(root, {
    topicCount: 0,
    mcqBankCount: 0,
    initialRecipe: "balanced-mix",
    onStart: () => { started = true; }
  });
  root.children.find(child => child.className === "btn-generate-next study-start").click();
  assert.equal(started, false);
  assert.match(root.children.find(child => child.className === "study-scope-summary").textContent, /Select at least one topic/);
});

test("Study setup exposes resume only when an interrupted session exists", t => {
  setupDom(t);
  const root = new FakeElement();
  let resumed = false;
  renderStudySetupView(root, {
    topicCount: 1,
    mcqBankCount: 0,
    resumeAvailable: true,
    onResume: () => { resumed = true; }
  });
  const button = root.children.find(child => child.className === "study-resume-button");
  assert.ok(button);
  button.click();
  assert.equal(resumed, true);
});

test("unit conversion preset starts without topic or MCQ-bank scope", t => {
  setupDom(t);
  const root = new FakeElement();
  const starts = [];
  const view = renderStudySetupView(root, {
    topicCount: 0,
    mcqBankCount: 0,
    initialRecipe: "unit-conversion",
    onStart: selection => starts.push(selection)
  });
  const start = root.children.find(child => child.className === "btn-generate-next study-start");
  start.click();
  assert.deepEqual(view.getSelection(), { recipe: "unit-conversion", rounds: 1 });
  assert.deepEqual(starts, [{ recipe: "unit-conversion", rounds: 1 }]);
});


test("Study setup emits every preset and round change for durable persistence", t => {
  setupDom(t);
  const root = new FakeElement();
  const changes = [];
  renderStudySetupView(root, {
    topicCount: 2,
    mcqBankCount: 1,
    onSelectionChange: selection => changes.push(selection)
  });
  const presetCards = root.children.find(child => child.className === "study-preset-section")
    .children[1].children;
  presetCards.find(card => card.dataset.recipe === "equation-selection").click();
  const select = root.children.find(child => child.className === "study-session-options")
    .children[1].children[0];
  select.value = "5";
  select.listeners.change();

  assert.deepEqual(changes, [
    { recipe: "equation-selection", rounds: 1 },
    { recipe: "equation-selection", rounds: 5 }
  ]);
});
