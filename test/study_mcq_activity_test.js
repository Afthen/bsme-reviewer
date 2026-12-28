import test from "node:test";
import assert from "node:assert/strict";
import { renderMcqStudyActivity } from "../src/ui/study_mcq_activity.js";

function createServices(overrides = {}) {
  const activity = { activityId: "mcq-1", type: "mcq", bankId: "bank-a", questionId: "q-2" };
  const selectedBank = {
    id: "bank-a",
    title: "Engineering Mechanics",
    questions: [{ id: "q-1" }, { id: "q-2" }]
  };
  const calls = [];
  const defaults = {
    getBankIds: () => ["bank-a", "bank-empty"],
    isCurrentActiveActivity: () => true,
    getSelectedMcqSets: async ids => {
      assert.deepEqual(ids, ["bank-a", "bank-empty"]);
      return [selectedBank, { id: "bank-empty", questions: [] }];
    },
    getSnapshot: () => null,
    setActivePanel: panel => calls.push(["panel", panel]),
    complete: (id, status, details) => calls.push(["complete", id, status, details]),
    markPresented: id => calls.push(["presented", id]),
    restoreActivity: (banks, snapshot, onComplete, activityId) => calls.push(["restore", banks, snapshot, onComplete, activityId]),
    startActivity: (banks, item, onComplete, mode) => {
      calls.push(["start", banks, item, onComplete, mode]);
      return true;
    },
    clearCheckpoint: () => calls.push(["clear-checkpoint"]),
    renderError: (error, retry) => calls.push(["error", error, retry])
  };
  return { activity, selectedBank, calls, services: { ...defaults, ...overrides } };
}

test("MCQ Study activity starts only the selected question and completes through the Study command", async () => {
  const { activity, selectedBank, calls, services } = createServices();
  await renderMcqStudyActivity(activity, services);
  assert.deepEqual(calls.map(call => call[0]), ["panel", "start", "presented"]);
  const started = calls[1];
  assert.deepEqual(started[1], [{ ...selectedBank, questions: [{ id: "q-2" }] }]);
  started[3]({ status: "skipped", score: 0 });
  assert.deepEqual(calls[3], ["complete", "mcq-1", "skipped", { status: "skipped", score: 0 }]);
});

test("MCQ Study activity restores saved evidence and offers a controlled retry after restore failure", async () => {
  const snapshot = { mcqMode: "exam", answers: ["A"] };
  const { activity, calls, services } = createServices({
    getSnapshot: () => snapshot,
    restoreActivity: (banks, saved, onComplete, activityId) => {
      calls.push(["restore", banks, saved, onComplete, activityId]);
      throw new Error("snapshot is incompatible");
    }
  });
  await renderMcqStudyActivity(activity, services);
  assert.deepEqual(calls.map(call => call[0]), ["panel", "presented", "restore", "error"]);
  assert.equal(calls[2][4], activity.activityId);
  const retry = calls[3][2];
  retry();
  assert.deepEqual(calls.slice(4).map(call => call[0]), ["clear-checkpoint", "start", "presented"]);
  assert.equal(calls[5][4], "exam");
});

test("MCQ Study activity ignores stale queue work and fails closed when the selected question is missing", async () => {
  const stale = createServices({ isCurrentActiveActivity: () => false });
  await renderMcqStudyActivity(stale.activity, stale.services);
  assert.deepEqual(stale.calls, []);

  const missing = createServices({
    getSelectedMcqSets: async () => [{ id: "bank-a", questions: [{ id: "q-1" }] }]
  });
  await assert.rejects(renderMcqStudyActivity(missing.activity, missing.services),
    /selected MCQ question is no longer available/);
  assert.deepEqual(missing.calls, []);
});
