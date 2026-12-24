import assert from "node:assert/strict";
import { test } from "node:test";
import { createAssessmentSessionController } from "../src/ui/assessment_sessions.js";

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
    addEventListener() {},
    getElementById() { return null; }
  };
  t.after(() => {
    if (previous.localStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previous.localStorage;
    if (previous.document === undefined) delete globalThis.document;
    else globalThis.document = previous.document;
  });

  let restoreCalls = 0;
  const controller = createAssessmentSessionController({
    getTopics: async () => [],
    mcq: {
      eventName: "bsme:study-mcq-state-changed",
      renderMcqSets() {},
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
