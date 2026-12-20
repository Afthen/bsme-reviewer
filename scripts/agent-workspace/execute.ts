import * as fs from "node:fs";
import * as path from "node:path";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { applyFileOperations } from "./apply.js";
import { TASK_PROFILES } from "./profiles.js";
import { validateWorkspaceRequest } from "./protocol.js";

interface CommandResult {
  readonly id: string;
  readonly argv: readonly string[];
  readonly logFile: string;
  readonly exitCode: number;
  readonly logBytes: number;
  readonly timedOut: boolean;
  readonly durationMs: number;
}

function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error("Missing required environment variable: " + name);
  return value;
}

function run(command: string, args: readonly string[], cwd: string, timeoutMs: number, maxBuffer: number) {
  const started = Date.now();
  const result = spawnSync(command, args, { cwd, encoding: "utf8", timeout: timeoutMs, maxBuffer });
  const durationMs = Date.now() - started;
  const output = (result.stdout || "") + (result.stderr || "");
  return { result, output, durationMs };
}

function writeJson(filePath: string, value: unknown): void {
  fs.writeFileSync(filePath, JSON.stringify(value, null, 2) + "\n", { encoding: "utf8" });
}

export function executeWorkspace(): number {
  const requestPath = requiredEnv("AGENT_WORKSPACE_REQUEST");
  const workspaceDirectory = requiredEnv("AGENT_WORKSPACE_DIR");
  const outputDirectory = requiredEnv("AGENT_WORKSPACE_OUTPUT");
  const requestText = fs.readFileSync(requestPath, "utf8");
  const parsed: unknown = JSON.parse(requestText);
  const validation = validateWorkspaceRequest(parsed);
  const startedAt = new Date().toISOString();
  const commandResults: CommandResult[] = [];
  const errors: string[] = [];
  let changedPaths: readonly string[] = [];
  let checkedOutCommitSha: string | null = null;
  let patchFile: string | null = null;
  let exitCode = 1;

  if (!validation.ok) {
    errors.push(...validation.errors);
  } else {
    const request = validation.value;
    const checkout = run("git", ["rev-parse", "HEAD"], workspaceDirectory, 10_000, 64 * 1024);
    checkedOutCommitSha = checkout.output.trim();
    if (checkout.result.status !== 0 || checkedOutCommitSha.toLowerCase() !== request.commitSha.toLowerCase()) {
      errors.push("Checked-out HEAD does not match the immutable requested commit SHA.");
    } else {
      try {
        changedPaths = applyFileOperations(workspaceDirectory, request);
        const profile = TASK_PROFILES[request.taskId];
        const deadline = Date.now() + request.timeBudgetSeconds * 1000;
        let totalOutputBytes = 0;
        for (let index = 0; index < profile.commands.length; index += 1) {
          const command = profile.commands[index];
          if (!command) continue;
          const remainingMs = deadline - Date.now();
          if (remainingMs <= 0) {
            errors.push("Workspace time budget exhausted before command " + command.id + ".");
            break;
          }
          const maxBuffer = Math.max(1024, Math.min(request.outputBudgetBytes - totalOutputBytes, 5 * 1024 * 1024));
          const execution = run(command.argv[0], command.argv.slice(1), workspaceDirectory, Math.min(command.timeoutSeconds * 1000, remainingMs), maxBuffer);
          const logFile = "command-" + String(index + 1).padStart(2, "0") + ".log";
          const logPath = path.join(outputDirectory, logFile);
          fs.writeFileSync(logPath, execution.output, { encoding: "utf8" });
          const logBytes = new TextEncoder().encode(execution.output).byteLength;
          totalOutputBytes += logBytes;
          const timedOut = execution.result.error?.message.toLowerCase().includes("timed out") ?? false;
          commandResults.push({
            id: command.id,
            argv: command.argv,
            logFile,
            exitCode: execution.result.status ?? 1,
            logBytes,
            timedOut,
            durationMs: execution.durationMs,
          });
          if (execution.result.error) errors.push(command.id + ": " + execution.result.error.message);
          if (execution.result.status !== 0) {
            errors.push(command.id + " exited with status " + String(execution.result.status) + ".");
            break;
          }
          if (totalOutputBytes >= request.outputBudgetBytes) {
            errors.push("Workspace output budget exhausted.");
            break;
          }
        }
        if (errors.length === 0 && commandResults.length === profile.commands.length) {
          const intent = run("git", ["add", "-N", "--", "."], workspaceDirectory, 30_000, 256 * 1024);
          if (intent.result.status !== 0) {
            errors.push("Unable to include newly created files in the source patch.");
          } else {
            const names = run("git", ["diff", "--name-only", "-z"], workspaceDirectory, 30_000, request.outputBudgetBytes);
            if (names.result.status !== 0) {
              errors.push("Unable to collect changed file paths.");
            } else {
              changedPaths = names.output.split("\0").filter(Boolean);
              const diff = run("git", ["diff", "--binary", "--no-ext-diff"], workspaceDirectory, 30_000, request.outputBudgetBytes);
              if (diff.result.status !== 0) {
                errors.push("Unable to collect the source patch.");
              } else {
                patchFile = "changes.patch";
                fs.writeFileSync(path.join(outputDirectory, patchFile), diff.output, { encoding: "utf8" });
                exitCode = 0;
              }
            }
          }
        }
      } catch (error) {
        errors.push(error instanceof Error ? error.message : String(error));
      }
    }
  }

  const finishedAt = new Date().toISOString();
  const result = {
    schemaVersion: 1,
    status: exitCode === 0 ? "success" : "failure",
    requestedCommitSha: validation.ok ? validation.value.commitSha : null,
    requestSha256: createHash("sha256").update(requestText).digest("hex"),
    taskId: validation.ok ? validation.value.taskId : null,
    checkedOutCommitSha,
    runner: { os: process.platform, nodeVersion: process.version },
    startedAt,
    finishedAt,
    durationMs: Math.max(0, Date.parse(finishedAt) - Date.parse(startedAt)),
    commands: commandResults,
    changedPaths,
    patchFile,
    errors,
    limitations: ["The runner has no GitHub write credentials and cannot push, merge, or deploy."],
  };
  writeJson(path.join(outputDirectory, "result.json"), result);
  return exitCode;
}

if (process.env.AGENT_WORKSPACE_AUTORUN === "1") {
  process.exitCode = executeWorkspace();
}
