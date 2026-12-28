import test from "node:test";
import assert from "node:assert/strict";
import { createStudyCommandDispatcher } from "../src/core/study_commands.js";
import {
  getStudyProblemSessionStorageKey,
  getStudyProblemSessionStorageKeys
} from "../src/core/study_problem_session_storage.js";
import {
  createStudyPlan,
  validateStudyPlan,
  materializeStudyQueue,
  createStudySessionState,
  markStudyActivityPresented,
  recordStudyPreparationFailure,
  STUDY_ACTIVITY_PREPARATION_RETRY_LIMIT,
  getCurrentStudyActivity,
  checkpointStudyActivity,
  pauseStudySession,
  resumeStudySession,
  completeStudyActivity,
  finishStudySession,
  restoreStudySession,
  validateStudySessionState,
  saveStudySession,
  loadStudySession,
  clearStudySession,
  STUDY_SESSION_STORAGE_KEY
} from "../src/core/study_session.js";

test("Study problem storage keys are shared by linked activities and isolated by activity identity", () => {
  assert.equal(
    getStudyProblemSessionStorageKey({ activityId: "problem-a", bundleId: null }),
    "bsme.studyProblemSession:problem-a"
  );
  assert.equal(
    getStudyProblemSessionStorageKey({ activityId: "apply-a", bundleId: "scenario-a" }),
    "bsme.studyProblemSession:scenario-a"
  );
  assert.deepEqual(
    getStudyProblemSessionStorageKeys([
      { activityId: "choose-a", bundleId: "scenario-a" },
      { activityId: "apply-a", bundleId: "scenario-a" },
      { activityId: "problem-b", bundleId: null }
    ]),
    [
      "bsme.studyProblemSession",
      "bsme.studyProblemSession:scenario-a",
      "bsme.studyProblemSession:problem-b"
    ]
  );
});

test("recipe rounds materialize exact counts, stable IDs, and shared linked-bundle sources", () => {
  const plan = createStudyPlan({
    sessionId: "session-linked",
    topicIds: ["topic-a", "topic-b"],
    mcqBankIds: ["bank-a"],
    recipe: "recall-choose-apply",
    rounds: 2,
    seed: "fixed-seed"
  });
  const queue = materializeStudyQueue(plan);
  assert.equal(queue.length, 6);
  assert.equal(new Set(queue.map(item => item.activityId)).size, 6);
  assert.deepEqual(queue.slice(0, 3).map(item => item.type), ["mcq", "equation-selection", "problem"]);
  assert.equal(queue[1].bundleId, queue[2].bundleId);
  assert.equal(queue[1].topicId, queue[2].topicId);
  assert.equal(queue[4].bundleId, queue[5].bundleId);
  assert.equal(queue[4].topicId, queue[5].topicId);
  assert.equal(Object.isFrozen(queue), true);
  assert.equal(Object.isFrozen(queue[0]), true);
});

test("adaptive ordering is seeded, preserves quotas, and keeps grouped lesson order intact", () => {
  const plan = createStudyPlan({
    sessionId: "session-adaptive",
    topicIds: ["topic-a"],
    mcqBankIds: ["bank-a"],
    recipe: [
      { type: "problem" },
      { type: "mcq", blockSize: 3 },
      { type: "equation-selection", bundle: "scenario", bundleRole: "choose" },
      { type: "problem", bundle: "scenario", bundleRole: "apply" }
    ],
    rounds: 4,
    strategy: "adaptive",
    seed: "same-seed"
  });
  const first = materializeStudyQueue(plan, { masteryScores: { problem: 0.9, mcq: 0.1, "equation-selection": 0.2 } });
  const second = materializeStudyQueue(plan, { masteryScores: { problem: 0.9, mcq: 0.1, "equation-selection": 0.2 } });
  assert.deepEqual(first, second);
  assert.equal(first.length, 16);
  assert.equal(first.filter(item => item.type === "problem").length, 8);
  assert.equal(first.filter(item => item.type === "mcq").length, 4);
  assert.equal(first.filter(item => item.type === "equation-selection").length, 4);
  for (let index = 0; index < first.length; index++) {
    const item = first[index];
    if (item.bundleRole === "choose") {
      const apply = first.find(candidate => candidate.bundleId === item.bundleId && candidate.bundleRole === "apply");
      assert.ok(apply);
      assert.ok(first.indexOf(item) < first.indexOf(apply));
    }
  }
});

test("linked groups cannot be declared non-contiguously", () => {
  assert.throws(() => createStudyPlan({
    sessionId: "session-bad-recipe",
    topicIds: ["topic-a"],
    mcqBankIds: ["bank-a"],
    recipe: [
      { type: "equation-selection", sequenceGroup: "lesson" },
      { type: "mcq" },
      { type: "problem", sequenceGroup: "lesson" }
    ]
  }), /must be contiguous/);
});

test("final activity completion callbacks remain idempotent after the session ends", () => {
  const plan = createStudyPlan({
    sessionId: "session-final-dedupe",
    topicIds: ["topic-a"],
    recipe: "problem-focus"
  });
  const state = createStudySessionState(plan);
  const current = getCurrentStudyActivity(state);
  const result = { activityId: current.activityId, type: current.type, status: "completed" };
  const ended = completeStudyActivity(state, result).state;
  assert.equal(ended.status, "ended");
  const replay = completeStudyActivity(ended, result);
  assert.equal(replay.success, true);
  assert.equal(replay.duplicate, true);
  assert.equal(replay.state.outcomes.length, 1);
});

