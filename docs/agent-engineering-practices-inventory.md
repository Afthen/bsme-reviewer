# Verification-first agent engineering practices inventory

**Live baseline.** Reconciled 2026-12-29 against `main` at `be367347372d83f7cf3e6183a463c47e5f58d6b4`. This is the first deliverable for [issue #981](https://github.com/Afthen/bsme-reviewer/issues/981), arising from [discussion #980](https://github.com/Afthen/bsme-reviewer/discussions/980). It inventories existing, partial, missing, and deliberately deferred practices. This increment adds an application-verification playbook, one generic Study-session feature-map slice, and a correction playbook with one source-backed recurring-failure case; none implies complete feature coverage or a fully proven correction.

## Executive finding

The repository already has substantial verification infrastructure: a real-app browser harness, named learner-journey checks, Study persistence tests, UI-quality checks, bounded Bombadil and formal-assurance pilots, exact-head CI, deterministic task profiles, and governance workflows.

The gap is not “there are no tests.” This increment now supplies routed application-verification and correction playbooks, a bounded feature-map slice, and a first correction ledger case. End-to-end browser evidence, historical-red replay, broad journey coverage, independent verifier roles, and measured agent quality remain incomplete. The integrated controller belongs to [#977](https://github.com/Afthen/bsme-reviewer/issues/977); this issue adds reusable practices and skills without building a second controller.

## Current workstreams

| Workstream | Current state | Relevance |
|---|---|---|
| [#954 / PR #973](https://github.com/Afthen/bsme-reviewer/pull/973) | Draft, head `358e16a` | Source of product, curriculum, learner-evidence, and architecture findings. Do not repeat this audit. |
| [#977 / PR #979](https://github.com/Afthen/bsme-reviewer/pull/979) | Draft, head `fd433ee` | Sole owner of the integrated agentic engineering-assurance controller and bounded Study-session formal pilot. |
| [#981 / PR #982](https://github.com/Afthen/bsme-reviewer/pull/982) | Draft, last reviewed head `0116476` | Verification-first skills and practices; this PR adds application-verification and correction playbooks without duplicating #977. |
| [#415 / PR #974](https://github.com/Afthen/bsme-reviewer/pull/974) | Draft, based on a non-main branch; deferred | Performance work remains behind correctness, architecture, and assurance foundations. |

## Practice inventory

| # | Practice | Status | What exists | What is missing |
|---:|---|---|---|---|
| 1 | Application verification skill and feature map | **Partial** | `browser:e2e`, reusable browser harness, application-verification skill, one generic Study-session feature entry, and linked unit/browser checks. | The playbook and journey have not yet been executed end-to-end on an exact candidate; only one generic journey is mapped; the standalone persistence runner remains separate from the shared harness. |
| 2 | Recurring-mistake correction workflow | **Partial** | A correction playbook and ledger now record one repeated persisted-state failure class across mastery and structured-assessment readers; PR #973 contains preservation regressions. | The historical bad revision has not yet been replayed to prove the new regression fails red; the production fix remains on open PR #973; no repository-wide rule table or static guard has been approved. |
| 3 | Function-level formal verification | **Partial** | Merged bounded Bombadil/TLA+/Lean POCs; current Study-session lifecycle work in #979. | No reusable formal skill; incomplete function inventory/invariant mapping; limited production correspondence; mutation/vacuity and invalid-state contracts remain. |
| 4 | Evidence-backed feature acceptance | **Partial** | Browser diagnostics, screenshots, traces, network/console checks, exact-SHA workflow evidence, machine-readable workspace artifacts. | No common feature-level evidence bundle proves visible behavior, persisted effects, exact app SHA, diagnostics, and cleanup together. |
| 5 | Independent verifier roles | **Partial** | Deterministic tests, task-graph checks, branch audits, and issue/PR bijection run independently of implementation; M-08 intentionally prohibits second reasoning agents. | A human reviewer or independent deterministic/adversarial challenge protocol has not yet been piloted on an exact candidate. CI enforcement alone does not challenge completeness of requirements or oracles. |
| 6 | Small independently verifiable work units | **Partial** | One issue/one owning PR, branch lifecycle, exact-head CI, changed-area test selection, bounded task profiles. | No enforced small acceptance slice or durable per-subtask decision trail; issue/PR bijection alone does not prevent broad PRs. |
| 7 | Task-specific playbooks and project skills | **Partial** | Application-verification and correction playbooks are routed through existing workspace documentation and task profiles. | Architecture, domain correctness, assessment integrity, persistence/formal methods, security, and release playbooks remain unmapped; current routing is documentation-level rather than a machine-enforced workflow gate. |
| 8 | Agent evaluations and instruction pruning | **Missing** | Agent event metadata/audits, evidence cache, workflow-run lookup. | No repeatable or blinded evaluation suite for agent correctness, evidence quality, scope discipline, or instruction changes. Event observability is not evaluation. |
| 9 | Disciplined autonomous execution and governed merging | **Partial** | CORE_RULES M-10/M-12 define recursive completion and mandatory fallback; AGENTS.md and the workspace docs define one-agent execution, bounded runs, task records, checkpoints, failure-first resumption, and recovery boundaries. | No end-to-end multi-iteration run has demonstrated interruption, checkpoint continuation, failure recovery, and final exact-head acceptance as one lifecycle. Overnight execution is absent; autonomous merging is intentionally deferred. |

## Existing capability map

### Application verification

The `browser:e2e` command already orchestrates real-app browser checks through `scripts/browser_test_harness.js`. Existing journeys cover learner workflows, Study persistence/reload, equation selection, and physical-unit behavior. The harness starts the app, waits for readiness, drives browser actions, and captures diagnostics. The future verification skill should orchestrate these existing tools, not replace them.

### Agent execution and governance

- `CORE_RULES.md` M-10/M-12 require recursive completion and fallback rather than stopping when a preferred workflow is unavailable.
- `AGENTS.md` enforces single-agent execution, exact-head governance, durable issue/PR state, failure-first resumption, and bounded workspace use.
- `docs/agent-workspace.md` documents a Level 1 GitHub Actions workspace and Level 0 GitHub-native fallback, including budgets, progress, checkpoint verification, and continuation.
- `scripts/agent-workspace/tasks.json` defines named profiles and bounded output scopes.
- `scripts/ci_verification_plan.mjs` selects validation from changed paths.
- `agent-workspace`, `agent-task-graph`, `agent-ready-queue-handoff`, `branch-lifecycle-audit`, `issue-pr-bijection`, `main-checkpoint-controller`, and `sync-generated-outputs` provide distinct execution and governance mechanisms.
- These are useful building blocks, but they do not yet form a risk-based agentic controller or independent verifier swarm.

### Formal and exploratory assurance

PR #953 merged bounded Bombadil, TLA+/TLC, and Lean proof-of-concept work. PR #979 extends the Study-session lifecycle model and function-level inventory. Keep the distinction explicit between a model, Lean reference theorem, finite conformance vectors, and a proof about production TypeScript. The pilot does not establish universal correctness or full function coverage.

## Transfer from pstack: mechanisms, not tooling

The upstream pstack material contributes useful mechanisms: reusable app verification, correction of recurring mistakes at the highest effective layer, formal verification tied to production implementation, independent verification roles, small evidence-backed work units, focused playbooks, agent evaluations, and bounded autonomous runs.

Do **not** copy Cursor commands, Cursor runtime assumptions, or Claude-specific agent APIs. Adapt the mechanisms to BSME Reviewer's GitHub Actions workspace, TypeScript build, browser harness, Bombadil/Playwright checks, TLA+/Lean pilots, and repository governance.

## Adoption order and boundaries

1. Finish foundational product/domain and learner-evidence work in #954; use its findings rather than repeating the audit.
2. Complete the integrated controller and assurance architecture in #977.
3. Build one project-local application-verification skill around the existing browser harness and map one high-value learner journey end to end.
4. Add correction and formal-verification playbooks only where the inventory and real failure history justify them.
5. Pilot human or deterministic/adversarial independent verification with separate inputs, exact-head evidence, bounded repair authority, and no self-certification; do not spawn another reasoning agent under M-08.
6. Build an agent-evaluation set from real repository failure modes before expanding or pruning instructions.
7. Consider longer autonomous runs only after isolation, durable decisions, stop conditions, and evidence contracts exist.

**Autonomous merging is not part of this increment.** No unrestricted overnight merge should be introduced. Merge authority remains governed and separate from implementation. Performance work remains deferred behind foundational correctness and assurance. Assessment availability must not be represented as demonstrated learner competence.


## First operational slice — application verification

- `docs/agent-skills/application-verification/SKILL.md` defines the project-local procedure for exact-SHA selection, real-app browser driving, persisted-effect inspection, failure evidence, cleanup, and truthful reporting.
- `docs/app-feature-map.json` and `docs/agent-skills/application-verification/features/` map one generic Study-session lifecycle/recovery journey to existing unit and browser commands, including user-facing entry points, persisted effects, evidence, and gotchas. They explicitly exclude subject-specific curriculum and Integrative Subject work.
- `docs/agent-workspace.md` routes the existing `browser-e2e` task profile to this playbook. No new runner, workflow, task profile, or controller is introduced.
- The feature map labels checks as defined but not executed in this change. The playbook has not yet been run end-to-end. A later exact-head browser run must prove launch, readiness, one mapped journey, evidence persistence, and cleanup before the skill is called verified.
- The legacy Study persistence browser script currently uses a standalone fixed-port server rather than the shared `withBrowserCase` harness. This is documented as a gap; no unverified refactor is bundled into this adoption increment.

## Remaining adoption work

The correction loop has source-backed recurrence and a controlled historical reader-helper replay; full production write-path replay and independent review remain outstanding. A first agent-evaluation case set and one-session operational baseline now exist, but repeated sessions and human scoring remain outstanding. Core stop/recovery rules already exist in CORE_RULES M-10/M-12 and the workspace contract; what remains is an end-to-end multi-iteration interruption/recovery demonstration. Controller changes remain under #977.


## First correction case — invalid persisted learner state treated as absence

The new `docs/agent-skills/correction/SKILL.md` defines the PStack correction procedure and `docs/agent-corrections/ledger.json` records the first recurring class. It is evidenced in two independent reader boundaries: mastery/replica storage (`src/mastery/storage.ts`) and structured-assessment evidence/drafts (`src/ui/structured_assessment_view.ts`). The persistence ADR also documents the broader risk.

The owning product/audit PR is #954 / [PR #973](https://github.com/Afthen/bsme-reviewer/pull/973); the correction record links its MCQ, formula/unit, and structured-assessment preservation regressions and exact-head BSME run [#52326082807](https://github.com/Afthen/bsme-reviewer/actions/runs/52326082807). This PR does not change those production files or take over that PR. The historical bad-revision red replay remains outstanding, so the case is only partially proven. Controller-level integration remains under #977.
