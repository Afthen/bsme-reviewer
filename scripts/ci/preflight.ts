import { spawnSync } from "node:child_process";
import path from "node:path";
import process from "node:process";

const ROOT = process.cwd();

export interface PreflightStepResult {
  readonly ok: boolean;
  readonly output?: string;
  readonly message?: string;
}

export interface PreflightStep {
  readonly name: string;
  readonly run: () => PreflightStepResult | boolean | string | void | null | undefined;
}

export interface PreflightOutcome {
  readonly ok: boolean;
  readonly completed: readonly string[];
  readonly failedStep?: string;
  readonly outputs: readonly string[];
  readonly stopped: boolean;
}

function normalizeStep(step: PreflightStep | ((...args: any[]) => any)): PreflightStep {
  if (typeof step === "function") {
    return { name: (step as { name?: string }).name || "step", run: step as PreflightStep["run"] };
  }
  const candidate = step as PreflightStep & {
    fn?: PreflightStep["run"];
    execute?: PreflightStep["run"];
    action?: PreflightStep["run"];
    label?: string;
  };
  const run = candidate.run ?? candidate.fn ?? candidate.execute ?? candidate.action;
  if (typeof run !== "function") throw new Error("Preflight step is missing a run function.");
  return { name: candidate.name ?? candidate.label ?? "step", run };
}

function evaluateResult(result: unknown): PreflightStepResult {
  if (result === undefined || result === null) return { ok: true };
  if (typeof result === "boolean") return { ok: result };
  if (typeof result === "string") return { ok: true, output: result };
  if (typeof result === "object") {
    const record = result as { ok?: unknown; success?: unknown; output?: unknown; message?: unknown };
    if (typeof record.ok === "boolean" || typeof record.success === "boolean") {
      return {
        ok: Boolean(record.ok ?? record.success),
        output: typeof record.output === "string" ? record.output : undefined,
        message: typeof record.message === "string" ? record.message : undefined
      };
    }
    if (typeof record.output === "string") return { ok: true, output: record.output };
  }
  return { ok: true };
}

export function runPreflight(input: PreflightStep[] | { steps?: PreflightStep[] } = []): PreflightOutcome {
  const steps = Array.isArray(input) ? input : (input?.steps ?? []);
  const normalized = steps.map(normalizeStep);
  const completed: string[] = [];
  const outputs: string[] = [];
  let failedStep: string | undefined;
  let stopped = false;

  for (const step of normalized) {
    let evaluated: PreflightStepResult;
    try {
      evaluated = evaluateResult(step.run());
    } catch (error) {
      evaluated = {
        ok: false,
        message: error instanceof Error ? error.message : String(error)
      };
    }
    if (evaluated.output) {
      outputs.push(evaluated.output);
      process.stdout.write(evaluated.output.endsWith("\n") ? evaluated.output : evaluated.output + "\n");
    }
    if (!evaluated.ok) {
      failedStep = step.name;
      stopped = true;
      process.stderr.write(`${evaluated.message ?? `Preflight step failed: ${step.name}`}\n`);
      break;
    }
    completed.push(step.name);
  }

  return {
    ok: failedStep === undefined,
    completed,
    failedStep,
    outputs,
    stopped
  };
}

export const runPreflightSteps = runPreflight;
export const executePreflight = runPreflight;
export const preflight = runPreflight;
export const runSteps = runPreflight;
export const runPreflightPlan = runPreflight;
export default runPreflight;

function runCommand(command: string, args: readonly string[]): PreflightStepResult {
  const result = spawnSync(command, args, {
    cwd: ROOT,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"]
  });
  const stdout = result.stdout ?? "";
  const stderr = result.stderr ?? "";
  if (result.status !== 0) {
    if (stdout) process.stdout.write(stdout);
    if (stderr) process.stderr.write(stderr);
    return { ok: false, message: `[preflight] Command failed: ${command} ${args.join(" ")}` };
  }
  return { ok: true, output: stdout };
}

if (process.argv[1] && /preflight\.(?:js|ts)$/.test(process.argv[1].replace(/\\/g, "/"))) {
  const aliasLoader = path.join(ROOT, "scripts", "ci", "alias_loader.mjs");
  const testFiles = process.argv.slice(2);
  const steps: PreflightStep[] = [
    { name: "build", run: () => runCommand("npm", ["run", "build"]) },
    {
      name: "tests",
      run: () => {
        for (const file of testFiles) {
          const result = runCommand(process.execPath, [
            "--import",
            aliasLoader,
            "--test",
            file
          ]);
          if (!result.ok) return result;
        }
        return { ok: true };
      }
    },
    { name: "verify:agent-rules", run: () => runCommand("npm", ["run", "verify:agent-rules"]) },
    {
      name: "head",
      run: () => {
        const branch = runCommand("git", ["rev-parse", "--abbrev-ref", "HEAD"]);
        if (!branch.ok) return branch;
        const branchName = (branch.output ?? "").trim();
        return runCommand("git", ["ls-remote", "origin", branchName]);
      }
    }
  ];

  const outcome = runPreflight(steps);
  process.exitCode = outcome.ok ? 0 : 1;
}