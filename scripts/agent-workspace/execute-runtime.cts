"use strict";

const executor = require("@scripts/agent-workspace/execute.cjs");

module.exports = {
  validateCommitSha: executor.validateCommitSha,
  validateExecutionProfile: executor.validateExecutionProfile,
  loadTask: executor.loadTask,
  taskEnvironment: executor.taskEnvironment,
  runCommand: executor.runCommand,
  validateResult: executor.validateResult
};
