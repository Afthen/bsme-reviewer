# BSME Reviewer agent responsibility and enforcement matrix

**Policy:** agents own intent, architecture, diagnosis, and engineering judgment; deterministic infrastructure enforces objective constraints. A prompt, self-reported status, patch, screenshot, or success label is not independent evidence.

## Responsibility by lifecycle

| Lifecycle | Agent responsibility | System / GitHub responsibility | Evidence |
|---|---|---|---|
| Intent and planning | Interpret the owner's objective, define coherent outcomes, dependencies, and acceptance scenarios. | Preserve issues as the sole planning authority; keep the dependency graph acyclic and task ownership explicit. | GitHub Issues; `CORE_RULES.md` M-05; `AGENTS.md` E-21. |
| Authorization | Never infer approval from task IDs, issue markers, or prior agent output. | Enforce GitHub token permissions and protected-change boundaries. | `CORE_RULES.md` I-09/I-10; workflow permissions. |
| Workspace request | Select a registered profile and propose bounded changes. | Validate request schema, exact source SHA, safe paths, fixed task profiles, budgets, and request identity. | `schemas/agent-workspace/`; `scripts/agent-workspace/request.cjs`. |
| Execution | Inspect results, diagnose failures, revise the implementation, and choose the next iteration. | Run on an ephemeral exact-SHA checkout; execute only committed profiles; collect logs, patch, checkpoint, and manifest. | `.github/workflows/agent-workspace.yml`; `scripts/agent-workspace/*.cjs`. |
| TypeScript and generated output | Author typed source and preserve domain semantics. | Compile with strict options and verify generated JavaScript against TypeScript. | `tsconfig*.json`; `npm run verify:types`; generated-output workflow. |
| Regression and browser verification | Design complete acceptance scenarios and investigate counterexamples. | Run deterministic Node tests, static audits, Playwright learner journeys, UI quality, and browser-performance checks on exact heads. | `.github/workflows/tests.yml`, `ui-quality.yml`, `browser-performance.yml`. |
| Task graph and lifecycle | Maintain accurate issue/PR ownership and checkpoints. | Capture read-only issue/PR/branch snapshots, validate task graph and branch relationships, and cache immutable evidence. The dedicated audit jobs use `actions:write` only for Actions cache persistence; they have no repository-content, issue, or PR write permission. | `agent-task-graph-core.yml`; `branch-lifecycle-core.yml`; associated `.cjs` validators. |
| Integration | Review semantic correctness, scope, and user-visible outcomes. | Use short-lived branches and ordinary PRs; verify exact base/head, dependencies, required checks, and unresolved discussions before merge. | GitHub PR and exact-head check records. |
| Deployment | Distinguish integrated source from production delivery. | Build and deploy the exact merged `main` SHA; verify deployment provenance. | `deploy.yml`; Pages deployment and artifact evidence. |

## Non-negotiable ownership rules

1. GitHub is authoritative for issue, PR, branch, commit, workflow-run, and deployment state.
2. Task profiles are committed repository configuration; requests cannot provide arbitrary shell commands.
3. The workspace runner has no repository write token, secrets, OIDC, commit, push, PR mutation, or deployment authority.
4. TypeScript is authoritative for migrated modules; generated browser JavaScript is not independently hand-edited.
5. Learner records, imported question banks, browser profiles, and personal data remain local and are never included in CI artifacts or fixtures.
6. Static conflict detection is not an atomic lease. GitHub concurrency groups serialize a workflow group only; they do not create a distributed write-ownership database.
7. A governance capability is not mandatory for unrelated work until its representative end-to-end path is demonstrated. During governance implementation, the bootstrap exception in `AGENTS.md` applies.
8. Audit jobs may receive the narrow `actions:write` scope solely to persist immutable checkpoints/evidence caches; they never receive `contents:write`, `issues:write`, or `pull-requests:write`.
9. A merged PR is not production delivery. Deployment must correspond to the exact merged `main` SHA.

## Current adoption status

The BSME repository already has a strict TypeScript build, generated-output synchronization, a GitHub-hosted workspace workflow, regression/matrix/REST checks, browser performance, UI quality, and Pages deployment workflows. This PR adds the Wallet-derived read-only task-graph and branch-lifecycle audit system plus rate-aware snapshots, evidence caching, event metadata diagnostics, and handoff reporting.

The governance system is not considered fully adopted merely because these files merge. The exact-main audit, workspace request-to-artifact round trip, branch lifecycle report, post-CI coalescing behavior, and Pages provenance path must be demonstrated. No atomic lease service or custom merge queue is claimed or introduced.

## Change discipline

Update this matrix in the same PR as material changes to the execution lifecycle. Identify the actual enforcement path, authoritative data source, failure behavior, recovery semantics, and independent tests. Document limitations rather than describing intended behavior as implemented.
