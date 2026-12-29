"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const { isHexSha } = require("@scripts/governance/structured-text.cjs");
const REQUIRED_CI_WORKFLOWS = Object.freeze([
    "BSME Reviewer Tests",
    "UI Quality",
    "Browser Performance Baseline",
    "Spatial Diagram Visual Verification",
    "Statement Corpus Review"
]);
const UI_QUALITY_EXACT_PATHS = Object.freeze([
    "app.js", "app.ts", "index.html", "README.md", "package.json", "package-lock.json", ".nvmrc",
    ".github/workflows/ui-quality.yml", "scripts/browser/browser_test_harness.js",
    "scripts/browser/verify_accessibility.js", "scripts/browser/verify_clean_checkout_browser.js",
    "scripts/browser/verify_github_interface.js", "scripts/ci/check_contrast.js"
]);
const UI_QUALITY_DIRECTORY_PREFIXES = Object.freeze([
    "src/", "styles/", "docs/spatial-", "tsconfig."
]);
const BROWSER_PERFORMANCE_EXACT_PATHS = Object.freeze([
    "app.js", "app.ts", "index.html", "package.json", "package-lock.json", ".nvmrc",
    ".github/workflows/browser-performance.yml", "scripts/benchmarks/benchmark_browser_startup.js",
    "scripts/browser/browser_test_harness.js", "scripts/browser/verify_browser_harness.js",
    "scripts/browser/verify_learner_journeys_browser.js", "scripts/browser/verify_equation_selection_browser.js",
    "scripts/browser/verify_study_persistence_browser.js", "scripts/browser/verify_pressure_unit_browser.js"
]);
const BROWSER_PERFORMANCE_DIRECTORY_PREFIXES = Object.freeze([
    "src/", "styles/", "tsconfig."
]);
const SPATIAL_VISUAL_EXACT_PATHS = Object.freeze([
    "src/core/problem/problem_gen.js", "src/core/problem/problem_gen.ts",
    "src/ui/problem/problem_view.js", "src/ui/problem/problem_view.ts",
    "index.html", "styles/problem.css", "package.json", "package-lock.json", ".nvmrc",
    "test/spatial_visual.html", "test/spatial_renderer_visual.html",
    "scripts/browser/verify_spatial_visual.js", ".github/workflows/spatial-visual.yml"
]);
const SPATIAL_VISUAL_DIRECTORY_PREFIXES = Object.freeze([
    "src/topics/machine_design/spur_gears/",
    "src/topics/machine_design/shafting/rigidity_deflection/", "src/spatial_extensions/", "tsconfig."
]);
const STATEMENT_REVIEW_EXACT_PATHS = Object.freeze([
    "app.js", "app.ts",
    "src/core/problem/problem_statement.js", "src/core/problem/problem_statement.ts",
    "src/core/problem/problem_gen.js", "src/core/problem/problem_gen.ts",
    "src/core/assessment/assessment_generation.js", "src/core/assessment/assessment_generation.ts",
    "src/core/assessment/assessment_engine.js", "src/core/assessment/assessment_engine.ts",
    "test/problem_statement_test.js", "scripts/build/render_statement_review_corpus.mjs",
    "docs/problem-statement-composition.md", "package.json", "package-lock.json", ".nvmrc",
    ".github/workflows/statement-review-corpus.yml"
]);
const STATEMENT_REVIEW_DIRECTORY_PREFIXES = Object.freeze(["src/topics/", "tsconfig."]);
function requiresUiQuality(files) {
    return (files || []).some(file => {
        const filename = typeof file === "string" ? file : file?.filename;
        return typeof filename === "string" &&
            (UI_QUALITY_EXACT_PATHS.includes(filename) ||
                UI_QUALITY_DIRECTORY_PREFIXES.some(prefix => filename.startsWith(prefix)));
    });
}
function requiresBrowserPerformance(files) {
    return (files || []).some(file => {
        const filename = typeof file === "string" ? file : file?.filename;
        return typeof filename === "string" &&
            (BROWSER_PERFORMANCE_EXACT_PATHS.includes(filename) ||
                BROWSER_PERFORMANCE_DIRECTORY_PREFIXES.some(prefix => filename.startsWith(prefix)));
    });
}
function requiresSpatialVisualVerification(files) {
    return (files || []).some(file => {
        const filename = typeof file === "string" ? file : file?.filename;
        if (typeof filename !== "string")
            return false;
        return SPATIAL_VISUAL_EXACT_PATHS.includes(filename) ||
            SPATIAL_VISUAL_DIRECTORY_PREFIXES.some(prefix => filename.startsWith(prefix)) ||
            (filename.startsWith("src/") && (filename.includes("/spatial/") || filename.includes("/spatial_"))) ||
            (filename.startsWith("src/topics/") &&
                ["/index.js", "/index.ts", "/spatial_composition.js", "/spatial_composition.ts", "/diagram.js", "/diagram.ts"]
                    .some(suffix => filename.endsWith(suffix))) ||
            (filename.startsWith("test/spatial_") && filename.endsWith("_test.js"));
    });
}
function requiresStatementCorpusReview(files) {
    return (files || []).some(file => {
        const filename = typeof file === "string" ? file : file?.filename;
        return typeof filename === "string" &&
            (STATEMENT_REVIEW_EXACT_PATHS.includes(filename) ||
                STATEMENT_REVIEW_DIRECTORY_PREFIXES.some(prefix => filename.startsWith(prefix)));
    });
}
function compareRunOrder(a, b) {
    return (Number(a.run_number) - Number(b.run_number)) ||
        (Number(a.run_attempt || 1) - Number(b.run_attempt || 1));
}
function selectLatestRun(runs, name, headSha) {
    return runs
        .filter(run => run && run.name === name && run.event === "pull_request" && run.head_sha === headSha)
        .sort(compareRunOrder)
        .at(-1) || null;
}
function selectPostCiAudit({ sourceRun, pullRequest, workflowRuns, alreadyCompleted = false, uiQualityRequired = true, browserPerformanceRequired = false, spatialVisualRequired = false, statementCorpusRequired = false }) {
    if (alreadyCompleted)
        return { shouldRun: false, reason: "audit-already-completed-for-this-pr-head" };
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
function hasSuccessfulPostCiAuditMarker(checkRuns, markerId) {
    return (checkRuns || []).some(check => check.name === "Branch lifecycle audit completion marker" &&
        check.external_id === markerId &&
        check.status === "completed" &&
        check.conclusion === "success");
}
module.exports = {
    REQUIRED_CI_WORKFLOWS,
    UI_QUALITY_EXACT_PATHS, UI_QUALITY_DIRECTORY_PREFIXES,
    BROWSER_PERFORMANCE_EXACT_PATHS, BROWSER_PERFORMANCE_DIRECTORY_PREFIXES,
    SPATIAL_VISUAL_EXACT_PATHS, SPATIAL_VISUAL_DIRECTORY_PREFIXES,
    STATEMENT_REVIEW_EXACT_PATHS, STATEMENT_REVIEW_DIRECTORY_PREFIXES,
    requiresUiQuality, requiresBrowserPerformance,
    requiresSpatialVisualVerification, requiresStatementCorpusReview,
    hasSuccessfulPostCiAuditMarker, selectPostCiAudit
};
