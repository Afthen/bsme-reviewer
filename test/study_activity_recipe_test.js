import test from "node:test";
import assert from "node:assert/strict";
import { buildStudyActivityRecipe } from "../src/core/study_activity_recipe.js";
import { createStudyPlan, materializeStudyQueue } from "../src/core/study_session.js";

function materialize(activityTypes) {
  const recipe = buildStudyActivityRecipe(activityTypes);
  const plan = createStudyPlan({
    sessionId: "study-ordered-activity-recipe",
    topicIds: ["powerplant_design_boiler"],
    mcqBankIds: ["mcq-test-bank"],
    recipe,
    rounds: 1,
    seed: "ordered-recipe"
  });
  return { plan, queue: materializeStudyQueue(plan) };
}

test("MCQ and unit conversion before the scenario pair stay ordered in one contiguous lesson", () => {
  const selected = ["mcq", "unit-conversion", "equation-selection", "problem"];
  const { plan, queue } = materialize(selected);

  assert.deepEqual(plan.recipe.map(entry => entry.type), selected);
  assert.deepEqual(queue.map(activity => activity.type), selected);
  assert.ok(plan.recipe.every(entry => entry.sequenceGroup === "lesson"));
  assert.equal(queue[2].bundleId, queue[3].bundleId);
  assert.equal(queue[2].bundleRole, "choose");
  assert.equal(queue[3].bundleRole, "apply");
});

test("reversed scenario selection and intervening activities retain their original order", () => {
  const selected = ["problem", "unit-conversion", "equation-selection"];
  const { plan, queue } = materialize(selected);

  assert.deepEqual(plan.recipe.map(entry => entry.type), selected);
  assert.deepEqual(queue.map(activity => activity.type), selected);
  assert.ok(plan.recipe.every(entry => entry.sequenceGroup === "lesson"));
  assert.equal(queue[0].bundleId, queue[2].bundleId);
  assert.equal(queue[0].bundleRole, "apply");
  assert.equal(queue[2].bundleRole, "choose");
});

test("activities after the scenario pair remain ordered and outside the lesson group", () => {
  const selected = ["equation-selection", "problem", "mcq", "unit-conversion"];
  const { plan, queue } = materialize(selected);

  assert.deepEqual(plan.recipe.map(entry => entry.type), selected);
  assert.deepEqual(queue.map(activity => activity.type), selected);
  assert.equal(plan.recipe[0].sequenceGroup, "lesson");
  assert.equal(plan.recipe[1].sequenceGroup, "lesson");
  assert.equal(plan.recipe[2].sequenceGroup, null);
  assert.equal(plan.recipe[3].sequenceGroup, null);
  assert.equal(queue[0].bundleId, queue[1].bundleId);
});

test("selections without both scenario activities do not create a lesson group", () => {
  const selected = ["mcq", "unit-conversion"];
  const { plan, queue } = materialize(selected);

  assert.deepEqual(plan.recipe.map(entry => entry.type), selected);
  assert.deepEqual(queue.map(activity => activity.type), selected);
  assert.ok(plan.recipe.every(entry => entry.sequenceGroup === undefined));
});

test("invalid or duplicate activity selections are rejected", () => {
  assert.throws(() => buildStudyActivityRecipe([]), /non-empty ordered array/);
  assert.throws(() => buildStudyActivityRecipe(["problem", "unknown"]), /unique supported activity types/);
  assert.throws(() => buildStudyActivityRecipe(["problem", "problem"]), /unique supported activity types/);
});
