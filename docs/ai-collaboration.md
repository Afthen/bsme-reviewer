# Parallel AI Agent Collaboration

This document defines how an external AI coding agent (including Claude) collaborates with the primary maintainer on BSME Reviewer. GitHub is the shared source of truth; each agent owns isolated work and integration remains deliberate.

## Roles

- **Primary maintainer / integration lead:** owns product direction, architectural coherence, task allocation, cross-branch integration, final verification, and merge decisions.
- **Parallel agent:** independently investigates, implements, tests, documents, and submits a narrowly scoped change on its own branch. It must report evidence and unresolved risks rather than assuming its work is correct.
- **User / product owner:** resolves genuine product or architectural decisions that cannot be settled from repository evidence.

The parallel agent is a contributor, not a second integration lead. It must not silently redefine project direction or merge its own work.

## First-contact protocol

At the start of its own work session, the parallel agent must introduce itself in its first user-visible response as an external parallel coding agent (for example, “Claude — BSME Reviewer parallel agent”). It must state:

- The assigned task ID and bounded scope.
- The exact base branch and base SHA it inspected.
- The dedicated working branch it created or will use.
- The intended deliverable and how it will report verification and blockers.

Do not treat a greeting in a separate AI chat as a handoff to the integration lead. The durable handoff is the agent's PR description or concise PR comment, containing the branch, SHAs, changed files, decisions, test/audit results, CI run IDs, risks, and blockers.


## Mandatory conversation-log continuity

- The `conversation/continuous-improvement` branch is the durable session log/task-board branch. It may retain inherited repository files/history from its original base, but new archive/task-board changes are limited to `conversation.md` and `TASKS.md`. Updating `conversation.md` is **mandatory for every substantive engineering session**; the maintainer keeps `TASKS.md` current for intake, user answers to Blocked questions, priorities, statuses, and blockers. The user requests project communication be routed through these files rather than the ChatGPT chat interface. Neither file can be replaced by PR descriptions, commits, or model memory.
- The primary maintainer / integration lead is accountable for writing and maintaining the log. A parallel agent must provide complete handoff facts (decisions, rationale, findings, files, branches, PRs, exact SHAs, tests/audits, CI run IDs/statuses, risks, blockers) so the maintainer can record them in `conversation.md` and update `TASKS.md` as appropriate.
- Keep the log current during work, especially before switching objectives, handing off, asking the user a non-trivial question, or pausing. Record material decisions, progress, validation, merges, and next steps.
- Never add source code or general documentation to the archive/task-board branch; its archive-maintained files are `conversation.md` and `TASKS.md`; inherited repository files may remain from its historical base. Never merge that branch. The integration lead is the sole routine writer to both files: parallel agents must not independently edit or commit to them. Agents report handoff facts in their own PR description/comment; the integration lead records them in `conversation.md` and updates `TASKS.md`. Only write to the archive/task-board branch if the user explicitly assigns that action.
- A substantive session is not considered handed off until its conversation-log entry is committed.

## Before starting any task

1. Fetch the latest `main` and inspect the current repository state.
2. Inspect all open pull requests, their head/base branches, changed files, dependency stacks, and latest CI status. Read relevant PR descriptions and diffs; do not rely on branch names alone.
3. Inspect `docs/continuous-improvement-protocol.md`, `docs/engineering-philosophy.md`, `docs/architecture.md`, `docs/development.md`, and the affected subsystem documentation.
4. Check the archive/task-board branch `conversation/continuous-improvement` for current priorities and decisions. Parallel agents must not commit to it or merge it. New archive/task-board changes are limited to `conversation.md` and `TASKS.md`; inherited repository files may remain from the historical base, and the maintainer owns updates to both.
5. Check whether the proposed objective is already implemented, in progress, covered by an open PR, or dependent on an unmerged stack. Do not duplicate active work.

If an objective overlaps an active PR, do not edit the same files or build a competing implementation. Choose a genuinely independent objective or perform a read-only audit that helps the maintainer.

## Branch and ownership rules

