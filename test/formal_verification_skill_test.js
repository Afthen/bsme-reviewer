import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
const root = process.cwd();
const skill = fs.readFileSync(path.join(root, "docs/agent-skills/formal-verification/SKILL.md"), "utf8");
const workspace = fs.readFileSync(path.join(root, "docs/agent-workspace.md"), "utf8");
const inventory = JSON.parse(fs.readFileSync(path.join(root, "docs/agent-engineering-practices-inventory.json"), "utf8"));
test("formal verification skill is routed through existing #977 ownership", () => {
    for (const heading of [
        "## Purpose and ownership",
        "## Choose the claim before the tool",
        "## Let the question choose the method",
        "## Model and implementation correspondence",
        "## Negative controls and falsifiability",
        "## Existing BSME Reviewer pilot — reuse, do not duplicate",
        "## Run and record evidence",
        "## Review, maintenance, and handoff",
        "## Evidence language"
    ])
        assert.ok(skill.includes(heading), heading);
    assert.ok(skill.includes("#977"));
    assert.ok(skill.includes("#979"));
    assert.ok(skill.includes("52320336065"));
    assert.ok(skill.includes("fd433ee33858285d07f30312bb387be0a6458c57"));
    assert.ok(workspace.includes("agent-skills/formal-verification/SKILL.md"));
    assert.ok(inventory.practices.find(item => item.id === "function-level-formal-verification")
        .evidence.some(([file]) => file === "docs/agent-skills/formal-verification/SKILL.md"));
});
function section(name) {
    const start = skill.indexOf(`## ${name}`);
    assert.notEqual(start, -1, name);
    const end = skill.indexOf("\n## ", start + 4);
    return skill.slice(start, end < 0 ? skill.length : end);
}
test("formal skill selects tools by claim and keeps model results separate from production correspondence", () => {
    const methods = section("Let the question choose the method");
    for (const term of ["Lean", "TLA+", "Property/differential", "Playwright/Bombadil"]) {
        assert.ok(methods.includes(term), term);
    }
    const correspondence = section("Model and implementation correspondence");
    assert.ok(correspondence.includes("production TypeScript"));
    assert.ok(correspondence.includes("bounds and assumptions"));
    assert.ok(correspondence.includes("refinement proof"));
    assert.ok(methods.includes("independent oracle"));
    const runEvidence = section("Run and record evidence");
    assert.ok(runEvidence.includes("exact source SHA"));
    const claim = section("Choose the claim before the tool");
    assert.ok(claim.toLowerCase().includes("preconditions"));
    assert.ok(claim.toLowerCase().includes("admissible inputs"));
    assert.ok(claim.toLowerCase().includes("invariants"));
    assert.ok(methods.toLowerCase().includes("fairness"));
});
test("formal skill requires a falsifiable broken-variant control and preserves M-08", () => {
    for (const phrase of [
        "representative broken variant",
        "expected property/test fails",
        "Restore the intended source",
        "mark the verification draft/partial",
        "M-08 prohibits spawning"
    ])
        assert.ok(skill.includes(phrase), phrase);
    assert.doesNotMatch(skill, /spawn a second reasoning agent/);
    assert.doesNotMatch(skill, /formal proof of production TypeScript has passed/i);
});
test("formal skill reuses existing Study-session artifacts and pinned verification route", () => {
    for (const pathName of [
        "formal/assurance-inventory.json",
        "formal/lean/",
        "tla/StudySessionLifecycle.tla",
        "scripts/governance/verify_study_session_formal_conformance.mjs",
        "test/study_session_test.js",
        "test/formal_assurance_inventory_test.js",
        ".github/workflows/formal-assurance-poc.yml"
    ])
        assert.ok(skill.includes(pathName), pathName);
    assert.match(skill, /TLA\+ TLC 1\.8\.0/);
    assert.match(skill, /Java 17/);
    assert.match(skill, /node scripts\/governance\/verify_study_session_formal_conformance\.mjs/);
    assert.match(skill, /12 finite Study-session vectors/);
    assert.match(skill, /14 finite agent-event marker vectors/);
    assert.match(skill, /775 states generated, 281 distinct states/);
    assert.match(skill, /No negative-control\/broken-variant result is claimed/);
});
