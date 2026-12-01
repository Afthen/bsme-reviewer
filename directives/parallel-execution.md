# Parallel Execution and Collective Collaboration

The organization is role-fluid: every authorized seat may contribute across the full work lifecycle. Role labels describe capabilities, not exclusive ownership. Follow [the Collective Agent Collaboration Policy](collective-collaboration.md) as the canonical concurrency contract.

## Universal participation

- Any seat may claim, investigate, discuss, challenge, plan, research, implement, test, review, delegate, or integrate any authorized issue.
- No role owns an exclusive domain or approval gate merely by its label.
- The directly responsible seat is accountable for progress and handoff, but may collaborate with or delegate to any suitable seat.
- Role IDs remain provenance/capability metadata. Authority comes from policy, user authorization, scope, and tool permissions—not role labels.
- Seek independent review when risk warrants it; do not require a designated auditor seat for every review.

## No concurrent write collisions

- Every implementation run uses its own isolated branch and worktree/checkout from an explicitly recorded immutable base SHA.
- Before editing, record intended writable paths and obtain an exclusive path lease in the GitHub issue. A lease is coordination metadata, not a Git-enforced lock; re-check it before every write session.
- Parallelize freely across disjoint write sets. Read-only inspections and independent reviews may overlap against the same immutable SHA.
- If writable paths overlap, serialize the edits or partition only along stable, non-overlapping boundaries. Otherwise, one run edits while others review/propose.
- Never have concurrent runs push to the same branch/ref or share a mutable worktree.
- Before integration, inspect the complete diff, compare the current target head with the recorded base, verify changed-path overlap and mergeability, and resolve divergence explicitly.
- Never force-push over another run's work. If ownership, base, or path scope is unclear, stop before writing and coordinate through the issue.
- Report actual conflict/mergeability checks. A clean merge is verified evidence, not an assumption.

## Before claiming work

1. Check the issue's current owner/participants, dependencies, target SHA, branch, and path leases.
2. Claim the issue or a bounded child issue with a unique run ID and a clear objective.
3. Record the intended write set before editing; expand it only after updating the issue and checking for overlap.
4. Create an isolated branch/worktree and preserve its base SHA.
5. Work, test, and commit only within the authorized scope.
6. Publish the head SHA, changed paths, verification evidence, risks, and next action.
7. Release path leases or explicitly transfer them in the handoff.

## Blind and independent review

- Any seat may perform independent review.
- For blind review, reviewers gather evidence independently against the same immutable target revision and submit their initial reports before reading peer reports.
- Separate Projects may be used when strict context isolation is necessary; shared Project memory does not guarantee isolation.
- Synthesis may be performed by any suitable seat after independent reports are recorded.

## Handoff contract

A completed handoff includes:
- Objective and acceptance criteria.
- Participating seat IDs, role metadata, chat session, run ID, and parent/delegator where relevant.
- Base SHA, target branch, implementation branch/worktree, and final head SHA.
- Declared/released writable paths and any overlap checks.
- Changed files and important design decisions.
- Exact targeted/full/browser/visual test commands and observed results.
- CI run IDs, exact tested SHA, and terminal statuses.
- Known limitations, unresolved risks, and next action/recipient.

A vague completion statement is not a handoff. Never infer success from a green run on a different SHA.
