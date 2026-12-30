# Agent-led engineering and CI/CD

## Decision

BSME Reviewer should use an external reasoning agent as the adaptive coordinator of engineering work. GitHub Actions remains the deterministic execution, verification, governance, and release substrate.

This is an orchestration change, not a verification shortcut. The agent may replace static sequencing, failure triage, retry selection, and manual coordination. It must not replace independent tests, engineering oracles, security controls, artifact verification, branch governance, or deployment provenance.

The reasoning agent is outside the learner-facing application. This does not add AI/ML/LLM functionality to the product or authorize model credentials or repository write credentials inside CI runners.

## Responsibility boundaries

| Responsibility | Primary owner | Evidence or boundary |
|---|---|---|
| Discover work and choose the next coherent outcome | External reasoning agent | Live issue graph, repository state, owner authority, exact source SHA |
| Trace impact and choose validation | Agent using canonical planner | Changed paths and `scripts/ci/ci_verification_plan.mjs`; unknown paths fail closed |
| Execute compilers, tests, oracles, security checks, browser journeys, benchmarks | Deterministic Actions jobs or verified disposable workspace | Exact SHA, reproducible commands, logs, artifacts, independent expected results |
| Diagnose failures and choose repairs | External reasoning agent | Full failure set, job logs, source, failure ledger, root-cause hypothesis |
| Produce source changes | Agent through authorized GitHub operations or accepted workspace patch | Bounded write set, coherent commit, complete diff, generated-output contract |
| Review and integrate | Repository governance and agent within authority | One issue/one PR, exact head/base, required checks, no protected-action bypass |
| Release and deployment verification | Trusted deployment workflow plus required owner authorization | Full exact-main validation, artifact/source identity, public manifest, smoke and rollback evidence |

## Operating loop

1. Refresh canonical branch, active issue/PR graph, comments/reviews, exact heads, checks, release state, and governing subsystem contracts.
2. Select the highest-impact executable root-cause outcome; keep scope and acceptance in the owning GitHub issue.
3. Trace the complete affected path and declare intended changed paths.
4. Derive validation from `scripts/ci/ci_verification_plan.mjs`; do not create a second path classifier. Keep the 16-shard derivation matrix and specialized gates as independent acceptance where required.
5. Execute focused checks during iteration through available Actions events. Do not invent a dispatch capability. If an operation is unavailable, state the limitation.
6. Inspect every failure and relevant logs. Group failures by root cause, consult the failure ledger, and change the hypothesis before retrying a known failed approach.
7. Apply a coherent patch on a short-lived branch. Keep TypeScript and generated JavaScript together where required. The task runner must not push, commit, merge, or deploy.
8. Run full applicable acceptance on the final exact PR head; re-run affected gates after any later commit.
9. Integrate only through repository governance. Satisfy separate owner approval before a merge that triggers an externally visible deployment.
10. Verify resulting main SHA, release artifact, public manifest, user-visible smoke, and rollback readiness. Report implemented, verified, validated, deployed, and unknown separately.

## Existing infrastructure audit

Audited source snapshot: `709600431b91879ab723efe0876b3df1b96d4b52` on `main` (workflow inventory unchanged at 19 files; workspace controller and output profiles updated since the original audit).

The repository contains 15 workflow files:

- Application validation: `tests.yml`, `ui-quality.yml`, `browser-performance.yml`, `spatial-visual.yml`, `statement-review-corpus.yml`, `performance-baselines.yml`.
- Task and branch governance: `branch-lifecycle-audit.yml`, `branch-lifecycle-core.yml`, `branch-lifecycle-workflow-run.yml`, `issue-pr-bijection.yml`.
- Release and lifecycle: `deploy.yml`, `branch-prune.yml`, `merged-branch-cleanup.yml`.

`scripts/ci/ci_verification_plan.mjs` centralizes changed-path test selection and specialized workflow requirements. The derivation matrix remains a separate required 16-shard gate. 
Workflow count is not evidence of duplication. Any consolidation must be justified by measured fan-out, duplicate runner-seconds, queue/setup/execution latency, reruns, diagnosis cost, and preserved acceptance coverage.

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

Continue using deterministic GitHub Actions as the execution substrate; the reasoning agent interprets results, diagnoses failures, selects retries, reviews patches, and applies them through normal PR governance. Revalidate the final exact PR head.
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

- Re-run a successful read-only workspace verification against the final learner-journey PR head after its code changes stop; keep the existing owning issue as the dispatch surface.
- Complete learner-journey and evidence-semantics acceptance; infrastructure must not displace learner outcomes.
- Baseline workflow fan-out, queue/setup/execution time, duplicate runner-seconds, reruns, and diagnosis cost before Stage 2 consolidation.
- Audit candidate duplication (including generated-output sync and branch/agent orchestration wrappers) by responsibility and consumers before retiring anything; preserve the 16-shard matrix and specialized acceptance.
- Workflow, root-agent-contract, permission, repository-setting, and deployment changes remain separately approval-gated. This document does not grant those approvals.
