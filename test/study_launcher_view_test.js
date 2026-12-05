import test from "node:test";
import assert from "node:assert/strict";
import { renderStudyLauncherView } from "../src/ui/study_launcher_view.js";

class FakeClassList { add() {} remove() {} toggle() {} }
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
  getAttribute(name) { return this.attributes[name] ?? null; }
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
      const button = find(node, "study-launcher-start");
      assert.ok(button, "each activity row should contain its direct Start action");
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
      const button = find(node, "study-launcher-start");
      buttons.push({ title: button?.title, disabled: button?.disabled });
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


test("Test launcher shows only supported activities without clearing other selections", t => {
  installDom(t);
  const root = new FakeElement();
  let nextMode = null;
  let settingsPatch = null;
  const selected = ["problem", "mcq", "equation-selection", "unit-conversion"];
  const view = renderStudyLauncherView(root, {
    topicCount: 2,
    mcqBankCount: 2,
    mcqQuestionCountMax: 120,
    selectedActivityTypes: selected,
    launchMode: "test",
    mcqSettings: { questionCount: 30, studyTimerSeconds: 90, testTimerSeconds: 3600 },
    onLaunchModeChange: value => { nextMode = value; },
    onMcqSettingsChange: value => { settingsPatch = value; }
  });
  assert.deepEqual(view.availableActivityTypes, ["problem", "mcq"]);
  assert.deepEqual(view.selectedActivityTypes, selected);
  const modeChoices = find(root, "study-launcher-mode-switch").children;
  assert.deepEqual(modeChoices.map(button => button.attributes["aria-pressed"]), ["false", "true"]);
  modeChoices[0].click();
  assert.equal(nextMode, "study");

  const mcq = find(root, "study-launcher-mcq-settings");
  const count = mcq.children.find(child => child.className.includes("study-launcher-question-setting")).children[1];
  assert.equal(count.value, "30");
  assert.equal(count.max, "120");
  count.value = "45";
  count.listeners.change();
  assert.deepEqual(settingsPatch, { questionCount: 45 });

  const timer = mcq.children.find(child => child.className.includes("study-launcher-timer-setting"));
  const timerInput = timer.children.find(child => child.className.includes("mcq-timer-field-wrap")).children[0];
  assert.equal(timerInput.getAttribute("aria-label"), "Total exam timer");
  assert.equal(timerInput.value, "1:00:00");
  assert.match(timer.children[0].textContent, /Total test timer/);
});

test("Study launcher displays the per-question timer without rewriting the test timer", t => {
  installDom(t);
  const root = new FakeElement();
  let settingsPatch = null;
  renderStudyLauncherView(root, {
    mcqBankCount: 1,
    mcqQuestionCountMax: 40,
    selectedActivityTypes: ["mcq"],
    launchMode: "study",
    mcqSettings: { questionCount: 20, studyTimerSeconds: 125, testTimerSeconds: 3600 },
    onMcqSettingsChange: value => { settingsPatch = value; }
  });
  const timer = find(root, "study-launcher-timer-setting");
  assert.match(timer.children[0].textContent, /Timer per question/);
  const input = timer.children.find(child => child.className.includes("mcq-timer-field-wrap")).children[0];
  assert.equal(input.getAttribute("aria-label"), "Timer per question");
  assert.equal(input.value, "2:05");
  assert.equal(find(root, "study-launcher-mode-choice").attributes["aria-pressed"], "true");
});
