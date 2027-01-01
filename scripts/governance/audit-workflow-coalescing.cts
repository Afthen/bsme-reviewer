"use strict";

const { isHexSha } = require("./structured-text.cjs");

const REQUIRED_WORKFLOW_POLICIES = Object.freeze([
  Object.freeze({
    name: "BSME Reviewer Tests",
    workflow: "tests.yml",
    pathFilters: null
  }),
  Object.freeze({
    name: "UI Quality",
    workflow: "ui-quality.yml",
    pathFilters: Object.freeze([
      "app.js", "app.ts", "index.html", "src/**", "styles/**",
      "scripts/browser/browser_test_harness.js", "scripts/browser/verify_accessibility.js",
      "scripts/browser/verify_clean_checkout_browser.js", "scripts/browser/verify_github_interface.js",
      "scripts/ci/check_contrast.js", "package.json", "package-lock.json", ".nvmrc",
      "tsconfig*.json", "README.md", "docs/spatial-*.md", ".github/workflows/ui-quality.yml"
    ])
  }),
  Object.freeze({
    name: "Browser Performance Baseline",
    workflow: "browser-performance.yml",
    pathFilters: Object.freeze([
      "app.js", "app.ts", "package.json", "package-lock.json", ".nvmrc", "tsconfig*.json",
      "index.html", "src/**", "styles/**", "scripts/benchmarks/benchmark_browser_startup.js",
      "scripts/benchmarks/benchmark_browser_startup.ts", "scripts/browser/browser_test_harness.js",
      "scripts/browser/browser_test_harness.ts", "scripts/browser/verify_browser_harness.js",
      "scripts/browser/verify_browser_harness.ts", "scripts/browser/verify_learner_journeys_browser.js",
      "scripts/browser/verify_learner_journeys_browser.ts", "scripts/browser/verify_equation_selection_browser.js",
      "scripts/browser/verify_equation_selection_browser.ts", "scripts/browser/verify_study_persistence_browser.js",
      "scripts/browser/verify_study_persistence_browser.ts", "scripts/browser/verify_pressure_unit_browser.js",
      "scripts/browser/verify_pressure_unit_browser.ts", ".github/workflows/browser-performance.yml",
      ".github/workflows/deploy.yml"
    ])
  }),
  Object.freeze({
    name: "Spatial Diagram Visual Verification",
    workflow: "spatial-visual.yml",
    pathFilters: Object.freeze([
      "src/**/spatial_*", "src/**/spatial/**", "src/spatial_extensions/**",
      "src/core/problem/problem_gen.js", "src/core/problem/problem_gen.ts",
      "src/ui/problem/problem_view.js", "src/ui/problem/problem_view.ts",
      "src/topics/**/spatial_composition.js", "src/topics/**/spatial_composition.ts",
      "src/topics/**/diagram.js", "src/topics/**/diagram.ts",
      "src/topics/**/index.js", "src/topics/**/index.ts",
      "src/topics/machine_design/spur_gears/**", "src/topics/machine_design/shafting/rigidity_deflection/**",
      "package.json", "package-lock.json", ".nvmrc", "tsconfig*.json", "index.html", "styles/problem.css",
      "test/spatial_visual.html", "test/spatial_*_test.js", "test/spatial_renderer_visual.html",
      "scripts/browser/verify_spatial_visual.js", ".github/workflows/spatial-visual.yml",
      ".github/workflows/deploy.yml"
    ])
  }),
  Object.freeze({
    name: "Statement Corpus Review",
    workflow: "statement-review-corpus.yml",
    pathFilters: Object.freeze([
      "app.js", "app.ts",
      "src/core/problem/problem_statement.js", "src/core/problem/problem_statement.ts",
      "src/core/problem/problem_gen.js", "src/core/problem/problem_gen.ts",
      "src/core/assessment/assessment_generation.js", "src/core/assessment/assessment_generation.ts",
      "src/core/assessment/assessment_engine.js", "src/core/assessment/assessment_engine.ts",
      "src/topics/**", "test/problem_statement_test.js", "scripts/build/render_statement_review_corpus.mjs",
      "docs/problem-statement-composition.md", "package.json", "package-lock.json", ".nvmrc",
      "tsconfig*.json", ".github/workflows/statement-review-corpus.yml", ".github/workflows/deploy.yml"
    ])
  })
]);

const REQUIRED_CI_WORKFLOWS = Object.freeze(REQUIRED_WORKFLOW_POLICIES.map(policy => policy.name));
const PATH_FILTER_CACHE = new Map<string, RegExp>();

