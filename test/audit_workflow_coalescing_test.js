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
const { REQUIRED_CI_WORKFLOWS, UI_QUALITY_EXACT_PATHS, UI_QUALITY_DIRECTORY_PREFIXES, BROWSER_PERFORMANCE_DIRECTORY_PREFIXES, requiresUiQuality, requiresBrowserPerformance, SPATIAL_VISUAL_EXACT_PATHS, SPATIAL_VISUAL_DIRECTORY_PREFIXES, STATEMENT_REVIEW_EXACT_PATHS, STATEMENT_REVIEW_DIRECTORY_PREFIXES, requiresSpatialVisualVerification, requiresStatementCorpusReview, hasSuccessfulPostCiAuditMarker, selectPostCiAudit } = require("../scripts/governance/audit-workflow-coalescing.cjs");
function fixture({ uiQualityRequired = true, includeUiRun = true } = {}) {
    const headSha = "a".repeat(40);
    const pullRequest = { number: 42, state: "open", head: { sha: headSha } };
    const regression = {
        id: 101, name: "BSME Reviewer Tests", event: "pull_request", head_sha: headSha,
        run_number: 10, run_attempt: 1, status: "completed", conclusion: "success"
    };
    const ui = {
        id: 102, name: "UI Quality", event: "pull_request", head_sha: headSha,
        run_number: 11, run_attempt: 1, status: "completed", conclusion: "success"
    };
    const sourceRun = { ...regression, pull_requests: [{ number: 42 }] };
    return {
        sourceRun,
        pullRequest,
        workflowRuns: includeUiRun ? [regression, ui] : [regression],
        uiQualityRequired
    };
}
test("UI-quality matcher recognizes UI files and ignores unrelated workflow/product files", () => {
    assert.equal(requiresUiQuality([
        "src/reconciliation-controller.ts",
        "styles/app.css",
        "src/ui/theme_controller.js"
    ]), true);
    assert.equal(requiresUiQuality([
        ".github/workflows/deploy-pages.yml",
        "scripts/pages-release-decision.js",
        "test/deploy-pages-workflow.test.js",
        "scripts/governance/audit-workflow-coalescing.js"
    ]), false);
    assert.equal(requiresUiQuality([{ filename: "index.html" }]), true);
    assert.equal(requiresUiQuality(["src/new_subsystem/entry.ts"]), true);
    assert.equal(requiresBrowserPerformance(["src/new_subsystem/entry.ts"]), true);
});
test("non-UI PR can run post-CI audits with Regression success and no UI-quality run", () => {
    const input = fixture({ uiQualityRequired: false, includeUiRun: false });
    const decision = selectPostCiAudit(input);
    assert.deepEqual(decision, {
        shouldRun: true,
        reason: "latest-open-pr-head-has-successful-regression-run"
    });
});
test("UI-relevant PR still requires both successful exact-head CI runs", () => {
    const input = fixture({ uiQualityRequired: true, includeUiRun: false });
    assert.equal(selectPostCiAudit(input).shouldRun, false);
    input.workflowRuns.push({
        id: 102, name: "UI Quality", event: "pull_request",
        head_sha: input.sourceRun.head_sha, run_number: 11, run_attempt: 1,
        status: "completed", conclusion: "success"
    });
    assert.equal(selectPostCiAudit(input).shouldRun, true);
});
test("non-required UI workflow completion does not independently trigger a non-UI audit", () => {
    const input = fixture({ uiQualityRequired: false });
    input.sourceRun = { ...input.workflowRuns[1], pull_requests: [{ number: 42 }] };
    assert.deepEqual(selectPostCiAudit(input), {
        shouldRun: false,
        reason: "source-workflow-is-not-required-for-this-pr"
    });
});
test("draft PRs retain fast feedback without triggering expensive post-CI repository audits", () => {
    const input = fixture({ uiQualityRequired: false, includeUiRun: false });
    input.pullRequest.draft = true;
    assert.deepEqual(selectPostCiAudit(input), {
        shouldRun: false,
        reason: "pull-request-is-draft"
    });
});
test("failed required Regression and stale PR heads remain rejected", () => {
    const failed = fixture({ uiQualityRequired: false, includeUiRun: false });
    failed.workflowRuns[0] = { ...failed.workflowRuns[0], conclusion: "failure" };
    assert.equal(selectPostCiAudit(failed).shouldRun, false);
    const stale = fixture({ uiQualityRequired: false, includeUiRun: false });
    stale.pullRequest.head.sha = "b".repeat(40);
    assert.deepEqual(selectPostCiAudit(stale), {
        shouldRun: false,
        reason: "source-head-is-stale"
    });
});
test("default selection remains conservative and requires both workflows", () => {
    const input = fixture({ includeUiRun: false });
    delete input.uiQualityRequired;
    assert.equal(REQUIRED_CI_WORKFLOWS.length, 5);
    assert.equal(selectPostCiAudit(input).shouldRun, false);
});
test("browser-performance is required for runtime-affecting paths and must pass on the same PR head", () => {
    assert.equal(requiresBrowserPerformance(["src/topics/hvac/air_handling/system.ts"]), true);
    assert.equal(requiresBrowserPerformance(["docs/architecture.md"]), false);
    const head = "c".repeat(40);
    const input = fixture({ uiQualityRequired: false, includeUiRun: false });
    input.sourceRun.head_sha = head;
    input.pullRequest.head.sha = head;
    input.workflowRuns[0].head_sha = head;
    input.browserPerformanceRequired = true;
    input.workflowRuns.push({
        id: 103, name: "Browser Performance Baseline", event: "pull_request",
        head_sha: head, run_number: 12, run_attempt: 1, status: "completed", conclusion: "success"
    });
    assert.equal(selectPostCiAudit(input).shouldRun, true);
    input.workflowRuns[1].conclusion = "failure";
    assert.equal(selectPostCiAudit(input).shouldRun, false);
});
const branchLifecyclePostCiWorkflow = parseYaml(fs.readFileSync(path.resolve(__dirname, "../.github/workflows/branch-lifecycle-workflow-run.yml"), "utf8"));
const taskProfiles = JSON.parse(fs.readFileSync(path.resolve(__dirname, "../scripts/agent-workspace/tasks.json"), "utf8")).tasks;
test("branch-lifecycle post-CI audit waits for every applicable exact-head check", () => {
    const workflowNames = branchLifecyclePostCiWorkflow.on.workflow_run.workflows;
    for (const workflowName of ["BSME Reviewer Tests", "UI Quality", "Browser Performance Baseline", "Spatial Diagram Visual Verification", "Statement Corpus Review"]) {
        assert.ok(workflowNames.includes(workflowName), "branch-lifecycle trigger missing " + workflowName);
    }
    const preflightScript = branchLifecyclePostCiWorkflow.jobs.preflight.steps
        .find(step => step.name === "Reject stale, failed, incomplete, and duplicate CI completions").with.script;
    for (const fragment of [
        "requiresUiQuality", "requiresBrowserPerformance", "requiresSpatialVisualVerification",
        "requiresStatementCorpusReview", "pulls.listFiles", "selectPostCiAudit",
        "pr.data.head?.sha !== sourceRun.head_sha", "branch-lifecycle-post-ci:",
        "checks.listForRef", "hasSuccessfulPostCiAuditMarker"
    ])
        assert.ok(preflightScript.includes(fragment), `post-CI preflight is missing ${fragment}`);
    const auditJob = branchLifecyclePostCiWorkflow.jobs.audit;
    assert.equal(auditJob.uses, "./.github/workflows/branch-lifecycle-core.yml");
    assert.ok(branchLifecyclePostCiWorkflow["run-name"].includes("Branch lifecycle audit PR #"));
    const markerScript = branchLifecyclePostCiWorkflow.jobs["mark-complete"].steps
        .find(step => step.name === "Publish immutable exact-head completion marker").with.script;
    assert.ok(markerScript.includes("checks.create"));
    assert.ok(markerScript.includes("external_id: markerId"));
    assert.ok(!branchLifecyclePostCiWorkflow.jobs["mark-complete"].steps.some(step => typeof step.uses === "string" && step.uses.includes("actions/cache/save")));
    for (const permissions of [
        branchLifecyclePostCiWorkflow.jobs.preflight.permissions,
        auditJob.permissions
    ]) {
        assert.equal(permissions.actions, "read");
        assert.ok(Object.values(permissions).every(permission => permission === "read"));
    }
    assert.deepEqual(branchLifecyclePostCiWorkflow.jobs["mark-complete"].permissions, { checks: "write" });
});
test("already-completed post-CI audits are coalesced without another snapshot", () => {
    const input = fixture({ uiQualityRequired: false, includeUiRun: false });
    assert.deepEqual(selectPostCiAudit({ ...input, alreadyCompleted: true }), {
        shouldRun: false,
        reason: "audit-already-completed-for-this-pr-head"
    });
});
test("post-CI waits for spatial visual verification when topic index paths trigger it", () => {
    const input = fixture({ uiQualityRequired: false, includeUiRun: false });
    input.spatialVisualRequired = true;
    assert.equal(selectPostCiAudit(input).shouldRun, false, "missing spatial visual run must defer the audit");
    const spatial = {
        id: 104, name: "Spatial Diagram Visual Verification", event: "pull_request",
        head_sha: input.sourceRun.head_sha, run_number: 13, run_attempt: 1,
        status: "completed", conclusion: "success"
    };
    input.workflowRuns.push(spatial);
    input.sourceRun = { ...spatial, pull_requests: [{ number: 42 }] };
    assert.deepEqual(selectPostCiAudit(input), {
        shouldRun: true,
        reason: "latest-open-pr-head-has-all-required-ci-runs"
    });
    input.workflowRuns[1].conclusion = "failure";
    assert.equal(selectPostCiAudit(input).shouldRun, false, "failed spatial visual attempt must defer the audit");
});
test("post-CI completion markers are exact-head successful check runs only", () => {
    const markerId = "branch-lifecycle-post-ci:745:abc123:validator456";
    const success = {
        name: "Branch lifecycle audit completion marker",
        external_id: markerId,
        status: "completed",
        conclusion: "success"
    };
    assert.equal(hasSuccessfulPostCiAuditMarker([success], markerId), true);
    assert.equal(hasSuccessfulPostCiAuditMarker([{ ...success, conclusion: "failure" }], markerId), false);
    assert.equal(hasSuccessfulPostCiAuditMarker([{ ...success, status: "in_progress" }], markerId), false);
    assert.equal(hasSuccessfulPostCiAuditMarker([{ ...success, external_id: markerId + "-stale" }], markerId), false);
    assert.equal(hasSuccessfulPostCiAuditMarker([], markerId), false);
});
test("statement-corpus requirement waits for its exact-head review run", () => {
    const input = fixture({ uiQualityRequired: false, includeUiRun: false });
    input.statementCorpusRequired = true;
    assert.equal(selectPostCiAudit(input).shouldRun, false);
    const statement = {
        id: 105, name: "Statement Corpus Review", event: "pull_request",
        head_sha: input.sourceRun.head_sha, run_number: 14, run_attempt: 1,
        status: "completed", conclusion: "success"
    };
    input.workflowRuns.push(statement);
    input.sourceRun = { ...statement, pull_requests: [{ number: 42 }] };
    assert.deepEqual(selectPostCiAudit(input), {
        shouldRun: true,
        reason: "latest-open-pr-head-has-all-required-ci-runs"
    });
    input.workflowRuns[1].conclusion = "failure";
    assert.equal(selectPostCiAudit(input).shouldRun, false);
});
test("full acceptance workflows are ready-PR gates, not feature-branch push triggers", () => {
    const branch = "feat/875-unified-question-architecture";
    const workflowPaths = [
        ".github/workflows/tests.yml",
        ".github/workflows/browser-performance.yml",
        ".github/workflows/ui-quality.yml",
        ".github/workflows/spatial-visual.yml",
        ".github/workflows/statement-review-corpus.yml",
    ];
    for (const workflowPath of workflowPaths) {
        const workflow = parseYaml(fs.readFileSync(path.join(__dirname, "..", workflowPath), "utf8"));
        assert.equal(workflow.on.push.branches.includes(branch), false, `${workflowPath} must not run full acceptance on feature-branch pushes`);
        assert.ok(workflow.on.pull_request.types.includes("ready_for_review"), `${workflowPath} must run when a PR becomes ready`);
    }
    const browser = parseYaml(fs.readFileSync(path.join(__dirname, "..", ".github/workflows/browser-performance.yml"), "utf8"));
    const browserJob = Object.values(browser.jobs).find((job) => job.env?.BROWSER_BENCH_REPETITIONS);
    assert.ok(browserJob, "browser performance job must expose candidate sample settings");
    assert.equal(browserJob.env.BROWSER_BENCH_REPETITIONS.includes("github.event_name == 'pull_request'"), true);
    assert.equal(browserJob.env.BROWSER_INTERACTION_REPETITIONS.includes("github.event_name == 'pull_request'"), true);
});
