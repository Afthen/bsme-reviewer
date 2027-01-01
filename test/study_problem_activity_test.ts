import test from "node:test";
import assert from "node:assert/strict";
import { prepareStudyProblemActivity } from "@ui/study/study_problem_activity.js";

function createServices(overrides = {}) {
  const topic = { id: "topic-a", title: "Elastic Curve" };
  const problem = { id: "problem-a" };
  const state = {
    status: "active",
    plan: { seed: "session-seed" },
    queue: [{ bundleId: "bundle-a" }],
    cursor: 1,
    currentActivityState: { activityId: "problem-1", selectedEquationIds: ["eq-1"] }
  };
  const calls = [];
  const defaults = {
    getState: () => state,
    isCurrentActiveActivity: () => true,
    loadTopics: async ids => {
      assert.deepEqual(ids, ["topic-a"]);
      return [topic];
    },
    getStorageKey: () => "study:activity:problem-1",
    restoreProblemSession: () => null,
    restoreLegacyProblemSession: () => null,
    saveProblemSession: (...args) => calls.push(["save", ...args]),
    generateStructuredProblem: (value, seed) => {
      calls.push(["structured", value, seed]);
      return { topic: value, problem };
    },
    generateProblem: (value, seed) => {
      calls.push(["problem", value, seed]);
      return { topic: value, problem: { id: "fallback-problem" } };
    },
    generateEquationProblem: (value, seed) => {
      calls.push(["equation", value, seed]);
      return { topic: value, problem };
    },
    checkpoint: snapshot => {
      calls.push(["checkpoint", snapshot]);
      return { success: true, state: { ...state, currentActivityState: snapshot } };
    },
    setState: value => calls.push(["set-state", value]),
    persist: () => calls.push(["persist"])
  };
  return { topic, problem, state, calls, services: { ...defaults, ...overrides } };
}

test("problem activity uses deterministic seed, generates once, and checkpoints its selected-equation evidence", async () => {
  const activity = {
    activityId: "problem-1", type: "problem", round: 2, recipeIndex: 3,
    topicId: "topic-a", bundleId: null
  };
  const { topic, problem, calls, services } = createServices();
  const result = await prepareStudyProblemActivity(activity, services);
  assert.deepEqual(result, { topic, problem, selectedEquationIds: ["eq-1"] });
  assert.deepEqual(calls.map(call => call[0]), ["structured", "save", "checkpoint", "set-state", "persist"]);
  assert.equal(calls[0][2], "session-seed:2:3:topic-a:problem");
  assert.deepEqual(calls[2][1], {
    activityId: "problem-1", topicId: "topic-a", hasProblemSnapshot: true,
    selectedEquationIds: ["eq-1"]
  });
});

test("problem activity falls back to the canonical word-problem generator when structured generation has no valid candidate", async () => {
  const activity = {
    activityId: "problem-1", type: "problem", round: 2, recipeIndex: 3,
    topicId: "topic-a", bundleId: null
  };
  const { topic, calls, services } = createServices();
  services.generateStructuredProblem = (value, seed) => {
    calls.push(["structured", value, seed]);
    return null;
  };
  const result = await prepareStudyProblemActivity(activity, services);
  assert.deepEqual(result, {
    topic,
    problem: { id: "fallback-problem" },
    selectedEquationIds: ["eq-1"]
  });
  assert.deepEqual(calls.map(call => call[0]), [
    "structured", "problem", "save", "checkpoint", "set-state", "persist"
  ]);
  assert.equal(calls[0][2], "session-seed:2:3:topic-a:problem");
  assert.equal(calls[1][2], "session-seed:2:3:topic-a:problem");
});

test("legacy checkpointed sessions migrate their saved problem into the per-activity key", async () => {
  const activity = {
    activityId: "problem-1", type: "problem", round: 1, recipeIndex: 0,
    topicId: "topic-a", bundleId: null
  };
  const restored = { topic: { id: "topic-a" }, problem: { id: "legacy-problem" } };
  const { calls, services } = createServices({
    restoreLegacyProblemSession: () => restored
  });
  const result = await prepareStudyProblemActivity(activity, services);
  assert.equal(result.problem.id, "legacy-problem");
  assert.equal(calls.some(call => call[0] === "structured" || call[0] === "equation"), false);
  assert.deepEqual(calls[0], ["save", "topic-a", restored.problem, "study:activity:problem-1"]);
});

