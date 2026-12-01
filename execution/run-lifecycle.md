# Agent Execution Lifecycle

## Purpose

Define a recoverable lifecycle for autonomous agent runs. A run is one bounded execution by a logical agent role; it is not the role itself, a conversation thread, or a task.

## Run identity

Every run receives a unique run_id and records:

- agent_id and profile/registry version;
- objective and authorized scope;
- parent_run_id and delegation/correlation IDs;
- start time and execution environment;
- model/runtime/tool provenance where available;
- resource and iteration budget;
- input checkpoint and source revisions;
- current status and durable output references.

A run ID is never reused, including for retries. A retry is a new run linked to the failed run and the same logical work item.

## Lifecycle

A run follows:

created -> validated -> ready -> running -> checkpointing -> completed

Other states include rejected, waiting, blocked, cancelling, cancelled, failed, and expired. State transitions must be recorded as events. A run cannot mark itself completed while required verification or handoff is missing.

### Creation and validation

Before a run starts, validate the objective, scope, authority, required inputs, acceptance criteria, resource budget, deadline/lease, parent run, and output destination. Reject incomplete or unauthorized run requests rather than guessing missing authority.

### Running

The run performs only work within its task contract. It reports meaningful state changes and records external side effects. It must not claim that a tool action succeeded before receiving the tool result. **Communication is non-terminal:** posting an ACK, status update, progress note, finding, or checkpoint does not complete or pause the run. After each such message, continue the next concrete task action in the same active execution and local worktree/runtime. Stop only on verified completion, a genuine blocker/approval boundary, cancellation, or an explicit resource/lease limit. If the runtime permits persistent local execution, keep working there; if the platform forcibly ends the active execution, checkpoint the exact next action and resume under a new run ID. Never represent a ChatGPT turn as a perpetual background process.

### Checkpointing

A checkpoint is written directly to the canonical GitHub issue or linked AI-branch record. It records current understanding, verified progress, modified artifacts, source revisions, tests run and outcomes, unresolved risks, next concrete action, and any required approvals. It must be sufficient for a new disposable chat context to resume without access to the original conversation.

### Completion

Completion requires acceptance criteria to be met, evidence to be attached, outputs to be persisted, work-item state updated, and a handoff or closure record created. A ChatGPT final response is not a durable completion record. The completion state and evidence are written directly to GitHub.

### Failure and retry

Failure records the cause, partial side effects, artifacts left behind, recovery safety, and recommended next step. Retrying must be idempotent or explicitly reconcile prior side effects first. Never blindly repeat a non-idempotent action after an ambiguous timeout.

## Delegation contract

Every child run receives a bounded task contract:

- objective and expected output;
- included and excluded scope;
- permitted tools/actions;
- prohibited actions;
- acceptance criteria;
- source revision and relevant context;
- resource/iteration/time limits;
- parent run and return destination;
- required checkpoint and handoff format.

The parent retains responsibility for integration and validation unless authority is explicitly transferred. A child cannot expand its own scope or pass on authority it does not possess.

## Open delegation and conflict-free concurrency

Any agent may self-select work, delegate to any other agent, request review from any agent, or coordinate a task. Role/capability profiles are descriptive, not permission gates. Delegation passes only the authority and resource budget already held by the parent; reserved user approvals and security constraints remain action-specific.

Read access is unrestricted. Concurrent writes require isolated branches/worktrees and non-overlapping path/conflict-domain reservations against exact base SHAs. Shared-file changes are serialized through explicit ownership transfer. Before integration, refresh the target and run a changed-path/merge-conflict preflight; integrate serially. If overlap or conflict is detected, stop before merge and assign one explicit reconciler. Never overwrite, force-push, or use last-writer-wins. GitHub issue comments are not an atomic lock, so simultaneous or stale reservations fail closed until reconciled.

The scheduler tracks leases so abandoned runs can be detected. Expired leases do not imply that work is safe to repeat; inspect the last checkpoint and side effects first. See [Open Collaboration and Conflict-Free Integration](../collaboration/open-collaboration.md).

## Bounded autonomy

Each run has limits for delegation depth, child fan-out, wall-clock duration, tool calls, retries, and external resource consumption. Budgets are inherited and subdivided; a child cannot increase the parent budget. Exhaustion causes checkpoint-and-yield or escalation, not unbounded looping.

## Cancellation

Cancellation is a request to stop safely. The run should stop initiating new side effects, finish or roll back only actions known to be safe, checkpoint partial work, release leases, and report remaining risks. Never claim rollback unless verified.

## Recovery

A replacement run reads the latest valid checkpoint, revalidates current source revisions and authority, checks whether external actions completed despite missing acknowledgements, and then resumes or reconciles. It does not blindly replay the previous run's plan.

## Run/task/thread distinction

- A **run** is an execution attempt.
- A **task** is durable work with objective, acceptance criteria, dependencies, and lifecycle.
- A **thread** is a discussion context.
- A **workstream** groups related tasks and decisions.

One task can have multiple runs and threads. A run can emit messages in multiple threads. A thread can discuss multiple related tasks, but task identity remains explicit.
