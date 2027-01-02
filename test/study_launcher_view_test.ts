import test from "node:test";
import assert from "node:assert/strict";
import { renderStudyLauncherView, renderStudySessionBar, renderStudySummaryView } from "@ui/study/study_launcher_view.js";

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

test("launcher exposes learner-visible hint timing and worked-example frequency settings", t => {
  installDom(t);
  const root = new FakeElement();
  const patches: unknown[] = [];
  const view = renderStudyLauncherView(root as unknown as HTMLElement, {
    topicCount: 1,
    selectedActivityTypes: ["problem"],
    sessionSettings: { questionCount: 10, testTimerSeconds: 0 },
    supportSettings: { hintTiming: "on-request", workedExampleFrequency: "repeated-wrong-answer" },
    onSupportSettingsChange: patch => { patches.push(patch); }
  });
  assert.deepEqual(view.supportSettings, { hintTiming: "on-request", workedExampleFrequency: "repeated-wrong-answer" });
  const hintSelect = find(root, "study-launcher-hint-timing-setting").children[1];
  assert.equal(hintSelect.value, "on-request");
  hintSelect.value = "after-wrong-answer";
  hintSelect.change();
  const workedSelect = find(root, "study-launcher-worked-example-setting").children[1];
  assert.equal(workedSelect.value, "repeated-wrong-answer");
  workedSelect.value = "every-wrong-answer";
  workedSelect.change();
  assert.deepEqual(patches, [
    { hintTiming: "after-wrong-answer" },
    { workedExampleFrequency: "every-wrong-answer" }
  ]);
});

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
    topicMastery: [
      { id: "shafts", title: "Shafts", mastery: 0.5, hasEvidence: true, attempts: 3 }
    ],
    onStart: config => { started = config; },
    onSessionSettingsChange: patch => { settingsPatch = patch; }
  });
  const flow = find(root, "study-flow-summary");
  assert.equal(flow.dataset.flowPolicyVersion, "flow-state-policy-2026-12-30-r4");
  assert.match(find(root, "study-home-next-action").textContent, /^Next: Practice Shafts\./);
  assert.match(find(root, "study-flow-challenge").textContent, /Guided/);
  assert.match(find(root, "study-flow-success-target").textContent, /80%.*plain default/i);
  assert.match(find(root, "study-flow-session-shape").textContent, /Session has 18 questions/);

  assert.equal(find(root, "study-launcher-start").disabled, false);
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
  const modeDescription = find(root, "study-launcher-mode-description");
  assert.match(modeDescription.textContent, /Study mode supports all selected activities/);
  assert.equal(find(root, "study-launcher-mode-switch").getAttribute("aria-describedby"), modeDescription.id);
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
    sessionSettings: { questionCount: 25, testTimerSeconds: 0 },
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

