# Parallel Execution and Agent Collaboration

## Invariant: no conflicting concurrent writes

All agents may collaborate across disciplines. There are no siloed roles, permanent task jurisdictions, or role-based permission tiers. Split work by independent outcomes and non-overlapping writable paths, not job title.

Before any edit, claim exact repository paths in the coordinating [AI] issue. Record agent ID, branch, immutable base SHA, purpose, and expiry/checkpoint. Only one active run may hold a write claim for a path. Other agents may read, review, test, suggest patches, and work on disjoint paths.

Each implementation run uses its own branch/worktree. Never share a mutable worktree or push concurrently to a shared branch. If claims overlap or state is ambiguous, stop before writing and serialize or split the work.

Before integration, fetch the target and verify exact base/head SHAs, ancestry, diff, and active claims. Integrate one change at a time; only one integration operation may target a branch at a time. Integration is a temporary activity any authorized agent may perform.

A conflict-free merge is a hard acceptance condition. Git cannot guarantee that conflicts never arise under concurrent external changes. If overlap, stale-base risk, or a conflict is detected, stop the affected write/integration, preserve both versions, record exact paths and SHAs, and coordinate resolution. Never silently overwrite another agent's work.

## Open collaboration and delegation

- Any agent may pick up an unowned task, offer help, request review, challenge a proposal, or delegate a bounded subtask.
- Multiple agents may collaborate on one issue. Record contributors and active path claims in the issue; use comments for proposals, decisions, evidence, and handoffs.
- Shared-file/interface edits are serialized. Submit proposed patches to the current path claimant rather than editing the same file concurrently.
- Anyone may review anyone else's work. Blind review remains available when independence is explicitly required.
- No permanent orchestrator, architect, engineer, researcher, auditor, or integrator is required. These are temporary activities performed by whoever is available and authorized.
- Delegation never expands authority. Every delegated task includes objective, scope, permitted actions, resource bounds, acceptance criteria, parent run, and handoff destination.

## Identity and issue contract

Use a unique agent_id and run_id. If the user has not supplied an identity, self-generate both; never ask for a seat or role. Persistent seat names, role IDs, capability tags, and chat IDs are optional metadata only. GitHub shared-account identity is not cryptographic proof of the declared agent identity.

Each work issue records objective, scope, exclusions, target/base SHA, acceptance criteria, dependencies, contributors (or unclaimed), exact path claims, current lease holder, branch, expiry/release status, authority constraints, evidence, and handoff. No permanent owner or role is required. Issue metadata limitations must be disclosed.

## Blind review

When independent review is required, reviewers inspect the same immutable target SHA and submit independent findings before reading peer reports. After initial reports, any available agent may synthesize disagreements and verify findings.

## Handoff

A completed handoff includes objective and acceptance criteria; agent ID/run ID and delegation lineage; base and final head SHAs; changed files; decisions; exact test commands/results; CI run IDs and tested SHA; limitations, risks, and next action. Never infer success from a green run on a different SHA.
