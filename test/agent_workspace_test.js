import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import request from "../scripts/agent-workspace/request.cjs";
import prepare from "../scripts/agent-workspace/prepare.cjs";
import executor from "../scripts/agent-workspace/execute.cjs";
import manifests from "../scripts/agent-workspace/artifact-manifest.cjs";
import verifier from "../scripts/agent-workspace/verify-artifact.cjs";
import checkpoint from "../scripts/agent-workspace/create-checkpoint.cjs";
import checkpointVerifier from "../scripts/agent-workspace/verify-checkpoint.cjs";
import finalizer from "../scripts/agent-workspace/finalize.cjs";
import runtime from "../scripts/agent-workspace/execute-runtime.cjs";
const tasks = JSON.parse(fs.readFileSync(new URL("../scripts/agent-workspace/tasks.json", import.meta.url), "utf8"));
const workflowText = fs.readFileSync(new URL("../.github/workflows/agent-workspace.yml", import.meta.url), "utf8");
const syncWorkflowText = fs.readFileSync(new URL("../.github/workflows/generated-output-sync.yml", import.meta.url), "utf8");
const requestSchema = JSON.parse(fs.readFileSync(new URL("../schemas/agent-workspace/request.v1.schema.json", import.meta.url), "utf8"));

test("workspace request accepts only a registered profile and an exact source SHA", () => {
  const sha = "a".repeat(40);
  const value = request.validateRequest({
    schemaVersion: 1,
    taskId: "full-verification",
    executionProfile: "github-hosted-ephemeral",
    writeSet: ["src"],
    files: [{ operation: "write", path: "src/core/example.ts", content: "export const value = 1;\n" }]
  }, tasks, {
    SOURCE_SHA: sha,
    COMMIT_SHA: sha,
    GITHUB_EVENT_NAME: "workflow_dispatch",
    GITHUB_RUN_ID: "123456"
  });
  assert.equal(value.sourceSha, sha);
  assert.equal(value.commitSha, sha);
  assert.equal(value.files[0].path, "src/core/example.ts");
  assert.equal(request.validateFilePath("app.js"), "app.js");
  assert.deepEqual(value.writeSet, ["src"]);
});

test("workspace request rejects traversal, governance, generated, and workflow paths", () => {
  for (const file of [
    "../outside.js",
    "src/../../outside.js",
    "AGENTS.md",
    "CORE_RULES.md",
    ".github/workflows/tests.yml",
    "src/topics/index.js",
    "src/mcq/index.js",
    "src/core/physical-domain.js"
  ]) {
    assert.throws(() => request.validateFilePath(file), undefined, file);
  }
});

test("workspace write operations must fit both the request and task write sets", () => {
  assert.equal(request.validateWriteSet(["src/core/feature.ts"], ["src"]), true);
  assert.throws(() => request.validateWriteSet(["scripts/unsafe.cjs"], ["src"]));
  assert.throws(() => request.validateWriteSet(["src/core/feature.ts"], []));
  assert.equal(executor.loadTask("full-verification").requiresChromium, true);
  assert.equal(executor.loadTask("full-verification").commands.every(command => command.argv[0] === "npm" && command.argv[1] === "run"), true);
  assert.throws(() => executor.loadTask("unregistered-task"));
});

test("issue dispatch parsing is explicit and edits with unchanged payload do not rerun", () => {
  const body = [
    "<!-- authored-by:assistant -->",
    request.MARKER,
    "",
    "```json",
    JSON.stringify({ schemaVersion: 1, taskId: "repository-checks", executionProfile: "github-hosted-ephemeral", files: [] }),
    "```"
  ].join("\n");
  assert.equal(JSON.parse(request.extractIssueRequestText(body)).taskId, "repository-checks");
  assert.equal(request.shouldExecuteIssueEdit(body, body), false);
  assert.equal(request.shouldExecuteIssueEdit(body, body.replace("repository-checks", "browser-e2e")), true);
  assert.throws(() => request.assertAuthorizedActor("someone-else", "Afthen"));
  assert.equal(request.assertAuthorizedActor("Afthen", "afthen"), undefined);
});

test("bounded file application refuses symlink traversal and supports create/delete", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "bsme-agent-workspace-"));
  const outside = fs.mkdtempSync(path.join(os.tmpdir(), "bsme-agent-outside-"));
  try {
    const written = prepare.applyFiles({
      files: [{ operation: "write", path: "src/core/feature.ts", content: "export const answer = 42;\n" }]
    }, root);
    assert.deepEqual(written, ["src/core/feature.ts"]);
    assert.equal(fs.readFileSync(path.join(root, "src/core/feature.ts"), "utf8"), "export const answer = 42;\n");
    assert.deepEqual(prepare.applyFiles({
      files: [{ operation: "delete", path: "src/core/feature.ts" }]
    }, root), ["src/core/feature.ts"]);
    if (process.platform !== "win32") {
      fs.symlinkSync(outside, path.join(root, "src", "linked"), "dir");
      assert.throws(() => prepare.applyFiles({
        files: [{ operation: "write", path: "src/linked/escape.ts", content: "no" }]
      }, root), /symlink/);
    }
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
    fs.rmSync(outside, { recursive: true, force: true });
  }
});

