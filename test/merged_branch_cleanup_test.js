import test from "node:test";
import assert from "node:assert/strict";
import { buildCleanupPlan, guardedDeleteArguments } from "../scripts/governance/merged_branch_cleanup.js";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const repository = "Afthen/bsme-reviewer";
const repo = { full_name: repository };
function branch(name, sha, extra = {}) {
    return { name, commit: { sha }, protected: false, ...extra };
}
function pull(number, head, headSha, base, mergedAt, extra = {}) {
    return {
        number,
        state: mergedAt ? "closed" : "open",
        merged_at: mergedAt,
        merge_commit_sha: mergedAt ? `${headSha}-merge` : null,
        head: { ref: head, sha: headSha, repo },
        base: { ref: base, repo },
        ...extra
    };
}
function plan(branches, pulls) {
    return buildCleanupPlan({ branches, pulls, repository, defaultBranch: "main" });
}
test("allows an exact merged PR head directly integrated into main", () => {
    const result = plan([branch("fix/completed", "abc123")], [pull(10, "fix/completed", "abc123", "main", "2026-12-01T10:00:00Z")]);
    assert.deepEqual(result.candidates.map(item => item.name), ["fix/completed"]);
    assert.equal(result.candidates[0].pullNumber, 10);
});
test("retains a branch whose tip advanced after its merged PR", () => {
    const result = plan([branch("fix/advanced", "newsha")], [pull(11, "fix/advanced", "oldsha", "main", "2026-12-01T10:00:00Z")]);
    assert.equal(result.candidates.length, 0);
    assert.match(result.retained[0].reason, /differs/);
});
test("retains branches used as the head or base of an open PR", () => {
    const result = plan([branch("feat/active-head", "a"), branch("feat/active-base", "b")], [
        pull(12, "feat/active-head", "a", "main", "2026-12-01T10:00:00Z"),
        pull(13, "feat/active-head", "a", "main", null),
        pull(14, "feat/active-base", "b", "main", "2026-12-01T10:00:00Z"),
        pull(15, "another-branch", "c", "feat/active-base", null)
    ]);
    assert.equal(result.candidates.length, 0);
    assert.equal(result.retained.length, 2);
    assert.ok(result.retained.every(item => /open PR/.test(item.reason)));
});
test("retains reserved and protected branches", () => {
    const result = plan([
        branch("ai/operating-system", "a"),
        branch("conversation/continuous-improvement", "b"),
        branch("pending-aggregates-quiz-bee", "c"),
        branch("main", "d"),
        branch("release/stable", "e", { protected: true })
    ], [
        pull(14, "ai/operating-system", "a", "main", "2026-12-01T10:00:00Z"),
        pull(15, "conversation/continuous-improvement", "b", "main", "2026-12-01T10:00:00Z"),
        pull(16, "pending-aggregates-quiz-bee", "c", "main", "2026-12-01T10:00:00Z"),
        pull(17, "release/stable", "e", "main", "2026-12-01T10:00:00Z")
    ]);
    assert.equal(result.candidates.length, 0);
    assert.equal(result.retained.length, 5);
});
test("does not treat closed but unmerged PRs as integration evidence", () => {
    const result = plan([branch("fix/abandoned", "a")], [pull(18, "fix/abandoned", "a", "main", null, { state: "closed" })]);
    assert.equal(result.candidates.length, 0);
    assert.match(result.retained[0].reason, /no merged/);
});
test("allows a stacked branch only after its parent branch has merged into main", () => {
    const pulls = [
        pull(19, "feat/child", "childsha", "feat/parent", "2026-12-01T10:00:00Z"),
        pull(20, "feat/parent", "parentsha", "main", "2026-12-01T11:00:00Z")
    ];
    const result = buildCleanupPlan({
        branches: [branch("feat/child", "childsha"), branch("feat/parent", "parentsha")],
        pulls,
        repository,
        defaultBranch: "main",
        ancestorPairs: new Set(["childsha-merge...parentsha"])
    });
    assert.deepEqual(result.candidates.map(item => item.name), ["feat/child", "feat/parent"]);
});
test("retains a stacked branch until its parent PR is integrated", () => {
    const result = plan([branch("feat/child", "childsha"), branch("feat/parent", "parentsha")], [pull(21, "feat/child", "childsha", "feat/parent", "2026-12-01T10:00:00Z")]);
    assert.equal(result.candidates.length, 0);
    assert.ok(result.retained.some(item => item.name === "feat/child" && /not verified/.test(item.reason)));
});
test("retains a stacked branch when the merge commit is not proven in the parent head", () => {
    const result = buildCleanupPlan({
        branches: [branch("feat/child", "childsha"), branch("feat/parent", "parentsha")],
        pulls: [
            pull(211, "feat/child", "childsha", "feat/parent", "2026-12-01T10:00:00Z"),
            pull(212, "feat/parent", "parentsha", "main", "2026-12-01T11:00:00Z")
        ],
        repository,
        defaultBranch: "main"
    });
    assert.equal(result.candidates.length, 1);
    assert.equal(result.candidates[0].name, "feat/parent");
});
test("retains a child merged after the supposed parent integration", () => {
    const result = plan([branch("feat/child", "childsha")], [
        pull(22, "feat/child", "childsha", "feat/parent", "2026-12-01T12:00:00Z"),
        pull(23, "feat/parent", "parentsha", "main", "2026-12-01T11:00:00Z")
    ]);
    assert.equal(result.candidates.length, 0);
});
test("retains foreign-repository PR heads", () => {
    const foreignPull = pull(24, "fix/fork", "a", "main", "2026-12-01T10:00:00Z", {
        head: { ref: "fix/fork", sha: "a", repo: { full_name: "someone/bsme-reviewer" } }
    });
    const result = plan([branch("fix/fork", "a")], [foreignPull]);
    assert.equal(result.candidates.length, 0);
});
test("fails closed on cyclic stacked-PR ancestry", () => {
    const result = plan([branch("feat/a", "a"), branch("feat/b", "b")], [
        pull(25, "feat/a", "a", "feat/b", "2026-12-01T10:00:00Z"),
        pull(26, "feat/b", "b", "feat/a", "2026-12-01T11:00:00Z")
    ]);
    assert.equal(result.candidates.length, 0);
});
test("guarded deletion uses an exact expected SHA lease", () => {
    assert.deepEqual(guardedDeleteArguments({ name: "feature/nested", sha: "0123456789abcdef" }), [
        "push",
        "--porcelain",
        "--force-with-lease=refs/heads/feature/nested:0123456789abcdef",
        "origin",
        ":refs/heads/feature/nested"
    ]);
});
test("Git rejects a stale lease and accepts the exact current branch tip", () => {
    const root = mkdtempSync(join(tmpdir(), "merged-branch-cleanup-"));
    const remote = join(root, "remote.git");
    const work = join(root, "work");
    mkdirSync(work);
    const git = (cwd, args) => execFileSync("git", args, { cwd, encoding: "utf8", stdio: "pipe" }).trim();
    try {
        git(root, ["init", "--bare", "--initial-branch=main", remote]);
        git(work, ["init", "--initial-branch=main"]);
        git(work, ["config", "user.name", "Cleanup Test"]);
        git(work, ["config", "user.email", "cleanup-test@example.invalid"]);
        writeFileSync(join(work, "value.txt"), "initial\n");
        git(work, ["add", "value.txt"]);
        git(work, ["commit", "-m", "initial"]);
        git(work, ["remote", "add", "origin", remote]);
        git(work, ["push", "origin", "main"]);
        git(work, ["switch", "-c", "feature/test-lease"]);
        const expectedSha = git(work, ["rev-parse", "HEAD"]);
        writeFileSync(join(work, "value.txt"), "advanced\n");
        git(work, ["commit", "-am", "advance branch"]);
        git(work, ["push", "-u", "origin", "feature/test-lease"]);
        const stale = spawnSync("git", guardedDeleteArguments({
            name: "feature/test-lease",
            sha: expectedSha
        }), { cwd: work, encoding: "utf8" });
        assert.notEqual(stale.status, 0, "a stale expected SHA must not delete the remote branch");
        assert.match(`${stale.stdout}\n${stale.stderr}`, /stale info/i);
        const currentSha = git(work, ["rev-parse", "HEAD"]);
        assert.equal(git(work, ["ls-remote", "origin", "refs/heads/feature/test-lease"]).split("\t")[0], currentSha);
        const current = spawnSync("git", guardedDeleteArguments({
            name: "feature/test-lease",
            sha: currentSha
        }), { cwd: work, encoding: "utf8" });
        assert.equal(current.status, 0, `${current.stdout}\n${current.stderr}`);
        assert.equal(git(work, ["ls-remote", "origin", "refs/heads/feature/test-lease"]), "");
    }
    finally {
        rmSync(root, { recursive: true, force: true });
    }
});
