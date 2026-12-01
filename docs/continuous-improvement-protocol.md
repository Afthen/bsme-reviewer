# Continuous Improvement and Branching Protocol

This document defines the working protocol for long-running repository maintenance and review work on BSME Reviewer.

## Conversation continuity and user updates

- **Do not end an active conversation turn with a status-only reply.** A progress update is a checkpoint inside the work cycle, not its conclusion. After reporting a supported milestone, continue the next safe, actionable micro-task in the same active turn instead of stopping merely because a reply has been sent. Keep updates concise and occasional; do not narrate every tool call. Pause only when all remaining work is blocked, the user must make a decision, or the active execution environment genuinely cannot continue. This governs behavior while the conversation is active; it does not imply autonomous execution or background polling after the turn/session is no longer running.
- Treat the work as continuous across turns and branches. Use GitHub branches and this document as the durable source of project continuity.
- Do not send a closing or completion-style response merely because a tool call, test run, or individual task has finished.
- When CI is running, continue checking the relevant workflow runs until they reach a terminal state. Inspect logs for failures, fix them in the appropriate engineering branch, and rerun the relevant tests. Do not report a test as passed while it is still running.
- Continue the next agreed engineering priorities after a successful test run; do not stop at a status update.
- **Minimal chat keepalive:** the user wants brief, occasional chat updates so active work remains visible and the conversation stays active. Keep substantive findings, decisions, progress evidence, and handoffs in `conversation.md` and `TASKS.md`; chat is only a concise pointer, never the project log. When a blocking question is committed to `TASKS.md`, send a minimal chat message telling the user to check the Blocked section. Do not flood the chat with per-microtask narration.
- **Proportionate documentation:** keep plans and logs lean. Record only durable decisions, constraints, material findings, implementation changes, and verification; avoid repeated status narration or elaborate plans for routine micro-tasks. Prioritize implementation and tests over documentation volume.
- Do not merge PRs unless the user has explicitly authorized the merge. If merge authorization is absent, keep PRs open, continue the work, and ask a concrete question only when a meaningful decision cannot be made safely without the user.
- When a non-trivial question is necessary, add/update it under `Blocked` in `TASKS.md` and record the evidence, alternatives, consequences, and recommendation in `conversation.md`. Commit the task-board question using the standardized `QUESTION: <TASK-ID> — <short decision>` subject. The user answers Blocked questions by adding the answer to `## User task inbox`; match it to the blocker, apply it to the task/design record, remove the processed inbox line, and preserve the decision under Done or the relevant decision history.
- **Do not voluntarily end an active work cycle while actionable repository work remains.** A blocked task is recorded in the task board and must not halt independent work. If all safe work is blocked, preserve the exact decision request and wait for the next user interaction; do not imply that GitHub commits can wake this chat or run autonomous work between active turns.
- **Archive routing:** all substantive progress reports, findings, decisions, handoffs, and engineering-session messages belong in `conversation.md` on `ai/operating-system`. The task board is the source for task intake, user answers, status, dependencies, and blocking questions. Chat updates must remain minimal and refer to the relevant archive/task-board entry.
- **Standard blocking-question commit subject:** `QUESTION: <TASK-ID> — <short decision>`. The task ID must match the corresponding entry under the task board's **Blocked** section. Reserve `QUEUE: SYNC` for user-authored task-board refresh commits.
- **Conversation archive maintenance:** review `conversation.md` at every resumed work session and routinely condense/aggregate it after roughly 10 new substantive entries or 10,000 net new characters, whichever comes first, or sooner if repeated history obscures current work. Preserve active decisions, unresolved questions, architecture invariants, exact verification evidence, and unique technical findings. Aggregate duplicate/superseded progress narration; keep current state near the top and dated milestone detail below.
- **Task inbox hygiene:** `TASKS.md`'s `## User task inbox` is both the user task intake and the user's answer channel for questions under **Blocked**. Read it at every resumed session. After applying an answer or completing a task, remove its line and preserve the decision/completion under **Done** or the relevant design section with evidence/commit references. Partially completed items must remain in the inbox or be promoted into tracked task sections, never silently dropped.