function getWorkflowPolicy(workflowName: string) {
  const policy = REQUIRED_WORKFLOW_POLICIES.find(entry => entry.name === workflowName);
  if (!policy) throw new Error(`Unknown required workflow: ${workflowName}`);
  return policy;
}

function globToRegExp(pattern: string): RegExp {
  let source = "^";
  for (let index = 0; index < pattern.length; index += 1) {
    const character = pattern.charAt(index);
    if (character === "*") {
      if (pattern.charAt(index + 1) === "*") {
        if (pattern.charAt(index + 2) === "/") {
          source += "(?:.*/)?";
          index += 2;
        } else {
          source += ".*";
          index += 1;
        }
      } else {
        source += "[^/]*";
      }
    } else if (character === "?") {
      source += "[^/]";
    } else if ("\\^$+.()|{}[]".includes(character)) {
      source += "\\" + character;
    } else {
      source += character;
    }
  }
  return new RegExp(source + "$");
}

function matchesPathFilter(pattern: string, filename: string): boolean {
  if (typeof pattern !== "string" || typeof filename !== "string") return false;
  let regex = PATH_FILTER_CACHE.get(pattern);
  if (!regex) {
    regex = globToRegExp(pattern);
    PATH_FILTER_CACHE.set(pattern, regex);
  }
  return regex.test(filename);
}

function matchesPathFilters(pathFilters: readonly string[] | null, filename: string): boolean {
  if (pathFilters === null) return true;
  return pathFilters.some(pattern => matchesPathFilter(pattern, filename));
}

function changedFilename(file: unknown): string | null {
  if (typeof file === "string") return file;
  if (!file || typeof file !== "object" || !("filename" in file)) return null;
  const filename = (file as { filename?: unknown }).filename;
  return typeof filename === "string" ? filename : null;
}

function requiresWorkflow(workflowName: string, files: unknown): boolean {
  const policy = getWorkflowPolicy(workflowName);
  if (policy.pathFilters === null) return true;
  if (!Array.isArray(files)) return false;
  return files.some(file => {
    const filename = changedFilename(file);
    return filename !== null && matchesPathFilters(policy.pathFilters, filename);
  });
}

function requiresUiQuality(files: unknown): boolean {
  return requiresWorkflow("UI Quality", files);
}

function requiresBrowserPerformance(files: unknown): boolean {
  return requiresWorkflow("Browser Performance Baseline", files);
}

function requiresSpatialVisualVerification(files: unknown): boolean {
  return requiresWorkflow("Spatial Diagram Visual Verification", files);
}

function requiresStatementCorpusReview(files: unknown): boolean {
  return requiresWorkflow("Statement Corpus Review", files);
}

function workflowPathFilters(workflowName: string): readonly string[] | null {
  return getWorkflowPolicy(workflowName).pathFilters;
}

function exactPathFilters(workflowName: string): readonly string[] {
  const filters = workflowPathFilters(workflowName) ?? [];
  return Object.freeze(filters.filter(pattern => !/[*?]/.test(pattern)));
}

function directoryPrefixes(workflowName: string): readonly string[] {
  const filters = workflowPathFilters(workflowName) ?? [];
  return Object.freeze(
    filters.filter(pattern => pattern.endsWith("/**")).map(pattern => pattern.slice(0, -2))
  );
}

const UI_QUALITY_EXACT_PATHS = exactPathFilters("UI Quality");
const UI_QUALITY_DIRECTORY_PREFIXES = directoryPrefixes("UI Quality");
const BROWSER_PERFORMANCE_EXACT_PATHS = exactPathFilters("Browser Performance Baseline");
const BROWSER_PERFORMANCE_DIRECTORY_PREFIXES = directoryPrefixes("Browser Performance Baseline");
const SPATIAL_VISUAL_EXACT_PATHS = exactPathFilters("Spatial Diagram Visual Verification");
const SPATIAL_VISUAL_DIRECTORY_PREFIXES = directoryPrefixes("Spatial Diagram Visual Verification");
const STATEMENT_REVIEW_EXACT_PATHS = exactPathFilters("Statement Corpus Review");
const STATEMENT_REVIEW_DIRECTORY_PREFIXES = directoryPrefixes("Statement Corpus Review");

function compareRunOrder(a: any, b: any): number {
  return (Number(a.run_number) - Number(b.run_number)) ||
    (Number(a.run_attempt || 1) - Number(b.run_attempt || 1));
}

