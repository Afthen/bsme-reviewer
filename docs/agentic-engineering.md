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

Historical infrastructure audit snapshot: `59f0acd9c2e839877b9b0cf153e73a5a19893614` on `main` (2026-12-28). The current main is `27db79ec3e3dca67dfa4d4c1f1be301939f34e3f`; no workflow inventory refresh or cost measurement is claimed by this document update. The workflow inventory remains 19 files, with eight registered deterministic workspace profiles. The Level 1 workspace has completed both read-only and write-bearing request/artifact/patch round trips in [#52133956270](https://github.com/Afthen/bsme-reviewer/actions/runs/52133956270) and [#52135153796](https://github.com/Afthen/bsme-reviewer/actions/runs/52135153796); the runner remains read-only and the reasoning agent remains the patch applier.

The repository contains 19 workflow files:

- Application validation: `tests.yml`, `ui-quality.yml`, `browser-performance.yml`, `spatial-visual.yml`, `statement-review-corpus.yml`, `performance-baselines.yml`.
- Task and branch governance: `agent-task-graph.yml`, `agent-task-graph-core.yml`, `agent-task-graph-workflow-run.yml`, `agent-ready-queue-handoff.yml`, `branch-lifecycle-audit.yml`, `branch-lifecycle-core.yml`, `branch-lifecycle-workflow-run.yml`, `issue-pr-bijection.yml`.
- Workspace and generated outputs: `agent-workspace.yml`, `sync-generated-outputs.yml`.
- Release and lifecycle: `deploy.yml`, `branch-prune.yml`, `merged-branch-cleanup.yml`.

`scripts/ci_verification_plan.mjs` centralizes changed-path test selection and specialized workflow requirements. The derivation matrix remains a separate required 16-shard gate. Registered workspace profiles are `repository-checks`, `browser-e2e`, `full-verification`, `ui-quality`, `typescript-focused`, `derivation-focused`, `governance-checks`, and `registry-focused`.

Workflow count is not evidence of duplication. Any consolidation must be justified by measured fan-out, duplicate runner-seconds, queue/setup/execution latency, reruns, diagnosis cost, and preserved acceptance coverage.

## Level 1 workspace: round-trip transport demonstrated

The workspace remains a deterministic disposable task executor, not a reasoning agent. Its safety properties are exact-SHA checkout, fixed registered commands, bounded write paths and budgets, no repository write token or secrets, no push/commit/merge/deploy authority, machine-readable results, checkpoints, and artifact digest verification.

PR #949 was merged to main at `95f9cc1a8272dbf06c1f81fbf5f559c8fbb8ae10`. It repaired the owner-authored issue-body transport: the workflow's missing `shouldExecuteIssueEdit` export, undefined `extractIssueRequestText`, and rejected `issues` event were corrected; owner/title checks, exact request extraction, payload-change deduplication, and regression tests were added. The old documentation conflict between issue-body dispatch and generated-output sync's canonical-status-comment transport was removed.

The transport gate has now been exercised through the existing owning issue #946:

| Mode | Run | Exact source SHA | Result |
|---|---:|---|---|
| Verification-only | [#52129769286](https://github.com/Afthen/bsme-reviewer/actions/runs/52129769286) | `b7c75511f800ec52e8f4e217b7a8d29f0a880931` | `repository-checks` passed strict types and regression/static audits; all artifact digests and request/result/checkpoint identities matched; patch empty |
| Write-bearing | [#52129371276](https://github.com/Afthen/bsme-reviewer/actions/runs/52129371276) | `d2f0c36088e3ff0e18f82ccb2782c99f8a858faa` | `typescript-focused` passed type contracts, build, and registry checks; generated MCQ renderer patch independently verified and applied |
| Write-bearing | [#52131109907](https://github.com/Afthen/bsme-reviewer/actions/runs/52131109907) | `78199ebd4033e2abf44e2ebadd40cdbef8feb8bd` | `typescript-focused` passed; three shared Study UI runtime outputs independently verified and applied |

The artifact SHA-256 manifests, controller/source SHAs, request/result/checkpoint identities, execution ancestry, and generated Git blob identities were independently checked. The bounded patches were applied to PR #947 through ordinary GitHub commits with expected-head leases. The runner did not receive write credentials and did not push, commit, merge, or deploy. The agent—not the runner—made the decisions and applied the reviewed patches.

Subsequent owner-authorized workspace round trips [#52133956270](https://github.com/Afthen/bsme-reviewer/actions/runs/52133956270) and [#52135153796](https://github.com/Afthen/bsme-reviewer/actions/runs/52135153796) completed read-only and write-bearing profiles. These prove bounded transport, not correctness of the later architecture-audit patch. PR #947 is merged; the superseding architecture branch is PR #973, and a read-only `repository-checks` run against its final exact head remains required after changes stop.

This proves the Level 1 transport for bounded read-only and write-bearing repository tasks. It does not mean the broader agentic CI/CD migration is complete, nor that a successful task substitutes for final PR acceptance. Repeat read-only verification against the final learner-journey PR head after code changes stop. Do not create temporary dispatch issues that violate issue/PR bijection.

The old future-output exemptions for `app.js`, `src/ui/problem_view.js`, and `src/ui/study_activity_definitions.js` were temporary for PR #947. Their TypeScript sources and paired JavaScript outputs now exist on main; `test/typescript_output_allowlist_test.js` no longer exempts them and checks every same-path output against a canonical TypeScript source. Only `src/topics/index.js` and `src/mcq/index.js` remain explicit registry-output exceptions because no same-path TypeScript source exists. Every new generated TypeScript module must be added to the appropriate bounded output profiles and covered by a registry/allowlist test.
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

The bounded verification-only and write-bearing round trips have passed, so Level 1 transport is proven for controlled task profiles. Continue using the workspace as an executor and evidence collector; the reasoning agent interprets results, diagnoses failures, selects retries, reviews patches, and applies them through normal PR governance. Revalidate the final exact PR head and keep the controller's output allowlists synchronized as new TypeScript modules are added.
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

- Run read-only `repository-checks` workspace verification against the final #973 code head after its changes stabilize; earlier read-only/write-bearing round trips prove transport adoption, not correctness of every later patch.
- Complete the source-ownership, curriculum, physical-oracle, learner-evidence, and UI/domain-alignment work tracked by #954; infrastructure must not displace learner outcomes.
- Continue the integrated assurance/controller work in #977/#979. The current Study-session inventory and timestamp model are only the first vertical slice, not an integrated agentic controller or CI/CD migration.
- Baseline workflow fan-out, queue/setup/execution time, duplicate runner-seconds, reruns, and diagnosis cost before Stage 2 consolidation. No measured evidence currently justifies retiring existing workflows.
- Audit candidate duplication (including generated-output sync and branch/agent orchestration wrappers) by responsibility and consumers before retiring anything; preserve the 16-shard matrix and specialized acceptance.
- Workflow, root-agent-contract, permission, repository-setting, and deployment changes remain separately approval-gated. This document does not grant those approvals.