- **Blocking-question discipline:** Do not stop the workstream when one branch or objective encounters a question. Continue all independent branches/objectives that can proceed safely. Gather unresolved decisions while working; record unresolved questions in `TASKS.md` and continue all independent work. Only when every remaining branch/objective is blocked should the work cycle wait for the user to add answers in `## User task inbox`; send only a minimal chat pointer to the Blocked entry. Do not ask questions whose answers are already established by project decisions or can be resolved by repository inspection.

## Mandatory conversation log

- Updating `conversation.md` on `ai/operating-system` is **mandatory for every substantive engineering session**. It is not optional, and PR descriptions, commit history, tool traces, or model memory do not replace it.
- Log material decisions and their rationale; current priorities and ownership; investigations and findings; implementation progress; branches, PRs, commits, and exact SHAs; targeted/full test commands and observed results; audit summaries; CI run IDs and terminal statuses; merges and post-merge verification; blockers, alternatives, and handoffs.
- Keep the log current throughout the session. Update it before switching to another objective/branch, handing work to Claude or another agent, asking the user a non-trivial question, or reporting a material milestone. Add a concise end-of-session handoff before pausing.
- The primary maintainer is responsible for ensuring the log is updated even when a parallel agent performs implementation. Parallel agents must provide sufficient handoff facts for the maintainer to record; they must not write to the archive branch unless explicitly assigned that task.
- The archive/task-board branch may retain inherited repository files and history from its original base. Its only archive-maintained files are `conversation.md` and `TASKS.md`; limit new branch-specific changes to those two files. Do not add/modify application code or other general documentation there, and never merge the branch.
- If a session has no material project changes or decisions, no entry is needed; otherwise, a session is not considered properly handed off until the log is updated.

## Branch isolation

- `ai/operating-system` is the canonical AI operating-system/control-plane branch and archive/task-board branch. It must never be merged into `main`. The branch may retain inherited files from its historical base. Its maintained control-plane files include `AGENTS.md`, `directives/`, `TASKS.md`, `conversation.md`, `decisions/`, and `handoffs/`: use the agent files for operating rules, the task board for intake/priorities/status/user answers, and the conversation archive for durable progress/findings/decisions/handoffs. Do not add product source or canonical product-domain documentation. This branch must never be merged into `main`.
- `pending-aggregates-quiz-bee` is a read-only handout branch. It must contain only the supplied PDF handouts. Never modify it, add notes, or merge it.
- All application, workflow, test, and repository documentation changes belong on separate engineering/documentation branches and their own PRs.
- Do not merge the AI operating-system/control-plane branch or the aggregates handout branch.
- Keep PR scopes focused. Do not mix unrelated refactors, CI changes, or documentation work merely to reduce the number of PRs.

## Testing, parallel verification, and merge cadence

- Run focused tests during implementation; do not spend iteration time repeatedly running the full suite.
- Before merging, every PR must receive a final full repository verification on its exact head SHA. Targeted tests run on each PR update; full verification runs on `main` pushes, when a non-draft PR is opened/reopened or marked ready for review, and via `workflow_dispatch` with `test_files` blank. After the final PR commit, dispatch **BSME Reviewer Tests** on that branch with a blank `test_files` input and verify the run head SHA equals the current PR head. Any later commit requires another final dispatch. The full job runs `npm run audit` and is the merge gate; intermediate PR `synchronize` events do not run the full suite.
- Independent PR branches may run their final full verification concurrently. Their runs are isolated by branch and must not be serialized behind one another.
- Merge a dependency-ready PR as soon as its own exact-head full verification is green. Preserve dependency order and re-check the remaining PRs' base/head diffs after each merge.
- Every merge triggers the normal full verification on `main`. Start/allow that run, but do not wait for it to finish before merging another independently verified PR. A pending main run is not a gate for a green PR.
- Monitor main-branch runs while the PR queue is being drained. If a main run reaches failure and indicates an integration regression or shared failure, pause affected merges and fix the root cause. Do not conceal or ignore failures.
- Once no more PRs remain to integrate, let the latest main full verification finish and confirm the final integrated state is green.
- After merging (only with explicit authorization), retain the main run as post-merge verification evidence; its completion is not a prerequisite for the next already-green PR.
- Preserve independent topic definitions and physical models. Share generic infrastructure only when behavior, units, assumptions, and contracts are demonstrably compatible.
- Record exact workflow run IDs, exact head SHAs, test counts, audit summaries, main-run status, and unresolved risks in `conversation.md`.

