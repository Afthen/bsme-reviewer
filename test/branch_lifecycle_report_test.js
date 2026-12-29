import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { parse as parseYaml } from "yaml";
const require = createRequire(import.meta.url);
const { buildBranchLifecycleReport, compareLocalRefs } = require("../scripts/governance/branch-lifecycle-report.cjs");
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fixture = () => JSON.parse(readFileSync(path.join(root, "test/fixtures/branch-lifecycle/representative.json"), "utf8"));
const loadWorkflow = name => parseYaml(readFileSync(path.join(root, ".github/workflows", name), "utf8"));
test("classifies merged, active, superseded, and untracked branches from explicit evidence", () => {
    const report = buildBranchLifecycleReport(fixture());
    assert.equal(report.ok, true);
    assert.equal(report.branches.find(item => item.name === "feature/merged").status, "merged-pr");
    assert.equal(report.branches.find(item => item.name === "feature/active").status, "active-pr");
    assert.equal(report.branches.find(item => item.name === "feature/superseded").status, "superseded-closed-pr");
    assert.equal(report.branches.find(item => item.name === "feature/orphan").status, "untracked-with-unique-commits");
});
test("main-checkpoint candidate branches remain traceable to their owning task issue", () => {
    const snapshot = fixture();
    snapshot.validIssueNumbers.push(954);
    snapshot.issues.push({
        number: 954,
        state: "open",
        title: "Main checkpoint controller task",
        taskMetadata: {
            schemaVersion: 1,
            issue: 954,
            parent: null,
            children: [],
            dependencies: [],
            writeSet: ["README.md"],
            sharedResources: [],
            readiness: "active",
            blockers: [],
            checkpoint: {
                state: "started",
                branch: "docs/954-architecture-follow-up",
                base: "mainsha",
                nextAction: "finish audit"
            }
        }
    });
    const branch = "main-checkpoint/954-0123456789ab";
    snapshot.branches.push({ name: branch, sha: "candidate-sha" });
    snapshot.comparisons.push({
        branch,
        status: "ahead",
        aheadBy: 1,
        behindBy: 0,
        changedPathCount: 1,
        sensitivePathWarning: false
    });
    const report = buildBranchLifecycleReport(snapshot);
    const item = report.branches.find(entry => entry.name === branch);
    assert.equal(report.ok, true);
    assert.equal(item.traceabilityGap, false);
    assert.deepEqual(item.issueNumbers, [954]);
    assert.equal(item.status, "untracked-with-unique-commits");
});
test("only branches with exact integration evidence become cleanup candidates", () => {
    const report = buildBranchLifecycleReport(fixture());
    assert.deepEqual(report.cleanupCandidates.map(item => item.name), [
        "feature/ancestor", "feature/merged", "feature/replacement", "feature/superseded"
    ]);
    assert.equal(report.branches.find(item => item.name === "feature/orphan").safeForOwnerCleanup, false);
});
test("fails closed for duplicate refs, missing main, malformed task metadata, and unavailable comparisons", () => {
    const duplicate = fixture();
    duplicate.branches.push({ ...duplicate.branches[1] });
    assert.equal(buildBranchLifecycleReport(duplicate).ok, false);
    const missingMain = fixture();
    missingMain.branches = missingMain.branches.filter(item => item.name !== "main");
    assert.ok(buildBranchLifecycleReport(missingMain).errors.some(error => error.includes("default branch is missing")));
    const malformed = fixture();
    malformed.issues.push({ number: 999, state: "open", taskMetadataError: true });
    assert.equal(buildBranchLifecycleReport(malformed).ok, false);
    const unavailable = fixture();
    unavailable.comparisons.push({ branch: "feature/unavailable", status: "comparison-error", aheadBy: null, behindBy: null, changedPathCount: null, sensitivePathWarning: false });
    unavailable.branches.push({ name: "feature/unavailable", sha: "u1" });
    assert.equal(buildBranchLifecycleReport(unavailable).branches.find(item => item.name === "feature/unavailable").safeForOwnerCleanup, false);
});
test("sensitive-path warnings prevent cleanup classification without exposing path contents", () => {
    const snapshot = fixture();
    snapshot.comparisons[2].sensitivePathWarning = true;
    const report = buildBranchLifecycleReport(snapshot);
    const branch = report.branches.find(item => item.name === "feature/sensitive");
    assert.equal(branch.sensitivePathWarning, true);
    assert.equal(JSON.stringify(report).includes("plaintext"), false);
});
test("local Git comparison returns exact ahead/behind evidence and fails closed on missing refs", () => {
    const result = compareLocalRefs({ baseRef: "missing-main", headRef: "missing-feature", cwd: root });
    assert.equal(result.status, "comparison-error");
    assert.equal(result.aheadBy, null);
    assert.equal(result.sensitivePathWarning, false);
});
test("trusted branch lifecycle core runs the local CommonJS report and propagates failures", () => {
    const workflow = loadWorkflow("branch-lifecycle-core.yml");
    const scripts = workflow.jobs.report.steps.map(step => step.run).filter(value => typeof value === "string");
    assert.ok(scripts.some(script => script.includes("node scripts/governance/branch-lifecycle-report.cjs /tmp/branch-lifecycle-snapshot.json")));
    assert.ok(scripts.some(script => script.includes("set -o pipefail")));
});
test("branch lifecycle audit is repository-read-only and persists only its Actions cache", () => {
    const workflow = loadWorkflow("branch-lifecycle-core.yml");
    const checkout = workflow.jobs.report.steps.find(step => step.name === "Check out exact triggering source and branch history");
    assert.equal(checkout.with.ref, "${{ github.event.repository.default_branch }}");
    for (const permissions of [workflow.permissions, workflow.jobs.report.permissions]) {
        assert.equal(permissions.actions, "read");
        assert.equal(permissions.contents, "read");
        assert.equal(permissions.issues, "read");
        assert.equal(permissions["pull-requests"], "read");
        assert.ok(Object.values(permissions).every(permission => permission === "read"));
    }
});