- Create a dedicated branch from the appropriate, explicitly identified base. Use a unique prefix such as `claude/` or `agent/` and a descriptive task name.
- Never work directly on `main`, the conversation archive branch, or the read-only `pending-aggregates-quiz-bee` handout branch.
- Never share a writable branch with another agent. Do not edit files owned by another active branch unless the maintainer explicitly coordinates the handoff.
- Keep each branch and PR focused on one coherent objective. Do not bundle unrelated cleanup, refactors, or speculative improvements.
- Preserve dependency ancestry when working on a stacked PR. State the exact base branch and base SHA in the handoff.
- Do not force-push, rewrite another agent's history, close another agent's PR, retarget another agent's PR, or merge any PR.
- Commit with Conventional Commits. Open a draft PR to `main` when the change is independently reviewable; if it intentionally depends on another unmerged PR, target the correct dependency branch and explain the stack.


### Merged-branch cleanup

Delete a merged source branch promptly only after verifying that its changes landed on the intended target and that no open pull request uses it as a head or base and no remaining stacked branch depends on its unmerged commits. A closed PR is not sufficient evidence: stacked PRs may have merged into a dependency branch rather than `main`. Retain protected archive/handout branches and designated long-lived branches. If connected GitHub tooling cannot delete refs, record the exact safe-to-delete branch names for manual cleanup; never claim a branch was pruned unless deletion is confirmed.

## Engineering requirements

The repository's Engineering Philosophy is binding. In particular:

- Prioritize coherent, general-purpose models that scale forward across new topics, equations, units, and workflows.
- Do not preserve obsolete interfaces or data shapes merely for backwards compatibility. Make deliberate migrations where persisted data requires them.
- Fix root causes and shared contracts, not symptoms or topic-specific exceptions.
- Keep one canonical source of truth; do not hand-edit generated registries.
- Keep physical ground truth independent of the solver.
- Preserve genuinely distinct physical assumptions and topic models.
- Do not optimize without reproducible measurements.
- Do not weaken, skip, rename, or delete meaningful tests to obtain a green result.
- Do not claim tests, audits, browser checks, or CI passed unless the result was actually observed.

Design and investigate before coding. Follow any task-specific authorization and planning requirements already established in the repository. If the task is not clearly authorized for implementation, provide a plan and wait.

## Test and verification workflow

1. During implementation, run only the narrowest relevant tests. Do not repeatedly run the full suite while iterating.
2. Add regression tests for the root cause and affected contracts.
3. Targeted tests run on every PR update. Full verification runs on `main` pushes, non-draft PR opened/reopened or ready-for-review events, and explicit blank-input `workflow_dispatch`. After the final PR commit, dispatch **BSME Reviewer Tests** on that branch with `test_files` blank, verify its head SHA exactly matches the PR head, and wait for `npm run audit` plus all audits to pass. If another commit follows, dispatch full verification again before merging.
4. Independent PR branches may run full verification simultaneously. Do not wait for a `main` full-verification run to finish before merging another PR whose own exact-head full run is green.
5. Merge each dependency-ready green PR promptly, preserving stack ancestry and re-checking all remaining PR diffs after each merge. Each merge starts the normal `main` full-verification workflow; monitor it, but pending status does not block another independently green PR.
6. If a main run later fails and indicates a regression or shared failure, pause affected merges and investigate. Once the PR queue is drained, let the latest main verification finish and confirm the integrated state is green.
7. If a PR's full verification fails, return to targeted iteration, fix the root cause, and rerun full verification after the fixes.
8. Inspect the final diff for accidental changes, generated artifacts, unrelated edits, and documentation drift.
9. Re-read the README, Engineering Philosophy, Development Workflow, and affected subsystem documentation immediately before committing.
10. Inspect CI for the exact final head SHA. Continue monitoring in-progress workflows until terminal; do not report pending checks as passed.
11. A green CI run on an unmerged PR validates that branch; the integration queue can continue without waiting for prior main runs, but final main verification remains required after the queue is drained.

Use Node.js 24 or the version required by the current repository configuration. Do not assume an old local environment matches CI.

## Blocking questions and parallel progress

- First resolve questions from source code, tests, existing documentation, prior decisions, and open PR discussions.
- If one objective is blocked by a genuine user decision, record the exact question and continue every independent objective that can safely proceed.
- Do not stop the overall workstream until every remaining objective is blocked. Only then send the user one grouped, categorized set of questions with evidence, alternatives, consequences, and a recommendation for each.
- Do not repeatedly ask questions already answered by repository documentation or established decisions.
- Never guess at a product decision simply to keep moving; isolate the blocked scope and continue elsewhere.

## Handoff requirements

