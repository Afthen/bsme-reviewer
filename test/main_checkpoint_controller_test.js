import assert from "node:assert/strict";
import test from "node:test";
import controller from "../scripts/governance/main_checkpoint_controller.cjs";
const { DISPATCH_MARKER, START_MARKER, END_MARKER, extractRequestJson, validateIssueRequest, renderReadmeCheckpoint } = controller;
const MAIN = "a".repeat(40);
const checkpoint = `## Current operational checkpoint — test

A current, evidence-backed checkpoint.

**Next action:** verify exact refs.`;
const request = {
    schemaVersion: 1,
    requestId: "0123456789abcdef",
    expectedMainSha: MAIN,
    mode: "integrate",
    checkpointMarkdown: checkpoint
};
const bodyFor = (value = request) => "Task scope and acceptance above.\n\n" + DISPATCH_MARKER + "\n```json\n" +
    JSON.stringify(value, null, 2) + "\n```\n";
const context = (overrides = {}) => ({
    body: bodyFor(),
    actor: "Afthen",
    issueAuthor: "Afthen",
    issueTitle: "[MAIN CHECKPOINT] Update README operational checkpoint",
    issueState: "open",
    isPullRequest: false,
    repositoryOwner: "Afthen",
    currentMainSha: MAIN,
    ...overrides
});
test("accepts an owner-authored exact-main checkpoint request", () => {
    const parsed = validateIssueRequest(context());
    assert.equal(parsed.expectedMainSha, MAIN);
    assert.equal(parsed.mode, "integrate");
    assert.equal(parsed.checkpointMarkdown, checkpoint);
    assert.match(parsed.requestSha256, /^[a-f0-9]{64}$/);
});
test("rejects non-owner actors and non-owner issue authors", () => {
    assert.throws(() => validateIssueRequest(context({ actor: "other" })), /owner-triggered/);
    assert.throws(() => validateIssueRequest(context({ issueAuthor: "other" })), /owner-triggered/);
});
test("rejects an issue without the required open main-checkpoint scope", () => {
    assert.throws(() => validateIssueRequest(context({ issueTitle: "ordinary issue" })), /title must begin/);
    assert.throws(() => validateIssueRequest(context({ issueState: "closed" })), /open issue/);
    assert.throws(() => validateIssueRequest(context({ isPullRequest: true })), /not a pull request/);
});
test("dispatch marker and JSON fence must be unique and terminal", () => {
    assert.throws(() => extractRequestJson("no request"), /exactly one/);
    assert.throws(() => extractRequestJson(bodyFor() + DISPATCH_MARKER), /exactly one/);
    assert.throws(() => extractRequestJson(bodyFor() + "extra text"), /at end/);
    assert.throws(() => extractRequestJson(bodyFor().replace("```json", "```yaml")), /immediately/);
});
test("rejects stale or malformed expected main SHA", () => {
    assert.throws(() => validateIssueRequest(context({ currentMainSha: "b".repeat(40) })), /advanced/);
    assert.throws(() => validateIssueRequest(context({
        body: bodyFor({ ...request, expectedMainSha: "not-a-sha" })
    })), /exact 40- or 64-character/);
});
test("rejects invalid request identity, unknown fields, and unsupported modes", () => {
    assert.throws(() => validateIssueRequest(context({
        body: bodyFor({ ...request, requestId: "duplicate" })
    })), /requestId must be/);
    assert.throws(() => validateIssueRequest(context({
        body: bodyFor({ ...request, path: "AGENTS.md" })
    })), /unknown fields/);
    assert.throws(() => validateIssueRequest(context({
        body: bodyFor({ ...request, mode: "force" })
    })), /mode must be/);
});
test("checkpoint content is bounded and cannot inject reserved boundaries", () => {
    assert.throws(() => validateIssueRequest(context({
        body: bodyFor({ ...request, checkpointMarkdown: "# BSME Reviewer" })
    })), /begin with the operational checkpoint/);
    assert.throws(() => validateIssueRequest(context({
        body: bodyFor({ ...request, checkpointMarkdown: checkpoint + "\n" + START_MARKER })
    })), /reserved marker/);
    assert.throws(() => validateIssueRequest(context({
        body: bodyFor({ ...request, checkpointMarkdown: checkpoint + "\n" + "# injected heading" })
    })), /out-of-scope heading/);
    assert.throws(() => validateIssueRequest(context({
        body: bodyFor({ ...request, checkpointMarkdown: "x".repeat(17 * 1024) })
    })), /exceeds 16 KiB/);
});
test("first integration inserts exactly one bounded checkpoint region", () => {
    const readme = "Intro\n\n## Current operational checkpoint — old\nOld checkpoint.\n\n# BSME Reviewer\nProduct body.\n";
    const updated = renderReadmeCheckpoint(readme, checkpoint);
    assert.ok(updated.startsWith("Intro\n\n" + START_MARKER + "\n" + checkpoint + "\n" + END_MARKER));
    assert.ok(updated.endsWith("# BSME Reviewer\nProduct body.\n"));
    assert.equal(updated.split(START_MARKER).length - 1, 1);
    assert.equal(updated.split(END_MARKER).length - 1, 1);
});
test("ignores product-title examples inside fenced Markdown while preserving them", () => {
    const readme = [
        "Intro",
        "",
        "## Current operational checkpoint — old",
        "Old checkpoint.",
        "",
        "# BSME Reviewer",
        "Product body.",
        "",
        "```markdown",
        "# BSME Reviewer",
        "```",
        "",
        "~~~text",
        "# BSME Reviewer",
        "~~~",
        ""
    ].join("\n");
    const updated = renderReadmeCheckpoint(readme, checkpoint);
    assert.ok(updated.includes("# BSME Reviewer\nProduct body."));
    assert.ok(updated.includes("```markdown\n# BSME Reviewer\n```"));
    assert.ok(updated.includes("~~~text\n# BSME Reviewer\n~~~"));
});
test("subsequent integration replaces only the marked checkpoint body", () => {
    const before = "Intro\n" + START_MARKER + "\n## Current operational checkpoint — old\nOld\n" + END_MARKER + "\n# BSME Reviewer\nStable body.\n";
    const after = renderReadmeCheckpoint(before, checkpoint);
    assert.equal(after, "Intro\n" + START_MARKER + "\n" + checkpoint + "\n" + END_MARKER + "\n# BSME Reviewer\nStable body.\n");
});
test("rejects ambiguous README boundaries and malformed marker pairs", () => {
    assert.throws(() => renderReadmeCheckpoint("No checkpoint\n# BSME Reviewer\n", checkpoint), /exactly one operational checkpoint/);
    assert.throws(() => renderReadmeCheckpoint("## Current operational checkpoint\nA\n# BSME Reviewer\n# BSME Reviewer\n", checkpoint), /missing or ambiguous/);
    assert.throws(() => renderReadmeCheckpoint(START_MARKER + "\n## Current operational checkpoint\nA\n", checkpoint), /exactly one start and end/);
});