test("empty selection keeps one disabled launch action and offers navigation to activity selection", t => {
  installDom(t);
  const root = new FakeElement();
  let opened = false;
  renderStudyLauncherView(root, {
    selectedActivityTypes: [],
    onOpenActivities: () => { opened = true; }
  });
  assert.match(find(root, "study-launcher-empty").children.find(child => child.textContent.includes("Choose activities")).textContent, /Choose activities/);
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
  assert.deepEqual(modeChoices.map(button => button.attributes["aria-pressed"]), ["false", "true", "false"]);
  assert.match(find(root, "study-launcher-mode-description").textContent, /Test mode includes Problem solving and MCQ Review only/);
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
  assert.deepEqual(all(studyRoot, "study-launcher-item").map(item => item.children[0].children[0].textContent), [
    "Equation Identification", "Problem solving", "MCQ Review", "Unit Conversion"
  ]);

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


test("session bar renders typed progress, timer, and lifecycle actions", t => {
  installDom(t);
  const root = new FakeElement();
  const current = {
    activityId: "activity-1",
    type: "problem",
    round: 1,
    recipeIndex: 0,
    topicId: "shaft",
    bankId: null,
    blockSize: null,
    bundleId: null,
    bundleRole: null,
    sequenceGroup: null
  };
  const state = {
    version: 1,
    plan: {},
    queue: [current, { ...current, activityId: "activity-2", type: "mcq" }],
    cursor: 0,
    currentActivityState: null,
    presentedActivityId: null,
    preparationFailures: {},
    outcomes: [],
    status: "active",
    endReason: null,
    testDeadlineAt: Date.now() + 60000,
    timedOutActivityId: null,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    pausedAt: null,
    endedAt: null
  };
  const actions = [];
  renderStudySessionBar(root, state, {
    onSkip: activityId => actions.push(["skip", activityId]),
    onEnd: () => actions.push(["end"])
  });
  assert.equal(root.hidden, false);
  assert.equal(root.children[0].textContent, "Question 1 / 2 · Problem solving");
  assert.match(root.children[1].textContent, /^Time remaining: 01:00$/);
  const skip = root.children.find(child => child.textContent === "Skip");
  const end = root.children.find(child => child.textContent === "End session");
  assert.equal(skip.disabled, true, "an activity cannot be skipped before it has been presented");
  skip.click();
  end.click();
  assert.deepEqual(actions, [["end"]]);

  renderStudySessionBar(root, { ...state, presentedActivityId: current.activityId }, {
    onSkip: activityId => actions.push(["skip", activityId]),
    onEnd: () => actions.push(["end"])
  });
  root.children.find(child => child.textContent === "Skip").click();
  assert.deepEqual(actions, [["end"], ["skip", "activity-1"]]);
});

test("completed session bar reports presented work without exposing active controls", t => {
  installDom(t);
  const root = new FakeElement();
  const state = {
    version: 1,
    plan: {},
    queue: [{ activityId: "activity-1", type: "problem" }],
    cursor: 1,
    currentActivityState: null,
    presentedActivityId: null,
    preparationFailures: {},
    outcomes: [{ activityId: "activity-1", type: "problem", status: "completed", completedAt: 1 }],
    status: "ended",
    endReason: "completed",
    testDeadlineAt: null,
    timedOutActivityId: null,
    createdAt: 1,
    updatedAt: 2,
    pausedAt: null,
    endedAt: 2
  };
  renderStudySessionBar(root, state, { onSkip: () => assert.fail("no activity to skip"), onEnd: () => assert.fail("session already ended") });
  assert.equal(root.children[0].textContent, "Presented 1 of 1 questions");
  assert.equal(root.children.length, 1);
});


test("missing session state hides and clears a previously rendered session bar", t => {
  installDom(t);
  const root = new FakeElement();
  root.hidden = false;
  root.appendChild(new FakeElement());
  renderStudySessionBar(root, null, {
    onSkip: () => assert.fail("no activity to skip"),
    onEnd: () => assert.fail("no active session to end")
  });
  assert.equal(root.hidden, true);
  assert.equal(root.children.length, 0);
});


test("expired test deadline remains visible as a zero-time state", t => {
  installDom(t);
  const root = new FakeElement();
  const state = {
    version: 1,
    plan: {},
    queue: [{ activityId: "activity-1", type: "problem" }],
    cursor: 0,
    currentActivityState: null,
    presentedActivityId: "activity-1",
    preparationFailures: {},
    outcomes: [],
    status: "active",
    endReason: null,
    testDeadlineAt: 0,
    timedOutActivityId: null,
    createdAt: 1,
    updatedAt: 1,
    pausedAt: null,
    endedAt: null
  };
  renderStudySessionBar(root, state, { onSkip: () => {}, onEnd: () => {} });
  assert.equal(root.children[1].textContent, "Time remaining: 00:00");
});


test("session summary reports timeout, completed work, skipped work, and deterministic scores", t => {
  installDom(t);
  const root = new FakeElement();
  let returned = false;
  const state = {
    version: 1,
    plan: { launchMode: "test" },
    queue: Array.from({ length: 5 }, (_, index) => ({
      activityId: `activity-${index + 1}`,
      type: ["problem", "unit-conversion", "mcq", "problem", "mcq"][index]
    })),
    cursor: 4,
    currentActivityState: null,
    presentedActivityId: null,
    preparationFailures: {},
    outcomes: [
      { activityId: "activity-1", type: "problem", status: "completed", completedAt: 1 },
      { activityId: "activity-2", type: "unit-conversion", status: "completed", attempts: 3, completedAt: 2 },
      { activityId: "activity-3", type: "mcq", status: "completed", correct: 2, total: 3, completedAt: 3 },
      { activityId: "activity-4", type: "problem", status: "skipped", completedAt: 4 },
      { activityId: "activity-5", type: "equation-selection", status: "abandoned", completedAt: 5 }
    ],
    status: "ended",
    endReason: "test-timeout",
    testDeadlineAt: 0,
    timedOutActivityId: "activity-5",
    createdAt: 1,
    updatedAt: 5,
    pausedAt: null,
    endedAt: 5
  };
  const originalState = structuredClone(state);
  renderStudySummaryView(root, state, { onBackToActivities: () => { returned = true; } });
  assert.deepEqual(state, originalState, "rendering the summary must not mutate persisted session evidence");
  assert.equal(root.children[0].textContent, "Test session ended — time expired");
  assert.equal(root.children[1].textContent, "Planned activities: Problem solving, Unit conversion, MCQ review · 5 questions.");
  assert.equal(root.children[2].textContent, "The Test time limit expired. Unanswered work was not graded as incorrect.");
  assert.equal(root.children[3].textContent, "3 completed · 1 skipped · 1 abandoned · 5 of 5 presented");
  assert.equal(root.children.find(child => child.className === "study-summary-next-step").textContent, "The time limit ended this Test. Review completed answers separately from unanswered items before setting up another Test.");
  const breakdown = root.children.find(child => child.className === "study-summary-breakdown");
  const details = breakdown.children.map(child => child.textContent);
  assert.ok(details.includes("Problem solving: 2"));
  assert.ok(details.includes("Unit conversions completed: 1 / 1 · 3 answer attempts"));
  assert.ok(details.includes("MCQ answers correct: 2 / 3 (67%)"));
  root.children.find(child => child.textContent === "Back to study activities").click();
  assert.equal(returned, true);
});

test("study summary keeps normal completion language and handles an empty root safely", t => {
  installDom(t);
  const root = new FakeElement();
  const state = {
    version: 1,
    plan: { launchMode: "study" },
    queue: [{ activityId: "activity-1", type: "equation-selection" }],
    cursor: 1,
    currentActivityState: null,
    presentedActivityId: null,
    preparationFailures: {},
    outcomes: [{ activityId: "activity-1", type: "equation-selection", status: "completed", completedAt: 1 }],
    status: "ended",
    endReason: "completed",
    testDeadlineAt: null,
    timedOutActivityId: null,
    createdAt: 1,
    updatedAt: 2,
    pausedAt: null,
    endedAt: 2
  };
  renderStudySummaryView(root, state, { onBackToActivities: () => {} });
  assert.equal(root.children[0].textContent, "Study session complete");
  assert.equal(root.children[1].textContent, "Planned activities: Equation identification · 1 question.");
  assert.equal(root.children[2].textContent, "You reached the end of the planned session.");
  assert.equal(root.children[3].textContent, "1 completed · 0 skipped · 0 abandoned · 1 of 1 presented");
  assert.equal(root.children.find(child => child.className === "study-summary-next-step").textContent, "You reached the end of the planned session. Review the outcomes above, then choose what to practice next.");
  assert.doesNotThrow(() => renderStudySummaryView(null, state, { onBackToActivities: () => {} }));
});


test("early-ended session is not presented as completed when an unanswered activity was in progress", t => {
  installDom(t);
  const root = new FakeElement();
  const state = {
    version: 1,
    plan: { launchMode: "study" },
    queue: [{ activityId: "activity-1", type: "problem" }, { activityId: "activity-2", type: "problem" }, { activityId: "activity-3", type: "mcq" }],
    cursor: 0,
    currentActivityState: null,
    presentedActivityId: "activity-1",
    preparationFailures: {},
    outcomes: [],
    status: "ended",
    endReason: "finished-early",
    testDeadlineAt: null,
    timedOutActivityId: null,
    createdAt: 1,
    updatedAt: 2,
    pausedAt: null,
    endedAt: 2
  };
  renderStudySummaryView(root, state, { onBackToActivities: () => {} });
  assert.equal(root.children[0].textContent, "Study session ended early");
  assert.equal(root.children[1].textContent, "Planned activities: Problem solving, MCQ review · 3 questions.");
  assert.equal(root.children[2].textContent, "You ended this session before the planned queue was finished.");
  assert.equal(root.children[3].textContent, "0 completed · 0 skipped · 0 abandoned · 1 of 3 presented");
  assert.match(root.children.find(child => child.className === "study-summary-next-step").textContent, /2 planned activities not yet presented/);
  assert.doesNotMatch(root.children[0].textContent, /complete/i);
});

test("early-ended test session uses distinct non-completion language", t => {
  installDom(t);
  const root = new FakeElement();
  const state = {
    version: 1,
    plan: { launchMode: "test" },
    queue: [{ activityId: "activity-1", type: "problem" }],
    cursor: 0,
    currentActivityState: null,
    presentedActivityId: null,
    preparationFailures: {},
    outcomes: [],
    status: "ended",
    endReason: "finished-early",
    testDeadlineAt: null,
    timedOutActivityId: null,
    createdAt: 1,
    updatedAt: 2,
    pausedAt: null,
    endedAt: 2
  };
  renderStudySummaryView(root, state, { onBackToActivities: () => {} });
  assert.equal(root.children[0].textContent, "Test session ended early");
  assert.match(root.children.find(child => child.className === "study-summary-next-step").textContent, /1 planned activity not yet presented/);
});

test("session summary omits malformed MCQ score evidence rather than coercing it", t => {
  installDom(t);
  const root = new FakeElement();
  const state = {
    version: 1,
    plan: { launchMode: "study" },
    queue: [{ activityId: "activity-1", type: "mcq" }],
    cursor: 1,
    currentActivityState: null,
    presentedActivityId: null,
    preparationFailures: {},
    outcomes: [{
      activityId: "activity-1",
      type: "mcq",
      status: "completed",
      correct: "2",
      total: 3
    }],
    status: "ended",
    endReason: "completed",
    testDeadlineAt: null,
    timedOutActivityId: null,
    createdAt: 1,
    updatedAt: 2,
    pausedAt: null,
    endedAt: 2
  };
  renderStudySummaryView(root, state, { onBackToActivities: () => {} });
  const breakdown = root.children.find(child => child.className === "study-summary-breakdown");
  assert.equal(breakdown.children.some(child => child.textContent.startsWith("MCQ answers correct:")), false);
});

test("Test explains excluded Study-only activities and preserves their selections", t => {
  installDom(t);
  const root = new FakeElement();
  const selected = ["equation-selection", "unit-conversion"];
  const view = renderStudyLauncherView(root, {
    selectedActivityTypes: selected,
    launchMode: "test"
  });
  assert.deepEqual(view.selectedActivityTypes, selected);
  assert.deepEqual(view.availableActivityTypes, []);
  const emptyCopy = find(root, "study-launcher-empty").children.find(child => child.tagName === "p").textContent;
  assert.match(emptyCopy, /Test supports Problem solving and MCQ Review only/);
  assert.match(emptyCopy, /remain selected for your next Study session/);
});

test("first view shows target, mastery state, one next action, and collapsed secondary panels", t => {
  installDom(t);
  const root = new FakeElement();
  let openedTopics = false;
  let settingsPatch = null;
  renderStudyLauncherView(root as unknown as HTMLElement, {
    topicCount: 1,
    mcqBankCount: 1,
    mcqQuestionCountMax: 12,
    selectedActivityTypes: ["problem"],
    sessionSettings: { questionCount: 10, testTimerSeconds: 0 },
    topicMastery: [
      { id: "shafts", title: "Shafts", mastery: 0.5, previousMastery: 0.4, hasEvidence: true, attempts: 3 }
    ],
    progress: { done: 0, left: 1, recentSessions: [] },
    onSessionSettingsChange: patch => { settingsPatch = patch; },
    onOpenTopics: () => { openedTopics = true; }
  });
  assert.match(find(root, "study-home-target-title").textContent, /Shafts/);
  assert.match(find(root, "study-home-next-action").textContent, /^Next: /);
  assert.match(find(root, "study-home-mastery-state").textContent, /1\/1 topics assessed/);
  assert.match(find(root, "study-home-mastery").children[0].textContent, /Shafts: 50% \(Developing, improving\)/);
  const flowDetails = find(root, "study-flow-details");
  assert.equal(flowDetails.tagName, "details");
  assert.equal(flowDetails.getAttribute("open"), null);
  assert.ok(flowDetails.children.some((child: { tagName: string }) => child.tagName === "summary"));
  const sessionsDetails = find(root, "study-home-sessions-details");
  assert.equal(sessionsDetails.tagName, "details");
  assert.equal(sessionsDetails.getAttribute("open"), null);
  assert.match(find(root, "study-launcher-goal").textContent, /Study goal: Practice Shafts\./);
  assert.match(find(root, "study-launcher-goal").textContent, /Expected length: 10 questions\./);
  assert.match(find(root, "study-launcher-scope-summary").textContent, /Topic scope: Shafts · 1 question bank selected\./);
  // Secondary surfaces (including Change topic scope) now live in the sidebar,
  // not in the launcher body, so they are no longer duplicated here.
  const count = find(root, "study-launcher-question-setting").children[1];
  count.value = "14";
  count.change();
  assert.deepEqual(settingsPatch, { questionCount: 14 });
  assert.match(find(root, "study-launcher-goal").textContent, /Expected length: 14 questions\./);

  const defaultRoot = new FakeElement();
  renderStudyLauncherView(defaultRoot as unknown as HTMLElement, { selectedActivityTypes: [] });
  assert.match(find(defaultRoot, "study-launcher-goal").textContent, /Expected length: 10 questions\./);
  assert.match(find(defaultRoot, "study-home-target-title").textContent, /No study target selected/);
  // No duplicate next-action button is rendered in the empty state; the empty card handles it.
  assert.equal(find(defaultRoot, "study-launcher-start").disabled, true);

  const missingTopicRoot = new FakeElement();
  let openedTopicsAgain = false;
  renderStudyLauncherView(missingTopicRoot as unknown as HTMLElement, {
    selectedActivityTypes: ["problem"],
    topicCount: 0,
    onOpenTopics: () => { openedTopicsAgain = true; }
  });
  const scopeAction = find(missingTopicRoot, "study-flow-next-action-button");
  assert.equal(scopeAction.textContent, "Select a curriculum topic");
  scopeAction.click();
  assert.equal(openedTopicsAgain, true);
});

test("mixed Test selections disclose excluded Study-only activities without changing preferences", t => {
  installDom(t);
  const root = new FakeElement();
  const selected = ["problem", "equation-selection", "mcq", "unit-conversion"];
  const view = renderStudyLauncherView(root, {
    topicCount: 1,
    mcqBankCount: 1,
    mcqQuestionCountMax: 10,
    selectedActivityTypes: selected,
    launchMode: "test"
  });
  assert.deepEqual(view.availableActivityTypes, ["problem", "mcq"]);
  assert.deepEqual(view.selectedActivityTypes, selected);
  assert.match(find(root, "study-launcher-test-exclusions").textContent,
    /Equation Identification, Unit Conversion/);
  assert.match(find(root, "study-launcher-test-exclusions").textContent,
    /preserved for your next Study session/);
});

test("Home screen shows mode entry points, clamps Review bounds, and starts Review", t => {
  installDom(t);
  const root = new FakeElement();
  const selected: string[] = [];
  let started: unknown = null;
  const view = renderStudyLauncherView(root as unknown as HTMLElement, {
    topicCount: 1,
    selectedActivityTypes: ["problem"],
    launchMode: "study",
    screenMode: "home",
    sessionSettings: { questionCount: 2, testTimerSeconds: 0 },
    supportSettings: { hintTiming: "on-request", workedExampleFrequency: "repeated-wrong-answer" },
    onSelectMode: mode => selected.push(mode),
    onSessionSettingsChange: patch => { started = patch; },
    onStart: request => { started = request; }
  });
  const entries = all(root, "learning-mode-entry");
  assert.deepEqual(entries.map(entry => entry.dataset.learningMode), ["study", "review", "test"]);
  entries[2].click();
  assert.deepEqual(selected, ["test"]);
  assert.equal(find(root, "study-launcher-title")?.textContent, "Home");
  const questionInput = all(root, "study-launcher-number-input")[0];
  assert.equal(questionInput.min, "5");
  assert.equal(questionInput.max, "10");
  assert.equal(questionInput.value, "5");
  const start = find(root, "study-launcher-start");
  assert.match(start.textContent, /Start Review session/);
  start.click();
  assert.deepEqual(started, { activityTypes: ["problem"], questionQuota: 5 });
});

test("Test screen has no timer or support settings and shows Test mastery", t => {
  installDom(t);
  const root = new FakeElement();
  let started: unknown = null;
  renderStudyLauncherView(root as unknown as HTMLElement, {
    topicCount: 1,
    selectedActivityTypes: ["problem", "mcq"],
    launchMode: "test",
    screenMode: "test",
    sessionSettings: { questionCount: 25, testTimerSeconds: 120 },
    supportSettings: { hintTiming: "on-request", workedExampleFrequency: "repeated-wrong-answer" },
    testMastery: [{ topicId: "torsion", title: "Torsion", mastered: false, passedTests: 1, totalTests: 2 }],
    onStart: request => { started = request; }
  });
  assert.equal(all(root, "study-launcher-timer-setting").length, 0);
  assert.equal(all(root, "study-launcher-support-settings").length, 0);
  const questionInput = all(root, "study-launcher-number-input")[0];
  assert.equal(questionInput.min, "10");
  assert.equal(questionInput.max, "20");
  assert.equal(questionInput.value, "20");
  assert.match(find(root, "study-test-mastery-rule").textContent, /24 hours apart/);
  const start = find(root, "study-launcher-start");
  assert.match(start.textContent, /Start Test session/);
  start.click();
  assert.deepEqual(started, { activityTypes: ["problem"], questionQuota: 20 });
});

test("Test summary renders the score, pass state, mastery and save note", t => {
  installDom(t);
  const root = new FakeElement();
  const state = {
    id: "s1",
    plan: { sessionId: "s1", launchMode: "test", activityTypes: ["problem"], topicIds: ["torsion"], mcqBankIds: [], questionQuota: 10, testTimerSeconds: 0 },
    status: "ended",
    endReason: "completed",
    queue: ["a"],
    presented: 1,
    outcomes: [{ activityId: "a", type: "problem", status: "completed", correct: 1, total: 1 }],
    currentActivityState: null
  };
  renderStudySummaryView(root as unknown as HTMLElement, state as unknown as never, {
    testResult: {
      correct: 8, total: 10, score: 0.8, passed: true,
      mastered: false, passedTests: 1, requiredPasses: 2, criterion: 0.8,
      requiredGapHours: 24, recorded: true
    }
  });
  assert.match(find(root, "study-summary-test-score").textContent, /80%/);
  assert.match(find(root, "study-summary-test-score").textContent, /Passed/);
  assert.match(find(root, "study-summary-test-mastery").textContent, /1 of 2 passed Tests/);
  assert.match(find(root, "study-summary-test-recorded").textContent, /saved on this device/);
});
