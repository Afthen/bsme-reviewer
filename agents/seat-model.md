# Agent Seat Model

## Purpose

Define how a human-operated ChatGPT Project maps named chats to the persistent organizational roles in the AI Operating System.

## Identity hierarchy

- **Role ID:** capability class from agents/registry.yaml, such as auditor.
- **Seat ID:** stable named slot within a role, such as auditor-01 or auditor-03.
- **Chat session:** one ChatGPT conversation used by the seat. Number sessions sequentially for that seat.
- **Run ID:** unique identifier for one bounded execution attempt.
- **Issue ID:** durable work/discussion record in the configured AI control-plane issue repository.

A seat is a user-managed logical identity, not a separate ChatGPT account and not a cryptographically authenticated GitHub author. All seats may publish through the same GitHub user/app connection.

## Naming

Use lowercase IDs: role-NN, with a zero-padded integer sequence. Examples:
- architect-01
- engineer-01
- auditor-01
- auditor-02
- auditor-03
- researcher-01
- integrator-01

Chat titles should be human-readable: Role NN — short objective. When a chat is replaced, increment its session number but keep the seat ID if the user intends the same logical seat to continue.

## Lifecycle

Seats may be:
- proposed: named but not yet initialized;
- active: currently assigned and supervised;
- idle: available for work;
- waiting: blocked on dependency or external event;
- retired: no longer used, with final issue handoff preserved.

A seat is not required to be permanently occupied by one chat. Long-lived seats may outlast many chat sessions.

## Concurrency

Every concurrently active seat must have a distinct seat ID and run ID. Before parallel execution, specify whether the work is:
- independent read-only investigation;
- shared task with one accountable owner and reviewers;
- separate implementation tasks with explicit file/branch ownership.

Two seats must never edit overlapping mutable files without an explicit integration contract. Blind auditors must submit initial findings before seeing peer reports.

## Continuity

When a chat is replaced:
1. The old chat writes a complete checkpoint to its active issue.
2. The new chat starts with the same seat ID and next session number.
3. The new chat retrieves current instructions and issue history.
4. The new run validates source revision and existing side effects before continuing.
5. The issue is updated with the replacement run ID and handoff acknowledgement.

Do not use ChatGPT chat titles, message order, or the shared GitHub username as the only identity record. The issue thread records seat ID and run ID explicitly.
