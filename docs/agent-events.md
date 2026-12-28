# Agent event metadata

## Purpose

Task metadata describes the intended work item. Event metadata describes a specific source-native occurrence in that work's lifecycle. They are separate contracts: issue numbers, PR numbers, branch names, run IDs, and task IDs must not be treated as interchangeable identities.

The repository uses a shared event metadata format adapted for BSME Reviewer. Its universal rules live in `CORE_RULES.md`; this document records only the repository-specific adoption and implementation paths.

## Sources of truth

- GitHub issue and PR creation/update/merge timestamps are authoritative event times.
- GitHub Actions supplies workflow run IDs and run timestamps.
- A request/task ID identifies the bounded work item; execution and event IDs identify a particular attempt and occurrence.
- Commit trailers carry task/execution/event correlation for commits created after the repository's event-trailer activation boundary.
- No manually invented timestamp or agent identity may replace a source-native GitHub timestamp or controller-owned field.

## Versioned records

Issue and PR bodies may carry a top-level `agent-event:v1` or `agent-event:v2` block. The block contains one fenced JSON object and must be validated against the committed metadata parser. New schema-v3 records omit manually authored `occurredAt` and `recordedAt`; source-native GitHub timestamps remain authoritative.

Recognized commit trailers include `Task-Id`, `Execution-Id`, `Event-Id`, `Run-Id`, and repository-qualified `Run-Reference`. Do not add an agent identifier. A local `Run-Id` must resolve to a workflow run in this repository. A run from another repository uses `Run-Reference: owner/repo#id` and the corresponding schema-v3 `runCorrelation` object.

## Audit and adoption boundary

The event audit is a read-only diagnostic. Historical records created before the BSME adoption PR's source-native merge timestamp are not retroactively rewritten or treated as proof of current compliance. The final operational-adoption PR is #740; its source-native merge record establishes the boundary. PR #739 is the bootstrap tranche and is intentionally outside the active event-trailer policy. Later assistant-authored work is checked against the event contract and commit-trailer policy.

The event-audit scope is independent of task-graph linkage. A task issue may reference an older PR so the task graph can inspect its integration state; that reference must not pull the historical PR into the post-activation event audit. Only assistant-authored PRs created or merged after the activation timestamp, plus the activation PR itself, are event-audited.

Historical exceptions must never be copied from another repository. Any future BSME remediation must be individually owner-authorized, tied to the exact immutable PR/commit SHA, and documented without rewriting source history. The current remediation manifest is intentionally empty.

## Implementation

- `scripts/agent-event-metadata.cjs` and `scripts/agent-event-metadata.v2.cjs`: parse and validate versioned metadata.
- `scripts/agent-event-audit.cjs`: validate source-native issue, PR, comment, review, workflow, and commit evidence.
- `scripts/github-task-snapshot.cjs`: capture read-only repository evidence.
- `scripts/validate-agent-task-graph.cjs`: run task-graph validation and surface event-audit diagnostics as warnings rather than blocking unrelated product integration.
- `.github/workflows/agent-task-graph-core.yml`: execute the audit with bounded API budgets and resumable checkpoints.

The audit treats a top-level `authored-by:assistant` marker as an explicit inclusion signal requiring event metadata, regardless of the GitHub account used to publish the record. It accepts the generic marker or a typed marker whose kind is a non-empty lowercase ASCII slug (`a-z`, `0-9`, and hyphen), such as `task-record`, `pr-description`, `canonical-status`, or `correspondence`. The marker is not authentication or proof of who acted, and its absence does not establish human authorship. Source-native timestamps and task/execution/event correlation remain the evidence. The marker classifier has a Lean reference model and finite differential conformance vectors against the production JavaScript function; this is bounded correspondence evidence, not a universal proof of the surrounding audit.


## Separation of task-graph retention and event-audit scope

The task graph may retain historical issues and pull requests when they are needed to understand dependencies, closing relationships, or integration state. That retention does not make every linked historical record part of the active event-audit population. Event-audit eligibility is determined independently from the BSME activation boundary and source-native creation/merge records. A pre-activation PR referenced by a post-activation issue remains available to task-graph reasoning but is not retroactively required to carry post-activation event metadata.

The BSME activation boundary is the source-native merge record for PR #740. PR #739 is bootstrap history. Do not import exception lists or remediation records from unrelated projects. The BSME remediation manifest remains empty unless a future exact-record remediation is separately authorized and documented.

## Post-CI audit coalescing

The branch-lifecycle post-CI caller is a separate trigger from the repository-wide scheduled/push/create/delete audit. It waits for the required BSME workflows on one exact PR head:

- `BSME Reviewer Tests` is always required.
- `UI Quality` is required when the complete changed-path set intersects the UI-quality contract.
- `Browser Performance Baseline` is required when the complete changed-path set intersects the browser-performance contract.
- `Spatial Diagram Visual Verification` is required when the complete changed-path set intersects its own workflow path contract, including topic `index.js` files, spatial topic modules, spatial runtime modules, and visual fixtures.

The caller rejects non-PR workflow runs, missing PR associations, closed PRs, stale head SHAs, failed or incomplete required runs, and older attempts superseded by a later attempt. It checks the complete changed-file list and latest workflow runs for the exact source SHA, including the spatial-visual workflow when its path filter matches. A successful immutable successful check-run marker keyed by PR number, PR head SHA, and trusted validator SHA coalesces duplicate completions. The audit publishes an immutable completion check on the exact PR head only after the reusable audit succeeds. Its external ID binds the PR number, PR head SHA, and trusted validator SHA. Preflight checks for that exact successful check before dispatching another snapshot. Skipped, deferred, failed, or stale workflow runs do not create a marker. The marker requires only scoped `checks:write`; it does not require cache writes, PR comments, labels, or repository-content writes.

The reusable audit receives only the permissions needed by its snapshot/cache path. The preflight remains read-only; cache-write permission is scoped to the audit and marker jobs. The post-CI audit is supplemental repository-wide evidence and must not become a required application check that blocks unrelated product PRs.

## Rate budgets and recovery

Task-graph and branch-lifecycle snapshots use bounded REST/GraphQL pagination, explicit rate-limit classification, finite retry/wait budgets, resumable checkpoints, and immutable evidence caches. A deferred snapshot is not a partial success: it must report the budget/reset reason, preserve the exact source/event identity and completed-page checkpoint, and resume only against that same identity. Cache entries are derived evidence, never authoritative GitHub state; they are immutable, repository-scoped, bounded, and validated against their source keys.
