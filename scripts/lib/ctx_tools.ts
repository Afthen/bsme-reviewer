/**
 * Public context-tool command surface.
 *
 * Implementations live in domain-focused modules; this file only preserves
 * stable handler exports for the directive dispatcher.
 */
export { handleGraph, handleTopic } from "@scripts/lib/ctx_topic_tools.js";
export { handleRegistry, handleUnit, handleConvert, handleSolve } from "@scripts/lib/ctx_unit_tools.js";
export { handleHygiene, handleFailures, summarizeMatrixFailures } from "@scripts/lib/ctx_health_tools.js";
export {
  handleDerive,
  handleAuditLatex,
  handleAuditStep,
  handleRenderStep,
  handleStepAst,
  handleDiffStep,
  handleDiffDerive,
  handleRoundtripStep
} from "@scripts/lib/ctx_derivation_tools.js";
export { handleProblemSteps } from "@scripts/lib/ctx_problem_tools.js";
