import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import request from "../scripts/agent-workspace/request.cjs";
import prepare from "../scripts/agent-workspace/prepare.cjs";
import executor from "../scripts/agent-workspace/execute.cjs";
import manifests from "../scripts/agent-workspace/artifact-manifest.cjs";
import verifier from "../scripts/agent-workspace/verify-artifact.cjs";
import checkpoint from "../scripts/agent-workspace/create-checkpoint.cjs";
import checkpointVerifier from "../scripts/agent-workspace/verify-checkpoint.cjs";
import finalizer from "../scripts/agent-workspace/finalize.cjs";
import progress from "../scripts/agent-workspace/progress.cjs";
import summary from "../scripts/agent-workspace/summary.cjs";
import runtime from "../scripts/agent-workspace/execute-runtime.cjs";
import { buildProfileCommands } from "../.github/scripts/generated-output-profile-commands.mjs";
const tasks = JSON.parse(fs.readFileSync(new URL("../scripts/agent-workspace/tasks.json", import.meta.url), "utf8"));
const workflowText = fs.readFileSync(new URL("../.github/workflows/agent-workspace.yml", import.meta.url), "utf8");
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
  assert.deepEqual(value.durationHistoryMs, []);
});

test("issue dispatch can target an exact feature-branch SHA without changing the trusted controller SHA", () => {
  const controllerSha = "a".repeat(40);
  const featureSha = "b".repeat(40);
  const value = request.validateRequest({
    schemaVersion: 1,
    taskId: "repository-checks",
    executionProfile: "github-hosted-ephemeral",
    commitSha: featureSha,
    files: []
  }, tasks, {
    SOURCE_SHA: controllerSha,
    COMMIT_SHA: controllerSha,
    GITHUB_EVENT_NAME: "issues",
    GITHUB_RUN_ID: "123456"
  });
  assert.equal(value.sourceSha, controllerSha);
  assert.equal(value.commitSha, featureSha);
});

test("uploaded normalized request bytes reproduce the checkpoint request digest", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "bsme-workspace-checkpoint-"));
  const input = path.join(root, "input");
  const output = path.join(root, "output");
  fs.mkdirSync(input);
  fs.mkdirSync(output);
  try {
    const controllerSha = "a".repeat(40);
    const featureSha = "b".repeat(40);
    const body = [
      "<!-- authored-by:assistant -->",
      request.MARKER,
      "",
      "```json",
      JSON.stringify({
        schemaVersion: 1,
        taskId: "repository-checks",
        executionProfile: "github-hosted-ephemeral",
        commitSha: featureSha,
        files: []
      }),
      "```"
    ].join("\n");
    request.main({
      AGENT_WORKSPACE_INPUT: input,
      AGENT_WORKSPACE_OUTPUT: output,
      GITHUB_EVENT_NAME: "issues",
      GITHUB_RUN_ID: "123456",
      SOURCE_SHA: controllerSha,
      COMMIT_SHA: controllerSha,
      CONTROLLER_SHA: controllerSha,
      ISSUE_USER: "Afthen",
      REPOSITORY_OWNER: "Afthen",
      ISSUE_TITLE: "[AGENT WORKSPACE] checkpoint contract test",
      ISSUE_BODY: body
    });
    const inputPath = path.join(input, "request.json");
    const outputPath = path.join(output, "request.json");
    const requestBytes = fs.readFileSync(inputPath);
    assert.deepEqual(fs.readFileSync(outputPath), requestBytes);
    const normalized = JSON.parse(requestBytes.toString("utf8"));
    assert.equal(normalized.sourceSha, controllerSha);
    assert.equal(normalized.commitSha, featureSha);

    fs.writeFileSync(path.join(output, "workspace.patch"), "");
    const now = new Date().toISOString();
    fs.writeFileSync(path.join(output, "result.json"), JSON.stringify({
      schemaVersion: 1,
      status: "success",
      requestId: normalized.requestId,
      taskId: normalized.taskId,
      executionProfile: normalized.executionProfile,
      execution: normalized.execution,
      requestedCommitSha: normalized.commitSha,
      checkedOutCommitSha: normalized.commitSha,
      controllerCommitSha: controllerSha,
      runner: { os: "Linux", nodeVersion: "v22.16.0" },
      startedAt: now,
      finishedAt: now,
      durationMs: 0,
      commands: [],
      changedPaths: [],
      patchFile: "workspace.patch",
      artifacts: ["workspace.patch"],
      errors: [],
      limitations: []
    }, null, 2) + "\n");
    checkpoint.createCheckpoint(inputPath, output);
    const savedCheckpoint = JSON.parse(fs.readFileSync(path.join(output, "checkpoint.json"), "utf8"));
    assert.equal(
      savedCheckpoint.requestSha256,
      crypto.createHash("sha256").update(fs.readFileSync(outputPath)).digest("hex")
    );
    manifests.writeManifest(output);
    assert.equal(checkpointVerifier.verifyCheckpoint(inputPath, output).valid, true);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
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


test("workspace file budget counts actual changed paths, not the full output allowlist", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "bsme-workspace-output-budget-"));
  const output = path.join(root, "output");
  fs.mkdirSync(output);
  try {
    execFileSync("git", ["init"], { cwd: root, stdio: "ignore" });
    execFileSync("git", ["config", "user.name", "Workspace Test"], { cwd: root });
    execFileSync("git", ["config", "user.email", "workspace@example.invalid"], { cwd: root });
    fs.mkdirSync(path.join(root, "src/generated"), { recursive: true });
    const outputPaths = Array.from({ length: 83 }, (_, index) => "src/generated/output-" + index + ".js");
    for (const outputPath of outputPaths) fs.writeFileSync(path.join(root, outputPath), "export const value = 0;\\n");
    execFileSync("git", ["add", "-A"], { cwd: root });
    execFileSync("git", ["commit", "-m", "base"], { cwd: root, stdio: "ignore" });
    fs.writeFileSync(path.join(root, outputPaths[0]), "export const value = 1;\\n");
    const result = executor.collectPatch(root, output, [], outputPaths, 1);
    assert.deepEqual(result.changedPaths, [outputPaths[0]]);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
  assert.throws(() => executor.validatePatchBudget([
    "src/ui/curriculum_explorer_view.js",
    "tests/agent-workspace-roundtrip.fixture.json"
  ], 1), /exceeds the declared file budget/);
});

