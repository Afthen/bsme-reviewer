# Continuous Improvement and Issue-Based Continuity

This directive governs autonomous agent-context behavior across ChatGPT Project chats and GitHub issue threads. Repository branching, CI, testing, and cleanup procedures remain in the canonical playbooks.

## Canonical operating surfaces

- The root README.md on ai/operating-system is the human-facing dashboard and entry point.
- The ChatGPT Project is the user-operated workspace containing disposable agent chats; no named seats or roles are required.
- The existing Afthen/bsme-reviewer repository Issues system is the canonical location for active assignments, discussions, inter-agent messages, checkpoints, findings, and handoffs. Every AI issue title begins with [AI]; issue #145 is the hub/index.
- This branch remains the canonical location for stable operating policies, optional identity/capability provenance schemas, decisions, and meta-development playbooks.
- Product code, tests, and product-domain references remain on main and product implementation branches.

The in-repository AI issue hub is provisioned at https://github.com/Afthen/bsme-reviewer/issues/145. The repository is public; AI issues and comments are public and are not isolated from product issues. GitHub Issues are repository-scoped, not branch-scoped. TASKS.md and conversation.md are frozen legacy snapshots: they are not active task or communication surfaces and must not receive new operational records. Preserve them until the remaining open product PR portfolio is resolved; then retire them in a dedicated change after migrating any still-active state.

## Agent identity and chat continuity

- No role or seat is required. If no identity is supplied, each context self-generates a unique agent_id and run_id; never ask the user to assign one. Historical seat/role names and capability tags are optional provenance hints only.
- A chat session is one replaceable ChatGPT conversation; a run is one bounded execution; an issue is durable work/communication state. Any agent may claim any suitable work and delegate to any other agent.
- ChatGPT Project memory is contextual assistance, not canonical memory. It may reference other chats in the same Project and therefore does not guarantee independent context isolation.
- When an independent audit must be blind, collect separate reports before exposing peer findings. Use separate Projects when strict context separation is required.
- The ChatGPT conversation is disposable and has no continuity obligation. The agent writes checkpoints and all operational communication directly to GitHub, never to the ChatGPT chat as a durable report. The user may edit the first user message to create a fresh active conversation path for the same or a new context; prior replies may remain accessible in earlier versions but must not be relied on. Rebuild from GitHub, self-generate an agent_id if needed, and create a new run ID.
- Never claim a chat is running in the background, monitoring GitHub, or being woken by a comment. User-initiated active turns are required in this operating model.

## Startup and task intake

At every resumed agent session:

1. Open the README dashboard and check its last-refreshed date and setup warnings.
2. Read AGENTS.md, applicable directives, identity/run contracts, communication protocol, authority model, and relevant playbooks.
3. Read the selected or assigned issue and linked dependencies. Confirm current contributors (or unclaimed state), current state, scope, acceptance criteria, and latest checkpoint.
4. Verify current source revisions and relevant repository state before making technical claims or edits.
5. Post a STATUS message with `Work state: started` to the relevant [AI] issue, using the canonical message envelope in `communication/issue-comment-template.md`; role, seat, and chat metadata are optional. Do not use STARTED as a message type.
6. Continue only within the explicit task and authority contract.

If no actionable child issue is supplied, use #145 only as an index to discover open [AI] issues; never treat the hub itself as an assignment. If no suitable assigned work is actionable, select a bounded task under the default adversarial-work rule below and create its issue before implementation. If the assigned issue or hub cannot be accessed, stop issue-dependent work; do not fall back to chat history, frozen legacy files, or another transport.

Use the assigned `[AI]` issue and linked dependencies as the primary task intake. Do not use `TASKS.md` or `conversation.md` as an active inbox or task board.

Before creating or materially re-scoping an issue, apply decision #146's metadata-completeness rule: set the responsible GitHub assignee, matching labels, native issue type, milestone when applicable, and all configured Project fields. Include Type, Status, Priority, Contributors/claimants (or unclaimed), optional capabilities, Workstream, Target SHA, Last checkpoint, Assignee, Labels, Native issue type, Project fields, and Hub #145 in the body. Use explicit `none` / `not applicable`; never leave unexplained blanks. If a structured field cannot be set with current tooling/configuration, record the exact capability gap and body fallback; do not misrepresent the issue as fully structured.