test("snapshot validation rejects queue edits that violate the frozen recipe", () => {
  const plan = createStudyPlan({
    sessionId: "session-queue-integrity",
    topicIds: ["topic-a"],
    mcqBankIds: ["bank-a"],
    recipe: "balanced-mix"
  });
  const state = createStudySessionState(plan);
  const tampered = {
    ...state,
    queue: state.queue.map((item, index) =>
      index === 0 ? { ...item, topicId: "not-in-scope" } : item
    )
  };
  assert.equal(validateStudySessionState(tampered), false);
});

test("pause, checkpoint, restore, and resume preserve the exact current activity", () => {
  const plan = createStudyPlan({
    sessionId: "session-resume",
    topicIds: ["topic-a"],
    mcqBankIds: ["bank-a"],
    recipe: "balanced-mix"
  });
  const queue = materializeStudyQueue(plan);
  let state = createStudySessionState(plan, queue, 100);
  const current = getCurrentStudyActivity(state);
  assert.equal(current.activityId, queue[0].activityId);

  state = checkpointStudyActivity(state, { answeredStepIds: ["step-1"] }, 110).state;
  state = pauseStudySession(state, 120).state;
  const restored = restoreStudySession(state);
  assert.equal(restored.success, true);
  assert.equal(restored.state.status, "paused");
  assert.deepEqual(restored.state.currentActivityState, { answeredStepIds: ["step-1"] });
  assert.equal(getCurrentStudyActivity(restored.state), null);

  const resumed = resumeStudySession(restored.state, 130);
  assert.equal(resumed.success, true);
  assert.equal(getCurrentStudyActivity(resumed.state).activityId, current.activityId);
});

test("activity completion is idempotent and cursor advancement is ordered", () => {
  const plan = createStudyPlan({
    sessionId: "session-complete",
    topicIds: ["topic-a"],
    mcqBankIds: ["bank-a"],
    recipe: "problem-focus",
    rounds: 2
  });
  let state = createStudySessionState(plan);
  const first = getCurrentStudyActivity(state);
  const result = { activityId: first.activityId, type: first.type, status: "completed", metrics: { answered: 2 } };
  const completed = completeStudyActivity(state, result, 200);
  assert.equal(completed.success, true);
  state = completed.state;
  assert.equal(state.cursor, 1);
  assert.equal(completeStudyActivity(state, result, 210).duplicate, true);
  assert.equal(state.outcomes.length, 1);

  const second = getCurrentStudyActivity(state);
  state = completeStudyActivity(state, {
    activityId: second.activityId,
    type: second.type,
    status: "skipped"
  }, 220).state;
  assert.equal(state.status, "ended");
  assert.equal(state.endReason, "completed");
  assert.equal(state.outcomes[1].status, "skipped");
  assert.equal(validateStudySessionState(state), true);
});

test("early finish preserves partial outcomes and leaves remaining queue untouched", () => {
  const plan = createStudyPlan({
    sessionId: "session-early-end",
    topicIds: ["topic-a"],
    mcqBankIds: ["bank-a"],
    recipe: "balanced-mix"
  });
  let state = createStudySessionState(plan);
  const current = getCurrentStudyActivity(state);
  state = completeStudyActivity(state, {
    activityId: current.activityId,
    type: current.type,
    status: "abandoned"
  }).state;
  state = finishStudySession(state, 300).state;
  assert.equal(state.status, "ended");
  assert.equal(state.endReason, "finished-early");
  assert.equal(state.cursor, 1);
  assert.equal(state.outcomes.length, 1);
  assert.equal(state.queue.length - state.cursor, 3);
});

test("storage round-trip restores paused and preserves a last-known-good snapshot on write failure", () => {
  const plan = createStudyPlan({
    sessionId: "session-storage",
    topicIds: ["topic-a"],
    mcqBankIds: ["bank-a"],
    recipe: "problem-focus"
  });
  const state = createStudySessionState(plan);
  const values = new Map([[STUDY_SESSION_STORAGE_KEY, '{"persisted":true}']]);
  const storage = {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key)
  };
  assert.equal(saveStudySession(state, storage).success, true);
  const raw = values.get(STUDY_SESSION_STORAGE_KEY);
  const loaded = loadStudySession(storage);
  assert.equal(loaded.success, true);
  assert.equal(loaded.state.status, "paused");

  const failingStorage = {
    getItem: key => values.get(key) ?? null,
    setItem: () => { throw new Error("quota exceeded"); },
    removeItem: key => values.delete(key)
  };
  const failed = saveStudySession({ ...state, updatedAt: 999 }, failingStorage);
  assert.equal(failed.success, false);
  assert.equal(values.get(STUDY_SESSION_STORAGE_KEY), raw);
  assert.equal(clearStudySession(storage).success, true);
  assert.equal(loadStudySession(storage).reason, "no_session");
});


test("plan restoration rejects a missing or invalid hard generation profile", () => {
  const plan = createStudyPlan({
    sessionId: "session-generation-profile",
    topicIds: ["topic-a"],
    recipe: "equation-selection",
    minimumEquationSteps: 3
  });
  const state = createStudySessionState(plan);
  assert.equal(validateStudySessionState(state), true);
  for (const generationProfile of [
    undefined,
    { minimumSteps: 0, disableFading: true },
    { minimumSteps: 3, disableFading: false }
  ]) {
    const tampered = {
      ...state,
      plan: { ...state.plan, generationProfile }
    };
    assert.equal(validateStudySessionState(tampered), false);
  }
});

