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
    this.value = "";
  }
  append(...items) { this.children.push(...items); }
  appendChild(item) { this.children.push(item); return item; }
  replaceChildren(...items) { this.children = [...items]; }
  setAttribute(name, value) { this.attributes[name] = value; }
  getAttribute(name) { return this.attributes[name] ?? null; }
  addEventListener(name, callback) { this.listeners[name] = callback; }
  click() { if (!this.disabled) this.listeners.click?.(); }
  change() { this.listeners.change?.(); }
}
function installDom(t) {
  const previous = globalThis.document;
  globalThis.document = { createElement: tag => new FakeElement(tag) };
  t.after(() => {
    if (previous === undefined) delete globalThis.document;
    else globalThis.document = previous;
  });
}
function all(root, className) {
  const result = [];
  const pending = [...root.children];
  while (pending.length) {
    const node = pending.shift();
    if (node.className.split(/\s+/).includes(className)) result.push(node);
    pending.push(...node.children);
  }
  return result;
}
function find(root, className) { return all(root, className)[0] || null; }

test("one session-level question quota controls all selected activities", t => {
  installDom(t);
  const root = new FakeElement();
  let started = null;
  let settingsPatch = null;
  const view = renderStudyLauncherView(root, {
    topicCount: 2,
    mcqBankCount: 1,
    mcqQuestionCountMax: 120,
    selectedActivityTypes: ["problem", "mcq", "unit-conversion"],
    sessionSettings: { questionCount: 18, testTimerSeconds: 0 },
    onStart: config => { started = config; },
    onSessionSettingsChange: patch => { settingsPatch = patch; }
  });
  assert.deepEqual(view.availableActivityTypes, ["problem", "mcq", "unit-conversion"]);
  assert.equal(view.sessionSettings.questionCount, 18);
  assert.equal(all(root, "study-launcher-start").length, 1);
  assert.equal(all(root, "study-launcher-item").length, 3);
  const count = find(root, "study-launcher-question-setting").children[1];
  assert.equal(count.value, "18");
  assert.equal(count.max, "10000");
  count.value = "22";
  count.change();
  assert.deepEqual(settingsPatch, { questionCount: 22 });
  assert.equal(find(root, "study-launcher-timer-setting"), null);
  const list = find(root, "study-launcher-list");
  const controls = find(root, "study-launcher-session-controls");
  assert.ok(root.children.indexOf(controls) > root.children.indexOf(list));
  find(root, "study-launcher-start").click();
  assert.deepEqual(started, {
    activityTypes: ["problem", "mcq", "unit-conversion"],
    questionQuota: 22
  });
});

test("launcher omits unavailable lanes and redistributes mixed quota across eligible scopes", t => {
  installDom(t);
  const root = new FakeElement();
  renderStudyLauncherView(root, {
    topicCount: 1,
    mcqBankCount: 1,
    mcqQuestionCountMax: 0,
    selectedActivityTypes: ["problem", "mcq"],
    sessionSettings: { questionCount: 10, testTimerSeconds: 0 }
  });
  assert.equal(find(root, "study-launcher-start").disabled, false);

  const mcqOnly = new FakeElement();
  renderStudyLauncherView(mcqOnly, {
    mcqBankCount: 1,
    mcqQuestionCountMax: 0,
    selectedActivityTypes: ["mcq"]
  });
  assert.equal(find(mcqOnly, "study-launcher-start").disabled, true);

  const missingTopics = new FakeElement();
  let topicFallback = null;
  const topicView = renderStudyLauncherView(missingTopics, {
    mcqBankCount: 1,
    mcqQuestionCountMax: 20,
    selectedActivityTypes: ["problem", "mcq"],
    onStart: config => { topicFallback = config; }
  });
  assert.deepEqual(topicView.eligibleActivityTypes, ["mcq"]);
  assert.equal(find(missingTopics, "study-launcher-start").disabled, false);
  find(missingTopics, "study-launcher-start").click();
  assert.deepEqual(topicFallback.activityTypes, ["mcq"]);
  assert.match(find(missingTopics, "study-launcher-session-summary").textContent, /MCQ-only scope contains 20 unique available questions/);
  assert.doesNotMatch(find(missingTopics, "study-launcher-session-summary").textContent, /other selected activities will fill/);

  const missingBanks = new FakeElement();
  let bankFallback = null;
  const bankView = renderStudyLauncherView(missingBanks, {
    topicCount: 2,
    mcqBankCount: 0,
    mcqQuestionCountMax: 0,
    selectedActivityTypes: ["problem", "mcq"],
    onStart: config => { bankFallback = config; }
  });
  assert.deepEqual(bankView.eligibleActivityTypes, ["problem"]);
  find(missingBanks, "study-launcher-start").click();
  assert.deepEqual(bankFallback.activityTypes, ["problem"]);

  const noEligibleScope = new FakeElement();
  renderStudyLauncherView(noEligibleScope, {
    topicCount: 0,
    mcqBankCount: 0,
    mcqQuestionCountMax: 0,
    selectedActivityTypes: ["problem", "mcq"]
  });
  assert.equal(find(noEligibleScope, "study-launcher-start").disabled, true);
});

