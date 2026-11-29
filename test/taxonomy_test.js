/**
 * test/taxonomy_test.js
 * Regression tests for taxonomy utilities and calibrated, evidence-based mastery.
 * Run: node --test test/taxonomy_test.js
 */
import test from "node:test";
import assert from "node:assert/strict";

if (typeof globalThis.localStorage === "undefined") {
  const store = {};
  globalThis.localStorage = {
    getItem: k => store[k] ?? null,
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: k => { delete store[k]; },
    clear: () => { Object.keys(store).forEach(k => delete store[k]); }
  };
}
import {
  getTopicAncestors,
  recordAttempt,
  getDecayedMastery,
  getMasteryDetails,
  loadMastery,
  advanceProblemClock,
  penalizeAncestors,
  reinforceAncestors
} from "../src/mastery/engine.js";
import {
  saveProblemSession, loadProblemSession, restoreProblemSession,
  clearProblemSession, PROBLEM_SESSION_STORAGE_KEY
} from "../src/core/problem_session.js";
import {
  STORAGE_KEY_MASTERY,
  STORAGE_KEY_TOPIC_TICKS,
  STORAGE_KEY_MASTERY_CLOCK_VERSION,
  readMasteryStore,
  getTopicTicksMap,
  migrateMasteryClockModel
} from "../src/mastery/storage.js";

test("getTopicAncestors extracts hierarchy path correctly", () => {
  const topic = {
    id: "shafting_asme_design",
    category: "Shafting",
    subject: "Machine Design"
  };
  assert.deepEqual(getTopicAncestors(topic), [
    "shafting_asme_design",
    "Shafting",
    "Machine Design"
  ]);
  assert.deepEqual(getTopicAncestors("standalone_topic"), ["standalone_topic"]);
  assert.deepEqual(getTopicAncestors(null), []);
  assert.deepEqual(getTopicAncestors({ id: "t1", category: "", subject: null }), ["t1"]);
});

test("unseen formulas do not inherit mastery from another formula or topic labels", () => {
  const topic = {
    id: "test_topic_evidence_isolation",
    category: "TestCategoryEvidence",
    subject: "TestSubjectEvidence"
  };
  const knownEq = { id: "eq_test_known_formula", baseFormula: "y = m * x + b" };
  const unseenEq = { id: "eq_test_unseen_formula", baseFormula: "z = p * q" };

  assert.equal(getDecayedMastery(knownEq, topic), 0);
  assert.equal(getDecayedMastery(unseenEq, topic), 0);
  recordAttempt(knownEq, true, topic);

  const knownDetails = getMasteryDetails(knownEq, topic);
  assert.equal(knownDetails.hasAttempts, true);
  assert.equal(knownDetails.attempts, 1);
  assert.ok(knownDetails.score > 0.5 && knownDetails.score < 0.7);
  assert.equal(getMasteryDetails(unseenEq, topic).hasAttempts, false);
  assert.equal(getMasteryDetails(topic.id).hasAttempts, false);
  assert.equal(getMasteryDetails(topic.category).hasAttempts, false);
  assert.equal(getMasteryDetails(topic.subject).hasAttempts, false);
});

test("calibration uses observed attempts and exposes confidence separately", () => {
  const topic = { id: "test_topic_observed_window", equations: [], solverRelations: [] };
  const eq = { id: "eq_test_observed_window", baseFormula: "y = m * x + b" };

  recordAttempt(eq, true, topic.id);
  const oneCorrect = getMasteryDetails(eq, topic);
  assert.equal(oneCorrect.observedMastery, 1);
  assert.equal(oneCorrect.confidence, 1 / 7);
  assert.ok(Math.abs(oneCorrect.score - (0.5 + (1 / 7) * 0.5)) < 1e-12);

  recordAttempt(eq, false, topic.id);
  const mixed = getMasteryDetails(eq, topic);
  assert.equal(mixed.attempts, 2);
  assert.ok(mixed.observedMastery < oneCorrect.observedMastery);
  assert.ok(mixed.score < oneCorrect.score);
  assert.ok(mixed.score > 0);
});

test("explicit masteryId is the only formula-variant transfer mechanism", () => {
  const topic = { id: "test_topic_mastery_family", equations: [], solverRelations: [] };
  const siVariant = {
    id: "eq_test_variant_si",
    masteryId: "eq_test_generalized_formula",
    baseFormula: "s = F / A"
  };
  const usVariant = {
    id: "eq_test_variant_us",
    masteryId: "eq_test_generalized_formula",
    baseFormula: "s = F / A"
  };

  recordAttempt(siVariant, true, topic.id);
  const familyDetails = getMasteryDetails(usVariant, topic);
  assert.equal(familyDetails.hasAttempts, true);
  assert.equal(familyDetails.attempts, 1);
  assert.equal(familyDetails.key, "eq_test_generalized_formula");
});

test("explicit prerequisite penalties reduce only the named prerequisite", () => {
  const topic = { id: "test_dag_topic_isolated" };
  const prerequisite = { id: "eq_test_prerequisite", baseFormula: "a = b / c" };
  const unrelated = { id: "eq_test_unrelated", baseFormula: "x = y + z" };

  recordAttempt(prerequisite, true, topic.id);
  recordAttempt(prerequisite, true, topic.id);
  const before = getDecayedMastery(prerequisite, topic);
  const unrelatedBefore = getDecayedMastery(unrelated, topic);
  penalizeAncestors([prerequisite.id], topic);

  assert.ok(getDecayedMastery(prerequisite, topic) < before);
  assert.equal(getDecayedMastery(unrelated, topic), unrelatedBefore);
});

