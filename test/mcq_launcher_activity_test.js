import test from "node:test";
import assert from "node:assert/strict";
import { renderMcqSummaryView } from "../src/ui/mcq_summary_view.js";
import {
  startMcqStudyActivity,
  startMcqExamActivity,
  dispatchMcqCommand,
  getMcqStudySnapshot,
  restoreMcqStudyActivity,
  cancelMcqStudyActivity,
  MCQ_STUDY_STATE_CHANGED_EVENT
} from "../src/ui/mcq_view.js";
import { getQuestionRecord } from "../src/mcq/engine.js";
import { STORAGE_KEY_MCQ_REPLICAS, writeMcqMasteryReplicas, writeMcqMasteryStore } from "../src/mastery/storage.js";

class FakeClassList {
  constructor() { this.values = new Set(); }
  add(...names) { names.forEach(name => this.values.add(name)); }
  remove(...names) { names.forEach(name => this.values.delete(name)); }
  contains(name) { return this.values.has(name); }
  toggle(name, force) {
    const next = force === undefined ? !this.values.has(name) : Boolean(force);
    if (next) this.values.add(name);
    else this.values.delete(name);
    return next;
  }
}

class FakeElement {
  constructor(tagName = "div") {
    this.tagName = String(tagName).toUpperCase();
    this.children = [];
    this.attributes = {};
    this.dataset = {};
    this.listeners = {};
    this.classList = new FakeClassList();
    this.style = {};
    this._className = "";
    this._textContent = "";
    this._innerHTML = "";
    this.id = "";
    this.disabled = false;
  }
  set className(value) {
    this._className = String(value);
    this.classList.values = new Set(this._className.split(/\\s+/).filter(Boolean));
  }
  get className() { return this._className; }
  set textContent(value) {
    this._textContent = String(value ?? "");
    this.children = [];
  }
  get textContent() {
    return this._textContent + this.children.map(child => child.textContent).join("");
  }
  set innerHTML(value) {
    this._innerHTML = String(value ?? "");
    if (this._innerHTML === "") this.children = [];
  }
  get innerHTML() { return this._innerHTML; }
  append(...nodes) { nodes.forEach(node => this.appendChild(node)); }
  appendChild(node) { this.children.push(node); return node; }
  replaceChildren(...nodes) { this.children = [...nodes]; }
  setAttribute(name, value) { this.attributes[name] = String(value); }
  getAttribute(name) { return this.attributes[name] ?? null; }
  addEventListener(type, callback) { (this.listeners[type] ||= []).push(callback); }
  remove() {
    if (this.parentElement) {
      this.parentElement.children = this.parentElement.children.filter(child => child !== this);
    }
  }
  scrollIntoView() {}
  focus() {}
  setSelectionRange() {}
  querySelectorAll() { return []; }
  click() {
    if (this.disabled) return;
    for (const callback of this.listeners.click || []) callback({ target: this });
  }
}

function findById(root, id) {
  const pending = [root];
  while (pending.length) {
    const element = pending.shift();
    if (element.id === id) return element;
    pending.push(...element.children);
  }
  return null;
}

function makeBank(id, questionId) {
  return {
    id,
    title: id,
    baseUrl: null,
    questions: [{
      id: String(questionId),
      q: `Question ${id}`,
      options: ["Correct", "Wrong A", "Wrong B", "Wrong C"],
      answer: "A"
    }]
  };
}

function installEnvironment(t) {
  const previous = {
    document: globalThis.document,
    CustomEvent: globalThis.CustomEvent,
    setInterval: globalThis.setInterval,
    clearInterval: globalThis.clearInterval,
    queueMicrotask: globalThis.queueMicrotask
  };
  const root = new FakeElement("div");
  root.id = "view-mcq";
  root.classList.add("active");
  let tick = null;
  const microtasks = [];
  const events = [];
  globalThis.document = {
    createElement: tag => new FakeElement(tag),
    getElementById(id) {
      const pending = [root];
      while (pending.length) {
        const element = pending.shift();
        if (element.id === id) return element;
        pending.push(...element.children);
      }
      return null;
    },
    addEventListener() {},
    dispatchEvent(event) { events.push(event?.type); },
    querySelector() { return null; },
    querySelectorAll() { return []; }
  };
  globalThis.CustomEvent = class CustomEvent {
    constructor(type) { this.type = type; }
  };
  globalThis.setInterval = callback => {
    tick = callback;
    return 71;
  };
  globalThis.clearInterval = () => {};
  globalThis.queueMicrotask = callback => microtasks.push(callback);

  t.after(() => {
    for (const callback of microtasks) callback();
    cancelMcqStudyActivity();
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete globalThis[key];
      else globalThis[key] = value;
    }
  });
  return { root, tick: () => tick?.(), events };
}

