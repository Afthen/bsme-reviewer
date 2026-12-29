/**
 * Ratchet gate for strict TypeScript checking of scripts/ and test/.
 * Fails when any file has more errors than the recorded baseline, or when a
 * new file has errors. Use --update to lower the baseline after fixes.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

interface NodeTypecheckBaseline {
  readonly schemaVersion: 1;
  readonly label: string;
  readonly totalErrors: number;
  readonly files: Readonly<Record<string, number>>;
}

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const BASELINE_PATH = path.join(ROOT, "scripts/typescript-node-baseline.json");
const ERROR_LINE = /^(.+?)\(\d+,\d+\): error TS\d+:/;

function runCompiler(): { status: number | null; output: string } {
  const tscBin = path.join(ROOT, "node_modules/typescript/bin/tsc");
  const result = spawnSync(process.execPath, [
    tscBin,
    "-p",
    "tsconfig.node.json",
    "--noEmit",
    "--pretty",
    "false"
  ], { cwd: ROOT, encoding: "utf8", windowsHide: true, maxBuffer: 64 * 1024 * 1024 });
  if (result.error) throw result.error;
  return {
    status: result.status,
    output: typeof result.stdout === "string" ? result.stdout : ""
  };
}

function countErrors(output: string): Map<string, number> {
  const counts = new Map<string, number>();
  for (const line of output.split(/\r?\n/)) {
    const match = ERROR_LINE.exec(line.trim());
    if (!match) continue;
    const file = match[1]!.replaceAll("\\", "/");
    counts.set(file, (counts.get(file) ?? 0) + 1);
  }
  return counts;
}

function readBaseline(): NodeTypecheckBaseline {
  if (!fs.existsSync(BASELINE_PATH)) {
    return { schemaVersion: 1, label: "strict Node TypeScript ratchet baseline", totalErrors: 0, files: {} };
  }
  const raw: unknown = JSON.parse(fs.readFileSync(BASELINE_PATH, "utf8"));
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new Error("Node TypeScript baseline must be an object.");
  }
  const record = raw as { schemaVersion?: unknown; label?: unknown; totalErrors?: unknown; files?: unknown };
  if (record.schemaVersion !== 1 || typeof record.totalErrors !== "number" || !record.files ||
      typeof record.files !== "object" || Array.isArray(record.files)) {
    throw new Error("Node TypeScript baseline has an invalid format.");
  }
  const files: Record<string, number> = {};
  for (const [file, value] of Object.entries(record.files as Record<string, unknown>)) {
    if (typeof value !== "number" || !Number.isInteger(value) || value < 0) {
      throw new Error(`Node TypeScript baseline has an invalid count for [${file}].`);
    }
    if (value > 0) files[file] = value;
  }
  return {
    schemaVersion: 1,
    label: typeof record.label === "string" ? record.label : "strict Node TypeScript ratchet baseline",
    totalErrors: record.totalErrors,
    files
  };
}

const update = process.argv.includes("--update");
const baselineExists = fs.existsSync(BASELINE_PATH);
const baseline = readBaseline();
const run = runCompiler();
const actual = countErrors(run.output);
const actualTotal = [...actual.values()].reduce((sum, value) => sum + value, 0);

if (run.status !== 0 && run.status !== 2 && actualTotal === 0) {
  process.stderr.write(`Node TypeScript compiler failed with exit status ${run.status}.\n`);
  process.stderr.write(run.output);
  process.exit(1);
}
if (actualTotal === 0 && run.status !== 0 && run.output.trim()) {
  process.stderr.write(run.output);
  process.exit(1);
}

const regressions: string[] = [];
for (const [file, count] of [...actual.entries()].sort(([a], [b]) => a.localeCompare(b))) {
  const allowed = baseline.files[file] ?? 0;
  if (count > allowed) {
    regressions.push(`${file}: ${count} error(s), baseline allows ${allowed}`);
  }
}
if (actualTotal > baseline.totalErrors) {
  regressions.push(`total: ${actualTotal} error(s), baseline allows ${baseline.totalErrors}`);
}

if (regressions.length > 0 && !(update && !baselineExists)) {
  process.stderr.write("Node TypeScript ratchet failed. Reduce errors to the baseline or lower:\n");
  for (const line of regressions) process.stderr.write(`- ${line}\n`);
  process.exit(1);
}

if (update) {
  const files: Record<string, number> = {};
  for (const [file, count] of [...actual.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    if (count > 0) files[file] = count;
  }
  const next: NodeTypecheckBaseline = {
    schemaVersion: 1,
    label: "strict Node TypeScript ratchet baseline (burn down to zero)",
    totalErrors: actualTotal,
    files
  };
  fs.writeFileSync(BASELINE_PATH, JSON.stringify(next, null, 2) + "\n");
  process.stdout.write(`Updated Node TypeScript baseline: ${actualTotal} error(s) across ${Object.keys(files).length} file(s).\n`);
  process.exit(0);
}

const removable = baseline.totalErrors - actualTotal;
if (removable > 0) {
  process.stdout.write(`Node TypeScript ratchet passed. Baseline can be lowered by ${removable} error(s) with --update.\n`);
} else {
  process.stdout.write(`Node TypeScript ratchet passed at ${actualTotal} recorded error(s).\n`);
}

export function findRatchetRegressions(
  actual: ReadonlyMap<string, number>,
  baseline: { totalErrors: number; files: Readonly<Record<string, number>> }
): string[] {
  const regressions: string[] = [];
  const actualTotal = [...actual.values()].reduce((sum, value) => sum + value, 0);
  for (const [file, count] of [...actual.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    const allowed = baseline.files[file] ?? 0;
    if (count > allowed) regressions.push(`${file}: ${count} error(s), baseline allows ${allowed}`);
  }
  if (actualTotal > baseline.totalErrors) {
    regressions.push(`total: ${actualTotal} error(s), baseline allows ${baseline.totalErrors}`);
  }
  return regressions;
}
