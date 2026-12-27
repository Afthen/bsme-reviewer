# Agent-led engineering and CI/CD

## Decision

BSME Reviewer should use an external reasoning agent as the adaptive coordinator of engineering work. GitHub Actions remains the deterministic execution, verification, governance, and release substrate.

This is an orchestration change, not a verification shortcut. The agent may replace static sequencing, failure triage, retry selection, and manual coordination. It must not replace independent tests, engineering oracles, security controls, artifact verification, branch governance, or deployment provenance.

The reasoning agent is outside the learner-facing application. This does not add AI/ML/LLM functionality to the product or authorize model credentials or repository write credentials inside CI runners.

## Responsibility boundaries

| Responsibility | Primary owner | Evidence or boundary |
|---|---|---|
| Discover work and choose the next coherent outcome | External reasoning agent | Live issue graph, repository state, owner authority, exact source SHA |
| Trace impact and choose validation | Agent using canonical planner | Changed paths and `scripts/ci_verification_plan.mjs`; unknown paths fail closed |
| Execute compilers, tests, oracles, security checks, browser journeys, benchmarks | Deterministic Actions jobs or verified disposable workspace | Exact SHA, reproducible commands, logs, artifacts, independent expected results |
| Diagnose failures and choose repairs | External reasoning agent | Full failure set, job logs, source, failure ledger, root-cause hypothesis |
| Produce source changes | Agent through authorized GitHub operations or accepted workspace patch | Bounded write set, coherent commit, complete diff, generated-output contract |
| Review and integrate | Repository governance and agent within authority | One issue/one PR, exact head/base, required checks, no protected-action bypass |
| Release and deployment verification | Trusted deployment workflow plus required owner authorization | Full exact-main validation, artifact/source identity, public manifest, smoke and rollback evidence |

## Operating loop

1. Refresh canonical branch, active issue/PR graph, comments/reviews, exact heads, checks, release state, and governing subsystem contracts.
2. Select the highest-impact executable root-cause outcome; keep scope and acceptance in the owning GitHub issue.
3. Trace the complete affected path and declare intended changed paths.
4. Derive validation from `scripts/ci_verification_plan.mjs`; do not create a second path classifier. Keep the 16-shard derivation matrix and specialized gates as independent acceptance where required.
5. Execute focused checks during iteration through available Actions events or a verified workspace transport. Do not invent a dispatch capability. If an operation is unavailable, use the authorized Level 0 GitHub-native path and state the limitation.
6. Inspect every failure and relevant logs. Group failures by root cause, consult the failure ledger, and change the hypothesis before retrying a known failed approach.
7. Apply a coherent patch on a short-lived branch. Keep TypeScript and generated JavaScript together where required. The task runner must not push, commit, merge, or deploy.
8. Run full applicable acceptance on the final exact PR head; re-run affected gates after any later commit.
9. Integrate only through repository governance. Satisfy separate owner approval before a merge that triggers an externally visible deployment.
10. Verify resulting main SHA, release artifact, public manifest, user-visible smoke, and rollback readiness. Report implemented, verified, validated, deployed, and unknown separately.

## Existing infrastructure audit

Audited source snapshot: `5b11d6f2e36ddd7248f5247c46d614eaa76da0a2` on `main`.

The repository contains 19 workflow files:

- Application validation: `tests.yml`, `ui-quality.yml`, `browser-performance.yml`, `spatial-visual.yml`, `statement-review-corpus.yml`, `performance-baselines.yml`.
- Task and branch governance: `agent-task-graph.yml`, `agent-task-graph-core.yml`, `agent-task-graph-workflow-run.yml`, `agent-ready-queue-handoff.yml`, `branch-lifecycle-audit.yml`, `branch-lifecycle-core.yml`, `branch-lifecycle-workflow-run.yml`, `issue-pr-bijection.yml`.
- Workspace and generated outputs: `agent-workspace.yml`, `sync-generated-outputs.yml`.
- Release and lifecycle: `deploy.yml`, `branch-prune.yml`, `merged-branch-cleanup.yml`.

`scripts/ci_verification_plan.mjs` centralizes changed-path test selection and specialized workflow requirements. The derivation matrix remains a separate required 16-shard gate. Registered workspace profiles are `repository-checks`, `browser-e2e`, `full-verification`, `ui-quality`, `typescript-focused`, `derivation-focused`, `governance-checks`, and `registry-focused`.

Workflow count is not evidence of duplication. Any consolidation must be justified by measured fan-out, duplicate runner-seconds, queue/setup/execution latency, reruns, diagnosis cost, and preserved acceptance coverage.

## Level 1 workspace: adoption gate not yet met

