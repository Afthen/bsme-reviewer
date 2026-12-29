import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
const __dirname = fileURLToPath(new URL(".", import.meta.url));
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
import { parse as parseYaml } from "yaml";
const { escapeMarkdown, renderReadyQueue, buildArtifact, extractQueueFromLogs, shouldPublishHandoff } = require("../scripts/governance/render-agent-ready-queue.cjs");
const root = path.resolve(__dirname, "..");
const loadWorkflow = name => parseYaml(fs.readFileSync(path.join(root, ".github/workflows", name), "utf8"));
const findStep = (workflow, jobName, stepName) => {
    const step = workflow.jobs?.[jobName]?.steps?.find(candidate => candidate.name === stepName);
    assert.ok(step, `Missing workflow step ${jobName}/${stepName}`);
    return step;
};
function queue(overrides = {}) {
    return {
        ok: true,
        readyCandidates: [{ issue: 554, title: "Ready task", writeSet: ["src/example.js"] }],
        deferredCandidates: [{ issue: 555, title: "Waiting task", reasons: ["dependency #554 is open"] }],
        integrationCandidates: [{ issue: 556, pullRequest: 557, status: "queued", eligible: false, mergeGate: "free", blockers: ["checks pending"], staleReasons: [] }],
        heldGates: [],
        targetBranch: "main",
        targetBranchSha: "b".repeat(40),
        errors: [],
        ...overrides
    };
}
test("ready queue summary presents ready, deferred, integration and held-gate state", () => {
    const summary = renderReadyQueue(queue(), {
        repository: "Afthen/bsme-reviewer",
        triggerSha: "a".repeat(40),
        sourceRunId: "1234"
    });
    assert.match(summary, /## Ready tasks \(1\)/);
    assert.match(summary, /#554 — Ready task/);
    assert.match(summary, /src\/example\.js/);
    assert.match(summary, /## Deferred tasks \(1\)/);
    assert.match(summary, /dependency #554 is open/);
    assert.match(summary, /## Integration candidates \(1\)/);
    assert.match(summary, /PR #557/);
    assert.match(summary, /## Held merge gates \(0\)/);
    assert.match(summary, /aaaaaaaaaaaa/);
    assert.match(summary, /bbbbbbbbbbbb/);
});
test("untrusted titles, paths and blocker text cannot inject Markdown or HTML", () => {
    const hostile = queue({
        readyCandidates: [{ issue: 10, title: "<script>alert(1)</script> | [click](https://evil)", writeSet: ["src/a|b.js"] }],
        deferredCandidates: [{ issue: 11, title: "bad ](https://evil)", reasons: ["<img src=x onerror=alert(1)> | **owned**"] }]
    });
    const summary = renderReadyQueue(hostile, { repository: "Afthen/bsme-reviewer" });
    assert.equal(summary.includes("<script>"), false);
    assert.equal(summary.includes("<img"), false);
    assert.equal(summary.includes("[click]("), false);
    assert.equal(summary.includes("](https://evil)"), false);
    assert.match(summary, /\\\|/);
    assert.match(summary, /&lt;script&gt;/);
    assert.match(escapeMarkdown("a|b"), /a\\\|b/);
});
test("empty queues are explicit and do not imply work was dispatched", () => {
    const summary = renderReadyQueue(queue({
        readyCandidates: [], deferredCandidates: [], integrationCandidates: [], heldGates: []
    }));
    assert.match(summary, /No task is currently classified as ready/);
    assert.match(summary, /No deferred task candidates/);
    assert.match(summary, /No integration candidates recorded/);
    assert.match(summary, /No merge gate is currently held/);
    assert.match(summary, /AI-agent activation: owner-only/);
    assert.match(summary, /does not start, re-trigger, or dispatch an AI agent/);
});
test("artifact is explicitly derived and bound to exact audit and target SHAs", () => {
    const sourceSha = "c".repeat(64);
    const input = queue();
    const artifact = buildArtifact(input, {
        repository: "Afthen/bsme-reviewer",
        eventName: "issues",
        workflowRunId: "999",
        runAttempt: "1",
        triggerSha: sourceSha,
        sourceRunId: "999",
        generatedAt: "2026-12-17T00:00:00Z"
    });
    assert.equal(artifact.artifactKind, "derived-agent-ready-queue");
    assert.equal(artifact.authoritativeSource, "GitHub issue DAG and live repository records");
    assert.equal(artifact.agentActivation, "owner-only");
    assert.equal(artifact.triggerSha, sourceSha);
    assert.equal(artifact.sourceRunId, "999");
    assert.equal(artifact.targetBranchSha, input.targetBranchSha);
    assert.deepEqual(artifact.queue, input);
});
test("malformed or incomplete validator output is rejected", () => {
    assert.throws(() => renderReadyQueue(null), /incomplete or malformed/);
    assert.throws(() => renderReadyQueue({ ok: true, readyCandidates: [] }), /incomplete or malformed/);
});
test("extracts exactly one successful queue record from completed audit logs", () => {
    const value = queue();
    const logs = [
        "2026-12-17T00:00:00Z Run node scripts/governance/validate-agent-task-graph.cjs",
        "2026-12-17T00:00:01Z " + JSON.stringify(value)
    ].join("\n");
    assert.deepEqual(extractQueueFromLogs(logs), value);
    assert.throws(() => extractQueueFromLogs("no queue emitted"), /found 0/);
    assert.throws(() => extractQueueFromLogs(logs + "\n" + JSON.stringify(value)), /found 2/);
    assert.throws(() => extractQueueFromLogs(logs.replace('"ok":true', '"ok":false')), /found 0/);
});
test("handoff workflow consumes the completed audit run without recapturing repository state", () => {
    const workflow = loadWorkflow("agent-ready-queue-handoff.yml");
    assert.deepEqual(workflow.on.workflow_run.workflows, ["Agent task graph audit"]);
    assert.deepEqual(workflow.on.workflow_run.types, ["completed"]);
    assert.equal(workflow.jobs.preflight.name, "Require a completed successful audit job");
    assert.equal(workflow.jobs.publish.needs, "preflight");
    assert.equal(workflow.jobs.publish.if, "needs.preflight.outputs.should_publish == 'true'");
    const preflightScript = findStep(workflow, "preflight", "Inspect source workflow jobs").with.script;
    assert.ok(preflightScript.includes("listJobsForWorkflowRun"));
    assert.ok(preflightScript.includes("shouldPublishHandoff"));
    assert.ok(findStep(workflow, "publish", "Retrieve the completed audit's existing logs").run.includes('gh run view "$SOURCE_RUN_ID" --repo "$GITHUB_REPOSITORY" --log'));
    assert.ok(findStep(workflow, "publish", "Render the ready queue without recapturing GitHub state").run.includes("render-agent-ready-queue.cjs"));
    assert.equal(findStep(workflow, "publish", "Upload machine-readable ready-queue snapshot").uses, "actions/upload-artifact@bbbca2ddaa5d8feaa63e36b76fdaad77386f024f");
    assert.equal(workflow.permissions.actions, "read");
    assert.equal(workflow.permissions.contents, "read");
    for (const job of Object.values(workflow.jobs)) {
        assert.ok(Object.values(job.permissions ?? {}).every(permission => permission === "read"));
    }
    assert.equal(workflow.on.workflow_dispatch, undefined);
});
test("handoff is derived from the source audit and explicitly keeps AI activation owner-only", () => {
    const artifact = buildArtifact(queue(), {
        repository: "Afthen/bsme-reviewer",
        eventName: "issues",
        sourceRunId: "999",
        triggerSha: "d".repeat(40)
    });
    const summary = renderReadyQueue(queue(), {
        repository: "Afthen/bsme-reviewer",
        sourceRunId: "999",
        triggerSha: "d".repeat(40)
    });
    assert.equal(artifact.agentActivation, "owner-only");
    assert.equal(artifact.workflowRunId, "999");
    assert.match(summary, /AI-agent activation: owner-only/);
    assert.match(summary, /does not start, re-trigger, or dispatch an AI agent/);
});
test("handoff skips zero-job and preflight-skipped canonical audits cleanly", () => {
    assert.deepEqual(shouldPublishHandoff({
        workflowName: "Agent task graph audit",
        conclusion: "success",
        jobs: []
    }), { shouldPublish: false, reason: "source-workflow-had-no-jobs" });
    assert.deepEqual(shouldPublishHandoff({
        workflowName: "Agent task graph audit",
        conclusion: "success",
        jobs: [
            { name: "detect_merge", conclusion: "success" },
            { name: "audit / validate", conclusion: "skipped" }
        ]
    }), { shouldPublish: false, reason: "source-audit-job-not-successful" });
    assert.equal(shouldPublishHandoff({
        workflowName: "Agent task graph audit",
        conclusion: "success",
        jobs: [{ name: "preflight", conclusion: "success" }]
    }).reason, "source-audit-job-not-found");
});
test("handoff skips failed or incomplete canonical audit jobs", () => {
    assert.equal(shouldPublishHandoff({
        workflowName: "Agent task graph audit",
        conclusion: "success",
        jobs: [{ name: "audit / validate", conclusion: "failure" }]
    }).shouldPublish, false);
    assert.equal(shouldPublishHandoff({
        workflowName: "Agent task graph audit",
        conclusion: "failure",
        jobs: [{ name: "audit / validate", conclusion: "success" }]
    }).reason, "source-workflow-did-not-succeed");
});
test("handoff publishes only when the canonical task-graph audit succeeded", () => {
    assert.deepEqual(shouldPublishHandoff({
        workflowName: "Agent task graph audit",
        conclusion: "success",
        jobs: [
            { name: "audit / detect_merge", conclusion: "success" },
            { name: "audit / validate", conclusion: "success" }
        ]
    }), { shouldPublish: true, reason: "complete-successful-audit" });
    assert.deepEqual(shouldPublishHandoff({
        workflowName: "Agent task graph audit after PR checks",
        conclusion: "success",
        jobs: [
            { name: "preflight", conclusion: "success" },
            { name: "audit / detect_merge", conclusion: "success" },
            { name: "audit / validate", conclusion: "success" },
            { name: "mark-complete", conclusion: "success" }
        ]
    }), { shouldPublish: false, reason: "post-ci-audit-does-not-change-authoritative-task-graph" });
});