test("launcher Study starts one pooled flashcard batch with the exact count and no countdown", t => {
  const { root } = installEnvironment(t);
  const banks = [makeBank("bank-a", 1), makeBank("bank-b", 2), makeBank("bank-c", 3)];
  const completed = [];
  assert.equal(startMcqStudyActivity(banks, 2, result => completed.push(result)), true);
  const snapshot = getMcqStudySnapshot();
  assert.equal(snapshot.mcqMode, "study");
  assert.equal(snapshot.studyLauncherBatchSize, 2);
  assert.equal(findById(root, "mcq-timer-pill"), null);
  assert.equal(snapshot.sessionItems.length, 2);
  assert.equal(snapshot.phase, "active");
  assert.ok(root.children.length > 0);
  assert.deepEqual(completed, []);
});

test("launcher Test pools all selected banks and keeps a zero timer disabled", t => {
  const { root } = installEnvironment(t);
  const banks = [makeBank("bank-a", 1), makeBank("bank-b", 2)];
  assert.equal(startMcqExamActivity(banks, 2, 0, () => {}), true);
  const snapshot = getMcqStudySnapshot();
  assert.equal(snapshot.mcqMode, "exam");
  assert.equal(snapshot.examPooledBatchSize, 2);
  assert.equal(snapshot.examTimerSeconds, 0);
  assert.equal(snapshot.sessionItems.length, 2);
  assert.deepEqual(new Set(snapshot.sessionItems.map(item => item.setId)), new Set(["bank-a", "bank-b"]));
  assert.equal(root.children.length > 0, true);
  assert.equal(findById(root, "mcq-timer-pill"), null);
});

test("interrupted launcher Test restores its pooled questions and total-timer state", t => {
  const { root } = installEnvironment(t);
  const banks = [makeBank("bank-a", 1), makeBank("bank-b", 2)];
  assert.equal(startMcqExamActivity(banks, 2, 90, () => {}), true);
  const saved = getMcqStudySnapshot();
  saved.remainingSeconds = 37;
  cancelMcqStudyActivity();

  let completed = null;
  assert.equal(restoreMcqStudyActivity(banks, saved, result => { completed = result; }), true);
  const restored = getMcqStudySnapshot();
  assert.equal(restored.mcqMode, "exam");
  assert.equal(restored.examTimerSeconds, 90);
  assert.equal(restored.examPooledBatchSize, 2);
  assert.equal(restored.sessionItems.length, 2);
  assert.equal(restored.remainingSeconds, 37);
  assert.equal(restored.phase, "active");
  assert.equal(completed, null);
  assert.ok(root.children.length > 0);
});

test("restoration rejects malformed persisted state without mutating the active session", t => {
  installEnvironment(t);
  const banks = [makeBank("bank-a", 1)];
  assert.equal(startMcqStudyActivity(banks, 1, () => {}), true);
  const saved = getMcqStudySnapshot();
  assert.ok(saved);
  const malformedSnapshots = [
    { ...saved, answers: { 0: 7 } },
    { ...saved, currentIndex: saved.sessionItems.length },
    { ...saved, timedOutItems: [saved.sessionItems.length] }
  ];

  for (const malformed of malformedSnapshots) {
    assert.throws(
      () => restoreMcqStudyActivity(banks, malformed, () => {}),
      /Unsupported saved MCQ Study activity/
    );
  }

  const after = getMcqStudySnapshot();
  assert.ok(after);
  assert.equal(after.phase, saved.phase);
  assert.equal(after.currentIndex, saved.currentIndex);
  assert.deepEqual(after.answers, saved.answers);
  assert.deepEqual(after.sessionItems, saved.sessionItems);
});

