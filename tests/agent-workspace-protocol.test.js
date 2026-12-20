import test from "node:test";
import assert from "node:assert/strict";
import { validateWorkspaceRequest } from "../.agent-workspace-build/protocol.js";
import { dispatchPayload, shouldExecuteIssueEdit, parseDispatchRequest } from "../.agent-workspace-build/dispatch.js";
import { writeArtifactManifest, createCheckpoint, verifyCheckpoint } from "../.agent-workspace-build/integrity.js";

const validRequest = (overrides = {}) => ({
  schemaVersion: 1,
  taskId: "repository-checks",
  executionProfile: "github-hosted-ephemeral",
  commitSha: "a".repeat(40),
  sourceBranch: "migration/test-task",
  files: [{ operation: "write", path: "src/example.ts", content: "export const value = 1;\n" }],
  timeBudgetSeconds: 600,
  outputBudgetBytes: 1024 * 1024,
  fileBudget: 5,
  ...overrides,
});

test("accepts a bounded registered request", () => {
  const result = validateWorkspaceRequest(validRequest());
  assert.equal(result.ok, true);
  if (result.ok) assert.equal(result.value.files.length, 1);
});

test("rejects an unknown task profile and unexpected properties", () => {
  const result = validateWorkspaceRequest(validRequest({ taskId: "arbitrary-shell" , command: "rm -rf /" }));
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.ok(result.errors.some((error) => error.includes("registered task profile")));
    assert.ok(result.errors.some((error) => error.includes("Unexpected request property")));
  }
});

test("rejects non-exact source revisions and unsafe branch names", () => {
  const result = validateWorkspaceRequest(validRequest({ commitSha: "main" }));
  assert.equal(result.ok, false);
  assert.equal(validateWorkspaceRequest(validRequest({ sourceBranch: "../main" })).ok, false);
  assert.equal(validateWorkspaceRequest(validRequest({ sourceBranch: "refs/heads/main" })).ok, false);
  assert.equal(validateWorkspaceRequest(validRequest({ sourceBranch: "HEAD" })).ok, false);
  assert.equal(validateWorkspaceRequest(validRequest({ sourceBranch: "main", files: [{ operation: "write", path: "src/no.ts", content: "x" }] })).ok, false);
});

test("rejects path traversal, absolute paths, and paths outside the profile write roots", () => {
  const controlPath = "src/bad" + String.fromCharCode(10) + "name.ts";
  for (const path of ["../package.json", "/tmp/pwned", "src/../../package.json", ".github/workflows/tests.yml", "scripts/agent-workspace/protocol.ts", controlPath]) {
    const result = validateWorkspaceRequest(validRequest({ files: [{ operation: "write", path, content: "x" }] }));
    assert.equal(result.ok, false, path);
  }
});

test("rejects duplicate paths, oversized files, and too many operations", () => {
  assert.equal(validateWorkspaceRequest(validRequest({
    files: [
      { operation: "write", path: "src/a.ts", content: "a" },
      { operation: "delete", path: "src/a.ts" },
    ],
  })).ok, false);
  assert.equal(validateWorkspaceRequest(validRequest({
    files: [{ operation: "write", path: "src/a.ts", content: "x".repeat(49 * 1024) }],
  })).ok, false);
  assert.equal(validateWorkspaceRequest(validRequest({
    files: Array.from({ length: 21 }, (_, i) => ({ operation: "delete", path: "src/" + i + ".ts" })),
  })).ok, false);
});

test("rejects command-shaped request fields and unbounded execution budgets", () => {
  assert.equal(validateWorkspaceRequest(validRequest({ timeBudgetSeconds: 999999 })).ok, false);
  assert.equal(validateWorkspaceRequest(validRequest({ outputBudgetBytes: 999999999 })).ok, false);
  assert.equal(validateWorkspaceRequest(validRequest({ fileBudget: 0 })).ok, false);
});

