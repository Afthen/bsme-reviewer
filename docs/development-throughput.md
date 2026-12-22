# Development throughput and verification design

## Purpose

This document records measured development and CI costs so optimization targets actual feedback latency and confidence, not a smaller test count. It is an evolving evidence record; repository-wide historical conclusions must distinguish complete API history from sampled windows.

## Measured baseline (2026-12-22)

The complete Actions run-history pagination pass enumerated **16,842 workflow runs** across all 169 available pages, dated 2026-11-04 through 2026-12-22. GitHub now reports **16,860** total runs (18 additional runs since that snapshot). This is the repository's full available Actions history at the time of the audit, not a sample. A separate 1,000-commit page audit covers 2026-11-30 through 2026-12-22; the API page cap means it is a recent commit window rather than a claim about all commits ever made.

### Automation fan-out

In the latest 100-run window examined:

- 23 ready-queue handoffs, 20 post-PR task-graph audits, and 20 post-PR branch-lifecycle audits ran.
- The same window contained 7 BSME test runs, 7 UI-quality runs, and 7 browser-performance runs.
- The post-PR task-graph audit did not change the authoritative issue DAG, but its completion also triggered a ready-queue handoff. The handoff now listens only to the canonical issue-DAG audit, removing that duplicate downstream run.

### Test and browser cost

Representative run measurements from the audit:

| Suite / activity | Median or measured cost | Interpretation |
|---|---:|---|
| BSME Reviewer Tests | 105 s median in the latest sample | Regression and matrix suite |
| UI Quality | 77 s median | Includes browser interface checks |
| Browser Performance Baseline | 269 s median | Previously repeated a 31 s GitHub-interface check already owned by UI Quality |
| Browser startup benchmark | 100 s in a representative browser run | Statistical benchmark, not a functional journey |
| Study persistence browser checks | 58 s | High-value persisted learner behavior |
| GitHub interface browser check | 31 s | Duplicate removed from Browser Performance |
| Learner journeys | 27 s | Real user-facing behavior; preserve |