test("Test total-timer expiry submits once and transitions to the existing graded summary", t => {
  const { tick } = installEnvironment(t);
  const banks = [makeBank("bank-a", 1), makeBank("bank-b", 2)];
  assert.equal(startMcqExamActivity(banks, 2, 1, () => {}), true);
  assert.equal(typeof tick, "function");
  tick();
  const snapshot = getMcqStudySnapshot();
  assert.equal(snapshot.phase, "summary");
  assert.equal(snapshot.mcqMode, "exam");
  assert.equal(snapshot.examSubmitted, true);
  assert.equal(snapshot.sessionItems.length, 2);
  assert.equal(snapshot.remainingSeconds, 0);
});

test("Test answer commands update the indexed answer checkpoint without submitting the sheet", t => {
  installEnvironment(t);
  const banks = [makeBank("bank-a", 1), makeBank("bank-b", 2)];
  assert.equal(startMcqExamActivity(banks, 2, 0, () => {}), true);
  const answer = dispatchMcqCommand("answer", { index: 1, letter: "B" });
  assert.deepEqual(answer, { success: true });
  const snapshot = getMcqStudySnapshot();
  assert.equal(snapshot.phase, "active");
  assert.equal(snapshot.examSubmitted, false);
  assert.equal(snapshot.answers[1], "B");
  assert.equal(snapshot.result, null);
});

test("submitted Test snapshot retains its graded result for the session orchestrator", t => {
  installEnvironment(t);
  assert.equal(startMcqExamActivity([makeBank("bank-a", 1)], 1, 0, () => {}), true);
  const initial = getMcqStudySnapshot();
  const correctDisplayIndex = initial.sessionItems[0].displayedOptionIndices.indexOf(0);
  const correctLetter = String.fromCharCode(65 + correctDisplayIndex);
  assert.equal(dispatchMcqCommand("answer", { index: 0, letter: correctLetter }).success, true);
  assert.equal(dispatchMcqCommand("submit").success, true);
  const snapshot = getMcqStudySnapshot();
  assert.equal(snapshot.phase, "summary");
  assert.equal(snapshot.examSubmitted, true);
  assert.equal(snapshot.answers[0], correctLetter);
  assert.deepEqual(snapshot.result, {
    correct: 1,
    total: 1,
    answered: 1,
    unanswered: 0
  });

  cancelMcqStudyActivity();
  assert.equal(restoreMcqStudyActivity([makeBank("bank-a", 1)], snapshot, () => {}), true);
  const restored = getMcqStudySnapshot();
  assert.ok(restored);
  assert.equal(restored.phase, "summary");
  assert.equal(restored.examSubmitted, true);
  assert.deepEqual(restored.result, snapshot.result);
  assert.deepEqual(restored.answers, snapshot.answers);
});

test("invalid persisted MCQ history blocks new Study and Test answers without mutating local data", t => {
  installEnvironment(t);
  const previousStorage = globalThis.localStorage;
  const hadStorage = Object.hasOwn(globalThis, "localStorage");
  const values = new Map();
  const invalidSnapshot = {
    "device-a": {
      revision: 1,
      questions: {
        "bank-a::1": {
          seenBase: 0,
          events: [{ id: "event-a", success: true, timestamp: 1, externalEventId: "shared-event" }]
        }
      }
    },
    "device-b": {
      revision: 1,
      questions: {
        "bank-a::2": {
          seenBase: 0,
          events: [{ id: "event-b", success: true, timestamp: 2, externalEventId: "shared-event" }]
        }
      }
    }
  };
  const rawSnapshot = JSON.stringify(invalidSnapshot);
  globalThis.localStorage = {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => { values.set(key, String(value)); },
    removeItem: key => { values.delete(key); },
    clear: () => values.clear()
  };
  values.set(STORAGE_KEY_MCQ_REPLICAS, rawSnapshot);
  t.after(() => {
    if (hadStorage) globalThis.localStorage = previousStorage;
    else delete globalThis.localStorage;
  });

  const bank = makeBank("bank-a", 1);
  assert.equal(startMcqStudyActivity([bank], 1, () => {}), true);
  const studyAnswer = dispatchMcqCommand("answer", { letter: "A" });
  assert.deepEqual(studyAnswer, { success: false, reason: "mastery_storage_unavailable" });
  assert.deepEqual(getMcqStudySnapshot().answers, {});
  assert.equal(values.get(STORAGE_KEY_MCQ_REPLICAS), rawSnapshot);
  assert.ok(root.children.some(element => element.className === "mcq-storage-warning"));

  cancelMcqStudyActivity();
  assert.equal(startMcqExamActivity([bank], 1, 0, () => {}), true);
  const examAnswer = dispatchMcqCommand("answer", { index: 0, letter: "A" });
  assert.deepEqual(examAnswer, { success: false, reason: "mastery_storage_unavailable" });
  assert.deepEqual(getMcqStudySnapshot().answers, {});
  const examSubmit = dispatchMcqCommand("submit");
  assert.deepEqual(examSubmit, { success: false, reason: "mastery_storage_unavailable" });
  assert.equal(getMcqStudySnapshot().examSubmitted, false);
  assert.equal(values.get(STORAGE_KEY_MCQ_REPLICAS), rawSnapshot);
});

