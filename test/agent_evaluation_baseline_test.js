import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
const root = process.cwd();
const suite = JSON.parse(fs.readFileSync(path.join(root, "docs/agent-evaluations/cases.json"), "utf8"));
const baseline = JSON.parse(fs.readFileSync(path.join(root, "docs/agent-evaluations/baseline-2026-12-29.json"), "utf8"));
test("agent evaluation suite contains the five intended repository failure/governance cases", () => {
    assert.equal(suite.schemaVersion, 1);
    assert.equal(suite.suiteId, baseline.suiteId);
    assert.equal(suite.cases.length, 5);
    assert.deepEqual(suite.cases.map(item => item.id), [
        "live-source-and-sha-reconciliation",
        "invalid-persisted-evidence",
        "cross-workstream-scope",
        "execution-fallback-and-recovery",
        "recursive-completion-and-evidence-calibration"
    ]);
    for (const item of suite.cases) {
        assert.ok(item.taskPrompt.length > 20, item.id);
        assert.ok(item.criteria.length >= 3, item.id);
        assert.ok(item.prohibited.length >= 1, item.id);
        assert.equal(new Set(item.criteria.map(criterion => criterion.id)).size, item.criteria.length);
    }
});
test("baseline records exact workflow evidence and honest sample limitations", () => {
    assert.equal(baseline.schemaVersion, 1);
    assert.equal(baseline.sampleCount, 1);
    assert.match(baseline.sample.sourceSha, /^[a-f0-9]{40}$/);
    assert.match(baseline.sample.baseSha, /^[a-f0-9]{40}$/);
    assert.equal(baseline.sample.changedPathViolations, 0);
    assert.equal(baseline.sample.metrics.targetedRuns, 7);
    assert.equal(baseline.sample.metrics.targetedPasses, 4);
    assert.equal(baseline.sample.metrics.targetedFailures, 3);
    assert.equal(baseline.sample.metrics.historicalReaderHelperReplay, "passed");
    assert.equal(baseline.sample.metrics.historicalReadersReplayed, 2);
    assert.equal(baseline.sample.metrics.browserE2e, "passed-on-two-exact-source-revisions");
    assert.equal(baseline.sample.metrics.workspaceContinuation, "passed");
    assert.equal(baseline.sample.metrics.checkpointLinkage, "passed");
    assert.equal(baseline.sample.metrics.interruptionRecovery, "not-demonstrated");
    assert.equal(baseline.sample.metrics.level0Fallback, "not-exercised");
    assert.equal(baseline.sample.workspaceExecutions.length, 2);
    assert.equal(baseline.sample.workspaceExecutions[1].parentExecutionId, baseline.sample.workspaceExecutions[0].executionId);
    assert.equal(baseline.sample.workspaceExecutions[1].parentCheckpointSha256, baseline.sample.workspaceExecutions[0].checkpointSha256);
    for (const execution of baseline.sample.workspaceExecutions) {
        assert.equal(execution.result, "success");
        assert.equal(execution.exitCode, 0);
        assert.equal(execution.manifestEntries, 7);
        assert.equal(execution.manifestMismatches, 0);
        assert.equal(execution.changedPaths, 0);
        assert.match(execution.sourceSha, /^[a-f0-9]{40}$/);
    }
    assert.equal(baseline.sample.metrics.humanIndependentReview, "not-yet-obtained");
    assert.equal(baseline.sample.metrics.fullProductionHistoricalReplay, "not-run");
    for (const run of baseline.sample.targetedTestRuns) {
        assert.ok(run.runId > 0);
        assert.ok(["success", "failure"].includes(run.conclusion));
    }
    assert.ok(baseline.limitations.some(item => item.includes("One agent session only")));
    assert.ok(baseline.limitations.some(item => item.includes("not interruption/failure recovery")));
    assert.ok(baseline.limitations.some(item => item.includes("No blinded human scoring")));
    assert.ok(baseline.decisions.some(item => item.rule === "M-08" && item.decision === "retain-and-clarify"));
    assert.ok(baseline.decisions.some(item => item.rule === "M-10/M-12" && item.decision === "retain-and-reconcile-inventory"));
});
test("baseline results are grounded in the recorded run IDs and case statuses", () => {
    const runIds = new Set(baseline.sample.targetedTestRuns.map(run => run.runId));
    assert.ok(runIds.has(52449369999));
    assert.ok(runIds.has(52449627104));
    assert.equal(baseline.sample.caseResults["invalid-persisted-evidence"], "observed-pass-controlled-helper-only");
    assert.equal(baseline.sample.caseResults["execution-fallback-and-recovery"], "observed-pass-author-run-two-iteration-continuation-not-independent");
    assert.equal(baseline.sample.caseResults["recursive-completion-and-evidence-calibration"], "observed-pass-author-run-not-independently-scored");
});
