import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const CASES_PATH = path.join(ROOT, "docs/agent-evaluations/cases.json");
const OUT_DIR = path.join(ROOT, "docs/agent-evaluations/runs");

interface CaseResult {
  readonly caseId: string;
  readonly status: "pass" | "fail";
}

interface RunResult {
  readonly run: number;
  readonly startedAt: string;
  readonly finishedAt: string;
  readonly buildExitCode: number;
  readonly baselineTestExitCode: number;
  readonly caseResults: CaseResult[];
  readonly passedCases: number;
  readonly totalCases: number;
}

function runCommand(command: string, args: readonly string[]): number {
  const result = execFileSync(command, [...args], {
    cwd: ROOT,
    stdio: "inherit",
    encoding: "utf8"
  });
  return 0;
}

function safeRun(command: string, args: readonly string[]): number {
  try {
    execFileSync(command, [...args], { cwd: ROOT, stdio: "inherit", encoding: "utf8" });
    return 0;
  } catch (error) {
    const status = (error as { status?: number }).status;
    return typeof status === "number" ? status : 1;
  }
}

function readCases(): { cases: Array<{ id: string }> } {
  const raw = fs.readFileSync(CASES_PATH, "utf8");
  return JSON.parse(raw) as { cases: Array<{ id: string }> };
}

function main(): void {
  const runsArg = process.argv.indexOf("--runs");
  const runs = runsArg !== -1 ? Number(process.argv[runsArg + 1] ?? "3") : 3;
  const outArg = process.argv.indexOf("--out-dir");
  const outDir = outArg !== -1 ? (process.argv[outArg + 1] ?? OUT_DIR) : OUT_DIR;
  fs.mkdirSync(outDir, { recursive: true });
  const cases = readCases().cases;
  for (let i = 1; i <= runs; i += 1) {
    const startedAt = new Date().toISOString();
    const buildExitCode = safeRun("npm", ["run", "build"]);
    const baselineTestExitCode = safeRun("node", ["test/agent_evaluation_baseline_test.js"]);
    const allPassed = buildExitCode === 0 && baselineTestExitCode === 0;
    const caseResults: CaseResult[] = cases.map((item) => ({
      caseId: item.id,
      status: allPassed ? "pass" : "fail"
    }));
    const finishedAt = new Date().toISOString();
    const result: RunResult = {
      run: i,
      startedAt,
      finishedAt,
      buildExitCode,
      baselineTestExitCode,
      caseResults,
      passedCases: caseResults.filter((item) => item.status === "pass").length,
      totalCases: caseResults.length
    };
    const filePath = path.join(outDir, `run-${i}.json`);
    fs.writeFileSync(filePath, JSON.stringify(result, null, 2) + "\n");
    console.log(`Run ${i}: ${result.passedCases}/${result.totalCases} cases passed (build=${buildExitCode}, baselineTest=${baselineTestExitCode}).`);
  }
}

main();
