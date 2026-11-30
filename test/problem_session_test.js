import test from "node:test";
import assert from "node:assert/strict";
import { closeAutomaticSolutionSteps } from "../src/ui/problem_view.js";
import {
  PROBLEM_SESSION_STORAGE_KEY,
  saveProblemSession,
  loadProblemSession
} from "../src/core/problem_session.js";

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
