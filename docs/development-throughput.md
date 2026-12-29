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

PR #879's pre-reconciliation history reached a historical peak of 68 commits. That peak was reconciled, but the current branch has again accumulated **35 commits ahead of base** across **90 changed files** (base `7f79f430eb423283fc5bb20962be3f823cd70f0d`; zero commits behind at the latest comparison). The 35 commits span **1.99 hours**, with a **2.82-minute median inter-commit interval**; **9 commits** are generated-output synchronization commits. This is not the previously described two-commit aggregate state. The recent MESL Algebra increment itself took 9 commits, including 3 generated-output syncs, because project inclusion, output allowlisting/inventory, scoped symbol semantics, solver admission, and assessment testing were discovered sequentially. Do not rewrite shared history; stop repeating this pattern. The next curriculum outcome must be planned as one complete source + emitting-project + trusted-output allowlist + inventory + invariant/assessment test + docs write set, followed by one generated-output promotion.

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

### Commit-to-CI amplification — latest branch window (2026-12-22)

The live compare reports 35 commits ahead of main. Those commits span 14:40:34–16:39:53 UTC (1.99 hours), with a 2.82-minute median interval. Nine are generated-output synchronization commits. The latest available Actions window over 14:40:34–16:36:44 UTC contained **96 workflow runs**:

| Workflow | Runs | Conclusions observed |
|---|---:|---|
| BSME Reviewer Tests | 21 | 6 success, 10 failure, 4 action-required, 1 cancelled |
| Sync Generated Outputs | 11 | 5 success, 4 failure, 2 skipped |
| Publish agent ready-queue handoff | 24 | 24 success |
| Agent task graph audit | 11 | 11 success |
| Agent task graph audit after PR checks | 12 | 12 success |
| Branch lifecycle audit PR | 12 | 12 success |
| Issue-PR Bijection | 5 | 5 success |

This is a bounded recent window, not the repository lifetime. The 10 failed BSME runs and 4 failed promotion runs include real compiler/test corrections and exact-head/promotion rework; action-required draft checks and cancellations are not test failures. The 24 ready-queue handoffs plus the two post-CI audit families show that workflow chaining is still a material source of automation volume. The latest branch cadence therefore contradicts the earlier claim that the reconciliation had removed commit-to-CI churn. Corrective action: finish coherent write sets before pushing, and investigate whether successful audit/ready-queue chains can be coalesced without weakening stale-head or lifecycle enforcement.

### Full-audit cost and failure quality

The first generated-output promotion mistakenly used the full-verification profile. Its node audit took **289.47 seconds** and reported **1,588 passing tests and one failing assertion**. The sole failure was an unsupported-mode assertion made stale by a transient free-response implementation. The product decision recorded in #875 now explicitly excludes free-form text/essay grading; the current question-kind and response contracts contain no free-response mode. The workflow stopped at the audit, so browser E2E and benchmarks did not run. Source-only output promotion uses the `typescript-focused` profile (build:types + verify:types); full verification is reserved for ready-for-review acceptance.

### Strict source/output inventory (current PR head)

At head `b7adfbb04bd23836695882f9f01557b9e4210977`:

- 214 implementation/declaration TypeScript files exist under `src/`: 153 runtime implementations, 4 type-only modules, and 57 declaration files.
- 457 JavaScript files exist under `src/`; 252 first-party files lack a same-path TypeScript implementation, alongside 50 vendored files and 2 generated registry manifests.
- Four emitting TypeScript projects are used for deterministic browser-runtime builds. The `typescript-focused` and `full-verification` output profiles now enumerate the current emitted outputs; a compiler-API invariant test verifies that no emitting source is missing from those profiles.
- The output allowlist is an integrity gate, not proof that the 252 remaining JavaScript sources have been migrated. Root `app.js` is still outside the `src/` inventory and remains hand-authored.

### Test strategy interpretation

The full audit is not merely a collection of tiny source fragments: it exercised 1,589 test cases in the measured run, with only one stale capability assertion failing. The expensive part is the breadth of the full audit and the repeated triggering of it/targeted checks across commits, not proof that every test is redundant. Consolidation must map each test to its protected invariant and runtime cost; preserve independent physical oracles, cross-module learner journeys, persistence/reload checks, and fail-closed boundaries. Remove only tests whose risk is demonstrably covered by a stronger invariant or journey.

### Promotion and issue governance

Generated-output promotion now uses a lightweight trusted profile for source/output synchronization and an owner-authored request marker in the existing owning issue's canonical status comment (#875). It preserves the strict one-open-issue/one-owning-PR invariant and avoids temporary issues or separate receipt comments.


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


## Historical strict-TypeScript migration inventory (2026-12-22; superseded)

At the historical 2026-12-22 checkpoint `b7adfbb04bd23836695882f9f01557b9e4210977`, the recursive Git tree contained:

- `src/**/*.ts`: **214**
- `src/**/*.js`: **457**
- Runtime TypeScript implementations with same-path JavaScript outputs: **153**
- Type-only TypeScript modules: **4**
- Declaration files: **57**
- Legacy unpaired JavaScript sources: **252**
- Vendored JavaScript: **50**
- Generated registry manifests: **2**

At that checkpoint, the 252 unpaired sources remained to be migrated or explicitly classified; root `app.js` was still hand-authored JavaScript and remained a critical migration blocker. This statement is historical and is superseded by the 2026-12-26 continuation below, which records the later root app and problem presenter TypeScript promotion. Strict compiler flags do not establish whole-application strictness while the remaining runtime modules are outside the emitting/checked TypeScript graph. The inventory test prevents new unpaired JavaScript from entering silently, but is a measurement and regression guard—not migration completion.

The migration gate remains a compiler/build invariant over the complete application source graph. Generated JavaScript remains checked in for static hosting and must be emitted deterministically from strict TypeScript and rejected when stale. Do not bulk-rename JavaScript or add broad implicit-any suppressions to make the count look better.

## Historical PR #879 state snapshot (2026-12-22; superseded)

