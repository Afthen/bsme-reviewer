import test from "node:test";
import assert from "node:assert/strict";
import { renderUnitConversionStudyActivity } from "../src/ui/study/study_unit_conversion_activity.js";
test("unit-conversion Study activity restores attempts and checkpoints new evidence", () => {
    const activity = { activityId: "unit-1", type: "unit-conversion" };
    const root = {};
    const savedSnapshot = {
        answer: "12",
        attemptCount: 1,
        completed: false,
        attempts: [{ skillId: "length", success: false, eventId: "attempt-1" }]
    };
    const calls = [];
    let options;
    renderUnitConversionStudyActivity(activity, {
        getRoot: () => root,
        generateExercise: seed => {
            assert.equal(seed, "unit-1");
            return { expectedValue: 12 };
        },
        getSnapshot: id => {
            assert.equal(id, "unit-1");
            return savedSnapshot;
        },
        recordAttempt: attempt => calls.push(["record", attempt]),
        checkpoint: (id, snapshot) => calls.push(["checkpoint", id, snapshot]),
        onComplete: (item, result, count) => calls.push(["complete", item, result, count]),
        setActivePanel: panel => calls.push(["panel", panel]),
        markPresented: id => calls.push(["presented", id]),
        renderView: (view, exercise, viewOptions) => {
            assert.equal(view, root);
            assert.equal(exercise.expectedValue, 12);
            options = viewOptions;
        }
    });
    assert.equal(options.initialSnapshot, savedSnapshot);
    options.onSnapshot({ answer: "12.5", attemptCount: 2, completed: false });
    options.onAttempt({ skillId: "length", success: true, eventId: "attempt-2" });
    options.onComplete({ correct: true, submittedValue: 12, expectedValue: 12, attempts: 2 });
    assert.deepEqual(calls.slice(0, 2), [["panel", "view-study"], ["presented", "unit-1"]]);
    assert.deepEqual(calls[2], ["checkpoint", "unit-1", {
            answer: "12.5", attemptCount: 2, completed: false,
            attempts: [{ skillId: "length", success: false, eventId: "attempt-1" }]
        }]);
    assert.deepEqual(calls[3], ["record", { skillId: "length", success: true, eventId: "attempt-2" }]);
    assert.deepEqual(calls[4], ["checkpoint", "unit-1", {
            answer: "12.5", attemptCount: 2, completed: false,
            attempts: [
                { skillId: "length", success: false, eventId: "attempt-1" },
                { skillId: "length", success: true, eventId: "attempt-2" }
            ]
        }]);
    assert.deepEqual(calls[5], ["complete", activity, {
            correct: true, submittedValue: 12, expectedValue: 12, attempts: 2
        }, 2]);
});
test("unit-conversion Study activity fails clearly when its view is missing", () => {
    assert.throws(() => renderUnitConversionStudyActivity({ activityId: "unit-2", type: "unit-conversion" }, {
        getRoot: () => null,
        generateExercise: () => ({ expectedValue: 1 }),
        getSnapshot: () => null,
        recordAttempt: () => { },
        checkpoint: () => { },
        onComplete: () => { },
        setActivePanel: () => { },
        markPresented: () => true,
        renderView: () => { }
    }), /Study workspace is unavailable/);
});
