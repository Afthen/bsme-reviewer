import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import {
  findWorktreeFindings,
  parseWorktreeList,
  scanWorktreeFindings
} from "../scripts/ci/check_worktrees.js";

function git(cwd: string, args: string[]): string {
  return execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
}

function initRepo(root: string): void {
  fs.mkdirSync(root, { recursive: true });
  git(root, ["init", "-q", "--initial-branch=main"]);
  git(root, ["config", "user.name", "Worktree Test"]);
  git(root, ["config", "user.email", "worktree-test@example.invalid"]);
  fs.writeFileSync(path.join(root, "README.md"), "worktree test\n");
  git(root, ["add", "README.md"]);
  git(root, ["commit", "-q", "-m", "init"]);
}

function tempParent(prefix: string): { parent: string; main: string } {
  const parent = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  return { parent, main: path.join(parent, "main") };
}

test("worktree check parses porcelain worktree entries", () => {
  const entries = parseWorktreeList([
    "worktree /repo/main",
    "HEAD 1111111111111111111111111111111111111111",
    "branch refs/heads/main",
    "",
    "worktree /repo/wt-1292",
    "HEAD 2222222222222222222222222222222222222222",
    "branch refs/heads/fix/issue-1292",
    ""
  ].join("\n"));
  assert.equal(entries.length, 2);
  assert.equal(entries[0]?.path, "/repo/main");
  assert.equal(entries[0]?.branch, "main");
  assert.equal(entries[1]?.branch, "fix/issue-1292");
});

test("worktree check passes on a clean repository", () => {
  const { parent, main } = tempParent("worktree-clean-");
  try {
    initRepo(main);
    assert.deepEqual(scanWorktreeFindings(main), []);
  } finally {
    fs.rmSync(parent, { recursive: true, force: true });
  }
});

test("worktree check finds a leftover registered worktree and its remove command", () => {
  const { parent, main } = tempParent("worktree-leftover-");
  try {
    initRepo(main);
    const leftover = path.join(parent, "wt-1292");
    git(main, ["worktree", "add", "-q", "-b", "fix/issue-1292", leftover]);
    const findings = scanWorktreeFindings(main);
    const finding = findings.find(item => item.code === "leftover-worktree");
    assert.ok(finding);
    assert.equal(path.resolve(finding.path), path.resolve(leftover));
    assert.match(finding.fix, /git worktree remove ".*wt-1292" && git worktree prune/);
  } finally {
    fs.rmSync(parent, { recursive: true, force: true });
  }
});

test("worktree check finds a local branch already merged into main", () => {
  const { parent, main } = tempParent("worktree-merged-");
  try {
    initRepo(main);
    git(main, ["branch", "fix/already-merged"]);
    const findings = scanWorktreeFindings(main);
    const finding = findings.find(item => item.code === "merged-branch");
    assert.ok(finding);
    assert.equal(finding.path, "fix/already-merged");
    assert.equal(finding.fix, "git branch -d fix/already-merged");
  } finally {
    fs.rmSync(parent, { recursive: true, force: true });
  }
});

test("worktree check flags a stray wt-* folder next to the checkout", () => {
  const { parent, main } = tempParent("worktree-stray-");
  try {
    initRepo(main);
    const stray = path.join(parent, "wt-1279");
    fs.mkdirSync(stray);
    const findings = scanWorktreeFindings(main);
    const finding = findings.find(item => item.code === "stray-worktree-folder");
    assert.ok(finding);
    assert.equal(path.resolve(finding.path), path.resolve(stray));
    assert.match(finding.fix, /rm -rf/);
  } finally {
    fs.rmSync(parent, { recursive: true, force: true });
  }
});

test("worktree check ignores the main branch and the main checkout", () => {
  const findings = findWorktreeFindings({
    worktrees: [{ path: "/repo/main", branch: "main" }],
    mergedBranches: ["main"],
    strayFolders: []
  });
  assert.deepEqual(findings, []);
});
