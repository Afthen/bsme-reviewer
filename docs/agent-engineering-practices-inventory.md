# Verification-first agent engineering practices inventory

**Live baseline.** Reconciled 2026-12-29 against `main` at `418a386ac80735c47aaa179e05e5acf14f3860ae` for [issue #981](https://github.com/Afthen/bsme-reviewer/issues/981). This is an inventory of existing, partial, missing, and deliberately deferred practices. It records implemented guidance and bounded evidence; it does not imply complete repository coverage, universal correctness, or learner competence.

## Owner discussion reconciliation

The three owner-authored discussions named in #981 have been read directly and reconciled with the repository rather than inferred from summaries:

- [Discussion #980 — pstack practices](https://github.com/Afthen/bsme-reviewer/discussions/980) ranks nine practice areas, prioritizes verification of the real application, makes recurring-mistake correction structural, and cautions against copying Cursor-specific tooling, optimizing PR volume, or granting immediate autonomous merging. Those caveats are preserved in the practice inventory and guardrails.
- [Discussion #905 — repository-wide audit](https://github.com/Afthen/bsme-reviewer/discussions/905) distinguishes implemented, verified, validated, and unknown evidence. This adoption consumes that evidence posture without repeating the product/domain audit owned by #954.
- [Discussion #854 — discovery-first engineering knowledge architecture](https://github.com/Afthen/bsme-reviewer/discussions/854) establishes typed provenance-carrying constraints, admissible-state preservation, and the distinction between dimensional compatibility and physical identity. #981 does not alter those product/domain contracts.

## Executive finding

The repository already has substantial verification infrastructure: a real-app browser harness, named learner-journey checks, Study persistence tests, UI-quality checks, bounded Bombadil and formal-assurance pilots, exact-head CI, deterministic task profiles, and governance workflows.

This increment adds routed application-verification, correction, and formal-verification playbooks; one generic Study-session feature-map slice; source-backed correction cases; a five-case evaluation baseline; and a deterministic adversarial verifier with negative controls. The verifier challenges the candidate diff and structured evidence independently of the implementation narrative.

Broad journey coverage, full production write-path historical replay, interruption-run recovery, repeated-session evaluation, human semantic scoring, and general controller integration remain incomplete. The integrated controller belongs to [#977](https://github.com/Afthen/bsme-reviewer/issues/977); #981 supplies reusable practices and a bounded verification pilot without building a second controller.

## Current workstreams

Live heads were rechecked on 2026-12-29. Workstreams other than this PR remain owned by their own issues and PRs.

| Workstream | Current state | Relevance |
|---|---|---|
| [#954 / PR #973](https://github.com/Afthen/bsme-reviewer/pull/973) | Draft, head `358e16a` on a non-main base | Source of product, curriculum, learner-evidence, and architecture findings; owns production persistence remediation. |
| [#977 / PR #979](https://github.com/Afthen/bsme-reviewer/pull/979) | Draft, head `fd433ee` on a non-main base | Sole owner of the integrated agentic engineering-assurance controller and bounded Study-session formal pilot. |
| [#981 / PR #982](https://github.com/Afthen/bsme-reviewer/pull/982) | Draft; deterministic adversarial verifier and negative controls added; final exact-head checks pending | This verification-first practices and verification-tooling increment. |
| [#991 / PR #995](https://github.com/Afthen/bsme-reviewer/pull/995) | Draft, based on current main | Active BSME Integrative/MESL product track; disjoint from #981 and not edited here. |
| [#992 / PR #990](https://github.com/Afthen/bsme-reviewer/pull/990) | Draft; on hold | MELE board-exam preparation is deferred and not advanced here. |
| [#415 / PR #974](https://github.com/Afthen/bsme-reviewer/pull/974) | Draft, non-main base; deferred | Performance work remains behind correctness, architecture, and assurance foundations. |

## Practice inventory

| # | Practice | Status | What exists | What is missing |
|---:|---|---|---|---|
| 1 | Application verification skill and feature map | **Partial** | One routed playbook and one generic Study-session journey map tie real Playwright paths, persisted effects, unit contracts, and exact browser evidence together. Recorded browser evidence includes runs #52458122519 on `164d41a` and #52459508443 on `dfc51b2`; the Study unit contract passed in `audit:rest` #52457703676. | Only one generic journey is mapped; the standalone Study persistence script keeps a fixed-port server separate from the shared harness; successful workspace runs do not retain screenshot/trace paths. |
| 2 | Recurring-mistake correction workflow | **Partial** | Correction playbook and three source-backed cases: invalid persisted-state readers (controlled two-reader historical replay #52449369999), prose/ownership-coupled meta-tests (corrected and exact-head verified in #52455283754), and workflow-success misread as audit-success (step-level reporting rule verified in #52464269307). | Full production persistence/write regression replay against the pre-fix tree remains with #954 / PR #973; no repository-wide rule table is approved; human review of classifications remains outstanding. |
| 3 | Function-level formal verification | **Partial** | Formal-verification playbook routes work to #977 / PR #979; the owner's bounded pilot #52320336065 passed Lean and TLC checks on its exact head. | Function/invariant mapping remains incomplete; finite model/reference results do not prove production TypeScript; no broken-variant negative control or general refinement proof is claimed by #981. |
| 4 | Evidence-backed feature acceptance | **Partial** | Browser diagnostics, screenshots/traces on failure, exact-SHA workflow/workspace evidence, structured checkpoints, and machine-readable feature map/evidence fields. | No common feature-level evidence bundle proves visible behavior, persisted effects, exact app SHA, diagnostics, and cleanup together. |
| 5 | Independent verifier roles | **Partial** | M-08 preserves the single-agent boundary. `scripts/governance/verify_pstack_adoption.mjs` now performs deterministic adversarial checks of scope, discussion reconciliation, evidence paths/commands, ledger consistency, provenance, and prohibited content; negative controls run in `test/agent_independent_verification_test.js`. | Human semantic review has not been obtained; the verifier is scoped to the #981 candidate and is not integrated into the #977 controller; CI checks do not by themselves judge requirement/oracle completeness. |
| 6 | Small independently verifiable work units | **Partial** | One issue/one owning PR, branch lifecycle, exact-head CI, changed-area test selection, bounded task profiles, and coherent-batch rules. | No enforced small acceptance slice or maximum scope per subtask; issue/PR bijection alone does not prevent broad PRs; durable per-subtask decision logs are not enforced. |
| 7 | Task-specific playbooks and skills | **Partial** | Application-verification, correction, and formal-verification playbooks are routed from canonical workspace instructions. | Routing is documentation-level rather than a machine-enforced workflow gate; architecture, physical-domain, assessment-integrity, security, and release playbooks remain to be evaluated. |
| 8 | Agent evaluations and instruction pruning | **Partial** | Five repeatable repository failure/governance cases and a one-session operational baseline with explicit limitations and retain/revise decisions. | Only one observed adoption session; no blinded human scoring or repeated independent sessions; the suite does not measure latent reasoning quality or learner outcomes. |
| 9 | Disciplined autonomous execution and governed merging | **Partial** | CORE_RULES M-10/M-12 and workspace docs define recursive completion, fallback, bounded runs, checkpoints, and recovery. Two browser iterations and a failed repository-checks execution followed by a checkpoint-linked corrected iteration are demonstrated. | Interruption recovery remains untested; Level 0 fallback was not exercised because Level 1 remained available; overnight execution is absent and autonomous merging remains intentionally deferred. |

## Existing capability map

### Application verification

`npm run browser:e2e` orchestrates the real-app checks through `scripts/browser/browser_test_harness.js` and the existing browser journey scripts. Recorded exact-head evidence includes:

- Browser run [#52458122519](https://github.com/Afthen/bsme-reviewer/actions/runs/52458122519) on `164d41ad877910d069ed25774fd3537a00223a9e`: exit 0 in 214,580 ms; requested/checked-out SHAs matched; seven artifact-manifest entries independently verified; empty patch.
- Browser run [#52459508443](https://github.com/Afthen/bsme-reviewer/actions/runs/52459508443) on `dfc51b2fa8294e3da7f8e056a3a9d0379876d9e8`: exit 0 in 182,929 ms; requested/checked-out SHAs matched; seven manifest entries independently verified; empty patch.
- Full strict-TypeScript and non-matrix regression audit [#52457703676](https://github.com/Afthen/bsme-reviewer/actions/runs/52457703676) on `164d41a`: 2,046 tests, zero failures across 150 files; the deterministic Study-session unit test is included there but is not invoked by `browser:e2e`.

The workspace artifact retains command logs and structured execution/checkpoint evidence; the browser profile declares no separate successful screenshot/trace paths. Cleanup paths were inspected, but no separate post-run OS process inventory is captured.

### Agent execution and governance

- `CORE_RULES.md` M-10/M-12 require recursive completion and fallback rather than stopping when a preferred workflow is unavailable; checkpoint-linked continuation and failed-execution recovery are demonstrated, while interruption recovery remains untested.
- `AGENTS.md` enforces single-agent execution, exact-head governance, durable issue/PR state, failure-first resumption, and bounded workspace use.
- `docs/agent-workspace.md` documents the Level 1 GitHub Actions workspace and Level 0 GitHub-native fallback, including checkpoints and recovery.
- `scripts/agent-workspace/tasks.json` defines named profiles and bounded output scopes; `scripts/ci/ci_verification_plan.mjs` owns changed-path validation routing.
- `agent-workspace`, `agent-task-graph`, `agent-ready-queue-handoff`, `branch-lifecycle-audit`, `issue-pr-bijection`, `main-checkpoint-controller`, and `sync-generated-outputs` provide distinct execution and governance mechanisms. The integrated risk-based controller remains #977's responsibility.

### Formal and exploratory assurance

PR #953 merged bounded Bombadil, TLA+/TLC, and Lean proof-of-concept work. PR #979 extends the Study-session lifecycle model and function-level inventory. Keep the distinction explicit between a model, a Lean reference theorem, finite conformance vectors, and a proof about production TypeScript. The pilot does not establish universal correctness or full function coverage.

## Transfer from pstack: mechanisms, not tooling

The upstream pstack material contributes useful mechanisms: reusable app verification, correction of recurring mistakes at the highest effective layer, formal verification tied to production implementation, independent verification roles, small evidence-backed work units, focused playbooks, agent evaluations, and bounded autonomous runs.

Do **not** copy Cursor commands, Cursor runtime assumptions, or Claude-specific agent APIs. Adapt the mechanisms to BSME Reviewer's GitHub Actions workspace, TypeScript build, browser harness, Bombadil/Playwright checks, TLA+/Lean pilots, and repository governance. Do not optimize for PR count, token volume, or agent activity as substitutes for correctness and product value.

## Adoption order and boundaries

1. Finish foundational product/domain and learner-evidence work in #954; use its findings rather than repeating the audit.
2. Complete the integrated controller and assurance architecture in #977.
3. Keep application verification around the existing browser harness; expand the map only for journeys with clear ownership and executable evidence.
4. Route correction and formal-verification playbooks to the owning product/controller work; do not create a competing assurance owner.
5. Run deterministic/adversarial or human independent verification with separate inputs, exact-head evidence, bounded repair authority, and no self-certification; never spawn another reasoning agent under M-08.
6. Grow the evaluation set from real failure modes before expanding or pruning instructions.
7. Consider longer autonomous runs only after isolation, durable decisions, stop conditions, and evidence contracts exist.

**Autonomous merging is not part of this increment.** Merge authority remains governed and separate from implementation. Performance work remains deferred. Assessment availability must not be represented as demonstrated learner competence.

## First operational slice - application verification

- `docs/agent-skills/application-verification/SKILL.md` defines exact-SHA selection, real-app browser driving, persisted-effect inspection, failure evidence, cleanup, and truthful reporting.
- `docs/app-feature-map.json` and `docs/agent-skills/application-verification/features/` map one generic Study-session lifecycle/recovery journey to unit and browser commands, entry points, persisted effects, evidence, and gotchas. They exclude subject-specific curriculum and Integrative Subject work.
- `docs/agent-workspace.md` routes the existing `browser-e2e` task profile to the playbook without adding a runner, workflow, task profile, or controller.
- The standalone Study persistence script keeps its own fixed-port server; convergence with the shared harness remains a documented future change rather than an unverified refactor.

## Independent verification pilot

`scripts/governance/verify_pstack_adoption.mjs` is a deterministic adversarial verifier for the #981 candidate diff. It reads a candidate commit and its main base from Git objects, so it does not depend on the working tree when evaluating another revision. Run it from the repository root:

```sh
node scripts/governance/verify_pstack_adoption.mjs --candidate <exact-candidate-sha> --base <main-sha>
```

The verifier checks:

- exact commit provenance, a clean worktree for exact-head runs, and non-empty diff;
- changed paths remain within the authorized documentation, test, and migration/tooling boundary;
- added content avoids credential patterns, runtime network APIs, and dynamic code execution;
- all three owner discussions are reconciled and stale inaccessible/not-piloted claims are rejected;
- every structured evidence path exists and every mapped command resolves;
- correction-ledger status, verification SHA, corroboration, ownership, and skip evidence are internally consistent;
- every referenced 40-character commit SHA resolves in repository history;
- feature-map verification binds requested and checked-out SHAs and complete evidence fields.

The verifier's negative controls in `test/agent_independent_verification_test.js` inject synthetic violations for prohibited paths, stale discussion claims, unresolved ledger state, missing evidence paths/commands, network/secret content, and missing commits, and require the verifier to reject each one. The exact final candidate SHA and machine-readable verifier result are recorded in the issue #981 / PR #982 canonical status record after the final commit; embedding that SHA inside the verified commit itself would be self-referential.

This process is deterministic and independent of the implementer's narrative, but it is not a proof of engineering semantics, browser behavior, or human judgment. M-08 still prohibits delegating to a second reasoning agent. Human semantic review and #977 controller integration remain separate.

## First correction case - invalid persisted learner state treated as absence

`docs/agent-skills/correction/SKILL.md` defines the correction procedure and `docs/agent-corrections/ledger.json` records the recurring class. Two independent reader boundaries are evidenced: mastery/replica storage (`src/mastery/storage.ts`) and structured-assessment evidence/drafts (`src/ui/assessment/structured_assessment_view.ts`). The persistence ADR records the broader risk.

The owning product/audit PR is #954 / [PR #973](https://github.com/Afthen/bsme-reviewer/pull/973); it links preservation regressions and exact-head BSME evidence. Controlled replay [#52449369999](https://github.com/Afthen/bsme-reviewer/actions/runs/52449369999) executed both historical helpers from `bc88421b3739e386edb33bba0938f19a73effa3` and reproduced malformed `{}`/`[]` fallbacks with fail-closed assertions observed red. Full production write-path replay remains outstanding and owned by #973; #981 does not modify production files or take over that PR.

## Correction cases two and three - agent meta-test and reporting errors

- **Documentation/skill meta-tests coupled to incidental prose or checkout ownership.** Ten false-red CI runs are recorded in the ledger. The correction replaced exact prose/placement assumptions with structured evidence and semantic-section checks, made external owner test files explicit, and passed strict TypeScript plus the targeted suite in [#52455283754](https://github.com/Afthen/bsme-reviewer/actions/runs/52455283754) on `d8847a27b3c57de4978465adc5e156f833ebe55f`.
- **Workflow success misread as a branch-lifecycle audit pass.** In runs #52459068084 and #52460522976 the workflow and preflight concluded success while the audit job was skipped with reason `pull-request-is-draft`. The correction requires reporting workflow, preflight, audit, and mark-complete conclusions separately. The durable assertion and ledger evidence passed in [#52464269307](https://github.com/Afthen/bsme-reviewer/actions/runs/52464269307) on `dd655f86160d4f67c4f112fec59850e2aa89afe3`.

## Evaluation and bounded-execution evidence

`docs/agent-evaluations/` contains five repeatable repository failure/governance cases and a one-session operational baseline. The baseline records exact runs, three test-fixture failures, zero scope violations, governance passes, controlled historical replay, browser iterations, and checkpoint-linked continuation. It is not a statistically meaningful benchmark, independent reasoning evaluation, or learner-outcome measure. Decisions to retain M-08 and M-10/M-12, clarify verifier wording, and revise test-authoring practice are recorded rather than claimed as generalizable proof.

Bounded execution evidence includes:

- Two browser iterations (#52449480770 and #52450867071) with verified artifact manifests and checkpoint linkage.
- Failed repository-checks run #52456050447, which exposed missing migration-inventory entries and shallow-checkout replay assumptions and retained its failure checkpoint.
- Corrected iteration #52460049570 resuming from that exact execution/checkpoint, passing strict TypeScript and full `audit:rest` on `dfc51b2fa8294e3da7f8e056a3a9d0379876d9e8` with nine verified manifest entries and an empty patch.
- Interruption recovery remains untested; Level 0 fallback was not exercised because Level 1 remained available.

## Remaining adoption work

1. Run final exact-head strict TypeScript, targeted/full regression, browser, and review-ready governance checks after the coherent documentation/tooling batch; record exact candidate results in the owning issue/PR.
2. Obtain human semantic review where judgment matters; the deterministic verifier is scoped to the #981 candidate and does not replace it.
3. Coordinate full production persistence/write-path historical replay with #954 / PR #973; do not take over that PR's production files.
4. Demonstrate interruption recovery if a safe bounded test becomes available; exercise Level 0 fallback only if Level 1 is genuinely unavailable.
5. Repeat evaluation cases in later independent sessions and obtain human scoring for judgment-dependent criteria.
6. Integrate any general verification/controller contract changes through #977 rather than duplicating its controller here.