test("linked bundles fail closed when their required snapshot is missing", async () => {
  const activity = {
    activityId: "problem-1", type: "problem", round: 1, recipeIndex: 0,
    topicId: "topic-a", bundleId: "bundle-a"
  };
  const { calls, services } = createServices();
  await assert.rejects(prepareStudyProblemActivity(activity, services), /linked scenario.*could not be restored/);
  assert.equal(calls.some(call => call[0] === "structured" || call[0] === "equation"), false);
});

test("stale queue work and missing topic identifiers do not generate or checkpoint", async () => {
  const activity = {
    activityId: "problem-1", type: "problem", round: 1, recipeIndex: 0,
    topicId: "topic-a", bundleId: null
  };
  const stale = createServices({ isCurrentActiveActivity: () => false });
  assert.equal(await prepareStudyProblemActivity(activity, stale.services), null);
  assert.deepEqual(stale.calls, []);
  await assert.rejects(prepareStudyProblemActivity({ ...activity, topicId: null }, stale.services), /no topic/);
});

test("problem continuation stays disabled until all visible solution steps are answered", async () => {
  const { updateStudyProblemContinueButton } = await import("@ui/study/study_problem_activity.js");
  const button = { textContent: "", disabled: false, title: "" };
  let problem = { solution: [
    { isFaded: false, isAnswered: true },
    { isFaded: true, isAnswered: false },
    { isFaded: false, isAnswered: false }
  ] };
  const services = { isStudyProblem: () => true, getButton: () => button, getProblem: () => problem };
  updateStudyProblemContinueButton(services);
  assert.equal(button.textContent, "Continue to next activity");
  assert.equal(button.disabled, true);
  assert.equal(button.title, "Complete the visible solution steps, or use Skip");
  problem = { solution: [
    { isFaded: false, isAnswered: true },
    { isFaded: true, isAnswered: false }
  ] };
  updateStudyProblemContinueButton(services);
  assert.equal(button.disabled, false);
  assert.equal(button.title, "Continue your Study session");
});

test("problem continuation does not mutate controls outside an active Study problem", async () => {
  const { updateStudyProblemContinueButton } = await import("@ui/study/study_problem_activity.js");
  let buttonReads = 0;
  updateStudyProblemContinueButton({
    isStudyProblem: () => false,
    getButton: () => { buttonReads += 1; return null; },
    getProblem: () => null
  });
  assert.equal(buttonReads, 0);
});

test("current problem view preserves queue identity and renders structured assessments", async () => {
  const { renderCurrentProblemView } = await import("@ui/study/study_problem_activity.js");
  const topic = { id: "topic-a", solverRelations: ["topic-relation"], equations: ["topic-equation"], applicationReference: { id: "ref-a" } };
  const problem = {
    assessmentQuestion: { kind: "structured-multi-step", steps: [] },
    spatialView: null,
    solverRelations: null,
    equations: null
  };
  const calls = [];
  const diagram = { replaceChildren: () => calls.push(["spatial"]) };
  const problemRoot = {
    querySelector: selector => {
      assert.equal(selector, "#p-spatial-diagram");
      return diagram;
    }
  };
  const button = { dataset: {} };
  renderCurrentProblemView({
    getTopic: () => topic,
    getProblem: () => problem,
    getActivity: () => ({ activityId: "activity-a", type: "problem" }),
    getNextButton: () => button,
    getProblemRoot: () => problemRoot,
    renderStructuredAssessment: (...args) => calls.push(["structured", ...args]),
    renderProblem: (...args) => calls.push(["problem", ...args]),
    renderTopicBadge: value => calls.push(["badge", value])
  });
  assert.equal(button.dataset.studyActivityId, "activity-a");
  assert.deepEqual(calls.map(call => call[0]), ["spatial", "structured", "badge"]);
  assert.deepEqual(calls[1], [
    "structured", problemRoot, problem.assessmentQuestion
  ]);
});

test("current problem view falls back to the canonical problem renderer and topic metadata", async () => {
  const { renderCurrentProblemView } = await import("@ui/study/study_problem_activity.js");
  const topic = { id: "topic-a", solverRelations: ["topic-relation"], equations: ["topic-equation"], applicationReference: null };
  const problem = { assessmentQuestion: null, solverRelations: null, equations: null };
  const calls = [];
  renderCurrentProblemView({
    getTopic: () => topic,
    getProblem: () => problem,
    getActivity: () => null,
    getNextButton: () => null,
    getProblemRoot: () => null,
    renderStructuredAssessment: (...args) => calls.push(["structured", ...args]),
    renderProblem: (...args) => calls.push(["problem", ...args]),
    renderTopicBadge: value => calls.push(["badge", value])
  });
  assert.deepEqual(calls[0], ["problem", problem, ["topic-relation"], "topic-a", ["topic-equation"], null]);
  assert.deepEqual(calls[1], ["badge", topic]);
});