test("explicit prerequisite reinforcement only affects existing named records", () => {
  const topic = { id: "test_reinforce_topic" };
  const prerequisite = { id: "eq_test_reinforce_prereq", baseFormula: "a = b / c" };
  const unrelated = { id: "eq_test_reinforce_unrelated", baseFormula: "x = y + z" };

  recordAttempt(prerequisite, false, topic.id);
  const before = getDecayedMastery(prerequisite, topic);
  reinforceAncestors([prerequisite.id, unrelated.id], topic);

  assert.ok(getDecayedMastery(prerequisite, topic) > before);
  assert.equal(getMasteryDetails(unrelated, topic).hasAttempts, false);
});

test("version-2 generation-clock migration preserves attempts and resets incompatible ages once", () => {
  localStorage.setItem(STORAGE_KEY_MASTERY, JSON.stringify({
    eq_legacy_clock: { attempts: [true, false, true], lastTick: 97 }
  }));
  localStorage.setItem(STORAGE_KEY_TOPIC_TICKS, JSON.stringify({ legacy_topic: 103, common: 121 }));
  localStorage.setItem(STORAGE_KEY_MASTERY_CLOCK_VERSION, "2");

  assert.equal(migrateMasteryClockModel(), true);
  assert.deepEqual(readMasteryStore().eq_legacy_clock, {
    attempts: [true, false, true], lastTick: 0
  });
  assert.deepEqual(getTopicTicksMap(), {});
  assert.equal(localStorage.getItem(STORAGE_KEY_MASTERY_CLOCK_VERSION), "3");
  assert.equal(migrateMasteryClockModel(), false);
});


test("getTopicAncestors preserves arbitrary nested category paths", () => {
  assert.deepEqual(getTopicAncestors({
    id: "couplings_flexible_universal_joint",
    subject: "Machine Design",
    category: "Couplings",
    categoryPath: ["Couplings", "Flexible", "Kinematic Joints"]
  }), [
    "couplings_flexible_universal_joint",
    "Kinematic Joints",
    "Flexible",
    "Couplings",
    "Machine Design"
  ]);
});


test("generated problem sessions restore exact progress and Set-valued state", () => {
  const values = new Map();
  const storage = {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key)
  };
  const topic = { id: "test_problem_session_topic", equations: [], solverRelations: [] };
  const problem = {
    topicId: topic.id,
    statement: "A test system has specifications.",
    equations: [],
    solverRelations: [],
    solution: [
      { targetVar: "x", isAnswered: true, userVal: 12.5 },
      { targetVar: "y", isAnswered: false, draftValue: "4.25" }
    ],
    system: { _sciVars: new Set(["y"]), _u: {} },
    sciVars: new Set(["y"]),
    _masteryFeedbackIds: new Set(["eq_test_prerequisite"])
  };
  problem.solutionSteps = problem.solution;

  assert.equal(saveProblemSession(topic.id, problem, storage), true);
  assert.ok(values.has(PROBLEM_SESSION_STORAGE_KEY));
  const loaded = loadProblemSession(storage);
  assert.ok(loaded);
  assert.deepEqual(loaded.problem.sciVars, new Set(["y"]));
  assert.deepEqual(loaded.problem.system._sciVars, new Set(["y"]));
  assert.deepEqual(loaded.problem._masteryFeedbackIds, new Set(["eq_test_prerequisite"]));
  assert.equal(loaded.problem.solution[0].isAnswered, true);
  assert.equal(loaded.problem.solution[0].userVal, 12.5);
  assert.equal(loaded.problem.solution[1].draftValue, "4.25");
  assert.equal(loaded.problem.solutionSteps, loaded.problem.solution);

  const restored = restoreProblemSession([topic], [topic.id], storage);
  assert.equal(restored.topic, topic);
  assert.equal(restored.problem.statement, problem.statement);
  assert.equal(restoreProblemSession([topic], [], storage), null);
  clearProblemSession(storage);
  assert.equal(loadProblemSession(storage), null);
});

test("the generated-problem mastery clock advances only once on first real interaction", () => {
  localStorage.clear();
  loadMastery();
  const topic = { id: "test_problem_clock_topic", equations: [], solverRelations: [] };
  const eq = { id: "eq_test_problem_clock", baseFormula: "y = m * x + b" };
  recordAttempt(eq, true, topic.id);
  const before = getDecayedMastery(eq, topic);
  const skippedProblem = { topicId: topic.id };

  // A generated-but-untouched problem has no clock event: skipping it is inert.
  assert.deepEqual(getTopicTicksMap(), {});
  assert.equal(getDecayedMastery(eq, topic), before);

  assert.equal(advanceProblemClock(skippedProblem, topic.id), true);
  assert.deepEqual(getTopicTicksMap(), { [topic.id]: 1, common: 1 });
  assert.equal(advanceProblemClock(skippedProblem, topic.id), false);
  assert.deepEqual(getTopicTicksMap(), { [topic.id]: 1, common: 1 });
  assert.ok(getDecayedMastery(eq, topic) < before);

  // A later field in the same problem records evidence without another tick.
  recordAttempt(eq, true, topic.id);
  assert.equal(getMasteryDetails(eq, topic).attempts, 2);
  assert.deepEqual(getTopicTicksMap(), { [topic.id]: 1, common: 1 });
});
