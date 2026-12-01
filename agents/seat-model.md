# Agent Seat Model

## Purpose

Define how stable agent seats map to disposable ChatGPT chats and durable GitHub records.

## Identity hierarchy

- **Role ID:** capability class, such as auditor.
- **Seat ID:** stable named slot, such as auditor-01 or auditor-03.
- **Chat:** replaceable working context used by the seat; no durable authority.
- **Run ID:** unique bounded execution attempt; never reuse for a restart.
- **Issue ID:** durable assignment, discussion, and work record.

One role can have many seats. A seat may be reused across multiple issues and many chats. Example seats: architect-01, engineer-01, auditor-01, auditor-02, auditor-03, researcher-01, integrator-01.

## Chat is disposable

The chat is not the seat's memory, task record, communication channel, or handoff destination. Every durable update goes directly to GitHub. The seat must not rely on prior ChatGPT messages or Project memory to resume work.

The user may reuse the chat by editing its first user message with a fresh bootstrap instruction. This creates a new active conversation path from the edited message; later replies may no longer be in that active path, though prior versions may remain accessible. A new chat for the same seat is an equally valid alternative.

## Run lifecycle and reset

A chat may contain multiple bounded runs, but every reset/restart uses a new run ID. The seat's stable ID stays constant. Before resetting an active run, the agent writes any necessary checkpoint, findings, progress, and next action directly to the GitHub issue. This is a GitHub write, not a message to ChatGPT.

The fresh context retrieves the issue and reconstructs its state. No chat-to-chat handoff is needed.

## Parallel operation

Each concurrently active seat has a unique seat ID and run ID. Concurrent implementation requires separate work branches/worktrees and exclusive writable ownership. Parallel auditors may inspect the same immutable target revision but should submit independent findings before reading other reports.

Project chats may reference each other. Use separate Projects for evaluations requiring strict memory/context isolation.

## Seat lifecycle

Seats may be active, idle, waiting, blocked, or retired. Seat state is a GitHub projection and should be updated on the relevant issue/seat roster; a ChatGPT chat existing does not prove a seat is active.
