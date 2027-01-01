import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync, execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT = path.join(ROOT, "scripts/ci/check_committed_generated_matches_ts.js");

function runCheck(cwd: string) {
  return spawnSync(process.execPath, [SCRIPT], {
    cwd,
    encoding: "utf8",
    windowsHide: true
  });
}

function git(cwd: string, args: readonly string[]): void {
  execFileSync("git", args, {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"]
  });
}

function makeTempRepo(): { root: string; source: string; output: string } {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "generated-js-matches-ts-"));
  git(root, ["init", "-q"]);
  fs.mkdirSync(path.join(root, "scripts"), { recursive: true });
  const source = path.join(root, "scripts/example.ts");
  const output = path.join(root, "scripts/example.js");
  fs.writeFileSync(source, "export const value: number = 1;\n");
  fs.writeFileSync(output, "export const value = 1;\n");
  git(root, ["add", "-f", "scripts/example.ts", "scripts/example.js"]);
  return { root, source, output };
}

test("generated JavaScript check passes when a committed .js matches its .ts source", () => {
  const { root } = makeTempRepo();
  try {
    const result = runCheck(root);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /matches its TypeScript sources/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("generated JavaScript check fails on a hand-edited committed .js and names the source", () => {
  const { root, output } = makeTempRepo();
  try {
    fs.writeFileSync(output, "export const value = 2;\n");
    git(root, ["add", "-f", "scripts/example.js"]);
    const result = runCheck(root);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /scripts\/example\.js/);
    assert.match(result.stderr, /scripts\/example\.ts/);
    assert.match(result.stderr, /Edit scripts\/example\.ts and rebuild/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("generated JavaScript check ignores hand-written .js files with no .ts sibling", () => {
  const { root } = makeTempRepo();
  try {
    fs.writeFileSync(path.join(root, "scripts/handwritten.js"), "export const keep = true;\n");
    git(root, ["add", "-f", "scripts/handwritten.js"]);
    const result = runCheck(root);
    assert.equal(result.status, 0, result.stderr);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