test("launcher does not start an MCQ activity when selected banks contain no questions", t => {
  installEnvironment(t);
  assert.equal(startMcqStudyActivity([{ id: "empty", title: "Empty", questions: [] }], 10, () => {}), false);
  assert.equal(startMcqExamActivity([{ id: "empty", title: "Empty", questions: [] }], 10, 60, () => {}), false);
  assert.equal(getMcqStudySnapshot(), null);
});


function allElements(root) {
  const result = [];
  const pending = [root];
  while (pending.length) {
    const current = pending.shift();
    result.push(current);
    pending.push(...current.children);
  }
  return result;
}

test("shared Study MCQ summary reports activity completion and delegates the queue", t => {
  const { root } = installEnvironment(t);
  let continued = 0;
  renderMcqSummaryView(root, {
    mode: "study",
    correct: 3,
    total: 4,
    percent: 75,
    answered: 4,
    unanswered: 0,
    elapsedTime: "00:42",
    selectedQuestionCount: 10,
    missedCount: 1,
    onRetryMissed: () => {},
    onBackToSetup: () => {},
    onNewBatch: () => {},
    onContinueStudy: () => { continued++; }
  });

  const elements = allElements(root);
  const text = elements.map(element => element.textContent).join(" ");
  assert.match(text, /Activity Complete/);
  assert.doesNotMatch(text, /Study Session Complete|Next Batch Questions|Retry Missed|New Batch/);
  assert.ok(elements.some(element => element.textContent === "Continue Study"));
  assert.ok(elements.some(element => element.textContent === "Skip this activity"));
  assert.equal(elements.some(element => element.className === "mcq-summary-batch"), false);
  const continueButton = elements.find(element => element.textContent === "Continue Study");
  continueButton.click();
  assert.equal(continued, 1);
});

test("standalone MCQ Study summary retains batch selection and retry controls", t => {
  const { root } = installEnvironment(t);
  const batchCountContext = {
    mode: "study",
    sets: [{ id: "set-a", title: "Set A" }],
    totalAvailable: 10,
    studyBatchSize: 5,
    getBatchSteps: max => [5, max],
    setStudyBatchSize: () => {}
  };
  renderMcqSummaryView(root, {
    mode: "study",
    correct: 3,
    total: 4,
    percent: 75,
    answered: 4,
    unanswered: 0,
    elapsedTime: "00:42",
    selectedQuestionCount: 5,
    getSelectedQuestionCount: () => 5,
    batchCountContext,
    onBatchCountChange: () => {},
    missedCount: 1,
    onRetryMissed: () => {},
    onBackToSetup: () => {},
    onNewBatch: () => {}
  });

  const elements = allElements(root);
  const text = elements.map(element => element.textContent).join(" ");
  assert.match(text, /Study Session Complete/);
  assert.match(text, /Next Batch Questions/);
  assert.match(text, /Retry Missed \(1\)/);
  assert.match(text, /New Batch/);
  assert.match(text, /Back to Setup/);
  assert.equal(elements.some(element => element.className === "mcq-summary-batch"), true);
});


