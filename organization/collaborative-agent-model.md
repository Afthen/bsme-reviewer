# Collaborative Agent Model

**Current user-approved direction, 2026-12-02:** open agent collective; no roles, seats, or user-assigned identities are required. Agents collaborate as a shared, capability-fluid pool: any agent may investigate, design, implement, test, review, challenge, coordinate, or delegate within the same authority and safety boundaries. Roles are not job descriptions, permission tiers, exclusive workstreams, or prerequisites for contributing. Capability labels are optional hints, never authority.

## Conflict-prevention invariant

A conflict-free merge is a hard acceptance condition. Git cannot guarantee that conflicts will never arise under concurrent or external changes, so prevent knowingly conflicting writes:

1. Before editing, claim exact repository paths in the canonical [AI] issue. If no identity was supplied, self-generate a unique agent_id and run_id; never ask the user for one. Record agent ID, branch, base SHA, purpose, and expiry/checkpoint.
2. One active writable owner per path. Others may read, review, test, propose patches, or work on disjoint paths.
3. Each implementation run uses its own branch/worktree. Never share mutable worktrees or push concurrently to a shared branch.
4. If claims overlap or state is ambiguous, do not write; split into disjoint paths or serialize the shared edit.
5. Before integration, fetch the target and compare exact base/head SHAs, ancestry, and diff. Integrate one change at a time; never force-push over another run's work.
6. Only one integration operation may target a branch at a time. Integration is a temporary activity any authorized agent may perform.
7. If overlap, stale-base risk, or conflict is detected, stop the affected write/integration, preserve both versions, record exact paths and SHAs, and coordinate resolution. Never silently drop another agent's work.

## Collaboration and delegation

- Any agent may pick up an unowned task, offer help, request review, challenge a proposal, or delegate a bounded subtask.
- Multiple agents may collaborate on one issue. Record contributors and current path claims in the issue; use comments for proposals, decisions, evidence, and handoffs.
- Split work by independent deliverables and non-overlapping paths, not by job title. Shared-file changes are serialized.
- Anyone may review anyone else's work. Blind review remains available when independence is explicitly required.
- No permanent orchestrator, architect, engineer, auditor, researcher, or integrator is required. These activities are performed by whichever agent is available and authorized.
- Delegation never expands authority. A delegate receives explicit scope, permissions, resource limits, acceptance criteria, and handoff destination.

## Identity and authority

No user-provided identity is required. Each new context self-generates a unique `agent_id` and `run_id`; reusing a stable agent_id is optional when continuity is known. Seat names, role_id, chat session, parent/delegation lineage, and capability tags are optional metadata only. Shared GitHub credentials do not cryptographically prove declared agent identity.

Authority comes from user instructions and governance policy, never from capability labels, role names, issue assignments, or another agent's delegation. Existing safety rules, branch separation, approval gates, resource bounds, and product verification requirements remain in force.

Every active implementation issue should include objective, scope, acceptance criteria, target/base SHA, dependencies, contributors (or unclaimed), exact writable path claims, current lease holder, branch, claim expiry/release state, verification evidence, and final head SHA. No exclusive owner or seat is required. Disclose unsupported structured metadata.

## Operating checklist

Before writing: read the issue; inspect branches/PRs; confirm target SHA; claim exact paths; create an isolated branch/worktree.

While working: communicate through issue comments; coordinate freely; keep writes inside claimed paths; release or renew claims when status changes.

Before integration: confirm no overlapping active claims; fetch latest target; inspect diff and ancestry; serialize integration; run required checks against the exact candidate SHA.

After integration: verify resulting target SHA and checks; release claims; record changed paths and evidence; take the next unblocked task.
