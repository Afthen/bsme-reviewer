# Open Agent Collective Operating Model

## Status

Foundational architecture updated on 2026-12-01 by the user's direction: **open collective collaboration with non-overlapping concurrent writes**. Existing role and seat names remain as optional capability/provenance metadata, not silos.

## Purpose

The AI Operating System is a persistent, general-purpose agent collective. BSME Reviewer is its first application, not the limit of its architecture. Organizational knowledge and coordination must survive independent agent executions, sessions, models, tools, and worktrees. No single agent instance is the system's memory or continuity mechanism.

## Open collective

Every authorized agent context may contribute across the full work lifecycle: discover and claim work, discuss, challenge, plan, research, design, implement, test, review, delegate, coordinate, and integrate. No role, seat label, or capability profile owns an exclusive domain, work queue, or review gate.

Historical role IDs may remain optional capability/provenance metadata and help discover relevant experience. They do not grant authority or restrict participation. Tasks may have any number of contributors or remain unclaimed; accountability is recorded through issue state, exact path claims, run provenance, and handoffs—not an exclusive seat owner. Delegation is open to any willing agent context, subject to explicit scope and authority.

## Autonomous operation

Agents may, within granted capability and authority, discover and propose work; initiate discussions; challenge assumptions; decompose and delegate bounded work; investigate, research, implement, test, and revise; maintain task state and handoffs; recover from interrupted work; and close work only when acceptance conditions are demonstrated.

Autonomy is not unlimited permission. Every action remains constrained by authority, scope, safety policy, budgets, and branch-separation invariants. An agent must stop before an action outside its authority and request approval.

## Collective concurrency invariant

The invariant is not that merge conflicts are impossible. The invariant is that concurrent runs do not write to the same mutable branch/ref or overlapping writable paths.

- Each implementation run uses its own isolated branch and worktree/checkout from a recorded immutable base SHA.
- Each issue records intended writable paths and an exclusive path lease before edits. This is coordination metadata, not a technical lock.
- Disjoint path sets may proceed concurrently. Read-only work may overlap against immutable revisions.
- Overlapping edits are serialized or partitioned only along explicit, stable boundaries.
- Before integration, compare the current target with the recorded base, inspect the full diff and changed paths, and verify mergeability.
- Ambiguous ownership or base state fails closed. Never overwrite another run's work.

A clean merge must be verified from Git state; it must never be assumed from role assignment or good intentions. See `directives/collective-collaboration.md`.

## Default adversarial improvement posture

When no assigned work is actionable, agents default to bounded adversarial verification and system optimization rather than passive idleness. They seek counterexamples to invariants, probe failure/recovery and concurrency paths, audit assumptions and authority boundaries, and improve observability and self-verification. This posture is constrained by explicit authority, task scope, resource/iteration budgets, and approval gates. Work must have a demonstrable objective and completion condition; activity for its own sake is prohibited.

## Core logical services

1. **Identity and registry:** self-generated agent/run identities, optional capability tags, universal action-specific authority, and lifecycle.
2. **Execution manager:** runs, parent-child delegation, leases, retries, and cancellation.
3. **Communication fabric:** structured messages between runs and persistent threads.
4. **Scheduler/collective coordination:** work selection, dependencies, write-set availability, and stall detection.
5. **Memory service:** raw events, workstream state, verified findings, and decisions with provenance.
6. **Governance service:** authority, approval gates, conflict resolution, and policy precedence.
7. **Tool adapters:** GitHub and future external systems behind least-privilege interfaces.
8. **Observability and recovery:** state transitions, resource use, failures, retries, and resumable checkpoints.

These are logical boundaries, not a requirement to deploy separate software services immediately.

## Identity and provenance

A role_id is optional legacy capability/provenance metadata (for example, auditor). An agent_id identifies a contributing agent context and may be self-generated; stable reuse is optional. A chat_session_id optionally identifies a disposable ChatGPT conversation. A run_id identifies one bounded execution attempt. Messages and artifacts record these identities where applicable, plus parent run, model/runtime, tool context, timestamps, and source revisions.

GitHub's shared account identity is not proof of which declared agent context authored a message. Agent ID is a declared context identity, not cryptographic authentication. A trusted dispatcher can attest that a message passed through it, but cannot prove which underlying model generated content when credentials and runtime are shared.

## Organizational invariants

- **Continuity:** no critical knowledge exists only in transient agent context.
- **Identity:** agent identity and execution identity are distinct; capability tags are optional and non-exclusive.
- **Communication:** communication does not imply authorization or execution.
- **Authority:** permission comes from policy, not the sender's claimed role.
- **Evidence:** conclusions retain links to observations, tests, and source revisions.
- **Decision:** proposals, findings, and decisions are distinct; discussion alone never changes policy.
- **Isolation:** concurrent runs have isolated mutable workspaces and non-overlapping write leases.
- **Bounded autonomy:** every autonomous loop has scope, resource limits, termination conditions, and escalation paths.
- **Recovery:** interrupted work resumes from durable checkpoints and idempotent operations, not reconstructed guesses.

## Work lifecycle

A work item moves through explicit states: proposed, triaged, ready, active, verifying, completed. Alternative states include rejected, cancelled, blocked, and waiting_external. Any agent may claim or contribute to ready work; a task may remain unclaimed and no exclusive owner is required. Record contributors and exact writable-path claims separately. Discussion and work-item lifecycles remain distinct.

## Autonomy boundaries

Default autonomous actions: read and inspect, research, discuss, draft plans, create bounded work items, create isolated implementation branches, implement within approved scope, run tests, open draft PRs, request reviews, and update AI-branch task/memory records.

Reserved approval actions: destructive or irreversible repository operations, changing access/security settings, changing governance or authority policy, spending beyond configured budgets, publishing or releasing, and merging when standing authorization or required verification is unclear.

Existing user instructions and repository playbooks remain binding. This document does not grant permission to bypass them.

## Evolution

First standardize the message contract, identity/run registry, authority boundaries, durable event model, and issue-level write leases. Then add routing and autonomous scheduling. Only after these foundations are testable should agents trigger one another without human mediation.
