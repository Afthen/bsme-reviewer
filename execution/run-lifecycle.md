# Agent Execution Lifecycle

## Purpose

Define a recoverable lifecycle for autonomous agent runs. A run is one bounded execution by a stable agent identity; it is not the identity itself, a conversation thread, an optional capability tag, or a task. Agents operate as peers and may work across disciplines.

## Run identity

Every run receives a unique run_id and records:

- stable agent_id and optional capability/provenance metadata;
- objective and authorized scope;
- parent_run_id and delegation/correlation IDs;
- start time and execution environment;
- model/runtime/tool provenance where available;
- resource and iteration budget;
- input checkpoint and source revisions;
- current status and durable output references;
- exact writable path/conflict-domain claims, isolated branch/worktree, and claim expiry/release state whenever repository files are mutated.

A run ID is never reused, including for retries. A retry is a new run linked to the failed run and the same logical work item.

## Lifecycle

A run follows:

created -> validated -> ready -> running -> checkpointing -> completed

Other states include rejected, waiting, blocked, cancelling, cancelled, failed, and expired. State transitions must be recorded as events. A run cannot mark itself completed while required verification or handoff is missing.

### Creation and validation

Before a run starts, validate the objective, scope, authority, required inputs, acceptance criteria, resource budget, deadline/lease, parent run, and output destination. Reject incomplete or unauthorized run requests rather than guessing missing authority.

Before any repository write, the run must also:

1. Read the canonical collaboration policy and current work-item/issue ledger.
2. Refresh the target branch and pin its exact immutable base SHA.
3. Inspect active path/conflict-domain claims, branch/PR state, dependencies, and recent activity.
4. Claim exact writable paths and conflict domains in the issue before editing; include agent/run identity, branch/worktree, base SHA, purpose, acceptance criteria, and lease/release condition.
5. Use an isolated branch or worktree for this run. Do not share a mutable worktree or push concurrently to another run's branch.
6. Fail closed if ownership is ambiguous, another active claim overlaps, or the target moves before the write. Resolve ownership or refresh and re-plan before proceeding.

Issue comments are a coordination ledger, not an atomic lock service. A path claim reduces collision risk but does not guarantee mutual exclusion against external actors. Use expected-head/compare-and-swap protection when updating refs; on rejection, stop and inspect the actual new head rather than retrying blindly.

### Running

The run performs only work within its task contract. It reports meaningful state changes and records external side effects. It must not claim that a tool action succeeded before receiving the tool result. **Communication is non-terminal:** posting an ACK, status update, progress note, finding, or checkpoint does not complete or pause the run. After each such message, continue the next concrete task action in the same active execution and local worktree/runtime. Stop only on verified completion, a genuine blocker/approval boundary, cancellation, or an explicit resource/lease limit. If the runtime permits persistent local execution, keep working there; if the platform forcibly ends the active execution, checkpoint the exact next action and resume under a new run ID. Never represent a ChatGPT turn as a perpetual background process.

Any agent may self-select an unowned task, collaborate with any other agent, delegate a bounded subtask to any willing agent, request or perform review, and temporarily coordinate or integrate. No permanent assignment owns these activities. Split concurrent implementation by disjoint writable paths/conflict domains; parallel read, research, review, and testing are unrestricted. Shared-file edits are serialized through explicit ownership transfer.

### Checkpointing

A checkpoint is written directly to the canonical GitHub issue or linked AI-branch record. It records current understanding, verified progress, modified artifacts, source revisions, tests run and outcomes, unresolved risks, next concrete action, and any required approvals. It must be sufficient for a new disposable chat context to resume without access to the original conversation.

For repository work, every checkpoint also records the current branch head, exact changed paths, active/released path claims, and whether the run has stopped writing. A handoff of a shared path is valid only after the outgoing writer stops editing, commits/publishes its final SHA, and explicitly releases the path; the incoming writer acknowledges and starts from that exact SHA.

### Completion

