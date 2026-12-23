import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
const __dirname = fileURLToPath(new URL(".", import.meta.url));
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {
  REQUIRED_CI_WORKFLOWS,
  UI_QUALITY_EXACT_PATHS,
  UI_QUALITY_DIRECTORY_PREFIXES,
  requiresUiQuality,
  requiresBrowserPerformance,
  SPATIAL_VISUAL_EXACT_PATHS,
  SPATIAL_VISUAL_DIRECTORY_PREFIXES,
  requiresSpatialVisualVerification,
  hasSuccessfulPostCiAuditMarker,
  selectPostCiAudit
} = require("../scripts/audit-workflow-coalescing.cjs");

const uiWorkflow = fs.readFileSync(path.resolve(__dirname, "../.github/workflows/ui-quality.yml"), "utf8");
const taskGraphWorkflow = fs.readFileSync(path.resolve(__dirname, "../.github/workflows/agent-task-graph-workflow-run.yml"), "utf8");
const branchLifecycleWorkflow = fs.readFileSync(path.resolve(__dirname, "../.github/workflows/branch-lifecycle-audit.yml"), "utf8");
const spatialVisualWorkflow = fs.readFileSync(path.resolve(__dirname, "../.github/workflows/spatial-visual.yml"), "utf8");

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

test("UI-quality matcher mirrors the workflow's path-scoped contract", () => {
  assert.match(uiWorkflow, /push:\n    branches: \[main\]/);
  assert.match(uiWorkflow, /pull_request:/);
  assert.ok(uiWorkflow.includes('branches: ["**"]'));
  assert.match(uiWorkflow, /types: \[opened, synchronize, reopened, ready_for_review\]/);
  assert.match(uiWorkflow, /if: github\.event_name != 'pull_request' \|\| !github\.event\.pull_request\.draft/);
  for (const filename of UI_QUALITY_EXACT_PATHS) {
    assert.ok(uiWorkflow.includes('- "' + filename + '"') || uiWorkflow.includes("- '" + filename + "'"), "workflow path missing: " + filename);
  }
  for (const prefix of UI_QUALITY_DIRECTORY_PREFIXES) {
    if (prefix === "docs/spatial-") assert.ok(uiWorkflow.includes('"docs/spatial-*.md"'));
    else assert.ok(uiWorkflow.includes('"' + prefix + '**"'), "workflow directory path missing: " + prefix);
  }
});

test("post-CI task graph audit is coalesced and branch lifecycle audit is event-driven", () => {
  assert.match(taskGraphWorkflow, /require\('\.\/scripts\/audit-workflow-coalescing\.cjs'\)/);
  assert.match(taskGraphWorkflow, /workflows: \["BSME Reviewer Tests"\]/);
  assert.doesNotMatch(taskGraphWorkflow, /changedFiles|requiresUiQuality|requiresBrowserPerformance/);
  assert.match(taskGraphWorkflow, /pr\.data\.head\?\.sha !== sourceRun\.head_sha/);
  assert.match(branchLifecycleWorkflow, /uses: \.\/\.github\/workflows\/branch-lifecycle-core\.yml/);
  assert.match(branchLifecycleWorkflow, /schedule:/);
});

