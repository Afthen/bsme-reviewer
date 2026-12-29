import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import request from "../scripts/agent-workspace/request.cjs";
import prepare from "../scripts/agent-workspace/prepare.cjs";
import executor from "../scripts/agent-workspace/execute.cjs";
import manifests from "../scripts/agent-workspace/artifact-manifest.cjs";
import checkpoint from "../scripts/agent-workspace/create-checkpoint.cjs";
import checkpointVerifier from "../scripts/agent-workspace/verify-checkpoint.cjs";
import finalizer from "../scripts/agent-workspace/finalize.cjs";
import progress from "../scripts/agent-workspace/progress.cjs";
import summary from "../scripts/agent-workspace/summary.cjs";
import { buildProfileCommands } from "../.github/scripts/generated-output-profile-commands.mjs";
const tasks = JSON.parse(fs.readFileSync(new URL("../scripts/agent-workspace/tasks.json", import.meta.url), "utf8"));
const packageScripts = JSON.parse(fs.readFileSync(new URL("../package.json", import.meta.url), "utf8")).scripts;
const requestSchema = JSON.parse(fs.readFileSync(new URL("../schemas/agent-workspace/request.v1.schema.json", import.meta.url), "utf8"));
const workflowText = fs.readFileSync(new URL("../.github/workflows/agent-workspace.yml", import.meta.url), "utf8");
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
    assert.equal(request.validateFilePath("app.ts"), "app.ts");
    assert.equal(request.validateFilePath("tsconfig.study.json"), "tsconfig.study.json");
    assert.throws(() => request.validateFilePath("app.js"), /generated output/);
    assert.deepEqual(value.writeSet, ["src"]);
    assert.deepEqual(value.durationHistoryMs, []);
});
test("canonical comment dispatch can target an exact feature-branch SHA without changing the trusted controller SHA", () => {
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
        GITHUB_EVENT_NAME: "issue_comment",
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
            request.CANONICAL_STATUS_MARKER,
            "",
            "Existing status and failure ledger.",
            "",
            request.MARKER,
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
            GITHUB_EVENT_NAME: "issue_comment",
            GITHUB_RUN_ID: "123456",
            SOURCE_SHA: controllerSha,
            COMMIT_SHA: controllerSha,
            CONTROLLER_SHA: controllerSha,
            ISSUE_USER: "Afthen",
            REPOSITORY_OWNER: "Afthen",
            ISSUE_IS_PULL_REQUEST: "false",
            COMMENT_USER: "Afthen",
            COMMENT_BODY: body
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
        assert.equal(savedCheckpoint.requestSha256, crypto.createHash("sha256").update(fs.readFileSync(outputPath)).digest("hex"));
        manifests.writeManifest(output);
        assert.equal(checkpointVerifier.verifyCheckpoint(inputPath, output).valid, true);
    }
    finally {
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
        "src/core/physics/physical-domain.js",
        "app.js",
        "src/ui/problem/problem_view.js"
    ]) {
        assert.throws(() => request.validateFilePath(file), undefined, file);
    }
});
test("workspace write operations must fit both the request and task write sets", () => {
    assert.equal(request.validateWriteSet(["src/core/feature.ts"], ["src"]), true);
    assert.equal(request.validateWriteSet(["app.ts", "app.js", "src/ui/problem/problem_view.ts"], ["app.ts", "app.js", "src"]), true);
    assert.throws(() => request.validateWriteSet(["scripts/unsafe.cjs"], ["src"]));
    assert.throws(() => request.validateWriteSet(["src/core/feature.ts"], []));
    assert.equal(executor.loadTask("full-verification").requiresChromium, true);
    assert.equal(executor.loadTask("full-verification").commands.every(command => command.argv[0] === "npm" && command.argv[1] === "run"), true);
    assert.throws(() => executor.loadTask("unregistered-task"));
});
test("canonical-status comment parser remains strict and deduplicates unchanged payloads", () => {
    const body = [request.CANONICAL_STATUS_MARKER, "", "Current status remains here.", "", request.MARKER, "```json",
        JSON.stringify({ schemaVersion: 1, taskId: "repository-checks", executionProfile: "github-hosted-ephemeral", files: [] }), "```"
    ].join("\n");
    assert.equal(JSON.parse(request.extractCommentRequestText(body)).taskId, "repository-checks");
    assert.equal(request.shouldExecuteCommentEdit(body, body), false);
    assert.equal(request.shouldExecuteCommentEdit(body, body.replace("repository-checks", "browser-e2e")), true);
    assert.equal(request.shouldExecuteCommentEdit("prior status without a request", body), true);
    assert.throws(() => request.extractCommentRequestText(body.replace(request.CANONICAL_STATUS_MARKER, "<!-- authored-by:assistant -->")));
    assert.throws(() => request.extractCommentRequestText(body + "\n" + request.MARKER));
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
    }
    finally {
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
    }
    finally {
        fs.rmSync(root, { recursive: true, force: true });
    }
});
test("request schema and trusted task registry expose the same fixed profiles", () => {
    assert.deepEqual(requestSchema.properties.taskId.enum.sort(), Object.keys(tasks.tasks).sort());
    assert.equal(requestSchema.properties.writeSet.type, "array");
    assert.equal(requestSchema.allOf[0].then.required.includes("writeSet"), true);
    assert.ok(tasks.tasks["typescript-focused"].outputPaths.includes("src/ui/study/study_activity_definitions.js"), "every new shared TypeScript UI module must have its generated JavaScript in the trusted build output allowlist");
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
        for (const outputPath of outputPaths)
            fs.writeFileSync(path.join(root, outputPath), "export const value = 0;\\n");
        execFileSync("git", ["add", "-A"], { cwd: root });
        execFileSync("git", ["commit", "-m", "base"], { cwd: root, stdio: "ignore" });
        fs.writeFileSync(path.join(root, outputPaths[0]), "export const value = 1;\\n");
        const result = executor.collectPatch(root, output, [], outputPaths, 1);
        assert.deepEqual(result.changedPaths, [outputPaths[0]]);
    }
    finally {
        fs.rmSync(root, { recursive: true, force: true });
    }
    assert.throws(() => executor.validatePatchBudget([
        "src/ui/curriculum/curriculum_explorer_view.js",
        "test/agent-workspace-roundtrip.fixture.json"
    ], 1), /exceeds the declared file budget/);
});
test("workspace write-set collection includes exact generated files but ignores directory scopes", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "bsme-workspace-write-set-"));
    try {
        fs.mkdirSync(path.join(root, "src/ui/curriculum"), { recursive: true });
        fs.mkdirSync(path.join(root, "test"), { recursive: true });
        fs.writeFileSync(path.join(root, "src/ui/curriculum/curriculum_explorer_view.js"), "export const ready = true;\\n");
        assert.deepEqual(executor.existingWriteSetFiles(root, ["src", "test", "src/ui/curriculum/curriculum_explorer_view.js"]), ["src/ui/curriculum/curriculum_explorer_view.js"]);
    }
    finally {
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
        fs.mkdirSync(path.join(root, "src/ui/curriculum"), { recursive: true });
        fs.mkdirSync(path.join(root, "test"), { recursive: true });
        fs.writeFileSync(path.join(root, "README.md"), "base\\n");
        execFileSync("git", ["add", "-A"], { cwd: root });
        execFileSync("git", ["commit", "-m", "base"], { cwd: root, stdio: "ignore" });
        fs.writeFileSync(path.join(root, "src/ui/curriculum/curriculum_explorer_view.js"), "export const ready = true;\\n");
        fs.writeFileSync(path.join(root, "test/agent-workspace-roundtrip.fixture.json"), JSON.stringify({ synthetic: true }, null, 2) + "\\n");
        const result = executor.collectPatch(root, output, [
            "src/ui/curriculum/curriculum_explorer_view.js",
            "test/agent-workspace-roundtrip.fixture.json"
        ], []);
        assert.deepEqual(result.changedPaths, [
            "src/ui/curriculum/curriculum_explorer_view.js",
            "test/agent-workspace-roundtrip.fixture.json"
        ]);
        assert.match(fs.readFileSync(path.join(output, "workspace.patch"), "utf8"), /curriculum_explorer_view.js/);
    }
    finally {
        fs.rmSync(root, { recursive: true, force: true });
    }
});
test("workspace patch collector ignores absent untracked output paths but preserves tracked deletions", () => {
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
        const result = executor.collectPatch(root, output, [], [changedPath, deletedPath, absentPath]);
        assert.deepEqual(result.changedPaths, [deletedPath, changedPath].sort());
        const patch = fs.readFileSync(path.join(output, "workspace.patch"), "utf8");
        assert.match(patch, /changed\.js/);
        assert.match(patch, /deleted\.js/);
        assert.doesNotMatch(patch, /absent\.js/);
    }
    finally {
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
test("agent workspace finalizer records Chromium verification failures", () => {
    const outputDir = fs.mkdtempSync(path.join(os.tmpdir(), "agent-workspace-finalize-"));
    try {
        fs.writeFileSync(path.join(outputDir, "result.json"), JSON.stringify({
            schemaVersion: 1,
            status: "success",
            errors: [],
            startedAt: new Date().toISOString(),
            finishedAt: new Date().toISOString(),
            durationMs: 1
        }));
        const result = finalizer.finalize(outputDir, { browserVerification: "failure" });
        assert.equal(result.status, "failure");
        assert.ok(result.errors.includes("workflow step failed: browserVerification"));
    }
    finally {
        fs.rmSync(outputDir, { recursive: true, force: true });
    }
});
test("every registered task command satisfies the trusted executor contract and resolves to a package script", () => {
    for (const taskId of Object.keys(tasks.tasks).sort()) {
        assert.doesNotThrow(() => executor.loadTask(taskId), `registered task profile ${taskId} must use an allowed npm script command and bounded timeout`);
        for (const command of tasks.tasks[taskId].commands) {
            assert.equal(command.argv.length, 3);
            assert.equal(command.argv[0], "npm");
            assert.equal(command.argv[1], "run");
            assert.equal(typeof packageScripts[command.argv[2]], "string", `registered task profile ${taskId} references missing package script ${command.argv[2]}`);
        }
    }
    execFileSync("npm", ["run", "verify:registry"], {
        cwd: path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."),
        encoding: "utf8"
    });
});
test("workspace verification profiles use the REST audit while the 16-shard matrix remains a separate gate", () => {
    for (const taskId of ["repository-checks", "full-verification"]) {
        const commandNames = tasks.tasks[taskId].commands.map((command) => command.argv[2]);
        assert.ok(commandNames.includes("audit:rest"), `${taskId} must use the REST audit`);
        assert.equal(commandNames.includes("audit"), false, `${taskId} must not run the matrix unsharded`);
    }
    assert.equal(packageScripts["audit:rest"], "node scripts/ci/verify_read_only_audit.js --rest-only");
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
test("issue-body dispatch extracts exactly one JSON request and deduplicates unchanged edits", () => {
    const payload = { schemaVersion: 1, taskId: "repository-checks", executionProfile: "github-hosted-ephemeral", files: [] };
    const body = ["<!-- authored-by:assistant | task-body -->", "", "Owning task scope remains here.", "", request.MARKER, "```json", JSON.stringify(payload), "```"].join("\n");
    assert.deepEqual(JSON.parse(request.extractIssueRequestText(body)), payload);
    assert.equal(request.dispatchPayload(body), JSON.stringify(payload));
    assert.equal(request.shouldExecuteIssueEdit(body, body), false);
    assert.equal(request.shouldExecuteIssueEdit(body, body.replace("repository-checks", "browser-e2e")), true);
    assert.equal(request.shouldExecuteIssueEdit("prior issue body without a request", body), true);
    assert.throws(() => request.extractIssueRequestText(body + "\n" + request.MARKER));
    assert.throws(() => request.extractIssueRequestText(body.replace("```json", "```text")));
    assert.throws(() => request.extractIssueRequestText(body.replace(request.MARKER, "<!-- missing marker -->")));
});
test("issue-body workspace dispatch accepts an owner-authored task issue and binds controller and checkout SHAs", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "bsme-workspace-issue-dispatch-"));
    const input = path.join(root, "input");
    const output = path.join(root, "output");
    const controllerSha = "a".repeat(40);
    const featureSha = "b".repeat(40);
    const payload = { schemaVersion: 1, taskId: "repository-checks", executionProfile: "github-hosted-ephemeral", commitSha: featureSha, files: [] };
    const body = ["<!-- authored-by:assistant | task-body -->", "", request.MARKER, "```json", JSON.stringify(payload), "```"].join("\n");
    try {
        request.main({
            AGENT_WORKSPACE_INPUT: input, AGENT_WORKSPACE_OUTPUT: output,
            GITHUB_EVENT_NAME: "issues", GITHUB_RUN_ID: "123456",
            SOURCE_SHA: controllerSha, COMMIT_SHA: controllerSha, CONTROLLER_SHA: controllerSha,
            DISPATCH_ACTOR: "Afthen", ISSUE_USER: "Afthen", ISSUE_TITLE: "[AGENT WORKSPACE] Agentic engineering task",
            ISSUE_BODY: body, ISSUE_NUMBER: "948", REPOSITORY_OWNER: "Afthen"
        });
        const normalized = JSON.parse(fs.readFileSync(path.join(input, "request.json"), "utf8"));
        const result = JSON.parse(fs.readFileSync(path.join(output, "result.json"), "utf8"));
        assert.equal(normalized.sourceSha, controllerSha);
        assert.equal(normalized.commitSha, featureSha);
        assert.equal(normalized.taskId, "repository-checks");
        assert.equal(result.status, "not_started");
    }
    finally {
        fs.rmSync(root, { recursive: true, force: true });
    }
});
test("issue-body workspace dispatch rejects non-owner actors, non-owner issues, and unregistered issue titles", () => {
    const controllerSha = "a".repeat(40);
    const payload = { schemaVersion: 1, taskId: "repository-checks", executionProfile: "github-hosted-ephemeral", files: [] };
    const body = ["<!-- authored-by:assistant | task-body -->", "", request.MARKER, "```json", JSON.stringify(payload), "```"].join("\n");
    for (const overrides of [{ DISPATCH_ACTOR: "other" }, { ISSUE_USER: "other" }, { ISSUE_TITLE: "Ordinary task issue" }]) {
        const root = fs.mkdtempSync(path.join(os.tmpdir(), "bsme-workspace-issue-reject-"));
        try {
            request.main({
                AGENT_WORKSPACE_INPUT: path.join(root, "input"), AGENT_WORKSPACE_OUTPUT: path.join(root, "output"),
                GITHUB_EVENT_NAME: "issues", GITHUB_RUN_ID: "123456", SOURCE_SHA: controllerSha, COMMIT_SHA: controllerSha,
                CONTROLLER_SHA: controllerSha, DISPATCH_ACTOR: "Afthen", ISSUE_USER: "Afthen",
                ISSUE_TITLE: "[AGENT WORKSPACE] Agentic engineering task", ISSUE_BODY: body, ISSUE_NUMBER: "948",
                REPOSITORY_OWNER: "Afthen", ...overrides
            });
            const result = JSON.parse(fs.readFileSync(path.join(root, "output", "result.json"), "utf8"));
            assert.equal(result.status, "rejected");
            assert.match(result.errors[0], /owner|title/);
        }
        finally {
            fs.rmSync(root, { recursive: true, force: true });
        }
    }
});
test("issue-body workflow exports and wires its payload-change guard", () => {
    assert.equal(typeof request.shouldExecuteIssueEdit, "function");
    assert.equal(typeof request.dispatchPayload, "function");
    assert.match(workflowText, /ISSUE_BODY:\s*\$\{\{ github\.event\.issue\.body \}\}/);
    assert.match(workflowText, /ISSUE_TITLE:\s*\$\{\{ github\.event\.issue\.title \}\}/);
    assert.match(workflowText, /shouldExecuteIssueEdit/);
});
test("workspace ETA is evidence-labelled and never substitutes the budget deadline", () => { const c = [{ timeoutSeconds: 100 }, { timeoutSeconds: 300 }], base = { taskId: "repository-checks", currentStage: "strict-types", stageIndex: 1, totalStages: 2, completedStages: 0, startedAt: "2026-12-25T00:00:00.000Z", elapsedMs: 12000, timeBudgetSeconds: 1800, commands: c, completedCommands: 0, now: new Date("2026-12-25T00:00:12.000Z") }; const none = progress.createProgress({ ...base, durationHistoryMs: [] }); assert.equal(none.eta.estimatedFinishAt, null); assert.equal(none.eta.confidence, "none"); const median = progress.createProgress({ ...base, durationHistoryMs: [100000, 120000, 140000] }); assert.equal(median.eta.estimatedTotalMs, 120000); assert.equal(median.eta.confidence, "medium"); assert.equal(median.budgetDeadlineAt, "2026-12-25T00:30:00.000Z"); const done = progress.createProgress({ ...base, status: "completed", durationHistoryMs: [100000, 120000, 140000] }); assert.equal(done.eta.estimatedRemainingMs, 0); assert.equal(done.eta.estimatedFinishAt, done.lastProgressAt); });
test("workspace progress and summary report stage, elapsed time, ETA, and independent artifact states", () => { const root = fs.mkdtempSync(path.join(os.tmpdir(), "bsme-progress-")); try {
    const p = progress.createProgress({ taskId: "repository-checks", status: "running", currentStage: "strict-types", stageIndex: 1, totalStages: 2, completedStages: 0, startedAt: "2026-12-25T00:00:00.000Z", elapsedMs: 15000, timeBudgetSeconds: 1800 });
    progress.writeProgress(root, p);
    fs.writeFileSync(path.join(root, "result.json"), JSON.stringify({ taskId: "repository-checks", status: "success", durationMs: 15000, progress: p }));
    const out = summary.publishSummary({ outputDir: root, outcomes: { artifactUpload: "success", checkpointVerification: "success" } });
    assert.match(out, /strict-types/);
    assert.match(out, /Artifact upload \| success/);
    assert.match(out, /Checkpoint verification \| success/);
    assert.match(out, /hard limit, not ETA/);
}
finally {
    fs.rmSync(root, { recursive: true, force: true });
} });
test("workspace workflow publishes a user-visible execution summary", () => { assert.match(workflowText, /Publish execution summary/); assert.match(workflowText, /STEP_ARTIFACT_UPLOAD/); assert.match(workflowText, /STEP_VERIFY_CHECKPOINT/); });
