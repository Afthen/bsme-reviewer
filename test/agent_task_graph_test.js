import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { parse as parseYaml } from "yaml";
const require = createRequire(import.meta.url);
const { metadataFromIssue, pathsOverlap, validateTaskGraph, buildTaskQueue } = require("../scripts/governance/validate-agent-task-graph.cjs");
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fixture = name => JSON.parse(readFileSync(path.join(root, "test/fixtures/agent-task-graph", name), "utf8"));
const loadWorkflow = name => parseYaml(readFileSync(path.join(root, ".github/workflows", name), "utf8"));
const findStep = (workflow, jobName, stepName) => {
    const step = workflow.jobs?.[jobName]?.steps?.find(candidate => candidate.name === stepName);
    assert.ok(step, `Missing workflow step ${jobName}/${stepName}`);
    return step;
};
const allRunScripts = workflow => Object.values(workflow.jobs ?? {})
    .flatMap(job => job.steps ?? [])
    .flatMap(step => [step.run, step.with?.script].filter(value => typeof value === "string"));
const metadata = (issue, parent, children, writeSet = []) => ({
    schemaVersion: 1, issue, parent, children, dependencies: [], writeSet, sharedResources: [],
    readiness: "ready", blockers: [],
    checkpoint: { state: "implementation", branch: "feat/" + issue + "-task", base: "a".repeat(40), nextAction: "run exact-head verification" }
});
const wrapped = value => ({
    number: value.issue, state: "open", title: "Task " + value.issue,
    body: ["<!-- agent-task:v1 -->", "```json", JSON.stringify(value), "```", "<!-- /agent-task:v1 -->"].join("\n")
});
test("accepts a valid reciprocal task hierarchy with disjoint write sets", () => {
    assert.deepEqual(validateTaskGraph(fixture("valid-disjoint.json")), []);
});
test("rejects overlapping exact and ancestor/descendant write sets", () => {
    const errors = validateTaskGraph(fixture("overlap.json"));
    assert.ok(errors.some(error => error.includes("write-set collision")));
    assert.equal(pathsOverlap("src/module/", "src/module/file.ts"), true);
    assert.equal(pathsOverlap("src/a.ts", "src/b.ts"), false);
});
test("rejects missing reciprocal links and hierarchy cycles", () => {
    assert.ok(validateTaskGraph([wrapped(metadata(2, 1, [])), wrapped(metadata(1, null, []))])
        .some(error => error.includes("does not list this child")));
    assert.ok(validateTaskGraph([wrapped(metadata(3, 4, [4])), wrapped(metadata(4, 3, [3]))])
        .some(error => error.includes("hierarchy cycle")));
});
test("rejects unsafe paths, malformed metadata, and incomplete checkpoints", () => {
    const unsafe = metadata(5, null, ["../outside"]);
    unsafe.writeSet = ["../outside", "/absolute"];
    unsafe.checkpoint.nextAction = "";
    assert.ok(validateTaskGraph([wrapped(unsafe)]).some(error => error.includes("unsafe writeSet path")));
    assert.equal(metadataFromIssue({ number: 5, body: "ordinary issue without task metadata" }), null);
});
test("ready queue excludes closed tasks and defers open dependencies", () => {
    const dependency = wrapped(metadata(10, null, []));
    dependency.state = "closed";
    const ready = wrapped(metadata(11, null, [], ["src/ready.ts"]));
    const dependentMeta = metadata(12, null, [], ["src/dependent.ts"]);
    dependentMeta.dependencies = [13];
    const dependent = wrapped(dependentMeta);
    const queue = buildTaskQueue([dependency, ready, dependent]);
    assert.deepEqual(queue.readyCandidates.map(item => item.issue), [11]);
    assert.ok(queue.deferredCandidates.some(item => item.issue === 12 && item.reasons.some(reason => reason.includes("dependency #13 is missing"))));
});
test("queued tasks do not reserve write sets against ready work", () => {
    const queuedMeta = metadata(20, null, [], ["src/shared.ts"]);
    queuedMeta.readiness = "queued";
    const queued = wrapped(queuedMeta);
    const ready = wrapped(metadata(21, null, [], ["src/shared.ts"]));
    assert.deepEqual(validateTaskGraph([queued, ready]), []);
});
test("push audits inspect the exact commit from trusted default-branch history without SHA-256 assumptions", () => {
    const workflow = loadWorkflow("agent-task-graph-core.yml");
    const checkout = findStep(workflow, "detect_merge", "Check out exact pushed commit for structural inspection");
    assert.equal(checkout.with.ref, "${{ github.event.repository.default_branch }}");
    const selectCommit = findStep(workflow, "detect_merge", "Select exact pushed commit for parent inspection");
    assert.ok(selectCommit.run.includes('git checkout --detach "$GITHUB_SHA"'));
    assert.equal(workflow.permissions.actions, "read");
    assert.equal(workflow.permissions.contents, "read");
    assert.ok(Object.values(workflow.permissions).every(permission => permission === "read"));
    assert.ok(allRunScripts(workflow).every(script => !script.includes("init.defaultObjectFormat sha256")));
});
test("post-CI caller keeps GITHUB_TOKEN Actions permissions read-only", () => {
    const workflow = loadWorkflow("agent-task-graph-workflow-run.yml");
    const permissionSets = [
        workflow.permissions,
        workflow.jobs.preflight.permissions,
        workflow.jobs.audit.permissions,
        workflow.jobs["mark-complete"].permissions
    ];
    for (const permissions of permissionSets) {
        assert.equal(permissions.actions, "read");
        assert.ok(Object.values(permissions).every(permission => permission === "read"));
    }
});
