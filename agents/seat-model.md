# Agent Identity and Execution Model

> **Current rule:** no seat or role assignment is required. Every new context self-generates an agent_id and run_id if none is supplied; never ask the user to provide one. Historical seat names are optional aliases.

## Identity

- **Agent ID:** unique identifier for a contributing context. Self-generate one when none is supplied; stable reuse is optional.
- **Run ID:** unique bounded execution attempt; never reuse after restart.
- **Chat session:** optional replaceable context identifier; not durable memory or communication transport.
- **Capabilities:** optional self-described tags used to discover useful expertise, never permission boundaries.
- **Role ID:** optional legacy/provenance metadata only. It is not required and does not imply exclusive ownership, authority, or work allocation.
- **Issue ID:** durable assignment, discussion, coordination, and work record.

No agent is confined to a discipline or needs a named seat. Agents may freely collaborate, delegate, investigate, implement, test, review, challenge, and integrate wherever authorized and useful.

## Chat is disposable

The chat is not organizational memory, task record, communication channel, or handoff destination. Every durable update goes directly to GitHub. The agent must not rely on prior ChatGPT messages or Project memory to resume work.

## Run lifecycle and reset

Every reset/restart uses a new run ID. Before resetting an active run, record necessary checkpoint, findings, progress, path claims, and next action directly on the GitHub issue. A fresh context retrieves the issue and reconstructs its state.

## Concurrent operation

Every implementation run uses its own branch/worktree. Exact writable paths must be claimed in the coordinating issue before edits; only one active run may hold a write claim for a given path. Multiple agents may read, review, test, and suggest patches concurrently. Shared-path writes and integration are serialized. Never share a mutable worktree or push concurrently to a shared branch.

Parallel independent reviews may inspect the same immutable target SHA and report independently when blind review is required. Project chats may reference each other; use separate Projects only when strict blind isolation is needed.

## Lifecycle

Agent contexts/runs may be active, idle, waiting, blocked, or retired. State is recorded in GitHub issues. A chat existing does not prove a run is active.
