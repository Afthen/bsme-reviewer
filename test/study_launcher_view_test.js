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

test("one bottom-of-list CTA launches all selected modes as one finite session", t => {
  installDom(t);
  const root = new FakeElement();
  let started = null;
  let changedRounds = null;
  const view = renderStudyLauncherView(root, {
    topicCount: 2,
    mcqBankCount: 1,
    selectedActivityTypes: ["problem", "mcq", "unit-conversion"],
    sessionRounds: 2,
    onStart: config => { started = config; },
    onSessionRoundsChange: value => { changedRounds = value; }
  });
  assert.deepEqual(view.availableActivityTypes, ["problem", "mcq", "unit-conversion"]);
  assert.equal(view.sessionRounds, 2);
  assert.equal(find(root, "study-launcher-title").textContent, "Study");
  assert.equal(all(root, "study-launcher-start").length, 1);
  assert.equal(all(root, "study-launcher-item").length, 3);
  assert.equal(all(root, "study-launcher-item").some(item => find(item, "study-launcher-start")), false);

  const goal = find(root, "study-launcher-goal-select");
  assert.equal(goal.value, "2");
  goal.value = "3";
  goal.change();
  assert.equal(changedRounds, 3);

  const list = find(root, "study-launcher-list");
  const controls = find(root, "study-launcher-session-controls");
  assert.ok(root.children.indexOf(controls) > root.children.indexOf(list), "goal and launch action follow the activity list");
  find(root, "study-launcher-start").click();
  assert.deepEqual(started, {
    activityTypes: ["problem", "mcq", "unit-conversion"],
    rounds: 2
  });
});

test("the single launch action blocks the whole session when any selected mode lacks its required scope", t => {
  installDom(t);
  const root = new FakeElement();
  renderStudyLauncherView(root, {
    topicCount: 0,
    mcqBankCount: 0,
    selectedActivityTypes: ["problem", "mcq", "equation-selection", "unit-conversion"]
  });
  const start = find(root, "study-launcher-start");
  assert.equal(all(root, "study-launcher-start").length, 1);
  assert.equal(start.disabled, true);
  assert.match(start.title, /curriculum selection/);
  assert.match(find(root, "study-launcher-session-controls").children.map(child => child.textContent).join(" "), /Complete the required curriculum scope/);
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

test("Test mode filters unsupported activities without clearing their selections", t => {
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
    sessionRounds: 1,
    mcqSettings: { questionCount: 30, studyTimerSeconds: 90, testTimerSeconds: 3600 },
    onLaunchModeChange: value => { nextMode = value; },
    onMcqSettingsChange: value => { settingsPatch = value; },
    onStart: value => { started = value; }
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
  count.change();
  assert.deepEqual(settingsPatch, { questionCount: 45 });

  const timer = mcq.children.find(child => child.className.includes("study-launcher-timer-setting"));
  const timerInput = timer.children.find(child => child.className.includes("mcq-timer-field-wrap")).children[0];
  assert.equal(timerInput.getAttribute("aria-label"), "Total exam timer");
  assert.equal(timerInput.value, "1:00:00");
  assert.match(timer.children[0].textContent, /Total test timer/);

  find(root, "study-launcher-start").click();
  assert.deepEqual(started, { activityTypes: ["problem", "mcq"], rounds: 1 });
});

test("Study launcher displays the per-question timer without rewriting the test timer", t => {
  installDom(t);
  const root = new FakeElement();
  renderStudyLauncherView(root, {
    mcqBankCount: 1,
    mcqQuestionCountMax: 40,
    selectedActivityTypes: ["mcq"],
    launchMode: "study",
    mcqSettings: { questionCount: 20, studyTimerSeconds: 125, testTimerSeconds: 3600 }
  });
  const timer = find(root, "study-launcher-timer-setting");
  assert.match(timer.children[0].textContent, /Timer per question/);
  const input = timer.children.find(child => child.className.includes("mcq-timer-field-wrap")).children[0];
  assert.equal(input.getAttribute("aria-label"), "Timer per question");
  assert.equal(input.value, "2:05");
  assert.equal(find(root, "study-launcher-mode-choice").attributes["aria-pressed"], "true");
});