test("fixed queue restoration preserves exact recipe order and linked bundle projection", () => {
  const plan = createStudyPlan({
    sessionId: "session-fixed-queue-integrity",
    topicIds: ["topic-a", "topic-b"],
    mcqBankIds: ["bank-a"],
    recipe: "recall-choose-apply"
  });
  const state = createStudySessionState(plan);
  assert.equal(validateStudySessionState(state), true);

  const missingBundle = {
    ...state,
    queue: state.queue.map((item, index) =>
      index === 1 ? { ...item, bundleId: null } : item
    )
  };
  assert.equal(validateStudySessionState(missingBundle), false);

  const alteredRole = {
    ...state,
    queue: state.queue.map((item, index) =>
      index === 1 ? { ...item, bundleRole: "apply" } : item
    )
  };
  assert.equal(validateStudySessionState(alteredRole), false);

  const reordered = {
    ...state,
    queue: [state.queue[1], state.queue[0], ...state.queue.slice(2)]
  };
  assert.equal(validateStudySessionState(reordered), false);
});

test("adaptive queue restoration rejects a split linked lesson group", () => {
  const plan = createStudyPlan({
    sessionId: "session-adaptive-group-integrity",
    topicIds: ["topic-a"],
    mcqBankIds: ["bank-a"],
    strategy: "adaptive",
    recipe: [
      { type: "mcq", blockSize: 2, sequenceGroup: "lesson" },
      { type: "equation-selection", bundle: "scenario", bundleRole: "choose", sequenceGroup: "lesson" },
      { type: "problem", bundle: "scenario", bundleRole: "apply", sequenceGroup: "lesson" },
      { type: "problem" }
    ]
  });
  const state = createStudySessionState(plan);
  const linked = state.queue.filter(item => item.sequenceGroup === "lesson");
  const independent = state.queue.find(item => item.sequenceGroup === null);
  const splitQueue = [linked[0], independent, ...linked.slice(1)];
  assert.equal(validateStudySessionState(state), true);
  assert.equal(validateStudySessionState({ ...state, queue: splitQueue }), false);
});

test("unit conversion is a source-independent Study activity", () => {
  const plan = createStudyPlan({
    sessionId: "session-unit-only",
    recipe: "unit-conversion",
    rounds: 3,
    seed: "unit-only-seed"
  });
  const queue = materializeStudyQueue(plan);
  assert.equal(queue.length, 3);
  assert.ok(queue.every(item =>
    item.type === "unit-conversion" && item.topicId === null && item.bankId === null
  ));
  assert.equal(validateStudySessionState(createStudySessionState(plan, queue)), true);
});

test("unit conversion cannot be attached to a problem scenario bundle", () => {
  assert.throws(() => createStudyPlan({
    sessionId: "session-invalid-unit-bundle",
    topicIds: ["topic-a"],
    recipe: [
      { type: "unit-conversion", bundle: "scenario", bundleRole: "choose" }
    ]
  }), /Only problem and equation-selection activities/);
});


test("all Study activity types preserve their in-progress checkpoint across refresh", () => {
  const snapshots = {
    problem: { problemSession: { topicId: "topic-a", problemId: "problem-1" } },
    mcq: { mcq: { version: 1, phase: "active", currentIndex: 2, answers: { 1: "B" } } },
    "equation-selection": { selectedEquationIds: ["eq-first"] },
    "unit-conversion": { unitConversion: { answer: "123.45", attemptCount: 2, completed: false } }
  };
  for (const [type, details] of Object.entries(snapshots)) {
    const plan = createStudyPlan({
      sessionId: `refresh-${type}`,
      topicIds: ["topic-a"],
      mcqBankIds: ["bank-a"],
      recipe: [{ type }]
    });
    const state = createStudySessionState(plan);
    const current = getCurrentStudyActivity(state);
    const checkpoint = checkpointStudyActivity(state, {
      activityId: current.activityId,
      ...details
    });
    const values = new Map();
    const storage = {
      getItem: key => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, String(value)),
      removeItem: key => values.delete(key)
    };
    assert.equal(checkpoint.success, true);
    assert.equal(saveStudySession(checkpoint.state, storage).success, true);
    const restored = loadStudySession(storage);
    assert.equal(restored.success, true, type);
    assert.equal(restored.state.status, "paused", type);
    assert.deepEqual(restored.state.currentActivityState, {
      activityId: current.activityId,
      ...details
    }, type);
    assert.equal(getCurrentStudyActivity(restored.state), null);
    assert.equal(getCurrentStudyActivity(resumeStudySession(restored.state).state).activityId, current.activityId);
  }
});


function independentQuotaOracle(lanes, quota) {
  const counts = lanes.map(() => 0);
  let total = 0;
  while (total < quota) {
    let progressed = false;
    for (let index = 0; index < lanes.length && total < quota; index++) {
      const capacity = lanes[index].capacity;
      if (capacity !== null && counts[index] >= capacity) continue;
      counts[index]++;
      total++;
      progressed = true;
    }
    if (!progressed) break;
  }
  return Object.fromEntries(lanes.map((lane, index) => [lane.id, counts[index]]));
}

