import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import {
  findStrayGitlinks,
  parseGitmodulesPaths,
  scanStrayGitlinks
} from "../scripts/ci/check_no_stray_gitlinks.js";

function git(cwd: string, args: string[]): string {
  return execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
}

function initRepo(root: string): void {
  fs.mkdirSync(root, { recursive: true });
  git(root, ["init", "-q", "--initial-branch=main"]);
  git(root, ["config", "user.name", "Gitlink Test"]);
  git(root, ["config", "user.email", "gitlink-test@example.invalid"]);
}

function commitFile(root: string, name: string, content: string): void {
  fs.writeFileSync(path.join(root, name), content);
  git(root, ["add", name]);
  git(root, ["commit", "-q", "-m", `add ${name}`]);
}

test("stray gitlink check passes for an agreed repository", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "no-stray-gitlinks-clean-"));
  try {
    initRepo(root);
    commitFile(root, "README.md", "clean\n");
    assert.deepEqual(scanStrayGitlinks(root), []);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("stray gitlink check catches an unregistered gitlink", () => {
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "no-stray-gitlinks-stray-"));
  const subRoot = path.join(scratch, "sub");
  const parentRoot = path.join(scratch, "parent");
  try {
    initRepo(subRoot);
    commitFile(subRoot, "file.txt", "submodule\n");
    const submoduleSha = git(subRoot, ["rev-parse", "HEAD"]);

    initRepo(parentRoot);
    commitFile(parentRoot, "base.txt", "base\n");
    execFileSync(
      "git",
      ["update-index", "--add", "--cacheinfo", `160000,${submoduleSha},nested`],
      { cwd: parentRoot, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }
    );

    const findings = scanStrayGitlinks(parentRoot);
    assert.equal(findings.length, 1);
    assert.equal(findings[0]?.path, "nested");
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true });
  }
});

test("stray gitlink check catches a .gitmodules path that is not a gitlink", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "no-stray-gitlinks-phantom-"));
  try {
    initRepo(root);
    commitFile(root, "base.txt", "base\n");
    fs.writeFileSync(path.join(root, ".gitmodules"), '[submodule "phantom"]\n\tpath = phantom\n\turl = https://example.invalid/phantom.git\n');
    git(root, ["add", ".gitmodules"]);
    git(root, ["commit", "-q", "-m", "add gitmodules"]);

    const findings = scanStrayGitlinks(root);
    assert.equal(findings.length, 1);
    assert.equal(findings[0]?.path, "phantom");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("pure stray gitlink helpers classify both directions", () => {
  assert.equal(findStrayGitlinks(["nested"], []).length, 1);
  assert.equal(findStrayGitlinks([], ["phantom"]).length, 1);
  assert.deepEqual(findStrayGitlinks(["nested"], ["nested"]), []);
  assert.deepEqual(parseGitmodulesPaths('[submodule "x"]\n\tpath = nested\n'), ["nested"]);
});