test("current problem view supplies empty relation and equation arrays when both sources omit them", async () => {
  const { renderCurrentProblemView } = await import("@ui/study/study_problem_activity.js");
  const topic = { id: "topic-a", applicationReference: null };
  const problem = { assessmentQuestion: null };
  const calls = [];
  renderCurrentProblemView({
    getTopic: () => topic,
    getProblem: () => problem,
    getActivity: () => null,
    getNextButton: () => null,
    getProblemRoot: () => null,
    renderStructuredAssessment: (...args) => calls.push(["structured", ...args]),
    renderProblem: (...args) => calls.push(["problem", ...args]),
    renderTopicBadge: value => calls.push(["badge", value])
  });
  assert.deepEqual(calls[0], ["problem", problem, [], "topic-a", [], null]);
  assert.deepEqual(calls[1], ["badge", topic]);
});

test("current problem view leaves the page unchanged when topic or problem is missing", async () => {
  const { renderCurrentProblemView } = await import("@ui/study/study_problem_activity.js");
  let reads = 0;
  renderCurrentProblemView({
    getTopic: () => null,
    getProblem: () => null,
    getActivity: () => null,
    getNextButton: () => { reads += 1; return null; },
    getProblemRoot: () => null,
    renderStructuredAssessment: () => { reads += 1; },
    renderProblem: () => { reads += 1; },
    renderTopicBadge: () => { reads += 1; }
  });
  assert.equal(reads, 0);
});

test("structured assessment spatial context dispatches projection and legacy views without mastery effects", async () => {
  const { renderStructuredAssessmentSpatialContext } = await import("@ui/assessment/structured_assessment_view.js");
  const calls = [];
  const svgNode = { kind: "svg-node" };
  const legacyNode = { kind: "legacy-node" };
  const diagram = {
    replaceChildren: () => calls.push(["clear"]),
    appendChild: node => calls.push(["append", node])
  };
  const root = {
    querySelector: selector => {
      assert.equal(selector, "#p-spatial-diagram");
      return diagram;
    }
  };
  const renderers = {
    renderSpatialSvg: value => {
      calls.push(["projection", value]);
      return svgNode;
    },
    renderSpatialModel: value => {
      calls.push(["legacy", value]);
      return legacyNode;
    }
  };
  const projection = {
    kind: "projection-layout",
    projection: {},
    layout: {},
    title: "shaft",
    description: "shaft projection"
  };
  renderStructuredAssessmentSpatialContext(root, projection, renderers);
  assert.deepEqual(calls, [
    ["clear"],
    ["projection", projection],
    ["append", svgNode]
  ]);
  calls.length = 0;

  const model = { id: "legacy-spatial-model" };
  renderStructuredAssessmentSpatialContext(root, { kind: "legacy-model", model }, renderers);
  assert.deepEqual(calls, [
    ["clear"],
    ["legacy", model],
    ["append", legacyNode]
  ]);
  calls.length = 0;

  renderStructuredAssessmentSpatialContext(root, null, renderers);
  assert.deepEqual(calls, [["clear"]]);
  assert.throws(
    () => renderStructuredAssessmentSpatialContext(root, { kind: "unsupported" }, renderers),
    /Unsupported structured-assessment spatial view kind/
  );
});

test("quick on-the-go mode accepts a tagged quick problem on the first try", async () => {
  const activity = {
    activityId: "problem-1", type: "problem", round: 2, recipeIndex: 3,
    topicId: "topic-a", bundleId: null
  };
  const { topic, services } = createServices();
  services.getState = () => ({
    status: "active",
    plan: { seed: "session-seed", launchMode: "quick" },
    queue: [{ bundleId: "bundle-a" }],
    cursor: 1,
    currentActivityState: { activityId: "problem-1", selectedEquationIds: ["eq-1"] }
  });
  let calls = 0;
  services.generateStructuredProblem = (value, seed, options) => {
    calls += 1;
    return { topic: value, problem: { id: "quick-problem", quickAnswer: true } };
  };
  services.generateProblem = (value, seed, options) => {
    calls += 1;
    return { topic: value, problem: { id: "fallback", quickAnswer: true } };
  };
  const result = await prepareStudyProblemActivity(activity as any, services as any);
  assert.equal(result.problem.id, "quick-problem");
  assert.equal(calls, 1);
});
