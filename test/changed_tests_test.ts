import test from "node:test";
import assert from "node:assert/strict";
import { selectChangedTests } from "@scripts/ci/changed_tests.js";

test("a changed src file picks related tests", () => {
  const selected = selectChangedTests(["src/core/study/study_session.ts"]);
  assert.ok(Array.isArray(selected));
  assert.ok(selected!.includes("test/study_session_test.js"));
});

test("clean or unavailable state falls back to the full suite", () => {
  assert.equal(selectChangedTests([]), null);
  assert.equal(selectChangedTests(null), null);
});
