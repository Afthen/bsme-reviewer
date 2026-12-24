import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
import { selectTestsForChangedPaths } from "../scripts/test_file_selection.js";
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
  BROWSER_PERFORMANCE_DIRECTORY_PREFIXES,
  requiresUiQuality,
  requiresBrowserPerformance,
  SPATIAL_VISUAL_EXACT_PATHS,
  SPATIAL_VISUAL_DIRECTORY_PREFIXES,
  STATEMENT_REVIEW_EXACT_PATHS,
  STATEMENT_REVIEW_DIRECTORY_PREFIXES,
  requiresSpatialVisualVerification,
  requiresStatementCorpusReview,
  hasSuccessfulPostCiAuditMarker,
  selectPostCiAudit
} = require("../scripts/audit-workflow-coalescing.cjs");

const uiWorkflow = fs.readFileSync(path.resolve(__dirname, "../.github/workflows/ui-quality.yml"), "utf8");
const testsWorkflow = fs.readFileSync(path.resolve(__dirname, "../.github/workflows/tests.yml"), "utf8");
const issuePrWorkflow = fs.readFileSync(path.resolve(__dirname, "../.github/workflows/issue-pr-bijection.yml"), "utf8");
const browserPerformanceWorkflow = fs.readFileSync(path.resolve(__dirname, "../.github/workflows/browser-performance.yml"), "utf8");
const performanceBaselinesWorkflow = fs.readFileSync(path.resolve(__dirname, "../.github/workflows/performance-baselines.yml"), "utf8");
const statementReviewWorkflow = fs.readFileSync(path.resolve(__dirname, "../.github/workflows/statement-review-corpus.yml"), "utf8");
const syncGeneratedWorkflow = fs.readFileSync(path.resolve(__dirname, "../.github/workflows/sync-generated-outputs.yml"), "utf8");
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
    else if (prefix === "tsconfig.") assert.ok(uiWorkflow.includes('"tsconfig*.json"'));
    else assert.ok(uiWorkflow.includes('"' + prefix + '**"'), "workflow directory path missing: " + prefix);
  }
});

