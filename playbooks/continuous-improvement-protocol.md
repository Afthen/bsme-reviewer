# Engineering Branch, Testing, and Integration Protocol

This document defines the repository-wide engineering workflow for BSME Reviewer contributors.

## Branch isolation and review

- Use focused engineering branches for application, test, and product-documentation changes.
- Keep each pull request scoped to a coherent objective with explicit acceptance criteria and regression coverage.
- Every concurrent implementation run uses its own branch and worktree from an explicitly inspected immutable base SHA.
- Before editing, record an exclusive issue-level write lease: issue, branch, base SHA, exact writable paths, agent/run ID, start time, and expiry/checkpoint.
- Never allow two active runs to write the same path on the same branch. Shared paths/interfaces are edited serially by one temporary owner; other agents may inspect, test, review, or submit proposed diffs.
- Recheck branch head and changed-file overlap before each write and commit. A stale head invalidates the lease; stop, refresh, and coordinate a new lease. Never overwrite or force-push another run's work.
- Any suitable authorized agent may implement, review, or integrate; historical role labels do not gate participation.
- Preserve stacked-PR ancestry and dependency order. A child PR must not be merged ahead of an unresolved parent.
- Do not force-push or rewrite another contributor's history without explicit coordination.
- The `pending-aggregates-quiz-bee` branch is a read-only source-handout branch. Do not modify it or merge it.

## Testing and exact-head verification

- Run focused tests during implementation; avoid repeatedly running the full suite during ordinary iteration.
- Every PR must receive final full repository verification on its exact head SHA before merge.
- Targeted tests run on each PR update. Full verification runs on `main` pushes, when a non-draft PR is opened/reopened or marked ready for review, and via `workflow_dispatch` with `test_files` blank.
- After the final PR commit, dispatch **BSME Reviewer Tests** on that branch with a blank `test_files` input and verify the run head SHA equals the current PR head. Any later commit requires another final dispatch.
- The full job runs `npm run audit` and is the merge gate. Intermediate PR `synchronize` events do not run the full suite.
- Independent PR branches may run final full verification concurrently. Do not serialize unrelated branches behind one another.
- Never report a check as passed while it is pending, or rely on a green run from a different SHA.

## Integration cadence

- Only one active integration operation may update a given target branch at a time. This is a temporary lease, not a permanent role assignment; any suitable authorized agent may hold it.
- Integrate dependency-ready PRs only after their own exact-head full verification is green and required review/authorization is present.
- Immediately before integration, refresh target/source heads, verify ancestry and full changed-file overlap, and confirm the source head is the exact tested SHA. Use expected-head/CAS protection; if the target moved, stop and re-inspect rather than retrying blindly.
- Preserve dependency order and re-check remaining PR base/head diffs after each merge.
- Every merge triggers the normal full verification on `main`. Start/allow that run, but do not wait for it to finish before merging another independently verified PR.
- Monitor `main` runs while integrating. If a run fails and indicates an integration regression or shared failure, pause affected merges and fix the root cause.
- Once no PRs remain to integrate, let the latest `main` full verification finish and confirm the final integrated state is green.
- Retain exact workflow run IDs, tested head SHAs, test counts, audit summaries, and unresolved risks in the PR record or the appropriate engineering handoff.

## Engineering coherence

- Preserve independent topic definitions and physical models. Share generic infrastructure only when behavior, units, assumptions, and contracts are demonstrably compatible.
- Keep PR scopes focused. Do not combine unrelated refactors, CI changes, or documentation work merely to reduce the number of PRs.
- A change is not complete merely because code was written or a PR opened; required verification and documentation updates must be complete.