## Current reference branches

- Canonical AI operating system and conversation archive: [`ai/operating-system`](https://github.com/Afthen/bsme-reviewer/tree/ai/operating-system); never merge it into `main`.
- Legacy ref `conversation/continuous-improvement` is a frozen compatibility alias retained because the available repository integration cannot delete/rename refs. Do not use it for new work.
- Read-only handouts: branch `pending-aggregates-quiz-bee`; no PR is to be merged from it.


## User instructions are durable project input

- **Every user instruction must be captured, not just acknowledged.** This includes new requirements, corrections, priorities, ordering, exceptions, authorizations, constraints, preferences that affect product behavior, and repeated reminders.
- When the user repeats an instruction, treat that as evidence that the prior documentation or handoff failed. Correct the canonical source of truth and propagate the requirement; do not simply append another chat acknowledgement.
- During the same session, update `conversation.md` on the `ai/operating-system` archive branch with the instruction, rationale/context, scope, and affected workstreams.
- Update the relevant canonical documentation **directly on `main`**. Do not create a separate documentation branch or documentation-only PR. This rule applies even when the change spans several documentation files; commit the related documentation edits to main in a coherent sequence.
- Propagate applicable instructions to every affected active engineering branch/PR through its task notes, handoff, or PR description/comment. Respect branch ownership and isolation: do not silently modify another agent's implementation branch. Provide the owner an explicit handoff or coordinate a safe change where necessary.
- Re-read the changed documents and check for conflicts with existing invariants. If the user's instruction and a canonical document conflict, do not silently choose one: determine whether the document is stale from verified implementation and project history; if a genuine product/architecture decision remains, record a blocking question and continue independent work.
- Keep a propagation checklist in the conversation log until all affected documentation and active workstreams are accounted for. A rule is not considered institutionalized merely because it appears in chat or one location.
- **Documentation-only changes require no tests.** If a change also modifies executable code, test the code according to the normal targeted and final verification workflow.


## Recursive planning, task intake, and parallel execution

BSME Reviewer is a long-horizon project. Maintain a recursive/fractal plan at portfolio → workstream → milestone → task → micro-task levels. At every level, record the objective, deliverables, dependencies, status/owner, risks or unresolved decisions, and measurable exit criteria. Keep the next micro-task ready before finishing the current one; re-plan after material discoveries, completed milestones, scope changes, or new user instructions.

Always seek safe parallelism and staggered execution to avoid idle time. While targeted/full tests, PR verification, reviews, or deployments run, advance independent audits, source inspection, planning, benchmark analysis, documentation, or work on non-conflicting branches. Never violate the user's priority order, dependency graph, branch ownership, or file-level isolation. When verification completes, immediately re-evaluate the queue and return to the highest-priority actionable work.

The shared user task board is `TASKS.md` on `ai/operating-system`. At the start of every resumed work session, inspect this board and current branch/PR/CI state. Keep user requests, priority, statuses, blockers, dependencies, and completion evidence current. Use the board's status vocabulary (INBOX, READY, IN PROGRESS, WAITING / VERIFYING, BLOCKED, DONE, DEFERRED); preserve completed history.

**Inbox polling boundary (strict):** inspect `## User task inbox` at the start of every resumed session and immediately after completing **every micro-task or task**, even if the larger task/phase is unfinished and even if targeted/full tests or CI are still running. Do not wait for a task, phase, test, workflow, or PR to finish. `QUEUE: SYNC` is an urgent signal to inspect the inbox as soon as the currently executing atomic micro-task is complete; do not start another micro-task first. After reading, process any answer/task immediately, update the board/archive, and re-plan the next micro-task. If a test is running, leave it running and switch to independent newly queued work where safe. GitHub commits cannot wake this chat agent or enable continuous background polling between active work cycles; do not promise between-turn polling.

A task is not complete merely because code was written or a PR was opened. Record exact commit/PR and required targeted/full verification, benchmark, audit, and deployment evidence. Keep completed tasks visible on the board rather than deleting them.
