import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

export interface BakFileFinding {
  readonly code: "stray-backup-file";
  readonly path: string;
  readonly message: string;
}

export function findBakFiles(trackedFiles: readonly string[]): BakFileFinding[] {
  const findings: BakFileFinding[] = [];
  for (const file of trackedFiles) {
    const normalized = file.replaceAll("\\", "/");
    if (!normalized.startsWith("scripts/")) continue;
    if (!normalized.endsWith(".bak")) continue;
    findings.push({
      code: "stray-backup-file",
      path: normalized,
      message: "Backup file under scripts/ is not allowed."
    });
  }
  return findings.sort((a, b) => a.path.localeCompare(b.path));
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

export function scanBakFiles(rootDir: string): BakFileFinding[] {
  const output = execFileSync("git", ["-C", rootDir, "ls-files", "-z"], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    maxBuffer: 64 * 1024 * 1024
  });
  return findBakFiles(output.split("\0").filter(Boolean));
}

function main(): void {
  const findings = findBakFiles(trackedFiles());
  if (findings.length === 0) {
    process.stdout.write("No stray backup files under scripts/ found.\n");
    return;
  }
  process.stderr.write("Stray backup files found under scripts/:\n");
  for (const finding of findings) process.stderr.write(`- ${finding.path}: ${finding.message}\n`);
  process.exitCode = 1;
}

if (process.argv[1] && /check_no_bak_files\.(?:js|ts)$/.test(process.argv[1].replace(/\\/g, "/"))) {
  main();
}