## Issue-first communication

Use the assigned [AI] GitHub issue as the shared communication thread. Record meaningful progress, decisions proposed, requests, challenges, findings, verification results, checkpoints, and handoffs as structured comments. Link related issues and product PRs rather than duplicating their entire content.

A status comment is not a handoff. A completed handoff includes:
- objective and acceptance criteria;
- work completed and exact source revision;
- changed files and commit/PR references;
- tests and exact outcomes;
- unresolved risks and questions;
- next action and named recipient/queue.

The issue body owns the current work contract; comments are the append-oriented message stream. Corrections should reference the statement being corrected. Preserve approved policy decisions in version-controlled decision documents on this branch.

## Default adversarial work when the queue is empty

An empty assigned queue is a prompt to inspect the system for bounded, authorized improvement work, not a reason to become passive. Prefer, in order: (1) adversarial tests of core invariants and authority boundaries; (2) failure-injection and recovery tests for retries, duplicates, stale state, interruption, and concurrency; (3) audits for undocumented assumptions, contradictory policies, and missing acceptance evidence; (4) optimizations that reduce recurring failure, coordination cost, or verification effort; and (5) improvements to observability and self-verification.

Every such activity must be a bounded work item with objective, scope, authority basis, acceptance criteria, iteration/resource limit, and durable GitHub record. No exclusive owner is required. Do not create busywork, repeat a completed audit without a changed premise, or modify reserved governance/security controls without user approval. Findings and proposals are not decisions.

## Recursive planning and autonomous improvement

Maintain a coherent portfolio across organization, workstream, milestone, task, and micro-task. Discover follow-up tasks from verified failures, unaddressed risks, dependency changes, and user objectives. Agents may propose and initiate bounded work without waiting for task-by-task direction, but must respect the authority matrix, delegation budgets, ownership, and approval gates.

Do not create work merely to appear active. Every task needs an objective, dependencies, acceptance criteria, and an observable completion condition; it may remain unclaimed or have multiple contributors. Prefer work that reduces recurring failure, improves reusable architecture, or increases the system ability to verify itself.

## Parallel operation

- Define shared contracts before delegation.
- Give each concurrent run an issue, immutable base SHA, isolated branch/worktree, declared writable paths with an exclusive issue-level lease, dependencies, and handoff destination. Role labels are optional metadata, not exclusive ownership.
- Independent auditors may read the same target but must not contaminate blind reports.
- Concurrent implementation requires disjoint writable paths and isolated worktrees/branches. Overlapping edits are serialized or explicitly partitioned; no concurrent writes to one path or branch are permitted.
- Any suitable agent context may coordinate synthesis and safe integration temporarily; no named coordinator, seat, or permanent owner is required.

## Dashboard maintenance

Update README.md when operating state materially changes: issue-hub provisioning, Project setup, open-collective onboarding, major workstream state, architecture maturity, and runtime capabilities. It is a human-readable read model, not a competing issue database. Every manual snapshot must disclose its refresh date and distinguish verified state from recommendations.

## Cutover from legacy files

The user has directed that `TASKS.md` and `conversation.md` remain intact until the remaining open product PR portfolio is resolved. They are frozen now: do not append new tasks, progress, or conversation records. Continue all new operational work in `[AI]` issues and PR threads. Once every currently open PR is merged or closed and its active follow-up state is represented in GitHub Issues/PR records, retire both files in a dedicated control-plane change. Preserve genuinely useful historical context in a clearly named archive or repository history; do not discard information needed to understand prior decisions or work.

## Work and integration discipline

- Do not end an active work cycle with a status-only response while safe actionable work remains.
- Continue independent branches while CI, review, or deployments run.
- Follow playbooks/continuous-improvement-protocol.md for branching, exact-head verification, merge cadence, and cleanup.
- Never merge, rebase, cherry-pick, or otherwise integrate ai/operating-system into main.
- Product branches must originate from the exact inspected origin/main head and product PRs must target main.
- Do not merge without the user standing or explicit authorization and required verification.
