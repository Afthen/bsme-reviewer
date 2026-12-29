import test from "node:test";
import assert from "node:assert/strict";
import { findCommittedGeneratedOutputs } from "../scripts/ci/check_committed_generated_output.js";

test("committed generated output check catches a tracked generated file", () => {
  const findings = findCommittedGeneratedOutputs(["src/app.js"], ["src/app.js"]);
  assert.equal(findings.length, 1);
  assert.equal(findings[0]?.code, "committed-generated-output");
});