Every completed or paused task must leave a durable handoff in its PR description or a concise comment. Include:

1. Objective and scope; what is deliberately out of scope.
2. Branch name, base branch, base SHA, head SHA, and PR URL (if opened).
3. Files changed and the reason for each meaningful change.
4. Root cause and design decisions, including alternatives rejected.
5. Exact targeted test commands and observed results.
6. Full-suite and audit commands/results, or an explicit statement that they were not run and why.
7. CI workflow/run IDs and final status for the exact head SHA.
8. Known limitations, risks, unverified behavior, and follow-up work.
9. Any genuine blocking questions, with evidence and a recommendation.

Do not report only "done" or "tests pass." The maintainer must be able to review the work without reconstructing the agent's session.

## Integration and merge boundary

The primary maintainer reviews the diff, verifies the branch against current project direction, resolves conflicts, checks dependencies, and decides when a PR is genuinely complete. Only the maintainer performs integration and merges, subject to the user's standing authorization and the repository's merge protocol. After an authorized merge, run full verification and repository audit on the resulting `main` state before declaring an integration milestone.

## Suggested task allocation

Good parallel assignments are independent audits, isolated topic/system migrations, self-contained regression investigations, documentation audits, and bounded features with clear file ownership.

Poor assignments are simultaneous edits to shared core engines, broad architecture rewrites, duplicate implementations of an open PR, or tasks whose requirements are still unresolved.

Prefer a durable, independently reviewable deliverable over spending the agent's available session time on repeated status messages.


## User-instruction capture and propagation

Every user instruction is a durable project requirement candidate. When the user gives a new instruction, correction, priority/order, exception, authorization, clarification, or repeats a requirement, the integration lead must:

1. Record it in `conversation.md` on `conversation/continuous-improvement` during the same session.
2. Update the canonical project documentation directly on `main`; do not create a separate documentation branch or documentation-only PR.
3. Propagate applicable requirements to every affected active engineering branch/PR task brief or handoff. Branch owners must acknowledge and follow them; do not silently overwrite another agent's branch.
4. Record which docs and workstreams were updated, and which remain pending, in the conversation log.

A repeated instruction is a documentation/process defect to repair, not merely a reminder to acknowledge. Documentation-only edits require no tests; executable changes remain subject to normal verification. See the Continuous Improvement and Branch Protocol for the authoritative rule.


### Documentation-only exception to branch isolation

The integration lead applies documentation-only changes directly to `main`, as required by the user. This is the sole exception to the general rule above against working directly on `main`. Parallel implementation agents must continue using isolated implementation branches and must not independently commit to `main`. If an agent identifies a documentation correction, it should provide the exact proposed change to the integration lead for direct-to-main application. Do not create documentation-only branches or PRs.


## Recursive planning and zero-idle execution

This is a long-horizon project. Maintain a recursive, fractal plan at four levels: portfolio → workstream → milestone → task → micro-task. Every level must identify its objective, deliverables, dependencies, risks/decision points, current status, and measurable completion condition. Keep the next micro-task ready before the current one finishes, and re-plan after material discoveries, scope changes, completed milestones, or new user instructions.

Always seek safe parallelism and staggered execution. While targeted or full tests, CI, reviews, or deployments are running, advance independent work: inspect other branches, audit source and documentation, plan dependent milestones, analyze benchmark results, or work on non-conflicting files/branches. Avoid idle waiting, but never violate dependency ordering or create conflicting concurrent edits.

At the start of each resumed work session, inspect the user task board at `conversation/continuous-improvement:TASKS.md`, then check branch/PR/CI state before choosing the next micro-task. The board is the shared source of truth for user-submitted work, priorities, statuses, dependencies, and completion evidence. Keep it current as work moves through INBOX, READY, IN PROGRESS, WAITING / VERIFYING, BLOCKED, DONE, or DEFERRED.

The user may commit task-board changes with the exact subject `QUEUE: SYNC`. Treat this as an explicit request to re-read and incorporate the latest board at the next available work-cycle boundary. Also inspect the board whenever resuming work even without that subject. GitHub commits do not wake this chat agent: no continuous background polling or immediate between-turn reaction is available, so process the signal when the next work cycle becomes active.

A task is DONE only when its stated completion criteria and required verification are satisfied. Record exact commits/PRs, test outcomes, benchmark evidence, and deployment status as applicable. Preserve completed task history rather than deleting it.
