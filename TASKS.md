# Continuous Improvement Task Board

This file is the user-facing task inbox and shared execution board for long-horizon BSME Reviewer work.

**Edit this file on `conversation/continuous-improvement` to add, reprioritize, clarify, or review tasks.** Keep task descriptions concise; attach detailed requirements or source links where useful. The integration lead maintains statuses, dependencies, verification, and completion notes.

## Status definitions

- **INBOX** — newly added by the user; not yet decomposed or scheduled.
- **READY** — understood, documented, and eligible to start.
- **IN PROGRESS** — actively being worked on.
- **WAITING / VERIFYING** — implementation is paused while targeted/full tests, CI, review, or external work completes.
- **BLOCKED** — cannot proceed without a decision, missing input, or resolved dependency; state the exact blocker.
- **DONE** — completed and verified; include the commit/PR and verification evidence.
- **DEFERRED** — intentionally postponed; preserve the reason and revisit condition.

## User task inbox

<!-- Add new tasks below. Use stable IDs such as CI-001. Do not delete completed entries; move them to the appropriate section. -->

_No new user-submitted tasks._

## Ready / planned

- **CI-001 — Complete the outstanding engineering branches and PRs.** Respect the user's established priority order (1, 2, 5, 4, 3); workstreams may be staggered or parallelized when dependencies allow. Do not start quiz-bee content work while any other active branch/PR is doing implementation or waiting for targeted/full verification. Re-read the README and relevant canonical docs before each workstream.
- **CI-002 — Whole-app performance program.** After the higher-priority unmerged/unproven branches are resolved, profile and optimize startup, loading, generation/derivation, storage, rendering, and mobile interaction. Measure before/after; do not assume one benchmark represents whole-app speed.
- **CI-003 — Cohesive study-mode architecture.** Design a unified learning flow that can mesh problem generation and MCQ, plus a multi-step equation-selection mode (choose equations without solving). Preserve quick student control over modes, lessons, scope, and configuration. Prepare a concise blocking-decision set only after independent work has progressed as far as possible.
- **CI-004 — Quiz-bee material.** In genuinely free time only (all other active branches/PRs are waiting for targeted or full verification), process the quiz-bee source material into appropriate MCQ and, subject to CI-003's architecture, problem-generation content.

## In progress

- **CI-005 — MCQ mastery snapshot optimization.** Merged as PR #82 / commit `359f282ba4faa851f7314dcff9760a22e61b23d9`. Targeted and full tests passed on exact PR head; performance workflow passed. Post-merge main verification/deployment should be checked to terminal state.

## Waiting / verifying

- Check post-merge main CI and Pages deployment for commit `359f282ba4faa851f7314dcff9760a22e61b23d9`.
- Continue monitoring all active engineering branches/PRs according to the user's priority order. Keep useful non-conflicting work moving while CI runs.

## Blocked

_None currently recorded._

## Done

- **CI-006 — Establish application CPU baselines.** PR #81 merged as `31496e2f33179052b74e71154bb35f89dfcaeb4b`; exact-head targeted/full and performance workflows passed.
- **CI-007 — MCQ batch mastery snapshot optimization.** PR #82 merged as `359f282ba4faa851f7314dcff9760a22e61b23d9`. On the 56-bank / 1,855-question synthetic benchmark, batch selection improved from ~2,081 ms to ~3.45 ms; combined all-bank summary from ~2,143 ms to ~1.63 ms. Exact-head targeted/full verification and performance workflow passed before merge.

## Planning and execution rules

1. Maintain a recursive, fractal plan: portfolio → workstream → milestone → task → micro-task. Every level should have an objective, deliverables, dependencies, owner/status, risks or decision points, and a measurable completion condition.
2. Re-plan after meaningful discoveries, scope changes, completed milestones, or new user instructions. Keep a short next-action queue so the next micro-task is ready before current work finishes.
3. Parallelize and stagger independent work. While any test suite or PR verification runs, use the time for non-conflicting planning, source audits, documentation, benchmark analysis, or work on independent branches. Do not idle waiting for CI. Respect dependencies and avoid concurrent edits to the same files/branch.
4. User's priority order and explicit constraints override convenience. Quiz-bee work is idle-time work only, as specified above.
5. A task is not DONE merely because code was written or a PR was opened. Record exact commit/PR, targeted and full verification state, performance evidence where relevant, and deployment state where applicable.
6. Re-read README and the relevant canonical documentation before starting and when handing off each substantial workstream. If documentation appears wrong or conflicts with established requirements, treat it as a blocking decision; do not silently redefine project intent.
7. Record new user instructions and decisions in `conversation.md` on this branch and update canonical docs directly on `main`. Documentation-only changes require no tests and must not use a separate docs branch or PR.
8. Keep completed work visible in this board; do not erase history. Update status and next actions as work progresses.

## User task-board signal

When the user commits task-board changes, use this exact commit subject:

`QUEUE: SYNC`

Treat that commit subject as an explicit signal to re-read the latest task board and incorporate its changes at the next available work-cycle boundary. Also inspect the task board at the start of each resumed work session, even if that subject was not used.

**Execution limitation:** GitHub commits do not independently wake or notify this chat agent. I can inspect and act on the commit when a conversation/work cycle is active; I cannot promise continuous background polling or immediate reaction between turns. The signal makes the intended handoff unambiguous once the next work cycle begins.
