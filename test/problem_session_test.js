import test from "node:test";
import assert from "node:assert/strict";
import { closeAutomaticSolutionSteps } from "../src/ui/problem/problem_view.js";
import { PROBLEM_SESSION_STORAGE_KEY, STUDY_PROBLEM_SESSION_STORAGE_KEY, saveProblemSession, createProblemMeasurementEventId, loadProblemSession, restoreProblemSession, clearProblemSession } from "../src/core/problem/problem_session.js";
test("correct-answer cleanup closes previous automatic steps and preserves the current and manual steps", () => {
    const steps = [
        { isAnswered: false, openedBy: "automatic" },
        { isAnswered: false, openedBy: "manual" },
        { isAnswered: true, openedBy: "automatic" },
        { openedBy: "automatic" },
        {}
    ];
    assert.deepEqual(closeAutomaticSolutionSteps(steps, 2), [0, 3]);
    assert.equal(steps[0].openedBy, undefined);
    assert.equal(steps[1].openedBy, "manual");
    assert.equal(steps[2].openedBy, "automatic", "the newly correct step stays open");
    assert.equal(steps[3].openedBy, undefined);
});
test("manual and automatic disclosure origins are session-only", () => {
    const storage = {
        value: null,
        setItem(_key, value) { this.value = value; },
        getItem(key) { return key === PROBLEM_SESSION_STORAGE_KEY ? this.value : null; }
    };
    const problem = {
        topicId: "session_topic",
        statement: "Session disclosure test",
        solution: [{ isAnswered: true, isRevealed: true, openedBy: "manual" }],
        equations: [],
        solverRelations: [],
        system: {}
    };
    assert.equal(saveProblemSession("session_topic", problem, storage), true);
    const serialized = JSON.parse(storage.value);
    assert.equal(serialized.problem.solution[0].openedBy, undefined);
    assert.equal(serialized.problem.solution[0].isRevealed, true);
    const restored = loadProblemSession(storage);
    assert.equal(restored.problem.solution[0].openedBy, undefined);
    assert.equal(restored.problem.solution[0].isRevealed, true);
});
test("Study problem-session namespace never overwrites or clears the standalone problem", () => {
    const values = new Map();
    const storage = {
        setItem(key, value) { values.set(key, value); },
        getItem(key) { return values.get(key) ?? null; },
        removeItem(key) { values.delete(key); }
    };
    const standalone = {
        topicId: "session_topic",
        statement: "Standalone problem",
        solution: [],
        equations: [],
        solverRelations: [],
        system: {}
    };
    const study = {
        ...standalone,
        statement: "Study bundle problem"
    };
    assert.equal(saveProblemSession("session_topic", standalone, storage), true);
    assert.equal(saveProblemSession("session_topic", study, storage, STUDY_PROBLEM_SESSION_STORAGE_KEY), true);
    assert.equal(values.has(PROBLEM_SESSION_STORAGE_KEY), true);
    assert.equal(values.has(STUDY_PROBLEM_SESSION_STORAGE_KEY), true);
    assert.equal(loadProblemSession(storage).problem.statement, "Standalone problem");
    assert.equal(loadProblemSession(storage, STUDY_PROBLEM_SESSION_STORAGE_KEY).problem.statement, "Study bundle problem");
    const restoredStudy = restoreProblemSession([{ id: "session_topic" }], ["session_topic"], storage, STUDY_PROBLEM_SESSION_STORAGE_KEY);
    assert.equal(restoredStudy.problem.statement, "Study bundle problem");
    assert.equal(clearProblemSession(storage, STUDY_PROBLEM_SESSION_STORAGE_KEY), true);
    assert.equal(loadProblemSession(storage, STUDY_PROBLEM_SESSION_STORAGE_KEY), null);
    assert.equal(loadProblemSession(storage).problem.statement, "Standalone problem");
    assert.equal(values.has(PROBLEM_SESSION_STORAGE_KEY), true);
});
test("problem-session storage keys reject empty names without touching storage", () => {
    const values = new Map();
    const storage = {
        setItem(key, value) { values.set(key, value); },
        getItem(key) { return values.get(key) ?? null; },
        removeItem(key) { values.delete(key); }
    };
    const problem = {
        topicId: "session_topic",
        statement: "Invalid key",
        solution: [],
        equations: [],
        solverRelations: [],
        system: {}
    };
    assert.equal(saveProblemSession("session_topic", problem, storage, " "), false);
    assert.equal(loadProblemSession(storage, " "), null);
    assert.equal(clearProblemSession(storage, " "), false);
    assert.equal(values.size, 0);
});
test("wrong and partial answer classifications survive a problem-session refresh", () => {
    const storage = {
        value: null,
        setItem(_key, value) { this.value = value; },
        getItem() { return this.value; }
    };
    const problem = {
        topicId: "session_topic",
        statement: "Answer feedback persistence",
        solution: [
            { targetVar: "x", draftValue: "123", draftStatus: "wrong" },
            { targetVar: "y", draftValue: "4.56", draftStatus: "partial", draftFeedback: "Partial credit: 50%." }
        ],
        equations: [],
        solverRelations: [],
        system: {}
    };
    assert.equal(saveProblemSession("session_topic", problem, storage), true);
    const restored = loadProblemSession(storage).problem;
    assert.equal(restored.solution[0].draftValue, "123");
    assert.equal(restored.solution[0].draftStatus, "wrong");
    assert.equal(restored.solution[1].draftValue, "4.56");
    assert.equal(restored.solution[1].draftStatus, "partial");
    assert.equal(restored.solution[1].draftFeedback, "Partial credit: 50%.");
});
test("version-2 sessions migrate legacy spatial models into the explicit view union", () => {
    const legacyModel = { id: "legacy-diagram", entities: [], constraints: [] };
    const storage = {
        value: JSON.stringify({
            version: 2,
            topicId: "legacy_topic",
            problem: {
                topicId: "legacy_topic",
                statement: "Legacy saved problem",
                solution: [],
                equations: [],
                solverRelations: [],
                system: {},
                spatialModel: legacyModel
            }
        }),
        getItem() { return this.value; },
        setItem(_key, value) { this.value = value; }
    };
    const restored = loadProblemSession(storage);
    assert.equal(restored.problem.spatialView.kind, "legacy-model");
    assert.deepEqual(restored.problem.spatialView.model, legacyModel);
    assert.equal("spatialModel" in restored.problem, false);
});
test("version-2 sessions without diagrams migrate to an explicit null spatial view", () => {
    const storage = {
        value: JSON.stringify({
            version: 2,
            topicId: "text_only_topic",
            problem: {
                topicId: "text_only_topic",
                statement: "Legacy problem without a diagram",
                solution: [],
                equations: [],
                solverRelations: [],
                system: {}
            }
        }),
        getItem() { return this.value; }
    };
    const restored = loadProblemSession(storage);
    assert.equal(restored.problem.spatialView, null);
});
test("problem measurement identities are stable for identical retries and opaque to raw answers", () => {
    const problem = { topicId: "measurement_identity_topic" };
    const step = { stepIdx: 3 };
    const first = createProblemMeasurementEventId(problem, step, 0, "direct-numerical", "123.45 kPa");
    const retry = createProblemMeasurementEventId(problem, step, 0, "direct-numerical", "123.45 kPa");
    const changed = createProblemMeasurementEventId(problem, step, 0, "direct-numerical", "123.46 kPa");
    const revealed = createProblemMeasurementEventId(problem, step, 0, "answer-reveal", "revealed");
    assert.equal(first, retry, "an identical retry must reuse its event identity");
    assert.notEqual(first, changed, "a changed submitted answer is a distinct attempt");
    assert.notEqual(first, revealed, "answer exposure has a separate source identity");
    assert.doesNotMatch(first, /123\.45|kPa/, "raw learner answers and units must not be embedded in portable event IDs");
    assert.match(first, /^problem-.+:step:3:/);
});
test("problem sessions preserve Set tracking and restore solution-array identity", () => {
    const values = new Map();
    const storage = {
        setItem(key, value) { values.set(key, value); },
        getItem(key) { return values.get(key) ?? null; },
        removeItem(key) { values.delete(key); }
    };
    const solution = [{ stepIdx: 0, openedScientificNotation: new Set(["x", "y"]) }];
    const problem = {
        topicId: "typed_session_topic",
        statement: "Typed persistence contract",
        solution,
        solutionSteps: solution,
        equations: [],
        solverRelations: [],
        system: {},
        varsDb: {},
        givens: []
    };
    assert.equal(saveProblemSession(problem.topicId, problem, storage), true);
    const restored = loadProblemSession(storage);
    assert.ok(restored);
    assert.equal(restored.problem.solutionSteps, restored.problem.solution);
    assert.deepEqual(restored.problem.solution[0].openedScientificNotation, new Set(["x", "y"]));
});
test("restored problem sessions require an enabled topic and a matching topic record", () => {
    const values = new Map();
    const storage = {
        setItem(key, value) { values.set(key, value); },
        getItem(key) { return values.get(key) ?? null; },
        removeItem(key) { values.delete(key); }
    };
    const problem = {
        topicId: "restorable_topic",
        statement: "A restorable problem",
        solution: [],
        equations: [],
        solverRelations: [],
        system: {},
        varsDb: {},
        givens: []
    };
    assert.equal(saveProblemSession(problem.topicId, problem, storage), true);
    const topic = { id: problem.topicId, title: "Restorable topic" };
    assert.deepEqual(restoreProblemSession([topic], [problem.topicId], storage), { topic, problem: loadProblemSession(storage).problem });
    assert.equal(restoreProblemSession([topic], ["another_topic"], storage), null);
    assert.equal(restoreProblemSession([], [problem.topicId], storage), null);
});
test("persisted problem validation does not require generator-only metadata", () => {
    const values = new Map();
    const storage = {
        setItem(key, value) { values.set(key, value); },
        getItem(key) { return values.get(key) ?? null; },
        removeItem(key) { values.delete(key); }
    };
    const problem = {
        topicId: "minimal_persisted_problem",
        statement: "A legacy-compatible persisted problem",
        solution: [],
        equations: [],
        solverRelations: [],
        system: {}
    };
    assert.equal(saveProblemSession(problem.topicId, problem, storage), true);
    assert.deepEqual(loadProblemSession(storage), { topicId: problem.topicId, problem });
});
test("cross-subject problem sessions restore only while all source topics remain selected", () => {
    const values = new Map();
    const storage = {
        setItem(key, value) { values.set(key, value); },
        getItem(key) { return values.get(key) ?? null; },
        removeItem(key) { values.delete(key); }
    };
    const problem = {
        topicId: "cross_subject_drive_plant",
        statement: "Integrated drive and plant problem",
        solution: [],
        equations: [],
        solverRelations: [],
        system: {},
        crossSubject: true,
        sourceTopicIds: ["drive", "plant"],
        sourceTopicTitles: ["Drive design", "Power plant"]
    };
    assert.equal(saveProblemSession(problem.topicId, problem, storage), true);
    const restored = restoreProblemSession([{ id: "drive" }, { id: "plant" }], ["drive", "plant"], storage);
    assert.ok(restored);
    assert.equal(restored.topic.id, "cross_subject_drive_plant");
    assert.equal(restored.topic.title, "Drive design + Power plant");
    assert.equal(restored.topic.subject, "Cross-subject engineering");
    assert.equal(restored.problem.statement, problem.statement);
    assert.equal(restoreProblemSession([{ id: "drive" }], ["drive"], storage), null);
});