test("post-CI task graph audit is coalesced and branch lifecycle audit is event-driven", () => {
  assert.match(taskGraphWorkflow, /require\('\.\/scripts\/audit-workflow-coalescing\.cjs'\)/);
  for (const workflowName of ["BSME Reviewer Tests", "UI Quality", "Browser Performance Baseline", "Spatial Diagram Visual Verification", "Statement Corpus Review"]) {
    assert.ok(taskGraphWorkflow.includes('"'+workflowName+'"'), "task-graph post-CI trigger missing "+workflowName);
  }
  assert.match(taskGraphWorkflow, /requiresUiQuality/);
  assert.match(taskGraphWorkflow, /requiresBrowserPerformance/);
  assert.match(taskGraphWorkflow, /requiresSpatialVisualVerification/);
  assert.match(taskGraphWorkflow, /requiresStatementCorpusReview/);
  assert.match(taskGraphWorkflow, /pulls\.listFiles/);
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


const branchLifecyclePostCiWorkflow = fs.readFileSync(
  path.resolve(__dirname, "../.github/workflows/branch-lifecycle-workflow-run.yml"), "utf8"
);
const workspaceWorkflow = fs.readFileSync(
  path.resolve(__dirname, "../.github/workflows/agent-workspace.yml"), "utf8"
);
const taskProfiles = JSON.parse(fs.readFileSync(
  path.resolve(__dirname, "../scripts/agent-workspace/tasks.json"), "utf8"
)).tasks;

test("branch-lifecycle post-CI audit waits for every applicable exact-head check", () => {
  for (const workflowName of ["BSME Reviewer Tests", "UI Quality", "Browser Performance Baseline", "Spatial Diagram Visual Verification", "Statement Corpus Review"]) {
    assert.ok(branchLifecyclePostCiWorkflow.includes('"'+workflowName+'"'), "branch-lifecycle trigger missing "+workflowName);
  }
  assert.match(branchLifecyclePostCiWorkflow, /requiresUiQuality/);
  assert.match(branchLifecyclePostCiWorkflow, /requiresBrowserPerformance/);
  assert.match(branchLifecyclePostCiWorkflow, /requiresSpatialVisualVerification/);
  assert.match(branchLifecyclePostCiWorkflow, /requiresStatementCorpusReview/);
  assert.match(branchLifecyclePostCiWorkflow, /pulls\.listFiles/);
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
  assert.match(audit, /actions:\s*read/);
  assert.doesNotMatch(audit, /actions:\s*write/);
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


test("spatial-visual matcher mirrors the narrow source, topic, and browser-test paths", () => {
  for (const filename of SPATIAL_VISUAL_EXACT_PATHS) {
    assert.ok(spatialVisualWorkflow.includes('- "' + filename + '"') || spatialVisualWorkflow.includes("- '" + filename + "'"), "workflow path missing: " + filename);
  }
  for (const prefix of SPATIAL_VISUAL_DIRECTORY_PREFIXES) {
    const pattern = prefix === "tsconfig." ? "tsconfig*.json" : prefix + "**";
    assert.ok(spatialVisualWorkflow.includes('- "' + pattern + '"'), "workflow prefix missing: " + pattern);
  }
  assert.ok(spatialVisualWorkflow.includes('"src/**/spatial_*"'));
  assert.equal(requiresSpatialVisualVerification(["src/other/spatial_renderer.ts"]), true);
  for (const pattern of ['"src/topics/**/index.js"', '"src/topics/**/index.ts"', '"src/topics/**/spatial_composition.js"', '"src/topics/**/spatial_composition.ts"', '"src/topics/**/diagram.js"', '"src/topics/**/diagram.ts"', '"test/spatial_*_test.js"']) {
    assert.ok(spatialVisualWorkflow.includes(pattern), "workflow pattern missing: " + pattern);
  }
  assert.equal(requiresSpatialVisualVerification(["src/topics/hvac/air_handling/pure_outside_air/index.js"]), true);
  assert.equal(requiresSpatialVisualVerification(["src/topics/hvac/air_handling/pure_outside_air/index.ts"]), true);
  assert.equal(requiresSpatialVisualVerification(["src/topics/machine_design/spur_gears/diagram.js"]), true);
  assert.equal(requiresSpatialVisualVerification(["src/core/spatial_new_runtime.ts"]), true);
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


test("statement-corpus matcher mirrors both push and PR paths", () => {
  for (const filename of STATEMENT_REVIEW_EXACT_PATHS) {
    assert.ok(statementReviewWorkflow.includes('- "' + filename + '"') || statementReviewWorkflow.includes("- '" + filename + "'"), "statement workflow path missing: " + filename);
  }
  for (const prefix of STATEMENT_REVIEW_DIRECTORY_PREFIXES) {
    const pattern = prefix === "tsconfig." ? "tsconfig*.json" : prefix + "**";
    assert.ok(statementReviewWorkflow.includes('- "' + pattern + '"'), "statement workflow prefix missing: " + pattern);
  }
  assert.equal(requiresStatementCorpusReview(["src/topics/machine_design/shafting/example/schema.ts"]), true);
  assert.equal(requiresStatementCorpusReview(["src/core/problem_gen.ts"]), true);
  assert.equal(requiresStatementCorpusReview(["docs/architecture.md"]), false);
  assert.match(statementReviewWorkflow, /concurrency:/);
  assert.match(statementReviewWorkflow, /cancel-in-progress: true/);
});

test("workflow-policy changes select the policy regression test in the draft fast tier", () => {
  assert.match(testsWorkflow, /targeted:[\s\S]*pull_request.*draft/);
  assert.match(testsWorkflow, /matrix:[\s\S]*pull_request.*!github\.event\.pull_request\.draft/);
  assert.match(testsWorkflow, /rest:[\s\S]*pull_request.*!github\.event\.pull_request\.draft/);
  assert.match(testsWorkflow, /needs: \[matrix, rest, typescript\]/);
  assert.match(testsWorkflow, /ci_verification_plan\.mjs/);
  assert.ok(selectTestsForChangedPaths([".github/workflows/tests.yml"]).includes("test/audit_workflow_coalescing_test.js"));
  assert.ok(selectTestsForChangedPaths(["package.json"]).includes("test/run_hygiene_test.js"));
  assert.match(issuePrWorkflow, /actions\/checkout@[0-9a-f]{40}/);
  assert.match(issuePrWorkflow, /actions\/setup-node@[0-9a-f]{40}/);
  assert.doesNotMatch(issuePrWorkflow, /actions\/(?:checkout|setup-node)@v\d+/);
});

test("browser-performance required paths are actually wired to its PR trigger", () => {
  assert.equal(requiresBrowserPerformance(["scripts/verify_github_interface.js"]), false);
  assert.equal(requiresBrowserPerformance(["scripts/verify_learner_journeys_browser.js"]), true);
  assert.ok(browserPerformanceWorkflow.includes('"scripts/verify_learner_journeys_browser.js"'));
  assert.equal(requiresBrowserPerformance(["tsconfig.study.json"]), true);
  for (const [workflowName, workflow] of [
    ["UI Quality", uiWorkflow],
    ["Browser Performance", browserPerformanceWorkflow],
    ["Spatial visual", spatialVisualWorkflow],
    ["Statement corpus", statementReviewWorkflow]
  ]) {
    for (const eventName of ["push", "pull_request"]) {
      const block = workflow.split("  " + eventName + ":")[1].split(/\n  [a-z_]+:/)[0];
      for (const pathPattern of ['"package.json"', '"package-lock.json"', '".nvmrc"', '"tsconfig*.json"']) {
        assert.ok(block.includes(pathPattern), workflowName + " " + eventName + " path missing " + pathPattern);
      }
      const pathEntries = [...block.matchAll(/^      - "([^"]+)"$/gm)].map(match => match[1]);
      assert.equal(new Set(pathEntries).size, pathEntries.length, workflowName + " " + eventName + " contains duplicate path filters");
    }
  }
  for (const prefix of BROWSER_PERFORMANCE_DIRECTORY_PREFIXES) {
    const pattern = prefix === "tsconfig." ? "tsconfig*.json" : prefix + "**";
    assert.ok(browserPerformanceWorkflow.includes('"' + pattern + '"'), "browser path prefix missing: " + pattern);
  }
  assert.ok(uiWorkflow.includes('"src/**"'));
  assert.ok(browserPerformanceWorkflow.includes('"src/**"'));
  assert.equal(requiresBrowserPerformance(["tsconfig.study.json"]), true);
  assert.equal(requiresUiQuality(["tsconfig.mcq.json"]), true);
  assert.equal(requiresSpatialVisualVerification(["tsconfig.derivation.json"]), true);
  assert.equal(requiresStatementCorpusReview(["tsconfig.physical-domain.json"]), true);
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


test("generated-output promotion consumes the canonical verification plan and waits for every applicable exact-head check", () => {
  assert.ok(syncGeneratedWorkflow.includes("ci_verification_plan.mjs"));
  assert.ok(syncGeneratedWorkflow.includes("requiredWorkflows"));
  assert.ok(syncGeneratedWorkflow.includes("testFiles"));
  assert.ok(syncGeneratedWorkflow.includes("git diff --name-only -z"));
  assert.ok(syncGeneratedWorkflow.includes('spatial-visual.yml'));
  assert.ok(syncGeneratedWorkflow.includes('statement-review-corpus.yml'));
  assert.ok(syncGeneratedWorkflow.includes('timeout 8m gh run watch "$run_id" --exit-status'));
  assert.ok(syncGeneratedWorkflow.includes('run_ids_file="$RUNNER_TEMP/generated-output-ci-runs.tsv"'));
  assert.ok(syncGeneratedWorkflow.includes('watch_pids+=("$!")'));
  assert.ok(syncGeneratedWorkflow.includes('for pid in "${watch_pids[@]}"; do'));
  assert.ok(syncGeneratedWorkflow.includes('if ! wait "$pid"; then watch_failed=1; fi'));
  assert.ok(syncGeneratedWorkflow.includes('$PROMOTED_HEAD_SHA|success'));
  assert.ok(syncGeneratedWorkflow.includes('conclusion == "action_required"'));
  assert.ok(syncGeneratedWorkflow.includes('workflow_dispatch'));
  assert.ok(syncGeneratedWorkflow.includes("issues: write"));
  assert.ok(syncGeneratedWorkflow.includes("types: [created]"));
  assert.ok(!syncGeneratedWorkflow.includes("types: [created, edited]"));
  assert.ok(syncGeneratedWorkflow.includes("generated-output-sync:receipts:v1:start"));
  assert.ok(syncGeneratedWorkflow.includes("steps.preflight.outputs.execute"));
  assert.ok(syncGeneratedWorkflow.indexOf("Claim request and reject stale expected head") < syncGeneratedWorkflow.indexOf("Set up Node.js"));
});


test("browser workflows share a lockfile-keyed Chromium cache and skip reinstall on cache hits", () => {
  const cacheKey = "${{ runner.os }}-ubuntu-24.04-playwright-core-${{ hashFiles('package-lock.json') }}-chromium";
  for (const [name, workflow] of [
    ["UI Quality", uiWorkflow],
    ["Browser Performance", browserPerformanceWorkflow],
    ["Spatial visual", spatialVisualWorkflow]
  ]) {
    assert.ok(workflow.includes(cacheKey), name + " does not share the canonical Chromium cache key");
    assert.match(workflow, /actions\/cache\/restore@/);
    assert.match(workflow, /actions\/cache\/save@/);
    assert.match(workflow, /playwright-cache\.outputs\.cache-hit != 'true'/);
  }
  assert.match(spatialVisualWorkflow, /concurrency:/);
  assert.match(spatialVisualWorkflow, /cancel-in-progress: true/);
  assert.match(performanceBaselinesWorkflow, /concurrency:/);
  assert.match(performanceBaselinesWorkflow, /cancel-in-progress: true/);
  assert.match(performanceBaselinesWorkflow, /runs-on: ubuntu-24\.04/);
});


test("workflow inline run scalars do not contain YAML mapping delimiters", () => {
  const workflowDirectory = path.resolve(__dirname, "../.github/workflows");
  for (const filename of fs.readdirSync(workflowDirectory).filter(name => name.endsWith(".yml") || name.endsWith(".yaml"))) {
    const source = fs.readFileSync(path.join(workflowDirectory, filename), "utf8");
    for (const [index, line] of source.split(/\r?\n/).entries()) {
      const match = line.match(/^\s*run:\s+(.+)$/);
      if (!match) continue;
      const value = match[1].trim();
      if (value.startsWith("|") || value.startsWith(">") || value.startsWith('"') || value.startsWith("'")) continue;
      assert.ok(!value.includes(": "), filename + ":" + (index + 1) + " has an inline run scalar with an unquoted YAML mapping delimiter; use a block scalar");
    }
  }
});


test("every Linux runner job uses a pinned image and an explicit timeout", () => {
  const workflowDirectory = path.resolve(__dirname, "../.github/workflows");
  for (const filename of fs.readdirSync(workflowDirectory).filter(name => name.endsWith(".yml") || name.endsWith(".yaml"))) {
    const source = fs.readFileSync(path.join(workflowDirectory, filename), "utf8");
    assert.doesNotMatch(source, /runs-on:\s*ubuntu-latest\b/, filename + " uses a floating Ubuntu image");
    const lines = source.split("\n");
    let inJobs = false;
    let currentJob = null;
    let hasRunner = false;
    let hasTimeout = false;
    const verifyJob = () => {
      if (currentJob && hasRunner) {
        assert.ok(hasTimeout, filename + " job " + currentJob + " has no explicit timeout");
      }
    };
    for (const line of lines) {
      if (line === "jobs:") {
        inJobs = true;
        continue;
      }
      if (!inJobs) continue;
      if (/^  [A-Za-z0-9_-]+:\s*$/.test(line)) {
        verifyJob();
        currentJob = line.trim().replace(/:$/, "");
        hasRunner = false;
        hasTimeout = false;
        continue;
      }
      if (/^    runs-on:\s*/.test(line)) hasRunner = true;
      if (/^    timeout-minutes:\s*/.test(line)) hasTimeout = true;
    }
    verifyJob();
  }
});


test("only generated-output promotion receives Actions write permission", () => {
  const workflowDirectory = path.resolve(__dirname, "../.github/workflows");
  for (const filename of fs.readdirSync(workflowDirectory).filter(name => name.endsWith(".yml") || name.endsWith(".yaml"))) {
    const source = fs.readFileSync(path.join(workflowDirectory, filename), "utf8");
    if (filename === "sync-generated-outputs.yml") {
      assert.match(source, /^  actions: write$/m);
    } else {
      assert.doesNotMatch(source, /^\s*actions: write\s*$/m, filename + " has unnecessary Actions write permission");
    }
  }
});


test("all external workflow actions are SHA pinned and local reusable workflows exist", () => {
  const workflowDirectory = path.resolve(__dirname, "../.github/workflows");
  for (const filename of fs.readdirSync(workflowDirectory).filter(name => name.endsWith(".yml") || name.endsWith(".yaml"))) {
    const source = fs.readFileSync(path.join(workflowDirectory, filename), "utf8");
    for (const match of source.matchAll(/^\s*uses:\s*([^\s#]+)/gm)) {
      const reference = match[1];
      if (reference.startsWith("./")) {
        const localPath = path.resolve(__dirname, "..", reference);
        assert.ok(fs.existsSync(localPath), filename + " references missing local action/workflow " + reference);
        if (reference.startsWith("./.github/workflows/")) {
          assert.match(fs.readFileSync(localPath, "utf8"), /workflow_call:/, reference + " is not a reusable workflow");
        }
      } else {
        assert.match(reference, /^[^@]+@[a-f0-9]{40}$/i, filename + " uses an unpinned external action " + reference);
      }
    }
  }
});
