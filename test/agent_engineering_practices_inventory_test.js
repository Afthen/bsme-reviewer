import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
const root = process.cwd();
const inventory = JSON.parse(fs.readFileSync(path.join(root, "docs", "agent-engineering-practices-inventory.json"), "utf8"));
const expectedIds = [
    "application-verification-skill-and-feature-map",
    "mistake-to-constraint-correction",
    "function-level-formal-verification",
    "evidence-backed-acceptance",
    "independent-verifier-roles",
    "small-verifiable-work-units",
    "task-specific-playbooks-and-skills",
    "agent-evaluation-and-instruction-pruning",
    "disciplined-autonomous-execution"
];
test("inventory covers all nine requested practice areas exactly once", () => {
    assert.equal(inventory.schemaVersion, 1);
    assert.match(inventory.baseline.mainSha, /^[0-9a-f]{40}$/);
    assert.deepEqual(inventory.practices.map(item => item.id), expectedIds);
    assert.equal(new Set(inventory.practices.map(item => item.id)).size, expectedIds.length);
});
test("each status has existing evidence, explicit gaps, and an adaptation direction", () => {
    const validStatuses = new Set(["implemented", "partial", "missing", "intentionally-deferred"]);
    for (const practice of inventory.practices) {
        assert.ok(validStatuses.has(practice.status), practice.id);
        assert.ok(practice.evidence.length > 0, practice.id + " evidence");
        assert.ok(practice.gaps.length > 0, practice.id + " gaps");
        assert.ok(practice.adoption.length > 0, practice.id + " adoption");
        for (const [repoPath] of practice.evidence) {
            const absolute = path.resolve(root, repoPath);
            assert.ok(absolute.startsWith(root + path.sep), repoPath + " must stay inside the repository");
            assert.ok(fs.existsSync(absolute), repoPath + " must exist on the audited baseline");
        }
    }
});
test("controller, product audit, and deferred performance work retain their owners", () => {
    assert.equal(inventory.scope.parentControllerIssue, 977);
    assert.equal(inventory.scope.productAuditIssue, 954);
    const performance = inventory.baseline.activeWorkstreams.find(item => item.issue === 415);
    assert.equal(performance.draft, true);
    assert.equal(performance.baseIsMain, false);
    const autonomous = inventory.practices.find(item => item.id === "disciplined-autonomous-execution");
    assert.equal(autonomous.subpractices.find(item => item.id === "autonomous-merge").status, "intentionally-deferred");
    assert.equal(autonomous.subpractices.find(item => item.id === "overnight-execution-loop").status, "missing");
});
test("independent verification respects the single-agent boundary", () => {
    const verifier = inventory.practices.find(item => item.id === "independent-verifier-roles");
    assert.equal(verifier.status, "partial");
    assert.ok(verifier.gaps.some(gap => gap.includes("M-08")));
    assert.ok(verifier.adoption.some(rule => rule.includes("human reviewer")));
    assert.ok(verifier.adoption.some(rule => rule.includes("deterministic/adversarial")));
});
test("autonomous execution inventory reflects existing stop and fallback contracts", () => {
    const autonomous = inventory.practices.find(item => item.id === "disciplined-autonomous-execution");
    const evidencePaths = autonomous.evidence.map(([repoPath]) => repoPath);
    assert.ok(evidencePaths.includes("CORE_RULES.md"));
    assert.ok(evidencePaths.includes("AGENTS.md"));
    assert.ok(evidencePaths.includes("docs/agent-workspace.md"));
    assert.equal(autonomous.verification.workspaceContinuation, "passed");
    assert.equal(autonomous.verification.interruptionRecovery, "not-demonstrated");
    assert.equal(autonomous.verification.level0Fallback, "not-exercised");
    assert.ok(autonomous.adoption.some(rule => rule.includes("checkpoint")));
});
test("inventory markdown preserves the nine-row document structure without binding to narrative wording", () => {
    const markdown = fs.readFileSync(path.join(root, "docs", "agent-engineering-practices-inventory.md"), "utf8");
    assert.ok(markdown.startsWith("# Verification-first agent engineering practices inventory"));
    assert.ok(markdown.includes("## Practice inventory"));
    assert.ok(markdown.includes("## Remaining adoption work"));
    assert.equal((markdown.match(/^\| [1-9] \|/gm) || []).length, 9);
});
test("inventory structured evidence records the browser, correction, formal, and evaluation pilots", () => {
    const practice = id => inventory.practices.find(item => item.id === id);
    assert.ok(practice("application-verification-skill-and-feature-map").externalEvidence.some(item => item.runId === 52450867071 && item.result === "success"));
    assert.ok(practice("application-verification-skill-and-feature-map").externalEvidence.some(item => item.runId === 52458122519 && item.result === "success"));
    assert.ok(practice("application-verification-skill-and-feature-map").externalEvidence.some(item => item.runId === 52457703676 && item.result === "success"));
    assert.ok(practice("mistake-to-constraint-correction").externalEvidence.some(item => item.runId === 52449369999 && item.result === "success"));
    assert.ok(practice("function-level-formal-verification").externalEvidence.some(item => item.workflowRun === 52320336065 && item.result === "success"));
    assert.ok(practice("agent-evaluation-and-instruction-pruning").externalEvidence.some(item => item.path === "docs/agent-evaluations/baseline-2026-12-29.json"));
    assert.ok(practice("disciplined-autonomous-execution").externalEvidence.some(item => item.runId === 52450867071 && item.result === "success"));
    const autonomous = practice("disciplined-autonomous-execution");
    assert.equal(autonomous.verification.failureRecovery, "passed");
    assert.equal(autonomous.verification.failureRecoveryRunId, 52460049570);
    assert.ok(autonomous.externalEvidence.some(item => item.runId === 52456050447 && item.result === "failure"));
    assert.ok(autonomous.externalEvidence.some(item => item.runId === 52460049570 && item.parentExecutionId === "exec-6eeac7dd-47de-4212-a648-04bb9063ef58"));
});
test("the inventory records missing project-local skills and evaluation harnesses explicitly", () => {
    for (const relativePath of [".cursor/skills", ".github/skills", "scripts/agent-evaluation", "test/agent-evaluation"]) {
        assert.equal(fs.existsSync(path.join(root, relativePath)), false, relativePath + " appeared; update the inventory when added");
    }
    assert.ok(fs.existsSync(path.join(root, "docs/app-feature-map.json")));
    assert.ok(fs.existsSync(path.join(root, "docs/agent-evaluations/cases.json")));
    assert.ok(fs.existsSync(path.join(root, "docs/agent-evaluations/baseline-2026-12-29.json")));
    assert.ok(fs.existsSync(path.join(root, "docs/agent-skills/application-verification/SKILL.md")));
    assert.ok(inventory.upstreamSources.length >= 5);
    assert.ok(inventory.guardrails.some(rule => rule.includes("Do not copy Cursor-specific")));
});