function selectLatestRun(runs: any[], name: string, headSha: string) {
  return runs
    .filter(run => run && run.name === name && run.event === "pull_request" && run.head_sha === headSha)
    .sort(compareRunOrder)
    .at(-1) || null;
}

function selectPostCiAudit({
  sourceRun, pullRequest, workflowRuns, alreadyCompleted = false,
  uiQualityRequired = true, browserPerformanceRequired = false,
  spatialVisualRequired = false, statementCorpusRequired = false
}: any) {
  if (alreadyCompleted) return { shouldRun: false, reason: "audit-already-completed-for-this-pr-head" };
  if (!sourceRun || sourceRun.event !== "pull_request") {
    return { shouldRun: false, reason: "source-is-not-a-pull-request-run" };
  }
  const pullRequestNumber = sourceRun.pull_requests?.[0]?.number;
  if (!Number.isSafeInteger(pullRequestNumber) || pullRequestNumber < 1) {
    return { shouldRun: false, reason: "source-has-no-associated-pull-request" };
  }
  if (!pullRequest || pullRequest.number !== pullRequestNumber || pullRequest.state !== "open") {
    return { shouldRun: false, reason: "pull-request-is-not-open-or-does-not-match" };
  }
  if (pullRequest.draft === true) {
    return { shouldRun: false, reason: "pull-request-is-draft" };
  }
  if (!isHexSha(sourceRun.head_sha || "") || pullRequest.head?.sha !== sourceRun.head_sha) {
    return { shouldRun: false, reason: "source-head-is-stale" };
  }
  const requiredWorkflows = [
    REQUIRED_CI_WORKFLOWS[0],
    ...(uiQualityRequired ? [REQUIRED_CI_WORKFLOWS[1]] : []),
    ...(browserPerformanceRequired ? [REQUIRED_CI_WORKFLOWS[2]] : []),
    ...(spatialVisualRequired ? [REQUIRED_CI_WORKFLOWS[3]] : []),
    ...(statementCorpusRequired ? [REQUIRED_CI_WORKFLOWS[4]] : [])
  ];
  if (!requiredWorkflows.includes(sourceRun.name)) {
    return { shouldRun: false, reason: "source-workflow-is-not-required-for-this-pr" };
  }
  const latestRuns = requiredWorkflows.map(name => selectLatestRun(workflowRuns || [], name, sourceRun.head_sha));
  if (latestRuns.some(run => !run)) {
    return { shouldRun: false, reason: "required-ci-runs-are-not-present" };
  }
  if (latestRuns.some(run => run.status !== "completed" || run.conclusion !== "success")) {
    return { shouldRun: false, reason: "latest-required-ci-run-did-not-succeed" };
  }
  const latestSource = latestRuns.find(run => run.name === sourceRun.name);
  if (!latestSource || latestSource.id !== sourceRun.id ||
      Number(latestSource.run_attempt || 1) !== Number(sourceRun.run_attempt || 1)) {
    return { shouldRun: false, reason: "source-is-not-the-latest-attempt-for-its-workflow" };
  }
  return {
    shouldRun: true,
    reason: uiQualityRequired || browserPerformanceRequired || spatialVisualRequired || statementCorpusRequired
      ? "latest-open-pr-head-has-all-required-ci-runs"
      : "latest-open-pr-head-has-successful-regression-run"
  };
}


function hasSuccessfulPostCiAuditMarker(checkRuns: any[], markerId: string): boolean {
  return (checkRuns || []).some(check =>
    check.name === "Branch lifecycle audit completion marker" &&
    check.external_id === markerId &&
    check.status === "completed" &&
    check.conclusion === "success"
  );
}

module.exports = {
  REQUIRED_WORKFLOW_POLICIES,
  REQUIRED_CI_WORKFLOWS,
  UI_QUALITY_EXACT_PATHS, UI_QUALITY_DIRECTORY_PREFIXES,
  BROWSER_PERFORMANCE_EXACT_PATHS, BROWSER_PERFORMANCE_DIRECTORY_PREFIXES,
  SPATIAL_VISUAL_EXACT_PATHS, SPATIAL_VISUAL_DIRECTORY_PREFIXES,
  STATEMENT_REVIEW_EXACT_PATHS, STATEMENT_REVIEW_DIRECTORY_PREFIXES,
  matchesPathFilter, matchesPathFilters, workflowPathFilters, requiresWorkflow,
  requiresUiQuality, requiresBrowserPerformance,
  requiresSpatialVisualVerification, requiresStatementCorpusReview,
  hasSuccessfulPostCiAuditMarker, selectPostCiAudit
};