test("UI-quality matcher recognizes UI files and ignores unrelated workflow/product files", () => {
  assert.equal(requiresUiQuality([
    "src/reconciliation-controller.ts",
    "styles/app.css",
    "src/ui/theme_controller.js"
  ]), true);
  assert.equal(requiresUiQuality([
    ".github/workflows/deploy-pages.yml",
    "scripts/pages-release-decision.js",
    "tests/deploy-pages-workflow.test.js",
    "scripts/audit-workflow-coalescing.js"
  ]), false);
  assert.equal(requiresUiQuality([{ filename: "index.html" }]), true);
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
  assert.equal(REQUIRED_CI_WORKFLOWS.length, 4);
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


const branchLifecyclePostCiWorkflow = fs.readFileSync(
  path.resolve(__dirname, "../.github/workflows/branch-lifecycle-workflow-run.yml"), "utf8"
);
const workspaceWorkflow = fs.readFileSync(
  path.resolve(__dirname, "../.github/workflows/agent-workspace.yml"), "utf8"
);
const taskProfiles = JSON.parse(fs.readFileSync(
  path.resolve(__dirname, "../scripts/agent-workspace/tasks.json"), "utf8"
)).tasks;

test("branch-lifecycle post-CI audit follows the lightweight exact-head regression tier", () => {
  assert.ok(branchLifecyclePostCiWorkflow.includes('workflows: ["BSME Reviewer Tests"]'));
  assert.doesNotMatch(branchLifecyclePostCiWorkflow, /requiresUiQuality|requiresBrowserPerformance|requiresSpatialVisualVerification|changedFiles|pulls\\.listFiles/);
  assert.match(branchLifecyclePostCiWorkflow, /selectPostCiAudit/);
  assert.match(branchLifecyclePostCiWorkflow, /pr\.data\.head\?\.sha !== sourceRun\.head_sha/);
  assert.ok(branchLifecyclePostCiWorkflow.includes("branch-lifecycle-post-ci:"));
  assert.match(branchLifecyclePostCiWorkflow, /uses: \.\/\.github\/workflows\/branch-lifecycle-core\.yml/);
  assert.ok(branchLifecyclePostCiWorkflow.includes("run-name: Branch lifecycle audit PR #"));
  const preflight = branchLifecyclePostCiWorkflow.split("  preflight:")[1].split("  audit:")[0];
  const audit = branchLifecyclePostCiWorkflow.split("  audit:")[1].split("  mark-complete:")[0];
  const marker = branchLifecyclePostCiWorkflow.split("  mark-complete:")[1];
  assert.match(preflight, /actions:\s*read/);
  assert.doesNotMatch(preflight, /actions:\s*write/);
  assert.match(audit, /actions:\s*write/);
  assert.ok(branchLifecyclePostCiWorkflow.includes("checks.listForRef"));
  assert.ok(branchLifecyclePostCiWorkflow.includes("hasSuccessfulPostCiAuditMarker"));
  assert.ok(branchLifecyclePostCiWorkflow.includes("checks.create"));
  assert.ok(branchLifecyclePostCiWorkflow.includes("external_id: markerId"));
  assert.ok(!branchLifecyclePostCiWorkflow.includes("actions/cache/save"));
  assert.match(marker, /permissions:\s*checks:\s*write/);
  assert.doesNotMatch(marker, /actions:\s*write/);
});

test("manual workspace dispatch exposes every registered task profile exactly once", () => {
  const match = workspaceWorkflow.match(/task_id:[\s\S]*?options:\s*\[([^\]]+)\]/);
  assert.ok(match, "workflow_dispatch must expose a bounded task profile choice");
  const exposed = match[1].split(",").map(value => value.trim()).filter(Boolean).sort();
  assert.deepEqual(exposed, Object.keys(taskProfiles).sort());
});

test("already-completed post-CI audits are coalesced without another snapshot", () => {
  const input = fixture({ uiQualityRequired: false, includeUiRun: false });
  assert.deepEqual(selectPostCiAudit({ ...input, alreadyCompleted: true }), {
    shouldRun: false,
    reason: "audit-already-completed-for-this-pr-head"
  });
});


test("read-only workspace performs cache lookup without requesting cache-write authority", () => {
  const cacheSteps = workspaceWorkflow.split(/(?=      - (?:name|uses):)/g).filter(step => step.includes("uses: actions/cache@"));
  assert.equal(cacheSteps.length, 2, "npm and Playwright caches are the only workspace caches");
  for (const step of cacheSteps) assert.ok(step.includes("lookup-only: true"));
});


test("spatial-visual matcher mirrors the workflow's exact and wildcard path contract", () => {
  for (const filename of SPATIAL_VISUAL_EXACT_PATHS) {
    assert.ok(spatialVisualWorkflow.includes('- "' + filename + '"') || spatialVisualWorkflow.includes("- '" + filename + "'"), "workflow path missing: " + filename);
  }
  for (const prefix of SPATIAL_VISUAL_DIRECTORY_PREFIXES) {
    assert.ok(spatialVisualWorkflow.includes('"' + prefix + '**"'), "workflow directory path missing: " + prefix);
  }
  assert.ok(spatialVisualWorkflow.includes('"src/topics/**/index.js"'));
  assert.ok(spatialVisualWorkflow.includes('"src/topics/**/spatial_composition.js"'));
  assert.ok(spatialVisualWorkflow.includes('"src/topics/**/diagram.js"'));
  assert.ok(spatialVisualWorkflow.includes('"test/spatial_*_test.js"'));
  assert.equal(requiresSpatialVisualVerification(["src/topics/hvac/air_handling/pure_outside_air/index.js"]), true);
  assert.equal(requiresSpatialVisualVerification(["src/topics/machine_design/spur_gears/diagram.js"]), true);
  assert.equal(requiresSpatialVisualVerification(["docs/architecture.md"]), false);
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
