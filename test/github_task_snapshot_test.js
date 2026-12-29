import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { buildTaskGraphSnapshot, buildBranchLifecycleSnapshot, parseTaskMetadata, buildCommentReviewPageQuery, trackedPullRequestNumbers, eventTrackedPullRequestNumbers, captureWorkflowRuns, captureTrackedPullRequestDetails, buildDetailsQuery } = require("../scripts/governance/github-task-snapshot.cjs");
const task = {
    schemaVersion: 1, issue: 10, parent: null, children: [], dependencies: [],
    writeSet: ["src/topics/hvac/example.ts"], sharedResources: [],
    readiness: "ready", blockers: [],
    checkpoint: { state: "implementation", branch: "feat/task-10", base: "a".repeat(40), nextAction: "verify exact head" }
};
const body = ["<!-- agent-task:v1 -->", "```json", JSON.stringify(task), "```", "<!-- /agent-task:v1 -->"].join("\n");
test("task metadata parsing and graph snapshots retain only canonical task records", () => {
    assert.deepEqual(parseTaskMetadata(body), { found: true, metadata: task });
    const snapshot = buildTaskGraphSnapshot({
        issues: [{ number: 10, title: "Task", state: "OPEN", body }],
        pullRequests: [
            { number: 12, title: "ordinary PR", state: "OPEN", body: "ordinary" },
            { number: 11, title: "task PR", state: "OPEN", body, draft: false, mergeable: true, headRef: "feat/task-10", headSha: "b".repeat(40), baseRef: "main", baseSha: "a".repeat(40) }
        ],
        targetBranchSha: "a".repeat(40)
    });
    assert.deepEqual(snapshot.issues.map(item => item.number), [10, 11]);
    assert.deepEqual(snapshot.pullRequests.map(item => item.number), [11, 12]);
    assert.equal(snapshot.targetBranchSha, "a".repeat(40));
});
test("branch snapshots preserve task ownership and real issue links", () => {
    const snapshot = buildBranchLifecycleSnapshot({
        repositoryFullName: "Afthen/bsme-reviewer",
        defaultBranch: "main",
        issues: [{ number: 10, title: "Task", state: "OPEN", body }],
        pullRequests: [{
                number: 11, state: "OPEN", mergedAt: null, headRef: "feat/task-10",
                headSha: "b".repeat(40), headRepo: "Afthen/bsme-reviewer",
                body: "Closes #10", closingIssueNumbers: [10]
            }]
    }, {
        branches: [{ name: "main", sha: "a".repeat(40) }, { name: "feat/task-10", sha: "b".repeat(40) }],
        comparisons: []
    });
    assert.deepEqual(snapshot.validIssueNumbers, [10]);
    assert.deepEqual(snapshot.issues[0].taskMetadata, task);
    assert.deepEqual(snapshot.pullRequests[0].linkedIssueNumbers, [10]);
});
test("event-tracked PR inventory starts at the repository adoption PR, not pre-adoption history", () => {
    const prs = [
        { number: 738, body: "<!-- authored-by:assistant -->", createdAt: "2026-12-20T00:00:00Z", mergedAt: "2026-12-20T01:00:00Z" },
        { number: 739, body: "<!-- authored-by:assistant -->", createdAt: "2026-12-21T10:00:00Z", mergedAt: "2026-12-21T11:00:00Z" },
        { number: 740, body: "<!-- authored-by:assistant -->", createdAt: "2026-12-21T12:00:00Z", mergedAt: "2026-12-21T13:00:00Z" },
        { number: 741, body: "<!-- authored-by:assistant -->", createdAt: "2026-12-21T14:00:00Z", mergedAt: null }
    ];
    assert.deepEqual([...trackedPullRequestNumbers([], prs)], [738, 739, 740, 741]);
    assert.deepEqual([...eventTrackedPullRequestNumbers([], prs)], [740, 741]);
    const linkedTask = { ...task, integration: { pullRequest: 739 } };
    const linkedBody = ["<!-- agent-task:v1 -->", "```json", JSON.stringify(linkedTask), "```", "<!-- /agent-task:v1 -->"].join("\n");
    assert.ok(trackedPullRequestNumbers([{ body: linkedBody }], prs).has(739));
    assert.deepEqual([...eventTrackedPullRequestNumbers([{ body: linkedBody }], prs)], [740, 741]);
});
test("comment and review pagination declares each GraphQL variable exactly once", () => {
    const repositoryQuery = buildCommentReviewPageQuery([
        { source: "issue", parentNumber: 145, kind: "issue_comment", cursor: "cursor-issue", page: 1 },
        { source: "pull_request", parentNumber: 411, kind: "pull_request_review", cursor: "cursor-review", page: 1 }
    ]);
    const declarations = repositoryQuery.match(/^query\(([^)]*)\)/)?.[1]?.split(",") || [];
    assert.equal(declarations.filter(item => item.startsWith("$owner:")).length, 1);
    assert.equal(declarations.filter(item => item.startsWith("$repo:")).length, 1);
    assert.equal(new Set(declarations).size, declarations.length);
    const threadQuery = buildCommentReviewPageQuery([
        { source: "thread", parentNumber: 411, kind: "pull_request_review_comment", threadId: "PRRT_123", cursor: "thread-cursor", page: 1 }
    ]);
    assert.doesNotMatch(threadQuery, /\$owner|\$repo/);
    assert.equal((threadQuery.match(/\$cursor0:String/g) || []).length, 1);
});
test("GraphQL workflow-run inventory always supplies repository variables", async () => {
    const headSha = "c".repeat(40);
    const runId = 123456;
    const issueTask = {
        ...task,
        integration: {
            pullRequest: 11,
            checks: [{ name: "BSME Reviewer Tests", runId, headSha }]
        }
    };
    const issueBody = ["<!-- agent-task:v1 -->", "```json", JSON.stringify(issueTask), "```", "<!-- /agent-task:v1 -->"].join("\n");
    let seenVariables;
    const graphql = async (_query, variables) => {
        seenVariables = variables;
        return {
            data: {
                repository: {
                    commit0: {
                        checkSuites: {
                            nodes: [{
                                    status: "COMPLETED",
                                    conclusion: "SUCCESS",
                                    createdAt: "2026-12-21T14:00:00Z",
                                    updatedAt: "2026-12-21T14:01:00Z",
                                    creator: { login: "github-actions" },
                                    workflowRun: {
                                        databaseId: runId,
                                        event: "pull_request",
                                        runAttempt: 1,
                                        createdAt: "2026-12-21T14:00:00Z",
                                        updatedAt: "2026-12-21T14:01:00Z",
                                        workflow: { databaseId: 9, name: "BSME Reviewer Tests" }
                                    }
                                }],
                            pageInfo: { hasNextPage: false, endCursor: null }
                        }
                    }
                },
                rateLimit: { remaining: 1000, resetAt: "2026-12-21T15:00:00Z", cost: 1 }
            }
        };
    };
    const runs = await captureWorkflowRuns(graphql, "Afthen", "bsme-reviewer", [{ number: 10, body: issueBody }], [], new Map(), new Map(), null, [], null, { workflowRunHits: 0, workflowRunMisses: 0 });
    assert.equal(seenVariables.owner, "Afthen");
    assert.equal(seenVariables.repo, "bsme-reviewer");
    assert.equal(seenVariables.sha0, headSha);
    assert.equal(runs.length, 1);
    assert.equal(runs[0].id, runId);
    assert.equal(runs[0].headSha, headSha);
    assert.equal(runs[0].conclusion, "success");
});
test("tracked PR detail capture paginates changed files and review threads independently", async () => {
    const calls = [];
    const rateLimits = [];
    const graphql = async (query, variables) => {
        calls.push({ query, variables });
        const page = calls.length;
        if (page === 1) {
            return {
                repository: {
                    pr0: {
                        number: 973,
                        files: {
                            nodes: Array.from({ length: 100 }, (_, index) => ({ path: "file-" + index + ".ts" })),
                            pageInfo: { hasNextPage: true, endCursor: "files-cursor-1" }
                        },
                        reviewThreads: {
                            nodes: Array.from({ length: 10 }, (_, index) => ({ id: "thread-" + index, isResolved: index % 3 === 0 })),
                            pageInfo: { hasNextPage: true, endCursor: "threads-cursor-1" }
                        }
                    }
                },
                rateLimit: { remaining: 900, resetAt: "2026-12-28T13:00:00Z", cost: 2 }
            };
        }
        if (page === 2) {
            return {
                repository: {
                    pr0: {
                        number: 973,
                        files: {
                            nodes: Array.from({ length: 20 }, (_, index) => ({ path: "file-" + (100 + index) + ".ts" })),
                            pageInfo: { hasNextPage: false, endCursor: null }
                        },
                        reviewThreads: {
                            nodes: Array.from({ length: 10 }, (_, index) => ({ id: "thread-" + (10 + index), isResolved: index % 2 === 0 })),
                            pageInfo: { hasNextPage: true, endCursor: "threads-cursor-2" }
                        }
                    }
                },
                rateLimit: { remaining: 898, resetAt: "2026-12-28T13:00:00Z", cost: 2 }
            };
        }
        return {
            repository: {
                pr0: {
                    number: 973,
                    reviewThreads: {
                        nodes: [
                            { id: "thread-20", isResolved: false },
                            { id: "thread-21", isResolved: true }
                        ],
                        pageInfo: { hasNextPage: false, endCursor: null }
                    }
                }
            },
            rateLimit: { remaining: 896, resetAt: "2026-12-28T13:00:00Z", cost: 1 }
        };
    };
    const details = await captureTrackedPullRequestDetails(graphql, "Afthen", "bsme-reviewer", [{ number: 973, changed_files: 120 }], rateLimits);
    const result = details.get(973);
    assert.equal(calls.length, 3);
    assert.equal(result.changedPaths.length, 120);
    assert.equal(new Set(result.changedPaths).size, 120);
    assert.equal(result.unresolvedThreads, 12);
    assert.equal(rateLimits.length, 3);
    assert.equal(calls[1].variables.fileCursor0, "files-cursor-1");
    assert.equal(calls[1].variables.threadCursor0, "threads-cursor-1");
    assert.equal(calls[2].variables.includeFiles0, false);
    assert.equal(calls[2].variables.includeThreads0, true);
    assert.match(calls[0].query, /files\(first:100, after:\$fileCursor0\) @include\(if:\$includeFiles0\)/);
    assert.match(calls[0].query, /reviewThreads\(first:10, after:\$threadCursor0\) @include\(if:\$includeThreads0\)/);
});
test("tracked PR detail pagination fails closed on missing and repeated cursors", async () => {
    const pr = [{ number: 974 }];
    await assert.rejects(() => captureTrackedPullRequestDetails(async () => ({
        repository: {
            pr0: {
                number: 974,
                files: { nodes: [], pageInfo: { hasNextPage: true, endCursor: null } },
                reviewThreads: { nodes: [], pageInfo: { hasNextPage: false, endCursor: null } }
            }
        }
    }), "Afthen", "bsme-reviewer", pr), /Changed-file pagination omitted its end cursor/);
    let calls = 0;
    await assert.rejects(() => captureTrackedPullRequestDetails(async () => {
        calls += 1;
        return {
            repository: {
                pr0: {
                    number: 974,
                    files: { nodes: [{ path: "page-" + calls + ".ts" }], pageInfo: { hasNextPage: true, endCursor: "repeat" } },
                    reviewThreads: { nodes: [], pageInfo: { hasNextPage: false, endCursor: null } }
                }
            }
        };
    }, "Afthen", "bsme-reviewer", pr), /Changed-file pagination repeated cursor/);
    assert.equal(calls, 2);
});
test("tracked PR detail pagination enforces a finite page ceiling", async () => {
    let calls = 0;
    await assert.rejects(() => captureTrackedPullRequestDetails(async () => {
        calls += 1;
        return {
            repository: {
                pr0: {
                    number: 975,
                    files: { nodes: [{ path: "page-" + calls + ".ts" }], pageInfo: { hasNextPage: true, endCursor: "cursor-" + calls } },
                    reviewThreads: { nodes: [], pageInfo: { hasNextPage: false, endCursor: null } }
                }
            }
        };
    }, "Afthen", "bsme-reviewer", [{ number: 975 }], [], 2), /exceeded 2 pages/);
    assert.equal(calls, 2);
});
test("tracked PR detail capture keeps pagination state independent across multiple PRs", async () => {
    const calls = [];
    const graphql = async (query, variables) => {
        calls.push({ query, variables });
        if (calls.length === 1) {
            return {
                repository: {
                    pr0: {
                        number: 973,
                        files: { nodes: [{ path: "a.ts" }], pageInfo: { hasNextPage: true, endCursor: "a-next" } },
                        reviewThreads: { nodes: [], pageInfo: { hasNextPage: false, endCursor: null } }
                    },
                    pr1: {
                        number: 974,
                        files: { nodes: [{ path: "b.ts" }], pageInfo: { hasNextPage: false, endCursor: null } },
                        reviewThreads: { nodes: [{ id: "thread-b", isResolved: true }], pageInfo: { hasNextPage: false, endCursor: null } }
                    }
                }
            };
        }
        return {
            repository: {
                pr0: {
                    number: 973,
                    files: { nodes: [{ path: "c.ts" }], pageInfo: { hasNextPage: false, endCursor: null } }
                }
            }
        };
    };
    const details = await captureTrackedPullRequestDetails(graphql, "Afthen", "bsme-reviewer", [{ number: 973, changed_files: 2 }, { number: 974, changed_files: 1 }]);
    assert.equal(calls.length, 2);
    assert.deepEqual(details.get(973).changedPaths, ["a.ts", "c.ts"]);
    assert.deepEqual(details.get(974).changedPaths, ["b.ts"]);
    assert.equal(calls[1].variables.fileCursor0, "a-next");
    assert.equal(calls[1].variables.includeThreads0, false);
    assert.match(calls[1].query, /pr0: pullRequest\(number:973\)/);
});
test("tracked PR detail capture rejects a complete-looking but truncated file count", async () => {
    await assert.rejects(() => captureTrackedPullRequestDetails(async () => ({
        repository: {
            pr0: {
                number: 976,
                files: { nodes: [{ path: "one.ts" }], pageInfo: { hasNextPage: false, endCursor: null } },
                reviewThreads: { nodes: [], pageInfo: { hasNextPage: false, endCursor: null } }
            }
        }
    }), "Afthen", "bsme-reviewer", [{ number: 976, changed_files: 2 }]), /captured 1 paths but the repository reports 2/);
});
