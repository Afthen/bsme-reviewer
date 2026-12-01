# Agent Identity and Seat Model

## Purpose

Define stable identity and recoverable execution without using roles as organizational silos.

## Identity hierarchy

- **Agent ID:** stable named identity for a participating agent, such as `engineer-01` or `auditor-02`. Existing IDs remain valid; new seats may use a neutral `agent-NN` identity.
- **Role/capability profile:** optional self-description of strengths, interests, and prior experience. It is metadata for discovery and provenance, not a permission boundary, assignment restriction, or exclusive ownership claim.
- **Chat:** replaceable working context used by an agent; no durable authority.
- **Run ID:** unique bounded execution attempt; never reuse for a restart.
- **Issue ID:** durable assignment, discussion, collaboration, and work record.

An agent may change disciplines from task to task without changing its stable identity. Multiple agents may contribute to any workstream. No task belongs to a role by default.

## Open collaboration

Any agent may:
- discover and self-select an unowned task;
- propose, accept, or decline a task;
- contribute research, architecture, implementation, testing, review, or integration regardless of its profile;
- delegate a bounded subtask to any other agent;
- request review or a second opinion from any agent;
- coordinate an integration or take over coordination by an explicit handoff.

Delegation and contribution do not transfer approval authority. The delegator remains responsible for checking the handoff unless responsibility is explicitly transferred. All runs inherit the parent's authority and resource limits.

## Chat is disposable

The chat is not the agent's memory, task record, communication channel, or handoff destination. Every durable update goes directly to GitHub. The user may reuse a chat by editing its first user message or start a replacement chat. A new run ID is required after a reset; the stable agent ID remains.

## Conflict-free concurrency

- Read access is open; writable ownership is exclusive per path and conflict domain for the duration of a lease.
- Before editing, inspect the issue ledger and active reservations, then record agent ID, run ID, exact base SHA, branch/worktree, exact writable paths, lease, and task.
- Work on isolated branches/worktrees. Never have two active writers for the same path, generated artifact, manifest, or rename/delete conflict domain.
- Disjoint write sets may proceed concurrently. Shared-file work is serialized through explicit ownership transfer with the latest commit SHA.
- Before integration, compare the branch with the latest target, inspect the complete changed-path set, and run a merge-conflict preflight. Integrate serially; never use last-writer-wins or overwrite another agent's work.
- If overlap or a conflict is found, stop before merge. Preserve both changes, select one temporary reconciler, resolve explicitly, and rerun affected tests.
- GitHub comments are not an atomic lock primitive. If simultaneous claims or stale reservations make ownership ambiguous, do not write until the claims are reconciled. A reservation is coordination evidence, not a technical lock.

The objective is to prevent merge conflicts by construction and detect collisions before integration. No process can guarantee that an external actor will never create an overlapping change; the mandatory invariant is that an unresolved conflict is never merged or silently overwritten.

## Seat lifecycle

Agent identities may be active, idle, waiting, blocked, or retired. Status is a GitHub projection, not proof that a chat is running. Multiple agents may work on one issue when their write sets are disjoint or their work is read/review-only.