The browser PR benchmark now uses 3 startup and 10 interaction repetitions (the benchmark's minimums); main/manual runs retain 10/20. The functional browser journeys and persistence acceptance remain blocking.

### Matrix fan-out

A representative full BSME test workflow created 20 jobs: 16 derivation-matrix shards, one full non-matrix audit, one targeted job, one TypeScript job, and aggregation. The matrix consumed approximately 792 runner-seconds across jobs, including about 478 seconds of test execution and 208 seconds of runner/setup overhead. This is a material runner-cost signal, but it does not by itself prove that fewer shards reduce developer wall-clock latency: parallel execution may shorten the critical path. Shard count must be changed only after comparing per-shard queue time, setup time, execution time, tail latency, and total runner-seconds on the same exact test corpus.

### Historical drift

Sampled BSME test-run medians rose from about 24 seconds in a Dec 6 sample to about 84 seconds on Dec 10 and about 179 seconds in a Dec 21 sample; the Dec 22 sample was about 105 seconds. These are not controlled comparisons: path filters, changed corpus, cancellation, and CI conditions differ. They identify a trend worth reconstructing, not a causal attribution.

A specific trigger regression is established by commit `62fccec5` (Dec 11, PR #507): draft PRs changed from targeted-only verification to running the full 16-shard matrix and full audit on every pull-request event. Exploratory commits therefore incurred heavy verification before the work was ready. The owning architecture branch restored draft targeted + TypeScript checks, deferring full acceptance until ready-for-review.

### Commit fragmentation

PR #879 reached 68 commits across 58 changed files before mainline reconciliation. Its history included small proportionality-engine adjustments, type refinements, generated-output promotion steps, and follow-up fixes. This caused avoidable commit-to-CI amplification. On 2026-12-22 the branch was rebuilt from the exact current main SHA, preserving main's versions of both overlapping files and transplanting the 56 non-conflicting implementation files as one aggregate commit. The PR now has two coherent commits: one mainline reconciliation aggregate and one test-runner/documentation batch. It has 56 changed files and GitHub reports it mergeable. Keep this cadence: one complete source + generated output + invariant test + docs/workflow write set per coherent outcome.

## Test architecture target

The suite should be organized by the risks it protects:

1. **Compile and source contract:** strict TypeScript compiler projects, forbidden unsafe escape hatches, and deterministic generated-output checks.
2. **Engineering truth invariants:** independent physical oracles, dimensional consistency, quantity-kind/unit rules, physical domains, and solver admission.
3. **Knowledge discovery and composition:** deterministic candidate discovery, relation soundness, cross-subject boundary evidence, DAG acyclicity, provenance, and fail-closed uncertainty.
4. **Question lifecycle:** generated premise -> canonical question -> response adapter -> grading/feedback -> learner evidence.
5. **Real browser journeys:** a small number of high-value Chromium paths through actual launch, generation, answer submission, visible feedback, persistence, reload, and recovery.
6. **Performance and accessibility:** separate smoke thresholds and statistical benchmarks; do not conflate functional correctness with noisy performance samples.

Prefer representative and adversarial property/metamorphic cases over per-field/per-branch tests. Retain focused unit tests only for algorithms with genuinely isolated edge cases. A test is redundant when a stronger invariant or journey already protects the same risk; remove it only after mapping that risk to its surviving owner. Independent oracle expectations must not call the implementation under test or reuse its target state.

## Execution tiers

- **Draft feedback:** changed-area deterministic regression + strict TypeScript compile. No full matrix or browser benchmark on each exploratory push.
- **Ready-for-review:** complete domain regression and matrix once on the exact head; real Chromium learner journeys, persistence, UI/accessibility, and performance smoke as path-required.
- **Main:** exact-main verification and deployment provenance.
- **Retries:** diagnose the root cause first. Do not repeat unchanged failed workflows or create extra pushes for cosmetic fixes.

## Next measurements required

- Reconstruct commit/PR/issue lifecycle history across the repository's available lifetime, grouping commits into coherent outcomes rather than treating raw commit count as throughput.
- Obtain per-job queue/start/end times for representative full test runs and browser workflows; distinguish queue delay from execution and setup.
- Compare the same derivation corpus at current shard count and a smaller shard count before reducing fan-out.
- Map every retained test file to its risk owner, runtime, unique assertions, and stronger overlapping coverage. Remove or merge redundant source-fragment tests only after proving coverage remains.
- Measure before/after feedback latency and runner-seconds on comparable exact-head runs.

## Non-goals

Do not remove independent physical oracles, solver/domain boundaries, learner-data migration checks, or real browser journeys to make CI appear faster. Do not optimize the number of test files, assertions, commits, or jobs as vanity metrics.


## Follow-up evidence from the unified architecture branch (2026-12-22)

### Commit-to-CI amplification

PR #879 reached 68 commits. After opening, 20 distinct commit heads each triggered BSME Reviewer Tests, UI Quality, Browser Performance, and Statement Corpus Review wrappers: 82 workflow runs across those 20 pushes. UI/browser work was skipped on draft heads, but wrappers still ran. The draft BSME checks were targeted regression plus strict TypeScript, not the 16-shard full matrix. The original 68-commit history was collapsed into one mainline reconciliation aggregate; a second coherent test-runner/documentation batch followed. This removes the source of repeated per-commit CI churn going forward.

### Full-audit cost and failure quality

The first generated-output promotion mistakenly used the full-verification profile. Its node audit took **289.47 seconds** and reported **1,588 passing tests and one failing assertion**. The sole failure was an unsupported-mode assertion made stale by a transient free-response implementation. The product decision recorded in #875 now explicitly excludes free-form text/essay grading; the current question-kind and response contracts contain no free-response mode. The workflow stopped at the audit, so browser E2E and benchmarks did not run. Source-only output promotion uses the `typescript-focused` profile (build:types + verify:types); full verification is reserved for ready-for-review acceptance.

### Strict source/output inventory

At the audited branch head:

- 149 implementation TypeScript files and 57 declaration files exist under `src/`.
- 454 JavaScript files exist under `src/`; 311 have no same-path implementation TypeScript source.
- Four emitting TypeScript projects now include the 149 implementation TypeScript files represented in the current branch inventory.
- Before this batch, only 84 of the 146 corresponding JavaScript outputs were covered by the `typescript-focused` and `full-verification` allowlists.
- Both trusted profiles now enumerate every emitted application JavaScript output, and a compiler-API invariant test verifies that coverage. This makes missing promotion paths a build-contract failure rather than an inventory-only warning.

### Test strategy interpretation

The full audit is not merely a collection of tiny source fragments: it exercised 1,589 test cases in the measured run, with only one stale capability assertion failing. The expensive part is the breadth of the full audit and the repeated triggering of it/targeted checks across commits, not proof that every test is redundant. Consolidation must map each test to its protected invariant and runtime cost; preserve independent physical oracles, cross-module learner journeys, persistence/reload checks, and fail-closed boundaries. Remove only tests whose risk is demonstrably covered by a stronger invariant or journey.

### Promotion and issue governance

Generated-output promotion now has a lightweight trusted profile for source/output synchronization. The sync workflow is being moved from temporary issue creation to an owner-authored request marker in the existing owning issue's canonical status comment. This preserves the strict one-open-issue/one-owning-PR invariant and avoids separate receipt comments.


### Draft-promotion fallback defect (verified and corrected)

The successful `typescript-focused` promotion itself took 23 seconds. The follow-up exact-head gate then ignored the PR's draft state: it dispatched the full `tests.yml` workflow with an empty `test_files` input, followed by UI Quality and Browser Performance. Those workflow-dispatch runs all passed, but were unnecessary while the PR was still draft:

- Full BSME matrix plus rest: **1m45s**.
- UI Quality: **1m17s**.
- Browser Performance Baseline: **3m26s**.
- End-to-end generated-output sync job: **11m31s**, including queue/wait overhead.

The root cause was not the test suite itself: `tests.yml` already supports a targeted `workflow_dispatch` path when `test_files` is non-empty. The sync workflow failed to pass that input and did not inspect `isDraft`. The corrected workflow now detects the open PR state, dispatches only the source-relevant targeted regression plus strict TypeScript for drafts, and defers UI/browser acceptance until the PR is review-ready. Standalone promotions receive the full regression workflow but do not launch learner-facing UI/browser checks without a PR.

The generated-output request governance test is now included in the normal test inventory, so the comment-trigger, draft-tier, and exact-head behavior are not validated only by the special promotion workflow.


### Shared response contract extension

The assessment core has one typed response evaluator for canonical single-choice identity, unit-converted numeric answers with explicit tolerances, exact accepted symbolic forms within structured fields, and structured multi-field responses. Free-form text, essays, and rubric/prose grading are excluded by the product decision in #875. Algebraic symbolic equivalence is reported as unsupported unless an accepted equivalent form is explicitly supplied; the evaluator does not guess. MCQ session materialization resolves the correct option from the canonical choice ID instead of trusting a parallel answer string. The response evaluator is exposed through the shared assessment session API used by generated MCQ, word-problem, and structured multi-step generation.


## Structured assessment implementation verification (2026-12-22)

- The first exact-head full audit after adding structured multi-step generation reported **1,609 passing tests and one failing test** in **26.64 seconds**. All 16 derivation-matrix shards passed and the strict-TypeScript job passed.
- The sole failing invariant was not an obsolete assertion: the assessment engine's problem-provider loop admitted `word-problem` and `multi-step-mcq` requests but omitted `structured-multi-step`. The mode was accepted by request validation but never reached candidate generation. The provider guard now includes all three problem-backed modes. A diagnostic was also added for rejected structured candidates so future unavailability is distinguishable from an unvisited strategy.
- The test runner's measured slowest files were `physical_constraints_test.js` (20.37s / 24 tests), `run_test.js` (10.27s / 254), `unit_catalog_test.js` (8.56s / 43), `problem_statement_test.js` (6.91s / 37), and `mechanical_topics_test.js` (5.76s / 48). The slowest individual cases were multi-variable physical geometry constraints (13.44s), unit-span statement rendering (7.70s), cross-domain statement corpus generation (6.87s), bearing-span adversarial generation (6.79s), and Machine Design multi-unit generation (5.46s).
- These are parallel per-file timings, so they must not be summed as wall-clock latency. The full suite wall time was 26.64s. The targeted assessment suite ran in 0.28s (30 passing tests, one failure before the provider-guard correction).
- This evidence points to expensive physical-generation property tests and CI fan-out as the main time costs, not a blanket excess of tiny assertions. Keep the independent physical invariants, but benchmark seeded candidate counts, repeated corpus construction, and per-file setup. Consolidate only when one stronger invariant demonstrably subsumes another; do not remove adversarial unit/geometry coverage merely to lower the test count.
- The generated-output promotion workflow itself had two governance defects: the trusted-main script initially ran the full matrix for draft promotions, and the draft verification step lacked the `SOURCE_PATHS_JSON` environment binding. Both are fixed in the trusted-main workflow. Draft source promotions now request only the relevant targeted test and strict TypeScript verification; ready-for-review acceptance retains full matrix/UI/browser checks.


## Strict-TypeScript migration inventory (exact PR #879 head)

The recursive Git tree at `43512d0a97d61d6e528099b6a79491a7bc4c45fc` contains:

- `src/**/*.ts`: **206**
- `src/**/*.js`: **456**
- Same-path TypeScript/JavaScript pairs: **145**
- JavaScript files without a same-path TypeScript source: **311**, including the two generated registry manifests (`src/topics/index.js` and `src/mcq/index.js`).

The 311 unpaired files are an inventory requiring classification, not a claim that all 311 are hand-authored application modules: generated manifests, data/build artifacts, and actual hand-authored runtime modules must be distinguished. Even after excluding the two generated manifests, at least **309 source-area JavaScript files lack a same-path TypeScript source**. The root `app.js` is still hand-authored JavaScript and remains a critical migration blocker. The current `tsconfig.json` has strict compiler options, but its presence does not establish repository-wide strictness while these modules are outside its checked source graph.

The migration gate must therefore be a compiler/build invariant over the complete application source graph, not a count of TS files or a hand-curated allowlist. Generated JavaScript remains checked in for static hosting, but it must be emitted deterministically from strict TypeScript and rejected when stale. Do not bulk-rename JavaScript to TypeScript or add broad implicit-any suppressions to make the count look better.

## Current PR #879 state

- PR #879 was reconciled against current main as one aggregate implementation commit, followed by one coherent test-runner/documentation batch. It now contains **2 commits and 56 changed files**, is based on the current main SHA, and is mergeable. Continue with coherent source + emitted output + invariant test + docs batches; do not recreate micro-commit churn.
- The structured multi-step UI is now implemented in `src/ui/structured_assessment_view.ts`, imported by the problem screen, and emitted as browser JavaScript. Its browser journey checks independent numeric fields, deterministic per-field evaluation, persisted evidence, and restoration after reload.
- At head `467e847675b64990443de9cd2ef5bc2b5d543458`, the targeted set passed **643 tests / 0 failures** in **15.80 seconds**, strict TypeScript passed, spatial diagram visual verification passed, and trusted generated-output synchronization passed without needing another output commit. Full matrix/rest, learner-browser journeys, UI quality, and performance acceptance remain pending because the PR is draft.
- The initial implementation failure was a missing `structured-multi-step` branch in the problem-provider dispatch guard. The guard was fixed; the earlier run also exposed a strict DOM math-renderer typing error, which was fixed. Keep these in the single failure/dead-end record on #875 rather than opening separate issue comments.
- The PRC MELE TOS has now been verified directly from the official PRC PDF. The PRC FOI office explicitly confirmed on 2024-12-03 that Resolution No. 57 s. 2013 remains the ongoing MELE TOS. The source-backed scope is documented in `docs/curriculum-coverage.md`; no repository coverage percentage is claimed yet.

## Failure/dead-end ledger

Maintain one canonical, diff-updated record in the #875 issue comment. Do not append repeated workflow-failure receipts or create one comment per retry. The issue comment is authoritative; this document records only the categories of resolved failures:
1. Draft output promotion initially launched the full matrix rather than the targeted + strict-TypeScript tier.
2. The draft promotion workflow omitted the `SOURCE_PATHS_JSON` environment binding; a workflow invariant now asserts its presence.
3. The structured generation request was accepted but never dispatched to the problem provider because the provider-kind guard omitted `structured-multi-step`.
4. The first structured UI strict-typecheck rejected an overly broad DOM KaTeX renderer option type; the adapter now declares only the supported option shape.
5. PR #879's original 68-commit history demonstrated that repeated partial pushes are not an acceptable development cadence. It has been reconciled into one aggregate commit on current main. Do not reintroduce micro-commits.

## Full-history throughput reconstruction (2026-12-22)

### Actions and trigger volume

The initial complete 16,842-run snapshot recorded:

| Conclusion | Runs | Share |
|---|---:|---:|
| Success | 9,767 | 58.0% |
| Failure | 2,762 | 16.4% |
| Cancelled | 2,890 | 17.2% |
| Skipped | 1,359 | 8.1% |
| Action required | 64 | 0.4% |

The largest workflow families in the enumerated history were BSME Reviewer Tests (**4,633 runs**), Browser Performance Baseline (**2,036**), agent ready-queue handoff (**1,800**), post-PR task-graph audits (**994**), and UI Quality (**332**). Event distribution was dominated by pull-request events (**8,244**) and workflow-run chaining (**3,935**), followed by issue events (**2,050**) and pushes (**1,792**). This is strong evidence that automation fan-out and commit-triggered re-verification were material development costs, not just test execution time.

### Commit and PR churn

- The latest 1,000 commit records span 2026-11-30 to 2026-12-22: **860 in December** and **140 in November**. Daily peaks include 239 commits on Dec 4, 147 on Dec 1, 140 on Nov 30, 118 on Dec 11, and 112 on Dec 3.
- The 513 pull requests in the available PR history comprise 352 merged, 160 closed without merge, and one open at the time of the audit. Median merge time was about **9.3 minutes**; p90 was about **3.4 hours**. The unified architecture PR's 68-commit history was an extreme local example of churn; it was collapsed into one main-based aggregate commit, followed by one coherent test-runner/documentation batch.
- The issue API returned 365 issue records: 364 closed and one open. Close reasons were 256 completed, 73 duplicate, 35 not planned, and one reopened. This shows substantial issue lifecycle churn as well as PR churn; issue count alone is not a measure of product delivery.

### Test execution and targeted feedback

- The repository currently has **105 discovered JavaScript test files**, including two helper suites imported by the comprehensive runner. The test runner previously duplicated the entire standalone suite in a second hardcoded list and then checked that list against discovery. scripts/run_tests.js now derives its suite directly from discoverTestFiles, excluding only the two explicitly owned helpers. Newly added tests are automatically included; the inventory no longer needs a second 100-plus-entry list.
- A post-rebase targeted workflow selected the same 17 files before and after a runner correction. Before correction it passed 642 tests in **60.82 seconds**; after removing forced `--test-concurrency=1`, the expanded set passed 643 tests in **15.80 seconds**. This is a **3.85x throughput increase (74.0% less wall time)** despite one additional invariant test. The original serialization assumed cross-file Math.random overrides could race; Node isolates test files in separate child processes, so the global override cannot cross file boundaries. The runner now keeps default parallel file execution. This is a measured feedback-latency improvement, not a reduction in correctness coverage.
- This separates two different optimization targets: test quality (which risks/invariants each test protects) and feedback latency (file-level serialization, repeated setup, trigger fan-out, and expensive generation fixtures). Consolidation should reduce redundant risk coverage, while the runner should exploit process isolation and retain deterministic per-file tests.

### Current evidence boundary

At head `467e847675b64990443de9cd2ef5bc2b5d543458`, strict TypeScript, generated-output parity, targeted regression (643/0 in 15.80s), and spatial diagram rendering passed. Full matrix/regression, actual learner-facing browser journeys, UI/accessibility, and performance checks have not yet run on a ready-for-review head. Do not mark #875 complete or merge #879 until the remaining acceptance evidence is produced and the deployed Pages artifact is checked against the exact merge.
### CI execution policy (2026-12-22)

The user identified that CI should not repeatedly run the expensive full suite before every merge. Workflow triggers now follow a two-tier policy:

- **Pull requests:** run the targeted invariant/regression selection and strict TypeScript/generated-runtime verification only. These are merge-safety checks, not the full acceptance suite.
- **After merge to main:** run the full 16-shard derivation matrix and remaining test audit, UI/accessibility quality, browser learner journeys and performance baseline, statement corpus review, and spatial visual verification. These workflows are triggered by mainline pushes when their relevant paths change, or can be dispatched manually.
- **Manual diagnostics:** targeted test selection remains available through workflow dispatch. Expensive workflows can also be manually dispatched when investigating a specific change before merge.

This keeps pre-merge feedback small while preserving authoritative post-merge acceptance. A failing mainline check is a real integration defect: fix it in a coherent batch and rerun the affected check; do not turn post-merge CI into a reason to ignore failures. Deployment remains gated by successful exact-SHA BSME Reviewer Tests on main, then verifies the publicly served release manifest against that SHA.