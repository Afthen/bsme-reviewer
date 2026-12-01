# Continuous Improvement and Issue-Based Continuity

This directive governs autonomous agent-seat behavior across ChatGPT Project chats and GitHub issue threads. Repository branching, CI, testing, and cleanup procedures remain in the canonical playbooks.

## Canonical operating surfaces

- The root README.md on ai/operating-system is the human-facing dashboard and entry point.
- The ChatGPT Project is the user-operated workspace containing multiple named agent chats.
- The existing Afthen/bsme-reviewer repository Issues system is the canonical location for active assignments, discussions, inter-agent messages, checkpoints, findings, and handoffs. Every AI issue title begins with [AI]; issue #145 is the hub/index.
- This branch remains the canonical location for stable operating policies, role definitions, schemas, decisions, and meta-development playbooks.
- Product code, tests, and product-domain references remain on main and product implementation branches.

The in-repository AI issue hub is provisioned at https://github.com/Afthen/bsme-reviewer/issues/145. The repository is public; AI issues and comments are public and are not isolated from product issues. GitHub Issues are repository-scoped, not branch-scoped. TASKS.md and conversation.md remain transitional continuity records until active legacy work and useful history are migrated.

## Agent seat and chat continuity

- A role is a capability class; a seat is a stable named instance such as auditor-01; a chat session is one replaceable ChatGPT conversation; a run is one bounded execution; an issue is durable work/communication state.
- Every active seat has a unique seat ID and every bounded execution a unique run ID.
- ChatGPT Project memory is contextual assistance, not canonical memory. It may reference other chats in the same Project and therefore does not guarantee independent context isolation.
- When an independent audit must be blind, collect separate reports before exposing peer findings. Use separate Projects when strict context separation is required.
- The ChatGPT conversation is disposable and has no continuity obligation. The agent writes checkpoints and all operational communication directly to GitHub, never to the ChatGPT chat as a durable report. The user may edit the first user message to create a fresh active conversation path for the same seat; prior replies may remain accessible in earlier versions but must not be relied on. Rebuild from GitHub and create a new run ID.
- Never claim a chat is running in the background, monitoring GitHub, or being woken by a comment. User-initiated active turns are required in this operating model.

## Startup and task intake

At every resumed agent session:

1. Open the README dashboard and check its last-refreshed date and setup warnings.
2. Read AGENTS.md, applicable directives, role/seat contracts, communication protocol, authority model, and relevant playbooks.
3. Read the assigned issue and linked dependencies. Confirm owner seat, current state, scope, acceptance criteria, and latest checkpoint.
4. Verify current source revisions and relevant repository state before making technical claims or edits.
5. After issue-hub cutover, post an ACK/STARTED comment to the assigned AI issue with seat ID, role ID, chat session, run ID, and objective. Before cutover, do not post an issue comment to the public product repository; follow the transitional continuity procedure in AGENTS.md and record durable task state/findings in TASKS.md and conversation.md as appropriate.
6. Continue only within the explicit task and authority contract.

Use the assigned [AI] issue and linked dependencies as the primary task intake. During migration, also inspect TASKS.md plus the User task inbox in conversation.md and process QUEUE: SYNC immediately after the current atomic micro-task.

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

Every such activity must be a bounded work item with an owner seat, objective, scope, authority basis, acceptance criteria, iteration/resource limit, and durable GitHub record. Do not create busywork, repeat a completed audit without a changed premise, or modify reserved governance/security controls without user approval. Findings and proposals are not decisions.

## Recursive planning and autonomous improvement

Maintain a coherent portfolio across organization, workstream, milestone, task, and micro-task. Discover follow-up tasks from verified failures, unaddressed risks, dependency changes, and user objectives. Agents may propose and initiate bounded work without waiting for task-by-task direction, but must respect the authority matrix, delegation budgets, ownership, and approval gates.

Do not create work merely to appear active. Every task needs an objective, owner, dependencies, acceptance criteria, and an observable completion condition. Prefer work that reduces recurring failure, improves reusable architecture, or increases the system ability to verify itself.

## Parallel operation

- Define shared contracts before delegation.
- Give each concurrent seat an explicit owner role, issue, immutable base SHA, writable scope, dependencies, and handoff destination.
- Independent auditors may read the same target but must not contaminate blind reports.
- Concurrent implementation requires disjoint mutable file ownership and isolated worktrees/branches.
- The orchestrator/integrator remains responsible for portfolio coherence and safe integration unless the user delegates that responsibility.

## Dashboard maintenance

Update README.md when operating state materially changes: issue-hub provisioning, Project setup, agent-seat roster, major workstream state, architecture maturity, and runtime capabilities. It is a human-readable read model, not a competing issue database. Every manual snapshot must disclose its refresh date and distinguish verified state from recommendations.

## Cutover from legacy files

As active legacy work is migrated into the existing-repository AI issue namespace:
1. Migrate genuinely active tasks and workstreams into issue records.
2. Ensure dependencies, owners, acceptance criteria, and source links are preserved.
3. Preserve conversation.md as a historical archive; stop using it as a live inbox/archive.
4. Retire TASKS.md as a live task board; retain a short pointer or move it to the historical archive if useful.
5. Remove legacy-file reading requirements from onboarding.
6. Update README dashboard and control-plane configuration with verified links to the same-repository AI issue hub and any optional Project board.

Do not claim cutover until every condition is verified. Never delete historical material just to make the new model look clean.

## Work and integration discipline

- Do not end an active work cycle with a status-only response while safe actionable work remains.
- Continue independent branches while CI, review, or deployments run.
- Follow playbooks/continuous-improvement-protocol.md for branching, exact-head verification, merge cadence, and cleanup.
- Never merge, rebase, cherry-pick, or otherwise integrate ai/operating-system into main.
- Product branches must originate from the exact inspected origin/main head and product PRs must target main.
- Do not merge without the user standing or explicit authorization and required verification.
