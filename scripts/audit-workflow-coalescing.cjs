"use strict";

const { isHexSha } = require("./structured-text.cjs");

const REQUIRED_CI_WORKFLOWS = Object.freeze([
  "BSME Reviewer Tests",
  "UI Quality",
  "Browser Performance Baseline",
  "Spatial Diagram Visual Verification"
]);
const UI_QUALITY_EXACT_PATHS = Object.freeze([
  "app.js", "index.html", "README.md", "package.json", "package-lock.json",
  ".github/workflows/ui-quality.yml", "scripts/browser_test_harness.js",
  "scripts/verify_accessibility.js", "scripts/verify_clean_checkout_browser.js",
  "scripts/verify_github_interface.js", "scripts/check_contrast.js"
]);
const UI_QUALITY_DIRECTORY_PREFIXES = Object.freeze([
  "src/ui/", "src/core/", "src/cas/", "src/mastery/", "src/topics/", "src/mcq/",
  "styles/", "docs/spatial-"
]);
const BROWSER_PERFORMANCE_EXACT_PATHS = Object.freeze([
  "app.js", "index.html", "package.json", "package-lock.json",
  ".github/workflows/browser-performance.yml", "scripts/benchmark_browser_startup.js",
  "scripts/browser_test_harness.js", "scripts/verify_browser_harness.js",
  "scripts/verify_learner_journeys_browser.js", "scripts/verify_equation_selection_browser.js",
  "scripts/verify_study_persistence_browser.js", "scripts/verify_pressure_unit_browser.js",
  "scripts/verify_github_interface.js"
]);
const BROWSER_PERFORMANCE_DIRECTORY_PREFIXES = Object.freeze([
  "src/ui/", "src/core/", "src/cas/", "src/mastery/", "src/topics/", "src/mcq/", "styles/"
]);


const SPATIAL_VISUAL_EXACT_PATHS = Object.freeze([
  "src/core/spatial_model.js", "src/core/spatial_composition.js",
  "src/core/spatial_component_factory.js", "src/core/spatial_component_view.js",
  "src/core/spatial_physical_view.js", "src/core/spatial_state_plot_view.js",
  "src/core/spatial_schematic_view.js", "src/core/spatial_geometry.js",
  "src/core/spatial_layout.js", "src/ui/spatial_scene_view.js",
  "src/ui/spatial_svg_renderer.js", "src/core/problem_gen.js",
  "src/ui/problem_view.js", "index.html", "styles/problem.css",
  "test/spatial_visual.html", "test/spatial_renderer_visual.html",
  "scripts/verify_spatial_visual.js", ".github/workflows/spatial-visual.yml"
]);
const SPATIAL_VISUAL_DIRECTORY_PREFIXES = Object.freeze([
  "src/topics/machine_design/spur_gears/",
  "src/topics/machine_design/shafting/rigidity_deflection/"
]);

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
    if (typeof filename !== "string") return false;
    return SPATIAL_VISUAL_EXACT_PATHS.includes(filename) ||
      SPATIAL_VISUAL_DIRECTORY_PREFIXES.some(prefix => filename.startsWith(prefix)) ||
      (filename.startsWith("src/topics/") &&
        (filename.endsWith("/index.js") || filename.endsWith("/spatial_composition.js") || filename.endsWith("/diagram.js"))) ||
      (filename.startsWith("test/spatial_") && filename.endsWith("_test.js"));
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

function selectPostCiAudit({ sourceRun, pullRequest, workflowRuns, alreadyCompleted = false, uiQualityRequired = true, browserPerformanceRequired = false, spatialVisualRequired = false }) {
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
  const requiredWorkflows = [REQUIRED_CI_WORKFLOWS[0], ...(uiQualityRequired ? [REQUIRED_CI_WORKFLOWS[1]] : []), ...(browserPerformanceRequired ? [REQUIRED_CI_WORKFLOWS[2]] : []), ...(spatialVisualRequired ? [REQUIRED_CI_WORKFLOWS[3]] : [])];
  if (!requiredWorkflows.includes(sourceRun.name)) {
    return { shouldRun: false, reason: "source-workflow-is-not-required-for-this-pr" };
  }
  const latestRuns = requiredWorkflows.map(name => selectLatestRun(workflowRuns || [], name, sourceRun.head_sha));
  if (latestRuns.some(run => !run)) {
    return { shouldRun: false, reason: "both-required-ci-runs-are-not-present" };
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
    reason: uiQualityRequired || browserPerformanceRequired || spatialVisualRequired
      ? "latest-open-pr-head-has-all-required-ci-runs"
      : "latest-open-pr-head-has-successful-regression-run"
  };
}


function hasSuccessfulPostCiAuditMarker(checkRuns, markerId) {
  return (checkRuns || []).some(check =>
    check.name === "Branch lifecycle audit completion marker" &&
    check.external_id === markerId &&
    check.status === "completed" &&
    check.conclusion === "success"
  );
}

module.exports = { REQUIRED_CI_WORKFLOWS, UI_QUALITY_EXACT_PATHS, UI_QUALITY_DIRECTORY_PREFIXES, BROWSER_PERFORMANCE_EXACT_PATHS, BROWSER_PERFORMANCE_DIRECTORY_PREFIXES, SPATIAL_VISUAL_EXACT_PATHS, SPATIAL_VISUAL_DIRECTORY_PREFIXES, requiresUiQuality, requiresBrowserPerformance, requiresSpatialVisualVerification, hasSuccessfulPostCiAuditMarker, selectPostCiAudit };
