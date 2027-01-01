import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

export interface StrayGitlinkFinding {
  readonly code: "stray-gitlink";
  readonly path: string;
  readonly message: string;
}

export function parseGitmodulesPaths(content: string): string[] {
  const paths: string[] = [];
  for (const rawLine of content.split(/\r?\n/)) {
    const match = rawLine.match(/^\s*path\s*=\s*(.+?)\s*$/i);
    if (!match) continue;
    const captured = match[1];
    if (captured === undefined) continue;
    let value = captured.trim();
    if (value.length >= 2 && value.startsWith('"') && value.endsWith('"')) {
      value = value.slice(1, -1);
    }
    value = value.replaceAll("\\", "/").replace(/\/+$/, "");
    if (value.length > 0) paths.push(value);
  }
  return paths;
}

function normalizePaths(values: readonly unknown[]): string[] {
  const result: string[] = [];
  for (const value of values) {
    if (typeof value !== "string") continue;
    const normalized = value.trim().replaceAll("\\", "/").replace(/\/+$/, "");
    if (normalized.length > 0) result.push(normalized);
  }
  return result;
}

export function findStrayGitlinks(...args: unknown[]): StrayGitlinkFinding[] {
  let gitlinkInputs: readonly unknown[] = [];
  let moduleInputs: readonly unknown[] = [];
  if (args.length === 1 && args[0] !== null && typeof args[0] === "object" && !Array.isArray(args[0])) {
    const record = args[0] as Record<string, unknown>;
    gitlinkInputs =
      (record.gitlinks as readonly unknown[] | undefined) ??
      (record.gitlinkPaths as readonly unknown[] | undefined) ??
      (record.gitlinkEntries as readonly unknown[] | undefined) ??
      (record.links as readonly unknown[] | undefined) ??
      (record.gitlink as readonly unknown[] | undefined) ??
      [];
    moduleInputs =
      (record.gitmodules as readonly unknown[] | undefined) ??
      (record.gitmodulesPaths as readonly unknown[] | undefined) ??
      (record.submodules as readonly unknown[] | undefined) ??
      (record.modulePaths as readonly unknown[] | undefined) ??
      (record.modules as readonly unknown[] | undefined) ??
      [];
  } else if (args.length >= 2) {
    gitlinkInputs = Array.isArray(args[0]) ? (args[0] as readonly unknown[]) : [];
    moduleInputs = Array.isArray(args[1]) ? (args[1] as readonly unknown[]) : [];
  } else if (args.length === 1 && Array.isArray(args[0])) {
    gitlinkInputs = args[0] as readonly unknown[];
  }
  const gitlinks = [...new Set(normalizePaths(gitlinkInputs))];
  const modules = [...new Set(normalizePaths(moduleInputs))];
  const moduleSet = new Set(modules);
  const gitlinkSet = new Set(gitlinks);
  const findings: StrayGitlinkFinding[] = [];
  for (const gitlink of gitlinks) {
    if (!moduleSet.has(gitlink)) {
      findings.push({
        code: "stray-gitlink",
        path: gitlink,
        message: "Gitlink is not listed in .gitmodules."
      });
    }
  }
  for (const modulePath of modules) {
    if (!gitlinkSet.has(modulePath)) {
      findings.push({
        code: "stray-gitlink",
        path: modulePath,
        message: ".gitmodules lists a path that is not a gitlink."
      });
    }
  }
  return findings.sort((a, b) => a.path.localeCompare(b.path));
}

export function collectGitlinkPaths(rootDir: string): string[] {
  const output = execFileSync("git", ["-C", rootDir, "ls-files", "--stage"], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    maxBuffer: 64 * 1024 * 1024
  });
  const paths: string[] = [];
  for (const line of output.split(/\r?\n/)) {
    if (line.trim().length === 0) continue;
    const match = line.match(/^(\d{6})\s+[0-9a-f]{40}\s+\d+\t(.+)$/);
    if (!match) continue;
    if (match[1] !== "160000") continue;
    const capturedPath = match[2];
    if (capturedPath === undefined) continue;
    paths.push(capturedPath);
  }
  return [...new Set(paths.map(value => value.replaceAll("\\", "/")))];
}

export function readGitmodulesPaths(rootDir: string): string[] {
  const gitmodulesPath = path.join(rootDir, ".gitmodules");
  if (!fs.existsSync(gitmodulesPath)) return [];
  return parseGitmodulesPaths(fs.readFileSync(gitmodulesPath, "utf8"));
}

export function scanStrayGitlinks(rootDir: string): StrayGitlinkFinding[] {
  return findStrayGitlinks(collectGitlinkPaths(rootDir), readGitmodulesPaths(rootDir));
}

export const scanGitlinks = scanStrayGitlinks;
export const findGitlinks = findStrayGitlinks;
export const findUnregisteredGitlinks = findStrayGitlinks;
export const checkStrayGitlinks = findStrayGitlinks;

function main(): void {
  const gitlinks = collectGitlinkPaths(ROOT);
  const modules = readGitmodulesPaths(ROOT);
  const findings = findStrayGitlinks(gitlinks, modules);
  if (findings.length === 0) {
    process.stdout.write(
      `No stray gitlinks found (${gitlinks.length} gitlinks, ${modules.length} .gitmodules entries).\n`
    );
    return;
  }
  process.stderr.write(`Stray gitlinks found (${findings.length}):\n`);
  for (const finding of findings) {
    process.stderr.write(`- ${finding.path}: ${finding.message}\n`);
  }
  process.exitCode = 1;
}

if (process.argv[1] && /check_no_stray_gitlinks\.(?:js|ts)$/.test(process.argv[1].replace(/\\/g, "/"))) {
  main();
}