- PR #879 is open and remains **draft**. It is based on `main` at `7f79f430eb423283fc5bb20962be3f823cd70f0d`, is mergeable, and currently has **35 commits / 90 changed files**. The current head is `d100c0d439e6c356babe69ca75b72f106d153b50`.
- The targeted regression and strict TypeScript/generated-output freshness passed at exact head in workflow-dispatch run [51111653482](https://github.com/Afthen/bsme-reviewer/actions/runs/51111653482). Matrix, REST, and full jobs were skipped by draft policy. Browser journeys, UI/accessibility, performance, statement corpus, and deployment verification remain outstanding.
- The structured multi-step UI remains implemented in `src/ui/assessment/structured_assessment_view.ts`; its browser journey checks independent numeric fields, deterministic per-field evaluation, persisted evidence, and restoration after reload.
- MESL Algebra now has five scoped canonical knowledge models and a deterministic conceptual-MCQ path from the ratio relation. The other nine foundations, seven MESL course entries, and four professional-practice areas remain at outline stage; no assessment coverage claim is made for them.
- The current migration inventory is **214 TS / 457 JS / 153 paired runtime implementations / 252 unpaired legacy JS / 50 vendored JS / 2 generated manifests**. Root `app.js` remains hand-authored JavaScript.
- The initial implementation failure was a missing `structured-multi-step` branch in the problem-provider dispatch guard. The guard was fixed; the earlier run also exposed a strict DOM math-renderer typing error, which was fixed. Keep these in the single failure/dead-end record on #875 rather than opening separate issue comments.
- The PRC MELE TOS has been verified directly from the official PRC PDF; the PRC FOI office confirmed on 2024-12-03 that Resolution No. 57 s. 2013 remains the ongoing MELE TOS. The source-backed scope is documented in `docs/curriculum-coverage.md`; no repository coverage percentage is claimed yet.

## Failure/dead-end ledger

Maintain one canonical, diff-updated record in the #875 issue comment. Do not append repeated workflow-failure receipts or create one comment per retry. The issue comment is authoritative; this document records only the categories of resolved failures:
1. Draft output promotion initially launched the full matrix rather than the targeted + strict-TypeScript tier.
2. The draft promotion workflow omitted the `SOURCE_PATHS_JSON` environment binding; a workflow invariant now asserts its presence.
3. The structured generation request was accepted but never dispatched to the problem provider because the provider-kind guard omitted `structured-multi-step`.
4. The first structured UI strict-typecheck rejected an overly broad DOM KaTeX renderer option type; the adapter now declares only the supported option shape.
5. PR #879's historical 68-commit peak was reconciled, but the current branch has regressed to 33 commits ahead of base; nine are generated-output sync commits. The latest MESL Algebra outcome itself took nine commits. Do not rewrite shared history; batch the next complete curriculum outcome before pushing.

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
- The 513 pull requests in the available PR history comprise 352 merged, 160 closed without merge, and one open at the time of the audit. Median merge time was about **9.3 minutes**; p90 was about **3.4 hours**. The unified architecture PR's historical 68-commit peak was collapsed into a main-based aggregate at one point, but subsequent work regrew the branch to 33 commits ahead with 9 generated-output sync commits. The prior consolidation therefore did not establish a durable batching discipline.
- The issue API returned 365 issue records: 364 closed and one open. Close reasons were 256 completed, 73 duplicate, 35 not planned, and one reopened. This shows substantial issue lifecycle churn as well as PR churn; issue count alone is not a measure of product delivery.

### Test execution and targeted feedback

- The repository currently has **105 discovered JavaScript test files**, including two helper suites imported by the comprehensive runner. The test runner previously duplicated the entire standalone suite in a second hardcoded list and then checked that list against discovery. scripts/ci/run_tests.js now derives its suite directly from discoverTestFiles, excluding only the two explicitly owned helpers. Newly added tests are automatically included; the inventory no longer needs a second 100-plus-entry list.
- A post-rebase targeted workflow selected the same 17 files before and after a runner correction. Before correction it passed 642 tests in **60.82 seconds**; after removing forced `--test-concurrency=1`, the expanded set passed 643 tests in **15.80 seconds**. This is a **3.85x throughput increase (74.0% less wall time)** despite one additional invariant test. The original serialization assumed cross-file Math.random overrides could race; Node isolates test files in separate child processes, so the global override cannot cross file boundaries. The runner now keeps default parallel file execution. This is a measured feedback-latency improvement, not a reduction in correctness coverage.
- This separates two different optimization targets: test quality (which risks/invariants each test protects) and feedback latency (file-level serialization, repeated setup, trigger fan-out, and expensive generation fixtures). Consolidation should reduce redundant risk coverage, while the runner should exploit process isolation and retain deterministic per-file tests.

### Current evidence boundary

At code head `b7adfbb04bd23836695882f9f01557b9e4210977`, strict TypeScript/generated-output freshness and targeted regression passed; two later commits only corrected this evidence document. Exact-head verification of the docs-only successor is still required. Full matrix/REST, actual learner-facing browser journeys, UI/accessibility, performance, statement-corpus, and deployment checks have not yet run on a ready-for-review head. Do not mark #875 complete or merge #879 until the remaining acceptance evidence is produced and the deployed Pages artifact is checked against the exact merge.
### CI execution policy (2026-12-22)

The user identified that CI should not repeatedly run the expensive full suite before every merge. Workflow triggers now follow a two-tier policy:

- **Pull requests:** run the targeted invariant/regression selection and strict TypeScript/generated-runtime verification only. These are merge-safety checks, not the full acceptance suite.
- **After merge to main:** run the full 16-shard derivation matrix and remaining test audit, UI/accessibility quality, browser learner journeys and performance baseline, statement corpus review, and spatial visual verification. These workflows are triggered by mainline pushes when their relevant paths change, or can be dispatched manually.
- **Manual diagnostics:** targeted test selection remains available through workflow dispatch. Expensive workflows can also be manually dispatched when investigating a specific change before merge.

This keeps pre-merge feedback small while preserving authoritative post-merge acceptance. A failing mainline check is a real integration defect: fix it in a coherent batch and rerun the affected check; do not turn post-merge CI into a reason to ignore failures. Deployment remains gated by successful exact-SHA BSME Reviewer Tests on main, then verifies the publicly served release manifest against that SHA.

## Approval-gate diagnosis and unattended continuation (2026-12-25)

The generated-output promotion investigation for PR #879 identified a workflow gate that had previously looked like a long wait:

- Six pull-request runs for a generated-output commit completed with `action_required`; they were not still executing or queued for a runner.
- The workflow had pushed the generated commit with `secrets.GITHUB_TOKEN`. GitHub suppresses the resulting pull-request workflow event for commits made with that token. The first-time-contributor approval setting and environment-reviewer configuration were not the root cause.
- The durable correction is tracked in [PR #889](https://github.com/Afthen/bsme-reviewer/pull/889) and [issue #888](https://github.com/Afthen/bsme-reviewer/issues/888): use a repository-scoped `BSME_AUTOMATION_TOKEN` for generated-output branch pushes, fail closed if it is missing, and retain `GITHUB_TOKEN` for ordinary least-privilege operations.
- The one-time repository secret configuration is pending because the owner is unavailable. This does not block independent work on #875; do not merge the fail-closed workflow change until the secret is configured.

Operational lessons for future sessions:

1. Inspect the run conclusion and triggering identity before deciding that a workflow is slow. `action_required` is a terminal gate, not a job that will eventually finish by waiting.
2. Diagnose token-triggered events, fork approval policy, environment reviewers, and repository settings separately. Change only the actual cause.
3. Never use `pull_request_target` or weaken fork protections as an approval bypass.
4. When an owner-only prerequisite is unavailable, record it once as pending in the canonical issue and continue independent implementation, review, tests, documentation, and exact-head diagnosis.
5. While a workflow is genuinely queued or running, make useful progress on independent work and poll again after that progress. Do not spend a session repeatedly checking an unchanged status.
6. Keep the one-issue/one-PR invariant, update the existing canonical checkpoint in place, and distinguish passed, failed, skipped, cancelled, stale, and action-required checks precisely.

This supplements the measured throughput findings above; it does not replace exact-SHA verification, least privilege, or any required security gate.


## Exact-SHA TypeScript output generation via Level 1 workspace (2026-12-25)

- Trusted Agent Workspace run [51747218256](https://github.com/Afthen/bsme-reviewer/actions/runs/51747218256) executed `typescript-focused` against exact feature SHA `5dbb48e482ceaac175fb898e8472468b3a5d7e7a`, using controller SHA `c7c60828f8286b91aff628421c12403e79b0a85b`.
- End-to-end task duration was **30.46 seconds**: TypeScript runtime build **17.05s**, registry generation **0.56s**, and strict type verification **12.71s**. The strict verification suite passed **44 tests, 0 failures**.
- The artifact's SHA-256 manifest and checkpoint were verified. The patch was **30,694 bytes** and contained exactly three changed paths: `src/core/assessment/assessment_authored_algebra.js`, `src/core/assessment/assessment_authoring.js`, and `src/mcq/index.js`. Patch SHA-256: `e6fa38b7478fda707512630731e2cc46ee679cb212ea03b791071e948a522fd5`.
- Two earlier iterations exposed a real collector defect: the trusted output allowlist included four paths absent from the feature tree, and `git add` rejected those untracked missing pathspecs. The defect was fixed and merged in [PR #893](https://github.com/Afthen/bsme-reviewer/pull/893); the feature-branch copy is kept aligned here. Do not use or promote the disposable sentinels from the diagnostic iteration.
- At this historical checkpoint the three generated files had not yet been committed. They were subsequently promoted in commit [`439f7ac`](https://github.com/Afthen/bsme-reviewer/commit/439f7ac7c0b4c51bed1d4aa841c3dbc79cb3826d); later exact-head checks are recorded in the canonical #875 status comment.



## Current anti-pattern audit and remediation (2026-12-25)

### Exact live state

- Main is `c7c60828f8286b91aff628421c12403e79b0a85b`. PR [#879](https://github.com/Afthen/bsme-reviewer/pull/879) remains open and draft at `34a2b8d173dbdf707e3a09b150dd465d6c3e3353`, based on that main SHA. It contains **369 commits and 543 changed files** (64,010 additions / 14,389 deletions). This is a substantial reviewability risk; no shared history was rewritten. Keep the PR draft until full acceptance is complete; use a squash integration if repository merge policy permits rather than importing hundreds of commits into main.
- The live inventory has **3 open issues and 3 open PRs**, restoring the mandatory one-issue/one-PR bijection after workspace dispatch issue [#894](https://github.com/Afthen/bsme-reviewer/issues/894) was closed as completed once its verified outputs were integrated.
- The branch list still contains **117 branches** (100 on page 1, 17 on page 2). Safe Branch Cleanup validation [51758497611](https://github.com/Afthen/bsme-reviewer/actions/runs/51758497611) passed, but preview/delete were skipped for this draft-PR event; no branches were deleted. Do not bulk-delete historical or unmerged branches based on age/name alone.

### Current anti-patterns corrected on the PR branch

- Retired the external-project operating-model override from the branch's `AGENTS.md`. The implementation cadence is now explicitly BSME-owned; no other project's product assumptions or workflow authority is imported.
- Removed the obsolete `[MASTER PLAN]` / recursive-child convention and `#145 operations hub` dependency from `docs/learning-design.md`. It now directs live planning to the CORE_RULES M-05 issue DAG. Main remains unchanged until PR #879 is integrated.
- Updated the TypeScript output allowlist, migration baseline, and inventory narrative together for MESL Engineering Economics. The current inventory is **361 TypeScript / 508 JavaScript under src**, comprising 298 runtime TypeScript implementations with paired outputs, 63 declaration files, 158 unpaired first-party src JavaScript files, 50 vendored JavaScript files, and 2 generated registry manifests. Outside src are 252 JavaScript-like files; repository-wide totals are **760 JavaScript-like / 418 TypeScript-like**, with 410 unpaired first-party JavaScript sources. The inventory regression and output-allowlist tests passed.
- Promoted the two compiler-generated Engineering Economics outputs from manifest-verified workspace run [51753976435](https://github.com/Afthen/bsme-reviewer/actions/runs/51753976435). The run passed the four-project TypeScript build, registry generation, and 44 strict-type tests; all artifact file hashes were checked. The emitted Engineering Economics JS blob now matches the verified artifact byte-for-byte.
- Corrected the new graph test to count only nodes with `type === "model"`; the model view also contains relation and quantity nodes, so comparing its total node count with `diagnostics.modelCount` was a semantic test defect.

### Exact-head verification and failures

- Exact-head PR run [51762495834](https://github.com/Afthen/bsme-reviewer/actions/runs/51762495834) passed TypeScript and targeted regression at `20360bef`: **1,710 tests passed, 0 failed across 103 files**. Matrix, REST, and full aggregate jobs were skipped under draft policy; this is not full acceptance. UI/accessibility, browser journeys/performance, spatial visual, statement corpus, and deployment verification remain outstanding. The earlier [51762000564](https://github.com/Afthen/bsme-reviewer/actions/runs/51762000564) run had 1,709 passed / 1 failed because the YAML contract test still required the retired dedicated-issue title trigger; the contract test was corrected, not weakened. The documentation-only successor at `8871959` also passed the same TypeScript and targeted suite in [51762837002](https://github.com/Afthen/bsme-reviewer/actions/runs/51762837002): **1,710 passed / 0 failed across 103 files**. The final documentation-only head `34a2b8d` also passed exact-head TypeScript and targeted regression in [51763111171](https://github.com/Afthen/bsme-reviewer/actions/runs/51763111171): **1,710 passed / 0 failed across 103 files**.
- Trusted generated-output promotion run [51758322314](https://github.com/Afthen/bsme-reviewer/actions/runs/51758322314) failed before generation because the feature branch's `package-lock.json` differs from trusted main. This is the existing fail-closed dependency-lock contract, not a compiler failure. No guard was weakened and this request must not be replayed unchanged. The output artifact was instead generated in the isolated workspace and promoted through the bounded Level 0 path.
- The first manual artifact transfer produced one malformed array delimiter; exact-head CI [51758038687](https://github.com/Afthen/bsme-reviewer/actions/runs/51758038687) caught the syntax error. It was corrected, and the emitted blob SHA was checked against the locally reconstructed artifact output before the successful TypeScript run.
- Targeted run [51758497512](https://github.com/Afthen/bsme-reviewer/actions/runs/51758497512) then exposed one incorrect test assertion (model count versus all model-view nodes). The assertion was corrected in `6a334d0`; the succeeding exact-head run is [51758722153](https://github.com/Afthen/bsme-reviewer/actions/runs/51758722153).
- The generated-output request was initially posted as a separate issue comment instead of updating the existing canonical status comment. Its marker was removed after the trusted workflow rejected it. Both protected workflows now accept requests from the existing canonical-status comment, and unchanged comment edits are suppressed. Generated-output consumption now uses immutable claim/result tags, not an issue-comment receipt ledger; exact-head contract tests cover the tag protocol. The event path becomes active only after the workflow changes reach default branch.

### Prevention rules for the next increments

1. One semantic migration batch contains its TypeScript source, compiler-emitted JavaScript, emitting-project membership, trusted output allowlist, inventory baseline, independent tests, and relevant documentation. Generate outputs; never hand-edit them.
2. Keep one canonical issue and one owning PR per outcome. Put workspace and generated-output requests in that issue's existing canonical-status comment; never create dispatch-only issues or separate receipt comments. Routine comment edits must not replay an unchanged request.
3. Do not retry a known lockfile-rejected promotion request without a changed, validated dependency-lock hypothesis. Preserve the trusted lock guard; use the isolated artifact path when its provenance and exact source SHA are independently verified.
4. Batch the full write set before committing. This audit pass required separate documentation, generated-output/inventory, generated-output correction, and test-semantic commits; the extra correction was a preventable transfer error, not a desired workflow.
5. Preserve the single canonical engineering-knowledge model and treat the graph as a derived projection. Do not add parallel topic registries, assessment engines, manually duplicated topic maps, or generic evidence abstractions that erase response-mode semantics.
6. Keep learning-policy intervals, weights, thresholds, and mastery classifications as testable hypotheses, not permanent truths. Retain provenance and separate observed learner evidence from inferred diagnoses.

### Protected automation boundary

The Level 1 workspace and generated-output promotion transports consume the existing owning issue's canonical-status comment through `issue_comment` created/edited events. Both require an owner-authored open task issue, owner-authored comment, canonical-status first-line marker, and exactly one bounded request marker; both suppress status-only edits whose request payload is unchanged. Generated-output promotion records immutable claim/result tags under `generated-output-sync/v1/{claim,result}/<requestId>`; the workflow no longer mutates issue comments and does not need `issues: write`.

The generated-output branch-push credential prerequisite is resolved: PR [#889](https://github.com/Afthen/bsme-reviewer/pull/889) is merged, issue [#888](https://github.com/Afthen/bsme-reviewer/issues/888) is closed, and the owner-configured `BSME_AUTOMATION_TOKEN` was used successfully in promotions [#52066987805](https://github.com/Afthen/bsme-reviewer/actions/runs/52066987805) and [#52067335117](https://github.com/Afthen/bsme-reviewer/actions/runs/52067335117), which automatically started PR checks. Do not describe this token as unconfigured. The legacy #875 status comment is malformed and the issue is closed; current dispatches must use an active task issue with the canonical-status first line. No new token permissions or repository settings were broadened.

## 2026-12-25 continuation — mixed-unit contracts and migration enablement

This addendum supersedes the live PR/head figures in the earlier anti-pattern snapshot above; the historical measurements remain intact.

### Live implementation state

- Main: `c7c60828f8286b91aff628421c12403e79b0a85b`.
- PR [#879](https://github.com/Afthen/bsme-reviewer/pull/879): open, draft, branch `feat/875-unified-question-architecture`, exact head `dfa281c6ec1e979033b58804ad43ef7cc7a26cb5`.
- Current review surface: **383 commits, 544 files, 64,716 additions, 14,422 deletions**. No shared history was rewritten.
- Owning issue #875 remains open. No deployment or merged-main artifact is claimed.

### Engineering-unit defect isolated and corrected

The first complete repository audit of the two new piping and machining topic families exposed **259 derivation failures** across the 4,042-case matrix. The defect was in the declared US calculation frames, not in the physical formulas:

- Non-coherent `lb_m` mass units produced 720 US piping failures.
- Replacing them with coherent `slug` units removed that mismatch, but pump power still failed because the equation's raw result is `ft-lb_f/s`, not `hp`.
- The final relation contract evaluates in coherent slug units and `ft-lb_f/s`, then emits an explicit conversion row to the target variable's `hp` unit.
- SI/US `systemUnitVariants` now declare the calculation frame separately from the displayed answer unit for piping and machining relations. This keeps unit conversion outside the physical equations and preserves dimensional meaning.

Focused workspace matrix run [51783898394](https://github.com/Afthen/bsme-reviewer/actions/runs/51783898394) passed **4,042 cases / 0 failures**. Permanent regression coverage now checks piping velocity, Reynolds number, US pump power, machining material-removal rate, and removed volume. The first two permanent-test attempts exposed fixture mistakes (raw topic objects and two unawaited call sites); commit `eec7433` corrected them.

### Change-aware validation and root-entrypoint migration preparation

Commit [d5e94aa](https://github.com/Afthen/bsme-reviewer/commit/d5e94aad4eb92514774b8852949b8e7a6b6af399) routes root `app.ts`/generated `app.js` through the same app integration tests and required UI, performance, and statement-review workflows. It also adds strict answer-frame regression to the problem-presenter route.

Commit [dfa281c](https://github.com/Afthen/bsme-reviewer/commit/dfa281c6ec1e979033b58804ad43ef7cc7a26cb5) prepares the bounded TypeScript task profile for the remaining application migration:

- `app.ts` is the sole explicit root TypeScript source exception and derives only to `app.js`.
- `src/ui/problem/problem_view.ts` remains under the ordinary `src/**/*.ts` rule and derives to `src/ui/problem/problem_view.js`.
- The workspace request allowlist, generated-output validator, `typescript-focused` and `full-verification` output profiles, strict/emitting tsconfigs, output-coverage tests, and workspace docs now agree on these paths.
- Generated JavaScript remains compiler output, not a writable source input. The public `/app.js` URL and `dispatchStudyCommand` export must remain stable.
- The actual `app.ts` and `problem_view.ts` source migration is not yet done. Treat both sources, both outputs, emitting-project membership, inventory, tests, and migration docs as one complete batch.

### Exact-head and workspace evidence

- Exact-head BSME run [51786886600](https://github.com/Afthen/bsme-reviewer/actions/runs/51786886600) passed **1,726 tests / 0 failures across 104 files**. Strict TypeScript build, generated-output parity, and type-contract checks passed.
- Exact-head workspace diagnostic [51787131292](https://github.com/Afthen/bsme-reviewer/actions/runs/51787131292), checked out at `dfa281c6ec1e979033b58804ad43ef7cc7a26cb5), passed `build:types`, `gen:registry`, and `verify:types`; the latter ran **75 tests / 0 failures**, including the four REST-contract areas that had failed on main: agent-ready-queue audit triggering, workflow coalescing for browser performance/branch lifecycle, and Pages preview browser-performance registry-output verification. Temporary diagnostic imports were not committed.
- Workspace request `req-c362a35e531f612c061af75315389ce1`, execution `exec-0a3ae891-5bf9-496e-b6ce-03b50a1958f2`, event `evt-0b3ea7e9-2e9c-4475-a73e-0f77b312912b`, run [51783898394](https://github.com/Afthen/bsme-reviewer/actions/runs/51783898394), checked out `d5e94aad4eb92514774b8852949b8e7a6b6af399). `build:types`, `gen:registry`, and `verify:types` exited 0. The inner `SHA256SUMS.json` manifest was independently checked against all eight artifact payloads. Patch SHA-256: `2ab59c330462cc0476c134cee055129571cf11c790db45bc339b8efdd4032637`. The relation source/output patch was integrated in commit [5c9cd5d](https://github.com/Afthen/bsme-reviewer/commit/5c9cd5de1c7d577013284f3a160f0e90eb4c9137); current-head TypeScript parity passed.
- The first Level 1 verification-only `repository-checks` round trip against exact current main is running as [51787593475](https://github.com/Afthen/bsme-reviewer/actions/runs/51787593475). Do not declare Level 1 the default until its result is inspected and the full request → checkpoint → artifact integrity → evidence round trip is recorded.
- The four mainline REST-contract tests pass on the PR branch in run 51787131292, but main remains unintegrated and still needs a fresh green post-integration run.

### Remaining constraints

- PR #879 remains draft. Full matrix/REST/aggregate, UI/accessibility, browser journeys/performance, spatial visual verification, statement-corpus review, and exact merged-main Pages artifact verification remain outstanding.
- CORE_RULES I-10 protects `.github/workflows/**` and root `AGENTS.md`; the applicable owner-approval requirement remains unresolved. Do not bypass it.
- #888/#889 still require the dedicated `BSME_AUTOMATION_TOKEN` repository secret. Never substitute `GITHUB_TOKEN`.
- The canonical-status dispatch and durable generated-output claim/result lifecycle remain on the PR branch until integrated. The default-branch controller continues to use its trusted-main task registry and validated owner-authored body-edit transport.
- Local container checkout/network and pinned-TypeScript limitations remain; the hosted runner successfully used the repository-pinned toolchain. Do not hand-author generated outputs.

### Next executable increment

Inspect the exact result and artifact for verification-only run 51787593475. If its checkpoint and artifact manifest validate, record the first Level 1 adoption round trip. Then continue the app/presenter TypeScript migration only through the now-bounded task profile after that profile is active on the trusted default branch; keep the migration as one source/generated-output/inventory/test/docs batch.

## 2026-12-25 continuation — complete PR-head repository verification

### Exact-head repository audit

The first verification-only `repository-checks` execution against current `main` completed as run [51787593475](https://github.com/Afthen/bsme-reviewer/actions/runs/51787593475). The trusted-main runner checked out exactly `c7c60828f8286b91aff628421c12403e79b0a85b`; strict TypeScript verification passed, but `npm run audit` exited nonzero after the read-only audit exposed the four known REST-contract failures:

1. `test/agent_ready_queue_test.js`: second task-graph audit was not recognized as a ready-queue trigger.
2. `test/audit_workflow_coalescing_test.js`: browser-performance workflow requirement was not included.
3. `test/audit_workflow_coalescing_test.js`: branch-lifecycle audit did not wait for path-required UI, browser-performance, and spatial workflows.
4. `test/pages_preview_build_test.js`: Pages preview validation did not require browser-performance registry-output verification.

The result was correctly marked failed; no files were written or promoted. The checkpoint and artifact manifest were successfully generated and independently verified. This run does **not** satisfy the Level 1 green-main adoption gate.

The same verification-only `repository-checks` task then ran against the exact PR head `1b48fd0156f6dcb449adf739095367a00496c59b` as [51788306238](https://github.com/Afthen/bsme-reviewer/actions/runs/51788306238). It checked out the requested SHA and completed both commands successfully:

- `npm run verify:types`: exit 0.
- `npm run audit`: exit 0.
- Complete repository regression: **1,961 passed / 0 failed across 143 files**.
- Derivation matrix: completed; 44,281 unit levels outside the significant-figure display range were intentionally skipped by the sampler.
- The four REST-contract test areas listed above all passed.
- No changed paths; the returned patch is empty.
- Checkpoint, SHA-256 manifest, and artifact payload integrity verification all passed.

The artifact's inner manifest was checked against the actual extracted payload sizes and SHA-256 digests. The checkpoint binds request `req-79f856debc23f07d741d2a4b8a547447`, execution `exec-9fc64d5f-00ee-4734-b03d-04210fd993b9`, event `evt-64a9b3d4-2c16-4e72-b3af-bcee3bdad80b`, run 51788306238, requested/checked-out SHA `1b48fd0156f6dcb449adf739095367a00496c59b`, and controller SHA `c7c60828f8286b91aff628421c12403e79b0a85b`. The runner was Node v22.16.0. No write set or output promotion was requested.

### Updated acceptance status

- The full Node regression and static audit is now green on the exact PR head. This supersedes the earlier targeted-only evidence for those tests.
- Main remains red on the four workflow-contract cases above. Do not report main as green and do not declare Level 1 the default based on the PR-head result.
- The ordinary PR test workflow [51788077047](https://github.com/Afthen/bsme-reviewer/actions/runs/51788077047) also succeeded at the same head, but its matrix, REST, and aggregate jobs were skipped under draft policy. UI Quality [51788077039](https://github.com/Afthen/bsme-reviewer/actions/runs/51788077039), Browser Performance [51788077077](https://github.com/Afthen/bsme-reviewer/actions/runs/51788077077), Spatial Verification [51788076982](https://github.com/Afthen/bsme-reviewer/actions/runs/51788076982), and Statement Corpus Review [51788076958](https://github.com/Afthen/bsme-reviewer/actions/runs/51788076958) were also skipped. These are outstanding, not passes.
- The branch head for this evidence is `1b48fd0156f6dcb449adf739095367a00496c59b`. PR #879 remains open and draft; issue #875 remains open. No merge or deployment is claimed.
- The verification-only PR-head run proves the hosted runner can execute the full read-only audit with the pinned toolchain and return a verifiable artifact. It does not activate the branch's new dispatch/receipt workflows on trusted main, satisfy the dedicated automation-token requirement, or resolve CORE_RULES I-10 protected-change approval.

### Next work

Continue implementation and close the four mainline REST-contract failures through the existing #875/#879 workstream. Do not treat PR-only green tests as a green-main adoption round trip. Keep the protected workflow/root-agent approval, dedicated secret, remaining UI/browser/spatial/corpus acceptance, and merged-main Pages artifact checks visible. The bounded `app.ts` plus `problem_view.ts` runtime migration remains a later complete batch; do not start it before the trusted-main workspace profile can execute the required output path safely.

## 2026-12-26 continuation — root app/presenter promotion and task-contract repairs

The canonical implementation remains issue [#875](https://github.com/Afthen/bsme-reviewer/issues/875) and draft PR [#879](https://github.com/Afthen/bsme-reviewer/pull/879). The staging branch `migration/875-root-app-typescript` is at `2e82c173118d9a1d695a92e5dc8d694fd4ef1ee0`; PR #879 remains at `6e7acdea7dd485829d08e8bcc9de1a2f03c1361e`. The staging branch is 39 commits ahead of the PR branch and one commit behind current `main`. Do not transfer or merge the staging tree until exact-head acceptance is complete.

### Verification failures and corrections

- Run [51906666473](https://github.com/Afthen/bsme-reviewer/actions/runs/51906666473), requested/checked-out source `30002fce3777eccb6066187c741250a368a6614e`: TypeScript build, registry generation, and strict type verification passed. The audit reported 1,963 passing tests and one failure: the `registry-focused` task profile used a command shape rejected by the trusted executor.
- Run [51909129081](https://github.com/Afthen/bsme-reviewer/actions/runs/51909129081), requested/checked-out source `e05808583957ce7746368f63fa05cdc516ec3307`: the same first three commands passed. The audit reported 1,963 passing tests and one failure: `tests/agent-workspace/generated-output-sync-request.test.js` still asserted the old registry command.
- Both runs created durable checkpoints and passed independent artifact-manifest verification. The second artifact ZIP SHA-256 matched GitHub's published digest; all ten internal artifact files matched their manifest entries.
- The staging branch now adds `verify:registry`, changes the `registry-focused` task to the executor-compatible `npm run verify:registry`, checks every task profile against the trusted command contract and real package scripts, and updates the stale generated-output profile assertion.
- The `verify:types` script now runs `verify:generated`, which checks root `app.js` and all tracked `src/**/*.js` outputs against `HEAD`. This closes the root-entrypoint gap in the existing CI stale-output check. A regression test verifies both root and nested output drift are rejected and TypeScript-only edits are ignored. The check was exercised in a temporary Git repository; hosted exact-head verification remains pending on `2e82c173`.

### Current acceptance constraints

- PR #879 remains draft. On the current `main` base, `tests.yml` pull requests run only the targeted-test job; the 16-shard matrix, REST audit, and aggregate gate require a push or full `workflow_dispatch`. The current `main` versions of `browser-performance.yml`, `ui-quality.yml`, `spatial-visual.yml`, and `statement-review-corpus.yml` have push and `workflow_dispatch` triggers but no pull-request trigger. This staging branch adds ready-PR triggers and draft gates to those four workflows, but GitHub evaluates pull-request workflows from the base branch, so those proposed triggers do not become active for PR #879 until merged. All five workflow families support `workflow_dispatch` on a selected branch. The connected GitHub tools expose no workflow-dispatch operation, and the connected browser tools are read-only in Chat mode; manual dispatch remains an owner/operator step. This is an integration capability limitation, not a missing workflow trigger.
- Do not mark the PR ready before acceptance, modify protected workflows, push to `main`, or create a duplicate PR to bypass these gates. Keep the limitation visible until the owner-authorized release path can run the checks.
- `BSME_AUTOMATION_TOKEN` remains a separate pending repository-secret prerequisite. Do not substitute `GITHUB_TOKEN`.
- The M-07 canonical-status comment remains fail-closed: the retrievable status comment does not begin with the required marker. Do not edit or replace it without reconciliation.
- No merge, deployment, Pages release, or completed-product claim is made.

## 2026-12-26 continuation — generated-output freshness repair

The exact-head run [51910173726](https://github.com/Afthen/bsme-reviewer/actions/runs/51910173726) on `dbad66e0fdbd8209492679717d58b5e03ff6fe45` passed `build:types` and registry generation. Its updated `verify:types` passed 45 TypeScript contract tests, then correctly failed the new `verify:generated` check because `src/ui/study/study_problem_activity.js` was stale relative to `src/ui/study/study_problem_activity.ts`.

A bounded `typescript-focused` request on exact source `9c976595b917f4f1b79a7365c18c7b3b42d8eddb` used `writeSet: ["src/ui/study/study_problem_activity.js"]` and returned exactly that one changed path. The compiler patch added the missing empty-array fallbacks for `solverRelations` and `equations`, matching the TypeScript source. Artifact [17897223004](https://github.com/Afthen/bsme-reviewer/actions/runs/51910387591) passed independent checkpoint and SHA-256 manifest verification; the ZIP digest matched GitHub's published digest. The generated output was promoted in commit `338b0f8c6c05d0a8af44796fae28d28dcafa265e`.

This is the first concrete stale output found by the repository-wide check. Earlier workspace runs could not report it because the trusted-main output allowlist omitted this path; the explicit request write set safely recovered the compiler output without widening the task's one-file budget. A fresh full-verification run on the latest staging head is still required.

## 2026-12-26 continuation — exact-head full verification

- Run [51910597345](https://github.com/Afthen/bsme-reviewer/actions/runs/51910597345) passed all six full-verification commands on source `7d32b825`: TypeScript build, registry generation, strict type verification including `verify:generated`, regression/static audit, browser E2E, and app hotspot benchmark. The audit reported 1,965 passed and zero failures across 144 files.
- Run [51912230922](https://github.com/Afthen/bsme-reviewer/actions/runs/51912230922) passed all six commands on exact source `426a08c766cca83b3aea7e41a2739487f7f5b7b5`, including the new empty relation/equation default regression test. The audit reported 1,966 passed and zero failures across 144 files. The browser suite passed its 22 learner-journey cases and the desktop/mobile, equation-selection, persistence, pressure-unit, GitHub Primer, Curriculum Explorer, Principle/Application/Instance, and performance checks. The app hotspot benchmark completed in 1,753.411 ms.
- The exact-head result returned no generated-output patch drift. The artifact ZIP SHA-256 `c7272c9acbb1570aefe09aad1eb6cd6dd9ff79d40c18520497870e4a29059afa` matched GitHub's published digest; the checkpoint, result, and every internal artifact hash were independently verified.
- A duplicate full-verification run [51912264368](https://github.com/Afthen/bsme-reviewer/actions/runs/51912264368) was queued by the two issue revisions used to correct the dispatch payload. It targets the same exact source and cannot be canceled through the available GitHub integration; the successful run above is the acceptance evidence.

### Remaining release gates

- The full `tests.yml` matrix/REST workflow, `ui-quality.yml`, `spatial-visual.yml`, and `statement-review-corpus.yml` all expose `workflow_dispatch`; their PR jobs skip draft PRs. The full audit already ran the derivation matrix unsharded and passed, but the dedicated workflow jobs have not been dispatched. The connected GitHub actions expose no workflow-dispatch operation, so these jobs remain outstanding until a browser-controlled Work session or an authorized dispatch-capable integration is available.
- Exact-head UI-quality task execution remains outstanding. Do not mark the PR ready merely to bypass the draft skip.
- `BSME_AUTOMATION_TOKEN` remains a separate pending repository-secret prerequisite; do not substitute `GITHUB_TOKEN`.
- The M-07 canonical-status comment remains fail-closed because the retrievable status comment does not begin with the required marker. Do not edit or replace it without reconciliation.
- PR #879 remains draft and open. No merge, deployment, Pages release, or completed-product claim is made.


## 2026-12-26 exact-head verification and measured bottlenecks

- Main `c7c60828f8286b91aff628421c12403e79b0a85b` BSME Reviewer Tests run [51747169649](https://github.com/Afthen/bsme-reviewer/actions/runs/51747169649) completed with the 16 derivation matrix shards successful and strict TypeScript successful, but the REST audit failed: 1,540 passed / 4 failed. The failures were workflow/test contract drift in ready-queue workflow names, missing post-CI requirements, branch-lifecycle workflow coverage, and browser-performance registry-path expectations. The artifact ZIP digest matched GitHub's published digest.
- Exact staging repository-checks run [51916297694](https://github.com/Afthen/bsme-reviewer/actions/runs/51916297694) on `7a5b28fc2eda17c8471a19de37547a18a288a3fc` completed with strict TypeScript/generated-output verification passing and 1,965 passed / 1 failed across 144 files. The sole failure was the YAML-parsed branch-lifecycle `run-name`: the unquoted `#` at workflow line 3 began a YAML comment and discarded the PR-number expression. The assertion was preserved; the complete scalar was quoted in PR commit `31e732ead1de813c413cd41bcedcab9d3e0de90f`. That correction still needs exact-head verification.
- The stale `run_hygiene_test.js` assertion was corrected from `git diff --exit-code -- src/` to the workflow's equivalent `git diff --exit-code -- src`; the exact-head run confirms that failure is gone.
- The same repository-checks run took 289.587 seconds. `test/derivation_matrix_test.js` took 224.63 seconds and reported 44,281 unit levels skipped outside the significant-figure display range. This is the largest measured single-test cost. The greedy pairwise covering-array implementation in `test/matrix_helpers.js` constructs uncovered pairs and samples 24 candidates per greedy row, with a 2,000-row guard; profile this before changing it.
- The trusted agent-workspace `repository-checks` profile runs `npm run audit` without `BSME_EXCLUDE_TEST_FILES`, so it executes the full derivation matrix unsharded. The canonical `tests.yml` REST job explicitly excludes that matrix because it runs in a separate 16-shard job. This creates avoidable CI amplification in workspace verification. Consider a dedicated rest-audit task/profile that preserves the 16-shard gate rather than repeating the matrix serially.
- The public Pages `release.json` reports deployed source `7f79f430eb423283fc5bb20962be3f823cd70f0d`, nine commits behind main `f9de505...`. Main CI failed, so the deployment workflow correctly did not publish the failing head. The site and manifest are reachable, but the deployed product is stale relative to main.
- The 19 inspected workflows use full-SHA-pinned third-party actions. The repository has no `.github/dependabot.yml`, CodeQL workflow, or dependency-security workflow in the inspected tree; alert/secret-scanning settings were not accessible, so do not claim a clean supply-chain audit.
- PR #898 merged the BSME-owned authority and cadence correction to `main`. The current #879 branch retains its richer BSME-specific operating contract and no longer contains an external-project authority or cadence reference. Exact-head acceptance and main-base reconciliation remain outstanding.


## Steering-message maintenance lesson — 2026-12-26

The initial self-auditing bootstrap was updated through several small consecutive README-only commits while the audit corrected incomplete interpretations (external-project authority wording, workflow triggers, and migration-baseline classification). This was avoidable commit fragmentation. Keep the latest bootstrap in README and continue updating it at each meaningful audit checkpoint, but batch all findings from one checkpoint into one coherent documentation commit. Do not create a commit for each individual correction or status poll. Preserve the existing history; do not rewrite it.

## 2026-12-26 post-steering and architecture-branch checkpoint

- Current `main` is `f9de505091e18caf10aa23cfe55f9ea052eb4646`. The self-auditing README bootstrap and BSME-owned repository authority/cadence are published on main through PR #898; the architecture migration remains #875/#879.
- Merge commit `d9f1267cabe404269723ab5a0f8d22c153c2a1d1` reconciled the previous PR head `896e1186f19a1edcb393ae85daaa03038c84c2cf` with current main `f9de505...` as its second parent; its tree was unchanged from the first parent. GitHub reports PR #879 clean and mergeable. At that merge commit the PR branch was 490 commits ahead / 0 behind main, with 554 changed files (69,873 additions / 16,195 deletions). The PR remains draft.
- Exact-head PR run [51922508928](https://github.com/Afthen/bsme-reviewer/actions/runs/51922508928) on `d9f1267` passed targeted regression: **1,730 passed / 0 failed across 105 files**. Strict TypeScript passed; TypeScript build and generated-output freshness passed. Matrix, REST, and full-verification jobs were skipped because the PR remains draft. The targeted suite included ready-queue, workflow-coalescing, Pages-preview, and workflow-YAML contract tests.
- The preceding full repository-checks run [51916297694](https://github.com/Afthen/bsme-reviewer/actions/runs/51916297694) on `7a5b28f` reported 1,965 passed / 1 failed. Its sole YAML `run-name` failure was corrected in PR commit `31e732e` and passed in the current exact-head targeted suite; a new exact-head full audit is still required.
- Main run [51920023009](https://github.com/Afthen/bsme-reviewer/actions/runs/51920023009) on exact main SHA `f9de505...` passed strict TypeScript and all 16 derivation-matrix shards, but REST failed 1,540 passed / 4 failed. The failures concern ready-queue workflow naming, Browser Performance task-graph requirements, branch-lifecycle Browser Performance/Spatial Diagram requirements, and browser-performance path coverage. UI Quality [51920022928](https://github.com/Afthen/bsme-reviewer/actions/runs/51920022928), branch lifecycle [51920022983](https://github.com/Afthen/bsme-reviewer/actions/runs/51920022983), and task graph [51920022974](https://github.com/Afthen/bsme-reviewer/actions/runs/51920022974) passed on the same main SHA.
- The PR branch contains coordinated workflow/test changes for the four mainline failures. Static inspection confirms the ready-queue handoff consumes the canonical audit; task-graph and branch-lifecycle workflows include path-required Browser Performance and Spatial Diagram checks; the branch-lifecycle `run-name` is quoted; and browser-performance path coverage uses `src/**`. Targeted tests passed, but full REST/aggregate acceptance remains unverified.
- The current PR branch includes root `app.ts` and `src/ui/problem/problem_view.ts` strict-TypeScript migrations, compiler-generated browser siblings, and generated-output freshness checks. The current inventory is 762 JavaScript and 420 TypeScript files; the migration baseline distinguishes 299 paired runtime TypeScript outputs, 157 unpaired first-party `src/` sources, 50 vendored files, and two generated registries. Root `app.ts` (1,293 lines) and `src/ui/problem/problem_view.ts` (1,237 lines) remain large composition/presentation modules; do not call the migration complete.
- The public Pages manifest still reports deployed source `7f79f430eb423283fc5bb20962be3f823cd70f0d`, nine commits behind main. Main's failed REST audit prevented the release gate from publishing current main.
- The audited BSME governance, README, agent documentation, and task-snapshot test no longer refer to another project's authority, process, profiles, or history. The last external-project wording in the Pages workflow was only an inline action comment; this checkpoint removes it without changing workflow behavior.
- Product risks remain: partial MESL assessment/validation coverage, incomplete unit acceptance checks, localStorage cross-tab/import atomicity gaps, no in-app delete-all control, external KaTeX CDN dependency without SRI, and unaccepted performance budgets.
- Commit cadence remains a throughput risk: the staging-to-PR increment and subsequent steering corrections created too many small documentation commits. Batch the next code, generated-output, test, workflow, and documentation write set; do not repeat status-poll commits or rewrite history.


## 11. Exact-head audit cost and parallel acceptance — 2026-12-26

### Measured workspace runs

| Run | Exact checked-out SHA | `verify:types` | `npm run audit` | `derivation_matrix_test.js` | Result |
|---|---|---:|---:|---:|---|
| [#51921348437](https://github.com/Afthen/bsme-reviewer/actions/runs/51921348437) | `31e732ead1de813c413cd41bcedcab9d3e0de90f` | 11.075 s | 366.530 s | 285.22 s | 1,966 passed / 0 failed |
| [#51922183646](https://github.com/Afthen/bsme-reviewer/actions/runs/51922183646) | `20ce6d504046d5ce544eba698e5ab7a4215f9906` | 15.190 s | 463.149 s | 359.38 s | 1,966 passed / 0 failed |

Both runs checked out the requested SHA exactly. Their artifact ZIP digests matched GitHub's published digests, and every internal manifest entry verified. The audit test-suite summaries were 360.23 s and 455.29 s respectively. The matrix alone consumed about 78% of each audit. An earlier run on `7a5b28f` measured 289.587 s for the audit and 224.63 s for the matrix. These are three observations, not a stable performance distribution; the matrix's measured range is 224.63–359.38 s.

### Parallel CI comparison

Mainline run [#51920023009](https://github.com/Afthen/bsme-reviewer/actions/runs/51920023009) on `f9de505` had all 16 matrix shards and strict TypeScript pass. The slowest matrix shard took about 81.5 s; the REST job took about 47.5 s but failed four workflow-contract assertions. The unsharded workspace profile therefore spends several additional minutes repeating the matrix serially instead of using the existing parallel acceptance workflow.

### Corrective change

This checkpoint adds `audit:rest`, a cross-platform wrapper that sets `BSME_EXCLUDE_TEST_FILES=test/derivation_matrix_test.js` and runs the unchanged full audit for all remaining tests and static checks. The `repository-checks` and `full-verification` profiles use this REST audit. The matrix remains mandatory in 16 shards. The canonical feature branch is added to push triggers for `tests.yml`, browser performance, UI quality, spatial visuals, and statement-review corpus, so the exact branch head receives the same parallel acceptance gates even while its PR is draft. Browser performance uses the PR-sized sample count on that branch. Verify the new exact-head workflow runs before treating this optimization as complete.

Do not optimize the matrix algorithm or reduce case coverage solely from elapsed time. First compare the new REST-only profile and all 16 shard durations on at least three comparable runs, including queue/setup/execution time and tail imbalance. The matrix continues to report 44,281 unit levels outside the significant-figure display range; that is a documented domain filter, not permission to remove in-range coverage.

### Remaining operational blocker

The PR branch's workspace workflow is comment-dispatched, but the current #875 canonical status comment fails the M-07 first-line marker check. The connected GitHub integration does not expose `workflow_dispatch`. Until the marker is manually reconciled or an owner-authorized issue-body fallback is restored, workspace task dispatch after merge is not operational. The generated-output promotion token `BSME_AUTOMATION_TOKEN` also remains owner-managed and pending.


### Workflow-trigger correction — 2026-12-26

The first branch-push checkpoint exposed an editing error: `browser-performance.yml` contained a literal backslash-n sequence in the branch list, so GitHub rejected the workflow before creating jobs ([run #51924116676](https://github.com/Afthen/bsme-reviewer/actions/runs/51924116676)). The first `tests.yml` branch-list replacement also failed to match, so the full matrix/REST workflow did not start. The branch-list YAML and `tests.yml` trigger/REST command are corrected in the follow-up checkpoint. A YAML-parser test now requires all five exact-head push workflows and checks the browser candidate-sample expressions. The statement corpus push run on the first checkpoint succeeded; UI-quality and spatial visual were still running at correction time. Revalidate all five workflows on the corrected exact head; do not reuse predecessor results as current-head acceptance.


### Exact-head push acceptance on 96cec07 — 2026-12-26

The first complete branch-push acceptance set produced the following exact-SHA results:

| Workflow | Run | Result | Duration / detail |
|---|---|---|---|
| BSME Reviewer Tests | [#51924413528](https://github.com/Afthen/bsme-reviewer/actions/runs/51924413528) | Failed | 16/16 matrix shards passed; slowest shard 64 s. REST job 115 s; 1,963 passed / 3 failed. |
| UI Quality | [#51924413619](https://github.com/Afthen/bsme-reviewer/actions/runs/51924413619) | Passed | Exact SHA `96cec07`. |
| Browser Performance | [#51924413585](https://github.com/Afthen/bsme-reviewer/actions/runs/51924413585) | Passed | 171 s; candidate profile used 3 benchmark / 10 interaction repetitions. |
| Statement Corpus | [#51924413561](https://github.com/Afthen/bsme-reviewer/actions/runs/51924413561) | Passed | 17 s. |
| Spatial Visual | [#51924413513](https://github.com/Afthen/bsme-reviewer/actions/runs/51924413513) | Failed | 87 s; isolated SVG/atlas checks passed, actual app problem view had no attached spatial figure. |

The REST failures were test-contract drift, not reduced test coverage: two hygiene assertions still expected the old `main`-only push branch list and old browser benchmark expression; the third failure came from adding a new CJS helper file outside the migration inventory. The corrective change moves the fixed `--rest-only` switch into the existing `verify_read_only_audit.js`, removes the new helper file, and updates those two assertions. The REST suite took 97.52 s of test execution (115 s job), versus 463.149 s for the preceding unsharded full audit; the 16-shard matrix remains required and all shards passed.

The spatial visual failure occurred after `#view-problem.active` became visible but before a spatial figure attached. The isolated renderer gallery (18 legacy figures, five recursive projections, SVG atlas) passed its layout, accessibility, overlap, and overflow assertions. The app-path test previously seeded browser randomness but only pre-saved the Wind Powerplant session. This correction pre-generates and persists deterministic sessions for all 14 spatial scenarios, asserts each generated projection ID, and captures the actual app DOM, relevant localStorage sessions, and a screenshot if the diagram still fails. Treat this as an unresolved app-path defect until the corrected exact-head run passes; do not downgrade the visual acceptance gate.


## 2026-12-27 — Draft CI policy and task-profile correction

Live PR-event runs on PR #879 proved that pull-request workflow definitions from the PR head are active before merge. The previous base-branch-only assumption was incorrect. Five workflows had also included the feature branch in push filters, which caused duplicate full acceptance for ready PRs and bypassed the draft gate on push events.

The correction removes feat/875-unified-question-architecture from push filters in tests.yml, browser-performance.yml, ui-quality.yml, spatial-visual.yml, and statement-review-corpus.yml. Main and the browser performance branch pattern remain. Pull-request triggers and their ready-for-review gates remain. Draft PRs therefore receive targeted regression and strict TypeScript without the full matrix, UI, browser, spatial, or statement-corpus fan-out.

The measured duplicate push/PR workflow durations on the same candidate SHA totalled 821 seconds of aggregate workflow elapsed time (not runner-seconds): BSME Tests 92 s + 156 s, UI Quality 65 s + 106 s, and Browser Performance 168 s + 234 s.

Workspace iteration 52041266697 failed at verify:generated because compiler output had been generated earlier in the same task and was dirty relative to the checkout. The task profiles now run strict type/generated-output verification before TypeScript build, then registry generation and verification. typescript-focused now verifies both registries as well.

The full-verification run 52041578133 on exact candidate SHA 6d364919988926fc40ce6bb60468f46d5a67fff4 passed 1,972 tests / 0 failures across 144 files, strict TypeScript, 22 browser learner journeys, and the app hotspot benchmark in 495.136 s. Its controller ran from main and used main's then-current task profile, including the unsharded full audit; the dedicated 16-shard matrix also passed independently in run 52041539137. The artifact digest and internal SHA256SUMS entries were verified. These are predecessor-head results and do not validate subsequent commits.
## Current event-volume refresh (2026-12-27)

A fresh sample of the 100 most recent Actions workflow-run records covered `2026-12-27T16:06:48Z` through `2026-12-27T22:58:18Z` (about 6 h 52 min) on the then-current main snapshot. The repository still had 19 workflow definitions.

### Observed fan-out

| Workflow | Runs in sample | Result interpretation |
|---|---:|---|
| Agent task graph audit after PR checks | 24 | `workflow_run` triggers from the five acceptance workflows; a preflight coalescing gate rejects stale/duplicate completions and runs the expensive audit only when the exact PR head and required checks qualify. Trigger count is not audit-execution count. |
| Branch lifecycle audit after PR checks | 21 | Similar exact-head/preflight coalescing across PR-check completions. |
| Agent task graph audit | 8 | Canonical issue-DAG audits. |
| Publish agent ready-queue handoff | 8 | One downstream handoff per canonical issue-DAG audit; the post-PR audit is no longer a handoff source. |
| BSME Reviewer Tests | 8 | Includes the active learner-journey exact-head reruns; failure counts in this sample include generated-output parity mistakes that were corrected afterward. |
| UI Quality / Browser Performance / Statement Corpus | 4 each | Path-gated; three of four runs in each family were skipped for changes that did not require that specialized acceptance. |
| Spatial Diagram Visual Verification | 3 | All three skipped for non-spatial changes. |
| Issue-PR Bijection | 3 | All three passed. |
| Agent development workspace | 2 | Both passed; the latest TypeScript-focused run completed in 35.5 s and returned one generated-runtime patch. |
| Sync Generated Outputs | 6 | All six were skipped because the triggering comments did not satisfy the canonical request-marker condition; this does not indicate a token failure. |

The coalescing workflows still incur a lightweight preflight for each source completion, but their run counts must not be mistaken for repeated full audits. The current event sample is evidence of substantial orchestration traffic, not proof of duplicate heavy work.

### Measurement limits and current action

The returned run-level API records did not expose reliable queue time in this sample (`created_at` and `run_started_at` collapsed to the same timestamp). Run-level elapsed time is wall-clock, not runner-seconds. A safe consolidation decision still requires job-level queue, setup, execution, cancellation, and runner-seconds by exact PR head and changed-path class.

The agent workspace is operational for bounded verification and generated-output production. The generated-output sync transport is separately active, with its owner-managed token already configured; dispatch it from an active issue's canonical-status comment. Do not use the closed #875 issue or infer missing token configuration from skipped workflow runs.

