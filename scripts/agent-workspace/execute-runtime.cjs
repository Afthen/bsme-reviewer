"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const executor = require("@scripts/agent-workspace/execute.cjs");
module.exports = {
    validateCommitSha: executor.validateCommitSha,
    validateExecutionProfile: executor.validateExecutionProfile,
    loadTask: executor.loadTask,
    taskEnvironment: executor.taskEnvironment,
    runCommand: executor.runCommand,
    validateResult: executor.validateResult
};