The workspace is a deterministic disposable task executor, not a reasoning agent. It has useful safety properties: exact-SHA checkout, fixed registered commands, bounded write paths and budgets, no repository write token or secrets, no push/commit/merge/deploy authority, machine-readable results, checkpoints, and artifact digest verification.

The inspected workflow accepts `workflow_dispatch` and owner-authored issue-body events. On the audited main snapshot, the issue-body path is nonfunctional: the workflow imports `shouldExecuteIssueEdit`, but `request.cjs` does not export it; `dispatchPayload` calls an undefined `extractIssueRequestText`; and `main()` rejects the `issues` event instead of parsing `ISSUE_BODY`. The old `docs/agent-workspace.md` also described canonical-status-comment dispatch for this workflow, contrary to the actual issue-body trigger. This PR adds the missing parser, export, owner/title checks, regression tests, and corrected transport documentation. The connected GitHub tool surface used here does not expose manual workflow dispatch.

Therefore Level 1 is not adopted. Do not create a temporary dispatch issue that violates the issue/PR bijection. Resolve the transport contract through the governed workflow/documentation process, then demonstrate both:

1. Verification-only request against an exact current main SHA, with request/result/checkpoint correlation and independently verified artifact inventory and digests.
2. Write-bearing request against an isolated branch, with a bounded fixture patch returned as an artifact, independently verified, reviewed, and applied through the ordinary PR path.

Also inspect runner permissions, event identity, path controls, budgets, and the absence of write/deployment credentials. Dispatch acceptance, command success, and artifact upload are separate states.

## Security and authority

- The reasoning agent operates through explicitly connected repository capabilities and current owner authority.
- General-purpose runners remain disposable and least-privileged. They receive no model key, repository write token, secret, OIDC token, merge authority, or deployment credential.
- The agent may prepare changes and PRs; it may not self-approve protected changes, weaken required checks, or declare its own output correct.
- The learner application remains local-first and AI/ML/LLM-free. Engineering knowledge, grading, and learning adaptation remain deterministic and independently testable.
- Issue/PR bijection, exact-SHA checks, generated-output provenance, artifact integrity, and deployment approval remain in force.

## Incremental migration

### Stage 0 — Measure and reconcile

Baseline workflow runs per PR, duplicate checks, queue/setup/execution time, runner-seconds, cancellations, reruns, time to diagnosis, and escaped regressions. Reconcile the workspace transport documentation with the actual workflow before adoption.

### Stage 1 — Agent-first orchestration

Use the reasoning agent as default coordinator for issue selection, impact analysis, validation selection, failure diagnosis, patch preparation, and exact-head reconciliation. Keep deterministic workflows unchanged while proving this model on ordinary repository tasks.

### Stage 2 — Consolidate static orchestration

Use the canonical verification planner to drive fewer deterministic validation entry points where that reduces duplicated sequencing without duplicating path classification. Preserve specialized validators and independent acceptance. Workflow changes remain subject to their protected approval process.

### Stage 3 — Verified disposable execution

Adopt Level 1 only after both end-to-end round trips pass. The workspace remains an executor and evidence collector; the reasoning agent interprets results and makes decisions.

### Stage 4 — Retire superseded orchestration

Remove a workflow/job only when its responsibility is demonstrably covered elsewhere, exact-SHA evidence is preserved, least privilege is not weakened, and measured cost or reliability improves. Preserve historical run evidence and rollback paths.

### Stage 5 — Governed release

Keep deployment deterministic and fail-closed. The agent may prepare a release and verify provenance, but deployment remains subject to current owner authorization and repository policy. Merge, green CI, and artifact upload are not proof of a live release.

## Success measures

- Lower median and p95 time from repository event to correctly diagnosed next action.
- Fewer duplicate workflow runs and lower redundant runner-seconds per coherent PR.
- Lower failure diagnosis and resolution time without increasing escaped regressions.
- Stable or improved exact-head coverage, artifact integrity, least privilege, and release provenance.
- No increase in issue/PR bijection violations, flaky retries, suppressed failures, or opaque automation recovery.
- Workspace adoption demonstrated by both required round trips, not inferred from workflow presence.

Do not claim efficiency improvement until baseline and post-change measurements are comparable. Do not optimize workflow count or raw test count as vanity metrics.

## Current blockers and next actions

- Merge the issue-body parser/export repair through the governed process, then demonstrate verification-only and write-bearing round trips using the existing owning issue; do not create a governance-violating temporary dispatch issue.
- Obtain and verify the two Level 1 round trips before changing the workspace adoption claim.
- Measure existing workflow fan-out and runtime before removing static orchestration.
- Keep active learner-journey and deterministic-RNG work moving; infrastructure must not displace learner outcomes.
- Workflow, root-agent-contract, permission, repository-setting, and deployment changes remain separately approval-gated. This document does not grant those approvals.
