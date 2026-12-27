# Engineering assurance assessment

**Audit snapshot:** `38de13ebe2814533424c677534794e31299eaf8f` on `main` (2026-12-28 UTC).  
**Purpose:** Evidence-backed assessment for issue [#952](https://github.com/Afthen/bsme-reviewer/issues/952).  
**Decision status:** Investigation only. No new testing framework, runtime telemetry system, formal-methods toolchain, or release gate is approved by this document.

## Executive finding

BSME Reviewer already has a substantial deterministic assurance foundation: strict TypeScript checks, generated-output parity, Node regression tests, independent engineering oracles, a 16-shard derivation matrix, Playwright/Chromium journeys, accessibility/UI checks, specialized spatial and statement-corpus checks, governance audits, and exact-source release validation.

The current gap is not simply a lack of tools. It is that the repository has not yet demonstrated a single traceable assurance map connecting each critical product invariant to its authoritative contract, implementation boundary, verification method, limitations, and exact-source evidence. The repository also has no committed TLA+ specifications or Lean projects at this audit snapshot, and no demonstrated Bombadil integration. Runtime diagnostics are strong inside the existing browser-test harness, but this audit found no evidence of a production telemetry/observability system—and the local-first learner-data boundary makes indiscriminate telemetry inappropriate.

**Recommendation:** retain Playwright and the current deterministic gates; first improve invariant-to-test traceability and add property-based tests at the lowest useful domain layer. Run a bounded Bombadil compatibility experiment only after reviewing its full browser requirements and proving it against one real learner workflow. Consider one small TLA+/TLC model for the Study/Test lifecycle only if the authoritative transition contract can be stated precisely. Defer Lean adoption until a concrete mathematical claim has a material assurance gap and a credible path connecting the formal statement to the TypeScript implementation. Do not adopt all four layers as a tool quota.

## 1. Audit method and limits

Inspected the exact `main` tree and commit above; root `AGENTS.md`, derived `CORE_RULES.md`, `README.md`, `docs/architecture.md`, `docs/units-and-formulas.md`, `docs/learning-design.md`, `docs/adaptive-learning-evidence.md`, `docs/curriculum-coverage.md`, `docs/browser-testing.md`, `docs/agent-workspace.md`, `docs/agentic-engineering.md`, the package manifest, TypeScript migration baseline, and the active PR/issue/check inventory. Reviewed primary project documentation for Bombadil, TLA+ tools/TLC, and Lean 4.

This is a repository-structure and contract audit, not a local execution of the test suite. The connected GitHub path does not provide an interactive shell or arbitrary command execution. Existing Actions evidence is identified by exact run and SHA where available. No Bombadil, TLC, or Lean proof-of-concept was executed. No claim is made that this report completes every acceptance item in #952.

## 2. Current assurance inventory

### 2.1 Executable and browser testing

The repository documents and registers:
- Pinned `playwright-core` 1.66.1 and Chromium for real-browser checks.
- A shared `withBrowserCase` harness using an isolated browser context and the actual static application.
- Runtime capture of uncaught page errors, console errors, failed requests, and HTTP 5xx responses.
- Failure screenshots, Playwright traces, and JSON diagnostics, with cleanup in `finally`.
- Dedicated Study persistence and learner-journey browser verifiers, plus equation selection, pressure-unit, accessibility, privacy/offline KaTeX, and interface checks.
- Node regression, strict TypeScript, generated-output freshness, registry, and type-contract checks.
- A 16-shard derivation matrix and specialized UI, browser-performance, spatial-visual, and statement-corpus workflows.

The browser harness is not merely a screenshot runner: it asserts visible outcomes and persisted state, and it distinguishes viewport emulation from physical-device validation. The existing named journeys cover important lifecycle behaviors, but named examples do not explore arbitrary action sequences or establish all invariants for all possible inputs.

The package manifest contains no Bombadil or general property-based testing dependency. The inspected tree contains no TLA+ (`.tla`, `.cfg`) or Lean (`.lean`, `lakefile`) sources. This is an exact path inventory at the audit SHA, not a claim that no external/manual experiments have ever occurred.

### 2.2 Runtime debugging and observability

**Already present:** browser-test runtime diagnostics, trace and screenshot artifacts, structured JSON failure output, static audit scripts, and tracing utilities under `scripts/lib/`.

**Not demonstrated by this audit:** a production runtime diagnostic pipeline, persistent application error journal, performance telemetry service, or remote error-reporting system. Do not add one by default. Learner progress and imported content are local-first and private; diagnostic evidence must not capture real learner records, response contents, imported banks, browser profiles, or identifying data. Synthetic reproduction, explicit user-initiated export, and redacted artifacts are safer starting points.

The concrete improvement is better correlation of existing diagnostics with claim ID, test case, exact commit, browser/runtime version, and state-transition context—not collecting more data without a defined failure mode.

### 2.3 Formal methods

No committed TLA+ model, TLC configuration, Lean project, or formal proof source was found in the exact repository tree. There is therefore no current repository evidence of model-checked lifecycle properties or machine-checked mathematical theorems.

Potential high-value TLA+ subject: the Study/Test session lifecycle, including plan creation, question exposure, answer submission, timeout, early termination, refresh/restore, and completion. This is a finite-state candidate only after the transition semantics and persistence contract are reconciled. Model state must distinguish planned, presented, answered, assisted/revealed, persisted, and terminal states; otherwise a small model could prove the wrong abstraction.

Potential Lean subjects are narrower: a stable algebraic lemma or a mathematically precise property of a numerical method. Dimensional analysis and unit conversion may appear attractive, but a Lean proof of a formalized unit algebra does not prove that production TypeScript uses the same definitions or preserves the theorem at runtime. A trustworthy bridge would need an explicit shared specification, translation/conformance checks, or generated implementation whose correctness argument is itself established. That cost is not justified merely by the existence of Lean.

## 3. Candidate tools and what they establish

| Capability | What it can establish | What it cannot establish alone | Current recommendation |
|---|---|---|---|
| Playwright | Deterministic real-browser journeys, visible outcomes, browser persistence and interaction behavior for exercised scenarios | Exhaustive action-sequence coverage, all domain inputs, physical-device behavior, learner competence | **Retain.** It is complementary, not obsolete. |
| Property-based tests | Invariants over generated input spaces at the domain/contract layer; shrinking can produce smaller counterexamples | Correctness of the generator itself, browser rendering, or the physical meaning of an incorrect oracle | **Prioritize.** Start where pure typed functions and independent oracles already exist. |
| Bombadil | Its current project describes property-based exploration of web and terminal UIs, correctness properties, local/CI execution, and Antithesis integration | It does not automatically replace deterministic journeys, independent domain oracles, or prove application implementation correctness | **Trial only.** Compatibility and reproducibility against this app remain unverified. |
| Runtime diagnostics | Faster localization and reproducibility of failures when diagnostic signals are tied to a specific transition and build | Correctness by absence of observed errors; durable learning or engineering correctness | **Improve existing harness first.** No remote telemetry by default. |
| TLA+ / TLC | Exhaustive exploration of a bounded formal state model and checking of stated safety/liveness properties under declared assumptions | Conformance of the TypeScript implementation to the model, unmodeled behavior, or unbounded system behavior | **One bounded pilot if contract-ready.** Study/Test lifecycle is the leading candidate. |
| Lean 4 | Machine-checked proof that a formal theorem follows from the encoded definitions and assumptions | That the encoded definitions match product intent or that production JavaScript/TypeScript implements them | **Defer.** Select a proof target only after identifying a material unverified mathematical claim and an implementation bridge. |

### Bombadil identity and current public project status

The exact project linked in #952 is `antithesishq/bombadil`. Its official repository describes it as property-based testing for web and terminal UIs and links to the Bombadil Manual, installation guide, and examples. The manual describes autonomous exploration and validation of UI correctness properties, with local, CI, and Antithesis execution modes. The public repository showed active development in December 2026 and a releases section; that is evidence of current activity, not proof of production suitability or compatibility with this repository.

The current repository's browser contract is Playwright/Chromium and the actual app is a static native-ES-module site. Bombadil's actual browser-driver, browser/version, instrumentation, assertion-language, seed/replay, shrinking, artifact, license, and CI behavior must be checked against the current manual and exercised in a reproducible proof of concept before adoption. The source material inspected so far is insufficient to claim it can drive this app without adaptation.

### TLA+ / TLC

The official `tlaplus/tlaplus` repository describes TLC as a model checker for TLA+ specifications and documents command-line use through `tla2tools.jar`; its current instructions require Java 11 or later. This is a model-checking toolchain, not a drop-in test runner. Its value depends on a precise abstract state machine, invariants, fairness assumptions, and a state space that can be explored within bounded CI resources.

### Lean 4

The official Lean learning/documentation site describes Lean as a functional programming language and theorem prover for formalizing mathematics and formal verification. It provides separate learning paths for programming, theorem proving, and mathematical formalization, and points to Mathlib. Lean is a proof assistant with an ongoing formalization and review cost, not a way to mechanically certify arbitrary existing TypeScript.

## 4. Invariant-to-assurance map (initial)

| Critical claim | Canonical owner | Existing evidence observed | Residual assurance gap |
|---|---|---|---|
| Physical quantities, units, and equations preserve domain semantics | `docs/units-and-formulas.md`, typed quantity/unit contracts, topic models | Strict type contracts, dimensional/unit tests, topic-specific independent numerical oracles, solver-admission tests | Need a traceable coverage map from each high-risk claim to independent oracle and property tests; no Lean conformance bridge |
| Generated questions preserve canonical knowledge and assessment semantics | `docs/architecture.md`, assessment contracts and generation modules | Runtime validation, generation tests, provenance and misconception-backed distractor checks | Need broader property coverage across generated combinations and clearer claim-level traceability |
| Assisted/revealed work is not represented as independent learner evidence | `docs/learning-design.md`, `docs/adaptive-learning-evidence.md`, mastery/evidence contracts | Learner-state and mastery tests; PR #947 merged the exposure-only UI semantics, process-based outcomes, interruption restore, and retry-preserves-slot behavior after exact-head browser acceptance | Need exhaustive transition-sequence exploration or a bounded formal model; delayed retention and transfer remain separate empirical outcomes |
| Refresh/retry/timeout/early end preserve session semantics | Study session and persistence subsystem contracts; learner-journey issue #946 | Dedicated Playwright persistence and learner-journey checks | More generated sequences, crash/recovery combinations, and state-model-to-implementation traceability |
| User-visible failures are diagnosable without leaking private learner data | `docs/local-data-and-privacy.md`, `docs/browser-testing.md` | Browser error/console/request capture, trace, screenshot, JSON artifacts | No demonstrated privacy-reviewed production diagnostics; redaction and artifact policy should be explicit |
| Release represents the exact validated source | `AGENTS.md`, `docs/agentic-engineering.md`, deploy workflow | Exact-SHA CI/release gates and artifact/manifest design | Every final main SHA still requires a verified successful deployment and public manifest; CI success is not deployment proof |

This is an initial map, not a declaration that every listed existing test currently passes on this SHA. It identifies the authoritative contract and evidence class, and makes remaining gaps explicit.

## 5. Prioritized direction

### P0 — Make assurance traceable before adding tools

1. Assign stable identifiers to the highest-risk product invariants in their existing canonical specifications; do not create a parallel requirements database.
2. Add a compact test/assurance traceability index generated from or checked against those sources, mapping claim → implementation boundary → test/oracle/model → limitations.
3. Make test output and failure artifacts record the exact source SHA, test identity, environment, and relevant synthetic state.
4. Preserve the independence of engineering oracles. A property test must not calculate its expected answer by calling the same solver or generator it is meant to verify.

### P1 — Add domain-level property testing where it has a clear oracle

Start with deterministic, pure functions whose preconditions and invariants are already explicit: unit conversions and dimensional operations, algebraic transformations, bounded sampler contracts, assessment normalization/grading, and session transition reducers. Choose a property only when a separate oracle or algebraic law supports it. Keep existing example tests as regression fixtures; property tests complement rather than replace them.

For UI action exploration, compare Bombadil with an alternative of adding generated sequences to the existing Playwright harness. The trial must prove:
- The tool can launch and drive the real app in CI using a supported browser/driver.
- Properties can assert visible and persisted product invariants rather than only DOM presence.
- Seeds and action sequences are recorded and replayable.
- Failing sequences are minimized or otherwise reduced to an actionable regression.
- Runtime, flake rate, artifacts, and maintenance burden are measured against the current Playwright baseline.
- Synthetic learner data and local-first privacy constraints are preserved.

No replacement decision is justified until this comparison is complete.

### P2 — Improve runtime diagnostics without creating a telemetry product

Enrich the current test diagnostics with stable invariant/test identifiers, exact environment and source identity, and sanitized state-transition summaries. Keep diagnostics local to CI/development unless a separately justified, privacy-reviewed user-facing export is designed. Never persist learner answer content in routine logs.

### P3 — One TLA+ pilot, conditional on a stable lifecycle contract

Model one bounded Study/Test lifecycle slice, not the whole application. Candidate safety properties include:
- A question is not counted as learner-presented before actual exposure.
- A timeout does not transform an unanswered presented item into an incorrect attempt.
- A restored session cannot advance or duplicate terminal evidence merely because restore/retry occurred.
- Completion/early-end/timeout are mutually coherent terminal outcomes under the specified lifecycle.
- Assisted/revealed response state never silently becomes independent evidence.

These are candidate statements only; confirm exact authoritative transition rules before formalizing. State the finite bounds, fairness assumptions, abstractions, and excluded implementation details. Pair every checked invariant with an implementation-level regression and document the missing refinement/conformance proof.

### P4 — Lean remains opt-in and claim-driven

Do not add Lean as a repository-wide requirement. If a concrete mathematical correctness claim remains insufficiently verified after independent tests/property checks, formalize only that stable kernel. Document the definitions, theorem, assumptions, proof dependencies, and the boundary to production code. If the TypeScript implementation is not mechanically derived from or checked against the formal definition, state that limitation prominently.

## 6. CI/CD implications

- **Every change:** existing strict types, generated-output parity, targeted tests, and canonical change-aware routing remain the baseline. Add property suites to the same path-aware policy only after stable runtime and flake measurements.
- **Ready PR / main:** retain full deterministic regression, the 16-shard derivation matrix, UI/browser/performance/spatial/corpus gates where applicable, and exact-head verification.
- **Nightly or scheduled:** broad randomized UI exploration and larger TLC state spaces may be appropriate after deterministic replay, bounded runtime, and artifact retention are proven. Nightly success must not silently replace required per-change checks for critical invariants.
- **Release:** formal methods and property tests supplement—not replace—full exact-SHA acceptance, security/privacy gates, deployment provenance, and public release-manifest verification.
- **Failure handling:** preserve minimized counterexamples as deterministic regression cases; do not auto-waive a violated product invariant. A waiver must identify the claim, scope, risk, owner, expiry/revalidation condition, and evidence.
- **Cost control:** measure runner minutes, queue/setup time, flake rate, failure yield, replay success, and diagnosis time. Do not infer that a higher workflow count or formal tool count improves assurance.



### Current release evidence and authorization boundary

The current default branch is `38de13ebe2814533424c677534794e31299eaf8f`; the last verified Pages release is source SHA `ff32a2fe9d0480da3f5e9d604d44b561fbe8aaa1`, deployed by [run #52187896737](https://github.com/Afthen/bsme-reviewer/actions/runs/52187896737). The public `release.json` was checked by the workflow and matched that exact repository/source identity. Main advanced afterward through a documentation-only merge; the deployed application source remains the verified `ff32a2f` snapshot.

**Authorization gap:** the release was triggered automatically after merge, with no direct owner approval recorded. The workflow YAML has no explicit owner-approval step, and the environment reviewer policy could not be inspected through the available integration. Exact release identity is verified; authorization-policy compliance is not. Do not treat successful deployment as evidence that this approval gap is acceptable.

## 7. Decisions and open work

| Capability | Decision at this audit | Evidence still required |
|---|---|---|
| Playwright | Retain as deterministic browser-journey layer | Exact-head learner-journey acceptance and merge completed in PR #947; broader generated-sequence and empirical learning-evidence gaps remain |
| Domain property testing | Prioritize a bounded pilot | Pick one high-value invariant with an independent oracle; measure runtime and counterexample quality |
| Bombadil | Trial further; do not replace Playwright | Full manual/license review and a real-app CI proof of concept with deterministic replay and minimized failures |
| Runtime diagnostics | Improve existing harness | Redaction review, stable invariant IDs, and evidence correlation; no production telemetry by default |
| TLA+/TLC | Conditional bounded pilot | Finalize Study/Test transition contract and prove model-to-implementation traceability limits are acceptable |
| Lean 4 | Defer | Identify one material theorem, formalization expertise/ownership, and credible implementation correspondence |

No new dependency or release gate is introduced by this assessment. No proof of concept has been run; the next execution should be a separately reviewable bounded trial, not an implied adoption.

## 8. Sources

### Repository sources at audit SHA

- [AGENTS.md](../AGENTS.md)
- [CORE_RULES.md](../CORE_RULES.md)
- [README.md](../README.md)
- [Architecture](architecture.md)
- [Units and Formula Language](units-and-formulas.md)
- [Learning Design](learning-design.md)
- [Adaptive Learning Evidence](adaptive-learning-evidence.md)
- [Curriculum and Licensure Coverage Evidence](curriculum-coverage.md)
- [Browser Testing](browser-testing.md)
- [Agent Workspace](agent-workspace.md)
- [Agent-led Engineering and CI/CD](agentic-engineering.md)
- [package.json](../package.json)
- [TypeScript migration baseline](../scripts/typescript-migration-baseline.json)

### Primary external sources consulted

- [Bombadil repository](https://github.com/antithesishq/bombadil)
- [Bombadil Manual — Introduction](https://antithesishq.github.io/bombadil/browser/1-introduction.html)
- [TLA+ tools and TLC repository](https://github.com/tlaplus/tlaplus)
- [Lean — official learning and documentation](https://lean-lang.org/learn/)
- [Mathlib 4](https://github.com/leanprover-community/mathlib4)

External project descriptions establish the projects' stated purposes, not their suitability for this repository. Suitability remains subject to the reproducible proof-of-concept criteria above.
