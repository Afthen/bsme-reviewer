# Engineering Branch, Testing, and Integration Protocol

This document defines the repository-wide engineering workflow for BSME Reviewer contributors. AI-agent task intake, conversation continuity, delegation, and operating rules live separately on the unmerged [AI operating-system branch](https://github.com/Afthen/bsme-reviewer/tree/ai/operating-system).

## Branch isolation and review

- Use focused engineering branches for application, test, and product-documentation changes.
- Keep each pull request scoped to a coherent objective with explicit acceptance criteria and regression coverage.
- Do not share writable branches or edit overlapping files concurrently. Establish shared interfaces before parallel implementation.
- Preserve stacked-PR ancestry and dependency order. A child PR must not be merged ahead of an unresolved parent.
- Do not force-push or rewrite another contributor's history without explicit coordination.
- The `ai/operating-system` branch is a control-plane archive, not a product branch; never merge it into `main`.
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

- Integrate dependency-ready PRs only after their own exact-head full verification is green and required review/authorization is present.
- Preserve dependency order and re-check remaining PR base/head diffs after each merge.
- Every merge triggers the normal full verification on `main`. Start/allow that run, but do not wait for it to finish before merging another independently verified PR.
- Monitor `main` runs while integrating. If a run fails and indicates an integration regression or shared failure, pause affected merges and fix the root cause.
- Once no PRs remain to integrate, let the latest `main` full verification finish and confirm the final integrated state is green.
- Retain exact workflow run IDs, tested head SHAs, test counts, audit summaries, and unresolved risks in the PR record or the appropriate engineering handoff.

## Engineering coherence

- Preserve independent topic definitions and physical models. Share generic infrastructure only when behavior, units, assumptions, and contracts are demonstrably compatible.
- Keep PR scopes focused. Do not combine unrelated refactors, CI changes, or documentation work merely to reduce the number of PRs.
- A change is not complete merely because code was written or a PR opened; required verification and documentation updates must be complete.
