# Collective Agent Collaboration Policy

## Decision

The organization is a **role-fluid collective**, not a collection of siloed departments. Every authorized agent seat may inspect, discuss, challenge, plan, research, implement, test, review, delegate, and integrate work wherever it has the relevant capability and authority. No seat owns an exclusive domain merely because its historical role label says architect, engineer, researcher, auditor, integrator, or orchestrator.

Role IDs remain lightweight capability and provenance metadata. They are not permission boundaries, exclusive work queues, or reasons to refuse useful work. Seats may self-select work, help another seat, delegate to any suitable seat, and form temporary collaborations. The user may still assign a directly responsible seat for accountability and escalation; this does not create a silo.

## Non-negotiable invariant: no concurrent write collisions

The goal is not to assume merge conflicts cannot occur. The goal is to design concurrency so two agents never independently mutate the same shared Git ref or overlapping writable file set at the same time, and to detect conflicts before integration.

1. **Shared checkout/ref is never a concurrent workspace.** Each implementation run uses its own branch and worktree (or equivalent isolated checkout) from an explicitly recorded base SHA. Never have two runs push to the same branch concurrently.
2. **Declare write intent before editing.** Before modifying files, record the target branch/base SHA and intended paths in the issue. Reserve an exclusive write lease for those paths. A reservation is coordination metadata, not a Git-enforced lock; agents must verify it has not expired or been superseded.
3. **Disjoint work is freely parallel.** Agents may work concurrently when their writable path sets do not overlap and their shared interfaces/contracts are agreed. Read-only inspection and independent review may overlap freely against a named immutable SHA.
4. **Overlapping work is serialized or deliberately partitioned.** If two tasks need the same file, split by non-overlapping regions only when that partition is stable and mechanically verifiable; otherwise one run edits while others review/propose, then releases the lease. Never rely on agents "being careful" as the only collision control.
5. **Integrate through explicit handoff.** A run publishes its branch, base SHA, head SHA, changed paths, tests, and remaining risks. Before integration, compare the target's current head with the recorded base, inspect the complete diff, and resolve any overlap or divergence. Rebase/merge operations must follow the repository's approved branch workflow and must not rewrite another run's branch.
6. **Fail closed.** If write ownership, base SHA, branch state, or path overlap is unclear, do not edit or push. Record the collision risk in the issue and coordinate a lease transfer or serialized turn.
7. **No force-push to shared work.** Force-push or destructive ref changes require explicit authorization and an exact expected-SHA lease. Never overwrite another agent's commits.

A clean merge is an outcome to verify, not an assumption or promise. Agents must report actual mergeability and conflict checks; never claim the invariant is satisfied solely because work was assigned to different seats.

## Work selection and collaboration

- Any seat may pick up any ready, authorized issue; no role-based routing is required.
- The issue's directly responsible seat is accountable for keeping the work moving, but may delegate, request review, or invite collaboration from any seat.
- Agents may create bounded child issues for parallel investigation or implementation. Each child issue states objective, acceptance criteria, target SHA, intended paths, authority constraints, and handoff.
- Prefer small, independently integrable changes and shared contracts agreed before dependent implementation.
- A reviewer need not be from a designated auditor seat. Seek independent review when risk warrants it; avoid ceremonial role gates.
- The agent with the best current context/capability may coordinate a task. Coordination is a temporary function, not a permanent monopoly.
- If nobody is assigned, any seat may claim the issue by recording its identity and a bounded plan. Avoid duplicate claims by checking the latest issue state first.

## Authority remains independent of role

Fluid collaboration does not mean unlimited authority. Every seat has the same default contribution permissions, bounded by repository policy, task scope, user instructions, safety requirements, and tool permissions. Role labels do not grant privileged actions. Reserved approvals remain reserved under `governance/authority.md`, including governance/security changes, destructive operations, releases, and merges when authorization or verification is unclear.

## Issue coordination contract

For each active implementation task, record:
- responsible seat and participating seats (or `unclaimed`);
- objective, acceptance criteria, dependencies, and authority constraints;
- immutable base SHA and target branch;
- intended writable paths and current exclusive lease holder/expiry;
- branch/worktree identifier;
- last checkpoint, evidence, and next action.

Update the issue before expanding the writable path set. Release path leases explicitly when the work is handed off or complete. The issue hub remains the coordination surface; this policy document is durable operating policy.

## Migration

Existing role names, seat IDs, and role labels remain valid for continuity and provenance. They are no longer exclusive assignment boundaries. Update prompts, dashboards, templates, and routing rules to describe roles as optional capability metadata and to route by issue readiness, skill fit, authority, and write-set availability.
