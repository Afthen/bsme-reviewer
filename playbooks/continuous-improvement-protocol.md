# Engineering Branch, Testing, and Integration Protocol

This document defines the repository-wide engineering workflow for BSME Reviewer contributors.

## Branch isolation and review

- Use focused engineering branches for application, test, and product-documentation changes.
- Keep each pull request scoped to a coherent objective with explicit acceptance criteria and regression coverage.
- Every concurrent implementation run uses its own branch and worktree from an explicitly inspected immutable base SHA.
- Before editing, record an exclusive issue-level write lease: issue, branch, base SHA, exact writable paths, agent/run ID, start time, and expiry/checkpoint.
- Never allow two active runs to write the same path on the same branch. Shared paths/interfaces are edited serially by one temporary owner; other agents may inspect, test, review, or submit proposed diffs.
- Recheck branch head and changed-file overlap before each write and commit. A stale head invalidates the lease; stop, refresh, and coordinate a new lease. Never overwrite or force-push another run's work.
- Any suitable authorized agent may implement, review, or integrate; capability labels do not gate participation.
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

- Only one active integration operation may update a given target branch at a time. This is a temporary lease, not a permanent assignment; any suitable authorized agent may hold it.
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


## Branch inactivity notifier

The executable notifier is `.github/workflows/branch-inactivity.yml` on product `main`. Its dedicated alert and feedback thread is [AI task #169](https://github.com/Afthen/bsme-reviewer/issues/169). This playbook is the policy source; do not copy agent operating policy into product documentation.

### Detection contract

- A push to a branch containing the workflow starts an adaptive quiet-period check. The job is cancelled/superseded by a newer push to that same branch and verifies the pushed SHA is still the remote branch head before posting.
- The initial threshold is 120 seconds. The notifier reads the latest ten 👍/👎 reactions by the repository owner on bot-authored `[BRANCH IDLE ALERT]` comments in #169. Replay them from the 120-second baseline: 👍 subtracts 10 seconds; 👎 adds 30 seconds; clamp the result to 60–600 seconds.
- Reaction feedback is recomputed at the start of each push check and scheduled scan. A reaction change is picked up by the next such run; GitHub does not provide a reliable reaction-added workflow trigger.
- A five-minute scheduled scan enumerates all branches and alerts once per branch + current head SHA. This scan is repository-wide only when the workflow is present on default-branch `main`. Existing branches without the workflow do not receive the push-triggered quiet-period check until they contain it; the scheduled scan is their fallback.
- Alerts include the branch, full head SHA, commit timestamp, elapsed idle duration, adaptive threshold, feedback count, and an explicit `@Afthen` mention. They are comments on #169 and are deduplicated by a stable branch/SHA marker.
- The workflow has read-only contents permission and issue-comment write permission. It must not mutate branch refs or delete branches.

### Operational response

- An alert means **no newer commit was observed**, not that an agent has stopped working or that the task is complete. Agents may be performing read-only investigation, tests, review, or waiting for external CI.
- On an alert, inspect the branch, linked issue, PR, and latest checkpoint. If work is active and actionable, continue it; do not send a chat acknowledgement or stop merely because a notification was emitted.
- If the run is genuinely blocked, interrupted, or at a platform/resource boundary, write a precise checkpoint to the existing GitHub issue: exact branch/head SHA, completed work, evidence, tests, risks, blocker, and next action. Resume from that checkpoint in a new run.
- Do not manufacture commits, heartbeat changes, or low-value issue comments to reset the timer. Commit only meaningful, reviewable work.
- The notifier is an attention mechanism, not a scheduler or agent runtime. It cannot wake ChatGPT, keep a ChatGPT turn open, or execute between user-activated turns. Actual GitHub app notification delivery depends on the user's notification settings.

### Porting and activation boundaries

- Keep this policy on `ai/operating-system`; keep the executable GitHub Actions workflow on product `main`.
- A workflow file committed only to a feature branch can run for pushes to that branch, but it does not activate the scheduled all-branch scan from the default branch. Repository-wide scheduled coverage begins only after the workflow reaches `main`.
- Do not merge the workflow without the normal product PR review, exact-head verification, and explicit user authorization. Do not merge, rebase, cherry-pick, or otherwise integrate `ai/operating-system` into `main`.


## Guarded branch cleanup

The product workflow `.github/workflows/branch-prune.yml` is the only approved batch-cleanup mechanism for branches that are demonstrably obsolete. This is a narrow, owner-initiated exception to the default rule against bulk deletion; it does not authorize ad hoc deletion or cleanup by inactivity alone.

### Two-run authorization

1. Run the workflow from the default branch in **preview** mode. Preview is read-only and produces a run-scoped manifest artifact containing the exact candidate branch names and head SHAs, the repository/default branch, and the preview run ID.
2. Inspect the preview summary and artifact. A preview is valid for 24 hours.
3. Start a separate **delete** run, supply that exact successful preview run ID, and type the required confirmation phrase. The delete run consumes only the candidate set in that artifact; it never expands the set by rescanning for new candidates.

### Eligibility invariant

A candidate must satisfy every condition both at preview and immediately before deletion:

- It is not the repository's current default branch or an explicitly reserved long-lived branch/prefix (including `ai/*`, `conversation/*`, `policy/*`, `protect/*`, `release/*`, `hotfix/*`, `integration/*`, and `pending-aggregates-quiz-bee`). `agent/*`, `work/*`, and `codex/*` are not excluded solely by prefix: they may be cleaned when the exact head is proven integrated, no open PR references them, and the owner approves the preview.
- GitHub does not mark the branch as protected.
- No open pull request references it as either the head branch or the base branch. This protects stacked-PR parents as well as active PR heads.
- GitHub's compare endpoint reports the branch head as strictly behind or identical to the current default-branch head, with `ahead_by == 0`; **or** a closed merged PR proves the exact candidate head SHA was merged into the current default branch. The merged-PR proof must match the repository, source branch, exact head SHA, and default-branch base ref. This supports squash/rebase merges without treating later unmerged branch commits as integrated. Diverged/unproven, ahead, malformed, oversized/indeterminate, or failed checks are not eligible.
- At deletion time, the branch still exists at the exact SHA recorded in the preview manifest, the default branch has not been rewritten non-fast-forward since preview, and the preview is no older than 24 hours.

### Deletion race protection and failure behavior

- Delete through Git push with an explicit `--force-with-lease=refs/heads/<branch>:<reviewed-sha>`, not the REST delete-ref endpoint. The lease rejects deletion if the remote branch moved after the final API checks.
- GitHub branch protection and repository rulesets remain authoritative; a rejected deletion is recorded as skipped, never bypassed.
- API/pagination/manifest failures abort the run. A per-branch missing ref, changed head, newly opened PR, changed protection, failed ancestry check, or rejected lease is skipped and recorded.
- Destructive cleanup is manual-only through workflow_dispatch. The pull_request trigger runs YAML/Bash syntax validation only; there is no push trigger, schedule, automatic post-merge deletion, or inactivity-based deletion.
- Keep the preview artifact and execution summary as the audit record. Never delete a branch merely because it is old or inactive; use the corresponding issue/PR state and dependency evidence.

This workflow does not relax the requirements to preserve stacked dependencies, verify exact heads, or keep `ai/operating-system` separate from product `main`.