test("empty selection keeps one disabled launch action and offers navigation to Study Modes", t => {
  installDom(t);
  const root = new FakeElement();
  let opened = false;
  renderStudyLauncherView(root, {
    selectedActivityTypes: [],
    onOpenCurriculum: () => { opened = true; }
  });
  assert.match(find(root, "study-launcher-empty").children.find(child => child.textContent.includes("Choose a study mode")).textContent, /Choose a study mode/);
  find(root, "study-launcher-empty-action").click();
  assert.equal(opened, true);
  assert.equal(all(root, "study-launcher-start").length, 1);
  assert.equal(find(root, "study-launcher-start").disabled, true);
});

test("Test mode preserves hidden Study-only selections and exposes one whole-session timer", t => {
  installDom(t);
  const root = new FakeElement();
  let nextMode = null;
  let settingsPatch = null;
  let started = null;
  const selected = ["problem", "mcq", "equation-selection", "unit-conversion"];
  const view = renderStudyLauncherView(root, {
    topicCount: 2,
    mcqBankCount: 2,
    mcqQuestionCountMax: 120,
    selectedActivityTypes: selected,
    launchMode: "test",
    sessionSettings: { questionCount: 30, testTimerSeconds: 3600 },
    onLaunchModeChange: value => { nextMode = value; },
    onSessionSettingsChange: value => { settingsPatch = value; },
    onStart: value => { started = value; }
  });
  assert.deepEqual(view.availableActivityTypes, ["problem", "mcq"]);
  assert.deepEqual(view.selectedActivityTypes, selected);
  const modeChoices = find(root, "study-launcher-mode-switch").children;
  assert.deepEqual(modeChoices.map(button => button.attributes["aria-pressed"]), ["false", "true"]);
  modeChoices[0].click();
  assert.equal(nextMode, "study");
  const count = find(root, "study-launcher-question-setting").children[1];
  assert.equal(count.value, "30");
  count.value = "45";
  count.change();
  assert.deepEqual(settingsPatch, { questionCount: 45 });
  const timer = find(root, "study-launcher-timer-setting");
  const timerInput = timer.children.find(child => child.className.includes("mcq-timer-field-wrap")).children[0];
  assert.equal(timerInput.getAttribute("aria-label"), "Total Test session time limit");
  assert.equal(timerInput.value, "1:00:00");
  assert.match(timer.children[0].textContent, /Total Test time limit/);
  find(root, "study-launcher-start").click();
  assert.deepEqual(started, { activityTypes: ["problem", "mcq"], questionQuota: 45 });
});

test("MCQ-only scope announces an exact availability cap before launch", t => {
  installDom(t);
  const root = new FakeElement();
  renderStudyLauncherView(root, {
    mcqBankCount: 2,
    mcqQuestionCountMax: 3,
    selectedActivityTypes: ["mcq"],
    sessionSettings: { questionCount: 12, testTimerSeconds: 0 }
  });
  assert.match(find(root, "study-launcher-session-summary").textContent, /3 unique available questions/);
  assert.match(find(root, "study-launcher-session-summary").textContent, /capped at 3/);
});

test("mixed sessions announce redistribution when the MCQ pool is smaller than the quota", t => {
  installDom(t);
  const root = new FakeElement();
  renderStudyLauncherView(root, {
    topicCount: 1,
    mcqBankCount: 1,
    mcqQuestionCountMax: 2,
    selectedActivityTypes: ["problem", "mcq"],
    sessionSettings: { questionCount: 12, testTimerSeconds: 0 }
  });
  assert.match(find(root, "study-launcher-session-summary").textContent, /2 available questions/);
  assert.match(find(root, "study-launcher-session-summary").textContent, /other selected activities will fill/);
});

test("Test-only timer is absent in Study regardless of selected MCQ activity", t => {
  installDom(t);
  const root = new FakeElement();
  renderStudyLauncherView(root, {
    mcqBankCount: 1,
    mcqQuestionCountMax: 40,
    selectedActivityTypes: ["mcq"],
    launchMode: "study",
    sessionSettings: { questionCount: 20, testTimerSeconds: 3600 }
  });
  assert.equal(find(root, "study-launcher-timer-setting"), null);
  assert.equal(find(root, "study-launcher-question-setting").children[1].value, "20");
  assert.equal(find(root, "study-launcher-mode-choice").attributes["aria-pressed"], "true");
});


test("launcher preserves selected activity order in Study and filtered Test queues", t => {
  installDom(t);
  const selected = ["equation-selection", "problem", "mcq", "unit-conversion"];
  const studyRoot = new FakeElement();
  const study = renderStudyLauncherView(studyRoot, {
    topicCount: 2,
    mcqBankCount: 1,
    mcqQuestionCountMax: 20,
    selectedActivityTypes: selected
  });
  assert.deepEqual(study.availableActivityTypes, selected);
  assert.deepEqual(all(studyRoot, "study-launcher-item").map(item => item.dataset.activityType), selected);

  const testRoot = new FakeElement();
  const test = renderStudyLauncherView(testRoot, {
    topicCount: 2,
    mcqBankCount: 1,
    mcqQuestionCountMax: 20,
    selectedActivityTypes: selected,
    launchMode: "test"
  });
  assert.deepEqual(test.availableActivityTypes, ["problem", "mcq"]);
});