test("mixed queue lane counts match an independent round-robin capacity oracle", () => {
  const lanes = [
    { id: "problem-a", capacity: null },
    { id: "problem-b", capacity: null },
    { id: "equation-a", capacity: null },
    { id: "unit", capacity: null },
    { id: "mcq-bank-a", capacity: 2 },
    { id: "mcq-bank-b", capacity: 1 }
  ];
  const expected = independentQuotaOracle(lanes, 17);
  const plan = createStudyPlan({
    sessionId: "quota-independent-oracle",
    topicIds: ["topic-a", "topic-b"],
    mcqBankIds: ["bank-a", "bank-b"],
    recipe: [
      { type: "problem", topicId: "topic-a" },
      { type: "problem", topicId: "topic-b" },
      { type: "equation-selection", topicId: "topic-a" },
      { type: "unit-conversion" },
      { type: "mcq", bankId: "bank-a" },
      { type: "mcq", bankId: "bank-b" }
    ],
    questionQuota: 17,
    mcqQuestions: [
      { bankId: "bank-a", questionId: "same" },
      { bankId: "bank-a", questionId: "second" },
      { bankId: "bank-b", questionId: "same" }
    ]
  });
  const queue = materializeStudyQueue(plan);
  const actual = {
    "problem-a": queue.filter(item => item.type === "problem" && item.topicId === "topic-a").length,
    "problem-b": queue.filter(item => item.type === "problem" && item.topicId === "topic-b").length,
    "equation-a": queue.filter(item => item.type === "equation-selection" && item.topicId === "topic-a").length,
    unit: queue.filter(item => item.type === "unit-conversion").length,
    "mcq-bank-a": queue.filter(item => item.type === "mcq" && item.bankId === "bank-a").length,
    "mcq-bank-b": queue.filter(item => item.type === "mcq" && item.bankId === "bank-b").length
  };
  assert.deepEqual(actual, expected);
  assert.equal(queue.length, 17);
});

test("immutable plans snapshot selected modes separately from eligible recipe modes", () => {
  const plan = createStudyPlan({
    sessionId: "quota-selected-eligible",
    topicIds: ["topic-a"],
    mcqBankIds: ["bank-empty", "bank-live"],
    recipe: [
      { type: "problem", topicId: "topic-a" },
      { type: "mcq", bankId: "bank-live" }
    ],
    questionQuota: 4,
    selectedActivityTypes: ["problem", "mcq", "equation-selection", "unit-conversion"],
    eligibleActivityTypes: ["problem", "mcq"],
    mcqQuestions: [{ bankId: "bank-live", questionId: "q1" }]
  });
  assert.deepEqual(plan.selectedActivityTypes, ["problem", "mcq", "equation-selection", "unit-conversion"]);
  assert.deepEqual(plan.eligibleActivityTypes, ["problem", "mcq"]);
  assert.deepEqual(plan.scope.mcqBankIds, ["bank-empty", "bank-live"]);
  assert.equal(validateStudyPlan(plan), true);
  assert.equal(validateStudyPlan({ ...plan, eligibleActivityTypes: ["unit-conversion"] }), false);
  assert.equal(validateStudyPlan({ ...plan, selectedActivityTypes: ["problem"] }), false);

  const unitPlan = createStudyPlan({
    sessionId: "quota-hidden-study-only",
    recipe: [{ type: "unit-conversion" }],
    questionQuota: 1,
    selectedActivityTypes: ["problem", "unit-conversion"],
    eligibleActivityTypes: ["unit-conversion"]
  });
  assert.equal(validateStudyPlan({ ...unitPlan, launchMode: "test" }), false);
  assert.throws(() => createStudyPlan({
    sessionId: "quota-invalid-test-mode",
    recipe: [{ type: "unit-conversion" }],
    questionQuota: 1,
    launchMode: "test",
    selectedActivityTypes: ["unit-conversion"],
    eligibleActivityTypes: ["unit-conversion"]
  }), /Test sessions may only include/);
});

test("session question quota is allocated deterministically across activity lanes", () => {
  const plan = createStudyPlan({
    sessionId: "quota-mixed",
    topicIds: ["topic-a", "topic-b"],
    mcqBankIds: ["bank-a", "bank-b"],
    recipe: [
      { type: "problem", topicId: "topic-a" },
      { type: "mcq" },
      { type: "equation-selection", topicId: "topic-b" },
      { type: "unit-conversion" }
    ],
    questionQuota: 12,
    mcqQuestions: [
      { bankId: "bank-a", questionId: "q1" },
      { bankId: "bank-b", questionId: "q1" },
      { bankId: "bank-a", questionId: "q2" }
    ],
    seed: "quota-seed"
  });
  const first = materializeStudyQueue(plan);
  const second = materializeStudyQueue(plan);
  assert.deepEqual(first, second);
  assert.equal(first.length, 12);
  assert.deepEqual(first.slice(0, 4).map(item => item.type), [
    "problem", "mcq", "equation-selection", "unit-conversion"
  ]);
  assert.deepEqual(first.filter(item => item.type === "mcq").map(item => [item.bankId, item.questionId]), [
    ["bank-a", "q1"], ["bank-b", "q1"], ["bank-a", "q2"]
  ]);
  assert.ok(first.every(item => item.questionCount === 1));
  assert.equal(new Set(first.map(item => item.activityId)).size, first.length);
});

