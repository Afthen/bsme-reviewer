import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const BASELINE_PATH = path.join(ROOT, "scripts/typescript-migration-baseline.json");

export interface CommittedGeneratedOutputFinding {
  readonly code: "committed-generated-output";
  readonly path: string;
  readonly message: string;
}

export function findCommittedGeneratedOutputs(
  trackedFiles: readonly string[],
  generatedOutputs: readonly string[]
): CommittedGeneratedOutputFinding[] {
  const generated = new Set(generatedOutputs);
  return trackedFiles
    .filter(file => generated.has(file))
    .map(file => ({
      code: "committed-generated-output",
      path: file,
      message: "Generated output is tracked in git; remove it from the index and build it in CI."
    }));
}

function trackedFiles(): string[] {
  const output = execFileSync("git", ["ls-files", "-z"], {
    cwd: ROOT,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    maxBuffer: 64 * 1024 * 1024
  });
  return output.split("\0").filter(Boolean);
}

function readGeneratedOutputs(): string[] {
  const baseline = JSON.parse(fs.readFileSync(BASELINE_PATH, "utf8"));
  return Array.isArray(baseline?.excluded?.generatedManifestOutputs)
    ? baseline.excluded.generatedManifestOutputs
    : [];
}

function main(): void {
  const findings = findCommittedGeneratedOutputs(trackedFiles(), readGeneratedOutputs());
  if (findings.length === 0) {
    process.stdout.write("No committed generated outputs found.\n");
    return;
  }
  process.stderr.write("Committed generated outputs found:\n");
  for (const finding of findings) process.stderr.write(`- ${finding.path}\n`);
  process.exitCode = 1;
}

if (process.argv[1] && /check_committed_generated_output\.(?:js|ts)$/.test(process.argv[1].replace(/\\/g, "/"))) {
  main();
}