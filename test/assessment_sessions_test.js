import assert from "node:assert/strict";
import { test } from "node:test";
import { createAssessmentSessionController } from "../src/ui/assessment/assessment_sessions.js";
import { MESL_STATICS_TOPICS } from "../src/curriculum/mesl/courses/statics.js";
import { MESL_TRIGONOMETRY_TOPICS } from "../src/curriculum/mesl/trigonometry.js";
const GENERATED_MCQ_SETS_KEY = "bsme.generatedMcqSets.v1";
const GENERATED_MCQ_SNAPSHOT_KEY = "bsme.generatedMcqSnapshot.v1";
function installEnvironment(t, restoreResult) {
    const previous = {
        localStorage: globalThis.localStorage,
        document: globalThis.document
    };
    const values = new Map([
        [GENERATED_MCQ_SETS_KEY, JSON.stringify([{
                    id: "generated:statics",
                    title: "Generated · Statics",
                    questions: [{ id: "question-1", q: "Question", options: ["A", "B"], answer: "A" }]
                }])],
        [GENERATED_MCQ_SNAPSHOT_KEY, JSON.stringify({ version: 1, phase: "active" })]
    ]);
    globalThis.localStorage = {
        getItem(key) { return values.get(key) ?? null; },
        setItem(key, value) { values.set(key, String(value)); },
        removeItem(key) { values.delete(key); }
    };
    globalThis.document = {
        addEventListener() { },
        getElementById() { return null; }
    };
    t.after(() => {
        if (previous.localStorage === undefined)
            delete globalThis.localStorage;
        else
            globalThis.localStorage = previous.localStorage;
        if (previous.document === undefined)
            delete globalThis.document;
        else
            globalThis.document = previous.document;
    });
    let restoreCalls = 0;
    const controller = createAssessmentSessionController({
        getTopics: async () => [],
        mcq: {
            eventName: "bsme:study-mcq-state-changed",
            renderMcqSets() { },
            startMcqStudyActivity() { return true; },
            getMcqStudySnapshot() { return null; },
            restoreMcqStudyActivity() {
                restoreCalls += 1;
                return restoreResult;
            }
        }
    });
    return { controller, values, getRestoreCalls: () => restoreCalls };
}
test("saved generated MCQ session detection requires both a valid bank and a snapshot", t => {
    const { controller, values } = installEnvironment(t, true);
    assert.equal(controller.hasSavedMcqSession(), true);
    values.delete(GENERATED_MCQ_SNAPSHOT_KEY);
    assert.equal(controller.hasSavedMcqSession(), false);
    values.set(GENERATED_MCQ_SNAPSHOT_KEY, JSON.stringify({ version: 1 }));
    values.set(GENERATED_MCQ_SETS_KEY, JSON.stringify([{ id: "broken" }]));
    assert.equal(controller.hasSavedMcqSession(), false);
});
test("restoring a generated MCQ session retains active state when restoration succeeds", t => {
    const { controller, values } = installEnvironment(t, true);
    assert.equal(controller.restoreMcqSession([]), true);
    assert.equal(controller.isActive(), true);
    assert.equal(values.has(GENERATED_MCQ_SETS_KEY), true);
    assert.equal(values.has(GENERATED_MCQ_SNAPSHOT_KEY), true);
});
test("failed generated MCQ restoration clears persisted state and releases the launcher", t => {
    const { controller, values } = installEnvironment(t, false);
    assert.equal(controller.restoreMcqSession([]), false);
    assert.equal(controller.isActive(), false);
    assert.equal(values.has(GENERATED_MCQ_SETS_KEY), false);
    assert.equal(values.has(GENERATED_MCQ_SNAPSHOT_KEY), false);
});
test("empty persisted generated banks are discarded before restoration", t => {
    const { controller, values, getRestoreCalls } = installEnvironment(t, true);
    values.set(GENERATED_MCQ_SETS_KEY, JSON.stringify([]));
    assert.equal(controller.restoreMcqSession([]), false);
    assert.equal(getRestoreCalls(), 0);
    assert.equal(controller.isActive(), false);
    assert.equal(values.has(GENERATED_MCQ_SETS_KEY), false);
    assert.equal(values.has(GENERATED_MCQ_SNAPSHOT_KEY), false);
});
test("malformed persisted generated banks are discarded before restoration", t => {
    const { controller, values, getRestoreCalls } = installEnvironment(t, true);
    values.set(GENERATED_MCQ_SETS_KEY, JSON.stringify([{
            id: "generated:broken",
            title: "Broken generated bank",
            questions: [{ id: "question-without-options" }]
        }]));
    assert.equal(controller.restoreMcqSession([]), false);
    assert.equal(getRestoreCalls(), 0);
    assert.equal(controller.isActive(), false);
    assert.equal(values.has(GENERATED_MCQ_SETS_KEY), false);
    assert.equal(values.has(GENERATED_MCQ_SNAPSHOT_KEY), false);
});
test("persisted structured assessment restores recompute cached evaluations", async () => {
    const { restorePersistedAssessmentAttempt } = await import("../src/ui/assessment/structured_assessment_view.js");
    const question = {
        id: "structured:persistence:mass",
        kind: "structured-multi-step",
        response: {
            kind: "structured",
            fields: [{
                    id: "mass",
                    label: "Mass",
                    response: {
                        kind: "numeric",
                        targetQuantityId: "mass",
                        expectedValue: 10,
                        unit: "kg",
                        absoluteTolerance: 0,
                        relativeTolerance: 0
                    }
                }]
        }
    };
    const restored = restorePersistedAssessmentAttempt(question, {
        version: 1,
        questionId: question.id,
        submittedAt: 1_700_000_000_000,
        submission: {
            kind: "structured",
            fields: { mass: { kind: "numeric", value: 5, unit: "kg" } }
        },
        evaluation: { status: "correct", isCorrect: true, score: 1, feedback: "forged cached score" }
    });
    assert.ok(restored);
    assert.equal(restored.evaluation.status, "incorrect");
    assert.equal(restored.evaluation.isCorrect, false);
    assert.equal(restored.evaluation.score, 0);
    assert.notEqual(restored.evaluation.feedback, "forged cached score");
});
test("persisted structured assessment normalizes field data before recomputing its evaluation", async () => {
    const { restorePersistedAssessmentAttempt } = await import("../src/ui/assessment/structured_assessment_view.js");
    const { evaluateAssessmentResponse } = await import("../src/core/assessment/assessment_validation.js");
    const question = {
        id: "structured:persistence:normalized",
        kind: "structured-multi-step",
        response: {
            kind: "structured",
            fields: [{
                    id: "mass",
                    label: "Mass",
                    response: {
                        kind: "numeric",
                        targetQuantityId: "mass",
                        expectedValue: 10,
                        unit: "kg",
                        absoluteTolerance: 0,
                        relativeTolerance: 0
                    }
                }]
        }
    };
    const submission = {
        kind: "structured",
        fields: {
            mass: { kind: "numeric", value: 5, unit: "kg" },
            obsolete: { kind: "unrecognized" }
        }
    };
    assert.equal(evaluateAssessmentResponse(question, submission).status, "invalid");
    const restored = restorePersistedAssessmentAttempt(question, {
        version: 1,
        questionId: question.id,
        submittedAt: 1_700_000_000_000,
        submission,
        evaluation: { status: "correct", isCorrect: true, score: 1, feedback: "forged cached score" }
    });
    assert.ok(restored);
    assert.deepEqual(Object.keys(restored.submission.fields), ["mass"]);
    assert.equal(restored.evaluation.status, "incorrect");
    assert.equal(restored.evaluation.isCorrect, false);
    assert.equal(restored.evaluation.score, 0);
    assert.notEqual(restored.evaluation.feedback, "forged cached score");
});
test("persisted structured assessment recovers malformed field containers without throwing", async () => {
    const { restorePersistedAssessmentAttempt } = await import("../src/ui/assessment/structured_assessment_view.js");
    const { evaluateAssessmentResponse } = await import("../src/core/assessment/assessment_validation.js");
    const question = {
        id: "structured:persistence:malformed",
        kind: "structured-multi-step",
        response: {
            kind: "structured",
            fields: [{
                    id: "mass",
                    label: "Mass",
                    response: {
                        kind: "numeric",
                        targetQuantityId: "mass",
                        expectedValue: 10,
                        unit: "kg",
                        absoluteTolerance: 0,
                        relativeTolerance: 0
                    }
                }]
        }
    };
    const restored = restorePersistedAssessmentAttempt(question, {
        version: 1,
        questionId: question.id,
        submittedAt: 1_700_000_000_000,
        submission: { kind: "structured", fields: null },
        evaluation: { status: "correct", isCorrect: true, score: 1, feedback: "forged cached score" }
    });
    assert.ok(restored);
    assert.equal(restored.evaluation.status, "invalid");
    assert.equal(restored.evaluation.isCorrect, null);
    assert.equal(restored.evaluation.score, null);
    assert.doesNotThrow(() => evaluateAssessmentResponse(question, { kind: "structured", fields: null }));
    assert.equal(evaluateAssessmentResponse(question, { kind: "structured", fields: null }).status, "invalid");
});
test("persisted structured assessment can recover when cached evaluation is absent", async () => {
    const { restorePersistedAssessmentAttempt } = await import("../src/ui/assessment/structured_assessment_view.js");
    const question = {
        id: "structured:persistence:missing-cache",
        kind: "structured-multi-step",
        response: {
            kind: "structured",
            fields: [{
                    id: "mass",
                    label: "Mass",
                    response: {
                        kind: "numeric",
                        targetQuantityId: "mass",
                        expectedValue: 10,
                        unit: "kg",
                        absoluteTolerance: 0,
                        relativeTolerance: 0
                    }
                }]
        }
    };
    const restored = restorePersistedAssessmentAttempt(question, {
        version: 1,
        questionId: question.id,
        submittedAt: 1_700_000_000_000,
        submission: {
            kind: "structured",
            fields: { mass: { kind: "numeric", value: 10, unit: "kg" } }
        }
    });
    assert.ok(restored);
    assert.equal(restored.evaluation.status, "correct");
    assert.equal(restored.evaluation.score, 1);
});
test("structured assessment evidence retains attempts beyond the former 200-record cap", async (t) => {
    const { persistAssessmentAttempt, restoreLatestPersistedAssessmentAttempt } = await import("../src/ui/assessment/structured_assessment_view.js");
    const key = "bsme.assessmentEvidence.v1";
    const previous = globalThis.localStorage;
    const values = new Map();
    globalThis.localStorage = {
        getItem(name) { return values.get(name) ?? null; },
        setItem(name, value) { values.set(name, String(value)); },
        removeItem(name) { values.delete(name); }
    };
    t.after(() => {
        if (previous === undefined)
            delete globalThis.localStorage;
        else
            globalThis.localStorage = previous;
    });
    const question = {
        id: "structured:persistence:retained-history",
        kind: "structured-multi-step",
        response: {
            kind: "structured",
            fields: [{
                    id: "mass",
                    label: "Mass",
                    response: {
                        kind: "numeric",
                        targetQuantityId: "mass",
                        expectedValue: 10,
                        unit: "kg",
                        absoluteTolerance: 0,
                        relativeTolerance: 0
                    }
                }]
        }
    };
    const submission = {
        kind: "structured",
        fields: { mass: { kind: "numeric", value: 5, unit: "kg" } }
    };
    const existing = Array.from({ length: 204 }, (_, index) => ({
        version: 1,
        questionId: index === 0 ? question.id : "structured:other:" + index,
        submittedAt: index + 1,
        submission,
        evaluation: { status: "incorrect", isCorrect: false, score: 0, feedback: "cached" }
    }));
    values.set(key, JSON.stringify(existing));
    assert.equal(persistAssessmentAttempt({
        version: 1,
        questionId: "structured:other:latest",
        submittedAt: 205,
        submission,
        evaluation: { status: "incorrect", isCorrect: false, score: 0, feedback: "cached" }
    }), true);
    const persisted = JSON.parse(values.get(key));
    assert.equal(persisted.length, 205);
    assert.equal(persisted[0].questionId, question.id);
    const restored = restoreLatestPersistedAssessmentAttempt(question);
    assert.ok(restored);
    assert.equal(restored.submittedAt, 1);
    assert.equal(restored.evaluation.status, "incorrect");
});
function installMeslAssessmentEnvironment(t) {
    const previous = {
        localStorage: globalThis.localStorage,
        document: globalThis.document
    };
    const values = new Map();
    globalThis.localStorage = {
        getItem(key) { return values.get(key) ?? null; },
        setItem(key, value) { values.set(key, String(value)); },
        removeItem(key) { values.delete(key); }
    };
    const view = {
        querySelector() { return null; },
        prepend() { }
    };
    globalThis.document = {
        addEventListener() { },
        getElementById(id) { return id === "view-mcq" ? view : null; },
        createElement() {
            return {
                addEventListener() { },
                appendChild() { },
                className: "",
                id: "",
                type: "",
                textContent: ""
            };
        }
    };
    t.after(() => {
        if (previous.localStorage === undefined)
            delete globalThis.localStorage;
        else
            globalThis.localStorage = previous.localStorage;
        if (previous.document === undefined)
            delete globalThis.document;
        else
            globalThis.document = previous.document;
    });
    return values;
}
function createMeslAssessmentController(start, topics = MESL_STATICS_TOPICS.filter(topic => topic.id === "mesl-statics-vector-dot-product" ||
    topic.id === "mesl-statics-vector-cross-product")) {
    return createAssessmentSessionController({
        getTopics: async () => [],
        getKnowledgeTopics: async () => topics,
        mcq: {
            eventName: "bsme:mesl-vector-assessment-state",
            renderMcqSets() { },
            startMcqStudyActivity(sets, count) {
                start("study", sets, count, 0);
                return true;
            },
            startMcqExamActivity(sets, count, timer) {
                start("test", sets, count, timer);
                return true;
            },
            getMcqStudySnapshot() { return null; },
            restoreMcqStudyActivity() { return false; }
        }
    });
}
test("MESL inclined-member projection assessment enters the existing Study session", async (t) => {
    installMeslAssessmentEnvironment(t);
    let launched = null;
    const topics = MESL_TRIGONOMETRY_TOPICS.filter(topic => topic.id === "mesl-trig-inclined-member-vertical-projection" ||
        topic.id === "mesl-trig-inclined-member-horizontal-projection");
    const controller = createMeslAssessmentController((mode, sets, count, timer) => {
        launched = { mode, sets, count, timer };
    }, topics);
    await controller.generateKnowledgeMcqReview([], "study");
    const questions = launched.sets.flatMap(set => set.questions);
    assert.equal(launched.mode, "study");
    assert.equal(launched.count, 2);
    assert.equal(questions.length, 2);
    assert.ok(questions.every(question => question.assessment?.kind === "numerical-mcq"));
    assert.equal(launched.timer, 0);
});
test("MESL inclined-member projection assessment enters the existing untimed Test session", async (t) => {
    installMeslAssessmentEnvironment(t);
    let launched = null;
    const topics = MESL_TRIGONOMETRY_TOPICS.filter(topic => topic.id === "mesl-trig-inclined-member-vertical-projection" ||
        topic.id === "mesl-trig-inclined-member-horizontal-projection");
    const controller = createMeslAssessmentController((mode, sets, count, timer) => {
        launched = { mode, sets, count, timer };
    }, topics);
    await controller.generateKnowledgeMcqReview([], "test");
    const questions = launched.sets.flatMap(set => set.questions);
    assert.equal(launched.mode, "test");
    assert.equal(launched.count, 2);
    assert.equal(questions.length, 2);
    assert.ok(questions.every(question => question.assessment?.kind === "numerical-mcq"));
    assert.equal(launched.timer, 0);
});
test("MESL vector assessment enters the existing Study session without legacy topic selections", async (t) => {
    installMeslAssessmentEnvironment(t);
    let launched = null;
    const controller = createMeslAssessmentController((mode, sets, count, timer) => {
        launched = { mode, sets, count, timer };
    });
    await controller.generateKnowledgeMcqReview([], "study");
    assert.equal(launched.mode, "study");
    assert.equal(launched.count, 6);
    assert.equal(launched.sets.length, 2);
    assert.equal(launched.sets.flatMap(set => set.questions).filter(question => question.assessment?.kind === "conceptual-mcq").length, 2);
    assert.equal(launched.sets.flatMap(set => set.questions).filter(question => question.assessment?.kind === "numerical-mcq").length, 4);
    assert.equal(launched.sets.reduce((sum, set) => sum + set.questions.length, 0), 6);
    assert.equal(launched.timer, 0);
});
test("MESL vector assessment enters the existing untimed Test session", async (t) => {
    installMeslAssessmentEnvironment(t);
    let launched = null;
    const controller = createMeslAssessmentController((mode, sets, count, timer) => {
        launched = { mode, sets, count, timer };
    });
    await controller.generateKnowledgeMcqReview([], "test");
    assert.equal(launched.mode, "test");
    assert.equal(launched.count, 6);
    assert.equal(launched.sets.length, 2);
    assert.equal(launched.sets.flatMap(set => set.questions).filter(question => question.assessment?.kind === "conceptual-mcq").length, 2);
    assert.equal(launched.sets.flatMap(set => set.questions).filter(question => question.assessment?.kind === "numerical-mcq").length, 4);
    assert.equal(launched.timer, 0);
});