test("MCQ-only quota caps to unique bank-scoped question references below, at, and above pool size", () => {
  const mcqQuestions = [
    { bankId: "bank-a", questionId: "same-id" },
    { bankId: "bank-b", questionId: "same-id" }
  ];
  for (const [questionQuota, expected] of [[1, 1], [2, 2], [3, 2], [10, 2]]) {
    const plan = createStudyPlan({
      sessionId: "quota-mcq-only-" + questionQuota,
      mcqBankIds: ["bank-a", "bank-b"],
      recipe: [{ type: "mcq" }],
      questionQuota,
      mcqQuestions
    });
    const queue = materializeStudyQueue(plan);
    assert.equal(plan.questionQuota, questionQuota);
    assert.equal(plan.realizableQuestionQuota, expected);
    assert.equal(queue.length, expected);
    assert.deepEqual(queue.map(item => item.bankId), ["bank-a", "bank-b"].slice(0, expected));
    assert.equal(new Set(queue.map(item => item.bankId + "::" + item.questionId)).size, expected);
  }
});

test("mixed quota redistributes capacity after the selected MCQ pool is exhausted", () => {
  const plan = createStudyPlan({
    sessionId: "quota-redistribute",
    topicIds: ["topic-a"],
    mcqBankIds: ["bank-a"],
    recipe: [{ type: "mcq" }, { type: "problem", topicId: "topic-a" }],
    questionQuota: 5,
    mcqQuestions: [{ bankId: "bank-a", questionId: "only-question" }]
  });
  const queue = materializeStudyQueue(plan);
  assert.equal(plan.realizableQuestionQuota, 5);
  assert.equal(queue.length, 5);
  assert.equal(queue.filter(item => item.type === "mcq").length, 1);
  assert.equal(queue.filter(item => item.type === "problem").length, 4);
});

test("short linked recipes honor the exact session quota without discarding their available prefix", () => {
  const recipe = [
    { type: "mcq", blockSize: 5, sequenceGroup: "lesson" },
    { type: "equation-selection", bundle: "scenario", bundleRole: "choose", sequenceGroup: "lesson" },
    { type: "problem", bundle: "scenario", bundleRole: "apply", sequenceGroup: "lesson" }
  ];
  const oneQuestion = createStudyPlan({
    sessionId: "quota-linked-one",
    topicIds: ["topic-a"],
    mcqBankIds: ["bank-a"],
    recipe,
    questionQuota: 1,
    mcqQuestions: [{ bankId: "bank-a", questionId: "q1" }]
  });
  const oneQueue = materializeStudyQueue(oneQuestion);
  assert.equal(oneQueue.length, 1);
  assert.equal(oneQueue[0].type, "mcq");

  const twoQuestions = createStudyPlan({
    sessionId: "quota-linked-two",
    topicIds: ["topic-a"],
    mcqBankIds: ["bank-a"],
    recipe,
    questionQuota: 2,
    mcqQuestions: [{ bankId: "bank-a", questionId: "q1" }]
  });
  const twoQueue = materializeStudyQueue(twoQuestions);
  assert.equal(twoQueue.length, 2);
  assert.deepEqual(twoQueue.map(item => item.type), ["mcq", "equation-selection"]);
});

test("empty MCQ inventory inside a linked recipe redistributes quota to its other activities", () => {
  const plan = createStudyPlan({
    sessionId: "quota-linked-empty-mcq",
    topicIds: ["topic-a"],
    mcqBankIds: ["bank-a"],
    recipe: [
      { type: "mcq", sequenceGroup: "lesson" },
      { type: "equation-selection", bundle: "scenario", bundleRole: "choose", sequenceGroup: "lesson" },
      { type: "problem", bundle: "scenario", bundleRole: "apply", sequenceGroup: "lesson" }
    ],
    questionQuota: 2,
    mcqQuestions: []
  });
  const queue = materializeStudyQueue(plan);
  assert.deepEqual(queue.map(item => item.type), ["equation-selection", "problem"]);
  assert.equal(queue[0].bundleId, queue[1].bundleId);
  assert.equal(validateStudySessionState(createStudySessionState(plan, queue)), true);
});

test("quota plans reject duplicate bank-scoped question identities and malformed time limits", () => {
  assert.throws(() => createStudyPlan({
    sessionId: "quota-duplicate", mcqBankIds: ["bank-a"], recipe: [{ type: "mcq" }],
    questionQuota: 2, mcqQuestions: [
      { bankId: "bank-a", questionId: "q1" }, { bankId: "bank-a", questionId: "q1" }
    ]
  }), /unique within their bank-scoped identity/);
  assert.throws(() => createStudyPlan({
    sessionId: "quota-time", topicIds: ["topic-a"], recipe: [{ type: "problem" }],
    questionQuota: 1, testTimeLimitSeconds: -1
  }), /Test session time limit/);
});