test("applies bounded file operations without following symlinked parents", async () => {
  const fs = await import("node:fs");
  const os = await import("node:os");
  const pathModule = await import("node:path");
  const { applyFileOperations } = await import("../.agent-workspace-build/apply.js");
  const root = fs.mkdtempSync(pathModule.join(os.tmpdir(), "bsme-workspace-"));
  const outside = fs.mkdtempSync(pathModule.join(os.tmpdir(), "bsme-outside-"));
  try {
    const request = {
      files: [
        { operation: "write", path: "src/nested/example.ts", content: "export const ok = true;\\n" },
      ],
    };
    const changed = applyFileOperations(root, request);
    assert.deepEqual(changed, ["src/nested/example.ts"]);
    assert.equal(fs.readFileSync(pathModule.join(root, "src/nested/example.ts"), "utf8"), "export const ok = true;\\n");
    fs.symlinkSync(outside, pathModule.join(root, "src", "linked"), "dir");
    assert.throws(() => applyFileOperations(root, {
      files: [{ operation: "write", path: "src/linked/escape.txt", content: "no" }],
    }), /symbolic link/);
    assert.equal(fs.existsSync(pathModule.join(outside, "escape.txt")), false);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
    fs.rmSync(outside, { recursive: true, force: true });
  }
});

test("parses only a versioned issue dispatch payload and ignores metadata-only edits", () => {
  const payload = JSON.stringify({
    schemaVersion: 1,
    taskId: "repository-checks",
    executionProfile: "github-hosted-ephemeral",
    commitSha: "b".repeat(40),
    sourceBranch: "migration/test-task",
    files: [],
    timeBudgetSeconds: 600,
    outputBudgetBytes: 1024 * 1024,
    fileBudget: 5,
  });
  const newline = String.fromCharCode(10);
  const body = ["<!-- authored-by:assistant -->", "<!-- agent-workspace:dispatch:v1 -->", "```json", payload, "```", ""].join(newline);
  assert.equal(dispatchPayload(body), payload);
  assert.equal(shouldExecuteIssueEdit(body, body + newline + "metadata"), false);
  assert.equal(shouldExecuteIssueEdit(body, body.replace('"timeBudgetSeconds":600', '"timeBudgetSeconds":601')), true);
  const parsed = parseDispatchRequest(body);
  assert.equal(parsed.ok, true);
  if (parsed.ok) assert.equal(parsed.validation.ok, true);
  assert.equal(parseDispatchRequest("no dispatch").ok, false);
});

test("creates a deterministic artifact manifest and detects post-checkpoint tampering", async () => {
  const fs = await import("node:fs");
  const os = await import("node:os");
  const pathModule = await import("node:path");
  const root = fs.mkdtempSync(pathModule.join(os.tmpdir(), "bsme-artifacts-"));
  try {
    fs.writeFileSync(pathModule.join(root, "request.json"), JSON.stringify({ schemaVersion: 1 }));
    fs.writeFileSync(pathModule.join(root, "result.json"), JSON.stringify({
      schemaVersion: 1,
      status: "success",
      requestedCommitSha: "c".repeat(40),
      checkedOutCommitSha: "c".repeat(40),
    }));
    fs.writeFileSync(pathModule.join(root, "command-01.log"), "all checks passed");
    writeArtifactManifest(root);
    createCheckpoint(root);
    assert.equal(verifyCheckpoint(root), true);
    fs.writeFileSync(pathModule.join(root, "command-01.log"), "tampered");
    assert.equal(verifyCheckpoint(root), false);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("accepts the registered browser verification profile without allowing caller-defined commands", () => {
  const result = validateWorkspaceRequest(validRequest({ taskId: "browser-e2e" }));
  assert.equal(result.ok, true);
  assert.equal(validateWorkspaceRequest(validRequest({ taskId: "browser-e2e", commands: ["sh", "-c", "whoami"] })).ok, false);
});

test("every workflow pins external actions to immutable SHAs and declares permissions", async () => {
  const fs = await import("node:fs");
  const workflowDirectory = ".github/workflows";
  const files = fs.readdirSync(workflowDirectory).filter((name) => name.endsWith(".yml") || name.endsWith(".yaml"));
  assert.ok(files.length > 0);
  for (const name of files) {
    const source = fs.readFileSync(workflowDirectory + "/" + name, "utf8");
    assert.match(source, /^permissions:\\s*$/m, name + " must declare explicit permissions");
    for (const line of source.split(/\\r?\\n/)) {
      const match = line.match(/^\\s*uses:\\s*([^\\s#]+)/);
      if (!match) continue;
      const reference = match[1];
      if (reference.startsWith("./")) continue;
      assert.match(reference, /^[^@]+@[a-f0-9]{40}$/i, name + " has a mutable or unpinned action: " + reference);
    }
  }
  const workspace = fs.readFileSync(workflowDirectory + "/agent-workspace.yml", "utf8");
  assert.match(workspace, /permissions:\\n  contents: read\\n  issues: read/);
  assert.doesNotMatch(workspace, /contents:\\s*write|issues:\\s*write|pull-requests:\\s*write|id-token:\\s*write/);
});
