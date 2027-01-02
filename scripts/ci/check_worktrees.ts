import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

export interface WorktreeEntry {
  readonly path: string;
  readonly branch: string | null;
}

export interface WorktreeFinding {
  readonly code: "leftover-worktree" | "merged-branch" | "stray-worktree-folder";
  readonly path: string;
  readonly message: string;
  readonly fix: string;
}

export function parseWorktreeList(output: string): WorktreeEntry[] {
  const entries: WorktreeEntry[] = [];
  for (const block of output.split(/\r?\n\r?\n/)) {
    let worktreePath = "";
    let branch: string | null = null;
    for (const line of block.split(/\r?\n/)) {
      if (line.startsWith("worktree ")) {
        worktreePath = line.slice("worktree ".length).trim();
      } else if (line.startsWith("branch ")) {
        const ref = line.slice("branch ".length).trim();
        branch = ref.startsWith("refs/heads/") ? ref.slice("refs/heads/".length) : ref;
      }
    }
    if (worktreePath) entries.push({ path: worktreePath, branch });
  }
  return entries;
}

export function findWorktreeFindings(input: {
  readonly worktrees: readonly WorktreeEntry[];
  readonly mergedBranches: readonly string[];
  readonly strayFolders?: readonly string[];
}): WorktreeFinding[] {
  const findings: WorktreeFinding[] = [];
  const registered = new Set(input.worktrees.map(entry => path.resolve(entry.path)));
  const extraWorktrees = input.worktrees.slice(1);
  for (const entry of extraWorktrees) {
    findings.push({
      code: "leftover-worktree",
      path: entry.path,
      message: entry.branch
        ? `Registered worktree on branch "${entry.branch}" is not the main checkout.`
        : "Registered worktree is not the main checkout.",
      fix: `git worktree remove "${entry.path}" && git worktree prune`
    });
  }
  for (const branch of input.mergedBranches) {
    const name = branch.trim();
    if (!name || name === "main") continue;
    findings.push({
      code: "merged-branch",
      path: name,
      message: `Local branch "${name}" is already merged into main.`,
      fix: `git branch -d ${name}`
    });
  }
  for (const folder of input.strayFolders ?? []) {
    if (registered.has(path.resolve(folder))) continue;
    findings.push({
      code: "stray-worktree-folder",
      path: folder,
      message: "Stray wt-* folder sits next to the main checkout.",
      fix: `rm -rf "${folder}"`
    });
  }
  return findings;
}

function git(rootDir: string, args: readonly string[]): string {
  return execFileSync("git", args, {
    cwd: rootDir,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"]
  });
}

export function scanWorktreeFindings(rootDir: string): WorktreeFinding[] {
  const worktrees = parseWorktreeList(git(rootDir, ["worktree", "list", "--porcelain"]));
  let mergedBranches: string[] = [];
  try {
    mergedBranches = git(rootDir, ["branch", "--merged", "refs/heads/main", "--format=%(refname:short)"])
      .split(/\r?\n/)
      .map(line => line.trim())
      .filter(Boolean);
  } catch {
    mergedBranches = [];
  }
  const strayFolders: string[] = [];
  const mainRoot = worktrees[0]?.path ?? rootDir;
  try {
    const parent = path.dirname(path.resolve(mainRoot));
    for (const name of fs.readdirSync(parent)) {
      if (!name.startsWith("wt-")) continue;
      strayFolders.push(path.join(parent, name));
    }
  } catch {
    // The parent folder may not be readable. Skip the stray folder scan.
  }
  return findWorktreeFindings({ worktrees, mergedBranches, strayFolders });
}

function main(): void {
  const findings = scanWorktreeFindings(ROOT);
  const ci = process.env.CI === "true" || process.argv.includes("--ci");
  if (findings.length === 0) {
    process.stdout.write("No leftover worktrees, stray wt-* folders or merged local branches found.\n");
    return;
  }
  const stream = ci ? process.stderr : process.stdout;
  stream.write(ci
    ? "Worktree hygiene failed: cleanup is needed before merge.\n"
    : "Worktree hygiene warnings. Run each fix command before you finish:\n");
  for (const finding of findings) {
    stream.write(`- [${finding.code}] ${finding.path}: ${finding.message}\n  Fix: ${finding.fix}\n`);
  }
  if (ci) process.exitCode = 1;
}

if (process.argv[1] && /check_worktrees\.(?:js|ts)$/.test(process.argv[1].replace(/\\/g, "/"))) {
  main();
}
