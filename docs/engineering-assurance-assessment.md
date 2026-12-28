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


## 9. Supplemental verification and owner clarification — 2026-12-28

This supplemental research snapshot was originally checked against `main` at `98e900e6323213fe3327e79556979c56856741ff`. Current main is `27db79ec3e3dca67dfa4d4c1f1be301939f34e3f`; the POC results below remain pinned to their exact source heads and run IDs, not represented as a live audit of every later commit. Repository-specific claims in Sections 1–8 remain tied to their recorded audit snapshot unless stated otherwise.

### 9.1 Bombadil: current release and compatibility implications

The official [Bombadil releases page](https://github.com/antithesishq/bombadil/releases) identifies **v0.9.0**, released 17 December 2026, as the latest release observed during this supplemental check. The [official manual](https://github.com/antithesishq/bombadil/blob/7e3056c32f31b85a186230ad52d779778df79b29/docs/manual/src/03-specification-language.md) documents browser specifications as TypeScript or JavaScript ES modules exporting temporal properties and action generators. Browser defaults include checks for uncaught exceptions, unhandled promise rejections, error logs, HTTP 4xx/5xx responses, and general navigation/semantic-element interaction generators. A specification can add domain-specific extractors and invariants over captured browser states.

The current release notes also record material compatibility changes: browser `ScrollUp`/`ScrollDown` actions were replaced by `Scroll`; `lastAction` changed shape; `--allow-url` now restricts navigation and instrumentation; and the browser driver was updated to Chromium 158. The project documents WebDriver BiDi support for Firefox, Ladybird, and Chromium. These are versioned compatibility facts, not a guarantee that the current BSME Reviewer harness or its CI runner works with Bombadil.

**Implication for this repository:** Bombadil is a genuine UI property-based exploration candidate, not a synonym for Playwright and not merely a wrapper around the current Playwright tests. It can generate action sequences and check invariants across observed states; Playwright remains the better fit for deterministic named journeys, tightly controlled fixtures, and precise setup/teardown. A meaningful comparison must test both against the same static app origin and the same invariant. The proof of concept must pin v0.9.0, use an explicit origin allow-list, prohibit writes to real learner data, capture seed/action trace and screenshots, verify replay, and record whether a failure can be reduced to a deterministic regression. It must also measure setup/runtime and false-positive/flake rates against the existing Playwright baseline. **A bounded v0.9.0 application proof of concept has since been executed; see Section 9.5 for the exact source head, run result, and limitations. That trial establishes compatibility for the bounded local fixture only, not general adoption.**

Primary sources:
- [Bombadil v0.9.0 release notes](https://github.com/antithesishq/bombadil/releases/tag/v0.9.0)
- [Bombadil browser specification language](https://github.com/antithesishq/bombadil/blob/7e3056c32f31b85a186230ad52d779778df79b29/docs/manual/src/03-specification-language.md)
- [Bombadil getting started](https://github.com/antithesishq/bombadil/blob/7e3056c32f31b85a186230ad52d779778df79b29/docs/manual/src/02-getting-started.md)

### 9.2 TLA+ and TLC: function-level and composed behavior

The official [TLA+ tools documentation](https://lamport.azurewebsites.net/tla/tools.html) describes TLC as an explicit-state model checker that can check safety and liveness properties of executable TLA+ specifications. This is appropriate for functions whose externally observable behavior depends on state, call ordering, concurrency, retries, cancellation, or recovery.

The owner clarified that formal-methods evaluation must cover ordinary software functions and workflows, not only engineering equations. The model-selection criteria are therefore expanded:

- Model a stateful function or operation as an action with explicit preconditions, inputs, outputs, state effects, and error outcomes.
- Model sequences and interleavings of calls, including duplicate requests, retries, interruption, timeout, persistence, and restoration.
- State safety properties (forbidden outcomes never occur) and liveness properties (required progress eventually occurs) from authoritative product contracts.
- Identify the TypeScript implementation boundary, transition mapping, and executable conformance tests for every modeled action.
- State finite bounds, abstraction choices, fairness assumptions, and omitted implementation details.

TLA+ is not the preferred formalism for every pure, stateless function. For a pure function, a precise algebraic contract plus property-based/differential tests may be cheaper and more direct; Lean may be considered for a theorem whose mathematical proof adds material assurance. TLA+ is most valuable where function composition and state transitions create an interleaving/state-space risk that ordinary example tests do not adequately explore.

The first bounded Study-session lifecycle pilot is recorded in Section 9.7. It checks a two-activity finite abstraction and its explicit safety invariants; it does not model the complete assessment lifecycle, assistance/reveal provenance, or the full TypeScript implementation. Draft PR #979 extends the same lifecycle abstraction with finite timestamp invariants, but that remains a separate, unmerged model. Each checked property still needs an implementation-level regression, and model-to-test traceability is **not** implementation refinement.

### 9.3 Lean: proving software functions and the implementation boundary

The [official Lean language reference](https://lean-lang.org/doc/reference/latest/) describes Lean as both an interactive theorem prover for mathematics and software verification and a functional programming language. Its minimal kernel checks proof terms; its programming features allow definitions and algorithms to be represented directly in Lean. Lean can therefore be used to specify and prove properties of software functions—not just physical equations—including preconditions/postconditions, invariants, totality/termination, algebraic laws, and correctness of algorithms or transformations.

However, the theorem applies to the definitions encoded in Lean. A separately written Lean model does not prove that a production TypeScript function implements it. The implementation-linkage options have materially different assurance levels:

1. **Specification plus differential/property testing:** define the contract and a reference function in Lean, compare the TypeScript implementation over generated and adversarial inputs. This is useful conformance evidence, but remains testing, not a proof of all TypeScript executions.
2. **Verified implementation as the production source:** implement a small critical kernel in Lean and use Lean's supported compilation/runtime boundary as the production implementation. This avoids a second hand-maintained TypeScript algorithm only if the application can call the compiled artifact through a small, reviewed interface. Interoperability, browser support, bundle size, build reproducibility, and trusted runtime/compiler assumptions must be measured first.
3. **Generated or translated TypeScript with a sound refinement argument:** only claim implementation correctness if the translation/code-generation path and its trusted computing base justify that conclusion. A handwritten port, matching JSON schema, or shared test fixtures alone are not such a proof.

The first Lean software-function pilot is recorded in Section 9.8: a Study-session reference model, twelve function-level theorems, and twelve finite differential vectors against production TypeScript. The result proves the Lean reference definitions and supplies finite conformance evidence; it does not prove all TypeScript executions. Future targets still require stable semantics, an independent oracle, explicit implementation correspondence, and a stated trusted computing base.

Primary sources:
- [Lean language reference](https://lean-lang.org/doc/reference/latest/)
- [Theorem Proving in Lean 4 — introduction](https://lean-lang.org/theorem_proving_in_lean4/Introduction/)
- [Lean 4 system description and compiler](https://lean-lang.org/papers/lean4.pdf)

### 9.4 Updated decision boundary

| Capability | Supplemental conclusion | Current decision |
|---|---|---|
| Playwright | Deterministic named browser journeys and detailed setup/teardown remain valuable. | Retain. |
| Bombadil v0.9.0 | Three bounded local-app explorations completed with zero property violations and retained trace/diagnostics; see 9.5. This validates the pinned trial fixture, not general application coverage. | Retain as an optional exploratory layer; do not replace Playwright or make it a release gate. |
| TLA+/TLC | The finite two-activity Study-session model completed with 112 states generated, 30 distinct states, and no invariant violations; see 9.7. No TypeScript refinement is established. | Retain selectively for high-risk stateful lifecycles with explicit implementation correspondence. |
| Lean 4 | Twelve function-level theorems and twelve finite TypeScript conformance vectors passed; see 9.8. The reference model is separate from production TypeScript. | Retain selectively for small, high-value functions; do not claim universal implementation proof. |
| Runtime diagnostics | Existing Playwright diagnostics already provide a base; correlate traces to stable claims and source revisions. | Improve existing harness; no default production telemetry. |

Issue #952's investigation and bounded proof-of-concept acceptance were completed and closed by PR #953. Sections 9.5–9.9 record the executed Bombadil, TLC, Lean, and runtime-diagnostics evidence and its limits. This does **not** complete the integrated agentic-assurance or CI/CD transformation; that follow-through is tracked separately by #977 and draft PR #979. No new production dependency, release gate, or broad telemetry is authorized by these pilots.


### 9.5 Completed bounded Bombadil application trial

The bounded proof of concept was delivered in PR #953:

- `bombadil/bsme-reviewer.spec.ts` imports the v0.9.0 temporal-property and browser-extractor APIs, includes Bombadil's default browser diagnostics/actions, and asserts that the application title, main landmark, and workspace navigation remain present throughout exploration.
- `scripts/bombadil/serve.mjs` reuses the repository's existing isolated static-server helper, so the trial exercises the exact checked-out application rather than a remote deployment or a synthetic replacement.
- `.github/workflows/bombadil-poc.yml` installs `@antithesishq/bombadil@0.9.0` without changing the product dependency manifest or lockfile, runs a bounded single-worker 45-second browser-fuzz campaign against the local app, and uploads traces/diagnostics for seven days. The default same-origin exploration boundary is retained; the browser context is disposable and contains only synthetic state.

This is a compatibility/operability pilot, not evidence that Bombadil catches every assessment or learner-evidence defect. In addition to the application-shell properties, the current specification checks a contract-backed persisted Study-session invariant: the outcome list must equal the completed queue prefix, its length must equal the cursor, nonterminal sessions must retain a current queue item, completed sessions must end at queue exhaustion, the presented activity must be the current item, and timeout attribution must agree with the exposed activity and terminal reason. The property reads only the synthetic session record in the disposable browser context; it does not inspect or claim learner mastery. The exact-head run [#52210453706](https://github.com/Afthen/bsme-reviewer/actions/runs/52210453706) completed three exploration runs with zero property violations and uploaded an 11.6 MB trace/diagnostic artifact ([artifact 18016560864](https://github.com/Afthen/bsme-reviewer/actions/runs/52210453706/artifacts/18016560864), seven-day retention). Its exploration reached navigation, reload, viewport changes, inputs, Test-session launch, curriculum selection, MCQ Review, and other learner controls. This establishes repeatable CI operation and one domain-specific persisted-state property against the exact local application checkout; it does not establish complete learner-state invariants or justify replacing Playwright or making Bombadil a required release gate.

Bombadil's v0.9.0 `LICENCE` file is MIT. This resolves the basic license-identification question for the pinned trial version, but does not replace a repository-level dependency review.


### 9.6 Runtime debugging and diagnostic evidence

The existing [browser-testing contract](./browser-testing.md) and `scripts/browser_test_harness.js` already provide a concrete runtime-debugging layer for CI:

- Each browser case uses the real static application, a fresh Chromium browser/context, an ephemeral loopback server, and waits for the `bsme:app-ready` performance mark.
- The harness records uncaught page errors, console errors, failed requests, and HTTP 5xx responses.
- On failure it retains a full-page screenshot, Playwright trace, and JSON diagnostics under `browser-artifacts/`; cleanup closes the context, browser, and server in `finally`.
- The existing setup is test-only and isolated. It does not add persistent learner telemetry or ship diagnostics in the product bundle.

This is a meaningful baseline, not a complete runtime-observability system. Current gaps include: no stable application operation/transition ID that joins a UI failure to the domain function and persisted state transition; no general structured event stream for non-browser execution; limited resource profiling (CPU, memory, long tasks, storage latency); no retained success trace by default; and no production crash/telemetry service. The local-first/privacy constraint argues against adding broad production telemetry by default. The proportionate next improvement is test/development-only correlation: attach exact commit, workflow/run, browser/version, viewport, seed, session-transition identifier, and sanitized operation context to failure artifacts. Do not capture question/answer content, personal learner data, or persistent learner records. Any opt-in production diagnostics would require a separate explicit privacy and data-retention decision.

### 9.7 TLA+ / TLC Study-session model result

The bounded model is in `tla/StudySessionLifecycle.tla` with its TLC configuration in `tla/StudySessionLifecycle.cfg`. It models a two-activity Test session and the actual lifecycle shape represented by `src/core/study_session.ts`: present, complete, duplicate callbacks, pause/resume, deadline, timeout, early finish, and restore.

The pinned TLA+ tools v1.8.0 JAR was downloaded and SHA-256 verified before execution. The exact-head run [#52210453694](https://github.com/Afthen/bsme-reviewer/actions/runs/52210453694) completed successfully: **112 states generated, 30 distinct states, no invariant violations**. The checked safety invariants cover type/state validity, ordered outcome-prefix integrity, outcomes only for previously presented activities, coherent terminal reasons, completion at queue exhaustion, deadline-gated timeout, no outcome for the unanswered timed-out activity, correct timeout-target exposure semantics, and no timeout target on early finish.

The model intentionally makes no liveness claim: learner response and external scheduling cannot be assumed fair from the current product contract. The queue is finite and fixed at two activities; time is abstracted to a Boolean deadline-reached state; persistence is represented by a restore transition; UI rendering, browser event ordering, storage implementation, and actual TypeScript execution are not modeled. TLC therefore establishes the invariants for this bounded specification and its transitions only, not implementation refinement.

### 9.8 Lean function-level proof and TypeScript conformance result

A minimal dependency-free Lean 4.37.1 project is in `formal/lean/`. The reference functions cover Study-session presentation, completion, timeout, early finish, and restore. The checked theorems include cursor preservation, presentation idempotence, duplicate-completion no-op behavior, exact cursor advancement and outcome append on eligible completion, timeout-before-deadline no-op behavior, timeout/early-finish preservation of outcomes, restore preservation of cursor/outcomes, and restore idempotence.

The executable Lean reference model emits twelve finite vectors. `scripts/verify_study_session_formal_conformance.mjs` runs the Lean executable and compares the projections with the actual generated JavaScript for the TypeScript Study-session functions. Exact-head run [#52210453694](https://github.com/Afthen/bsme-reviewer/actions/runs/52210453694) passed both the Lean build/proof check and the TypeScript conformance comparison: **12/12 vectors matched**. The vectors cover initial state, first presentation, repeated presentation, one completion, duplicate completion, full completion, timeout before deadline, timeout after presentation, restore of active state, restore of presented state, early finish after partial outcomes, and restore of ended state.

This is function-level formal reasoning plus finite differential conformance evidence. It is **not** a proof of all possible TypeScript executions: the Lean reference model is a separate formal definition, the twelve vectors are finite, and no verified code extraction or mechanically checked refinement from Lean to TypeScript exists. The canonical production source remains TypeScript. The experiment demonstrates a maintainable boundary for selected pure state-transition contracts; broader use requires a generated/shared contract or a reviewed refinement strategy that prevents silent model drift.

### 9.9 Measured pilot cost and recommendation

The pilots are isolated from the product runtime and package lock:

- Bombadil is installed only inside its optional CI workflow, pinned to v0.9.0; no production dependency or lockfile change was made. The bounded fuzz campaign runs one worker for 45 seconds and retains failure/replay artifacts for seven days.
- TLC uses the pinned v1.8.0 JAR with a verified SHA-256 digest; the model itself checks in approximately one second after Java setup.
- Lean uses a pinned v4.37.1 toolchain and a pinned `lean-action` commit; no Mathlib dependency is introduced. Toolchain setup is the main first-run cost; the small proof and vector executable are inexpensive once cached.
- All three workflows are experimental PR-scoped proof-of-concept jobs, not required release gates.

**Recommendation:** retain Playwright for deterministic learner journeys and its existing runtime traces; keep Bombadil as a complementary exploratory/property-testing candidate and add one contract-backed learner-evidence invariant before considering broader use; use TLA+ selectively for stateful lifecycle/persistence/concurrency contracts where the model can be tied to canonical TypeScript transitions; use Lean selectively for small pure, high-value functions where the theorem is precise and a differential/refinement boundary is explicit. Do not formalize every function, replace Playwright, add production telemetry, or make these experimental workflows release-blocking based on these pilots alone.

### 9.10 Integrated agentic-assurance follow-through — draft, not shipped

Issue [#977](https://github.com/Afthen/bsme-reviewer/issues/977) now coordinates the next stage: an agentic controller over registered risk-based validation profiles, exact-SHA evidence provenance, formal correspondence for selected production functions, mutation/fault-injection evidence, runtime diagnostics, and measured workflow simplification. It explicitly preserves deterministic acceptance, independent numerical/accessibility/browser oracles, security boundaries, and release controls.

Draft [PR #979](https://github.com/Afthen/bsme-reviewer/pull/979) is only the first vertical slice. At head `0fb71f198ed881f8a1ed81085a09f1125fdc2fbe`, it adds a machine-readable Study-session assurance inventory, production timestamp validation, malformed-persisted-state regression/fault-injection cases, and a finite TLA+ timestamp extension. The exact-head BSME run passed 715 tests and strict TypeScript; TLC explored 775 states (281 distinct) with no invariant violations; the Lean build passed. These results are recorded in [BSME run #52231297587](https://github.com/Afthen/bsme-reviewer/actions/runs/52231297587) and [formal run #52231297649](https://github.com/Afthen/bsme-reviewer/actions/runs/52231297649).

The current TLA+ timestamp extension uses a finite discrete clock domain `0..6` and a boundary stutter. It is an abstract lifecycle model, not a refinement proof of TypeScript. The current malformed-state tests are fault-injection evidence for timestamp validation, not a general mutation-testing campaign. The Lean timestamp semantics have not yet been added. No integrated agentic controller, automatic repair policy, production runtime-verification layer, measured workflow-cost baseline, or workflow retirement has been delivered. PR #979 remains draft and unmerged.
