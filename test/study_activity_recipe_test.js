import test from "node:test";
import assert from "node:assert/strict";
import { buildStudyActivityRecipe } from "../src/core/study/study_activity_recipe.js";
import { STUDY_ACTIVITY_TYPES, isStudyActivityType } from "../src/core/study/study_types.js";
import { createStudyPlan, materializeStudyQueue } from "../src/core/study/study_session.js";
function materialize(activityTypes, rounds = 1) {
    const recipe = buildStudyActivityRecipe(activityTypes);
    const plan = createStudyPlan({
        sessionId: "study-independent-mode-recipe",
        topicIds: ["powerplant_design_boiler"],
        mcqBankIds: ["mcq-test-bank"],
        recipe,
        rounds,
        seed: "independent-modes"
    });
    return { plan, queue: materializeStudyQueue(plan) };
}
test("selected modes stay in selection order and each creates an independent activity", () => {
    const selected = ["mcq", "unit-conversion", "equation-selection", "problem"];
    const { plan, queue } = materialize(selected);
    assert.deepEqual(plan.recipe.map(entry => entry.type), selected);
    assert.deepEqual(queue.map(activity => activity.type), selected);
    assert.ok(plan.recipe.every(entry => !entry.sequenceGroup && !entry.bundle));
    assert.ok(queue.every(activity => !activity.bundleId && !activity.bundleRole));
    assert.notEqual(queue[2].activityId, queue[3].activityId);
});
test("each round repeats the independent ordered mode sequence with unique activity identities", () => {
    const selected = ["problem", "unit-conversion", "equation-selection", "mcq"];
    const { queue } = materialize(selected, 2);
    assert.deepEqual(queue.slice(0, 4).map(activity => activity.type), selected);
    assert.deepEqual(queue.slice(4, 8).map(activity => activity.type), selected);
    assert.equal(new Set(queue.map(activity => activity.activityId)).size, 8);
    assert.ok(queue.every(activity => activity.bundleId === null));
});
test("problem generation and equation identification do not share a scenario", () => {
    const { plan, queue } = materialize(["problem", "equation-selection"]);
    assert.deepEqual(plan.recipe.map(entry => entry.type), ["problem", "equation-selection"]);
    assert.ok(queue.every(activity => !activity.bundleId));
});
test("single modes can run without unrelated scope requirements", () => {
    const recipe = buildStudyActivityRecipe(["unit-conversion"]);
    assert.deepEqual(recipe, [{ type: "unit-conversion" }]);
});
test("invalid, duplicate, and empty mode selections are rejected", () => {
    assert.throws(() => buildStudyActivityRecipe([]), /non-empty ordered array/);
    assert.throws(() => buildStudyActivityRecipe(["problem", "unknown"]), /unique supported/);
    assert.throws(() => buildStudyActivityRecipe(["mcq", "mcq"]), /unique supported/);
});
test("one cycle round-robins selected modes and visits every selected topic", () => {
    const topics = ["topic-a", "topic-b", "topic-c"];
    const recipe = buildStudyActivityRecipe(["problem", "mcq", "equation-selection", "unit-conversion"], { topicIds: topics, mcqBlockSize: 12 });
    assert.deepEqual(recipe, [
        { type: "problem", topicId: "topic-a" },
        { type: "mcq", blockSize: 12 },
        { type: "equation-selection", topicId: "topic-a" },
        { type: "unit-conversion" },
        { type: "problem", topicId: "topic-b" },
        { type: "equation-selection", topicId: "topic-b" },
        { type: "problem", topicId: "topic-c" },
        { type: "equation-selection", topicId: "topic-c" }
    ]);
    const plan = createStudyPlan({
        sessionId: "complete-scope-cycle",
        topicIds: topics,
        mcqBankIds: ["bank-a", "bank-b"],
        recipe,
        rounds: 2,
        seed: "complete-scope-cycle"
    });
    const queue = materializeStudyQueue(plan);
    assert.equal(queue.length, recipe.length * 2);
    assert.deepEqual(queue.slice(0, recipe.length).map(item => [item.type, item.topicId]), recipe.map(item => [item.type, item.topicId || null]));
    assert.ok(queue.filter(item => item.type === "mcq").every(item => item.bankId === null));
    assert.ok(queue.filter(item => item.type === "problem" || item.type === "equation-selection")
        .every(item => topics.includes(item.topicId)));
});
test("MCQ banks become independent ordered lanes in the heterogeneous recipe", () => {
    const recipe = buildStudyActivityRecipe(["problem", "mcq", "unit-conversion"], { topicIds: ["topic-a"], mcqBankIds: ["bank-a", "bank-b"] });
    assert.deepEqual(recipe, [
        { type: "problem", topicId: "topic-a" },
        { type: "mcq", bankId: "bank-a", blockSize: 5 },
        { type: "unit-conversion" },
        { type: "mcq", bankId: "bank-b", blockSize: 5 }
    ]);
});
test("an explicitly empty MCQ inventory removes only the unavailable lane in a mixed recipe", () => {
    const recipe = buildStudyActivityRecipe(["mcq", "problem", "unit-conversion"], { topicIds: ["topic-a"], mcqBankIds: [] });
    assert.deepEqual(recipe, [
        { type: "problem", topicId: "topic-a" },
        { type: "unit-conversion" }
    ]);
    assert.deepEqual(buildStudyActivityRecipe(["mcq"], { mcqBankIds: [] }), []);
});
test("shared Study activity registry is immutable and narrows unknown runtime values", () => {
    assert.equal(Object.isFrozen(STUDY_ACTIVITY_TYPES), true);
    assert.deepEqual(STUDY_ACTIVITY_TYPES, [
        "problem", "mcq", "equation-selection", "unit-conversion"
    ]);
    for (const activityType of STUDY_ACTIVITY_TYPES) {
        assert.equal(isStudyActivityType(activityType), true);
    }
    assert.equal(isStudyActivityType("unsupported"), false);
    assert.equal(isStudyActivityType(null), false);
});
test("recipe construction preserves caller-owned scope and caps MCQ blocks", () => {
    const topicIds = ["topic-a", "topic-b"];
    const mcqBankIds = ["bank-a", "bank-b"];
    const recipe = buildStudyActivityRecipe(["problem", "mcq"], {
        topicIds,
        mcqBankIds,
        mcqBlockSize: 20000
    });
    assert.deepEqual(topicIds, ["topic-a", "topic-b"]);
    assert.deepEqual(mcqBankIds, ["bank-a", "bank-b"]);
    assert.deepEqual(recipe, [
        { type: "problem", topicId: "topic-a" },
        { type: "mcq", bankId: "bank-a", blockSize: 10000 },
        { type: "problem", topicId: "topic-b" },
        { type: "mcq", bankId: "bank-b", blockSize: 10000 }
    ]);
});