test("shared Study command dispatcher validates intents and invokes registered handlers", () => {
  const calls = [];
  const dispatcher = createStudyCommandDispatcher({
    "activity-selection": payload => { calls.push(["activity-selection", payload]); return { selected: true }; },
    start: payload => { calls.push(["start", payload]); return { success: true }; },
    answer: payload => { calls.push(["answer", payload]); return { accepted: true }; },
    submit: payload => { calls.push(["submit", payload]); return { submitted: true }; },
    skip: payload => { calls.push(["skip", payload]); return { success: true }; },
    complete: payload => { calls.push(["complete", payload]); return { success: true }; }
  });
  const selection = { activityTypes: ["problem", "mcq"] };
  assert.deepEqual(dispatcher.dispatch("activity-selection", selection), { selected: true });
  const start = { activityTypes: ["problem", "mcq"], questionQuota: 8 };
  assert.deepEqual(dispatcher.dispatch("start", start), { success: true });
  assert.deepEqual(dispatcher.dispatch("answer", { letter: "B" }), { accepted: true });
  assert.deepEqual(dispatcher.dispatch("answer", { letter: "C", index: 1 }), { accepted: true });
  assert.deepEqual(dispatcher.dispatch("submit"), { submitted: true });
  assert.deepEqual(dispatcher.dispatch("skip", { activityId: "session:q1:a1" }), { success: true });
  assert.deepEqual(dispatcher.dispatch("complete", { activityId: "session:q1:a1", status: "skipped", details: {} }), { success: true });
  assert.deepEqual(calls, [
    ["activity-selection", selection],
    ["start", start],
    ["answer", { letter: "B" }],
    ["answer", { letter: "C", index: 1 }],
    ["submit", undefined],
    ["skip", { activityId: "session:q1:a1" }],
    ["complete", { activityId: "session:q1:a1", status: "skipped", details: {} }]
  ]);
  assert.equal(dispatcher.dispatch("start", { activityTypes: [], questionQuota: 0 }).reason, "invalid_payload");
  assert.equal(dispatcher.dispatch("start", { activityTypes: ["unknown"], questionQuota: 1 }).reason, "invalid_payload");
  assert.equal(dispatcher.dispatch("start", { activityTypes: ["mcq", "mcq"], questionQuota: 1 }).reason, "invalid_payload");
  assert.equal(dispatcher.dispatch("answer", {}).reason, "invalid_payload");
  assert.equal(dispatcher.dispatch("answer", { letter: "A", index: -1 }).reason, "invalid_payload");
  assert.equal(dispatcher.dispatch("skip").reason, "invalid_payload");
  assert.equal(dispatcher.dispatch("complete", { status: "skipped" }).reason, "invalid_payload");
  assert.equal(dispatcher.dispatch("complete", { activityId: "session:q1:a1", status: "skipped", details: [] }).reason, "invalid_payload");
  assert.equal(dispatcher.dispatch("checkpoint", { snapshot: [] }).reason, "invalid_payload");
  assert.equal(dispatcher.dispatch("activity-selection", { activityTypes: ["mcq", "mcq"] }).reason, "invalid_payload");
  assert.deepEqual(dispatcher.dispatch("activity-selection", { activityTypes: [] }), { selected: true });
  assert.equal(dispatcher.dispatch("not-a-command").reason, "unknown_command");
  assert.equal(dispatcher.dispatch("finish").reason, "handler_unavailable");
});


test("MCQ-only question quotas cap to unique content and an empty pool cannot start", () => {
  const plan = createStudyPlan({
    sessionId: "quota-empty-mcq",
    mcqBankIds: ["bank-a"],
    recipe: [{ type: "mcq" }],
    questionQuota: 7,
    mcqQuestions: []
  });
  assert.deepEqual(materializeStudyQueue(plan), []);
  assert.throws(() => createStudySessionState(plan, []), /non-empty materialized queue/);
});

test("question quota supports one question, large bounds, and each independent activity type", () => {
  const types = [
    ["problem", ["topic-a"], []],
    ["equation-selection", ["topic-a"], []],
    ["unit-conversion", [], []],
    ["mcq", [], ["bank-a"]]
  ];
  for (const [type, topicIds, mcqBankIds] of types) {
    const mcqQuestions = type === "mcq" ? [{ bankId: "bank-a", questionId: "q1" }] : [];
    const plan = createStudyPlan({
      sessionId: "quota-one-" + type,
      topicIds,
      mcqBankIds,
      recipe: [{ type }],
      questionQuota: 1,
      mcqQuestions
    });
    const queue = materializeStudyQueue(plan);
    assert.equal(queue.length, 1, type);
    assert.equal(queue[0].type, type);
    assert.equal(queue[0].questionCount, 1);
  }
  assert.throws(() => createStudyPlan({
    sessionId: "quota-too-large",
    topicIds: ["topic-a"],
    recipe: [{ type: "problem" }],
    questionQuota: 10001
  }), /1 through 10000/);
});

test("whole-Test deadline survives restore and timeout leaves the exposed unanswered slot ungraded", () => {
  const plan = createStudyPlan({
    sessionId: "quota-timeout",
    topicIds: ["topic-a"],
    recipe: [{ type: "problem" }, { type: "problem" }],
    questionQuota: 2,
    testTimeLimitSeconds: 10,
    launchMode: "test"
  });
  const queue = materializeStudyQueue(plan);
  const state = createStudySessionState(plan, queue, 1000);
  assert.equal(state.testDeadlineAt, 11000);
  assert.equal(state.timedOutActivityId, null);
  assert.equal(validateStudySessionState({ ...state, testDeadlineAt: 11001 }), false);

  const studyPlan = createStudyPlan({
    sessionId: "quota-untimed-study",
    topicIds: ["topic-a"],
    recipe: [{ type: "problem", topicId: "topic-a" }],
    questionQuota: 1,
    launchMode: "study",
    testTimeLimitSeconds: 0
  });
  const studyState = createStudySessionState(studyPlan, materializeStudyQueue(studyPlan), 1000);
  assert.equal(studyState.testDeadlineAt, null);
  assert.equal(validateStudySessionState({ ...studyState, testDeadlineAt: 2000 }), false);
  const presented = markStudyActivityPresented(state, queue[0].activityId, 2000);
  const earlyTimeout = finishStudySession(presented.state, 10000, "test-timeout");
  assert.equal(earlyTimeout.success, false);
  assert.equal(earlyTimeout.reason, "test_deadline_not_reached");
  const checkpoint = checkpointStudyActivity(presented.state, {
    activityId: queue[0].activityId,
    topicId: "topic-a",
    partialWork: { step: 1 }
  }, 4000);
  const timeout = finishStudySession(checkpoint.state, 11000, "test-timeout");
  assert.equal(timeout.success, true);
  assert.equal(timeout.state.status, "ended");
  assert.equal(timeout.state.endReason, "test-timeout");
  assert.equal(timeout.state.cursor, 0);
  assert.deepEqual(timeout.state.outcomes, []);
  assert.equal(timeout.state.timedOutActivityId, queue[0].activityId);
  assert.equal(timeout.state.currentActivityState.partialWork.step, 1);
  assert.equal(validateStudySessionState(timeout.state), true);
  const restored = restoreStudySession(timeout.state);
  assert.equal(restored.success, true);
  assert.equal(restored.state.status, "ended");
  assert.equal(restored.state.endReason, "test-timeout");
  assert.equal(restored.state.timedOutActivityId, queue[0].activityId);

  const corrupted = { ...timeout.state, timedOutActivityId: queue[1].activityId };
  assert.equal(validateStudySessionState(corrupted), false);
});


