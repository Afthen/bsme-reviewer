import { selectTestsForChangedPaths } from "../scripts/ci/test_file_selection.js";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseDocument } from "yaml";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WORKFLOW_DIRECTORY = path.join(ROOT, ".github/workflows");
const WORKFLOW_FILES = fs.readdirSync(WORKFLOW_DIRECTORY)
    .filter(file => file.endsWith(".yml") || file.endsWith(".yaml"))
    .sort();
function readWorkflow(filename) {
    const source = fs.readFileSync(path.join(WORKFLOW_DIRECTORY, filename), "utf8");
    const document = parseDocument(source, { uniqueKeys: true });
    assert.equal(document.errors.length, 0, filename + " must parse as valid YAML");
    return { source, value: document.toJS() };
}
const workflows = new Map(WORKFLOW_FILES.map(filename => [filename, readWorkflow(filename)]));
const workflow = filename => {
    const result = workflows.get(filename);
    assert.ok(result, "missing workflow " + filename);
    return result.value;
};
const stepsFor = (document, jobId) => {
    const job = document.jobs?.[jobId];
    assert.ok(job, "missing job " + jobId);
    return job.steps ?? [];
};
const allSteps = document => Object.values(document.jobs ?? {}).flatMap(job => job.steps ?? []);
const allActionReferences = document => Object.values(document.jobs ?? {}).flatMap(job => [
    ...(job.uses ? [job.uses] : []),
    ...(job.steps ?? []).flatMap(step => step.uses ? [step.uses] : [])
]);
const hasKey = (value, key) => {
    if (Array.isArray(value))
        return value.some(item => hasKey(item, key));
    if (value === null || typeof value !== "object")
        return false;
    return Object.entries(value).some(([entryKey, entryValue]) => entryKey === key || hasKey(entryValue, key));
};
const isPinnedReference = reference => {
    const separator = reference.lastIndexOf("@");
    if (separator <= 0)
        return false;
    const digest = reference.slice(separator + 1);
    return digest.length === 40 && Array.from(digest).every(character => "0123456789abcdef".includes(character));
};
const taskRegistry = JSON.parse(fs.readFileSync(path.join(ROOT, "scripts/agent-workspace/tasks.json"), "utf8"));
test("all GitHub Actions workflow documents parse and expose string run scalars", () => {
    assert.ok(WORKFLOW_FILES.length > 0);
    for (const filename of WORKFLOW_FILES) {
        const document = workflow(filename);
        for (const [jobId, job] of Object.entries(document.jobs ?? {})) {
            for (const step of job.steps ?? []) {
                if (Object.hasOwn(step, "run")) {
                    assert.equal(typeof step.run, "string", filename + ":" + jobId + " run must be a YAML string scalar");
                }
            }
        }
    }
});
test("external workflow actions are SHA-pinned and local reusable workflows resolve", () => {
    for (const filename of WORKFLOW_FILES) {
        for (const reference of allActionReferences(workflow(filename))) {
            if (reference.startsWith("./")) {
                const localPath = path.resolve(ROOT, reference);
                assert.ok(fs.existsSync(localPath), filename + " references missing local action/workflow " + reference);
                if (reference.endsWith(".yml") || reference.endsWith(".yaml")) {
                    const local = parseDocument(fs.readFileSync(localPath, "utf8"), { uniqueKeys: true });
                    assert.equal(local.errors.length, 0, reference + " must parse as YAML");
                    assert.ok(local.toJS().on?.workflow_call, reference + " must expose workflow_call");
                }
            }
            else {
                assert.ok(isPinnedReference(reference), filename + " has an unpinned action " + reference);
            }
        }
    }
});
test("every Linux runner job declares a fixed image and explicit timeout", () => {
    for (const filename of WORKFLOW_FILES) {
        for (const [jobId, job] of Object.entries(workflow(filename).jobs ?? {})) {
            const runners = Array.isArray(job["runs-on"]) ? job["runs-on"] : [job["runs-on"]];
            if (runners.some(runner => typeof runner === "string" && runner.startsWith("ubuntu-"))) {
                assert.ok(!runners.includes("ubuntu-latest"), filename + ":" + jobId + " must not use a floating Ubuntu image");
                assert.ok(Number.isInteger(job["timeout-minutes"]) && job["timeout-minutes"] > 0, filename + ":" + jobId + " must have an explicit timeout");
            }
        }
    }
});
test("only generated-output promotion receives Actions write permission", () => {
    for (const filename of WORKFLOW_FILES) {
        const document = workflow(filename);
        const permissionMaps = [
            document.permissions,
            ...Object.values(document.jobs ?? {}).map(job => job.permissions)
        ].filter(value => value && typeof value === "object");
        const hasActionsWrite = permissionMaps.some(permissions => permissions.actions === "write");
        assert.equal(hasActionsWrite, ["sync-generated-outputs.yml", "main-checkpoint-controller.yml"].includes(filename), filename + " Actions permission scope");
    }
});
test("main checkpoint controller is owner-only, serialized, exact-head, and bounded", () => {
    const document = workflow("main-checkpoint-controller.yml");
    assert.deepEqual(document.on.issues.types, ["edited"]);
    assert.equal(document.on.workflow_dispatch, undefined);
    assert.equal(document.concurrency["cancel-in-progress"], false);
    assert.ok(document.concurrency.group.includes("main-checkpoint-controller"));
    assert.equal(document.permissions.contents, "read");
    assert.ok(document.jobs.validate.if.includes("github.actor == github.repository_owner"));
    assert.ok(document.jobs.validate.if.includes("github.event.issue.user.login == github.repository_owner"));
    assert.ok(document.jobs.validate.if.includes("startsWith(github.event.issue.title, '[MAIN CHECKPOINT]')"));
    assert.ok(document.jobs.validate.if.includes("main-checkpoint-integration:v1"));
    assert.equal(document.jobs.validate.permissions.contents, "read");
    assert.equal(document.jobs.publish_candidate.permissions.contents, "read");
    assert.equal(document.jobs.verify_candidate.permissions.actions, "write");
    assert.equal(document.jobs.integrate.permissions.contents, "read");
    assert.ok(!JSON.stringify(document.jobs.validate).includes("secrets.BSME_AUTOMATION_TOKEN"));
    assert.ok(!JSON.stringify(document.jobs.verify_candidate).includes("secrets.BSME_AUTOMATION_TOKEN"));
    assert.ok(JSON.stringify(document.jobs.publish_candidate).includes("secrets.BSME_AUTOMATION_TOKEN"));
    assert.ok(JSON.stringify(document.jobs.integrate).includes("secrets.BSME_AUTOMATION_TOKEN"));
    const validate = stepsFor(document, "validate").map(step => step.run || "").join("\n");
    assert.ok(validate.includes("main_checkpoint_controller.cjs validate"));
    assert.ok(validate.includes("main_checkpoint_controller.cjs render"));
    assert.ok(validate.includes("exactly one open owning PR"));
    assert.ok(validate.includes("README.md"));
    assert.ok(validate.includes("git diff --name-only"));
    assert.ok(validate.includes("main-checkpoint/"));
    const verify = stepsFor(document, "verify_candidate").map(step => step.run || "").join("\n");
    for (const workflowName of ["tests.yml", "ui-quality.yml", "browser-performance.yml", "spatial-visual.yml", "statement-review-corpus.yml"]) {
        assert.ok(verify.includes(workflowName), "candidate must run " + workflowName);
    }
    assert.ok(verify.includes("CANDIDATE_SHA"));
    assert.ok(verify.includes("workflow_dispatch"));
    assert.ok(verify.includes("gh run watch"));
    assert.ok(verify.includes('--commit "$expected_sha"'));
    assert.ok(!verify.includes("--arg sha"));
    const integrate = stepsFor(document, "integrate").map(step => step.run || "").join("\n");
    assert.ok(integrate.includes("branches/main"));
    assert.ok(integrate.includes("EXPECTED_MAIN_SHA"));
    assert.ok(integrate.includes('git push origin --delete "$CANDIDATE_BRANCH"'));
    assert.ok(integrate.includes('git push origin "$CANDIDATE_SHA:refs/heads/main"'));
    assert.ok(integrate.includes("git ls-remote origin refs/heads/main"));
    assert.ok(integrate.includes("issue-pr-bijection.yml"));
    assert.ok(integrate.includes('wait_for_run issue-pr-bijection.yml issues "$EXPECTED_MAIN_SHA"'));
    assert.ok(integrate.includes('--commit "$expected_sha"'));
    assert.ok(!integrate.includes("--arg sha"));
    assert.ok(integrate.includes('"$result" == "$expected_sha|success"'));
    assert.ok(integrate.includes("branch-lifecycle-audit.yml"));
    assert.ok(integrate.includes("agent-task-graph.yml"));
    assert.ok(!integrate.includes("agent-task-graph-workflow-run.yml"));
    const controllerSource = workflows.get("main-checkpoint-controller.yml").source;
    const watchLines = controllerSource.split(/\r?\n/).filter(line => line.includes('gh run watch "$run_id"'));
    assert.equal(watchLines.length, 2, "candidate and post-write verification must each watch exactly one run");
    assert.ok(watchLines.every(line => line.trimEnd().endsWith(">&2")), "every gh run watch invocation must redirect progress to stderr so captured run IDs remain numeric");
    assert.ok(integrate.includes("deploy.yml"));
    assert.ok(integrate.includes(' .conclusion == "skipped"') || integrate.includes('.conclusion == "skipped"'));
    assert.ok(!integrate.includes("--force"));
    assert.ok(!integrate.includes("--admin"));
});
test("agent workspace dispatch uses owner-authored issue requests and remains read-only", () => {
    const document = workflow("agent-workspace.yml");
    const job = document.jobs.execute;
    assert.deepEqual(document.permissions, { contents: "read", issues: "read" });
    assert.deepEqual(job.permissions, { contents: "read", issues: "read" });
    assert.deepEqual(document.on.issues.types, ["opened", "edited"]);
    assert.equal(document.on.issue_comment, undefined);
    assert.ok(job.if.includes("github.actor == github.repository_owner"));
    assert.ok(job.if.includes("github.event.issue.user.login == github.repository_owner"));
    assert.ok(job.if.includes("startsWith(github.event.issue.title, '[AGENT WORKSPACE]')"));
    assert.ok(job.if.includes("contains(github.event.issue.body, '<!-- agent-workspace:dispatch:v1 -->')"));
    assert.equal(hasKey(document, "GITHUB_TOKEN"), false);
    assert.ok(!JSON.stringify(document).includes("secrets.BSME_AUTOMATION_TOKEN"));
    const steps = stepsFor(document, "execute");
    const dispatchKey = steps.find(step => step.id === "dispatch_key");
    assert.ok(dispatchKey.run.includes("dispatchPayload"));
    assert.ok(dispatchKey.run.includes("shouldExecuteIssueEdit"));
    assert.equal(dispatchKey.env.ISSUE_BODY, "${{ github.event.issue.body }}");
    assert.equal(dispatchKey.env.PREVIOUS_ISSUE_BODY, "${{ github.event.changes.body.from }}");
    const request = steps.find(step => step.id === "request");
    assert.equal(request.env.ISSUE_BODY, "${{ github.event.issue.body }}");
    const controlCheckout = steps.find(step => step.id === "control_checkout");
    const targetCheckout = steps.find(step => step.id === "target_checkout");
    assert.equal(controlCheckout.with.ref, "${{ github.sha }}");
    assert.equal(controlCheckout.with["persist-credentials"], false);
    assert.equal(targetCheckout.with.ref, "${{ steps.request.outputs.commit_sha }}");
    assert.equal(targetCheckout.with["persist-credentials"], false);
    for (const task of Object.values(taskRegistry.tasks)) {
        for (const command of task.commands) {
            assert.ok(!["git", "gh"].includes(command.argv[0]), "registered workspace commands must not directly invoke Git or GitHub write tools");
        }
    }
});
test("agent workspace task options and read-only caches match the trusted registry", () => {
    const document = workflow("agent-workspace.yml");
    const options = document.on.workflow_dispatch.inputs.task_id.options;
    assert.deepEqual(options, Object.keys(taskRegistry.tasks));
    const steps = stepsFor(document, "execute");
    const npmCache = steps.find(step => step.id === "npm_cache");
    const browserCache = steps.find(step => step.id === "browser_cache");
    assert.equal(npmCache.with["lookup-only"], true);
    assert.equal(browserCache.with["lookup-only"], true);
    assert.ok(npmCache.with.key.includes("hashFiles('workspace/package-lock.json')"));
    assert.ok(browserCache.with.key.includes("hashFiles('workspace/package-lock.json')"));
    assert.deepEqual(npmCache.with["restore-keys"].trim().split("\n"), [
        "agent-workspace-npm-${{ runner.os }}-node22-"
    ]);
    assert.deepEqual(browserCache.with["restore-keys"].trim().split("\n"), [
        "agent-workspace-playwright-${{ runner.os }}-playwright-core-"
    ]);
    assert.equal(document.jobs.execute["runs-on"], "ubuntu-24.04");
});
test("generated-output promotion is owner-only, repository-serialized, and edit-safe", () => {
    const document = workflow("sync-generated-outputs.yml");
    assert.deepEqual(document.on.issue_comment.types, ["created", "edited"]);
    assert.equal(document.concurrency.group, "generated-output-sync-${{ github.event.issue.number }}");
    assert.equal(document.concurrency["cancel-in-progress"], false);
    assert.deepEqual(document.permissions, {
        actions: "write",
        contents: "write",
        "pull-requests": "read"
    });
    const job = document.jobs.sync;
    assert.ok(job.if.includes("github.actor == github.repository_owner"));
    assert.ok(job.if.includes("github.event.comment.user.login == github.repository_owner"));
    assert.ok(job.if.includes("github.event.issue.pull_request == null"));
    assert.ok(job.if.includes("contains(github.event.comment.body, '<!-- generated-output-sync:v1 -->')"));
    const request = stepsFor(document, "sync").find(step => step.id === "request");
    assert.ok(request.run.includes("parseGeneratedOutputRequest"));
    assert.equal(request.name, "Validate promotion request");
    assert.equal(request.env.ISSUE_BODY, "${{ github.event.comment.body }}");
    assert.ok(request.run.includes("parseGeneratedOutputRequest"));
    assert.ok(request.run.includes("trustedTasks"));
});
test("generated-output promotion validates the exact head and limits commits to generated outputs", () => {
    const steps = stepsFor(workflow("sync-generated-outputs.yml"), "sync");
    const validate = steps.find(step => step.id === "validate_outputs");
    const commit = steps.find(step => step.id === "commit_outputs");
    const handoff = steps.find(step => step.name === "Reuse or dispatch exact-head CI");
    assert.ok(validate.run.includes('git rev-parse HEAD'));
    assert.ok(validate.run.includes("validateGeneratedWriteSet"));
    assert.ok(validate.run.includes("EXPECTED_HEAD_SHA"));
    assert.ok(validate.run.includes("tmp/generated-output-sync-paths.txt"));
    assert.equal(commit.env.GH_TOKEN, "${{ secrets.BSME_AUTOMATION_TOKEN }}");
    assert.ok(commit.run.includes('if [[ -z "${GH_TOKEN:-}" ]]'));
    assert.ok(commit.run.includes('git add -- "${changed[@]}"'));
    assert.ok(commit.run.includes('git push origin "HEAD:$TARGET_BRANCH"'));
    assert.ok(!commit.run.includes("secrets.GITHUB_TOKEN"));
    assert.ok(handoff.env.PROMOTED_HEAD_SHA.includes("steps.commit_outputs.outputs.head_sha"));
    assert.ok(handoff.run.includes("gh run list"));
    assert.ok(handoff.run.includes("PROMOTED_HEAD_SHA"));
});
test("Pages publishing requires an explicit repository-owner release authorization", () => {
    const document = workflow("deploy.yml");
    assert.deepEqual(Object.keys(document.on.workflow_dispatch.inputs).sort(), [
        "commit_sha",
        "release_authorization"
    ]);
    assert.equal(document.on.workflow_dispatch.inputs.commit_sha.required, true);
    assert.equal(document.on.workflow_dispatch.inputs.release_authorization.required, true);
    assert.ok(document.on.workflow_dispatch.inputs.release_authorization.description.includes("AUTHORIZE-PAGES-RELEASE"));
    assert.ok(document.jobs.validation_gate.if.includes("github.actor == github.repository_owner"));
    assert.ok(document.jobs.validation_gate.if.includes("inputs.release_authorization == 'AUTHORIZE-PAGES-RELEASE'"));
    assert.ok(document.jobs.build.if.includes("github.event_name == 'workflow_dispatch'"));
    assert.ok(document.jobs.build.if.includes("github.actor == github.repository_owner"));
    assert.ok(document.jobs.build.if.includes("inputs.release_authorization == 'AUTHORIZE-PAGES-RELEASE'"));
    assert.ok(!document.jobs.build.if.includes("github.event_name == 'workflow_run'"), "successful validation workflow completions must not publish automatically");
    assert.equal(document.jobs.deploy.if, "needs.build.outputs.current == 'true'");
});
test("Pages release validation pins every GitHub CLI query to the explicit repository", () => {
    const document = workflow("deploy.yml");
    const validate = stepsFor(document, "validation_gate").find(step => step.id === "validate");
    assert.ok(validate, "release validation step must exist");
    const runListCalls = validate.run.match(/gh run list[^\n]*/g) ?? [];
    const runViewCalls = validate.run.match(/gh run view[^\n]*/g) ?? [];
    assert.equal(runListCalls.length, 2, "both previous-deployment and exact-head run queries must be present");
    assert.equal(runViewCalls.length, 1, "full BSME job inspection must be present");
    for (const command of [...runListCalls, ...runViewCalls]) {
        assert.ok(command.includes('--repo "$GITHUB_REPOSITORY"'), "GitHub CLI command must not depend on checkout working-directory discovery: " + command);
    }
    assert.equal(validate.env.GH_TOKEN, "${{ github.token }}");
    assert.equal(document.jobs.validation_gate.permissions.actions, "read");
});
test("draft CI remains targeted while strict TypeScript stays in the full verification tier", () => {
    const document = workflow("tests.yml");
    assert.ok(document.jobs.targeted.if.includes("github.event_name == 'pull_request'"));
    assert.ok(document.jobs.matrix.if.includes("!github.event.pull_request.draft"));
    assert.ok(document.jobs.rest.if.includes("!github.event.pull_request.draft"));
    assert.ok(document.jobs.full.if.includes("always()"));
    assert.ok(!document.jobs.typescript.if);
    assert.ok(document.jobs.typescript.steps.some(step => step.name === "Enforce strict TypeScript contracts"));
});
test("Pages deployment policy changes trigger every specialized release validator", () => {
    for (const filename of [
        "browser-performance.yml",
        "spatial-visual.yml",
        "statement-review-corpus.yml"
    ]) {
        const document = workflow(filename);
        assert.ok(document.on.push.paths.includes(".github/workflows/deploy.yml"), filename + " must rerun on main when Pages release policy changes");
        assert.ok(document.on.pull_request.paths.includes(".github/workflows/deploy.yml"), filename + " must rerun on PRs when Pages release policy changes");
    }
});
test("UI, browser, spatial, and statement workflows use exact-head path-scoped PR triggers", () => {
    const cases = [
        ["ui-quality.yml", ["app.js", "src/**", "styles/**", "tsconfig*.json"]],
        ["browser-performance.yml", ["app.js", "src/**", "scripts/benchmarks/benchmark_browser_startup.js"]],
        ["spatial-visual.yml", ["src/**/spatial_*", "src/spatial_extensions/**", "tsconfig*.json"]],
        ["statement-review-corpus.yml", ["app.js", "src/topics/**", "scripts/build/render_statement_review_corpus.mjs"]]
    ];
    for (const [filename, requiredPaths] of cases) {
        const document = workflow(filename);
        assert.deepEqual(document.on.pull_request.branches, ["**"]);
        assert.ok(document.on.pull_request.types.includes("synchronize"));
        for (const requiredPath of requiredPaths) {
            assert.ok(document.on.pull_request.paths.includes(requiredPath), filename + " missing path filter " + requiredPath);
        }
        assert.equal(document.concurrency["cancel-in-progress"], true);
        assert.ok(document.concurrency.group.includes("${{ github.event_name }}"));
    }
});
test("post-CI task graph and branch lifecycle audits remain exact-head and non-cancelling", () => {
    const graph = workflow("agent-task-graph-workflow-run.yml");
    assert.deepEqual(graph.on.workflow_run.types, ["completed"]);
    for (const name of [
        "BSME Reviewer Tests",
        "UI Quality",
        "Browser Performance Baseline",
        "Spatial Diagram Visual Verification",
        "Statement Corpus Review"
    ])
        assert.ok(graph.on.workflow_run.workflows.includes(name));
    assert.equal(graph.jobs.audit.uses, "./.github/workflows/agent-task-graph-core.yml");
    assert.equal(graph.concurrency["cancel-in-progress"], false);
    const lifecycle = workflow("branch-lifecycle-audit.yml");
    assert.deepEqual(lifecycle.on.push.branches, ["main"]);
    assert.ok(lifecycle.on.schedule.some(schedule => schedule.cron === "17 */6 * * *"));
    assert.equal(lifecycle.jobs.audit.uses, "./.github/workflows/branch-lifecycle-core.yml");
    assert.equal(lifecycle.concurrency["cancel-in-progress"], false);
});
test("performance baselines and issue/PR bijection retain separate trigger scopes", () => {
    const performance = workflow("performance-baselines.yml");
    assert.ok(performance.on.push.branches.includes("perf/**"));
    assert.equal(performance.on.pull_request, undefined);
    const bijection = workflow("issue-pr-bijection.yml");
    assert.deepEqual(bijection.on.issues.types, ["opened", "edited", "closed", "reopened"]);
    assert.deepEqual(bijection.on.pull_request.types, ["opened", "edited", "closed", "reopened"]);
});
test("PR and standalone verification events have distinct concurrency groups", () => {
    for (const filename of ["tests.yml", "ui-quality.yml", "browser-performance.yml"]) {
        const group = workflow(filename).concurrency.group;
        assert.ok(group.includes("${{ github.event_name }}"), filename + " must isolate event types");
    }
});
test("workflow changes select parser-based workflow contracts in draft CI", () => {
    const selected = selectTestsForChangedPaths([".github/workflows/tests.yml"]);
    assert.ok(selected.includes("test/audit_workflow_coalescing_test.js"));
    assert.ok(selected.includes("test/workflow_yaml_contract_test.js"));
    assert.ok(selected.includes("test/run_hygiene_test.js"));
    assert.ok(selected.includes("test/typescript_migration_inventory_test.js"));
});
test("deeply nested YAML collections produce a bounded parse diagnostic", () => {
    const source = "[".repeat(5000) + "1" + "]".repeat(5000);
    const document = parseDocument(source);
    assert.ok(document.errors.length > 0, "deep nesting must be rejected");
    assert.ok(document.errors.every(error => error.name === "YAMLParseError"), "deep nesting must produce YAMLParseError diagnostics, not a stack-overflow RangeError");
});
