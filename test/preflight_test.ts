import test from "node:test";
import assert from "node:assert/strict";
import { runPreflight } from "@scripts/ci/preflight.js";

test("preflight stops when build fails and does not run later steps", () => {
  const calls: string[] = [];
  const result = runPreflight([
    { name: "build", run: () => { calls.push("build"); return { ok: false, message: "build failed" }; } },
    { name: "tests", run: () => { calls.push("tests"); return { ok: true }; } },
    { name: "head", run: () => { calls.push("head"); return "head-sha"; } }
  ]);
  assert.equal(result.ok, false);
  assert.equal(result.failedStep, "build");
  assert.deepEqual(calls, ["build"]);
  assert.deepEqual(result.completed, []);
});

test("preflight runs all steps and prints head when all pass", () => {
  const calls: string[] = [];
  const result = runPreflight([
    { name: "build", run: () => { calls.push("build"); return { ok: true }; } },
    { name: "tests", run: () => { calls.push("tests"); return { ok: true }; } },
    { name: "head", run: () => { calls.push("head"); return "abc123\trefs/heads/main"; } }
  ]);
  assert.equal(result.ok, true);
  assert.deepEqual(calls, ["build", "tests", "head"]);
  assert.ok(result.outputs.some((output) => output.includes("abc123")));
});
