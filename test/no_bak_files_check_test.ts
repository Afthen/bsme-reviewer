import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import {
  findBakFiles,
  scanBakFiles
} from "../scripts/ci/check_no_bak_files.js";

function git(cwd: string, args: string[]): string {
  return execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
}

function initRepo(root: string): void {
  fs.mkdirSync(root, { recursive: true });
  git(root, ["init", "-q", "--initial-branch=main"]);
  git(root, ["config", "user.name", "Bak Test"]);
  git(root, ["config", "user.email", "bak-test@example.invalid"]);
}

function commitFile(root: string, name: string, content: string): void {
  const absolute = path.join(root, name);
  fs.mkdirSync(path.dirname(absolute), { recursive: true });
  fs.writeFileSync(absolute, content);
  git(root, ["add", name]);
  git(root, ["commit", "-q", "-m", `add ${name}`]);
}

test("bak check catches a stray backup file under scripts/", () => {
  const findings = findBakFiles(["scripts/browser/verify_study_persistence_browser.js.bak"]);
  assert.ok(findings.length > 0);
  assert.equal(findings[0]?.code, "stray-backup-file");
});

test("bak check accepts a clean tree", () => {
  const findings = findBakFiles(["scripts/ci/foo.ts", "src/app.ts", "docs/readme.md"]);
  assert.equal(findings.length, 0);
});

test("bak check ignores backup files outside scripts/", () => {
  const findings = findBakFiles(["docs/foo.bak", "test/bar.bak"]);
  assert.equal(findings.length, 0);
});

test("bak check passes for a clean repository", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "no-bak-clean-"));
  try {
    initRepo(root);
    commitFile(root, "scripts/ci/foo.ts", "export const x = 1;\n");
    assert.deepEqual(scanBakFiles(root), []);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("bak check catches a stray backup file in a repository", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "no-bak-stray-"));
  try {
    initRepo(root);
    commitFile(root, "scripts/ci/foo.ts.bak", "backup\n");
    const findings = scanBakFiles(root);
    assert.equal(findings.length, 1);
    assert.equal(findings[0]?.path, "scripts/ci/foo.ts.bak");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
