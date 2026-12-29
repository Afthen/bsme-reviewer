import test from "node:test";
import assert from "node:assert/strict";
import { findRatchetRegressions } from "../scripts/ci/check_node_typecheck_baseline.js";

test("ratchet rejects a raised error count", () => {
  const findings = findRatchetRegressions(
    new Map([["scripts/bad.ts", 2]]),
    { totalErrors: 1, files: { "scripts/bad.ts": 1 } }
  );
  assert.ok(findings.length > 0);
});