test("artifact manifest detects changed and missing evidence", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "bsme-agent-artifact-"));
  try {
    fs.writeFileSync(path.join(root, "result.json"), JSON.stringify({ status: "success" }));
    const manifest = manifests.writeManifest(root);
    assert.equal(manifests.validateManifest(manifest).schemaVersion, 1);
    assert.equal(manifests.verifyManifest(root).fileCount, 1);
    fs.writeFileSync(path.join(root, "result.json"), "tampered");
    assert.throws(() => manifests.verifyManifest(root), /SHA-256|size|inventory/i);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("workspace executor contains no GitHub write or commit operation", () => {
  const source = fs.readFileSync(new URL("../scripts/agent-workspace/execute.cjs", import.meta.url), "utf8");
  assert.doesNotMatch(source, /git\s+(?:push|commit|merge)\b|gh\s+(?:pr|issue)\s+(?:create|edit|merge)/i);
  assert.equal(typeof verifier.verifyArtifact, "function");
  assert.equal(typeof checkpoint.createCheckpoint, "function");
  assert.equal(typeof checkpointVerifier.verifyCheckpoint, "function");
  assert.equal(typeof finalizer.finalize, "function");
  assert.equal(typeof runtime.runCommand, "function");
});

test("Level 1 workflow is owner-only, read-only, exact-SHA, and action-pinned", () => {
  assert.match(workflowText, /github\.actor == github\.repository_owner/);
  assert.match(workflowText, /contents:\s*read/);
  assert.match(workflowText, /issues:\s*read/);
  assert.doesNotMatch(workflowText, /contents:\s*write|issues:\s*write|pull-requests:\s*write|actions:\s*write|id-token:\s*write/);
  assert.doesNotMatch(workflowText, /GITHUB_TOKEN:/);
  assert.match(workflowText, /persist-credentials:\s*false/);
  assert.match(workflowText, /actions\/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1/);
  assert.match(workflowText, /actions\/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce/);
  assert.match(workflowText, /actions\/upload-artifact@bbbca2ddaa5d8feaa63e36b76fdaad77386f024f/);
  const actionRefs = [...workflowText.matchAll(/^\s*uses:\s*([^\s]+)/gm)].map(match => match[1]);
  assert.equal(actionRefs.every(reference => /@[a-f0-9]{40}$/.test(reference)), true);
  assert.match(workflowText, /ref:\s*\$\{\{\s*steps\.request\.outputs\.commit_sha\s*\}\}/);
  assert.doesNotMatch(workflowText, /git\s+(?:push|commit|merge)\b/);
});

test("request schema and trusted task registry expose the same fixed profiles", () => {
  assert.deepEqual(requestSchema.properties.taskId.enum.sort(), Object.keys(tasks.tasks).sort());
  assert.equal(requestSchema.properties.writeSet.type, "array");
  assert.equal(requestSchema.allOf[0].then.required.includes("writeSet"), true);
});

test("all repository workflow actions are pinned to immutable commit SHAs", () => {
  const workflowDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "../.github/workflows");
  const workflowFiles = fs.readdirSync(workflowDir).filter(file => /\\.ya?ml$/i.test(file));
  const unpinned = [];
  for (const file of workflowFiles) {
    const lines = fs.readFileSync(path.join(workflowDir, file), "utf8").split("\\n");
    lines.forEach((line, index) => {
      const match = line.match(/^\\s*uses:\\s*([^\\s]+)/);
      if (match && !/@[a-f0-9]{40}$/.test(match[1])) unpinned.push(`${file}:${index + 1}: ${match[1]}`);
    });
  }
  assert.deepEqual(unpinned, []);
});

test("generated-output sync is owner-only and keeps its write token out of generator steps", () => {
  assert.match(syncWorkflowText, /github.actor == github.repository_owner/);
  assert.match(syncWorkflowText, /github.event.issue.user.login == github.repository_owner/);
  assert.match(syncWorkflowText, /contents:\\s*write/);
  assert.doesNotMatch(syncWorkflowText, /pull-requests:\\s*write|actions:\\s*write/);
  assert.match(syncWorkflowText, /persist-credentials:\\s*false/);
  assert.match(syncWorkflowText, /GH_TOKEN:\\s*\\$\\{\\{\\s*github.token\\s*\\}\\}/);
  assert.ok(syncWorkflowText.indexOf("GH_TOKEN:") > syncWorkflowText.indexOf("npm run build:types"));
  assert.match(syncWorkflowText, /npm run gen:registry/);
  assert.match(syncWorkflowText, /npm run build:types/);
});
