---
name: formal-verification
description: Select and scope Lean or TLA+/TLC verification for high-consequence BSME Reviewer behavior, and distinguish formal-model results from production implementation evidence.
---

# BSME Reviewer formal verification

## Purpose and ownership

Use this playbook when a change affects a high-consequence pure function, lifecycle/state machine, persistence protocol, concurrency/retry behavior, numerical kernel, or another claim for which example tests leave material state/input space unexplored.

Before acting, read `AGENTS.md`, `CORE_RULES.md`, the authoritative subsystem contract, and the owning issue. Read [the engineering assurance assessment](../../engineering-assurance-assessment.md) as historical context, not as a live inventory. The current integrated assurance controller, formal artifact ownership, and Study-session pilot belong to [#977 / PR #979](https://github.com/Afthen/bsme-reviewer/issues/977) and [PR #979](https://github.com/Afthen/bsme-reviewer/pull/979). This skill is a task playbook only: do not create a second formal controller, workflow, task profile, evidence registry, or acceptance policy, and do not edit another owner's formal artifacts.

The repository's formal pilot has been deliberately bounded. Its source tree and exact head may live on the draft #979 branch rather than `main`; inspect the live PR and checkout SHA before assuming `formal/**` or `tla/**` exists in the current tree.

## Choose the claim before the tool

Select a promise the implementation makes, where violation has meaningful user or engineering impact and the existing tests do not adequately reach the failure space. Prefer the strongest risk-justified target, not the easiest theorem or a quota of formal artifacts.

Write the claim in ordinary language and identify:
- Preconditions and admissible inputs/state.
- Postconditions and observable failure behavior.
- Safety invariants and, where relevant, liveness/progress properties.
- The exact production functions, state transitions, persistence boundaries, and generated runtime files involved.
- What the model/proof abstracts away and why that abstraction is acceptable.

Do not formalize a behavior whose authoritative semantics are still disputed. Resolve the contract with its owner first.

## Let the question choose the method

- **Lean / theorem proving:** use for stable mathematical statements, pure functions, algebraic laws, bounded data-structure properties, or reference algorithms where definitions and proof assumptions can be stated precisely. A theorem proves the encoded definitions and assumptions; it does not prove that production TypeScript uses those definitions.
- **TLA+ / TLC:** use for ordering and interaction questions: lifecycle transitions, persistence, retry, cancellation, timeout, restore, concurrency, and workflow orchestration. State variables and actions must correspond to real production concepts. State finite bounds, fairness assumptions, stuttering behavior, and excluded environment effects explicitly.
- **Property/differential tests:** use against the real implementation when the available formal tool checks only an abstract model or reference function. Expected results must come from an independent oracle or separately justified invariant, not the implementation being checked.
- **Playwright/Bombadil:** use for user-visible browser behavior and action-sequence exploration. These complement, rather than replace, function-level or state-machine reasoning.

Do not add Lean/TLA+ merely because the tools exist. Prefer the lowest-cost method that actually answers the claim.

## Model and implementation correspondence

For every formal artifact, create an explicit mapping from:
1. Each model variable/action or theorem definition to production types/functions/state.
2. Each formal property to the authoritative contract and production regression test.
3. Each assumption/bound to the production behavior it excludes.
4. Each counterexample to a reproducible scenario in the application's vocabulary.

A finite TLA+ state-space pass proves only the configured model within its bounds and assumptions. A Lean reference-model theorem proves only the encoded reference model. Neither is, by itself, a proof of production TypeScript or generated JavaScript.

For implementation correspondence, use the strongest practical bridge:
- Differential vectors that execute both the formal/reference side and the actual production runtime.
- Property tests over the actual production functions with independent expected results.
- Generated/checkable contracts or runtime assertions where they preserve one authoritative specification.
- Mutation/fault-injection controls that demonstrate the tests or model detect a representative violation.

Document remaining refinement gaps. Do not label finite vector agreement as a general refinement proof.

## Negative controls and falsifiability

A verification that has never been shown to fail on a relevant defect may be vacuous or disconnected from the implementation. Before calling a new formal skill proven:
1. Identify a representative broken variant (removed guard, reordered transition, invalid state admitted, incorrect terminal reason, or equivalent defect).
2. Run the formal check or linked conformance test against that controlled variant.
3. Confirm that the expected property/test fails and preserves an actionable counterexample.
4. Restore the intended source and verify the clean candidate passes again.
5. Record the broken-variant SHA or patch, exact commands, results, and cleanup.

Do not weaken the property, widen assumptions, or change the model merely to make a broken implementation pass. If a negative control has not been executed, mark the verification draft/partial.

## Existing BSME Reviewer pilot — reuse, do not duplicate

The current Study-session pilot is owned by #977 / PR #979. Its bounded artifacts include:
- `formal/assurance-inventory.json`: function/invariant coverage, formal relationships, and explicit proof gaps.
- `formal/lean/`: Lean reference-model theorem and conformance executables.
- `tla/StudySessionLifecycle.tla` and `tla/StudySessionLifecycle.cfg`: finite Study-session lifecycle model and TLC property configuration.
- `scripts/governance/verify_study_session_formal_conformance.mjs`: finite differential comparison against the production Study-session runtime.
- `test/study_session_test.js` and `test/formal_assurance_inventory_test.js`: production behavior and assurance-inventory checks.
- `.github/workflows/formal-assurance-poc.yml`: exact-head Lean/TLC proof-of-concept workflow, with pinned toolchain/action versions.

Check the live PR #979 head and workflow result before relying on any artifact. The inventory itself explicitly records unmodeled invariants and distinguishes abstract TLA+ analogues, reference-model theorems, and finite differential evidence. Do not generalize its results to functions, state transitions, or domains outside the recorded scope.



### Observed Study-session pilot evidence (owner PR #979)

At the live draft PR #979 head `fd433ee33858285d07f30312bb387be0a6458c57`, [formal-assurance workflow #52320336065](https://github.com/Afthen/bsme-reviewer/actions/runs/52320336065) completed successfully:

- Lean job built the pinned toolchain and checked the reference theorems; the differential harness matched 12 finite Study-session vectors and 14 finite agent-event marker vectors against the production TypeScript runtime.
- TLC job used the pinned TLA+ 1.8.0 tool with Java 17; it reported no invariant error, 775 states generated, 281 distinct states, and an empty work queue.
- The same PR head's [BSME Reviewer Tests #52320336653](https://github.com/Afthen/bsme-reviewer/actions/runs/52320336653) passed.

This is a bounded pilot owned by #977, not evidence that the whole application or all exported Study functions are formally verified. The Lean results are reference-model theorems plus finite differential vectors; TLC checked the configured finite lifecycle model. The inventory records unmodeled invariants and the missing general refinement argument. No negative-control/broken-variant result is claimed by this PStack adoption PR. Check the live PR #979 head and runs before reuse.

## Run and record evidence

For the current Study-session pilot, when the relevant files are present on the exact checkout:
- Lean: run the repository's pinned `lake` build/executable commands from `formal/lean`; the existing workflow invokes `lake build` and the finite conformance script.
- Differential conformance: `node scripts/governance/verify_study_session_formal_conformance.mjs`.
- TLC: use the pinned TLA+ TLC 1.8.0 JAR, Java 17, and the committed `tla/StudySessionLifecycle.cfg` against `tla/StudySessionLifecycle.tla`, with the exact command in `.github/workflows/formal-assurance-poc.yml`.
- Deterministic production tests: `node --test test/study_session_test.js` and `node --test test/formal_assurance_inventory_test.js`.

Do not copy unpinned download commands, invent new versions, or silently replace the workflow's pinned dependencies. Prefer the existing workflow on the exact PR head when it is available; a local command is not a substitute for exact-head Actions evidence.

Record the repository, branch, exact source SHA, tool versions, command, bounds/assumptions, checked properties/theorems, state counts, conformance-vector count, workflow run, artifact/counterexample, and limitations. A green workflow is only one input: inspect whether every declared property was actually checked and whether the model/test can detect a relevant defect.

## Review, maintenance, and handoff

For every material formal change:
- Re-read the authoritative behavior contract and current formal inventory.
- Check that the source functions and generated runtime outputs still match the recorded coverage.
- Inspect proof assumptions, state bounds, fairness, dead variables, unreachable states, and vacuous properties.
- Re-run exact-head proof/model checks and linked production tests after every material source/model change.
- Obtain human or deterministic/adversarial independent challenge where required; repository rule M-08 allows subagents only for wide search and read-only review and does not make a subagent an independent certifier.
- Keep residual risks and unverified correspondence explicit.

When the implementation changes without rechecking the formal artifact, mark the coverage stale and route the update to #977. Do not update another owner's proof inventory merely to make it appear current.

## Evidence language

Distinguish:
- A theorem about a Lean reference model from a theorem about production code.
- A finite TLC model-check result from an unbounded proof.
- A finite differential vector set from a refinement proof.
- A test that exercises a production function from a proof of all its possible behaviors.
- A passing model from a model that accurately represents the production contract.

Never claim universal correctness, complete function coverage, or implementation correspondence unless the exact evidence establishes it.