/**
 * test/taxonomy_test.js
 * Regression tests for filesystem hierarchy ontology and generalized phi^-N mastery.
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
  penalizeAncestors,
  reinforceAncestors
} from "../src/mastery/engine.js";
import { phi, PHI_INV, PHI_INV2, PHI_INV3 } from "../src/mastery/constants.js";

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

  // Handles string topicId gracefully
  assert.deepEqual(getTopicAncestors("standalone_topic"), ["standalone_topic"]);

  // Handles null / empty values
  assert.deepEqual(getTopicAncestors(null), []);
  assert.deepEqual(getTopicAncestors({ id: "t1", category: "", subject: null }), ["t1"]);
});

test("generalized fractal mastery: instance inherits prior readiness from topic hierarchy via phi^-N", () => {
  const topic = {
    id: "test_topic_fractal",
    category: "TestCategory",
    subject: "TestSubject"
  };

  const eqNew = { id: "eq_test_unseen_1", baseFormula: "y = m * x + b" };

  // Before any attempts anywhere, mastery is 0
  assert.equal(getDecayedMastery(eqNew, topic), 0);

  // Record practice on the parent category
  recordAttempt("TestCategory", true, topic);

  // The unseen instance now inherits prior readiness from its parent category!
  const prior = getDecayedMastery(eqNew, topic);
  assert.ok(prior > 0, `expected prior readiness > 0, got ${prior}`);
  assert.ok(prior <= PHI_INV, `prior should not prematurely exceed PHI_INV (~0.618), got ${prior}`);
});

test("recordAttempt propagates evidence along the topic hierarchy", () => {
  const topic = {
    id: "test_helical_gears",
    category: "Gears",
    subject: "Machine Design"
  };

  const eq = { id: "eq_helical_demo_1", baseFormula: "C = d1 + d2" };

  // Record 3 consecutive successes
  recordAttempt(eq, true, topic);
  recordAttempt(eq, true, topic);
  recordAttempt(eq, true, topic);

  // Both the equation and its ancestors should show strong mastery
  const eqMastery = getDecayedMastery(eq, topic);
  const topicMastery = getDecayedMastery("test_helical_gears");
  const catMastery = getDecayedMastery("Gears");
  const subjMastery = getDecayedMastery("Machine Design");

  assert.ok(eqMastery > 0.8, `direct equation mastery should be high, got ${eqMastery}`);
  assert.ok(topicMastery > 0.8, `topic mastery should be high, got ${topicMastery}`);
  assert.ok(catMastery > 0.8, `category mastery should be high, got ${catMastery}`);
  assert.ok(subjMastery > 0.8, `subject mastery should be high, got ${subjMastery}`);
});

test("penalizeAncestors dampens confidence along the problem's DAG solve path", () => {
  const topic = { id: "test_dag_topic" };
  const step1 = "eq_dag_step_1";
  const step2 = "eq_dag_step_2";

  // Build some initial mastery
  recordAttempt(step1, true, topic);
  recordAttempt(step2, true, topic);
  const before1 = getDecayedMastery(step1, topic);

  // Fail on step 2, penalizing ancestors
  penalizeAncestors([step1], topic);

  const after1 = getDecayedMastery(step1, topic);
  assert.ok(after1 < before1, `ancestor mastery should decrease after penalty: ${before1} -> ${after1}`);
});
