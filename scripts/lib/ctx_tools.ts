/**
 * Public context-tool command surface.
 *
 * Implementations live in domain-focused modules; this file only preserves
 * stable handler exports for the directive dispatcher.
 */
export { handleGraph, handleTopic } from "./ctx_topic_tools.js";
export { handleRegistry, handleUnit, handleConvert, handleSolve } from "./ctx_unit_tools.js";
export { handleHygiene, handleFailures, summarizeMatrixFailures } from "./ctx_health_tools.js";
export {
  handleDerive,
  handleAuditLatex,
  handleAuditStep,
  handleRenderStep,
  handleStepAst,
  handleDiffStep,
  handleDiffDerive,
  handleRoundtripStep
} from "./ctx_derivation_tools.js";
export { handleProblemSteps } from "./ctx_problem_tools.js";
