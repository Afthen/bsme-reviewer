# Trusted main checkpoint integration controller

## Purpose and authority boundary

The operational checkpoint in `README.md` is a main-only steering artifact. General agent workspaces are deliberately read-only and must never receive credentials capable of writing the default branch. This controller is the only bounded path for an agent to update the README checkpoint directly on `main`.

The controller does not grant authority. It executes only an owner-triggered, owner-authored issue request that has already been authorized through the owner's direct instruction. GitHub actor and issue-author fields are routing checks, not proof of human authorship or approval.

## Request contract

An open task issue must:

- Be authored by the repository owner.
- Have a title beginning with `[MAIN CHECKPOINT]`.
- Have exactly one open owning PR, identified by its `Closes #N` reference.
- Contain exactly one `<!-- main-checkpoint-integration:v1 -->` marker on its own line.
- Place one fenced JSON request immediately after that marker and at the end of the issue body.

The request schema is intentionally small:

```json
{
  "schemaVersion": 1,
  "requestId": "0123456789abcdef",
  "expectedMainSha": "exact 40-character main SHA",
  "mode": "validate_only",
  "checkpointMarkdown": "## Current operational checkpoint — ...\n\n..."
}
```

`mode` is either `validate_only` or `integrate`. The checkpoint is limited to 16 KiB, must begin with the operational-checkpoint heading, and cannot contain reserved markers or a new top-level heading. Unknown request fields are rejected. A unique request ID distinguishes a deliberate retry from a replay of a failed request. The expected SHA must equal the live `main` ref at validation time.

## Execution protocol

1. **Serialized request validation.** One repository-wide concurrency group prevents overlapping target mutations. The controller checks the owner actor, issue author, open issue state, title prefix, unique marker, request schema, exact current main SHA, and one-open-PR ownership.
2. **Bounded candidate generation.** A read-only validation job renders the checkpoint into a candidate README and proves that the complete diff is either empty or exactly `README.md`. The first integration inserts explicit start/end markers around the existing checkpoint; later integrations replace only the marked region. The initial end-boundary parser recognizes the actual product-level heading outside fenced Markdown examples and rejects missing or multiple real boundaries.
3. **Candidate branch.** For `integrate`, a separate trusted job re-fetches the live issue body, verifies the request digest is unchanged, rechecks main, creates a child commit on a unique `main-checkpoint/<issue>-<request>` branch, and pushes that branch. The namespace is recognized by the branch-lifecycle auditor and remains traceable to the owning issue. It never overwrites an existing candidate branch.
4. **Full exact-head verification.** The candidate SHA must pass all five registered workflows: BSME Reviewer Tests (full, not targeted-only), UI Quality, Browser Performance Baseline, Spatial Diagram Visual Verification, and Statement Corpus Review. Every run must be a `workflow_dispatch` run on the exact candidate SHA with a successful conclusion. The controller uses the GitHub CLI's supported `--commit` filter, then independently checks the returned head SHA and conclusion.
5. **Fresh-target integration.** The trusted integration job re-fetches the issue and PR ownership, checks that main still equals the expected SHA, verifies candidate ancestry and the README-only diff, and refuses a protected main branch. It retires the verified candidate branch, then performs an ordinary fast-forward push with no force flag and no protection-bypass option. The fresh main SHA is checked again after branch retirement. A protection/ruleset rejection is a hard failure.
6. **Post-write verification.** The remote main SHA must equal the candidate SHA. Exact-main BSME tests, UI Quality, branch-lifecycle audit, and the push-triggered agent-task-graph audit must pass. The separate `agent-task-graph-workflow-run.yml` is deliberately PR-only and skips push events; it is not a post-write main-push gate. The Pages workflow must complete its validation-only preflight with both build and deploy jobs skipped. Main is re-read after all checks and must still equal the candidate SHA.

## Credential isolation

- The general `agent-workspace.yml` remains `contents: read` and has no repository secret.
- The validation job receives no write credential.
- The candidate-publish and main-integration jobs receive the existing repository-scoped `BSME_AUTOMATION_TOKEN` only for their narrowly bounded Git pushes.
- The exact-head verification job receives Actions write permission only to dispatch the five validation workflows; it receives no `BSME_AUTOMATION_TOKEN`.
- No new secret, token, permission, or repository setting is created or modified by this controller.

## Fail-closed behavior

Reject stale main, changed issue request, wrong actor/author, closed or PR issue, duplicate markers, oversized/unsafe checkpoint text, unknown fields, missing owning PR, existing candidate branch, unexpected diff, failed/skipped/missing exact-head workflow, protected main, non-fast-forward push, or post-write SHA mismatch. Never retry the same failed request unchanged. A no-op checkpoint does not create a commit. `validate_only` validates and renders the candidate but never pushes a branch or writes main.

## Current repository boundary

At controller design time, main reports `protected: false` and the repository rulesets listing is empty. The controller refuses a protected branch and never attempts to bypass a ruleset. It does not configure branch protection; that remains a separate repository-settings operation. The earlier Pages release gate is already active: workflow-run completions validate only, and production publication requires the separate owner-authorized manual release dispatch.

## Verification

The implementation is covered by `test/main_checkpoint_controller_test.js` and parser-based assertions in `test/workflow_yaml_contract_test.js`. A real `integrate` request is not considered proven until the workflow is merged, a bounded README request is executed, and the exact post-write main and release-preflight evidence is recorded in the owning issue.