test("pre-exposure preparation failures are bounded, persisted, and never consume a question slot", () => {
  const plan = createStudyPlan({
    sessionId: "quota-preparation-failures",
    topicIds: ["topic-a"],
    recipe: [{ type: "problem", topicId: "topic-a" }],
    questionQuota: 1
  });
  const queue = materializeStudyQueue(plan);
  let state = createStudySessionState(plan, queue, 100);
  for (let count = 1; count <= STUDY_ACTIVITY_PREPARATION_RETRY_LIMIT; count++) {
    const failure = recordStudyPreparationFailure(state, queue[0].activityId, 100 + count);
    assert.equal(failure.success, true);
    state = failure.state;
    assert.equal(state.preparationFailures[queue[0].activityId], count);
    assert.equal(state.cursor, 0);
    assert.equal(state.presentedActivityId, null);
    assert.deepEqual(state.outcomes, []);
  }
  const exhausted = recordStudyPreparationFailure(state, queue[0].activityId, 200);
  assert.equal(exhausted.success, false);
  assert.equal(exhausted.reason, "retry_limit_reached");
  assert.equal(exhausted.state.preparationFailures[queue[0].activityId], STUDY_ACTIVITY_PREPARATION_RETRY_LIMIT);
  assert.equal(validateStudySessionState(exhausted.state), true);
  const restored = restoreStudySession(exhausted.state);
  assert.equal(restored.success, true);
  assert.equal(restored.state.preparationFailures[queue[0].activityId], STUDY_ACTIVITY_PREPARATION_RETRY_LIMIT);

  const resumed = resumeStudySession(restored.state, 250);
  assert.equal(resumed.success, true);
  const presented = markStudyActivityPresented(resumed.state, queue[0].activityId, 300);
  assert.equal(presented.success, true);
  assert.deepEqual(presented.state.preparationFailures, {});
  assert.equal(validateStudySessionState(presented.state), true);
});

test("a generated question slot cannot be skipped or completed before it is presented", () => {
  const plan = createStudyPlan({
    sessionId: "quota-exposure",
    topicIds: ["topic-a"],
    recipe: [{ type: "problem", topicId: "topic-a" }],
    questionQuota: 1
  });
  const queue = materializeStudyQueue(plan);
  const state = createStudySessionState(plan, queue, 100);
  const premature = completeStudyActivity(state, {
    activityId: queue[0].activityId,
    type: "problem",
    status: "skipped"
  }, 200);
  assert.equal(premature.success, false);
  assert.equal(premature.reason, "activity_not_presented");
  assert.equal(premature.state.cursor, 0);
  assert.deepEqual(premature.state.outcomes, []);

  const presented = markStudyActivityPresented(state, queue[0].activityId, 300);
  assert.equal(presented.success, true);
  assert.equal(presented.state.presentedActivityId, queue[0].activityId);
  const partialState = { checkpoint: { step: 2, enteredValue: "12.5" } };
  const skipped = completeStudyActivity(presented.state, {
    activityId: queue[0].activityId,
    type: "problem",
    status: "skipped",
    partialState
  }, 400);
  assert.equal(skipped.success, true);
  assert.equal(skipped.state.status, "ended");
  assert.equal(skipped.state.cursor, 1);
  assert.equal(skipped.state.presentedActivityId, null);
  assert.equal(skipped.state.outcomes.length, 1);
  assert.deepEqual(skipped.state.outcomes[0].partialState, partialState);
});


test("repeated quota passes produce distinct linked-bundle identities", () => {
  const plan = createStudyPlan({
    sessionId: "quota-bundle-passes",
    topicIds: ["topic-a"],
    recipe: [
      { type: "equation-selection", topicId: "topic-a", bundle: "pair-a", bundleRole: "choose" },
      { type: "problem", topicId: "topic-a", bundle: "pair-a", bundleRole: "apply" }
    ],
    questionQuota: 4
  });
  const queue = materializeStudyQueue(plan);
  assert.equal(queue.length, 4);
  assert.notEqual(queue[0].bundleId, queue[2].bundleId);
  assert.equal(queue[0].bundleId, queue[1].bundleId);
  assert.equal(queue[2].bundleId, queue[3].bundleId);
});


