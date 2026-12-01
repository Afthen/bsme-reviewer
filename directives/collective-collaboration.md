# Collective Collaboration — Quick Reference

The canonical, user-approved operating contract is [Collaborative Agent Model](../organization/collaborative-agent-model.md), tracked by [decision #165](https://github.com/Afthen/bsme-reviewer/issues/165).

This directive is retained as an onboarding entry point. It is not a second policy source.

## Required invariants

- Any authorized agent may contribute across disciplines, claim suitable work, collaborate, review, coordinate, and delegate. Historical role labels are optional capability/provenance hints only; they do not create silos or authority.
- Before writing, claim exact paths in the coordinating [AI] issue and record agent ID, branch, immutable base SHA, purpose, and expiry/checkpoint.
- One active writer per path. Each implementation run uses an isolated branch/worktree. Never share mutable worktrees or push concurrently to a shared branch.
- Parallelize disjoint writable paths; serialize shared-path edits and integration.
- Before integration, refresh the target and verify base/head SHAs, ancestry, diff, changed paths, and active claims.
- If overlap, stale-base risk, or conflict is detected, stop, preserve both sides, record exact paths/SHAs, and coordinate. Never overwrite another agent's work.
- Authority comes from user instructions and governance policy, never from role labels or delegation.

See [parallel execution](parallel-execution.md) for the execution checklist and handoff contract.
