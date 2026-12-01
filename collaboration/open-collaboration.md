# Open Collaboration and Conflict-Free Integration

**Decision status:** adopted by explicit user direction; implementation staged on `policy/open-collaboration-model`  
**Applies to:** every agent, seat, role/capability profile, task, and workstream  
**Canonical issue hub:** [#145](https://github.com/Afthen/bsme-reviewer/issues/145)

## Decision

Replace role-silo collaboration with an open peer mesh.

Every agent may participate in any discipline and any workstream: research, architecture, design, implementation, testing, review, coordination, integration, and delegation. Any agent may delegate to any other agent. Any agent may self-select unowned work, request help, review another agent's work, or temporarily coordinate a task.

Role IDs and capability profiles remain only as optional descriptions of experience, provenance, and discovery. They do not reserve work, confer hierarchy, restrict task selection, create exclusive queues, or grant special file access. Existing named seats remain stable; new agents may use neutral `agent-NN` identities.

The central engineering invariant is:

> **No unresolved merge conflict may be merged, and no agent may silently overwrite another agent's work.**

The organization prevents conflicts through isolated work, exclusive write-set reservations, explicit ownership transfer, and serial integration. A conflict discovered during preflight is a stop condition, not an invitation to force a merge.

## What is open

- Any agent may take any unowned task.
- Any agent may ask any other agent for help or delegate a bounded subtask.
- Any agent may inspect any source and issue, review any PR, and challenge any assumption.
- Multiple agents may collaborate on one task or issue.
- Multiple independent branches may progress concurrently when their writable paths and conflict domains are disjoint.
- Coordination and integration responsibility may be assumed by whichever agent is currently best placed; no permanent role monopolizes them.

## What remains constrained

Open collaboration does not remove action-specific authority, platform limits, or repository invariants.

- Agents cannot grant themselves new authority or pass authority they do not hold.
- User-reserved governance/security changes, consequential actions, and approval gates remain in force unless the user explicitly changes them.
- Product work starts from the exact current `origin/main` and targets `main`.
- `ai/operating-system` remains an isolated control-plane branch and must never be merged, rebased, cherry-picked, or otherwise transferred into product `main`.
- Required tests, exact-head verification, review, and merge authorization remain applicable.
- Public GitHub issues must not contain secrets or private information.

The user changed the collaboration model, not the branch-separation invariant or every approval rule.

## Write-set reservation protocol

GitHub Issues/comments are the shared work ledger, not an atomic lock service. Reservations reduce race risk but are not technical mutexes.

Before a run edits files, it must record:
1. work item and agent/run identity;
2. exact immutable base SHA and intended target branch;
3. isolated branch/worktree;
4. exact writable paths;
5. broader conflict domains, including manifests, lockfiles, generated outputs, directory/file transitions, renames, and shared configuration;
6. lease expiry or release condition;
7. acceptance criteria and expected handoff.

Rules:

- Read access is unrestricted.
- There is at most one active writer per path or conflict domain.
- Independent writers use isolated branches/worktrees and disjoint write sets.
- Before each write, refresh the reservation and branch head. If a competing claim or stale lease makes ownership ambiguous, stop before mutation.
- Shared-file changes are serialized. The outgoing writer stops editing, commits, and transfers ownership with the exact resulting SHA; the next writer starts from that SHA.
- Never push into another agent's branch, force-push, rewrite another agent's history, or use last-writer-wins without explicit coordination.
- If simultaneous claims occur, neither claimant proceeds until they reconcile the reservation.
- A reservation is a coordination record, not a security boundary; GitHub comment creation is not atomic.

## Integration protocol

1. Refresh the latest target branch head.
2. Inspect ancestry, changed paths, renames, additions/deletions, and dependency relationships for every candidate branch/PR.
3. Check for path and conflict-domain overlap.
4. Run a merge-conflict preflight against the latest target (for Git-backed work, use an actual merge/rebase check or equivalent three-way merge simulation; a path-list comparison alone is insufficient).
5. If preflight is clean, integrate one branch at a time.
6. Refresh the target and re-evaluate queued branches after every integration.
7. Run required verification on the exact resulting head.

If preflight finds a conflict, do not merge. Preserve both sides, stop writers on the affected paths, appoint one temporary reconciler by explicit handoff, agree on the intended combined behavior, resolve the conflict, and rerun affected tests and final verification. No merge may contain unresolved conflict markers or discard another contributor's changes.

## Why the guarantee is operational, not absolute

No coordination protocol can guarantee that an external actor will never push an overlapping change between checks. GitHub comments are not atomic locks, and a remote target can move after preflight. Therefore the enforceable guarantee is: detect and abort on a conflict; never merge it unresolved or silently overwrite work. On a race, refresh and repeat preflight.

## Work item lifecycle

- **Claim:** an agent posts a reservation before writing.
- **Collaborate:** other agents may read, review, discuss, and work on disjoint paths.
- **Delegate:** any agent may delegate within inherited authority and budget.
- **Transfer:** outgoing writer stops, records final SHA, releases paths; incoming writer acknowledges and starts from that SHA.
- **Integrate:** one candidate at a time after latest-target preflight.
- **Release:** completion, cancellation, or lease expiry is recorded. Expiry alone does not authorize replay; inspect side effects first.

## Adoption

This policy is canonical alongside:
- `AGENTS.md`
- `agents/registry.yaml`
- `agents/seat-model.md`
- `directives/parallel-execution.md`
- `execution/run-lifecycle.md`
- `governance/authority.md`
- `communication/protocol.md`
- `organization/control-plane-config.yaml`

Agents should acknowledge adoption and update their active issue checkpoints. Existing task assignments remain valid; ownership becomes a work-item/path reservation, not a role entitlement.