test("legacy session plans restore with an inferred immutable launch mode", () => {
  const plan = createStudyPlan({
    sessionId: "legacy-test-plan",
    topicIds: ["topic-a"],
    recipe: [{ type: "problem" }],
    questionQuota: 1,
    testTimeLimitSeconds: 30,
    launchMode: "test"
  });
  const queue = materializeStudyQueue(plan);
  const state = createStudySessionState(plan, queue, 1000);
  const legacy = { ...state, plan: { ...state.plan } };
  delete legacy.plan.launchMode;
  const restored = restoreStudySession(legacy);
  assert.equal(restored.success, true);
  assert.equal(restored.state.plan.launchMode, "test");
  assert.equal(restored.state.plan.testTimeLimitSeconds, 30);
});


test("quota checkpoints reject stale activity snapshots without overwriting the current task", () => {
  const plan = createStudyPlan({
    sessionId: "quota-checkpoint-identity",
    topicIds: ["topic-a"],
    recipe: [{ type: "problem" }, { type: "problem" }],
    questionQuota: 2
  });
  const state = createStudySessionState(plan);
  const stale = checkpointStudyActivity(state, {
    activityId: "another-session:q1:a1",
    partialWork: { step: 1 }
  });
  assert.equal(stale.success, false);
  assert.equal(stale.reason, "activity_mismatch");
  assert.equal(stale.state.currentActivityState, null);
  const current = checkpointStudyActivity(state, {
    activityId: state.queue[0].activityId,
    partialWork: { step: 1 }
  });
  assert.equal(current.success, true);
  assert.deepEqual(current.state.currentActivityState.partialWork, { step: 1 });
});


test("persisted Study-session lifecycle and outcome timestamps are finite and state-consistent", () => {
  const plan = createStudyPlan({
    sessionId: "study-session-timestamp-integrity",
    topicIds: ["topic-a"],
    recipe: [{ type: "problem", topicId: "topic-a" }]
  });
  const queue = materializeStudyQueue(plan);
  const active = createStudySessionState(plan, queue, 1000);
  assert.equal(validateStudySessionState(active), true);

  for (const invalid of [NaN, Infinity, -Infinity, "not-a-timestamp"]) {
    assert.equal(validateStudySessionState({ ...active, pausedAt: invalid }), false);
    assert.equal(validateStudySessionState({ ...active, endedAt: invalid }), false);
  }
  assert.equal(validateStudySessionState({ ...active, pausedAt: 1500 }), false);
  assert.equal(validateStudySessionState({ ...active, endedAt: 1500 }), false);

  const paused = pauseStudySession(active, 1500).state;
  assert.equal(validateStudySessionState(paused), true);
  assert.equal(validateStudySessionState({ ...paused, pausedAt: NaN }), false);

  const presented = markStudyActivityPresented(active, queue[0].activityId, 2000);
  assert.equal(presented.success, true);
  const completed = completeStudyActivity(presented.state, {
    activityId: queue[0].activityId,
    type: queue[0].type,
    status: "completed"
  }, 3000).state;
  assert.equal(validateStudySessionState(completed), true);
  assert.equal(validateStudySessionState({ ...completed, endedAt: null }), false);
  for (const invalid of [NaN, Infinity, -Infinity, null, "not-a-timestamp"]) {
    const outcomes = [{ ...completed.outcomes[0], completedAt: invalid }];
    assert.equal(validateStudySessionState({ ...completed, outcomes }), false);
  }

  const endedEarly = finishStudySession(active, 4000, "finished-early").state;
  assert.equal(validateStudySessionState(endedEarly), true);
  assert.equal(validateStudySessionState({ ...endedEarly, endedAt: NaN }), false);

  const legacy = { ...active };
  delete legacy.pausedAt;
  delete legacy.endedAt;
  const restored = restoreStudySession(legacy);
  assert.equal(restored.success, true);
  assert.equal(restored.state.endedAt, null);
  assert.equal(Number.isFinite(restored.state.pausedAt), true);
});

test("session initialization and current activity projection preserve lifecycle semantics", () => {
  const plan = createStudyPlan({
    sessionId: "study-session-initial-state",
    topicIds: ["topic-a"],
    recipe: [{ type: "problem", topicId: "topic-a" }]
  });
  const queue = materializeStudyQueue(plan);
  const state = createStudySessionState(plan, queue, 1000);

  assert.equal(validateStudySessionState(state), true);
  assert.equal(state.status, "active");
  assert.equal(state.cursor, 0);
  assert.deepEqual(state.outcomes, []);
  assert.equal(state.presentedActivityId, null);
  assert.equal(state.pausedAt, null);
  assert.equal(state.endedAt, null);
  assert.deepEqual(getCurrentStudyActivity(state), queue[0]);
  assert.equal(getCurrentStudyActivity({ ...state, status: "paused" }), null);
  assert.equal(getCurrentStudyActivity({ ...state, status: "ended" }), null);
});

test("clearing persisted Study sessions removes the canonical key and reports storage failures", () => {
  const values = new Map([[STUDY_SESSION_STORAGE_KEY, "{\\"persisted\\":true}"]]);
  const storage = {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key)
  };
  assert.deepEqual(clearStudySession(storage), { success: true });
  assert.equal(values.has(STUDY_SESSION_STORAGE_KEY), false);

  const failingStorage = {
    ...storage,
    removeItem() { throw new Error("storage unavailable"); }
  };
  const result = clearStudySession(failingStorage);
  assert.equal(result.success, false);
  assert.equal(result.reason, "storage_clear_failed");
});
