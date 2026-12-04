import test from "node:test";
import assert from "node:assert/strict";
import { renderStudyLauncherView } from "../src/ui/study_launcher_view.js";

class FakeClassList { add() {} remove() {} }
class FakeElement {
  constructor(tag = "div") {
    this.tagName = tag;
    this.children = [];
    this.dataset = {};
    this.attributes = {};
    this.listeners = {};
    this.classList = new FakeClassList();
    this.textContent = "";
    this.className = "";
    this.disabled = false;
    this.title = "";
  }
  append(...items) { this.children.push(...items); }
  appendChild(item) { this.children.push(item); return item; }
  replaceChildren(...items) { this.children = [...items]; }
  setAttribute(name, value) { this.attributes[name] = value; }
  addEventListener(name, callback) { this.listeners[name] = callback; }
  click() { if (!this.disabled) this.listeners.click?.(); }
}
function installDom(t) {
  const previous = globalThis.document;
  globalThis.document = { createElement: tag => new FakeElement(tag) };
  t.after(() => {
    if (previous === undefined) delete globalThis.document;
    else globalThis.document = previous;
  });
}
function find(root, className) {
  const pending = [...root.children];
  while (pending.length) {
    const node = pending.shift();
    if (node.className.split(/\s+/).includes(className)) return node;
    pending.push(...node.children);
  }
  return null;
}

test("launcher exposes each independently selected mode without a session-builder step", t => {
  installDom(t);
  const root = new FakeElement();
  const started = [];
  const view = renderStudyLauncherView(root, {
    topicCount: 2,
    mcqBankCount: 1,
    selectedActivityTypes: ["problem", "mcq", "unit-conversion"],
    onStart: type => started.push(type)
  });
  assert.deepEqual(view.availableActivityTypes, ["problem", "mcq", "unit-conversion"]);
  assert.equal(find(root, "study-launcher-title").textContent, "Study");
  assert.equal(find(root, "study-launcher-start").textContent, "Start");
  const starts = [];
  const pending = [...root.children];
  while (pending.length) {
    const node = pending.shift();
    if (node.className.split(/\s+/).includes("study-launcher-item")) {
      const button = node.children.find(child => child.className.split(/\s+/).includes("study-launcher-start"));
      button.click();
      starts.push(node.children[0].children[0].textContent);
    }
    pending.push(...node.children);
  }
  assert.deepEqual(started, ["problem", "mcq", "unit-conversion"]);
  assert.deepEqual(starts, ["Problem Generation", "MCQ Review", "Unit Conversion"]);
});

test("launcher blocks only activities whose required curriculum scope is empty", t => {
  installDom(t);
  const root = new FakeElement();
  renderStudyLauncherView(root, {
    topicCount: 0,
    mcqBankCount: 0,
    selectedActivityTypes: ["problem", "mcq", "equation-selection", "unit-conversion"]
  });
  const pending = [...root.children];
  const buttons = [];
  while (pending.length) {
    const node = pending.shift();
    if (node.className.split(/\s+/).includes("study-launcher-item")) {
      buttons.push({ title: node.children[1]?.title, disabled: node.children[1]?.disabled });
    }
    pending.push(...node.children);
  }
  assert.deepEqual(buttons.map(button => button.disabled), [true, true, true, false]);
});

test("empty selection offers direct navigation to Study Modes, not a session builder", t => {
  installDom(t);
  const root = new FakeElement();
  let opened = false;
  renderStudyLauncherView(root, { selectedActivityTypes: [], onOpenCurriculum: () => { opened = true; } });
  assert.match(find(root, "study-launcher-empty").children.find(child => child.textContent.includes("Choose a study mode")).textContent, /Choose a study mode/);
  assert.equal(find(root, "study-launcher-empty-action").textContent, "Choose modes");
  find(root, "study-launcher-empty-action").click();
  assert.equal(opened, true);
  assert.equal(find(root, "study-start"), null);
});

test("activity starts remain directly available without a resume interstitial", t => {
  installDom(t);
  const root = new FakeElement();
  let started = null;
  renderStudyLauncherView(root, {
    selectedActivityTypes: ["problem"],
    topicCount: 1,
    onStart: type => { started = type; }
  });
  assert.equal(find(root, "study-resume-button"), null);
  const start = find(root, "study-launcher-start");
  assert.equal(start.disabled, false);
  start.click();
  assert.equal(started, "problem");
});
