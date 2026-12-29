# Verification-first agent engineering practices inventory

**Live baseline.** Reconciled 2026-12-29 against `main` at `418a386ac80735c47aaa179e05e5acf14f3860ae`. This is the first deliverable for [issue #981](https://github.com/Afthen/bsme-reviewer/issues/981), arising from [discussion #980](https://github.com/Afthen/bsme-reviewer/discussions/980). It inventories existing, partial, missing, and deliberately deferred practices. This increment adds application-verification, correction, and formal-verification playbooks, one generic Study-session feature-map slice, and a source-backed correction case; none implies complete feature coverage or a fully proven correction.

## Executive finding

The repository already has substantial verification infrastructure: a real-app browser harness, named learner-journey checks, Study persistence tests, UI-quality checks, bounded Bombadil and formal-assurance pilots, exact-head CI, deterministic task profiles, and governance workflows.

The gap is not “there are no tests.” This increment now supplies routed application-verification, correction, and formal-verification playbooks, a bounded feature-map slice, and two source-backed correction cases. A representative exact-SHA browser run and controlled historical reader-helper replay now have evidence. Broad journey coverage, full production write-path historical replay, independent verifier roles, repeated-session evaluation, and interrupted-run recovery remain incomplete. The integrated controller belongs to [#977](https://github.com/Afthen/bsme-reviewer/issues/977); this issue adds reusable practices and skills without building a second controller.

## Current workstreams

| Workstream | Current state | Relevance |
|---|---|---|
| [#954 / PR #973](https://github.com/Afthen/bsme-reviewer/pull/973) | Draft, head `358e16a` | Source of product, curriculum, learner-evidence, and architecture findings. Do not repeat this audit. |
| [#977 / PR #979](https://github.com/Afthen/bsme-reviewer/pull/979) | Draft, head `fd433ee` | Sole owner of the integrated agentic engineering-assurance controller and bounded Study-session formal pilot. |
| [#981 / PR #982](https://github.com/Afthen/bsme-reviewer/pull/982) | Draft; browser suite passed on verified head `fe0b54d`; main reconciliation and final rerun in progress | Verification-first skills and practices; this PR adds application-verification and correction playbooks without duplicating #977. |
| [#415 / PR #974](https://github.com/Afthen/bsme-reviewer/pull/974) | Draft, based on a non-main branch; deferred | Performance work remains behind correctness, architecture, and assurance foundations. |

## Practice inventory

| # | Practice | Status | What exists | What is missing |
|---:|---|---|---|---|
| 1 | Application verification skill and feature map | **Partial** | `browser:e2e` passed on exact candidate `164d41a` in [#52458122519](https://github.com/Afthen/bsme-reviewer/actions/runs/52458122519); the generic Study journey, readiness checks, and browser evidence are mapped. The full audit also ran the Study-session unit contract. | Only one generic journey is mapped; `test/study_session_test.js` passed in audit:rest [#52457703676](https://github.com/Afthen/bsme-reviewer/actions/runs/52457703676) but is not part of browser:e2e; successful screenshot/trace files are not separately retained; standalone persistence runner remains separate. |
| 2 | Recurring-mistake correction workflow | **Partial** | A correction playbook and ledger record three recurring classes: persisted-state readers normalizing invalid evidence, replayed in [#52449369999](https://github.com/Afthen/bsme-reviewer/actions/runs/52449369999); meta-tests encoding incidental prose/section/ownership assumptions, corrected and verified in [#52455283754](https://github.com/Afthen/bsme-reviewer/actions/runs/52455283754); and workflow-success/audit-skipped misreporting, corrected by a step-level reporting rule and verified on exact head in [#52464269307](https://github.com/Afthen/bsme-reviewer/actions/runs/52464269307) after [#52459068084](https://github.com/Afthen/bsme-reviewer/actions/runs/52459068084) and [#52460522976](https://github.com/Afthen/bsme-reviewer/actions/runs/52460522976). | Full production persistence/write regressions against the pre-fix tree remain unrun; the structural and ownership-aware meta-test correction passed on exact head; full production persistence/write-path replay remains outstanding; production fix remains on open PR #973; no repository-wide rule table or static guard has been approved. |
| 3 | Function-level formal verification | **Partial** | A formal-verification playbook routes work to #977 / PR #979. Its exact-head pilot [#52320336065](https://github.com/Afthen/bsme-reviewer/actions/runs/52320336065) passed Lean (12 Study-session and 14 marker vectors) and TLC (775 generated / 281 distinct states, no errors). | Function/invariant mapping remains incomplete; the pilot is bounded; finite reference/model results do not prove all production TypeScript; no broken-variant negative control or general refinement proof is claimed. |
| 4 | Evidence-backed feature acceptance | **Partial** | Browser diagnostics, screenshots, traces, network/console checks, exact-SHA workflow evidence, machine-readable workspace artifacts. | No common feature-level evidence bundle proves visible behavior, persisted effects, exact app SHA, diagnostics, and cleanup together. |
| 5 | Independent verifier roles | **Partial** | Deterministic tests, task-graph checks, branch audits, and issue/PR bijection run independently of implementation; M-08 intentionally prohibits second reasoning agents. | A human reviewer or independent deterministic/adversarial challenge protocol has not yet been piloted on an exact candidate. CI enforcement alone does not challenge completeness of requirements or oracles. |
| 6 | Small independently verifiable work units | **Partial** | One issue/one owning PR, branch lifecycle, exact-head CI, changed-area test selection, bounded task profiles. | No enforced small acceptance slice or durable per-subtask decision trail; issue/PR bijection alone does not prevent broad PRs. |
| 7 | Task-specific playbooks and project skills | **Partial** | Application-verification, correction, and formal-verification playbooks are routed through existing workspace documentation. | Architecture, physical-domain correctness, assessment integrity, security, and release playbooks remain to be evaluated; current routing is documentation-level, not a machine-enforced workflow gate. |
| 8 | Agent evaluations and instruction pruning | **Partial** | Five repeatable repository failure/governance cases and a one-session operational baseline, including two exact-SHA browser executions and explicit instruction-retention/revision decisions. | Only one reasoning-agent session; no blinded human scoring or repeated independent sessions; the suite does not measure latent reasoning quality or learner outcomes. |
| 9 | Disciplined autonomous execution and governed merging | **Partial** | CORE_RULES M-10/M-12 and workspace docs define recursive completion, fallback, bounded runs, checkpoints, and recovery; two exact-SHA browser iterations completed with independently verified artifacts and checkpoint-linked continuation; a failed repository-checks execution was followed by a corrected iteration 2 using the exact failed checkpoint. | Continuation and failed-execution recovery are demonstrated; interruption recovery remains untested, and Level 0 fallback was not needed because Level 1 remained available. Overnight execution is absent; autonomous merging is intentionally deferred. |

## Existing capability map

### Application verification

The `browser:e2e` command orchestrates real-app browser checks through `scripts/browser_test_harness.js`. It passed on exact candidate `164d41a` in [run #52458122519](https://github.com/Afthen/bsme-reviewer/actions/runs/52458122519), including readiness, 29 learner journeys, Study persistence/reload, equation selection, pressure-unit behavior, and responsive interface checks. The workspace artifact retains the command log and structured execution/checkpoint evidence; the profile has no separate successful screenshot/trace paths. The unit-level `test/study_session_test.js` contract passed as part of the full `audit:rest` suite [#52457703676](https://github.com/Afthen/bsme-reviewer/actions/runs/52457703676); it is not included in the browser command.

### Agent execution and governance

- `CORE_RULES.md` M-10/M-12 require recursive completion and fallback rather than stopping when a preferred workflow is unavailable; this adoption run demonstrated checkpoint-linked continuation and failed-execution recovery; interruption recovery remains untested, and Level 0 fallback was not needed.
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
4. Add correction and formal-verification playbooks only where the inventory and real failure history justify them. The formal playbook routes actual proof/model work to #977 and does not create a competing assurance owner.
5. Pilot human or deterministic/adversarial independent verification with separate inputs, exact-head evidence, bounded repair authority, and no self-certification; do not spawn another reasoning agent under M-08.
6. Build an agent-evaluation set from real repository failure modes before expanding or pruning instructions.
7. Consider longer autonomous runs only after isolation, durable decisions, stop conditions, and evidence contracts exist.

**Autonomous merging is not part of this increment.** No unrestricted overnight merge should be introduced. Merge authority remains governed and separate from implementation. Performance work remains deferred behind foundational correctness and assurance. Assessment availability must not be represented as demonstrated learner competence.


## First operational slice — application verification

- `docs/agent-skills/application-verification/SKILL.md` defines the project-local procedure for exact-SHA selection, real-app browser driving, persisted-effect inspection, failure evidence, cleanup, and truthful reporting.
- `docs/app-feature-map.json` and `docs/agent-skills/application-verification/features/` map one generic Study-session lifecycle/recovery journey to existing unit and browser commands, including user-facing entry points, persisted effects, evidence, and gotchas. They explicitly exclude subject-specific curriculum and Integrative Subject work.
- `docs/agent-workspace.md` routes the existing `browser-e2e` task profile to this playbook. No new runner, workflow, task profile, or controller is introduced.
- The feature map records a real browser:e2e pass on exact candidate `164d41a`, including readiness, the mapped Study journey, persistence/reload checks, and structured run evidence. The unit contract passed in the full non-matrix audit; successful screenshot/trace retention is not claimed.
- The legacy Study persistence browser script currently uses a standalone fixed-port server rather than the shared `withBrowserCase` harness. This is documented as a gap; no unverified refactor is bundled into this adoption increment.

## Remaining adoption work

The correction loop has source-backed recurrence and a controlled historical reader-helper replay of both historical functions; full production write-path replay and independent review remain outstanding. A five-case evaluation set and one-session baseline now include two exact-SHA browser runs and checkpoint-linked continuation, but repeated sessions and human scoring remain outstanding. Core stop/recovery rules already exist in CORE_RULES M-10/M-12 and the workspace contract; failed-run recovery is now demonstrated; interruption recovery remains unproven, and Level 0 fallback was not needed because Level 1 remained available. Controller changes remain under #977.


## First correction case — invalid persisted learner state treated as absence

The new `docs/agent-skills/correction/SKILL.md` defines the PStack correction procedure and `docs/agent-corrections/ledger.json` records the first recurring class. It is evidenced in two independent reader boundaries: mastery/replica storage (`src/mastery/storage.ts`) and structured-assessment evidence/drafts (`src/ui/structured_assessment_view.ts`). The persistence ADR also documents the broader risk.

The owning product/audit PR is #954 / [PR #973](https://github.com/Afthen/bsme-reviewer/pull/973); the correction record links its MCQ, formula/unit, and structured-assessment preservation regressions and exact-head BSME run [#52326082807](https://github.com/Afthen/bsme-reviewer/actions/runs/52326082807). This PR does not change those production files or take over that PR. The historical bad-revision red replay remains outstanding, so the case is only partially proven. Controller-level integration remains under #977.
