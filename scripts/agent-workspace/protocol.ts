import { isTaskProfileId, TASK_PROFILES } from "./profiles.js";
import type { FileOperation, WorkspaceRequest, ValidationResult } from "./types.js";

const MAX_FILES = 20;
const MAX_FILE_BYTES = 48 * 1024;
const MAX_TOTAL_PATCH_BYTES = 256 * 1024;
const MAX_TIME_SECONDS = 1800;
const MAX_OUTPUT_BYTES = 5 * 1024 * 1024;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isExactSha(value: unknown): value is string {
  return typeof value === "string" && /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/i.test(value);
}

function isSafeBranch(value: unknown): value is string {
  return typeof value === "string"
    && value.length <= 128
    && /^[a-zA-Z0-9][a-zA-Z0-9._/-]*$/.test(value)
    && !value.includes("..")
    && !value.includes("//")
    && !value.endsWith("/")
    && !value.startsWith("refs/")
    && value !== "HEAD"
    && value.split("/").every((part) => part.length > 0 && part !== "." && part !== "..")
    && !["master", "develop", "production"].includes(value);
}

function isSafeRelativePath(value: unknown): value is string {
  if (typeof value !== "string" || value.length === 0 || value.length > 240) return false;
  if (value.startsWith("/") || value.includes("\\") || value.includes("\0") || /[\u0000-\u001f\u007f]/.test(value)) return false;
  const parts = value.split("/");
  return parts.every((part) => part.length > 0 && part !== "." && part !== "..")
    && !/^[a-zA-Z]:/.test(value);
}

function validateFileOperation(value: unknown, roots: readonly string[]): value is FileOperation {
  if (!isRecord(value)) return false;
  const path = value.path;
  if (!isSafeRelativePath(path)) return false;
  if (!roots.some((root) => path.startsWith(root + "/"))) return false;
  if (path === "scripts/agent-workspace" || path.startsWith("scripts/agent-workspace/")) return false;
  if (value.operation === "write") {
    return Object.keys(value).every((key) => key === "operation" || key === "path" || key === "content")
      && typeof value.content === "string"
      && new TextEncoder().encode(value.content).byteLength <= MAX_FILE_BYTES;
  }
  return value.operation === "delete"
    && Object.keys(value).every((key) => key === "operation" || key === "path");
}

export function validateWorkspaceRequest(input: unknown): ValidationResult {
  const errors: string[] = [];
  if (!isRecord(input)) return { ok: false, errors: ["Request must be a JSON object."] };

  const allowedKeys = new Set([
    "schemaVersion", "taskId", "executionProfile", "commitSha", "sourceBranch",
    "files", "timeBudgetSeconds", "outputBudgetBytes", "fileBudget",
  ]);
  for (const key of Object.keys(input)) {
    if (!allowedKeys.has(key)) errors.push("Unexpected request property: " + key);
  }
  if (input.schemaVersion !== 1) errors.push("schemaVersion must equal 1.");
  if (!isTaskProfileId(input.taskId)) errors.push("taskId is not a registered task profile.");
  if (input.executionProfile !== "github-hosted-ephemeral") errors.push("Unsupported execution profile.");
  if (!isExactSha(input.commitSha)) errors.push("commitSha must be an exact 40- or 64-character hexadecimal SHA.");
  const sourceBranch = isSafeBranch(input.sourceBranch) ? input.sourceBranch : null;
  if (sourceBranch === null) errors.push("sourceBranch must be a safe, existing short branch name.");
  if (sourceBranch === "main" && Array.isArray(input.files) && input.files.length > 0) {
    errors.push("Source patch operations are forbidden against main.");
  }

  const profile = isTaskProfileId(input.taskId) ? TASK_PROFILES[input.taskId] : null;
  if (!Array.isArray(input.files) || input.files.length > MAX_FILES) {
    errors.push("files must be an array containing at most " + MAX_FILES + " operations.");
  } else if (profile) {
    const seen = new Set<string>();
    let totalBytes = 0;
    for (const [index, operation] of input.files.entries()) {
      if (!validateFileOperation(operation, profile.writeRoots)) {
        errors.push("files[" + index + "] is invalid or outside the task write roots.");
        continue;
      }
      if (seen.has(operation.path)) errors.push("Duplicate file operation: " + operation.path);
      seen.add(operation.path);
      if (operation.operation === "write") totalBytes += new TextEncoder().encode(operation.content).byteLength;
    }
    if (totalBytes > MAX_TOTAL_PATCH_BYTES) errors.push("Combined patch content exceeds the 256 KiB limit.");
  }

  const boundedInteger = (key: string, min: number, max: number): boolean =>
    Number.isInteger(input[key]) && (input[key] as number) >= min && (input[key] as number) <= max;
  if (!boundedInteger("timeBudgetSeconds", 1, MAX_TIME_SECONDS)) errors.push("timeBudgetSeconds is outside its allowed range.");
  if (!boundedInteger("outputBudgetBytes", 1024, MAX_OUTPUT_BYTES)) errors.push("outputBudgetBytes is outside its allowed range.");
  if (!boundedInteger("fileBudget", 1, MAX_FILES)) errors.push("fileBudget is outside its allowed range.");
  if (Array.isArray(input.files) && boundedInteger("fileBudget", 1, MAX_FILES) && input.files.length > (input.fileBudget as number)) {
    errors.push("File operation count exceeds fileBudget.");
  }

  if (errors.length > 0 || !profile || !isTaskProfileId(input.taskId) || !isExactSha(input.commitSha)
      || !Array.isArray(input.files) || sourceBranch === null) return { ok: false, errors };

  return {
    ok: true,
    value: {
      schemaVersion: 1,
      taskId: input.taskId,
      executionProfile: "github-hosted-ephemeral",
      commitSha: input.commitSha,
      sourceBranch,
      files: input.files as FileOperation[],
      timeBudgetSeconds: input.timeBudgetSeconds as number,
      outputBudgetBytes: input.outputBudgetBytes as number,
      fileBudget: input.fileBudget as number,
    } satisfies WorkspaceRequest,
  };
}
