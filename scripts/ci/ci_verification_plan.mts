import { selectTestsForChangedPaths } from "@scripts/ci/test_file_selection.js";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const {
  REQUIRED_CI_WORKFLOWS,
  requiresUiQuality,
  requiresBrowserPerformance,
  requiresSpatialVisualVerification,
  requiresStatementCorpusReview
} = require("@scripts/governance/audit-workflow-coalescing.cjs");

/**
 * The single change-aware validation policy consumed by PR CI and generated-output promotion.
 * Unknown source paths fail closed to smoke + hygiene + UI/browser checks; specialized checks
 * are derived from the same path classifiers used by post-CI governance.
 */
export function createCiVerificationPlan(
  changedPaths: readonly string[],
  { fileExists = () => true }: { readonly fileExists?: (path: string) => boolean } = {}
) {
  if (!Array.isArray(changedPaths) || typeof fileExists !== "function") {
    throw new TypeError("Changed paths and a file-existence predicate are required.");
  }

  const requirements = Object.freeze({
    uiQuality: requiresUiQuality(changedPaths),
    browserPerformance: requiresBrowserPerformance(changedPaths),
    spatialVisual: requiresSpatialVisualVerification(changedPaths),
    statementCorpus: requiresStatementCorpusReview(changedPaths)
  });

  const requiredWorkflows = [
    REQUIRED_CI_WORKFLOWS[0],
    ...(requirements.uiQuality ? [REQUIRED_CI_WORKFLOWS[1]] : []),
    ...(requirements.browserPerformance ? [REQUIRED_CI_WORKFLOWS[2]] : []),
    ...(requirements.spatialVisual ? [REQUIRED_CI_WORKFLOWS[3]] : []),
    ...(requirements.statementCorpus ? [REQUIRED_CI_WORKFLOWS[4]] : [])
  ];

  return Object.freeze({
    testFiles: Object.freeze(selectTestsForChangedPaths(changedPaths, { fileExists })),
    requiredWorkflows: Object.freeze(requiredWorkflows),
    requirements
  });
}