test("workspace patch collector ignores absent untracked allowlist paths but preserves tracked deletions", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "bsme-workspace-missing-output-"));
  const output = path.join(root, "output");
  fs.mkdirSync(output);
  const changedPath = "src/generated/changed.js";
  const deletedPath = "src/generated/deleted.js";
  const absentPath = "src/generated/absent.js";
  try {
    execFileSync("git", ["init"], { cwd: root, stdio: "ignore" });
    execFileSync("git", ["config", "user.name", "Workspace Test"], { cwd: root });
    execFileSync("git", ["config", "user.email", "workspace@example.invalid"], { cwd: root });
    fs.mkdirSync(path.join(root, "src/generated"), { recursive: true });
    fs.writeFileSync(path.join(root, changedPath), "export const value = 0;\n");
    fs.writeFileSync(path.join(root, deletedPath), "export const removed = true;\n");
    execFileSync("git", ["add", "-A"], { cwd: root });
    execFileSync("git", ["commit", "-m", "base"], { cwd: root, stdio: "ignore" });

    fs.writeFileSync(path.join(root, changedPath), "export const value = 1;\n");
    fs.rmSync(path.join(root, deletedPath));
    const result = executor.collectPatch(root, output, [], [changedPath, deletedPath, absentPath], 2);

    assert.deepEqual(result.changedPaths, [deletedPath, changedPath].sort());
    const patch = fs.readFileSync(path.join(output, "workspace.patch"), "utf8");
    assert.match(patch, /changed\.js/);
    assert.match(patch, /deleted\.js/);
    assert.doesNotMatch(patch, /absent\.js/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("workspace write-set collection includes exact generated files but ignores directory scopes", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "bsme-workspace-write-set-"));
  try {
    fs.mkdirSync(path.join(root, "src/ui"), { recursive: true });
    fs.mkdirSync(path.join(root, "tests"), { recursive: true });
    fs.writeFileSync(path.join(root, "src/ui/curriculum_explorer_view.js"), "export const ready = true;\\n");
    assert.deepEqual(
      executor.existingWriteSetFiles(root, ["src", "tests", "src/ui/curriculum_explorer_view.js"]),
      ["src/ui/curriculum_explorer_view.js"]
    );
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("workspace patch collector returns generated outputs named only in the request write set", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "bsme-workspace-patch-"));
  const output = path.join(root, "output");
  fs.mkdirSync(output);
  try {
    execFileSync("git", ["init"], { cwd: root, stdio: "ignore" });
    execFileSync("git", ["config", "user.name", "Workspace Test"], { cwd: root });
    execFileSync("git", ["config", "user.email", "workspace@example.invalid"], { cwd: root });
    fs.mkdirSync(path.join(root, "src/ui"), { recursive: true });
    fs.mkdirSync(path.join(root, "tests"), { recursive: true });
    fs.writeFileSync(path.join(root, "README.md"), "base\\n");
    execFileSync("git", ["add", "-A"], { cwd: root });
    execFileSync("git", ["commit", "-m", "base"], { cwd: root, stdio: "ignore" });
    fs.writeFileSync(path.join(root, "src/ui/curriculum_explorer_view.js"), "export const ready = true;\\n");
    fs.writeFileSync(path.join(root, "tests/agent-workspace-roundtrip.fixture.json"), JSON.stringify({ synthetic: true }, null, 2) + "\\n");
    const result = executor.collectPatch(root, output, [
      "src/ui/curriculum_explorer_view.js",
      "tests/agent-workspace-roundtrip.fixture.json"
    ], []);
    assert.deepEqual(result.changedPaths, [
      "src/ui/curriculum_explorer_view.js",
      "tests/agent-workspace-roundtrip.fixture.json"
    ]);
    assert.match(fs.readFileSync(path.join(output, "workspace.patch"), "utf8"), /curriculum_explorer_view.js/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("trusted generated-output profiles install pinned Chromium before browser commands only when required", () => {
  const full = executor.loadTask("full-verification");
  const fullCommands = buildProfileCommands(full);
  assert.deepEqual(fullCommands[0], {
    id: "install-chromium",
    argv: ["node", "node_modules/playwright-core/cli.js", "install", "--with-deps", "chromium"],
    timeoutSeconds: 300
  });
  assert.ok(fullCommands.findIndex(command => command.id === "browser-e2e") > 0);

  const browser = executor.loadTask("browser-e2e");
  assert.equal(buildProfileCommands(browser)[0].id, "install-chromium");

  const repository = executor.loadTask("repository-checks");
  assert.deepEqual(buildProfileCommands(repository), repository.commands);
});

test("workspace ETA is evidence-labelled and never substitutes the budget deadline",()=>{const c=[{timeoutSeconds:100},{timeoutSeconds:300}],base={taskId:"repository-checks",currentStage:"strict-types",stageIndex:1,totalStages:2,completedStages:0,startedAt:"2026-12-25T00:00:00.000Z",elapsedMs:12000,timeBudgetSeconds:1800,commands:c,completedCommands:0,now:new Date("2026-12-25T00:00:12.000Z")};const none=progress.createProgress({...base,durationHistoryMs:[]});assert.equal(none.eta.estimatedFinishAt,null);assert.equal(none.eta.confidence,"none");const median=progress.createProgress({...base,durationHistoryMs:[100000,120000,140000]});assert.equal(median.eta.estimatedTotalMs,120000);assert.equal(median.eta.confidence,"medium");assert.equal(median.budgetDeadlineAt,"2026-12-25T00:30:00.000Z");const done=progress.createProgress({...base,status:"completed",durationHistoryMs:[100000,120000,140000]});assert.equal(done.eta.estimatedRemainingMs,0);assert.equal(done.eta.estimatedFinishAt,done.lastProgressAt);});
test("workspace progress and summary report stage, elapsed time, ETA, and independent artifact states",()=>{const root=fs.mkdtempSync(path.join(os.tmpdir(),"bsme-progress-"));try{const p=progress.createProgress({taskId:"repository-checks",status:"running",currentStage:"strict-types",stageIndex:1,totalStages:2,completedStages:0,startedAt:"2026-12-25T00:00:00.000Z",elapsedMs:15000,timeBudgetSeconds:1800});progress.writeProgress(root,p);fs.writeFileSync(path.join(root,"result.json"),JSON.stringify({taskId:"repository-checks",status:"success",durationMs:15000,progress:p}));const out=summary.publishSummary({outputDir:root,outcomes:{artifactUpload:"success",checkpointVerification:"success"}});assert.match(out,/strict-types/);assert.match(out,/Artifact upload \| success/);assert.match(out,/Checkpoint verification \| success/);assert.match(out,/hard limit, not ETA/);}finally{fs.rmSync(root,{recursive:true,force:true});}});
test("workspace workflow publishes a user-visible execution summary",()=>{assert.match(workflowText,/Publish execution summary/);assert.match(workflowText,/STEP_ARTIFACT_UPLOAD/);assert.match(workflowText,/STEP_VERIFY_CHECKPOINT/);});