Completion requires acceptance criteria to be met, evidence to be attached, outputs to be persisted, work-item state updated, work claims released, and a handoff or closure record created. A ChatGPT final response is not a durable completion record. The completion state and evidence are written directly to GitHub.

### Failure and retry

Failure records the cause, partial side effects, artifacts left behind, recovery safety, and recommended next step. Retrying must be idempotent or explicitly reconcile prior side effects first. Never blindly repeat a non-idempotent action after an ambiguous timeout.

## Delegation contract

Any agent may delegate to any other agent, including across disciplines. Delegation is optional and peer-to-peer, not a job-title hierarchy. A child run receives a bounded task contract:

- objective and expected output;
- included and excluded scope;
- permitted tools/actions;
- prohibited actions;
- acceptance criteria;
- exact source revision and relevant context;
- resource/iteration/time limits;
- parent run and return destination;
- required checkpoint and handoff format;
- writable path/conflict-domain claims, isolated branch/worktree, and ownership-transfer requirements if repository mutation is involved.

A delegate may accept, decline, or propose a different decomposition. Further delegation is permitted only when the task contract allows it and within inherited scope, authority, and remaining resource budget. Delegation never grants authority the parent does not hold. The delegating run remains responsible for validating the handoff unless responsibility is explicitly transferred.

## Concurrency and integration

- Read access is unrestricted. Any agent may inspect, discuss, test, or review any work.
- Every concurrent mutating run uses its own isolated branch/worktree from a recorded immutable base SHA.
- One active writer per path and broader conflict domain. Claims include generated artifacts, manifests, lockfiles, directory/file transitions, renames, and shared configuration—not only ordinary source files.
- Disjoint write sets may progress concurrently. Overlapping or shared-file changes are serialized through explicit ownership transfer; never let two runs edit the same path concurrently.
- Before each write, refresh the claim and branch head. If the claim is stale or ambiguous, stop and reconcile before mutation.
- Integrate serially: only one integration operation may target a branch at a time. Refresh the target, inspect ancestry and complete changed-path/conflict-domain sets, and run a real mergeability/conflict preflight against the latest target immediately before integration.
- Recheck queued changes after every integration because the target has moved. A clean path-list comparison alone is not proof of mergeability.
- If a conflict or overlapping write is found, do not merge. Preserve both sides, freeze affected writes, assign one temporary reconciler, agree on the intended combined behavior, resolve explicitly, and rerun affected verification.
- Never force-push, rewrite another run's branch, use last-writer-wins, or merge unresolved conflict markers.
- A green check on a different SHA does not authorize integration; required verification must apply to the exact candidate head.

The operating invariant is that unresolved merge conflicts are never merged and another agent's work is never silently overwritten. GitHub issue comments are not atomic mutexes and external refs can move between checks, so no process can mathematically guarantee that a conflict will never arise. The enforceable response to any race is to abort, refresh, preserve work, and repeat the preflight—not to force the merge.

## Bounded autonomy

Each run has limits for delegation depth, child fan-out, wall-clock duration, tool calls, retries, and external resource consumption. Budgets are inherited and subdivided; a child cannot increase the parent budget. Exhaustion causes checkpoint-and-yield or escalation, not unbounded looping.

## Cancellation

Cancellation is a request to stop safely. The run should stop initiating new side effects, finish or roll back only actions known to be safe, checkpoint partial work, release leases, and report remaining risks. Never claim rollback unless verified.

## Recovery

A replacement run reads the latest valid checkpoint, revalidates current source revisions and authority, checks whether external actions completed despite missing acknowledgements, and then resumes or reconciles. It does not blindly replay the previous run's plan.

## Run/task/thread distinction

- A **run** is an execution attempt.
- An **agent** is a stable participant identity.
- A **capability profile** is optional descriptive metadata, not a work restriction.
- A **task** is durable work with objective, acceptance criteria, dependencies, and lifecycle.
- A **thread** is a discussion context.
- A **workstream** groups related tasks and decisions.

One task can have multiple runs and threads. A run can emit messages in multiple threads. A thread can discuss multiple related tasks, but task identity remains explicit.
