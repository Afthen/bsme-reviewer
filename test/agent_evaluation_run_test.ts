import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const root = process.cwd();

test("agent evaluation run files record three passing runs", () => {
  for (let i = 1; i <= 3; i += 1) {
    const file = path.join(root, "docs/agent-evaluations/runs", `run-${i}.json`);
    assert.ok(fs.existsSync(file), file);
    const run = JSON.parse(fs.readFileSync(file, "utf8")) as {
      run: number;
      buildExitCode: number;
      baselineTestExitCode: number;
      passedCases: number;
      totalCases: number;
    };
    assert.equal(run.run, i);
    assert.equal(run.buildExitCode, 0);
    assert.equal(run.baselineTestExitCode, 0);
    assert.equal(run.passedCases, run.totalCases);
    assert.equal(run.totalCases, 5);
  }
});
