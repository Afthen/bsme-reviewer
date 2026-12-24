import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const require = createRequire(import.meta.url);
const { metadataFromIssue, pathsOverlap, validateTaskGraph, buildTaskQueue } =
  require("../scripts/validate-agent-task-graph.cjs");
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fixture = name => JSON.parse(readFileSync(path.join(root, "test/fixtures/agent-task-graph", name), "utf8"));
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
  const workflow = readFileSync(path.join(root, ".github/workflows/agent-task-graph-core.yml"), "utf8");
  assert.ok(workflow.includes("ref: ${{ github.event.repository.default_branch }}"));
  assert.ok(workflow.includes('git checkout --detach "$GITHUB_SHA"'));
  assert.ok(workflow.includes("actions: write"));
  assert.doesNotMatch(workflow, /contents:\s*write/);
  assert.doesNotMatch(workflow, /init\.defaultObjectFormat sha256/);
});


test("direct event caller grants cache writes to its reusable audit job", () => {
  const workflow = readFileSync(path.join(root, ".github/workflows/agent-task-graph.yml"), "utf8");
  const audit = workflow.split("  audit:")[1];
  assert.ok(workflow.includes("actions: write"));
  assert.ok(audit.includes("actions: write"));
});

test("post-CI caller grants Actions cache writes only to audit and completion jobs", () => {
  const workflow = readFileSync(path.join(root, ".github/workflows/agent-task-graph-workflow-run.yml"), "utf8");
  const preflight = workflow.split("  preflight:")[1].split("  audit:")[0];
  const audit = workflow.split("  audit:")[1].split("  mark-complete:")[0];
  const completion = workflow.split("  mark-complete:")[1];
  assert.match(workflow, /^permissions:[\s\S]*?actions: write/m);
  assert.match(preflight, /actions: read/);
  assert.match(audit, /actions: write/);
  assert.match(completion, /actions: write/);
  assert.doesNotMatch(workflow, /contents:\s*write|issues:\s*write|pull-requests:\s*write/);
});