test("shared Test queue reports activity completion without MCQ-local controls", t => {
  const { root } = installEnvironment(t);
  renderMcqSummaryView(root, {
    mode: "exam",
    correct: 2,
    total: 3,
    percent: 67,
    answered: 2,
    unanswered: 1,
    elapsedTime: "01:20",
    selectedQuestionCount: 10,
    missedCount: 2,
    onRetryMissed: () => {},
    onBackToSetup: () => {},
    onNewBatch: () => {},
    onContinueStudy: () => {},
    examListContext: {
      sessionItems: [],
      letters: [],
      isLocked: false,
      getAnswer: () => undefined,
      isPaused: () => false,
      onToggleAnswer: () => {},
      getAnsweredCount: () => 0,
      getIsUnansweredPromptOpen: () => false,
      onClearUnansweredPrompt: () => {},
      renderQuestionMedia: () => null
    }
  });

  const elements = allElements(root);
  const text = elements.map(element => element.textContent).join(" ");
  assert.match(text, /Activity Complete/);
  assert.doesNotMatch(text, /Exam Complete|Retry Missed|New Batch|Next Batch Questions/);
  assert.ok(elements.some(element => element.textContent === "Continue Study"));
  assert.ok(elements.some(element => element.textContent === "Skip this activity"));
});


test("standalone MCQ Exam summary retains its own completion and review controls", t => {
  const { root } = installEnvironment(t);
  const calls = { retry: 0, back: 0, fresh: 0 };
  renderMcqSummaryView(root, {
    mode: "exam",
    correct: 2,
    total: 3,
    percent: 67,
    answered: 2,
    unanswered: 1,
    elapsedTime: "01:20",
    selectedQuestionCount: 10,
    getSelectedQuestionCount: () => 10,
    batchCountContext: {
      mode: "exam",
      sets: [{ id: "set-a", title: "Set A" }],
      totalAvailable: 10,
      studyBatchSize: 5,
      getSetMax: () => 10,
      getSetCount: () => 5,
      getBatchSteps: max => [5, max],
      setStudyBatchSize: () => {},
      setSetCount: () => {}
    },
    onBatchCountChange: () => {},
    missedCount: 2,
    onRetryMissed: () => { calls.retry++; },
    onBackToSetup: () => { calls.back++; },
    onNewBatch: () => { calls.fresh++; },
    examListContext: {
      sessionItems: [],
      letters: [],
      isLocked: false,
      getAnswer: () => undefined,
      isPaused: () => false,
      onToggleAnswer: () => {},
      getAnsweredCount: () => 0,
      getIsUnansweredPromptOpen: () => false,
      onClearUnansweredPrompt: () => {},
      renderQuestionMedia: () => null
    }
  });

  const elements = allElements(root);
  const text = elements.map(element => element.textContent).join(" ");
  assert.match(text, /Exam Complete/);
  assert.match(text, /Next Batch Questions/);
  assert.match(text, /Retry Missed \(2\)/);
  assert.match(text, /Back to Setup/);
  assert.match(text, /New Batch/);
  assert.doesNotMatch(text, /Activity Complete|Continue Study|Skip this activity/);

  elements.find(element => element.textContent === "Retry Missed (2)").click();
  elements.find(element => element.textContent === "Back to Setup").click();
  elements.find(element => element.textContent === "New Batch").click();
  assert.deepEqual(calls, { retry: 1, back: 1, fresh: 1 });
});

test("Study MCQ attempts checkpoint and replay idempotently after an interrupted save", t => {
  const { events } = installEnvironment(t);
  writeMcqMasteryReplicas({});
  writeMcqMasteryStore({});
  const banks = [makeBank("bank-a", 1)];
  const activityId = "study-session-1:q1:a1";
  assert.equal(startMcqStudyActivity(banks, 1, () => {}, activityId), true);
  const beforeAnswer = getMcqStudySnapshot();
  assert.equal(beforeAnswer.sessionId, activityId);
  const projection = beforeAnswer.sessionItems[0];
  assert.ok(dispatchMcqCommand("answer", { letter: "A" }).success);
  assert.ok(events.includes(MCQ_STUDY_STATE_CHANGED_EVENT));
  assert.equal(getQuestionRecord(projection.setId, projection.questionId).attempts.length, 1);

  cancelMcqStudyActivity();
  assert.equal(restoreMcqStudyActivity(banks, beforeAnswer, () => {}, activityId), true);
  assert.ok(dispatchMcqCommand("answer", { letter: "A" }).success);
  assert.equal(getQuestionRecord(projection.setId, projection.questionId).attempts.length, 1);
});
