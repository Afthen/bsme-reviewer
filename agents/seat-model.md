# Agent Seat Model

## Purpose

Define stable logical identities for a role-fluid collective of disposable execution contexts and durable GitHub records.

## Identity hierarchy

- **Role ID:** optional capability/provenance tag (for example, auditor); not an exclusive work boundary or authority grant.
- **Seat ID:** stable named worker identity, such as auditor-01; identifies the participant across tasks and chat resets.
- **Chat:** replaceable working context; no durable authority or communication role.
- **Run ID:** unique bounded execution attempt; never reuse for a restart.
- **Issue ID:** durable assignment, discussion, collaboration, and work record.

Seat names and existing role IDs remain valid for continuity. A seat may work outside its historical role label. The same issue may involve any number of seats, and any seat may delegate to any suitable seat.

## Chat is disposable

The chat is not the seat's memory, task record, communication channel, or handoff destination. Every durable update goes directly to GitHub. The seat must not rely on prior ChatGPT messages or Project memory to resume work.

The user may reuse the chat by editing its first user message with a fresh bootstrap instruction or start a new chat for the same seat. Every reset/restart uses a new run ID; the stable seat ID stays constant.

## Collective collaboration

There are no role-owned silos or exclusive work queues. Any authorized seat may claim ready work, contribute across disciplines, review another seat's work, and delegate. The issue may name one directly responsible seat for accountability, but that seat does not gain exclusive ownership of the subject area.

Authority is determined by the authority contract and user instructions, not by role labels. See `governance/authority.md` and `directives/collective-collaboration.md`.

## Concurrency and write ownership

Concurrent runs require separate branches and worktrees/checkouts, immutable recorded base SHAs, and exclusive non-overlapping writable path leases. Multiple seats may inspect the same immutable revision. Two seats must never concurrently edit the same path or push to the same branch. Overlapping changes are serialized or explicitly partitioned; ambiguous ownership fails closed.

Path leases are issue-level coordination records, not technical locks. Re-check the latest issue state before editing and before pushing. Before integration, compare base/head, inspect changed-path overlap, and verify mergeability. Never overwrite another seat's commits.

## Seat lifecycle

Seats may be active, idle, waiting, blocked, or retired. Seat state is a GitHub projection and should be updated on the relevant issue/seat roster; a ChatGPT chat existing does not prove a seat is active.
