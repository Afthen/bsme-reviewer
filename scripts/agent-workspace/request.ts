import * as fs from "node:fs";
import * as path from "node:path";
import { parseDispatchRequest, shouldExecuteIssueEdit } from "./dispatch.js";
import { TASK_PROFILES } from "./profiles.js";
import { validateWorkspaceRequest } from "./protocol.js";
import type { ValidationResult } from "./types.js";

function env(name: string): string {
  return process.env[name] ?? "";
}

function output(name: string, value: string): void {
  const outputPath = env("GITHUB_OUTPUT");
  if (!outputPath) throw new Error("GITHUB_OUTPUT is required.");
  fs.appendFileSync(outputPath, name + "=" + value.replace(/[\r\n]/g, "") + "\n", { encoding: "utf8" });
}

function writeResult(status: "rejected", errors: readonly string[]): void {
  const directory = env("AGENT_WORKSPACE_OUTPUT");
  if (!directory) return;
  fs.mkdirSync(directory, { recursive: true });
  fs.writeFileSync(path.join(directory, "result.json"), JSON.stringify({
    schemaVersion: 1,
    status,
    requestId: null,
    taskId: null,
    executionProfile: "github-hosted-ephemeral",
    requestedCommitSha: null,
    checkedOutCommitSha: null,
    controllerCommitSha: env("CONTROLLER_SHA") || null,
    runner: { os: process.platform, nodeVersion: process.version },
    startedAt: new Date().toISOString(),
    finishedAt: new Date().toISOString(),
    durationMs: 0,
    commands: [],
    changedPaths: [],
    patchFile: null,
    artifacts: [],
    errors,
    limitations: ["The request was rejected before source execution."],
  }, null, 2) + "\n", { encoding: "utf8" });
}

export function prepareWorkspaceRequest(): boolean {
  output("valid", "false");
  output("execute", "true");
  const eventName = env("GITHUB_EVENT_NAME");
  const issueBody = env("ISSUE_BODY");
  const previousBody = env("PREVIOUS_ISSUE_BODY");
  const action = env("ISSUE_ACTION");

  if (eventName === "issues" && action === "edited" && !shouldExecuteIssueEdit(previousBody, issueBody)) {
    output("valid", "false");
    output("execute", "false");
    output("reason", "dispatch-payload-unchanged");
    return false;
  }

  let validation: ValidationResult;
  if (eventName === "issues") {
    const parsed = parseDispatchRequest(issueBody);
    if (!parsed.ok) {
      writeResult("rejected", parsed.errors);
      output("valid", "false");
      output("execute", "true");
      return false;
    }
    validation = parsed.validation;
  } else {
    let request: unknown;
    try {
      request = JSON.parse(env("REQUEST_JSON"));
    } catch {
      writeResult("rejected", ["workflow_dispatch request_json must contain valid JSON."]);
      output("valid", "false");
      output("execute", "true");
      return false;
    }
    validation = validateWorkspaceRequest(request);
  }

  if (!validation.ok) {
    writeResult("rejected", validation.errors);
    output("valid", "false");
    output("execute", "true");
    return false;
  }

  const request = validation.value;
  const directory = env("AGENT_WORKSPACE_INPUT");
  if (!directory) throw new Error("AGENT_WORKSPACE_INPUT is required.");
  fs.mkdirSync(directory, { recursive: true });
  fs.writeFileSync(path.join(directory, "request.json"), JSON.stringify(request, null, 2) + "\n", { encoding: "utf8" });
  output("valid", "true");
  output("execute", "true");
  output("commit_sha", request.commitSha);
  output("source_branch", request.sourceBranch);
  output("task_id", request.taskId);
  output("requires_chromium", String(TASK_PROFILES[request.taskId].requiresChromium));
  return true;
}

if (env("AGENT_WORKSPACE_AUTORUN") === "1") {
  prepareWorkspaceRequest();
}
