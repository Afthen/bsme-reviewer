# Autonomous Hybrid Operating Model

## Status

Foundational architecture approved by the user on 2026-12-01: **hybrid organization, autonomous operation**. This document defines the operating model; implementation details remain subject to later verified decisions.

## Purpose

The AI Operating System is a persistent, general-purpose agent organization. BSME Reviewer is its first application, not the limit of its architecture. Organizational knowledge and coordination must survive independent agent executions, sessions, models, tools, and worktrees. No single agent instance is the system's memory or continuity mechanism.

## Hybrid organization

The organization has two complementary layers:

- **Persistent roles:** stable responsibilities, capability expectations, authority limits, and durable workstream ownership. Examples include architect, orchestrator, engineer, researcher, auditor, and integrator.
- **Dynamic execution instances:** short-lived or long-lived runs created to perform bounded work. Instances may be specialized, replicated for independent investigation, or retired when their work is complete.

A role is not a running process. One role may have zero, one, or many concurrent execution instances. Every instance has a unique run ID and explicit parent/delegation lineage.

Do not create a permanent role for every task. Spawn a temporary specialist when expertise is narrow, independent, or worth isolating. Promote recurring responsibilities into persistent roles only when repeated evidence justifies it.

## Autonomous operation

Agents may, within granted capability and authority, discover and propose work; initiate discussions; challenge assumptions; decompose and delegate bounded work; investigate, research, implement, test, and revise; maintain task state and handoffs; recover from interrupted work; and close work only when acceptance conditions are demonstrated.

Autonomy is not unlimited permission. Every action remains constrained by authority, scope, safety policy, budgets, and branch-separation invariants. An agent must stop before an action outside its authority and request approval.

## Default adversarial improvement posture

When no assigned work is actionable, agents default to bounded adversarial verification and system optimization rather than passive idleness. They seek counterexamples to invariants, probe failure/recovery and concurrency paths, audit assumptions and authority boundaries, and improve observability and self-verification. This posture is constrained by explicit authority, task scope, resource/iteration budgets, and approval gates. Work must have a demonstrable objective and completion condition; activity for its own sake is prohibited.

## Core logical services

1. **Identity and registry:** logical roles, capabilities, permissions, and lifecycle.
2. **Execution manager:** runs, parent-child delegation, leases, retries, and cancellation.
3. **Communication fabric:** structured messages between runs and persistent threads.
4. **Scheduler/orchestrator:** work selection, dependencies, parallelism, and stall detection.
5. **Memory service:** raw events, workstream state, verified findings, and decisions with provenance.
6. **Governance service:** authority, approval gates, conflict resolution, and policy precedence.
7. **Tool adapters:** GitHub and future external systems behind least-privilege interfaces.
8. **Observability and recovery:** state transitions, resource use, failures, retries, and resumable checkpoints.

These are logical boundaries, not a requirement to deploy separate software services immediately.

## Two-level coordination

Separate event handling from reasoning:

- **Dispatcher:** receives events, validates envelopes, deduplicates, records, routes, and acknowledges. It should be deterministic and should not make broad strategic decisions.
- **Orchestrator:** interprets organizational state, prioritizes work, assigns or spawns agents, resolves dependency conflicts, and escalates.

An agent may initiate a proposal or request directly. The dispatcher routes it; the orchestrator decides whether it creates work, requires review, or is simply recorded.

## Identity and provenance

A role_id identifies a capability/responsibility class (for example, auditor). An agent_id identifies a stable named seat (for example, auditor-01). A chat_session_id identifies one numbered ChatGPT conversation session used by that seat. A run_id identifies one bounded execution attempt. Messages and artifacts record these identities where applicable, plus parent run, model/runtime, tool context, timestamps, and source revisions.

GitHub's shared account identity is not proof of which logical seat authored a message. Agent ID is a declared seat identity, not cryptographic authentication. A trusted dispatcher can attest that a message passed through it, but cannot prove which underlying model generated content when credentials and runtime are shared.

## Organizational invariants

- **Continuity:** no critical knowledge exists only in transient agent context.
- **Identity:** role identity and execution identity are distinct.
- **Communication:** communication does not imply authorization or execution.
- **Authority:** permission comes from policy, not the sender's claimed role.
- **Evidence:** conclusions retain links to observations, tests, and source revisions.
- **Decision:** proposals, findings, and decisions are distinct; discussion alone never changes policy.
- **Isolation:** concurrent runs have explicit ownership and do not share mutable worktrees.
- **Bounded autonomy:** every autonomous loop has scope, resource limits, termination conditions, and escalation paths.
- **Recovery:** interrupted work resumes from durable checkpoints and idempotent operations, not reconstructed guesses.

## Work lifecycle

A work item moves through explicit states: proposed, triaged, ready, assigned, active, verifying, completed. Alternative states include rejected, cancelled, blocked, and waiting_external. Failed verification returns work to active with a recorded failure and next action.

A discussion thread may exist without a work item. A work item may reference several discussion threads. Do not conflate conversation lifecycle with task lifecycle.

## Autonomy boundaries

Default autonomous actions: read and inspect, research, discuss, draft plans, create bounded work items, create isolated implementation branches, implement within approved scope, run tests, open draft PRs, request reviews, and update AI-branch task/memory records.

Reserved approval actions: destructive or irreversible repository operations, changing access/security settings, changing governance or authority policy, spending beyond configured budgets, publishing or releasing, and merging when standing authorization or required verification is unclear.

Existing user instructions and repository playbooks remain binding. This document does not grant permission to bypass them.

## Evolution

First standardize the message contract, identity/run registry, authority boundaries, and durable event model. Then add routing and autonomous scheduling. Only after these foundations are testable should agents trigger one another without human mediation.
